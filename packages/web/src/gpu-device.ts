/** Has what goes wrong on a device told in the console, as nothing throws for it. */
const watch = (device: GPUDevice): GPUDevice => {
  device.addEventListener('uncapturederror', (ev: Event) => {
    const error = (ev as unknown as { error?: GPUError }).error;
    console.error('[dotlottie-web] WebGPU uncaptured error:', error?.message ?? error);
  });

  device.lost.then((info) => {
    if (info.reason !== 'destroyed') {
      console.error(`[dotlottie-web] WebGPU device lost: reason=${info.reason} msg=${info.message}`);
    }
  });

  return device;
};

export const requestGpuDevice = async (adapter: GPUAdapter): Promise<GPUDevice> => watch(await adapter.requestDevice());

/** Whether there is any WebGPU here, before it is known if a device can be had. */
export const mayHaveGpu = (): boolean => typeof navigator !== 'undefined' && Boolean((navigator as { gpu?: GPU }).gpu);

/** A device for the shaders of a file, or null if the CPU does it better or there is none. */
export const gpuDeviceForShaders = async (): Promise<GPUDevice | null> => {
  try {
    const adapter = await navigator.gpu.requestAdapter();

    // One that is made of the CPU is slower than a script that does the same on all of its cores.
    if (!adapter || adapter.info?.isFallbackAdapter) return null;

    return await requestGpuDevice(adapter);
  } catch (error) {
    console.warn('[dotlottie-web] No WebGPU for the shaders of this file:', error);

    return null;
  }
};
