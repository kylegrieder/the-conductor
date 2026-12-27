import stageUrl from '../../../studies/willie/stage.svg?url';
import type { Mickey } from '../mickey';
import { SHEET } from '../mickey/drawing';
import { createPlayback } from './playback';

const CEL_URLS = import.meta.glob<string>('../../../studies/willie/cels/*.svg', {
    query: '?url',
    import: 'default',
    eager: true,
});
const SHARPEST = 2;

async function picture(url: string): Promise<HTMLImageElement> {
    const image = new Image();
    image.src = url;
    await image.decode();
    return image;
}

// Resolves once every drawing is decoded, so none can arrive late over a newer action.
export async function loadWillie(spot: HTMLElement): Promise<Mickey> {
    const urls = Object.entries(CEL_URLS).sort(([a], [b]) => a.localeCompare(b));
    const [stage, ...cels] = await Promise.all([
        picture(stageUrl),
        ...urls.map(([, url]) => picture(url)),
    ]);
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('This browser cannot draw Mickey');
    const playback = createPlayback();
    let shown = 0;

    return {
        resize(width, height) {
            const ratio = Math.min(window.devicePixelRatio || 1, SHARPEST);
            const [wide, high] = [Math.round(width * ratio), Math.round(height * ratio)];
            if (canvas.width === wide && canvas.height === high) return;
            [canvas.width, canvas.height] = [wide, high];
            shown = 0;
        },
        move(step, direction, filmed) {
            if (!canvas.isConnected) spot.replaceChildren(canvas);
            canvas.classList.toggle('filmed', filmed);
            const cel = playback.move(step, direction);
            const drawing = cels[cel - 1];
            if (cel === shown || !drawing) return;
            shown = cel;
            const scale = Math.min(canvas.width / SHEET.width, canvas.height / SHEET.height);
            const [wide, high] = [SHEET.width * scale, SHEET.height * scale];
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            ctx.drawImage(stage, 0, canvas.height - high, wide, high);
            ctx.drawImage(drawing, 0, canvas.height - high, wide, high);
        },
        dispose() {
            canvas.remove();
        },
    };
}
