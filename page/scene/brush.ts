import {
    CanvasTexture,
    DataTexture,
    LinearFilter,
    LinearMipmapLinearFilter,
    type Texture,
} from 'three';

import type { Flat } from '../map/types';
import type { Lamplight, Pool } from './lamplight';
import { LAMPED, PAINTED } from './materials';
import { points } from './outline';

export type Brush = CanvasRenderingContext2D;

export const PLAZA_LIGHT = '#4a3218';

interface Area {
    readonly x: number;
    readonly z: number;
    readonly width: number;
    readonly depth: number;
}

function drawn(area: Area, scale: number, background: string, draw: (brush: Brush) => void): Brush {
    const canvas = document.createElement('canvas');
    canvas.width = area.width * scale;
    canvas.height = area.depth * scale;
    // Chrome empties a canvas that is kept on the graphics chip when that chip's process restarts
    const brush = canvas.getContext('2d', { willReadFrequently: true });
    if (!brush) throw new Error('This browser cannot paint the ground');
    brush.fillStyle = background;
    brush.fillRect(0, 0, canvas.width, canvas.height);
    brush.setTransform(scale, 0, 0, scale, -area.x * scale, -area.z * scale);
    brush.lineJoin = 'round';
    brush.lineCap = 'round';
    draw(brush);
    return brush;
}

const pixelsOf = (brush: Brush) =>
    brush.getImageData(0, 0, brush.canvas.width, brush.canvas.height);

export function paint(scale: number, background: string, draw: (brush: Brush) => void): Texture {
    const { canvas } = drawn(PAINTED, scale, background, draw);
    const texture = new CanvasTexture(canvas);
    texture.flipY = false;
    texture.anisotropy = 8;
    // Tens of megabytes, which nobody looks at again once the graphics card has the picture.
    texture.onUpdate = () => (canvas.width = canvas.height = 1);
    return texture;
}

function trace(brush: Brush, line: Flat): void {
    brush.beginPath();
    points(line).forEach(({ x, y }) => brush.lineTo(x, y));
}

export function stroke(brush: Brush, line: Flat, width: number, colour: string): void {
    trace(brush, line);
    brush.lineWidth = width;
    brush.strokeStyle = colour;
    brush.stroke();
}

export function fill(
    brush: Brush,
    outline: Flat,
    colour: string,
    holes: readonly Flat[] = [],
): void {
    trace(brush, outline);
    brush.closePath();
    for (const hole of holes) {
        points(hole).forEach(({ x, y }, i) => (i ? brush.lineTo(x, y) : brush.moveTo(x, y)));
        brush.closePath();
    }
    brush.fillStyle = colour;
    brush.fill('evenodd');
}

const LAMP_SCALE = 5;

function paintPool(brush: Brush, { x, z, reach }: Pool, inner: string, outer: string): void {
    const pool = brush.createRadialGradient(x, z, 0, x, z, reach);
    pool.addColorStop(0, inner);
    pool.addColorStop(1, outer);
    brush.fillStyle = pool;
    brush.fillRect(x - reach, z - reach, reach * 2, reach * 2);
}

const byte = (share: number) =>
    Math.round(share * 255)
        .toString(16)
        .padStart(2, '0');

export function paintLamplight(
    { paths, plazas, pools, decks = [] }: Lamplight,
    scale = LAMP_SCALE,
): Texture {
    const light = drawn(LAMPED, scale, '#000000', (brush) => {
        brush.globalCompositeOperation = 'lighter';
        for (const { line, strokes } of paths)
            for (const [width, colour] of strokes) stroke(brush, line, width, colour);
        plazas.forEach((plaza) => fill(brush, plaza, PLAZA_LIGHT));
        for (const pool of pools)
            paintPool(brush, pool, `${pool.colour}${byte(pool.strength)}`, `${pool.colour}00`);
    });
    const height = drawn(LAMPED, scale, '#000000', (brush) => {
        brush.globalCompositeOperation = 'lighten';
        for (const pool of pools) {
            const level = byte(pool.high ?? 0);
            if (pool.high) paintPool(brush, pool, `#${level}${level}${level}`, '#000000');
        }
        decks.forEach((deck) => fill(brush, deck, '#ffffff'));
    });
    const { data, width, height: rows } = pixelsOf(light);
    const { data: highs } = pixelsOf(height);
    // How high the light carries goes in the fourth channel, which a canvas would mix into the rest.
    for (let i = 0; i < data.length; i += 4) data[i + 3] = highs[i] ?? 0;
    const texture = new DataTexture(new Uint8Array(data.buffer), width, rows);
    texture.magFilter = LinearFilter;
    texture.minFilter = LinearMipmapLinearFilter;
    texture.generateMipmaps = true;
    texture.needsUpdate = true;
    return texture;
}
