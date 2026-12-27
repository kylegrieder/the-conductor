import { Color, IcosahedronGeometry, InstancedMesh, MeshBasicMaterial } from 'three';

import type { Uniforms } from './materials';

const STEAM = new Color('#eef0f2');

export interface Steam {
    readonly mesh: InstancedMesh;
    // Greys the steam after dark, when the sun no longer whitens it.
    tint(): void;
}

export function createSteam(puffs: number, { night }: Pick<Uniforms, 'night'>): Steam {
    const material = new MeshBasicMaterial({
        color: '#e9ebee',
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
    });
    const mesh = new InstancedMesh(new IcosahedronGeometry(1, 1), material, puffs);
    mesh.frustumCulled = false;
    return {
        mesh,
        tint: () => void material.color.copy(STEAM).multiplyScalar(1 - 0.72 * night.value),
    };
}
