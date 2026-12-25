import { BoxGeometry, CylinderGeometry } from 'three';

import type { Put } from './pieces';
import { wedge } from './shapes';

export interface Gallery {
    readonly iron: string;
    // Without a roof of its own, the balcony is open to the sky.
    readonly roof?: string;
}

interface Place {
    readonly put: Put;
    readonly x: number;
    readonly width: number;
    readonly depth: number;
    readonly eaves: number;
}

const REACH = 0.17;
const RAIL = 0.12;

// A handrail on thin bars, along x.
export function addRailing(
    put: Put,
    iron: string,
    [x, y, z]: readonly [number, number, number],
    width: number,
): void {
    put(new BoxGeometry(width, 0.014, 0.016), iron, [x, y + RAIL, z]);
    put(new BoxGeometry(width, 0.012, 0.014), iron, [x, y + 0.02, z]);
    const bars = Math.max(2, Math.round(width / 0.075));
    for (let i = 0; i <= bars; i++) {
        const at = x + (i / bars - 0.5) * width;
        put(new BoxGeometry(0.011, RAIL, 0.011), iron, [at, y + RAIL / 2, z]);
    }
}

// A balcony over the pavement at the first floor, held up by thin iron posts.
export function addGallery(
    { put, x, width, eaves }: Place,
    { iron, roof }: Gallery,
    floor: number,
): void {
    const wide = width * 0.96;
    put(new BoxGeometry(wide, 0.03, REACH), iron, [x, floor, REACH / 2]);
    put(new BoxGeometry(wide, 0.045, 0.012), iron, [x, floor - 0.035, REACH]);
    addRailing(put, iron, [x, floor + 0.015, REACH - 0.01], wide);
    const top = roof ? eaves - 0.06 : floor;
    const posts = Math.max(1, Math.round(width / 0.4));
    for (let i = 0; i <= posts; i++) {
        const at = x + (i / posts - 0.5) * (wide - 0.02);
        put(new BoxGeometry(0.02, top, 0.02), iron, [at, top / 2, REACH - 0.01]);
    }
    if (!roof) return;
    put(new BoxGeometry(wide, 0.06, 0.012), iron, [x, top - 0.02, REACH]);
    put(new BoxGeometry(wide * 1.03, 0.018, REACH + 0.07), roof, [x, top + 0.035, 0.1], (tin) => {
        tin.rotation.x = 0.22;
    });
}

export function addRoofDormers(
    { put, x, width, depth, eaves }: Place,
    count: number,
    { trim, roof }: { readonly trim: string; readonly roof: string },
): void {
    const z = -Math.min(depth * 0.14, 0.1);
    for (let i = 0; i < count; i++) {
        const at = x + ((i + 0.5) / count - 0.5) * width * 0.72;
        put(new BoxGeometry(0.13, 0.15, 0.16), trim, [at, eaves + 0.09, z - 0.06]);
        put(new BoxGeometry(0.07, 0.09, 0.01), '#3d4348', [at, eaves + 0.09, z + 0.025]);
        put(wedge(0.17, 0.07, 0.2), roof, [at, eaves + 0.165, z - 0.05]);
    }
}

export function addChimneys({ put, x, width, depth, eaves }: Place, colour: string): void {
    for (const side of [-1, 1]) {
        const at = [x + side * width * 0.38, -depth * 0.35] as const;
        put(new BoxGeometry(0.09, 0.3, 0.09), colour, [at[0], eaves + 0.15, at[1]]);
        put(new BoxGeometry(0.12, 0.03, 0.12), '#5b534c', [at[0], eaves + 0.31, at[1]]);
    }
}

// A curved gable with a round window, in the Dutch manner.
export function addDutchGable(
    { put, x, width, eaves }: Place,
    { wall, trim }: { readonly wall: string; readonly trim: string },
): void {
    const disc = (radius: number, thick: number) =>
        new CylinderGeometry(radius, radius, thick, 14).rotateX(Math.PI / 2);
    const [wide, middle] = [width * 0.72, eaves + 0.1];
    put(new BoxGeometry(width, 0.14, 0.07), wall, [x, eaves + 0.05, -0.03]);
    put(new BoxGeometry(wide, 0.2, 0.07), wall, [x, middle + 0.06, -0.03]);
    put(disc(wide * 0.36, 0.07), wall, [x, middle + 0.17, -0.03]);
    put(disc(wide * 0.38, 0.05), trim, [x, middle + 0.185, -0.05]);
    for (const side of [-1, 1]) {
        put(disc(wide * 0.2, 0.05), trim, [x + side * wide * 0.4, middle + 0.07, -0.05]);
    }
    put(disc(0.05, 0.02), trim, [x, middle + 0.16, 0.015]);
    put(disc(0.034, 0.03), '#3d4348', [x, middle + 0.16, 0.015]);
}
