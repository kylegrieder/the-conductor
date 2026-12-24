interface Frames {
    request(next: (at: number) => void): number;
    cancel(id: number): void;
}

const BROWSER: Frames = {
    request: (next) => requestAnimationFrame(next),
    cancel: (id) => cancelAnimationFrame(id),
};

export interface Loop {
    run(visible: boolean): void;
    stop(): void;
}

export function createLoop(
    draw: (at: number) => void,
    onError: () => void,
    frames: Frames = BROWSER,
): Loop {
    let next = 0;
    const stop = () => frames.cancel(next);
    function frame(at: number): void {
        next = frames.request(frame);
        try {
            draw(at);
        } catch (error) {
            stop();
            onError();
            throw new Error('The 3D park stopped', { cause: error });
        }
    }
    return {
        stop,
        run(visible) {
            stop();
            if (visible) next = frames.request(frame);
        },
    };
}
