import { BoxGeometry, CatmullRomCurve3, Group, Vector3, type Object3D } from 'three';

import { evenPace } from './even-pace';
import { instanced, type Instance } from './instances';
import { litMaterial, type Uniforms } from './materials';
import { createPieces } from './pieces';
import { sweep } from './sweep';

const [BALLAST, STEEL, TIE] = ['#877d73', '#a9a39c', '#4e3a2d'];
const [GAUGE, TIE_GAP] = [0.07, 0.24];
// The height of the rails' tops above the line that the trains follow.
export const RAIL_TOP = 0.083;

// The line moved to one side of itself, for a rail.
function beside(curve: CatmullRomCurve3, aside: number): CatmullRomCurve3 {
    const count = Math.ceil(curve.getLength() / 0.6);
    const spots = Array.from({ length: count }, (_, i) => {
        const [at, ahead] = [curve.getPointAt(i / count), curve.getTangentAt(i / count)];
        return at.add(new Vector3(ahead.z, 0, -ahead.x).normalize().multiplyScalar(aside));
    });
    return new CatmullRomCurve3(spots, true, 'centripetal');
}

// The railroad's ballast, its wooden ties and its two rails.
export function createRailroadBed(line: CatmullRomCurve3, uniforms: Uniforms): Object3D {
    const curve = evenPace(line);
    const length = curve.getLength();
    const pieces = createPieces();
    const put = pieces.group(0, 0);
    put(sweep(curve, Math.ceil(length / 0.5), 0.25, 0.11), BALLAST, [0, -0.015, 0]);
    for (const side of [-GAUGE, GAUGE])
        put(sweep(beside(curve, side), Math.ceil(length / 0.5), 0.014, 0.036), STEEL, [
            0,
            RAIL_TOP - 0.018,
            0,
        ]);
    const count = Math.floor(length / TIE_GAP);
    const ties = Array.from({ length: count }, (_, i): Instance => {
        const { x, y, z } = curve.getPointAt(i / count);
        const ahead = curve.getTangentAt(i / count);
        return { at: [x, y + 0.045, z], size: [1, 1, 1], turn: Math.atan2(ahead.x, ahead.z) };
    });
    const material = litMaterial(uniforms, { surface: 'plain', colour: TIE });
    return new Group().add(
        pieces.build(uniforms),
        instanced(new BoxGeometry(0.21, 0.03, 0.055), material, ties),
    );
}
