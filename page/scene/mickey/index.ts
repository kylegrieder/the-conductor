import { drawMickey, SHEET } from './drawing';
import { createPerformer, type Direction } from './performer';
import type { Pose } from './pose';

export interface Mickey {
    resize(width: number, height: number): void;
    move(step: number, direction: Direction, filmed: boolean): void;
    dispose(): void;
}

const SHARPEST = 2;

// He has a sheet of his own over the park, so his ink stays sharp when the park is drawn small.
export function createMickey(spot: HTMLElement): Mickey {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('This browser cannot draw Mickey');
    spot.replaceChildren(canvas);
    const performer = createPerformer();
    let shown: Pose | undefined;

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
            const pose = performer.move(step, direction);
            if (pose === shown) return;
            shown = pose;
            const scale = Math.min(canvas.width / SHEET.width, canvas.height / SHEET.height);
            ctx.setTransform(1, 0, 0, 1, 0, 0);
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            ctx.setTransform(scale, 0, 0, scale, 0, canvas.height - SHEET.height * scale);
            drawMickey(ctx, pose);
        },
        dispose() {
            canvas.remove();
        },
    };
}
