import { Vector2 } from 'three';

import type { QueueLines, Spot } from '../map/packed-queues';
import type { ResortMap } from '../map/types';
import { clearWalks } from './crowd-plan';
import { LONGEST_QUEUE, queueSpots, standingRoom } from './queue-spots';
import { raisedAt } from './raised-ways';
import { createWalkways, nearby, type Link } from './walkways';

const BETWEEN_ROWS = 0.085;
// Half the gap between two people who stand side by side.
const ABREAST = 0.036;
const LONGEST_LINE = (LONGEST_QUEUE / 2) * BETWEEN_ROWS + 0.4;
// A line that runs out of path folds back beside itself, as between a queue's ropes.
const FOLDS = [0, 0.17, -0.17, 0.34, -0.34, 0.51, -0.51];
const REACH = 4;
const MOST_STARTS = 40;
const MOST_STEPS = 260;
const SHARPEST = -0.1;
const APART = 0.3;
const ELBOW = 0.055;

// Spots along a line at an even pace, each moved aside by the same distance.
function rowsAlong(line: readonly Vector2[], aside: number): readonly [Vector2, Vector2][] {
    const rows: [Vector2, Vector2][] = [];
    let left = 0;
    line.slice(1).forEach((to, i) => {
        const from = line[i] ?? to;
        const length = from.distanceTo(to);
        const ahead = to.clone().sub(from).normalize();
        const side = new Vector2(-ahead.y, ahead.x);
        for (; left < length; left += BETWEEN_ROWS)
            rows.push([
                from.clone().addScaledVector(ahead, left).addScaledVector(side, aside),
                side,
            ]);
        left -= length;
    });
    return rows;
}

type Room = ReturnType<ReturnType<typeof standingRoom>>;

function createGround(map: ResortMap) {
    const ways = createWalkways(map, () => 1);
    const nodes = nearby();
    ways.at.forEach((spot, i) => nodes.add(i, spot));
    const clear = clearWalks(map);
    const free = standingRoom(map);
    const taken = nearby();
    return { ways, nodes, clear, free, taken };
}
type Ground = ReturnType<typeof createGround>;

// The longest way back from a spot that doubles back on nothing and crosses no other line.
function longestFrom({ ways, clear, taken }: Ground, start: number): readonly Vector2[] {
    let [best, steps]: [readonly Vector2[], number] = [[], 0];
    let most = 0;
    const usable = (from: Vector2, to: Vector2, { under }: Link) =>
        !under &&
        raisedAt(to.x, to.y) === 0 &&
        taken.near(to, APART * 1.6).length === 0 &&
        clear([from.x, from.y], [to.x, to.y]);
    const extend = (line: readonly Vector2[], here: number, length: number): void => {
        if (length > most) [best, most] = [line, length];
        const [spot, before] = [line.at(-1), line.at(-2)];
        if (!spot || most >= LONGEST_LINE || ++steps > MOST_STEPS) return;
        const onward = (ways.links[here] ?? [])
            .flatMap((link) => {
                const to = ways.at[link.to];
                if (!to || line.includes(to)) return [];
                const turn = before
                    ? to.clone().sub(spot).normalize().dot(spot.clone().sub(before).normalize())
                    : 1;
                return turn > SHARPEST ? [{ link, to, turn }] : [];
            })
            .sort((a, b) => b.turn - a.turn);
        for (const { link, to } of onward) {
            if (most >= LONGEST_LINE) return;
            if (usable(spot, to, link)) extend([...line, to], link.to, length + link.length);
        }
    };
    const from = ways.at[start];
    if (from) extend([from], start, 0);
    return best;
}

function stand({ clear, taken }: Ground, line: readonly Vector2[], room: Room): readonly Vector2[] {
    const fits = ({ x, y }: Vector2) =>
        room(x, y) &&
        raisedAt(x, y) === 0 &&
        taken.near(new Vector2(x, y), APART).length === 0 &&
        clear([x - 0.02, y], [x + 0.02, y]);
    const places: Vector2[] = [];
    FOLDS.forEach((aside, fold) => {
        const rows = rowsAlong(line, aside);
        for (const [middle, side] of fold % 2 ? rows.toReversed() : rows) {
            if (places.length >= LONGEST_QUEUE) return;
            const pair = [-ABREAST, ABREAST].map((out) =>
                middle.clone().addScaledVector(side, out),
            );
            const alone = pair.every(
                (at) => fits(at) && places.every((other) => other.distanceTo(at) > ELBOW),
            );
            if (alone) places.push(...pair);
        }
    });
    return places;
}

// Everybody's place in each line, front first, two by two along the paths beside the ride.
export function queueLines(map: ResortMap): QueueLines {
    const ground = createGround(map);
    let people = 0;
    const lines = new Map<string, readonly Spot[]>();
    for (const [id, [x, z]] of queueSpots(map)) {
        const [ride, room] = [new Vector2(x, z), ground.free([x, z])];
        const starts = ground.nodes
            .near(ride, REACH)
            .toSorted(
                (a, b) =>
                    (ground.ways.at[a]?.distanceTo(ride) ?? REACH) -
                    (ground.ways.at[b]?.distanceTo(ride) ?? REACH),
            )
            .slice(0, MOST_STARTS);
        let best: readonly Vector2[] = [];
        for (const start of starts) {
            if (best.length >= LONGEST_QUEUE) break;
            const places = stand(ground, longestFrom(ground, start), room);
            if (places.length > best.length) best = places;
        }
        for (const spot of best) ground.taken.add(people++, spot);
        lines.set(
            id,
            best.map(({ x: px, y: pz }) => [px, pz]),
        );
    }
    return lines;
}
