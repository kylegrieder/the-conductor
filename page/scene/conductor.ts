import { CircleGeometry, CylinderGeometry, SphereGeometry } from 'three';

import type { Put } from './pieces';
import { addTimber } from './timber';

const [COAT, CUFF, BLACK, FACE, WHITE] = ['#c0242a', '#5f9e34', '#1c1a1e', '#f2cba4', '#f6f3ee'];

// Mickey in his bandleader's coat from The Band Concert, facing along +z.
export function addConductor(put: Put, y: number): void {
    put(new CylinderGeometry(0.026, 0.046, 0.115, 8, 1, true), COAT, [0, y + 0.057, 0]);
    put(new CylinderGeometry(0.036, 0.029, 0.014, 8), '#d9a83c', [0, y + 0.118, 0]);
    addTimber(put, COAT, [0, y + 0.05, -0.03], [0, y + 0.012, -0.078], 0.024);
    addTimber(put, COAT, [0, y + 0.012, -0.076], [0, y + 0.05, -0.1], 0.014);
    for (const side of [-1, 1]) {
        const elbow = [side * 0.062, y + 0.108, 0.026] as const;
        const hand = [side * 0.082, y + 0.142, 0.05] as const;
        addTimber(put, COAT, [side * 0.02, y + 0.106, 0], elbow, 0.027);
        addTimber(put, CUFF, elbow, hand, 0.032);
        put(new SphereGeometry(0.017, 6, 4), WHITE, [hand[0], hand[1] + 0.012, hand[2] + 0.006]);
        put(new CircleGeometry(0.027, 9), BLACK, [side * 0.037, y + 0.198, -0.004]);
    }
    addTimber(put, '#4a4e60', [0.08, y + 0.135, 0.06], [0.115, y + 0.225, 0.075], 0.006);
    put(new SphereGeometry(0.036, 9, 6), BLACK, [0, y + 0.156, -0.003]);
    put(new SphereGeometry(0.03, 8, 5).scale(1, 0.85, 1), FACE, [0, y + 0.15, 0.012]);
    put(new SphereGeometry(0.009, 5, 3), BLACK, [0, y + 0.152, 0.046]);
    // His tall hat with its blue plume
    put(new CylinderGeometry(0.024, 0.02, 0.034, 8), WHITE, [0, y + 0.196, 0.004]);
    put(new CylinderGeometry(0.026, 0.026, 0.007, 8), '#d9a83c', [0, y + 0.184, 0.004]);
    addTimber(put, '#3a62b8', [0, y + 0.206, 0.018], [-0.022, y + 0.246, 0.012], 0.012);
}
