import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const [command = 'build', ...extraArgs] = process.argv.slice(2);
const rootDir = process.cwd();
const nextCli = require.resolve('next/dist/bin/next');

function canUseNativeSwc() {
  if (process.platform !== 'win32') return true;
  const archDir = process.arch === 'arm64' ? 'win32-arm64-msvc' : 'win32-x64-msvc';
  const nodeBinary = path.join(rootDir, 'node_modules', '@next', `swc-${archDir}`, `next-swc.${archDir}.node`);
  if (!fs.existsSync(nodeBinary)) return false;
  try {
    require(nodeBinary);
    return true;
  } catch {
    return false;
  }
}

const env = { ...process.env };
const args = [nextCli, command, ...extraArgs];

if ((command === 'build' || command === 'dev') && !canUseNativeSwc()) {
  const wasmDir = path.join(rootDir, 'node_modules', '@next', 'swc-wasm-nodejs');
  if (fs.existsSync(path.join(wasmDir, 'wasm.js'))) {
    env.NEXT_TEST_WASM_DIR = wasmDir;
    if (!args.includes('--webpack')) {
      args.push('--webpack');
    }
    console.log(`[run-next] Native SWC unavailable under host policy; using @next/swc-wasm-nodejs + --webpack`);
  }
}

const result = spawnSync(process.execPath, args, {
  stdio: 'inherit',
  env,
});

process.exit(result.status ?? 1);
