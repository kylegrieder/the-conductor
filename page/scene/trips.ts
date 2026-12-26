import { Vector2 } from 'three';

import { between, type Random } from './random';
import type { Link, Walkways } from './walkways';

type Spot = readonly [x: number, z: number];
export type Clear = (from: Spot, to: Spot, under?: true) => boolean;

export interface Leg {
    readonly from: Spot;
    readonly to: Spot;
    readonly under?: true;
}
export type Trip = readonly Leg[];

// How many corners a trip has, counting both its ends.
export const STOPS = 16;
const LONGEST_LEG = 1.3;
const CUTS_CORNERS = 0.2;
const SHORTEST_TRIP = 2.4;
const MOST_TRIES = 30;
const [ONWARD, ASIDE, BACK] = [1, 0.3, 0.004];

interface Step {
    readonly node: number;
    readonly link?: Link;
}

export function legLength({ from, to }: Leg): number {
    return Math.hypot(to[0] - from[0], to[1] - from[1]);
}

export const tripLength = (trip: Trip): number =>
    trip.reduce((sum, leg) => sum + legLength(leg), 0);

function choose<T>(
    items: readonly T[],
    weight: (item: T) => number,
    random: Random,
): T | undefined {
    const total = items.reduce((sum, item) => sum + weight(item), 0);
    let left = random() * total;
    return items.find((item) => (left -= weight(item)) <= 0) ?? items.at(-1);
}

// People mostly carry on the way they were going, and hardly ever turn straight back.
function eagerness({ at }: Walkways, before: number | undefined, here: number, { to }: Link) {
    const [a, b, c] = [before === undefined ? undefined : at[before], at[here], at[to]];
    if (!a || !b || !c) return ONWARD;
    if (to === before) return BACK;
    const straight = b.clone().sub(a).normalize().dot(c.clone().sub(b).normalize());
    return straight > 0.4 ? ONWARD : straight > -0.5 ? ASIDE : BACK;
}

type Open = (from: number, link: Link) => boolean;

// Remembers which ways are clear down their middle, because trips share most of them.
function openWays({ at }: Walkways, clear: Clear): Open {
    const known = new Map<Link, boolean>();
    return (from, link) => {
        const answer = known.get(link);
        if (answer !== undefined) return answer;
        const [a, b] = [at[from], at[link.to]];
        const open = !!a && !!b && clear([a.x, a.y], [b.x, b.y], link.under);
        known.set(link, open);
        return open;
    };
}

function wander(
    ways: Walkways,
    open: Open,
    start: number,
    first: Link,
    random: Random,
): readonly Step[] {
    const steps: Step[] = [{ node: start }, { node: first.to, link: first }];
    for (let i = 1; i < STOPS * 3; i++) {
        const [here, before] = [steps[i]?.node ?? start, steps[i - 1]?.node];
        const weight = (link: Link) => link.pull * eagerness(ways, before, here, link);
        const onward = (ways.links[here] ?? []).filter((next) => open(here, next));
        const link = choose(onward, weight, random);
        if (!link) break;
        steps.push({ node: link.to, link });
    }
    return steps;
}

// Whether the straight line between two steps stays close to the path that joins them.
function keepsToPath(ways: Walkways, steps: readonly Step[], from: number, to: number): boolean {
    const spot = (i: number) => ways.at[steps[i]?.node ?? -1];
    const [a, b] = [spot(from), spot(to)];
    if (!a || !b) return false;
    const along = b.clone().sub(a);
    const length = along.length();
    if (length < 0.01) return false;
    return steps.slice(from + 1, to).every((_, i) => {
        const middle = spot(from + 1 + i);
        return middle && Math.abs(middle.clone().sub(a).cross(along)) / length < CUTS_CORNERS;
    });
}

// Straightens a wander into walks of a sensible length, each on its own side of the path.
function straighten(ways: Walkways, steps: readonly Step[], aside: number, clear: Clear): Trip {
    const legs: Leg[] = [];
    const spotOf = (i: number, share: number): Spot => {
        const [before, here, after] = [i - 1, i, i + 1].map((n) => ways.at[steps[n]?.node ?? -1]);
        if (!here) return [0, 0];
        const along = (after ?? here)
            .clone()
            .sub(before ?? here)
            .normalize();
        const width = Math.min(steps[i]?.link?.width ?? 1, steps[i + 1]?.link?.width ?? 1);
        const out = aside * share * width;
        return [here.x - along.y * out, here.y + along.x * out];
    };
    let [at, from] = [0, spotOf(0, 1)];
    while (legs.length < STOPS - 1 && at < steps.length - 1) {
        let far = at + 1;
        const start = new Vector2(...from);
        const under = steps[far]?.link?.under;
        while (
            far < steps.length - 1 &&
            steps[far + 1]?.link?.under === under &&
            keepsToPath(ways, steps, at, far + 1) &&
            start.distanceTo(new Vector2(...spotOf(far + 1, 1))) < LONGEST_LEG
        )
            far++;
        const leg = [far, at + 1]
            .flatMap((end) => [1, 0.4, 0].map((share) => ({ end, to: spotOf(end, share) })))
            .find(({ to }) => clear(from, to, under));
        if (!leg) break;
        const { end, to } = leg;
        if (Math.hypot(to[0] - from[0], to[1] - from[1]) > 0.01)
            legs.push({ from, to, ...(under && { under }) });
        else if (legs.length) {
            at = end;
            continue;
        }
        [at, from] = [end, to];
    }
    return legs;
}

// Keeps every share of the trips spread over the whole park, however few guests are drawn.
function shuffled(count: number, random: Random): readonly number[] {
    return Array.from({ length: count }, (_, i) => ({ i, key: random() }))
        .sort((a, b) => a.key - b.key)
        .map(({ i }) => i);
}

// Trips that together cover each way as often as its pull and length say.
export function createTrips(
    ways: Walkways,
    clear: Clear,
    random: Random,
    count: number,
): readonly Trip[] {
    const starts = ways.links.flatMap((links, node) =>
        links.map((link) => ({ node, link, weight: link.pull * link.length })),
    );
    const open = openWays(ways, clear);
    let total = 0;
    const ends = starts.map(({ weight }) => (total += weight));
    // Setting out at even steps through the whole network leaves no corner empty by chance.
    const start = (trip: number) => {
        const target = ((trip + random()) / count) * total;
        let [low, high] = [0, ends.length - 1];
        while (low < high) {
            const middle = (low + high) >> 1;
            if ((ends[middle] ?? 0) > target) high = middle;
            else low = middle + 1;
        }
        return starts[low];
    };
    const order = shuffled(count, random);
    return order.map((place) => {
        let best: Trip = [];
        for (let tries = 0; tries < MOST_TRIES && tripLength(best) < SHORTEST_TRIP; tries++) {
            const from = start((place + tries * 0.37) % count);
            if (!from) throw new Error('The map has nowhere to walk');
            if (!open(from.node, from.link)) continue;
            const steps = wander(ways, open, from.node, from.link, random);
            const trip = straighten(ways, steps, between(random, -0.5, 0.5), clear);
            if (tripLength(trip) > tripLength(best)) best = trip;
        }
        return best;
    });
}
