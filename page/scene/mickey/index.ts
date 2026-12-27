import { createConductor, type Direction } from './conductor';
import { createPictures, drawMickey, SHEET } from './drawing';
import { unpackReel } from './reel';

export interface Mickey {
    resize(width: number, height: number): void;
    move(step: number, direction: Direction, filmed: boolean): void;
    dispose(): void;
}

const SHARPEST = 2;
// As many drawings a second as the film has.
const REST_SPEED = 24;

async function loadPictures(signal: AbortSignal): Promise<ReturnType<typeof createPictures>> {
    const response = await fetch(new URL('./dance.bin', import.meta.url), { signal });
    if (!response.ok) throw new Error(`Mickey's drawings answered ${response.status}`);
    return createPictures(unpackReel(await response.arrayBuffer()));
}

// He has a sheet of his own over the park, so his ink stays sharp when the park is drawn small.
export function createMickey(spot: HTMLElement, onReady: () => void): Mickey {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('This browser cannot draw Mickey');
    spot.replaceChildren(canvas);
    const conductor = createConductor();
    const loading = new AbortController();
    let pictureAt: ReturnType<typeof createPictures> | undefined;
    let shown: string | undefined;
    loadPictures(loading.signal).then(
        (pictures) => {
            pictureAt = pictures;
            onReady();
        },
        // The park is worth seeing without him.
        (error: unknown) => loading.signal.aborted || console.warn(error),
    );

    return {
        resize(width, height) {
            const ratio = Math.min(window.devicePixelRatio || 1, SHARPEST);
            const [wide, high] = [Math.round(width * ratio), Math.round(height * ratio)];
            if (canvas.width === wide && canvas.height === high) return;
            [canvas.width, canvas.height] = [wide, high];
            shown = undefined;
        },
        move(step, direction, filmed) {
            canvas.classList.toggle('filmed', filmed);
            if (!pictureAt) return;
            const pose = conductor.move(step, direction);
            const resting = pose.rested === undefined ? 0 : Math.floor(pose.rested * REST_SPEED);
            const picture = `${pose.drawing} ${resting}`;
            if (picture === shown) return;
            shown = picture;
            const scale = Math.min(canvas.width / SHEET.width, canvas.height / SHEET.height);
            ctx.setTransform(1, 0, 0, 1, 0, 0);
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            ctx.setTransform(scale, 0, 0, scale, 0, canvas.height - SHEET.height * scale);
            drawMickey(ctx, pictureAt(pose));
        },
        dispose() {
            loading.abort();
            canvas.remove();
        },
    };
}
