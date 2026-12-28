import type { GuidePlan } from '../shared/guide';
import { clockAt } from '../shared/ride-rows';
import { RIDES } from '../shared/rides';
import type { Entry } from './guide-conversation';
import { createReveal } from './reveal';

const SOURCES = [
    ['Parky', 'https://parkypass.com/'],
    ['ThemeParks.wiki', 'https://themeparks.wiki'],
] as const;

function element<K extends keyof HTMLElementTagNameMap>(
    tag: K,
    className: string,
    text = '',
): HTMLElementTagNameMap[K] {
    const node = document.createElement(tag);
    node.className = className;
    node.textContent = text;
    return node;
}

function attribution(): HTMLElement {
    const line = element('p', 'ask-source', 'Data from ');
    SOURCES.forEach(([name, href], i) => {
        const link = element('a', '', name);
        link.href = href;
        line.append(i ? ' and ' : '', link);
    });
    return line;
}

function thinkingLine(): HTMLElement {
    const line = element('p', 'ask-thinking', 'Thinking');
    const dots = element('span', 'ask-dots');
    dots.ariaHidden = 'true';
    dots.append(element('i', ''), element('i', ''), element('i', ''));
    line.append(dots);
    return line;
}

function stepList() {
    const node = element('details', 'ask-steps');
    const summary = element('summary', '');
    const list = element('ol', '');
    node.append(summary, list);
    node.hidden = true;
    return {
        node,
        add(detail: string) {
            node.hidden = false;
            // The newest step stands in for the answer until the words arrive.
            summary.textContent = detail;
            list.append(element('li', '', detail));
        },
        close() {
            summary.textContent = `Steps taken (${list.childElementCount})`;
        },
    };
}

const rideName = (ride: string) => RIDES.find(({ id }) => id === ride)?.name ?? '';

function planList({ day, stops, end, left }: GuidePlan): HTMLElement {
    const node = element('div', 'ask-plan');
    const list = element('ol', '');
    list.append(
        ...stops.map(({ ride, at, wait, trouble }) => {
            const item = element('li', '');
            item.append(
                element('b', '', clockAt(at)),
                ' ',
                element('span', '', `${rideName(ride)}${trouble ? ` (${trouble} right now)` : ''}`),
                ' ',
                element('i', '', `about ${wait} min`),
            );
            return item;
        }),
    );
    const missing = left.map(rideName).join(', ');
    node.append(
        element('h3', '', `Your plan for ${day}`),
        list,
        ...(missing
            ? [element('p', '', `Left out, with no forecast or no time: ${missing}.`)]
            : []),
        element(
            'p',
            '',
            `Done around ${clockAt(end)}. These are forecast waits with time to walk and ride, so check again as you go.`,
        ),
    );
    return node;
}

export interface LogParts {
    readonly log: HTMLElement;
    // The log is not live, so a finished answer is read out once through this.
    readonly said: HTMLElement;
    readonly calm: boolean;
}

// Keeps the newest words in view, until the visitor scrolls up to read something else.
function createFollower(log: HTMLElement, calm: boolean) {
    let height = 0;
    let top = 0;
    let following = true;
    log.addEventListener('scroll', () => {
        const atEnd = log.scrollHeight - log.clientHeight - log.scrollTop < 24;
        if (atEnd) following = true;
        else if (log.scrollTop < top) following = false;
        top = log.scrollTop;
    });
    const follow = () => {
        if (!following || log.scrollHeight === height) return;
        height = log.scrollHeight;
        log.scrollTo({ top: height, behavior: calm ? 'auto' : 'smooth' });
    };
    return {
        follow,
        restart() {
            following = true;
            follow();
        },
    };
}

export function createLog({ log, said, calm }: LogParts): (question: string) => Entry {
    const { follow, restart } = createFollower(log, calm);
    let hurryLast = () => {};

    return (question) => {
        // An older answer still being written would push this question out of sight.
        hurryLast();
        const node = element('div', 'ask-entry');
        const steps = stepList();
        const answer = element('p', 'ask-answer');
        const thinking = thinkingLine();
        node.ariaBusy = 'true';
        node.append(element('p', 'ask-question', question), steps.node, answer, thinking);
        log.append(node);
        said.textContent = 'Claude is thinking.';
        restart();
        const reveal = createReveal((words) => {
            thinking.hidden = true;
            answer.append(element('span', 'ask-word', words));
            follow();
        }, calm);
        hurryLast = reveal.flush;
        const close = (note?: string) => {
            thinking.remove();
            if (note) node.append(element('p', 'ask-note', note));
            if (!steps.node.hidden) {
                steps.close();
                node.append(attribution());
            }
            node.ariaBusy = 'false';
            if (node === log.lastElementChild) {
                said.textContent = [
                    answer.textContent,
                    node.querySelector('.ask-plan')?.textContent,
                    note,
                ]
                    .filter(Boolean)
                    .join(' ');
            }
            follow();
        };
        return {
            finish(note) {
                if (note) reveal.flush();
                void reveal.finish().then(() => close(note));
            },
            step(detail) {
                steps.add(detail);
                reveal.rest(() => {
                    thinking.hidden = false;
                    follow();
                });
            },
            text: (delta) => reveal.push(delta),
            plan(found) {
                // A second plan in one answer is a better one.
                node.querySelector('.ask-plan')?.remove();
                answer.after(planList(found));
                follow();
            },
            plain(words) {
                node.insertBefore(element('p', 'ask-label', 'Answered without Claude'), answer);
                answer.textContent = words;
                node.append(attribution());
                close();
            },
        };
    };
}
