import {
    BoxGeometry,
    ConeGeometry,
    CylinderGeometry,
    IcosahedronGeometry,
    SphereGeometry,
    TorusGeometry,
    Quaternion,
    Vector3,
} from 'three';

import { GOLD, type Decor } from '../decor/kit';
import { person } from '../parade-figures';
import { around, type Put } from '../pieces';
import { addTimber, type Point } from '../timber';
import type { Unit } from './kit';

const [RED, DEEP, CREAM, BLACK] = ['#c81e24', '#8f1a20', '#f1e6cc', '#1a1a1c'];
const [YELLOW, ORANGE, WHITE] = ['#f2b731', '#ee7d20', '#f4f2ee'];
const PALE = '#d8e8f4';

// A round bar, tapered if the ends differ, from one point to another.
function bar(put: Put, colour: string, from: Point, to: Point, radii: Point | number, sides = 5) {
    const [a, b] = [new Vector3(...from), new Vector3(...to)];
    const way = b.clone().sub(a);
    const [start, end] = typeof radii === 'number' ? [radii, radii] : radii;
    const rod = new CylinderGeometry(end, start, way.length(), sides, 1, true);
    const { x, y, z } = a.lerp(b, 0.5);
    put(rod, colour, [x, y, z], (piece) => {
        piece.quaternion.copy(
            new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), way.normalize()),
        );
    });
}

// A cap of black hair with far fewer faces than the one that `person` draws.
function hair(put: Put, [x, y, z]: Point, size = 1): void {
    const at: Point = [x, y + 0.201 * size, z - 0.011 * size];
    put(new IcosahedronGeometry(0.028 * size, 0), BLACK, at);
}

// Two swells along the body, with a little sideways weave.
function spine(share: number): Point {
    return [
        Math.sin(share * Math.PI * 3.2) * 0.065,
        0.445 + Math.cos(share * Math.PI * 3.6) * 0.115 - share * share * 0.07,
        0.24 - share * 0.69,
    ];
}

function dragonBody(put: Put): void {
    const steps = 30;
    for (let i = 0; i < steps; i++) {
        const [from, to] = [spine(i / steps), spine((i + 1) / steps)];
        const thick = (share: number) => 0.05 - share * share * 0.03;
        const radii: Point = [thick(i / steps), thick((i + 1) / steps), 0];
        bar(put, i % 2 ? YELLOW : RED, from, to, radii, 6);
        const [x, y, z] = from;
        const out = radii[0];
        put(new ConeGeometry(0.02, 0.05, 4), i % 2 ? RED : YELLOW, [x, y + out + 0.015, z], (f) => {
            f.rotation.x = -0.5;
            f.scale.x = 0.4;
        });
    }
    const [x, y, z] = spine(1);
    for (const lean of [-0.7, 0, 0.7]) {
        const at: Point = [x, y + Math.sin(lean) * 0.035, z - 0.038];
        put(new ConeGeometry(0.02, 0.09, 4), lean ? RED : YELLOW, at, (plume) => {
            plume.rotation.x = -Math.PI / 2 + lean;
            plume.scale.x = 0.4;
        });
    }
}

// An open-jawed head with gold antlers, a ruff of flames and staring eyes.
function dragonHead(put: Put): void {
    const y = 0.57;
    put(new BoxGeometry(0.13, 0.09, 0.1), RED, [0, y, 0.28]);
    put(new BoxGeometry(0.095, 0.045, 0.1), ORANGE, [0, y + 0.005, 0.37]);
    put(new BoxGeometry(0.1, 0.014, 0.102), YELLOW, [0, y - 0.022, 0.37]);
    put(new BoxGeometry(0.08, 0.025, 0.11), RED, [0, y - 0.078, 0.34], (jaw) => {
        jaw.rotation.x = 0.3;
    });
    put(new BoxGeometry(0.06, 0.045, 0.06), DEEP, [0, y - 0.048, 0.31]);
    put(new SphereGeometry(0.024, 6, 5), YELLOW, [0, y + 0.035, 0.415]);
    for (const side of [-1, 1]) {
        put(new IcosahedronGeometry(0.028, 0), WHITE, [side * 0.043, y + 0.053, 0.31]);
        put(new IcosahedronGeometry(0.013, 0), BLACK, [side * 0.048, y + 0.056, 0.335]);
        for (const z of [0.345, 0.385, 0.41])
            put(new ConeGeometry(0.007, 0.028, 3), WHITE, [side * 0.035, y - 0.034, z], (tooth) => {
                tooth.rotation.x = Math.PI;
            });
        const root: Point = [side * 0.035, y + 0.045, 0.27];
        const fork: Point = [side * 0.07, y + 0.12, 0.23];
        bar(put, GOLD, root, fork, [0.015, 0.01, 0], 3);
        bar(put, GOLD, fork, [side * 0.09, y + 0.18, 0.19], [0.01, 0.002, 0], 3);
        bar(put, GOLD, fork, [side * 0.055, y + 0.17, 0.25], [0.008, 0.002, 0], 3);
        bar(put, YELLOW, [side * 0.045, y, 0.41], [side * 0.12, y + 0.04, 0.37], 0.005, 3);
        [-0.9, 0, 0.9].forEach((lift, i) => {
            const at: Point = [side * 0.085, y + lift * 0.055, 0.235];
            put(new ConeGeometry(0.028, 0.095, 4), i === 1 ? YELLOW : RED, at, (flame) => {
                flame.rotation.set(-1.2 + lift * 0.5, -side * 0.5, 0);
            });
        });
    }
    put(new ConeGeometry(0.035, 0.09, 4), YELLOW, [0, y - 0.13, 0.31], (beard) => {
        beard.rotation.x = Math.PI + 0.5;
    });
}

// A carrier in a red jacket and shaggy trousers, who holds a pole up to something.
function poleBearer(put: Put, x: number, z: number, to: Point): void {
    person(put, [x, 0, z], { coat: RED, legs: RED });
    hair(put, [x, 0, z]);
    for (const side of [-1, 1]) {
        const shag = new CylinderGeometry(0.012, 0.021, 0.07, 5, 1, true);
        put(shag, RED, [x + side * 0.016, 0.047, z]);
    }
    put(new CylinderGeometry(0.031, 0.031, 0.012, 6, 1, true), GOLD, [x, 0.093, z]);
    bar(put, BLACK, [x, 0.12, z + 0.035], to, 0.006, 3);
}

function dragonDance({ put }: Decor): void {
    dragonBody(put);
    dragonHead(put);
    for (let i = 0; i < 8; i++) {
        const share = i / 8.3;
        const [x, y, z] = spine(share);
        poleBearer(put, (i % 2 ? 1 : -1) * 0.055, z - 0.035, [x, y - 0.035, z]);
    }
    const pearl: Point = [0, 0.66, 0.485];
    poleBearer(put, 0, 0.44, pearl);
    put(new IcosahedronGeometry(0.04, 1), RED, pearl);
    put(new TorusGeometry(0.038, 0.008, 3, 10), YELLOW, pearl, (ring) => {
        ring.rotation.x = Math.PI / 2;
    });
}

// Stepped red decks with round ends and gilt edges, with a plain gold medallion on each side.
function stage(put: Put): void {
    const tier = (long: number, wide: number, y: number, high: number, z: number) => {
        const round = wide / 2;
        const straight = long - wide * 0.45;
        for (const [grow, tall, up, colour] of [
            [0, high, high / 2, DEEP],
            [0.006, 0.016, high - 0.012, GOLD],
            [0.004, 0.012, 0.01, GOLD],
        ] as const) {
            put(new BoxGeometry(wide + grow * 2, tall, straight), colour, [0, y + up, z]);
            for (const end of [-1, 1]) {
                const half = new CylinderGeometry(
                    round + grow,
                    round + grow,
                    tall,
                    6,
                    1,
                    false,
                    end > 0 ? -Math.PI / 2 : Math.PI / 2,
                    Math.PI,
                );
                half.scale(1, 1, 0.45);
                put(half, colour, [0, y + up, z + (end * straight) / 2]);
            }
        }
    };
    tier(0.79, 0.355, 0.012, 0.085, 0);
    tier(0.48, 0.3, 0.1, 0.075, -0.1);
    tier(0.2, 0.19, 0.1, 0.045, 0.23);
    for (const side of [-1, 1]) {
        for (const [radius, out, colour] of [
            [0.066, 0.174, GOLD],
            [0.042, 0.179, RED],
        ] as const) {
            const disc = new CylinderGeometry(radius, radius, 0.012, 10).rotateZ(Math.PI / 2);
            put(disc, colour, [side * out, 0.1, -0.1]);
        }
    }
}

// A gilt openwork dome on red pillars, ringed with lanterns that glow.
function canopy(put: Put, bulb: Decor['bulb']): void {
    const z = -0.13;
    for (const [x, dz] of [
        [-0.11, -0.1],
        [0.11, -0.1],
        [-0.11, 0.11],
        [0.11, 0.11],
    ] as const) {
        put(new CylinderGeometry(0.014, 0.018, 0.4, 6), RED, [x, 0.375, z + dz]);
        put(new BoxGeometry(0.05, 0.085, 0.05), DEEP, [x, 0.535, z + dz]);
        put(new BoxGeometry(0.056, 0.035, 0.056), GOLD, [x, 0.535, z + dz]);
    }
    for (const [radius, y] of [
        [0.15, 0.6],
        [0.108, 0.695],
    ] as const)
        put(new TorusGeometry(radius, 0.01, 3, 16).rotateX(Math.PI / 2), GOLD, [0, y, z]);
    for (let i = 0; i < 4; i++) {
        const rib = new TorusGeometry(0.148, 0.008, 3, 10, Math.PI);
        put(rib.scale(1, 1.05, 1), GOLD, [0, 0.6, z], (arch) => {
            arch.rotation.y = (i * Math.PI) / 4;
        });
    }
    put(new CylinderGeometry(0.02, 0.045, 0.03, 8), GOLD, [0, 0.765, z]);
    put(new SphereGeometry(0.03, 8, 6), CREAM, [0, 0.805, z]);
    put(new ConeGeometry(0.01, 0.04, 5), GOLD, [0, 0.85, z]);
    around(12, (angle, i) => {
        const [x, dz] = [Math.sin(angle) * 0.155, Math.cos(angle) * 0.155];
        const colour = i % 6 === 3 ? ORANGE : RED;
        put(new SphereGeometry(0.033, 7, 5).scale(1, 0.85, 1), colour, [x, 0.57, z + dz]);
        put(new CylinderGeometry(0.012, 0.012, 0.062, 5), GOLD, [x, 0.575, z + dz]);
        bulb([x * 1.2, 0.57, z + dz * 1.2], i % 6 === 3 ? '#ffb02e' : '#ff3b20', 0.9);
    });
}

function drum(put: Put, [x, y, z]: Point): void {
    put(new BoxGeometry(0.08, 0.05, 0.06), GOLD, [x, y + 0.025, z]);
    put(new CylinderGeometry(0.058, 0.052, 0.085, 10), RED, [x, y + 0.09, z]);
    put(new CylinderGeometry(0.061, 0.061, 0.012, 10), GOLD, [x, y + 0.132, z]);
    put(new CylinderGeometry(0.052, 0.052, 0.006, 10), CREAM, [x, y + 0.14, z]);
}

// The little red dragon with a gold belly, waving from the middle step.
function mushu(put: Put, [x, y, z]: Point): void {
    for (const side of [-1, 1]) {
        bar(put, RED, [x + side * 0.035, y, z], [x + side * 0.015, y + 0.075, z], 0.015);
        bar(put, RED, [x, y + 0.14, z], [x + side * 0.07, y + 0.17, z + 0.02], 0.01);
        const horn: Point = [x + side * 0.022, y + 0.29, z];
        put(new ConeGeometry(0.01, 0.06, 4), BLACK, horn, (piece) => {
            piece.rotation.z = -side * 0.45;
        });
    }
    bar(put, RED, [x, y + 0.06, z], [x, y + 0.21, z + 0.01], [0.034, 0.02, 0], 7);
    put(new BoxGeometry(0.03, 0.11, 0.02), YELLOW, [x, y + 0.11, z + 0.028]);
    put(new IcosahedronGeometry(0.038, 1), RED, [x, y + 0.24, z + 0.01]);
    put(new BoxGeometry(0.032, 0.025, 0.04), ORANGE, [x, y + 0.23, z + 0.05]);
    bar(put, RED, [x, y + 0.06, z], [x, y + 0.02, z - 0.07], [0.022, 0.006, 0]);
}

function mulansDrumFloat({ put, bulb }: Decor): void {
    stage(put);
    canopy(put, bulb);
    for (const side of [-1, 1]) {
        const x = side * 0.082;
        person(put, [x, 0.175, -0.16], { coat: BLACK, legs: BLACK });
        hair(put, [x, 0.175, -0.16]);
        put(new BoxGeometry(0.03, 0.06, 0.008), RED, [x, 0.3, -0.129]);
        drum(put, [side * 0.078, 0.175, -0.065]);
    }
    mushu(put, [0.035, 0.175, 0.09]);
    const at: Point = [-0.045, 0.145, 0.24];
    person(put, at, { coat: '#ee8fb0', gown: '#6fa8dc', size: 1.15 });
    hair(put, at, 1.15);
    put(new ConeGeometry(0.062, 0.07, 8, 1, true), WHITE, [at[0], 0.18, at[2]]);
    put(new BoxGeometry(0.018, 0.09, 0.008), RED, [at[0], 0.225, at[2] + 0.046], (sash) => {
        sash.rotation.x = -0.25;
    });
    put(new IcosahedronGeometry(0.012, 0), '#ee8fb0', [at[0] + 0.02, 0.39, at[2]]);
}

// A purple tunic, holding up a tall hanging banner.
function bannerCarrier(put: Put): void {
    person(put, [0, 0, 0], { coat: '#a93fa0' });
    hair(put, [0, 0, 0]);
    bar(put, GOLD, [0, 0.08, 0.045], [0, 0.46, 0.045], 0.005);
    bar(put, GOLD, [-0.062, 0.445, 0.045], [0.062, 0.445, 0.045], 0.006);
    put(new BoxGeometry(0.11, 0.17, 0.008), RED, [0, 0.355, 0.052]);
    put(new BoxGeometry(0.11, 0.018, 0.012), GOLD, [0, 0.275, 0.052]);
    put(new CylinderGeometry(0.028, 0.028, 0.012, 8).rotateX(Math.PI / 2), GOLD, [0, 0.37, 0.054]);
}

// Five pointed petals round a yellow heart.
function blossom(put: Put, [x, y, z]: Point, size: number): void {
    around(5, (angle) => {
        const at: Point = [x + Math.sin(angle) * size * 0.55, y + Math.cos(angle) * size * 0.55, z];
        put(new ConeGeometry(size * 0.45, size, 3), WHITE, at, (petal) => {
            petal.rotation.z = -angle;
            petal.scale.z = 0.35;
        });
    });
    put(new IcosahedronGeometry(size * 0.32, 0), YELLOW, [x, y, z + size * 0.15]);
}

// Pale robes, wide sleeves and a great white blossom held in each hand.
function moonflowerDancer(put: Put): void {
    person(put, [0, 0, 0], { coat: PALE, gown: PALE });
    hair(put, [0, 0, 0]);
    put(new ConeGeometry(0.07, 0.09, 8, 1, true), PALE, [0, 0.045, 0]);
    for (const side of [-1, 1]) {
        put(new ConeGeometry(0.022, 0.08, 5, 1, true), WHITE, [side * 0.045, 0.125, 0.015], (s) => {
            s.rotation.z = side * 0.5;
        });
        const at: Point = [side * 0.052, 0.205, 0.035];
        bar(put, '#3f8a5a', [side * 0.055, 0.11, 0.03], at, 0.003, 3);
        blossom(put, at, 0.03);
    }
    blossom(put, [0.018, 0.232, 0.012], 0.014);
}

// A robed dancer under a long rainbow silk that arches from hand to hand and trails behind.
function scarfDancer(put: Put, robe: string): void {
    person(put, [0, 0, 0], { coat: robe, gown: robe });
    hair(put, [0, 0, 0]);
    put(new ConeGeometry(0.062, 0.075, 7, 1, true), robe, [0, 0.038, 0]);
    ['#e8455a', '#f2b731', '#3fa0dc'].forEach((silk, i) => {
        const arch = new TorusGeometry(0.076 - i * 0.01, 0.0055, 3, 8, Math.PI);
        put(arch.scale(1, 1.6, 1), silk, [0, 0.15, -0.012 * i]);
    });
    for (const side of [-1, 1])
        bar(
            put,
            side < 0 ? '#9a5fc0' : '#3fb07a',
            [side * 0.07, 0.15, 0],
            [side * 0.06, 0.03, -0.09],
            [0.006, 0.014, 0],
            3,
        );
}

const pinkScarfDancer = (put: Put): void => scarfDancer(put, '#efb7c4');
const blueScarfDancer = (put: Put): void => scarfDancer(put, '#a9cbe6');

// The big head and round body shared by both costumed characters.
function mascot(put: Put, fur: string, belly: string): void {
    for (const side of [-1, 1]) {
        put(new BoxGeometry(0.028, 0.075, 0.035), fur, [side * 0.022, 0.037, 0]);
        bar(put, fur, [side * 0.03, 0.14, 0], [side * 0.072, 0.11, 0.025], 0.011);
    }
    put(new CylinderGeometry(0.032, 0.044, 0.095, 8), fur, [0, 0.118, 0]);
    put(new BoxGeometry(0.035, 0.07, 0.012), belly, [0, 0.112, 0.038]);
    put(new IcosahedronGeometry(0.05, 1), fur, [0, 0.21, 0]);
    put(new IcosahedronGeometry(0.022, 0), CREAM, [0, 0.195, 0.042]);
    for (const side of [-1, 1])
        put(new IcosahedronGeometry(0.009, 0), BLACK, [side * 0.018, 0.224, 0.046]);
}

function lionCostume(put: Put): void {
    mascot(put, YELLOW, CREAM);
    around(7, (angle) => {
        const at: Point = [Math.sin(angle) * 0.05, 0.21 + Math.cos(angle) * 0.05, -0.006];
        put(new ConeGeometry(0.025, 0.042, 4), RED, at, (tuft) => {
            tuft.rotation.z = -angle;
        });
    });
    for (const y of [0.09, 0.135]) {
        const round = 0.051 - y / 12;
        put(new CylinderGeometry(round, round + 0.002, 0.012, 8, 1, true), RED, [0, y, 0]);
    }
    bar(put, YELLOW, [0, 0.08, -0.035], [0, 0.17, -0.09], 0.008);
    put(new IcosahedronGeometry(0.018, 0), RED, [0, 0.175, -0.093]);
}

function dragonCostume(put: Put): void {
    mascot(put, RED, YELLOW);
    for (const side of [-1, 1])
        put(new ConeGeometry(0.012, 0.065, 4), GOLD, [side * 0.028, 0.275, -0.005], (horn) => {
            horn.rotation.z = -side * 0.4;
        });
    for (const [y, z] of [
        [0.255, -0.035],
        [0.165, -0.048],
        [0.11, -0.052],
    ] as const)
        put(new ConeGeometry(0.014, 0.035, 4), GOLD, [0, y, z], (fin) => {
            fin.rotation.x = -1.1;
        });
    bar(put, RED, [0, 0.08, -0.03], [0, 0.04, -0.11], [0.022, 0.005, 0]);
    bar(put, BLACK, [0.06, 0.08, 0.03], [0.06, 0.31, 0.04], 0.004, 3);
    put(new IcosahedronGeometry(0.022, 0), ORANGE, [0.06, 0.325, 0.04]);
}

// A red top over a cream skirt, with two wide red fans spread.
function fanDancer(put: Put): void {
    person(put, [0, 0, 0], { coat: RED, gown: CREAM });
    hair(put, [0, 0, 0]);
    put(new ConeGeometry(0.064, 0.09, 8, 1, true), CREAM, [0, 0.045, 0]);
    for (const side of [-1, 1]) {
        for (const [radius, z, colour] of [
            [0.048, 0.028, GOLD],
            [0.04, 0.033, RED],
        ] as const) {
            const half = new CylinderGeometry(
                radius,
                radius,
                0.007,
                7,
                1,
                false,
                Math.PI / 2,
                Math.PI,
            );
            put(half.rotateX(Math.PI / 2), colour, [side * 0.037, 0.165, z], (fan) => {
                fan.rotation.z = -side * 0.65;
            });
        }
    }
}

// A dancer under an open parasol with a gilt rim.
function parasolDancer(put: Put, robe: string, shade: string): void {
    person(put, [0, 0, 0], { coat: robe, gown: robe });
    hair(put, [0, 0, 0]);
    put(new ConeGeometry(0.058, 0.08, 7, 1, true), robe, [0, 0.04, 0]);
    bar(put, GOLD, [0.028, 0.13, 0.035], [0, 0.32, -0.012], 0.004, 3);
    const tip = (piece: { rotation: { x: number } }) => {
        piece.rotation.x = -0.22;
    };
    put(new ConeGeometry(0.083, 0.045, 12, 1, true), shade, [0, 0.305, -0.008], tip);
    put(new TorusGeometry(0.081, 0.004, 3, 12).rotateX(Math.PI / 2), GOLD, [0, 0.283, -0.003], tip);
    put(new IcosahedronGeometry(0.012, 0), GOLD, [0, 0.335, -0.015]);
}

const orangeParasolDancer = (put: Put): void => parasolDancer(put, '#2f9e78', ORANGE);
const blueParasolDancer = (put: Put): void => parasolDancer(put, '#7b4fa8', '#2f7fd4');

// A black-trousered bearer with a great red flag that ripples back from the pole.
function flagCarrier(put: Put): void {
    person(put, [0, 0, 0], { coat: DEEP });
    hair(put, [0, 0, 0]);
    bar(put, GOLD, [0, 0.08, 0.045], [0, 0.55, 0.045], 0.005);
    put(new IcosahedronGeometry(0.014, 0), GOLD, [0, 0.56, 0.045]);
    const folds = [
        [0, 0.045],
        [0.04, -0.005],
        [-0.035, -0.05],
        [0.025, -0.095],
    ] as const;
    folds.slice(1).forEach(([x, z], i) => {
        const [px, pz] = folds[i] ?? [0, 0.045];
        const drop = i * 0.012;
        addTimber(put, RED, [px, 0.46 - drop, pz], [x, 0.448 - drop, z], 0.008, 0.14);
        addTimber(put, GOLD, [px, 0.535 - drop, pz], [x, 0.523 - drop, z], 0.012, 0.014);
    });
}

// Mulan's Lunar New Year Procession, front to back, without the year's zodiac cart.
export const MULAN: readonly Unit[] = [
    { walk: [bannerCarrier], rows: 1 },
    { walk: [moonflowerDancer], rows: 1 },
    { float: dragonDance, long: 1.05 },
    { walk: [pinkScarfDancer, blueScarfDancer], rows: 2 },
    { float: mulansDrumFloat, long: 0.8 },
    { walk: [lionCostume, dragonCostume], rows: 1 },
    { walk: [fanDancer], rows: 2 },
    { walk: [orangeParasolDancer, blueParasolDancer], rows: 2 },
    { walk: [flagCarrier], rows: 1 },
];
