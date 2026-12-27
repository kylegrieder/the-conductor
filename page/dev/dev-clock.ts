const wall = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Los_Angeles',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
});

export function wallClock(ms: number): { readonly date: string; readonly minutes: number } {
    const parts = wall.formatToParts(ms);
    const part = (type: string) => parts.find((entry) => entry.type === type)?.value ?? '00';
    const date = `${part('year')}-${part('month')}-${part('day')}`;
    return { date, minutes: Number(part('hour')) * 60 + Number(part('minute')) };
}

const asUtc = (date: string, minutes: number) => Date.parse(`${date}T00:00:00Z`) + minutes * 60_000;

export function momentAt(date: string, minutes: number): number {
    const wanted = asUtc(date, minutes);
    const offset = (ms: number) => {
        const shown = wallClock(ms);
        return asUtc(shown.date, shown.minutes) - ms;
    };
    // Twice, because the first guess can fall on the other side of a clock change.
    return wanted - offset(wanted - offset(wanted));
}

export interface Clock {
    // Undefined while the page keeps its own time.
    read(): number | undefined;
    rate(): number;
    set(ms: number, rate: number): void;
    clear(): void;
}

export function createClock(real: () => number = () => Date.now()): Clock {
    let held: { ms: number; since: number; rate: number } | undefined;
    return {
        read: () => held && held.ms + (real() - held.since) * held.rate,
        rate: () => held?.rate ?? 1,
        set(ms, rate) {
            held = { ms, since: real(), rate };
        },
        clear() {
            held = undefined;
        },
    };
}
