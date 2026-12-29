import {
    CanvasTexture,
    Matrix4,
    Mesh,
    Object3D,
    PlaneGeometry,
    SRGBColorSpace,
    Vector3,
    type BufferGeometry,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

import type { Vec3 } from '../scene/astronomy';
import { litMaterial, type Uniforms } from '../scene/materials';

// Faces that every kind of device has something close to.
const FACES = {
    roman: 'bold 1px Georgia, "Times New Roman", serif',
    slab: 'bold 1px Rockwell, "Rockwell Nova", "American Typewriter", Georgia, serif',
    plain: 'bold 1px "Trebuchet MS", "Helvetica Neue", Arial, sans-serif',
    tall: '1px Impact, "Arial Narrow Bold", "Helvetica Neue Condensed Black", sans-serif',
    script: 'italic bold 1px "Brush Script MT", "Snell Roundhand", "Segoe Script", cursive',
} as const;

export interface Look {
    readonly board: string;
    readonly ink: string;
    readonly face?: keyof typeof FACES;
    readonly rim?: string;
}

export interface Tile {
    readonly words: string;
    readonly look: Look;
    // How many times wider than high.
    readonly shape: number;
}
interface Place {
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly height: number;
}

export const SHEET_WIDTH = 1024;
const LINE = 56;
// Kept round each sign in its own colour, which shows instead of its neighbour's from far away.
const MARGIN = 8;

const linesOf = (words: string) => words.split('\n');

export function layOut(tiles: readonly Tile[]): {
    readonly places: readonly Place[];
    readonly height: number;
} {
    const sizes = tiles.map(({ words, shape }) => {
        const height = LINE * linesOf(words).length;
        return { height, width: Math.min(Math.ceil(height * shape), SHEET_WIDTH - MARGIN * 2) };
    });
    const places: Place[] = Array.from({ length: tiles.length });
    let [x, y, row] = [0, 0, 0];
    const heightAt = (i: number) => sizes[i]?.height ?? 0;
    // The tallest first, so that each row wastes little of its height.
    const order = sizes.map((_, i) => i).sort((a, b) => heightAt(b) - heightAt(a));
    for (const i of order) {
        const { width, height } = sizes[i] ?? { width: 0, height: 0 };
        if (x + width + MARGIN * 2 > SHEET_WIDTH) [x, y, row] = [0, y + row, 0];
        places[i] = { x: x + MARGIN, y: y + MARGIN, width, height };
        x += width + MARGIN * 2;
        row = Math.max(row, height + MARGIN * 2);
    }
    return { places, height: y + row };
}

function paintTile(
    brush: CanvasRenderingContext2D,
    { words, look: { board, ink, face = 'roman', rim } }: Tile,
    { x, y, width, height }: Place,
): void {
    brush.fillStyle = board;
    brush.fillRect(x - MARGIN, y - MARGIN, width + MARGIN * 2, height + MARGIN * 2);
    if (rim) {
        brush.strokeStyle = rim;
        brush.lineWidth = 5;
        brush.strokeRect(x + 3, y + 3, width - 6, height - 6);
    }
    brush.fillStyle = ink;
    const lines = linesOf(words);
    const each = height / lines.length;
    const size = each * (rim ? 0.66 : 0.8);
    brush.font = FACES[face].replace('1px', `${size}px`);
    lines.forEach((line, i) => {
        const long = brush.measureText(line).width || 1;
        const room = width - (rim ? 30 : 14);
        brush.save();
        brush.translate(x + width / 2, y + (i + 0.53) * each);
        // Squeezed to fit, and spread a little where there is room to spare.
        brush.scale(Math.min(room / long, 1.25), 1);
        brush.fillText(line, 0, 0);
        brush.restore();
    });
}

function paintSheet(tiles: readonly Tile[]): CanvasTexture {
    const { places, height } = layOut(tiles);
    const canvas = document.createElement('canvas');
    [canvas.width, canvas.height] = [SHEET_WIDTH, height];
    const brush = canvas.getContext('2d', { willReadFrequently: true });
    if (!brush) throw new Error('This browser cannot paint the signs');
    brush.textAlign = 'center';
    brush.textBaseline = 'middle';
    tiles.forEach((tile, i) => {
        const place = places[i];
        if (place) paintTile(brush, tile, place);
    });
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = 8;
    return texture;
}

type Size = readonly [width: number, height: number];
// Hangs a sign with its middle at a place in its group, facing positive z.
export type Hang = (
    words: string,
    look: Look,
    size: Size,
    at: Vec3,
    adjust?: (sign: Object3D) => void,
) => void;

interface Hung {
    readonly tile: number;
    readonly size: Size;
    readonly matrix: Matrix4;
}

export type Signs = ReturnType<typeof createSigns>;

// Collects every sign in the park into one mesh with one sheet of lettering.
export function createSigns() {
    const tiles = new Map<string, Tile>();
    const hung: Hung[] = [];

    function tileFor(tile: Tile): number {
        const key = JSON.stringify([tile.words, tile.look, tile.shape.toFixed(2)]);
        if (!tiles.has(key)) tiles.set(key, tile);
        return [...tiles.keys()].indexOf(key);
    }

    function shape(): BufferGeometry {
        const { places, height: sheet } = layOut([...tiles.values()]);
        return mergeGeometries(
            hung.map(({ tile, size, matrix }) => {
                const plane = new PlaneGeometry(...size);
                const { x, y, width, height } = places[tile] ?? { x: 0, y: 0, width: 0, height: 0 };
                const uv = plane.getAttribute('uv');
                for (let i = 0; i < uv.count; i++)
                    uv.setXY(
                        i,
                        (x + uv.getX(i) * width) / SHEET_WIDTH,
                        1 - (y + (1 - uv.getY(i)) * height) / sheet,
                    );
                return plane.applyMatrix4(matrix);
            }),
        );
    }

    return {
        tiles: (): readonly Tile[] => [...tiles.values()],
        shape,
        group(x: number, z: number, { turn = 0, base = 0, scale = 1 } = {}): Hang {
            const place = new Matrix4()
                .makeRotationY(turn)
                .scale(new Vector3(scale, scale, scale))
                .setPosition(x, base, z);
            return (words, look, size, at, adjust) => {
                const sign = new Object3D();
                sign.position.set(...at);
                adjust?.(sign);
                sign.updateMatrix();
                const tile = tileFor({ words, look, shape: size[0] / size[1] });
                hung.push({ tile, size, matrix: place.clone().multiply(sign.matrix) });
            };
        },
        build(uniforms: Uniforms): Mesh {
            const material = litMaterial(uniforms, { surface: 'plain' });
            material.map = paintSheet([...tiles.values()]);
            // Drawn over the boards that they lie on, even from the far side of the park.
            material.polygonOffset = true;
            material.polygonOffsetFactor = material.polygonOffsetUnits = -1;
            const mesh = new Mesh(shape(), material);
            mesh.receiveShadow = true;
            return mesh;
        },
    };
}
