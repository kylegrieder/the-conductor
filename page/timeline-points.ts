import type { Show } from '../shared/contract';
import { calendarDay } from '../shared/ride-rows';
import { showLasts, WORLD_OF_COLOR } from './shows';
import type { Range } from './timeline';

export interface Point {
    readonly show: Show;
    // How far along the timeline it stands, in pixels.
    readonly x: number;
}

// Moves places that are in order just far enough apart, each group staying about its own middle.
export function spread(places: readonly number[], gap: number, width: number): number[] {
    const groups: { total: number; count: number }[] = [];
    const middle = ({ total, count }: { total: number; count: number }) => total / count;
    places.forEach((place, i) => {
        let group = { total: place - i * gap, count: 1 };
        for (let last = groups.at(-1); last && middle(last) > middle(group); last = groups.at(-1)) {
            group = { total: group.total + last.total, count: group.count + last.count };
            groups.pop();
        }
        groups.push(group);
    });
    const [least, most] = [gap / 2, width - gap / 2 - (places.length - 1) * gap];
    return groups
        .flatMap((group) => Array<number>(group.count).fill(middle(group)))
        .map((place, i) => Math.max(Math.min(place, most), least) + i * gap);
}

// The rarer a show is in a day, the sooner it gets a place.
export const rankOf = ({ name, kind }: Show): number =>
    name === WORLD_OF_COLOR ? 0 : kind === 'fireworks' ? 1 : name.startsWith('¡') ? 3 : 2;

// How far a repeat of a show may be moved to fit it in, in points.
const FARTHEST = 1.5;

// A point for each show that can be watched, less the repeats that would crowd the rest.
export function layPoints(
    shows: readonly Show[],
    { from, to }: Range,
    width: number,
    gap: number,
): readonly Point[] {
    const placeOf = ({ at }: Show) => ((at - from) / (to - from)) * width;
    const lay = (some: readonly Show[]) => {
        const inOrder = some.toSorted((a, b) => a.at - b.at || rankOf(a) - rankOf(b));
        const places = spread(inOrder.map(placeOf), gap, width);
        return inOrder.map((show, i) => ({ show, x: places[i] ?? 0 }));
    };
    const seen = new Map<string, number>();
    const waiting = shows
        .filter((show) => showLasts(show) !== undefined && show.at > from && show.at < to)
        .toSorted((a, b) => a.at - b.at)
        .map((show) => {
            const key = `${calendarDay(show.at)} ${show.name}`;
            const nth = seen.get(key) ?? 0;
            seen.set(key, nth + 1);
            return { show, nth };
        })
        .toSorted((a, b) => a.nth - b.nth || rankOf(a.show) - rankOf(b.show));
    let kept: Show[] = [];
    for (const { show, nth } of waiting) {
        const tried = [...kept, show];
        if (tried.length * gap > width) break;
        const near = lay(tried).every(
            (point) => Math.abs(point.x - placeOf(point.show)) <= gap * FARTHEST,
        );
        if (nth === 0 || near) kept = tried;
    }
    return lay(kept);
}
