// Builds the viewer, the loop and the proof sheet from the cels and timing.json, using Chrome through Playwright.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { crc32, deflateSync } from 'node:zlib';
import { chromium } from 'playwright-core';

const at = (path) => new URL(path, import.meta.url);
const read = (path) => readFileSync(at(path), 'utf8');
const uri = (svg) => `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
const { fps, holds } = JSON.parse(read('./timing.json'));
const frames = holds.flatMap(([id, count]) => Array(count).fill(id));
assert.equal(frames.length, fps * 2);
const ids = [...new Set(frames)].sort((a, b) => a - b);
assert.equal(ids.length, ids.at(-1));
const art = Object.fromEntries(
    ids.map((id) => [id, uri(read(`./cels/${String(id).padStart(2, '0')}.svg`))]),
);
const stage = uri(read('./stage.svg'));
writeFileSync(
    at('./review.html'),
    read('./review.template').replace('__DATA__', JSON.stringify({ fps, frames, stage, art })),
);

const [WIDE, HIGH] = [480, 528];
const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: WIDE, height: HIGH } });
const picture = (id, width, back) =>
    `<div style="position:relative;width:${width}px;height:${width * 1.1}px;background:${back}"><img src="${stage}" width="${width}" style="position:absolute"><img src="${art[id]}" width="${width}" style="position:absolute"></div>`;
async function shoot(html, width, height) {
    await page.setViewportSize({ width, height });
    await page.setContent(`<body style="margin:0;display:flex;flex-wrap:wrap">${html}`);
    await page.waitForFunction(() =>
        [...document.images].every((i) => i.complete && i.naturalWidth),
    );
    return page.screenshot();
}
const chunk = (type, data) => {
    const body = Buffer.concat([Buffer.from(type, 'latin1'), data]);
    const [size, sum] = [Buffer.alloc(4), Buffer.alloc(4)];
    size.writeUInt32BE(data.length);
    sum.writeUInt32BE(crc32(body));
    return Buffer.concat([size, body, sum]);
};
// Decoding in the page avoids a dependency on an image library.
const pixels = async (png) =>
    Buffer.from(
        await page.evaluate(async (b64) => {
            const image = await createImageBitmap(
                await (await fetch(`data:image/png;base64,${b64}`)).blob(),
            );
            const ctx = new OffscreenCanvas(image.width, image.height).getContext('2d');
            ctx.drawImage(image, 0, 0);
            const { data } = ctx.getImageData(0, 0, image.width, image.height);
            let out = '';
            for (let i = 0; i < data.length; i += 4)
                out += String.fromCharCode(data[i], data[i + 1], data[i + 2]);
            return btoa(out);
        }, png.toString('base64')),
        'base64',
    );
function squeeze(rgb) {
    const rows = Buffer.alloc((WIDE * 3 + 1) * HIGH);
    for (let y = 0; y < HIGH; y++)
        rgb.copy(rows, y * (WIDE * 3 + 1) + 1, y * WIDE * 3, (y + 1) * WIDE * 3);
    return deflateSync(rows, { level: 9 });
}
const drawn = {};
for (const id of ids)
    drawn[id] = squeeze(await pixels(await shoot(picture(id, WIDE, '#7fa9ad'), WIDE, HIGH)));
const header = Buffer.alloc(13);
header.writeUInt32BE(WIDE, 0);
header.writeUInt32BE(HIGH, 4);
header.set([8, 2, 0, 0, 0], 8);
const count = Buffer.alloc(8);
count.writeUInt32BE(holds.length, 0);
let order = 0;
const body = holds.flatMap(([id, hold], i) => {
    const control = Buffer.alloc(26);
    [order++, WIDE, HIGH, 0, 0].forEach((value, k) => control.writeUInt32BE(value, k * 4));
    control.writeUInt16BE(hold, 20);
    control.writeUInt16BE(fps, 22);
    if (i === 0) return [chunk('fcTL', control), chunk('IDAT', drawn[id])];
    const place = Buffer.alloc(4);
    place.writeUInt32BE(order++);
    return [chunk('fcTL', control), chunk('fdAT', Buffer.concat([place, drawn[id]]))];
});
writeFileSync(
    at('./loop.png'),
    Buffer.concat([
        Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
        chunk('IHDR', header),
        chunk('acTL', count),
        ...body,
        chunk('IEND', Buffer.alloc(0)),
    ]),
);
writeFileSync(
    at('./proof.png'),
    await shoot(
        ids
            .map((id, i) => picture(id, 240, (i + ((i / 6) | 0)) % 2 ? '#1d2942' : '#a9cdd0'))
            .join(''),
        1440,
        Math.ceil(ids.length / 6) * 264,
    ),
);
await browser.close();
console.log(ids.length, 'drawings,', frames.length, 'exposures');
