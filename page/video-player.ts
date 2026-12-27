export interface Video {
    readonly id: string;
    readonly title: string;
    readonly start?: number;
}

export function playerUrl({ id, start = 0 }: Omit<Video, 'title'>): string {
    const wanted = new URLSearchParams({
        autoplay: '0',
        controls: '1',
        enablejsapi: '1',
        playsinline: '1',
        rel: '0',
        start: String(start),
    });
    return `https://www.youtube-nocookie.com/embed/${id}?${wanted}`;
}

export function createPlayer(video: Video): HTMLIFrameElement {
    const frame = document.createElement('iframe');
    frame.src = playerUrl(video);
    frame.title = video.title;
    frame.allow = 'autoplay; fullscreen; picture-in-picture';
    // YouTube refuses to play for a page that won't say which site it is.
    frame.referrerPolicy = 'strict-origin-when-cross-origin';
    return frame;
}

// Two videos at once would talk over each other.
export function pausePlayers(within: ParentNode): void {
    const pause = JSON.stringify({ event: 'command', func: 'pauseVideo', args: [] });
    for (const frame of within.querySelectorAll('iframe')) {
        frame.contentWindow?.postMessage(pause, 'https://www.youtube-nocookie.com');
    }
}
