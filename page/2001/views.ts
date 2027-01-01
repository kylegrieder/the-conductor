import { LIFT, type Orbit } from '../scene/camera';
import type { Tier } from '../then/era';

// Both parks, from over the pier.
export const WHOLE_RESORT: Orbit = {
    ...{ x: -8, y: 0, z: 2, distance: 128 },
    ...{ turn: -0.35, tilt: 0.66 },
};

// Closer than this the attractions are named, and further away only the lands.
const NEAR = 74;
const SLACK = 4;
export const tierAt = (distance: number, before: Tier): Tier =>
    distance > NEAR + (before === 'lands' ? -SLACK : SLACK) ? 'lands' : 'attractions';

interface Spot {
    // Where its name floats.
    readonly at: readonly [x: number, y: number, z: number];
    readonly look?: Partial<Orbit>;
}

export const SPOTS: Readonly<Record<string, Spot>> = {
    disneyland: {
        at: [0, 4.4, -36],
        look: { z: -33, distance: 70, tilt: 0.6, turn: 0.15 },
    },
    'california-adventure': {
        at: [-12, 4.2, 28],
        look: { x: -11, z: 27, distance: 68, tilt: 0.6, turn: 0.25 },
    },
    'downtown-disney': { at: [-44, 2.4, 0], look: { distance: 40, turn: 0.1, tilt: 0.55 } },
    'grand-californian': { at: [-26, 2.8, 12], look: { distance: 34, tilt: 0.55 } },
    'paradise-pier-hotel': { at: [-54, 6.8, 32], look: { distance: 44, turn: 0.5, tilt: 0.4 } },
    'california-screamin': {
        at: [-25.3, 3.8, 52.4],
        look: { z: 50, distance: 26, turn: 2.65, tilt: 0.3 },
    },
    'sun-wheel': {
        at: [-29.5, 5.9, 44],
        look: { y: 2.2, distance: 22, turn: 2.4, tilt: 0.18 },
    },
    maliboomer: { at: [-35.7, 6.1, 43.2], look: { y: 2, distance: 26, turn: 1.9, tilt: 0.25 } },
    'orange-stinger': { at: [-33.9, 3, 38.2], look: { distance: 15, turn: 1.3, tilt: 0.4 } },
    'mulholland-madness': { at: [-37.8, 2, 30.6], look: { distance: 18, turn: 0.2, tilt: 0.5 } },
    'golden-dreams': { at: [-19.1, 2.4, 31.9], look: { distance: 18, tilt: 0.4 } },
    'sunshine-plaza': { at: [0.2, 2.9, 18.6], look: { distance: 19, turn: 2.85, tilt: 0.3 } },
    'golden-gate': { at: [0, 3, 9.7], look: { distance: 20, turn: 3.1, tilt: 0.3 } },
    'superstar-limo': { at: [16.8, 2.3, 9], look: { y: 0.5, distance: 10, turn: -0.3, tilt: 0.3 } },
    'bountiful-valley-farm': { at: [6, 1.6, 23], look: { distance: 17, tilt: 0.5 } },
    soarin: { at: [-7, 2.3, 11.6], look: { distance: 20, turn: -0.4, tilt: 0.45 } },
    'grizzly-river-run': { at: [-14.5, 4.6, 18.5], look: { distance: 28, tilt: 0.45 } },
    timon: { at: [9, 0.8, 38], look: { distance: 34, tilt: 0.6 } },
    'rocket-rods': { at: [15.4, 1.6, -33.4], look: { distance: 19, turn: -0.9, tilt: 0.45 } },
    'submarine-lagoon': { at: [18, 1, -43], look: { distance: 20, turn: -0.3, tilt: 0.55 } },
    'splash-mountain': { at: [-32, 2.8, -33], look: { distance: 19, turn: 1.4, tilt: 0.4 } },
    'country-bears': { at: [-38, 1.6, -37.8], look: { distance: 18, turn: 1, tilt: 0.5 } },
    'thunder-ranch': { at: [-12.4, 1.6, -54], look: { distance: 18, tilt: 0.55 } },
};
const USUAL = { y: 0.6, distance: 24, turn: 0.2, tilt: 0.5 } as const;

export function viewOf(id: string, lifted: boolean): Orbit {
    const { at: [x, , z] = [0, 0, 0], look = {} } = SPOTS[id] ?? {};
    const view: Orbit = { ...USUAL, x, z, ...look };
    const short = lifted ? (LIFT * view.distance) / 42 : 0;
    return {
        ...view,
        x: view.x + Math.sin(view.turn) * short,
        z: view.z + Math.cos(view.turn) * short,
    };
}
