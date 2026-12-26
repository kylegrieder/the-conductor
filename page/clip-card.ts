import type { Clip } from './clips';

const HOVER_MS = 220;
const LEAVING_MS = 350;
const EDGE = 8;

export interface ClipCard {
    enter(clip: Clip, marker: HTMLElement): void;
    leave(): void;
    press(clip: Clip, marker: HTMLElement, byKey: boolean): void;
    hidden(clip: Clip): void;
    close(): void;
    stop(): void;
}

interface Box {
    readonly left: number;
    readonly top: number;
    readonly width: number;
    readonly height: number;
}

// Beside the marker where there is room, and always wholly on the screen.
export function cardPlace(
    marker: Box,
    card: { readonly width: number; readonly height: number },
    screen: { readonly width: number; readonly height: number },
): { readonly x: number; readonly y: number } {
    const within = (value: number, size: number, room: number) =>
        Math.max(EDGE, Math.min(value, room - size - EDGE));
    const above = marker.top - card.height - EDGE;
    const below = marker.top + marker.height + EDGE;
    return {
        x: within(marker.left + marker.width / 2 - card.width / 2, card.width, screen.width),
        y: within(above >= EDGE ? above : below, card.height, screen.height),
    };
}

export function playerUrl({ id, start }: Clip): string {
    const wanted = new URLSearchParams({
        autoplay: '1',
        mute: '1',
        controls: '0',
        playsinline: '1',
        rel: '0',
        start: String(start),
    });
    return `https://www.youtube-nocookie.com/embed/${id}?${wanted}`;
}

function find<T extends HTMLElement>(id: string): T {
    const found = document.getElementById(id);
    if (!found) throw new Error(`Missing #${id} for the video windows`);
    return found as T;
}

function createPlayer(clip: Clip): HTMLIFrameElement {
    const frame = document.createElement('iframe');
    frame.src = playerUrl(clip);
    frame.title = `Video of ${clip.area}`;
    frame.allow = 'autoplay';
    // YouTube refuses to play for a page that won't say which site it is.
    frame.referrerPolicy = 'strict-origin-when-cross-origin';
    return frame;
}

// Closes the open clip on Escape, or on a press anywhere but the clip and its window.
function listenForDismissal(
    isOpen: () => boolean,
    holds: (target: Node) => boolean,
    close: () => void,
    signal: AbortSignal,
): void {
    document.addEventListener(
        'pointerdown',
        ({ target }) => {
            if (isOpen() && target instanceof Node && !holds(target)) close();
        },
        { signal, capture: true },
    );
    document.addEventListener(
        'keydown',
        (event) => {
            if (event.key !== 'Escape' || !isOpen()) return;
            // One press closes one thing, so a panel behind the video stays open.
            event.stopPropagation();
            close();
        },
        { signal, capture: true },
    );
}

function fillCard(card: HTMLElement, clip: Clip, marker: HTMLElement): void {
    const link = find<HTMLAnchorElement>('clip-link');
    find('clip-title').textContent = clip.area;
    link.textContent = `${clip.channel} on YouTube`;
    link.href = `https://www.youtube.com/watch?v=${clip.id}&t=${clip.start}s`;
    find('clip-screen').replaceChildren(createPlayer(clip));
    card.hidden = false;
    const { x, y } = cardPlace(marker.getBoundingClientRect(), card.getBoundingClientRect(), {
        width: window.innerWidth,
        height: window.innerHeight,
    });
    card.style.transform = `translate(${x}px, ${y}px)`;
}

// Shows one clip at a time, and asks nothing of YouTube until a visitor points at a window.
export function createClipCard(calm: boolean): ClipCard {
    const card = find('clip');
    const screen = find('clip-screen');
    const closer = find('clip-close');
    const listeners = new AbortController();
    const { signal } = listeners;
    let open: { readonly clip: Clip; readonly marker: HTMLElement } | undefined;
    // A window that was pressed stays open when the pointer leaves it.
    let pinned = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    function close(): void {
        clearTimeout(timer);
        if (!open) return;
        const { marker } = open;
        const held = card.contains(document.activeElement);
        open = undefined;
        pinned = false;
        marker.ariaExpanded = 'false';
        screen.replaceChildren();
        card.hidden = true;
        if (held) marker.focus({ preventScroll: true });
    }

    function show(clip: Clip, marker: HTMLElement): void {
        clearTimeout(timer);
        if (open?.clip === clip) return;
        close();
        open = { clip, marker };
        marker.ariaExpanded = 'true';
        fillCard(card, clip, marker);
    }

    function leave(): void {
        clearTimeout(timer);
        if (!pinned) timer = setTimeout(close, LEAVING_MS);
    }

    card.addEventListener('pointerenter', () => clearTimeout(timer), { signal });
    card.addEventListener('pointerleave', leave, { signal });
    closer.addEventListener('click', close, { signal });
    const holds = (target: Node) => card.contains(target) || !!open?.marker.contains(target);
    listenForDismissal(() => open !== undefined, holds, close, signal);
    return {
        enter(clip, marker) {
            clearTimeout(timer);
            // Visitors who asked for less motion get a video only by pressing its window.
            if (!pinned && !calm) timer = setTimeout(() => show(clip, marker), HOVER_MS);
        },
        leave,
        press(clip, marker, byKey) {
            if (open?.clip === clip && pinned) return close();
            show(clip, marker);
            pinned = true;
            // The card is far down the page, so the keyboard is taken to it.
            if (byKey) closer.focus({ preventScroll: true });
        },
        hidden(clip) {
            if (open?.clip === clip) close();
        },
        close,
        stop() {
            close();
            listeners.abort();
        },
    };
}
