/* eslint-disable no-warning-comments */
import { AnimationFrameManager } from './animation-frame-manager';
import { BYTES_PER_PIXEL, IS_BROWSER, PACKAGE_NAME, PACKAGE_VERSION } from './constants';
import init, {
  Mode as CoreMode,
  Status as CoreStatus,
  DotLottiePlayerWasm,
  register_font,
  set_script_threads,
  set_script_threads_url,
} from './core/dotlottie-player';
import type { EventListener, EventType } from './event-manager';
import { EventManager } from './event-manager';
import { OffscreenObserver } from './offscreen-observer';
import { CanvasResizeObserver } from './resize-observer';
import { type ScriptAudio, ScriptAudioPlayer } from './script-audio';
import {
  listenForScriptDevice,
  releasedScriptDevice,
  type ScriptDeviceEvent,
  scriptDeviceEventAge,
} from './script-device';
import { type ScriptInputCall, scriptColor, setScriptInput } from './script-inputs';
import { applyScriptThreads, chooseScriptThreads, chooseScriptThreadsUrl } from './script-threads';
import type {
  AssetResolver,
  BezierPath,
  BezierPathSlotValue,
  ColorSlotValue,
  Config,
  Data,
  Fit,
  GradientSlotValue,
  Layout,
  Manifest,
  Marker,
  Mode,
  RenderConfig,
  RenderSurface,
  ScalarSlotValue,
  ScriptInputValue,
  SlotType,
  StateMachineConfig,
  TextSlotValue,
  Theme,
  Transform,
  VectorSlotValue,
} from './types';
import {
  getDefaultDPR,
  getPointerPosition,
  handleOpenUrl,
  hexStringToRGBAFloats,
  isDotLottie,
  isElementInViewport,
  isLottie,
  resolveImageSlotSrc,
} from './utils';
import { createWasmLoader } from './wasm-loader';

let dotLottieWasmLoaderSingleton: ReturnType<typeof createWasmLoader> | null = null;

function dotLottieWasmLoader(): ReturnType<typeof createWasmLoader> {
  dotLottieWasmLoaderSingleton ??= createWasmLoader(
    init,
    `https://cdn.jsdelivr.net/npm/${PACKAGE_NAME}@${PACKAGE_VERSION}/dist/dotlottie-player.wasm`,
    `https://unpkg.com/${PACKAGE_NAME}@${PACKAGE_VERSION}/dist/dotlottie-player.wasm`,
    {
      primaryUrl: `https://cdn.jsdelivr.net/npm/${PACKAGE_NAME}@${PACKAGE_VERSION}/dist/dotlottie-player.simd.wasm`,
      backupUrl: `https://unpkg.com/${PACKAGE_NAME}@${PACKAGE_VERSION}/dist/dotlottie-player.simd.wasm`,
    },
  );

  return dotLottieWasmLoaderSingleton;
}

// ── Mode conversion helpers ──────────────────────────────────────────────────

const modeToCore = (mode: Mode): CoreMode => {
  switch (mode) {
    case 'reverse':
      return CoreMode.Reverse;

    case 'bounce':
      return CoreMode.Bounce;

    case 'reverse-bounce':
      return CoreMode.ReverseBounce;

    default:
      return CoreMode.Forward;
  }
};

const coreToMode = (mode: CoreMode): Mode => {
  switch (mode) {
    case CoreMode.Reverse:
      return 'reverse';

    case CoreMode.Bounce:
      return 'bounce';

    case CoreMode.ReverseBounce:
      return 'reverse-bounce';

    default:
      return 'forward';
  }
};

// ── Fit string helpers ───────────────────────────────────────────────────────

const fitToString = (fit: string): Fit => {
  switch (fit) {
    case 'contain':
      return 'contain';

    case 'cover':
      return 'cover';

    case 'fill':
      return 'fill';

    case 'fit-height':
      return 'fit-height';

    case 'fit-width':
      return 'fit-width';

    case 'none':
      return 'none';

    default:
      return 'contain';
  }
};

export class DotLottie {
  protected _canvas: HTMLCanvasElement | OffscreenCanvas | RenderSurface | null = null;

  private _pendingLoad: { data?: Data; dataPromise?: Promise<string | ArrayBuffer> | null; src?: string } | null = null;

  // Replacement requested before the core exists. Applied once wasm is ready so
  // it replaces the constructor animation instead of being dropped.
  private _queuedLoad: Omit<Config, 'canvas'> | null = null;

  private _srcFetchAbort: AbortController | null = null;

  // Constructor prefetch that a queued load for the same src may take over.
  private _reusablePrefetch: { abort: AbortController; promise: Promise<string | ArrayBuffer>; src: string } | null =
    null;

  private _initialSrc: string | null = null;

  private _loadGeneration = 0;

  protected _context: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D | null = null;

  // What is loaded, for a player that may have to load it again: see `_loadAgain`.
  private _dataToKeep: Data | null = null;

  /** The script that the app chose, null if none is to run, and undefined for the file's own. */
  private _scriptId: string | null | undefined = undefined;

  private readonly _eventManager: EventManager;

  private _animationFrameId: number | null = null;

  private readonly _frameManager: AnimationFrameManager;

  private readonly _boundAnimationLoop: (time: number) => void;

  protected _dotLottieCore: DotLottiePlayerWasm | null = null;

  private _stateMachineId: string = '';

  private _themeId: string = '';

  private _animationId: string = '';

  private _stateMachineConfig: StateMachineConfig | null = null;

  private _isStateMachineRunning: boolean = false;

  protected _renderConfig: RenderConfig = {};

  private _isFrozen: boolean = false;

  private _backgroundColor: string | null = null;

  private _volume: number = 1;

  private _lastFrameTime: number | null = null;

  // Bound event listeners for state machine
  private _boundOnClick: ((event: MouseEvent) => void) | null = null;

  private _boundOnPointerUp: ((event: PointerEvent) => void) | null = null;

  private _boundOnPointerDown: ((event: PointerEvent) => void) | null = null;

  private _boundOnPointerMove: ((event: PointerEvent) => void) | null = null;

  private _boundOnPointerEnter: ((event: PointerEvent) => void) | null = null;

  private _boundOnPointerLeave: ((event: PointerEvent) => void) | null = null;

  private _bufferMismatchCount = 0;

  private _lastExpectedBufferSize = 0;

  private _cachedImageData: ImageData | null = null;

  private _cachedImageDataBuffer: ArrayBufferLike | null = null;

  private _cachedImageDataByteOffset = 0;

  private _marker: string = '';

  private _segment: [number, number] | null = null;

  private _captureInput = false;

  // What happened since the last frame, for the script.
  private _scriptDeviceEvents: ScriptDeviceEvent[] = [];

  private _stopScriptDevice: (() => void) | null = null;

  // What was set for a script before there is an engine, which keeps it from then on. null once destroyed.
  private _earlyScriptInputs: ScriptInputCall[] | null = [];

  // A worker has none of its own.
  private _scriptAudio: ScriptAudio | null = typeof AudioContext === 'undefined' ? null : new ScriptAudioPlayer();

  /**
   * Creates a new DotLottie player instance for rendering Lottie animations.
   * Initializes the WASM module, event system, and loads animation if src or data is provided in config.
   * @param config - Configuration object specifying animation source, playback settings, and rendering options
   */
  public constructor(config: Config) {
    this._canvas = config.canvas ?? null;

    this._eventManager = new EventManager();
    this._frameManager = new AnimationFrameManager();
    this._boundAnimationLoop = this._animationLoop.bind(this);
    this._renderConfig = {
      ...config.renderConfig,
      devicePixelRatio: config.renderConfig?.devicePixelRatio || getDefaultDPR(),
      // freezeOnOffscreen is true by default to prevent unnecessary rendering when the canvas is offscreen
      freezeOnOffscreen: config.renderConfig?.freezeOnOffscreen ?? true,
    };

    if (config.volume !== undefined) this.setVolume(config.volume);

    const loadGeneration = this._loadGeneration;
    let srcPrefetch: Promise<string | ArrayBuffer> | null = null;

    if (config.src && !config.data) {
      this._srcFetchAbort = new AbortController();
      srcPrefetch = this._fetchData(config.src, this._srcFetchAbort.signal);
      // Errors surface via _loadFromSrc after 'ready'; this only avoids an unhandled rejection.
      srcPrefetch.catch(() => {});
      this._initialSrc = config.src;
    }

    this._initWasm()
      .then(() => {
        if (loadGeneration !== this._loadGeneration) return;

        this._dotLottieCore = this._createCore();

        // Apply config via individual setters
        this._dotLottieCore.set_autoplay(config.autoplay ?? false);
        this._dotLottieCore.set_loop(config.loop ?? false);
        this._dotLottieCore.set_loop_count(config.loopCount ?? 0);
        this._dotLottieCore.set_mode(modeToCore(config.mode ?? 'forward'));
        this._dotLottieCore.set_speed(config.speed ?? 1);
        this._dotLottieCore.set_use_frame_interpolation(config.useFrameInterpolation ?? true);
        if (config.segment && config.segment.length === 2) {
          this._segment = [config.segment[0] as number, config.segment[1] as number];
          this._dotLottieCore.set_segment(this._segment[0], this._segment[1]);
        }
        this._marker = config.marker ?? '';
        if (this._marker) {
          this._dotLottieCore.set_marker(this._marker);
        }
        this._dotLottieCore.set_layout(
          config.layout?.fit ?? 'contain',
          config.layout?.align?.[0] ?? 0.5,
          config.layout?.align?.[1] ?? 0.5,
        );
        this._applyAssetResolver(config.assetResolver ?? null);
        this._dotLottieCore.set_autoplay_scripts(config.autoplayScripts ?? true);
        this._dotLottieCore.set_script_audio(this._scriptAudio);
        this._captureInput = config.captureInput ?? false;
        for (const input of this._earlyScriptInputs?.splice(0) ?? []) setScriptInput(this._dotLottieCore, input);

        this._stateMachineId = config.stateMachineId ?? '';
        this._themeId = config.themeId ?? '';
        this._animationId = config.animationId ?? '';
        this._stateMachineConfig = config.stateMachineConfig ?? null;

        this._onCoreCreated();

        // Apply the default before ready listeners can load a replacement with its own color.
        if (config.backgroundColor) {
          this.setBackgroundColor(config.backgroundColor);
        }

        this._eventManager.dispatch({ type: 'ready' });

        // A ready listener can replace the initial animation or destroy the player.
        if (loadGeneration !== this._loadGeneration) return;

        const queuedLoad = this._queuedLoad;

        if (queuedLoad?.data || queuedLoad?.src) {
          this._queuedLoad = null;

          // Same src as the constructor: keep the prefetch running alongside wasm init.
          if (
            srcPrefetch &&
            this._srcFetchAbort &&
            !this._srcFetchAbort.signal.aborted &&
            !queuedLoad.data &&
            config.src &&
            queuedLoad.src === config.src
          ) {
            this._reusablePrefetch = { abort: this._srcFetchAbort, promise: srcPrefetch, src: config.src };
          }

          this.load(queuedLoad);

          return;
        }

        if (config.data) {
          if (this._canvas) {
            this._loadFromData(config.data);
          } else {
            this._pendingLoad = { data: config.data };
          }
        } else if (config.src) {
          if (this._canvas) {
            this._loadFromSrc(config.src, srcPrefetch);
          } else {
            this._pendingLoad = { src: config.src, dataPromise: srcPrefetch };
          }
        }
      })
      .catch((error) => {
        const superseded = loadGeneration !== this._loadGeneration;

        // A destroyed player is silent, but a replacement load may still be running.
        if (superseded && this._dotLottieCore === null) return;

        if (!superseded) this._invalidateAnimationLoad();

        const message = superseded ? 'Ready listener failed' : 'Failed to load wasm module';
        console.error(
          superseded ? '[dotlottie-web] Ready listener failed:' : '[dotlottie-web] Initialization failed:',
          error,
        );
        this._eventManager.dispatch({
          type: 'loadError',
          error: new Error(`${message}: ${error}`),
        });
      });
  }

  // ── Override hooks for subclasses ─────────────────────────────────────

  protected async _initWasm(): Promise<void> {
    return dotLottieWasmLoader().load();
  }

  protected _createCore(): DotLottiePlayerWasm {
    applyScriptThreads({ set_script_threads, set_script_threads_url });

    return new DotLottiePlayerWasm();
  }

  protected _onCoreCreated(): void {
    // No-op for software renderer. GPU renderers override to set GL/GPU context.
  }

  protected _setupTarget(width: number, height: number): boolean {
    if (!this._dotLottieCore) return false;

    return this._dotLottieCore.setup_sw_target(width, height);
  }

  /** Whether all that is loaded may have to be loaded again, as what it is drawn with can be lost. */
  protected _mayLoadAgain(): boolean {
    return false;
  }

  /**
   * Loads what is loaded once more, after `setUp` has given the engine another device: all that it
   * had on the last one is gone. It goes on from the same frame, with what the app has set since. A
   * script starts anew with the inputs it had. As for any load 'load' is dispatched.
   */
  protected _loadAgain(setUp: () => void): void {
    const core = this._dotLottieCore;
    const data = this._dataToKeep;

    if (!core) return;

    const status = core.status();
    const frame = core.current_frame();
    const marker = core.current_marker();
    const segment = [core.segment_start(), core.segment_end()] as const;
    const slots = core.get_slots_str();
    const scriptId = this._scriptId;
    const stateMachineId = this._stateMachineId;
    const autoplayScripts = core.autoplay_scripts();

    this._animationId = core.animation_id() ?? this._animationId;
    this._themeId = core.theme_id() ?? '';
    // The one that the engine has goes on in the state it is in, so none is loaded in its place.
    this._stateMachineId = '';
    this._stopAnimationLoop();
    core.unload();
    setUp();
    if (data !== null) {
      core.set_autoplay_scripts(autoplayScripts && scriptId === undefined);
      this._loadFromData(data);
      core.set_autoplay_scripts(autoplayScripts);
    }
    this._stateMachineId = stateMachineId;
    if (data === null || !this.isLoaded) return;

    if (scriptId) this.loadScript(scriptId);
    else this._scriptId = scriptId;
    if (marker) {
      core.set_marker(marker);
    } else {
      core.clear_marker();
      if (segment[0] !== core.segment_start() || segment[1] !== core.segment_end()) core.set_segment(...segment);
    }
    if (slots !== core.get_slots_str()) core.set_slots_str(slots);
    if (status === CoreStatus.Playing) core.play();
    else if (status === CoreStatus.Paused) core.pause();
    else core.stop();
    this.setFrame(frame);
    this._drainPlayerEvents();
    // Not if it is frozen, as before.
    this._startAnimationLoop();
  }

  // ── Event draining ─────────────────────────────────────────────────────

  private _drainPlayerEvents({ skipFrame = false }: { skipFrame?: boolean } = {}): void {
    if (!this._dotLottieCore) return;

    // Deferred callbacks must not read `event`: SWC <= 1.3.25 (Next.js 13.0.x) inlined the old
    // function-scoped `let evt` alias into them, so they read the loop's null terminator. See #932.
    for (;;) {
      const event = this._dotLottieCore.poll_event() as { type: string; frameNo?: number; loopCount?: number } | null;

      if (event == null) break;

      switch (event.type) {
        case 'Load':
          // the core drops a volume set before its first load
          this._dotLottieCore.set_audio_volume(this._volume);
          setTimeout(() => this._eventManager.dispatch({ type: 'load' }), 0);
          break;

        case 'LoadError':
          setTimeout(() => this._eventManager.dispatch({ type: 'loadError', error: new Error('failed to load') }), 0);
          break;

        case 'Play':
          queueMicrotask(() => this._eventManager.dispatch({ type: 'play' }));
          break;

        case 'Pause':
          queueMicrotask(() => this._eventManager.dispatch({ type: 'pause' }));
          break;

        case 'Stop':
          queueMicrotask(() => this._eventManager.dispatch({ type: 'stop' }));
          break;

        case 'Frame': {
          const currentFrame = event.frameNo ?? 0;

          if (!skipFrame) {
            queueMicrotask(() => this._eventManager.dispatch({ type: 'frame', currentFrame }));
          }
          break;
        }

        case 'Render': {
          const currentFrame = event.frameNo ?? 0;

          if (!skipFrame) {
            queueMicrotask(() => this._eventManager.dispatch({ type: 'render', currentFrame }));
          }
          break;
        }

        case 'Loop': {
          const loopCount = event.loopCount ?? 0;

          queueMicrotask(() => this._eventManager.dispatch({ type: 'loop', loopCount }));
          break;
        }

        case 'Complete':
          queueMicrotask(() => this._eventManager.dispatch({ type: 'complete' }));
          break;

        default:
          break;
      }
    }
  }

  private _discardPlayerEvents(): void {
    while (this._dotLottieCore?.poll_event() != null) {
      // Drop stale core events already reported with a more specific message.
    }
  }

  private _drainSmEvents(): void {
    if (!this._dotLottieCore) return;

    // Drain state machine events
    for (;;) {
      const event = this._dotLottieCore.sm_poll_event() as {
        type: string;
        previousState?: string;
        newState?: string;
        state?: string;
        message?: string;
        name?: string;
        oldValue?: unknown;
        newValue?: unknown;
      } | null;

      if (event == null) break;

      switch (event.type) {
        case 'Start':
          queueMicrotask(() => {
            this._isStateMachineRunning = true;
            this._eventManager.dispatch({ type: 'stateMachineStart' });
            this._startAnimationLoop();
          });
          break;

        case 'Stop':
          queueMicrotask(() => {
            this._isStateMachineRunning = false;
            this._eventManager.dispatch({ type: 'stateMachineStop' });
            if (!this._needsFrames()) {
              this._stopAnimationLoop();
            }
          });
          break;

        case 'CustomEvent':
          this._eventManager.dispatch({ type: 'stateMachineCustomEvent', eventName: event.message ?? '' });
          break;

        case 'BooleanInputChange':
          this._eventManager.dispatch({
            type: 'stateMachineBooleanInputValueChange',
            inputName: event.name ?? '',
            newValue: event.newValue as boolean,
            oldValue: event.oldValue as boolean,
          });
          break;

        case 'NumericInputChange':
          this._eventManager.dispatch({
            type: 'stateMachineNumericInputValueChange',
            inputName: event.name ?? '',
            newValue: event.newValue as number,
            oldValue: event.oldValue as number,
          });
          break;

        case 'StringInputChange':
          this._eventManager.dispatch({
            type: 'stateMachineStringInputValueChange',
            inputName: event.name ?? '',
            newValue: event.newValue as string,
            oldValue: event.oldValue as string,
          });
          break;

        case 'InputFired':
          this._eventManager.dispatch({ type: 'stateMachineInputFired', inputName: event.name ?? '' });
          break;

        case 'Transition':
          this._eventManager.dispatch({
            type: 'stateMachineTransition',
            fromState: event.previousState ?? '',
            toState: event.newState ?? '',
          });
          break;

        case 'StateEntered':
          this._eventManager.dispatch({ type: 'stateMachineStateEntered', state: event.state ?? '' });
          break;

        case 'StateExit':
          this._eventManager.dispatch({ type: 'stateMachineStateExit', state: event.state ?? '' });
          break;

        case 'Error':
          this._eventManager.dispatch({ type: 'stateMachineError', error: event.message ?? '' });
          break;

        default:
          break;
      }
    }

    // Drain internal events
    for (;;) {
      const internalEvt = this._dotLottieCore.sm_poll_internal_event() as { type: string; message?: string } | null;

      if (internalEvt == null) break;

      if (internalEvt.type === 'Message') {
        const message = internalEvt.message ?? '';

        if (IS_BROWSER && message.startsWith('OpenUrl: ')) {
          handleOpenUrl(message);
        } else {
          this._eventManager.dispatch({ type: 'stateMachineInternalMessage', message });
        }
      }
    }
  }

  // ── Private methods ────────────────────────────────────────────────────

  private _dispatchError(message: string): void {
    console.error(message);
    this._eventManager.dispatch({ type: 'loadError', error: new Error(message) });
  }

  private async _fetchData(src: string, signal: AbortSignal | null = null): Promise<string | ArrayBuffer> {
    const response = await fetch(src, { signal });

    if (!response.ok) {
      throw new Error(`Failed to fetch animation data from URL: ${src}. ${response.status}: ${response.statusText}`);
    }

    const data = await response.arrayBuffer();

    if (isDotLottie(data)) {
      return data;
    }

    // eslint-disable-next-line node/no-unsupported-features/node-builtins
    return new TextDecoder().decode(data);
  }

  private _loadFromData(data: Data): void {
    if (this._dotLottieCore === null) return;

    if (!this._canvas) {
      console.warn('[dotlottie-web] Cannot load animation without canvas. Call setCanvas() first.');

      return;
    }

    this._syncCanvasSize();
    this._setupTarget(this._canvas.width, this._canvas.height);

    let loaded = false;

    if (typeof data === 'string') {
      loaded = this._dotLottieCore.load_animation(data);

      if (!loaded && !isLottie(data)) {
        this._discardPlayerEvents();
        this._dispatchError(
          'Invalid Lottie JSON string: The provided string does not conform to the Lottie JSON format.',
        );

        return;
      }
    } else if (data instanceof ArrayBuffer) {
      if (!isDotLottie(data)) {
        this._dispatchError(
          'Invalid dotLottie ArrayBuffer: The provided ArrayBuffer does not conform to the dotLottie format.',
        );

        return;
      }
      loaded = this._dotLottieCore.load_dotlottie_data(new Uint8Array(data));

      // The core always loads the default animation, so switch after. Keep the default when the id is not in this file.
      if (
        loaded &&
        this._animationId &&
        this._dotLottieCore.animation_id() !== this._animationId &&
        this.manifest?.animations.some((animation) => animation.id === this._animationId)
      ) {
        this._discardPlayerEvents();
        loaded = this._dotLottieCore.load_animation_from_id(this._animationId);
      }
    } else if (typeof data === 'object') {
      if (!isLottie(data as Record<string, unknown>)) {
        this._dispatchError(
          'Invalid Lottie JSON object: The provided object does not conform to the Lottie JSON format.',
        );

        return;
      }
      loaded = this._dotLottieCore.load_animation(JSON.stringify(data));
    } else {
      this._dispatchError(
        `Unsupported data type for animation data. Expected:
          - string (Lottie JSON),
          - ArrayBuffer (dotLottie),
          - object (Lottie JSON).
          Received: ${typeof data}`,
      );

      return;
    }

    this._dataToKeep = loaded && this._mayLoadAgain() ? data : null;

    if (loaded) {
      this._scriptId = undefined;

      if (this._renderConfig.quality !== undefined) {
        this._dotLottieCore.set_quality(this._renderConfig.quality);
      }

      // The core clears the theme on every load.
      if (this._themeId) {
        this._dotLottieCore.set_theme(this._themeId);
      }

      // Drain any events produced by loading (Load/LoadError).
      // Skip stale Frame/Render events when marker or segment needs re-application since the
      // frame position from load_animation won't reflect those constraints.
      this._drainPlayerEvents({ skipFrame: !!this._marker || !!this._segment });

      // Re-apply marker and segment after load since they are reset by load_animation
      if (this._marker) {
        this._dotLottieCore.set_marker(this._marker);
      }
      if (this._segment) {
        this._dotLottieCore.set_segment(this._segment[0], this._segment[1]);
        // Seek to the segment's logical start frame based on mode so that the first
        // emitted frame event reflects the segment, not the loaded animation's frame 0.
        const mode = coreToMode(this._dotLottieCore.mode());
        const startFrame = mode === 'reverse' || mode === 'reverse-bounce' ? this._segment[1] : this._segment[0];

        this._dotLottieCore.set_frame(startFrame);
      }

      setTimeout(() => {
        // FIXME: frame is not triggered from the dotlottie-rs core
        this._eventManager.dispatch({
          type: 'frame',
          currentFrame: this.currentFrame,
        });
      }, 0);

      this._dotLottieCore.render();
      this._drainPlayerEvents();

      this._draw();

      // What came while this was loaded was for the script before.
      this._scriptDeviceEvents = [];
      this._reportScriptError();
      this._updateScriptDevice();

      if (this._stateMachineId) {
        const smLoaded = this.stateMachineLoad(this._stateMachineId);

        if (smLoaded) {
          const smStarted = this.stateMachineStart();

          if (smStarted) {
            this._startAnimationLoop();
          }
        }
      } else if (this._dotLottieCore.status() === CoreStatus.Playing) {
        this._startAnimationLoop();
      }

      if (this.isScriptRunning) this._startAnimationLoop();

      if (IS_BROWSER && this._canvas instanceof HTMLCanvasElement) {
        if (this._renderConfig.freezeOnOffscreen) {
          OffscreenObserver.observe(this._canvas, this);

          // Check if canvas is initially offscreen and freeze if necessary
          if (!isElementInViewport(this._canvas)) {
            this.freeze();
          }
        }

        if (this._renderConfig.autoResize) {
          CanvasResizeObserver.observe(this._canvas, this);
        }
      }
    } else {
      // Drain any LoadError events the core may have queued
      this._drainPlayerEvents();
    }
  }

  private _invalidateAnimationLoad(keepFetch: AbortController | null = null): void {
    const previousFetch = this._srcFetchAbort;

    this._loadGeneration += 1;
    this._pendingLoad = null;
    this._srcFetchAbort = keepFetch;
    if (previousFetch !== keepFetch) previousFetch?.abort();
  }

  private _loadFromSrc(src: string, prefetched?: Promise<string | ArrayBuffer> | null): void {
    const loadGeneration = this._loadGeneration;
    const controller = prefetched ? this._srcFetchAbort : new AbortController();

    this._srcFetchAbort = controller;
    (prefetched ?? this._fetchData(src, controller?.signal))
      .then((data) => {
        if (loadGeneration === this._loadGeneration) this._loadFromData(data);
      })
      .catch((error) => {
        if (loadGeneration === this._loadGeneration) {
          this._dispatchError(`Failed to load animation data from URL: ${src}. ${error}`);
        }
      })
      .finally(() => {
        if (loadGeneration === this._loadGeneration) this._srcFetchAbort = null;
      });
  }

  /**
   * Gets the raw pixel buffer containing the rendered animation frame.
   * Returns RGBA pixel data as a Uint8Array for advanced image processing or custom rendering.
   */
  public get buffer(): Uint8Array | null {
    if (!this._dotLottieCore) return null;

    return this._dotLottieCore.get_pixel_buffer();
  }

  /**
   * Gets the ID of the currently active animation from a multi-animation dotLottie file.
   * Returns undefined if no specific animation is active or for single-animation files.
   */
  public get activeAnimationId(): string | undefined {
    return this._dotLottieCore?.animation_id() ?? undefined;
  }

  /**
   * Gets the ID of the currently active theme applied to the animation.
   * Returns undefined if no theme is active. Themes modify colors and visual properties.
   */
  public get activeThemeId(): string | undefined {
    return this._dotLottieCore?.theme_id() ?? undefined;
  }

  /**
   * Gets the current layout configuration for positioning and scaling the animation.
   * Includes fit mode (contain, cover, fill, etc.) and alignment [x, y] values (0-1 range).
   */
  public get layout(): Layout | undefined {
    if (!this._dotLottieCore) return undefined;

    return {
      align: [this._dotLottieCore.layout_align_x(), this._dotLottieCore.layout_align_y()],
      fit: fitToString(this._dotLottieCore.layout_fit()),
    };
  }

  /**
   * Gets the currently active marker name if a marker-based segment is set.
   * Returns undefined if no marker is active. Use setMarker() to activate a named segment.
   */
  public get marker(): string | undefined {
    return this._dotLottieCore?.current_marker() ?? '';
  }

  /**
   * Gets the animation manifest containing metadata about animations, themes, and states.
   * Returns null if no manifest is available or if the loaded animation doesn't include one.
   */
  public get manifest(): Manifest | null {
    try {
      const manifest = this._dotLottieCore?.manifest_string();

      if (this._dotLottieCore === null || !manifest) return null;

      const manifestJson = JSON.parse(manifest);

      if (Object.keys(manifestJson).length === 0) return null;

      return manifestJson as Manifest;
    } catch (_err) {
      return null;
    }
  }

  /**
   * Gets the current rendering configuration.
   * Includes settings like devicePixelRatio, autoResize, and freezeOnOffscreen.
   */
  public get renderConfig(): RenderConfig {
    return this._renderConfig;
  }

  /**
   * Gets the currently active playback segment as [startFrame, endFrame].
   * Returns the effective segment from the WASM core. When no custom segment is set,
   * returns [0, totalFrames - 1] (full animation range). Returns undefined only when the core is not loaded.
   */
  public get segment(): [number, number] | undefined {
    if (!this._dotLottieCore) return undefined;

    return [this._dotLottieCore.segment_start(), this._dotLottieCore.segment_end()];
  }

  /**
   * Gets the current loop configuration.
   * Returns true if the animation is set to loop continuously.
   */
  public get loop(): boolean {
    return this._dotLottieCore?.loop_animation() ?? false;
  }

  /**
   * Gets the current playback mode.
   * Determines playback direction: 'forward', 'reverse', 'bounce' (forward then reverse), or 'reverse-bounce'.
   */
  public get mode(): Mode {
    if (!this._dotLottieCore) return 'forward';

    return coreToMode(this._dotLottieCore.mode());
  }

  /**
   * Indicates whether rendering is currently frozen.
   * True when freeze() has been called and the rendering loop is paused to save resources.
   */
  public get isFrozen(): boolean {
    return this._isFrozen;
  }

  /**
   * Indicates whether a state machine is currently active and running.
   * True after stateMachineStart() is called and until stateMachineStop() is called.
   */
  public get isStateMachineRunning(): boolean {
    return this._isStateMachineRunning;
  }

  /**
   * Gets the current background color.
   * Returns the background color as a string (e.g., '#FFFFFF' or 'transparent').
   */
  public get backgroundColor(): string {
    return this._backgroundColor ?? '';
  }

  /**
   * Gets the autoplay configuration.
   * Returns true if the animation is configured to start playing automatically when loaded.
   */
  public get autoplay(): boolean {
    return this._dotLottieCore?.autoplay() ?? false;
  }

  /**
   * Gets the frame interpolation setting.
   * Returns true if frame interpolation is enabled for smoother animation playback.
   */
  public get useFrameInterpolation(): boolean {
    return this._dotLottieCore?.use_frame_interpolation() ?? false;
  }

  /**
   * Gets the current playback speed.
   * Returns the speed multiplier (1 = normal speed, 2 = double speed, 0.5 = half speed).
   */
  public get speed(): number {
    return this._dotLottieCore?.speed() ?? 0;
  }

  /**
   * Gets the audio volume, from 0 (muted) to 1 (full).
   */
  public get volume(): number {
    return this._volume;
  }

  /**
   * Indicates whether the WASM module and core player have been initialized.
   * Check this before performing operations that require the player to be ready.
   */
  public get isReady(): boolean {
    return this._dotLottieCore !== null;
  }

  /**
   * Indicates whether an animation has been successfully loaded and is ready for playback.
   * Check this before calling play() or other playback methods to ensure the animation is ready.
   */
  public get isLoaded(): boolean {
    // A script may run without any animation.
    return (this._dotLottieCore?.status() ?? CoreStatus.Idle) !== CoreStatus.Idle || this.isScriptRunning;
  }

  /**
   * Indicates whether a script is running, over the animation or by itself.
   * It runs until it fails, is unloaded, or other content is loaded, also while the animation is paused.
   */
  public get isScriptRunning(): boolean {
    return this._dotLottieCore?.is_script_running() ?? false;
  }

  /**
   * Indicates whether the animation is currently playing.
   * True when animation is actively playing, false when paused, stopped, or not started.
   */
  public get isPlaying(): boolean {
    return this._dotLottieCore?.status() === CoreStatus.Playing;
  }

  /**
   * Indicates whether the animation is currently paused.
   * True when pause() has been called and animation is not playing or stopped.
   */
  public get isPaused(): boolean {
    return this._dotLottieCore?.status() === CoreStatus.Paused;
  }

  /**
   * Indicates whether the animation is currently stopped.
   * True when stop() has been called or animation hasn't started yet.
   */
  public get isStopped(): boolean {
    return this._dotLottieCore?.status() === CoreStatus.Stopped;
  }

  /**
   * Gets the current frame number of the animation.
   * Useful for tracking playback position or implementing custom frame displays. Rounded to 2 decimal places.
   */
  public get currentFrame(): number {
    if (!this._dotLottieCore) return 0;

    return Math.round(this._dotLottieCore.current_frame() * 100) / 100;
  }

  /**
   * Gets the number of times the animation has completed a loop during the current playback.
   * Increments each time the animation completes one full cycle.
   */
  public get loopCount(): number {
    return this._dotLottieCore?.current_loop_count() ?? 0;
  }

  /**
   * Gets the total number of frames in the animation.
   * Use with currentFrame to calculate playback progress as a percentage.
   */
  public get totalFrames(): number {
    return this._dotLottieCore?.total_frames() ?? 0;
  }

  /**
   * Gets the total duration of the animation in seconds.
   * Represents the time to play from the first frame to the last at normal speed (speed = 1).
   */
  public get duration(): number {
    return (this._dotLottieCore?.duration() ?? 0) / 1000;
  }

  /**
   * Gets the canvas element used for rendering the animation.
   * Returns the HTMLCanvasElement, OffscreenCanvas, or RenderSurface set during initialization.
   */
  public get canvas(): HTMLCanvasElement | OffscreenCanvas | RenderSurface | null {
    return this._canvas;
  }

  /**
   * Dynamically loads a new animation, replacing the current one if any.
   * Stops current playback, cleans up resources, and loads from the provided src or data.
   * A newer animation load supersedes an earlier request that is still pending.
   * @param config - Configuration for the new animation (all Config properties except canvas)
   */
  public load(config: Omit<Config, 'canvas'>): void {
    if (this._dotLottieCore === null) {
      if (config.data || config.src) {
        // Newest replacement wins. Abort the constructor fetch so it cannot
        // commit the original animation after this returns.
        this._queuedLoad = config;
        // Keep the constructor fetch when the replacement asks for the same src.
        if (config.data || config.src !== this._initialSrc) this._srcFetchAbort?.abort();
      }

      return;
    }

    this._queuedLoad = null;

    const reusable = this._reusablePrefetch;

    this._reusablePrefetch = null;
    const reuse = reusable && !config.data && config.src === reusable.src ? reusable : null;

    if (config.data || config.src) this._invalidateAnimationLoad(reuse?.abort ?? null);

    this._stopAnimationLoop();

    this._cleanupCanvas();

    this._isFrozen = false;

    // Apply config via individual setters
    this._dotLottieCore.set_autoplay(config.autoplay ?? false);
    this._dotLottieCore.set_loop(config.loop ?? false);
    this._dotLottieCore.set_loop_count(config.loopCount ?? 0);
    this._dotLottieCore.set_mode(modeToCore(config.mode ?? 'forward'));
    this._dotLottieCore.set_speed(config.speed ?? 1);
    this._dotLottieCore.set_use_frame_interpolation(config.useFrameInterpolation ?? true);
    if (config.segment && config.segment.length === 2) {
      this._segment = [config.segment[0] as number, config.segment[1] as number];
      this._dotLottieCore.set_segment(this._segment[0], this._segment[1]);
    } else {
      this._segment = null;
      this._dotLottieCore.clear_segment();
    }
    this._marker = config.marker ?? '';
    if (this._marker && !(config.data || config.src)) {
      this._dotLottieCore.set_marker(this._marker);
    } else {
      this._dotLottieCore.clear_marker();
    }
    this._themeId = config.themeId ?? '';
    this._animationId = config.animationId ?? '';
    this._dotLottieCore.set_layout(
      config.layout?.fit ?? 'contain',
      config.layout?.align?.[0] ?? 0.5,
      config.layout?.align?.[1] ?? 0.5,
    );
    this._applyAssetResolver(config.assetResolver ?? null);
    this._dotLottieCore.set_autoplay_scripts(config.autoplayScripts ?? true);
    this._captureInput = config.captureInput ?? false;
    if (config.volume !== undefined) this.setVolume(config.volume);

    if (config.data) {
      if (this._canvas) {
        this._loadFromData(config.data);
      } else {
        this._pendingLoad = { data: config.data };
      }
    } else if (config.src) {
      if (this._canvas) {
        this._loadFromSrc(config.src, reuse?.promise);
      } else {
        this._pendingLoad = { src: config.src, dataPromise: reuse?.promise ?? null };
      }
    }

    if (config.backgroundColor) {
      this.setBackgroundColor(config.backgroundColor);
    }
  }

  protected _draw(): void {
    if (this._dotLottieCore === null || this._canvas === null) return;

    // Acquire the 2D context once, when the canvas exposes getContext. In non-browser
    // environments (e.g. Node with @napi-rs/canvas) HTMLCanvasElement/OffscreenCanvas don't
    // exist, so !IS_BROWSER falls back to duck-typing on getContext.
    if (
      !this._context &&
      'getContext' in this._canvas &&
      typeof this._canvas.getContext === 'function' &&
      (!IS_BROWSER ||
        (typeof HTMLCanvasElement !== 'undefined' && this._canvas instanceof HTMLCanvasElement) ||
        (typeof OffscreenCanvas !== 'undefined' && this._canvas instanceof OffscreenCanvas))
    ) {
      this._context = this._canvas.getContext('2d') as
        | CanvasRenderingContext2D
        | OffscreenCanvasRenderingContext2D
        | null;
    }

    if (!this._context) return;

    const buffer = this._dotLottieCore.get_pixel_buffer();

    const width = this._canvas.width;
    const height = this._canvas.height;
    const expectedLength = width * height * BYTES_PER_PIXEL;

    /*
      frame buffer size mismatch can occur temporarily during resize operations when the WASM buffer allocation hasn't completed yet
    */
    if (buffer.byteLength !== expectedLength) {
      if (this._lastExpectedBufferSize === expectedLength) {
        this._bufferMismatchCount += 1;
      } else {
        this._bufferMismatchCount = 1;
        this._lastExpectedBufferSize = expectedLength;
      }

      if (this._bufferMismatchCount === 10) {
        console.warn(
          `[dotlottie-web] Persistent buffer size mismatch detected. ` +
            `Expected ${expectedLength} bytes for canvas ${width}x${height}, ` +
            `but got ${buffer.byteLength} bytes. ` +
            `This may indicate a WASM memory allocation issue or invalid canvas dimensions.`,
        );
      }

      return;
    }

    this._bufferMismatchCount = 0;
    this._lastExpectedBufferSize = expectedLength;

    /*
      Reuse the cached ImageData when canvas dimensions and the underlying WASM
      ArrayBuffer haven't changed. WASM linear-memory growth detaches the old
      ArrayBuffer, which makes the cached view's byteLength drop to 0; we detect
      that here and rebuild.
    */
    const cached = this._cachedImageData;
    const cacheValid =
      cached !== null &&
      cached.width === width &&
      cached.height === height &&
      cached.data.byteLength === expectedLength &&
      this._cachedImageDataBuffer === buffer.buffer &&
      this._cachedImageDataByteOffset === buffer.byteOffset;

    if (!cacheValid) {
      /*
        In Node.js, the ImageData constructor is not available globally.
        createImageData allocates its own backing buffer that's separate from
        WASM memory, so the Node path has to copy pixels every frame below.
      */
      if (typeof ImageData === 'undefined') {
        this._cachedImageData = this._context.createImageData(width, height);
      } else {
        const clampedBuffer = new Uint8ClampedArray(buffer.buffer as ArrayBuffer, buffer.byteOffset, buffer.byteLength);

        this._cachedImageData = new ImageData(clampedBuffer, width, height);
      }
      this._cachedImageDataBuffer = buffer.buffer;
      this._cachedImageDataByteOffset = buffer.byteOffset;
    }

    if (typeof ImageData === 'undefined') {
      const clampedBuffer = new Uint8ClampedArray(buffer.buffer as ArrayBuffer, buffer.byteOffset, buffer.byteLength);

      (this._cachedImageData as ImageData).data.set(clampedBuffer);
    }

    this._context.putImageData(this._cachedImageData as ImageData, 0, 0);
  }

  private _cleanupCanvas(): void {
    this._stopScriptDevice?.();
    this._stopScriptDevice = null;

    if (this._canvas && IS_BROWSER && this._canvas instanceof HTMLCanvasElement) {
      OffscreenObserver.unobserve(this._canvas);
      CanvasResizeObserver.unobserve(this._canvas);
      this._cleanupStateMachineListeners();
    }
  }

  private _initializeCanvas(): void {
    this._setupRendererOnCanvas();

    if (this._canvas && IS_BROWSER && this._canvas instanceof HTMLCanvasElement && this.isLoaded) {
      if (this._renderConfig.freezeOnOffscreen) {
        OffscreenObserver.observe(this._canvas, this);

        if (!isElementInViewport(this._canvas)) {
          this.freeze();
        }
      }

      if (this._renderConfig.autoResize) {
        CanvasResizeObserver.observe(this._canvas, this);
      }

      if (this._isStateMachineRunning) {
        this._setupStateMachineListeners();
      }
    }

    this._updateScriptDevice();

    if (this._canvas && this._dotLottieCore && this.isLoaded) {
      const resized = this._setupTarget(this._canvas.width, this._canvas.height);

      if (resized) {
        this._dotLottieCore.render();
        this._draw();
      }
    }
  }

  protected _setupRendererOnCanvas(): void {
    this._context = null;
  }

  private _stopAnimationLoop(): void {
    if (this._animationFrameId !== null) {
      this._frameManager.cancelAnimationFrame(this._animationFrameId);
      this._animationFrameId = null;
    }
    this._lastFrameTime = null;
  }

  /**
   * Whether anything may change from one frame to the next: the animation plays, or the state
   * machine or a script runs.
   */
  private _needsFrames(): boolean {
    return this._dotLottieCore?.status() === CoreStatus.Playing || this._isStateMachineRunning || this.isScriptRunning;
  }

  private _startAnimationLoop(): void {
    if (this._animationFrameId === null && this._dotLottieCore && !this._isFrozen && this._needsFrames()) {
      this._animationFrameId = this._frameManager.requestAnimationFrame(this._boundAnimationLoop);
    }
  }

  private _animationLoop(time: number): void {
    if (this._dotLottieCore === null) {
      this._stopAnimationLoop();

      return;
    }

    if (!this._needsFrames()) {
      this._stopAnimationLoop();

      return;
    }

    const frameId = this._animationFrameId;

    try {
      const dt = this._lastFrameTime !== null ? time - this._lastFrameTime : 0;

      this._lastFrameTime = time;

      const hadScript = this.isScriptRunning;

      if (hadScript) this._sendScriptDeviceEvents(this._dotLottieCore);

      const advanced = this._isStateMachineRunning ? this._dotLottieCore.sm_tick(dt) : this._dotLottieCore.tick(dt);

      if (hadScript && !this.isScriptRunning) {
        this._reportScriptError();
        this._updateScriptDevice();
      }

      if (this._isStateMachineRunning) {
        this._drainSmEvents();
      } else {
        this._drainPlayerEvents();
      }

      if (advanced) {
        this._draw();
      }

      if (hadScript) {
        this._printScriptLog();
        this._dispatchScriptInputs();
      }

      // Event listeners can stop or restart the loop during this frame.
      if (this._animationFrameId === frameId) {
        this._animationFrameId = this._frameManager.requestAnimationFrame(this._boundAnimationLoop);
      }
    } catch (error) {
      console.error('Error in animation frame:', error);

      this._eventManager.dispatch({ type: 'renderError', error: error as unknown as Error });

      // destroy the instance if it's a runtime error
      if (error instanceof WebAssembly.RuntimeError) {
        this.destroy();
      }
    }
  }

  /**
   * Starts or resumes animation playback from the current frame.
   * Unfreezes rendering if frozen and starts the animation loop. Updates isPlaying state to true.
   */
  public play(): void {
    if (this._dotLottieCore === null || !this.isLoaded) return;

    this._stopAnimationLoop();

    const playing = this._dotLottieCore.play();

    this._drainPlayerEvents();

    // Always unfreeze and start animation loop if core is playing, regardless of play() return value
    if (playing || this._dotLottieCore.status() === CoreStatus.Playing) {
      this._isFrozen = false;
      this._startAnimationLoop();
    } else if (this.isScriptRunning) {
      this._startAnimationLoop();
    }

    this._freezeIfOffscreen();
  }

  /*
    Check if the canvas is offscreen and freezing is enabled
    If freezeOnOffscreen is true and the canvas is currently outside the viewport,
    we immediately freeze the animation to avoid unnecessary rendering and performance overhead.
  */
  private _freezeIfOffscreen(): void {
    if (
      this._canvas &&
      IS_BROWSER &&
      this._canvas instanceof HTMLCanvasElement &&
      this._renderConfig.freezeOnOffscreen &&
      !isElementInViewport(this._canvas)
    ) {
      this.freeze();
    }
  }

  /**
   * Pauses animation playback at the current frame.
   * Stops the animation loop while preserving the current frame position. Updates isPaused state to true.
   */
  public pause(): void {
    if (this._dotLottieCore === null) return;

    this._dotLottieCore.pause();

    this._drainPlayerEvents();

    // A script goes on without the animation.
    if (!this.isScriptRunning) this._stopAnimationLoop();
  }

  /**
   * Stops animation playback and resets to the start frame.
   * Halts the animation loop and returns to the beginning. Updates isStopped state to true.
   */
  public stop(): void {
    if (this._dotLottieCore === null) return;

    const ok = this._dotLottieCore.stop();

    this._drainPlayerEvents();

    if (!this.isScriptRunning) this._stopAnimationLoop();

    if (ok) {
      // FIXME: frame is not triggered from the dotlottie-rs core on stop()
      this._eventManager.dispatch({ type: 'frame', currentFrame: this.currentFrame });
      // FIXME: stop() doesn't trigger render() internally
      this._dotLottieCore.render();
      this._draw();
    }
  }

  /**
   * Seeks to a specific frame in the animation and renders it.
   * Useful for implementing custom scrubbing controls or precise frame positioning.
   * @param frame - The target frame number to seek to
   */
  public setFrame(frame: number): void {
    if (this._dotLottieCore === null) return;

    const frameUpdated = this._dotLottieCore.set_frame(frame);

    if (frameUpdated) {
      const rendered = this._dotLottieCore.render();

      this._drainPlayerEvents();

      if (rendered) {
        this._draw();
      }
    }
  }

  /**
   * Changes the animation playback speed.
   * Values above 1 speed up playback, below 1 slow it down.
   * @param speed - Playback speed multiplier (e.g., 2 for 2x speed, 0.5 for half speed)
   */
  public setSpeed(speed: number): void {
    if (this._dotLottieCore === null) return;

    this._dotLottieCore.set_speed(speed);
  }

  /**
   * Sets the audio volume for animations with sound. Kept across loads.
   * @param volume - From 0 (muted) to 1 (full); values outside are clamped
   */
  public setVolume(volume: number): void {
    if (Number.isNaN(volume)) return;

    this._volume = Math.min(Math.max(volume, 0), 1);
    this._dotLottieCore?.set_audio_volume(this._volume);
  }

  /**
   * Changes the background color of the canvas or animation.
   * For HTMLCanvasElement, sets the CSS background. For other surfaces, renders behind the animation.
   * @param color - CSS color string (e.g., '#FFFFFF', 'rgba(0,0,0,0.5)', 'transparent')
   */
  public setBackgroundColor(color: string): void {
    if (this._dotLottieCore === null) return;

    if (IS_BROWSER && this._canvas instanceof HTMLCanvasElement) {
      this._canvas.style.backgroundColor = color;
    } else {
      const [r, g, b, a] = hexStringToRGBAFloats(color);

      this._dotLottieCore.set_background(r, g, b, a);
    }

    this._backgroundColor = color;
  }

  /**
   * Enables or disables continuous looping of the animation.
   * When enabled with loopCount set to 0, animation repeats indefinitely.
   * @param loop - True to enable looping, false to play once
   */
  public setLoop(loop: boolean): void {
    if (this._dotLottieCore === null) return;

    this._dotLottieCore.set_loop(loop);
  }

  /**
   * Sets the number of additional times to replay the animation after the first play.
   * Requires loop to be true. A value of 0 means infinite replays; a positive value n means
   * the animation plays a total of n + 1 times (initial play + n replays).
   * @param loopCount - Number of additional replays (0 = infinite, 1 = plays twice, 2 = plays three times, etc.)
   */
  public setLoopCount(loopCount: number): void {
    if (this._dotLottieCore === null) return;

    this._dotLottieCore.set_loop_count(loopCount);
  }

  /**
   * Enables or disables frame interpolation for smoother playback.
   * When enabled, interpolates between frames. When disabled, shows exact frame-by-frame animation.
   * @param useFrameInterpolation - True for smooth interpolation, false for exact frames
   */
  public setUseFrameInterpolation(useFrameInterpolation: boolean): void {
    if (this._dotLottieCore === null) return;

    this._dotLottieCore.set_use_frame_interpolation(useFrameInterpolation);
  }

  /**
   * Hands the resolver to the core, wrapped so a throw is logged and leaves the asset unresolved.
   * @param resolver - The resolver, or null to clear it
   */
  private _applyAssetResolver(resolver: AssetResolver | null): void {
    if (this._dotLottieCore === null) return;

    if (resolver === null) {
      this._dotLottieCore.set_asset_resolver(null);

      return;
    }

    this._dotLottieCore.set_asset_resolver((src: string) => {
      try {
        return resolver(src) ?? null;
      } catch (error) {
        console.error(`[dotlottie-web] assetResolver threw for "${src}":`, error);

        return null;
      }
    });
  }

  /**
   * Subscribes to animation events like play, pause, frame, complete, etc.
   * Use this to react to animation state changes and playback progress.
   * @param type - Event type to listen for (e.g., 'play', 'frame', 'complete')
   * @param listener - Callback function invoked when the event occurs
   */
  public addEventListener<T extends EventType>(type: T, listener: EventListener<T>): void {
    this._eventManager.addEventListener(type, listener);
  }

  /**
   * Unsubscribes from animation events.
   * If no listener is provided, removes all listeners for the given event type.
   * @param type - Event type to stop listening for
   * @param listener - Specific callback to remove, or undefined to remove all
   */
  public removeEventListener<T extends EventType>(type: T, listener?: EventListener<T>): void {
    this._eventManager.removeEventListener(type, listener);
  }

  /**
   * Cleans up and destroys the player instance, releasing all resources.
   * Stops playback, removes event listeners, and frees WASM memory. Call when the player is no longer needed.
   */
  public destroy(): void {
    this._queuedLoad = null;
    this._reusablePrefetch = null;
    this._invalidateAnimationLoad();
    this._stopAnimationLoop();

    // Reset state machine status
    this._isStateMachineRunning = false;

    this._cleanupCanvas();

    const core = this._dotLottieCore;

    this._dotLottieCore = null;
    this._earlyScriptInputs = null;
    this._context = null;

    if (core) {
      try {
        core.free();
      } catch (err) {
        console.warn('[dotlottie-web] Error freeing wasm core during destroy:', err);
      }
    }

    this._eventManager.dispatch({
      type: 'destroy',
    });

    this._eventManager.removeAllEventListeners();
    this._cleanupStateMachineListeners();
  }

  /**
   * Pauses the rendering loop without changing playback state.
   * Useful for reducing CPU/GPU usage when the animation is offscreen or hidden. Dispatches 'freeze' event.
   */
  public freeze(): void {
    if (this._animationFrameId === null) return;

    this._stopAnimationLoop();

    this._isFrozen = true;

    // It hears of nothing until it goes on, so what is held now may be let go by then.
    if (this.isScriptRunning) this._scriptDeviceEvents = [releasedScriptDevice()];

    this._eventManager.dispatch({ type: 'freeze' });
  }

  /**
   * Resumes the rendering loop after being frozen.
   * Restarts frame rendering while maintaining the current playback state. Dispatches 'unfreeze' event.
   */
  public unfreeze(): void {
    if (!this._isFrozen) return;

    this._isFrozen = false;

    this._eventManager.dispatch({ type: 'unfreeze' });

    this._startAnimationLoop();
  }

  /**
   * Recalculates and updates canvas dimensions based on current size.
   * Call this when the canvas container size changes to maintain proper rendering. Usually handled by autoResize.
   */
  private _syncCanvasSize(): void {
    if (!(IS_BROWSER && this._canvas instanceof HTMLCanvasElement)) return;

    const dpr = this._renderConfig.devicePixelRatio || window.devicePixelRatio || 1;

    const { height: clientHeight, width: clientWidth } = this._canvas.getBoundingClientRect();

    if (clientHeight !== 0 && clientWidth !== 0) {
      this._canvas.width = clientWidth * dpr;
      this._canvas.height = clientHeight * dpr;
    }
  }

  public resize(): void {
    if (!this._dotLottieCore || !this.isLoaded || !this._canvas) return;

    this._syncCanvasSize();

    const resized = this._setupTarget(this._canvas.width, this._canvas.height);

    if (resized) {
      this._dotLottieCore.render();
      this._draw();
    }
  }

  /**
   * Changes the canvas element used for rendering.
   * Useful for moving the animation to a different canvas without recreating the player instance.
   * @param canvas - New HTMLCanvasElement, OffscreenCanvas, or RenderSurface to render to
   */
  public setCanvas(canvas: HTMLCanvasElement | OffscreenCanvas | RenderSurface): void {
    // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
    if (!canvas || this._canvas === canvas) return;

    if (this._canvas) {
      this._cleanupCanvas();
    }

    this._canvas = canvas;

    this._initializeCanvas();

    if (this._pendingLoad) {
      const pending = this._pendingLoad;

      this._pendingLoad = null;

      if (pending.data) {
        this._loadFromData(pending.data);
      } else if (pending.src) {
        this._loadFromSrc(pending.src, pending.dataPromise);
      }
    }
  }

  /**
   * Applies a 3x3 transformation matrix to the entire animation on the canvas.
   * Use this to translate, rotate, scale, or skew the animation rendering.
   * @param transform - 9-element array representing the transformation matrix in row-major order
   * @returns True if transformation was applied successfully, false otherwise
   */
  public setTransform(transform: Transform): boolean {
    if (!this._dotLottieCore) return false;

    const ok = this._dotLottieCore.set_transform(new Float32Array(transform));

    if (ok && this._dotLottieCore.render()) {
      this._draw();
    }

    return ok;
  }

  /**
   * Gets the 3x3 transformation matrix applied to the animation.
   * Returns a 9-element array representing affine transformations (translation, rotation, scale, skew).
   * @returns Transform array of 9 numbers, or undefined if not available
   */
  public getTransform(): Transform | undefined {
    if (!this._dotLottieCore) return undefined;

    const arr = this._dotLottieCore.get_transform();

    return Array.from(arr) as Transform;
  }

  /**
   * Sets a frame range to play instead of the full animation.
   * Useful for playing specific sections or creating animation sequences from subsections.
   * @param startFrame - Starting frame number (inclusive)
   * @param endFrame - Ending frame number (inclusive)
   */
  public setSegment(startFrame: number, endFrame: number): void {
    if (this._dotLottieCore === null) return;

    this._segment = [startFrame, endFrame];
    this._dotLottieCore.set_segment(startFrame, endFrame);
  }

  /**
   * Clears the user-defined segment, restoring playback to the full animation range [0, totalFrames - 1].
   */
  public resetSegment(): void {
    if (this._dotLottieCore === null) return;

    this._segment = null;
    this._dotLottieCore.clear_segment();
  }

  /**
   * Changes the playback direction mode.
   * Controls whether animation plays forward, in reverse, or alternates (bounce).
   * @param mode - Playback mode: 'forward', 'reverse', 'bounce', or 'reverse-bounce'
   */
  public setMode(mode: Mode): void {
    if (this._dotLottieCore === null) return;

    this._dotLottieCore.set_mode(modeToCore(mode));
  }

  /**
   * Updates rendering configuration like autoResize, devicePixelRatio, and freezeOnOffscreen.
   * Dynamically changes how the canvas behaves without reloading the animation.
   * @param config - Partial RenderConfig with properties to update
   */
  public setRenderConfig(config: RenderConfig): void {
    const { devicePixelRatio, freezeOnOffscreen, quality, ...restConfig } = config;
    const wasFreezingOffscreen = this._renderConfig.freezeOnOffscreen ?? true;

    this._renderConfig = {
      ...this._renderConfig,
      ...restConfig,
      // devicePixelRatio is a special case, it should be set to the default value if it's not provided
      devicePixelRatio: devicePixelRatio || getDefaultDPR(),
      freezeOnOffscreen: freezeOnOffscreen ?? this._renderConfig.freezeOnOffscreen ?? true,
      ...(quality !== undefined && { quality }),
    };

    if (quality !== undefined && this._dotLottieCore) {
      this._dotLottieCore.set_quality(quality);
    }

    if (IS_BROWSER && this._canvas instanceof HTMLCanvasElement) {
      if (this._renderConfig.autoResize) {
        CanvasResizeObserver.observe(this._canvas, this);
      } else {
        CanvasResizeObserver.unobserve(this._canvas);
      }

      if (this._renderConfig.freezeOnOffscreen) {
        OffscreenObserver.observe(this._canvas, this);

        // Check if canvas is currently offscreen and freeze if necessary
        if (!isElementInViewport(this._canvas)) {
          this.freeze();
        }
      } else {
        OffscreenObserver.unobserve(this._canvas);
        // If offscreen freezing is being disabled, unfreeze to resume rendering.
        // Otherwise leave a manual freeze() untouched.
        if (wasFreezingOffscreen && this._isFrozen) {
          this.unfreeze();
        }
      }
    }
  }

  /**
   * Switches to a different animation within a multi-animation dotLottie file.
   * Use this to load a different animation by its ID without creating a new player instance.
   * @param animationId - ID of the animation to load (must exist in the manifest)
   */
  public loadAnimation(animationId: string): void {
    if (this._dotLottieCore === null || this._dotLottieCore.animation_id() === animationId || !this._canvas) return;

    this._syncCanvasSize();
    this._setupTarget(this._canvas.width, this._canvas.height);
    const loaded = this._dotLottieCore.load_animation_from_id(animationId);

    if (loaded) {
      if (this._renderConfig.quality !== undefined) {
        this._dotLottieCore.set_quality(this._renderConfig.quality);
      }
      this._drainPlayerEvents();

      this._dotLottieCore.render();
      this._draw();
    } else {
      this._dispatchError(`Failed to load animation with id: ${animationId}`);
    }
  }

  /**
   * Starts a script of the loaded dotLottie file, over the animation or by itself. It replaces the
   * one that runs. Use this to choose one, or with autoplayScripts set to false.
   * If it cannot be started a 'scriptError' event says why, and then none runs.
   * @param scriptId - ID of the script to start (must exist in the manifest)
   * @returns True if the script was started, false otherwise
   */
  public loadScript(scriptId: string): boolean {
    if (this._dotLottieCore === null || !this._canvas) return false;

    this._syncCanvasSize();
    this._setupTarget(this._canvas.width, this._canvas.height);

    this._scriptDeviceEvents = [];

    try {
      this._dotLottieCore.load_script(scriptId);
    } catch (error) {
      this._dispatchScriptError(error as Error);
    }

    this._scriptId = this.isScriptRunning ? scriptId : null;
    this._onScriptChange();
    this._startAnimationLoop();
    this._freezeIfOffscreen();

    return this.isScriptRunning;
  }

  /**
   * Stops the script that runs, if there is one, and clears what it drew.
   */
  public unloadScript(): void {
    if (this._dotLottieCore === null) return;

    this._dotLottieCore.unload_script();

    this._scriptId = null;
    this._onScriptChange();
    if (!this._needsFrames()) this._stopAnimationLoop();
  }

  /**
   * Sets a number that the script has as an input. The script has it in its next frame.
   *
   * Inputs that are set while no script runs are kept for the next one, which has them from its
   * start on: set a saved game, say, right after the player is made. While a script runs, what it
   * does not have as an input, or not of this kind, or only as a readonly one, is not set.
   * @param id - ID of the input, as in the manifest
   * @param value - The number
   * @returns Whether it was set
   */
  public setScriptNumber(id: string, value: number): boolean {
    return this.applyScriptInput(['number', id, value]);
  }

  /**
   * Sets an input of the script that is on or off. See setScriptNumber().
   * @param id - ID of the input, as in the manifest
   * @param value - Whether it is on
   * @returns Whether it was set
   */
  public setScriptBoolean(id: string, value: boolean): boolean {
    return this.applyScriptInput(['boolean', id, value]);
  }

  /**
   * Sets an input of the script that is a color. See setScriptNumber().
   * @param id - ID of the input, as in the manifest
   * @param value - `'#RRGGBB'`, `'#RRGGBBAA'` or a number, `0xRRGGBBAA`
   * @returns Whether it was set
   */
  public setScriptColor(id: string, value: number | string): boolean {
    return this.applyScriptInput(['color', id, scriptColor(value)]);
  }

  /**
   * Sets an input of the script that is one of some options. See setScriptNumber().
   * @param id - ID of the input, as in the manifest
   * @param value - The `value` of the option
   * @returns Whether it was set
   */
  public setScriptChoice(id: string, value: number): boolean {
    return this.applyScriptInput(['choice', id, value]);
  }

  /**
   * Sets an input of the script that is a text. See setScriptNumber().
   * @param id - ID of the input, as in the manifest
   * @param value - The text
   * @returns Whether it was set
   */
  public setScriptText(id: string, value: string): boolean {
    return this.applyScriptInput(['text', id, value]);
  }

  /**
   * Sets an input of the script that is a list of numbers. See setScriptNumber().
   * @param id - ID of the input, as in the manifest
   * @param value - The numbers
   * @returns Whether it was set
   */
  public setScriptNumbers(id: string, value: ArrayLike<number>): boolean {
    return this.applyScriptInput(['numbers', id, Float32Array.from(value)]);
  }

  /**
   * Fires a trigger of the script. See setScriptNumber().
   * @param id - ID of the input, as in the manifest
   * @returns Whether it was fired
   */
  public fireScriptTrigger(id: string): boolean {
    return this.applyScriptInput(['trigger', id]);
  }

  /**
   * What an input of the running script is now, whoever set it. A color is a number, `0xRRGGBBAA`.
   * To hear of what the script sets, listen to 'scriptInputChange'.
   * @param id - ID of the input, as in the manifest
   * @returns The value, undefined if the script that runs has no such input
   */
  public scriptInput(id: string): ScriptInputValue | undefined {
    return this._dotLottieCore?.script_input(id);
  }

  /**
   * @internal
   * Sets an input of a script, or keeps it for the next one.
   */
  public applyScriptInput(input: ScriptInputCall): boolean {
    if (this._dotLottieCore) return setScriptInput(this._dotLottieCore, input);

    if (!this._earlyScriptInputs) return false;

    this._earlyScriptInputs.push(input);

    return true;
  }

  /** Tells of what the script set in a frame, once all of it is known. */
  private _dispatchScriptInputs(): void {
    const changes: Array<{ id: string; value: ScriptInputValue }> = [];

    for (let change = this._dotLottieCore?.poll_script_input(); change; ) {
      changes.push(change);
      change = this._dotLottieCore?.poll_script_input();
    }
    for (const change of changes) this._eventManager.dispatch({ type: 'scriptInputChange', ...change });
  }

  private _onScriptChange(): void {
    this._updateScriptDevice();
    this._dotLottieCore?.render();
    this._drainPlayerEvents();
    this._draw();
  }

  /** For whoever builds the script: what it logs, and what is wrong with its shaders. */
  private _printScriptLog(): void {
    for (let line: string | undefined; (line = this._dotLottieCore?.poll_script_log()) !== undefined; ) {
      console.info('[dotlottie-web] Script:', line);
    }
  }

  private _reportScriptError(): void {
    this._printScriptLog();

    const message = this._dotLottieCore?.script_error();

    if (message) this._dispatchScriptError(new Error(message));
  }

  private _dispatchScriptError(error: Error): void {
    // After 'load', which is dispatched in the same way.
    setTimeout(() => this._eventManager.dispatch({ type: 'scriptError', error }), 0);
  }

  /** Listens to the canvas while a script runs, and only then. */
  private _updateScriptDevice(): void {
    if (!this.isScriptRunning) {
      this._stopScriptDevice?.();
      this._stopScriptDevice = null;
      this._scriptDeviceEvents = [];
    } else if (IS_BROWSER && this._canvas instanceof HTMLCanvasElement) {
      this._stopScriptDevice ??= listenForScriptDevice(this._canvas, this._captureInput, (events) =>
        this.addScriptDeviceEvents(events),
      );
    }
  }

  /**
   * @internal
   * Keeps what happened on the canvas for the script's next frame. For DotLottieWorker, whose canvas
   * is on the page.
   */
  public addScriptDeviceEvents(events: ScriptDeviceEvent[]): void {
    if (this.isScriptRunning && !this._isFrozen) this._scriptDeviceEvents.push(...events);
  }

  /**
   * @internal
   * Has the scripts that start from now on play their sounds by that. For DotLottieWorker, whose
   * worker cannot make a sound.
   */
  public setScriptAudio(audio: ScriptAudio): void {
    this._scriptAudio = audio;
    this._dotLottieCore?.set_script_audio(audio);
  }

  private _sendScriptDeviceEvents(core: DotLottiePlayerWasm): void {
    if (this._scriptDeviceEvents.length === 0 || !this._canvas) return;

    const { height, width } = this._canvas;

    for (const [kind, modifiers, pointer, code, x, y, dx, dy, pressure, time] of this._scriptDeviceEvents) {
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

    this._scriptDeviceEvents.length = 0;
  }

  /**
   * Activates a named marker to play only that marked segment.
   * Markers define named sections within an animation. Use markers() to list available markers.
   * @param marker - Name of the marker to activate
   */
  public setMarker(marker: string): void {
    if (this._dotLottieCore === null) return;

    if (!this.isLoaded) {
      this._marker = marker;

      return;
    }

    const validMarkers = this.markers();
    const exists = validMarkers.some((m) => m.name === marker);

    if (exists) {
      this._marker = marker;
      this._dotLottieCore.set_marker(marker);
    } else {
      this._marker = '';
      this._segment = null;
      this._dotLottieCore.clear_marker();
      this._dotLottieCore.clear_segment();
    }
  }

  /**
   * Gets all markers defined in the animation with their start and end frames.
   * Markers represent named sections that can be played using setMarker().
   * @returns Array of marker objects with name, start, and end properties
   */
  public markers(): Marker[] {
    const markers = this._dotLottieCore?.markers();

    if (markers && Array.isArray(markers)) {
      return markers as Marker[];
    }

    return [];
  }

  /**
   * Applies a theme to the animation, modifying colors and visual properties.
   * Themes are predefined in the dotLottie manifest. Returns true if theme was successfully loaded.
   * @param themeId - ID of the theme to apply (must exist in manifest)
   * @returns True if theme loaded successfully, false otherwise
   */
  public setTheme(themeId: string): boolean {
    if (this._dotLottieCore === null) return false;

    const themeLoaded = this._dotLottieCore.set_theme(themeId);

    if (themeLoaded) {
      this._dotLottieCore.render();
      this._draw();
    }

    return themeLoaded;
  }

  /**
   * Removes the currently applied theme and restores original animation colors.
   * Use this to revert to the default appearance after applying a theme.
   * @returns True if theme was reset successfully, false otherwise
   */
  public resetTheme(): boolean {
    if (this._dotLottieCore === null) return false;

    const themeReset = this._dotLottieCore.reset_theme();

    if (themeReset) {
      this._dotLottieCore.render();
      this._draw();
    }

    return themeReset;
  }

  /**
   * Applies a custom theme from theme data instead of manifest theme ID.
   * Useful for dynamically generated or user-created themes not in the manifest.
   *
   * @param themeData - Theme data as a JSON string or a structured Theme object
   * @returns True if theme loaded successfully, false otherwise
   */
  public setThemeData(themeData: Theme | string): boolean {
    if (this._dotLottieCore === null) return false;

    const themeDataString = typeof themeData === 'string' ? themeData : JSON.stringify(themeData);

    const themeLoaded = this._dotLottieCore.set_theme_data(themeDataString);

    if (themeLoaded) {
      this._dotLottieCore.render();
      this._draw();
    }

    return themeLoaded;
  }

  /**
   * Sets multiple slot values at once for parameterized animations.
   * Slots allow runtime customization of colors, text, images, or other properties.
   * @param slots - Object mapping slot IDs to their values
   */
  public setSlots(slots: Record<string, unknown>): void {
    if (this._dotLottieCore === null) return;

    if (this._dotLottieCore.set_slots_str(JSON.stringify(slots))) {
      this._dotLottieCore.render();
      this._draw();
    }
  }

  // #region Typed Slot APIs

  /**
   * Check if value is an array of keyframes (has objects with 't' and 's' properties)
   */
  private _isKeyframeArray(value: unknown): boolean {
    return (
      Array.isArray(value) &&
      value.length > 0 &&
      typeof value[0] === 'object' &&
      value[0] !== null &&
      't' in value[0] &&
      's' in value[0]
    );
  }

  /**
   * Get all slot IDs in the animation
   * @returns Array of slot ID strings
   */
  public getSlotIds(): string[] {
    if (!this._dotLottieCore) return [];

    const ids = this._dotLottieCore.get_slot_ids();

    if (Array.isArray(ids)) {
      return ids as string[];
    }

    return [];
  }

  /**
   * Get the type of a slot
   * @param slotId - The slot ID to query
   * @returns The slot type ('color', 'gradient', 'text', 'scalar', 'vector', 'position', 'image') or undefined
   */
  public getSlotType(slotId: string): SlotType | undefined {
    if (!this._dotLottieCore) return undefined;

    const type = this._dotLottieCore.get_slot_type(slotId);

    if (!type) return undefined;

    return type as SlotType;
  }

  /**
   * Get the current value of a slot
   * @param slotId - The slot ID to query
   * @returns The parsed slot value or undefined if not found
   */
  public getSlot(slotId: string): unknown {
    if (!this._dotLottieCore) return undefined;

    const slotStr = this._dotLottieCore.get_slot_str(slotId);

    if (!slotStr) return undefined;

    try {
      return JSON.parse(slotStr);
    } catch {
      return undefined;
    }
  }

  /**
   * Get all slots as an object with slot IDs as keys
   * @returns Object containing all slots, or empty object if not loaded
   */
  public getSlots(): Record<string, unknown> {
    if (!this._dotLottieCore) return {};

    try {
      return JSON.parse(this._dotLottieCore.get_slots_str());
    } catch {
      return {};
    }
  }

  /**
   * Set a color slot value
   * @param slotId - The slot ID to set
   * @param value - Static color [r, g, b, a] or array of keyframes
   * @returns true if successful
   */
  public setColorSlot(slotId: string, value: ColorSlotValue): boolean {
    if (this._dotLottieCore === null) return false;

    const isAnimated = this._isKeyframeArray(value);
    const slotJson = JSON.stringify({ a: isAnimated ? 1 : 0, k: value });

    const result = this._dotLottieCore.set_slot_str(slotId, slotJson);

    this._dotLottieCore.render();
    this._draw();

    return result;
  }

  /**
   * Set a scalar slot value (single number like rotation, opacity)
   * @param slotId - The slot ID to set
   * @param value - Static number or array of keyframes
   * @returns true if successful
   */
  public setScalarSlot(slotId: string, value: ScalarSlotValue): boolean {
    if (this._dotLottieCore === null) return false;

    const isAnimated = typeof value !== 'number';
    const slotJson = JSON.stringify({ a: isAnimated ? 1 : 0, k: value });

    const result = this._dotLottieCore.set_slot_str(slotId, slotJson);

    this._dotLottieCore.render();
    this._draw();

    return result;
  }

  /**
   * Set a vector slot value (2D or 3D point for position, scale, etc.)
   * Handles both "vector" and "position" slot types
   * @param slotId - The slot ID to set
   * @param value - Static vector [x, y] or array of keyframes
   * @returns true if successful
   */
  public setVectorSlot(slotId: string, value: VectorSlotValue): boolean {
    if (this._dotLottieCore === null) return false;

    const isAnimated = this._isKeyframeArray(value);
    const slotJson = JSON.stringify({ a: isAnimated ? 1 : 0, k: value });

    const result = this._dotLottieCore.set_slot_str(slotId, slotJson);

    this._dotLottieCore.render();
    this._draw();

    return result;
  }

  /**
   * Set a gradient slot value
   * @param slotId - The slot ID to set
   * @param value - Static gradient or array of keyframes
   * @param colorStopCount - Number of color stops
   * @returns true if successful
   */
  public setGradientSlot(slotId: string, value: GradientSlotValue, colorStopCount: number): boolean {
    if (this._dotLottieCore === null) return false;

    const isAnimated = this._isKeyframeArray(value);
    const slotJson = JSON.stringify({ k: { a: isAnimated ? 1 : 0, k: value }, p: colorStopCount });

    const result = this._dotLottieCore.set_slot_str(slotId, slotJson);

    this._dotLottieCore.render();
    this._draw();

    return result;
  }

  /**
   * Set a bezier path slot value, replacing the geometry of a path (`ty: "sh"`) property
   * @param slotId - The slot ID to set
   * @param value - Static path or array of keyframes. Omitted tangents default to zero
   * @returns true if successful
   */
  public setBezierPathSlot(slotId: string, value: BezierPathSlotValue): boolean {
    if (this._dotLottieCore === null) return false;

    const toLottiePath = (path: BezierPath): Record<string, unknown> => {
      const zeroTangents = path.v.map(() => [0, 0]);

      return { i: path.i ?? zeroTangents, o: path.o ?? zeroTangents, v: path.v, c: path.c ?? false };
    };

    // Lottie wraps a keyframed path value in a single-element array.
    const slotJson = Array.isArray(value)
      ? JSON.stringify({ a: 1, k: value.map((keyframe) => ({ ...keyframe, s: [toLottiePath(keyframe.s)] })) })
      : JSON.stringify({ a: 0, k: toLottiePath(value) });

    const result = this._dotLottieCore.set_slot_str(slotId, slotJson);

    this._dotLottieCore.render();
    this._draw();

    return result;
  }

  /**
   * Set a text slot value (always static - text documents don't support animation)
   * Supports partial updates - only provided properties will be changed, others inherit from existing value
   * @param slotId - The slot ID to set
   * @param value - Text document properties (partial allowed)
   * @returns true if successful
   */
  public setTextSlot(slotId: string, value: TextSlotValue): boolean {
    if (this._dotLottieCore === null) return false;

    const existingStr = this._dotLottieCore.get_slot_str(slotId);
    let mergedTextDoc = value;

    if (existingStr) {
      const existingValue = JSON.parse(existingStr);

      if (existingValue && 'k' in existingValue && Array.isArray(existingValue.k)) {
        const keyframe0 = existingValue.k[0] as Record<string, unknown>;

        if ('s' in keyframe0 && typeof keyframe0['s'] === 'object') {
          mergedTextDoc = {
            ...(keyframe0['s'] as Record<string, unknown>),
            ...value,
          };
        }
      }
    }

    const slotJson = JSON.stringify({
      a: 0,
      k: [{ t: 0, s: mergedTextDoc }],
    });

    const result = this._dotLottieCore.set_slot_str(slotId, slotJson);

    this._dotLottieCore.render();
    this._draw();

    return result;
  }

  /**
   * Set an image slot to a custom source.
   *
   * The WASM renderer can only decode embedded images, so `http(s)://` URLs are fetched
   * and inlined as a `data:` URI before being handed to the core. `data:` URIs and
   * package-relative file names are passed through unchanged.
   * A newer animation load or destroy supersedes a fetch that is still pending.
   * @param slotId - The image slot ID to set
   * @param src - The image source: a `data:` URI, an `http(s)://` URL, or a package `i/` file name
   * @returns true if successful
   */
  public async setImageSlot(slotId: string, src: string): Promise<boolean> {
    if (this._dotLottieCore === null) return false;

    const loadGeneration = this._loadGeneration;
    const resolvedSrc = await resolveImageSlotSrc(src);

    // load() replaces the animation without dropping the core, so a null check is not enough.
    if (this._dotLottieCore === null || loadGeneration !== this._loadGeneration) return false;

    const result = this._dotLottieCore.set_image_slot(slotId, resolvedSrc);

    this._dotLottieCore.render();
    this._draw();

    return result;
  }

  /**
   * Reset a slot to its original value
   * @param slotId - The slot ID to reset
   * @returns true if successful
   */
  public resetSlot(slotId: string): boolean {
    if (this._dotLottieCore === null) return false;

    const result = this._dotLottieCore.reset_slot(slotId);

    this._dotLottieCore.render();
    this._draw();

    return result;
  }

  /**
   * Clear a slot's custom value
   * @param slotId - The slot ID to clear
   * @returns true if successful
   */
  public clearSlot(slotId: string): boolean {
    if (this._dotLottieCore === null) return false;

    const result = this._dotLottieCore.clear_slot(slotId);

    this._dotLottieCore.render();
    this._draw();

    return result;
  }

  /**
   * Reset all slots to their original values
   * @returns true if successful
   */
  public resetSlots(): boolean {
    if (this._dotLottieCore === null) return false;

    const result = this._dotLottieCore.reset_slots();

    this._dotLottieCore.render();
    this._draw();

    return result;
  }

  /**
   * Clear all slot custom values
   * @returns true if successful
   */
  public clearSlots(): boolean {
    if (this._dotLottieCore === null) return false;

    const result = this._dotLottieCore.clear_slots();

    this._dotLottieCore.render();
    this._draw();

    return result;
  }

  // #endregion

  /**
   * Updates the layout configuration for positioning and scaling the animation.
   * Changes how the animation fits and aligns within the canvas without requiring a reload.
   * @param layout - New layout configuration with fit mode and alignment values
   */
  public setLayout(layout: Layout): void {
    if (this._dotLottieCore === null) return;

    this._dotLottieCore.set_layout(layout.fit ?? 'contain', layout.align?.[0] ?? 0.5, layout.align?.[1] ?? 0.5);
  }

  /**
   * Sets a custom viewport region for rendering a portion of the animation.
   * Defines a rectangular area to render, useful for implementing animation clipping or panning effects.
   * @param x - X coordinate of the viewport's top-left corner
   * @param y - Y coordinate of the viewport's top-left corner
   * @param width - Width of the viewport in pixels
   * @param height - Height of the viewport in pixels
   * @returns True if viewport was set successfully, false otherwise
   */
  public setViewport(x: number, y: number, width: number, height: number): boolean {
    if (this._dotLottieCore === null) return false;

    return this._dotLottieCore.set_viewport(x, y, width, height);
  }

  /**
   * Configures the URL for loading the WASM module.
   * Call this before creating any player instances or calling `preload()` to load the WASM
   * from a custom CDN or local path.
   *
   * Setting an explicit URL also disables the built-in jsdelivr/unpkg fallback: a failure
   * to load from your URL surfaces as an error instead of falling through to a CDN.
   * It also disables the automatic choice of the SIMD build: the file at `url` is loaded
   * as is, so point it at `dotlottie-player.simd.wasm` only when `isWasmSimdSupported()`
   * returns true.
   * A load that is already in flight when this is called keeps the URLs it started with.
   * @param url - URL pointing to the dotlottie WASM file
   */
  public static setWasmUrl(url: string): void {
    dotLottieWasmLoader().setWasmUrl(url);
  }

  /**
   * Limits how many threads the scripts of all players use, the one that they draw on
   * included. Unless this is called it is as many as there are cores, up to 8. With 1, scripts do
   * the jobs of a frame on the thread that draws. Their workers have one thread at least.
   *
   * Call this before creating any player instances.
   * @param count - The most threads to use
   */
  public static setScriptThreads(count: number): void {
    chooseScriptThreads(count);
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
    chooseScriptThreadsUrl(url);
  }

  /**
   * Starts fetching and compiling the WASM module before any player is constructed.
   * Call this at app or route load to take the WASM download off the first animation's critical path.
   */
  public static preload(): Promise<void> {
    return dotLottieWasmLoader().load();
  }

  /**
   * @experimental
   * Register a custom font for use in animations
   * @param fontName - The name of the font to register
   * @param fontSource - Either a URL string to fetch the font, or ArrayBuffer/Uint8Array of font data
   * @returns Promise<boolean> - true if registration succeeded, false otherwise
   */
  public static async registerFont(fontName: string, fontSource: string | ArrayBuffer | Uint8Array): Promise<boolean> {
    try {
      await dotLottieWasmLoader().load();

      let fontData: Uint8Array;

      if (typeof fontSource === 'string') {
        const response = await fetch(fontSource);

        if (!response.ok) {
          console.error(`Failed to fetch font from URL: ${fontSource}. Status: ${response.status}`);

          return false;
        }
        fontData = new Uint8Array(await response.arrayBuffer());
      } else if (fontSource instanceof Uint8Array) {
        fontData = fontSource;
      } else {
        fontData = new Uint8Array(fontSource);
      }

      const success = register_font(fontName, fontData);

      if (!success) {
        console.error(`Failed to register font "${fontName}". Font data may be invalid.`);
      }

      return success;
    } catch (error) {
      console.error(`Error registering font "${fontName}":`, error);

      return false;
    }
  }

  /**
   * Gets the original dimensions of the animation as defined in the source file.
   * Returns width and height in pixels representing the animation's intrinsic size.
   * @returns Object with width and height properties in pixels
   */
  public animationSize(): { height: number; width: number } {
    const size = this._dotLottieCore?.animation_size();

    return {
      width: size?.[0] ?? 0,
      height: size?.[1] ?? 0,
    };
  }

  // #region State Machine

  /**
   * @experimental
   * Loads a state machine by its ID from the dotLottie manifest.
   * State machines enable interactive, event-driven animation behaviors.
   * @param stateMachineId - The ID of the state machine to load (must exist in manifest)
   * @returns True if the state machine was loaded successfully, false otherwise
   */
  public stateMachineLoad(stateMachineId: string): boolean {
    if (!this._dotLottieCore) return false;

    return this._dotLottieCore.state_machine_load_from_id(stateMachineId);
  }

  /**
   * @experimental
   * Load a state machine from data string
   * @param stateMachineData - The state machine data as a string
   * @returns true if the state machine was loaded successfully
   */
  public stateMachineLoadData(stateMachineData: string): boolean {
    if (!this._dotLottieCore) return false;

    return this._dotLottieCore.state_machine_load(stateMachineData);
  }

  /**
   * @experimental
   * Set the state machine config
   * @param config - The state machine config
   */
  public stateMachineSetConfig(config: StateMachineConfig | null): void {
    this._stateMachineConfig = config;
  }

  /**
   * @experimental
   * Start the state machine
   * @returns true if the state machine was started successfully
   */
  public stateMachineStart(): boolean {
    if (this._dotLottieCore === null) return false;

    const started = this._dotLottieCore.sm_start(
      this._stateMachineConfig?.openUrlPolicy?.requireUserInteraction ?? true,
      (this._stateMachineConfig?.openUrlPolicy?.whitelist ?? []) as unknown[],
    );

    this._drainSmEvents();

    if (started) {
      this._isStateMachineRunning = true;
      this._setupStateMachineListeners();
      this._startAnimationLoop();
    }

    return started;
  }

  /**
   * @experimental
   * Stop the state machine
   * @returns true if the state machine was stopped successfully
   */
  public stateMachineStop(): boolean {
    if (!this._dotLottieCore) return false;

    const stopped = this._dotLottieCore.sm_stop();

    this._drainSmEvents();

    if (stopped) {
      this._isStateMachineRunning = false;
      this._cleanupStateMachineListeners();

      if (!this._needsFrames()) {
        this._stopAnimationLoop();
      }
    }

    return stopped;
  }

  /**
   * @experimental
   * Get the current status of the state machine
   * @returns The current status of the state machine as a string
   */
  public stateMachineGetStatus(): string {
    return this._dotLottieCore?.sm_status() ?? '';
  }

  /**
   * @experimental
   * Get the current state of the state machine
   * @returns The current state of the state machine as a string
   */
  public stateMachineGetCurrentState(): string {
    return this._dotLottieCore?.sm_current_state() ?? '';
  }

  /**
   * @experimental
   * Get the active state machine ID
   * @returns The active state machine ID as a string
   */
  public stateMachineGetActiveId(): string {
    return this._dotLottieCore?.state_machine_id() ?? '';
  }

  /**
   * @experimental
   * @deprecated The engine no longer supports this. It does nothing and returns false.
   * @param _state - The state to override to
   * @param _immediate - Whether to immediately transition to the state
   * @returns false
   */
  public stateMachineOverrideState(_state: string, _immediate: boolean = false): boolean {
    console.warn('[dotlottie-web] stateMachineOverrideState() is no longer supported by the engine and does nothing.');

    return false;
  }

  /**
   * @experimental
   * Set the seed used by the state machine's random number generator
   * @param seed - The seed value to use
   * @returns true if the seed was set successfully
   */
  public stateMachineSetSeed(seed: number): boolean {
    return this._dotLottieCore?.sm_set_seed(BigInt(Math.trunc(seed))) ?? false;
  }

  /**
   * @experimental
   * Get a specific state machine by ID
   * @param stateMachineId - The ID of the state machine to get
   * @returns The state machine data as a string
   */
  public stateMachineGet(stateMachineId: string): string {
    return this._dotLottieCore?.get_state_machine(stateMachineId) ?? '';
  }

  /**
   * @experimental
   * Get the list of state machine listeners
   * @returns Array of listener names
   */
  public stateMachineGetListeners(): string[] {
    if (!this._dotLottieCore) return [];

    const listeners = this._dotLottieCore.sm_framework_setup();

    if (Array.isArray(listeners)) {
      return listeners as string[];
    }

    return [];
  }

  /**
   * @experimental
   * Set a boolean input value for the state machine
   * @param name - The name of the boolean input
   * @param value - The boolean value to set
   */
  public stateMachineSetBooleanInput(name: string, value: boolean): boolean {
    return this._dotLottieCore?.sm_set_boolean_input(name, value) ?? false;
  }

  /**
   * @experimental
   * Set a numeric input value for the state machine
   * @param name - The name of the numeric input
   * @param value - The numeric value to set
   */
  public stateMachineSetNumericInput(name: string, value: number): boolean {
    return this._dotLottieCore?.sm_set_numeric_input(name, value) ?? false;
  }

  /**
   * @experimental
   * Set a string input value for the state machine
   * @param name - The name of the string input
   * @param value - The string value to set
   */
  public stateMachineSetStringInput(name: string, value: string): boolean {
    return this._dotLottieCore?.sm_set_string_input(name, value) ?? false;
  }

  /**
   * @experimental
   * Get a boolean input value from the state machine
   * @param name - The name of the boolean input
   * @returns The boolean value or undefined if not found
   */
  public stateMachineGetBooleanInput(name: string): boolean | undefined {
    return this._dotLottieCore?.sm_get_boolean_input(name) ?? undefined;
  }

  /**
   * @experimental
   * Get a numeric input value from the state machine
   * @param name - The name of the numeric input
   * @returns The numeric value or undefined if not found
   */
  public stateMachineGetNumericInput(name: string): number | undefined {
    return this._dotLottieCore?.sm_get_numeric_input(name) ?? undefined;
  }

  /**
   * @experimental
   * Get a string input value from the state machine
   * @param name - The name of the string input
   * @returns The string value or undefined if not found
   */
  public stateMachineGetStringInput(name: string): string | undefined {
    return this._dotLottieCore?.sm_get_string_input(name) ?? undefined;
  }

  /**
   * @experimental
   * Get all the inputs of the current state machine.
   * @returns An array of input keys followed by its type at n+1.
   */
  public stateMachineGetInputs(): string[] {
    if (!this._dotLottieCore) return [];

    const inputs = this._dotLottieCore.sm_get_inputs();

    if (Array.isArray(inputs)) {
      return inputs as string[];
    }

    return [];
  }

  /**
   * @experimental
   * Reset a state machine input to the initial value from its definition
   * @param name - The name of the input to reset
   */
  public stateMachineResetInput(name: string): void {
    this._dotLottieCore?.sm_reset_input(name);
  }

  /**
   * @experimental
   * Fire an event in the state machine
   * @param name - The name of the event to fire
   */
  public stateMachineFireEvent(name: string): void {
    this._dotLottieCore?.sm_fire(name);
  }

  /**
   * @experimental
   * Post a click event to the state machine
   * @param x - The x coordinate of the click
   * @param y - The y coordinate of the click
   */
  public stateMachinePostClickEvent(x: number, y: number): void {
    this._dotLottieCore?.sm_post_click(x, y);
  }

  /**
   * @experimental
   * Post a pointer up event to the state machine
   * @param x - The x coordinate of the pointer
   * @param y - The y coordinate of the pointer
   */
  public stateMachinePostPointerUpEvent(x: number, y: number): void {
    this._dotLottieCore?.sm_post_pointer_up(x, y);
  }

  /**
   * @experimental
   * Post a pointer down event to the state machine
   * @param x - The x coordinate of the pointer
   * @param y - The y coordinate of the pointer
   */
  public stateMachinePostPointerDownEvent(x: number, y: number): void {
    this._dotLottieCore?.sm_post_pointer_down(x, y);
  }

  /**
   * @experimental
   * Post a pointer move event to the state machine
   * @param x - The x coordinate of the pointer
   * @param y - The y coordinate of the pointer
   */
  public stateMachinePostPointerMoveEvent(x: number, y: number): void {
    this._dotLottieCore?.sm_post_pointer_move(x, y);
  }

  /**
   * @experimental
   * Post a pointer enter event to the state machine
   * @param x - The x coordinate of the pointer
   * @param y - The y coordinate of the pointer
   */
  public stateMachinePostPointerEnterEvent(x: number, y: number): void {
    this._dotLottieCore?.sm_post_pointer_enter(x, y);
  }

  /**
   * @experimental
   * Post a pointer exit event to the state machine
   * @param x - The x coordinate of the pointer
   * @param y - The y coordinate of the pointer
   */
  public stateMachinePostPointerExitEvent(x: number, y: number): void {
    this._dotLottieCore?.sm_post_pointer_exit(x, y);
  }

  private _onClick(event: MouseEvent): void {
    const position = getPointerPosition(event);

    if (position) {
      this.stateMachinePostClickEvent(position.x, position.y);
    }
  }

  private _onPointerUp(event: PointerEvent): void {
    const position = getPointerPosition(event);

    if (position) {
      this.stateMachinePostPointerUpEvent(position.x, position.y);
    }
  }

  private _onPointerDown(event: PointerEvent): void {
    const position = getPointerPosition(event);

    if (position) {
      this.stateMachinePostPointerDownEvent(position.x, position.y);
    }
  }

  private _onPointerMove(event: PointerEvent): void {
    const position = getPointerPosition(event);

    if (position) {
      this.stateMachinePostPointerMoveEvent(position.x, position.y);
    }
  }

  private _onPointerEnter(event: PointerEvent): void {
    const position = getPointerPosition(event);

    if (position) {
      this.stateMachinePostPointerEnterEvent(position.x, position.y);
    }
  }

  private _onPointerLeave(event: PointerEvent): void {
    const position = getPointerPosition(event);

    if (position) {
      this.stateMachinePostPointerExitEvent(position.x, position.y);
    }
  }

  private _setupStateMachineListeners(): void {
    if (IS_BROWSER && this._canvas instanceof HTMLCanvasElement && this._dotLottieCore !== null && this.isLoaded) {
      const listeners = this.stateMachineGetListeners();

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
  // #endregion
}
