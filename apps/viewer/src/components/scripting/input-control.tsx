import type { ManifestScriptInput, ScriptInputValue } from '@lottiefiles/dotlottie-web/webgpu';
import { type JSX, useState } from 'react';

const box = 'w-full px-3 py-2 text-sm text-white rounded-lg bg-white/10 outline-none focus:ring-2 focus:ring-[#00deb5]';

export const colorText = (value: ScriptInputValue): string =>
  typeof value === 'number' ? `#${(value >>> 0).toString(16).padStart(8, '0').toUpperCase()}` : String(value);

const numbersText = (value: ScriptInputValue): string => Array.from(value as Float32Array).join(', ');

const NumbersControl = ({ id, onSet, value }: Omit<InputControlProps, 'input'> & { id: string }): JSX.Element => {
  const [draft, setDraft] = useState<string | null>(null);

  return (
    <textarea
      id={id}
      rows={3}
      className={`${box} resize-none tabular-nums`}
      value={draft ?? numbersText(value)}
      onBlur={() => setDraft(null)}
      onChange={(event) => {
        setDraft(event.target.value);
        const numbers = event.target.value
          .split(/[\s,]+/u)
          .filter(Boolean)
          .map(Number);
        if (numbers.length > 0 && numbers.every(Number.isFinite)) onSet(Float32Array.from(numbers));
      }}
    />
  );
};

interface InputControlProps {
  input: ManifestScriptInput;
  onSet: (value: ScriptInputValue) => void;
  value: ScriptInputValue;
}

const control = (id: string, { input, onSet, value }: InputControlProps): JSX.Element | null => {
  switch (input.type) {
    case 'number':
      return (
        <input
          id={id}
          type="range"
          min={input.min ?? 0}
          max={input.max ?? 1}
          step={input.step ?? 'any'}
          className="block w-full accent-[#00deb5]"
          value={Number(value)}
          onChange={(event) => onSet(event.target.valueAsNumber)}
        />
      );

    case 'boolean':
      return (
        <input
          id={id}
          type="checkbox"
          className="block w-5 h-5 accent-[#00deb5]"
          checked={Boolean(value)}
          onChange={(event) => onSet(event.target.checked)}
        />
      );

    case 'choice':
      return (
        <select id={id} className={box} value={Number(value)} onChange={(event) => onSet(Number(event.target.value))}>
          {input.options?.map((option) => (
            <option key={option.value} value={option.value} className="text-black">
              {option.name}
            </option>
          ))}
        </select>
      );

    case 'color': {
      const color = colorText(value);

      return (
        <input
          id={id}
          type="color"
          className="block w-full h-9 bg-transparent rounded-lg cursor-pointer"
          value={color.slice(0, 7).toLowerCase()}
          onChange={(event) => onSet(`${event.target.value.toUpperCase()}${color.slice(7)}`)}
        />
      );
    }

    case 'text':
      return (
        <input
          id={id}
          type="text"
          className={box}
          maxLength={input.maxLength}
          value={String(value)}
          onChange={(event) => onSet(event.target.value)}
        />
      );

    case 'numbers':
      return <NumbersControl id={id} onSet={onSet} value={value} />;

    default:
      return null;
  }
};

export const InputControl = (props: InputControlProps): JSX.Element | null => {
  const { input, value } = props;
  const id = `input-${input.id}`;
  const made = control(id, props);
  if (!made) return null;

  return (
    <div>
      <label htmlFor={id} className="flex justify-between mb-1 text-sm text-gray-400">
        {input.name ?? input.id}
        {input.type === 'number' && <span className="text-white tabular-nums">{Number(Number(value).toFixed(2))}</span>}
      </label>
      {made}
    </div>
  );
};
