import { dayName } from './crowd-days';
import { hourName, type Outlook, type RideRecordView } from './ride-prospects';

interface Bar {
    readonly value: number;
    readonly words: string;
    readonly isBest?: boolean;
}

function line(tag: string, text: string, className = ''): HTMLElement {
    const node = document.createElement(tag);
    node.textContent = text;
    if (className) node.className = className;
    return node;
}

function bars(all: readonly Bar[], summary: string, ends: readonly [string, string]) {
    const chart = document.createElement('div');
    chart.className = 'bars';
    chart.role = 'img';
    chart.ariaLabel = summary;
    const tallest = Math.max(1, ...all.map(({ value }) => value));
    const caption = line('p', '', 'bar-ends');
    const rest = () => caption.replaceChildren(...ends.map((end) => line('span', end)));
    for (const { value, words, isBest } of all) {
        const bar = document.createElement('i');
        bar.style.setProperty('--tall', `${(value / tallest) * 100}%`);
        bar.classList.toggle('best', isBest === true);
        // A touch counts as well as a mouse, so the words go below instead of in a tooltip.
        bar.addEventListener('pointerenter', () => caption.replaceChildren(line('span', words)));
        chart.append(bar);
    }
    chart.addEventListener('pointerleave', rest);
    rest();
    return [chart, caption];
}

// Painting again would drop whatever the visitor is pointing at.
function isNew(node: HTMLElement, shown: unknown): boolean {
    const text = JSON.stringify(shown) ?? '';
    if (node.dataset.shown === text) return false;
    node.dataset.shown = text;
    node.hidden = shown === undefined;
    return shown !== undefined;
}

const about = (wait: number) => (wait === 0 ? 'no wait' : `about ${wait} min`);

export function paintAhead(node: HTMLElement, outlook: Outlook | undefined): void {
    if (!isNew(node, outlook) || !outlook) return;
    const { day, hours, best, worst, next } = outlook;
    const [first, last] = [hours[0], hours.at(-1)];
    const lead = day === 'today' ? 'Best from now on' : 'Best tomorrow';
    const words = `${lead}: ${hourName(best.hour)}, ${about(best.wait)}.`;
    const busy = `Busiest: ${hourName(worst.hour)}, ${about(worst.wait)}.`;
    node.replaceChildren(
        line('h3', 'Best time to ride'),
        line('p', best.wait === worst.wait ? words : `${words} ${busy}`),
        ...bars(
            hours.map((hour) => ({
                value: hour.wait,
                words: `${hourName(hour.hour)}: ${about(hour.wait)}`,
                isBest: hour === best,
            })),
            `Expected waits by hour ${day}. ${words} ${busy}`,
            [first ? hourName(first.hour) : '', last ? hourName(last.hour) : ''],
        ),
        ...(next ? [line('p', `Best tomorrow: ${hourName(next.hour)}, ${about(next.wait)}.`)] : []),
    );
}

const times = (perDay: number) =>
    perDay >= 1.5
        ? `About ${Math.round(perDay)} times a day`
        : perDay >= 0.75
          ? 'About once a day'
          : '';

export function paintRecord(node: HTMLElement, record: RideRecordView | undefined): void {
    if (!isNew(node, record) || !record) return;
    const { reliability, days } = record;
    const up =
        reliability &&
        `Running ${Math.round(reliability.upPercent)}% of the time over the last 30 days.`;
    const often = reliability && times(reliability.perDay);
    const breaks =
        reliability && reliability.perDay > 0
            ? `${often ? `${often} it stops` : 'It rarely stops'}, for ${Math.round(reliability.minutesEach)} min on average.`
            : '';
    const worst = Math.max(0, ...days.map(({ minutes }) => minutes));
    const [first] = days;
    node.replaceChildren(
        line('h3', 'Reliability'),
        ...(up ? [line('p', `${up} ${breaks}`)] : []),
        ...(first && worst > 0
            ? bars(
                  days.map(({ date, minutes }) => ({
                      value: minutes,
                      words: `${dayName(date)}: ${minutes ? `down ${minutes} min` : 'never down'}`,
                      isBest: minutes === worst,
                  })),
                  `Minutes out of order on each of the last ${days.length} days, ${worst} at most.`,
                  [`Minutes down, last ${days.length} days`, 'Today'],
              )
            : []),
    );
}
