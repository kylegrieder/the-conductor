import type { GuideStatus } from '../shared/guide';
import type { Figures } from './scene/meter';
import type { AppState } from './store';

const count = new Intl.NumberFormat('en-US');
const MINUTE = 60_000;

function ageOf({ snapshot, now }: AppState): string {
    if (!snapshot) return 'No data yet';
    const minutes = Math.floor((now - snapshot.updatedAt) / MINUTE);
    return minutes < 1 ? 'Under a minute' : `${count.format(minutes)} min`;
}

function speedOf(figures: Figures | undefined, calm: boolean): string {
    if (calm) return 'Only when something changes';
    return figures ? String(Math.round(figures.fps)) : 'Measuring';
}

export function hoodRows(
    state: AppState,
    figures: Figures | undefined,
    guide: GuideStatus,
    calm: boolean,
): readonly (readonly [label: string, value: string])[] {
    const { draws, triangles, level } = figures ?? {};
    const shown = (value: number | undefined) =>
        value === undefined ? 'Measuring' : count.format(value);
    const rows: (readonly [string, string])[] = [
        ['Frames a second', speedOf(figures, calm)],
        ['Draw calls a frame', shown(draws)],
        ['Triangles in view', shown(triangles)],
        ['Detail level', level ? level.charAt(0).toUpperCase() + level.slice(1) : 'Measuring'],
        ['Age of the waits', ageOf(state)],
    ];
    if (guide.open && guide.usedToday !== undefined) {
        rows.push(["Claude's budget used today", `${Math.round(guide.usedToday * 100)}%`]);
    }
    return rows;
}
