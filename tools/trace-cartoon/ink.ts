import { filmX, filmY, GRID, SCALE } from './film';
import { maskOf, type Gray, type Mask } from './grid';
import { open, thinness } from './masks';

export type Frame = Readonly<{ gray: Gray; plate: Gray; table: Mask }>;

const tableEdge = (x: number): number => 286 + (x < 325 ? (325 - x) * 0.16 : (x - 325) * 0.47);

// The top of the table he stands behind, which is paler than the wall.
export function tableTop(): Uint8Array {
    return maskOf(GRID, (k) => {
        const y = Math.floor(k / GRID.width) / SCALE;
        return y > tableEdge(filmX(k)) && y < 400;
    });
}

// Pixels much darker than what lies behind them.
function darkerThanPlate({ gray, plate }: Frame): Uint8Array {
    return maskOf(GRID, (k) => {
        const x = k % GRID.width;
        const y = Math.floor(k / GRID.width);
        const low = y > 286 * SCALE && y > (286 + Math.max(0, (330 - x / SCALE) * 0.12)) * SCALE;
        const darker = (plate[k] ?? 0) - (gray[k] ?? 0);
        return low ? (gray[k] ?? 0) < 42 && darker > 14 : darker > 38;
    });
}

// The wall's frieze is dark and busy, so ink there must beat the darkest of the plate nearby.
function clearFrieze(ink: Uint8Array, { gray, plate }: Frame): void {
    const { width } = GRID;
    for (let y = 0; y < 44 * SCALE; y++)
        for (let x = 3; x < width - 3; x++) {
            const k = y * width + x;
            if ((gray[k] ?? 0) < 40) ink[k] = 1;
            else if (ink[k]) {
                let lowest = 255;
                for (let d = -3; d <= 3; d++)
                    for (const q of [0, -3 * width, 3 * width])
                        lowest = Math.min(lowest, plate[k + d + (k + q >= 0 ? q : 0)] ?? 0);
                if (lowest - (gray[k] ?? 0) < 28) ink[k] = 0;
            }
        }
}

// Below the table's edge and to his right, the plate is judged by its own tone.
function inkBesideTable(ink: Uint8Array, { gray, plate, table }: Frame): void {
    for (let k = 0; k < ink.length; k++) {
        const [x, y] = [filmX(k), filmY(k)];
        if (table[k] || !(y > 286 || (x > 370 && y > 180))) continue;
        const [behind, here] = [plate[k] ?? 0, gray[k] ?? 0];
        ink[k] = +(behind > 120 ? behind - here > (x > 360 ? 22 : 34) : here < 100);
    }
}

function addThinLines(ink: Uint8Array, { table }: Frame, lines: ReturnType<typeof thinness>): void {
    for (let k = 0; k < ink.length; k++) {
        const [x, y] = [filmX(k), filmY(k)];
        if (y <= 60 || x <= 175 || x >= 420 || !(y > 330 || y < tableEdge(x) + 40)) continue;
        if ((lines.depth[k] ?? 0) > 17 && (lines.around[k] ?? 0) > (table[k] ? 196 : 178))
            ink[k] = 1;
    }
}

// The table's own edge is a line too, and only what is thicker than it belongs to him.
function eraseTableEdge(ink: Uint8Array, around: Gray): void {
    const thick = open(ink, GRID, 5);
    for (let k = 0; k < ink.length; k++) {
        if (!ink[k] || thick[k]) continue;
        const [x, y] = [filmX(k), filmY(k)];
        const from = Math.abs(y - tableEdge(x));
        if (x > 345 && x < 475 && from < 8) ink[k] = 0;
        if (x < 345 && from < 4 && (around[k] ?? 0) < 188) ink[k] = 0;
    }
}

export function findInk(frame: Frame): Uint8Array {
    const ink = darkerThanPlate(frame);
    clearFrieze(ink, frame);
    inkBesideTable(ink, frame);
    const lines = thinness(frame.gray, GRID);
    addThinLines(ink, frame, lines);
    eraseTableEdge(ink, lines.around);
    return ink;
}
