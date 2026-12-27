import { Group, type Object3D } from 'three';

import type { Dress } from '../../../shared/seasons';
import type { Site } from './kit';

type Outfit = 'winter' | 'halloween' | 'mansion' | 'smallWorld';

// Each is a download of its own, so that nobody fetches a season they will not see.
const BUILDERS: Readonly<Record<Outfit, () => Promise<(site: Site) => Object3D>>> = {
    winter: async () => (await import('./winter')).dressForWinter,
    halloween: async () => (await import('./halloween')).dressForHalloween,
    mansion: async () => (await import('./mansion')).dressMansion,
    smallWorld: async () => (await import('./small-world')).dressSmallWorld,
};

export const outfitsFor = ({ season, mansion, smallWorld }: Dress): readonly Outfit[] => [
    ...(season ? [season] : []),
    ...(mansion ? (['mansion'] as const) : []),
    ...(smallWorld ? (['smallWorld'] as const) : []),
];

export interface Decorations {
    readonly object: Object3D;
    wear(dress: Dress): void;
    stop(): void;
}

export function createDecorations(site: Site, onChange: () => void): Decorations {
    const object = new Group();
    object.name = 'decorations';
    const made = new Map<Outfit, Object3D | undefined>();
    let worn: readonly Outfit[] = [];
    let stopped = false;

    async function make(outfit: Outfit): Promise<void> {
        made.set(outfit, undefined);
        try {
            const build = await BUILDERS[outfit]();
            if (stopped) return;
            const built = build(site);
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

    return {
        object,
        wear(dress) {
            const next = outfitsFor(dress);
            if (next.join() === worn.join()) return;
            worn = next;
            for (const [outfit, built] of made) if (built) built.visible = worn.includes(outfit);
            for (const outfit of worn) if (!made.has(outfit)) void make(outfit);
            onChange();
        },
        stop() {
            stopped = true;
        },
    };
}
