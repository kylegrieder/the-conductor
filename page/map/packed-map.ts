import type { ResortMap } from './types';

type Json = null | boolean | number | string | readonly Json[] | { readonly [key: string]: Json };

// Every character that JSON leaves as it is, the first half to end a number and the rest to go on.
const DIGITS =
    '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz!#$%&()*+-./:;<=>?@[]^_`{|}~';
const HALF = 45;
const [WHOLE, THOUSANDTHS] = ['=', '~'];

function writeNumber(value: number): string {
    // Even for a step forwards and odd for a step back, so that small steps stay short
    let rest = value < 0 ? -value * 2 - 1 : value * 2;
    let text = DIGITS.charAt(rest % HALF);
    while (rest >= HALF) {
        rest = Math.floor(rest / HALF);
        text = DIGITS.charAt(HALF + (rest % HALF)) + text;
    }
    return text;
}

function readNumbers(text: string): readonly number[] {
    const numbers: number[] = [];
    let sum = 0;
    for (const letter of text) {
        const digit = DIGITS.indexOf(letter);
        sum = sum * HALF + (digit % HALF);
        if (digit >= HALF) continue;
        numbers.push(sum % 2 ? -(sum + 1) / 2 : sum / 2);
        sum = 0;
    }
    return numbers;
}

// Neighbouring corners differ by little, so steps between them compress far better than places.
function toText(flat: readonly number[]): string {
    const steps = flat.map((value, i) =>
        Math.round((value - (i < 2 ? 0 : (flat[i - 2] ?? 0))) * 1000),
    );
    const whole = steps.every((step) => step % 100 === 0);
    const unit = whole ? 100 : 1;
    return (whole ? WHOLE : THOUSANDTHS) + steps.map((step) => writeNumber(step / unit)).join('');
}

function fromText(text: string): readonly number[] {
    const unit = text.startsWith(WHOLE) ? 100 : 1;
    const sums = [0, 0];
    return readNumbers(text.slice(1)).map((step, i) => {
        const sum = (sums[i % 2] ?? 0) + step * unit;
        sums[i % 2] = sum;
        return sum / 1000;
    });
}

const isFlat = (value: readonly Json[]): value is readonly number[] =>
    value.length > 0 && value.every((item) => typeof item === 'number');

function mapValues(value: Json, change: (value: Json) => Json | undefined): Json {
    const changed = change(value);
    if (changed !== undefined) return changed;
    if (Array.isArray(value)) return value.map((item: Json) => mapValues(item, change));
    if (value === null || typeof value !== 'object') return value;
    return Object.fromEntries(
        Object.entries(value).map(([key, item]) => [key, mapValues(item, change)]),
    );
}

const isText = (value: Json): value is string =>
    typeof value === 'string' && (value.startsWith(WHOLE) || value.startsWith(THOUSANDTHS));

export const packMap = (map: ResortMap): string =>
    JSON.stringify(
        mapValues(JSON.parse(JSON.stringify(map)) as Json, (value) => {
            if (isText(value)) throw new Error(`The map cannot hold a name like "${value}"`);
            return Array.isArray(value) && isFlat(value) ? toText(value) : undefined;
        }),
    );

export const unpackMap = (packed: unknown): ResortMap =>
    mapValues(packed as Json, (value) =>
        isText(value) ? fromText(value) : undefined,
    ) as unknown as ResortMap;
