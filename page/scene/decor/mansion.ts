import { BoxGeometry, ConeGeometry, Object3D } from 'three';

import type { Point } from '../timber';
import { createDecor, RED, type Decor, type Site } from './kit';

const DARK = '#27301f';
const EMBERS = ['#ff7a1a', '#ff3d1a', '#ffb02e'] as const;

// Garlands on both galleries of the front and sides.
function addGarlands({ swag }: Decor): void {
    for (const y of [0.62, 1.24]) {
        const corners: readonly Point[] = [
            [-1.1, y, -1],
            [-1.1, y, 0],
            [-1.1, y, 1.02],
            [-0.55, y, 1.04],
            [0, y, 1.04],
            [0.55, y, 1.04],
            [1.1, y, 1.02],
        ];
        corners.slice(1).forEach((to, i) => {
            const from = corners[i];
            if (from) swag(from, to, 0.07, { colour: DARK, bulbs: EMBERS, bows: '#e8661a' });
        });
    }
}

// Pumpkins and candles along the edge of the roof.
function addRoof({ put, pumpkin, bulb }: Decor): void {
    for (let i = 0; i <= 8; i++) {
        const x = -1.02 + i * 0.255;
        // The gable over the porch hides whatever stands behind it
        if (Math.abs(x) < 0.4) continue;
        if (i % 2) pumpkin([x, 1.4, 0.94], 0.052);
        else {
            put(new BoxGeometry(0.022, 0.15, 0.022), '#1a1a1e', [x, 1.48, 0.94]);
            bulb([x, 1.58, 0.94], '#ffb347', 1.2);
        }
    }
    for (const z of [-0.7, -0.2, 0.3]) pumpkin([-1.02, 1.4, z], 0.052, -Math.PI / 2);
}

// The long list, and the pumpkin-headed scarecrow in his red suit.
function addFigures({ put, pumpkin, bulb }: Decor): void {
    put(new BoxGeometry(0.13, 1.05, 0.012), '#ece6f0', [-0.8, 0.92, 1.12]);
    const [x, z] = [0.92, 1.5];
    put(new ConeGeometry(0.075, 0.46, 6), RED, [x, 0.23, z]);
    put(new BoxGeometry(0.36, 0.03, 0.03), RED, [x, 0.4, z]);
    pumpkin([x, 0.42, z], 0.075);
    put(new ConeGeometry(0.06, 0.17, 7), RED, [x, 0.63, z]);
    bulb([x, 0.72, z], '#ffffff', 0.8);
}

export function dressMansion(site: Site): Object3D {
    const at = site.map.props.find(({ kind }) => kind === 'mansion');
    if (!at) return new Object3D();
    const decor = createDecor(site, 12, at);
    addGarlands(decor);
    addRoof(decor);
    addFigures(decor);
    return decor.build();
}
