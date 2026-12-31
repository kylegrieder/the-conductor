import type { Grounds } from '../page/map/types';
import type { OsmElement } from './build-map';
import { flat, isPoint, project, simplify, stitch, type Point } from './map-geometry';

// The parks, Downtown Disney, the hotels, the esplanade and the bus plaza.
const CLOSING = [
    5586855, 15626312, 1427023988, 1597617976, 1597149881, 898234505, 23161102, 616437512,
    770719051,
];
// The Parade Building and the Roundhouse, which are worked in all night.
const WORKSHOPS = [49737139, 49737152];
// North Service Road, Roundhouse Road, and the walk from the lots to Downtown Disney
const LIT_WAYS = [
    554992467, 191200994, 459804765, 742702670, 459804758, 784421956, 459804067, 784421957,
    459804761,
];
export const GROUNDS_QUERY = `[out:json][timeout:60];(relation(id:${CLOSING.join()});way(id:${[
    ...CLOSING,
    ...WORKSHOPS,
    ...LIT_WAYS,
].join()}););out geom;`;

const TOLERANCE = 0.3;

export function buildGrounds(elements: readonly OsmElement[]): Grounds {
    const linesOf = (ids: readonly number[], corners: number) =>
        ids.flatMap((id) => {
            const lines = elements
                .filter((element) => element.id === id)
                .flatMap(({ geometry, members }) =>
                    members
                        ? members.flatMap((part) => (part.role === 'outer' ? [part.geometry] : []))
                        : [geometry],
                )
                .map((line): readonly Point[] => (line ?? []).filter(isPoint).map(project))
                .filter((line) => line.length >= corners);
            if (!lines.length) throw new Error(`OpenStreetMap has no line ${id}`);
            return stitch(lines);
        });
    // A closed line starts where it ends, so it is thinned in two halves.
    const thin = (line: readonly Point[]) => {
        const half = Math.floor(line.length / 2);
        const [first, second] = [line.slice(0, half + 1), line.slice(half)];
        return flat([...simplify(first, TOLERANCE), ...simplify(second, TOLERANCE).slice(1)]);
    };
    return {
        closing: linesOf(CLOSING, 3).map(thin),
        workshops: linesOf(WORKSHOPS, 3).map(thin),
        litWays: linesOf(LIT_WAYS, 2).map(thin),
    };
}
