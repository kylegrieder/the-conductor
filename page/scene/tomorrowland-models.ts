import {
    BoxGeometry,
    ConeGeometry,
    CylinderGeometry,
    ExtrudeGeometry,
    Path,
    RingGeometry,
    Shape,
    SphereGeometry,
    TorusGeometry,
} from 'three';

import { around, type Put } from './pieces';

export { astro } from './astro-orbitor';

const WHITE = '#f1efe8';
const NAVY = '#232f5e';
const SIDES = [-1, 1] as const;

// The Moonliner in front of Alien Pizza Planet.
export function rocket(put: Put): void {
    const [cream, red] = ['#eee9dc', '#a82a2a'];
    put(new CylinderGeometry(0.15, 0.08, 0.5, 14), cream, [0, 0.55, 0]);
    put(new CylinderGeometry(0.11, 0.15, 0.6, 14), cream, [0, 1.1, 0]);
    put(new CylinderGeometry(0.153, 0.147, 0.08, 14), red, [0, 0.76, 0]);
    put(new CylinderGeometry(0.128, 0.137, 0.06, 14), red, [0, 1.12, 0]);
    put(new ConeGeometry(0.11, 0.55, 14), red, [0, 1.67, 0]);
    put(new CylinderGeometry(0.07, 0.085, 0.07, 14), cream, [0, 1.6, 0]);
    around(3, (angle) => {
        const at = [Math.sin(angle) * 0.2, 0.3, Math.cos(angle) * 0.2] as const;
        put(new BoxGeometry(0.03, 0.62, 0.09), red, at, (leg) => {
            leg.rotation.order = 'YXZ';
            leg.rotation.set(-0.42, angle, 0);
        });
    });
}

function addDishes(put: Put): void {
    around(10, (angle, i) => {
        const [x, z] = [Math.sin(angle), Math.cos(angle)];
        const y = 1.5 + 0.09 * (i % 2);
        put(new BoxGeometry(0.02, 0.02, 0.7), '#2f7fae', [x * 0.42, y, z * 0.42], (boom) => {
            boom.rotation.y = angle;
        });
        const size = i % 2 ? 0.13 : 0.19;
        const dish = new CylinderGeometry(size, size * 0.3, 0.06, 12).rotateX(Math.PI / 2);
        put(dish, '#d8cdb4', [x * 0.8, y, z * 0.8], (piece) => {
            piece.rotation.y = angle;
        });
        put(new SphereGeometry(0.02, 5, 4), '#6e4e36', [x * 0.9, y, z * 0.9]);
    });
}

// A bronze mast with dishes, on the two round decks of the old PeopleMover station.
export function observatron(put: Put): void {
    const [bronze, gold, blue] = ['#6e4e36', '#ae8a4c', '#2f7fae'];
    put(new CylinderGeometry(0.62, 0.55, 0.62, 20), WHITE, [0, 0.31, 0]);
    put(new CylinderGeometry(1.02, 0.95, 0.07, 32), '#cfcdc6', [0, 0.66, 0]);
    put(new CylinderGeometry(1.03, 1.03, 0.02, 32), gold, [0, 0.79, 0]);
    around(9, (angle) => {
        const at = [Math.sin(angle) * 0.72, 0.9, Math.cos(angle) * 0.72] as const;
        put(new CylinderGeometry(0.06, 0.025, 0.42, 6), WHITE, at);
    });
    put(new CylinderGeometry(1.08, 0.9, 0.08, 32), '#d9cdb0', [0, 1.14, 0]);
    put(new CylinderGeometry(0.98, 0.98, 0.02, 32), '#b9ac8e', [0, 1.19, 0]);
    put(new CylinderGeometry(0.1, 0.2, 0.42, 10), bronze, [0, 1.4, 0]);
    put(new CylinderGeometry(0.06, 0.08, 0.3, 8), bronze, [0, 1.74, 0]);
    around(4, (angle) => {
        const at = [Math.sin(angle) * 0.11, 1.8, Math.cos(angle) * 0.11] as const;
        put(new BoxGeometry(0.05, 0.34, 0.05), gold, at, (leg) => {
            leg.rotation.order = 'YXZ';
            leg.rotation.set(-0.25, angle, 0);
        });
    });
    put(new CylinderGeometry(0.13, 0.11, 0.16, 12), blue, [0, 2.02, 0]);
    put(new CylinderGeometry(0.15, 0.15, 0.03, 12), bronze, [0, 2.12, 0]);
    const tilted = (piece: { rotation: { z: number } }) => {
        piece.rotation.z = 0.95;
    };
    put(new CylinderGeometry(0.04, 0.1, 0.42, 10), gold, [-0.05, 2.3, 0], tilted);
    put(new CylinderGeometry(0.012, 0.012, 0.6, 5), bronze, [0.2, 2.13, 0], tilted);
    addDishes(put);
}

function addSaucerFin(put: Put): void {
    const fin = new Shape();
    fin.moveTo(-0.75, 0);
    fin.lineTo(0.35, 0);
    fin.quadraticCurveTo(0.1, 0.3, 0.42, 0.75);
    fin.lineTo(0.72, 2.1);
    fin.quadraticCurveTo(0, 1.2, -0.75, 0);
    fin.holes.push(new Path().absarc(0.12, 0.72, 0.17, 0, Math.PI * 2, true));
    const blade = new ExtrudeGeometry(fin, { depth: 0.12, bevelEnabled: false, curveSegments: 8 });
    // Its broad side faces the plaza to the west.
    put(blade, '#f4f4f5', [-2.98, 0, 0.35], (piece) => {
        piece.rotation.y = Math.PI / 2 + 0.2;
    });
}

// The round hall that has been the Carousel of Progress, Innoventions and Launch Bay.
export function launchbay(put: Put): void {
    const [silver, red, soffit] = ['#d8d8dc', '#b82e2e', '#b08040'];
    put(new CylinderGeometry(2.45, 2.45, 0.55, 48), '#c9c9cc', [0, 0.28, 0]);
    put(new CylinderGeometry(2.8, 2.6, 0.08, 48), silver, [0, 0.58, 0]);
    put(new TorusGeometry(2.76, 0.012, 4, 64).rotateX(Math.PI / 2), red, [0, 0.74, 0]);
    put(new CylinderGeometry(2.35, 2.35, 0.4, 48), '#3a4356', [0, 0.8, 0]);
    put(new CylinderGeometry(2.98, 2.35, 0.34, 48, 1, true), soffit, [0, 1.14, 0]);
    put(new CylinderGeometry(3, 2.98, 0.1, 64), '#b4c6da', [0, 1.34, 0]);
    put(new CylinderGeometry(3.01, 3.01, 0.03, 64, 1, true), red, [0, 1.31, 0]);
    // Flat in the middle, with a dark gutter inside its rim
    put(new CylinderGeometry(1.3, 2.85, 0.2, 48), '#efeee8', [0, 1.48, 0]);
    put(new RingGeometry(2.66, 2.7, 48).rotateX(-Math.PI / 2), '#77736b', [0, 1.428, 0]);
    // The roof steps up over its eastern side
    const wedge = new Shape().moveTo(0.4, 0).absarc(0, 0, 2.85, -0.65, 0.33, false);
    const step = new ExtrudeGeometry(wedge.closePath(), { depth: 0.24, bevelEnabled: false });
    put(step.rotateX(Math.PI / 2), '#f6f5f0', [0, 1.62, 0]);
    around(24, (angle, i) => {
        const [x, z] = [Math.sin(angle), Math.cos(angle)];
        put(new BoxGeometry(0.02, 0.02, 1.35), '#dfded8', [x * 1.98, 1.485, z * 1.98], (seam) => {
            seam.rotation.order = 'YXZ';
            seam.rotation.set(0.1285, angle, 0);
        });
        // The western rib would stick out through the fin.
        if (i === 18) return;
        put(new BoxGeometry(0.05, 0.06, 0.74), silver, [x * 2.72, 1.12, z * 2.72], (rib) => {
            rib.rotation.order = 'YXZ';
            rib.rotation.set(-0.5, angle, 0);
        });
    });
    addSaucerFin(put);
}

// Autopia's round station, white with navy rings.
export function autopia(put: Put): void {
    put(new CylinderGeometry(0.55, 0.6, 0.5, 20), '#e9ecee', [0, 0.25, 0]);
    put(new CylinderGeometry(0.96, 0.92, 0.09, 28), WHITE, [0, 0.55, 0]);
    put(new CylinderGeometry(0.97, 0.97, 0.03, 28, 1, true), NAVY, [0, 0.55, 0]);
    put(new CylinderGeometry(0.48, 0.52, 0.36, 20), '#41506e', [0, 0.77, 0]);
    put(new CylinderGeometry(0.72, 0.66, 0.08, 24), WHITE, [0, 0.98, 0]);
    put(new CylinderGeometry(0.73, 0.73, 0.03, 24, 1, true), NAVY, [0, 0.98, 0]);
    put(new CylinderGeometry(0.1, 0.6, 0.14, 24), WHITE, [0, 1.09, 0]);
    put(new CylinderGeometry(0.02, 0.03, 0.75, 6), NAVY, [0, 1.5, 0]);
    put(new TorusGeometry(0.1, 0.012, 4, 14).rotateX(Math.PI / 2), '#c0392b', [0, 1.55, 0]);
    around(8, (angle) => {
        const at = [Math.sin(angle) * 0.82, 0.26, Math.cos(angle) * 0.82] as const;
        put(new CylinderGeometry(0.022, 0.022, 0.52, 5), NAVY, at);
    });
}

// Tomorrowland's railroad stop, with its platform running along z.
export function trainstop(put: Put): void {
    const [roof, post, teal] = ['#a9704c', '#d4552c', '#57b3b4'];
    put(new BoxGeometry(0.42, 0.05, 2.3), '#b9b4aa', [0, 0.03, 0]);
    for (const [i, z] of [-0.72, 0, 0.72].entries()) {
        put(new BoxGeometry(0.62, 0.05, 0.78), roof, [0, 0.52 + (i % 2) * 0.07, z]);
        for (const end of SIDES) {
            put(new BoxGeometry(0.05, 0.5, 0.05), post, [0.05, 0.27, z + end * 0.26]);
        }
    }
    put(new CylinderGeometry(0.03, 0.06, 1.15, 8), WHITE, [-0.36, 0.58, 0.36]);
    for (const y of [0.75, 0.9, 1.04]) {
        const hoop = new TorusGeometry(0.07, 0.012, 4, 12).rotateX(Math.PI / 2);
        put(hoop, '#c0392b', [-0.36, y, 0.36]);
    }
    put(new SphereGeometry(0.085, 8, 6), '#c0392b', [-0.36, 1.22, 0.36]);
    put(new BoxGeometry(0.03, 0.12, 1.1), teal, [-0.36, 0.68, 0]);
}
