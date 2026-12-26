import { IS_BROWSER } from '../constants';
import type { EventListener, EventType, FrameEvent, StateMachineInternalMessage } from '../event-manager';
import { EventManager } from '../event-manager';
import { OffscreenObserver } from '../offscreen-observer';
import { CanvasResizeObserver } from '../resize-observer';
import { type ScriptAudioCall, ScriptAudioPlayer } from '../script-audio';
import { listenForScriptDevice } from '../script-device';
import { type ScriptInputCall, scriptColor } from '../script-inputs';
import { checkScriptThreads, checkScriptThreadsUrl, type ScriptThreads } from '../script-threads';
import type {
  BezierPathSlotValue,
  ColorSlotValue,
  Config,
  GradientSlotValue,
  Layout,
  Manifest,
  Marker,
  Mode,
  RenderConfig,
  ScalarSlotValue,
  ScriptInputValue,
  SlotType,
  StateMachineConfig,
  TextSlotValue,
  Transform,
  VectorSlotValue,
} from '../types';
import { getDefaultDPR, getPointerPosition, handleOpenUrl, isElementInViewport, resolveImageSlotSrc } from '../utils';

import type { MethodParamsMap, MethodResultMap, RpcRequest, RpcResponse } from './types';
import { WorkerManager } from './worker-manager';

// Dedicated workers have no HTMLCanvasElement global.
function isHTMLCanvas(canvas: unknown): canvas is HTMLCanvasElement {
  return typeof HTMLCanvasElement !== 'undefined' && canvas instanceof HTMLCanvasElement;
}

function getCanvasSize(
  canvas: HTMLCanvasElement | OffscreenCanvas,
  devicePixelRatio: number,
): { height: number; width: number } {
  if (isHTMLCanvas(canvas)) {
    const { height: clientHeight, width: clientWidth } = canvas.getBoundingClientRect();

    if (clientHeight !== 0 && clientWidth !== 0) {
      return { width: clientWidth * devicePixelRatio, height: clientHeight * devicePixelRatio };
    }
  }

  return { width: canvas.width, height: canvas.height };
}

function generateUniqueId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substr(2, 9);
}

interface CanvasRegistryEntry {
  destroyTimer: ReturnType<typeof setTimeout> | null;
  facade: DotLottieWorker;
  instanceId: string;
  workerId: string;
}

export interface DotLottieInstanceState {
  activeAnimationId: string | undefined;
  activeThemeId: string | undefined;
  autoplay: boolean;
  backgroundColor: string;
  currentFrame: number;
  duration: number;
  isFrozen: boolean;
  isLoaded: boolean;
  isPaused: boolean;
  isPlaying: boolean;
  isReady: boolean;
  isScriptRunning: boolean;
  isStopped: boolean;
  layout: Layout | undefined;
  loop: boolean;
  loopCount: number;
  manifest: Manifest | null;
  marker: string | undefined;
  markers: Marker[];
  mode: Mode;
  renderConfig: RenderConfig;
  segment: [number, number] | undefined;
  speed: number;
  totalFrames: number;
  useFrameInterpolation: boolean;
  volume: number;
}

// Not static fields: ES2020 down-levels those to top-level side effects, breaking tree-shaking.
let workerManagerSingleton: WorkerManager | null = null;

function workerManager(): WorkerManager {
  workerManagerSingleton ??= new WorkerManager((worker) => {
    if (workerWasmUrl) {
      worker.postMessage(createRpcRequest('setWasmUrl', { url: workerWasmUrl }));
    }

    if (workerScriptThreads) worker.postMessage(createRpcRequest('setScriptThreads', workerScriptThreads));

    workerFonts?.forEach((fontSource, fontName) => {
      worker.postMessage(createRpcRequest('registerFont', { fontName, fontSource }));
    });
  });

  return workerManagerSingleton;
}

function createRpcRequest<T extends keyof MethodParamsMap>(method: T, params: MethodParamsMap[T]): RpcRequest<T> {
  return {
    id: `dotlottie-request-${generateUniqueId()}`,
    method,
    params,
  };
}

let workerWasmUrl = '';
let workerScriptThreads: ScriptThreads | undefined;
let workerFonts: Map<string, string | ArrayBuffer | Uint8Array> | undefined;

const canvasRegistry = new Map<HTMLCanvasElement, CanvasRegistryEntry>();

let warnedAboutAssetResolver = false;

// A blob: worker has no usable base URL, so relative paths must be resolved here.
function resolveUrl(url: string): string {
  if (typeof document === 'undefined') return url;

  try {
    return new URL(url, document.baseURI).href;
  } catch {
    return url;
  }
}

/**
 * Functions are not structured-cloneable, so an `assetResolver` crossing the worker
 * boundary would throw `DataCloneError` and the animation would never load.
 * @param config - The config about to cross the worker boundary
 * @returns The config without `assetResolver`, warning once when one was dropped
 */
function toWorkerConfig<T extends { assetResolver?: unknown; src?: string }>(config: T): Omit<T, 'assetResolver'> {
  const { assetResolver, ...rest } = config;

  if (assetResolver !== undefined && !warnedAboutAssetResolver) {
    warnedAboutAssetResolver = true;
    console.warn(
      '[dotlottie-web] `assetResolver` is not supported by DotLottieWorker and has been ignored: ' +
        'a resolver must run synchronously, which is not possible across the worker boundary. ' +
        'Use `DotLottie` instead if the animation references assets it does not embed.',
    );
  }

  if (typeof rest.src === 'string') {
    return { ...rest, src: resolveUrl(rest.src) };
  }

  return rest;
}

/**
 * Worker-based DotLottie player that offloads animation processing to a Web Worker thread.
 * Use this for better performance when rendering multiple animations or to keep the main thread responsive.
 * All methods are async (return Promises) due to worker communication. Requires HTMLCanvasElement or OffscreenCanvas.
 */
export class DotLottieWorker {
  private readonly _eventManager = new EventManager();

  private _id: string;

  private readonly _workerId: string;

  private readonly _worker: Worker;

  private _canvas: HTMLCanvasElement | OffscreenCanvas | null;

  private _dotLottieInstanceState: DotLottieInstanceState = {
    loopCount: 0,
    markers: [],
    autoplay: false,
    backgroundColor: '',
    currentFrame: 0,
    duration: 0,
    loop: false,
    mode: 'forward',
    segment: [0, 0],
    speed: 1,
    volume: 1,
    totalFrames: 0,
    isLoaded: false,
    isPlaying: false,
    isPaused: false,
    isStopped: true,
    isFrozen: false,
    useFrameInterpolation: false,
    renderConfig: {
      devicePixelRatio: getDefaultDPR(),
    },
    activeAnimationId: '',
    activeThemeId: '',
    layout: undefined,
    marker: '',
    isReady: false,
    isScriptRunning: false,
    manifest: null,
  };

  private _created: boolean = false;

  private _creating: Promise<void> | null = null;

  private _retired: boolean = false;

  // Bound event listeners for state machine
  private _boundOnClick: ((event: MouseEvent) => void) | null = null;

  private _boundOnPointerUp: ((event: PointerEvent) => void) | null = null;

  private _boundOnPointerDown: ((event: PointerEvent) => void) | null = null;

  private _boundOnPointerMove: ((event: PointerEvent) => void) | null = null;

  private _boundOnPointerEnter: ((event: PointerEvent) => void) | null = null;

  private _boundOnPointerLeave: ((event: PointerEvent) => void) | null = null;

  private _captureInput = false;

  private _stopScriptDevice: (() => void) | null = null;

  // What was set for a script before the worker was told to make the player, and null from then on.
  private _earlyScriptInputs: ScriptInputCall[] | null = [];

  // Until the first message of this facade is posted, which the others are to go after.
  private _opening: Promise<void> | null = null;

  private _scriptAudio: ScriptAudioPlayer | null = null;

  private _pendingConfig: Config | null = null;

  /**
   * Creates a worker-based DotLottie player instance that runs in a separate thread.
   * Use workerId to share a worker across multiple animations for better resource management.
   * @param config - Configuration with optional workerId to share worker threads
   * @throws Error if canvas is not HTMLCanvasElement or OffscreenCanvas
   */
  public constructor(config: Config & { workerId?: string }) {
    if (config.canvas) {
      const isOffscreenCanvas = typeof OffscreenCanvas !== 'undefined' && config.canvas instanceof OffscreenCanvas;

      if (!isHTMLCanvas(config.canvas) && !isOffscreenCanvas) {
        throw new Error('Worker-based DotLottie requires HTMLCanvasElement or OffscreenCanvas');
      }
    }
    // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
    this._canvas = (config.canvas as HTMLCanvasElement | OffscreenCanvas) ?? null;

    this._id = `dotlottie-${generateUniqueId()}`;
    this._workerId = config.workerId || 'defaultWorker';

    // creates or gets the worker
    this._worker = workerManager().getWorker(this._workerId);

    workerManager().assignAnimationToWorker(this._id, this._workerId);

    const fullConfig = {
      ...config,
      renderConfig: {
        ...config.renderConfig,
        devicePixelRatio: config.renderConfig?.devicePixelRatio || getDefaultDPR(),
        // freezeOnOffscreen is true by default to prevent unnecessary rendering when the canvas is offscreen
        freezeOnOffscreen: config.renderConfig?.freezeOnOffscreen ?? true,
      },
    };

    this._pendingConfig = fullConfig;

    // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
    if (this._canvas) {
      this._create(fullConfig);
      this._pendingConfig = null;
    }

    workerManager().registerEventHandler(
      this._id,
      // eslint-disable-next-line @typescript-eslint/no-misused-promises
      this._handleWorkerEvent.bind(this),
    );
  }

  private async _handleWorkerEvent(event: MessageEvent): Promise<void> {
    if (this._retired) return;

    const audio = event.data as RpcResponse<'onScriptAudio'>;

    if (audio.method === 'onScriptAudio') {
      if (audio.result.instanceId === this._id) this._playScriptAudio(audio.result.call);

      return;
    }

    const inputs = event.data as RpcResponse<'onScriptInputChanges'>;

    if (inputs.method === 'onScriptInputChanges') {
      if (inputs.result.instanceId === this._id) {
        for (const change of inputs.result.changes) {
          this._eventManager.dispatch({ type: 'scriptInputChange', ...change });
        }
      }

      return;
    }

    const rpcResponse: RpcResponse<
      | 'onComplete'
      | 'onLoad'
      | 'onDestroy'
      | 'onUnfreeze'
      | 'onFrame'
      | 'onRender'
      | 'onFreeze'
      | 'onPause'
      | 'onPlay'
      | 'onStop'
      | 'onLoadError'
      | 'onRenderError'
      | 'onReady'
      | 'onLoop'
      | 'onScriptError'
      | 'onStateMachineStart'
      | 'onStateMachineStop'
      | 'onStateMachineTransition'
      | 'onStateMachineStateEntered'
      | 'onStateMachineStateExit'
      | 'onStateMachineCustomEvent'
      | 'onStateMachineError'
      | 'onStateMachineBooleanInputValueChange'
      // eslint-disable-next-line no-secrets/no-secrets
      | 'onStateMachineNumericInputValueChange'
      | 'onStateMachineStringInputValueChange'
      | 'onStateMachineInputFired'
      | 'onStateMachineInternalMessage'
    > = event.data;

    if (!rpcResponse.id) {
      if (rpcResponse.method === 'onLoad' && rpcResponse.result.instanceId === this._id) {
        await this._updateDotLottieInstanceState();
        this._eventManager.dispatch(rpcResponse.result.event);

        if (IS_BROWSER && this._canvas instanceof HTMLCanvasElement) {
          if (this._dotLottieInstanceState.renderConfig.freezeOnOffscreen) {
            OffscreenObserver.observe(this._canvas, this);

            // Check if canvas is initially offscreen and freeze if necessary
            if (!isElementInViewport(this._canvas)) {
              await this.freeze();
            }
          }

          if (this._dotLottieInstanceState.renderConfig.autoResize) {
            CanvasResizeObserver.observe(this._canvas, this);
          }
        }
      }

      if (rpcResponse.method === 'onComplete' && rpcResponse.result.instanceId === this._id) {
        await this._updateDotLottieInstanceState();
        this._eventManager.dispatch(rpcResponse.result.event);
      }

      if (rpcResponse.method === 'onDestroy' && rpcResponse.result.instanceId === this._id) {
        this._eventManager.dispatch(rpcResponse.result.event);
      }

      if (rpcResponse.method === 'onUnfreeze' && rpcResponse.result.instanceId === this._id) {
        await this._updateDotLottieInstanceState();
        this._dotLottieInstanceState.isFrozen = false;
        this._eventManager.dispatch(rpcResponse.result.event);
      }

      if (rpcResponse.method === 'onFrame' && rpcResponse.result.instanceId === this._id) {
        this._dotLottieInstanceState.currentFrame = (rpcResponse.result.event as FrameEvent).currentFrame;
        this._eventManager.dispatch(rpcResponse.result.event);
      }

      if (rpcResponse.method === 'onRender' && rpcResponse.result.instanceId === this._id) {
        this._eventManager.dispatch(rpcResponse.result.event);
      }

      if (rpcResponse.method === 'onFreeze' && rpcResponse.result.instanceId === this._id) {
        await this._updateDotLottieInstanceState();
        this._eventManager.dispatch(rpcResponse.result.event);
      }

      if (rpcResponse.method === 'onPause' && rpcResponse.result.instanceId === this._id) {
        await this._updateDotLottieInstanceState();
        this._eventManager.dispatch(rpcResponse.result.event);
      }

      if (rpcResponse.method === 'onPlay' && rpcResponse.result.instanceId === this._id) {
        await this._updateDotLottieInstanceState();
        this._eventManager.dispatch(rpcResponse.result.event);
      }

      if (rpcResponse.method === 'onStop' && rpcResponse.result.instanceId === this._id) {
        await this._updateDotLottieInstanceState();
        this._eventManager.dispatch(rpcResponse.result.event);
      }

      if (rpcResponse.method === 'onLoadError' && rpcResponse.result.instanceId === this._id) {
        await this._updateDotLottieInstanceState();
        this._eventManager.dispatch(rpcResponse.result.event);
      }

      if (rpcResponse.method === 'onRenderError' && rpcResponse.result.instanceId === this._id) {
        // Dont update the instance, since the Core crashed its no long accessible. Calling _updateDotLottieInstanceState will cause it to hang indefinitely.
        this._eventManager.dispatch(rpcResponse.result.event);
      }

      if (rpcResponse.method === 'onReady' && rpcResponse.result.instanceId === this._id) {
        await this._updateDotLottieInstanceState();
        this._eventManager.dispatch(rpcResponse.result.event);
      }

      if (rpcResponse.method === 'onLoop' && rpcResponse.result.instanceId === this._id) {
        await this._updateDotLottieInstanceState();
        this._eventManager.dispatch(rpcResponse.result.event);
      }

      if (rpcResponse.method === 'onScriptError' && rpcResponse.result.instanceId === this._id) {
        await this._updateDotLottieInstanceState();
        this._eventManager.dispatch(rpcResponse.result.event);
      }

      if (rpcResponse.method === 'onStateMachineStart' && rpcResponse.result.instanceId === this._id) {
        await this._updateDotLottieInstanceState();
        this._setupStateMachineListeners();
        this._eventManager.dispatch(rpcResponse.result.event);
      }

      if (rpcResponse.method === 'onStateMachineStop' && rpcResponse.result.instanceId === this._id) {
        await this._updateDotLottieInstanceState();
        this._cleanupStateMachineListeners();
        this._eventManager.dispatch(rpcResponse.result.event);
      }

      if (rpcResponse.method === 'onStateMachineTransition' && rpcResponse.result.instanceId === this._id) {
        await this._updateDotLottieInstanceState();
        this._eventManager.dispatch(rpcResponse.result.event);
      }

      if (rpcResponse.method === 'onStateMachineStateEntered' && rpcResponse.result.instanceId === this._id) {
        await this._updateDotLottieInstanceState();
        this._eventManager.dispatch(rpcResponse.result.event);
      }

      if (rpcResponse.method === 'onStateMachineStateExit' && rpcResponse.result.instanceId === this._id) {
        await this._updateDotLottieInstanceState();
        this._eventManager.dispatch(rpcResponse.result.event);
      }

      if (rpcResponse.method === 'onStateMachineCustomEvent' && rpcResponse.result.instanceId === this._id) {
        await this._updateDotLottieInstanceState();
        this._eventManager.dispatch(rpcResponse.result.event);
      }

      if (rpcResponse.method === 'onStateMachineError' && rpcResponse.result.instanceId === this._id) {
        await this._updateDotLottieInstanceState();
        this._eventManager.dispatch(rpcResponse.result.event);
      }

      if (
        rpcResponse.method === 'onStateMachineBooleanInputValueChange' &&
        rpcResponse.result.instanceId === this._id
      ) {
        await this._updateDotLottieInstanceState();
        this._eventManager.dispatch(rpcResponse.result.event);
      }

      if (
        // eslint-disable-next-line no-secrets/no-secrets
        rpcResponse.method === 'onStateMachineNumericInputValueChange' &&
        rpcResponse.result.instanceId === this._id
      ) {
        await this._updateDotLottieInstanceState();
        this._eventManager.dispatch(rpcResponse.result.event);
      }

      if (rpcResponse.method === 'onStateMachineStringInputValueChange' && rpcResponse.result.instanceId === this._id) {
        await this._updateDotLottieInstanceState();
        this._eventManager.dispatch(rpcResponse.result.event);
      }

      if (rpcResponse.method === 'onStateMachineInputFired' && rpcResponse.result.instanceId === this._id) {
        await this._updateDotLottieInstanceState();
        this._eventManager.dispatch(rpcResponse.result.event);
      }

      if (rpcResponse.method === 'onStateMachineInternalMessage' && rpcResponse.result.instanceId === this._id) {
        await this._updateDotLottieInstanceState();

        const internalEvent = rpcResponse.result.event as StateMachineInternalMessage;

        if (internalEvent.message.startsWith('OpenUrl: ')) {
          handleOpenUrl(internalEvent.message);
        }
      }
    }
  }

  private _create(config: Config): Promise<void> {
    const creating = this._createInstance(config).finally(() => {
      if (this._creating === creating) this._creating = null;
    });

    this._creating = creating;

    return creating;
  }

  private async _createInstance(config: Config): Promise<void> {
    const canvas = this._canvas;

    if (!canvas) {
      return;
    }

    this._captureInput = config.captureInput ?? false;

    let offscreen: OffscreenCanvas;

    if (isHTMLCanvas(canvas)) {
      const entry = canvasRegistry.get(canvas);

      if (entry && entry.workerId === this._workerId) {
        await this._adopt(entry, config);

        return;
      }

      // A registered canvas with a different workerId falls through: an OffscreenCanvas
      // cannot move between workers, so the transfer below throws as before.
      offscreen = canvas.transferControlToOffscreen();

      canvasRegistry.set(canvas, {
        destroyTimer: null,
        facade: this,
        instanceId: this._id,
        workerId: this._workerId,
      });
    } else {
      offscreen = canvas;
    }

    const { instanceId } = await this._open((scriptInputs) =>
      this._post(
        'create',
        {
          instanceId: this._id,
          scriptInputs,
          config: {
            ...toWorkerConfig(config),
            canvas: offscreen as unknown as HTMLCanvasElement,
          },
          ...getCanvasSize(canvas, config.renderConfig?.devicePixelRatio || getDefaultDPR()),
        },
        [offscreen],
      ),
    );

    if (instanceId !== this._id) {
      throw new Error('Instance ID mismatch');
    }

    // This facade may have been destroyed or replaced while the create RPC was in flight.
    if (this._retired) return;

    this._created = true;

    await this._updateDotLottieInstanceState();
  }

  /*
    Takes over the worker-side instance registered for this canvas instead of
    re-transferring the canvas (impossible per spec). Reuses the previous instanceId,
    so the constructor's registerEventHandler call overwrites the previous facade's
    handler in WorkerManager.
  */
  private async _adopt(entry: CanvasRegistryEntry, config: Config): Promise<void> {
    if (entry.destroyTimer !== null) {
      clearTimeout(entry.destroyTimer);
      entry.destroyTimer = null;
    } else {
      entry.facade._retire();
    }

    workerManager().unassignAnimationFromWorker(this._id);
    this._id = entry.instanceId;
    workerManager().assignAnimationToWorker(this._id, this._workerId);
    entry.facade = this;

    this._created = true;

    const { canvas: _adoptedCanvas, ...loadConfig } = toWorkerConfig(config);

    await this._open((scriptInputs) => this._post('load', { config: loadConfig, instanceId: this._id, scriptInputs }));
    await this._updateDotLottieInstanceState();
  }

  /*
    Makes this facade inert without touching the worker-side instance. Dispatches a
    synthetic 'destroy' event so listeners still observe it.
  */
  private _retire(): void {
    this._retired = true;

    if (!this._created) return;

    this._created = false;

    this._stopListeningForScript();
    this._scriptAudio?.end();
    this._cleanupStateMachineListeners();
    this._eventManager.dispatch({ type: 'destroy' });
    this._eventManager.removeAllEventListeners();

    if (IS_BROWSER && this._canvas instanceof HTMLCanvasElement) {
      OffscreenObserver.unobserve(this._canvas);
      CanvasResizeObserver.unobserve(this._canvas);
    }
  }

  public get loopCount(): number {
    return this._dotLottieInstanceState.loopCount;
  }

  public get isLoaded(): boolean {
    return this._dotLottieInstanceState.isLoaded;
  }

  public get isPlaying(): boolean {
    return this._dotLottieInstanceState.isPlaying;
  }

  /**
   * Indicates whether a script is running, over the animation or by itself.
   * It runs until it fails, is unloaded, or other content is loaded, also while the animation is paused.
   */
  public get isScriptRunning(): boolean {
    return this._dotLottieInstanceState.isScriptRunning;
  }

  public get isPaused(): boolean {
    return this._dotLottieInstanceState.isPaused;
  }

  public get isStopped(): boolean {
    return this._dotLottieInstanceState.isStopped;
  }

  public get currentFrame(): number {
    return this._dotLottieInstanceState.currentFrame;
  }

  public get isFrozen(): boolean {
    return this._dotLottieInstanceState.isFrozen;
  }

  public get totalFrames(): number {
    return this._dotLottieInstanceState.totalFrames;
  }

  public get segment(): [number, number] | undefined {
    return this._dotLottieInstanceState.segment;
  }

  public get speed(): number {
    return this._dotLottieInstanceState.speed;
  }

  public get volume(): number {
    return this._dotLottieInstanceState.volume;
  }

  public get duration(): number {
    return this._dotLottieInstanceState.duration;
  }

  public get isReady(): boolean {
    return this._dotLottieInstanceState.isReady;
  }

  public get mode(): Mode {
    return this._dotLottieInstanceState.mode;
  }

  public get canvas(): HTMLCanvasElement | OffscreenCanvas | null {
    return this._canvas;
  }

  /**
   * Sets the canvas element for rendering in the worker thread.
   * Cannot change canvas after worker instance is created with a different canvas.
   * @param canvas - HTMLCanvasElement or OffscreenCanvas to render to
   * @returns Promise that resolves when canvas has been set
   * @throws Error if canvas is not HTMLCanvasElement or OffscreenCanvas
   * @throws Error if trying to change canvas after instance is already created
   */
  public async setCanvas(canvas: HTMLCanvasElement | OffscreenCanvas): Promise<void> {
    const isOffscreenCanvas = typeof OffscreenCanvas !== 'undefined' && canvas instanceof OffscreenCanvas;

    if (!isHTMLCanvas(canvas) && !isOffscreenCanvas) {
      throw new Error('Worker-based DotLottie requires HTMLCanvasElement or OffscreenCanvas');
    }

    if (this._retired || this._canvas === canvas) return;

    if (this._created && this._canvas !== null) {
      throw new Error('Cannot change canvas after worker instance is already created with a different canvas.');
    }

    this._canvas = canvas;

    if (!this._created && this._pendingConfig) {
      await this._create(this._pendingConfig);
      this._pendingConfig = null;
    }
  }

  public get autoplay(): boolean {
    return this._dotLottieInstanceState.autoplay;
  }

  public get backgroundColor(): string {
    return this._dotLottieInstanceState.backgroundColor;
  }

  public get loop(): boolean {
    return this._dotLottieInstanceState.loop;
  }

  public get useFrameInterpolation(): boolean {
    return this._dotLottieInstanceState.useFrameInterpolation;
  }

  public get renderConfig(): RenderConfig {
    return this._dotLottieInstanceState.renderConfig;
  }

  public get manifest(): Manifest | null {
    return this._dotLottieInstanceState.manifest;
  }

  public get activeAnimationId(): string | undefined {
    return this._dotLottieInstanceState.activeAnimationId;
  }

  public get marker(): string | undefined {
    return this._dotLottieInstanceState.marker;
  }

  public get activeThemeId(): string | undefined {
    return this._dotLottieInstanceState.activeThemeId;
  }

  public get layout(): Layout | undefined {
    return this._dotLottieInstanceState.layout;
  }

  /**
   * Starts or resumes animation playback in the worker thread.
   * Updates the internal playback state (e.g., isPlaying) to reflect that playback has started.
   * @returns Promise that resolves when playback has started and state has been updated
   */
  public async play(): Promise<void> {
    if (!this._created) return;

    await this._sendMessage('play', { instanceId: this._id });
    await this._updateDotLottieInstanceState();

    /*
      Check if the canvas is offscreen and freezing is enabled
      If freezeOnOffscreen is true and the canvas is currently outside the viewport,
      we immediately freeze the animation to avoid unnecessary rendering and performance overhead.
    */
    if (
      IS_BROWSER &&
      this._canvas instanceof HTMLCanvasElement &&
      this._dotLottieInstanceState.renderConfig.freezeOnOffscreen &&
      !isElementInViewport(this._canvas)
    ) {
      await this.freeze();
    }
  }

  /**
   * Pauses animation playback in the worker thread.
   * Awaits worker response before resolving. Updates isPaused state to true.
   * @returns Promise that resolves when playback has paused
   */
  public async pause(): Promise<void> {
    if (!this._created) return;

    await this._sendMessage('pause', { instanceId: this._id });
    await this._updateDotLottieInstanceState();
  }

  /**
   * Stops animation playback and resets to start frame in the worker thread.
   * Awaits worker response before resolving. Updates isStopped state to true.
   * @returns Promise that resolves when playback has stopped
   */
  public async stop(): Promise<void> {
    if (!this._created) return;

    await this._sendMessage('stop', { instanceId: this._id });
    await this._updateDotLottieInstanceState();
  }

  /**
   * Changes the animation playback speed in the worker thread.
   * Awaits worker response before resolving.
   * @param speed - Playback speed multiplier (e.g., 2 for 2x speed, 0.5 for half speed)
   * @returns Promise that resolves when speed has been updated
   */
  public async setSpeed(speed: number): Promise<void> {
    if (!this._created) return;

    await this._sendMessage('setSpeed', { instanceId: this._id, speed });
    await this._updateDotLottieInstanceState();
  }

  /**
   * Sets the audio volume in the worker thread. Kept across loads.
   * @param volume - From 0 (muted) to 1 (full); values outside are clamped
   * @returns Promise that resolves when the volume has been updated
   */
  public async setVolume(volume: number): Promise<void> {
    if (!this._created) return;

    await this._sendMessage('setVolume', { instanceId: this._id, volume });
    await this._updateDotLottieInstanceState();
  }

  public async setMode(mode: Mode): Promise<void> {
    if (!this._created) return;

    await this._sendMessage('setMode', { instanceId: this._id, mode });
    await this._updateDotLottieInstanceState();
  }

  public async setFrame(frame: number): Promise<void> {
    if (!this._created) return;

    await this._sendMessage('setFrame', { frame, instanceId: this._id });
    await this._updateDotLottieInstanceState();
  }

  public async setSegment(start: number, end: number): Promise<void> {
    if (!this._created) return;

    await this._sendMessage('setSegment', { instanceId: this._id, segment: [start, end] });
    await this._updateDotLottieInstanceState();
  }

  public async resetSegment(): Promise<void> {
    if (!this._created) return;

    await this._sendMessage('resetSegment', { instanceId: this._id });
    await this._updateDotLottieInstanceState();
  }

  public async setRenderConfig(renderConfig: RenderConfig): Promise<void> {
    if (!this._created) return;

    const { devicePixelRatio, freezeOnOffscreen, quality, ...restConfig } = renderConfig;
    const wasFreezingOffscreen = this._dotLottieInstanceState.renderConfig.freezeOnOffscreen ?? true;

    await this._sendMessage('setRenderConfig', {
      instanceId: this._id,
      renderConfig: {
        ...this._dotLottieInstanceState.renderConfig,
        ...restConfig,
        // devicePixelRatio is a special case, it should be set to the default value if it's not provided
        devicePixelRatio: devicePixelRatio || getDefaultDPR(),
        freezeOnOffscreen: freezeOnOffscreen ?? this._dotLottieInstanceState.renderConfig.freezeOnOffscreen ?? true,
        ...(quality !== undefined && { quality }),
      },
    });

    await this._updateDotLottieInstanceState();

    if (IS_BROWSER && this._canvas instanceof HTMLCanvasElement) {
      if (this._dotLottieInstanceState.renderConfig.autoResize) {
        CanvasResizeObserver.observe(this._canvas, this);
      } else {
        CanvasResizeObserver.unobserve(this._canvas);
      }

      if (this._dotLottieInstanceState.renderConfig.freezeOnOffscreen) {
        OffscreenObserver.observe(this._canvas, this);

        // Check if canvas is currently offscreen and freeze if necessary
        if (!isElementInViewport(this._canvas)) {
          await this.freeze();
        }
      } else {
        OffscreenObserver.unobserve(this._canvas);
        // If offscreen freezing is being disabled, unfreeze to resume rendering.
        // Otherwise leave a manual freeze() untouched.
        if (wasFreezingOffscreen && this._dotLottieInstanceState.isFrozen) {
          await this.unfreeze();
        }
      }
    }
  }

  public async setUseFrameInterpolation(useFrameInterpolation: boolean): Promise<void> {
    if (!this._created) return;

    await this._sendMessage('setUseFrameInterpolation', { instanceId: this._id, useFrameInterpolation });
    await this._updateDotLottieInstanceState();
  }

  public async setTheme(themeId: string): Promise<boolean> {
    if (!this._created) return false;

    const result = await this._sendMessage('setTheme', { instanceId: this._id, themeId });

    await this._updateDotLottieInstanceState();

    return result;
  }

  /**
   * Dynamically loads a new animation in the worker thread, replacing the current one.
   * Awaits worker response before resolving. Stops current playback and cleans up resources.
   * @param config - Configuration for the new animation (all Config properties except canvas)
   * @returns Promise that resolves when animation has been loaded
   */
  public async load(config: Omit<Config, 'canvas'>): Promise<void> {
    if (!this._created && this._creating) await this._creating;

    if (this._retired) return;

    if (!this._created) {
      if (this._pendingConfig) {
        this._pendingConfig = {
          ...this._pendingConfig,
          ...config,
        };
      }

      return;
    }

    this._stopListeningForScript();
    this._captureInput = config.captureInput ?? false;

    await this._sendMessage('load', { config: toWorkerConfig(config), instanceId: this._id });
    await this._updateDotLottieInstanceState();
  }

  public async setLoop(loop: boolean): Promise<void> {
    if (!this._created) return;

    await this._sendMessage('setLoop', { instanceId: this._id, loop });
    await this._updateDotLottieInstanceState();
  }

  /**
   * Sets the number of additional times to replay the animation after the first play in the worker thread.
   * Requires loop to be true. A value of 0 means infinite replays; a positive value n means
   * the animation plays a total of n + 1 times (initial play + n replays).
   * @param loopCount - Number of additional replays (0 = infinite, 1 = plays twice, 2 = plays three times, etc.)
   * @returns Promise that resolves when loopCount has been updated
   */
  public async setLoopCount(loopCount: number): Promise<void> {
    if (!this._created) return;

    await this._sendMessage('setLoopCount', { instanceId: this._id, loopCount });
    await this._updateDotLottieInstanceState();
  }

  /**
   * Recalculates and updates canvas dimensions in the worker thread.
   * Awaits worker response before resolving. Call when canvas container size changes.
   * @returns Promise that resolves when resize has completed
   */
  public async resize(): Promise<void> {
    if (!this._created || !this._canvas) return;

    const { height, width } = getCanvasSize(
      this._canvas,
      this._dotLottieInstanceState.renderConfig.devicePixelRatio || getDefaultDPR(),
    );

    await this._sendMessage('resize', { height, instanceId: this._id, width });
    await this._updateDotLottieInstanceState();
  }

  /**
   * Cleans up and destroys the player instance in the worker thread, releasing resources.
   * The facade becomes inert immediately; the worker-side teardown is deferred one
   * macrotask so an immediate re-create on the same canvas (React StrictMode remount)
   * can adopt the worker-side instance instead of re-transferring the canvas.
   * @returns Promise that resolves when the facade has been made inert
   */
  public async destroy(): Promise<void> {
    if (this._retired || (!this._created && !this._creating)) return;

    // The worker handles create synchronously, so a destroy posted to the same
    // worker runs after create even if its reply has not arrived yet.

    const canvas = this._canvas;
    const entry = isHTMLCanvas(canvas) ? canvasRegistry.get(canvas) : undefined;

    this._retire();

    if (entry && entry.facade === this) {
      entry.destroyTimer = setTimeout(() => {
        canvasRegistry.delete(canvas as HTMLCanvasElement);
        void this._finalizeDestroy();
      }, 0);
    } else {
      await this._finalizeDestroy();
    }
  }

  private async _finalizeDestroy(): Promise<void> {
    workerManager().unregisterEventHandler(this._id);
    workerManager().unassignAnimationFromWorker(this._id);
    await this._sendMessage('destroy', { instanceId: this._id });
  }

  public async freeze(): Promise<void> {
    if (!this._created) return;

    await this._sendMessage('freeze', { instanceId: this._id });
    await this._updateDotLottieInstanceState();
  }

  public async unfreeze(): Promise<void> {
    if (!this._created) return;

    await this._sendMessage('unfreeze', { instanceId: this._id });
    await this._updateDotLottieInstanceState();
  }

  public async setBackgroundColor(backgroundColor: string): Promise<void> {
    if (!this._created) return;

    await this._sendMessage('setBackgroundColor', { instanceId: this._id, backgroundColor });
    await this._updateDotLottieInstanceState();
  }

  public async loadAnimation(animationId: string): Promise<void> {
    if (!this._created) return;

    await this._sendMessage('loadAnimation', { animationId, instanceId: this._id });
    await this._updateDotLottieInstanceState();
  }

  /**
   * Starts a script of the loaded dotLottie file, over the animation or by itself. It replaces the
   * one that runs. Use this to choose one, or with autoplayScripts set to false.
   * If it cannot be started a 'scriptError' event says why, and then none runs.
   * @param scriptId - ID of the script to start (must exist in the manifest)
   * @returns Promise of whether the script was started
   */
  public async loadScript(scriptId: string): Promise<boolean> {
    if (!this._created) return false;

    const started = await this._sendMessage('loadScript', { instanceId: this._id, scriptId });

    await this._updateDotLottieInstanceState();

    return started;
  }

  /**
   * Stops the script that runs, if there is one, and clears what it drew.
   */
  public async unloadScript(): Promise<void> {
    if (!this._created) return;

    await this._sendMessage('unloadScript', { instanceId: this._id });
    await this._updateDotLottieInstanceState();
  }

  /**
   * Sets a number that the script has as an input. The script has it in its next frame.
   *
   * Inputs that are set while no script runs are kept for the next one, which has them from its
   * start on: set a saved game, say, right after the player is made. While a script runs, what it
   * does not have as an input, or not of this kind, or only as a readonly one, is not set.
   * @param id - ID of the input, as in the manifest
   * @param value - The number
   * @returns Promise of whether it was set
   */
  public async setScriptNumber(id: string, value: number): Promise<boolean> {
    return this._setScriptInput(['number', id, value]);
  }

  /**
   * Sets an input of the script that is on or off. See setScriptNumber().
   * @param id - ID of the input, as in the manifest
   * @param value - Whether it is on
   * @returns Promise of whether it was set
   */
  public async setScriptBoolean(id: string, value: boolean): Promise<boolean> {
    return this._setScriptInput(['boolean', id, value]);
  }

  /**
   * Sets an input of the script that is a color. See setScriptNumber().
   * @param id - ID of the input, as in the manifest
   * @param value - `'#RRGGBB'`, `'#RRGGBBAA'` or a number, `0xRRGGBBAA`
   * @returns Promise of whether it was set
   */
  public async setScriptColor(id: string, value: number | string): Promise<boolean> {
    return this._setScriptInput(['color', id, scriptColor(value)]);
  }

  /**
   * Sets an input of the script that is one of some options. See setScriptNumber().
   * @param id - ID of the input, as in the manifest
   * @param value - The `value` of the option
   * @returns Promise of whether it was set
   */
  public async setScriptChoice(id: string, value: number): Promise<boolean> {
    return this._setScriptInput(['choice', id, value]);
  }

  /**
   * Sets an input of the script that is a text. See setScriptNumber().
   * @param id - ID of the input, as in the manifest
   * @param value - The text
   * @returns Promise of whether it was set
   */
  public async setScriptText(id: string, value: string): Promise<boolean> {
    return this._setScriptInput(['text', id, value]);
  }

  /**
   * Sets an input of the script that is a list of numbers. See setScriptNumber().
   * @param id - ID of the input, as in the manifest
   * @param value - The numbers
   * @returns Promise of whether it was set
   */
  public async setScriptNumbers(id: string, value: ArrayLike<number>): Promise<boolean> {
    return this._setScriptInput(['numbers', id, Float32Array.from(value)]);
  }

  /**
   * Fires a trigger of the script. See setScriptNumber().
   * @param id - ID of the input, as in the manifest
   * @returns Promise of whether it was fired
   */
  public async fireScriptTrigger(id: string): Promise<boolean> {
    return this._setScriptInput(['trigger', id]);
  }

  /**
   * What an input of the running script is now, whoever set it. A color is a number, `0xRRGGBBAA`.
   * To hear of what the script sets, listen to 'scriptInputChange'.
   * @param id - ID of the input, as in the manifest
   * @returns Promise of the value, undefined if the script that runs has no such input
   */
  public async scriptInput(id: string): Promise<ScriptInputValue | undefined> {
    if (!this._created) return undefined;

    return this._sendMessage('scriptInput', { id, instanceId: this._id });
  }

  private async _setScriptInput(input: ScriptInputCall): Promise<boolean> {
    if (this._retired) return false;
    if (!this._earlyScriptInputs) return this._sendMessage('setScriptInput', { input, instanceId: this._id });

    this._earlyScriptInputs.push(input);

    return true;
  }

  /*
    Posts the first message of this facade, at the end of the turn that made it, with what was set
    for a script in that turn: a file that is there already starts its script before the worker
    reads another message. All else that is sent in that turn goes after it.
  */
  private async _open<T>(send: (scriptInputs: ScriptInputCall[]) => Promise<T>): Promise<T> {
    let opened = (): void => {};

    this._opening = new Promise((resolve) => {
      opened = resolve;
    });

    await Promise.resolve();

    const scriptInputs = this._earlyScriptInputs ?? [];

    this._earlyScriptInputs = null;

    try {
      return send(scriptInputs);
    } finally {
      // It is posted, and only its answer is not there yet.
      this._opening = null;
      opened();
    }
  }

  public async setLayout(layout: Layout): Promise<void> {
    if (!this._created) return;

    await this._sendMessage('setLayout', { instanceId: this._id, layout });
    await this._updateDotLottieInstanceState();
  }

  // #region Slots API

  public async setSlots(slots: Record<string, unknown>): Promise<void> {
    if (!this._created) return;

    await this._sendMessage('setSlots', { instanceId: this._id, slots });
  }

  public async getSlotIds(): Promise<string[]> {
    if (!this._created) return [];

    return this._sendMessage('getSlotIds', { instanceId: this._id });
  }

  public async getSlotType(slotId: string): Promise<SlotType | undefined> {
    if (!this._created) return undefined;

    return this._sendMessage('getSlotType', { instanceId: this._id, slotId });
  }

  public async getSlot(slotId: string): Promise<unknown> {
    if (!this._created) return undefined;

    return this._sendMessage('getSlot', { instanceId: this._id, slotId });
  }

  public async getSlots(): Promise<Record<string, unknown>> {
    if (!this._created) return {};

    return this._sendMessage('getSlots', { instanceId: this._id });
  }

  public async setColorSlot(slotId: string, value: ColorSlotValue): Promise<boolean> {
    if (!this._created) return false;

    return this._sendMessage('setColorSlot', { instanceId: this._id, slotId, value });
  }

  public async setScalarSlot(slotId: string, value: ScalarSlotValue): Promise<boolean> {
    if (!this._created) return false;

    return this._sendMessage('setScalarSlot', { instanceId: this._id, slotId, value });
  }

  public async setVectorSlot(slotId: string, value: VectorSlotValue): Promise<boolean> {
    if (!this._created) return false;

    return this._sendMessage('setVectorSlot', { instanceId: this._id, slotId, value });
  }

  public async setGradientSlot(slotId: string, value: GradientSlotValue, colorStopCount: number): Promise<boolean> {
    if (!this._created) return false;

    return this._sendMessage('setGradientSlot', { instanceId: this._id, slotId, value, colorStopCount });
  }

  public async setBezierPathSlot(slotId: string, value: BezierPathSlotValue): Promise<boolean> {
    if (!this._created) return false;

    return this._sendMessage('setBezierPathSlot', { instanceId: this._id, slotId, value });
  }

  public async setTextSlot(slotId: string, value: TextSlotValue): Promise<boolean> {
    if (!this._created) return false;

    return this._sendMessage('setTextSlot', { instanceId: this._id, slotId, value });
  }

  /**
   * Set an image slot to a custom source.
   *
   * `http(s)://` URLs are fetched on the main thread and inlined as a `data:` URI before being
   * sent to the worker, since the WASM renderer can only decode embedded images. `data:` URIs
   * and package-relative file names are passed through unchanged.
   * @param slotId - The image slot ID to set
   * @param src - The image source: a `data:` URI, an `http(s)://` URL, or a package `i/` file name
   * @returns true if successful
   */
  public async setImageSlot(slotId: string, src: string): Promise<boolean> {
    if (!this._created) return false;

    const resolvedSrc = await resolveImageSlotSrc(src);

    return this._sendMessage('setImageSlot', { instanceId: this._id, slotId, src: resolvedSrc });
  }

  public async resetSlot(slotId: string): Promise<boolean> {
    if (!this._created) return false;

    return this._sendMessage('resetSlot', { instanceId: this._id, slotId });
  }

  public async clearSlot(slotId: string): Promise<boolean> {
    if (!this._created) return false;

    return this._sendMessage('clearSlot', { instanceId: this._id, slotId });
  }

  public async resetSlots(): Promise<boolean> {
    if (!this._created) return false;

    return this._sendMessage('resetSlots', { instanceId: this._id });
  }

  public async clearSlots(): Promise<boolean> {
    if (!this._created) return false;

    return this._sendMessage('clearSlots', { instanceId: this._id });
  }

  // #endregion

  private async _updateDotLottieInstanceState(): Promise<void> {
    if (!this._created) return;

    const result = await this._sendMessage('getDotLottieInstanceState', { instanceId: this._id });

    this._dotLottieInstanceState = result.state;
    this._updateScriptDevice();
  }

  /** Listens to the canvas while a script runs, and only then. */
  private _updateScriptDevice(): void {
    if (!this._created || !this.isScriptRunning) {
      this._stopListeningForScript();
    } else if (IS_BROWSER && isHTMLCanvas(this._canvas)) {
      this._stopScriptDevice ??= listenForScriptDevice(this._canvas, this._captureInput, (events) => {
        this._sendMessage('addScriptDeviceEvents', { events, instanceId: this._id }).catch(() => {});
      });
    }
  }

  /** The worker cannot make a sound, so what the script plays there is played here. */
  private _playScriptAudio([name, ...args]: ScriptAudioCall): void {
    if (typeof AudioContext === 'undefined') return;

    this._scriptAudio ??= new ScriptAudioPlayer();

    const call = this._scriptAudio[name] as (...given: typeof args) => boolean | undefined;

    if (call.apply(this._scriptAudio, args)) {
      this._sendMessage('repeatScriptAudio', { instanceId: this._id }).catch(() => {});
    }
  }

  private _stopListeningForScript(): void {
    this._stopScriptDevice?.();
    this._stopScriptDevice = null;
  }

  public markers(): Marker[] {
    return this._dotLottieInstanceState.markers;
  }

  public async setMarker(marker: string): Promise<void> {
    if (!this._created) return;

    await this._sendMessage('setMarker', { instanceId: this._id, marker });
    await this._updateDotLottieInstanceState();
  }

  public async setThemeData(themeData: string): Promise<boolean> {
    if (!this._created) return false;

    const loaded = await this._sendMessage('setThemeData', { instanceId: this._id, themeData });

    await this._updateDotLottieInstanceState();

    return loaded;
  }

  public async setViewport(x: number, y: number, width: number, height: number): Promise<boolean> {
    if (!this._created) return false;

    return this._sendMessage('setViewport', { x, y, width, height, instanceId: this._id });
  }

  public async animationSize(): Promise<{ height: number; width: number }> {
    if (!this._created) return { height: 0, width: 0 };

    return this._sendMessage('animationSize', { instanceId: this._id });
  }

  public async setTransform(transform: Transform): Promise<boolean> {
    if (!this._created) return false;

    return this._sendMessage('setTransform', { instanceId: this._id, transform });
  }

  public async getTransform(): Promise<Transform | undefined> {
    if (!this._created) return undefined;

    return this._sendMessage('getTransform', { instanceId: this._id });
  }

  private async _sendMessage<T extends keyof MethodParamsMap>(
    method: T,
    params: MethodParamsMap[T],
    transfer?: Transferable[],
  ): Promise<MethodResultMap[T]> {
    if (this._opening) await this._opening;

    return this._post(method, params, transfer);
  }

  private async _post<T extends keyof MethodParamsMap>(
    method: T,
    params: MethodParamsMap[T],
    transfer?: Transferable[],
  ): Promise<MethodResultMap[T]> {
    const rpcRequest = createRpcRequest(method, params);

    return new Promise((resolve, reject) => {
      workerManager().registerRpcReplyHandler(rpcRequest.id, (event: MessageEvent) => {
        workerManager().unregisterRpcReplyHandler(rpcRequest.id);

        const rpcResponse: RpcResponse<T> = event.data;

        if (rpcResponse.error) {
          reject(new Error(`Failed to execute method ${method}: ${rpcResponse.error}`));
        } else {
          resolve(rpcResponse.result);
        }
      });

      this._worker.postMessage(rpcRequest, transfer || []);
    });
  }

  public addEventListener<T extends EventType>(type: T, listener: EventListener<T>): void {
    this._eventManager.addEventListener(type, listener);
  }

  public removeEventListener<T extends EventType>(type: T, listener?: EventListener<T>): void {
    this._eventManager.removeEventListener(type, listener);
  }

  /**
   * Configures the URL the worker loads the WASM module from.
   * Call this before constructing any `DotLottieWorker` instance.
   *
   * An explicit URL disables the built-in jsdelivr/unpkg fallback, so a failure to load
   * from it surfaces as a `loadError`. Relative URLs are resolved against the page.
   * @param url - URL pointing to the dotlottie WASM file
   */
  public static setWasmUrl(url: string): void {
    if (typeof url !== 'string' || url.trim() === '') {
      throw new TypeError('setWasmUrl() expects a non-empty URL string');
    }

    workerWasmUrl = resolveUrl(url);

    // New workers receive the current URL during initialization.
    workerManager().broadcastMessage(createRpcRequest('setWasmUrl', { url: workerWasmUrl }));
  }

  /**
   * Limits how many threads the scripts of all players of a worker use, the one that they draw on
   * included. Unless this is called it is as many as there are cores, up to 8. With 1, scripts do
   * the jobs of a frame on the thread that draws. Their workers have one thread at least.
   *
   * Call this before creating any player instances.
   * @param count - The most threads to use
   */
  public static setScriptThreads(count: number): void {
    checkScriptThreads(count);
    workerScriptThreads = { ...workerScriptThreads, count };
    workerManager().broadcastMessage(createRpcRequest('setScriptThreads', workerScriptThreads));
  }

  /**
   * Has the threads of scripts loaded from a self-hosted copy of `dotlottie.script-threads.js`,
   * for a page whose Content-Security-Policy allows no `blob:` in `worker-src`. Without it such a
   * page still runs scripts, but on the thread that draws, where their workers hold up frames.
   *
   * The file is shipped as `@lottiefiles/dotlottie-web/dotlottie.script-threads.js`, has to be of
   * the same version as the player, and must be served from the same origin as the page. Call this
   * before creating any player instances.
   * @param url - URL pointing to the self-hosted file
   */
  public static setScriptThreadsUrl(url: string): void {
    checkScriptThreadsUrl(url);
    workerScriptThreads = { ...workerScriptThreads, url: resolveUrl(url) };
    workerManager().broadcastMessage(createRpcRequest('setScriptThreads', workerScriptThreads));
  }

  /**
   * Point the worker to a self-hosted copy of `dotlottie.worker.js` so the
   * library creates `new Worker(url)` instead of a `blob:` URL.
   *
   * This is required when the page's Content-Security-Policy does not allow
   * `worker-src: blob:`. Call this before creating any `DotLottieWorker`
   * instances — workers already running are unaffected.
   *
   * The file is shipped as `@lottiefiles/dotlottie-web/dotlottie.worker.js`
   * and must be served from the same origin as the page. A URL-hosted worker
   * inherits the page's CSP, so pair this with `setWasmUrl()` unless
   * `connect-src` allows the jsdelivr/unpkg CDNs.
   *
   * @param url - URL pointing to the self-hosted worker script
   */
  public static setWorkerUrl(url: string): void {
    if (typeof url !== 'string' || url.trim() === '') {
      throw new TypeError('setWorkerUrl() expects a non-empty URL string');
    }

    globalThis.__dotLottieWorkerUrl = url;
  }

  /**
   * @experimental
   *
   * Register a custom font for use in animations in current and future worker contexts.
   * @param fontName - The name of the font to register
   * @param fontSource - Either a URL string to fetch the font, or ArrayBuffer/Uint8Array of font data
   * @returns Promise<boolean> - true if the registration was saved and sent to any existing workers
   */
  public static async registerFont(fontName: string, fontSource: string | ArrayBuffer | Uint8Array): Promise<boolean> {
    try {
      const savedSource = structuredClone(fontSource);

      workerManager().broadcastMessage(createRpcRequest('registerFont', { fontName, fontSource }));
      (workerFonts ??= new Map()).set(fontName, savedSource);

      // Broadcast replies do not report whether individual workers registered the font.
      return true;
    } catch (error) {
      console.error(`Error broadcasting registerFont for "${fontName}":`, error);

      return false;
    }
  }

  /**
   * @experimental
   * Load a state machine by ID
   * @param stateMachineId - The ID of the state machine to load
   * @returns true if the state machine was loaded successfully
   */
  public async stateMachineLoad(stateMachineId: string): Promise<boolean> {
    if (!this._created) return false;

    const result = await this._sendMessage('stateMachineLoad', { instanceId: this._id, stateMachineId });

    await this._updateDotLottieInstanceState();

    return result;
  }

  /**
   * @experimental
   * Load a state machine from data string
   * @param stateMachineData - The state machine data as a string
   * @returns true if the state machine was loaded successfully
   */
  public async stateMachineLoadData(stateMachineData: string): Promise<boolean> {
    if (!this._created) return false;

    const result = await this._sendMessage('stateMachineLoadData', { instanceId: this._id, stateMachineData });

    await this._updateDotLottieInstanceState();

    return result;
  }

  /**
   * @experimental
   * Start the state machine
   * @returns true if the state machine was started successfully
   */
  public async stateMachineStart(): Promise<boolean> {
    if (!this._created) return false;

    const started = await this._sendMessage('stateMachineStart', { instanceId: this._id });

    if (started) {
      this._setupStateMachineListeners();
      await this._updateDotLottieInstanceState();
    }

    return started;
  }

  /**
   * @experimental
   * Stop the state machine
   * @returns true if the state machine was stopped successfully
   */
  public async stateMachineStop(): Promise<boolean> {
    if (!this._created) return false;

    this._cleanupStateMachineListeners();

    return this._sendMessage('stateMachineStop', { instanceId: this._id });
  }

  /**
   * @experimental
   * Set a numeric input value for the state machine
   * @param name - The name of the numeric input
   * @param value - The numeric value to set
   * @returns true if the input was set successfully
   */
  public async stateMachineSetNumericInput(name: string, value: number): Promise<boolean> {
    if (!this._created) return false;

    return this._sendMessage('stateMachineSetNumericInput', { instanceId: this._id, name, value });
  }

  /**
   * @experimental
   * Set a boolean input value for the state machine
   * @param name - The name of the boolean input
   * @param value - The boolean value to set
   * @returns true if the input was set successfully
   */
  public async stateMachineSetBooleanInput(name: string, value: boolean): Promise<boolean> {
    if (!this._created) return false;

    return this._sendMessage('stateMachineSetBooleanInput', { instanceId: this._id, name, value });
  }

  /**
   * @experimental
   * Set the state machine config
   * @param config - The state machine config
   */
  public async stateMachineSetConfig(config: StateMachineConfig | null): Promise<void> {
    if (!this._created) return;

    this._sendMessage('stateMachineSetConfig', { instanceId: this._id, config });
  }

  /**
   * @experimental
   * Set a string input value for the state machine
   * @param name - The name of the string input
   * @param value - The string value to set
   * @returns true if the input was set successfully
   */
  public async stateMachineSetStringInput(name: string, value: string): Promise<boolean> {
    if (!this._created) return false;

    return this._sendMessage('stateMachineSetStringInput', { instanceId: this._id, name, value });
  }

  /**
   * @experimental
   * Get a numeric input value from the state machine
   * @param name - The name of the numeric input
   * @returns The numeric value or undefined if not found
   */
  public async stateMachineGetNumericInput(name: string): Promise<number | undefined> {
    if (!this._created) return undefined;

    return this._sendMessage('stateMachineGetNumericInput', { instanceId: this._id, name });
  }

  /**
   * @experimental
   * Get a boolean input value from the state machine
   * @param name - The name of the boolean input
   * @returns The boolean value or undefined if not found
   */
  public async stateMachineGetBooleanInput(name: string): Promise<boolean | undefined> {
    if (!this._created) return undefined;

    return this._sendMessage('stateMachineGetBooleanInput', { instanceId: this._id, name });
  }

  /**
   * @experimental
   * Get a string input value from the state machine
   * @param name - The name of the string input
   * @returns The string value or undefined if not found
   */
  public async stateMachineGetStringInput(name: string): Promise<string | undefined> {
    if (!this._created) return undefined;

    return this._sendMessage('stateMachineGetStringInput', { instanceId: this._id, name });
  }

  /**
   * @experimental
   * Get all inputs
   * @returns All input keys, followed by their type
   */
  public async stateMachineGetInputs(): Promise<string[] | undefined> {
    if (!this._created) return undefined;

    return this._sendMessage('stateMachineGetInputs', { instanceId: this._id });
  }

  /**
   * @experimental
   * Fire an event in the state machine
   * @param name - The name of the event to fire
   */
  public async stateMachineFireEvent(name: string): Promise<void> {
    if (!this._created) return;

    this._sendMessage('stateMachineFireEvent', { instanceId: this._id, name });
  }

  /**
   * @experimental
   * Get the current status of the state machine
   * @returns The current status of the state machine as a string
   */
  public async stateMachineGetStatus(): Promise<string> {
    if (!this._created) return '';

    return this._sendMessage('stateMachineGetStatus', { instanceId: this._id });
  }

  /**
   * @experimental
   * Get the current state of the state machine
   * @returns The current state of the state machine as a string
   */
  public async stateMachineGetCurrentState(): Promise<string> {
    if (!this._created) return '';

    return this._sendMessage('stateMachineGetCurrentState', { instanceId: this._id });
  }

  /**
   * @experimental
   * Get the active state machine ID
   * @returns The active state machine ID as a string
   */
  public async stateMachineGetActiveId(): Promise<string> {
    if (!this._created) return '';

    return this._sendMessage('stateMachineGetActiveId', { instanceId: this._id });
  }

  /**
   * @experimental
   * @deprecated The engine no longer supports this. It does nothing and returns false.
   * @param state - The state to override to
   * @param immediate - Whether to immediately transition to the state
   * @returns Promise of false
   */
  public async stateMachineOverrideState(state: string, immediate: boolean = false): Promise<boolean> {
    if (!this._created) return false;

    return this._sendMessage('stateMachineOverrideState', { instanceId: this._id, state, immediate });
  }

  /**
   * @experimental
   * Reset a state machine input to the initial value from its definition
   * @param name - The name of the input to reset
   */
  public async stateMachineResetInput(name: string): Promise<void> {
    if (!this._created) return;

    await this._sendMessage('stateMachineResetInput', { instanceId: this._id, name });
  }

  /**
   * @experimental
   * Set the seed used by the state machine's random number generator
   * @param seed - The seed value to use
   * @returns true if the seed was set successfully
   */
  public async stateMachineSetSeed(seed: number): Promise<boolean> {
    if (!this._created) return false;

    return this._sendMessage('stateMachineSetSeed', { instanceId: this._id, seed });
  }

  /**
   * @experimental
   * Get a specific state machine by ID
   * @param stateMachineId - The ID of the state machine to get
   * @returns The state machine data as a string
   */
  public async stateMachineGet(stateMachineId: string): Promise<string> {
    if (!this._created) return '';

    return this._sendMessage('stateMachineGet', { instanceId: this._id, stateMachineId });
  }

  /**
   * @experimental
   * Get the list of state machine listeners
   * @returns Array of listener names
   */
  public async stateMachineGetListeners(): Promise<string[]> {
    if (!this._created) return [];

    return this._sendMessage('stateMachineGetListeners', { instanceId: this._id });
  }

  /**
   * @experimental
   * Post a click event to the state machine
   * @param x - The x coordinate of the click
   * @param y - The y coordinate of the click
   * @returns The event result or undefined
   */
  public async stateMachinePostClickEvent(x: number, y: number): Promise<void> {
    if (!this._created) return undefined;

    return this._sendMessage('stateMachinePostClickEvent', { instanceId: this._id, x, y });
  }

  /**
   * @experimental
   * Post a pointer up event to the state machine
   * @param x - The x coordinate of the pointer
   * @param y - The y coordinate of the pointer
   * @returns The event result or undefined
   */
  public async stateMachinePostPointerUpEvent(x: number, y: number): Promise<void> {
    if (!this._created) return undefined;

    return this._sendMessage('stateMachinePostPointerUpEvent', { instanceId: this._id, x, y });
  }

  /**
   * @experimental
   * Post a pointer down event to the state machine
   * @param x - The x coordinate of the pointer
   * @param y - The y coordinate of the pointer
   * @returns The event result or undefined
   */
  public async stateMachinePostPointerDownEvent(x: number, y: number): Promise<void> {
    if (!this._created) return undefined;

    return this._sendMessage('stateMachinePostPointerDownEvent', { instanceId: this._id, x, y });
  }

  /**
   * @experimental
   * Post a pointer move event to the state machine
   * @param x - The x coordinate of the pointer
   * @param y - The y coordinate of the pointer
   * @returns The event result or undefined
   */
  public async stateMachinePostPointerMoveEvent(x: number, y: number): Promise<void> {
    if (!this._created) return undefined;

    return this._sendMessage('stateMachinePostPointerMoveEvent', { instanceId: this._id, x, y });
  }

  /**
   * @experimental
   * Post a pointer enter event to the state machine
   * @param x - The x coordinate of the pointer
   * @param y - The y coordinate of the pointer
   * @returns The event result or undefined
   */
  public async stateMachinePostPointerEnterEvent(x: number, y: number): Promise<void> {
    if (!this._created) return undefined;

    return this._sendMessage('stateMachinePostPointerEnterEvent', { instanceId: this._id, x, y });
  }

  /**
   * @experimental
   * Post a pointer exit event to the state machine
   * @param x - The x coordinate of the pointer
   * @param y - The y coordinate of the pointer
   * @returns The event result or undefined
   */
  public async stateMachinePostPointerExitEvent(x: number, y: number): Promise<void> {
    if (!this._created) return undefined;

    return this._sendMessage('stateMachinePostPointerExitEvent', { instanceId: this._id, x, y });
  }

  private _onClick(event: MouseEvent): void {
    const position = getPointerPosition(event);

    if (position) {
      this._sendMessage('stateMachinePostClickEvent', { instanceId: this._id, x: position.x, y: position.y });
    }
  }

  private _onPointerUp(event: PointerEvent): void {
    const position = getPointerPosition(event);

    if (position) {
      this._sendMessage('stateMachinePostPointerUpEvent', { instanceId: this._id, x: position.x, y: position.y });
    }
  }

  private _onPointerDown(event: PointerEvent): void {
    const position = getPointerPosition(event);

    if (position) {
      this._sendMessage('stateMachinePostPointerDownEvent', { instanceId: this._id, x: position.x, y: position.y });
    }
  }

  private _onPointerMove(event: PointerEvent): void {
    const position = getPointerPosition(event);

    if (position) {
      this._sendMessage('stateMachinePostPointerMoveEvent', { instanceId: this._id, x: position.x, y: position.y });
    }
  }

  private _onPointerEnter(event: PointerEvent): void {
    const position = getPointerPosition(event);

    if (position) {
      this._sendMessage('stateMachinePostPointerEnterEvent', { instanceId: this._id, x: position.x, y: position.y });
    }
  }

  private _onPointerLeave(event: PointerEvent): void {
    const position = getPointerPosition(event);

    if (position) {
      this._sendMessage('stateMachinePostPointerExitEvent', { instanceId: this._id, x: position.x, y: position.y });
    }
  }

  private async _setupStateMachineListeners(): Promise<void> {
    if (IS_BROWSER && this._canvas instanceof HTMLCanvasElement && this.isLoaded) {
      const listeners = await this._sendMessage('stateMachineGetListeners', { instanceId: this._id });

      if (listeners.length === 0) {
        return;
      }

      // Clean up any existing listeners first
      this._cleanupStateMachineListeners();

      if (listeners.includes('Click')) {
        this._boundOnClick = this._onClick.bind(this);
        this._canvas.addEventListener('click', this._boundOnClick);
      }

      if (listeners.includes('PointerUp')) {
        this._boundOnPointerUp = this._onPointerUp.bind(this);
        this._canvas.addEventListener('pointerup', this._boundOnPointerUp);
      }

      if (listeners.includes('PointerDown')) {
        this._boundOnPointerDown = this._onPointerDown.bind(this);
        this._canvas.addEventListener('pointerdown', this._boundOnPointerDown);
      }

      if (listeners.includes('PointerMove')) {
        this._boundOnPointerMove = this._onPointerMove.bind(this);
        this._canvas.addEventListener('pointermove', this._boundOnPointerMove);
      }

      if (listeners.includes('PointerEnter')) {
        this._boundOnPointerEnter = this._onPointerEnter.bind(this);
        this._canvas.addEventListener('pointerenter', this._boundOnPointerEnter);
      }

      if (listeners.includes('PointerExit')) {
        this._boundOnPointerLeave = this._onPointerLeave.bind(this);
        this._canvas.addEventListener('pointerleave', this._boundOnPointerLeave);
      }
    }
  }

  private _cleanupStateMachineListeners(): void {
    if (IS_BROWSER && this._canvas instanceof HTMLCanvasElement) {
      if (this._boundOnClick) {
        this._canvas.removeEventListener('click', this._boundOnClick);
        this._boundOnClick = null;
      }
      if (this._boundOnPointerUp) {
        this._canvas.removeEventListener('pointerup', this._boundOnPointerUp);
        this._boundOnPointerUp = null;
      }
      if (this._boundOnPointerDown) {
        this._canvas.removeEventListener('pointerdown', this._boundOnPointerDown);
        this._boundOnPointerDown = null;
      }
      if (this._boundOnPointerMove) {
        this._canvas.removeEventListener('pointermove', this._boundOnPointerMove);
        this._boundOnPointerMove = null;
      }
      if (this._boundOnPointerEnter) {
        this._canvas.removeEventListener('pointerenter', this._boundOnPointerEnter);
        this._boundOnPointerEnter = null;
      }
      if (this._boundOnPointerLeave) {
        this._canvas.removeEventListener('pointerleave', this._boundOnPointerLeave);
        this._boundOnPointerLeave = null;
      }
    }
  }
}
