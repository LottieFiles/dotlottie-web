/* tslint:disable */
/* eslint-disable */
export const memory: WebAssembly.Memory;
export const __wbg_webplayer_free: (a: number, b: number) => void;
export const webplayer_allowScripts: (a: number, b: number) => void;
export const webplayer_animation: (a: number) => [number, number];
export const webplayer_animations: (a: number) => [number, number];
export const webplayer_audioAssetBytes: (a: number, b: bigint) => [number, number];
export const webplayer_audioVoiceIds: (a: number) => [number, number];
export const webplayer_audioVoiceStates: (a: number) => [number, number];
export const webplayer_currentState: (a: number) => [number, number];
export const webplayer_currentTime: (a: number) => number;
export const webplayer_fire: (a: number, b: number, c: number) => number;
export const webplayer_info: (a: number) => number;
export const webplayer_isPlaying: (a: number) => number;
export const webplayer_isScripted: (a: number) => number;
export const webplayer_key: (a: number, b: number, c: number, d: number) => number;
export const webplayer_load: (a: number, b: number, c: number) => [number, number, number];
export const webplayer_loadFont: (a: number, b: number, c: number) => number;
export const webplayer_marker: (a: number, b: number, c: number) => [number, number];
export const webplayer_new: (a: any) => [number, number, number];
export const webplayer_onGpu: (a: any) => any;
export const webplayer_pause: (a: number) => void;
export const webplayer_play: (a: number) => void;
export const webplayer_pointerDown: (a: number, b: number, c: number, d: number) => void;
export const webplayer_pointerEnter: (a: number, b: number, c: number) => void;
export const webplayer_pointerExit: (a: number, b: number, c: number) => void;
export const webplayer_pointerMove: (a: number, b: number, c: number) => void;
export const webplayer_pointerUp: (a: number, b: number, c: number, d: number) => void;
export const webplayer_renderer: (a: number) => [number, number];
export const webplayer_resetSlot: (a: number, b: number, c: number) => [number, number];
export const webplayer_resetTheme: (a: number) => [number, number];
export const webplayer_resize: (a: number, b: number, c: number) => [number, number];
export const webplayer_runScript: (a: number, b: number, c: number) => [number, number];
export const webplayer_script: (a: number) => [number, number];
export const webplayer_scriptError: (a: number) => [number, number];
export const webplayer_scripts: (a: number) => [number, number];
export const webplayer_seek: (a: number, b: number) => void;
export const webplayer_setAnimation: (a: number, b: number, c: number) => [number, number, number];
export const webplayer_setBackgroundColor: (a: number, b: number, c: number, d: number, e: number) => void;
export const webplayer_setBooleanInput: (a: number, b: number, c: number, d: number) => number;
export const webplayer_setListener: (a: number, b: number) => void;
export const webplayer_setLoop: (a: number, b: number) => void;
export const webplayer_setNumericInput: (a: number, b: number, c: number, d: number) => number;
export const webplayer_setScript: (a: number, b: number, c: number) => [number, number];
export const webplayer_setScriptValue: (a: number, b: number, c: number, d: number) => void;
export const webplayer_setSlotColor: (
  a: number,
  b: number,
  c: number,
  d: number,
  e: number,
  f: number,
) => [number, number];
export const webplayer_setSlotScalar: (a: number, b: number, c: number, d: number) => [number, number];
export const webplayer_setSlotVector: (a: number, b: number, c: number, d: number, e: number) => [number, number];
export const webplayer_setSpeed: (a: number, b: number) => void;
export const webplayer_setStringInput: (a: number, b: number, c: number, d: number, e: number) => number;
export const webplayer_setTheme: (a: number, b: number, c: number) => [number, number];
export const webplayer_slotKind: (a: number, b: number, c: number) => [number, number];
export const webplayer_slots: (a: number) => [number, number];
export const webplayer_startStateMachine: (a: number, b: number, c: number) => [number, number];
export const webplayer_stateMachines: (a: number) => [number, number];
export const webplayer_stopScript: (a: number) => void;
export const webplayer_stopStateMachine: (a: number) => void;
export const webplayer_themes: (a: number) => [number, number];
export const webplayer_wheel: (a: number, b: number, c: number) => void;
export const __wbg_compinfo_free: (a: number, b: number) => void;
export const __wbg_get_compinfo_end: (a: number) => number;
export const __wbg_get_compinfo_fps: (a: number) => number;
export const __wbg_get_compinfo_height: (a: number) => number;
export const __wbg_get_compinfo_start: (a: number) => number;
export const __wbg_get_compinfo_width: (a: number) => number;
export const __wbg_set_compinfo_end: (a: number, b: number) => void;
export const __wbg_set_compinfo_fps: (a: number, b: number) => void;
export const __wbg_set_compinfo_height: (a: number, b: number) => void;
export const __wbg_set_compinfo_start: (a: number, b: number) => void;
export const __wbg_set_compinfo_width: (a: number, b: number) => void;
export const emscripten_webgl_get_current_context: () => number;
export const emscripten_webgl_make_context_current: (a: number) => number;
export const glActiveTexture: (a: number) => void;
export const glAttachShader: (a: number, b: number) => void;
export const glBindBuffer: (a: number, b: number) => void;
export const glBindBufferRange: (a: number, b: number, c: number, d: number, e: number) => void;
export const glBindFramebuffer: (a: number, b: number) => void;
export const glBindRenderbuffer: (a: number, b: number) => void;
export const glBindTexture: (a: number, b: number) => void;
export const glBindVertexArray: (a: number) => void;
export const glBlendEquation: (a: number) => void;
export const glBlendFunc: (a: number, b: number) => void;
export const glBlitFramebuffer: (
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
export const glBufferData: (a: number, b: number, c: number, d: number) => void;
export const glClear: (a: number) => void;
export const glClearColor: (a: number, b: number, c: number, d: number) => void;
export const glClearDepthf: (a: number) => void;
export const glClearStencil: (a: number) => void;
export const glColorMask: (a: number, b: number, c: number, d: number) => void;
export const glCompileShader: (a: number) => void;
export const glCreateProgram: () => number;
export const glCreateShader: (a: number) => number;
export const glCullFace: (a: number) => void;
export const glDeleteBuffers: (a: number, b: number) => void;
export const glDeleteFramebuffers: (a: number, b: number) => void;
export const glDeleteProgram: (a: number) => void;
export const glDeleteRenderbuffers: (a: number, b: number) => void;
export const glDeleteShader: (a: number) => void;
export const glDeleteTextures: (a: number, b: number) => void;
export const glDeleteVertexArrays: (a: number, b: number) => void;
export const glDepthFunc: (a: number) => void;
export const glDepthMask: (a: number) => void;
export const glDisable: (a: number) => void;
export const glDisableVertexAttribArray: (a: number) => void;
export const glDrawArrays: (a: number, b: number, c: number) => void;
export const glDrawElements: (a: number, b: number, c: number, d: number) => void;
export const glEnable: (a: number) => void;
export const glEnableVertexAttribArray: (a: number) => void;
export const glFramebufferRenderbuffer: (a: number, b: number, c: number, d: number) => void;
export const glFramebufferTexture2D: (a: number, b: number, c: number, d: number, e: number) => void;
export const glFrontFace: (a: number) => void;
export const glGenBuffers: (a: number, b: number) => void;
export const glGenFramebuffers: (a: number, b: number) => void;
export const glGenRenderbuffers: (a: number, b: number) => void;
export const glGenTextures: (a: number, b: number) => void;
export const glGenVertexArrays: (a: number, b: number) => void;
export const glGetIntegerv: (a: number, b: number) => void;
export const glGetProgramInfoLog: (a: number, b: number, c: number, d: number) => void;
export const glGetProgramiv: (a: number, b: number, c: number) => void;
export const glGetShaderInfoLog: (a: number, b: number, c: number, d: number) => void;
export const glGetShaderiv: (a: number, b: number, c: number) => void;
export const glGetUniformBlockIndex: (a: number, b: number) => number;
export const glGetUniformLocation: (a: number, b: number) => number;
export const glInvalidateFramebuffer: (a: number, b: number, c: number) => void;
export const glLinkProgram: (a: number) => void;
export const glRenderbufferStorageMultisample: (a: number, b: number, c: number, d: number, e: number) => void;
export const glScissor: (a: number, b: number, c: number, d: number) => void;
export const glShaderSource: (a: number, b: number, c: number, d: number) => void;
export const glStencilFunc: (a: number, b: number, c: number) => void;
export const glStencilFuncSeparate: (a: number, b: number, c: number, d: number) => void;
export const glStencilOp: (a: number, b: number, c: number) => void;
export const glStencilOpSeparate: (a: number, b: number, c: number, d: number) => void;
export const glTexImage2D: (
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
export const glTexParameteri: (a: number, b: number, c: number) => void;
export const glUniform1f: (a: number, b: number) => void;
export const glUniform1iv: (a: number, b: number, c: number) => void;
export const glUniformBlockBinding: (a: number, b: number, c: number) => void;
export const glUniformMatrix3fv: (a: number, b: number, c: number, d: number) => void;
export const glUseProgram: (a: number) => void;
export const glVertexAttrib4f: (a: number, b: number, c: number, d: number, e: number) => void;
export const glVertexAttribPointer: (a: number, b: number, c: number, d: number, e: number, f: number) => void;
export const glViewport: (a: number, b: number, c: number, d: number) => void;
export const _ZNSt11logic_errorC2EPKc: (a: number, b: number) => number;
export const _ZNSt12length_errorD1Ev: (a: number) => number;
export const _ZNSt3__212__next_primeEm: (a: number) => number;
export const _ZNSt3__25mutex4lockEv: (a: number) => void;
export const _ZdaPvm: (a: number, b: number) => void;
export const __assert_fail: (a: number, b: number, c: number, d: number) => void;
export const __cxa_allocate_exception: (a: number) => number;
export const __cxa_atexit: (a: number, b: number, c: number) => number;
export const __cxa_guard_abort: (a: number) => void;
export const __cxa_guard_acquire: (a: number) => number;
export const __cxa_guard_release: (a: number) => void;
export const __cxa_pure_virtual: () => void;
export const __cxa_throw: (a: number, b: number, c: number) => void;
export const abort: () => void;
export const atoi: (a: number) => number;
export const bsearch: (a: number, b: number, c: number, d: number, e: number) => number;
export const calloc: (a: number, b: number) => number;
export const free: (a: number) => void;
export const malloc: (a: number) => number;
export const modff: (a: number, b: number) => number;
export const qsort: (a: number, b: number, c: number, d: number) => void;
export const realloc: (a: number, b: number) => number;
export const remainderf: (a: number, b: number) => number;
export const strcat: (a: number, b: number) => number;
export const strchr: (a: number, b: number) => number;
export const strcmp: (a: number, b: number) => number;
export const strcpy: (a: number, b: number) => number;
export const strdup: (a: number) => number;
export const strstr: (a: number, b: number) => number;
export const _ZdlPvm: (a: number, b: number) => void;
export const _ZNSt20bad_array_new_lengthC1Ev: (a: number) => number;
export const _ZNSt20bad_array_new_lengthD1Ev: (a: number) => number;
export const _ZNSt3__25mutex6unlockEv: (a: number) => void;
export const _ZNSt3__25mutexD1Ev: (a: number) => number;
export const __cxa_thread_atexit: (a: number, b: number, c: number) => number;
export const __wbg_get_streamconfig_buffer_size: (a: number) => number;
export const __wbg_get_streamconfig_channels: (a: number) => number;
export const __wbg_get_streamconfig_sample_rate: (a: number) => number;
export const __wbg_set_streamconfig_buffer_size: (a: number, b: number) => void;
export const __wbg_set_streamconfig_channels: (a: number, b: number) => void;
export const __wbg_set_streamconfig_sample_rate: (a: number, b: number) => void;
export const __wbg_streamconfig_free: (a: number, b: number) => void;
export const wasm_bindgen_1699739f8497c7e1___convert__closures_____invoke___f64______true_: (
  a: number,
  b: number,
  c: number,
) => void;
export const wasm_bindgen_1699739f8497c7e1___convert__closures_____invoke___wasm_bindgen_1699739f8497c7e1___JsValue__core_ed718c3d60ebd546___result__Result_____wasm_bindgen_1699739f8497c7e1___JsError___true_: (
  a: number,
  b: number,
  c: any,
) => [number, number];
export const wasm_bindgen_1699739f8497c7e1___convert__closures_____invoke___js_sys_b3916f1407908e12___Function_fn_wasm_bindgen_1699739f8497c7e1___JsValue_____wasm_bindgen_1699739f8497c7e1___sys__Undefined___js_sys_b3916f1407908e12___Function_fn_wasm_bindgen_1699739f8497c7e1___JsValue_____wasm_bindgen_1699739f8497c7e1___sys__Undefined_______true_: (
  a: number,
  b: number,
  c: any,
  d: any,
) => void;
export const wasm_bindgen_1699739f8497c7e1___convert__closures_____invoke___wasm_bindgen_1699739f8497c7e1___JsValue______true_: (
  a: number,
  b: number,
  c: any,
) => void;
export const wasm_bindgen_1699739f8497c7e1___convert__closures_____invoke_______true_: (a: number, b: number) => void;
export const __wbindgen_malloc_command_export: (a: number, b: number) => number;
export const __wbindgen_realloc_command_export: (a: number, b: number, c: number, d: number) => number;
export const __wbindgen_exn_store_command_export: (a: number) => void;
export const __externref_table_alloc_command_export: () => number;
export const __wbindgen_externrefs: WebAssembly.Table;
export const __wbindgen_free_command_export: (a: number, b: number, c: number) => void;
export const __wbindgen_destroy_closure_command_export: (a: number, b: number) => void;
export const __externref_drop_slice_command_export: (a: number, b: number) => void;
export const __externref_table_dealloc_command_export: (a: number) => void;
export const __wbindgen_start: () => void;
