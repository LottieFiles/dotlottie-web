import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';

const here = import.meta.dirname;
const out = join(here, '../../../fixtures/scripting-examples');
const target = process.env.CARGO_TARGET_DIR ?? join(here, 'target');
const all = readdirSync(join(here, 'examples'));
const chosen = process.argv.slice(2);
const names = chosen.length > 0 ? chosen : all;

const run = (command, args, options) => execFileSync(command, args, { cwd: here, stdio: 'inherit', ...options });

const toolchain = readFileSync(join(here, 'rust-toolchain.toml'), 'utf8').match(/channel = "(.+)"/u)[1];

const flags = [
  '-Zunstable-options',
  '-Cpanic=immediate-abort',
  '-Zlocation-detail=none',
  '-Zfmt-debug=none',
  `--remap-path-prefix=${homedir()}=home`,
];

run(
  'rustup',
  [
    'run',
    toolchain,
    'cargo',
    'build',
    '--release',
    '-Zbuild-std=std,panic_abort',
    '--target=wasm32-unknown-unknown',
    `--target-dir=${target}`,
    ...names.map((name) => `--example=${name}`),
  ],
  { env: { ...process.env, RUSTFLAGS: flags.join(' ') } },
);

const features = [
  'bulk-memory',
  'nontrapping-float-to-int',
  'sign-ext',
  'mutable-globals',
  'multivalue',
  'reference-types',
];

const small = (wgsl) =>
  wgsl
    .replace(/\/\/.*$/gmu, '')
    .replace(/\s+/gu, ' ')
    .replace(/ ?([{}();,:]) ?/gu, '$1')
    .trim();

mkdirSync(out, { recursive: true });

for (const name of names) {
  const folder = mkdtempSync(join(tmpdir(), 'scripting-'));
  const built = join(target, 'wasm32-unknown-unknown/release/examples', `${name}.wasm`);
  const wasm = join(folder, 'w', `${name}.wasm`);
  const file = join(out, `${name}.lottie`);

  cpSync(join(here, 'examples', name, 'lottie'), folder, { recursive: true });
  mkdirSync(join(folder, 'w'));
  run('wasm-tools', ['strip', '--all', built, '-o', wasm]);
  run('wasm-opt', ['-Oz', '--converge', ...features.map((feature) => `--enable-${feature}`), wasm, '-o', wasm]);

  for (const path of readdirSync(folder, { recursive: true })) {
    const at = join(folder, path);
    if (!statSync(at).isFile()) continue;
    if (path.endsWith('.wgsl')) writeFileSync(at, small(readFileSync(at, 'utf8')));
    if (path.endsWith('.json')) writeFileSync(at, JSON.stringify(JSON.parse(readFileSync(at, 'utf8'))));
    if (readFileSync(at).includes(homedir())) throw new Error(`${name}: ${path} has a path of this computer in it`);
  }

  rmSync(file, { force: true });
  run('zip', ['-q', '-9', '-X', '-D', '-r', file, '.'], { cwd: folder });
  rmSync(folder, { recursive: true });
  console.log(`${name} ${(statSync(file).size / 1000).toFixed(1)} KB`);
}
