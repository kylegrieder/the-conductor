import { BoxGeometry, CylinderGeometry, OctahedronGeometry, Vector3 } from 'three';

import type { Flat } from '../map/types';
import { WALL } from './architecture';
import { addFransokyoCourt, courtFootprints } from './fransokyo-court';
import { addFransokyoFronts, frontFootprints } from './fransokyo-fronts';
import { addFransokyoRoofs, canneryFootprints } from './fransokyo-roofs';
import { addFransokyoStreet, streetFootprints } from './fransokyo-street';
import { addFransokyoTerrace, terraceFootprints } from './fransokyo-terrace';
import { circle } from './outline';
import type { Pieces, Put } from './pieces';
import { addDeck } from './raised-deck';
import { BOULDER, addBoulder } from './rock-shapes';
import { band } from './shapes';
import { addTimber, alongLine, spaced, type Point } from './timber';
import { TORII_BRIDGE } from './waterfront-ways';

const [VERMILION, STONE] = ['#e0482a', '#9c968c'];

const [START, END] = [TORII_BRIDGE.line[0], TORII_BRIDGE.line[1]] as const;
const [RUN_X, RUN_Z] = [(END?.[0] ?? 0) - (START?.[0] ?? 0), (END?.[1] ?? 0) - (START?.[1] ?? 0)];
const TURN = Math.atan2(RUN_X, RUN_Z);
const spot = (share: number): readonly [number, number] => [
    (START?.[0] ?? 0) + RUN_X * share,
    (START?.[1] ?? 0) + RUN_Z * share,
];
// Where the two gateways stand along the bridge.
const TOWERS = [0.27, 0.73] as const;
const POST = 0.41;
// How high each crossbeam is, how far it reaches to each side, and how far its ends sweep up.
const BEAMS = [
    { y: 0.74, reach: 0.47, sweep: 0.03, thick: 0.07 },
    { y: 1.34, reach: 0.52, sweep: 0.05, thick: 0.08 },
    { y: 1.78, reach: 0.68, sweep: 0.12, thick: 0.11 },
] as const;

// A beam that lies level in the middle and curves up towards both ends.
function sweptBeam({ y, reach, sweep, thick }: (typeof BEAMS)[number], deep: number) {
    const steps = 8;
    const line = (up: number, z: number) =>
        Array.from({ length: steps + 1 }, (_, i) => {
            const share = (i / steps) * 2 - 1;
            return [share * reach, y + up + sweep * Math.abs(share) ** 2.4, z];
        });
    const [top, foot] = [thick / 2, -thick / 2];
    const [front, back] = [deep / 2, -deep / 2];
    return [
        band(line(foot, front), line(top, front)),
        band(line(top, back), line(foot, back)),
        band(line(top, front), line(top, back)),
        band(line(foot, back), line(foot, front)),
    ];
}

function addGateway(pieces: Pieces, share: number): void {
    const [x, z] = spot(share);
    const put = pieces.group(x, z, 1, { turn: TURN });
    for (const side of [-1, 1]) {
        put(new CylinderGeometry(0.11, 0.13, 0.2, 10), STONE, [side * POST, 0.1, 0]);
        put(new BoxGeometry(0.075, 1.6, 0.075), VERMILION, [side * POST, 1, 0]);
    }
    BEAMS.forEach((beam, i) => {
        for (const face of sweptBeam(beam, i === 2 ? 0.13 : 0.09)) {
            put(face, VERMILION, [0, 0, 0]);
        }
    });
    put(new BoxGeometry(0.06, 0.4, 0.05), VERMILION, [0, 1.56, 0]);
}

// Cables that hang from the gateways, down to both ends of the bridge.
function addCables(put: Put): void {
    const across = new Vector3(RUN_Z, 0, -RUN_X).normalize().multiplyScalar(POST);
    const at = (share: number, y: number, side: number): Point => {
        const [x, z] = spot(share);
        return [x + across.x * side, y, z + across.z * side];
    };
    const [first, second] = TOWERS;
    const sag = (from: number, to: number, high: readonly [number, number], drop: number) =>
        Array.from({ length: 9 }, (_, i) => {
            const share = i / 8;
            const y = high[0] + (high[1] - high[0]) * share - drop * 4 * share * (1 - share);
            return [from + (to - from) * share, y] as const;
        });
    for (const side of [-1, 1]) {
        for (const cable of [
            sag(0.01, first, [0.28, 1.76], 0.22),
            sag(first, second, [1.76, 1.76], 1.05),
            sag(second, 0.99, [1.76, 0.28], 0.22),
        ]) {
            const line = cable.map(([share, y]) => at(share, y, side));
            alongLine(line, (from, to) => addTimber(put, VERMILION, from, to, 0.012));
            for (const [x, y, z] of spaced(line, 0.09)) {
                const bulb = new OctahedronGeometry(0.014);
                put(bulb, '#ffe2a0', [x, y - 0.014, z], undefined, WALL.neon);
            }
        }
    }
}

// The bridge over the inlet, which was there before its gates.
export function addInletBridge(put: Put, deck: string, rail: string): void {
    addDeck(put, TORII_BRIDGE, {
        deck,
        side: rail,
        thick: 0.06,
        fence: {
            colour: rail,
            height: 0.16,
            bars: 2,
            gap: 0.26,
            thick: 0.02,
            braced: true,
        },
        open: [[-12.35, 36.75, 0.3]],
    });
}

function addToriiBridge(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    addInletBridge(put, '#a8553e', VERMILION);
    TOWERS.forEach((share) => addGateway(pieces, share));
    addCables(put);
    for (const [x, z, size] of [
        [-15.35, 35.75, 0.16],
        [-15.05, 35.95, 0.1],
        [-12.75, 35.6, 0.13],
        [-13.05, 35.35, 0.1],
        [-13.6, 36.75, 0.12],
        [-14.15, 37.4, 0.09],
    ] as const) {
        addBoulder(put, [x, z], size, BOULDER);
    }
}

export function addSanFransokyo(pieces: Pieces): void {
    addToriiBridge(pieces);
    addFransokyoTerrace(pieces);
    addFransokyoStreet(pieces);
    addFransokyoRoofs(pieces);
    addFransokyoFronts(pieces);
    addFransokyoCourt(pieces);
}

export const fransokyoFootprints = (): readonly Flat[] => [
    ...streetFootprints(),
    ...canneryFootprints(),
    ...frontFootprints(),
    ...courtFootprints(),
    ...TOWERS.flatMap((share) => {
        const [x, z] = spot(share);
        return [-1, 1].map((side) =>
            circle(x + Math.cos(TURN) * side * POST, z - Math.sin(TURN) * side * POST, 0.1),
        );
    }),
    ...terraceFootprints(),
];
