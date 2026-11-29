import { type CSSProperties, type Ref, useEffect, useImperativeHandle, useRef } from 'react';

export const LOTTIE_WEB_VERSION = '5.13.0';

// just the parts of lottie-web the viewer uses
interface AnimationItem {
  destroy: () => void;
  goToAndStop: (value: number, isFrame?: boolean) => void;
  loop: boolean | number;
  pause: () => void;
  play: () => void;
  setSpeed: (speed: number) => void;
}

interface LottieWebModule {
  loadAnimation: (params: {
    animationData: unknown;
    autoplay: boolean;
    container: HTMLElement;
    loop: boolean;
    renderer: 'svg';
  }) => AnimationItem;
}

let lottieWeb: Promise<LottieWebModule> | undefined;

// Loaded from the CDN on first use so lottie-web is not an npm dependency.
function loadLottieWeb(): Promise<LottieWebModule> {
  lottieWeb ??= import(/* @vite-ignore */ `https://esm.sh/lottie-web@${LOTTIE_WEB_VERSION}`).then((mod) => mod.default);

  return lottieWeb;
}

export interface LottieWebHandle {
  pause: () => void;
  play: () => void;
  seek: (frame: number) => void;
}

interface LottieWebProps {
  autoplay?: boolean;
  background?: string;
  loop?: boolean;
  ref?: Ref<LottieWebHandle>;
  speed?: number;
  src: string;
  style?: CSSProperties;
}

export function LottieWeb({ autoplay = false, background, loop = false, ref, speed = 1, src, style }: LottieWebProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const animationRef = useRef<AnimationItem | null>(null);
  const configRef = useRef({ autoplay, loop, speed });

  configRef.current = { autoplay, loop, speed };

  useImperativeHandle(
    ref,
    () => ({
      pause: () => animationRef.current?.pause(),
      play: () => animationRef.current?.play(),
      seek: (frame) => animationRef.current?.goToAndStop(frame, true),
    }),
    [],
  );

  useEffect(() => {
    let cancelled = false;

    Promise.all([loadLottieWeb(), fetch(src).then((response) => response.json())])
      .then(([lottie, animationData]) => {
        const container = containerRef.current;

        if (cancelled || !container) return;

        const animation = lottie.loadAnimation({
          animationData,
          autoplay: configRef.current.autoplay,
          container,
          loop: configRef.current.loop,
          renderer: 'svg',
        });

        animation.setSpeed(configRef.current.speed);
        animationRef.current = animation;
      })
      .catch((error) => {
        console.error('[LottieWeb] Failed to load:', error);
      });

    return () => {
      cancelled = true;
      animationRef.current?.destroy();
      animationRef.current = null;
    };
  }, [src]);

  useEffect(() => {
    animationRef.current?.setSpeed(speed);
  }, [speed]);

  useEffect(() => {
    if (animationRef.current) {
      animationRef.current.loop = loop;
    }
  }, [loop]);

  return <div ref={containerRef} style={{ width: '100%', height: '100%', background, ...style }} />;
}
