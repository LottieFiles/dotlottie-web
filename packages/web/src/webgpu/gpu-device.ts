/** How often a player may lose its device within a minute: what it draws may be why. */
const MAX_LOST = 3;
const FINE_AFTER_MS = 60_000;

/**
 * Has what goes wrong on a device told in the console, as nothing throws for it. `onLost` is called
 * if the browser takes the device away, and not if it is destroyed.
 */
export const watchGpuDevice = (device: GPUDevice, onLost: () => void): void => {
  device.addEventListener('uncapturederror', (ev: Event) => {
    const error = (ev as unknown as { error?: GPUError }).error;
    console.error('[dotlottie-web] WebGPU uncaptured error:', error?.message ?? error);
  });

  device.lost.then((info) => {
    if (info.reason !== 'destroyed') {
      console.error(`[dotlottie-web] WebGPU device lost: reason=${info.reason} msg=${info.message}`);
      onLost();
    }
  });
};

/** Says for each device that is lost whether to ask for another one. */
export const deviceLosses = (): (() => boolean) => {
  let lost: number[] = [];

  return () => {
    const now = performance.now();

    lost = [...lost.filter((at) => now - at < FINE_AFTER_MS), now];

    return lost.length < MAX_LOST;
  };
};
