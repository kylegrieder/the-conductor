import { CLOSED, DOWN, NOT_OBSERVED, OPEN_NO_WAIT, type ParkSnapshot } from '../shared/contract';
import { clockAt, isWait, laterToday, parkDay, STALE_MS } from '../shared/ride-rows';
import { RIDES } from '../shared/rides';

export type Example = 'ride' | 'quiet' | 'broken' | 'plan';

const NAMES = new Map(RIDES.map(({ id, name }) => [id, name]));
const MINUTE = 60_000;

const list = new Intl.ListFormat('en-GB', { style: 'long', type: 'conjunction' });

const known = <T extends { readonly id: string }>(entries: readonly T[]) =>
    entries.flatMap((entry) => {
        const name = NAMES.get(entry.id);
        return name === undefined ? [] : [{ ...entry, name }];
    });

const lengthOf = (minutes: number): string => {
    if (minutes < 60) return `${minutes} min`;
    const rest = minutes % 60;
    return `${Math.floor(minutes / 60)} hr${rest ? ` ${rest} min` : ''}`;
};

function shortest(snapshot: ParkSnapshot): string {
    const rides = known(snapshot.rides).map(({ name, series }) => ({
        name,
        wait: series.at(-1) ?? NOT_OBSERVED,
    }));
    const open = rides.filter(({ wait }) => isWait(wait));
    if (open.length === 0) {
        const running = rides.some(({ wait }) => wait === OPEN_NO_WAIT);
        return !running && rides.some(({ wait }) => wait === CLOSED)
            ? 'The parks look closed right now, so there are no waits to compare.'
            : 'No ride is posting a wait right now.';
    }
    const best = open
        .sort((a, b) => a.wait - b.wait || a.name.localeCompare(b.name, 'en'))
        .slice(0, 3)
        .map(({ name, wait }) => `${name} (${wait === 0 ? 'walk on' : `${wait} min`})`);
    return `The shortest waits right now: ${list.format(best)}.`;
}

function quietest(snapshot: ParkSnapshot, now: number): string {
    const points = known(snapshot.forecast).flatMap((ride) => laterToday(ride.points, now));
    const [best] = [...Map.groupBy(points, ({ at }) => at)]
        .map(([at, hour]) => ({
            at,
            wait: hour.reduce((total, point) => total + point.wait, 0) / hour.length,
        }))
        .sort((a, b) => a.wait - b.wait || a.at - b.at);
    if (!best) return "There's no forecast for the rest of today, so I can't say when.";
    return (
        `The forecast is quietest around ${clockAt(best.at)}, when waits average about ` +
        `${Math.round(best.wait)} min. That is a forecast, not a promise.`
    );
}

function broken(snapshot: ParkSnapshot, now: number): string {
    const today = parkDay(now);
    const { end, stepMs } = snapshot;
    const days = known(snapshot.rides).map(({ name, series }) => ({
        name,
        samples: series.filter((_, i) => parkDay(end - (series.length - 1 - i) * stepMs) === today),
    }));
    if (days.every(({ samples }) => samples.every((sample) => sample === NOT_OBSERVED))) {
        return "I haven't seen anything from the parks yet today.";
    }
    const down = days
        .map(({ name, samples }) => ({
            name,
            minutes: (samples.filter((sample) => sample === DOWN).length * stepMs) / MINUTE,
        }))
        .filter(({ minutes }) => minutes > 0)
        .sort((a, b) => b.minutes - a.minutes || a.name.localeCompare(b.name, 'en'));
    if (down.length === 0) return 'No ride has gone down so far today.';
    const longest = down.slice(0, 3).map((ride) => `${ride.name} (${lengthOf(ride.minutes)})`);
    const count = down.length === 1 ? '1 ride has' : `${down.length} rides have`;
    const lead = down.length > 3 ? '. Down longest:' : ':';
    return `${count} gone down today${lead} ${list.format(longest)}.`;
}

export function plainAnswer(
    which: Example,
    snapshot: ParkSnapshot | undefined,
    now: number,
): string {
    if (!snapshot) return "I don't have any park data yet, so I can't answer that.";
    if (now - snapshot.updatedAt > STALE_MS) {
        return "My live data is more than two hours old, so I can't answer that fairly right now.";
    }
    if (which === 'plan') return `I need Claude to plan a day. ${shortest(snapshot)}`;
    if (which === 'ride') return shortest(snapshot);
    return which === 'quiet' ? quietest(snapshot, now) : broken(snapshot, now);
}
