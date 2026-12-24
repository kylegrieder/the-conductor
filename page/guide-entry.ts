import type { Entry } from './guide-conversation';

const SOURCE = 'https://themeparks.wiki';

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
    const line = element('p', 'ask-source');
    const link = element('a', '', 'Powered by ThemeParks.wiki');
    link.href = SOURCE;
    line.append(link);
    return line;
}

// The log is not live, so a finished answer is read out once through `said`.
export function addEntry(log: HTMLElement, said: HTMLElement, question: string): Entry {
    const node = element('div', 'ask-entry');
    const steps = element('details', 'ask-steps');
    const summary = element('summary', '');
    const list = element('ol', '');
    steps.append(summary, list);
    const answer = element('p', 'ask-answer');
    steps.hidden = true;
    node.ariaBusy = 'true';
    node.append(element('p', 'ask-question', question), steps, answer);
    log.append(node);
    said.textContent = '';
    const follow = () => log.scrollTo({ top: log.scrollHeight });
    follow();
    const finish = (note?: string) => {
        if (note) node.append(element('p', 'ask-note', note));
        if (!steps.hidden) {
            summary.textContent = `Steps taken (${list.childElementCount})`;
            node.append(attribution());
        }
        node.ariaBusy = 'false';
        said.textContent = [answer.textContent, note].filter(Boolean).join(' ');
        follow();
    };
    return {
        finish,
        step(detail) {
            steps.hidden = false;
            // The newest step stands in for the answer until the words arrive.
            summary.textContent = detail;
            list.append(element('li', '', detail));
            follow();
        },
        text(delta) {
            answer.textContent += delta;
            follow();
        },
        plain(words) {
            node.append(element('p', 'ask-label', 'Answered without Claude'));
            answer.textContent = words;
            node.append(answer, attribution());
            finish();
        },
    };
}
