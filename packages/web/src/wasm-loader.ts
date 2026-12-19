type WasmInitInput = string | BufferSource;
type WasmInitFn = (options: { module_or_path: WasmInitInput }) => Promise<unknown>;

interface WasmUrls {
  backupUrl: string;
  primaryUrl: string;
}

/**
 * Whether this browser or runtime supports WebAssembly SIMD.
 *
 * The player checks this itself when it loads from the default CDN URLs. Use it when you
 * host the WASM files yourself, to choose which one to pass to `setWasmUrl()`:
 * `dotlottie-player.simd.wasm` fails to compile where SIMD is missing.
 */
export function isWasmSimdSupported(): boolean {
  try {
    // (module (func (result v128) i32.const 0 i8x16.splat i8x16.popcnt))
    return WebAssembly.validate(
      new Uint8Array([
        0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 10, 1, 8, 0, 65, 0, 253, 15, 253, 98, 11,
      ]),
    );
  } catch {
    return false;
  }
}

/**
 * @param simd - URLs of the SIMD build, tried first where the engine supports SIMD.
 * Any failure falls through to `primaryUrl`. Ignored once `setWasmUrl()` is called.
 */
export function createWasmLoader(initFn: WasmInitFn, primaryUrl: string, backupUrl: string, simd?: WasmUrls) {
  let initPromise: Promise<void> | null = null;
  let wasmUrl = primaryUrl;
  // null once setWasmUrl() opts out of the CDN fallback.
  let fallbackUrl: string | null = backupUrl;

  async function initFromUrl(url: string): Promise<void> {
    await initFn({ module_or_path: url });
  }

  // Some environments (notably certain iOS WKWebView builds) reject
  // WebAssembly.instantiateStreaming even for otherwise valid Response objects.
  // Fetching bytes ourselves and passing a BufferSource to wasm-bindgen's init
  // skips its streaming code path entirely.
  async function initFromBytes(url: string): Promise<void> {
    const response = await fetch(url);

    if (!response.ok) {
      throw new Error(`fetch ${url} responded with ${response.status} ${response.statusText}`);
    }

    const buffer = await response.arrayBuffer();

    await initFn({ module_or_path: buffer });
  }

  async function attempt(load: (url: string) => Promise<void>, url: string): Promise<Error | null> {
    try {
      await load(url);

      return null;
    } catch (err) {
      return err as Error;
    }
  }

  // Same order as the default chain below: streaming from both URLs, then buffered.
  // Every step is a default URL, so each one stops once setWasmUrl() opts out.
  async function loadSimd(urls: WasmUrls): Promise<Error | null> {
    let lastError: Error | null = null;

    for (const load of [initFromUrl, initFromBytes]) {
      for (const url of [urls.primaryUrl, urls.backupUrl]) {
        if (fallbackUrl === null) return lastError ?? new Error('superseded by setWasmUrl()');

        lastError = await attempt(load, url);

        if (!lastError) return null;
      }
    }

    return lastError;
  }

  return {
    load(): Promise<void> {
      if (!initPromise) {
        // Primary is snapshotted so a concurrent setWasmUrl() can't redirect this attempt;
        // fallbackUrl is read live so it can still block a CDN step that hasn't started.
        const primary = wasmUrl;

        let thisAttempt: Promise<void> | null = null;

        thisAttempt = (async () => {
          if (simd && fallbackUrl !== null && isWasmSimdSupported()) {
            const simdError = await loadSimd(simd);

            if (!simdError) return;

            console.warn(`SIMD WASM load failed, using the non-SIMD build: ${simdError.message}`);
          }

          const primaryError = await attempt(initFromUrl, primary);

          if (!primaryError) return;

          console.warn(`Primary WASM load failed from ${primary}: ${primaryError.message}`);

          let backupError: Error | null = null;

          if (fallbackUrl !== null) {
            console.warn(`Attempting to load WASM from backup URL: ${fallbackUrl}`);
            backupError = await attempt(initFromUrl, fallbackUrl);

            if (!backupError) return;

            console.warn(`Backup WASM load failed from ${fallbackUrl}: ${backupError.message}`);
          }

          console.warn('Retrying WASM load with buffered instantiation');

          let bufferedError = await attempt(initFromBytes, primary);

          if (!bufferedError) return;

          console.warn(`Buffered WASM load from ${primary} failed: ${bufferedError.message}`);

          if (fallbackUrl !== null) {
            bufferedError = await attempt(initFromBytes, fallbackUrl);

            if (!bufferedError) return;
          }

          console.error(`Primary WASM URL failed: ${primaryError.message}`);

          if (backupError) {
            console.error(`Backup WASM URL failed: ${backupError.message}`);
          }

          console.error(`Buffered fallback failed: ${bufferedError.message}`);

          // A setWasmUrl() may already have started a successor; don't clear that one.
          if (initPromise === thisAttempt) {
            initPromise = null;
          }

          throw new Error('WASM loading failed from all sources.');
        })();

        initPromise = thisAttempt;
      }

      return initPromise;
    },

    setWasmUrl(url: string): void {
      if (typeof url !== 'string' || url.trim() === '') {
        throw new TypeError('setWasmUrl() expects a non-empty URL string');
      }

      // Opting in is what disables the fallback, not the URL differing from the default.
      fallbackUrl = null;

      if (url === wasmUrl) return;

      wasmUrl = url;
      initPromise = null;
    },
  };
}
