/** What an app chose for the threads of scripts. The rest is up to the engine. */
export interface ScriptThreads {
  count?: number;
  url?: string;
}

/** The part of an engine that is for all of its players. */
interface Engine {
  set_script_threads: (count: number) => void;
  set_script_threads_url: (url: string) => void;
}

// For the players of this thread. Those in workers are told by DotLottieWorker, which has its own.
const chosen: ScriptThreads = {};

export function checkScriptThreads(count: number): void {
  if (!Number.isInteger(count) || count < 1) {
    throw new TypeError('setScriptThreads() expects a whole number of at least 1');
  }
}

export function checkScriptThreadsUrl(url: string): void {
  if (typeof url !== 'string' || url.trim() === '') {
    throw new TypeError('setScriptThreadsUrl() expects a non-empty URL string');
  }
}

export function chooseScriptThreads(count: number): void {
  checkScriptThreads(count);
  chosen.count = count;
}

export function chooseScriptThreadsUrl(url: string): void {
  checkScriptThreadsUrl(url);
  chosen.url = url;
}

/** Tells an engine, which is there once its WASM is loaded. */
export function applyScriptThreads(engine: Engine): void {
  if (chosen.count) engine.set_script_threads(chosen.count);
  if (chosen.url) engine.set_script_threads_url(chosen.url);
}
