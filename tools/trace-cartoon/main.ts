import { writeFile } from 'node:fs/promises';
import { availableParallelism } from 'node:os';
import { parseArgs } from 'node:util';
import { gzipSync } from 'node:zlib';
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads';

import { packReel, type Drawing } from '../../page/scene/mickey/reel';
import { SOURCE } from './film';
import { traceFrame } from './figure';
import { decodeClip } from './frames';
import { REEL } from './hints';
import { tableTop } from './ink';
import { mendAll } from './mend';
import { backgroundPlate, upscale } from './plate';

type Job = Readonly<{ clip: SharedArrayBuffer; plate: SharedArrayBuffer; frames: number[] }>;
type Traced = readonly [frame: number, drawing: Drawing];

function traceShare({ clip, plate, frames }: Job): void {
    const size = SOURCE.width * SOURCE.height;
    const table = tableTop();
    for (const i of frames) {
        const gray = new Uint8Array(clip, i * size, size);
        const traced: Traced = [i, traceFrame(gray, new Float32Array(plate), table, i)];
        parentPort?.postMessage(traced);
    }
}

function shared<T extends Uint8Array | Float32Array>(source: T): SharedArrayBuffer {
    const buffer = new SharedArrayBuffer(source.byteLength);
    new Uint8Array(buffer).set(new Uint8Array(source.buffer, source.byteOffset, source.byteLength));
    return buffer;
}

function runWorker(job: Job, keep: (traced: Traced) => void): Promise<void> {
    return new Promise((resolve, reject) => {
        const worker = new Worker(new URL(import.meta.url), { workerData: job });
        worker.on('message', keep);
        worker.on('error', reject);
        worker.on('exit', (code) =>
            code ? reject(new Error(`A tracing worker stopped with ${code}`)) : resolve(),
        );
    });
}

async function traceAll(clip: Uint8Array): Promise<Map<number, Drawing>> {
    const plate = shared(upscale(backgroundPlate(clip), SOURCE));
    const frames = [...new Set(REEL)];
    const count = Math.max(1, Math.min(8, availableParallelism() - 1));
    const drawings = new Map<number, Drawing>();
    const film = shared(clip);
    await Promise.all(
        Array.from({ length: count }, (_, n) =>
            runWorker(
                { clip: film, plate, frames: frames.filter((_, i) => i % count === n) },
                ([frame, drawing]) => drawings.set(frame, drawing),
            ),
        ),
    );
    return drawings;
}

async function main(): Promise<void> {
    const { values, positionals } = parseArgs({
        allowPositionals: true,
        options: { out: { type: 'string', default: 'page/scene/mickey/dance.bin' } },
    });
    const [film] = positionals;
    if (!film) throw new Error('Usage: npm run trace -- path/to/film.mp4 [--out dance.bin]');
    const drawings = await traceAll(await decodeClip(film));
    const reel = REEL.map((frame) => {
        const drawing = drawings.get(frame);
        if (!drawing) throw new Error(`Frame ${frame} was not traced`);
        return drawing;
    });
    const packed = packReel(mendAll(reel));
    await writeFile(values.out, packed);
    const zipped = gzipSync(packed).length;
    process.stdout.write(
        `${values.out}: ${reel.length} drawings, ${packed.length} bytes, ${zipped} gzipped\n`,
    );
}

if (isMainThread) await main();
else traceShare(workerData as Job);
