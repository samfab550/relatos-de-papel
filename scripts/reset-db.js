// Restaura la base de datos única con los datos de ejemplo (data/seed.json → data/db.json).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const data = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'data');
fs.copyFileSync(path.join(data, 'seed.json'), path.join(data, 'db.json'));
console.log('data/db.json restaurado desde data/seed.json');
