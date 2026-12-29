import type { Point } from './pick';

export interface LabelBox {
    readonly id: string;
    readonly x: number;
    readonly y: number;
    readonly width: number;
    // For a name that runs to more lines than the usual two.
    readonly height?: number;
    readonly priority: number;
}
export interface Area {
    readonly left: number;
    readonly top: number;
    readonly right: number;
    readonly bottom: number;
}

export const LABEL_HEIGHT = 44;
const EDGE = 4;
// A finger needs a bigger target than a line of small text.
const FINGER = { wide: 10, high: 44 } as const;

export const areaOf = ({ x, y, width, height = LABEL_HEIGHT }: LabelBox): Area => ({
    left: x - width / 2,
    top: y - height,
    right: x + width / 2,
    bottom: y,
});
export const overlaps = (a: Area, b: Area) =>
    a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;

const fits = (area: Area, screen: { readonly width: number; readonly height: number }) =>
    area.left >= EDGE &&
    area.right <= screen.width - EDGE &&
    area.top >= EDGE &&
    area.bottom <= screen.height - EDGE;

// The first of some places for a label that is on the screen and clear of what must stay clear.
export function firstClear<T extends LabelBox>(
    places: readonly T[],
    screen: { readonly width: number; readonly height: number },
    keepClear: readonly Area[],
): T | undefined {
    return places.find((place) => {
        const area = areaOf(place);
        return fits(area, screen) && !keepClear.some((other) => overlaps(area, other));
    });
}

export function placeLabels(
    boxes: readonly LabelBox[],
    screen: { readonly width: number; readonly height: number },
    limit: number,
    keepClear: readonly Area[] = [],
): readonly string[] {
    const taken = [...keepClear];
    const shown: string[] = [];
    for (const box of [...boxes].sort((a, b) => b.priority - a.priority)) {
        if (shown.length >= limit) break;
        const area = areaOf(box);
        if (!fits(area, screen) || taken.some((other) => overlaps(area, other))) continue;
        taken.push(area);
        shown.push(box.id);
    }
    return shown;
}

// The one of some areas that a tap is on, or is nearest to if it only just misses.
export function touched(point: Point, areas: readonly (Area | undefined)[]): number {
    const away = areas.map((area) => {
        if (!area) return Infinity;
        const { left, right, top, bottom } = area;
        const high = Math.max((bottom - top) / 2, FINGER.high / 2);
        const [across, up] = [
            Math.abs(point.x - (left + right) / 2) - (right - left) / 2,
            Math.abs(point.y - (top + bottom) / 2) - (bottom - top) / 2,
        ];
        if (across > FINGER.wide || up > high - (bottom - top) / 2) return Infinity;
        return Math.max(across, 0) + Math.max(up, 0);
    });
    const least = Math.min(...away);
    return least === Infinity ? -1 : away.indexOf(least);
}
