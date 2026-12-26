declare module '*.lottie?url' {
  const value: string;
  export default value;
}

declare module '*.json?url' {
  const value: string;
  export default value;
}

declare module '*.wasm?url' {
  const value: string;
  export default value;
}

declare module '*?worker&inline' {
  class InlineWorker extends Worker {
    public constructor();
  }
  export default InlineWorker;
}

// Its own types are not found with moduleResolution=node10.
declare module 'vitest/browser' {
  export * from '@vitest/browser/context';
}

declare var __PACKAGE_NAME__: string;
declare var __PACKAGE_VERSION__: string;
declare var __dotLottieWorkerUrl: string | undefined;
