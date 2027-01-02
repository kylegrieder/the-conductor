import type { ResortMap } from '../map/types';
import { contains, points } from './outline';
import { between, type Random } from './random';

// The dense woods that hide the railroad from Mickey's Toontown.
const WOODS = { west: -6.2, east: 10, north: -66.7, south: -62, gap: 0.46 } as const;
// Kept open for the footbridge in Goofy's yard.
const BRIDGE = { x: 2.1, z: -66.1, reach: 0.55 } as const;

export function toontownWoods(map: ResortMap, dice: Random) {
    const { west, east, north, south, gap } = WOODS;
    const woods = map.green.flatMap(({ kind, outline }) =>
        kind === 'wood' ? [points(outline)] : [],
    );
    const [wide, deep] = [Math.ceil((east - west) / gap), Math.ceil((south - north) / gap)];
    return Array.from({ length: wide * deep }, (_, i) => {
        const x = west + ((i % wide) + between(dice, 0.1, 0.9)) * gap;
        const z = north + (Math.floor(i / wide) + between(dice, 0.1, 0.9)) * gap;
        const kind = dice() < 0.12 ? ('conifer' as const) : ('round' as const);
        return { kind, x, z, size: between(dice, 0.7, 1) };
    }).filter(
        ({ x, z }) =>
            Math.hypot(x - BRIDGE.x, z - BRIDGE.z) > BRIDGE.reach &&
            woods.some((wood) => contains(wood, x, z)),
    );
}
