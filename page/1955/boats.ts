import { CatmullRomCurve3, Group, Vector3, type Mesh, type Object3D } from 'three';

import { evenPace } from '../scene/even-pace';
import { face } from '../scene/facing';
import type { Uniforms } from '../scene/materials';
import { createPieces, type Put } from '../scene/pieces';
import { AXLE, keelboat, markTwain, paddlewheel } from '../scene/river-boats';
import { addLaunch } from './frontierland';
import { loopOf } from './solids';
import type { Moving } from './trains';

// Down the middle of the river, starting from the landing.
const RIVER = [
    -16.3, -35.4, -16, -33.6, -16.4, -31.4, -17.6, -29.6, -19.6, -28.7, -21.7, -29.2, -23, -31.4,
    -23.9, -33.6, -24.6, -36, -26.4, -38.2, -28.8, -39.9, -30.7, -41.5, -31.5, -43.4, -31.1, -45.6,
    -31.1, -47.6, -30.9, -49.4, -29.4, -51.2, -27.4, -52.9, -25.4, -53.8, -23.2, -54.4, -21.4,
    -53.4, -20.7, -51.4, -21.6, -49.4, -22.2, -47.4, -24.2, -46.2, -24.8, -44.2, -24.4, -42.2,
    -22.4, -40, -19.8, -39.4, -17.6, -38.5, -16.6, -37.2,
];
const JUNGLE = [
    -9, -25.1, -10.8, -24.9, -11.7, -23.4, -13, -22.6, -13.6, -21, -13.4, -19.2, -12.6, -18.2,
    -11.6, -19.4, -10.8, -20.3, -9.6, -21.1, -8.6, -21.3, -7.4, -20.4, -6.2, -20, -5.4, -20.8, -6.1,
    -22, -6.5, -22.9, -6, -24, -6.6, -25.3, -7.8, -25.4,
];

const WATER = 0.03;

function meshOf(draw: (put: Put) => void, uniforms: Uniforms, windowed = false): Mesh {
    const pieces = createPieces({ windowed });
    draw(pieces.group(0, 0));
    return pieces.build(uniforms);
}

export function createBoats(uniforms: Uniforms): Moving {
    const twain = meshOf(markTwain, uniforms, true);
    const wheel = meshOf(paddlewheel, uniforms);
    wheel.position.set(0, AXLE.y, AXLE.z);
    twain.add(wheel);
    twain.scale.setScalar(0.66);
    const stripes = ['#c23a34', '#3f8f63', '#3a6fb0', '#e0a83c'];
    const launches = stripes.map((stripe) => meshOf((put) => addLaunch(put, stripe), uniforms));
    const keels = [0, 1].map(() => meshOf(keelboat, uniforms, true));
    const [river, jungle] = [evenPace(loopOf(RIVER)), evenPace(loopOf(JUNGLE))];
    const ahead = new Vector3();
    const sail = (boat: Object3D, way: CatmullRomCurve3, distance: number) => {
        const share = (distance / way.getLength()) % 1;
        way.getPointAt(share, boat.position);
        way.getTangentAt(share, ahead);
        boat.position.y = WATER;
        face(boat.quaternion, ahead);
    };
    function move(seconds: number): void {
        sail(twain, river, 0.6 + seconds * 0.16);
        wheel.rotation.x = -seconds * 0.9;
        launches.forEach((boat, i) => sail(boat, jungle, 0.4 + i * 8.4 + seconds * 0.17));
        // One keel boat waits at its landing while the other is out.
        keels.forEach((boat, i) => sail(boat, river, i ? 47 + seconds * 0.16 : 17.6));
    }
    move(0);
    const object = new Group().add(twain, ...launches, ...keels);
    return { object, move };
}
