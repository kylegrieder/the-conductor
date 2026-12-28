import { randomUUID } from 'node:crypto';

import type { ParkSnapshot } from '../shared/contract';
import type { RideData } from '../shared/ride-data';
import { askGuide } from '../functions/src/guide/ask';
import { usedToday } from '../functions/src/guide/budget';
import type { GuideDeps } from '../functions/src/guide/http';
import { createModel, type Model, type Round } from '../functions/src/guide/model';
import { memoryRecords } from '../functions/src/guide/records';

// Another host than the page's, as in production.
export const LOCAL_SERVER = 'http://127.0.0.1:8787';
// Cloudflare publishes this key for testing, and it passes every visitor.
const TEST_SITE_KEY = '1x00000000000000000000AA';
const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// Plays a fixed answer through the real tools, so the panel can be tried without spending anything.
function scriptedModel(): Model {
    let round = 0;
    let planning = false;
    const call = (name: string, input: unknown): Round => ({
        content: [{ type: 'tool_use', id: randomUUID(), name, input, caller: { type: 'direct' } }],
        stop: 'tool_use',
        cost: 0,
    });
    return {
        async topic(question) {
            round = 0;
            planning = /plan/i.test(question);
            await pause(300);
            return { disney: !/homework|code|recipe/i.test(question), cost: 0 };
        },
        async round({ messages }, onText) {
            await pause(700);
            round += 1;
            if (planning && round === 1) {
                const rides = [
                    'Space Mountain',
                    'Matterhorn Bobsleds',
                    'Big Thunder Mountain',
                    'Incredicoaster',
                    'Radiator Springs Racers',
                    'Haunted Mansion',
                ];
                return call('plan_day', { rides });
            }
            if (planning) {
                const text = 'Start early with the first one, while its line is short.';
                onText(text);
                return {
                    content: [{ type: 'text', text, citations: null }],
                    stop: 'end_turn',
                    cost: 0,
                };
            }
            if (round === 1) {
                onText('Let me check the waits.');
                return call('get_waits', {});
            }
            const rides = [
                'Space Mountain',
                'Matterhorn Bobsleds',
                'Big Thunder Mountain Railroad',
            ];
            if (round === 2) return call('draw_route', { rides });
            const found = JSON.stringify(messages);
            const ref = (name: string) =>
                new RegExp(`(\\{\\{w\\d+\\}\\})[^{}]{0,20}ride[^{}]{0,6}${name}`).exec(found)?.[1];
            const total = /waiting_now[^{]{0,6}(\{\{w\d+\}\})/.exec(found)?.[1];
            const text = `Start with ${ref('Space Mountain') ?? 'Space Mountain'}, then walk over to ${ref('Matterhorn') ?? 'the Matterhorn'}. I drew the way for you${total ? `: ${total}` : ''}.`;
            // The real answers arrive in bursts like these.
            for (const burst of text.match(/.{1,40}/gs) ?? []) {
                onText(burst);
                await pause(350);
            }
            return {
                content: [{ type: 'text', text, citations: null }],
                stop: 'end_turn',
                cost: 0,
            };
        },
    };
}

export function localGuide(
    snapshot: () => Promise<string | null>,
    rides: () => Promise<string | null>,
): GuideDeps {
    const key = process.env.ANTHROPIC_API_KEY;
    const records = memoryRecords();
    const deps = {
        records,
        snapshot: async () => {
            const json = await snapshot();
            return json === null ? null : (JSON.parse(json) as ParkSnapshot);
        },
        rideData: async () => {
            const json = await rides();
            return json === null ? undefined : (JSON.parse(json) as RideData);
        },
        now: Date.now,
        newId: randomUUID,
    };
    return {
        status: async () => ({
            open: true,
            siteKey: TEST_SITE_KEY,
            askUrl: `${LOCAL_SERVER}/api/ask`,
            usedToday: usedToday(await records.spending(), Date.now()),
        }),
        origins: ['http://localhost:8787'],
        sessionSecret: async () => 'local only',
        isHuman: async () => true,
        async ask(asked, send, left) {
            const model = key ? createModel({ apiKey: key }) : scriptedModel();
            const outcome = await askGuide(asked, { ...deps, model }, send, left);
            process.stdout.write(`${JSON.stringify(outcome)}\n`);
        },
        now: Date.now,
        newId: randomUUID,
    };
}
