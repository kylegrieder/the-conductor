import type { Texture } from 'three';

import type { Season } from '../../shared/seasons';
import type { ResortMap } from '../map/types';
import { onCarsLand } from './cars-ground';
import { paintLamplight } from './ground-paint';
import { TOWER } from './guardians-tower';
import { planLamplight, type Lamplight, type Pool } from './lamplight';
import type { Uniforms } from './materials';
import { createZones } from './zones';

const HAUNTED = ['#7a35ff', '#1fe07a', '#7a35ff', '#ff6a1a', '#1fb8c9'] as const;

function haunted(pool: Pool, i: number): Pool {
    const { x, z, strength } = pool;
    if (Math.hypot(x - TOWER.x, z - TOWER.z) < 2.6)
        return { ...pool, colour: '#3fe08a', strength: Math.max(strength, 0.45) };
    if (!onCarsLand(x, z)) return pool;
    // In patches, so that neighbouring floodlights do not mix into white
    const patch = Math.abs(Math.floor(x / 3.4) + Math.floor(z / 3.4) * 2 + (i % 11 === 0 ? 1 : 0));
    const colour = HAUNTED[patch % HAUNTED.length] ?? HAUNTED[0];
    return { ...pool, colour, strength: Math.min(0.8, strength * 1.35) };
}

export const hauntedLamplight = (plan: Lamplight): Lamplight => ({
    ...plan,
    pools: plan.pools.map(haunted),
});

export interface LampDress {
    wear(season: Season | undefined): void;
    dispose(): void;
}

// Swaps the painted lamplight for the coloured one, which is only painted once somebody sees it.
export function createLampDress(
    map: ResortMap,
    { lampMap }: Uniforms,
    paint: (plan: Lamplight) => Texture = paintLamplight,
): LampDress {
    const usual = lampMap.value;
    let coloured: Texture | undefined;
    return {
        wear(season) {
            if (season !== 'halloween') {
                lampMap.value = usual;
                return;
            }
            coloured ??= paint(hauntedLamplight(planLamplight(map, createZones(map))));
            lampMap.value = coloured;
        },
        dispose() {
            lampMap.value = usual;
            coloured?.dispose();
        },
    };
}
