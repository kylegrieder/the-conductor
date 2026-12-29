import {
    BoxGeometry,
    BufferGeometry,
    Float32BufferAttribute,
    Group,
    Mesh,
    Vector3,
    type Object3D,
} from 'three';

import { litMaterial, type Uniforms } from '../scene/materials';
import { createPieces, type Pieces } from '../scene/pieces';
import { DRIVE, FREEWAY, RAMPS, ROADS } from './groves';
import { loft } from './solids';

const FAR = 320;

// A two-lane road with a yellow line down its middle, along one axis of the map.
function roadGeometry(
    list: readonly { readonly x?: number; readonly z?: number; readonly width: number }[],
): BufferGeometry {
    const position: number[] = [];
    const wall: number[] = [];
    const index: number[] = [];
    list.forEach(({ x, z, width }, i) => {
        const first = position.length / 3;
        // Crossing roads lie one above the other, or they would flicker.
        const up = 0.02 + i * 0.004;
        for (const [across, along] of [
            [0, -FAR],
            [2, -FAR],
            [2, FAR],
            [0, FAR],
        ] as const) {
            const side = (across - 1) * (width / 2);
            position.push(
                ...(x === undefined ? [along, up, (z ?? 0) + side] : [x + side, up, along]),
            );
            wall.push(across, along, -2);
        }
        const [a, b] = x === undefined ? [first + 1, first + 3] : [first + 3, first + 1];
        index.push(first, a, first + 2, first, first + 2, b);
    });
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(position, 3));
    geometry.setAttribute('wall', new Float32BufferAttribute(wall, 3));
    const up = Array.from({ length: position.length }, (_, i) => Number(i % 3 === 1));
    geometry.setAttribute('normal', new Float32BufferAttribute(up, 3));
    return geometry.setIndex(index);
}

const flat = (half: number, up: number) =>
    [
        [half, up],
        [-half, up],
    ] as const;
const [CONCRETE, GRASS, ASPHALT] = ['#a5a29a', '#857f52', '#66676a'];
// A road meets the bank at half a right angle, so its opening is longer than the bank is wide.
const [HIGH, OPENING] = [0.52, 3.6];

// The new Santa Ana Freeway on its bank, carried over each road that it crosses.
function addFreeway(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    const [start, end] = FREEWAY.map(([x, z]) => new Vector3(x, 0, z));
    if (!start || !end) return;
    const long = start.distanceTo(end);
    const at = (metres: number) => start.clone().lerp(end, metres / long);
    const [byX, byZ] = [(end.x - start.x) / long, (end.z - start.z) / long];
    const crossings = [
        (ROADS.west.x - start.x) / byX,
        (ROADS.harbor.x - start.x) / byX,
        (ROADS.ball.z - start.z) / byZ,
        (ROADS.katella.z - start.z) / byZ,
    ].toSorted((a, b) => a - b);
    const starts = [0, ...crossings.map((metres) => metres + OPENING)];
    const ends = [...crossings.map((metres) => metres - OPENING), long];
    starts.forEach((from, i) => {
        const bank = [
            [2.7, 0],
            [1.62, HIGH - 0.02],
            [-1.62, HIGH - 0.02],
            [-2.7, 0],
        ] as const;
        const to = ends[i] ?? long;
        const [first, last] = [at(from), at(to)];
        const line = [first, at(from + 0.3), at(to - 0.3), last];
        const rise = (spot: Vector3) => Number(spot !== first && spot !== last);
        put(loft(line, bank, rise), GRASS, [0, 0, 0]);
    });
    const whole = [at(0), at(long)];
    put(loft(whole, flat(1.5, HIGH)), CONCRETE, [0, 0, 0]);
    put(loft(whole, flat(0.18, HIGH + 0.012)), GRASS, [0, 0, 0]);
    for (const metres of crossings) {
        const { x, z } = at(metres);
        const bridge = pieces.group(x, z, 1, { turn: Math.atan2(byX, byZ) });
        bridge(new BoxGeometry(3.3, 0.1, OPENING * 2 + 0.7), '#b9b5aa', [0, HIGH - 0.06, 0]);
        for (const side of [-1, 1])
            bridge(new BoxGeometry(0.05, 0.14, OPENING * 2 + 0.7), '#c9c5ba', [
                side * 1.62,
                HIGH + 0.04,
                0,
            ]);
    }
}

function addRamps(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    for (const { x, z, radius } of RAMPS) {
        const round = Array.from({ length: 29 }, (_, i) => {
            const angle = (i / 28) * Math.PI * 2;
            return new Vector3(x + Math.cos(angle) * radius, 0, z + Math.sin(angle) * radius);
        });
        put(loft(round, flat(-0.25, 0.034)), ASPHALT, [0, 0, 0]);
    }
}

export function createRoads(uniforms: Uniforms): Object3D {
    const { west, harbor, katella, ball } = ROADS;
    const roads = new Mesh(
        roadGeometry([west, harbor, katella, ball]),
        litMaterial(uniforms, { surface: 'road', colour: '#5a5b5d' }),
    );
    const pieces = createPieces();
    addFreeway(pieces);
    addRamps(pieces);
    const { x, from, to } = DRIVE;
    const drive = [new Vector3(x, 0, from), new Vector3(x, 0, to)];
    pieces.group(0, 0)(loft(drive, flat(0.32, 0.024)), ASPHALT, [0, 0, 0]);
    const freeway = pieces.build(uniforms);
    freeway.castShadow = false;
    roads.receiveShadow = true;
    return new Group().add(roads, freeway);
}
