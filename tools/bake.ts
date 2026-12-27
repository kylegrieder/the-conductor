import { createCanvas } from '@napi-rs/canvas';
import { mkdirSync, writeFileSync } from 'node:fs';
import { unpackMap } from '../page/map/packed-map';
import packed from '../page/map/resort.json';
import { paintShade, paintLamplight } from '../page/scene/ground-paint';
import { createZones } from '../page/scene/zones';

const map = unpackMap(packed);
const canvas = () => createCanvas(480, 750) as unknown as HTMLCanvasElement;
mkdirSync('page/generated', { recursive: true });
for (const [name, texture] of Object.entries({
    shade: paintShade(map, canvas),
    lamps: paintLamplight(map, createZones(map), canvas),
})) {
    const image = texture.image as import('@napi-rs/canvas').Canvas;
    writeFileSync(`page/generated/${name}.webp`, image.toBuffer('image/webp', 75));
}
