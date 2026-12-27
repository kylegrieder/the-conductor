import {
    Group,
    InstancedMesh,
    MathUtils,
    Matrix4,
    Quaternion,
    Vector3,
    type Object3D,
} from 'three';

import type { ResortMap } from '../map/types';
import { clearWalks } from './crowd';
import { createDecor } from './decor/kit';
import { face } from './facing';
import type { Uniforms } from './materials';
import { FLOATS, type FloatName } from './parade-floats';
import { WALKERS, type Costume } from './parade-figures';
import type { ParadeName, Programme, Running } from './parade-route';
import { createPieces } from './pieces';
import { createRandom } from './random';
import { createWatchers, type Watcher } from './watchers';

interface Walk {
    readonly walk: readonly Costume[];
    readonly rows: number;
    readonly across?: number;
}
type Unit = { readonly float: FloatName; readonly long: number } | Walk;

// The order of each parade, as this year's was reported.
const ORDER: Readonly<Record<ParadeName, readonly Unit[]>> = {
    christmas: [
        { float: 'opening', long: 0.65 },
        { walk: ['soldier'], rows: 6 },
        { walk: ['elf'], rows: 2 },
        { float: 'mailroom', long: 0.75 },
        { walk: ['snowman'], rows: 2 },
        { walk: ['skater'], rows: 3 },
        { float: 'frozen', long: 1 },
        { float: 'gingerbreadBook', long: 0.36 },
        { walk: ['baker', 'gingerbread'], rows: 4 },
        { float: 'gingerbreadHouse', long: 0.74 },
        { float: 'ballroom', long: 0.9 },
        { walk: ['courtier'], rows: 3 },
        { float: 'spaceBlocks', long: 0.52 },
        { float: 'jeep', long: 0.46 },
        { walk: ['elf'], rows: 2 },
        { float: 'cowboyBlocks', long: 0.52 },
        { walk: ['victorian'], rows: 4 },
        { float: 'ornamentTree', long: 0.42 },
        { walk: ['reindeer'], rows: 4 },
        { float: 'santa', long: 1.02 },
    ],
    navidad: [
        { walk: ['folklorico'], rows: 3 },
        { walk: ['mojiganga'], rows: 1 },
        { float: 'fiesta', long: 0.8 },
        { walk: ['mariachi'], rows: 2 },
        { walk: ['drummer'], rows: 3 },
    ],
};
const [ROW, ASIDE] = [0.26, 0.09];
export const lengthOf = (unit: Unit): number => ('float' in unit ? unit.long : unit.rows * ROW);

interface Placed {
    // How far behind the front of the parade.
    readonly behind: number;
    readonly aside: number;
    readonly phase: number;
}
interface Company {
    readonly object: Object3D;
    readonly places: readonly Placed[];
    readonly long: number;
    readonly instances?: InstancedMesh;
}

// How far behind the front each unit's middle comes, spread evenly over the parade's length.
export function spacing({ name, long }: Pick<Programme, 'name' | 'long'>): readonly number[] {
    const units = ORDER[name];
    const gap = (long - units.reduce((sum, unit) => sum + lengthOf(unit), 0)) / (units.length - 1);
    let from = 0;
    return units.map((unit) => {
        const middle = from + lengthOf(unit) / 2;
        from += lengthOf(unit) + gap;
        return middle;
    });
}

function companiesOf(programme: Programme, uniforms: Uniforms): readonly Company[] {
    const walking = new Map<Costume, Placed[]>();
    const middles = spacing(programme);
    const floats = ORDER[programme.name].flatMap((unit, i): Company[] => {
        const middle = middles[i] ?? 0;
        if ('float' in unit) {
            const decor = createDecor({ uniforms }, 61 + i);
            FLOATS[unit.float](decor);
            const object = decor.build();
            object.name = unit.float;
            return [{ object, long: unit.long, places: [{ behind: middle, aside: 0, phase: i }] }];
        }
        const { walk, rows } = unit;
        for (let row = 0; row < rows; row++)
            for (const side of [-1, 1]) {
                const costume = walk[(row + (side > 0 ? 1 : 0)) % walk.length];
                if (!costume) continue;
                const behind = middle + (row - (rows - 1) / 2) * ROW;
                const placed = { behind, aside: side * ASIDE, phase: row * 0.9 + side };
                walking.set(costume, [...(walking.get(costume) ?? []), placed]);
            }
        return [];
    });
    const walkers = [...walking].map(([costume, places]): Company => {
        const pieces = createPieces();
        WALKERS[costume](pieces.group(0, 0));
        const { geometry, material } = pieces.build(uniforms);
        const instances = new InstancedMesh(geometry, material, places.length);
        instances.name = costume;
        instances.frustumCulled = false;
        return { object: instances, places, long: 0.05, instances };
    });
    return [...floats, ...walkers];
}

const BRIDGE = { at: new Vector3(4.05, 0, -38), high: 0.06 } as const;
const ENDS = 0.8;
export interface Cast {
    readonly object: Object3D;
    move(running: Running, time: number): void;
}

const STAND = 0.42;
// Guests who line both sides of the way to watch.
function lineTheWay({ curve }: Programme, map: ResortMap): readonly Watcher[] {
    const random = createRandom(67);
    const clear = clearWalks(map);
    const long = curve.getLength();
    const guests: Watcher[] = [];
    for (let along = ENDS; along < long - ENDS; along += 0.045) {
        const [at, ahead] = [curve.getPointAt(along / long), curve.getTangentAt(along / long)];
        for (const side of [-1, 1]) {
            const out = side * (STAND + random() * 0.14);
            const spot = [at.x + ahead.z * out, at.z - ahead.x * out] as const;
            if (random() < 0.25 || !clear(spot, spot)) continue;
            guests.push({ x: spot[0], z: spot[1], order: along });
        }
    }
    return guests;
}

interface Stood {
    readonly at: Vector3;
    readonly ahead: Vector3;
    readonly size: number;
}
// The place of a point of the parade, or nothing before it has set out and after it has left.
function stand(
    { behind, aside }: Placed,
    length: number,
    { programme: { curve }, head, back }: Running,
): Stood | undefined {
    const [along, way] = [head - behind, curve.getLength()];
    const size = Math.min(along / ENDS, (way - along) / ENDS, 1);
    if (size <= 0) return undefined;
    const point = (metres: number) => {
        const share = Math.min(Math.max((along + metres) / way, 0), 1);
        return curve.getPointAt(back ? 1 - share : share);
    };
    const [front, rear] = [point(length * 0.35 + 0.01), point(-length * 0.35 - 0.01)];
    const ahead = front.clone().sub(rear).normalize();
    const at = front.add(rear).multiplyScalar(0.5);
    // Up over the bridge, whose deck stands a little above the ground
    at.y = BRIDGE.high * (1 - MathUtils.smoothstep(at.distanceTo(BRIDGE.at), 0.5, 1.3));
    at.x += ahead.z * aside;
    at.z -= ahead.x * aside;
    return { at, ahead, size };
}

const [TURN, MATRIX, SCALE] = [new Quaternion(), new Matrix4(), new Vector3()];
// Where one performer is at this step, in time with the music.
function stepTo({ at, ahead, size }: Stood, { phase }: Placed, time: number): Matrix4 {
    const beat = time * 5 + phase * 2;
    const sway = Math.sin(beat) * 0.3;
    at.y += Math.abs(Math.sin(beat)) * 0.014;
    ahead.set(ahead.x + ahead.z * sway, 0, ahead.z - ahead.x * sway);
    face(TURN, ahead.normalize());
    return MATRIX.compose(at, TURN, SCALE.setScalar(size));
}

export function buildCast(programme: Programme, map: ResortMap, uniforms: Uniforms): Cast {
    const { curve, long } = programme;
    const [companies, way] = [companiesOf(programme, uniforms), curve.getLength()];
    const watchers = createWatchers(lineTheWay(programme, map), uniforms, createRandom(68));
    const object = new Group().add(watchers.object, ...companies.map((company) => company.object));
    object.name = `parade ${programme.name}`;
    // The shadows are drawn less often than the parade moves
    object.traverse((part) => (part.castShadow = false));

    return {
        object,
        move(running, time) {
            // Word spreads down the way faster than the parade comes
            const [from, to] = [running.head - long, running.head * 4];
            if (running.back) watchers.show(way - to, way - from);
            else watchers.show(from, to);
            for (const { places, instances, object: piece, long: length } of companies) {
                places.forEach((placed, i) => {
                    const stood = stand(placed, length, running);
                    if (instances) {
                        const gone = MATRIX.makeScale(0, 0, 0);
                        instances.setMatrixAt(i, stood ? stepTo(stood, placed, time) : gone);
                        return;
                    }
                    piece.visible = stood !== undefined;
                    if (!stood) return;
                    piece.position.copy(stood.at);
                    face(piece.quaternion, stood.ahead);
                    piece.scale.setScalar(stood.size);
                });
                if (instances) instances.instanceMatrix.needsUpdate = true;
            }
        },
    };
}
