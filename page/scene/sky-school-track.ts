import { BufferGeometry, Float32BufferAttribute, Vector3, type CatmullRomCurve3 } from 'three';

import type { Put } from './pieces';
import { band } from './shapes';

const [RAIL, TIE] = ['#dfe5ea', '#8fabd2'];
const [HALF, THICK] = [0.042, 0.011];
const [STEP, TIE_GAP] = [0.1, 0.13];

interface Stop {
    readonly at: Vector3;
    readonly side: Vector3;
}
function stopsOn(curve: CatmullRomCurve3, gap: number): readonly Stop[] {
    const count = Math.round(curve.getLength() / gap);
    return Array.from({ length: count + 1 }, (_, i) => {
        const share = (i % count) / count;
        const { x, z } = curve.getTangentAt(share);
        return { at: curve.getPointAt(share), side: new Vector3(z, 0, -x).normalize() };
    });
}

// Two pale tubes side by side, of which only the upper sides are drawn.
function rail(stops: readonly Stop[], way: 1 | -1): readonly BufferGeometry[] {
    const line = (out: number, up: number) =>
        stops.map(({ at, side }) =>
            at
                .clone()
                .addScaledVector(side, way * HALF + out)
                .setY(at.y + up)
                .toArray(),
        );
    const top = line(0, THICK);
    return [band(top, line(THICK, -THICK)), band(line(-THICK, -THICK), top)];
}

function ties(stops: readonly Stop[]): BufferGeometry {
    const corners = stops.slice(1).flatMap(({ at, side }) => {
        const ahead = new Vector3(-side.z, 0, side.x).multiplyScalar(0.012);
        const corner = (across: number, along: number) =>
            at
                .clone()
                .addScaledVector(side, across * HALF)
                .addScaledVector(ahead, along)
                .setY(at.y - 0.006);
        const [a, b, c, d] = [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)];
        return [a, d, c, a, c, b].flatMap((point) => point.toArray());
    });
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(corners, 3));
    geometry.computeVertexNormals();
    return geometry;
}

export function addSkySchoolTrack(put: Put, curve: CatmullRomCurve3, colour = RAIL): void {
    const stops = stopsOn(curve, STEP);
    for (const way of [1, -1] as const)
        for (const face of rail(stops, way)) put(face, colour, [0, 0, 0]);
    put(ties(stopsOn(curve, TIE_GAP)), TIE, [0, 0, 0]);
}
