import { type JSX, useState } from 'react';
import { DemoStage } from '../components/scripts/demo-stage';
import { scriptDemoPoster, scriptDemos, scriptDemoUrl } from '../data/script-demos';
import { useIsolation } from '../hooks/use-isolation';

const threads = window.crossOriginIsolated ? Math.min(navigator.hardwareConcurrency, 8) : 1;

const demoOfUrl = (): string => new URLSearchParams(window.location.search).get('demo') ?? '';

export const Scripts = (): JSX.Element => {
  const isSettled = useIsolation('scripts');
  const [id, setId] = useState(demoOfUrl);
  const [isMuted, setIsMuted] = useState(false);
  const [frames, setFrames] = useState(0);
  const [bytes, setBytes] = useState(0);
  const demo = scriptDemos.find((one) => one.id === id) ?? scriptDemos[0];

  const show = (next: string): void => {
    window.history.replaceState({}, '', `${window.location.pathname}?demo=${next}`);
    setId(next);
  };

  const facts = [
    { name: 'Frames a second', value: frames || '–' },
    { name: threads === 1 ? 'Thread' : 'Threads', value: threads },
    { name: 'The whole .lottie', value: bytes ? `${Math.round(bytes / 1000)} KB` : '–' },
  ];

  return (
    <div className="min-h-screen text-gray-300 bg-gray-950">
      <main className="max-w-6xl px-4 pt-16 pb-12 mx-auto sm:px-6">
        {/* A link that loads the page anew: only this one is isolated. */}
        <a href={import.meta.env.BASE_URL} className="text-sm text-[#00deb5] hover:underline">
          &larr; Back to Viewer
        </a>
        <h1 className="mt-6 mb-6 text-3xl text-white sm:text-4xl">dotLottie scripting</h1>

        {isSettled ? (
          <DemoStage
            isMuted={isMuted}
            name={demo.name}
            onFrames={setFrames}
            onSize={setBytes}
            src={scriptDemoUrl(demo.id)}
          />
        ) : (
          <div className="bg-black aspect-video rounded-2xl ring-1 ring-white/10" />
        )}

        <div className="flex flex-wrap items-center justify-between mt-4 gap-x-8 gap-y-3">
          <dl className="flex flex-wrap gap-x-8 gap-y-2">
            {facts.map(({ name, value }) => (
              <div key={name} className="flex items-baseline gap-2">
                <dd className="text-xl font-bold text-white tabular-nums">{value}</dd>
                <dt className="text-sm text-gray-400">{name}</dt>
              </div>
            ))}
          </dl>
          <button
            type="button"
            aria-pressed={isMuted}
            className="px-4 py-2 text-sm font-bold text-white rounded-lg bg-white/10 hover:bg-white/20"
            onClick={() => setIsMuted(!isMuted)}
          >
            {isMuted ? 'Sound is off' : 'Sound is on'}
          </button>
        </div>

        <section className="flex flex-wrap justify-between gap-6 mt-6">
          <div className="max-w-xl">
            <h2 className="text-xl text-white">{demo.name}</h2>
            <p className="mt-1">{demo.about}</p>
          </div>
          <dl className="grid text-sm grid-cols-[auto_1fr] gap-x-4 gap-y-1">
            {demo.controls.map(([what, does]) => (
              <div key={what} className="contents">
                <dt className="font-bold text-white">{what}</dt>
                <dd>{does}</dd>
              </div>
            ))}
          </dl>
        </section>

        <nav aria-label="Demos" className="grid gap-4 mt-8 sm:grid-cols-3">
          {scriptDemos.map((one) => (
            <button
              key={one.id}
              type="button"
              aria-current={one === demo}
              className={`overflow-hidden text-left rounded-xl bg-white/5 hover:bg-white/10 ring-2 ${
                one === demo ? 'ring-[#00deb5]' : 'ring-transparent'
              }`}
              onClick={() => show(one.id)}
            >
              <img src={scriptDemoPoster(one.id)} alt="" className="object-cover w-full aspect-video" />
              <span className="block p-4">
                <span className="block font-bold text-white">{one.name}</span>
                <span className="block mt-1 text-sm">{one.tagline}</span>
              </span>
            </button>
          ))}
        </nav>
      </main>
    </div>
  );
};
