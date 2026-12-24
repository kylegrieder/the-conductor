import { describe, expect, it } from 'vitest';

import {
    labelLimit,
    labelPriority,
    labelWidth,
    openParks,
    placeLabels,
    type LabelBox,
} from '../page/scene/labels';
import { RIDES } from '../shared/rides';

const SCREEN = { width: 1000, height: 800 };
const box = (id: string, x: number, y: number, priority: number): LabelBox => ({
    id,
    x,
    y,
    width: 100,
    priority,
});

describe('placeLabels', () => {
    it('never overlaps two labels', () => {
        const boxes = Array.from({ length: 60 }, (_, i) =>
            box(String(i), 100 + ((i * 37) % 800), 100 + ((i * 53) % 600), i),
        );
        const shown = placeLabels(boxes, SCREEN, 60).flatMap((id) =>
            boxes.filter((entry) => entry.id === id),
        );
        expect(shown.length).toBeGreaterThan(5);
        for (const a of shown) {
            for (const b of shown) {
                if (a === b) continue;
                expect(Math.abs(a.x - b.x) >= 100 || Math.abs(a.y - b.y) >= 44).toBe(true);
            }
        }
    });

    it('keeps the longest waits when space runs out', () => {
        const boxes = [box('short', 300, 300, 5), box('long', 310, 310, 90)];
        expect(placeLabels(boxes, SCREEN, 16)).toEqual(['long']);
        const apart = [box('a', 100, 300, 5), box('b', 400, 300, 50), box('c', 700, 300, 20)];
        expect(placeLabels(apart, SCREEN, 2)).toEqual(['b', 'c']);
    });

    it('drops labels that would leave the screen', () => {
        const boxes = [box('left', 20, 300, 1), box('top', 500, 20, 1), box('low', 500, 820, 1)];
        expect(placeLabels(boxes, SCREEN, 16)).toEqual([]);
    });

    it('stays clear of the page text', () => {
        const title = { left: 0, top: 0, right: 400, bottom: 200 };
        const boxes = [box('under', 200, 150, 9), box('beside', 600, 150, 1)];
        expect(placeLabels(boxes, SCREEN, 16, [title])).toEqual(['beside']);
    });
});

describe('labelPriority', () => {
    it('treats a ride that is down like a 38-minute wait', () => {
        const down = labelPriority({ id: 'a', kind: 'down' });
        expect(down).toBeLessThan(labelPriority({ id: 'a', kind: 'wait', minutes: 40 }) ?? 0);
        expect(down).toBeGreaterThan(labelPriority({ id: 'a', kind: 'wait', minutes: 35 }) ?? 0);
    });

    it('names a closed ride last, and only while its park is open', () => {
        const closed = { id: 'a', kind: 'closed' } as const;
        expect(labelPriority(closed, true)).toBeLessThan(
            labelPriority({ id: 'a', kind: 'open' }) ?? 0,
        );
        expect(labelPriority(closed, false)).toBeNull();
    });

    it('leaves unknown rides without a label', () => {
        expect(labelPriority({ id: 'a', kind: 'unknown' })).toBeNull();
    });
});

describe('openParks', () => {
    it('counts a park as open while any of its rides runs', () => {
        const [first, second] = RIDES.filter(({ park }) => park === 'dl');
        const other = RIDES.find(({ park }) => park === 'dca');
        const looks = [
            { id: first?.id ?? '', kind: 'closed' },
            { id: second?.id ?? '', kind: 'open' },
            { id: other?.id ?? '', kind: 'closed' },
        ] as const;
        expect([...openParks(looks)]).toEqual(['dl']);
    });
});

describe('a park winding down', () => {
    it('counts as closed once only a stray ride is left', () => {
        const rides = RIDES.filter(({ park }) => park === 'dl');
        const looks = rides.map(
            ({ id }, i) => ({ id, kind: i === 0 ? 'down' : 'closed' }) as const,
        );
        expect([...openParks(looks)]).toEqual([]);
    });
});

describe('labelLimit', () => {
    it('shows at most 16 labels, or 6 on a phone', () => {
        expect(labelLimit(1440)).toBe(16);
        expect(labelLimit(390)).toBe(6);
        expect(labelLimit(768)).toBe(16);
    });
});

describe('labelWidth', () => {
    it('makes room for whichever line is longer', () => {
        expect(labelWidth('Guardians of the Galaxy', '20 min')).toBeGreaterThan(170);
        expect(labelWidth('Soarin', 'about 105 min')).toBeGreaterThan(150);
    });
});
