/* tslint:disable */
/* eslint-disable */

/** What plays the sounds of scripts, each of which has a number. */
export interface ScriptAudio {
  /** An MP3 or a WAV. */
  addFile(sound: number, data: Uint8Array): void;
  /** Samples from -1 to 1: left, right, left if stereo. They are the player's memory. */
  addSamples(sound: number, samples: Float32Array, rate: number, stereo: boolean): void;
  remove(sound: number): void;
  /**
   * Called in each frame of the script while anything plays. There are 11 words for each
   * playback of which something is new, and they are the player's memory. `true` has the
   * next call say all of what plays.
   */
  play(records: Uint32Array): boolean;
  setVolume(volume: number): void;
  /** The script is gone, and all of its sounds. */
  end(): void;
}

/** What an input of a script is. */
export type ScriptInput = number | boolean | string | Float32Array;

export class DotLottiePlayerWasm {
  free(): void;
  [Symbol.dispose](): void;
  animation_id(): string | undefined;
  /**
   * `[width, height]` of the animation in its native coordinate space.
   */
  animation_size(): Float32Array;
  /**
   * Returns the current global audio volume multiplier.
   */
  audio_volume(): number;
  autoplay(): boolean;
  autoplay_scripts(): boolean;
  background_a(): number;
  background_b(): number;
  background_g(): number;
  background_r(): number;
  clear_marker(): void;
  clear_segment(): boolean;
  clear_slot(id: string): boolean;
  clear_slots(): boolean;
  current_frame(): number;
  current_loop_count(): number;
  /**
   * Name of the currently active marker, or `undefined` if none.
   */
  current_marker(): string | undefined;
  duration(): number;
  emit_on_loop(): void;
  /**
   * Fires one that is a trigger.
   */
  fire_script_trigger(id: string): boolean;
  /**
   * Zero-copy `Uint8Array` view into WASM linear memory.
   *
   * **Use the returned array immediately.**  Do not store the reference across
   * any call that may reallocate the buffer (e.g. `resize` / `load_animation`
   * with different dimensions).
   */
  get_pixel_buffer(): Uint8Array;
  /**
   * Get all slot IDs as a JS array.
   */
  get_slot_ids(): any;
  /**
   * Get the JSON value of a single slot by ID, or `undefined` if not found.
   */
  get_slot_str(id: string): string | undefined;
  /**
   * Get the type string of a slot, or `undefined` if not found.
   */
  get_slot_type(id: string): string | undefined;
  /**
   * Get all slots as a JSON object string.
   */
  get_slots_str(): string;
  /**
   * Returns the raw JSON definition of a state machine by ID, or `undefined`.
   */
  get_state_machine(id: string): string | undefined;
  /**
   * Returns the current affine transform as a flat `Float32Array`.
   */
  get_transform(): Float32Array;
  height(): number;
  is_complete(): boolean;
  /**
   * Whether there is a script, which draws in each `tick` also when no animation plays: go
   * on calling that while there is.
   */
  is_script_running(): boolean;
  layout_align_x(): number;
  layout_align_y(): number;
  layout_fit(): string;
  /**
   * Load a Lottie JSON animation.
   *
   * `setup_target` must have been called first.
   */
  load_animation(data: string): boolean;
  /**
   * Load an animation from an already-loaded .lottie archive by its ID.
   *
   * `setup_target` must have been called first.
   */
  load_animation_from_id(id: string): boolean;
  /**
   * Load a .lottie archive from raw bytes, and what its manifest says starts with it:
   * an animation, a script over it, or a script alone. That a script failed is not an
   * error here, see `script_error`.
   *
   * `setup_target` must have been called first.
   */
  load_dotlottie_data(data: Uint8Array | number[]): boolean;
  load_font(name: string, data: Uint8Array | number[]): boolean;
  /**
   * Starts a script of the .lottie that is loaded, by its id, which runs until other
   * content is loaded. Throws when there is none, or when it cannot be run.
   *
   * `setup_target` must have been called first.
   */
  load_script(id: string): void;
  /**
   * Loads a script, a WebAssembly module built against `script.wit`, and runs
   * its `init`. What it composes is drawn over the animation, if there is one,
   * on a stage of `width` by `height`. Throws when it cannot be run.
   *
   * `setup_target` must have been called first.
   */
  load_script_data(data: Uint8Array | number[], width: number, height: number): void;
  loop_animation(): boolean;
  loop_count(): number;
  /**
   * Returns the animation manifest as a JSON string, or empty string if unavailable.
   */
  manifest_string(): string;
  /**
   * Returns an array of marker name strings.
   */
  marker_names(): any;
  /**
   * Returns an array of `{ name, start, end }` objects.
   */
  markers(): any;
  mode(): Mode;
  constructor();
  pause(): boolean;
  play(): boolean;
  /**
   * Poll the next player event.  Returns `null` if the queue is empty,
   * otherwise a plain JS object with a `type` string field and optional
   * payload fields (`frameNo`, `loopCount`).
   */
  poll_event(): any;
  /**
   * The next input that the script has set or fired, and what it is now. Call this after
   * each `tick` until it answers `null`. Triggers come last, so that all that was set along
   * with them is known; their value is how often they were fired.
   */
  poll_script_input(): { id: string; value: ScriptInput } | null;
  /**
   * The next line that a script logged, for who builds it. Call this after each `tick`, and
   * after a script is loaded, until it answers `undefined`. The last 256 lines are kept, also
   * when the script failed or was unloaded.
   */
  poll_script_log(): string | undefined;
  /**
   * Render the current frame without advancing time.
   */
  render(): boolean;
  reset_current_loop_count(): void;
  /**
   * Reset a slot to its default value from the animation.
   */
  reset_slot(id: string): boolean;
  /**
   * Reset all slots to their default values from the animation.
   */
  reset_slots(): boolean;
  reset_theme(): boolean;
  /**
   * Hands the script something that happened, for its next `update`, which is in the
   * next `tick`. Without a script that asks for input this does nothing. `false` if
   * it is of no kind there is, or if one of its numbers is not finite.
   *
   * - `kind`: 1 pointermove, 2 pointerdown, 3 pointerup, 4 pointerleave,
   *   5 pointercancel, 6 wheel, 7 keydown, 8 keyup, 9 text, 10 blur
   * - `modifiers`, as bits: 1 shift, 2 control, 4 alt, 8 meta, 16 the key repeats
   * - `pointer`: 0 for the mouse, or any other number for a finger that is down
   * - `code`: `event.button`, the key's number on the USB keyboard page, or the
   *   character's code point
   * - `x`, `y`, `dx`, `dy`: where, and how far it moved or scrolled, in pixels of the
   *   canvas, which are `devicePixelRatio` to one of the page
   * - `pressure`: 0 to 1
   * - `age`: how many seconds before the next `tick` it happened, or 0
   */
  script_device_event(
    kind: number,
    modifiers: number,
    pointer: number,
    code: number,
    x: number,
    y: number,
    dx: number,
    dy: number,
    pressure: number,
    age: number,
  ): boolean;
  /**
   * Why the last script was not loaded, or was stopped. The animation plays on.
   */
  script_error(): string | undefined;
  /**
   * What an input of the script that runs is now, whoever set it: a number, a boolean, a
   * string or a `Float32Array`. Of a trigger, how often the script fired it since that was
   * last polled.
   */
  script_input(id: string): ScriptInput | undefined;
  /**
   * Where an input of the script that runs is in its list, for
   * [`Self::set_script_number_at`].
   */
  script_input_index(id: string): number | undefined;
  segment_end(): number;
  segment_start(): number;
  /**
   * Set a resolver for assets outside the dotLottie container (remote URLs,
   * external paths). Called synchronously with the asset `src` when ThorVG
   * first needs it; return a `Uint8Array` with the bytes, or `null`/`undefined`
   * to skip. Takes effect on the next load. Pass `null` to clear the resolver.
   */
  set_asset_resolver(resolver?: Function | null): void;
  /**
   * Set the global audio volume multiplier (clamped to [0.0, 1.0]).
   */
  set_audio_volume(volume: number): void;
  set_autoplay(v: boolean): void;
  /**
   * Whether a .lottie that is loaded from now on starts the script that its manifest
   * says starts with it, which it does unless told not to.
   */
  set_autoplay_scripts(v: boolean): void;
  /**
   * Set background colour. Pass `(0, 0, 0, 0)` to clear.
   */
  set_background(r: number, g: number, b: number, a: number): boolean;
  /**
   * Set a bezier path slot. Arrays are flat `[x0, y0, x1, y1, ...]`;
   * tangents are relative to their vertex and default to zero when omitted.
   */
  set_bezier_path_slot(
    id: string,
    vertices: Float32Array | number[],
    closed: boolean,
    in_tangents?: Float32Array | number[] | null,
    out_tangents?: Float32Array | number[] | null,
  ): boolean;
  /**
   * Set a color slot (`r`, `g`, `b` in [0, 1]).
   */
  set_color_slot(id: string, r: number, g: number, b: number): boolean;
  set_frame(no: number): boolean;
  /**
   * Set an image slot from a source string (a `data:` URI, an `http(s)://`
   * URL, or a file in the package `i/` folder referenced by name).
   */
  set_image_slot(id: string, src: string): boolean;
  /**
   * Set the layout.
   *
   * `fit` is one of `"contain"`, `"fill"`, `"cover"`, `"fit-width"`,
   * `"fit-height"`, `"none"`.  `align_x` / `align_y` are in [0, 1].
   */
  set_layout(fit: string, align_x: number, align_y: number): boolean;
  set_loop(v: boolean): void;
  set_loop_count(n: number): void;
  set_marker(name: string): void;
  set_mode(mode: Mode): void;
  set_position_slot(id: string, x: number, y: number): boolean;
  set_quality(quality: number): boolean;
  set_scalar_slot(id: string, value: number): boolean;
  /**
   * Has the scripts that are started from now on play their sounds by `audio`. Without it
   * they are not heard.
   */
  set_script_audio(audio?: ScriptAudio | null): void;
  /**
   * Sets one that is a boolean.
   */
  set_script_boolean(id: string, value: boolean): boolean;
  /**
   * Sets one that is a choice, to the `value` of one of its options.
   */
  set_script_choice(id: string, value: number): boolean;
  /**
   * Sets one that is a color, `0xRRGGBBAA`.
   */
  set_script_color(id: string, value: number): boolean;
  /**
   * Sets an input of the script that is a number.
   */
  set_script_number(id: string, value: number): boolean;
  /**
   * Sets a number by the index of the input: to set hundreds of them each frame that is
   * several times as fast, as no id is handed over and looked up. A list of numbers is
   * faster still.
   */
  set_script_number_at(index: number, value: number): boolean;
  /**
   * Sets one that is a list of numbers.
   */
  set_script_numbers(id: string, value: Float32Array | number[]): boolean;
  /**
   * Has the scripts that are loaded from now on start their random numbers from `seed`, so
   * as to have the same run again. Without this it is another number for each.
   */
  set_script_seed(seed: number): void;
  /**
   * Sets one that is a text.
   */
  set_script_text(id: string, value: string): boolean;
  set_segment(start: number, end: number): boolean;
  /**
   * Set a single slot by ID from a JSON value string.
   */
  set_slot_str(id: string, json: string): boolean;
  /**
   * Set multiple slots at once from a JSON string.
   */
  set_slots_str(json: string): boolean;
  set_speed(speed: number): void;
  set_text_slot(id: string, text: string): boolean;
  set_theme(id: string): boolean;
  set_theme_data(data: string): boolean;
  set_transform(data: Float32Array | number[]): boolean;
  set_use_frame_interpolation(v: boolean): void;
  set_vector_slot(id: string, x: number, y: number): boolean;
  set_viewport(x: number, y: number, w: number, h: number): boolean;
  /**
   * Store the WebGPU device.  Call before `set_webgpu_surface` and `load_animation`.
   */
  set_webgpu_device(device: GPUDevice): void;
  /**
   * Store the WebGPU canvas context (surface).  Call before `load_animation`.
   */
  set_webgpu_surface(surface: GPUCanvasContext): void;
  /**
   * Set up (or resize) the software rendering target.
   */
  setup_sw_target(width: number, height: number): boolean;
  /**
   * Set up (or resize) the WebGPU rendering target.
   */
  setup_wg_target(width: number, height: number): boolean;
  /**
   * Get the name of the current state.
   */
  sm_current_state(): string;
  /**
   * Fire a named event into the state machine.
   */
  sm_fire(event: string): boolean;
  /**
   * Returns the framework setup listeners as a JS array of strings.
   */
  sm_framework_setup(): any;
  sm_get_boolean_input(key: string): boolean | undefined;
  /**
   * Returns all state machine inputs as a JS array of strings.
   */
  sm_get_inputs(): any;
  sm_get_numeric_input(key: string): number | undefined;
  sm_get_string_input(key: string): string | undefined;
  /**
   * Poll the next state machine event.  Returns `null` if the queue is empty,
   * otherwise a JS object with a `type` field and optional payload.
   */
  sm_poll_event(): any;
  /**
   * Poll the next state machine internal event.  Returns `null` if the
   * queue is empty, otherwise a JS object `{ type: "Message", message }`.
   */
  sm_poll_internal_event(): any;
  sm_post_click(x: number, y: number): void;
  sm_post_pointer_down(x: number, y: number): void;
  sm_post_pointer_enter(x: number, y: number): void;
  sm_post_pointer_exit(x: number, y: number): void;
  sm_post_pointer_move(x: number, y: number): void;
  sm_post_pointer_up(x: number, y: number): void;
  sm_reset_input(key: string): void;
  sm_set_boolean_input(key: string, value: boolean): boolean;
  sm_set_numeric_input(key: string, value: number): boolean;
  sm_set_seed(seed: bigint): boolean;
  sm_set_string_input(key: string, value: string): boolean;
  /**
   * Start the state machine with an open-URL policy.
   */
  sm_start(require_user_interaction: boolean, whitelist: any[]): boolean;
  /**
   * Get the current status of the state machine as a string.
   */
  sm_status(): string;
  /**
   * Stop the state machine.
   */
  sm_stop(): boolean;
  /**
   * Advance the state machine by `dt` milliseconds and render if the frame changed.
   * Returns `true` when a new frame was rendered, `false` otherwise.
   */
  sm_tick(dt: number): boolean;
  speed(): number;
  /**
   * Returns the ID of the currently active state machine, or `undefined`.
   */
  state_machine_id(): string | undefined;
  /**
   * Load a state machine from a JSON definition string.  Returns `true` on
   * success.  The engine is kept alive inside the player and interacted
   * with via the `sm_*` methods.
   */
  state_machine_load(definition: string): boolean;
  /**
   * Load a state machine from a .lottie archive by state-machine ID.
   */
  state_machine_load_from_id(id: string): boolean;
  /**
   * Unload the active state machine.
   */
  state_machine_unload(): void;
  status(): Status;
  stop(): boolean;
  theme_id(): string | undefined;
  /**
   * Advance the animation by `dt` milliseconds and render if the frame changed.
   * Call once per `requestAnimationFrame`, passing the frame delta in milliseconds.
   */
  tick(dt: number): boolean;
  total_frames(): number;
  /**
   * Lets go of all that is loaded and of the script, as before the first file. What was set
   * stays, and the next script starts with the inputs of this one.
   *
   * It is for when the device is lost that the player draws with: unload, set a new one and its
   * surface, and load again.
   */
  unload(): boolean;
  static unload_font(name: string): boolean;
  /**
   * Stops the script, if there is one, and clears what it drew.
   */
  unload_script(): void;
  use_frame_interpolation(): boolean;
  width(): number;
}

/**
 * Playback direction / bounce mode.
 */
export enum Mode {
  Forward = 0,
  Reverse = 1,
  Bounce = 2,
  ReverseBounce = 3,
}

/**
 * Current status of the animation player.
 */
export enum Status {
  Idle = 0,
  Playing = 1,
  Paused = 2,
  Stopped = 3,
  Tweening = 4,
}

/**
 * Whether a .lottie has shaders, for which it takes a WebGPU device to show all of it.
 */
export function has_shaders(data: Uint8Array | number[]): boolean;

/**
 * Register a font globally (static, not tied to a player instance).
 */
export function register_font(name: string, data: Uint8Array | number[]): boolean;

/**
 * Has the scripts of all players of this thread run their jobs on at most `count` threads,
 * with this one, and their workers on one less, but at least on one. Unless this is called
 * it is as many as there are cores, up to 8.
 */
export function set_script_threads(count: number): void;

/**
 * Has the threads of scripts loaded from there: a copy of `threads.js` of this version. Else
 * the player makes them of a `blob:`, which a page's `worker-src` may forbid. Those that it
 * has are not started anew.
 */
export function set_script_threads_url(url: string): void;

export type InitInput = RequestInfo | URL | Response | BufferSource | WebAssembly.Module;

export interface InitOutput {
  readonly memory: WebAssembly.Memory;
  readonly wgpuDeviceCreateTexture: (a: number, b: number) => number;
  readonly wgpuTextureCreateView: (a: number, b: number) => number;
  readonly wgpuDeviceCreateShaderModule: (a: number, b: number) => number;
  readonly wgpuCommandEncoderCopyTextureToTexture: (a: number, b: number, c: number, d: number) => void;
  readonly wgpuCommandEncoderBeginRenderPass: (a: number, b: number) => number;
  readonly wgpuDeviceCreateBindGroup: (a: number, b: number) => number;
  readonly wgpuQueueWriteBuffer: (a: number, b: number, c: bigint, d: number, e: number) => void;
  readonly wgpuQueueSubmit: (a: number, b: number, c: number) => void;
  readonly wgpuQueueWriteTexture: (a: number, b: number, c: number, d: number, e: number, f: number) => void;
  readonly wgpuDeviceCreateBindGroupLayout: (a: number, b: number) => number;
  readonly wgpuDeviceCreatePipelineLayout: (a: number, b: number) => number;
  readonly wgpuDeviceCreateRenderPipeline: (a: number, b: number) => number;
  readonly wgpuRenderPassEncoderSetBindGroup: (a: number, b: number, c: number, d: number, e: number) => void;
  readonly wgpuDeviceCreateSampler: (a: number, b: number) => number;
  readonly wgpuDeviceCreateBuffer: (a: number, b: number) => number;
  readonly wgpuDevicePopErrorScope: (a: number, b: number) => bigint;
  readonly _ZNSt3__212__next_primeEm: (a: number) => number;
  readonly _ZNSt3__25mutex4lockEv: (a: number) => void;
  readonly _ZNSt3__25mutexD1Ev: (a: number) => number;
  readonly _ZdaPvm: (a: number, b: number) => void;
  readonly __assert_fail: (a: number, b: number, c: number, d: number) => void;
  readonly __cxa_atexit: (a: number, b: number, c: number) => number;
  readonly __cxa_pure_virtual: () => void;
  readonly __wbg_dotlottieplayerwasm_free: (a: number, b: number) => void;
  readonly abort: () => void;
  readonly acosh: (a: number) => number;
  readonly acoshf: (a: number) => number;
  readonly asinh: (a: number) => number;
  readonly asinhf: (a: number) => number;
  readonly atanh: (a: number) => number;
  readonly atanhf: (a: number) => number;
  readonly bsearch: (a: number, b: number, c: number, d: number, e: number) => number;
  readonly dotlottie_script_flush: () => number;
  readonly dotlottieplayerwasm_animation_id: (a: number) => [number, number];
  readonly dotlottieplayerwasm_animation_size: (a: number) => any;
  readonly dotlottieplayerwasm_audio_volume: (a: number) => number;
  readonly dotlottieplayerwasm_autoplay: (a: number) => number;
  readonly dotlottieplayerwasm_autoplay_scripts: (a: number) => number;
  readonly dotlottieplayerwasm_background_a: (a: number) => number;
  readonly dotlottieplayerwasm_background_b: (a: number) => number;
  readonly dotlottieplayerwasm_background_g: (a: number) => number;
  readonly dotlottieplayerwasm_background_r: (a: number) => number;
  readonly dotlottieplayerwasm_clear_marker: (a: number) => void;
  readonly dotlottieplayerwasm_clear_segment: (a: number) => number;
  readonly dotlottieplayerwasm_clear_slot: (a: number, b: number, c: number) => number;
  readonly dotlottieplayerwasm_clear_slots: (a: number) => number;
  readonly dotlottieplayerwasm_current_frame: (a: number) => number;
  readonly dotlottieplayerwasm_current_loop_count: (a: number) => number;
  readonly dotlottieplayerwasm_current_marker: (a: number) => [number, number];
  readonly dotlottieplayerwasm_duration: (a: number) => number;
  readonly dotlottieplayerwasm_emit_on_loop: (a: number) => void;
  readonly dotlottieplayerwasm_fire_script_trigger: (a: number, b: number, c: number) => number;
  readonly dotlottieplayerwasm_get_pixel_buffer: (a: number) => any;
  readonly dotlottieplayerwasm_get_slot_ids: (a: number) => any;
  readonly dotlottieplayerwasm_get_slot_str: (a: number, b: number, c: number) => [number, number];
  readonly dotlottieplayerwasm_get_slot_type: (a: number, b: number, c: number) => [number, number];
  readonly dotlottieplayerwasm_get_slots_str: (a: number) => [number, number];
  readonly dotlottieplayerwasm_get_state_machine: (a: number, b: number, c: number) => [number, number];
  readonly dotlottieplayerwasm_get_transform: (a: number) => any;
  readonly dotlottieplayerwasm_height: (a: number) => number;
  readonly dotlottieplayerwasm_is_complete: (a: number) => number;
  readonly dotlottieplayerwasm_is_script_running: (a: number) => number;
  readonly dotlottieplayerwasm_layout_align_x: (a: number) => number;
  readonly dotlottieplayerwasm_layout_align_y: (a: number) => number;
  readonly dotlottieplayerwasm_layout_fit: (a: number) => [number, number];
  readonly dotlottieplayerwasm_load_animation: (a: number, b: number, c: number) => number;
  readonly dotlottieplayerwasm_load_animation_from_id: (a: number, b: number, c: number) => number;
  readonly dotlottieplayerwasm_load_dotlottie_data: (a: number, b: number, c: number) => number;
  readonly dotlottieplayerwasm_load_font: (a: number, b: number, c: number, d: number, e: number) => number;
  readonly dotlottieplayerwasm_load_script: (a: number, b: number, c: number) => [number, number];
  readonly dotlottieplayerwasm_load_script_data: (
    a: number,
    b: number,
    c: number,
    d: number,
    e: number,
  ) => [number, number];
  readonly dotlottieplayerwasm_loop_animation: (a: number) => number;
  readonly dotlottieplayerwasm_loop_count: (a: number) => number;
  readonly dotlottieplayerwasm_manifest_string: (a: number) => [number, number];
  readonly dotlottieplayerwasm_marker_names: (a: number) => any;
  readonly dotlottieplayerwasm_markers: (a: number) => any;
  readonly dotlottieplayerwasm_mode: (a: number) => number;
  readonly dotlottieplayerwasm_new: () => number;
  readonly dotlottieplayerwasm_pause: (a: number) => number;
  readonly dotlottieplayerwasm_play: (a: number) => number;
  readonly dotlottieplayerwasm_poll_event: (a: number) => any;
  readonly dotlottieplayerwasm_poll_script_input: (a: number) => any;
  readonly dotlottieplayerwasm_poll_script_log: (a: number) => [number, number];
  readonly dotlottieplayerwasm_render: (a: number) => number;
  readonly dotlottieplayerwasm_reset_current_loop_count: (a: number) => void;
  readonly dotlottieplayerwasm_reset_slot: (a: number, b: number, c: number) => number;
  readonly dotlottieplayerwasm_reset_slots: (a: number) => number;
  readonly dotlottieplayerwasm_reset_theme: (a: number) => number;
  readonly dotlottieplayerwasm_script_device_event: (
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
    k: number,
  ) => number;
  readonly dotlottieplayerwasm_script_error: (a: number) => [number, number];
  readonly dotlottieplayerwasm_script_input: (a: number, b: number, c: number) => any;
  readonly dotlottieplayerwasm_script_input_index: (a: number, b: number, c: number) => number;
  readonly dotlottieplayerwasm_segment_end: (a: number) => number;
  readonly dotlottieplayerwasm_segment_start: (a: number) => number;
  readonly dotlottieplayerwasm_set_asset_resolver: (a: number, b: number) => void;
  readonly dotlottieplayerwasm_set_audio_volume: (a: number, b: number) => void;
  readonly dotlottieplayerwasm_set_autoplay: (a: number, b: number) => void;
  readonly dotlottieplayerwasm_set_autoplay_scripts: (a: number, b: number) => void;
  readonly dotlottieplayerwasm_set_background: (a: number, b: number, c: number, d: number, e: number) => number;
  readonly dotlottieplayerwasm_set_bezier_path_slot: (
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
  ) => number;
  readonly dotlottieplayerwasm_set_color_slot: (
    a: number,
    b: number,
    c: number,
    d: number,
    e: number,
    f: number,
  ) => number;
  readonly dotlottieplayerwasm_set_frame: (a: number, b: number) => number;
  readonly dotlottieplayerwasm_set_image_slot: (a: number, b: number, c: number, d: number, e: number) => number;
  readonly dotlottieplayerwasm_set_layout: (a: number, b: number, c: number, d: number, e: number) => number;
  readonly dotlottieplayerwasm_set_loop: (a: number, b: number) => void;
  readonly dotlottieplayerwasm_set_loop_count: (a: number, b: number) => void;
  readonly dotlottieplayerwasm_set_marker: (a: number, b: number, c: number) => void;
  readonly dotlottieplayerwasm_set_mode: (a: number, b: number) => void;
  readonly dotlottieplayerwasm_set_position_slot: (a: number, b: number, c: number, d: number, e: number) => number;
  readonly dotlottieplayerwasm_set_quality: (a: number, b: number) => number;
  readonly dotlottieplayerwasm_set_scalar_slot: (a: number, b: number, c: number, d: number) => number;
  readonly dotlottieplayerwasm_set_script_audio: (a: number, b: number) => void;
  readonly dotlottieplayerwasm_set_script_boolean: (a: number, b: number, c: number, d: number) => number;
  readonly dotlottieplayerwasm_set_script_choice: (a: number, b: number, c: number, d: number) => number;
  readonly dotlottieplayerwasm_set_script_color: (a: number, b: number, c: number, d: number) => number;
  readonly dotlottieplayerwasm_set_script_number: (a: number, b: number, c: number, d: number) => number;
  readonly dotlottieplayerwasm_set_script_number_at: (a: number, b: number, c: number) => number;
  readonly dotlottieplayerwasm_set_script_numbers: (a: number, b: number, c: number, d: number, e: number) => number;
  readonly dotlottieplayerwasm_set_script_seed: (a: number, b: number) => void;
  readonly dotlottieplayerwasm_set_script_text: (a: number, b: number, c: number, d: number, e: number) => number;
  readonly dotlottieplayerwasm_set_segment: (a: number, b: number, c: number) => number;
  readonly dotlottieplayerwasm_set_slot_str: (a: number, b: number, c: number, d: number, e: number) => number;
  readonly dotlottieplayerwasm_set_slots_str: (a: number, b: number, c: number) => number;
  readonly dotlottieplayerwasm_set_speed: (a: number, b: number) => void;
  readonly dotlottieplayerwasm_set_text_slot: (a: number, b: number, c: number, d: number, e: number) => number;
  readonly dotlottieplayerwasm_set_theme: (a: number, b: number, c: number) => number;
  readonly dotlottieplayerwasm_set_theme_data: (a: number, b: number, c: number) => number;
  readonly dotlottieplayerwasm_set_transform: (a: number, b: number, c: number) => number;
  readonly dotlottieplayerwasm_set_use_frame_interpolation: (a: number, b: number) => void;
  readonly dotlottieplayerwasm_set_vector_slot: (a: number, b: number, c: number, d: number, e: number) => number;
  readonly dotlottieplayerwasm_set_viewport: (a: number, b: number, c: number, d: number, e: number) => number;
  readonly dotlottieplayerwasm_set_webgpu_device: (a: number, b: any) => void;
  readonly dotlottieplayerwasm_set_webgpu_surface: (a: number, b: any) => void;
  readonly dotlottieplayerwasm_setup_sw_target: (a: number, b: number, c: number) => number;
  readonly dotlottieplayerwasm_setup_wg_target: (a: number, b: number, c: number) => number;
  readonly dotlottieplayerwasm_sm_current_state: (a: number) => [number, number];
  readonly dotlottieplayerwasm_sm_fire: (a: number, b: number, c: number) => number;
  readonly dotlottieplayerwasm_sm_framework_setup: (a: number) => any;
  readonly dotlottieplayerwasm_sm_get_boolean_input: (a: number, b: number, c: number) => number;
  readonly dotlottieplayerwasm_sm_get_inputs: (a: number) => any;
  readonly dotlottieplayerwasm_sm_get_numeric_input: (a: number, b: number, c: number) => number;
  readonly dotlottieplayerwasm_sm_get_string_input: (a: number, b: number, c: number) => [number, number];
  readonly dotlottieplayerwasm_sm_poll_event: (a: number) => any;
  readonly dotlottieplayerwasm_sm_poll_internal_event: (a: number) => any;
  readonly dotlottieplayerwasm_sm_post_click: (a: number, b: number, c: number) => void;
  readonly dotlottieplayerwasm_sm_post_pointer_down: (a: number, b: number, c: number) => void;
  readonly dotlottieplayerwasm_sm_post_pointer_enter: (a: number, b: number, c: number) => void;
  readonly dotlottieplayerwasm_sm_post_pointer_exit: (a: number, b: number, c: number) => void;
  readonly dotlottieplayerwasm_sm_post_pointer_move: (a: number, b: number, c: number) => void;
  readonly dotlottieplayerwasm_sm_post_pointer_up: (a: number, b: number, c: number) => void;
  readonly dotlottieplayerwasm_sm_reset_input: (a: number, b: number, c: number) => void;
  readonly dotlottieplayerwasm_sm_set_boolean_input: (a: number, b: number, c: number, d: number) => number;
  readonly dotlottieplayerwasm_sm_set_numeric_input: (a: number, b: number, c: number, d: number) => number;
  readonly dotlottieplayerwasm_sm_set_seed: (a: number, b: bigint) => number;
  readonly dotlottieplayerwasm_sm_set_string_input: (a: number, b: number, c: number, d: number, e: number) => number;
  readonly dotlottieplayerwasm_sm_start: (a: number, b: number, c: number, d: number) => number;
  readonly dotlottieplayerwasm_sm_status: (a: number) => [number, number];
  readonly dotlottieplayerwasm_sm_stop: (a: number) => number;
  readonly dotlottieplayerwasm_sm_tick: (a: number, b: number) => number;
  readonly dotlottieplayerwasm_speed: (a: number) => number;
  readonly dotlottieplayerwasm_state_machine_id: (a: number) => [number, number];
  readonly dotlottieplayerwasm_state_machine_load: (a: number, b: number, c: number) => number;
  readonly dotlottieplayerwasm_state_machine_load_from_id: (a: number, b: number, c: number) => number;
  readonly dotlottieplayerwasm_state_machine_unload: (a: number) => void;
  readonly dotlottieplayerwasm_status: (a: number) => number;
  readonly dotlottieplayerwasm_stop: (a: number) => number;
  readonly dotlottieplayerwasm_theme_id: (a: number) => [number, number];
  readonly dotlottieplayerwasm_tick: (a: number, b: number) => number;
  readonly dotlottieplayerwasm_total_frames: (a: number) => number;
  readonly dotlottieplayerwasm_unload: (a: number) => number;
  readonly dotlottieplayerwasm_unload_font: (a: number, b: number) => number;
  readonly dotlottieplayerwasm_unload_script: (a: number) => void;
  readonly dotlottieplayerwasm_use_frame_interpolation: (a: number) => number;
  readonly dotlottieplayerwasm_width: (a: number) => number;
  readonly has_shaders: (a: number, b: number) => number;
  readonly longjmp: (a: number, b: number) => void;
  readonly modff: (a: number, b: number) => number;
  readonly nextafter: (a: number, b: number) => number;
  readonly rand: () => number;
  readonly register_font: (a: number, b: number, c: number, d: number) => number;
  readonly remainderf: (a: number, b: number) => number;
  readonly set_script_threads: (a: number) => void;
  readonly set_script_threads_url: (a: number, b: number) => void;
  readonly setjmp: (a: number) => number;
  readonly strdup: (a: number) => number;
  readonly tolower: (a: number) => number;
  readonly wgpuBindGroupLayoutRelease: (a: number) => void;
  readonly wgpuBufferDestroy: (a: number) => void;
  readonly wgpuBufferGetSize: (a: number) => bigint;
  readonly wgpuCommandEncoderBeginComputePass: (a: number, b: number) => number;
  readonly wgpuCommandEncoderFinish: (a: number, b: number) => number;
  readonly wgpuComputePassEncoderDispatchWorkgroups: (a: number, b: number, c: number, d: number) => void;
  readonly wgpuComputePassEncoderEnd: (a: number) => void;
  readonly wgpuComputePassEncoderSetBindGroup: (a: number, b: number, c: number, d: number, e: number) => void;
  readonly wgpuComputePassEncoderSetPipeline: (a: number, b: number) => void;
  readonly wgpuDeviceCreateCommandEncoder: (a: number, b: number) => number;
  readonly wgpuDeviceCreateComputePipeline: (a: number, b: number) => number;
  readonly wgpuDeviceGetQueue: (a: number) => number;
  readonly wgpuDevicePushErrorScope: (a: number, b: number) => void;
  readonly wgpuRenderPassEncoderDraw: (a: number, b: number, c: number, d: number, e: number) => void;
  readonly wgpuRenderPassEncoderDrawIndexed: (a: number, b: number, c: number, d: number, e: number, f: number) => void;
  readonly wgpuRenderPassEncoderEnd: (a: number) => void;
  readonly wgpuRenderPassEncoderSetIndexBuffer: (a: number, b: number, c: number, d: bigint, e: bigint) => void;
  readonly wgpuRenderPassEncoderSetPipeline: (a: number, b: number) => void;
  readonly wgpuRenderPassEncoderSetScissorRect: (a: number, b: number, c: number, d: number, e: number) => void;
  readonly wgpuRenderPassEncoderSetStencilReference: (a: number, b: number) => void;
  readonly wgpuRenderPassEncoderSetVertexBuffer: (a: number, b: number, c: number, d: bigint, e: bigint) => void;
  readonly wgpuSurfaceCapabilitiesFreeMembers: (a: number) => void;
  readonly wgpuSurfaceConfigure: (a: number, b: number) => void;
  readonly wgpuSurfaceGetCapabilities: (a: number, b: number, c: number) => number;
  readonly wgpuSurfaceGetCurrentTexture: (a: number, b: number) => void;
  readonly wgpuSurfaceUnconfigure: (a: number) => void;
  readonly wgpuTextureDestroy: (a: number) => void;
  readonly wgpuTextureGetFormat: (a: number) => number;
  readonly wgpuTextureGetHeight: (a: number) => number;
  readonly wgpuTextureGetWidth: (a: number) => number;
  readonly atoi: (a: number) => number;
  readonly calloc: (a: number, b: number) => number;
  readonly free: (a: number) => void;
  readonly isdigit: (a: number) => number;
  readonly isspace: (a: number) => number;
  readonly malloc: (a: number) => number;
  readonly qsort: (a: number, b: number, c: number, d: number) => void;
  readonly realloc: (a: number, b: number) => number;
  readonly strcat: (a: number, b: number) => number;
  readonly strchr: (a: number, b: number) => number;
  readonly strcmp: (a: number, b: number) => number;
  readonly strcpy: (a: number, b: number) => number;
  readonly strncasecmp: (a: number, b: number, c: number) => number;
  readonly strncmp: (a: number, b: number, c: number) => number;
  readonly strstr: (a: number, b: number) => number;
  readonly strtol: (a: number, b: number, c: number) => number;
  readonly strtoul: (a: number, b: number, c: number) => number;
  readonly tinyrlibc_itoa: (a: bigint, b: number, c: number, d: number) => number;
  readonly tinyrlibc_rand_r: (a: number) => number;
  readonly tinyrlibc_utoa: (a: bigint, b: number, c: number, d: number) => number;
  readonly wgpuBindGroupRelease: (a: number) => void;
  readonly wgpuBufferRelease: (a: number) => void;
  readonly wgpuCommandBufferRelease: (a: number) => void;
  readonly wgpuCommandEncoderRelease: (a: number) => void;
  readonly wgpuComputePassEncoderRelease: (a: number) => void;
  readonly wgpuComputePipelineRelease: (a: number) => void;
  readonly wgpuDeviceRelease: (a: number) => void;
  readonly wgpuPipelineLayoutRelease: (a: number) => void;
  readonly wgpuQueueRelease: (a: number) => void;
  readonly wgpuRenderPassEncoderRelease: (a: number) => void;
  readonly wgpuRenderPipelineRelease: (a: number) => void;
  readonly wgpuSamplerRelease: (a: number) => void;
  readonly wgpuShaderModuleRelease: (a: number) => void;
  readonly wgpuTextureRelease: (a: number) => void;
  readonly wgpuTextureViewRelease: (a: number) => void;
  readonly _ZdlPvm: (a: number, b: number) => void;
  readonly _ZNSt3__25mutex6unlockEv: (a: number) => void;
  readonly __cxa_thread_atexit: (a: number, b: number, c: number) => number;
  readonly wasm_bindgen_ba4d83b3d2343d57___convert__closures_____invoke___wasm_bindgen_ba4d83b3d2343d57___JsValue______true_: (
    a: number,
    b: number,
    c: any,
  ) => void;
  readonly wasm_bindgen_ba4d83b3d2343d57___convert__closures_____invoke___i32__true_: (a: number, b: number) => number;
  readonly __wbindgen_malloc_command_export: (a: number, b: number) => number;
  readonly __wbindgen_realloc_command_export: (a: number, b: number, c: number, d: number) => number;
  readonly __wbindgen_free_command_export: (a: number, b: number, c: number) => void;
  readonly __wbindgen_exn_store_command_export: (a: number) => void;
  readonly __externref_table_alloc_command_export: () => number;
  readonly __wbindgen_externrefs: WebAssembly.Table;
  readonly __wbindgen_destroy_closure_command_export: (a: number, b: number) => void;
  readonly __externref_table_dealloc_command_export: (a: number) => void;
  readonly __externref_drop_slice_command_export: (a: number, b: number) => void;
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
