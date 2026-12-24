export class UnknownReference extends Error {}

export interface Filler {
    push(delta: string): string;
    end(): string;
    // What was said, with ride names but no figures.
    kept(): string;
}

export interface References {
    add(shown: string, kept: string): string;
    filler(): Filler;
}

const LONGEST = 12;

interface Entry {
    readonly shown: string;
    // The figure alone, for when the answer has just named the ride.
    readonly figure: string;
    readonly kept: string;
}

function figureOf(shown: string, kept: string): string {
    const lead = `${kept} (`;
    return shown.startsWith(lead) ? shown.slice(lead.length, -1) : shown;
}

// Any of these may mean the answer has moved on to another ride, only one of which is lower case.
const MOVED_ON = /[.!?:;\nA-Z]|small world/;

function createFiller(entries: ReadonlyMap<string, Entry>): Filler {
    let waiting = '';
    let kept = '';
    let subject = '';
    let since = '';

    function take(text: string): string {
        kept += text;
        since += text;
        return text;
    }

    function fill({ shown, figure, kept: name }: Entry): string {
        const same = name === subject && !MOVED_ON.test(since);
        kept += name;
        subject = name;
        since = '';
        return same ? figure : shown;
    }

    function push(delta: string): string {
        waiting += delta;
        let out = '';
        for (;;) {
            const start = waiting.indexOf('{{');
            if (start < 0) {
                const half = waiting.endsWith('{') ? 1 : 0;
                out += take(waiting.slice(0, waiting.length - half));
                waiting = half ? '{' : '';
                return out;
            }
            out += take(waiting.slice(0, start));
            waiting = waiting.slice(start);
            const end = waiting.indexOf('}}');
            if (end < 0) {
                if (waiting.length > LONGEST) throw new UnknownReference(waiting);
                return out;
            }
            const entry = entries.get(waiting.slice(2, end).trim());
            if (!entry) throw new UnknownReference(waiting.slice(0, end + 2));
            out += fill(entry);
            waiting = waiting.slice(end + 2);
        }
    }

    return {
        push,
        end() {
            if (waiting.startsWith('{{')) throw new UnknownReference(waiting);
            const rest = take(waiting);
            waiting = '';
            return rest;
        },
        kept: () => kept,
    };
}

export function createReferences(): References {
    const entries = new Map<string, Entry>();
    return {
        add(shown, kept) {
            const id = `w${entries.size + 1}`;
            entries.set(id, { shown, figure: figureOf(shown, kept), kept });
            return `{{${id}}}`;
        },
        filler: () => createFiller(entries),
    };
}
