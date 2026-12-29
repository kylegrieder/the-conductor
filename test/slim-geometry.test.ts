import { BoxGeometry, BufferGeometry, Color, Float32BufferAttribute, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { createUniforms } from '../page/scene/materials';
import { createPieces } from '../page/scene/pieces';
import { createRandom } from '../page/scene/random';
import { dropGroundFaces, slimGeometry } from '../page/scene/slim-geometry';

const COUNT = 300;
const BYTES_BEFORE = 24;

function corners() {
    const random = createRandom(9);
    const points = Array.from({ length: COUNT }, () => {
        const aim = [random() - 0.5, random() - 0.5, random() - 0.5] as const;
        return {
            normal: new Vector3(...aim).normalize(),
            // Dark shades matter most, because the eye tells them apart best.
            colour: new Color().setRGB(random(), random() * 0.1, random() * 0.01),
        };
    });
    const put = (values: number[]) => new Float32BufferAttribute(values, 3);
    const geometry = new BufferGeometry()
        .setAttribute('position', put(points.flatMap(() => [1.5, 2.5, 3.5])))
        .setAttribute('normal', put(points.flatMap(({ normal }) => normal.toArray())))
        .setAttribute('color', put(points.flatMap(({ colour }) => colour.toArray())));
    return { points, geometry: slimGeometry(geometry) };
}

describe('slimGeometry', () => {
    const { points, geometry } = corners();
    const [normal, colour] = [geometry.getAttribute('normal'), geometry.getAttribute('color')];

    it('keeps every direction to within half a degree', () => {
        const angles = points.map(({ normal: was }, i) =>
            new Vector3().fromBufferAttribute(normal, i).angleTo(was),
        );
        expect(Math.max(...angles)).toBeLessThan(0.0088);
    });

    it('keeps every shade, dark ones too', () => {
        const drift = points.flatMap(({ colour: was }, i) => [
            Math.abs(colour.getX(i) - was.r),
            Math.abs(colour.getY(i) - was.g),
            Math.abs(colour.getZ(i) - was.b),
        ]);
        expect(Math.max(...drift)).toBeLessThan(0.00001);
    });

    it('leaves the places alone', () => {
        const position = geometry.getAttribute('position');
        expect([position.getX(7), position.getY(7), position.getZ(7)]).toEqual([1.5, 2.5, 3.5]);
    });

    it('halves what a direction and a colour take up', () => {
        const bytes = normal.array.byteLength + colour.array.byteLength;
        expect(bytes / COUNT).toBeLessThanOrEqual(BYTES_BEFORE / 2);
    });
});

describe('dropGroundFaces', () => {
    const facesAt = (y: number) => {
        const box = dropGroundFaces(new BoxGeometry(1, 1, 1).translate(0, y, 0));
        return (box.index?.count ?? 0) / 3;
    };

    it('leaves out what lies flat on the ground', () => {
        expect(facesAt(0.5)).toBe(10);
    });

    it('keeps an underside that can be seen', () => {
        expect(facesAt(0.7)).toBe(12);
    });
});

describe('createPieces', () => {
    const facesOf = (options: Parameters<typeof createPieces>[0]) => {
        const pieces = createPieces(options);
        pieces.group(0, 0)(new BoxGeometry(1, 1, 1), 'white', [0, 0.5, 0]);
        return (pieces.build(createUniforms()).geometry.index?.count ?? 0) / 3;
    };

    it('keeps the undersides of whatever may be lifted or moved', () => {
        expect(facesOf({ windowed: true })).toBe(12);
    });

    it('leaves them out of what is rooted to the ground', () => {
        expect(facesOf({ windowed: true, rooted: true })).toBe(10);
    });
});
