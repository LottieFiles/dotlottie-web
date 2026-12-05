import { type Config, DotLottie } from '@lottiefiles/dotlottie-web';
import type { Accessor, ComponentProps, JSX } from 'solid-js';
import { createEffect, createSignal, on, onCleanup } from 'solid-js';

interface DotLottieComponentProps {
  setCanvasRef: (el: HTMLCanvasElement) => void;
  setContainerRef: (el: HTMLDivElement) => void;
}

function DotLottieComponent({
  children,
  class: className,
  setCanvasRef,
  setContainerRef,
  style,
  ...rest
}: DotLottieComponentProps & ComponentProps<'canvas'>): JSX.Element {
  const containerStyle = {
    width: '100%',
    height: '100%',
    ...(style as JSX.CSSProperties),
  };

  return (
    <div ref={setContainerRef} class={className} {...{ style: containerStyle }}>
      <canvas
        ref={setCanvasRef}
        style={{
          width: '100%',
          height: '100%',
        }}
        {...rest}
      >
        {children}
      </canvas>
    </div>
  );
}

export type DotLottieConfig = Omit<Config, 'canvas'> &
  Partial<{
    playOnHover: boolean;
    themeData?: string;
  }>;

export interface UseDotLottieReturn {
  DotLottieComponent: (props: ComponentProps<'canvas'>) => JSX.Element;
  canvas: HTMLCanvasElement | null;
  container: HTMLDivElement | null;
  dotLottie: Accessor<DotLottie | null>;
  setCanvasRef: (el: HTMLCanvasElement) => void;
  setContainerRef: (el: HTMLDivElement) => void;
}

export const useDotLottie = (config: DotLottieConfig): UseDotLottieReturn => {
  const [dotLottie, setDotLottie] = createSignal<DotLottie | null>(null);

  let canvasRef: HTMLCanvasElement | null = null;
  let containerRef: HTMLDivElement | null = null;

  const hoverHandler = (event: MouseEvent): void => {
    const dotLottieInstance = dotLottie();

    if (!config.playOnHover || !dotLottieInstance) return;

    if (event.type === 'mouseenter') {
      dotLottieInstance.play();
    } else if (event.type === 'mouseleave') {
      dotLottieInstance.pause();
    }
  };

  const applyStateMachine = (dotLottieInstance: DotLottie, stateMachineId: string | undefined): void => {
    if (typeof stateMachineId === 'string' && stateMachineId.length > 0) {
      const smLoaded = dotLottieInstance.stateMachineLoad(stateMachineId);

      if (smLoaded) {
        dotLottieInstance.stateMachineStart();
      }
    } else {
      dotLottieInstance.stateMachineStop();
    }
  };

  const setCanvasRef = (canvas: HTMLCanvasElement | null): void => {
    if (canvas) {
      const initialStateMachineId = config.stateMachineId;
      const dotLottieInstance = new DotLottie({
        ...config,
        canvas,
      });

      // Reactive props may change while the animation is still loading.
      dotLottieInstance.addEventListener('load', () => {
        if (typeof config.speed === 'number') {
          dotLottieInstance.setSpeed(config.speed);
        }

        if (typeof config.mode === 'string' && config.mode !== dotLottieInstance.mode) {
          dotLottieInstance.setMode(config.mode);
        }

        if (typeof config.loop === 'boolean' && config.loop !== dotLottieInstance.loop) {
          dotLottieInstance.setLoop(config.loop);
        }

        if (typeof config.loopCount === 'number') {
          dotLottieInstance.setLoopCount(config.loopCount);
        }

        if (
          typeof config.useFrameInterpolation === 'boolean' &&
          config.useFrameInterpolation !== dotLottieInstance.useFrameInterpolation
        ) {
          dotLottieInstance.setUseFrameInterpolation(config.useFrameInterpolation);
        }

        if (Array.isArray(config.segment)) {
          const [startFrame, endFrame] = config.segment;

          dotLottieInstance.setSegment(startFrame, endFrame);
        }

        if (config.animationId && dotLottieInstance.activeAnimationId !== config.animationId) {
          dotLottieInstance.loadAnimation(config.animationId);
        }

        if ((config.themeId || '') !== (dotLottieInstance.activeThemeId || '')) {
          dotLottieInstance.setTheme(config.themeId || '');
        }

        const themeData = config.themeData;

        if (themeData && !config.themeId) {
          dotLottieInstance.setThemeData(themeData);
        }

        // The player only applies the state machine it was constructed with.
        if (config.stateMachineId !== initialStateMachineId) {
          applyStateMachine(dotLottieInstance, config.stateMachineId);
        }
      });

      setDotLottie(dotLottieInstance);

      canvas.addEventListener('mouseenter', hoverHandler);
      canvas.addEventListener('mouseleave', hoverHandler);
    } else {
      dotLottie()?.destroy();
    }

    canvasRef = canvas;
  };

  const setContainerRef = (el: HTMLDivElement | null): void => {
    containerRef = el;
  };

  const Component = (props: ComponentProps<'canvas'>): JSX.Element => {
    return <DotLottieComponent setContainerRef={setContainerRef} setCanvasRef={setCanvasRef} {...props} />;
  };

  onCleanup(() => {
    dotLottie()?.destroy();
    setDotLottie(null);
    if (canvasRef) {
      canvasRef.removeEventListener('mouseenter', hoverHandler);
      canvasRef.removeEventListener('mouseleave', hoverHandler);
    }
  });

  // Reactivities
  // speed
  createEffect(() => {
    const dotLottieInstance = dotLottie();

    if (!dotLottieInstance) return;

    if (typeof config.speed === 'number' && config.speed !== dotLottieInstance.speed && dotLottieInstance.isLoaded) {
      dotLottieInstance.setSpeed(config.speed);
    }
  });
  // volume
  createEffect(() => {
    const dotLottieInstance = dotLottie();

    if (!dotLottieInstance) return;

    if (typeof config.volume === 'number' && config.volume !== dotLottieInstance.volume) {
      dotLottieInstance.setVolume(config.volume);
    }
  });
  // mode
  createEffect(() => {
    const dotLottieInstance = dotLottie();

    if (!dotLottieInstance) return;

    if (typeof config.mode === 'string' && config.mode !== dotLottieInstance.mode && dotLottieInstance.isLoaded) {
      dotLottieInstance.setMode(config.mode);
    }
  });
  // loop
  createEffect(() => {
    const dotLottieInstance = dotLottie();

    if (!dotLottieInstance) return;

    if (typeof config.loop === 'boolean' && config.loop !== dotLottieInstance.loop && dotLottieInstance.isLoaded) {
      dotLottieInstance.setLoop(config.loop);
    }
  });
  // loopCount
  createEffect(() => {
    const dotLottieInstance = dotLottie();

    if (!dotLottieInstance) return;

    if (typeof config.loopCount === 'number' && dotLottieInstance.isLoaded) {
      dotLottieInstance.setLoopCount(config.loopCount);
    }
  });
  // useFrameInterpolation
  createEffect(() => {
    const dotLottieInstance = dotLottie();

    if (!dotLottieInstance) return;

    if (
      typeof config.useFrameInterpolation === 'boolean' &&
      config.useFrameInterpolation !== dotLottieInstance.useFrameInterpolation &&
      dotLottieInstance.isLoaded
    ) {
      dotLottieInstance.setUseFrameInterpolation(config.useFrameInterpolation);
    }
  });
  // segment
  createEffect(() => {
    const dotLottieInstance = dotLottie();

    if (!dotLottieInstance) return;

    const segment = config.segment;

    if (Array.isArray(segment) && dotLottieInstance.isLoaded) {
      const [startFrame, endFrame] = segment;

      dotLottieInstance.setSegment(startFrame, endFrame);
    } else if (segment === undefined) {
      dotLottieInstance.resetSegment();
    }
  });
  // background color
  createEffect(() => {
    const dotLottieInstance = dotLottie();

    if (!dotLottieInstance) return;

    if (
      typeof config.backgroundColor === 'string' &&
      config.backgroundColor !== dotLottieInstance.backgroundColor &&
      dotLottieInstance.isLoaded
    ) {
      dotLottieInstance.setBackgroundColor(config.backgroundColor);
    }
  });
  // layout
  createEffect(() => {
    const dotLottieInstance = dotLottie();

    if (!dotLottieInstance) return;

    const layout = config.layout ?? {};

    if (dotLottieInstance.isReady) {
      dotLottieInstance.setLayout(layout);
      return;
    }

    const applyLayout = (): void => {
      dotLottieInstance.removeEventListener('ready', applyLayout);
      dotLottieInstance.setLayout(layout);
    };

    dotLottieInstance.addEventListener('ready', applyLayout);
    onCleanup(() => dotLottieInstance.removeEventListener('ready', applyLayout));
  });
  // render config
  createEffect(() => {
    const dotLottieInstance = dotLottie();

    if (!dotLottieInstance) return;

    if (typeof config.renderConfig === 'object') {
      dotLottieInstance.setRenderConfig({ freezeOnOffscreen: true, ...config.renderConfig });
    }
  });
  // data
  createEffect(
    on(
      () => config.data,
      () => {
        const dotLottieInstance = dotLottie();

        if (!dotLottieInstance) return;

        if (config.data !== undefined) {
          dotLottieInstance.load({
            data: config.data,
            ...config,
          });
        }
      },
    ),
  );
  // src
  createEffect(
    on(
      () => config.src,
      () => {
        const dotLottieInstance = dotLottie();

        if (!dotLottieInstance) return;

        if (typeof config.src === 'string') {
          dotLottieInstance.load({
            src: config.src,
            ...config,
          });
        }
      },
    ),
  );
  // marker
  createEffect(() => {
    const dotLottieInstance = dotLottie();

    if (!dotLottieInstance) return;

    dotLottieInstance.setMarker(config.marker ?? '');
  });

  // animationId reactivity
  createEffect(
    on(
      () => config.animationId,
      () => {
        const dotLottieInstance = dotLottie();

        if (!dotLottieInstance) return;

        if (
          dotLottieInstance.isLoaded &&
          config.animationId &&
          dotLottieInstance.activeAnimationId !== config.animationId
        ) {
          dotLottieInstance.loadAnimation(config.animationId);
        }
      },
    ),
  );

  // themeId reactivity
  createEffect(
    on(
      () => config.themeId,
      () => {
        const dotLottieInstance = dotLottie();

        if (!dotLottieInstance) return;

        if (dotLottieInstance.isLoaded && dotLottieInstance.activeThemeId !== config.themeId) {
          dotLottieInstance.setTheme(config.themeId || '');
        }
      },
    ),
  );

  // themeData reactivity
  createEffect(
    on(
      () => config.themeData,
      () => {
        const dotLottieInstance = dotLottie();

        if (!dotLottieInstance) return;

        if (dotLottieInstance.isLoaded) {
          dotLottieInstance.setThemeData(config.themeData || '');
        }
      },
    ),
  );

  createEffect(
    on(
      () => config.stateMachineId,
      () => {
        const dotLottieInstance = dotLottie();

        if (!dotLottieInstance) return;

        if (dotLottieInstance.isLoaded) {
          applyStateMachine(dotLottieInstance, config.stateMachineId);
        }
      },
    ),
  );

  createEffect(
    on(
      () => config.stateMachineConfig,
      () => {
        const dotLottieInstance = dotLottie();

        if (!dotLottieInstance) return;

        dotLottieInstance.stateMachineSetConfig(config.stateMachineConfig ?? null);
      },
    ),
  );

  return {
    dotLottie,
    setCanvasRef,
    setContainerRef,
    canvas: canvasRef,
    container: containerRef,
    DotLottieComponent: Component,
  };
};

export const setWasmUrl = (url: string): void => {
  DotLottie.setWasmUrl(url);
};
