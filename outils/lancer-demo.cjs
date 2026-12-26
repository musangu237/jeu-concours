// npm run demo : fabrique la version navigateur de démonstration.
// Marche dans l'invite de commande Windows, où « VARIABLE=valeur commande » n'existe pas.
const { spawnSync } = require('child_process');
const env = { ...process.env, EXPO_PUBLIC_DATA_MODE: 'demo' };
const args = process.argv.includes('--construire') ? ['export', '--platform', 'web', '--output-dir', 'dist/demo'] : ['start', '--web'];
process.exit(spawnSync('npx', ['expo', ...args], { stdio: 'inherit', env, shell: true }).status ?? 1);
