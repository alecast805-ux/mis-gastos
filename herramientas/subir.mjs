// Compila la app en la nube de Expo y la envía a App Store Connect. No hace falta tener git ni un Mac.
import { spawnSync } from 'node:child_process';

const r = spawnSync('npx --yes eas-cli@latest build --platform ios --profile production --auto-submit', {
  stdio: 'inherit',
  shell: true,
  env: { ...process.env, EAS_NO_VCS: '1' },
});
process.exit(r.status ?? 1);
