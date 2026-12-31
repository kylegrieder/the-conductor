import type { GuideStatus } from '../shared/guide';
import { loadStatus } from './guide-status';

export interface GuideDoor {
    readonly status: Promise<GuideStatus>;
    stop(): void;
}

// Offers Ask Mickey only while the server says that it is open.
export function openGuideDoor(): GuideDoor {
    const opener = document.querySelector<HTMLElement>('#controls [data-press=ask]');
    const card = document.querySelector<HTMLElement>('#card-ask');
    if (!opener || !card) throw new Error('Missing the ways to ask Mickey');
    let stopped = false;
    const status = loadStatus();
    void status.then(({ open }) => {
        if (stopped) return;
        card.hidden = !open;
        opener.hidden = !open;
    });
    return {
        status,
        stop() {
            stopped = true;
            opener.hidden = true;
        },
    };
}
