import { mkdir } from 'node:fs/promises';

import { chromium, type Browser } from 'playwright-core';

import { pathTo, PLACES } from '../page/moment';
import { inventedDay } from './invented-day';
import { SITE, startSite } from './local-site';

// A day in May, when the parks wear no decorations.
const TIMES = { day: '2027-05-12T18:30:00Z', night: '2027-05-13T03:20:00Z' } as const;
const AT_ONCE = 3;

async function shoot(browser: Browser, slug: string, view: (typeof PLACES)[number]['view']) {
    for (const [light, time] of Object.entries(TIMES)) {
        const now = Date.parse(time);
        // Its own rules would refuse the style that hides everything but the park.
        const context = await browser.newContext({
            viewport: { width: 1200, height: 630 },
            reducedMotion: 'reduce',
            bypassCSP: true,
        });
        const page = await context.newPage();
        await page.clock.setFixedTime(now);
        await page.route('**/api/park', (route) => route.fulfill({ json: inventedDay(now) }));
        await page.goto(`${SITE}${pathTo({ at: now, view, film: false })}&quality=high`);
        await page.waitForSelector('canvas[data-quality]', { state: 'attached' });
        await page.waitForFunction(
            () =>
                document.querySelector('#loading') === null ||
                document.querySelector<HTMLElement>('#loading')?.hidden,
        );
        await page.addStyleTag({ content: 'body > :not(#park) { display: none !important; }' });
        await page.waitForTimeout(2500);
        const path = `page/public/share/${slug}-${light}.jpg`;
        await page.screenshot({ path, type: 'jpeg', quality: 72 });
        await context.close();
    }
}

await mkdir('page/public/share', { recursive: true });
const server = await startSite();
let browser: Browser | undefined;
try {
    browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11'] });
    // Given some names, only those places have their pictures taken again.
    const asked = process.argv.slice(2);
    const left = PLACES.filter(({ slug }) => !asked.length || asked.includes(slug));
    const work = async (open: Browser) => {
        for (let next = left.shift(); next; next = left.shift())
            await shoot(open, next.slug, next.view);
    };
    await Promise.all(Array.from({ length: AT_ONCE }, () => work(browser as Browser)));
} finally {
    await browser?.close();
    server.kill();
}
