import { BufferGeometry, EdgesGeometry, Matrix4, Object3D, SphereGeometry, Vector3 } from 'three';

import type { Put } from '../pieces';
import { smallworld } from '../small-world';
import type { Point } from '../timber';
import { createDecor, WARM, type Site } from './kit';
import { createProjections, screenAt } from './projections';

const PINK = '#ff4058';
const COLOURS = [PINK, '#ff9d2e', PINK, '#4fe06a', PINK, '#ffe9d0'] as const;
const GAP = 0.075;
const SHARP = 40;
// Bulbs are hung on what faces the promenade, and not on the back of the wall.
const FRONT = -0.92;

type Bulb = (at: Point, colour: string, bright?: number) => void;

// Strings bulbs along the crisp edges of one shape.
function outline(shape: BufferGeometry, place: Matrix4, colour: string, bulb: Bulb): void {
    const corners = new EdgesGeometry(shape, SHARP).applyMatrix4(place).getAttribute('position');
    const [from, to] = [new Vector3(), new Vector3()];
    for (let i = 0; i < corners.count; i += 2) {
        from.fromBufferAttribute(corners, i);
        to.fromBufferAttribute(corners, i + 1);
        if (Math.min(from.z, to.z) < FRONT) continue;
        const steps = Math.floor(from.distanceTo(to) / GAP);
        for (let step = 0; step < steps; step++) {
            const { x, y, z } = from.clone().lerp(to, (step + 0.5) / steps);
            bulb([x, y, z + 0.015], colour, 0.5);
        }
    }
}

export function dressSmallWorld(site: Site): Object3D {
    const at = site.map.props.find(({ kind }) => kind === 'smallworld');
    if (!at) return new Object3D();
    const { uniforms } = site;
    // Its bulbs dim while pictures are thrown on the wall, and no other lamp does
    const bulbs = { value: 1 };
    const decor = createDecor({ ...site, uniforms: { ...uniforms, lamps: bulbs } }, 11, at);
    let count = 0;
    const string: Put = (shape, _colour, [x, y, z], adjust) => {
        const piece = new Object3D();
        piece.position.set(x, y, z);
        adjust?.(piece);
        piece.updateMatrix();
        const colour = COLOURS[count++ % COLOURS.length] ?? PINK;
        if (!(shape instanceof SphereGeometry)) outline(shape, piece.matrix, colour, decor.bulb);
    };
    smallworld(string);
    addHat(decor);
    const picture = createProjections(at, uniforms);
    const { screen } = picture.material.uniforms;
    // Read as the frame is drawn, so that the timeline and the pause for calm both hold
    picture.onBeforeRender = () => {
        const shown = screenAt(uniforms.time.value);
        if (screen) screen.value = shown;
        bulbs.value = uniforms.lamps.value * (1 - shown * 0.88);
    };
    return decor.build().add(picture);
}

// A Santa hat, pulled down over one side of the clock.
function addHat({ put, bulb }: ReturnType<typeof createDecor>): void {
    const tilt = (piece: Object3D) => {
        piece.rotation.z = 0.5;
    };
    put(new SphereGeometry(0.2, 10, 6).scale(1, 0.8, 0.5), '#c3202a', [-0.17, 1.53, 0.2], tilt);
    put(new SphereGeometry(0.06, 8, 6), '#ffffff', [-0.4, 1.5, 0.22]);
    put(new SphereGeometry(0.21, 10, 5).scale(1, 0.24, 0.5), '#ffffff', [-0.13, 1.42, 0.22], tilt);
    bulb([-0.17, 1.5, 0.32], WARM, 1.6);
}
