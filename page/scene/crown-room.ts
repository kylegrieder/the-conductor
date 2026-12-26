import type { ResortMap } from '../map/types';
import { gadgetCurve, isGadgetLoop } from './gadget-coaster';
import { northFootprints, northRoofs } from './north-lands';
import { contains, edgeDistance, extent, points } from './outline';
import type { Plant } from './plants';
import { railroadCurve } from './railroad-line';

// How far a crown spreads for a tree of size one, by its shape.
const SPREAD: Readonly<Partial<Record<Plant['kind'], number>>> = { round: 0.62, conifer: 0.32 };
const LAND = { west: -43, east: 18, south: -50.5 } as const;
const [TRAIN, CAR] = [0.17, 0.08];
// Roofs and rocks spread a little beyond their footprints.
const EAVES = 0.15;
const SMALLEST = 0.3;

// Shrinks the trees of the northern lands until their crowns clear the trains and the models.
export function crownRoom(map: ResortMap): (plant: Plant) => Plant | null {
    const solids = [...northFootprints(map), ...northRoofs(map)].map((outline) => {
        const corners = points(outline);
        return { corners, box: extent(corners) };
    });
    const trains = [
        { curve: railroadCurve(map.railroad), half: TRAIN },
        ...map.coasters
            .filter(isGadgetLoop)
            .map((line) => ({ curve: gadgetCurve(line), half: CAR })),
    ].flatMap(({ curve, half }) =>
        curve
            .getSpacedPoints(Math.ceil(curve.getLength() / 0.1))
            .filter(({ z }) => z < LAND.south)
            .map(({ x, z }) => ({ x, z, half })),
    );
    return (plant) => {
        const { x, z, size } = plant;
        const spread = SPREAD[plant.kind];
        if (!spread || x < LAND.west || x > LAND.east || z > LAND.south) return plant;
        const reach = spread * size;
        const near = reach + EAVES;
        const toModels = solids
            .filter(
                ({ box: { x0, x1, z0, z1 } }) =>
                    x > x0 - near && x < x1 + near && z > z0 - near && z < z1 + near,
            )
            .map(({ corners }) =>
                contains(corners, x, z) ? 0 : edgeDistance(corners, x, z) - EAVES,
            );
        const toTrains = trains.map((at) => Math.hypot(at.x - x, at.z - z) - at.half);
        const room = [...toModels, ...toTrains].reduce((a, b) => Math.min(a, b), reach);
        if (room >= reach) return plant;
        return room / spread < SMALLEST ? null : { ...plant, size: room / spread };
    };
}
