import type { Reliability } from '../shared/ride-data';
import { dayName, shortDay } from './crowd-days';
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

function bars(all: readonly Bar[], ends: readonly [string, string]) {
    const chart = document.createElement('div');
    chart.className = 'bars';
    // The bars are said below in words, for those who cannot see or point at them.
    chart.ariaHidden = 'true';
    const tallest = Math.max(1, ...all.map(({ value }) => value));
    const caption = line('p', '', 'bar-ends');
    caption.ariaHidden = 'true';
    const rest = () => caption.replaceChildren(...ends.map((end) => line('span', end)));
    for (const { value, isBest } of all) {
        const bar = document.createElement('i');
        bar.style.setProperty('--tall', `${(value / tallest) * 100}%`);
        bar.classList.toggle('best', isBest === true);
        chart.append(bar);
    }
    // Worked out from the place, because a finger belongs to the bar where it first landed.
    const point = ({ clientX }: PointerEvent) => {
        const { left, width } = chart.getBoundingClientRect();
        const i = Math.floor(((clientX - left) / width) * all.length);
        const picked = Math.min(all.length - 1, Math.max(0, i));
        [...chart.children].forEach((bar, n) => bar.classList.toggle('picked', n === picked));
        caption.replaceChildren(line('span', all[picked]?.words ?? ''));
    };
    chart.addEventListener('pointerdown', point);
    chart.addEventListener('pointermove', point);
    // What a finger chose stays after it lifts.
    chart.addEventListener('pointerleave', ({ pointerType }) => {
        if (pointerType !== 'mouse') return;
        chart.querySelector('.picked')?.classList.remove('picked');
        rest();
    });
    rest();
    return [chart, caption, line('p', all.map(({ words }) => words).join('. '), 'spoken')];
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
            [first ? hourName(first.hour) : '', last ? hourName(last.hour) : ''],
        ),
        ...(next ? [line('p', `Best tomorrow: ${hourName(next.hour)}, ${about(next.wait)}.`)] : []),
    );
}

const MONTH = 30;

export function howOften(perDay: number): string {
    if (perDay >= 1.5) return `About ${Math.round(perDay)} times a day`;
    if (perDay >= 0.75) return 'About once a day';
    if (perDay >= 0.4) return 'About every other day';
    if (perDay >= 0.1) return `About every ${Math.round(1 / perDay)} days`;
    const count = Math.max(1, Math.round(perDay * MONTH));
    return count === 1 ? 'Once in that time' : `${count} times in that time`;
}

export function reliabilityWords({ upPercent, perDay, minutesEach }: Reliability): string {
    const up = `Running ${Math.round(upPercent)}% of the time over the last ${MONTH} days.`;
    if (perDay === 0) return `${up} It never broke down.`;
    return `${up} ${howOften(perDay)} it stopped, for ${Math.round(minutesEach)} min on average.`;
}

export function paintRecord(node: HTMLElement, record: RideRecordView | undefined): void {
    if (!isNew(node, record) || !record) return;
    const { reliability, days } = record;
    const worst = Math.max(0, ...days.map(({ minutes }) => minutes));
    const [first, last] = [days[0], days.at(-1)];
    node.replaceChildren(
        line('h3', 'Reliability'),
        ...(reliability ? [line('p', reliabilityWords(reliability))] : []),
        ...(first && last && worst > 0
            ? [
                  line('p', 'Minutes down each day, from 8 am to midnight:'),
                  ...bars(
                      days.map(({ date, minutes }) => ({
                          value: minutes,
                          words: `${dayName(date)}: ${minutes ? `down ${minutes} min` : 'no breakdowns recorded'}`,
                          isBest: minutes === worst,
                      })),
                      [shortDay(first.date), shortDay(last.date)],
                  ),
              ]
            : []),
    );
}
