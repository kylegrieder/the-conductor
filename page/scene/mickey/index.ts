import { createConductor, type Direction } from './conductor';
import { drawMickey, SHEET } from './drawing';

export interface Mickey {
    resize(width: number, height: number): void;
    move(step: number, direction: Direction, filmed: boolean): void;
    dispose(): void;
}

// Cartoons of the time were drawn "on twos": twelve pictures for each second of film.
const PICTURE_LASTS = 1 / 12;
const SHARPEST = 2;

// He has a sheet of his own over the park, so his ink stays sharp when the park is drawn small.
export function createMickey(spot: HTMLElement): Mickey {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('This browser cannot draw Mickey');
    spot.replaceChildren(canvas);
    const conductor = createConductor();
    // Enough to draw him at once, before the first picture has had its time.
    let waited = PICTURE_LASTS;

    return {
        resize(width, height) {
            const ratio = Math.min(window.devicePixelRatio || 1, SHARPEST);
            const [wide, high] = [Math.round(width * ratio), Math.round(height * ratio)];
            if (canvas.width === wide && canvas.height === high) return;
            [canvas.width, canvas.height] = [wide, high];
            waited = PICTURE_LASTS;
        },
        move(step, direction, filmed) {
            waited += step;
            if (waited < PICTURE_LASTS && !direction.calm) return;
            const pose = conductor.move(Math.min(waited, 0.25), direction);
            waited = 0;
            canvas.classList.toggle('filmed', filmed);
            const scale = Math.min(canvas.width / SHEET.width, canvas.height / SHEET.height);
            ctx.setTransform(1, 0, 0, 1, 0, 0);
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            ctx.setTransform(scale, 0, 0, scale, 0, canvas.height - SHEET.height * scale);
            drawMickey(ctx, pose);
        },
        dispose: () => canvas.remove(),
    };
}
