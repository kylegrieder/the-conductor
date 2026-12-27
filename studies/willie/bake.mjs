// Writes the drawings and their timing; run it only after changing poses.mjs, because it replaces the cels.
import { writeFileSync } from 'node:fs';
import { svg } from './draw.mjs';
import { CELS, HOLDS } from './poses.mjs';

const at = (path) => new URL(path, import.meta.url);
CELS.forEach(([, pose], i) =>
    writeFileSync(at(`./cels/${String(i + 1).padStart(2, '0')}.svg`), svg(pose)),
);
writeFileSync(
    at('./timing.json'),
    `${JSON.stringify({ fps: 24, holds: HOLDS, names: CELS.map(([name]) => name) }, null, 4)}\n`,
);
console.log(CELS.length, 'cels');
