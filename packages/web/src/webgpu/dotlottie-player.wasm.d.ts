/* tslint:disable */
/* eslint-disable */
export const memory: WebAssembly.Memory;
export const wgpuDeviceCreateShaderModule: (a: number, b: number) => number;
export const wgpuDeviceCreateTexture: (a: number, b: number) => number;
export const wgpuTextureCreateView: (a: number, b: number) => number;
export const wgpuDeviceCreateBindGroupLayout: (a: number, b: number) => number;
export const wgpuDeviceCreatePipelineLayout: (a: number, b: number) => number;
export const wgpuDeviceCreateSampler: (a: number, b: number) => number;
export const wgpuDeviceCreateBuffer: (a: number, b: number) => number;
export const wgpuCommandEncoderBeginRenderPass: (a: number, b: number) => number;
export const wgpuQueueSubmit: (a: number, b: number, c: number) => void;
export const wgpuQueueWriteTexture: (a: number, b: number, c: number, d: number, e: number, f: number) => void;
export const wgpuDeviceCreateRenderPipeline: (a: number, b: number) => number;
export const wgpuCommandEncoderCopyTextureToTexture: (a: number, b: number, c: number, d: number) => void;
export const wgpuQueueWriteBuffer: (a: number, b: number, c: bigint, d: number, e: number) => void;
export const wgpuDeviceCreateBindGroup: (a: number, b: number) => number;
export const wgpuRenderPassEncoderSetBindGroup: (a: number, b: number, c: number, d: number, e: number) => void;
export const wgpuBindGroupLayoutRelease: (a: number) => void;
export const wgpuDeviceCreateCommandEncoder: (a: number, b: number) => number;
export const wgpuCommandEncoderCopyTextureToBuffer: (a: number, b: number, c: number, d: number) => void;
export const wgpuBufferMapAsync: (a: number, b: bigint, c: number, d: number, e: number) => bigint;
export const _ZNSt3__212__next_primeEm: (a: number) => number;
export const _ZNSt3__25mutex4lockEv: (a: number) => void;
export const _ZNSt3__25mutexD1Ev: (a: number) => number;
export const _ZdaPvm: (a: number, b: number) => void;
export const __assert_fail: (a: number, b: number, c: number, d: number) => void;
export const __cxa_atexit: (a: number, b: number, c: number) => number;
export const __cxa_pure_virtual: () => void;
export const __wbg_dotlottieplayerwasm_free: (a: number, b: number) => void;
export const abort: () => void;
export const acosh: (a: number) => number;
export const acoshf: (a: number) => number;
export const asinh: (a: number) => number;
export const asinhf: (a: number) => number;
export const atanh: (a: number) => number;
export const atanhf: (a: number) => number;
export const bsearch: (a: number, b: number, c: number, d: number, e: number) => number;
export const dotlottie_script_flush: () => number;
export const dotlottieplayerwasm_animation_id: (a: number) => [number, number];
export const dotlottieplayerwasm_animation_size: (a: number) => any;
export const dotlottieplayerwasm_audio_volume: (a: number) => number;
export const dotlottieplayerwasm_autoplay: (a: number) => number;
export const dotlottieplayerwasm_autoplay_scripts: (a: number) => number;
export const dotlottieplayerwasm_background_a: (a: number) => number;
export const dotlottieplayerwasm_background_b: (a: number) => number;
export const dotlottieplayerwasm_background_g: (a: number) => number;
export const dotlottieplayerwasm_background_r: (a: number) => number;
export const dotlottieplayerwasm_clear_marker: (a: number) => void;
export const dotlottieplayerwasm_clear_segment: (a: number) => number;
export const dotlottieplayerwasm_clear_slot: (a: number, b: number, c: number) => number;
export const dotlottieplayerwasm_clear_slots: (a: number) => number;
export const dotlottieplayerwasm_current_frame: (a: number) => number;
export const dotlottieplayerwasm_current_loop_count: (a: number) => number;
export const dotlottieplayerwasm_current_marker: (a: number) => [number, number];
export const dotlottieplayerwasm_duration: (a: number) => number;
export const dotlottieplayerwasm_emit_on_loop: (a: number) => void;
export const dotlottieplayerwasm_fire_script_trigger: (a: number, b: number, c: number) => number;
export const dotlottieplayerwasm_get_pixel_buffer: (a: number) => any;
export const dotlottieplayerwasm_get_slot_ids: (a: number) => any;
export const dotlottieplayerwasm_get_slot_str: (a: number, b: number, c: number) => [number, number];
export const dotlottieplayerwasm_get_slot_type: (a: number, b: number, c: number) => [number, number];
export const dotlottieplayerwasm_get_slots_str: (a: number) => [number, number];
export const dotlottieplayerwasm_get_state_machine: (a: number, b: number, c: number) => [number, number];
export const dotlottieplayerwasm_get_transform: (a: number) => any;
export const dotlottieplayerwasm_height: (a: number) => number;
export const dotlottieplayerwasm_is_complete: (a: number) => number;
export const dotlottieplayerwasm_is_script_running: (a: number) => number;
export const dotlottieplayerwasm_layout_align_x: (a: number) => number;
export const dotlottieplayerwasm_layout_align_y: (a: number) => number;
export const dotlottieplayerwasm_layout_fit: (a: number) => [number, number];
export const dotlottieplayerwasm_load_animation: (a: number, b: number, c: number) => number;
export const dotlottieplayerwasm_load_animation_from_id: (a: number, b: number, c: number) => number;
export const dotlottieplayerwasm_load_dotlottie_data: (a: number, b: number, c: number) => number;
export const dotlottieplayerwasm_load_font: (a: number, b: number, c: number, d: number, e: number) => number;
export const dotlottieplayerwasm_load_script: (a: number, b: number, c: number) => [number, number];
export const dotlottieplayerwasm_load_script_data: (
  a: number,
  b: number,
  c: number,
  d: number,
  e: number,
) => [number, number];
export const dotlottieplayerwasm_loop_animation: (a: number) => number;
export const dotlottieplayerwasm_loop_count: (a: number) => number;
export const dotlottieplayerwasm_manifest_string: (a: number) => [number, number];
export const dotlottieplayerwasm_marker_names: (a: number) => any;
export const dotlottieplayerwasm_markers: (a: number) => any;
export const dotlottieplayerwasm_mode: (a: number) => number;
export const dotlottieplayerwasm_new: () => number;
export const dotlottieplayerwasm_pause: (a: number) => number;
export const dotlottieplayerwasm_play: (a: number) => number;
export const dotlottieplayerwasm_poll_event: (a: number) => any;
export const dotlottieplayerwasm_poll_script_input: (a: number) => any;
export const dotlottieplayerwasm_poll_script_log: (a: number) => [number, number];
export const dotlottieplayerwasm_render: (a: number) => number;
export const dotlottieplayerwasm_reset_current_loop_count: (a: number) => void;
export const dotlottieplayerwasm_reset_slot: (a: number, b: number, c: number) => number;
export const dotlottieplayerwasm_reset_slots: (a: number) => number;
export const dotlottieplayerwasm_reset_theme: (a: number) => number;
export const dotlottieplayerwasm_script_device_event: (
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
export const dotlottieplayerwasm_script_error: (a: number) => [number, number];
export const dotlottieplayerwasm_script_input: (a: number, b: number, c: number) => any;
export const dotlottieplayerwasm_script_input_index: (a: number, b: number, c: number) => number;
export const dotlottieplayerwasm_segment_end: (a: number) => number;
export const dotlottieplayerwasm_segment_start: (a: number) => number;
export const dotlottieplayerwasm_set_asset_resolver: (a: number, b: number) => void;
export const dotlottieplayerwasm_set_audio_volume: (a: number, b: number) => void;
export const dotlottieplayerwasm_set_autoplay: (a: number, b: number) => void;
export const dotlottieplayerwasm_set_autoplay_scripts: (a: number, b: number) => void;
export const dotlottieplayerwasm_set_background: (a: number, b: number, c: number, d: number, e: number) => number;
export const dotlottieplayerwasm_set_bezier_path_slot: (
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
export const dotlottieplayerwasm_set_color_slot: (
  a: number,
  b: number,
  c: number,
  d: number,
  e: number,
  f: number,
) => number;
export const dotlottieplayerwasm_set_frame: (a: number, b: number) => number;
export const dotlottieplayerwasm_set_image_slot: (a: number, b: number, c: number, d: number, e: number) => number;
export const dotlottieplayerwasm_set_layout: (a: number, b: number, c: number, d: number, e: number) => number;
export const dotlottieplayerwasm_set_loop: (a: number, b: number) => void;
export const dotlottieplayerwasm_set_loop_count: (a: number, b: number) => void;
export const dotlottieplayerwasm_set_marker: (a: number, b: number, c: number) => void;
export const dotlottieplayerwasm_set_mode: (a: number, b: number) => void;
export const dotlottieplayerwasm_set_position_slot: (a: number, b: number, c: number, d: number, e: number) => number;
export const dotlottieplayerwasm_set_quality: (a: number, b: number) => number;
export const dotlottieplayerwasm_set_scalar_slot: (a: number, b: number, c: number, d: number) => number;
export const dotlottieplayerwasm_set_script_audio: (a: number, b: number) => void;
export const dotlottieplayerwasm_set_script_boolean: (a: number, b: number, c: number, d: number) => number;
export const dotlottieplayerwasm_set_script_choice: (a: number, b: number, c: number, d: number) => number;
export const dotlottieplayerwasm_set_script_color: (a: number, b: number, c: number, d: number) => number;
export const dotlottieplayerwasm_set_script_gpu: (a: number, b: any) => void;
export const dotlottieplayerwasm_set_script_number: (a: number, b: number, c: number, d: number) => number;
export const dotlottieplayerwasm_set_script_number_at: (a: number, b: number, c: number) => number;
export const dotlottieplayerwasm_set_script_numbers: (a: number, b: number, c: number, d: number, e: number) => number;
export const dotlottieplayerwasm_set_script_seed: (a: number, b: number) => void;
export const dotlottieplayerwasm_set_script_text: (a: number, b: number, c: number, d: number, e: number) => number;
export const dotlottieplayerwasm_set_segment: (a: number, b: number, c: number) => number;
export const dotlottieplayerwasm_set_slot_str: (a: number, b: number, c: number, d: number, e: number) => number;
export const dotlottieplayerwasm_set_slots_str: (a: number, b: number, c: number) => number;
export const dotlottieplayerwasm_set_speed: (a: number, b: number) => void;
export const dotlottieplayerwasm_set_text_slot: (a: number, b: number, c: number, d: number, e: number) => number;
export const dotlottieplayerwasm_set_theme: (a: number, b: number, c: number) => number;
export const dotlottieplayerwasm_set_theme_data: (a: number, b: number, c: number) => number;
export const dotlottieplayerwasm_set_transform: (a: number, b: number, c: number) => number;
export const dotlottieplayerwasm_set_use_frame_interpolation: (a: number, b: number) => void;
export const dotlottieplayerwasm_set_vector_slot: (a: number, b: number, c: number, d: number, e: number) => number;
export const dotlottieplayerwasm_set_viewport: (a: number, b: number, c: number, d: number, e: number) => number;
export const dotlottieplayerwasm_set_webgpu_device: (a: number, b: any) => void;
export const dotlottieplayerwasm_set_webgpu_surface: (a: number, b: any) => void;
export const dotlottieplayerwasm_setup_sw_target: (a: number, b: number, c: number) => number;
export const dotlottieplayerwasm_setup_wg_target: (a: number, b: number, c: number) => number;
export const dotlottieplayerwasm_sm_current_state: (a: number) => [number, number];
export const dotlottieplayerwasm_sm_fire: (a: number, b: number, c: number) => number;
export const dotlottieplayerwasm_sm_framework_setup: (a: number) => any;
export const dotlottieplayerwasm_sm_get_boolean_input: (a: number, b: number, c: number) => number;
export const dotlottieplayerwasm_sm_get_inputs: (a: number) => any;
export const dotlottieplayerwasm_sm_get_numeric_input: (a: number, b: number, c: number) => number;
export const dotlottieplayerwasm_sm_get_string_input: (a: number, b: number, c: number) => [number, number];
export const dotlottieplayerwasm_sm_poll_event: (a: number) => any;
export const dotlottieplayerwasm_sm_poll_internal_event: (a: number) => any;
export const dotlottieplayerwasm_sm_post_click: (a: number, b: number, c: number) => void;
export const dotlottieplayerwasm_sm_post_pointer_down: (a: number, b: number, c: number) => void;
export const dotlottieplayerwasm_sm_post_pointer_enter: (a: number, b: number, c: number) => void;
export const dotlottieplayerwasm_sm_post_pointer_exit: (a: number, b: number, c: number) => void;
export const dotlottieplayerwasm_sm_post_pointer_move: (a: number, b: number, c: number) => void;
export const dotlottieplayerwasm_sm_post_pointer_up: (a: number, b: number, c: number) => void;
export const dotlottieplayerwasm_sm_reset_input: (a: number, b: number, c: number) => void;
export const dotlottieplayerwasm_sm_set_boolean_input: (a: number, b: number, c: number, d: number) => number;
export const dotlottieplayerwasm_sm_set_numeric_input: (a: number, b: number, c: number, d: number) => number;
export const dotlottieplayerwasm_sm_set_seed: (a: number, b: bigint) => number;
export const dotlottieplayerwasm_sm_set_string_input: (a: number, b: number, c: number, d: number, e: number) => number;
export const dotlottieplayerwasm_sm_start: (a: number, b: number, c: number, d: number) => number;
export const dotlottieplayerwasm_sm_status: (a: number) => [number, number];
export const dotlottieplayerwasm_sm_stop: (a: number) => number;
export const dotlottieplayerwasm_sm_tick: (a: number, b: number) => number;
export const dotlottieplayerwasm_speed: (a: number) => number;
export const dotlottieplayerwasm_state_machine_id: (a: number) => [number, number];
export const dotlottieplayerwasm_state_machine_load: (a: number, b: number, c: number) => number;
export const dotlottieplayerwasm_state_machine_load_from_id: (a: number, b: number, c: number) => number;
export const dotlottieplayerwasm_state_machine_unload: (a: number) => void;
export const dotlottieplayerwasm_status: (a: number) => number;
export const dotlottieplayerwasm_stop: (a: number) => number;
export const dotlottieplayerwasm_theme_id: (a: number) => [number, number];
export const dotlottieplayerwasm_tick: (a: number, b: number) => number;
export const dotlottieplayerwasm_total_frames: (a: number) => number;
export const dotlottieplayerwasm_unload_font: (a: number, b: number) => number;
export const dotlottieplayerwasm_unload_script: (a: number) => void;
export const dotlottieplayerwasm_use_frame_interpolation: (a: number) => number;
export const dotlottieplayerwasm_width: (a: number) => number;
export const has_shaders: (a: number, b: number) => number;
export const longjmp: (a: number, b: number) => void;
export const modff: (a: number, b: number) => number;
export const nextafter: (a: number, b: number) => number;
export const rand: () => number;
export const register_font: (a: number, b: number, c: number, d: number) => number;
export const remainderf: (a: number, b: number) => number;
export const set_script_threads: (a: number) => void;
export const set_script_threads_url: (a: number, b: number) => void;
export const setjmp: (a: number) => number;
export const strdup: (a: number) => number;
export const tolower: (a: number) => number;
export const wgpuBufferDestroy: (a: number) => void;
export const wgpuBufferGetSize: (a: number) => bigint;
export const wgpuBufferUnmap: (a: number) => void;
export const wgpuCommandEncoderBeginComputePass: (a: number, b: number) => number;
export const wgpuCommandEncoderFinish: (a: number, b: number) => number;
export const wgpuComputePassEncoderDispatchWorkgroups: (a: number, b: number, c: number, d: number) => void;
export const wgpuComputePassEncoderEnd: (a: number) => void;
export const wgpuComputePassEncoderSetBindGroup: (a: number, b: number, c: number, d: number, e: number) => void;
export const wgpuComputePassEncoderSetPipeline: (a: number, b: number) => void;
export const wgpuDeviceCreateComputePipeline: (a: number, b: number) => number;
export const wgpuDeviceGetQueue: (a: number) => number;
export const wgpuRenderPassEncoderDraw: (a: number, b: number, c: number, d: number, e: number) => void;
export const wgpuRenderPassEncoderDrawIndexed: (
  a: number,
  b: number,
  c: number,
  d: number,
  e: number,
  f: number,
) => void;
export const wgpuRenderPassEncoderEnd: (a: number) => void;
export const wgpuRenderPassEncoderSetIndexBuffer: (a: number, b: number, c: number, d: bigint, e: bigint) => void;
export const wgpuRenderPassEncoderSetPipeline: (a: number, b: number) => void;
export const wgpuRenderPassEncoderSetScissorRect: (a: number, b: number, c: number, d: number, e: number) => void;
export const wgpuRenderPassEncoderSetStencilReference: (a: number, b: number) => void;
export const wgpuRenderPassEncoderSetVertexBuffer: (a: number, b: number, c: number, d: bigint, e: bigint) => void;
export const wgpuSurfaceCapabilitiesFreeMembers: (a: number) => void;
export const wgpuSurfaceConfigure: (a: number, b: number) => void;
export const wgpuSurfaceGetCapabilities: (a: number, b: number, c: number) => number;
export const wgpuSurfaceGetCurrentTexture: (a: number, b: number) => void;
export const wgpuSurfaceUnconfigure: (a: number) => void;
export const wgpuTextureDestroy: (a: number) => void;
export const wgpuTextureGetFormat: (a: number) => number;
export const wgpuTextureGetHeight: (a: number) => number;
export const wgpuTextureGetWidth: (a: number) => number;
export const atoi: (a: number) => number;
export const calloc: (a: number, b: number) => number;
export const free: (a: number) => void;
export const isdigit: (a: number) => number;
export const isspace: (a: number) => number;
export const malloc: (a: number) => number;
export const qsort: (a: number, b: number, c: number, d: number) => void;
export const realloc: (a: number, b: number) => number;
export const strcat: (a: number, b: number) => number;
export const strchr: (a: number, b: number) => number;
export const strcmp: (a: number, b: number) => number;
export const strcpy: (a: number, b: number) => number;
export const strncasecmp: (a: number, b: number, c: number) => number;
export const strncmp: (a: number, b: number, c: number) => number;
export const strstr: (a: number, b: number) => number;
export const strtol: (a: number, b: number, c: number) => number;
export const strtoul: (a: number, b: number, c: number) => number;
export const tinyrlibc_itoa: (a: bigint, b: number, c: number, d: number) => number;
export const tinyrlibc_rand_r: (a: number) => number;
export const tinyrlibc_utoa: (a: bigint, b: number, c: number, d: number) => number;
export const wgpuBindGroupRelease: (a: number) => void;
export const wgpuBufferRelease: (a: number) => void;
export const wgpuCommandBufferRelease: (a: number) => void;
export const wgpuCommandEncoderRelease: (a: number) => void;
export const wgpuComputePassEncoderRelease: (a: number) => void;
export const wgpuComputePipelineRelease: (a: number) => void;
export const wgpuDeviceRelease: (a: number) => void;
export const wgpuPipelineLayoutRelease: (a: number) => void;
export const wgpuQueueRelease: (a: number) => void;
export const wgpuRenderPassEncoderRelease: (a: number) => void;
export const wgpuRenderPipelineRelease: (a: number) => void;
export const wgpuSamplerRelease: (a: number) => void;
export const wgpuShaderModuleRelease: (a: number) => void;
export const wgpuTextureRelease: (a: number) => void;
export const wgpuTextureViewRelease: (a: number) => void;
export const _ZdlPvm: (a: number, b: number) => void;
export const _ZNSt3__25mutex6unlockEv: (a: number) => void;
export const __cxa_thread_atexit: (a: number, b: number, c: number) => number;
export const wasm_bindgen_ba4d83b3d2343d57___convert__closures_____invoke___wasm_bindgen_ba4d83b3d2343d57___JsValue______true_: (
  a: number,
  b: number,
  c: any,
) => void;
export const wasm_bindgen_ba4d83b3d2343d57___convert__closures_____invoke___i32__true_: (
  a: number,
  b: number,
) => number;
export const __wbindgen_malloc_command_export: (a: number, b: number) => number;
export const __wbindgen_realloc_command_export: (a: number, b: number, c: number, d: number) => number;
export const __wbindgen_free_command_export: (a: number, b: number, c: number) => void;
export const __wbindgen_exn_store_command_export: (a: number) => void;
export const __externref_table_alloc_command_export: () => number;
export const __wbindgen_externrefs: WebAssembly.Table;
export const __wbindgen_destroy_closure_command_export: (a: number, b: number) => void;
export const __externref_table_dealloc_command_export: (a: number) => void;
export const __externref_drop_slice_command_export: (a: number, b: number) => void;
export const __wbindgen_start: () => void;
