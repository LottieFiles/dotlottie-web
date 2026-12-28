import type { Event, EventType } from '../event-manager';
import type { WebGPUConfig as BaseWebGPUConfig, Manifest } from '../types';

import type { ScriptErrorCode, ScriptInput } from './dotlottie-player';

export type { ScriptErrorCode };

export type ScriptInputValue = ScriptInput;

export interface ScriptErrorEvent {
  code: ScriptErrorCode;
  error: Error;
  type: 'scriptError';
}

export interface ScriptInputChangeEvent {
  id: string;
  type: 'scriptInputChange';
  value: ScriptInputValue;
}

export type ScriptEvent = ScriptErrorEvent | ScriptInputChangeEvent;

export type WebGPUEventType = EventType | ScriptEvent['type'];

export type WebGPUEventListener<T extends WebGPUEventType> = (event: Extract<Event | ScriptEvent, { type: T }>) => void;

export type ManifestScriptInput = {
  description?: string;
  group?: string;
  id: string;
  name: string | null;
  readonly?: boolean;
} & (
  | { max?: number; min?: number; step?: number; type: 'number'; unit?: string; value: number }
  | { type: 'boolean'; value: boolean }
  | { type: 'color'; value: string }
  | { options: Array<{ name: string | null; value: number }>; type: 'choice'; value: number }
  | { maxLength?: number; type: 'text'; value: string }
  | { type: 'trigger' }
  | { type: 'numbers'; value: number[] }
);

export interface ManifestScript {
  height?: number;
  id: string;
  inputs?: ManifestScriptInput[];
  name?: string;
  width?: number;
}

export interface WebGPUManifest extends Manifest {
  initial?: { animation?: string; script?: string; stateMachine?: string };
  scripts?: ManifestScript[];
}

export interface ScriptConfig {
  autoplayScripts?: boolean;
  captureInput?: boolean;
  scriptLimit?: number;
}

export interface WebGPUConfig extends BaseWebGPUConfig, ScriptConfig {}
