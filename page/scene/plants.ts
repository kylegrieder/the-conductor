import type { GreenKind, ResortMap } from '../map/types';
import { contains, extent, points } from './outline';
import { between, type Random } from './random';
import { createZones, type Zone } from './zones';

export interface Plant {
    readonly kind: 'round' | 'conifer' | 'palm' | 'shrub';
    readonly x: number;
    readonly z: number;
    readonly size: number;
}

// Plants per square map unit.
const DENSITY: Readonly<Record<GreenKind, number>> = { grass: 1.6, wood: 1.5, scrub: 3, sand: 0 };
const PALM_SHARE: Readonly<Partial<Record<Zone, number>>> = {
    adventure: 0.4,
    street: 0.1,
    buena: 0.5,
    hollywood: 0.6,
    pier: 0.5,
    paradise: 0.4,
    cars: 0.15,
};
const ALPINE: ReadonlySet<Zone> = new Set(['bayou', 'grizzly', 'frontier']);
const MATTERHORN = 'faaa8be9-cc1e-4535-ac20-04a535654bd0';

function shuffled<T>(list: readonly T[], random: Random): readonly T[] {
    return list
        .map((item) => ({ item, order: random() }))
        .sort((a, b) => a.order - b.order)
        .map(({ item }) => item);
}

export function plants(map: ResortMap, random: Random): readonly Plant[] {
    const zones = createZones(map);
    const tree = (x: number, z: number, size: number): Plant => {
        const { id, distance } = zones.nearest(x, z);
        const alpine = distance < 7 && (id === MATTERHORN || ALPINE.has(zones.zoneAt(x, z)));
        return { kind: alpine && random() < 0.55 ? 'conifer' : 'round', x, z, size };
    };
    const mapped = points(map.trees).map(({ x, y: z }): Plant => {
        const palm = random() < (PALM_SHARE[zones.zoneAt(x, z)] ?? 0) || random() < 0.03;
        if (palm) return { kind: 'palm', x, z, size: between(random, 0.9, 1.25) };
        return tree(x, z, between(random, 0.6, 1.15));
    });
    const scattered = map.green.flatMap(({ kind, outline }) => {
        const corners = points(outline);
        const { x0, x1, z0, z1 } = extent(corners);
        const count = Math.ceil((x1 - x0) * (z1 - z0) * DENSITY[kind] - random());
        return Array.from({ length: Math.max(count, 0) }).flatMap((): Plant[] => {
            const [x, z] = [between(random, x0, x1), between(random, z0, z1)];
            if (!contains(corners, x, z)) return [];
            if (kind === 'wood') return [tree(x, z, between(random, 0.6, 1.1))];
            return [{ kind: 'shrub', x, z, size: between(random, 0.16, 0.42) }];
        });
    });
    const mesas = map.mesas.map(({ outline }) => points(outline));
    const clear = ({ x, z }: Plant) => !mesas.some((mesa) => contains(mesa, x, z));
    return shuffled([...mapped, ...scattered].filter(clear), random);
}
