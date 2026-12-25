import { BoxGeometry, ConeGeometry, CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';

import { WALL } from './architecture';
import { addRailing } from './front-details';
import { around, type Put } from './pieces';
import { slopes, wedge } from './shapes';

const GOLD = '#d7a93a';
const SIDES = [-1, 1] as const;

function addSmokestack(put: Put, x: number, z: number): void {
    put(new CylinderGeometry(0.052, 0.058, 0.72, 10), '#2d4e8c', [x, 1.24, z]);
    for (const y of [1, 1.2, 1.4, 1.58]) {
        put(new CylinderGeometry(0.064, 0.064, 0.022, 10), GOLD, [x, y, z]);
    }
    put(new CylinderGeometry(0.095, 0.055, 0.1, 10), '#e0b341', [x, 1.65, z]);
    around(6, (angle) => {
        const at = [x + Math.sin(angle) * 0.085, 1.76, z + Math.cos(angle) * 0.085] as const;
        put(new ConeGeometry(0.03, 0.15, 4), '#e0b341', at);
    });
}

// The top of a riverboat, standing on the restaurant's roof between its smokestacks.
function addWheelhouse(put: Put): void {
    const [cream, teal, z] = ['#f3edd8', '#1f6f66', -0.3] as const;
    put(new BoxGeometry(0.46, 0.34, 0.34), cream, [0, 1.24, z]);
    put(new BoxGeometry(0.54, 0.04, 0.42), '#ffffff', [0, 1.42, z]);
    around(5, (_, i) => {
        put(new ConeGeometry(0.03, 0.07, 4), '#ffffff', [(i - 2) * 0.11, 1.47, z + 0.17]);
    });
    for (const x of [-0.14, 0, 0.14]) {
        put(new BoxGeometry(0.1, 0.1, 0.01), '#5a2f3c', [x, 1.28, z + 0.175]);
    }
    for (const side of SIDES) addSmokestack(put, side * 0.42, z);
    put(new BoxGeometry(0.8, 0.03, 0.03), teal, [0, 1.52, z]);
    const medal = new CylinderGeometry(0.075, 0.075, 0.03, 12).rotateX(Math.PI / 2);
    put(medal, GOLD, [0, 1.62, z]);
    put(new ConeGeometry(0.035, 0.12, 5), teal, [0, 1.74, z]);
    for (const side of SIDES) {
        const scroll = new TorusGeometry(0.09, 0.012, 4, 10, Math.PI);
        put(scroll, teal, [side * 0.21, 1.53, z]);
    }
}

function addPatio(put: Put): void {
    const roofs = [
        [-0.92, 0.1, 0.4, 0.42],
        [-0.62, 0.42, 0.5, 0.5],
        [-0.1, 0.5, 0.5, 0.56],
        [0.42, 0.44, 0.5, 0.52],
        [0.86, 0.2, 0.42, 0.5],
        [1.02, -0.24, 0.4, 0.46],
    ] as const;
    for (const [x, z, wide, deep] of roofs) {
        put(slopes(wide, 0.09, deep, 0.35), '#1596ad', [x, 0.45, z]);
        put(new BoxGeometry(wide, 0.03, deep), '#107f93', [x, 0.395, z]);
        for (const side of SIDES) {
            const post = [x + side * (wide / 2 - 0.03), 0.19, z + deep / 2 - 0.03] as const;
            put(new BoxGeometry(0.018, 0.38, 0.018), '#23282a', post);
        }
    }
}

// Tiana's Palace: mustard walls behind a brick parapet, a gold gallery and a turquoise patio.
export function palace(put: Put): void {
    const [mustard, brick, teal] = ['#d89a3a', '#a95f62', '#1f6f66'];
    put(new BoxGeometry(1.44, 0.96, 0.86), mustard, [0, 0.48, -0.43], undefined, WALL.arcade);
    put(new BoxGeometry(1.36, 0.02, 0.8), '#cfc9b8', [0, 0.97, -0.43]);
    put(new BoxGeometry(1.3, 0.3, 0.1), brick, [0, 1.02, 0.02], undefined, WALL.bare);
    put(new BoxGeometry(1.36, 0.035, 0.14), '#d9b98a', [0, 1.18, 0.02]);
    put(new BoxGeometry(1.36, 0.05, 0.18), teal, [0, 0.86, 0.06]);
    put(new BoxGeometry(1.3, 0.09, 0.02), GOLD, [0, 0.79, 0.13]);
    addRailing(put, GOLD, [0, 0.47, 0.13], 1.3);
    put(new BoxGeometry(1.3, 0.03, 0.15), GOLD, [0, 0.46, 0.07]);
    for (const x of [-0.64, -0.32, 0, 0.32, 0.64]) {
        put(new BoxGeometry(0.02, 0.8, 0.02), GOLD, [x, 0.4, 0.13]);
    }
    // The name is written across the brick in two white lines.
    put(new BoxGeometry(0.42, 0.075, 0.02), '#fbf6e6', [-0.05, 1.09, 0.085], (word) => {
        word.rotation.z = 0.06;
    });
    put(new BoxGeometry(0.46, 0.075, 0.02), '#fbf6e6', [0.06, 0.97, 0.085], (word) => {
        word.rotation.z = 0.06;
    });
    const dome = new SphereGeometry(0.2, 10, 4, 0, Math.PI * 2, 0, Math.PI / 2);
    put(dome.scale(1, 0.7, 1), '#7a4a34', [0.6, 0.46, 0.1]);
    put(new CylinderGeometry(0.21, 0.21, 0.04, 12), GOLD, [0.6, 0.45, 0.1]);
    addWheelhouse(put);
    addPatio(put);
}

// The rounded gallery of teal iron at the corner of Royal Street, and the cupola behind it.
export function cafeCorner(put: Put): void {
    const [iron, wall, tin] = ['#3f8796', '#e3d098', '#c2b184'];
    const [floor, top, reach] = [0.46, 1.04, 0.5];
    put(new CylinderGeometry(0.34, 0.34, 1.1, 10), wall, [0, 0.55, 0], undefined, WALL.arcade);
    put(new CylinderGeometry(reach, reach, 0.035, 14), iron, [0, floor, 0]);
    for (const [y, tall] of [
        [floor + 0.13, 0.016],
        [floor + 0.06, 0.012],
        [top - 0.05, 0.07],
        [floor - 0.05, 0.05],
    ] as const) {
        put(new CylinderGeometry(reach, reach, tall, 14, 1, true), iron, [0, y, 0]);
    }
    around(10, (angle) => {
        const at = [Math.sin(angle) * (reach - 0.01), Math.cos(angle) * (reach - 0.01)] as const;
        put(new BoxGeometry(0.025, top, 0.025), iron, [at[0], top / 2, at[1]]);
    });
    around(40, (angle) => {
        const at = [Math.sin(angle) * reach, floor + 0.07, Math.cos(angle) * reach] as const;
        put(new BoxGeometry(0.011, 0.12, 0.011), iron, at);
    });
    put(new CylinderGeometry(0.3, reach + 0.07, 0.2, 14), tin, [0, top + 0.1, 0]);
    put(new CylinderGeometry(0.24, 0.26, 0.18, 8), wall, [0, top + 0.27, 0]);
    around(8, (angle) => {
        const at = [Math.sin(angle) * 0.235, top + 0.27, Math.cos(angle) * 0.235] as const;
        put(new BoxGeometry(0.1, 0.11, 0.02), '#8e4f58', at, (pane) => {
            pane.rotation.y = angle;
        });
    });
    put(new CylinderGeometry(0.04, 0.33, 0.13, 8), tin, [0, top + 0.425, 0]);
    put(new SphereGeometry(0.03, 6, 4), '#efe6cf', [0, top + 0.51, 0]);
}

// Madame Leota's shop, a barn of sage boards under wide eaves.
export function carriageHouse(put: Put): void {
    const [boards, trim, roof, doors] = ['#9ba88b', '#e5dcc2', '#8a8078', '#4f6a5c'];
    put(new BoxGeometry(0.98, 0.55, 0.95), boards, [0, 0.275, 0], undefined, WALL.planks);
    put(wedge(1.2, 0.44, 1.16), roof, [0, 0.54, 0]);
    put(wedge(1.24, 0.45, 0.03), '#7c3a3a', [0, 0.53, 0.58]);
    put(wedge(0.98, 0.37, 0.05), boards, [0, 0.54, 0.585]);
    put(new BoxGeometry(0.5, 0.36, 0.02), trim, [0, 0.18, 0.48]);
    for (const side of SIDES) {
        put(new BoxGeometry(0.17, 0.31, 0.03), doors, [side * 0.19, 0.16, 0.485]);
    }
    put(new BoxGeometry(0.2, 0.3, 0.03), '#2a2724', [0, 0.16, 0.485]);
    put(new BoxGeometry(0.11, 0.17, 0.03), '#3f5560', [0, 0.7, 0.605]);
    put(new BoxGeometry(0.2, 0.06, 0.03), '#2f8fa0', [0, 0.45, 0.6]);
    put(new CylinderGeometry(0.008, 0.02, 0.2, 5), trim, [0, 1.06, 0.5]);
}
