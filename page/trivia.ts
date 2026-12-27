import { RESORT_FACTS } from './resort-facts';
import { RIDE_FACTS } from './ride-facts';

export interface Fact {
    readonly title: string;
    readonly fact: string;
}

export const FACTS: readonly Fact[] = [
    ...RESORT_FACTS,
    ...Object.values(RIDE_FACTS).flatMap(({ fullName, fact }) =>
        fact ? [{ title: fullName, fact }] : [],
    ),
];

const [LEAST_MS, MOST_MS, WORD_MS] = [10_000, 15_000, 330];

// Long enough to notice a fact and read it without hurrying.
export function readingTime({ title, fact }: Fact): number {
    const words = `${title} ${fact}`.split(/\s+/).length;
    return Math.min(Math.max(4000 + words * WORD_MS, LEAST_MS), MOST_MS);
}

// Works through a shuffled pile, so nobody hears a fact twice until they have heard them all.
export function createTeller(random: () => number = Math.random): () => Fact {
    let pile: Fact[] = [];
    let last: Fact | undefined;
    const shuffled = () =>
        FACTS.map((fact) => ({ fact, key: random() }))
            .sort((a, b) => a.key - b.key)
            .map(({ fact }) => fact);
    return () => {
        if (!pile.length) {
            pile = shuffled();
            if (pile.at(-1) === last) pile.reverse();
        }
        const next = pile.pop();
        if (!next) throw new Error('Mickey has no facts to tell');
        last = next;
        return next;
    };
}
