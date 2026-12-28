import type { DotLottiePlayerWasm } from './dotlottie-player';

export type ScriptInputCall = (core: DotLottiePlayerWasm) => boolean;

export function scriptColor(color: number | string): number {
  if (typeof color === 'number') return color;

  const digits = /^#([\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/iu.exec(color)?.[1];

  if (!digits) return NaN;

  const all = digits.length < 6 ? digits.replace(/./gu, '$&$&') : digits;

  return parseInt(all.padEnd(8, 'f'), 16);
}

export const isUint32 = (value: number): boolean => value >>> 0 === value;
