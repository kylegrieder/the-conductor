import {
    BoxGeometry,
    ConeGeometry,
    CylinderGeometry,
    SphereGeometry,
    type BufferGeometry,
} from 'three';

import { WALL } from './architecture';
import { around, type Put } from './pieces';

const [WHITE, SHADE, GILT] = ['#f1e9d8', '#ddd2bb', '#c9a24a'];

// An eight-sided drum with crisp edges, because shared corners would shade it round.
export function octagon(top: number, foot: number, tall: number): BufferGeometry {
    const drum = new CylinderGeometry(top, foot, tall, 8).rotateY(Math.PI / 8).toNonIndexed();
    drum.computeVertexNormals();
    return drum;
}

// One stage of the belfry: an octagon with an arched opening in every side and a pinnacle on every corner.
function addStage(put: Put, radius: number, from: number, to: number): void {
    const tall = to - from;
    put(octagon(radius, radius, tall), WHITE, [0, (from + to) / 2, 0]);
    put(octagon(radius * 1.12, radius * 1.05, 0.04), SHADE, [0, from, 0]);
    put(octagon(radius * 1.16, radius * 1.06, 0.045), WHITE, [0, to, 0]);
    const wide = radius * 0.4;
    around(8, (angle) => {
        const out = radius * Math.cos(Math.PI / 8);
        const [sin, cos] = [Math.sin(angle), Math.cos(angle)];
        const face = (reach: number, y: number) => [sin * reach, y, cos * reach] as const;
        const turned = (piece: { rotation: { y: number } }) => {
            piece.rotation.y = angle;
        };
        put(
            new BoxGeometry(wide, tall * 0.5, 0.012),
            '#8a6236',
            face(out, from + tall * 0.4),
            turned,
            WALL.glass,
        );
        const arch = new CylinderGeometry(wide / 2, wide / 2, 0.012, 8).rotateX(Math.PI / 2);
        put(arch, '#8a6236', face(out, from + tall * 0.65), turned, WALL.glass);
        put(new BoxGeometry(wide * 1.5, 0.03, 0.05), GILT, face(out, from + tall * 0.17), turned);
    });
    around(8, (angle) => {
        const turn = angle + Math.PI / 8;
        const [x, z] = [Math.sin(turn) * radius * 1.05, Math.cos(turn) * radius * 1.05];
        put(new BoxGeometry(0.045, tall, 0.045), WHITE, [x, (from + to) / 2, z]);
        put(new ConeGeometry(0.032, 0.13, 5), WHITE, [x, to + 0.08, z]);
    });
}

// The white tower, 32 metres to the tip of its finial at the scale of the map's buildings.
export function carthay(everywhere: Put): void {
    // It stands a little north-west of the middle of the block it is mapped with
    const put: Put = (geometry, colour, [x, y, z], ...rest) =>
        everywhere(geometry, colour, [x - 0.2, y, z - 0.15], ...rest);
    put(octagon(0.4, 0.44, 2.62), WHITE, [0, 1.31, 0]);
    put(octagon(0.47, 0.5, 0.12), SHADE, [0, 1.06, 0]);
    // The shaft narrows through a sloping shoulder below the belfry
    put(octagon(0.31, 0.4, 0.13), WHITE, [0, 2.685, 0]);
    around(8, (angle) => {
        const [sin, cos] = [Math.sin(angle), Math.cos(angle)];
        const turned = (piece: { rotation: { y: number } }) => {
            piece.rotation.y = angle;
        };
        put(new BoxGeometry(0.07, 0.13, 0.03), '#53687a', [sin * 0.374, 2.32, cos * 0.374], turned);
        put(new BoxGeometry(0.1, 0.02, 0.05), SHADE, [sin * 0.38, 2.24, cos * 0.38], turned);
    });
    addStage(put, 0.29, 2.75, 3.22);
    addStage(put, 0.185, 3.27, 3.6);
    put(octagon(0.12, 0.16, 0.09), WHITE, [0, 3.67, 0]);
    put(new SphereGeometry(0.115, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), WHITE, [0, 3.71, 0]);
    put(new CylinderGeometry(0.012, 0.03, 0.09, 6), GILT, [0, 3.86, 0]);
    put(new ConeGeometry(0.012, 0.1, 5), GILT, [0, 3.95, 0]);
}
