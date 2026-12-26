import { IS_BROWSER, PACKAGE_NAME, PACKAGE_VERSION } from '../constants';
import type { DotLottiePlayerWasm as CoreDotLottiePlayerWasm } from '../core/dotlottie-player';
import { DotLottie } from '../dotlottie';
import { applyScriptThreads } from '../script-threads';
import type { WebGLConfig } from '../types';
import { getDefaultDPR } from '../utils';
import { createWasmLoader } from '../wasm-loader';

import init, { DotLottiePlayerWasm, set_script_threads, set_script_threads_url } from './dotlottie-player';

let webGLWasmLoaderSingleton: ReturnType<typeof createWasmLoader> | null = null;

function webGLWasmLoader(): ReturnType<typeof createWasmLoader> {
  webGLWasmLoaderSingleton ??= createWasmLoader(
    init,
    `https://cdn.jsdelivr.net/npm/${PACKAGE_NAME}@${PACKAGE_VERSION}/dist/webgl/dotlottie-player.wasm`,
    `https://unpkg.com/${PACKAGE_NAME}@${PACKAGE_VERSION}/dist/webgl/dotlottie-player.wasm`,
  );

  return webGLWasmLoaderSingleton;
}

export class DotLottieWebGL extends DotLottie {
  // biome-ignore lint/complexity/noUselessConstructor: narrows canvas to HTMLCanvasElement (WebGLConfig vs Config)
  public constructor(config: WebGLConfig) {
    super(config);
  }

  protected override async _initWasm(): Promise<void> {
    return webGLWasmLoader().load();
  }

  // Scripts have no shaders on WebGL, so they draw without.
  protected override _hasShaders(): boolean {
    return false;
  }

  protected override _createCore(): CoreDotLottiePlayerWasm {
    applyScriptThreads({ set_script_threads, set_script_threads_url });

    return new DotLottiePlayerWasm() as unknown as CoreDotLottiePlayerWasm;
  }

  protected override _onCoreCreated(): void {
    if (!this._canvas || !this._dotLottieCore) return;

    const canvas = this._canvas as HTMLCanvasElement;

    // Set correct pixel dimensions BEFORE creating GL context,
    // matching the reference implementation pattern.
    if (IS_BROWSER) {
      const dpr = this._renderConfig.devicePixelRatio || getDefaultDPR();
      const { width: cssW, height: cssH } = canvas.getBoundingClientRect();

      if (cssW !== 0 && cssH !== 0) {
        canvas.width = Math.round(cssW * dpr);
        canvas.height = Math.round(cssH * dpr);
      }
    }

    const gl = canvas.getContext('webgl2');

    if (!gl) {
      throw new Error('Failed to get WebGL2 context. Ensure the browser supports WebGL2.');
    }

    (this._dotLottieCore as unknown as DotLottiePlayerWasm).set_webgl_context(gl);
  }

  protected override _setupTarget(width: number, height: number): boolean {
    if (!this._dotLottieCore) return false;

    return (this._dotLottieCore as unknown as DotLottiePlayerWasm).setup_gl_target(width, height);
  }

  protected override _draw(): void {
    // No-op: tick() renders directly to the GL framebuffer
  }

  protected override _setupRendererOnCanvas(): void {
    this._context = null;

    if (!this._canvas || !this._dotLottieCore) return;

    const canvas = this._canvas as HTMLCanvasElement;

    if (IS_BROWSER) {
      const dpr = this._renderConfig.devicePixelRatio || getDefaultDPR();
      const { width: cssW, height: cssH } = canvas.getBoundingClientRect();

      if (cssW !== 0 && cssH !== 0) {
        canvas.width = Math.round(cssW * dpr);
        canvas.height = Math.round(cssH * dpr);
      }
    }

    const gl = canvas.getContext('webgl2');

    if (gl) {
      (this._dotLottieCore as unknown as DotLottiePlayerWasm).set_webgl_context(gl);
    }
  }

  public static override setWasmUrl(url: string): void {
    webGLWasmLoader().setWasmUrl(url);
  }

  /**
   * Starts fetching and compiling the WASM module before any player is constructed.
   * Call this at app or route load to take the WASM download off the first animation's critical path.
   */
  public static override preload(): Promise<void> {
    return webGLWasmLoader().load();
  }
}
