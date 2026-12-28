import type { Show } from '../shared/contract';
import { FANTASMIC, lightsCastle, showLasts, WORLD_OF_COLOR } from './shows';
import type { AppState } from './store';
import type { Range } from './timeline';

export interface Point {
    readonly show: Show;
    // Where its moment is along the timeline, and where its dot fits, in pixels.
    readonly at: number;
    readonly x: number;
}

// Moves things that are in order just far enough apart, each group staying about its own middle.
export function spread(
    places: readonly number[],
    sizes: readonly number[],
    width: number,
): number[] {
    const total = sizes.reduce((sum, size) => sum + size, 0);
    const before = sizes.map((size, i) => sizes.slice(0, i).reduce((a, b) => a + b, 0) + size / 2);
    const groups: { total: number; count: number }[] = [];
    const middle = (group: { total: number; count: number }) => group.total / group.count;
    places.forEach((place, i) => {
        let group = { total: place - (before[i] ?? 0), count: 1 };
        for (let last = groups.at(-1); last && middle(last) > middle(group); last = groups.at(-1)) {
            group = { total: group.total + last.total, count: group.count + last.count };
            groups.pop();
        }
        groups.push(group);
    });
    return groups
        .flatMap((group) => Array<number>(group.count).fill(middle(group)))
        .map((start, i) => Math.max(Math.min(start, width - total), 0) + (before[i] ?? 0));
}

// The rarer a show is in a day, the sooner its name gets a place.
export const rankOf = ({ name, kind }: Show): number =>
    name === WORLD_OF_COLOR || name === FANTASMIC
        ? 0
        : kind === 'fireworks'
          ? 1
          : name.startsWith('¡')
            ? 3
            : 2;

const isSame = (a: Show | undefined, b: Show) => a?.name === b.name && a.at === b.at;

// One showing of each show: the one being watched, or else the next one, or else the last.
export function pickShowings(
    shows: readonly Show[],
    { from, now, to }: Range,
    // Fireworks alone are nothing but motion, so there are none to see where motion is reduced.
    calm = false,
    watching?: Show,
): readonly Show[] {
    const drawn = shows.filter(
        (show) =>
            showLasts(show) !== undefined &&
            show.at > from &&
            show.at < to &&
            !(calm && show.kind === 'fireworks' && !lightsCastle(show)),
    );
    const isOver = (show: Show) => show.at + (showLasts(show) ?? 0) <= now;
    // The fireworks change their name with the season, but the page calls them all the same.
    const kinds = Map.groupBy(drawn, (show) =>
        show.kind === 'fireworks' || lightsCastle(show) ? 'fireworks' : show.name,
    );
    return [...kinds.values()]
        .flatMap((all) => {
            const inOrder = all.toSorted((a, b) => a.at - b.at);
            const watched = inOrder.find((show) => isSame(watching, show));
            return watched ?? inOrder.find((show) => !isOver(show)) ?? inOrder.at(-1) ?? [];
        })
        .toSorted((a, b) => a.at - b.at || rankOf(a) - rankOf(b));
}

type Drawn = Pick<AppState, 'snapshot' | 'now' | 'watching'>;
// A show that somebody watches keeps its point, so the points also change once they stop.
export const needsRedraw = (drawn: Drawn | undefined, state: Drawn): boolean =>
    drawn === undefined ||
    drawn.snapshot !== state.snapshot ||
    drawn.now !== state.now ||
    drawn.watching !== state.watching;

export function layPoints(
    showings: readonly Show[],
    { from, to }: Range,
    width: number,
    gap: number,
): readonly Point[] {
    const moments = showings.map(({ at }) => ((at - from) / (to - from)) * width);
    const sizes = showings.map(() => gap);
    const places = spread(moments, sizes, width);
    return showings.map((show, i) => ({ show, at: moments[i] ?? 0, x: places[i] ?? 0 }));
}
