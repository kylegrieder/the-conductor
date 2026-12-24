import { parseArgs } from 'node:util';

import { chromium, type Browser } from 'playwright-core';

import { inventedDay } from './invented-day';
import { SITE, startSite } from './local-site';

const TIMES = {
    noon: '2026-12-23T20:00:00Z',
    golden: '2026-12-24T00:30:00Z',
    evening: '2026-12-24T05:30:00Z',
    closed: '2026-12-24T11:00:00Z',
};
const SCREENS = {
    desktop: { width: 1440, height: 900 },
    phone: { width: 390, height: 844 },
};
const { values } = parseArgs({ options: { quality: { type: 'string', default: 'high' } } });

async function shoot(browser: Browser, name: string, at: string, screen: keyof typeof SCREENS) {
    const page = await browser.newPage({ viewport: SCREENS[screen] });
    const now = Date.parse(at);
    // Animation keeps running, but the park believes it is always this moment.
    await page.clock.setFixedTime(now);
    await page.route('**/api/park', (route) => route.fulfill({ json: inventedDay(now) }));
    await page.addInitScript(() => localStorage.setItem('conductor:intro-seen', 'yes'));
    await page.goto(`${SITE}/?view=park&quality=${values.quality}`);
    await page.waitForSelector('canvas[data-quality]', { state: 'attached' });
    await page.waitForTimeout(4000);
    await page.screenshot({ path: `shots/${name}-${screen}-${values.quality}.png` });
    await page.close();
}

const server = await startSite();
let browser: Browser | undefined;
try {
    browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11'] });
    for (const [name, at] of Object.entries(TIMES)) {
        await shoot(browser, name, at, 'desktop');
        await shoot(browser, name, at, 'phone');
    }
} finally {
    await browser?.close();
    server.kill();
}
