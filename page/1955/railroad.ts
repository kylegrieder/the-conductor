import { BoxGeometry, Group, Vector3, type CatmullRomCurve3, type Object3D } from 'three';

import { station } from '../scene/disneyland-models';
import { createEmbankment, trackHeight } from '../scene/embankment';
import type { Uniforms } from '../scene/materials';
import { segments } from '../scene/outline';
import { createPieces, type Pieces, type Put } from '../scene/pieces';
import { createRailroadBed, RAIL_TOP } from '../scene/railroad-bed';
import { depot } from '../scene/railroad-depot';
import { sweep } from '../scene/sweep';
import type { OldPark } from './old-park';
import type { Signs } from './signs';
import { loft, loopOf } from './solids';
import { CASEY_JR, createTrain, FREIGHT, PASSENGER, type Moving } from './trains';
import { outwards } from './trees';

// The track climbed only to the station over the gates, where it still runs today.
const heightAt = (x: number, z: number) => (Math.abs(x) < 14 && z > -12 ? trackHeight(x, z) : 0.09);

export function railroadLoop({ railroad }: OldPark): CatmullRomCurve3 {
    const flat = loopOf(railroad);
    const count = Math.ceil(flat.getLength() / 0.9);
    const even = Array.from({ length: count }, (_, i) => flat.getPointAt(i / count));
    const line = loopOf(even.flatMap(({ x, z }) => [x, z]));
    line.points.forEach((at) => (at.y = heightAt(at.x, at.z)));
    return line;
}

const [NEAR_GATES, NEAR_DEPOT] = [11, 3.4] as const;

type Spot = readonly [x: number, z: number];

// The bank was left out at the gates and beside the depot in Frontierland.
const bankAt =
    ([depotX, depotZ]: Spot) =>
    ({ x, z }: Vector3): number => {
        const gates = z > -13 ? Math.abs(x) - NEAR_GATES : Infinity;
        const depot = Math.hypot(x - depotX, z - depotZ) - NEAR_DEPOT;
        const share = Math.min(1, Math.max(0, Math.min(gates, depot) / 2.5));
        return share * share * (3 - 2 * share);
    };

// Stands on the side of the track that it had until it was moved across, facing the trains.
function addDepot(pieces: Pieces, curve: CatmullRomCurve3, share: number): void {
    const [{ x, z }, ahead] = [curve.getPointAt(share), curve.getTangentAt(share)];
    const put = pieces.group(x, z, 1, { turn: Math.atan2(ahead.z, -ahead.x) });
    const platform: Put = (shape, colour, at, ...rest) => {
        // The platform across the track was built with today's square.
        if (at[2] < 0.3) put(shape, colour, at, ...rest);
    };
    depot(platform);
}

function addBank(pieces: Pieces, park: OldPark): void {
    const loop = loopOf(park.railroad);
    const out = outwards(park);
    const line = loop.getSpacedPoints(260);
    const section = [
        [0.45, 0],
        [0.95, 0.5],
        [1.35, 0.52],
        [2.05, 0],
    ] as const;
    const bank = loft(
        line,
        section.map(([across, up]) => [across * out, up - 0.02] as const),
        bankAt(park.spots['frontierland-station'] ?? [0, 0]),
    );
    pieces.group(0, 0)(bank, '#6f7a42', [0, -0.02, 0]);
}

// Which way the trains ran, clockwise as seen from the air.
function clockwise(curve: CatmullRomCurve3, park: OldPark): CatmullRomCurve3 {
    if (outwards(park) === 1) return curve;
    const back = curve.clone();
    back.points.reverse();
    return back;
}

// How far round the loop a place on the map is, from 0 to 1.
export function shareNear(curve: CatmullRomCurve3, x: number, z: number): number {
    const there = new Vector3(x, 0, z);
    const count = 600;
    const gaps = Array.from({ length: count }, (_, i) =>
        curve
            .getPointAt(i / count)
            .setY(0)
            .distanceTo(there),
    );
    return gaps.indexOf(Math.min(...gaps)) / count;
}

function addCaseyTrack(pieces: Pieces, park: OldPark): void {
    const line = loopOf(park.casey, 0.05);
    const put = pieces.group(0, 0);
    put(sweep(line, 160, 0.2, 0.06), '#a08a68', [0, -0.03, 0]);
    for (const { x, y } of segments([...park.casey, ...park.casey.slice(0, 2)]).map(([a]) => a))
        put(new BoxGeometry(0.03, 0.2, 0.03), '#c8453c', [x, 0.1, y]);
    for (const side of [-0.05, 0.05])
        put(
            loft(line.getSpacedPoints(160), [
                [side + 0.009, 0.02],
                [side - 0.009, 0.02],
            ]),
            '#8a8178',
            [0, 0, 0],
        );
}

const CASEY_RAILS = 0.02;

export function createRailroad(park: OldPark, uniforms: Uniforms, signs: Signs): Moving {
    const curve = clockwise(railroadLoop(park), park);
    const casey = loopOf(park.casey, 0.05);
    // Each waits at the only station that it ever called at.
    const [depotX, depotZ] = park.spots['frontierland-station'] ?? [0, 0];
    const [atGates, atDepot] = [shareNear(curve, -1.6, -9), shareNear(curve, depotX, depotZ)];
    const windowed = createPieces({ windowed: true });
    station(windowed.group(0.4, -9.7, 1, { turn: Math.PI, base: 0.336 }));
    const south = windowed.group(0.4, -9.7, 1, { base: 0.336 });
    south(new BoxGeometry(0.62, 0.13, 0.03), '#3a3230', [0, 0.41, 0.33]);
    signs.group(0.4, -9.7, { base: 0.336 })(
        'DISNEYLAND',
        { board: '#f4efe2', ink: '#2c2a2a', face: 'slab' },
        [0.59, 0.105],
        [0, 0.41, 0.35],
    );
    const plain = createPieces();
    addDepot(windowed, curve, atDepot);
    addBank(plain, park);
    addCaseyTrack(plain, park);
    const trains = [
        createTrain({ ...PASSENGER, start: atGates + 0.012 }, curve, RAIL_TOP, uniforms),
        createTrain({ ...FREIGHT, start: atDepot + 0.012 }, curve, RAIL_TOP, uniforms),
        createTrain(CASEY_JR, casey, CASEY_RAILS, uniforms),
    ];
    const object: Object3D = new Group().add(
        createRailroadBed(curve, uniforms),
        createEmbankment(uniforms, true),
        windowed.build(uniforms),
        plain.build(uniforms),
        ...trains.map((train) => train.object),
    );
    return { object, move: (seconds) => trains.forEach((train) => train.move(seconds)) };
}
