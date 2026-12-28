import { BufferGeometry, DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { addAirfieldEntry } from '../page/scene/airfield-entry';
import { addMill } from '../page/scene/eureka-mill';
import { chartCourse } from '../page/scene/boat-course';
import { ROUTES } from '../page/scene/boat-routes';
import { addGrizzlyPeak, FACING } from '../page/scene/grizzly-peak';
import {
    addRapids,
    AQUEDUCT,
    FROG_JUMP,
    HIGH_RIVER,
    LIFT,
    LOW_RIVER,
    TUNNELS,
} from '../page/scene/grizzly-rapids';
import type { Pieces } from '../page/scene/pieces';
import { DARK_FROM, stretch } from '../page/scene/river-tunnel';
import { mitred, spaced, type Line, type Point } from '../page/scene/timber';
import { RESORT } from './map-fixture';
import { flickering, floating, mappedParts, partsOf } from './parts';

const lengthOf = (line: Line) =>
    line.slice(1).reduce((sum, [x, , z], i) => {
        const from = line[i] ?? [x, 0, z];
        return sum + Math.hypot(x - from[0], z - from[2]);
    }, 0);
const mapped = mappedParts([-19, -4], [5, 28]);
// Neighbours on the map share walls that no camera sees.
const onTheMap = flickering(mapped, 0.02);

const MODELS: readonly (readonly [string, (pieces: Pieces) => void])[] = [
    ["airfield's entrance", addAirfieldEntry],
    ['Eureka mill', addMill],
];

describe('the models of Grizzly Peak', () => {
    it.each(MODELS)('have no part that hangs in mid-air: %s', (_, draw) => {
        const parts = partsOf(draw);
        const loose = floating([...parts, ...mapped]).filter((part) => parts.includes(part));
        const spots = loose.map(({ box }) =>
            box
                .getCenter(new Vector3())
                .toArray()
                .map((n) => +n.toFixed(2)),
        );
        expect(spots).toEqual([]);
    });

    it.each(MODELS)('have no two colours in one plane: %s', (_, draw) => {
        const pairs = flickering([...partsOf(draw), ...mapped], 0.02);
        expect(pairs.filter((pair) => !onTheMap.includes(pair))).toEqual([]);
    });

    it('carry the rafts on water all the way, with no gap at the top of the lift', () => {
        const water = [LIFT, HIGH_RIVER, LOW_RIVER, AQUEDUCT, FROG_JUMP].flatMap((line) =>
            spaced(line, 0.04),
        );
        const course = chartCourse(ROUTES.rapids);
        const adrift = Array.from({ length: 1200 }, (_, i): Point => {
            const { x, y, z } = course.pointAt((i / 1200) * course.length, new Vector3());
            return [x, y, z];
        }).filter(
            ([x, y, z]) =>
                y > 0.15 &&
                !water.some(
                    ([wx, wy, wz]) => Math.hypot(wx - x, wz - z) < 0.1 && Math.abs(wy - y) < 0.09,
                ),
        );
        expect(adrift.map((spot) => spot.map((n) => +n.toFixed(2)))).toEqual([]);
    });

    it('hide the rafts in the dark of a tunnel wherever they pass through rock', () => {
        const [px, pz] = RESORT.landmarks.grizzly;
        const rocks = partsOf((pieces) => addGrizzlyPeak(pieces.group(px, pz, 1, { turn: FACING })))
            .filter(({ colour }) => colour === 'painted')
            .map(
                ({ corners }) =>
                    new Mesh(
                        new BufferGeometry().setFromPoints([...corners]),
                        new MeshBasicMaterial({ side: DoubleSide }),
                    ),
            );
        const up = new Vector3(0.001, 1, 0.0013).normalize();
        const buried = (at: Vector3) =>
            rocks.some((rock) => new Raycaster(at, up).intersectObject(rock).length % 2 === 1);
        const dark = TUNNELS.flatMap(({ line }) =>
            spaced(stretch(line, DARK_FROM, lengthOf(line) - DARK_FROM), 0.03),
        );
        const river = [...HIGH_RIVER, ...LOW_RIVER];
        const seen = [0.16, 0, -0.16].flatMap((aside) =>
            spaced(mitred(river, aside), 0.06).filter(
                ([x, y, z]) =>
                    buried(new Vector3(x, y + 0.12, z)) &&
                    !dark.some(([dx, , dz]) => Math.hypot(dx - x, dz - z) < 0.2),
            ),
        );
        expect(seen.map((spot) => spot.map((n) => +n.toFixed(2)))).toEqual([]);
    });

    it('leave the upper river open to the sky between its tunnels', () => {
        const [upper] = TUNNELS;
        const under = upper.line[0]?.[2] ?? 0;
        const roofs = partsOf((pieces) => addRapids(pieces))
            .filter(({ colour }) => colour === 'painted')
            .map(({ corners }) => new Mesh(new BufferGeometry().setFromPoints([...corners])));
        const covered = spaced(HIGH_RIVER, 0.05).filter(([x, y, z]) => {
            const ray = new Raycaster(new Vector3(x, 9, z), new Vector3(0, -1, 0));
            return (
                z > under + 0.1 &&
                roofs.some((roof) => (ray.intersectObject(roof)[0]?.point.y ?? 0) > y - 0.03)
            );
        });
        expect(covered).toEqual([]);
    });
});
