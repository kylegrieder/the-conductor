import { createReadStream, statSync } from 'node:fs';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';

import { chromium, type Page } from 'playwright-core';

import { CLIP, SOURCE } from './film';

const BATCH = 24;

function serveFilm(path: string) {
    const size = statSync(path).size;
    return (request: IncomingMessage, response: ServerResponse): void => {
        if (request.url === '/') {
            response.setHeader('content-type', 'text/html');
            response.end('<video muted></video><canvas></canvas>');
            return;
        }
        const range = /bytes=(\d+)-(\d*)/.exec(request.headers.range ?? 'bytes=0-');
        const start = Number(range?.[1] ?? 0);
        const end = range?.[2] ? Number(range[2]) : size - 1;
        response.writeHead(206, {
            'content-type': 'video/mp4',
            'accept-ranges': 'bytes',
            'content-range': `bytes ${start}-${end}/${size}`,
            'content-length': end - start + 1,
        });
        createReadStream(path, { start, end }).pipe(response);
    };
}

async function openFilm(page: Page): Promise<void> {
    const size = await page.evaluate(async () => {
        const video = document.querySelector('video');
        const canvas = document.querySelector('canvas');
        if (!video || !canvas) throw new Error('The page has no video or canvas');
        await new Promise((resolve, reject) => {
            video.onloadeddata = resolve;
            video.onerror = () => reject(new Error('The film would not load'));
            video.src = '/film';
        });
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        return { width: video.videoWidth, height: video.videoHeight };
    });
    if (size.width !== SOURCE.width || size.height !== SOURCE.height)
        throw new Error(
            `Expected a ${SOURCE.width}x${SOURCE.height} film, not ${size.width}x${size.height}`,
        );
}

// The green channel of each frame, as base64 because that is what crosses from the page quickly.
function readFrames(page: Page, times: number[]): Promise<string> {
    return page.evaluate(async (times) => {
        const video = document.querySelector('video');
        const context = document.querySelector('canvas')?.getContext('2d', {
            willReadFrequently: true,
        });
        if (!video || !context) throw new Error('The page has no video or canvas');
        const { videoWidth: width, videoHeight: height } = video;
        const gray = new Uint8Array(width * height * times.length);
        for (const [n, time] of times.entries()) {
            video.currentTime = time;
            await new Promise((resolve) => (video.onseeked = resolve));
            context.drawImage(video, 0, 0);
            const { data } = context.getImageData(0, 0, width, height);
            for (let j = 0; j < width * height; j++)
                gray[n * width * height + j] = data[j * 4 + 1] ?? 0;
        }
        let text = '';
        for (let j = 0; j < gray.length; j += 32768)
            text += String.fromCharCode(...gray.subarray(j, j + 32768));
        return btoa(text);
    }, times);
}

// Every frame of the clip, one after another, decoded by the installed Chrome.
export async function decodeClip(path: string): Promise<Uint8Array> {
    const server = createServer(serveFilm(path));
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    const browser = await chromium.launch({ channel: 'chrome' });
    try {
        const page = await browser.newPage();
        await page.goto(`http://127.0.0.1:${(server.address() as AddressInfo).port}/`);
        await openFilm(page);
        const parts: Buffer[] = [];
        for (let first = 0; first < CLIP.frames; first += BATCH) {
            const times = Array.from(
                { length: Math.min(BATCH, CLIP.frames - first) },
                (_, n) => CLIP.from + (first + n + 0.5) / CLIP.fps,
            );
            parts.push(Buffer.from(await readFrames(page, times), 'base64'));
        }
        return Buffer.concat(parts);
    } finally {
        await browser.close();
        server.close();
    }
}
