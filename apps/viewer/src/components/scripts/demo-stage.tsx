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

// The methods are the same, but each package entry has its own types.
const players: Record<Renderer, typeof DotLottie> = {
  CPU: DotLottie,
  WebGL: DotLottieWebGL as unknown as typeof DotLottie,
  WebGPU: DotLottieWebGPU as unknown as typeof DotLottie,
};

interface Adapter {
  info?: { isFallbackAdapter?: boolean };
}

// One that is made of the CPU is slower than a script that uses all of its cores.
const hasWebGpu = async (): Promise<boolean> => {
  const { gpu } = navigator as unknown as { gpu?: { requestAdapter: () => Promise<Adapter | null> } };
  const adapter = await gpu?.requestAdapter().catch(() => null);

  return Boolean(adapter && !adapter.info?.isFallbackAdapter);
};

const hasWebGl = (): boolean => {
  const gl = document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: true });
  gl?.getExtension('WEBGL_lose_context')?.loseContext();

  return gl !== null;
};

/** Shaders take WebGPU. The GPU also stretches a picture to the whole screen for nothing. */
const rendererFor = async (hasShaders: boolean): Promise<Renderer> => {
  // To compare. The player for the CPU takes WebGPU by itself for a file with shaders, where there is any.
  if (new URLSearchParams(window.location.search).get('renderer') === 'cpu') {
    Object.defineProperty(navigator, 'gpu', { configurable: true, value: undefined });

    return 'CPU';
  }
  if (hasShaders && (await hasWebGpu())) return 'WebGPU';

  return hasWebGl() ? 'WebGL' : 'CPU';
};

/** What the last second was like. */
export interface Pace {
  /** Pixels of the canvas. */
  canvas: [number, number];
  frames: number;
  /** How long the page worked for a frame, which tells more than frames that wait for the screen. */
  milliseconds: number;
  renderer: Renderer;
}

/** Pixels of the canvas to one of the page, if it has that part of those that it could have. */
const density = (part: number, renderer: Renderer): number => {
  const screen = window.devicePixelRatio;

  // The CPU gets fewer than the screen has, as it does by default.
  return (renderer === 'CPU' ? 1 + (screen - 1) * 0.75 : screen) * part;
};

interface DemoStageProps {
  hasShaders: boolean;
  id: string;
  name: string;
  onPace: (pace: Pace) => void;
  onSize: (bytes: number) => void;
  /** How many of its pixels the canvas has across: 1 is all. */
  part: number;
  src: string;
  /** From 0 to 1, as the player takes it. */
  volume: number;
}

export const DemoStage = ({
  hasShaders,
  id: demo,
  name,
  onPace,
  onSize,
  part,
  src,
  volume,
}: DemoStageProps): JSX.Element => {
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
        const [data, renderer] = await Promise.all([response.arrayBuffer(), rendererFor(hasShaders)]);
        if (abort.signal.aborted || !canvas.current) return;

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
  }, [demo, hasShaders, src, onSize]);

  useEffect(() => {
    loud.current = volume;
    player.current?.setVolume(volume);
  }, [volume]);

  useEffect(() => {
    fine.current = part;
    player.current?.setRenderConfig({ devicePixelRatio: density(part, drawn.current) });
    player.current?.resize();
  }, [part]);

  // The player draws on this thread, so a frame that takes long is one that the page has less of.
  useEffect(() => {
    let id = 0;
    let frames = 0;
    let worked = 0;
    let started = 0;
    let since = performance.now();
    // This counts from before there is a player, so in a frame it is called first, and a message
    // that it sends comes after all that the frame has to do.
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
