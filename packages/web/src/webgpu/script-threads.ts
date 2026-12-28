import { set_script_threads, set_script_threads_url } from './dotlottie-player';

const chosen: { count?: number; url?: string } = {};

export function chooseScriptThreads(count: number): void {
  if (!Number.isInteger(count) || count < 1) {
    throw new TypeError('setScriptThreads() expects a whole number of at least 1');
  }

  chosen.count = count;
}

export function chooseScriptThreadsUrl(url: string): void {
  if (typeof url !== 'string' || url.trim() === '') {
    throw new TypeError('setScriptThreadsUrl() expects a non-empty URL string');
  }

  chosen.url = url;
}

export function applyScriptThreads(): void {
  if (chosen.count) set_script_threads(chosen.count);
  if (chosen.url) set_script_threads_url(chosen.url);
}
