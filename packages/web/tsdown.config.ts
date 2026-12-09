import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { defineConfig, type UserConfig } from 'tsdown';

import { buildWorkerCode, pluginInlineWorker } from './rolldown-plugins/plugin-inline-worker.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const pkg = JSON.parse(fs.readFileSync(path.resolve(__dirname, 'package.json'), 'utf-8'));

const sharedConfig: UserConfig = {
  format: ['esm'],
  dts: true,
  minify: true,
  sourcemap: true,
  platform: 'neutral',
  target: ['es2020', 'node18'],
  tsconfig: 'tsconfig.build.json',
  define: {
    __PACKAGE_VERSION__: JSON.stringify(pkg.version),
    __PACKAGE_NAME__: JSON.stringify(pkg.name),
  },
  plugins: [pluginInlineWorker(pkg)],
};

export default [
  defineConfig({
    ...sharedConfig,
    entry: { index: './src/index.ts' },
    onSuccess: async () => {
      const dir = path.resolve(__dirname, 'dist');

      await fs.promises.mkdir(dir, { recursive: true });
      await fs.promises.copyFile(
        path.resolve(__dirname, 'src/core/dotlottie-player.wasm'),
        path.resolve(dir, 'dotlottie-player.wasm'),
      );

      // Build the worker script as a standalone file for CSP-compatible self-hosting.
      const workerCode = await buildWorkerCode(path.resolve(__dirname, 'src/worker/dotlottie.worker.ts'), pkg);

      await fs.promises.writeFile(path.resolve(dir, 'dotlottie.worker.js'), workerCode);
    },
  }),
  defineConfig({
    ...sharedConfig,
    entry: { 'webgl/index': './src/webgl/index.ts' },
    onSuccess: async () => {
      const dir = path.resolve(__dirname, 'dist/webgl');

      await fs.promises.mkdir(dir, { recursive: true });
      await fs.promises.copyFile(
        path.resolve(__dirname, 'src/webgl/dotlottie-player.wasm'),
        path.resolve(dir, 'dotlottie-player.wasm'),
      );
    },
  }),
  defineConfig({
    ...sharedConfig,
    entry: { 'webgpu/index': './src/webgpu/index.ts' },
    onSuccess: async () => {
      const dir = path.resolve(__dirname, 'dist/webgpu');

      await fs.promises.mkdir(dir, { recursive: true });
      await fs.promises.copyFile(
        path.resolve(__dirname, 'src/webgpu/dotlottie-player.wasm'),
        path.resolve(dir, 'dotlottie-player.wasm'),
      );
    },
  }),
  defineConfig({
    ...sharedConfig,
    entry: { 'next/index': './src/next/index.ts' },
    onSuccess: async () => {
      const dir = path.resolve(__dirname, 'dist/next');

      await fs.promises.mkdir(dir, { recursive: true });
      await fs.promises.copyFile(
        path.resolve(__dirname, 'src/next/core/dotlottie-player.wasm'),
        path.resolve(dir, 'dotlottie-player.wasm'),
      );
    },
  }),
];
