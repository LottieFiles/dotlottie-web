import { IS_BROWSER, PACKAGE_NAME, PACKAGE_VERSION } from '../constants';
import type { DotLottiePlayerWasm as CoreDotLottiePlayerWasm } from '../core/dotlottie-player';
import { DotLottie } from '../dotlottie';
import { applyScriptThreads } from '../script-threads';
import type { WebGPUConfig } from '../types';
import { getDefaultDPR } from '../utils';
import { createWasmLoader } from '../wasm-loader';

import init, { DotLottiePlayerWasm, set_script_threads, set_script_threads_url } from './dotlottie-player';
import { deviceLosses, watchGpuDevice } from './gpu-device';

let webGPUWasmLoaderSingleton: ReturnType<typeof createWasmLoader> | null = null;

function webGPUWasmLoader(): ReturnType<typeof createWasmLoader> {
  webGPUWasmLoaderSingleton ??= createWasmLoader(
    init,
    `https://cdn.jsdelivr.net/npm/${PACKAGE_NAME}@${PACKAGE_VERSION}/dist/webgpu/dotlottie-player.wasm`,
    `https://unpkg.com/${PACKAGE_NAME}@${PACKAGE_VERSION}/dist/webgpu/dotlottie-player.wasm`,
  );

  return webGPUWasmLoaderSingleton;
}

export class DotLottieWebGPU extends DotLottie {
  private _gpuDevice: GPUDevice | null = null;

  private _gpuContext: GPUCanvasContext | null = null;

  private _deviceOwned: boolean = false;

  private readonly _mayAskForDevice = deviceLosses();

  private _isDestroyed = false;

  private readonly _userDevice: GPUDevice | undefined;

  public constructor(config: WebGPUConfig) {
    super(config);
    this._userDevice = config.device;
  }

  protected override async _initWasm(): Promise<void> {
    await webGPUWasmLoader().load();

    // Auto-initialize GPUDevice if user didn't provide one
    if (!this._userDevice) {
      if (!navigator.gpu) {
        throw new Error('WebGPU is not supported in this browser.');
      }

      const device = await this._requestDevice();

      if (this._isDestroyed) {
        device.destroy();

        return;
      }

      this._gpuDevice = device;
      this._deviceOwned = true;
    } else {
      this._gpuDevice = this._userDevice;
      this._deviceOwned = false;
    }
  }

  private async _requestDevice(): Promise<GPUDevice> {
    const adapter = await navigator.gpu.requestAdapter();

    if (!adapter) {
      throw new Error('Failed to get WebGPU adapter.');
    }

    const device = await adapter.requestDevice();
    watchGpuDevice(device, () => {
      this._replaceDevice(device).catch((error: unknown) => {
        console.error('[dotlottie-web] No other WebGPU device:', error);
      });
    });

    return device;
  }

  /** Goes on with another device after this one was lost. */
  private async _replaceDevice(lost: GPUDevice): Promise<void> {
    if (this._gpuDevice !== lost || !this._mayAskForDevice()) return;

    const device = await this._requestDevice();

    // It was destroyed meanwhile.
    if (this._gpuDevice !== lost) {
      device.destroy();

      return;
    }

    this._gpuDevice = device;
    this._loadAgain(() => this._setupRendererOnCanvas());
  }

  // A device that the app made is the app's to replace.
  protected override _mayLoadAgain(): boolean {
    return this._deviceOwned;
  }

  protected override _createCore(): CoreDotLottiePlayerWasm {
    applyScriptThreads({ set_script_threads, set_script_threads_url });

    return new DotLottiePlayerWasm() as unknown as CoreDotLottiePlayerWasm;
  }

  protected override _onCoreCreated(): void {
    if (!this._canvas || !this._dotLottieCore || !this._gpuDevice) return;

    this._setupGpuContext();
  }

  private _setupGpuContext(): void {
    if (!this._canvas || !this._dotLottieCore || !this._gpuDevice) return;

    const canvas = this._canvas as HTMLCanvasElement;

    // Set correct pixel dimensions BEFORE creating GPU context
    if (IS_BROWSER) {
      const dpr = this._renderConfig.devicePixelRatio || getDefaultDPR();
      const { width: cssW, height: cssH } = canvas.getBoundingClientRect();

      if (cssW !== 0 && cssH !== 0) {
        canvas.width = Math.round(cssW * dpr);
        canvas.height = Math.round(cssH * dpr);
      }
    }

    const gpuCtx = canvas.getContext('webgpu') as GPUCanvasContext | null;

    if (!gpuCtx) {
      throw new Error('Failed to get WebGPU canvas context.');
    }

    this._gpuContext = gpuCtx;

    const core = this._dotLottieCore as unknown as DotLottiePlayerWasm;

    core.set_webgpu_device(this._gpuDevice);
    core.set_webgpu_surface(gpuCtx);
  }

  public override resize(): void {
    if (this._gpuContext && this._gpuDevice && this._canvas) {
      const canvas = this._canvas as HTMLCanvasElement;
      const dpr = this._renderConfig.devicePixelRatio || getDefaultDPR();
      const { width: cssW, height: cssH } = canvas.getBoundingClientRect();

      if (cssW !== 0 && cssH !== 0) {
        canvas.width = Math.round(cssW * dpr);
        canvas.height = Math.round(cssH * dpr);
      }

      if (this._dotLottieCore && this.isLoaded) {
        const resized = this._setupTarget(canvas.width, canvas.height);

        if (resized) {
          this._dotLottieCore.render();
        }
      }

      return;
    }

    super.resize();
  }

  protected override _setupTarget(width: number, height: number): boolean {
    if (!this._dotLottieCore) return false;

    return (this._dotLottieCore as unknown as DotLottiePlayerWasm).setup_wg_target(width, height);
  }

  protected override _draw(): void {
    // No-op: tick() renders directly to the GPU surface
  }

  protected override _setupRendererOnCanvas(): void {
    // Reset 2D context ref (not used for WebGPU)
    this._context = null;

    if (this._gpuContext) {
      this._gpuContext.unconfigure();
      this._gpuContext = null;
    }

    if (!this._canvas || !this._dotLottieCore || !this._gpuDevice) return;

    this._setupGpuContext();
  }

  public override destroy(): void {
    this._isDestroyed = true;
    if (this._gpuContext) {
      this._gpuContext.unconfigure();
      this._gpuContext = null;
    }

    // Free the WASM core while the GPU device is still alive, so WASM
    // cleanup code can release GPU resources without hitting a destroyed device.
    super.destroy();

    if (this._deviceOwned && this._gpuDevice) {
      this._gpuDevice.destroy();
    }

    this._gpuDevice = null;
  }

  public get device(): GPUDevice | null {
    return this._gpuDevice;
  }

  public static override setWasmUrl(url: string): void {
    webGPUWasmLoader().setWasmUrl(url);
  }

  /**
   * Starts fetching and compiling the WASM module before any player is constructed.
   * Call this at app or route load to take the WASM download off the first animation's critical path.
   */
  public static override preload(): Promise<void> {
    return webGPUWasmLoader().load();
  }
}
