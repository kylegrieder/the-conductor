// node sheet.mjs out.png across size [cel...] lays drawings on their podium for review.
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { svg } from './draw.mjs';
import { CELS } from './poses.mjs';

const [out, across, size, ...asked] = process.argv.slice(2);
const [columns, wide] = [Number(across), Number(size)];
const high = Math.round(wide * 1.1);
const names = asked.length ? asked.map(Number) : CELS.map((_, i) => i + 1);
const stage = readFileSync(new URL('./stage.svg', import.meta.url), 'utf8');
const uri = (s) => `data:image/svg+xml;base64,${Buffer.from(s).toString('base64')}`;
const cells = names
    .map(
        (n) =>
            `<div style="position:relative;width:${wide}px;height:${high}px;background:${names.indexOf(n) % 2 ? '#22304a' : '#a9cdd0'}"><img src="${uri(stage)}" width="${wide}" style="position:absolute"><img src="${uri(svg(CELS[n - 1][1]))}" width="${wide}" style="position:absolute"><b style="position:absolute;left:4px;top:2px;font:12px sans-serif;color:#888">${n}</b></div>`,
    )
    .join('');
const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({
    viewport: { width: columns * wide, height: Math.ceil(names.length / columns) * high },
});
await page.setContent(
    `<body style="margin:0;display:grid;grid-template-columns:repeat(${columns},${wide}px)">${cells}`,
);
await page.waitForFunction(() => [...document.images].every((i) => i.complete && i.naturalWidth));
await page.screenshot({ path: out });
await browser.close();
