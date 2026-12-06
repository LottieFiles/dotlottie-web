import type { Config } from '@lottiefiles/dotlottie-web';
import { createRoot, createSignal } from 'solid-js';
import { expect, it, vi } from 'vitest';
import { useDotLottie } from '../src/use-dotlottie';

vi.mock('@lottiefiles/dotlottie-web', () => ({
  DotLottie: class extends EventTarget {
    isLoaded = false;
    isReady = false;
    backgroundColor = '';
    setBackgroundColor = vi.fn((color: string) => {
      this.backgroundColor = color;
    });
    setLayout = vi.fn();
    setSegment = vi.fn();
    setMarker = vi.fn();
    resetSegment = vi.fn();
    destroy = vi.fn();
    speed = 1;
    setSpeed = vi.fn();
    mode = 'forward';
    setMode = vi.fn();
    loop = false;
    setLoop = vi.fn();
    loopCount = 0;
    setLoopCount = vi.fn();
    useFrameInterpolation = true;
    setUseFrameInterpolation = vi.fn();
    activeAnimationId = '';
    loadAnimation = vi.fn();
    activeThemeId = '';
    setTheme = vi.fn();
    renderConfig: { freezeOnOffscreen?: boolean; devicePixelRatio?: number } = { freezeOnOffscreen: true };
    setThemeData = vi.fn();
    stateMachineLoad = vi.fn(() => true);
    stateMachineStart = vi.fn(() => true);
    stateMachineStop = vi.fn();
    stateMachineSetConfig = vi.fn();
    // Same contract as the player: an omitted freezeOnOffscreen keeps the current value.
    setRenderConfig(config: { freezeOnOffscreen?: boolean; devicePixelRatio?: number }): void {
      const previous = this.renderConfig.freezeOnOffscreen ?? true;

      this.renderConfig = {
        ...this.renderConfig,
        ...config,
        freezeOnOffscreen: config.freezeOnOffscreen ?? previous,
      };
    }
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
    (player as unknown as EventTarget).dispatchEvent(new Event('load'));

    expect(player.setSpeed).toHaveBeenLastCalledWith(2);
  } finally {
    dispose();
  }
});

it('clears the active marker when the marker prop is removed', () => {
  const { dispose, dotLottie, setMarker } = createRoot((dispose) => {
    const [marker, setMarker] = createSignal<Config['marker']>();
    const { dotLottie, setCanvasRef } = useDotLottie({
      get marker() {
        return marker();
      },
    });

    setCanvasRef({ addEventListener: vi.fn(), removeEventListener: vi.fn() } as unknown as HTMLCanvasElement);

    return { dispose, dotLottie, setMarker };
  });

  try {
    const player = dotLottie();
    if (!player) throw new Error('expected a player instance');

    setMarker('Marker_3');
    expect(player.setMarker).toHaveBeenLastCalledWith('Marker_3');

    setMarker(undefined);
    expect(player.setMarker).toHaveBeenLastCalledWith('');
  } finally {
    dispose();
  }
});

function mountWithLayout() {
  return createRoot((dispose) => {
    const [layout, setLayout] = createSignal<Config['layout']>();
    const { dotLottie, setCanvasRef } = useDotLottie({
      get layout() {
        return layout();
      },
    });

    setCanvasRef({ addEventListener: vi.fn(), removeEventListener: vi.fn() } as unknown as HTMLCanvasElement);

    return { dispose, dotLottie, setLayout };
  });
}

it('updates the layout after mount and restores defaults when cleared', () => {
  const { dispose, dotLottie, setLayout } = mountWithLayout();

  try {
    const player = dotLottie();
    if (!(player instanceof EventTarget)) throw new Error('expected a player instance');

    Object.assign(player, { isReady: true });
    player.dispatchEvent(new Event('ready'));
    vi.mocked(player.setLayout).mockClear();

    const layout = { fit: 'cover', align: [0, 1] } satisfies Config['layout'];
    setLayout(layout);
    expect(player.setLayout).toHaveBeenNthCalledWith(1, layout);

    setLayout(undefined);
    expect(player.setLayout).toHaveBeenNthCalledWith(2, {});
  } finally {
    dispose();
  }
});

it('applies only the latest layout when the player becomes ready', () => {
  const { dispose, dotLottie, setLayout } = mountWithLayout();

  try {
    const player = dotLottie();
    if (!(player instanceof EventTarget)) throw new Error('expected a player instance');

    const layout = { fit: 'cover', align: [1, 0] } satisfies Config['layout'];
    setLayout({ fit: 'contain' });
    setLayout(layout);
    expect(player.setLayout).not.toHaveBeenCalled();

    Object.assign(player, { isReady: true });
    player.dispatchEvent(new Event('ready'));

    expect(player.setLayout).toHaveBeenCalledExactlyOnceWith(layout);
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

it('restores freezeOnOffscreen when a later renderConfig omits it', () => {
  const [renderConfig, setRenderConfig] = createSignal<Config['renderConfig']>({ freezeOnOffscreen: false });
  const { dispose, dotLottie } = createRoot((dispose) => {
    const player = useDotLottie({
      get renderConfig() {
        return renderConfig();
      },
    });

    player.setCanvasRef({ addEventListener: vi.fn(), removeEventListener: vi.fn() } as unknown as HTMLCanvasElement);

    return { dispose, dotLottie: player.dotLottie };
  });

  try {
    const player = dotLottie();

    if (!player) throw new Error('expected a player instance');

    expect(player.renderConfig.freezeOnOffscreen).toBe(false);

    setRenderConfig({ devicePixelRatio: 0.5 });

    expect(player.renderConfig.freezeOnOffscreen).toBe(true);
    expect(player.renderConfig.devicePixelRatio).toBe(0.5);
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

it('applies a stateMachineId changed while the animation is loading once it loads', () => {
  const [stateMachineId, setStateMachineId] = createSignal<string | undefined>();
  const { dispose, dotLottie } = createRoot((dispose) => {
    const player = useDotLottie({
      get stateMachineId() {
        return stateMachineId();
      },
    });

    player.setCanvasRef(new EventTarget() as HTMLCanvasElement);
    return { dispose, dotLottie: player.dotLottie };
  });

  try {
    const player = dotLottie();
    if (!player) throw new Error('expected a player instance');

    setStateMachineId('superseded');
    setStateMachineId('StateMachine1');
    expect(player.stateMachineLoad).not.toHaveBeenCalled();

    Object.assign(player, { isLoaded: true });
    (player as unknown as EventTarget).dispatchEvent(new Event('load'));

    expect(player.stateMachineLoad).toHaveBeenCalledExactlyOnceWith('StateMachine1');
    expect(player.stateMachineStart).toHaveBeenCalledOnce();
  } finally {
    dispose();
  }
});

it('leaves the initial stateMachineId to the player on load', () => {
  const { dispose, dotLottie } = createRoot((dispose) => {
    const player = useDotLottie({ stateMachineId: 'StateMachine1' });

    player.setCanvasRef(new EventTarget() as HTMLCanvasElement);
    return { dispose, dotLottie: player.dotLottie };
  });

  try {
    const player = dotLottie();
    if (!player) throw new Error('expected a player instance');

    Object.assign(player, { isLoaded: true });
    (player as unknown as EventTarget).dispatchEvent(new Event('load'));

    expect(player.stateMachineLoad).not.toHaveBeenCalled();
    expect(player.stateMachineStop).not.toHaveBeenCalled();
  } finally {
    dispose();
  }
});

it('clears backgroundColor when the prop is removed', () => {
  const { dispose, dotLottie, setBackgroundColor } = createRoot((dispose) => {
    const [backgroundColor, setBackgroundColor] = createSignal<Config['backgroundColor']>();
    const { dotLottie, setCanvasRef } = useDotLottie({
      get backgroundColor() {
        return backgroundColor();
      },
    });

    setCanvasRef({ addEventListener: vi.fn(), removeEventListener: vi.fn() } as unknown as HTMLCanvasElement);

    return { dispose, dotLottie, setBackgroundColor };
  });

  try {
    const player = dotLottie();
    if (!player) throw new Error('expected a player instance');

    Object.assign(player, { isLoaded: true });

    setBackgroundColor('#ff0000');
    expect(player.setBackgroundColor).toHaveBeenLastCalledWith('#ff0000');

    setBackgroundColor(undefined);
    expect(player.setBackgroundColor).toHaveBeenLastCalledWith('');
  } finally {
    dispose();
  }
});

it('applies reactive playback, segment, themeId, and animationId changes made before load', () => {
  const {
    dispose,
    dotLottie,
    setMode,
    setLoop,
    setLoopCount,
    setUseFrameInterpolation,
    setSegment,
    setThemeId,
    setAnimationId,
  } = createRoot((dispose) => {
    const [mode, setMode] = createSignal<Config['mode']>('forward');
    const [loop, setLoop] = createSignal(false);
    const [loopCount, setLoopCount] = createSignal(0);
    const [useFrameInterpolation, setUseFrameInterpolation] = createSignal(true);
    const [segment, setSegment] = createSignal<Config['segment']>();
    const [themeId, setThemeId] = createSignal<string | undefined>();
    const [animationId, setAnimationId] = createSignal<string | undefined>();

    const { dotLottie, setCanvasRef } = useDotLottie({
      get mode() {
        return mode();
      },
      get loop() {
        return loop();
      },
      get loopCount() {
        return loopCount();
      },
      get useFrameInterpolation() {
        return useFrameInterpolation();
      },
      get segment() {
        return segment();
      },
      get themeId() {
        return themeId();
      },
      get animationId() {
        return animationId();
      },
    });

    setCanvasRef({ addEventListener: vi.fn(), removeEventListener: vi.fn() } as unknown as HTMLCanvasElement);

    return {
      dispose,
      dotLottie,
      setMode,
      setLoop,
      setLoopCount,
      setUseFrameInterpolation,
      setSegment,
      setThemeId,
      setAnimationId,
    };
  });

  try {
    const player = dotLottie();
    if (!player) throw new Error('expected a player instance');

    Object.assign(player, { isLoaded: false });
    setMode('reverse');
    setLoop(true);
    setLoopCount(3);
    setUseFrameInterpolation(false);
    setSegment([10, 40]);
    setThemeId('dark');
    setAnimationId('anim-2');

    expect(player.setMode).not.toHaveBeenCalled();
    expect(player.setLoop).not.toHaveBeenCalled();
    expect(player.setLoopCount).not.toHaveBeenCalled();
    expect(player.setUseFrameInterpolation).not.toHaveBeenCalled();
    expect(player.setSegment).not.toHaveBeenCalled();
    expect(player.setTheme).not.toHaveBeenCalled();
    expect(player.loadAnimation).not.toHaveBeenCalled();

    Object.assign(player, { isLoaded: true });
    (player as unknown as EventTarget).dispatchEvent(new Event('load'));

    expect(player.setMode).toHaveBeenLastCalledWith('reverse');
    expect(player.setLoop).toHaveBeenLastCalledWith(true);
    expect(player.setLoopCount).toHaveBeenLastCalledWith(3);
    expect(player.setUseFrameInterpolation).toHaveBeenLastCalledWith(false);
    expect(player.setSegment).toHaveBeenLastCalledWith(10, 40);
    expect(player.setTheme).toHaveBeenLastCalledWith('dark');
    expect(player.loadAnimation).toHaveBeenLastCalledWith('anim-2');
  } finally {
    dispose();
  }
});
