import type { Config, DotLottie } from '@lottiefiles/dotlottie-web';
import { type ComponentProps, createEffect, type JSX, splitProps } from 'solid-js';

import { useDotLottie } from './use-dotlottie';

export type DotLottieSolidProps = Omit<Config, 'canvas'> &
  ComponentProps<'canvas'> &
  Partial<{
    dotLottieRefCallback: (dotLottie: DotLottie) => void;
    playOnHover: boolean;
    themeData?: string;
  }>;

export const DotLottieSolid = (props: DotLottieSolidProps): JSX.Element => {
  const [dotLottieProps, restProps] = splitProps(props, [
    'src',
    'data',
    'mode',
    'loop',
    'loopCount',
    'speed',
    'volume',
    'marker',
    'segment',
    'themeId',
    'autoplay',
    'autoplayScripts',
    'captureInput',
    'scriptLimit',
    'themeData',
    'playOnHover',
    'animationId',
    'renderConfig',
    'dotLottieRefCallback',
    'useFrameInterpolation',
    'stateMachineId',
    'stateMachineConfig',
    'assetResolver',
    'backgroundColor',
    'layout',
  ]);

  const { DotLottieComponent, dotLottie } = useDotLottie(dotLottieProps);

  createEffect(() => {
    if (typeof dotLottieProps.dotLottieRefCallback === 'function' && dotLottie()) {
      dotLottieProps.dotLottieRefCallback(dotLottie() as DotLottie);
    }
  });

  return <DotLottieComponent {...restProps} />;
};
