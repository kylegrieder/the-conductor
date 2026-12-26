import { CatmullRomCurve3, Vector3 } from 'three';

import type { Flat } from '../map/types';
import { trackHeight } from './embankment';
import { points, segments } from './outline';

export type Profile = (x: number, z: number) => number;

export function curveOf(line: Flat, height: Profile, closed: boolean): CatmullRomCurve3 {
    const corners = points(line).map(({ x, y }) => new Vector3(x, height(x, y), y));
    // A closed curve joins its own ends, so the repeated last point would make a kink.
    if (closed) corners.pop();
    return new CatmullRomCurve3(corners, closed, 'centripetal');
}

// Long straights have no points between their ends, where the track may need to rise.
function divided(line: Flat): Flat {
    return segments(line).flatMap(([from, to], i, all) => {
        const count = Math.ceil(from.distanceTo(to) / 0.8);
        const steps = Array.from({ length: count }, (_, j) => from.clone().lerp(to, j / count));
        const last = i === all.length - 1 ? [to] : [];
        return [...steps, ...last].flatMap(({ x, y }) => [x, y]);
    });
}

// The Disneyland Railroad's track, which its trains and its trestles both follow.
export const railroadCurve = (railroad: Flat): CatmullRomCurve3 =>
    curveOf(divided(railroad), trackHeight, true);
