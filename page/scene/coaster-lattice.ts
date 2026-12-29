import { BufferGeometry, Float32BufferAttribute, Vector3, type CatmullRomCurve3 } from 'three';

import type { ResortMap } from '../map/types';
import { contains, edgeDistance, extent, points, ring, segments } from './outline';
import type { Put } from './pieces';
import { EXTRA_WALKS, raisedAt } from './raised-ways';

export interface Lattice {
    readonly colour: string;
    readonly gap: number;
    // How high each storey of the frame is.
    readonly storey: number;
    readonly half: number;
    readonly thick: number;
    // How much further out the legs stand for every unit of height.
    readonly splay: number;
}

interface Stop {
    readonly at: Vector3;
    readonly side: Vector3;
}
type Clear = (from: Vector3, to: Vector3) => boolean;
type Open = (at: Vector3) => boolean;

const CELL = 0.5;
const cell = (x: number, z: number) => `${Math.floor(x / CELL)},${Math.floor(z / CELL)}`;
// The space a train needs beside, below and above the middle of its track.
const TRAIN = { half: 0.14, below: 0.015, above: 0.27 } as const;
const HEADROOM = 0.38;
const FROM_WALK = 0.34;
const HIGHEST_WALK = 0.35;
const GRAIN = 0.03;

function trainRoom(curve: CatmullRomCurve3): (at: Vector3) => boolean {
    const filed = new Map<string, Vector3[]>();
    for (const at of curve.getSpacedPoints(Math.ceil(curve.getLength() / 0.06))) {
        const name = cell(at.x, at.z);
        const near = filed.get(name);
        if (near) near.push(at);
        else filed.set(name, [at]);
    }
    const steps = [-1, 0, 1];
    return ({ x, y, z }) =>
        !steps.some((dx) =>
            steps.some((dz) =>
                filed
                    .get(cell(x + dx * CELL, z + dz * CELL))
                    ?.some(
                        (at) =>
                            y > at.y - TRAIN.below &&
                            y < at.y + TRAIN.above &&
                            Math.hypot(at.x - x, at.z - z) < TRAIN.half,
                    ),
            ),
        );
}

// Whether guests may be at a place, on the ground or on a raised walk.
export function guestGround(
    map: ResortMap,
    near: readonly { readonly x: number; readonly z: number }[],
) {
    const [xs, zs] = [near.map(({ x }) => x), near.map(({ z }) => z)];
    const [x0, x1] = [Math.min(...xs) - 1, Math.max(...xs) + 1];
    const [z0, z1] = [Math.min(...zs) - 1, Math.max(...zs) + 1];
    const around = (outline: readonly number[]) => {
        const box = extent(points(outline));
        return box.x1 > x0 && box.x0 < x1 && box.z1 > z0 && box.z0 < z1;
    };
    const walks = [...map.paths, ...EXTRA_WALKS.map(({ line }) => line.flat())]
        .flatMap(segments)
        .filter(([a, b]) => around([a.x, a.y, b.x, b.y]));
    const plazas = map.plazas.filter(around).map(ring);
    const known = new Map<string, boolean>();
    return (x: number, z: number) => {
        const name = `${Math.round(x / GRAIN)},${Math.round(z / GRAIN)}`;
        const answer =
            known.get(name) ??
            (walks.some(
                (walk) =>
                    Math.abs(walk[0].x + walk[1].x - 2 * x) < Math.abs(walk[0].x - walk[1].x) + 1 &&
                    Math.abs(walk[0].y + walk[1].y - 2 * z) < Math.abs(walk[0].y - walk[1].y) + 1 &&
                    edgeDistance(walk, x, z) < FROM_WALK,
            ) ||
                plazas.some((plaza) => contains(plaza, x, z)));
        known.set(name, answer);
        return answer;
    };
}

function clearance(map: ResortMap, curve: CatmullRomCurve3, open: Open): Clear {
    const roomy = trainRoom(curve);
    const guests = guestGround(map, curve.points);
    const offWalks = ({ x, y, z }: Vector3) => {
        const deck = raisedAt(x, z);
        return y > deck - 0.02 && (y > deck + HEADROOM || !guests(x, z));
    };
    return (from, to) => {
        const count = Math.ceil(from.distanceTo(to) / 0.07);
        return Array.from({ length: count + 1 }, (_, i) => from.clone().lerp(to, i / count)).every(
            (at) => roomy(at) && open(at) && (at.y > HIGHEST_WALK + HEADROOM || offWalks(at)),
        );
    };
}

// A timber with three sides, or a flat one that shows from both sides.
function timbers() {
    const corners: number[] = [];
    const face = (...at: readonly Vector3[]) => at.forEach((p) => corners.push(p.x, p.y, p.z));
    const quad = (a: Vector3, b: Vector3, c: Vector3, d: Vector3) => {
        face(a, b, c);
        face(a, c, d);
    };
    return {
        leg(from: Vector3, to: Vector3, thick: number) {
            const rings = [from, to].map((at) =>
                [0, 1, 2].map((i) => {
                    const angle = (i / 3) * Math.PI * 2;
                    return new Vector3(Math.sin(angle) * thick, 0, Math.cos(angle) * thick).add(at);
                }),
            );
            const [low, high] = rings;
            [0, 1, 2].forEach((i) => {
                const [a, b] = [low?.[i], low?.[(i + 1) % 3]];
                const [d, c] = [high?.[i], high?.[(i + 1) % 3]];
                if (a && b && c && d) quad(a, b, c, d);
            });
        },
        brace(from: Vector3, to: Vector3, thick: number) {
            const wide = new Vector3(0, thick / 2);
            const [a, b] = [from.clone().sub(wide), to.clone().sub(wide)];
            const [c, d] = [to.clone().add(wide), from.clone().add(wide)];
            quad(a, b, c, d);
            quad(d, c, b, a);
        },
        geometry() {
            const geometry = new BufferGeometry();
            geometry.setAttribute('position', new Float32BufferAttribute(corners, 3));
            geometry.computeVertexNormals();
            return geometry;
        },
    };
}

function legAt({ at, side }: Stop, way: 1 | -1, { half, splay }: Lattice) {
    const top = at.y - 0.05;
    const on = (y: number) =>
        new Vector3(at.x, y, at.z).addScaledVector(side, way * (half + splay * (top - y)));
    return { top, on };
}
type Leg = ReturnType<typeof legAt>;
interface Bent {
    readonly at: Vector3;
    readonly legs: readonly [Leg | null, Leg | null];
}

function bentAt(curve: CatmullRomCurve3, along: number, lattice: Lattice, clear: Clear): Bent {
    const length = curve.getLength();
    const near = (step: number): Bent => {
        const share = ((along + step) / length + 1) % 1;
        const [at, ahead] = [curve.getPointAt(share), curve.getTangentAt(share)];
        const stop = { at, side: new Vector3(ahead.z, 0, -ahead.x).normalize() };
        const stand = (way: 1 | -1) => {
            const leg = legAt(stop, way, lattice);
            return clear(leg.on(0), leg.on(leg.top)) ? leg : null;
        };
        return { at, legs: [stand(1), stand(-1)] };
    };
    const standing = ({ legs }: Bent) => legs.filter(Boolean).length;
    let best = near(0);
    for (const step of [0.12, -0.12, 0.24, -0.24, 0.34, -0.34]) {
        if (standing(best) === 2) break;
        const other = near(step);
        if (standing(other) > standing(best)) best = other;
    }
    return best;
}

// Upright frames of legs and braces under a coaster's track, wherever a leg can stand.
export function latticeBents(
    map: ResortMap,
    curve: CatmullRomCurve3,
    lattice: Lattice,
    wanted: (at: Vector3, ahead: Vector3) => boolean,
    open: Open = () => true,
): { readonly bents: readonly Bent[]; readonly clear: Clear } {
    const clear = clearance(map, curve, open);
    const length = curve.getLength();
    const count = Math.floor(length / lattice.gap);
    const bents = Array.from({ length: count }, (_, i) => (i / count) * length)
        .filter((along) =>
            wanted(curve.getPointAt(along / length), curve.getTangentAt(along / length)),
        )
        .map((along) => bentAt(curve, along, lattice, clear))
        .filter(({ legs }) => legs.some(Boolean));
    return { bents, clear };
}

// The lines between the feet of the frames where a brace comes down to the ground.
export function lowBraces(
    { bents, clear }: ReturnType<typeof latticeBents>,
    { gap }: Lattice,
): readonly (readonly [Vector3, Vector3])[] {
    const between = (from?: Leg | null, to?: Leg | null) => {
        const [a, b] = [from?.on(0.02), to?.on(0.02)];
        return a && b && clear(a, b) ? [[a, b] as const] : [];
    };
    return bents.flatMap(({ at, legs: [left, right] }, i) => {
        const next = bents[i + 1];
        const across = between(left, right);
        if (!next || next.at.distanceTo(at) > gap * 1.8) return across;
        return [...across, ...between(left, next.legs[0]), ...between(right, next.legs[1])];
    });
}

export function addLattice(
    put: Put,
    { bents, clear }: ReturnType<typeof latticeBents>,
    lattice: Lattice,
): void {
    const { storey, thick, gap, colour } = lattice;
    const frame = timbers();
    const brace = (from: Vector3, to: Vector3) => {
        if (clear(from, to)) frame.brace(from, to, thick * 1.5);
    };
    const levels = (top: number) =>
        Array.from({ length: Math.floor((top - 0.12) / storey) }, (_, i) => (i + 1) * storey);
    bents.forEach(({ at, legs: [left, right] }, i) => {
        for (const leg of [left, right]) if (leg) frame.leg(leg.on(0), leg.on(leg.top), thick);
        if (left && right) {
            const all = [0.02, ...levels(left.top), left.top];
            all.slice(1).forEach((y, k) => {
                const below = all[k] ?? 0;
                brace(left.on(y), right.on(y));
                const [a, b] = (i + k) % 2 ? [left, right] : [right, left];
                brace(a.on(below), b.on(y));
            });
        }
        const next = bents[i + 1];
        if (!next || next.at.distanceTo(at) > gap * 1.8) return;
        [left, right].forEach((leg, side) => {
            const other = next.legs[side];
            if (!leg || !other) return;
            const all = [0.02, ...levels(Math.min(leg.top, other.top))];
            all.slice(1).forEach((y, k) => {
                brace(leg.on(y), other.on(y));
                if ((i + k + side) % 2) brace(leg.on(all[k] ?? 0), other.on(y));
            });
        });
    });
    put(frame.geometry(), colour, [0, 0, 0]);
}
