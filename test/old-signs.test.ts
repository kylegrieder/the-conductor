import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { createSigns, layOut, SHEET_WIDTH } from '../page/1955/signs';

const LOOK = { board: '#ffffff', ink: '#000000' } as const;

describe('the sheet that the signs of 1955 are painted on', () => {
    it('gives every wording room of its own', () => {
        const tiles = Array.from({ length: 40 }, (_, i) => ({
            words: `Shop ${i}`,
            look: LOOK,
            shape: 1 + (i % 9),
        }));
        const { places, height } = layOut(tiles);
        expect(places).toHaveLength(40);
        places.forEach((a, i) => {
            expect(a.x + a.width).toBeLessThanOrEqual(SHEET_WIDTH);
            expect(a.y + a.height).toBeLessThanOrEqual(height);
            for (const b of places.slice(i + 1))
                expect(
                    a.x + a.width <= b.x ||
                        b.x + b.width <= a.x ||
                        a.y + a.height <= b.y ||
                        b.y + b.height <= a.y,
                ).toBe(true);
        });
    });

    it('is no wider for a very long sign', () => {
        const { places } = layOut([{ words: 'Long', look: LOOK, shape: 90 }]);
        expect(places[0]?.width).toBeLessThanOrEqual(SHEET_WIDTH);
    });
});

describe('a sign of 1955', () => {
    it('faces the way that its building does, and reads from left to right', () => {
        const signs = createSigns();
        signs.group(3, -4, { turn: Math.PI / 2 })('Emporium', LOOK, [1, 0.1], [0, 0.5, 0.2]);
        const geometry = signs.shape();
        const [position, normal, uv] = ['position', 'normal', 'uv'].map((name) =>
            geometry.getAttribute(name),
        );
        if (!position || !normal || !uv) throw new Error('The sign has no shape');
        expect(normal.getX(0)).toBeCloseTo(1);
        const corners = Array.from({ length: position.count }, (_, i) => ({
            at: new Vector3().fromBufferAttribute(position, i),
            u: uv.getX(i),
        }));
        const [first] = corners.toSorted((a, b) => a.u - b.u);
        // Someone to its east looks west at it, and has south on their left.
        expect(first?.at.z).toBeCloseTo(-3.5);
        expect(first?.at.x).toBeCloseTo(3.2);
    });

    it('shares its painting with others that say the same', () => {
        const signs = createSigns();
        const hang = signs.group(0, 0);
        hang('Exit', LOOK, [0.4, 0.1], [0, 1, 0]);
        hang('Exit', LOOK, [0.4, 0.1], [2, 1, 0]);
        hang('Enter', LOOK, [0.4, 0.1], [4, 1, 0]);
        expect(signs.tiles()).toHaveLength(2);
    });
});
