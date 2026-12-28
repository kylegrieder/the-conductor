import { createPainter, type Painter } from './painter';
import { unpackPark } from './packed-park';
import packed from './park.json';

const PIXELS_WIDE = 160;
// A slow, slightly jerky picture suits the size, and spares the battery of whoever is reading.
const FRAME_MS = 1000 / 20;
const REPAINT_MS = 60_000;

function fit(canvas: HTMLCanvasElement): void {
    const { clientWidth, clientHeight } = canvas;
    if (!clientWidth || !clientHeight) return;
    canvas.width = PIXELS_WIDE;
    canvas.height = Math.max(1, Math.round((PIXELS_WIDE * clientHeight) / clientWidth));
}

function run(canvas: HTMLCanvasElement, painter: Painter): void {
    const calm = matchMedia('(prefers-reduced-motion: reduce)');
    let seen = true;
    let frame = 0;
    let last = 0;
    let seconds = 0;

    function draw(at: number): void {
        frame = 0;
        // A pause while out of sight must not make everything jump ahead afterwards.
        const passed = Math.min(at - last, FRAME_MS * 2);
        if (passed >= FRAME_MS - 4) {
            last = at;
            if (!calm.matches) seconds += passed / 1000;
            painter.paint(Date.now(), seconds);
        }
        next();
    }
    function next(): void {
        if (seen && !calm.matches && !frame) frame = requestAnimationFrame(draw);
    }
    function repaint(): void {
        fit(canvas);
        painter.paint(Date.now(), seconds);
        next();
    }

    new IntersectionObserver((entries) => {
        seen = entries.at(-1)?.isIntersecting ?? true;
        next();
    }).observe(canvas);
    new ResizeObserver(repaint).observe(canvas);
    calm.addEventListener('change', repaint);
    // Without motion the light would otherwise stay as it was when the page opened.
    setInterval(() => calm.matches && repaint(), REPAINT_MS);
}

const canvas = document.querySelector<HTMLCanvasElement>('#mini');
if (canvas) {
    // The still picture underneath shows through whenever this one cannot be drawn.
    canvas.addEventListener('webglcontextlost', () => canvas.remove());
    const painter = createPainter(canvas, unpackPark(packed));
    if (painter) {
        canvas.hidden = false;
        run(canvas, painter);
    }
}
