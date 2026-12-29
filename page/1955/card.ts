import { dateText, FACTS, type Fact } from './facts';
import { priceText, ticketText } from './tickets';

const row = (label: string, text: string): readonly HTMLElement[] => {
    const [term, detail] = [document.createElement('dt'), document.createElement('dd')];
    term.textContent = label;
    detail.textContent = text;
    return [term, detail];
};

function rowsOf({ id, opened, closed, now }: Fact): readonly HTMLElement[] {
    const [ticket, price] = [ticketText(id), priceText(id)];
    return [
        ...row('Opened', dateText(opened)),
        ...(ticket ? row('Ticket', ticket) : []),
        ...(price ? row('Price', price) : []),
        ...(closed === 'still here' ? [] : row('Closed', dateText(closed))),
        ...row(closed === 'still here' ? 'Still here' : 'There now', now),
    ];
}

const wordsOf = ({ was }: Fact) => {
    const text = document.createElement('p');
    text.textContent = was;
    return text;
};

function rowList(fact: Fact): HTMLElement {
    const list = document.createElement('dl');
    list.className = 'fact-rows';
    list.append(...rowsOf(fact));
    return list;
}

export function fillCard(card: HTMLElement, id: string): void {
    const fact = FACTS.find((each) => each.id === id);
    const title = card.querySelector('h2');
    const body = card.querySelector('div:last-child');
    if (!fact || !title || !body) return;
    title.textContent = fact.name;
    body.replaceChildren(wordsOf(fact), rowList(fact));
    card.hidden = false;
    card.scrollTop = 0;
    title.focus({ preventScroll: true });
}

// Everything on the map as plain text, for screen readers and browsers without 3D.
export function fillList(host: HTMLElement): void {
    const heading = document.createElement('h2');
    heading.textContent = 'What you could see and ride';
    const entries = FACTS.map((fact) => {
        const entry = document.createElement('section');
        const name = document.createElement('h3');
        name.textContent = fact.name;
        entry.append(name, wordsOf(fact), rowList(fact));
        return entry;
    });
    host.replaceChildren(heading, ...entries);
}
