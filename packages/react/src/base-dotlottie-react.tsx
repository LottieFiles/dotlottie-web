/* eslint-disable no-warning-comments */
'use client';

import type { Config, DotLottie, DotLottieWorker } from '@lottiefiles/dotlottie-web';
import { type ComponentProps, type ReactNode, type RefCallback, useCallback, useEffect, useRef } from 'react';

export type BaseDotLottieProps<T extends DotLottie | DotLottieWorker> = Omit<Config, 'canvas'> &
  ComponentProps<'canvas'> & {
    animationId?: string;
    /**
     * A function that creates a `DotLottie` or `DotLottieWorker` instance.
     */
    createDotLottie: (config: T extends DotLottieWorker ? Config & { workerId?: string } : Config) => T;
    /**
     * A callback function that receives the `DotLottie` or `DotLottieWorker` instance.
     *
     * @example
     * ```tsx
     * const [dotLottie, setDotLottie] = useState<DotLottie | null>(null);
     *
     * <DotLottieReact
     *   dotLottieRefCallback={setDotLottie}
     * />
     * ```
     */
    dotLottieRefCallback?: RefCallback<T | null>;
    /**
     * @deprecated The `playOnHover` property is deprecated.
     * Instead, use the `onMouseEnter` and `onMouseLeave` events to control animation playback.
     * Utilize the `dotLottieRefCallback` to access the `DotLottie` instance and invoke the `play` and `pause` methods.
     *
     * Example usage:
     * ```tsx
     * const [dotLottie, setDotLottie] = useState<DotLottie | null>(null);
     *
     * <DotLottieReact
     *   dotLottieRefCallback={setDotLottie}
     *   onMouseEnter={() => dotLottie?.play()}
     *   onMouseLeave={() => dotLottie?.pause()}
     * />
     * ```
     */
    playOnHover?: boolean;
    themeData?: string;
    workerId?: T extends DotLottieWorker ? string : undefined;
  };

export const BaseDotLottieReact = <T extends DotLottie | DotLottieWorker>({
  animationId,
  assetResolver,
  autoplay,
  backgroundColor,
  className,
  createDotLottie,
  data,
  dotLottieRefCallback,
  layout,
  loop,
  loopCount,
  marker,
  mode,
  playOnHover,
  renderConfig,
  segment,
  speed,
  src,
  stateMachineConfig,
  stateMachineId,
  style,
  themeData,
  themeId,
  useFrameInterpolation,
  volume,
  workerId,
  ...props
}: BaseDotLottieProps<T> & {
  createDotLottie: (config: T extends DotLottieWorker ? Config & { workerId?: string } : Config) => T;
}): ReactNode => {
  const dotLottieRef = useRef<T | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const previousSrcRef = useRef(src);
  const previousDataRef = useRef(data);
  const previousThemeIdRef = useRef(themeId);
  const initialStateMachineIdRef = useRef(stateMachineId);
  const dotLottieRefCallbackRef = useRef<RefCallback<T | null> | undefined>(dotLottieRefCallback);
  const pendingDestroyRef = useRef<{
    canvas: HTMLCanvasElement;
    instance: T;
    timer: ReturnType<typeof setTimeout>;
  } | null>(null);

  const config: Omit<Config, 'canvas'> & {
    workerId?: T extends DotLottieWorker ? string : undefined;
  } = {
    speed,
    volume,
    assetResolver,
    mode,
    loop,
    loopCount,
    marker,
    useFrameInterpolation,
    segment,
    backgroundColor,
    autoplay,
    themeId,
    workerId,
    src,
    data,
    layout,
    renderConfig,
    animationId,
    stateMachineConfig,
    stateMachineId,
  };

  const themeDataRef = useRef(themeData);
  const configRef = useRef<Omit<BaseDotLottieProps<T>, 'createDotLottie' | 'dotLottieRefCallback'> | undefined>(config);
  const isReloadingInCommitRef = useRef(false);
  const isLoadInFlightRef = useRef(false);
  const pendingThemeClearRef = useRef(false);

  dotLottieRefCallbackRef.current = dotLottieRefCallback;
  configRef.current = config;
  themeDataRef.current = themeData;
  isReloadingInCommitRef.current =
    (src !== previousSrcRef.current && typeof src === 'string') ||
    (data !== previousDataRef.current && (typeof data === 'string' || typeof data === 'object'));

  // biome-ignore lint/correctness/useExhaustiveDependencies: DotLottie instance must only be created once per canvas mount
  const setCanvasRef = useCallback((canvas: HTMLCanvasElement | null) => {
    canvasRef.current = canvas;

    if (canvas) {
      const pending = pendingDestroyRef.current;

      if (pending && pending.canvas === canvas) {
        // StrictMode detach → reattach on the same canvas: reclaim the live instance
        clearTimeout(pending.timer);
        pendingDestroyRef.current = null;
        dotLottieRef.current = pending.instance;
      } else if (dotLottieRef.current?.canvas !== canvas) {
        initialStateMachineIdRef.current = configRef.current?.stateMachineId;
        dotLottieRef.current = createDotLottie({
          ...configRef.current,
          canvas,
        });
        const instance = dotLottieRef.current;

        // Setters are dropped until the player is ready. Apply the current props once, on the first load.
        const applyProps = (): void => {
          instance.removeEventListener('load', applyProps);
          const current = configRef.current;

          if (typeof current?.speed === 'number') {
            instance.setSpeed(current.speed);
          }

          if (typeof current?.mode === 'string') {
            instance.setMode(current.mode);
          }

          if (typeof current?.loop === 'boolean') {
            instance.setLoop(current.loop);
          }

          if (typeof current?.loopCount === 'number') {
            instance.setLoopCount(current.loopCount);
          }

          if (typeof current?.segment?.[0] === 'number' && typeof current.segment[1] === 'number') {
            instance.setSegment(current.segment[0], current.segment[1]);
          }

          if (typeof current?.useFrameInterpolation === 'boolean') {
            instance.setUseFrameInterpolation(current.useFrameInterpolation);
          }

          if (typeof current?.backgroundColor === 'string') {
            instance.setBackgroundColor(current.backgroundColor);
          }
        };

        instance.addEventListener('load', applyProps);

        // The core clears theme data on every load. Attach to each new instance,
        // including instances created after the canvas detaches and reattaches.
        isLoadInFlightRef.current = false;

        instance.addEventListener('load', () => {
          isLoadInFlightRef.current = false;

          if (pendingThemeClearRef.current) {
            pendingThemeClearRef.current = false;

            if (!configRef.current?.themeId && instance.activeThemeId) {
              instance.setTheme('');
            }
          }

          if (themeDataRef.current && !configRef.current?.themeId) {
            instance.setThemeData(themeDataRef.current);
          }
        });

        instance.addEventListener('loadError', () => {
          isLoadInFlightRef.current = false;
        });
      }
      // else: React 19 StrictMode double attach without detach — reuse the live instance
    } else if (dotLottieRef.current) {
      const instance = dotLottieRef.current;
      const instanceCanvas = instance.canvas;

      dotLottieRef.current = null;

      if (instanceCanvas instanceof HTMLCanvasElement) {
        // Defer destroy one macrotask so a StrictMode remount (which runs synchronously
        // within the commit) can reclaim the instance.
        pendingDestroyRef.current = {
          canvas: instanceCanvas,
          instance,
          timer: setTimeout(() => {
            if (pendingDestroyRef.current?.instance === instance) {
              pendingDestroyRef.current = null;
            }
            instance.destroy();
          }, 0),
        };
      } else {
        instance.destroy();
      }
    }

    dotLottieRefCallbackRef.current?.(dotLottieRef.current);
  }, []);

  useEffect(() => {
    const handlePlayOnHover = (event: MouseEvent): void => {
      if (!playOnHover) return;

      if (event.type === 'mouseenter') {
        dotLottieRef.current?.play();
      }

      if (event.type === 'mouseleave') {
        dotLottieRef.current?.pause();
      }
    };

    canvasRef.current?.addEventListener('mouseenter', handlePlayOnHover);
    canvasRef.current?.addEventListener('mouseleave', handlePlayOnHover);

    return () => {
      canvasRef.current?.removeEventListener('mouseenter', handlePlayOnHover);
      canvasRef.current?.removeEventListener('mouseleave', handlePlayOnHover);
    };
  }, [playOnHover]);

  useEffect(() => {
    dotLottieRef.current?.setSpeed(speed ?? 1);
  }, [speed]);

  useEffect(() => {
    dotLottieRef.current?.setVolume(volume ?? 1);
  }, [volume]);

  useEffect(() => {
    dotLottieRef.current?.setMode(mode ?? 'forward');
  }, [mode]);

  useEffect(() => {
    dotLottieRef.current?.setLoop(loop ?? false);
  }, [loop]);

  useEffect(() => {
    dotLottieRef.current?.setLoopCount(loopCount ?? 0);
  }, [loopCount]);

  useEffect(() => {
    dotLottieRef.current?.setUseFrameInterpolation(useFrameInterpolation ?? true);
  }, [useFrameInterpolation]);

  useEffect(() => {
    if (typeof segment?.[0] === 'number' && typeof segment[1] === 'number') {
      dotLottieRef.current?.setSegment(segment[0], segment[1]);
    } else {
      dotLottieRef.current?.resetSegment();
    }
  }, [segment]);

  useEffect(() => {
    dotLottieRef.current?.setBackgroundColor(backgroundColor ?? '');
  }, [backgroundColor]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: intentional deep comparison via JSON.stringify
  useEffect(() => {
    dotLottieRef.current?.setRenderConfig({ freezeOnOffscreen: true, ...renderConfig });
  }, [JSON.stringify(renderConfig)]);

  useEffect(() => {
    // The instance created in setCanvasRef already received the initial data.
    if (data === previousDataRef.current) return;

    previousDataRef.current = data;

    if (typeof data !== 'string' && typeof data !== 'object') return;

    if (dotLottieRef.current) {
      isLoadInFlightRef.current = true;
      dotLottieRef.current.load({
        data,
        ...configRef.current,
      });
    }
  }, [data]);

  useEffect(() => {
    // The instance created in setCanvasRef already received the initial src.
    if (src === previousSrcRef.current) return;

    previousSrcRef.current = src;

    if (typeof src !== 'string') return;

    if (dotLottieRef.current) {
      isLoadInFlightRef.current = true;
      dotLottieRef.current.load({
        src,
        ...configRef.current,
      });
    }
  }, [src]);

  useEffect(() => {
    dotLottieRef.current?.setMarker(marker ?? '');
  }, [marker]);

  useEffect(() => {
    if (dotLottieRef.current?.isLoaded && dotLottieRef.current.activeAnimationId !== animationId) {
      dotLottieRef.current.loadAnimation(animationId ?? '');
    }
  }, [animationId]);

  useEffect(() => {
    const previousThemeId = previousThemeIdRef.current;

    previousThemeIdRef.current = themeId;

    if (typeof themeId === 'string') {
      pendingThemeClearRef.current = false;
      dotLottieRef.current?.setTheme(themeId);
    } else if (typeof previousThemeId === 'string') {
      if (isReloadingInCommitRef.current || isLoadInFlightRef.current || !dotLottieRef.current?.isLoaded) {
        pendingThemeClearRef.current = true;
      } else {
        pendingThemeClearRef.current = false;
        // An empty ID clears the theme. Only do it on removal, so themeData is left alone otherwise.
        dotLottieRef.current.setTheme('');

        if (themeDataRef.current) {
          dotLottieRef.current.setThemeData(themeDataRef.current);
        }
      }
    }
  }, [themeId]);

  useEffect(() => {
    dotLottieRef.current?.setThemeData(themeData ?? '');
  }, [themeData]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: granular property deps avoid unnecessary setLayout calls when layout object reference changes
  useEffect(() => {
    dotLottieRef.current?.setLayout(layout ?? {});
  }, [layout?.fit, layout?.align?.[0], layout?.align?.[1]]);

  useEffect(() => {
    const instance = dotLottieRef.current;
    if (!instance) return;

    const applyStateMachine = (): void => {
      if (typeof stateMachineId === 'string' && stateMachineId) {
        const smLoaded = instance.stateMachineLoad(stateMachineId);

        if (smLoaded) {
          instance.stateMachineStart();
        }
      } else {
        instance.stateMachineStop();
      }
    };

    if (instance.isLoaded) {
      applyStateMachine();

      return;
    }

    // The player already applies the constructor's selection on load.
    if (stateMachineId === initialStateMachineIdRef.current) return;

    const onLoad = (): void => {
      instance.removeEventListener('load', onLoad);
      applyStateMachine();
    };

    instance.addEventListener('load', onLoad);

    return () => instance.removeEventListener('load', onLoad);
  }, [stateMachineId]);

  useEffect(() => {
    dotLottieRef.current?.stateMachineSetConfig(stateMachineConfig ?? null);
  }, [stateMachineConfig]);

  return (
    <div
      className={className}
      {...(!className && {
        style: {
          width: '100%',
          height: '100%',
          lineHeight: 0,
          ...style,
        },
      })}
    >
      <canvas
        ref={setCanvasRef}
        style={{
          width: '100%',
          height: '100%',
        }}
        {...props}
      />
    </div>
  );
};
