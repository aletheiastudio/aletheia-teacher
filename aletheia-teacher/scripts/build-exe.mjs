import { spawnSync } from 'node:child_process';

function runStep(label, command, args, extraEnv = {}) {
  console.log(`\n==> ${label}`);
  const result = spawnSync(command, args, {
    stdio: 'inherit',
    shell: true,
    env: {
      ...process.env,
      ...extraEnv,
    },
  });

  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

runStep('TypeScript check (Clean Production Mode)', 'npx', ['tsc', '-b'], {
  VITE_DEMO_MODE: 'false',
});
runStep('Vite production build (VITE_DEMO_MODE=false)', 'npx', ['vite', 'build'], {
  VITE_DEMO_MODE: 'false',
});
runStep('Electron Builder Windows .exe packaging (0.2.0-beta.7)', 'npx', [
  'electron-builder',
  '--win',
  '--publish',
  'never',
]);
