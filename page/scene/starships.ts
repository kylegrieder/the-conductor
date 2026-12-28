import { BoxGeometry, CylinderGeometry, SphereGeometry, type Object3D } from 'three';

import { WALL } from './architecture';
import { around, type Put } from './pieces';
import { ON_EDGE, prism } from './shapes';
import { addTimber } from './timber';

const HULL = '#b9b5a7';
const PANEL = '#8d8a80';
const WORKS = '#6a675f';
const DARK = '#2e2d2b';
const GLASS = '#3a4550';
const SIDES = [-1, 1] as const;

const lying = (front: number, back: number, length: number, sides: number) =>
    new CylinderGeometry(front, back, length, sides).rotateX(Math.PI / 2);

function addCockpit(put: Put, y: number): void {
    put(new CylinderGeometry(0.15, 0.15, 0.75, 10).rotateZ(Math.PI / 2), HULL, [-0.98, y, 0.58]);
    put(lying(0.18, 0.18, 0.44, 14), HULL, [-1.32, y, 0.72]);
    put(lying(0.188, 0.188, 0.06, 14), DARK, [-1.32, y, 0.86]);
    put(lying(0.09, 0.18, 0.22, 14), GLASS, [-1.32, y, 1.05]);
    put(lying(0.1, 0.1, 0.02, 12), HULL, [-1.32, y, 1.16]);
}

// Worn panels and open works on the upper hull.
function addWornPanels(put: Put, y: number): void {
    for (const [angle, near, far, colour] of [
        [0, 0.34, 1.05, WORKS],
        [1.05, 0.62, 1, PANEL],
        [2.3, 0.6, 0.86, '#8a6a58'],
        [Math.PI, 0.3, 0.7, PANEL],
        [4, 0.66, 1.02, PANEL],
        [5.2, 0.55, 0.8, '#a39f92'],
    ] as const) {
        const middle = (near + far) / 2;
        const up = y + 0.236 - ((middle - 0.5) / 0.75) * 0.18;
        const at = [Math.sin(angle) * middle, up, Math.cos(angle) * middle] as const;
        put(new BoxGeometry(0.16, 0.012, far - near), colour, at, (panel) => {
            panel.rotation.set(0.236, angle, 0, 'YXZ');
        });
    }
}

// The prongs, docking rings, legs and vents that both sides have.
function addFalconSides(put: Put, y: number): void {
    for (const side of SIDES) {
        put(new BoxGeometry(0.44, 0.06, 1.15), HULL, [side * 0.34, y + 0.07, 1.28]);
        put(new BoxGeometry(0.4, 0.08, 1.12), WORKS, [side * 0.34, y, 1.28]);
        put(new BoxGeometry(0.44, 0.05, 1.15), HULL, [side * 0.34, y - 0.065, 1.28]);
        put(new BoxGeometry(0.18, 0.17, 0.3), PANEL, [side * 0.46, y, 1.72]);
        const tip = [side * 0.46, y + 0.02, 1.872] as const;
        put(new BoxGeometry(0.034, 0.034, 0.02), '#ff2a20', tip, undefined, WALL.neon);
        put(lying(0.17, 0.17, 0.02, 12).rotateY(Math.PI / 2), WORKS, [side * 1.29, y, 0]);
        put(new CylinderGeometry(0.17, 0.17, 0.22, 14).rotateZ(Math.PI / 2), HULL, [
            side * 1.17,
            y,
            0,
        ]);
        for (const [x, z] of [
            [0.5, 0.55],
            [0.55, -0.5],
        ] as const) {
            put(new CylinderGeometry(0.05, 0.06, 0.5, 6), WORKS, [side * x, 0.25, z]);
            put(new CylinderGeometry(0.12, 0.14, 0.04, 8), WORKS, [side * x, 0.02, z]);
        }
        put(
            new CylinderGeometry(0.15, 0.15, 0.03, 10),
            '#7d5a4a',
            [side * 0.55, y + 0.17, -0.5],
            (vent) => {
                vent.rotation.set(-0.18, 0, -side * 0.18);
            },
        );
    }
}

// The Millennium Falcon, whose cockpit is on its own right-hand side.
export function falcon(put: Put): void {
    const y = 0.6;
    put(new CylinderGeometry(0.5, 1.25, 0.18, 32), HULL, [0, y + 0.14, 0]);
    put(new CylinderGeometry(1.23, 1.23, 0.1, 32), WORKS, [0, y, 0]);
    put(new CylinderGeometry(1.25, 0.6, 0.15, 32), HULL, [0, y - 0.125, 0]);
    put(new CylinderGeometry(0.2, 0.26, 0.1, 14), HULL, [0, y + 0.26, 0]);
    put(new CylinderGeometry(0.1, 0.1, 0.02, 10), DARK, [0, y + 0.32, 0]);
    around(26, (angle, i) => {
        const at = [Math.sin(angle) * 1.22, y, Math.cos(angle) * 1.22] as const;
        put(
            new BoxGeometry(0.08, 0.07 + (i % 3) * 0.012, 0.07),
            i % 2 ? PANEL : HULL,
            at,
            (box) => {
                box.rotation.y = angle;
            },
        );
    });
    addWornPanels(put, y);
    addFalconSides(put, y);
    addTimber(put, WORKS, [0.1, 0.03, 0.35], [0.1, y - 0.15, -0.35], 0.26, 0.04);
    put(new BoxGeometry(1.5, 0.07, 0.1), '#b9d6e4', [0, y, -1.15]);
    // White lamps under the saucer
    around(12, (angle) => {
        const lamp = [Math.sin(angle) * 0.86, y - 0.148, Math.cos(angle) * 0.86] as const;
        put(new BoxGeometry(0.045, 0.03, 0.045), '#f0eaf8', lamp, undefined, WALL.neon);
    });
    addCockpit(put, y);
}

const PAPER = '#b9b7b0';
const BLUE = '#4f7fb5';

// A blue-striped starfighter with its wings shut.
export function xwing(put: Put): void {
    const y = 0.3;
    put(lying(0.035, 0.1, 0.72, 6), PAPER, [0, y, 0.34]);
    put(lying(0.037, 0.05, 0.1, 6), BLUE, [0, y, 0.66]);
    put(new BoxGeometry(0.2, 0.17, 0.56), PAPER, [0, y, -0.28]);
    put(new BoxGeometry(0.06, 0.012, 0.5), BLUE, [0, y + 0.09, -0.32]);
    put(new BoxGeometry(0.1, 0.07, 0.2), DARK, [0, y + 0.1, 0]);
    for (const [x, z] of [
        [0, 0.24],
        [-0.12, -0.36],
        [0.12, -0.36],
    ] as const) {
        put(new BoxGeometry(0.035, y, 0.035), WORKS, [x, y / 2, z]);
        put(new BoxGeometry(0.09, 0.02, 0.09), WORKS, [x, 0.02, z]);
    }
    for (const side of SIDES) {
        const wing = [
            [side * 0.1, 0],
            [side * 0.62, -0.14],
            [side * 0.62, -0.4],
            [side * 0.1, -0.48],
        ] as const;
        put(prism(wing, [y + 0.02, y + 0.06]), PAPER, [0, 0, 0]);
        put(new BoxGeometry(0.07, 0.012, 0.32), BLUE, [side * 0.42, y + 0.064, -0.26]);
        put(new BoxGeometry(0.05, 0.012, 0.28), BLUE, [side * 0.55, y + 0.064, -0.27]);
        put(lying(0.085, 0.07, 0.42, 10), PAPER, [side * 0.17, y + 0.05, -0.3]);
        put(lying(0.07, 0.07, 0.02, 10), DARK, [side * 0.17, y + 0.05, -0.085]);
        put(lying(0.01, 0.02, 0.62, 5), WORKS, [side * 0.63, y + 0.04, -0.06]);
    }
}

// A small red and white wedge with two upright fins.
export function awing(put: Put): void {
    const [y, red] = [0.22, '#9c5a58'];
    const hull = [
        [-0.07, 0.42],
        [0.07, 0.42],
        [0.27, -0.12],
        [0.24, -0.36],
        [-0.24, -0.36],
        [-0.27, -0.12],
    ] as const;
    put(prism(hull, [y, y + 0.07], 0.8), red, [0, 0, 0]);
    // Beams that carry the hull on its struts
    put(new BoxGeometry(0.47, 0.03, 0.1), WORKS, [0, y + 0.035, -0.24]);
    put(new BoxGeometry(0.26, 0.03, 0.04), WORKS, [0, y + 0.035, 0.24]);
    put(prism(hull, [y + 0.07, y + 0.08]).scale(0.55, 1, 0.98), PAPER, [0, 0.003, 0]);
    put(new SphereGeometry(0.075, 8, 5), GLASS, [0, y + 0.09, 0], (canopy) => {
        canopy.scale.z = 1.7;
    });
    put(new BoxGeometry(0.03, y + 0.04, 0.03), WORKS, [0, y / 2 + 0.02, 0.24]);
    put(new BoxGeometry(0.08, 0.02, 0.08), WORKS, [0, 0.02, 0.24]);
    for (const side of SIDES) {
        put(new BoxGeometry(0.03, y + 0.04, 0.03), WORKS, [side * 0.14, y / 2 + 0.02, -0.24]);
        put(new BoxGeometry(0.015, 0.15, 0.16), red, [side * 0.2, y + 0.14, -0.3], (fin) => {
            fin.rotation.z = side * 0.22;
        });
        put(lying(0.05, 0.06, 0.16, 8), WORKS, [side * 0.12, y + 0.04, -0.42]);
        put(lying(0.01, 0.014, 0.26, 5), WORKS, [side * 0.25, y + 0.045, 0.02]);
    }
}

const LAMP = '#ff3030';

// One tall wing of the shuttle, which leans in over the hull and carries guns on its front edge.
function addEchelonWing(put: Put, side: number): void {
    const [hull, panel] = ['#6e737c', '#2e3238'];
    const wing = [
        [-0.62, 0],
        [0.34, 0],
        [0.3, 0.4],
        [0.02, 1.38],
        [-0.2, 1.38],
        [-0.56, 0.4],
    ] as const;
    const slab = (scale: number, thick: number) =>
        prism(
            wing.map(([z, y]) => [z * scale - 0.03, 0.62 + (y - 0.62) * scale] as const),
            [-thick / 2, thick / 2],
        ).applyMatrix4(ON_EDGE);
    const lean = (piece: Object3D) => {
        piece.rotation.z = side * 0.2;
    };
    const foot = [side * 0.52, 0.28, -0.04] as const;
    put(slab(1, 0.05), hull, foot, lean);
    put(slab(0.84, 0.075), panel, foot, lean);
    for (const [y, z] of [
        [0.42, 0.4],
        [0.98, 0.2],
    ] as const) {
        const x = side * (0.52 - (y - 0.28) * 0.2);
        put(lying(0.016, 0.024, 0.46, 6), '#8a7a6a', [x, y, z]);
    }
    const tip = [side * 0.25, 1.645, -0.13] as const;
    put(new BoxGeometry(0.06, 0.05, 0.06), LAMP, tip, undefined, WALL.neon);
}

// The First Order's angular shuttle, under two tall wings that nearly meet above it.
export function echelon(put: Put): void {
    const [hull, panel] = ['#6e737c', '#2e3238'];
    put(new BoxGeometry(1.5, 0.08, 1.3), '#85817a', [0, 0.04, 0]);
    const [low, high] = [0.44, 0.62];
    const body = [
        [-0.2, 0.52],
        [0.2, 0.52],
        [0.36, 0.1],
        [0.3, -0.5],
        [-0.3, -0.5],
        [-0.36, 0.1],
    ] as const;
    put(prism(body, [low, high], 0.78), hull, [0, 0, 0]);
    put(prism(body, [high, high + 0.1]).scale(0.55, 1, 0.6), hull, [0, 0, -0.08]);
    put(new BoxGeometry(0.26, 0.05, 0.03), panel, [0, 0.56, 0.51]);
    for (const x of SIDES) {
        for (const z of [0.2, -0.36]) {
            addTimber(put, panel, [x * 0.3, 0.08, z], [x * 0.2, low + 0.04, z], 0.05);
        }
        addTimber(put, hull, [x * 0.28, 0.53, -0.1], [x * 0.5, 0.5, -0.1], 0.3, 0.09);
        const strip = [x * 0.31, 0.52, 0.28] as const;
        put(new BoxGeometry(0.02, 0.03, 0.3), LAMP, strip, undefined, WALL.neon);
        addEchelonWing(put, x);
    }
    addTimber(put, hull, [0, 0.07, 0.54], [0, low + 0.06, 0.04], 0.2, 0.025);
}
