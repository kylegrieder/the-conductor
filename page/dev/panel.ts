// Plain inputs, because the page's security policy refuses the styles that ready-made panels add.
export function element<K extends keyof HTMLElementTagNameMap>(
    tag: K,
    parent: HTMLElement,
    text = '',
): HTMLElementTagNameMap[K] {
    const node = document.createElement(tag);
    node.textContent = text;
    parent.append(node);
    return node;
}

export function button(parent: HTMLElement, text: string, press: () => void): HTMLButtonElement {
    const node = element('button', parent, text);
    node.type = 'button';
    node.addEventListener('click', press);
    return node;
}

export function labelled(parent: HTMLElement, text: string): HTMLLabelElement {
    const label = element('label', parent);
    element('span', label, text);
    return label;
}

export type Choice = readonly [value: string, text: string];

export function createControls() {
    const syncs: (() => void)[] = [];
    const running: (() => void)[] = [];
    return {
        sync: () => [...syncs, ...running].forEach((sync) => sync()),
        // Only what changes by itself, because rewriting an open list would disturb it.
        tick: () => running.forEach((sync) => sync()),
        live(sync: () => void): void {
            running.push(sync);
        },
        select(
            parent: HTMLElement,
            text: string,
            choices: readonly Choice[],
            get: () => string,
            set: (value: string) => void,
        ): void {
            const select = element('select', labelled(parent, text));
            for (const [value, name] of choices) element('option', select, name).value = value;
            select.addEventListener('change', () => set(select.value));
            syncs.push(() => (select.value = get()));
        },
        check(
            parent: HTMLElement,
            text: string,
            get: () => boolean,
            set: (on: boolean) => void,
        ): void {
            const label = element('label', parent);
            label.className = 'conductor-dev-check';
            const box = element('input', label);
            box.type = 'checkbox';
            element('span', label, text);
            box.addEventListener('change', () => set(box.checked));
            syncs.push(() => (box.checked = get()));
        },
    };
}

export type Controls = ReturnType<typeof createControls>;

export function section(parent: HTMLElement, title: string, open = false): HTMLElement {
    const details = element('details', parent);
    details.open = open;
    element('summary', details, title);
    return element('div', details);
}
