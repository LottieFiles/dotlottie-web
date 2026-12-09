import { DotLottie, type EventType, type PlayerEvent, type Renderer } from '@lottiefiles/dotlottie-web/next';
import { type JSX, useCallback, useEffect, useRef, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { Link } from 'react-router-dom';
// Each is served under a name made from its bytes: a browser that kept the last deploy's cannot show it for this one's.
import bounceUrl from '../../../../fixtures/script.lottie?url';
import machineUrl from '../../../../fixtures/sm.lottie?url';
import themesUrl from '../../../../fixtures/themes.lottie?url';
import treadsUrl from '../../../../fixtures/treads.lottie?url';
import wasmUrl from '../../../../packages/web/src/next/core/dotlottie-player.wasm?url';

DotLottie.setWasmUrl(wasmUrl);

interface Sample {
  file: string;
  /** What to do with it. */
  hint: string;
  label: string;
  /** Starts the file's first state machine once it has loaded. */
  startsMachine?: boolean;
  url: string;
}

const SAMPLES: Sample[] = [
  {
    file: 'treads.lottie',
    url: treadsUrl,
    label: 'Treads',
    hint: 'A game in one file. WASD or the arrows drive, the pointer aims, hold it down to fire. On a touch screen, hold where to go.',
  },
  { file: 'script.lottie', url: bounceUrl, label: 'Bounce', hint: 'A script. Press the canvas to drop another ball.' },
  {
    file: 'sm.lottie',
    url: machineUrl,
    label: 'State machine',
    hint: 'A state machine. Hover a shape, then pick the star.',
    startsMachine: true,
  },
  {
    file: 'themes.lottie',
    url: themesUrl,
    label: 'Themes',
    hint: 'Six colours, five themes. Pick one from the list.',
  },
];

const RENDERERS: Array<{ id: Renderer; label: string }> = [
  { id: 'software', label: 'ThorVG · CPU' },
  { id: 'webgpu', label: 'Minium · WebGPU' },
];

/** What is open, kept for the player a change of renderer makes. */
interface Opened {
  label: string;
  sample?: Sample;
  source: { data?: ArrayBuffer; src?: string };
}

function asked(): { opened: Opened; renderer: Renderer } {
  const params = new URLSearchParams(window.location.search);
  const src = params.get('src');
  const first = SAMPLES[0];

  return {
    opened: src
      ? { label: src.split('/').pop() ?? src, source: { src } }
      : { label: first.file, sample: first, source: { src: first.url } },
    renderer: params.get('renderer') === 'webgpu' ? 'webgpu' : 'software',
  };
}

const DEFAULT_THEME = 'default';
const DROP_HINT = 'Drop a .lottie anywhere on the page.';

const EVENTS: EventType[] = [
  'load',
  'loadError',
  'emit',
  'log',
  'scriptStopped',
  'stateEntered',
  'stateLeft',
  'custom',
  'openUrl',
  'machineStarted',
  'machineStopped',
  'machineLooped',
];

interface Details {
  animationId?: string;
  animations: string[];
  height: number;
  isScripted: boolean;
  scriptError?: string;
  scripts: string[];
  stateMachines: string[];
  themes: string[];
  width: number;
}

interface Entry {
  id: number;
  text: string;
  type: EventType;
}

function describe(event: PlayerEvent): string {
  if (event.type === 'emit') return `${event.name} = ${event.value}`;

  return event.name;
}

function Chips({
  active,
  items,
  onPick,
  title,
}: {
  active?: string;
  items: string[];
  onPick: (item: string) => void;
  title: string;
}): JSX.Element | null {
  if (items.length === 0) return null;

  return (
    <section>
      <h2 className="mb-2 text-xs font-semibold tracking-widest text-gray-500 uppercase">{title}</h2>
      <div className="flex flex-wrap gap-1.5">
        {items.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => onPick(item)}
            className={`px-2 py-1 font-mono text-xs rounded border ${
              item === active
                ? 'border-teal-400 text-teal-300 bg-teal-400/10'
                : 'border-gray-700 text-gray-300 hover:border-gray-500'
            }`}
          >
            {item}
          </button>
        ))}
      </div>
    </section>
  );
}

export const Next = (): JSX.Element => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const frameRef = useRef<HTMLDivElement | null>(null);
  const playerRef = useRef<DotLottie | null>(null);
  const entryId = useRef(0);
  const openedRef = useRef<Opened>(asked().opened);
  const [renderer, setRenderer] = useState<Renderer>(() => asked().renderer);
  // Whether the canvas is drawn by another renderer than the one picked, which could not start here.
  const [isFallback, setIsFallback] = useState(false);
  const [name, setName] = useState(openedRef.current.label);
  const [hint, setHint] = useState(openedRef.current.sample?.hint ?? DROP_HINT);
  const [details, setDetails] = useState<Details | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [fps, setFps] = useState(0);
  const [isFull, setIsFull] = useState(false);
  const [theme, setTheme] = useState<string | undefined>();
  const [machine, setMachine] = useState<string | undefined>();

  const read = useCallback((): void => {
    const player = playerRef.current;

    if (!player?.isLoaded) return;

    setDetails({
      animationId: player.animationId,
      animations: player.animations,
      ...player.size,
      isScripted: player.isScripted,
      scriptError: player.scriptError,
      scripts: player.scripts,
      stateMachines: player.stateMachines,
      themes: player.themes,
    });
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;

    if (!canvas) return undefined;

    const opened = openedRef.current;
    const player = new DotLottie({
      canvas,
      ...opened.source,
      renderer,
      // A script is given no clock: this is what makes one run unlike the last.
      values: { seed: Date.now() % 1_000_000 },
    });

    playerRef.current = player;
    // The file is the one that was open: its size holds, and the canvas keeps its shape while the player starts.
    setIsFallback(false);
    setTheme(undefined);
    setMachine(undefined);
    setEntries([]);

    const heard = (event: PlayerEvent): void => {
      if (event.type === 'load') setError(null);
      if (event.type === 'loadError') setError(event.name);
      if (event.type === 'load' || event.type === 'scriptStopped') read();
      entryId.current += 1;
      const entry = { id: entryId.current, type: event.type, text: describe(event) };

      setEntries((before) => [entry, ...before].slice(0, 80));
    };

    for (const type of EVENTS) player.addEventListener(type, heard);
    player.ready
      .then(() => {
        const id = player.stateMachines[0];

        if (opened.sample?.startsMachine && id) {
          player.startStateMachine(id);
          setMachine(id);
        }
        setIsFallback(player.renderer !== renderer);
        read();
      })
      .catch((reason: unknown) => setError(reason instanceof Error ? reason.message : String(reason)));

    return () => {
      player.destroy();
      playerRef.current = null;
    };
  }, [read, renderer]);

  useEffect(() => {
    let frames = 0;
    let since = performance.now();
    let handle = requestAnimationFrame(function count(now) {
      frames += 1;
      if (now - since >= 500) {
        setFps(Math.round((frames * 1000) / (now - since)));
        frames = 0;
        since = now;
      }
      handle = requestAnimationFrame(count);
    });
    const onFull = (): void => setIsFull(document.fullscreenElement === frameRef.current);

    document.addEventListener('fullscreenchange', onFull);

    return () => {
      cancelAnimationFrame(handle);
      document.removeEventListener('fullscreenchange', onFull);
    };
  }, []);

  const open = useCallback(
    (source: { data?: ArrayBuffer; src?: string }, label: string, sample?: Sample): void => {
      const player = playerRef.current;

      if (!player) return;

      openedRef.current = { label, sample, source };
      setName(label);
      setHint(sample?.hint ?? DROP_HINT);
      setTheme(undefined);
      setMachine(undefined);
      setEntries([]);
      player.stopStateMachine();
      player.setValue('seed', Date.now() % 1_000_000);
      player
        .load(source)
        .then(() => {
          const id = player.stateMachines[0];

          if (sample?.startsMachine && id) {
            player.startStateMachine(id);
            setMachine(id);
          }
          read();
        })
        .catch((reason: unknown) => setError(reason instanceof Error ? reason.message : String(reason)));
    },
    [read],
  );

  const pick = useCallback((choice: Renderer): void => {
    const url = new URL(window.location.href);

    // The link says which renderer, so it can be passed on.
    if (choice === 'software') {
      url.searchParams.delete('renderer');
    } else {
      url.searchParams.set('renderer', choice);
    }
    window.history.replaceState(null, '', url);
    setRenderer(choice);
  }, []);

  const onDrop = useCallback(
    (files: File[]): void => {
      const file = files[0];

      if (!file) return;

      file.arrayBuffer().then((data) => open({ data }, file.name));
    },
    [open],
  );

  const {
    getInputProps,
    getRootProps,
    isDragActive,
    open: browse,
  } = useDropzone({ onDrop, noClick: true, noKeyboard: true });

  const ratio = details && details.height > 0 ? details.width / details.height : 1.5;
  const width = isFull ? `min(100vw, calc(100vh * ${ratio}))` : `min(100%, 960px, calc((100vh - 9rem) * ${ratio}))`;

  return (
    <div {...getRootProps()} className="min-h-screen text-gray-100 bg-gray-950">
      <input {...getInputProps()} />
      <div className="flex flex-col gap-4 p-4 pt-12 mx-auto max-w-7xl">
        <header className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <Link to="/" className="text-sm text-gray-400 hover:text-gray-200">
            &larr; Viewer
          </Link>
          <h1 className="text-lg font-bold">
            Next player <span className="ml-1 text-xs font-normal text-teal-300">preview</span>
          </h1>
          <div className="flex flex-wrap items-center gap-1.5 ml-auto">
            {SAMPLES.map((sample) => (
              <button
                key={sample.file}
                type="button"
                onClick={() => open({ src: sample.url }, sample.file, sample)}
                className={`px-3 py-1.5 text-sm rounded-md border ${
                  name === sample.file
                    ? 'border-teal-400 text-teal-300 bg-teal-400/10'
                    : 'border-gray-700 text-gray-300 hover:border-gray-500'
                }`}
              >
                {sample.label}
              </button>
            ))}
            <button
              type="button"
              onClick={browse}
              className="px-3 py-1.5 text-sm font-semibold text-gray-950 bg-teal-400 rounded-md hover:bg-teal-300"
            >
              Open a .lottie
            </button>
          </div>
        </header>

        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_18rem]">
          <div className="flex flex-col items-center gap-2">
            <div
              ref={frameRef}
              className={`relative flex items-center justify-center w-full bg-black ${isFull ? '' : 'rounded-lg overflow-hidden'}`}
            >
              {/* A canvas is drawn one way for as long as it lives: another renderer gets another canvas. */}
              <canvas
                key={renderer}
                ref={canvasRef}
                style={{ width, aspectRatio: `${ratio}`, touchAction: 'none' }}
                className="block outline-none select-none"
              />
              {isDragActive ? (
                <div className="absolute inset-0 flex items-center justify-center text-lg font-semibold border-2 border-teal-400 border-dashed rounded-lg bg-gray-950/80">
                  Drop it to play it
                </div>
              ) : null}
              {error ? (
                <div className="absolute inset-x-0 bottom-0 p-3 font-mono text-sm text-red-200 bg-red-950/90">
                  {error}
                </div>
              ) : null}
            </div>
            <div className="flex items-center w-full gap-3 font-mono text-xs text-gray-500">
              <span className="text-gray-300 truncate">{name}</span>
              {details ? (
                <span>
                  {details.width} &times; {details.height}
                </span>
              ) : null}
              <span>{fps} fps</span>
              <div className="flex items-center gap-1.5 ml-auto">
                <span>Renderer</span>
                {RENDERERS.map((choice) => (
                  <button
                    key={choice.id}
                    type="button"
                    aria-pressed={renderer === choice.id}
                    onClick={() => pick(choice.id)}
                    className={`px-2 py-1 rounded border ${
                      renderer === choice.id
                        ? 'border-teal-400 text-teal-300 bg-teal-400/10'
                        : 'border-gray-700 text-gray-300 hover:border-gray-500'
                    }`}
                  >
                    {choice.label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => frameRef.current?.requestFullscreen()}
                className="px-2 py-1 text-gray-300 border border-gray-700 rounded hover:border-gray-500"
              >
                Full screen
              </button>
            </div>
            {isFallback ? (
              <p className="w-full text-sm text-amber-300">
                WebGPU cannot draw in this browser, so the canvas is drawn on the CPU.
              </p>
            ) : null}
            <p className="w-full text-sm text-gray-300">{hint}</p>
          </div>

          <aside className="flex flex-col gap-4 text-sm">
            <section>
              <h2 className="mb-2 text-xs font-semibold tracking-widest text-gray-500 uppercase">Script</h2>
              {details && details.scripts.length > 0 ? (
                <div className="flex items-center gap-2">
                  <span
                    className={`w-2 h-2 rounded-full ${details.isScripted ? 'bg-teal-400' : 'bg-gray-600'}`}
                    aria-hidden="true"
                  />
                  <span className="font-mono text-xs">{details.scripts.join(', ')}</span>
                  <span className="text-xs text-gray-500">{details.isScripted ? 'running' : 'stopped'}</span>
                </div>
              ) : (
                <p className="text-xs text-gray-500">This file carries none.</p>
              )}
              {details?.scriptError ? (
                <p className="mt-1 font-mono text-xs text-red-300">{details.scriptError}</p>
              ) : null}
            </section>

            <Chips
              title="Animations"
              items={details?.animations ?? []}
              active={details?.animationId}
              onPick={(id) => {
                playerRef.current?.setAnimation(id);
                read();
              }}
            />
            <Chips
              title="Themes"
              items={details && details.themes.length > 0 ? [DEFAULT_THEME, ...details.themes] : []}
              active={theme ?? DEFAULT_THEME}
              onPick={(id) => {
                if (id === DEFAULT_THEME) {
                  playerRef.current?.resetTheme();
                  setTheme(undefined);
                } else {
                  playerRef.current?.setTheme(id);
                  setTheme(id);
                }
              }}
            />
            <Chips
              title="State machines"
              items={details?.stateMachines ?? []}
              active={machine}
              onPick={(id) => {
                if (id === machine) {
                  playerRef.current?.stopStateMachine();
                  setMachine(undefined);
                } else {
                  playerRef.current?.startStateMachine(id);
                  setMachine(id);
                }
              }}
            />

            <section className="flex flex-col min-h-0">
              <h2 className="mb-2 text-xs font-semibold tracking-widest text-gray-500 uppercase">
                What the player says
              </h2>
              <ol className="overflow-y-auto font-mono text-xs border border-gray-800 rounded-md max-h-72 bg-gray-900/60">
                {entries.length === 0 ? <li className="px-2 py-1.5 text-gray-600">Nothing yet.</li> : null}
                {entries.map((entry) => (
                  <li key={entry.id} className="flex gap-2 px-2 py-1 border-b border-gray-800/70 last:border-b-0">
                    <span
                      className={
                        entry.type === 'loadError' || entry.type === 'scriptStopped' ? 'text-red-300' : 'text-teal-300'
                      }
                    >
                      {entry.type}
                    </span>
                    <span className="text-gray-300 break-all">{entry.text}</span>
                  </li>
                ))}
              </ol>
            </section>
          </aside>
        </div>
      </div>
    </div>
  );
};
