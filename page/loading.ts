const FADE_MS = 500;

// The page itself opens with the loading screen, so that nothing else is ever seen before it.
export function endLoading(at: 'once' | 'gently'): void {
    const screen = document.querySelector<HTMLElement>('#loading');
    if (!screen || screen.hidden) return;
    if (at === 'once') {
        screen.hidden = true;
        return;
    }
    screen.classList.add('done');
    setTimeout(() => (screen.hidden = true), FADE_MS);
}
