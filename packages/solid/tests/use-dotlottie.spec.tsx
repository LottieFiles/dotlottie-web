import type { Config } from '@lottiefiles/dotlottie-web';
import { createRoot, createSignal } from 'solid-js';
import { expect, it, vi } from 'vitest';
import { useDotLottie } from '../src/use-dotlottie';

vi.mock('@lottiefiles/dotlottie-web', () => ({
  DotLottie: class extends EventTarget {
    isLoaded = false;
    setSegment = vi.fn();
    resetSegment = vi.fn();
    destroy = vi.fn();
    setThemeData = vi.fn();
    stateMachineStop = vi.fn();
    stateMachineSetConfig = vi.fn();
  },
}));

it('resets the segment when the segment prop is cleared', () => {
  const { dispose, dotLottie, setSegment } = createRoot((dispose) => {
    const [segment, setSegment] = createSignal<Config['segment']>();
    const { dotLottie, setCanvasRef } = useDotLottie({
      get segment() {
        return segment();
      },
    });

    setCanvasRef({ addEventListener: vi.fn(), removeEventListener: vi.fn() } as unknown as HTMLCanvasElement);

    return { dispose, dotLottie, setSegment };
  });

  try {
    const player = dotLottie();
    if (!player) throw new Error('expected a player instance');

    Object.assign(player, { isLoaded: true });
    const resetSegment = vi.mocked(player.resetSegment);
    resetSegment.mockClear();

    setSegment([0, 10]);
    expect(player.setSegment).toHaveBeenCalledWith(0, 10);
    expect(resetSegment).not.toHaveBeenCalled();

    setSegment(undefined);
    expect(resetSegment).toHaveBeenCalledTimes(1);
  } finally {
    dispose();
  }
});

it('applies the current custom theme on initial load and after a reload', () => {
  const initialTheme = '{"rules":[]}';
  const updatedTheme = '{"rules":[{"id":"color","type":"Color","value":[1,0,0]}]}';
  const [themeData, setThemeData] = createSignal(initialTheme);
  const { dispose, dotLottie } = createRoot((dispose) => {
    const player = useDotLottie({
      get themeData() {
        return themeData();
      },
    });

    player.setCanvasRef(new EventTarget() as HTMLCanvasElement);
    return { dispose, dotLottie: player.dotLottie };
  });

  try {
    const player = dotLottie();
    if (!player) throw new Error('expected a player instance');

    const loadEvents = player as unknown as EventTarget;
    expect(player.setThemeData).not.toHaveBeenCalled();
    Object.assign(player, { isLoaded: true });
    loadEvents.dispatchEvent(new Event('load'));
    expect.soft(player.setThemeData).toHaveBeenLastCalledWith(initialTheme);

    setThemeData(updatedTheme);
    expect(player.setThemeData).toHaveBeenLastCalledWith(updatedTheme);

    vi.mocked(player.setThemeData).mockClear();
    loadEvents.dispatchEvent(new Event('load'));
    expect(player.setThemeData).toHaveBeenCalledExactlyOnceWith(updatedTheme);
  } finally {
    dispose();
  }
});

it('preserves the selected theme when custom theme data is also supplied', () => {
  const { dispose, dotLottie } = createRoot((dispose) => {
    const player = useDotLottie({
      themeId: 'selected-theme',
      themeData: '{"rules":[]}',
    });

    player.setCanvasRef(new EventTarget() as HTMLCanvasElement);
    return { dispose, dotLottie: player.dotLottie };
  });

  try {
    const player = dotLottie();
    if (!player) throw new Error('expected a player instance');

    Object.assign(player, { isLoaded: true });
    (player as unknown as EventTarget).dispatchEvent(new Event('load'));

    expect(player.setThemeData).not.toHaveBeenCalled();
  } finally {
    dispose();
  }
});
