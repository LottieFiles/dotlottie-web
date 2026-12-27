# @lottiefiles/dotlottie-react

## 0.23.0-next.0
### Minor Changes

- Add `autoplayScripts` and `captureInput`, for dotLottie files that hold scripts.

### Patch Changes

- Updated dependencies
  - @lottiefiles/dotlottie-web@0.86.0-next.0

## 0.22.5
### Patch Changes

- Updated dependencies [b32ed3a]
- Updated dependencies [3b78bc5]
- Updated dependencies [5674742]
  - @lottiefiles/dotlottie-web@0.85.0

## 0.22.4
### Patch Changes

- 732ae76: Apply a replacement animation loaded while the player is still starting, including a fresh worker.
- 2da08c5: Apply `speed`, `mode`, `loop`, `loopCount` and `segment`, `useFrameInterpolation` and `backgroundColor` changes made before the animation has loaded.
- cc78b4e: Apply the marker prop on mount and after a src reload.
- f3d443b: Apply the latest `stateMachineId` change when the animation finishes loading.
- Updated dependencies [1f4aa63]
- Updated dependencies [2e793a9]
- Updated dependencies [6e99f07]
- Updated dependencies [b91cd0c]
- Updated dependencies [732ae76]
- Updated dependencies [ab8d45f]
- Updated dependencies [a44a4bc]
- Updated dependencies [fbbfc4b]
- Updated dependencies [cc78b4e]
- Updated dependencies [c0e3dfd]
- Updated dependencies [92e327e]
- Updated dependencies [42421b1]
- Updated dependencies [b3d61dc]
  - @lottiefiles/dotlottie-web@0.84.0

## 0.22.3
### Patch Changes

- 9aa07ff: fix: re-apply `themeData` after the animation is reloaded (e.g. when `src` changes)

## 0.22.2
### Patch Changes

- Updated dependencies [ddb5bf0]
  - @lottiefiles/dotlottie-web@0.83.2

## 0.22.1
### Patch Changes

- Updated dependencies [e8750c7]
  - @lottiefiles/dotlottie-web@0.83.1

## 0.22.0
### Minor Changes

- ec77c1a: Pass `assetResolver` through to the player. The React, Vue, Svelte and Solid components take it as a prop, and the web component as a property. Before, it was dropped, so external assets could only be resolved with `DotLottie` directly. The worker players still ignore it.

### Patch Changes

- Updated dependencies [ec77c1a]
- Updated dependencies [ec77c1a]
- Updated dependencies [ec77c1a]
  - @lottiefiles/dotlottie-web@0.83.0

## 0.21.1
### Patch Changes

- Updated dependencies [a0a6601]
  - @lottiefiles/dotlottie-web@0.82.1

## 0.21.0
### Minor Changes

- bbf324c: Add audio volume control: a `volume` config option, `setVolume()` and a `volume` getter on `DotLottie` and `DotLottieWorker`, and a `volume` prop on the React, Vue, Svelte, Solid and web component players. It goes from 0 (muted) to 1 (full), defaults to 1, and is kept across loads.

### Patch Changes

- Updated dependencies [bbf324c]
- Updated dependencies [d8a4e9e]
- Updated dependencies [3011b70]
- Updated dependencies [211d271]
- Updated dependencies [bbf324c]
- Updated dependencies [ea7250c]
  - @lottiefiles/dotlottie-web@0.82.0

## 0.20.0
### Minor Changes

- e46482e: feat: add `DotLottieWorker.setWorkerUrl()` for CSP-compatible worker loading
  
  Ship `dist/dotlottie.worker.js` as a standalone file and add `setWorkerUrl(url)` so consumers can self-host the worker script, avoiding `worker-src: blob:` in Content-Security-Policy.
  
  Relative `src` paths are now resolved against the page before reaching the worker.

### Patch Changes

- 629eb6c: Avoid loading the initial `src` twice when the React player is mounted. Both the regular and worker players now rely on their constructor to load the first animation, while later `src` changes still call `load`.
- Updated dependencies [e46482e]
  - @lottiefiles/dotlottie-web@0.81.0

## 0.19.16
### Patch Changes

- Updated dependencies [0874fae]
- Updated dependencies [727add3]
  - @lottiefiles/dotlottie-web@0.80.0

## 0.19.15
### Patch Changes

- Updated dependencies [14aee74]
  - @lottiefiles/dotlottie-web@0.79.2

## 0.19.14
### Patch Changes

- Updated dependencies [fe796d9]
- Updated dependencies [605e8c7]
  - @lottiefiles/dotlottie-web@0.79.1

## 0.19.13
### Patch Changes

- Updated dependencies [efec4ac]
- Updated dependencies [efec4ac]
  - @lottiefiles/dotlottie-web@0.79.0

## 0.19.12
### Patch Changes

- Updated dependencies [baecf78]
  - @lottiefiles/dotlottie-web@0.78.2

## 0.19.11
### Patch Changes

- Updated dependencies [9eaf3f6]
  - @lottiefiles/dotlottie-web@0.78.1

## 0.19.10
### Patch Changes

- 3d2be0b: fix: support React StrictMode (#439, #893, #326)
- Updated dependencies [6e8c2d7]
- Updated dependencies [6e8c2d7]
- Updated dependencies [6818ad9]
- Updated dependencies [3d2be0b]
- Updated dependencies [696416a]
- Updated dependencies [6e8c2d7]
  - @lottiefiles/dotlottie-web@0.78.0

## 0.19.9
### Patch Changes

- Updated dependencies [7af326d]
  - @lottiefiles/dotlottie-web@0.77.1

## 0.19.8
### Patch Changes

- Updated dependencies [be7b01c]
- Updated dependencies [be7b01c]
- Updated dependencies [be7b01c]
  - @lottiefiles/dotlottie-web@0.77.0

## 0.19.7
### Patch Changes

- Updated dependencies [ed38eb1]
  - @lottiefiles/dotlottie-web@0.76.0

## 0.19.6
### Patch Changes

- d139ebe: Forward the `loopCount` option through the framework wrappers. Previously the React, Vue, Svelte, Solid, and Web Component wrappers never passed `loopCount` to the underlying `DotLottie` instance, so the core fell back to its default of `0` (infinite) and the animation always looped forever regardless of the configured value. The wrappers now forward `loopCount` on init, on `load()` when `src`/`data` change, and reactively when the prop changes.

## 0.19.5
### Patch Changes

- Updated dependencies [6252c99]
- Updated dependencies [e322ffb]
  - @lottiefiles/dotlottie-web@0.75.0

## 0.19.4
### Patch Changes

- Updated dependencies [9d4e54a]
  - @lottiefiles/dotlottie-web@0.74.0

## 0.19.3
### Patch Changes

- 6d2fc23: Declare `engines: { node: ">=18.17.0", npm: ">=9.5.0" }` so downstream installs run on toolchains capable of verifying npm provenance attestations.
- Updated dependencies [4c93b68]
- Updated dependencies [4c93b68]
- Updated dependencies [6d2fc23]
  - @lottiefiles/dotlottie-web@0.73.0

## 0.19.2
### Patch Changes

- Updated dependencies [a354c24]
- Updated dependencies [c0011a4]
  - @lottiefiles/dotlottie-web@0.72.1

## 0.19.1
### Patch Changes

- Updated dependencies [73046d6]
- Updated dependencies [d4df529]
  - @lottiefiles/dotlottie-web@0.72.0

## 0.19.0
### Minor Changes

- c745745: Add WebGL and WebGPU renderer support via subpath exports
  
  * `@lottiefiles/dotlottie-react/webgl` — WebGL renderer component
  * `@lottiefiles/dotlottie-react/webgpu` — WebGPU renderer component (with optional `device` prop)

### Patch Changes

- Updated dependencies [4e36cb7]
  - @lottiefiles/dotlottie-web@0.71.0

## 0.18.10
### Patch Changes

- d899344: Fixed `loadAnimation` called multiple times for the same `animationId` during rerender
- Updated dependencies [dbac41d]
- Updated dependencies [dbac41d]
  - @lottiefiles/dotlottie-web@0.70.0

## 0.18.9
### Patch Changes

- Updated dependencies [47d5995]
  - @lottiefiles/dotlottie-web@0.69.0

## 0.18.8
### Patch Changes

- Updated dependencies [e7c1c70]
- Updated dependencies [cd4365c]
  - @lottiefiles/dotlottie-web@0.68.0

## 0.18.7
### Patch Changes

- Updated dependencies [01d79c4]
  - @lottiefiles/dotlottie-web@0.67.0

## 0.18.6
### Patch Changes

- Updated dependencies [95ceb90]
  - @lottiefiles/dotlottie-web@0.66.2

## 0.18.5
### Patch Changes

- Updated dependencies [901172a]
  - @lottiefiles/dotlottie-web@0.66.1

## 0.18.4
### Patch Changes

- 0c0380d: fix: Adjust return type for React 19
- Updated dependencies [3a1736d]
- Updated dependencies [a7455a9]
  - @lottiefiles/dotlottie-web@0.66.0

## 0.18.3
### Patch Changes

- Updated dependencies [1797c60]
- Updated dependencies [1797c60]
  - @lottiefiles/dotlottie-web@0.65.0

## 0.18.2
### Patch Changes

- Updated dependencies [ced9855]
  - @lottiefiles/dotlottie-web@0.64.2

## 0.18.1
### Patch Changes

- Updated dependencies [c015630]
  - @lottiefiles/dotlottie-web@0.64.1

## 0.18.0
### Minor Changes

- 786ac3f: chore: migrate tooling to Biome, update Node/pnpm versions, and cleanup fixtures

### Patch Changes

- Updated dependencies [786ac3f]
- Updated dependencies [fe95559]
  - @lottiefiles/dotlottie-web@0.64.0

## 0.17.15

### Patch Changes

- Updated dependencies [60640e1]
  - @lottiefiles/dotlottie-web@0.63.0

## 0.17.14

### Patch Changes

- Updated dependencies [de6f1e2]
- Updated dependencies [7ab00db]
  - @lottiefiles/dotlottie-web@0.62.0

## 0.17.13

### Patch Changes

- Updated dependencies [8fc283f]
  - @lottiefiles/dotlottie-web@0.61.0

## 0.17.12

### Patch Changes

- Updated dependencies [7ad6b24]
  - @lottiefiles/dotlottie-web@0.60.0

## 0.17.11

### Patch Changes

- Updated dependencies [57d4cd8]
  - @lottiefiles/dotlottie-web@0.59.0

## 0.17.10

### Patch Changes

- Updated dependencies [d0ecda1]
  - @lottiefiles/dotlottie-web@0.58.1

## 0.17.9

### Patch Changes

- Updated dependencies [6091731]
  - @lottiefiles/dotlottie-web@0.58.0

## 0.17.8

### Patch Changes

- Updated dependencies [4bf1e54]
  - @lottiefiles/dotlottie-web@0.57.0

## 0.17.7

### Patch Changes

- Updated dependencies [3d2eed2]
  - @lottiefiles/dotlottie-web@0.56.0

## 0.17.6

### Patch Changes

- Updated dependencies [34b3f1a]
  - @lottiefiles/dotlottie-web@0.55.0

## 0.17.5

### Patch Changes

- Updated dependencies [7fc33a7]
  - @lottiefiles/dotlottie-web@0.54.1

## 0.17.4

### Patch Changes

- Updated dependencies [4f7f8c1]
  - @lottiefiles/dotlottie-web@0.54.0

## 0.17.3

### Patch Changes

- Updated dependencies [b4d63f3]
  - @lottiefiles/dotlottie-web@0.53.1

## 0.17.2

### Patch Changes

- Updated dependencies [7f87fe1]
- Updated dependencies [7f87fe1]
- Updated dependencies [7d8b5aa]
  - @lottiefiles/dotlottie-web@0.53.0

## 0.17.1

### Patch Changes

- Updated dependencies [9ffec52]
  - @lottiefiles/dotlottie-web@0.52.2

## 0.17.0

### Minor Changes

- 7c812dc: feat: add stateMachineId and stateMachineConfig props

## 0.16.4

### Patch Changes

- Updated dependencies [11b1fc1]
  - @lottiefiles/dotlottie-web@0.52.1

## 0.16.3

### Patch Changes

- Updated dependencies [0a5dd40]
  - @lottiefiles/dotlottie-web@0.52.0

## 0.16.2

### Patch Changes

- Updated dependencies [30c6770]
  - @lottiefiles/dotlottie-web@0.51.2

## 0.16.1

### Patch Changes

- Updated dependencies [f353c46]
  - @lottiefiles/dotlottie-web@0.51.1

## 0.16.0

### Minor Changes

- 21239a9: chore: update React and TypeScript type definitions to version 19

### Patch Changes

- Updated dependencies [e72e6e8]
- Updated dependencies [bfac3c6]
  - @lottiefiles/dotlottie-web@0.51.0

## 0.15.2

### Patch Changes

- Updated dependencies [7090211]
  - @lottiefiles/dotlottie-web@0.50.2

## 0.15.1

### Patch Changes

- Updated dependencies [43ebcec]
  - @lottiefiles/dotlottie-web@0.50.1

## 0.15.0

### Minor Changes

- a01796d: refactor: Replace manual event dispatching with WASM CallbackObserver integration

### Patch Changes

- 1744a2c: chore: add `sideEffects: false` flag to `package.json` to allow tree shaking
- Updated dependencies [a01796d]
- Updated dependencies [41dff2e]
- Updated dependencies [5bd67a5]
- Updated dependencies [a01796d]
- Updated dependencies [a01796d]
- Updated dependencies [1744a2c]
  - @lottiefiles/dotlottie-web@0.50.0

## 0.14.4

### Patch Changes

- Updated dependencies [e3c09bb]
  - @lottiefiles/dotlottie-web@0.49.0

## 0.14.3

### Patch Changes

- Updated dependencies [950ad52]
  - @lottiefiles/dotlottie-web@0.48.0

## 0.14.3-pre.0

### Patch Changes

- Updated dependencies [f40ebdc]
  - @lottiefiles/dotlottie-web@0.48.0-pre.0

## 0.14.2

### Patch Changes

- Updated dependencies [93bae08]
- Updated dependencies [ff1cb3a]
  - @lottiefiles/dotlottie-web@0.47.0

## 0.14.1

### Patch Changes

- Updated dependencies [b78ac03]
  - @lottiefiles/dotlottie-web@0.46.0

## 0.14.0

### Minor Changes

- 6c07dae: chore: update dotlottie-rs WASM bindings to v0.1.42
- 6c07dae: fix: dotLottie.totalframes return correct Lottie total frames count

### Patch Changes

- Updated dependencies [8e8ed12]
- Updated dependencies [6c07dae]
- Updated dependencies [6c07dae]
- Updated dependencies [6c07dae]
  - @lottiefiles/dotlottie-web@0.45.0

## 0.13.5

### Patch Changes

- Updated dependencies [57d4e8a]
- Updated dependencies [3320fe2]
- Updated dependencies [57d4e8a]
  - @lottiefiles/dotlottie-web@0.44.0

## 0.13.4

### Patch Changes

- Updated dependencies [59f4ce4]
- Updated dependencies [ce0d9a2]
  - @lottiefiles/dotlottie-web@0.43.0

## 0.13.3

### Patch Changes

- Updated dependencies [faaf25e]
- Updated dependencies [4ffcae2]
- Updated dependencies [faaf25e]
  - @lottiefiles/dotlottie-web@0.42.0

## 0.13.2

### Patch Changes

- 956eedb: fix: TypeError caused by passing empty or incomplete `layout` props to `DotLottieReact` component
- Updated dependencies [956eedb]
  - @lottiefiles/dotlottie-web@0.41.0

## 0.13.1

### Patch Changes

- Updated dependencies [7e6b460]
- Updated dependencies [7e6b460]
  - @lottiefiles/dotlottie-web@0.40.2

## 0.13.0

### Minor Changes

- 1c925ce: chore(build): create bundler-free ESM distribution

## 0.12.3

### Patch Changes

- Updated dependencies [5b6ec2f]
  - @lottiefiles/dotlottie-web@0.40.1

## 0.12.2

### Patch Changes

- Updated dependencies [a68c984]
- Updated dependencies [9d67d22]
  - @lottiefiles/dotlottie-web@0.40.0

## 0.12.1

### Patch Changes

- c388ed6: fix: add missing layout prop
- Updated dependencies [8ef9888]
- Updated dependencies [1ee4ce9]
  - @lottiefiles/dotlottie-web@0.39.0

## 0.12.0

### Minor Changes

- 2c48dbf: refactor: abstract common functionality between `DotLottieReact` and `DotLottieReactWorker` to reduce bundle
  size
- 003e7b1: feat: React v19 upgrade

### Patch Changes

- 2c48dbf: fix: dotLottie instance instantiation and cleanup in React `StrictMode` for both `DotLottieReact` and
  `DotLottieReactWorker` components

## 0.11.1

### Patch Changes

- Updated dependencies [fa72f98]
  - @lottiefiles/dotlottie-web@0.38.2

## 0.11.0

### Minor Changes

- fb3ba0f: chore(react): update JSX transform to "react-jsx" and drop React 16 support

### Patch Changes

- Updated dependencies [898084e]
- Updated dependencies [de079cc]
- Updated dependencies [30ff412]
  - @lottiefiles/dotlottie-web@0.38.1

## 0.10.1

### Patch Changes

- Updated dependencies [4be7253]
- Updated dependencies [4be7253]
- Updated dependencies [4be7253]
  - @lottiefiles/dotlottie-web@0.38.0

## 0.10.0

### Minor Changes

- 0d65643: feat: updated dotLottie-rs wasm bindings to v0.1.33 which includes the new v2 dotLottiespecs and theming
  support. feat: Added `setSlots` methods to `DotLottie` class to set lottie slots in runtime. feat: Added `themeId`
  prop to the `DotLottie` class config to initially load a .lottie with a specific theme. feat: Added `resetTheme`
  method to the `DotLottie` class to reset the theme to the default one.

  BREAKING CHANGE:

  - DotLottie's `loadTheme` method is no longer supported, use `setTheme` instead.
  - DotLottie's `setThemeData` method is no longer supported, use `setThemeData` instead.

### Patch Changes

- Updated dependencies [0d65643]
  - @lottiefiles/dotlottie-web@0.37.0

## 0.9.3-beta.9

### Patch Changes

- Updated dependencies [9ed1a99]
  - @lottiefiles/dotlottie-web@0.37.0-beta.9

## 0.9.3-beta.8

### Patch Changes

- Updated dependencies [c0927ea]
  - @lottiefiles/dotlottie-web@0.37.0-beta.8

## 0.9.3-beta.7

### Patch Changes

- Updated dependencies [989a447]
  - @lottiefiles/dotlottie-web@0.37.0-beta.7

## 0.9.3-beta.6

### Patch Changes

- Updated dependencies [6a6db41]
  - @lottiefiles/dotlottie-web@0.37.0-beta.6

## 0.9.3-beta.5

### Patch Changes

- Updated dependencies [5192b23]
  - @lottiefiles/dotlottie-web@0.37.0-beta.5

## 0.9.3-beta.4

### Patch Changes

- Updated dependencies [7ef3025]
  - @lottiefiles/dotlottie-web@0.37.0-beta.4

## 0.9.3-beta.3

### Patch Changes

- Updated dependencies [0dcc26c]
  - @lottiefiles/dotlottie-web@0.37.0-beta.3

## 0.9.3

### Patch Changes

- 10670ee: added provenance to all packages
- Updated dependencies [10670ee]
  - @lottiefiles/dotlottie-web@0.36.1

## 0.9.2

### Patch Changes

- Updated dependencies [26f4be4]
  - @lottiefiles/dotlottie-web@0.36.0

## 0.9.1

### Patch Changes

- Updated dependencies [f0e751d]
  - @lottiefiles/dotlottie-web@0.35.0

## 0.9.0

### Minor Changes

- 40b19ef: chore: update build target from ES2020 to ES2015

### Patch Changes

- Updated dependencies [40b19ef]
  - @lottiefiles/dotlottie-web@0.34.0

## 0.8.12

### Patch Changes

- Updated dependencies [8540831]
  - @lottiefiles/dotlottie-web@0.33.0

## 0.8.11

### Patch Changes

- Updated dependencies [1900885]
- Updated dependencies [b7148b9]
  - @lottiefiles/dotlottie-web@0.32.0

## 0.8.10

### Patch Changes

- Updated dependencies [dd70edf]
  - @lottiefiles/dotlottie-web@0.31.1

## 0.8.9

### Patch Changes

- Updated dependencies [03311db]
- Updated dependencies [e34ac54]
- Updated dependencies [8e6f572]
  - @lottiefiles/dotlottie-web@0.31.0

## 0.8.8

### Patch Changes

- Updated dependencies [04fc781]
  - @lottiefiles/dotlottie-web@0.30.3

## 0.8.7

### Patch Changes

- 18f8015: fix(react): 🐛 "Worker is not defined" error in Next.js SSR

## 0.8.6

### Patch Changes

- Updated dependencies [8419a48]
  - @lottiefiles/dotlottie-web@0.30.2

## 0.8.5

### Patch Changes

- Updated dependencies [78bb656]
  - @lottiefiles/dotlottie-web@0.30.1

## 0.8.4

### Patch Changes

- Updated dependencies [77a56bc]
  - @lottiefiles/dotlottie-web@0.30.0

## 0.8.3

### Patch Changes

- b4c4c6b: fix: 🐛 temporarily disable unstable partial canvas rendering optimization in dotLottie-web wrappers

## 0.8.2

### Patch Changes

- Updated dependencies [d942dd2]
  - @lottiefiles/dotlottie-web@0.29.2

## 0.8.1

### Patch Changes

- Updated dependencies [dc66e8e]
  - @lottiefiles/dotlottie-web@0.29.1

## 0.8.0

### Minor Changes

- eebb307: feat(react): 🎸 add DotLottieWorkerReact component

### Patch Changes

- Updated dependencies [400c333]
- Updated dependencies [ca7bb5a]
  - @lottiefiles/dotlottie-web@0.29.0

## 0.7.2

### Patch Changes

- Updated dependencies [1d26a93]
  - @lottiefiles/dotlottie-web@0.28.0

## 0.7.1

### Patch Changes

- e7a7829: fix: 🐛 remove the unncessary intersection observer debounce
- 8cdff81: fix(react): 🐛 container gap at the bottom
- Updated dependencies [6e15246]
  - @lottiefiles/dotlottie-web@0.27.0

## 0.7.0

### Minor Changes

- f0226ec: **Feature Update: 🎸 Add optional `animationId`, `themeId`, and `themeData` props to `DotLottieReact`
  component**

  We are excited to introduce new optional props to the `DotLottieReact` component: `animationId`, `themeId`, and
  `themeData`.

  **New Features:**

  - **`animationId`**: Allows you to specify and render a particular animation from a `.lottie` file containing multiple
    animations.
  - **`themeId`**: Enables the application of a particular theme from the loaded `.lottie` file to the currently active
    animation.
  - **`themeData`**: Allows you to pass custom theme data to the currently active animation.

  **Usage Example:**

  ```jsx
  import { DotLottieReact } from '@lottiefiles/dotlottie-react';
  import React, { useState, useEffect } from 'react';

  const App = () => {
    const [dotLottie, setDotLottie] = useState(null);
    const [animations, setAnimations] = useState([]);
    const [themes, setThemes] = useState([]);
    const [currentThemeId, setCurrentThemeId] = useState('');
    const [currentAnimationId, setCurrentAnimationId] = useState('');

    useEffect(() => {
      const onLoad = () => {
        if (dotLottie) {
          setAnimations(dotLottie.manifest.animations || []);
          setThemes(dotLottie.manifest.themes || []);
          setCurrentAnimationId(dotLottie.activeAnimationId);
          setCurrentThemeId(dotLottie.activeThemeId);
        }
      };

      dotLottie?.addEventListener('load', onLoad);

      return () => {
        dotLottie?.removeEventListener('load', onLoad);
      };
    }, [dotLottie]);

    return (
      <div>
        <DotLottieReact dotLottieRefCallback={setDotLottie} animationId={currentAnimationId} />
        <label>Theme:</label>
        {currentThemeId && (
          <select value={currentThemeId} onChange={(e) => setCurrentThemeId(e.target.value)}>
            {themes.map((theme) => (
              <option key={theme.id} value={theme.id}>
                {theme.id}
              </option>
            ))}
          </select>
        )}
        <label>Animation:</label>
        {currentAnimationId && (
          <select value={currentAnimationId} onChange={(e) => setCurrentAnimationId(e.target.value)}>
            {animations.map((animation) => (
              <option key={animation.id} value={animation.id}>
                {animation.id}
              </option>
            ))}
          </select>
        )}
      </div>
    );
  };
  ```

- a564ff0: perf(react): ⚡️ render only visible canvas area

  This update optimizes the rendering performance by ensuring that only the visible portion of the canvas is rendered,
  utilizing the dotlottie-web `setViewport` API.

  > Note: No changes are required for existing usage. The optimization is applied internally within the `DotLottieReact`
  > component.

### Patch Changes

- Updated dependencies [ba46fd1]
- Updated dependencies [d7c2c20]
  - @lottiefiles/dotlottie-web@0.26.0

## 0.6.5

### Patch Changes

- Updated dependencies [5b942aa]
  - @lottiefiles/dotlottie-web@0.25.0

## 0.6.4

### Patch Changes

- a79c540: fix(react): 🐛 dotlottieRefCallback null instance in strict mode
- Updated dependencies [663fab2]
- Updated dependencies [b72a4d7]
  - @lottiefiles/dotlottie-web@0.24.0

## 0.6.3

### Patch Changes

- Updated dependencies [6bb8561]
  - @lottiefiles/dotlottie-web@0.23.2

## 0.6.2

### Patch Changes

- Updated dependencies [91be7a1]
  - @lottiefiles/dotlottie-web@0.23.1

## 0.6.1

### Patch Changes

- 2913555: fix(react): 🐛 avoid creating browser-specific objects in SSR environment
- Updated dependencies [6d7673a]
- Updated dependencies [274868e]
- Updated dependencies [64214f7]
- Updated dependencies [274868e]
  - @lottiefiles/dotlottie-web@0.23.0

## 0.6.0

### Minor Changes

- e739e6e: feat: 🎸 enable self-hosting of WASM in dotlottie-web wrappers
- f879652: feat(react): 🎸 optimize animation playback based on initial visibility

## 0.5.9

### Patch Changes

- Updated dependencies [80fe2f1]
  - @lottiefiles/dotlottie-web@0.22.0

## 0.5.8

### Patch Changes

- Updated dependencies [6b394ca]
  - @lottiefiles/dotlottie-web@0.21.1

## 0.5.7

### Patch Changes

- Updated dependencies [fe68ad3]
  - @lottiefiles/dotlottie-web@0.21.0

## 0.5.6

### Patch Changes

- Updated dependencies [9e7a046]
  - @lottiefiles/dotlottie-web@0.20.2

## 0.5.5

### Patch Changes

- f91a4d6: chore: 🤖 remove node version check from package.json
- Updated dependencies [f91a4d6]
  - @lottiefiles/dotlottie-web@0.20.1

## 0.5.4

### Patch Changes

- Updated dependencies [aa102b0]
- Updated dependencies [aa102b0]
  - @lottiefiles/dotlottie-web@0.20.0

## 0.5.3

### Patch Changes

- Updated dependencies [0672481]
  - @lottiefiles/dotlottie-web@0.19.0

## 0.5.2

### Patch Changes

- Updated dependencies [bcd014b]
  - @lottiefiles/dotlottie-web@0.18.1

## 0.5.1

### Patch Changes

- Updated dependencies [65c0b29]
  - @lottiefiles/dotlottie-web@0.18.0

## 0.5.0

### Minor Changes

- 27174c5: feat: 🎸 add `marker` prop

## 0.4.0

### Minor Changes

- 51ff0e9: refactor: 💡 rename `segments` to `segment`

### Patch Changes

- Updated dependencies [51ff0e9]
- Updated dependencies [51ff0e9]
  - @lottiefiles/dotlottie-web@0.17.0

## 0.3.2

### Patch Changes

- Updated dependencies [0e521aa]
- Updated dependencies [0e521aa]
- Updated dependencies [0e521aa]
  - @lottiefiles/dotlottie-web@0.16.0

## 0.3.1

### Patch Changes

- Updated dependencies [7f659f7]
  - @lottiefiles/dotlottie-web@0.15.0

## 0.3.0

### Minor Changes

- 5d4f3ea: feat: 🎸 Added `autoResizeCanvas` prop to enable control over the canvas resizing behavior

## 0.2.6

### Patch Changes

- Updated dependencies [b5463d5]
  - @lottiefiles/dotlottie-web@0.14.1

## 0.2.5

### Patch Changes

- Updated dependencies [7e0890a]
- Updated dependencies [7e0890a]
  - @lottiefiles/dotlottie-web@0.14.0

## 0.2.4

### Patch Changes

- Updated dependencies [e2da7cf]
- Updated dependencies [e2da7cf]
- Updated dependencies [e2da7cf]
  - @lottiefiles/dotlottie-web@0.13.0

## 0.2.4-beta.1

### Patch Changes

- Updated dependencies [e9fdc3a]
  - @lottiefiles/dotlottie-web@0.13.0-beta.1

## 0.2.4

### Patch Changes

- Updated dependencies [09116cb]
  - @lottiefiles/dotlottie-web@0.12.4

## 0.2.4-beta.0

### Patch Changes

- Updated dependencies [4810361]
- Updated dependencies [4810361]
  - @lottiefiles/dotlottie-web@0.13.0-beta.0

## 0.2.3

### Patch Changes

- Updated dependencies [cd3292e]
  - @lottiefiles/dotlottie-web@0.12.3

## 0.2.2

### Patch Changes

- Updated dependencies [7b2b596]
  - @lottiefiles/dotlottie-web@0.12.2

## 0.2.1

### Patch Changes

- Updated dependencies [1ed6c7c]
- Updated dependencies [b0ca50e]
  - @lottiefiles/dotlottie-web@0.12.1

## 0.2.0

### Minor Changes

- 121474d: feat: add `playOnHover` prop
- 121474d: feat: reactivity of DotLottieReact component props

### Patch Changes

- 121474d: chore: bundle the esm build artifacts to work with webpack
- 121474d: fix: debounce resize\&intersection observers callbacks
- 121474d: fix: stability of dotLottieRefCallback prop using useStableCallback hooks
- Updated dependencies [121474d]
- Updated dependencies [121474d]
- Updated dependencies [121474d]
- Updated dependencies [121474d]
  - @lottiefiles/dotlottie-web@0.12.0

## 0.1.2

### Patch Changes

- Updated dependencies [63333c5]
- Updated dependencies [c135278]
- Updated dependencies [11c7ae5]
- Updated dependencies [fb3eeeb]
  - @lottiefiles/dotlottie-web@0.11.1

## 0.1.1

### Patch Changes

- Updated dependencies [495a3d5]
- Updated dependencies [13a5217]
- Updated dependencies [495a3d5]
- Updated dependencies [495a3d5]
  - @lottiefiles/dotlottie-web@0.11.0

## 0.1.0

### Minor Changes

- a255b96: \* feat: 🎸 freeze animation when hidden
  - feat: 🎸 automatically resize the canvas drawing surface when the canvas element is resized

### Patch Changes

- Updated dependencies [e57fbac]
- Updated dependencies [8732113]
  - @lottiefiles/dotlottie-web@0.10.0
