<script lang="ts">
	import { type Config, DotLottie } from '@lottiefiles/dotlottie-web';
	import { untrack } from 'svelte';

	interface DotLottieSvelteProps {
		autoplay?: Config['autoplay'];
		autoplayScripts?: Config['autoplayScripts'];
		captureInput?: Config['captureInput'];
		scriptLimit?: Config['scriptLimit'];
		backgroundColor?: Config['backgroundColor'];
		data?: Config['data'];
		loop?: Config['loop'];
		loopCount?: Config['loopCount'];
		mode?: Config['mode'];
		renderConfig?: Config['renderConfig'];
		segment?: Config['segment'];
		speed?: Config['speed'];
		volume?: Config['volume'];
		assetResolver?: Config['assetResolver'];
		src?: Config['src'];
		useFrameInterpolation?: Config['useFrameInterpolation'];
		marker?: Config['marker'];
		layout?: Config['layout'];
		animationId?: Config['animationId'];
		themeId?: Config['themeId'];
		stateMachineId?: Config['stateMachineId'];
		stateMachineConfig?: Config['stateMachineConfig'];
		playOnHover?: boolean;
		themeData?: string;
		dotLottieRefCallback?: (dotLottie: DotLottie) => void;
	}

	let {
		autoplay = false,
		autoplayScripts = true,
		captureInput = false,
		scriptLimit = undefined,
		backgroundColor = undefined,
		data = undefined,
		loop = false,
		loopCount = 0,
		mode = 'forward',
		renderConfig = undefined,
		segment = undefined,
		speed = 1,
		volume = 1,
		assetResolver = undefined,
		src = undefined,
		useFrameInterpolation = true,
		marker = undefined,
		layout = undefined,
		animationId = '',
		themeId = '',
		stateMachineId = undefined,
		stateMachineConfig = undefined,
		playOnHover = false,
		themeData = '',
		dotLottieRefCallback = () => {}
	}: DotLottieSvelteProps = $props();

	let canvas: HTMLCanvasElement;
	let dotLottie: DotLottie | undefined = $state(undefined);
	let initialStateMachineId: Config['stateMachineId'];
	let prevSrc: Config['src'];
	let prevData: Config['data'];

	// Initialize DotLottie instance once when canvas is ready.
	// Use untrack() to read initial prop values without establishing reactive dependencies —
	// prop changes are handled by separate $effect blocks below.
	$effect(() => {
		const currentCanvas = canvas;
		if (!currentCanvas) return;

		initialStateMachineId = untrack(() => stateMachineId);
		const instance = new DotLottie(
			untrack(() => ({
				canvas: currentCanvas,
				src,
				autoplay: autoplay && !playOnHover,
				autoplayScripts,
				captureInput,
				scriptLimit,
				loop,
				loopCount,
				speed,
				volume,
				data,
				renderConfig,
				segment,
				marker,
				layout,
				useFrameInterpolation,
				backgroundColor,
				mode,
				animationId,
				themeId,
				stateMachineId: initialStateMachineId,
				stateMachineConfig,
				assetResolver
			}))
		);

		dotLottie = instance;
		untrack(() => dotLottieRefCallback?.(instance));

		return () => {
			instance.destroy();
			dotLottie = undefined;
		};
	});

	// Hover handler — re-registers listeners whenever playOnHover or dotLottie changes.
	// Capture the canvas element locally so cleanup detaches listeners from the same
	// node we attached to, even if `canvas` rebinds later.
	$effect(() => {
		const currentPlayOnHover = playOnHover;
		const currentDotLottie = dotLottie;
		const currentCanvas = canvas;

		if (!currentCanvas) return;

		const handlePlayOnHover = (event: MouseEvent): void => {
			if (!currentPlayOnHover || !currentDotLottie?.isLoaded) return;
			if (event.type === 'mouseenter') {
				currentDotLottie.play();
			} else if (event.type === 'mouseleave') {
				currentDotLottie.pause();
			}
		};

		currentCanvas.addEventListener('mouseenter', handlePlayOnHover);
		currentCanvas.addEventListener('mouseleave', handlePlayOnHover);

		return () => {
			currentCanvas.removeEventListener('mouseenter', handlePlayOnHover);
			currentCanvas.removeEventListener('mouseleave', handlePlayOnHover);
		};
	});

	$effect(() => {
		if (dotLottie && typeof layout === 'object') {
			dotLottie.setLayout(layout);
		}
	});

	$effect(() => {
		if (dotLottie) {
			dotLottie.setMarker(marker ?? '');
		}
	});

	$effect(() => {
		const currentSpeed = speed;
		if (dotLottie && typeof currentSpeed === 'number') {
			dotLottie.setSpeed(currentSpeed);
		}
	});

	$effect(() => {
		const currentVolume = volume;
		if (dotLottie && typeof currentVolume === 'number') {
			dotLottie.setVolume(currentVolume);
		}
	});

	$effect(() => {
		const currentUseFrameInterpolation = useFrameInterpolation;
		if (dotLottie && typeof currentUseFrameInterpolation === 'boolean') {
			dotLottie.setUseFrameInterpolation(currentUseFrameInterpolation);
		}
	});

	$effect(() => {
		const currentSegment = segment;
		if (
			dotLottie &&
			Array.isArray(currentSegment) &&
			currentSegment.length === 2 &&
			typeof currentSegment[0] === 'number' &&
			typeof currentSegment[1] === 'number'
		) {
			const [start, end] = currentSegment;
			dotLottie.setSegment(start, end);
		} else if (currentSegment === undefined) {
			dotLottie?.resetSegment();
		}
	});

	$effect(() => {
		const currentLoop = loop;
		if (dotLottie && typeof currentLoop === 'boolean') {
			dotLottie.setLoop(currentLoop);
		}
	});

	$effect(() => {
		const currentLoopCount = loopCount;
		if (dotLottie && typeof currentLoopCount === 'number') {
			dotLottie.setLoopCount(currentLoopCount);
		}
	});

	$effect(() => {
		if (dotLottie) {
			dotLottie.setBackgroundColor(backgroundColor || '');
		}
	});

	$effect(() => {
		const currentMode = mode;
		if (dotLottie && typeof currentMode === 'string') {
			dotLottie.setMode(currentMode);
		}
	});

	$effect(() => {
		if (dotLottie) {
			dotLottie.setRenderConfig({ freezeOnOffscreen: true, ...renderConfig });
		}
	});

	$effect(() => {
		if (dotLottie && typeof src === 'string' && src !== prevSrc) {
			prevSrc = src;
			dotLottie.load({
				src,
				...untrack(() => ({
					autoplay: autoplay && !playOnHover,
					autoplayScripts,
					captureInput,
					scriptLimit,
					loop,
					loopCount,
					speed,
					data,
					renderConfig,
					segment,
					useFrameInterpolation,
					backgroundColor,
					mode,
					marker,
					layout,
					animationId,
					themeId,
					stateMachineId,
					stateMachineConfig,
					assetResolver
				}))
			});
		}
	});

	$effect(() => {
		if (
			dotLottie &&
			(typeof data === 'string' || typeof data === 'object') &&
			data !== undefined &&
			data !== prevData
		) {
			prevData = data;
			dotLottie.load({
				data,
				...untrack(() => ({
					src,
					autoplay: autoplay && !playOnHover,
					autoplayScripts,
					captureInput,
					scriptLimit,
					loop,
					loopCount,
					speed,
					renderConfig,
					segment,
					useFrameInterpolation,
					backgroundColor,
					mode,
					marker,
					layout,
					animationId,
					themeId,
					stateMachineId,
					stateMachineConfig,
					assetResolver
				}))
			});
		}
	});

	$effect(() => {
		const currentAnimationId = animationId;
		if (dotLottie) {
			dotLottie.loadAnimation(currentAnimationId);
		}
	});

	$effect(() => {
		const currentThemeId = themeId;
		if (dotLottie) {
			dotLottie.setTheme(currentThemeId);
		}
	});

	$effect(() => {
		const currentThemeData = themeData;
		const instance = dotLottie;
		if (!instance) return;

		instance.setThemeData(currentThemeData);

		// The core clears custom theme data on every load, so reapply it once loaded.
		const applyThemeData = () => {
			if (currentThemeData && !untrack(() => themeId)) {
				instance.setThemeData(currentThemeData);
			}
		};

		instance.addEventListener('load', applyThemeData);

		return () => {
			instance.removeEventListener('load', applyThemeData);
		};
	});

	let propsTracked = false;
	let changedBeforeLoad = false;

	$effect(() => {
		[speed, mode, loop, loopCount, useFrameInterpolation, backgroundColor, segment, animationId, themeId];

		if (propsTracked && untrack(() => dotLottie && !dotLottie.isLoaded)) changedBeforeLoad = true;
		propsTracked = true;
	});

	// The setters above do nothing until the animation has loaded, so a prop changed
	// while loading would be dropped. Reapply the current values once loaded.
	$effect(() => {
		const instance = dotLottie;
		if (!instance) return;

		const applyPendingProps = () => {
			if (!changedBeforeLoad) return;
			changedBeforeLoad = false;

			untrack(() => {
				if (typeof speed === 'number') instance.setSpeed(speed);
				if (typeof mode === 'string') instance.setMode(mode);
				if (typeof loop === 'boolean') instance.setLoop(loop);
				if (typeof loopCount === 'number') instance.setLoopCount(loopCount);
				if (typeof useFrameInterpolation === 'boolean') {
					instance.setUseFrameInterpolation(useFrameInterpolation);
				}
				if (backgroundColor) instance.setBackgroundColor(backgroundColor);
				if (
					Array.isArray(segment) &&
					segment.length === 2 &&
					typeof segment[0] === 'number' &&
					typeof segment[1] === 'number'
				) {
					instance.setSegment(segment[0], segment[1]);
				}
				if (animationId) instance.loadAnimation(animationId);
				if (themeId) instance.setTheme(themeId);
			});
		};

		instance.addEventListener('load', applyPendingProps);

		return () => {
			instance.removeEventListener('load', applyPendingProps);
		};
	});

	$effect(() => {
		const currentStateMachineId = stateMachineId;
		const instance = dotLottie;
		if (!instance) return;

		const applyStateMachine = () => {
			if (typeof currentStateMachineId === 'string' && currentStateMachineId) {
				const smLoaded = instance.stateMachineLoad(currentStateMachineId);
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
		if (currentStateMachineId === initialStateMachineId) return;

		const onLoad = () => {
			if (!instance.isLoaded) return;
			instance.removeEventListener('load', onLoad);
			applyStateMachine();
		};
		instance.addEventListener('load', onLoad);

		return () => instance.removeEventListener('load', onLoad);
	});

	$effect(() => {
		if (dotLottie) {
			dotLottie.stateMachineSetConfig(stateMachineConfig ?? null);
		}
	});
</script>

<div>
	<canvas bind:this={canvas}></canvas>
</div>

<style>
	div {
		width: 100%;
		height: 100%;
	}
	canvas {
		width: 100%;
		height: 100%;
		display: block;
	}
</style>
