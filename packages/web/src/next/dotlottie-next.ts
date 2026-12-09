import { IS_BROWSER, PACKAGE_NAME, PACKAGE_VERSION } from '../constants';
import { createWasmLoader } from '../wasm-loader';

import init, { WebPlayer } from './core/dotlottie-player';

let wasmLoaderSingleton: ReturnType<typeof createWasmLoader> | null = null;

function wasmLoader(): ReturnType<typeof createWasmLoader> {
  wasmLoaderSingleton ??= createWasmLoader(
    init,
    `https://cdn.jsdelivr.net/npm/${PACKAGE_NAME}@${PACKAGE_VERSION}/dist/next/dotlottie-player.wasm`,
    `https://unpkg.com/${PACKAGE_NAME}@${PACKAGE_VERSION}/dist/next/dotlottie-player.wasm`,
  );

  return wasmLoaderSingleton;
}

/**
 * What a player says happened. A script says `emit` (a name and a number it chose), `log` (a line for whoever
 * is debugging it) and `scriptStopped` (why); a state machine says the rest.
 */
export type EventType =
  | 'load'
  | 'loadError'
  | 'emit'
  | 'log'
  | 'scriptStopped'
  | 'stateEntered'
  | 'stateLeft'
  | 'custom'
  | 'openUrl'
  | 'machineStarted'
  | 'machineStopped'
  | 'machineLooped';

export interface PlayerEvent {
  /** The name a script emitted, a state, a custom event, a URL, a log line or an error, by `type`. */
  name: string;
  type: EventType;
  /** The number a script emitted with the name; 0 otherwise. */
  value: number;
}

export type EventListener = (event: PlayerEvent) => void;

/** A number, a vector as two numbers, or a colour as red, green and blue from 0 to 1. */
export type SlotValue = number | [number, number] | [number, number, number];

/** What draws the canvas: `software` in memory, `webgpu` on the GPU. */
export type Renderer = 'software' | 'webgpu';

export interface Config {
  /** The id of the animation to show, when the file holds several. */
  animationId?: string;
  /** Plays once loaded. Defaults to true. */
  autoplay?: boolean;
  /** Red, green, blue and alpha from 0 to 1. */
  backgroundColor?: [number, number, number, number];
  canvas: HTMLCanvasElement;
  /** A dotLottie or a Lottie JSON, as bytes or as the JSON's text. */
  data?: ArrayBuffer | Uint8Array | string;
  /**
   * Tells the script and the state machine running of the canvas's pointer and of the keys pressed in the
   * window. Defaults to true.
   */
  input?: boolean;
  /** Defaults to true. */
  loop?: boolean;
  /**
   * What draws the canvas. Defaults to `software`. `webgpu` draws on the GPU where the browser and its GPU can, and
   * in memory where they cannot: read `renderer` once ready. A canvas is drawn one way for as long as it lives, so
   * another renderer needs another canvas.
   */
  renderer?: Renderer;
  /** Whether a file's own script is started when it loads. Defaults to true. */
  scripts?: boolean;
  speed?: number;
  /** The URL of a dotLottie or a Lottie JSON. */
  src?: string;
  /** The id of the state machine to start once loaded. */
  stateMachineId?: string;
  /** The id of the theme to show once loaded. */
  themeId?: string;
  /** Numbers a script reads by name, set before it starts. */
  values?: Record<string, number>;
}

/**
 * The next dotLottie player: several animations on one canvas, themes, slots, state machines and the scripts a
 * dotLottie carries.
 */
export class DotLottie {
  /** Resolves once the first file has loaded; rejects when it does not. */
  public readonly ready: Promise<void>;

  private readonly _canvas: HTMLCanvasElement;

  private readonly _config: Config;

  private readonly _listeners = new Map<EventType, Set<EventListener>>();

  private readonly _held = new Set<string>();

  private _player: WebPlayer | null = null;

  private _renderer: Renderer | undefined;

  private _resizeObserver: ResizeObserver | null = null;

  private _isDestroyed = false;

  private _unlisten: Array<() => void> = [];

  public constructor(config: Config) {
    this._canvas = config.canvas;
    this._config = config;
    this.ready = this._start();
    // A host that only listens for `loadError` is not told twice.
    this.ready.catch(() => undefined);
  }

  /** Where the player's WebAssembly is fetched from, in place of the CDN. */
  public static setWasmUrl(url: string): void {
    wasmLoader().setWasmUrl(url);
  }

  /** Starts fetching and compiling the WebAssembly before any player is made. */
  public static preload(): Promise<void> {
    return wasmLoader().load();
  }

  /** What draws the canvas, once the player is ready. */
  public get renderer(): Renderer | undefined {
    return this._renderer;
  }

  public get isLoaded(): boolean {
    return this._player?.info() !== undefined;
  }

  public get isPlaying(): boolean {
    return this._player?.isPlaying() ?? false;
  }

  /** Seconds. */
  public get currentTime(): number {
    return this._player?.currentTime() ?? 0;
  }

  /** Seconds: the length of the animation showing. */
  public get duration(): number {
    const info = this._player?.info();

    return info ? info.end - info.start : 0;
  }

  /** The size of the animation showing, in its own pixels. */
  public get size(): { height: number; width: number } {
    const info = this._player?.info();

    return { width: info?.width ?? 0, height: info?.height ?? 0 };
  }

  /** The ids of the animations the file holds. */
  public get animations(): string[] {
    return this._player?.animations() ?? [];
  }

  public get animationId(): string | undefined {
    return this._player?.animation();
  }

  public get themes(): string[] {
    return this._player?.themes() ?? [];
  }

  /** The ids of the slots of the animation showing. */
  public get slots(): string[] {
    return this._player?.slots() ?? [];
  }

  public get stateMachines(): string[] {
    return this._player?.stateMachines() ?? [];
  }

  /** The state the state machine running is in. */
  public get currentState(): string | undefined {
    return this._player?.currentState();
  }

  /** The ids of the scripts the file holds. */
  public get scripts(): string[] {
    return this._player?.scripts() ?? [];
  }

  public get isScripted(): boolean {
    return this._player?.isScripted() ?? false;
  }

  /** Why the script that ran was stopped, or did not start. */
  public get scriptError(): string | undefined {
    return this._player?.scriptError();
  }

  /** Loads another file in place of the one showing. */
  public async load(source: { data?: Config['data']; src?: string }): Promise<void> {
    const player = this._player;

    if (!player) {
      throw new Error('The player is not ready: await `ready` first.');
    }

    try {
      const bytes = await DotLottie._bytes(source);

      if (this._isDestroyed) return;

      player.load(bytes);
      this._resize();
      this._dispatch('load', '', 0);
    } catch (error) {
      this._dispatch('loadError', error instanceof Error ? error.message : String(error), 0);
      throw error;
    }
  }

  public play(): void {
    this._player?.play();
  }

  public pause(): void {
    this._player?.pause();
  }

  /** Puts the playhead at a time in seconds. */
  public seek(seconds: number): void {
    this._player?.seek(seconds);
  }

  public setSpeed(speed: number): void {
    this._player?.setSpeed(speed);
  }

  public setLoop(loop: boolean): void {
    this._player?.setLoop(loop);
  }

  public setBackgroundColor(red: number, green: number, blue: number, alpha: number): void {
    this._player?.setBackgroundColor(red, green, blue, alpha);
  }

  /** Shows the animation of that id. Throws when the file holds none. */
  public setAnimation(id: string): void {
    this._player?.setAnimation(id);
    this._resize();
  }

  /** A marker of the animation showing, in seconds. */
  public marker(name: string): { end: number; start: number } | undefined {
    const marker = this._player?.marker(name);

    return marker ? { start: marker[0] ?? 0, end: marker[1] ?? 0 } : undefined;
  }

  /** Shows the theme of that id. Throws when the file holds none. */
  public setTheme(id: string): void {
    this._player?.setTheme(id);
  }

  public resetTheme(): void {
    this._player?.resetTheme();
  }

  /** What a slot holds: `color`, `scalar` or `vector`. */
  public slotKind(id: string): string | undefined {
    return this._player?.slotKind(id);
  }

  /** Writes a slot, in the units of a Lottie file. Throws when there is no such slot of that kind. */
  public setSlot(id: string, value: SlotValue): void {
    const player = this._player;

    if (!player) return;

    if (typeof value === 'number') {
      player.setSlotScalar(id, value);
    } else if (value.length === 2) {
      player.setSlotVector(id, value[0], value[1]);
    } else {
      player.setSlotColor(id, value[0], value[1], value[2]);
    }
  }

  public resetSlot(id: string): void {
    this._player?.resetSlot(id);
  }

  /** Starts the state machine of that id in place of the one running. Throws when the file holds none. */
  public startStateMachine(id: string): void {
    this._player?.startStateMachine(id);
  }

  public stopStateMachine(): void {
    this._player?.stopStateMachine();
  }

  /** Fires an event of the state machine running. Whether it has one of that name. */
  public fire(event: string): boolean {
    return this._player?.fire(event) ?? false;
  }

  /** Writes an input of the state machine running. Whether it has one of that name and kind. */
  public setInput(name: string, value: boolean | number | string): boolean {
    const player = this._player;

    if (!player) return false;

    if (typeof value === 'boolean') return player.setBooleanInput(name, value);
    if (typeof value === 'number') return player.setNumericInput(name, value);

    return player.setStringInput(name, value);
  }

  /** Starts the script of that id in place of the one running. Throws when it does not start. */
  public setScript(id: string): void {
    this._player?.setScript(id);
  }

  /** Starts a script the page brings: a WebAssembly module written against the dotLottie script contract. */
  public runScript(wasm: Uint8Array): void {
    this._player?.runScript(wasm);
  }

  public stopScript(): void {
    this._player?.stopScript();
  }

  /** Sets a number the script reads by name. */
  public setValue(name: string, value: number): void {
    this._player?.setScriptValue(name, value);
  }

  public addEventListener(type: EventType, listener: EventListener): void {
    let listeners = this._listeners.get(type);

    if (!listeners) {
      listeners = new Set();
      this._listeners.set(type, listeners);
    }
    listeners.add(listener);
  }

  public removeEventListener(type: EventType, listener: EventListener): void {
    this._listeners.get(type)?.delete(listener);
  }

  public destroy(): void {
    this._isDestroyed = true;
    for (const unlisten of this._unlisten) unlisten();
    this._unlisten = [];
    this._resizeObserver?.disconnect();
    this._resizeObserver = null;
    this._player?.free();
    this._player = null;
    this._listeners.clear();
  }

  private static async _bytes(source: { data?: Config['data']; src?: string }): Promise<Uint8Array> {
    if (typeof source.data === 'string') return new TextEncoder().encode(source.data);
    if (source.data instanceof Uint8Array) return source.data;
    if (source.data) return new Uint8Array(source.data);

    if (!source.src) {
      throw new Error('Nothing to load: give `src` or `data`.');
    }

    const response = await fetch(source.src);

    if (!response.ok) {
      throw new Error(`${source.src} responded with ${response.status} ${response.statusText}`);
    }

    return new Uint8Array(await response.arrayBuffer());
  }

  private async _start(): Promise<void> {
    const config = this._config;

    try {
      await wasmLoader().load();

      if (this._isDestroyed) return;

      this._fit();
      const player = await this._create(config.renderer ?? 'software');

      if (this._isDestroyed) {
        player.free();

        return;
      }

      this._player = player;
      player.setListener((type: EventType, name: string, value: number) => this._dispatch(type, name, value));
      player.allowScripts(config.scripts ?? true);
      for (const [name, value] of Object.entries(config.values ?? {})) {
        player.setScriptValue(name, value);
      }
      if (config.backgroundColor) player.setBackgroundColor(...config.backgroundColor);
      if (config.speed !== undefined) player.setSpeed(config.speed);
      player.setLoop(config.loop ?? true);
      if (IS_BROWSER) {
        this._observe();
        if (config.input ?? true) this._listen();
      }
    } catch (error) {
      this._dispatch('loadError', error instanceof Error ? error.message : String(error), 0);
      throw error;
    }

    if (config.src === undefined && config.data === undefined) return;

    await this.load(config);

    const player = this._player;

    if (!player) return;

    if (config.animationId !== undefined) this.setAnimation(config.animationId);
    if (config.themeId !== undefined) player.setTheme(config.themeId);
    if (config.stateMachineId !== undefined) player.startStateMachine(config.stateMachineId);
    if (config.autoplay ?? true) {
      player.play();
    } else {
      player.pause();
    }
  }

  /** A player on the canvas, drawn in memory when `renderer` cannot start on it. */
  private async _create(renderer: Renderer): Promise<WebPlayer> {
    if (renderer === 'webgpu') {
      try {
        const player = await WebPlayer.onGpu(this._canvas);

        this._renderer = 'webgpu';

        return player;
      } catch (error) {
        console.warn(`[dotlottie-web] WebGPU cannot draw here, so the canvas is drawn in memory: ${String(error)}`);
      }
    }

    this._renderer = 'software';

    return new WebPlayer(this._canvas);
  }

  private _dispatch(type: EventType, name: string, value: number): void {
    const listeners = this._listeners.get(type);

    if (!listeners) return;

    for (const listener of [...listeners]) listener({ type, name, value });
  }

  /** The canvas's drawing buffer is its box on the page, in device pixels. */
  private _fit(): boolean {
    const rect = this._canvas.getBoundingClientRect();
    const ratio = IS_BROWSER ? window.devicePixelRatio || 1 : 1;
    const width = Math.max(1, Math.round((rect.width || this._canvas.width) * ratio));
    const height = Math.max(1, Math.round((rect.height || this._canvas.height) * ratio));

    if (this._canvas.width === width && this._canvas.height === height) return false;

    this._canvas.width = width;
    this._canvas.height = height;

    return true;
  }

  private _resize(): void {
    this._fit();
    this._player?.resize(this._canvas.width, this._canvas.height);
  }

  private _observe(): void {
    if (typeof ResizeObserver === 'undefined') return;

    this._resizeObserver = new ResizeObserver(() => this._resize());
    this._resizeObserver.observe(this._canvas);
  }

  /** A point of the page in the canvas's device pixels. */
  private _point(event: MouseEvent): [number, number] {
    const rect = this._canvas.getBoundingClientRect();

    return [
      ((event.clientX - rect.left) * this._canvas.width) / (rect.width || 1),
      ((event.clientY - rect.top) * this._canvas.height) / (rect.height || 1),
    ];
  }

  private _on<Target extends EventTarget>(
    target: Target,
    type: string,
    listener: (event: never) => void,
    options?: AddEventListenerOptions,
  ): void {
    target.addEventListener(type, listener as unknown as EventListenerOrEventListenerObject, options);
    this._unlisten.push(() =>
      target.removeEventListener(type, listener as unknown as EventListenerOrEventListenerObject, options),
    );
  }

  private _listen(): void {
    const canvas = this._canvas;

    this._on(canvas, 'pointermove', (event: PointerEvent) => this._player?.pointerMove(...this._point(event)));
    this._on(canvas, 'pointerdown', (event: PointerEvent) =>
      this._player?.pointerDown(...this._point(event), event.button),
    );
    // A button let go outside the canvas is still let go.
    this._on(window, 'pointerup', (event: PointerEvent) =>
      this._player?.pointerUp(...this._point(event), event.button),
    );
    this._on(canvas, 'pointerenter', (event: PointerEvent) => this._player?.pointerEnter(...this._point(event)));
    this._on(canvas, 'pointerleave', (event: PointerEvent) => this._player?.pointerExit(...this._point(event)));
    this._on(canvas, 'wheel', (event: WheelEvent) => this._player?.wheel(event.deltaX, event.deltaY), {
      passive: true,
    });
    this._on(window, 'keydown', (event: KeyboardEvent) => {
      const player = this._player;

      if (!player?.isScripted()) return;

      // A key a script can ask for is the script's: the page does not scroll under a game.
      if (player.key(event.code, true)) {
        this._held.add(event.code);
        event.preventDefault();
      }
    });
    this._on(window, 'keyup', (event: KeyboardEvent) => {
      if (this._held.delete(event.code)) this._player?.key(event.code, false);
    });
    // A key let go while the window is away is never heard to come up.
    this._on(window, 'blur', () => {
      for (const code of this._held) this._player?.key(code, false);
      this._held.clear();
    });
  }
}
