import { BoxGeometry, ConeGeometry, CylinderGeometry, TorusGeometry } from 'three';

import { WALL } from '../scene/architecture';
import { addLetter } from '../scene/block-letters';
import { addBox } from '../scene/boxes';
import { around, type Pieces, type Put } from '../scene/pieces';
import { GATES, LETTERS } from './solid';

const ORANGE = '#c8492c';
// The monorail still crosses here, over what was then a small Golden Gate Bridge.
export const BRIDGE = { z: 9.72, towers: [-2.5, 2.5], height: 2.3, ends: [-6.4, 6.4] } as const;

// Letters taller than a guest, which stood on the Esplanade before the gates until 2011.
function addCaliforniaLetters(pieces: Pieces): void {
    const colour = '#e9a83a';
    [...'CALIFORNIA'].forEach((letter, i) => {
        const put = pieces.group(LETTERS.at(i), LETTERS.z, 1, { turn: Math.PI });
        addLetter(put, letter, 0, { colour, height: 0.36, thick: 0.085, deep: 0.14 });
    });
}

function addGoldenGate(put: Put): void {
    const { z, towers, height, ends } = BRIDGE;
    for (const x of towers) {
        for (const side of [-0.34, 0.34])
            addBox(
                put,
                ORANGE,
                [x - 0.1, x + 0.1],
                [0, height],
                [z + side - 0.07, z + side + 0.07],
            );
        for (const y of [0.55, 1.15, 1.65, height - 0.08])
            addBox(put, ORANGE, [x - 0.08, x + 0.08], [y - 0.06, y + 0.06], [z - 0.34, z + 0.34]);
    }
    const cableAt = (x: number): number => {
        const [west, east] = towers;
        if (x >= west && x <= east) return 0.85 + (height - 0.9) * (x / east) ** 2;
        const beyond = (Math.abs(x) - east) / (ends[1] - east);
        return height - (height - 0.75) * beyond;
    };
    const steps = 32;
    for (const side of [-0.34, 0.34]) {
        for (let i = 0; i < steps; i++) {
            const [from, to] = [i, i + 1].map((n) => ends[0] + ((ends[1] - ends[0]) * n) / steps);
            if (from === undefined || to === undefined) continue;
            const [low, high] = [cableAt(from), cableAt(to)];
            const length = Math.hypot(to - from, high - low);
            put(
                new BoxGeometry(length, 0.035, 0.035),
                ORANGE,
                [(from + to) / 2, (low + high) / 2, z + side],
                (cable) => {
                    cable.rotation.z = Math.atan2(high - low, to - from);
                },
            );
            if (low > 0.85)
                addBox(
                    put,
                    ORANGE,
                    [from - 0.006, from + 0.006],
                    [0.72, low],
                    [z + side - 0.006, z + side + 0.006],
                );
        }
        addBox(put, ORANGE, ends, [0.62, 0.72], [z + side - 0.04, z + side + 0.04]);
    }
}

// Tiled pictures of the state's mountains and shore, on both sides of the gates.
function addMurals(put: Put): void {
    for (const side of [-1, 1]) {
        const across = (from: number, to: number): [number, number] =>
            side > 0 ? [from, to] : [-to, -from];
        addBox(put, '#d9c7a0', across(2.95, 8.6), [0, 0.72], [7.2, 9.2]);
        const hills = ['#5f7fa6', '#8fae6b', '#d99a4e', '#c8643c', '#7a9fc4', '#6d9a5a', '#e2b25c'];
        hills.forEach((colour, i) => {
            const from = 3 + i * 0.79;
            addBox(
                put,
                colour,
                across(from, from + 0.79),
                [0.04, 0.42 + ((i * 5) % 3) * 0.11],
                [7.14, 7.2],
            );
        });
    }
    // The ticket gates under their pale canopies
    for (const x of GATES) {
        addBox(put, '#8fa7b0', [x - 0.09, x + 0.09], [0, 0.16], [6.8, 7.5]);
        addBox(put, '#efe6cf', [x - 0.42, x + 0.42], [0.44, 0.48], [6.7, 7.6]);
        addBox(put, '#c9b98f', [x - 0.02, x + 0.02], [0, 0.44], [7.1, 7.14]);
    }
}

export const SUN = { x: 0.2, z: 18.6, high: 1.45, radius: 0.85 } as const;

// The titanium sun over a fountain, which mirrors turned to light all day.
function addSunIcon(pieces: Pieces): void {
    const { x, z, high, radius } = SUN;
    const put = pieces.group(x, z);
    put(new CylinderGeometry(1.75, 1.8, 0.09, 36), '#cbb48c', [0, 0.045, 0]);
    put(new CylinderGeometry(1.6, 1.6, 0.03, 36), '#4f9fbe', [0, 0.09, 0]);
    put(new ConeGeometry(0.75, 0.3, 24), '#6fb3cb', [0, 0.2, 0]);
    put(new BoxGeometry(0.16, high, 0.12), '#b98a3c', [0, high / 2, 0.05]);
    const flat = Math.PI / 2;
    put(
        new CylinderGeometry(0.5, 0.5, 0.1, 30).rotateX(flat),
        '#f0b53a',
        [0, high, 0],
        undefined,
        WALL.neon,
    );
    put(new TorusGeometry(0.56, 0.05, 6, 30), '#d98f2b', [0, high, 0]);
    around(20, (angle, i) => {
        const long = i % 2 ? 0.22 : 0.34;
        const reach = radius - 0.28 + long / 2;
        put(
            new ConeGeometry(0.075, long, 4),
            i % 2 ? '#e7a22f' : '#f6c65a',
            [Math.cos(angle) * reach, high + Math.sin(angle) * reach, 0],
            (ray) => {
                ray.rotation.z = angle - Math.PI / 2;
            },
        );
    });
}

// Shops round the plaza, one of them inside an old streamliner.
function addPlazaShops(put: Put): void {
    addBox(put, '#c9a56e', [3.3, 6.2], [0, 0.72], [10.7, 14.4], WALL.glass);
    addBox(put, '#a5583c', [3.2, 6.3], [0.72, 0.8], [10.6, 14.5]);
    addBox(put, '#7f9a8a', [-6.6, -3.1], [0, 0.7], [11.2, 14.3], WALL.glass);
    addBox(put, '#5f6f78', [-6.7, -3], [0.7, 0.78], [11.1, 14.4]);
    const train = [-3.02, -2.62] as const;
    addBox(put, '#c5cace', train, [0.08, 0.44], [11, 14.6]);
    addBox(
        put,
        '#3d4a52',
        [train[0] - 0.005, train[1] + 0.005],
        [0.26, 0.35],
        [11.2, 14.3],
        WALL.glass,
    );
    addBox(put, '#c5482f', [train[0] - 0.006, train[1] + 0.006], [0.16, 0.19], [11, 14.6]);
    put(
        new CylinderGeometry(0.2, 0.2, 0.36, 14, 1, false, 0, Math.PI).rotateY(-Math.PI / 2),
        '#d3d7da',
        [-2.82, 0.26, 14.6],
    );
}

export function addEntrance2001(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    addCaliforniaLetters(pieces);
    addMurals(put);
    addGoldenGate(put);
    addSunIcon(pieces);
    addPlazaShops(put);
}
