import { IS_BROWSER, PACKAGE_NAME, PACKAGE_VERSION } from '../constants';
import type { DotLottiePlayerWasm as CoreDotLottiePlayerWasm } from '../core/dotlottie-player';
import { DotLottie } from '../dotlottie';
import type { EventListener, EventType } from '../event-manager';
import { getDefaultDPR, isElementInViewport } from '../utils';
import { createWasmLoader } from '../wasm-loader';

import init, { DotLottiePlayerWasm } from './dotlottie-player';
import { ScriptAudioPlayer } from './script-audio';
import {
  listenForScriptDevice,
  releasedScriptDevice,
  type ScriptDeviceEvent,
  scriptDeviceEventAge,
} from './script-device';
import { isUint32, type ScriptInputCall, scriptColor } from './script-inputs';
import { applyScriptThreads, chooseScriptThreads, chooseScriptThreadsUrl } from './script-threads';
import type {
  ScriptConfig,
  ScriptEvent,
  ScriptInputValue,
  WebGPUConfig,
  WebGPUEventListener,
  WebGPUEventType,
  WebGPUManifest,
} from './script-types';

const DEFAULT_SCRIPT_LIMIT = 2 ** 28;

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

  private readonly _userDevice: GPUDevice | undefined;

  private _scriptConfig: ScriptConfig;

  private _scriptDeviceEvents: ScriptDeviceEvent[] = [];

  private _stopScriptDevice: (() => void) | null = null;

  private _earlyScriptInputs: ScriptInputCall[] = [];

  private _isDestroyed: boolean = false;

  public constructor(config: WebGPUConfig) {
    super(config);
    this._userDevice = config.device;
    this._scriptConfig = config;
  }

  protected override async _initWasm(): Promise<void> {
    await webGPUWasmLoader().load();

    // Auto-initialize GPUDevice if user didn't provide one
    if (!this._userDevice) {
      if (!navigator.gpu) {
        throw new Error('WebGPU is not supported in this browser.');
      }

      const adapter = await navigator.gpu.requestAdapter();

      if (!adapter) {
        throw new Error('Failed to get WebGPU adapter.');
      }

      const device = await adapter.requestDevice();

      device.addEventListener('uncapturederror', (ev: Event) => {
        const error = (ev as unknown as { error?: GPUError }).error;
        console.error('[dotlottie-web] WebGPU uncaptured error:', error?.message ?? error);
      });

      device.lost.then((info) => {
        if (info.reason !== 'destroyed') {
          console.error(`[dotlottie-web] WebGPU device lost: reason=${info.reason} msg=${info.message}`);
        }
      });

      this._gpuDevice = device;
      this._deviceOwned = true;
    } else {
      this._gpuDevice = this._userDevice;
      this._deviceOwned = false;
    }
  }

  protected override _createCore(): CoreDotLottiePlayerWasm {
    applyScriptThreads();

    return new DotLottiePlayerWasm() as unknown as CoreDotLottiePlayerWasm;
  }

  private get _scriptCore(): DotLottiePlayerWasm | null {
    return this._dotLottieCore as unknown as DotLottiePlayerWasm | null;
  }

  protected override _onCoreCreated(): void {
    const core = this._scriptCore;

    if (core) {
      this._configureScripts(this._scriptConfig);
      if (typeof AudioContext !== 'undefined') core.set_script_audio(new ScriptAudioPlayer());
      for (const set of this._earlyScriptInputs.splice(0)) set(core);
    }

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

    this._updateScriptDevice();

    if (!this._canvas || !this._dotLottieCore || !this._gpuDevice) return;

    this._setupGpuContext();
  }

  public override destroy(): void {
    this._isDestroyed = true;
    this._earlyScriptInputs = [];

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

  public override get isLoaded(): boolean {
    return super.isLoaded || this.isScriptRunning;
  }

  public override get manifest(): WebGPUManifest | null {
    return super.manifest;
  }

  public get isScriptRunning(): boolean {
    return this._scriptCore?.is_script_running() ?? false;
  }

  public override addEventListener<T extends WebGPUEventType>(type: T, listener: WebGPUEventListener<T>): void {
    super.addEventListener(type as EventType, listener as unknown as EventListener<EventType>);
  }

  public override removeEventListener<T extends WebGPUEventType>(type: T, listener?: WebGPUEventListener<T>): void {
    super.removeEventListener(type as EventType, listener as unknown as EventListener<EventType>);
  }

  public override load(config: Omit<WebGPUConfig, 'canvas' | 'device'>): void {
    this._stopScriptDevice?.();
    this._stopScriptDevice = null;
    this._configureScripts(config);
    super.load(config);
  }

  public override play(): void {
    super.play();
    if (!this.isScriptRunning || this.isPlaying) return;

    this._isFrozen = false;
    this._startAnimationLoop();
    this._freezeIfOffscreen();
  }

  public override pause(): void {
    super.pause();
    if (this.isScriptRunning) this._startAnimationLoop();
  }

  public override stop(): void {
    super.stop();
    if (this.isScriptRunning) this._startAnimationLoop();
  }

  public override freeze(): void {
    super.freeze();
    if (this.isFrozen && this.isScriptRunning) this._scriptDeviceEvents = [releasedScriptDevice()];
  }

  public loadScript(scriptId: string): boolean {
    const core = this._scriptCore;

    if (!core || !this._canvas) return false;

    this._syncCanvasSize();
    this._setupTarget(this._canvas.width, this._canvas.height);
    this._scriptDeviceEvents = [];

    try {
      core.load_script(scriptId);
    } catch (error) {
      this._printScriptLog(core);
      this._dispatchScriptError(core, error as Error);
    }

    this._onScriptChange();
    this._startAnimationLoop();
    this._freezeIfOffscreen();

    return this.isScriptRunning;
  }

  public unloadScript(): void {
    const core = this._scriptCore;

    if (!core) return;

    core.unload_script();
    this._onScriptChange();
    if (!this._needsFrames()) this._stopAnimationLoop();
  }

  public setScriptNumber(id: string, value: number): boolean {
    return this._setScriptInput((core) => core.set_script_number(id, value));
  }

  public setScriptBoolean(id: string, value: boolean): boolean {
    return this._setScriptInput((core) => core.set_script_boolean(id, value));
  }

  public setScriptColor(id: string, value: number | string): boolean {
    const color = scriptColor(value);

    return isUint32(color) && this._setScriptInput((core) => core.set_script_color(id, color));
  }

  public setScriptChoice(id: string, value: number): boolean {
    return isUint32(value) && this._setScriptInput((core) => core.set_script_choice(id, value));
  }

  public setScriptText(id: string, value: string): boolean {
    return this._setScriptInput((core) => core.set_script_text(id, value));
  }

  public setScriptNumbers(id: string, value: ArrayLike<number>): boolean {
    const numbers = Float32Array.from(value);

    return this._setScriptInput((core) => core.set_script_numbers(id, numbers));
  }

  public fireScriptTrigger(id: string): boolean {
    return this._setScriptInput((core) => core.fire_script_trigger(id));
  }

  public scriptInput(id: string): ScriptInputValue | undefined {
    return this._scriptCore?.script_input(id);
  }

  protected override _needsFrames(): boolean {
    return super._needsFrames() || this.isScriptRunning;
  }

  protected override _startAnimationLoop(): void {
    if (this.isScriptRunning) this._updateScriptDevice();
    super._startAnimationLoop();
  }

  protected override _onAnimationLoaded(): void {
    const core = this._scriptCore;

    if (!core) return;

    this._scriptDeviceEvents = [];
    this._reportScriptError(core);
    if (!this.isScriptRunning) return;

    this._isStateMachineRunning &&= core.sm_status() === 'Running';
    this._startAnimationLoop();
  }

  protected override _advance(core: CoreDotLottiePlayerWasm, dt: number): boolean {
    if (!this.isScriptRunning) return super._advance(core, dt);

    const scriptCore = core as unknown as DotLottiePlayerWasm;

    this._sendScriptDeviceEvents(scriptCore);

    const advanced = super._advance(core, dt);

    if (this.isScriptRunning) {
      this._printScriptLog(scriptCore);
    } else {
      this._reportScriptError(scriptCore);
      this._updateScriptDevice();
    }
    this._dispatchScriptInputs(scriptCore);

    return advanced;
  }

  protected override _cleanupCanvas(): void {
    this._stopScriptDevice?.();
    this._stopScriptDevice = null;
    super._cleanupCanvas();
  }

  private _configureScripts(config: ScriptConfig): void {
    const { autoplayScripts = true, scriptLimit = DEFAULT_SCRIPT_LIMIT } = config;
    const limit = scriptLimit >= 0 ? Math.min(Math.ceil(scriptLimit), 2 ** 32 - 1) : DEFAULT_SCRIPT_LIMIT;

    this._scriptConfig = config;
    this._scriptCore?.set_autoplay_scripts(autoplayScripts);
    this._scriptCore?.set_script_limit(limit);
  }

  private _setScriptInput(set: ScriptInputCall): boolean {
    if (this._isDestroyed) return false;
    if (this._scriptCore) return set(this._scriptCore);

    this._earlyScriptInputs.push(set);

    return true;
  }

  private _freezeIfOffscreen(): void {
    if (!this._renderConfig.freezeOnOffscreen || !IS_BROWSER) return;
    if (this._canvas instanceof HTMLCanvasElement && !isElementInViewport(this._canvas)) this.freeze();
  }

  private _onScriptChange(): void {
    this._updateScriptDevice();
    this._dotLottieCore?.render();
    this._drainPlayerEvents();
  }

  private _dispatchScriptEvent(event: ScriptEvent): void {
    this._eventManager.dispatch(event as never);
  }

  private _dispatchScriptInputs(core: DotLottiePlayerWasm): void {
    for (let change = core.poll_script_input(); change; change = core.poll_script_input()) {
      const event: ScriptEvent = { type: 'scriptInputChange', ...change };

      queueMicrotask(() => this._dispatchScriptEvent(event));
    }
  }

  private _printScriptLog(core: DotLottiePlayerWasm): void {
    for (let line = core.poll_script_log(); line !== undefined; line = core.poll_script_log()) {
      console.info('[dotlottie-web] Script:', line);
    }
  }

  private _reportScriptError(core: DotLottiePlayerWasm): void {
    this._printScriptLog(core);

    const message = core.script_error();

    if (message) this._dispatchScriptError(core, new Error(message));
  }

  private _dispatchScriptError(core: DotLottiePlayerWasm, error: Error): void {
    const code = core.script_error_code() ?? 'InvalidScript';

    setTimeout(() => this._dispatchScriptEvent({ type: 'scriptError', code, error }), 0);
  }

  private _updateScriptDevice(): void {
    if (!this.isScriptRunning) {
      this._stopScriptDevice?.();
      this._stopScriptDevice = null;
      this._scriptDeviceEvents = [];
    } else if (IS_BROWSER && this._canvas instanceof HTMLCanvasElement) {
      this._stopScriptDevice ??= listenForScriptDevice(
        this._canvas,
        this._scriptConfig.captureInput ?? false,
        (events) => {
          if (this.isScriptRunning && !this._isFrozen) this._scriptDeviceEvents.push(...events);
        },
      );
    }
  }

  private _sendScriptDeviceEvents(core: DotLottiePlayerWasm): void {
    if (!this._canvas) return;

    const { height, width } = this._canvas;

    for (const [kind, modifiers, pointer, code, x, y, dx, dy, pressure, time] of this._scriptDeviceEvents.splice(0)) {
      core.script_device_event(
        kind,
        modifiers,
        pointer,
        code,
        x * width,
        y * height,
        dx * width,
        dy * height,
        pressure,
        scriptDeviceEventAge(time),
      );
    }
  }

  public static setScriptThreads(count: number): void {
    chooseScriptThreads(count);
  }

  public static setScriptThreadsUrl(url: string): void {
    chooseScriptThreadsUrl(url);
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
