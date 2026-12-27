import { CanvasTexture, LinearFilter, type Texture } from 'three';

import { createConductor, type Direction } from './conductor';
import { drawMickey, SHEET } from './drawing';

export interface Mickey {
    readonly picture: Texture;
    resize(width: number, height: number): void;
    move(step: number, direction: Direction): void;
    dispose(): void;
}

// Cartoons of the time were drawn "on twos": twelve pictures for each second of film.
const PICTURE_LASTS = 1 / 12;

// He is drawn flat on a sheet of his own in front of the park, like a cel over a background.
export function createMickey(): Mickey {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('This browser cannot draw Mickey');
    const conductor = createConductor();
    const picture = new CanvasTexture(canvas);
    picture.minFilter = picture.magFilter = LinearFilter;
    picture.generateMipmaps = false;
    picture.premultiplyAlpha = true;
    // Enough to draw him at once, before the first picture has had its time.
    let waited = PICTURE_LASTS;

    return {
        picture,
        resize(width, height) {
            const [wide, high] = [Math.max(Math.round(width), 1), Math.max(Math.round(height), 1)];
            if (canvas.width === wide && canvas.height === high) return;
            [canvas.width, canvas.height] = [wide, high];
            // A texture keeps the size it was first sent with.
            picture.dispose();
            waited = PICTURE_LASTS;
        },
        move(step, direction) {
            waited += step;
            if (waited < PICTURE_LASTS && !direction.calm) return;
            const pose = conductor.move(Math.min(waited, 0.25), direction);
            waited = 0;
            const scale = Math.min(canvas.width / SHEET.width, canvas.height / SHEET.height);
            ctx.setTransform(1, 0, 0, 1, 0, 0);
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            ctx.setTransform(scale, 0, 0, scale, 0, canvas.height - SHEET.height * scale);
            drawMickey(ctx, pose);
            picture.needsUpdate = true;
        },
        dispose: () => picture.dispose(),
    };
}
