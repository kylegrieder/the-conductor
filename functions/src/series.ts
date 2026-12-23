import { NOT_OBSERVED, SAMPLES, STEP_MS } from '../../shared/contract';

export interface Span {
    readonly from: number;
    readonly to: number;
}

export type TimedValue = readonly [at: number, value: number];

export const MAX_GAP_MS = 900_000;

export function extendSpans(spans: readonly Span[], at: number): Span[] {
    const last = spans.at(-1);
    if (last && at - last.to <= MAX_GAP_MS) {
        return [...spans.slice(0, -1), { from: last.from, to: Math.max(last.to, at) }];
    }
    return [...spans, { from: at, to: at }];
}

// Joining stretches up to 15 minutes apart matches how consecutive live reads are joined.
export function mergeSpans(spans: readonly Span[]): Span[] {
    const merged: Span[] = [];
    for (const span of [...spans].sort((a, b) => a.from - b.from)) {
        const last = merged.at(-1);
        if (last && span.from - last.to <= MAX_GAP_MS) {
            merged[merged.length - 1] = { from: last.from, to: Math.max(last.to, span.to) };
        } else {
            merged.push(span);
        }
    }
    return merged;
}

export function subtractSpans(whole: Span, holes: readonly Span[]): Span[] {
    const left: Span[] = [];
    let from = whole.from;
    for (const hole of [...holes].sort((a, b) => a.from - b.from)) {
        if (hole.to <= from || hole.from >= whole.to) continue;
        if (hole.from > from) left.push({ from, to: hole.from });
        from = Math.max(from, hole.to);
    }
    if (from < whole.to) left.push({ from, to: whole.to });
    return left;
}

export function hasGap(spans: readonly Span[], from: number, to: number): boolean {
    return subtractSpans({ from, to }, spans).some((hole) => hole.to - hole.from > MAX_GAP_MS);
}

export function buildSeries(
    readings: readonly TimedValue[],
    spans: readonly Span[],
    end: number,
): number[] {
    const sorted = [...readings].sort((a, b) => a[0] - b[0]);
    let next = 0;
    let value = NOT_OBSERVED;
    return Array.from({ length: SAMPLES }, (_, index) => {
        const time = end - (SAMPLES - 1 - index) * STEP_MS;
        for (let reading = sorted[next]; reading && reading[0] <= time; reading = sorted[next]) {
            value = reading[1];
            next += 1;
        }
        return spans.some((span) => time >= span.from && time <= span.to) ? value : NOT_OBSERVED;
    });
}
