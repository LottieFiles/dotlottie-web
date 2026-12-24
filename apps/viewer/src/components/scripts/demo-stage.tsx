import { DotLottie } from '@lottiefiles/dotlottie-web';
import { DotLottie as DotLottieWebGL } from '@lottiefiles/dotlottie-web/webgl';
import { type JSX, useEffect, useRef, useState } from 'react';
import webglWasmUrl from '../../../../../packages/web/src/webgl/dotlottie-player.wasm?url';
import { softwareWasmUrl } from '../../utils/wasm-url';

DotLottie.setWasmUrl(softwareWasmUrl);
DotLottieWebGL.setWasmUrl(new URL(webglWasmUrl, window.location.origin).href);

// The GPU stretches a picture to the whole screen for nothing. `?renderer=cpu` is to compare.
const hasGpu = (): boolean => {
  if (new URLSearchParams(window.location.search).get('renderer') === 'cpu') return false;
  const gl = document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: true });
  gl?.getExtension('WEBGL_lose_context')?.loseContext();

  return gl !== null;
};
// The two have the same methods, but each package entry has its own types.
const isOnGpu = hasGpu();
const Player = isOnGpu ? (DotLottieWebGL as unknown as typeof DotLottie) : DotLottie;

interface DemoStageProps {
  id: string;
  name: string;
  onFrames: (perSecond: number) => void;
  onSize: (bytes: number) => void;
  src: string;
  /** From 0 to 1, as the player takes it. */
  volume: number;
}

export const DemoStage = ({ id: demo, name, onFrames, onSize, src, volume }: DemoStageProps): JSX.Element => {
  const canvas = useRef<HTMLCanvasElement>(null);
  const player = useRef<DotLottie | null>(null);
  const loud = useRef(volume);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!canvas.current) return undefined;

    const abort = new AbortController();
    let made: DotLottie | null = null;
    setError('');

    fetch(src, { signal: abort.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error(`The demo did not load (${response.status})`);
        const data = await response.arrayBuffer();
        if (abort.signal.aborted || !canvas.current) return;

        onSize(data.byteLength);
        made = new Player({
          autoplay: true,
          canvas: canvas.current,
          captureInput: true,
          data,
          volume: loud.current,
          // By default it draws fewer pixels than the screen has, which the CPU needs.
          ...(isOnGpu && { renderConfig: { devicePixelRatio: window.devicePixelRatio } }),
        });
        // A script that has an input of this name gives what it is to be given the next time.
        const key = `scripts.save.${demo}`;
        const saved = window.localStorage.getItem(key);
        if (saved) made.setScriptText('save', saved);
        made.addEventListener('scriptInputChange', ({ id, value }) => {
          if (id === 'save') window.localStorage.setItem(key, String(value));
        });
        made.addEventListener('scriptError', (event) => setError(String(event.error)));
        made.addEventListener('loadError', (event) => setError(String(event.error)));
        player.current = made;
      })
      .catch((reason: unknown) => {
        if (!abort.signal.aborted) setError(String(reason));
      });

    return () => {
      abort.abort();
      made?.destroy();
      player.current = null;
    };
  }, [demo, src, onSize]);

  useEffect(() => {
    loud.current = volume;
    player.current?.setVolume(volume);
  }, [volume]);

  // The player draws on this thread, so a frame that takes long is one that the page has less of.
  useEffect(() => {
    let id = 0;
    let frames = 0;
    let since = performance.now();
    const count = (now: number): void => {
      frames += 1;
      if (now - since >= 1000) {
        onFrames(Math.round((frames * 1000) / (now - since)));
        frames = 0;
        since = now;
      }
      id = requestAnimationFrame(count);
    };
    id = requestAnimationFrame(count);

    return () => cancelAnimationFrame(id);
  }, [onFrames]);

  return (
    <div className="relative overflow-hidden bg-black aspect-video rounded-2xl ring-1 ring-white/10">
      <canvas
        key={src}
        ref={canvas}
        tabIndex={0}
        aria-label={`${name}, an interactive demo`}
        className="block w-full h-full outline-none focus-visible:ring-2 focus-visible:ring-[#00deb5]"
      />
      {error && (
        <p role="alert" className="absolute inset-x-0 bottom-0 p-4 text-sm text-red-200 bg-red-950/90">
          {error}
        </p>
      )}
    </div>
  );
};
