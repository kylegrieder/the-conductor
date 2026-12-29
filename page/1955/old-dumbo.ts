import { BoxGeometry, CircleGeometry, ConeGeometry, CylinderGeometry } from 'three';

import { around, type Put } from '../scene/pieces';
import { addFence } from '../scene/timber';
import { spin, type Part } from '../scene/whirl';

const [DECK, SKIRT, STAR, WHITE, SCALLOP] = ['#5f9478', '#b8342e', '#e6b93c', '#f4f0e4', '#e6b93c'];

export const FLOCK = 10;

// Spaces out ten copies of a part that is posed as one of today's sixteen.
export const asOneOfTen = (part: Part): Part => ({
    ...part,
    count: FLOCK,
    pose: (out, i, beat) =>
        part.pose(spin(out, i * Math.PI * 2 * (1 / FLOCK - 1 / part.count)), i, beat),
});

// A planked green deck over a red skirt with gold stars, inside a white fence.
export function addOldDumbo(put: Put): void {
    put(new CylinderGeometry(1, 1.02, 0.06, 32), '#8f9a92', [0, 0.03, 0]);
    put(new CylinderGeometry(0.72, 0.78, 0.13, 30), SKIRT, [0, 0.1, 0]);
    put(new CylinderGeometry(0.74, 0.74, 0.02, 30), DECK, [0, 0.175, 0]);
    put(new CylinderGeometry(0.3, 0.36, 0.12, 20), SKIRT, [0, 0.24, 0]);
    around(20, (angle) => {
        const at = [Math.sin(angle) * 0.765, 0.105, Math.cos(angle) * 0.765] as const;
        put(new CircleGeometry(0.03, 5), STAR, at, (star) => (star.rotation.y = angle));
        const plank = [Math.sin(angle) * 0.5, 0.187, Math.cos(angle) * 0.5] as const;
        put(new BoxGeometry(0.008, 0.004, 0.44), '#4c7a62', plank, (line) => {
            line.rotation.y = angle;
        });
    });
    const ring = Array.from({ length: 21 }, (_, i) => {
        const angle = (i / 20) * Math.PI * 2;
        return [Math.cos(angle) * 1.25, 0, Math.sin(angle) * 1.25] as const;
    });
    addFence(put, ring, { colour: WHITE, height: 0.14 });
    around(40, (angle) => {
        const at = [Math.sin(angle) * 1.25, 0.15, Math.cos(angle) * 1.25] as const;
        put(new ConeGeometry(0.05, 0.05, 4), SCALLOP, at);
    });
}
