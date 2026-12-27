import { DotLottie } from '@lottiefiles/dotlottie-web';
import { DotLottie as DotLottieWebGL } from '@lottiefiles/dotlottie-web/webgl';
import { DotLottie as DotLottieWebGPU } from '@lottiefiles/dotlottie-web/webgpu';
import { type JSX, useEffect, useRef, useState } from 'react';
import webglWasmUrl from '../../../../../packages/web/src/webgl/dotlottie-player.wasm?url';
import webgpuWasmUrl from '../../../../../packages/web/src/webgpu/dotlottie-player.wasm?url';
import { softwareWasmUrl } from '../../utils/wasm-url';

DotLottie.setWasmUrl(softwareWasmUrl);
DotLottieWebGL.setWasmUrl(new URL(webglWasmUrl, window.location.origin).href);

DotLottieWebGPU.setWasmUrl(new URL(webgpuWasmUrl, window.location.origin).href);

export type Renderer = 'CPU' | 'WebGL' | 'WebGPU';

const players: Record<Renderer, typeof DotLottie> = {
  CPU: DotLottie,
  WebGL: DotLottieWebGL as unknown as typeof DotLottie,
  WebGPU: DotLottieWebGPU as unknown as typeof DotLottie,
};

const hasWebGl = (): boolean => {
  const gl = document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: true });
  gl?.getExtension('WEBGL_lose_context')?.loseContext();

  return gl !== null;
};

const rendererFor = (): Renderer => {
  const asked = new URLSearchParams(window.location.search).get('renderer');
  if (asked === 'cpu') return 'CPU';
  if (asked === 'webgpu' && 'gpu' in navigator) return 'WebGPU';

  return hasWebGl() ? 'WebGL' : 'CPU';
};

export interface Pace {
  canvas: [number, number];
  frames: number;
  milliseconds: number;
  renderer: Renderer;
}

const density = (part: number, renderer: Renderer): number => {
  const screen = window.devicePixelRatio;

  return (renderer === 'CPU' ? 1 + (screen - 1) * 0.75 : screen) * part;
};

interface DemoStageProps {
  id: string;
  name: string;
  onPace: (pace: Pace) => void;
  onSize: (bytes: number) => void;
  part: number;
  src: string;
  volume: number;
}

export const DemoStage = ({ id: demo, name, onPace, onSize, part, src, volume }: DemoStageProps): JSX.Element => {
  const canvas = useRef<HTMLCanvasElement>(null);
  const player = useRef<DotLottie | null>(null);
  const loud = useRef(volume);
  const fine = useRef(part);
  const drawn = useRef<Renderer>('CPU');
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

        const renderer = rendererFor();

        onSize(data.byteLength);
        drawn.current = renderer;
        made = new players[renderer]({
          autoplay: true,
          canvas: canvas.current,
          captureInput: true,
          data,
          volume: loud.current,
          renderConfig: { devicePixelRatio: density(fine.current, renderer) },
        });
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

  useEffect(() => {
    fine.current = part;
    player.current?.setRenderConfig({ devicePixelRatio: density(part, drawn.current) });
    player.current?.resize();
  }, [part]);

  useEffect(() => {
    let id = 0;
    let frames = 0;
    let worked = 0;
    let started = 0;
    let since = performance.now();
    const { port1, port2 } = new MessageChannel();
    port1.onmessage = () => {
      worked += performance.now() - started;
    };
    const count = (now: number): void => {
      if (now - since >= 1000) {
        const { height = 0, width = 0 } = canvas.current ?? {};
        onPace({
          canvas: [width, height],
          frames: Math.round((frames * 1000) / (now - since)),
          milliseconds: worked / frames,
          renderer: drawn.current,
        });
        frames = 0;
        worked = 0;
        since = now;
      }
      frames += 1;
      started = performance.now();
      port2.postMessage(null);
      id = requestAnimationFrame(count);
    };
    id = requestAnimationFrame(count);

    return () => {
      cancelAnimationFrame(id);
      port1.close();
    };
  }, [onPace]);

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
