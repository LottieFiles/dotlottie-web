/* tslint:disable */
/* eslint-disable */

export class CompInfo {
  private constructor();
  free(): void;
  [Symbol.dispose](): void;
  end: number;
  get fps(): number | undefined;
  set fps(value: number | null | undefined);
  height: number;
  start: number;
  width: number;
}

/**
 * Format that each sample has. Usually, this corresponds to the sampling
 * depth of the audio source. For example, 16 bit quantized samples can be
 * encoded in `i16` or `u16`. Note that the quantized sampling depth is not
 * directly visible for formats where [`is_float`] is true.
 *
 * Also note that the backend must support the encoding of the quantized
 * samples in the given format, as there is no generic transformation from one
 * format into the other done inside the frontend-library code. You can query
 * the supported formats by using [`supported_input_configs`].
 *
 * A good rule of thumb is to use [`SampleFormat::I16`] as this covers typical
 * music (WAV, MP3) as well as typical audio input devices on most platforms,
 *
 * [`is_float`]: SampleFormat::is_float
 * [`supported_input_configs`]: crate::traits::DeviceTrait::supported_input_configs
 */
export enum SampleFormat {
  /**
   * `i8` with a valid range of `i8::MIN..=i8::MAX` with `0` being the origin.
   */
  I8 = 0,
  /**
   * `i16` with a valid range of `i16::MIN..=i16::MAX` with `0` being the origin.
   */
  I16 = 1,
  /**
   * `I24` with a valid range of `-(1 << 23)..=((1 << 23) - 1)` with `0` being the origin.
   *
   * This format uses 4 bytes of storage but only 24 bits are significant.
   */
  I24 = 2,
  /**
   * `i32` with a valid range of `i32::MIN..=i32::MAX` with `0` being the origin.
   */
  I32 = 3,
  /**
   * `i64` with a valid range of `i64::MIN..=i64::MAX` with `0` being the origin.
   */
  I64 = 4,
  /**
   * `u8` with a valid range of `u8::MIN..=u8::MAX` with `1 << 7 == 128` being the origin.
   */
  U8 = 5,
  /**
   * `u16` with a valid range of `u16::MIN..=u16::MAX` with `1 << 15 == 32768` being the origin.
   */
  U16 = 6,
  /**
   * `U24` with a valid range of `0..=((1 << 24) - 1)` with `1 << 23 == 8388608` being the origin.
   *
   * This format uses 4 bytes of storage but only 24 bits are significant.
   */
  U24 = 7,
  /**
   * `u32` with a valid range of `u32::MIN..=u32::MAX` with `1 << 31` being the origin.
   */
  U32 = 8,
  /**
   * `U48` with a valid range of '0..(1 << 48)' with `1 << 47` being the origin
   * `u64` with a valid range of `u64::MIN..=u64::MAX` with `1 << 63` being the origin.
   */
  U64 = 9,
  /**
   * `f32` with a valid range of `-1.0..=1.0` with `0.0` being the origin.
   */
  F32 = 10,
  /**
   * `f64` with a valid range of `-1.0..=1.0` with `0.0` being the origin.
   */
  F64 = 11,
  /**
   * DSD 1-bit stream in u8 container (8 bits = 8 DSD samples) with 0x69 being the silence byte pattern.
   */
  DsdU8 = 12,
  /**
   * DSD 1-bit stream in u16 container (16 bits = 16 DSD samples) with 0x69 being the silence byte pattern.
   */
  DsdU16 = 13,
  /**
   * DSD 1-bit stream in u32 container (32 bits = 32 DSD samples) with 0x69 being the silence byte pattern.
   */
  DsdU32 = 14,
}

/**
 * The set of parameters used to describe how to open a stream.
 *
 * The sample format is omitted in favour of using a sample type.
 *
 * See also [`BufferSize`] for details on buffer size behavior and latency considerations.
 */
export class StreamConfig {
  private constructor();
  free(): void;
  [Symbol.dispose](): void;
  get buffer_size(): number | undefined;
  set buffer_size(value: number | null | undefined);
  channels: number;
  sample_rate: number;
}

/**
 * Plays into a host-owned canvas. The host sizes the canvas with CSS and
 * passes its size in device pixels to [`WebPlayer::resize`].
 */
export class WebPlayer {
  free(): void;
  [Symbol.dispose](): void;
  /**
   * Whether a load starts the script a file names as its own. It does
   * unless this is told otherwise.
   */
  allowScripts(is_allowed: boolean): void;
  /**
   * The id of the animation showing.
   */
  animation(): string | undefined;
  /**
   * The ids of the animations the file holds, in its order.
   */
  animations(): string[];
  /**
   * The encoded bytes of a voice's sound, to decode once. Nothing for a
   * sound the file names without holding its bytes.
   */
  audioAssetBytes(asset: bigint): Uint8Array | undefined;
  /**
   * `[voice, asset]` ids of every sound clip to be heard at the frame last
   * drawn. The player makes no sound itself; the list is state, not
   * events: start the voices not playing yet at their media time, stop the
   * ones that are gone, and seek any that drifted, which covers loops and
   * seeks as well. A voice id stays the same while its clip is in range.
   */
  audioVoiceIds(): BigUint64Array;
  /**
   * `[mediaTime, rate, gainLeft, gainRight]` per voice of `audioVoiceIds`,
   * in the same order. `mediaTime` is the point in the sound, in seconds,
   * that plays at the frame last drawn. `rate` is media seconds per second
   * of playback: it follows the speed and is zero while paused. The gains
   * are finite linear amplitude factors.
   */
  audioVoiceStates(): Float64Array;
  /**
   * The state the machine running is in.
   */
  currentState(): string | undefined;
  currentTime(): number;
  /**
   * Fires an event of the machine running. Whether it has one of that
   * name.
   */
  fire(event: string): boolean;
  /**
   * The size and the span of the animation showing.
   */
  info(): CompInfo | undefined;
  isPlaying(): boolean;
  /**
   * Whether a script is running.
   */
  isScripted(): boolean;
  /**
   * A key went down or came up, named as a keyboard event's `code`.
   * Whether it is a key a script can ask for.
   */
  key(code: string, is_down: boolean): boolean;
  /**
   * # Errors
   * When the bytes cannot be recognized, decoded or imported.
   */
  load(bytes: Uint8Array): CompInfo;
  /**
   * Registers a TrueType/OpenType font or collection for every later load.
   * Call it before `load`: an already loaded animation keeps its layout. A
   * snapshot registers its embedded fonts before these; an import registers
   * these first, in registration order.
   *
   * Returns the number of faces now registered, including the current
   * animation's embedded fonts, so it can drop after the next `load`.
   * Invalid bytes and files already registered add no faces.
   */
  loadFont(data: Uint8Array): number;
  /**
   * A marker of the animation showing, as its start and its end in
   * seconds.
   */
  marker(name: string): Float32Array | undefined;
  /**
   * A player that draws in memory and puts the pixels on the canvas.
   *
   * # Errors
   * When the canvas cannot be drawn into or its size is out of range.
   */
  constructor(canvas: HTMLCanvasElement);
  /**
   * A player that draws the canvas on the GPU, with WebGPU.
   *
   * # Errors
   * When the canvas's size is out of range, the browser has no WebGPU
   * or no GPU renderer runs on its adapter. The canvas can still be
   * given to `new` then, unless it is the canvas's WebGPU context that
   * was refused.
   */
  static onGpu(canvas: HTMLCanvasElement): Promise<WebPlayer>;
  pause(): void;
  play(): void;
  /**
   * A button went down: 0 is the primary one or a touch, 1 the
   * secondary, 2 the middle.
   */
  pointerDown(x: number, y: number, button: number): void;
  pointerEnter(x: number, y: number): void;
  pointerExit(x: number, y: number): void;
  pointerMove(x: number, y: number): void;
  pointerUp(x: number, y: number, button: number): void;
  /**
   * Gives a slot back what the file, or the theme showing, has for it.
   *
   * # Errors
   * When there is no such slot.
   */
  resetSlot(id: string): void;
  /**
   * Shows no theme.
   *
   * # Errors
   * When what the theme wrote cannot be taken back.
   */
  resetTheme(): void;
  /**
   * Sets the canvas's drawing-buffer size in device pixels, 1 to 8192 per
   * edge. The canvas's CSS size is the host's.
   *
   * # Errors
   * When either edge is out of range.
   */
  resize(width: number, height: number): void;
  /**
   * Starts a script the host brings: a WebAssembly module written
   * against `script.wit`.
   *
   * # Errors
   * When it is not a script this player runs, or it does not start.
   */
  runScript(wasm: Uint8Array): void;
  /**
   * The id of the script running, when it is one of the file's.
   */
  script(): string | undefined;
  /**
   * Why the script that ran was stopped, or did not start.
   */
  scriptError(): string | undefined;
  /**
   * The ids of the scripts the file holds.
   */
  scripts(): string[];
  seek(seconds: number): void;
  /**
   * Shows the animation of that id.
   *
   * # Errors
   * When the file holds none of that id.
   */
  setAnimation(id: string): CompInfo;
  /**
   * Sets the canvas background. Version-2 snapshots replace it, including
   * default white; version-1 snapshots and imports retain it. Call after
   * loading to override the stored background.
   */
  setBackgroundColor(red: number, green: number, blue: number, alpha: number): void;
  /**
   * Writes a boolean input of the machine running. Whether it has one.
   */
  setBooleanInput(name: string, value: boolean): boolean;
  /**
   * Sets what a script or a state machine says is told to: called with
   * a kind, a name or a text, and a number. A script says `emit` (a
   * name and a value), `log` (a line) and `scriptStopped` (why); a
   * state machine `stateEntered`, `stateLeft`, `custom`, `openUrl`,
   * `machineStarted`, `machineStopped` and `machineLooped`.
   */
  setListener(listener?: Function | null): void;
  setLoop(looping: boolean): void;
  setNumericInput(name: string, value: number): boolean;
  /**
   * Starts the script of that id, in place of the one running.
   *
   * # Errors
   * When the file holds none of that id, or the script does not start.
   */
  setScript(id: string): void;
  /**
   * Sets a number a script reads by name.
   */
  setScriptValue(name: string, value: number): void;
  /**
   * Writes a colour slot: red, green and blue from 0 to 1.
   *
   * # Errors
   * When there is no such slot, or it does not hold a colour.
   */
  setSlotColor(id: string, red: number, green: number, blue: number): void;
  /**
   * Writes a number slot, in the units of a Lottie file.
   *
   * # Errors
   * When there is no such slot, or it does not hold a number.
   */
  setSlotScalar(id: string, value: number): void;
  /**
   * Writes a vector slot, in the units of a Lottie file.
   *
   * # Errors
   * When there is no such slot, or it does not hold a vector.
   */
  setSlotVector(id: string, x: number, y: number): void;
  setSpeed(speed: number): void;
  setStringInput(name: string, value: string): boolean;
  /**
   * Shows the theme of that id.
   *
   * # Errors
   * When the file holds none of that id, or the player cannot show it.
   */
  setTheme(id: string): void;
  /**
   * What a slot holds: `color`, `scalar` or `vector`.
   */
  slotKind(id: string): string | undefined;
  /**
   * The ids of the slots of the animation showing.
   */
  slots(): string[];
  /**
   * Starts the state machine of that id, in place of the one running.
   *
   * # Errors
   * When the file holds none of that id, it does not read, or it has
   * no state to start in.
   */
  startStateMachine(id: string): void;
  /**
   * The ids of the state machines the file holds.
   */
  stateMachines(): string[];
  /**
   * Stops the script running and takes what it made off the scene.
   */
  stopScript(): void;
  /**
   * Stops the state machine running. What it showed stays shown.
   */
  stopStateMachine(): void;
  /**
   * The ids of the themes the file holds.
   */
  themes(): string[];
  /**
   * How far the wheel turned, added to what it turned since the last
   * frame.
   */
  wheel(x: number, y: number): void;
  /**
   * The name of what draws the frames: `thorvg` in memory, `minium` on
   * the GPU.
   */
  readonly renderer: string;
}

export type InitInput = RequestInfo | URL | Response | BufferSource | WebAssembly.Module;

export interface InitOutput {
  readonly memory: WebAssembly.Memory;
  readonly __wbg_webplayer_free: (a: number, b: number) => void;
  readonly webplayer_allowScripts: (a: number, b: number) => void;
  readonly webplayer_animation: (a: number) => [number, number];
  readonly webplayer_animations: (a: number) => [number, number];
  readonly webplayer_audioAssetBytes: (a: number, b: bigint) => [number, number];
  readonly webplayer_audioVoiceIds: (a: number) => [number, number];
  readonly webplayer_audioVoiceStates: (a: number) => [number, number];
  readonly webplayer_currentState: (a: number) => [number, number];
  readonly webplayer_currentTime: (a: number) => number;
  readonly webplayer_fire: (a: number, b: number, c: number) => number;
  readonly webplayer_info: (a: number) => number;
  readonly webplayer_isPlaying: (a: number) => number;
  readonly webplayer_isScripted: (a: number) => number;
  readonly webplayer_key: (a: number, b: number, c: number, d: number) => number;
  readonly webplayer_load: (a: number, b: number, c: number) => [number, number, number];
  readonly webplayer_loadFont: (a: number, b: number, c: number) => number;
  readonly webplayer_marker: (a: number, b: number, c: number) => [number, number];
  readonly webplayer_new: (a: any) => [number, number, number];
  readonly webplayer_onGpu: (a: any) => any;
  readonly webplayer_pause: (a: number) => void;
  readonly webplayer_play: (a: number) => void;
  readonly webplayer_pointerDown: (a: number, b: number, c: number, d: number) => void;
  readonly webplayer_pointerEnter: (a: number, b: number, c: number) => void;
  readonly webplayer_pointerExit: (a: number, b: number, c: number) => void;
  readonly webplayer_pointerMove: (a: number, b: number, c: number) => void;
  readonly webplayer_pointerUp: (a: number, b: number, c: number, d: number) => void;
  readonly webplayer_renderer: (a: number) => [number, number];
  readonly webplayer_resetSlot: (a: number, b: number, c: number) => [number, number];
  readonly webplayer_resetTheme: (a: number) => [number, number];
  readonly webplayer_resize: (a: number, b: number, c: number) => [number, number];
  readonly webplayer_runScript: (a: number, b: number, c: number) => [number, number];
  readonly webplayer_script: (a: number) => [number, number];
  readonly webplayer_scriptError: (a: number) => [number, number];
  readonly webplayer_scripts: (a: number) => [number, number];
  readonly webplayer_seek: (a: number, b: number) => void;
  readonly webplayer_setAnimation: (a: number, b: number, c: number) => [number, number, number];
  readonly webplayer_setBackgroundColor: (a: number, b: number, c: number, d: number, e: number) => void;
  readonly webplayer_setBooleanInput: (a: number, b: number, c: number, d: number) => number;
  readonly webplayer_setListener: (a: number, b: number) => void;
  readonly webplayer_setLoop: (a: number, b: number) => void;
  readonly webplayer_setNumericInput: (a: number, b: number, c: number, d: number) => number;
  readonly webplayer_setScript: (a: number, b: number, c: number) => [number, number];
  readonly webplayer_setScriptValue: (a: number, b: number, c: number, d: number) => void;
  readonly webplayer_setSlotColor: (
    a: number,
    b: number,
    c: number,
    d: number,
    e: number,
    f: number,
  ) => [number, number];
  readonly webplayer_setSlotScalar: (a: number, b: number, c: number, d: number) => [number, number];
  readonly webplayer_setSlotVector: (a: number, b: number, c: number, d: number, e: number) => [number, number];
  readonly webplayer_setSpeed: (a: number, b: number) => void;
  readonly webplayer_setStringInput: (a: number, b: number, c: number, d: number, e: number) => number;
  readonly webplayer_setTheme: (a: number, b: number, c: number) => [number, number];
  readonly webplayer_slotKind: (a: number, b: number, c: number) => [number, number];
  readonly webplayer_slots: (a: number) => [number, number];
  readonly webplayer_startStateMachine: (a: number, b: number, c: number) => [number, number];
  readonly webplayer_stateMachines: (a: number) => [number, number];
  readonly webplayer_stopScript: (a: number) => void;
  readonly webplayer_stopStateMachine: (a: number) => void;
  readonly webplayer_themes: (a: number) => [number, number];
  readonly webplayer_wheel: (a: number, b: number, c: number) => void;
  readonly __wbg_compinfo_free: (a: number, b: number) => void;
  readonly __wbg_get_compinfo_end: (a: number) => number;
  readonly __wbg_get_compinfo_fps: (a: number) => number;
  readonly __wbg_get_compinfo_height: (a: number) => number;
  readonly __wbg_get_compinfo_start: (a: number) => number;
  readonly __wbg_get_compinfo_width: (a: number) => number;
  readonly __wbg_set_compinfo_end: (a: number, b: number) => void;
  readonly __wbg_set_compinfo_fps: (a: number, b: number) => void;
  readonly __wbg_set_compinfo_height: (a: number, b: number) => void;
  readonly __wbg_set_compinfo_start: (a: number, b: number) => void;
  readonly __wbg_set_compinfo_width: (a: number, b: number) => void;
  readonly emscripten_webgl_get_current_context: () => number;
  readonly emscripten_webgl_make_context_current: (a: number) => number;
  readonly glActiveTexture: (a: number) => void;
  readonly glAttachShader: (a: number, b: number) => void;
  readonly glBindBuffer: (a: number, b: number) => void;
  readonly glBindBufferRange: (a: number, b: number, c: number, d: number, e: number) => void;
  readonly glBindFramebuffer: (a: number, b: number) => void;
  readonly glBindRenderbuffer: (a: number, b: number) => void;
  readonly glBindTexture: (a: number, b: number) => void;
  readonly glBindVertexArray: (a: number) => void;
  readonly glBlendEquation: (a: number) => void;
  readonly glBlendFunc: (a: number, b: number) => void;
  readonly glBlitFramebuffer: (
    a: number,
    b: number,
    c: number,
    d: number,
    e: number,
    f: number,
    g: number,
    h: number,
    i: number,
    j: number,
  ) => void;
  readonly glBufferData: (a: number, b: number, c: number, d: number) => void;
  readonly glClear: (a: number) => void;
  readonly glClearColor: (a: number, b: number, c: number, d: number) => void;
  readonly glClearDepthf: (a: number) => void;
  readonly glClearStencil: (a: number) => void;
  readonly glColorMask: (a: number, b: number, c: number, d: number) => void;
  readonly glCompileShader: (a: number) => void;
  readonly glCreateProgram: () => number;
  readonly glCreateShader: (a: number) => number;
  readonly glCullFace: (a: number) => void;
  readonly glDeleteBuffers: (a: number, b: number) => void;
  readonly glDeleteFramebuffers: (a: number, b: number) => void;
  readonly glDeleteProgram: (a: number) => void;
  readonly glDeleteRenderbuffers: (a: number, b: number) => void;
  readonly glDeleteShader: (a: number) => void;
  readonly glDeleteTextures: (a: number, b: number) => void;
  readonly glDeleteVertexArrays: (a: number, b: number) => void;
  readonly glDepthFunc: (a: number) => void;
  readonly glDepthMask: (a: number) => void;
  readonly glDisable: (a: number) => void;
  readonly glDisableVertexAttribArray: (a: number) => void;
  readonly glDrawArrays: (a: number, b: number, c: number) => void;
  readonly glDrawElements: (a: number, b: number, c: number, d: number) => void;
  readonly glEnable: (a: number) => void;
  readonly glEnableVertexAttribArray: (a: number) => void;
  readonly glFramebufferRenderbuffer: (a: number, b: number, c: number, d: number) => void;
  readonly glFramebufferTexture2D: (a: number, b: number, c: number, d: number, e: number) => void;
  readonly glFrontFace: (a: number) => void;
  readonly glGenBuffers: (a: number, b: number) => void;
  readonly glGenFramebuffers: (a: number, b: number) => void;
  readonly glGenRenderbuffers: (a: number, b: number) => void;
  readonly glGenTextures: (a: number, b: number) => void;
  readonly glGenVertexArrays: (a: number, b: number) => void;
  readonly glGetIntegerv: (a: number, b: number) => void;
  readonly glGetProgramInfoLog: (a: number, b: number, c: number, d: number) => void;
  readonly glGetProgramiv: (a: number, b: number, c: number) => void;
  readonly glGetShaderInfoLog: (a: number, b: number, c: number, d: number) => void;
  readonly glGetShaderiv: (a: number, b: number, c: number) => void;
  readonly glGetUniformBlockIndex: (a: number, b: number) => number;
  readonly glGetUniformLocation: (a: number, b: number) => number;
  readonly glInvalidateFramebuffer: (a: number, b: number, c: number) => void;
  readonly glLinkProgram: (a: number) => void;
  readonly glRenderbufferStorageMultisample: (a: number, b: number, c: number, d: number, e: number) => void;
  readonly glScissor: (a: number, b: number, c: number, d: number) => void;
  readonly glShaderSource: (a: number, b: number, c: number, d: number) => void;
  readonly glStencilFunc: (a: number, b: number, c: number) => void;
  readonly glStencilFuncSeparate: (a: number, b: number, c: number, d: number) => void;
  readonly glStencilOp: (a: number, b: number, c: number) => void;
  readonly glStencilOpSeparate: (a: number, b: number, c: number, d: number) => void;
  readonly glTexImage2D: (
    a: number,
    b: number,
    c: number,
    d: number,
    e: number,
    f: number,
    g: number,
    h: number,
    i: number,
  ) => void;
  readonly glTexParameteri: (a: number, b: number, c: number) => void;
  readonly glUniform1f: (a: number, b: number) => void;
  readonly glUniform1iv: (a: number, b: number, c: number) => void;
  readonly glUniformBlockBinding: (a: number, b: number, c: number) => void;
  readonly glUniformMatrix3fv: (a: number, b: number, c: number, d: number) => void;
  readonly glUseProgram: (a: number) => void;
  readonly glVertexAttrib4f: (a: number, b: number, c: number, d: number, e: number) => void;
  readonly glVertexAttribPointer: (a: number, b: number, c: number, d: number, e: number, f: number) => void;
  readonly glViewport: (a: number, b: number, c: number, d: number) => void;
  readonly _ZNSt11logic_errorC2EPKc: (a: number, b: number) => number;
  readonly _ZNSt12length_errorD1Ev: (a: number) => number;
  readonly _ZNSt3__212__next_primeEm: (a: number) => number;
  readonly _ZNSt3__25mutex4lockEv: (a: number) => void;
  readonly _ZdaPvm: (a: number, b: number) => void;
  readonly __assert_fail: (a: number, b: number, c: number, d: number) => void;
  readonly __cxa_allocate_exception: (a: number) => number;
  readonly __cxa_atexit: (a: number, b: number, c: number) => number;
  readonly __cxa_guard_abort: (a: number) => void;
  readonly __cxa_guard_acquire: (a: number) => number;
  readonly __cxa_guard_release: (a: number) => void;
  readonly __cxa_pure_virtual: () => void;
  readonly __cxa_throw: (a: number, b: number, c: number) => void;
  readonly abort: () => void;
  readonly atoi: (a: number) => number;
  readonly bsearch: (a: number, b: number, c: number, d: number, e: number) => number;
  readonly calloc: (a: number, b: number) => number;
  readonly free: (a: number) => void;
  readonly malloc: (a: number) => number;
  readonly modff: (a: number, b: number) => number;
  readonly qsort: (a: number, b: number, c: number, d: number) => void;
  readonly realloc: (a: number, b: number) => number;
  readonly remainderf: (a: number, b: number) => number;
  readonly strcat: (a: number, b: number) => number;
  readonly strchr: (a: number, b: number) => number;
  readonly strcmp: (a: number, b: number) => number;
  readonly strcpy: (a: number, b: number) => number;
  readonly strdup: (a: number) => number;
  readonly strstr: (a: number, b: number) => number;
  readonly _ZdlPvm: (a: number, b: number) => void;
  readonly _ZNSt20bad_array_new_lengthC1Ev: (a: number) => number;
  readonly _ZNSt20bad_array_new_lengthD1Ev: (a: number) => number;
  readonly _ZNSt3__25mutex6unlockEv: (a: number) => void;
  readonly _ZNSt3__25mutexD1Ev: (a: number) => number;
  readonly __cxa_thread_atexit: (a: number, b: number, c: number) => number;
  readonly __wbg_get_streamconfig_buffer_size: (a: number) => number;
  readonly __wbg_get_streamconfig_channels: (a: number) => number;
  readonly __wbg_get_streamconfig_sample_rate: (a: number) => number;
  readonly __wbg_set_streamconfig_buffer_size: (a: number, b: number) => void;
  readonly __wbg_set_streamconfig_channels: (a: number, b: number) => void;
  readonly __wbg_set_streamconfig_sample_rate: (a: number, b: number) => void;
  readonly __wbg_streamconfig_free: (a: number, b: number) => void;
  readonly wasm_bindgen_1699739f8497c7e1___convert__closures_____invoke___f64______true_: (
    a: number,
    b: number,
    c: number,
  ) => void;
  readonly wasm_bindgen_1699739f8497c7e1___convert__closures_____invoke___wasm_bindgen_1699739f8497c7e1___JsValue__core_ed718c3d60ebd546___result__Result_____wasm_bindgen_1699739f8497c7e1___JsError___true_: (
    a: number,
    b: number,
    c: any,
  ) => [number, number];
  readonly wasm_bindgen_1699739f8497c7e1___convert__closures_____invoke___js_sys_b3916f1407908e12___Function_fn_wasm_bindgen_1699739f8497c7e1___JsValue_____wasm_bindgen_1699739f8497c7e1___sys__Undefined___js_sys_b3916f1407908e12___Function_fn_wasm_bindgen_1699739f8497c7e1___JsValue_____wasm_bindgen_1699739f8497c7e1___sys__Undefined_______true_: (
    a: number,
    b: number,
    c: any,
    d: any,
  ) => void;
  readonly wasm_bindgen_1699739f8497c7e1___convert__closures_____invoke___wasm_bindgen_1699739f8497c7e1___JsValue______true_: (
    a: number,
    b: number,
    c: any,
  ) => void;
  readonly wasm_bindgen_1699739f8497c7e1___convert__closures_____invoke_______true_: (a: number, b: number) => void;
  readonly __wbindgen_malloc_command_export: (a: number, b: number) => number;
  readonly __wbindgen_realloc_command_export: (a: number, b: number, c: number, d: number) => number;
  readonly __wbindgen_exn_store_command_export: (a: number) => void;
  readonly __externref_table_alloc_command_export: () => number;
  readonly __wbindgen_externrefs: WebAssembly.Table;
  readonly __wbindgen_free_command_export: (a: number, b: number, c: number) => void;
  readonly __wbindgen_destroy_closure_command_export: (a: number, b: number) => void;
  readonly __externref_drop_slice_command_export: (a: number, b: number) => void;
  readonly __externref_table_dealloc_command_export: (a: number) => void;
  readonly __wbindgen_start: () => void;
}

export type SyncInitInput = BufferSource | WebAssembly.Module;

/**
 * Instantiates the given `module`, which can either be bytes or
 * a precompiled `WebAssembly.Module`.
 *
 * @param {{ module: SyncInitInput }} module - Passing `SyncInitInput` directly is deprecated.
 *
 * @returns {InitOutput}
 */
export function initSync(module: { module: SyncInitInput } | SyncInitInput): InitOutput;

/**
 * If `module_or_path` is {RequestInfo} or {URL}, makes a request and
 * for everything else, calls `WebAssembly.instantiate` directly.
 *
 * @param {{ module_or_path: InitInput | Promise<InitInput> }} module_or_path - Passing `InitInput` directly is deprecated.
 *
 * @returns {Promise<InitOutput>}
 */
export default function __wbg_init(
  module_or_path?: { module_or_path: InitInput | Promise<InitInput> } | InitInput | Promise<InitInput>,
): Promise<InitOutput>;
