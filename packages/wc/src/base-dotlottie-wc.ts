import type { Config, DotLottie, DotLottieWorker } from '@lottiefiles/dotlottie-web';
import type { TemplateResult } from 'lit';
import { css, html, LitElement } from 'lit';
// eslint-disable-next-line @typescript-eslint/no-unused-vars
import { property, state } from 'lit/decorators.js';

type DeclaredConfig = Omit<Config, 'animationId' | 'canvas' | 'data' | 'src'>;

export abstract class BaseDotLottieWC<T extends DotLottie | DotLottieWorker> extends LitElement {
  private _animationId?: string;

  private _src: Config['src'];

  private _data: Config['data'];

  private _loop: Config['loop'];

  private _loopCount: Config['loopCount'];

  private _autoplay: Config['autoplay'];

  private _speed: Config['speed'];

  private _volume: Config['volume'];

  private _segment: Config['segment'];

  private _mode: Config['mode'];

  private _marker: Config['marker'];

  private _backgroundColor: Config['backgroundColor'];

  private _renderConfig: Config['renderConfig'];

  private _useFrameInterpolation: Config['useFrameInterpolation'];

  private _themeId: Config['themeId'];

  private _themeData?: string;

  private _layout: Config['layout'];

  private _stateMachineId: Config['stateMachineId'];

  private _stateMachineConfig: Config['stateMachineConfig'];

  private _stateMachineIdPending = false;

  private _applyStateMachineId(): void {
    const value = this._stateMachineId;

    if (value) {
      if (this.dotLottie?.stateMachineLoad(value)) {
        this.dotLottie.stateMachineStart();
      }
    } else {
      this.dotLottie?.stateMachineStop();
    }
  }

  private _isPlayerReady(): boolean {
    return this.dotLottie?.isReady ?? false;
  }

  @property({ type: String })
  public get animationId(): string | undefined {
    return this._isPlayerReady() ? this.dotLottie?.activeAnimationId : this._animationId;
  }

  public set animationId(value: string | undefined) {
    this._animationId = value;

    if (value && this.dotLottie && this.dotLottie.activeAnimationId !== value) {
      this.dotLottie.loadAnimation(value);
    }
  }

  @property({ type: String })
  public get src(): Config['src'] {
    return this._src;
  }

  public set src(value: Config['src']) {
    if (value === this._src) return;

    this._src = value;

    if (value && this.dotLottie) {
      this.dotLottie.load({
        ...this._declaredConfig(),
        src: value,
        data: this._data,
        animationId: this._animationId,
      });
    }
  }

  @property({ type: String })
  public get data(): Config['data'] {
    return this._data;
  }

  public set data(value: Config['data']) {
    if (value === this._data) return;

    this._data = value;

    if (value && this.dotLottie) {
      this.dotLottie.load({
        ...this._declaredConfig(),
        src: this._src,
        data: value,
        animationId: this._animationId,
      });
    }
  }

  @property({ type: Boolean })
  public get loop(): Config['loop'] {
    return this._isPlayerReady() ? this.dotLottie?.loop : this._loop;
  }

  public set loop(value: Config['loop']) {
    this._loop = value;
    this.dotLottie?.setLoop(value ?? false);
  }

  // Read is not delegated: dotLottie.loopCount counts completed loops, this is the configured maximum.
  @property({ type: Number })
  public get loopCount(): Config['loopCount'] {
    return this._loopCount;
  }

  public set loopCount(value: Config['loopCount']) {
    this._loopCount = value;
    this.dotLottie?.setLoopCount(value ?? 0);
  }

  @property({ type: Boolean })
  public get autoplay(): Config['autoplay'] {
    return this._isPlayerReady() ? this.dotLottie?.autoplay : this._autoplay;
  }

  public set autoplay(value: Config['autoplay']) {
    this._autoplay = value;
  }

  @property({ type: Number })
  public get speed(): Config['speed'] {
    return this._isPlayerReady() ? this.dotLottie?.speed : this._speed;
  }

  public set speed(value: Config['speed']) {
    this._speed = value;
    this.dotLottie?.setSpeed(value ?? 1);
  }

  @property({ type: Number })
  public get volume(): Config['volume'] {
    return this._isPlayerReady() ? this.dotLottie?.volume : this._volume;
  }

  public set volume(value: Config['volume']) {
    this._volume = value;
    this.dotLottie?.setVolume(value ?? 1);
  }

  @property({ type: Array })
  public get segment(): Config['segment'] {
    return this._isPlayerReady() ? this.dotLottie?.segment : this._segment;
  }

  public set segment(value: Config['segment']) {
    this._segment = value;

    if (!this.dotLottie) return;

    if (Array.isArray(value) && value.length === 2 && typeof value[0] === 'number' && typeof value[1] === 'number') {
      this.dotLottie.setSegment(value[0], value[1]);
    } else {
      this.dotLottie.resetSegment();
    }
  }

  @property({ type: String })
  public get mode(): Config['mode'] {
    return this._isPlayerReady() ? this.dotLottie?.mode : this._mode;
  }

  public set mode(value: Config['mode']) {
    this._mode = value;
    this.dotLottie?.setMode(value || 'forward');
  }

  @property({ type: String })
  public get marker(): Config['marker'] {
    return this._isPlayerReady() ? this.dotLottie?.marker : this._marker;
  }

  public set marker(value: Config['marker']) {
    this._marker = value;
    this.dotLottie?.setMarker(value ?? '');
  }

  @property({ type: String })
  public get backgroundColor(): Config['backgroundColor'] {
    return this._isPlayerReady() ? this.dotLottie?.backgroundColor : this._backgroundColor;
  }

  public set backgroundColor(value: Config['backgroundColor']) {
    this._backgroundColor = value;
    this.dotLottie?.setBackgroundColor(value ?? '');
  }

  @property({ type: Object })
  public get renderConfig(): Config['renderConfig'] {
    return this._isPlayerReady() ? this.dotLottie?.renderConfig : this._renderConfig;
  }

  public set renderConfig(value: Config['renderConfig']) {
    this._renderConfig = value;
    this.dotLottie?.setRenderConfig({ freezeOnOffscreen: true, ...value });
  }

  @property({
    type: Boolean,
    converter: {
      // Removal leaves the property undeclared so the player default is restored.
      fromAttribute: (value: string | null) => (value === null ? undefined : value !== 'false'),
    },
  })
  public get useFrameInterpolation(): Config['useFrameInterpolation'] {
    return this._isPlayerReady() ? this.dotLottie?.useFrameInterpolation : this._useFrameInterpolation;
  }

  public set useFrameInterpolation(value: Config['useFrameInterpolation']) {
    this._useFrameInterpolation = value;
    this.dotLottie?.setUseFrameInterpolation(value ?? true);
  }

  @property({ type: String })
  public get themeId(): Config['themeId'] {
    return this._isPlayerReady() ? this.dotLottie?.activeThemeId : this._themeId;
  }

  public set themeId(value: Config['themeId']) {
    this._themeId = value;
    this.dotLottie?.setTheme(value ?? '');
  }

  @property({ type: String })
  public get themeData(): string | undefined {
    return this._themeData;
  }

  public set themeData(value: string | undefined) {
    this._themeData = value;
    this.dotLottie?.setThemeData(value ?? '');
  }

  // Read is not delegated: the worker proxy only mirrors the layout after a round trip.
  @property({ type: Object })
  public get layout(): Config['layout'] {
    return this._layout;
  }

  public set layout(value: Config['layout']) {
    this._layout = value;
    this.dotLottie?.setLayout({ fit: 'contain', align: [0.5, 0.5], ...value });
  }

  @property({ type: String })
  public workerId?: string;

  @property({ type: String })
  public get stateMachineId(): Config['stateMachineId'] {
    return this._stateMachineId;
  }

  public set stateMachineId(value: Config['stateMachineId']) {
    if (value === this._stateMachineId) return;

    this._stateMachineId = value;

    if (!this.dotLottie?.isLoaded) {
      // Applied by the 'load' listener once the animation finishes loading.
      this._stateMachineIdPending = true;

      return;
    }

    this._stateMachineIdPending = false;
    this._applyStateMachineId();
  }

  @property({ type: Object })
  public get stateMachineConfig(): Config['stateMachineConfig'] {
    return this._stateMachineConfig;
  }

  public set stateMachineConfig(value: Config['stateMachineConfig']) {
    this._stateMachineConfig = value;
    this.dotLottie?.stateMachineSetConfig(value ?? null);
  }

  /**
   * Supplies bytes for assets the player cannot load itself. Set it as a property before `src` or `data`.
   */
  @property({ attribute: false })
  public assetResolver: Config['assetResolver'];

  /**
   * Whether the script that a file names as its initial one starts. Used by the next `src` or `data`.
   */
  @property({
    type: Boolean,
    converter: {
      fromAttribute: (value: string | null) => (value === null ? undefined : value !== 'false'),
    },
  })
  public autoplayScripts: Config['autoplayScripts'];

  /**
   * Whether the page does not react to what a script hears. Used by the next `src` or `data`.
   */
  @property({ type: Boolean })
  public captureInput: Config['captureInput'];

  @state()
  public dotLottie: T | null = null;

  public static override styles = css`
    :host {
      display: block;
      position: relative;
    }

    :host > canvas {
      width: 100%;
      height: 100%;
    }
  `;

  private _declaredConfig(): DeclaredConfig {
    return {
      loop: this._loop,
      loopCount: this._loopCount,
      autoplay: this._autoplay,
      autoplayScripts: this.autoplayScripts,
      captureInput: this.captureInput,
      speed: this._speed,
      volume: this._volume,
      segment: this._segment,
      marker: this._marker,
      mode: this._mode,
      renderConfig: this._renderConfig,
      useFrameInterpolation: this._useFrameInterpolation,
      themeId: this._themeId,
      layout: this._layout,
      backgroundColor: this._backgroundColor,
      stateMachineConfig: this._stateMachineConfig,
      stateMachineId: this._stateMachineId,
      assetResolver: this.assetResolver,
    };
  }

  private _init(): void {
    const canvas = document.createElement('canvas');

    this.shadowRoot?.appendChild(canvas);

    this.dotLottie = this._createDotLottieInstance({
      ...this._declaredConfig(),
      canvas,
      src: this.src,
      data: this.data,
      animationId: this._animationId,
      workerId: this.workerId,
    });

    // The core clears theme data on every load, so re-apply it after each one.
    this.dotLottie.addEventListener('load', () => {
      if (this._themeData && !this._themeId) {
        this.dotLottie?.setThemeData(this._themeData);
      }
    });

    this._stateMachineIdPending = false;
    this.dotLottie.addEventListener('load', () => {
      if (!this._stateMachineIdPending) return;

      this._stateMachineIdPending = false;
      this._applyStateMachineId();
    });
  }

  public override connectedCallback(): void {
    super.connectedCallback();
    this._init();
  }

  public override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.dotLottie?.destroy();
    this.dotLottie = null;
    this.shadowRoot?.querySelector('canvas')?.remove();
  }

  protected abstract _createDotLottieInstance(config: Config & { workerId?: string }): T;

  public override render(): TemplateResult {
    return html`<slot></slot>`;
  }
}
