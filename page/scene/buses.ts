import {
    Color,
    InstancedMesh,
    Group,
    Matrix4,
    Quaternion,
    Vector3,
    type BufferGeometry,
} from 'three';

import type { ResortMap } from '../map/types';
import { BUS_SIZE, busLines, busPlace, turnsInAfter, type BusLine } from './bus-line';
import type { BusKind } from './bus-routes';
import { box, carPart, joined } from './cars';
import { face } from './facing';
import { litMaterial, type Uniforms } from './materials';

type Range = readonly [from: number, to: number];

const [GLASS, RUBBER, TRIM] = [0.13, 0.07, 0.55];
const PROUD = 0.004;

const block = ([x0, x1]: Range, [y0, y1]: Range, [z0, z1]: Range, shade: number, lamp = 0) =>
    carPart(
        box([x1 - x0, y1 - y0, z1 - z0], [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2]),
        lamp,
        shade,
    );

function wheels(half: number, axles: readonly number[]): BufferGeometry[] {
    return axles.flatMap((z) =>
        [-half, half - 0.04].map((x) =>
            block([x - PROUD, x + 0.04 + PROUD], [0, 0.085], [z - 0.045, z + 0.045], RUBBER),
        ),
    );
}

function lamps(half: number, front: number, back: number): BufferGeometry[] {
    return [-half + 0.045, half - 0.045].flatMap((x) => [
        block([x - 0.025, x + 0.025], [0.075, 0.11], [front - 0.01, front + 0.01], 1, 1),
        block([x - 0.02, x + 0.02], [0.085, 0.13], [back - 0.01, back + 0.01], 1, 2),
    ]);
}

// A van's nose in front of a taller cabin.
function shuttleShape(): BufferGeometry {
    const { length, width, height } = BUS_SIZE.shuttle;
    const [side, end] = [width / 2, length / 2];
    const nose = end - 0.13;
    return joined([
        block([-side, side], [0.035, height - 0.03], [-end, nose - 0.05], 1),
        block([-side + 0.015, side - 0.015], [0.035, 0.145], [nose - 0.05, end], 1),
        block([-side + 0.02, side - 0.02], [0.145, 0.235], [nose - 0.05, nose + 0.01], GLASS),
        block([-side - PROUD, side + PROUD], [0.155, 0.235], [-end + 0.07, nose - 0.1], GLASS),
        block([-side + 0.04, side - 0.04], [0.165, 0.235], [-end - PROUD, -end + 0.02], GLASS),
        block([-side - PROUD, side + PROUD], [0.09, 0.105], [-end + 0.03, nose - 0.06], TRIM),
        block([-0.06, 0.06], [height - 0.03, height], [-0.2, 0], 0.85),
        ...wheels(side, [-0.2, 0.24]),
        ...lamps(side, end, -end),
    ]);
}

// A full-size city bus, with its doors on the right.
function coachShape(): BufferGeometry {
    const { length, width, height } = BUS_SIZE.coach;
    const [side, end] = [width / 2, length / 2];
    const door = (z: number) =>
        block([-side - 2 * PROUD, -side + 0.02], [0.055, 0.25], [z - 0.05, z + 0.05], 0.2);
    return joined([
        block([-side, side], [0.035, height - 0.035], [-end, end], 1),
        block([-side - PROUD, side + PROUD], [0.155, 0.25], [-end + 0.12, end - 0.07], GLASS),
        block([-side + 0.012, side - 0.012], [0.14, 0.27], [end - 0.03, end + PROUD], GLASS),
        block([-side + 0.04, side - 0.04], [0.175, 0.25], [-end - PROUD, -end + 0.02], GLASS),
        block([-side - PROUD, side + PROUD], [0.085, 0.105], [-end + 0.03, end - 0.03], TRIM),
        door(end - 0.12),
        door(-0.02),
        block([-0.09, 0.09], [height - 0.035, height], [-0.5, -0.25], 0.8),
        block([-0.07, 0.07], [height - 0.035, height - 0.01], [0.1, 0.32], 0.85),
        ...wheels(side, [-0.33, 0.38]),
        ...lamps(side, end, -end),
    ]);
}

const SHAPES: Readonly<Record<BusKind, () => BufferGeometry>> = {
    shuttle: shuttleShape,
    coach: coachShape,
};

interface Seat {
    readonly line: BusLine;
    readonly bus: number;
}

function fleet(kind: BusKind, lines: readonly BusLine[], uniforms: Uniforms) {
    const seats = lines
        .filter(({ route }) => route.kind === kind)
        .flatMap((line) => Array.from({ length: line.buses }, (_, bus): Seat => ({ line, bus })));
    const material = litMaterial(uniforms, { surface: 'car', vertexColors: true });
    const mesh = new InstancedMesh(SHAPES[kind](), material, seats.length);
    mesh.name = kind;
    mesh.frustumCulled = false;
    mesh.receiveShadow = true;
    seats.forEach(({ line, bus }, i) =>
        mesh.setColorAt(i, new Color(line.route.colours[bus % line.route.colours.length])),
    );
    return { mesh, seats };
}

export interface Buses {
    readonly object: Group;
    // `comes` is asked whether a bus that turns in after so many seconds runs at all.
    move(seconds: number, comes?: (turnsIn: number) => boolean): void;
}

export function createBuses(
    map: Pick<ResortMap, 'streets' | 'surroundings'>,
    uniforms: Uniforms,
): Buses {
    const lines = busLines(map);
    const fleets = (['shuttle', 'coach'] as const).map((kind) => fleet(kind, lines, uniforms));
    const [rotation, matrix, scale] = [new Quaternion(), new Matrix4(), new Vector3()];
    function move(seconds: number, comes: (turnsIn: number) => boolean = () => true): void {
        for (const { mesh, seats } of fleets) {
            seats.forEach(({ line, bus }, i) => {
                const { at, ahead, size } = busPlace(line, bus, seconds);
                const runs = comes(turnsInAfter(line, bus, seconds));
                scale.setScalar(runs ? Math.max(size, 0.001) : 0.001);
                mesh.setMatrixAt(i, matrix.compose(at, face(rotation, ahead), scale));
            });
            mesh.instanceMatrix.needsUpdate = true;
        }
    }
    move(0);
    return { object: new Group().add(...fleets.map(({ mesh }) => mesh)), move };
}
