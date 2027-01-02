import type { Flat } from '../map/types';
import { WHIRLWIND } from '../scene/pier-midway';
import { circle, contains, ring } from '../scene/outline';
import { THEATER } from '../scene/toontown-theater';
import { CINEMA_GROUND, OPEN_GROUND } from './solid';

const region = (outline: Flat) => {
    const corners = ring(outline);
    return (x: number, z: number): boolean => contains(corners, x, z);
};

// Star Wars: Galaxy's Edge, which took the river's north end, Big Thunder Ranch and a yard in 2016.
const GALAXY: Flat = [
    -42.5, -48.8, -35.6, -48.8, -33.6, -52.6, -28, -55, -23.5, -52.6, -14.6, -51.4, -11.4, -53.4,
    -9.6, -58.6, -6.9, -62.6, -11.8, -66.4, -14.6, -73, -29.6, -73.1, -31.6, -69.2, -41.6, -61,
];
export const inGalaxy = region(GALAXY);
// Cars Land, where guests' cars stood until 2007.
const CARSLAND: Flat = [
    -4.6, 30.4, 1.6, 27, 5, 27, 12, 25.6, 20.4, 25.6, 20.4, 47, 12, 47.4, 11, 51.4, -7.6, 51.4,
    -8.4, 41.6, -3.4, 36.4,
];
export const inCarsLand = region(CARSLAND);
// Avengers Campus, with a farm at its west end and the film theatre at its east end.
const CAMPUS: Flat = [-1.4, 19.6, 4, 16.4, 20.6, 16.4, 20.6, 25.6, 12, 25.6, 5, 27, 0, 27];
export const inCampus = region(CAMPUS);
// Buena Vista Street and Carthay Circle, from the gates to the bridge at Grizzly Peak.
const BUENAVISTA: Flat = [
    -7.6, 5.4, 9, 5.4, 9, 9.6, 4.6, 10.4, 4.6, 16.2, 4, 21.4, -4.2, 21.4, -4.6, 13.4, -7.6, 11,
];
export const inBuenaVista = region(BUENAVISTA);
// The Little Mermaid's palace, on and behind the site of Golden Dreams.
const MERMAID: Flat = [-27.2, 28.2, -19.2, 28.2, -19.2, 33.4, -27.2, 33.4];
export const inMermaid = region(MERMAID);
// Runaway Railway's hall with its painted wall, and the cinema front that leads into it, from 2023.
const TOONRAILWAY: Flat = [-6.6, -78.6, 11.4, -78.6, 11.4, -73.25, -6.6, -73.25];
const TOONCINEMA = circle(THEATER.x, THEATER.z, 0.95);
const inHall = region(TOONRAILWAY);
const inFront = region(TOONCINEMA);
export const inToonRailway = (x: number, z: number): boolean => inHall(x, z) || inFront(x, z);

// The parking structure next to the first one, which opened in 2019.
const STRUCTURE: Flat = [-84.5, -57.4, -56, -57.4, -56, -41, -84.5, -41];
export const inSecondStructure = region(STRUCTURE);

// Where the cinema stood until 2022, with a lawn, a stage and a food hall on its site today.
export const inCinema = region(CINEMA_GROUND);

export const LATER = [
    inCinema,
    inGalaxy,
    inCarsLand,
    inCampus,
    inBuenaVista,
    inMermaid,
    inToonRailway,
];
// Inside Out's whirl, and the two stands that came with Pixar Pier.
const PIXAR_STANDS = [
    [WHIRLWIND.x, WHIRLWIND.z, 0.95],
    [-22.62, 48.05, 0.5],
    [-27.45, 47.55, 0.5],
] as const;
export const inPixarStands = (x: number, z: number): boolean =>
    PIXAR_STANDS.some(([ax, az, reach]) => Math.hypot(ax - x, az - z) < reach);
export const CLEARED: readonly Flat[] = [
    CINEMA_GROUND,
    ...OPEN_GROUND,
    ...[GALAXY, CARSLAND, CAMPUS, BUENAVISTA, MERMAID, TOONRAILWAY, TOONCINEMA, STRUCTURE],
    ...PIXAR_STANDS.map(([x, z, reach]) => circle(x, z, reach)),
];
