import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const src = path.join(root, 'src', 'data', 'passenger-data.json');
const out = path.join(root, 'public', 'data', 'passenger-data.json');

if (fs.existsSync(src)) {
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.copyFileSync(src, out);
  console.log('Copied', src, '→', out);
} else {
  console.warn('Run npm run convert-excel first to generate src/data/passenger-data.json');
}
