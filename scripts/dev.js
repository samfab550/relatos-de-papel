// Arranca a la vez el servidor Node (API + data/) y Vite (front con recarga en caliente).
// Vite reenvía /api y /uploads al servidor (ver vite.config.js).
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const vite = path.join(root, 'node_modules', 'vite', 'bin', 'vite.js');
const procesos = [
  spawn(process.execPath, ['--watch-path=server', 'server/index.js'], { cwd: root, stdio: 'inherit', env: { ...process.env, PORT: process.env.API_PORT || '3000' } }),
  spawn(process.execPath, [vite], { cwd: root, stdio: 'inherit' }),
];
const parar = () => { procesos.forEach(p => p.kill()); process.exit(); };
process.on('SIGINT', parar);
process.on('SIGTERM', parar);
procesos.forEach(p => p.on('exit', code => { if (code) parar(); }));
