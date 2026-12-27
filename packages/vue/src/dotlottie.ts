import { type Config, DotLottie } from '@lottiefiles/dotlottie-web';
import {
  computed,
  defineComponent,
  h,
  onBeforeUnmount,
  onMounted,
  type PropType,
  type Ref,
  ref,
  type SetupContext,
  toRefs,
  type VNode,
  watch,
} from 'vue';

export type { DotLottie };

export interface DotLottieVueProps extends Omit<Config, 'canvas'> {
  playOnHover?: boolean;
  themeData?: string;
}

interface DotLottieVueExposed {
  getDotLottieInstance: () => DotLottie | null;
}

export const DotLottieVue = defineComponent({
  props: {
    animationId: { type: String as PropType<DotLottieVueProps['animationId']>, required: false },
    autoplay: { type: Boolean as PropType<DotLottieVueProps['autoplay']>, required: false },
    autoplayScripts: {
      type: Boolean as PropType<DotLottieVueProps['autoplayScripts']>,
      required: false,
      default: undefined,
    },
    backgroundColor: { type: String as PropType<DotLottieVueProps['backgroundColor']>, required: false },
    captureInput: { type: Boolean as PropType<DotLottieVueProps['captureInput']>, required: false },
    data: { type: [String, ArrayBuffer] as PropType<DotLottieVueProps['data']>, required: false },
    loop: { type: Boolean as PropType<DotLottieVueProps['loop']>, required: false },
    loopCount: { type: Number as PropType<DotLottieVueProps['loopCount']>, required: false },
    mode: { type: String as PropType<DotLottieVueProps['mode']>, required: false },
    renderConfig: { type: Object as PropType<DotLottieVueProps['renderConfig']>, required: false },
    scriptLimit: { type: Number as PropType<DotLottieVueProps['scriptLimit']>, required: false },
    segment: {
      type: Array as unknown as PropType<[number, number]>,
      required: false,
    },
    speed: { type: Number as PropType<DotLottieVueProps['speed']>, required: false },
    volume: { type: Number as PropType<DotLottieVueProps['volume']>, required: false },
    src: { type: String as PropType<DotLottieVueProps['src']>, required: false },
    useFrameInterpolation: {
      type: Boolean as PropType<DotLottieVueProps['useFrameInterpolation']>,
      required: false,
      default: undefined,
    },
    marker: { type: String as PropType<DotLottieVueProps['marker']>, required: false },
    playOnHover: { type: Boolean as PropType<DotLottieVueProps['playOnHover']>, required: false },
    themeData: { type: String as PropType<DotLottieVueProps['themeData']>, required: false },
    themeId: { type: String as PropType<DotLottieVueProps['themeId']>, required: false },
    layout: { type: Object as PropType<DotLottieVueProps['layout']>, required: false },
    stateMachineId: { type: String as PropType<DotLottieVueProps['stateMachineId']>, required: false },
    stateMachineConfig: { type: Object as PropType<DotLottieVueProps['stateMachineConfig']>, required: false },
    assetResolver: { type: Function as PropType<DotLottieVueProps['assetResolver']>, required: false },
  },

  setup(props: DotLottieVueProps, { attrs, expose }: SetupContext): () => VNode {
    const canvas: Ref<HTMLCanvasElement | undefined> = ref(undefined);
    const {
      animationId,
      assetResolver,
      backgroundColor,
      data,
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
      themeId,
      useFrameInterpolation,
      volume,
    } = toRefs(props);
    let dotLottie: DotLottie | null = null;
    let initialStateMachineId: string | undefined;
    let changedBeforeLoad = false;
    const shouldAutoplay = computed(() => {
      let _shouldAutoplay = props.autoplay;

      if (typeof playOnHover?.value !== 'undefined' && playOnHover.value) {
        _shouldAutoplay = false;
      }

      return _shouldAutoplay;
    });

    /**
     * Wrap dotLottie-web's load function
     */
    const load: DotLottie['load'] = (config = {}) => {
      if (dotLottie === null) {
        return;
      }

      dotLottie.load({
        animationId: animationId?.value,
        assetResolver: assetResolver?.value,
        backgroundColor: backgroundColor?.value,
        data: data?.value,
        layout: layout?.value,
        loop: loop?.value,
        loopCount: loopCount?.value,
        marker: marker?.value,
        mode: mode?.value,
        autoplay: shouldAutoplay.value,
        autoplayScripts: props.autoplayScripts,
        captureInput: props.captureInput,
        scriptLimit: props.scriptLimit,
        renderConfig: renderConfig?.value,
        segment: segment?.value,
        speed: speed?.value,
        src: src?.value,
        stateMachineConfig: stateMachineConfig?.value,
        stateMachineId: stateMachineId?.value,
        themeId: themeId?.value,
        useFrameInterpolation: useFrameInterpolation?.value,
        ...config,
      });
    };

    // Prop change
    watch(
      () => backgroundColor?.value,
      (newVal) => {
        if (dotLottie) {
          dotLottie.setBackgroundColor(newVal ?? '');
        }
      },
    );
    watch(
      () => marker?.value,
      (newVal) => {
        if (dotLottie) {
          dotLottie.setMarker(newVal ?? '');
        }
      },
    );
    watch(
      () => loop?.value,
      (newVal) => {
        if (dotLottie && typeof newVal !== 'undefined') {
          dotLottie.setLoop(newVal);
        }
      },
    );
    watch(
      () => loopCount?.value,
      (newVal) => {
        if (dotLottie) {
          dotLottie.setLoopCount(newVal ?? 0);
        }
      },
    );
    watch(
      () => mode?.value,
      (newVal) => {
        if (dotLottie) {
          dotLottie.setMode(newVal ?? 'forward');
        }
      },
    );
    watch(
      () => segment?.value,
      (newVal) => {
        if (!dotLottie) return;

        const startFrame = newVal?.[0];
        const endFrame = newVal?.[1];

        if (typeof startFrame === 'number' && typeof endFrame === 'number') {
          dotLottie.setSegment(startFrame, endFrame);
        } else if (newVal === undefined) {
          dotLottie.resetSegment();
        }
      },
    );
    watch(
      () => speed?.value,
      (newVal) => {
        if (dotLottie) {
          dotLottie.setSpeed(newVal ?? 1);
        }
      },
    );
    watch(
      () => volume?.value,
      (newVal) => {
        if (dotLottie) {
          dotLottie.setVolume(newVal ?? 1);
        }
      },
    );
    watch(
      () => useFrameInterpolation?.value,
      (newVal) => {
        if (dotLottie && typeof newVal !== 'undefined') {
          dotLottie.setUseFrameInterpolation(newVal);
        }
      },
    );
    watch(
      () => animationId?.value,
      (newVal) => {
        if (dotLottie?.isLoaded && typeof newVal !== 'undefined' && newVal !== dotLottie.activeAnimationId) {
          dotLottie.loadAnimation(newVal);
        }
      },
    );
    watch(
      () => props.themeData,
      (newVal) => {
        if (dotLottie && typeof newVal !== 'undefined') {
          dotLottie.setThemeData(newVal);
        }
      },
    );
    watch(
      () => themeId?.value,
      (newVal) => {
        if (dotLottie) {
          dotLottie.setTheme(newVal ?? '');
        }
      },
    );

    watch(
      [speed, mode, loop, loopCount, segment, useFrameInterpolation, backgroundColor, animationId, themeId].map(
        (prop) => () => prop?.value,
      ),
      () => {
        if (dotLottie && !dotLottie.isLoaded) changedBeforeLoad = true;
      },
    );

    function hoverHandler(event: MouseEvent): void {
      if (event.type === 'mouseenter') {
        dotLottie?.play();
      } else {
        dotLottie?.pause();
      }
    }

    watch(
      () => playOnHover?.value,
      (newVal) => {
        if (dotLottie && typeof newVal !== 'undefined' && newVal) {
          canvas.value?.addEventListener('mouseenter', hoverHandler);
          canvas.value?.addEventListener('mouseleave', hoverHandler);
        } else {
          canvas.value?.removeEventListener('mouseenter', hoverHandler);
          canvas.value?.removeEventListener('mouseleave', hoverHandler);
        }
      },
    );
    watch(
      () => layout?.value,
      (newVal) => {
        if (dotLottie && typeof newVal !== 'undefined') {
          dotLottie.setLayout(newVal);
        }
      },
      { deep: true },
    );

    watch(
      () => renderConfig?.value,
      (newVal) => {
        if (dotLottie && typeof newVal !== 'undefined') {
          dotLottie.setRenderConfig({ freezeOnOffscreen: true, ...newVal });
        }
      },
      { deep: true },
    );

    watch(
      () => data?.value,
      (newVal) => {
        const isStrOrObject = typeof newVal === 'object' || typeof newVal === 'string';

        if (dotLottie && isStrOrObject) {
          load({
            data: newVal,
          });
        }
      },
      { deep: true },
    );

    watch(
      () => src?.value,
      (newVal) => {
        if (dotLottie && typeof newVal !== 'undefined') {
          load({
            src: newVal,
          });
        }
      },
    );

    watch(
      () => stateMachineId?.value,
      (newVal, _oldVal, onCleanup) => {
        const instance = dotLottie;

        if (!instance) return;

        const applyStateMachine = (): void => {
          if (typeof newVal === 'string' && newVal) {
            const smLoaded = instance.stateMachineLoad(newVal);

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

        // The player already applies the constructor's state machine on load.
        if (newVal === initialStateMachineId) return;

        const onLoad = (): void => {
          instance.removeEventListener('load', onLoad);
          applyStateMachine();
        };

        instance.addEventListener('load', onLoad);
        onCleanup(() => instance.removeEventListener('load', onLoad));
      },
    );

    watch(
      () => stateMachineConfig?.value,
      (newVal) => {
        if (dotLottie) {
          dotLottie.stateMachineSetConfig(newVal ?? null);
        }
      },
      { deep: true },
    );

    onMounted(() => {
      if (!canvas.value) return;

      initialStateMachineId = stateMachineId?.value;
      dotLottie = new DotLottie({
        canvas: canvas.value,
        ...props,
        autoplay: shouldAutoplay.value,
      });

      // The core clears theme data on every load, so apply `themeData` after each load,
      // including the initial one and reloads triggered by a `src` change.
      const instance = dotLottie;

      instance.addEventListener('load', () => {
        if (props.themeData && !themeId?.value) {
          instance.setThemeData(props.themeData);
        }
      });

      // The setters are no-ops until the animation has loaded, so a prop changed while
      // loading would be dropped. Re-apply the current values once loaded.
      instance.addEventListener('load', () => {
        if (!changedBeforeLoad) return;
        changedBeforeLoad = false;

        if (typeof speed?.value === 'number') instance.setSpeed(speed.value);
        if (typeof mode?.value !== 'undefined') instance.setMode(mode.value);
        if (typeof loop?.value !== 'undefined') instance.setLoop(loop.value);
        if (typeof loopCount?.value !== 'undefined') instance.setLoopCount(loopCount.value);
        if (typeof useFrameInterpolation?.value !== 'undefined') {
          instance.setUseFrameInterpolation(useFrameInterpolation.value);
        }

        if (backgroundColor?.value) instance.setBackgroundColor(backgroundColor.value);

        const [startFrame, endFrame] = segment?.value ?? [];

        if (typeof startFrame === 'number' && typeof endFrame === 'number') {
          instance.setSegment(startFrame, endFrame);
        }

        if (themeId?.value) instance.setTheme(themeId.value);

        if (animationId?.value && animationId.value !== instance.activeAnimationId) {
          instance.loadAnimation(animationId.value);
        }
      });

      if (playOnHover?.value) {
        canvas.value.addEventListener('mouseenter', hoverHandler);
        canvas.value.addEventListener('mouseleave', hoverHandler);
      }
    });

    onBeforeUnmount(() => {
      canvas.value?.removeEventListener('mouseenter', hoverHandler);
      canvas.value?.removeEventListener('mouseleave', hoverHandler);
      dotLottie?.destroy();
    });

    expose({
      getDotLottieInstance: (): DotLottie | null => dotLottie,
    } as DotLottieVueExposed);

    return () => h('div', { ...attrs }, h('canvas', { style: 'height: 100%; width: 100%', ref: canvas }));
  },
});

export type DotLottieVueInstance = InstanceType<typeof DotLottieVue> & DotLottieVueExposed;

export const setWasmUrl = (url: string): void => {
  DotLottie.setWasmUrl(url);
};
