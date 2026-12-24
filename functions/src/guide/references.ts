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

export function createReferences(): References {
    const entries = new Map<string, Entry>();

    function filler(): Filler {
        let waiting = '';
        let kept = '';
        let subject = '';

        function take(text: string): string {
            kept += text;
            return text;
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
                out += entry.kept === subject ? entry.figure : entry.shown;
                subject = entry.kept;
                kept += entry.kept;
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

    return {
        add(shown, kept) {
            const id = `w${entries.size + 1}`;
            entries.set(id, { shown, figure: figureOf(shown, kept), kept });
            return `{{${id}}}`;
        },
        filler,
    };
}
