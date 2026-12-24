import type { DotLottiePlayerWasm } from './core/dotlottie-player';
import type { ScriptInputValue } from './types';

/** An input that an app sets, by what it is of. A trigger is fired, so it has no value. */
export type ScriptInputCall =
  | [of: 'boolean', id: string, value: boolean]
  | [of: 'choice' | 'color' | 'number', id: string, value: number]
  | [of: 'numbers', id: string, value: Float32Array]
  | [of: 'text', id: string, value: string]
  | [of: 'trigger', id: string];

/** An input that a script set, and what it is now. */
export interface ScriptInputChange {
  id: string;
  value: ScriptInputValue;
}

/**
 * A color as scripts have them, `0xRRGGBBAA`.
 * @param color - That, or `#RGB`, `#RGBA`, `#RRGGBB` or `#RRGGBBAA`
 * @returns NaN, which no input takes, if it is none of them
 */
export function scriptColor(color: number | string): number {
  if (typeof color === 'number') return color;

  const digits = /^#([\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/iu.exec(color)?.[1];

  if (!digits) return NaN;

  const all = digits.length < 6 ? digits.replace(/./gu, '$&$&') : digits;

  return parseInt(all.padEnd(8, 'f'), 16);
}

const isUint32 = (value: number): boolean => value >>> 0 === value;

/** Hands an input to the engine, which says whether the script takes it. */
export function setScriptInput(core: DotLottiePlayerWasm, input: ScriptInputCall): boolean {
  switch (input[0]) {
    case 'boolean':
      return core.set_script_boolean(input[1], input[2]);
    case 'choice':
      return isUint32(input[2]) && core.set_script_choice(input[1], input[2]);
    case 'color':
      return isUint32(input[2]) && core.set_script_color(input[1], input[2]);
    case 'number':
      return core.set_script_number(input[1], input[2]);
    case 'numbers':
      return core.set_script_numbers(input[1], input[2]);
    case 'text':
      return core.set_script_text(input[1], input[2]);
    case 'trigger':
      return core.fire_script_trigger(input[1]);
  }
}
