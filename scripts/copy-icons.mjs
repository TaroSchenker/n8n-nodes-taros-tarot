import fs from 'node:fs';
import path from 'node:path';

const src = path.resolve('nodes/TarosTarot/tarosTarot.svg');
const destDir = path.resolve('dist/nodes/TarosTarot');
const dest = path.join(destDir, 'tarosTarot.svg');

fs.mkdirSync(destDir, { recursive: true });
fs.copyFileSync(src, dest);
console.log('Copied SVG icon to', dest);
