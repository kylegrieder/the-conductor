import type { ResortMap } from '../map/types';
import { clearWalks } from './crowd-plan';
import { dryLand } from './dry-land';
import { contains, extent, ring } from './outline';
import { raisedAt } from './raised-ways';
import { createRandom } from './random';
import type { Watcher } from './watchers';

export interface Terrace {
    readonly west: number;
    readonly east: number;
    readonly north: number;
    readonly south: number;
    // The side that the show is on, where the view is best.
    readonly best: 'north' | 'south';
}

// Finds places to stand on open paving, with more of them towards the show.
export function gather(
    map: ResortMap,
    { west, east, north, south, best }: Terrace,
    wanted: number,
    seed: number,
): readonly Watcher[] {
    const random = createRandom(seed);
    const [clear, dry] = [clearWalks(map), dryLand(map)];
    const beds = map.green
        .map(({ outline }) => ring(outline))
        .filter((bed) => {
            const { x0, x1, z0, z1 } = extent(bed);
            return x1 > west && x0 < east && z1 > north && z0 < south;
        });
    const guests: Watcher[] = [];
    for (let tries = 0; tries < wanted * 12 && guests.length < wanted; tries++) {
        const across = random();
        const near = Math.sqrt(random());
        const [x, z] = [
            west + across * (east - west),
            best === 'south' ? north + near * (south - north) : south - near * (south - north),
        ];
        if (
            !dry(x, z) ||
            raisedAt(x, z) > 0 ||
            !clear([x, z], [x, z]) ||
            beds.some((bed) => contains(bed, x, z))
        )
            continue;
        guests.push({ x, z, order: random() });
    }
    return guests;
}
