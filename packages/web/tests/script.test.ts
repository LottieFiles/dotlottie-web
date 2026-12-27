import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';

import type { Config } from '../src';
import { DotLottie, DotLottieWorker } from '../src';

import { addWasmCSPPolicy, createCanvas, sleep } from './test-utils';

const file = (name: string): string => new URL(`./fixtures/scripts/${name}.lottie`, import.meta.url).href;
const wasmUrl = new URL('../src/core/dotlottie-player.wasm', import.meta.url).href;

DotLottie.setWasmUrl(wasmUrl);
DotLottieWorker.setWasmUrl(wasmUrl);

let cleanupWasmCSPPolicy: () => void;

beforeAll(() => {
  cleanupWasmCSPPolicy = addWasmCSPPolicy();
});

afterAll(() => {
  cleanupWasmCSPPolicy();
});

const NOTHING = 'nothing';

function colorAt(canvas: HTMLCanvasElement, x: number, y: number): string {
  const copy = document.createElement('canvas');
  copy.width = 100;
  copy.height = 100;
  const context = copy.getContext('2d') as CanvasRenderingContext2D;

  context.drawImage(canvas, 0, 0, 100, 100);
  const [r, g, b, a] = context.getImageData(x, y, 1, 1).data;
  const names = [r && 'red', g && 'green', b && 'blue'].filter(Boolean).join('+');

  return a === 0 ? NOTHING : names || 'black';
}

async function becomes(canvas: HTMLCanvasElement, x: number, y: number, color: string): Promise<void> {
  await vi.waitFor(() => expect(colorAt(canvas, x, y)).toBe(color), { interval: 10, timeout: 2000 });
}

async function colorsAt(canvas: HTMLCanvasElement, x: number, y: number, ms = 250): Promise<string[]> {
  const colors = new Set<string>();

  for (const end = performance.now() + ms; performance.now() < end; ) {
    await new Promise(requestAnimationFrame);
    colors.add(colorAt(canvas, x, y));
  }

  return [...colors].sort();
}

async function isTurning(canvas: HTMLCanvasElement): Promise<boolean> {
  const colors = new Set<string>();

  for (const end = performance.now() + 2000; performance.now() < end; ) {
    await new Promise(requestAnimationFrame);
    colors.add(colorAt(canvas, 10, 10));
    if (colors.has('blue') && colors.has('red')) return true;
  }

  return false;
}

describe.each([
  { Player: DotLottie, name: 'DotLottie' },
  { Player: DotLottieWorker, name: 'DotLottieWorker' },
])('scripts in $name', ({ Player }) => {
  const isWorker = Player === DotLottieWorker;
  let canvas: HTMLCanvasElement;
  let player: DotLottie | DotLottieWorker;

  const events = { complete: vi.fn(), load: vi.fn(), loadError: vi.fn(), renderError: vi.fn(), scriptError: vi.fn() };

  const load = async (name: string, config: Omit<Config, 'canvas' | 'src'> = {}): Promise<void> => {
    player = new Player({ canvas, src: file(name), ...config });
    for (const [type, listener] of Object.entries(events)) {
      player.addEventListener(type as keyof typeof events, listener);
    }
    await vi.waitFor(() => expect(events.load).toHaveBeenCalled(), { timeout: 5000 });
  };

  beforeEach(() => {
    canvas = createCanvas();
    for (const listener of Object.values(events)) listener.mockReset();
  });

  afterEach(async () => {
    await player.destroy();
    canvas.remove();
  });

  test('runs one without any animation', async () => {
    await load('alone');

    expect(player.isScriptRunning).toBe(true);
    expect(player.isLoaded).toBe(true);
    expect(player.isPlaying).toBe(false);
    expect(await isTurning(canvas)).toBe(true);
    await becomes(canvas, 80, 80, NOTHING);
    expect(events.loadError).not.toHaveBeenCalled();
    expect(events.scriptError).not.toHaveBeenCalled();
  });

  test('draws one in its place from the first frame on, also as a frozen canvas is resized', async () => {
    const seen: string[] = [];

    player = new Player({ canvas, src: file('hears'), renderConfig: { freezeOnOffscreen: false } });
    player.addEventListener('load', () => seen.push(colorAt(canvas, 95, 95)));
    await vi.waitFor(() => expect(seen).toHaveLength(1), { timeout: 5000 });
    if (!isWorker) expect(seen).toEqual(['black']);
    await becomes(canvas, 95, 95, 'black');

    await player.freeze();
    await sleep(50);
    canvas.style.width = '320px';
    canvas.style.height = '320px';
    await player.resize();
    await sleep(50);
    expect(player.isFrozen).toBe(true);
    expect(colorAt(canvas, 95, 95)).toBe('black');
  });

  test('play, pause, stop and resize do not end one without an animation', async () => {
    await load('alone');

    for (const act of ['play', 'pause', 'stop', 'resize'] as const) {
      if (act === 'resize') {
        canvas.style.width = '120px';
        canvas.style.height = '120px';
      }
      await player[act]();
      expect(await isTurning(canvas), act).toBe(true);
    }
    if (!isWorker) expect(canvas.width).toBe(120 * window.devicePixelRatio);
  });

  test('runs one over an animation, also after that ends, is paused or was never played', async () => {
    await load('over', { autoplay: true });
    await vi.waitFor(() => expect(events.complete).toHaveBeenCalled(), { timeout: 3000 });

    expect(await isTurning(canvas)).toBe(true);
    await becomes(canvas, 80, 80, 'green');

    await player.play();
    await player.pause();
    expect(player.isPaused).toBe(true);
    expect(await isTurning(canvas)).toBe(true);

    await player.load({ src: file('over') });
    await vi.waitFor(() => expect(events.load).toHaveBeenCalledTimes(2));
    expect(player.isPlaying).toBe(false);
    expect(await isTurning(canvas)).toBe(true);
  });

  test('runs one beside a state machine, and after that stops', async () => {
    await load('over');
    const machine = {
      initial: 'only',
      inputs: [],
      interactions: [],
      states: [{ animation: '', name: 'only', transitions: [], type: 'PlaybackState' }],
    };

    expect(await player.stateMachineLoadData(JSON.stringify(machine))).toBe(true);
    expect(await player.stateMachineStart()).toBe(true);
    expect(await isTurning(canvas)).toBe(true);
    expect(await player.stateMachineStop()).toBe(true);
    expect(await isTurning(canvas)).toBe(true);
  });

  test('tells of one that fails, and the animation plays on', async () => {
    await load('fails', { autoplay: true, loop: true });
    await vi.waitFor(() => expect(events.scriptError).toHaveBeenCalled());
    await sleep(100);

    expect(events.scriptError).toHaveBeenCalledTimes(1);
    expect(events.scriptError.mock.calls[0]?.[0].error.message).toMatch(/script failed/u);
    expect(events.scriptError.mock.calls[0]?.[0].code).toBe('InvalidScript');
    expect(events.renderError).not.toHaveBeenCalled();
    expect(player.isScriptRunning).toBe(false);
    expect(player.isPlaying).toBe(true);
    expect(await colorsAt(canvas, 10, 10)).toEqual([NOTHING]);
    await becomes(canvas, 75, 80, 'green');
  });

  test('clears one that fails without an animation, and draws no more', async () => {
    await load('alone');
    await player.loadScript('fails');
    await vi.waitFor(() => expect(events.scriptError).toHaveBeenCalledTimes(1));
    await becomes(canvas, 10, 10, NOTHING);
    expect(player.isLoaded).toBe(false);

    const onRender = vi.fn();

    player.addEventListener('render', onRender);
    await sleep(100);
    expect(onRender).not.toHaveBeenCalled();
  });

  test('goes on as another animation of the file is loaded', async () => {
    await load('over');
    await player.loadAnimation('again');
    await vi.waitFor(() => expect(player.activeAnimationId).toBe('again'));

    expect(player.isScriptRunning).toBe(true);
    expect(await isTurning(canvas)).toBe(true);
  });

  test('tells of one that cannot be started, and still loads the file', async () => {
    await load('broken');
    await vi.waitFor(() => expect(events.scriptError).toHaveBeenCalledTimes(1));

    expect(events.loadError).not.toHaveBeenCalled();
    expect(player.isScriptRunning).toBe(false);
    expect(player.activeAnimationId).toBe('slides');
    expect(events.load.mock.invocationCallOrder[0]).toBeLessThan(
      events.scriptError.mock.invocationCallOrder[0] as number,
    );
  });

  test('starts none if told so, until loadScript', async () => {
    await load('alone', { autoplayScripts: false });
    expect(player.isScriptRunning).toBe(false);
    expect(player.manifest?.scripts?.map(({ id }) => id)).toEqual(['turns', 'hears', 'fails', 'broken']);
    expect(player.manifest?.initial?.script).toBe('turns');
    expect(await colorsAt(canvas, 10, 10, 60)).toEqual([NOTHING]);

    expect(await player.loadScript('turns')).toBe(true);
    expect(player.isScriptRunning).toBe(true);
    expect(await isTurning(canvas)).toBe(true);

    expect(await player.loadScript('missing')).toBe(false);
    expect(player.isScriptRunning).toBe(false);
    await vi.waitFor(() => expect(events.scriptError).toHaveBeenCalledTimes(1));
    events.scriptError.mockClear();
    expect(await player.loadScript('turns')).toBe(true);

    await player.unloadScript();
    expect(player.isScriptRunning).toBe(false);
    await sleep(50);
    expect(await colorsAt(canvas, 10, 10, 60)).toEqual([NOTHING]);
    expect(events.scriptError).not.toHaveBeenCalled();

    expect(await player.loadScript('missing')).toBe(false);
    await vi.waitFor(() => expect(events.scriptError).toHaveBeenCalledTimes(1));
    expect(events.scriptError.mock.calls[0]?.[0].error.message).toMatch(/no script/u);
    expect(events.scriptError.mock.calls[0]?.[0].code).toBe('ScriptNotFound');
  });

  test('stops one that takes longer than scriptLimit, which holds for one load', async () => {
    await load('alone', { scriptLimit: 0.5 });
    await vi.waitFor(() => expect(events.scriptError).toHaveBeenCalledTimes(1));
    expect(events.scriptError.mock.calls[0]?.[0].code).toBe('ScriptTimeout');
    expect(events.scriptError.mock.calls[0]?.[0].error.message).toMatch(/too long/u);
    expect(player.isScriptRunning).toBe(false);

    for (const config of [{}, { scriptLimit: 0 }, { scriptLimit: Number.POSITIVE_INFINITY }]) {
      events.load.mockClear();
      await player.load({ ...config, src: file('alone') });
      await vi.waitFor(() => expect(events.load).toHaveBeenCalled());
      expect(await isTurning(canvas)).toBe(true);
    }
    expect(events.scriptError).toHaveBeenCalledTimes(1);
  });

  test('ends one as other content is loaded', async () => {
    await load('alone');
    await player.load({ src: file('none') });
    await vi.waitFor(() => expect(events.load).toHaveBeenCalledTimes(2));

    expect(player.isScriptRunning).toBe(false);
    expect(await colorsAt(canvas, 10, 10, 60)).toEqual([NOTHING]);
    await becomes(canvas, 60, 80, 'green');
    expect(canvas.hasAttribute('tabindex')).toBe(false);
  });

  test('runs one of a file without the state machine that ran before', async () => {
    const withMachine = new URL('../../../fixtures/sm/toggle.lottie', import.meta.url).href;

    player = new Player({ autoplay: true, canvas, src: withMachine, stateMachineId: 'toggle' });
    player.addEventListener('load', events.load);
    await vi.waitFor(async () => expect(await player.stateMachineGetStatus()).toBe('Running'), { timeout: 5000 });

    await player.load({ src: file('alone') });
    await vi.waitFor(() => expect(events.load).toHaveBeenCalledTimes(2));
    expect(await isTurning(canvas)).toBe(true);
  });

  test('hears nothing after a load that failed, until it goes on', async () => {
    await load('hears', { captureInput: true });
    await vi.waitFor(() => expect(canvas.style.touchAction).toBe('none'));

    await player.load({ captureInput: true, src: 'http://127.0.0.1:1/missing.lottie' });
    await vi.waitFor(() => expect(events.loadError).toHaveBeenCalled());
    await sleep(50);
    expect(canvas.style.touchAction).toBe('');

    await player.play();
    expect(canvas.style.touchAction).toBe('none');
    canvas.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyA', key: 'a' }));
    await vi.waitFor(() => expect(colorAt(canvas, 5, 95)).not.toBe('black'));
  });

  test('goes on by play() after it was frozen', async () => {
    await load('alone');
    await player.freeze();
    await player.play();
    expect(player.isFrozen).toBe(false);
    expect(await isTurning(canvas)).toBe(true);
  });

  test.skipIf(isWorker)('goes on if a listener of its inputs throws', async () => {
    const microtask = vi.spyOn(globalThis, 'queueMicrotask').mockImplementation((callback) => {
      Promise.resolve()
        .then(callback)
        .catch(() => {});
    });

    try {
      await load('shares');
      const heard = vi.fn(() => {
        throw new Error('on purpose');
      });

      player.addEventListener('scriptInputChange', heard);
      await player.fireScriptTrigger('go');
      await vi.waitFor(() => expect(heard).toHaveBeenCalledTimes(5));
      await player.setScriptColor('sky', '#00F');
      await becomes(canvas, 50, 50, 'blue');
    } finally {
      microtask.mockRestore();
    }
  });

  test('stands still while it is frozen or off screen', async () => {
    await load('alone');
    await player.freeze();
    await sleep(50);
    expect(player.isFrozen).toBe(true);
    expect(await colorsAt(canvas, 10, 10)).toHaveLength(1);
    await player.unfreeze();
    expect(await isTurning(canvas)).toBe(true);

    canvas.style.top = '-1000px';
    await vi.waitFor(() => expect(player.isFrozen).toBe(true));
    await sleep(50);
    expect(await colorsAt(canvas, 10, 10)).toHaveLength(1);
    canvas.style.top = '0';
    await vi.waitFor(() => expect(player.isFrozen).toBe(false));
    expect(await isTurning(canvas)).toBe(true);
  });

  test('hears the mouse, the wheel and the keyboard', async () => {
    await load('hears');
    const isStage = async (color: string): Promise<void> => becomes(canvas, 5, 95, color);

    await isStage('black');

    await userEvent.hover(canvas, { position: { x: 60, y: 140 } });
    await becomes(canvas, 30, 70, 'red+green+blue');

    await Promise.all([userEvent.click(canvas, { delay: 300, position: { x: 100, y: 40 } }), isStage('red')]);
    await isStage('black');
    await becomes(canvas, 50, 20, 'red+green+blue');
    expect(document.activeElement).toBe(canvas);

    await userEvent.keyboard('{a>}');
    await isStage('green');
    await userEvent.keyboard('{/a}');
    await isStage('black');

    await userEvent.keyboard('{a>}');
    await isStage('green');
    canvas.blur();
    await isStage('black');
    await userEvent.keyboard('{/a}');

    canvas.focus();
    await userEvent.keyboard('{a>}');
    await isStage('green');
    await player.freeze();
    await userEvent.keyboard('{/a}');
    await player.unfreeze();
    await isStage('black');

    canvas.dispatchEvent(new WheelEvent('wheel', { deltaY: 10 }));
    await isStage('blue');
  });

  test('leaves the canvas as it was', async () => {
    const isHandled = (event: Event): boolean => !canvas.dispatchEvent(event);
    const wheel = (): Event => new WheelEvent('wheel', { cancelable: true, deltaY: 1 });
    const arrow = (): Event => new KeyboardEvent('keydown', { cancelable: true, code: 'ArrowDown', key: 'ArrowDown' });

    await load('hears');
    expect(canvas.getAttribute('tabindex')).toBe('-1');
    expect(canvas.style.touchAction).toBe('');
    expect(isHandled(wheel())).toBe(false);
    expect(isHandled(arrow())).toBe(false);
    expect(isHandled(new PointerEvent('pointerdown', { buttons: 1, pointerId: 99 }))).toBe(false);

    canvas.style.touchAction = 'pan-y';
    await player.load({ captureInput: true, src: file('hears') });
    await vi.waitFor(() => expect(canvas.style.touchAction).toBe('none'));
    expect(isHandled(wheel())).toBe(true);
    expect(isHandled(arrow())).toBe(true);
    expect(isHandled(new KeyboardEvent('keydown', { cancelable: true, code: 'Tab', key: 'Tab' }))).toBe(false);

    await player.unloadScript();
    expect(canvas.style.touchAction).toBe('pan-y');
    expect(canvas.hasAttribute('tabindex')).toBe(false);
    expect(isHandled(wheel())).toBe(false);

    canvas.tabIndex = 0;
    await player.loadScript('hears');
    expect(canvas.getAttribute('tabindex')).toBe('0');
    await player.unloadScript();
    expect(canvas.getAttribute('tabindex')).toBe('0');

    canvas.removeAttribute('tabindex');
    await player.loadScript('hears');
    expect(canvas.style.touchAction).toBe('none');
    expect(isHandled(wheel())).toBe(true);
    await player.destroy();
    expect(canvas.style.touchAction).toBe('pan-y');
    expect(canvas.hasAttribute('tabindex')).toBe(false);
    expect(isHandled(wheel())).toBe(false);
  });

  test('tells a script nothing that was meant for the one before', async () => {
    const press = (): boolean => canvas.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyA', key: 'a' }));

    await load('hears');
    press();
    const loading = player.load({ src: file('hears') });
    press();
    await loading;
    press();
    await vi.waitFor(() => expect(events.load).toHaveBeenCalledTimes(2));
    await becomes(canvas, 5, 95, 'black');
    expect(await colorsAt(canvas, 5, 95)).toEqual(['black']);

    press();
    await player.loadScript('hears');
    await becomes(canvas, 5, 95, 'black');
    expect(await colorsAt(canvas, 5, 95)).toEqual(['black']);
  });

  test('has inputs, which the manifest lists', async () => {
    await load('shares');

    const inputs = player.manifest?.scripts?.[0]?.inputs;

    expect(inputs?.map(({ id, type }) => [id, type])).toEqual([
      ['size', 'number'],
      ['on', 'boolean'],
      ['sky', 'color'],
      ['level', 'choice'],
      ['name', 'text'],
      ['path', 'numbers'],
      ['go', 'trigger'],
      ['first', 'number'],
      ['done', 'trigger'],
    ]);
    expect(inputs?.[0]).toMatchObject({ max: 50, min: 0, name: 'Size', step: 5, unit: 'px', value: 10 });
    expect(inputs?.[2]).toMatchObject({ value: '#FF0000FF' });
    expect(inputs?.[7]?.readonly).toBe(true);
    await becomes(canvas, 50, 50, 'red');
    expect(await player.scriptInput('size')).toBe(10);
    expect(await player.scriptInput('sky')).toBe(0xff0000ff);
    expect(await player.scriptInput('missing')).toBeUndefined();
  });

  test('sets inputs, and tells of those that the script sets', async () => {
    await load('shares');
    const changes: Array<[string, unknown]> = [];

    player.addEventListener('scriptInputChange', ({ id, value }) => {
      changes.push([id, value instanceof Float32Array ? [...value] : value]);
    });

    expect(await player.setScriptColor('sky', '#00F')).toBe(true);
    await becomes(canvas, 50, 50, 'blue');
    expect(await player.setScriptColor('sky', 0x00ff00ff)).toBe(true);
    await becomes(canvas, 50, 50, 'green');

    expect(await player.setScriptNumber('size', 30)).toBe(true);
    expect(await player.setScriptBoolean('on', false)).toBe(true);
    expect(await player.setScriptChoice('level', 4)).toBe(true);
    expect(await player.setScriptText('name', 'Zoë')).toBe(true);
    expect(await player.setScriptNumbers('path', [1.5, 3])).toBe(true);
    await sleep(100);
    expect(changes.filter(([id]) => id !== 'first')).toEqual([]);

    changes.length = 0;
    expect(await player.fireScriptTrigger('go')).toBe(true);
    await vi.waitFor(() => expect(changes).toHaveLength(5));
    expect(changes.sort(([a], [b]) => a.localeCompare(b))).toEqual([
      ['done', 2],
      ['name', 'Zoë!'],
      ['on', true],
      ['path', [3, 6]],
      ['size', 34],
    ]);
    expect(await player.scriptInput('name')).toBe('Zoë!');
    expect(await player.scriptInput('path')).toEqual(new Float32Array([3, 6]));

    expect(await player.setScriptNumber('missing', 1)).toBe(false);
    expect(await player.setScriptNumber('name', 1)).toBe(false);
    expect(await player.setScriptNumber('first', 1)).toBe(false);
    expect(await player.setScriptNumber('size', NaN)).toBe(false);
    expect(await player.setScriptColor('sky', 'blue')).toBe(false);
    expect(await player.setScriptChoice('level', -1)).toBe(false);

    await player.destroy();
    expect(await player.setScriptNumber('size', 1)).toBe(false);
  });

  test('hands a script what was set before it started', async () => {
    const data = await (await fetch(file('shares'))).arrayBuffer();

    for (const config of [{ data }, { src: file('shares') }]) {
      player = new Player({ canvas, ...config });
      const first = new Promise((done) => {
        player.addEventListener('scriptInputChange', ({ id, value }) => {
          if (id === 'first') done(value);
        });
      });

      expect(await Promise.all([player.setScriptNumber('size', 42), player.setScriptColor('sky', '#0000ff')])).toEqual([
        true,
        true,
      ]);
      expect(await first).toBe(42);
      await becomes(canvas, 50, 50, 'blue');
      await player.destroy();
      await sleep(20);
      canvas.remove();
      canvas = createCanvas();
    }
  });

  test.skipIf(!isWorker)('hands what is set to the script of the player that takes over the canvas', async () => {
    await load('shares');

    const second = new Player({ canvas, src: file('shares') });
    const first = new Promise((done) => {
      second.addEventListener('scriptInputChange', ({ id, value }) => {
        if (id === 'first') done(value);
      });
    });

    player = second;
    void second.setScriptNumber('size', 42);
    expect(await first).toBe(42);
  });

  test.skipIf(isWorker)('goes on, and hears, on another canvas', async () => {
    await load('hears');
    const other = createCanvas();
    other.width = 200;
    other.height = 200;

    try {
      canvas.style.top = '300px';
      await player.setCanvas(other);
      expect(canvas.hasAttribute('tabindex')).toBe(false);
      await userEvent.hover(other, { position: { x: 60, y: 140 } });
      await becomes(other, 30, 70, 'red+green+blue');
    } finally {
      await player.destroy();
      other.remove();
    }
  });
});
