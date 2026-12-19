import simdWasmUrl from '../../../../packages/web/src/core/dotlottie-player.simd.wasm?url';
import baseWasmUrl from '../../../../packages/web/src/core/dotlottie-player.wasm?url';

// The viewer runs the SIMD build. `?simd=false` switches to the other one, to compare the two.
export const simdEnabled = new URLSearchParams(window.location.search).get('simd') !== 'false';

// Absolute, so that the worker can fetch it too.
export const softwareWasmUrl = new URL(simdEnabled ? simdWasmUrl : baseWasmUrl, window.location.origin).href;
