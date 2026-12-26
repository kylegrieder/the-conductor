import { Color, Vector3 } from 'three';

import type { Flat } from '../map/types';
import type { Put } from './pieces';
import {
    RACE,
    roadPoints,
    SCENIC,
    SPANS,
    type Road,
    type RoadPoint,
    type Span,
} from './racers-road';
import { drift, painted, RED_ROCK, rows, strataPaint, strip, type Face } from './rock-faces';

const ASPHALT = '#7b7770';
const SLOT = '#46433f';
const KERB = '#b9b4a8';
const KERB_WIDTH = 0.035;
const KERB_HEIGHT = 0.03;
// How thick the decks are where the road leaves the ground.
export const DECK = 0.09;

type Across = readonly [out: number, up: number];

const across = ({ at, side }: RoadPoint, [out, up]: Across): Vector3 =>
    at
        .clone()
        .addScaledVector(side, out)
        .setY(at.y + up);

// Each lane has one slot down its middle, like a toy racing track.
function profile(half: number, lanes: readonly number[]): readonly (readonly [Across, string])[] {
    const slots = lanes.flatMap((lane): (readonly [Across, string])[] => [
        [[lane - 0.014, 0], SLOT],
        [[lane + 0.014, 0], ASPHALT],
    ]);
    return [
        [[-half - KERB_WIDTH, -0.05], KERB],
        [[-half - KERB_WIDTH, KERB_HEIGHT], KERB],
        [[-half, KERB_HEIGHT], KERB],
        [[-half, 0], ASPHALT],
        ...slots,
        [[half, 0], KERB],
        [[half, KERB_HEIGHT], KERB],
        [[half + KERB_WIDTH, KERB_HEIGHT], KERB],
        [[half + KERB_WIDTH, -0.05], KERB],
    ];
}

function addSurface(put: Put, road: Road, gap: number, lanes: readonly number[]): void {
    const profiles = roadPoints(road, gap).map((point) => ({
        point,
        shape: profile(point.half, lanes),
    }));
    const columns = profiles[0]?.shape ?? [];
    columns.slice(1).forEach((_, i) => {
        const colour = new Color(columns[i]?.[1] ?? ASPHALT);
        const [left, right] = [i, i + 1].map((column) =>
            profiles.map(({ point, shape }) => across(point, shape[column]?.[0] ?? [0, 0])),
        );
        if (left && right)
            put(
                painted(strip(left, right), () => colour),
                'painted',
                [0, 0, 0],
            );
    });
}

// How far the rock that carries the road spreads beyond its kerb.
const spreadOf = (deck: number): number => Math.min(0.24, 0.06 + deck * 0.32);

const inSpan = (spans: readonly Span[], along: number) =>
    spans.some(([from, to]) => along > from && along < to);

function stretches(road: Road, spans: readonly Span[]): readonly Span[] {
    const breaks = spans.toSorted((a, b) => a[0] - b[0]);
    const starts = [0, ...breaks.map(([, to]) => to)];
    const ends = [...breaks.map(([from]) => from), road.length];
    return starts.map((from, i): Span => [from, ends[i] ?? road.length]);
}

// A ledge of red rock that overhangs a little, as it does beside the walk at the entrance arch.
function bank(points: readonly RoadPoint[], side: 1 | -1): Face[] {
    const lines = [
        [0, 0],
        [0.45, 0.02],
        [0.3, 0.3],
        [0.62, 0.55],
        [1, 1],
    ].map(([out = 0, down = 0], row) =>
        points.map((point) => {
            const { y } = point.at;
            const rough = row ? 0.72 + 0.56 * drift(point.along * 3.1 + row * 5, side) : 1;
            const reach = point.half + KERB_WIDTH * 0.8 + spreadOf(y) * out * rough;
            return across(point, [side * reach, -0.012 - (y - 0.012) * down]);
        }),
    );
    return rows(lines);
}

function addBanks(put: Put, road: Road, spans: readonly Span[]): void {
    const paint = strataPaint(RED_ROCK);
    for (const [from, to] of stretches(road, spans)) {
        const points = roadPoints(road, 0.26, from, to);
        const ends = [points[0], points.at(-1)].flatMap((end): Face[] => {
            if (!end || from === 0 || to === road.length) return [];
            const reach = end.half + KERB_WIDTH;
            const [top, foot] = [-0.012, -end.at.y].map((up) =>
                [-reach, reach].map((out) => across(end, [out, up])),
            );
            return top && foot ? strip(top, foot) : [];
        });
        const faces = [...bank(points, 1), ...bank(points, -1), ...ends];
        put(painted(faces, paint), 'painted', [0, 0, 0]);
    }
}

// The slabs that carry the race road where nothing but air is below it.
function addDecks(put: Put): void {
    for (const [from, to] of SPANS) {
        const points = roadPoints(RACE, 0.25, from - 0.08, to + 0.08);
        const line = (out: 1 | -1, up: number) =>
            points.map((point) => across(point, [out * (point.half + KERB_WIDTH), up]));
        const faces = rows([line(-1, 0.01), line(-1, -DECK), line(1, -DECK), line(1, 0.01)]);
        const grey = new Color('#a59a8a');
        put(
            painted(faces, () => grey),
            'painted',
            [0, 0, 0],
        );
    }
}

export function addRacersTrack(put: Put): void {
    addSurface(put, RACE, 0.26, [-0.17, 0.17]);
    addSurface(put, SCENIC, 0.24, [0]);
    addBanks(put, RACE, SPANS);
    addBanks(put, SCENIC, []);
    addDecks(put);
}

function bankFootprints(road: Road, spans: readonly Span[]): Flat[] {
    const points = roadPoints(road, 0.4);
    return points.slice(1).flatMap((to, i): Flat[] => {
        const from = points[i] ?? to;
        if (inSpan(spans, from.along) && inSpan(spans, to.along)) return [];
        const corners = [from, to].map((point) => {
            const reach = point.half + KERB_WIDTH + spreadOf(point.at.y) * 1.2 + 0.02;
            return [-reach, reach].map((out) => across(point, [out, 0]));
        });
        const [[a, b] = [], [d, c] = []] = corners;
        return [[a, b, c, d].flatMap((corner) => (corner ? [corner.x, corner.z] : []))];
    });
}

export const trackFootprints = (): readonly Flat[] => [
    ...bankFootprints(RACE, SPANS),
    ...bankFootprints(SCENIC, []),
];

// The ground under the bridges, where guests walk but nothing grows.
export const trackRoofs = (): readonly Flat[] =>
    SPANS.map(([from, to]) => {
        const points = roadPoints(RACE, 0.4, from, to);
        const edge = (out: 1 | -1) =>
            points.map((point) => across(point, [out * (point.half + 0.1), 0]));
        return [...edge(1), ...edge(-1).toReversed()].flatMap(({ x, z }) => [x, z]);
    });
