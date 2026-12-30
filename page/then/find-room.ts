import { areaOf, firstClear, placeLabels, type Area, type LabelBox } from '../scene/label-places';

const MARGIN = 5;

interface Screen {
    readonly width: number;
    readonly height: number;
}

// Slides a name in from the side of the screen, as long as its place is still on it.
function heldIn<T extends LabelBox>(box: T, { width }: Screen): T {
    if (box.x < 0 || box.x > width) return box;
    const half = box.width / 2 + MARGIN;
    return { ...box, x: Math.max(half, Math.min(width - half, box.x)) };
}

// The names that are clear of the screen's edges, of its panels and of each other.
export function fitting<T extends LabelBox>(
    boxes: readonly T[],
    screen: Screen,
    keepClear: readonly Area[],
): readonly T[] {
    const chosen = new Set(placeLabels(boxes, screen, boxes.length, keepClear));
    return boxes.filter(({ id }) => chosen.has(id));
}

// Finds each name a place, and moves those that a neighbour would hide a line up or down.
export function findRoom<T extends LabelBox>(
    boxes: readonly T[],
    screen: Screen,
    keepClear: readonly Area[],
): readonly T[] {
    const held = boxes.map((box) => heldIn(box, screen));
    const placed = [...fitting(held, screen, keepClear)];
    for (const box of held) {
        if (placed.some(({ id }) => id === box.id)) continue;
        const high = box.height ?? 0;
        const others = [-1, 1].map((way) => ({ ...box, y: box.y + way * high }));
        const found = firstClear(others, screen, [...keepClear, ...placed.map(areaOf)]);
        if (found) placed.push(found);
    }
    return placed;
}
