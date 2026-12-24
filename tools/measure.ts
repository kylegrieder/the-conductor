import { execFileSync } from 'node:child_process';
import { parseArgs } from 'node:util';

import { chromium, type Browser, type Page } from 'playwright-core';

import { inventedDay } from './invented-day';
import { SITE, startSite } from './local-site';

// Long enough for the park to lower its detail if this chip is going to need that.
const WARM_UP_MS = 4500;
const { values } = parseArgs({
    options: {
        gpu: { type: 'string', default: 'intel' },
        at: { type: 'string', default: '2026-12-23T20:00:00Z' },
        try: { type: 'string', multiple: true, default: [] },
        seconds: { type: 'string', default: '5' },
    },
});
const measuredMs = Number(values.seconds) * 1000;
const queries = values.try.length
    ? values.try
    : ['quality=high', 'quality=medium', 'quality=low', ''];

// Windows names each graphics chip by a pair of numbers, which Chrome needs to choose one.
function adapters(): readonly string[] {
    const command =
        "(Get-Counter '\\GPU Adapter Memory(*)\\Dedicated Usage').CounterSamples.InstanceName";
    const names = execFileSync('powershell', ['-NoProfile', '-Command', command]).toString();
    const pairs = [...names.matchAll(/luid_(0x[0-9a-f]+)_(0x[0-9a-f]+)/gi)];
    return [...new Set(pairs.map(([, high, low]) => `${Number(high)},${Number(low)}`))];
}

function launch(adapter: string): Promise<Browser> {
    return chromium.launch({
        channel: 'chrome',
        args: [
            '--enable-gpu',
            '--ignore-gpu-blocklist',
            '--use-angle=d3d11',
            `--use-adapter-luid=${adapter}`,
            '--disable-gpu-vsync',
            '--disable-frame-rate-limit',
        ],
    });
}

function chipName(page: Page): Promise<string> {
    return page.evaluate(() => {
        const gl = document.createElement('canvas').getContext('webgl2');
        const info = gl?.getExtension('WEBGL_debug_renderer_info');
        return gl && info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : 'none';
    });
}

// Stops rather than measure the wrong chip, which would make a slow park look fast.
async function findAdapter(chip: string): Promise<string> {
    for (const adapter of adapters()) {
        const browser = await launch(adapter);
        const name = await chipName(await browser.newPage()).finally(() => browser.close());
        if (!name.toLowerCase().includes(chip.toLowerCase())) continue;
        process.stdout.write(`${name}\n`);
        return adapter;
    }
    throw new Error(`No graphics chip here is called "${chip}"`);
}

async function openPark(browser: Browser, query: string): Promise<Page> {
    const context = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
    const page = await context.newPage();
    const ahead = Date.parse(values.at) - Date.now();
    await page.addInitScript((shift) => {
        const now = Date.now;
        Date.now = () => now() + shift;
    }, ahead);
    await page.route('**/api/park', (route) =>
        route.fulfill({ json: inventedDay(Date.now() + ahead) }),
    );
    await page.addInitScript(() => localStorage.setItem('conductor:intro-seen', 'yes'));
    await page.goto(`${SITE}/?view=park&${query}`);
    await page.waitForSelector('canvas[data-quality]', { state: 'attached' });
    return page;
}

// Uses the chip's own timer, because the browser can ask for frames faster than the chip draws them.
function timeFrames(page: Page, ms: number) {
    return page.evaluate(
        async ([duration, warmUp]) => {
            const gl = document.querySelector('canvas')?.getContext('webgl2');
            const timer = gl?.getExtension('EXT_disjoint_timer_query_webgl2');
            if (!gl || !timer) throw new Error('This browser cannot time the graphics chip');
            const info = gl.getExtension('WEBGL_debug_renderer_info');
            const chip = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : 'unknown';
            const level = () => document.querySelector('canvas')?.dataset.quality ?? '';
            let [frames, calls, triangles] = [0, 0, 0];
            const frame = () => new Promise(requestAnimationFrame).then(() => frames++);
            const { drawArrays, drawElements, drawArraysInstanced, drawElementsInstanced } = gl;
            const count = (mode: number, corners: number, copies: number) => {
                calls++;
                if (mode === gl.TRIANGLES) triangles += (corners / 3) * copies;
            };
            gl.drawArrays = (...a) => (count(a[0], a[2], 1), drawArrays.apply(gl, a));
            gl.drawElements = (...a) => (count(a[0], a[1], 1), drawElements.apply(gl, a));
            gl.drawArraysInstanced = (...a) => (
                count(a[0], a[2], a[3]),
                drawArraysInstanced.apply(gl, a)
            );
            gl.drawElementsInstanced = (...a) => (
                count(a[0], a[1], a[4]),
                drawElementsInstanced.apply(gl, a)
            );
            const queries: WebGLQuery[] = [];
            // Waits for the chip, or frames pile up unfinished until the page crashes.
            const pixel = new Uint8Array(4);
            const settle = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
            let [before, warm] = [level(), performance.now() + warmUp];
            while (performance.now() < warm) {
                await frame();
                settle();
                if (level() !== before) [before, warm] = [level(), performance.now() + warmUp];
            }
            [frames, calls, triangles] = [0, 0, 0];
            const start = performance.now();
            while (performance.now() - start < duration) {
                const query = gl.createQuery();
                gl.beginQuery(timer.TIME_ELAPSED_EXT, query);
                await frame();
                gl.endQuery(timer.TIME_ELAPSED_EXT);
                queries.push(query);
                settle();
            }
            const last = queries.at(-1);
            const lateBy = performance.now() + 5000;
            while (last && !gl.getQueryParameter(last, gl.QUERY_RESULT_AVAILABLE)) {
                if (performance.now() > lateBy)
                    throw new Error('The chip never reported its times');
                await frame();
            }
            const times = queries.map(
                (q) => Number(gl.getQueryParameter(q, gl.QUERY_RESULT)) / 1e6,
            );
            const median = times.sort((a, b) => a - b)[times.length >> 1] ?? NaN;
            if (level() !== before) throw new Error('The level changed while it was being timed');
            if (gl.getParameter(timer.GPU_DISJOINT_EXT)) throw new Error('The chip changed speed');
            return {
                chip,
                level: before,
                median,
                samples: times.length,
                calls: calls / frames,
                triangles: triangles / frames,
            };
        },
        [ms, WARM_UP_MS] as const,
    );
}

const server = await startSite();
try {
    const adapter = await findAdapter(values.gpu);
    for (const query of queries) {
        const browser = await launch(adapter);
        try {
            const page = await openPark(browser, query);
            const { chip, level, median, samples, calls, triangles } = await timeFrames(
                page,
                measuredMs,
            );
            if (!chip.toLowerCase().includes(values.gpu.toLowerCase())) {
                throw new Error(`The park was drawn by ${chip}`);
            }
            const drawn = `${calls.toFixed(0)} draws, ${(triangles / 1000).toFixed(0)}k triangles`;
            const line = `${median.toFixed(1)} ms  ${drawn}, ${samples} frames`;
            process.stdout.write(`${line}  ${level}${query ? '' : ' (automatic)'}\n`);
        } finally {
            await browser.close();
        }
    }
} finally {
    server.kill();
}
