import type { ManifestScriptInput, ScriptInputValue } from '@lottiefiles/dotlottie-web/webgpu';
import { type JSX, useCallback, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { colorText, InputControl } from '../components/scripting/input-control';
import { type Player, Stage } from '../components/scripting/stage';
import { examplePoster, exampleUrl, scriptingExamples } from '../data/scripting-examples';

const FIRST_LEVEL = 30;
const LEVEL_KEY = 'scripting.volume';

const keptLevel = (): number => {
  const kept = Number.parseInt(window.localStorage.getItem(LEVEL_KEY) ?? '', 10);

  return kept >= 0 && kept <= 100 ? kept : FIRST_LEVEL;
};

const setters = {
  boolean: 'setScriptBoolean',
  choice: 'setScriptChoice',
  color: 'setScriptColor',
  number: 'setScriptNumber',
  numbers: 'setScriptNumbers',
  text: 'setScriptText',
} as const;

const shown = (value: ScriptInputValue): string => {
  if (typeof value === 'string') return `'${value}'`;
  if (typeof value === 'object') return `[${Array.from(value).join(', ')}]`;

  return String(value);
};

const send = (player: Player, { id, type }: ManifestScriptInput, value: ScriptInputValue): void => {
  switch (type) {
    case 'number':
      player.setScriptNumber(id, Number(value));
      break;

    case 'boolean':
      player.setScriptBoolean(id, Boolean(value));
      break;

    case 'choice':
      player.setScriptChoice(id, Number(value));
      break;

    case 'color':
      player.setScriptColor(id, String(value));
      break;

    case 'text':
      player.setScriptText(id, String(value));
      break;

    case 'numbers':
      player.setScriptNumbers(id, value as Float32Array);
      break;

    default:
      break;
  }
};

const firstValues = (inputs: ManifestScriptInput[]): Record<string, ScriptInputValue> =>
  Object.fromEntries(
    inputs.flatMap((input) => {
      if (input.type === 'trigger') return [];

      return [[input.id, input.type === 'numbers' ? Float32Array.from(input.value) : input.value]];
    }),
  );

export const Scripting = (): JSX.Element => {
  const [params, setParams] = useSearchParams();
  const [run, setRun] = useState(0);
  const [level, setLevel] = useState(keptLevel);
  const [bytes, setBytes] = useState(0);
  const [inputs, setInputs] = useState<ManifestScriptInput[]>([]);
  const [values, setValues] = useState<Record<string, ScriptInputValue>>({});
  const [last, setLast] = useState('');
  const player = useRef<Player | null>(null);
  const example = scriptingExamples.find(({ id }) => id === params.get('example')) ?? scriptingExamples[0]!;

  const clear = (): void => {
    player.current = null;
    setInputs([]);
    setLast('');
    setRun((count) => count + 1);
  };

  const show = (id: string): void => {
    if (id === example.id) return;
    clear();
    setParams({ example: id }, { replace: true });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const onLoad = useCallback((loaded: Player, found: ManifestScriptInput[]) => {
    player.current = loaded;
    setInputs(found);
    setValues(firstValues(found));
  }, []);

  const onChange = useCallback((id: string, value: ScriptInputValue) => {
    setValues((all) => ({ ...all, [id]: value }));
    setLast(`scriptInputChange → { id: '${id}', value: ${shown(value)} }`);
  }, []);

  const onSet = (input: ManifestScriptInput, value: ScriptInputValue): void => {
    if (!player.current || input.type === 'trigger') return;
    send(player.current, input, value);
    setValues((all) => ({ ...all, [input.id]: value }));
    setLast(
      `dotLottie.${setters[input.type]}('${input.id}', ${shown(input.type === 'color' ? colorText(value) : value)})`,
    );
  };

  const turn = (to: number): void => {
    setLevel(to);
    window.localStorage.setItem(LEVEL_KEY, String(to));
  };

  return (
    <div id="scripting" className="min-h-screen text-gray-300 bg-gray-950">
      <main className="max-w-6xl px-4 pt-8 pb-12 mx-auto sm:px-6">
        <Link to="/" className="text-sm text-[#00deb5] hover:underline">
          &larr; Back to Viewer
        </Link>
        <h1 className="mt-4 text-3xl text-white sm:text-4xl">dotLottie scripting</h1>
        <p className="max-w-2xl mt-2 mb-6">
          Each example is one small .lottie file with a script and its shaders inside. Scripting is experimental and
          runs in the WebGPU player.
        </p>

        <div className="grid items-start gap-6 lg:grid-cols-[1fr_17rem]">
          <div className="min-w-0">
            <Stage
              key={`${example.id}-${run}`}
              name={example.name}
              onChange={onChange}
              onLoad={onLoad}
              onSize={setBytes}
              poster={examplePoster(example.id)}
              src={exampleUrl(example.id)}
              volume={example.hasSound ? (level / 100) ** 2 : 0}
            />
            <div className="flex flex-wrap items-center gap-3 mt-4 text-sm">
              <a
                href={exampleUrl(example.id)}
                download
                className="px-4 py-2 font-bold rounded-lg text-gray-950 bg-[#00deb5] hover:bg-[#4be9cc]"
              >
                Download .lottie{bytes > 0 && ` (${(bytes / 1000).toFixed(1)} KB)`}
              </a>
              <button
                type="button"
                className="px-4 py-2 font-bold text-white rounded-lg bg-white/10 hover:bg-white/20"
                onClick={clear}
              >
                Restart
              </button>
              {last && <code className="flex-1 min-w-0 text-xs text-gray-400 truncate">{last}</code>}
            </div>
          </div>

          <section aria-label={example.name} className="flex flex-col gap-5">
            <div>
              <h2 className="text-xl text-white">{example.name}</h2>
              <p className="mt-1 text-sm">{example.about}</p>
            </div>
            <dl className="grid text-sm grid-cols-[auto_1fr] gap-x-4 gap-y-1">
              {example.controls.map(([what, does]) => (
                <div key={what} className="contents">
                  <dt className="font-bold text-white">{what}</dt>
                  <dd>{does}</dd>
                </div>
              ))}
            </dl>
            {inputs
              .filter((input) => !input.readonly && input.id in values)
              .map((input) => (
                <InputControl
                  key={input.id}
                  input={input}
                  value={values[input.id]!}
                  onSet={(value) => onSet(input, value)}
                />
              ))}
            {example.hasSound && (
              <label className="block text-sm text-gray-400">
                Volume
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={level}
                  className="block w-full mt-1 accent-[#00deb5]"
                  onChange={(event) => turn(event.target.valueAsNumber)}
                />
              </label>
            )}
          </section>
        </div>

        <nav aria-label="Examples" className="grid grid-cols-2 gap-4 mt-8 md:grid-cols-3 lg:grid-cols-6">
          {scriptingExamples.map((one) => (
            <button
              key={one.id}
              type="button"
              aria-current={one === example}
              className={`flex flex-col overflow-hidden text-left rounded-xl bg-white/5 hover:bg-white/10 ring-2 ${
                one === example ? 'ring-[#00deb5]' : 'ring-transparent'
              }`}
              onClick={() => show(one.id)}
            >
              <img src={examplePoster(one.id)} alt="" className="object-cover w-full aspect-video" />
              <span className="block p-3">
                <span className="block font-bold text-white">{one.name}</span>
                <span className="block mt-1 text-xs">{one.tagline}</span>
              </span>
            </button>
          ))}
        </nav>
      </main>
    </div>
  );
};
