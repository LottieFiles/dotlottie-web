import type { Config } from '@lottiefiles/dotlottie-web';
import { createRoot, createSignal } from 'solid-js';
import { expect, it, vi } from 'vitest';
import { useDotLottie } from '../src/use-dotlottie';

vi.mock('@lottiefiles/dotlottie-web', () => ({
  DotLottie: class {
    isLoaded = true;
    setSegment = vi.fn();
    resetSegment = vi.fn();
    destroy = vi.fn();
    speed = 1;
    setSpeed = vi.fn();
    addEventListener = vi.fn();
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

it('applies a speed changed while the animation is loading once it loads', () => {
  const { dispose, dotLottie, setSpeed } = createRoot((dispose) => {
    const [speed, setSpeed] = createSignal(1);
    const { dotLottie, setCanvasRef } = useDotLottie({
      get speed() {
        return speed();
      },
    });

    setCanvasRef({ addEventListener: vi.fn(), removeEventListener: vi.fn() } as unknown as HTMLCanvasElement);

    return { dispose, dotLottie, setSpeed };
  });

  try {
    const player = dotLottie();
    if (!player) throw new Error('expected a player instance');

    Object.assign(player, { isLoaded: false });
    setSpeed(2);

    Object.assign(player, { isLoaded: true });
    for (const [type, listener] of vi.mocked(player.addEventListener).mock.calls) {
      if (type === 'load') (listener as () => void)();
    }

    expect(player.setSpeed).toHaveBeenLastCalledWith(2);
  } finally {
    dispose();
  }
});
