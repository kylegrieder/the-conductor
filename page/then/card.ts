import { dateText, type Fact } from './facts';

// What a year knows about a place beyond its dates, where it knows it.
type Extras = (fact: Fact) => readonly (readonly [label: string, text: string | undefined])[];

const row = (label: string, text: string): readonly HTMLElement[] => {
    const [term, detail] = [document.createElement('dt'), document.createElement('dd')];
    term.textContent = label;
    detail.textContent = text;
    return [term, detail];
};

function rowsOf(fact: Fact, extras: Extras): readonly HTMLElement[] {
    const { opened, closed, now } = fact;
    return [
        ...row('Opened', dateText(opened)),
        ...extras(fact).flatMap(([label, text]) => (text ? row(label, text) : [])),
        ...(closed === 'still here' ? [] : row('Closed', dateText(closed))),
        ...row(closed === 'still here' ? 'Still here' : 'There now', now),
    ];
}

const wordsOf = ({ was }: Fact) => {
    const text = document.createElement('p');
    text.textContent = was;
    return text;
};

function rowList(fact: Fact, extras: Extras): HTMLElement {
    const list = document.createElement('dl');
    list.className = 'fact-rows';
    list.append(...rowsOf(fact, extras));
    return list;
}

function fillCard(card: HTMLElement, fact: Fact | undefined, extras: Extras): void {
    const title = card.querySelector('h2');
    const body = card.querySelector('div:last-child');
    if (!fact || !title || !body) return;
    title.textContent = fact.name;
    body.replaceChildren(wordsOf(fact), rowList(fact, extras));
    card.hidden = false;
    card.scrollTop = 0;
    title.focus({ preventScroll: true });
}

// Everything on the map as plain text, for screen readers and browsers without 3D.
function fillList(host: HTMLElement, facts: readonly Fact[], extras: Extras): void {
    const heading = document.createElement('h2');
    heading.textContent = 'What you could see and ride';
    const entries = facts.map((fact) => {
        const entry = document.createElement('section');
        const name = document.createElement('h3');
        name.textContent = fact.name;
        entry.append(name, wordsOf(fact), rowList(fact, extras));
        return entry;
    });
    host.replaceChildren(heading, ...entries);
}

export const cardsOf = (facts: readonly Fact[], extras: Extras = () => []) => ({
    fillCard: (card: HTMLElement, id: string) =>
        fillCard(
            card,
            facts.find((each) => each.id === id),
            extras,
        ),
    fillList: (host: HTMLElement) => fillList(host, facts, extras),
});
