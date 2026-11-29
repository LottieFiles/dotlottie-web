---
"@lottiefiles/dotlottie-web": minor
---

Drop the CommonJS build. The package and its `/webgl` and `/webgpu` subpaths are now ESM only.

If you `require('@lottiefiles/dotlottie-web')`, switch to `import`, or use Node 20.19+ / 22.12+, which can `require()` ESM.

- Jest in CommonJS mode needs a transform for this package, or ESM mode.
- TypeScript with `module: node16` or `node18` reports TS1479 when a CommonJS file imports it. Use `node20`, `nodenext` or `bundler`.
