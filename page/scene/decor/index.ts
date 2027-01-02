import { Group, Mesh, Points, type Object3D } from 'three';

import type { Dress } from '../../../shared/seasons';
import type { Site } from './kit';

export type Outfit = 'winter' | 'halloween' | 'lunar' | 'mansion' | 'smallWorld';

// Each is a download of its own, so that nobody fetches a season they will not see.
type Builder = (site: Site) => Object3D | Promise<Object3D>;
export type Builders = Readonly<Record<Outfit, () => Promise<Builder>>>;
const BUILDERS: Builders = {
    winter: async () => (await import('./winter')).dressForWinter,
    halloween: async () => (await import('./halloween')).dressForHalloween,
    lunar: async () => (await import('./lunar-new-year')).dressForLunarNewYear,
    mansion: async () => (await import('./mansion')).dressMansion,
    smallWorld: async () => (await import('./small-world')).dressSmallWorld,
};

export const outfitsFor = ({ season, mansion, smallWorld }: Dress): readonly Outfit[] => [
    ...(season ? [season] : []),
    ...(mansion ? (['mansion'] as const) : []),
    ...(smallWorld ? (['smallWorld'] as const) : []),
];

function dispose(outfit: Object3D): void {
    outfit.traverse((part) => {
        if (!(part instanceof Mesh || part instanceof Points)) return;
        part.geometry.dispose();
        [part.material].flat().forEach((material) => material.dispose());
    });
}

export interface Decorations {
    readonly object: Object3D;
    wear(dress: Dress): void;
    // Once whatever has been asked for is here, or has failed to come.
    settled(): Promise<unknown>;
    stop(): void;
}

export function createDecorations(
    site: Site,
    onChange: () => void,
    builders = BUILDERS,
): Decorations {
    const object = new Group();
    object.name = 'decorations';
    const made = new Map<Outfit, Object3D | undefined>();
    let worn: readonly Outfit[] = [];
    const making = new Set<Promise<void>>();
    let stopped = false;

    async function make(outfit: Outfit): Promise<void> {
        made.set(outfit, undefined);
        try {
            const build = await builders[outfit]();
            if (stopped) return;
            const built = await build(site);
            if (stopped) return dispose(built);
            built.visible = worn.includes(outfit);
            made.set(outfit, built);
            object.add(built);
            onChange();
        } catch (error) {
            // The park is worth seeing in its everyday clothes.
            console.warn(`The ${outfit} decorations did not arrive`, error);
            made.delete(outfit);
        }
    }

    function begin(outfit: Outfit): void {
        const made = make(outfit).finally(() => making.delete(made));
        making.add(made);
    }

    return {
        object,
        settled: () => Promise.all(making),
        wear(dress) {
            const next = outfitsFor(dress);
            const changed = next.join() !== worn.join();
            worn = next;
            // One that failed to arrive is asked for again each time, which is once an hour
            for (const outfit of worn) if (!made.has(outfit)) begin(outfit);
            if (!changed) return;
            for (const [outfit, built] of made) if (built) built.visible = worn.includes(outfit);
            onChange();
        },
        stop() {
            stopped = true;
        },
    };
}
