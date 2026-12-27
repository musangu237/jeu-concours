// npm run enseignant / npm run admin : ouvre une des deux applications dans le navigateur, en version de test.
// Marche dans l'invite de commande Windows, où « VARIABLE=valeur commande » n'existe pas.
const { spawnSync } = require('child_process');
const appli = process.argv[2] === 'admin' ? 'admin' : 'enseignant';
const env = { ...process.env, EXPO_PUBLIC_DATA_MODE: 'demo', EXPO_PUBLIC_APPLI: appli };
const args = process.argv.includes('--construire') ? ['export', '--platform', 'web', '--clear', '--output-dir', `dist/${appli}`] : ['start', '--web', '--clear'];
process.exit(spawnSync('npx', ['expo', ...args], { stdio: 'inherit', env, shell: true }).status ?? 1);
