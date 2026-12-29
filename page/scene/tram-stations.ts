import type { Flat } from '../map/types';
import { addBox } from './boxes';
import type { Pieces } from './pieces';
import { band } from './shapes';

interface Platform {
    readonly from: readonly [x: number, z: number];
    readonly to: readonly [x: number, z: number];
    // Which side of the line from one end to the other the guests stand on.
    readonly side: 1 | -1;
    // Whether guests wait under the open sky, between planters.
    readonly open?: true;
}

// Where the map has the edges that the trams draw up to.
export const PLATFORMS: readonly Platform[] = [
    { from: [-51.54, -55.98], to: [-52, -51.7], side: 1, open: true },
    { from: [-26.85, 0.55], to: [-22.23, 1.36], side: 1 },
    { from: [-20, 1.51], to: [-15.19, 0.53], side: 1 },
    { from: [-25.91, -2.07], to: [-21.49, -1.28], side: -1 },
    { from: [-19.62, -1.37], to: [-15.37, -2.35], side: -1 },
];
const DEEP = 0.72;
const HIGH = 0.62;

// A pale kerb and a line of light canopies that tip up towards the trams.
function addPlatform(pieces: Pieces, { from, to, side, open }: Platform): void {
    const [dx, dz] = [to[0] - from[0], to[1] - from[1]];
    const long = Math.hypot(dx, dz);
    const middle = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2] as const;
    const put = pieces.group(...middle, 1, { turn: Math.atan2(-dz, dx) });
    const across = (near: number, far: number) =>
        side > 0 ? ([near, far] as const) : ([-far, -near] as const);
    const half = long / 2;
    addBox(put, '#cfc8ba', [-half, half], [0, 0.035], across(0, DEEP));
    addBox(put, '#d9b23c', [-half + 0.02, half - 0.02], [0.02, 0.04], across(0.01, 0.05));
    if (open) {
        for (let x = -half + 0.4; x < half; x += 0.86) {
            addBox(put, '#a9674f', [x - 0.16, x + 0.16], [0.03, 0.1], across(0.4, 0.62));
            addBox(put, '#4c6b34', [x - 0.13, x + 0.13], [0.1, 0.2], across(0.43, 0.59));
        }
        return;
    }
    const shades = Math.round(long / 1.4);
    for (let i = 0; i < shades; i++) {
        const x = -half + ((i + 0.5) * long) / shades;
        addBox(put, '#dfe3e2', [x - 0.02, x + 0.02], [0.03, HIGH + 0.02], across(0.42, 0.46));
        const wide = (long / shades) * 0.46;
        const line = (height: number, out: number) =>
            [-wide, 0, wide].map((step) => [x + step, height - Math.abs(step) * 0.12, out * side]);
        put(band(line(HIGH + 0.1, 0.02), line(HIGH, 0.44)), '#f3f1ea', [0, 0, 0]);
        put(band(line(HIGH, 0.44), line(HIGH + 0.06, 0.78)), '#f3f1ea', [0, 0, 0]);
        addBox(put, '#3c6e74', [x - 0.25, x + 0.25], [0.12, 0.15], across(0.5, 0.6));
        addBox(put, '#3c6e74', [x - 0.2, x + 0.2], [0.03, 0.12], across(0.53, 0.57));
    }
}

export const addTramStations = (pieces: Pieces): void =>
    PLATFORMS.forEach((platform) => addPlatform(pieces, platform));

// The posts and benches down the middle of each platform.
export const stationFootprints = (): readonly Flat[] =>
    PLATFORMS.map(({ from, to, side }) => {
        const [dx, dz] = [to[0] - from[0], to[1] - from[1]];
        const long = Math.hypot(dx, dz);
        const [ox, oz] = [(-dz / long) * side, (dx / long) * side];
        const at = ([x, z]: readonly [number, number], out: number) => [x + ox * out, z + oz * out];
        return [...at(from, 0.4), ...at(to, 0.4), ...at(to, 0.62), ...at(from, 0.62)];
    });
