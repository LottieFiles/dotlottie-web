import { DotLottie, type ManifestScriptInput, type ScriptInputValue } from '@lottiefiles/dotlottie-web/webgpu';
import { type JSX, useEffect, useRef, useState } from 'react';
import wasmUrl from '../../../../../packages/web/src/webgpu/dotlottie-player.wasm?url';

DotLottie.setWasmUrl(new URL(wasmUrl, window.location.origin).href);

export type Player = DotLottie;

const hasWebGpu = async (): Promise<boolean> => {
  const { gpu } = navigator as unknown as { gpu?: { requestAdapter: () => Promise<unknown> } };

  return Boolean(await gpu?.requestAdapter().catch(() => null));
};

interface StageProps {
  name: string;
  onChange: (id: string, value: ScriptInputValue) => void;
  onLoad: (player: Player, inputs: ManifestScriptInput[]) => void;
  onSize: (bytes: number) => void;
  poster: string;
  src: string;
  volume: number;
}

export const Stage = ({ name, onChange, onLoad, onSize, poster, src, volume }: StageProps): JSX.Element => {
  const canvas = useRef<HTMLCanvasElement>(null);
  const player = useRef<Player | null>(null);
  const loudness = useRef(volume);
  const [isDrawn, setIsDrawn] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const abort = new AbortController();
    let made: Player | null = null;

    const start = async (): Promise<void> => {
      const [response, isSupported] = await Promise.all([fetch(src, { signal: abort.signal }), hasWebGpu()]);
      if (!response.ok) throw new Error(`The example did not load (${response.status}).`);
      const data = await response.arrayBuffer();
      if (abort.signal.aborted || !canvas.current) return;

      onSize(data.byteLength);
      if (!isSupported) {
        throw new Error(
          'Scripts run in the WebGPU player, and this browser has no WebGPU. Try a recent Chrome or Safari.',
        );
      }

      const next = new DotLottie({
        autoplay: true,
        canvas: canvas.current,
        captureInput: true,
        data,
        volume: loudness.current,
      });
      made = next;
      player.current = next;
      next.addEventListener('load', () => onLoad(next, next.manifest?.scripts?.[0]?.inputs ?? []));
      next.addEventListener('render', () => setIsDrawn(true));
      next.addEventListener('scriptInputChange', ({ id, value }) => onChange(id, value));
      next.addEventListener('scriptError', (event) => setError(String(event.error)));
      next.addEventListener('loadError', (event) => setError(String(event.error)));
    };

    start().catch((reason: unknown) => {
      if (!abort.signal.aborted) setError(reason instanceof Error ? reason.message : String(reason));
    });

    return () => {
      abort.abort();
      player.current = null;
      try {
        made?.destroy();
      } catch (reason) {
        console.error(reason);
      }
    };
  }, [src, onChange, onLoad, onSize]);

  useEffect(() => {
    loudness.current = volume;
    player.current?.setVolume(volume);
  }, [volume]);

  return (
    <div
      className="relative overflow-hidden bg-black aspect-video rounded-2xl ring-1 ring-white/10"
      onWheelCapture={(event) => event.stopPropagation()}
    >
      <canvas
        ref={canvas}
        tabIndex={0}
        aria-label={`${name}, an interactive example`}
        className="block w-full h-full rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#00deb5]"
      />
      <img
        src={poster}
        alt=""
        className={`absolute inset-0 object-cover w-full h-full transition-opacity duration-300 pointer-events-none ${
          isDrawn ? 'opacity-0' : 'opacity-100'
        }`}
      />
      {error && (
        <p role="alert" className="absolute inset-x-0 bottom-0 p-4 text-sm text-white bg-black/80">
          {error}
        </p>
      )}
    </div>
  );
};
