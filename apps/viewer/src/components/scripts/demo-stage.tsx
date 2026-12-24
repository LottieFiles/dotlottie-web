import { DotLottie } from '@lottiefiles/dotlottie-web';
import { type JSX, useEffect, useRef, useState } from 'react';
import { softwareWasmUrl } from '../../utils/wasm-url';

DotLottie.setWasmUrl(softwareWasmUrl);

interface DemoStageProps {
  isMuted: boolean;
  name: string;
  onFrames: (perSecond: number) => void;
  onSize: (bytes: number) => void;
  src: string;
}

export const DemoStage = ({ isMuted, name, onFrames, onSize, src }: DemoStageProps): JSX.Element => {
  const canvas = useRef<HTMLCanvasElement>(null);
  const player = useRef<DotLottie | null>(null);
  const muted = useRef(isMuted);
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
        made = new DotLottie({
          autoplay: true,
          canvas: canvas.current,
          captureInput: true,
          data,
          // They work out every pixel, so there are no more of them on a finer screen.
          renderConfig: { devicePixelRatio: 1 },
        });
        made.addEventListener('scriptError', (event) => setError(String(event.error)));
        made.addEventListener('loadError', (event) => setError(String(event.error)));
        made.setVolume(muted.current ? 0 : 1);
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
  }, [src, onSize]);

  useEffect(() => {
    muted.current = isMuted;
    player.current?.setVolume(isMuted ? 0 : 1);
  }, [isMuted]);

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
