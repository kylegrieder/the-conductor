import { z } from 'zod';

import { FeedError } from './types';

// Caltrans times this stretch of the I-5, which runs right past the resort.
const STRETCH = { route: 'I-5', direction: 'South', from: 'LINCOLN', to: '55 FWY' } as const;
const OLDEST_MS = 1_200_000;
const FASTEST_MPH = 100;

// The feed sends text, and an empty one would otherwise count as zero.
const figure = z.string().trim().min(1).pipe(z.coerce.number());
const envelope = z.object({ data: z.array(z.unknown()) });
const entry = z.object({
    tt: z.object({
        location: z.object({
            travelFlowDirection: z.literal(STRETCH.direction),
            begin: z.object({
                beginRoute: z.literal(STRETCH.route),
                beginLocationName: z.literal(STRETCH.from),
                beginPostmile: figure,
            }),
            end: z.object({
                endLocationName: z.literal(STRETCH.to),
                endPostmile: figure,
            }),
        }),
        traveltime: z.object({
            calculatedTraveltime: figure,
            traveltimeTimestamp: z.object({ traveltimeEpoch: figure }),
        }),
    }),
});

// Gives miles an hour, or fails when there is no reading that can be trusted.
export function parseTraffic(payload: unknown, now: number): number {
    const result = envelope.safeParse(payload);
    if (!result.success) {
        throw new FeedError('Unexpected traffic payload', { cause: result.error });
    }
    const [found] = result.data.data.flatMap((item) => {
        const parsed = entry.safeParse(item);
        return parsed.success ? [parsed.data.tt] : [];
    });
    if (!found) throw new FeedError('No traffic entry for the road past the resort');
    const { begin, end } = found.location;
    const { calculatedTraveltime: seconds, traveltimeTimestamp } = found.traveltime;
    if (Math.abs(now - traveltimeTimestamp.traveltimeEpoch * 1000) > OLDEST_MS) {
        throw new FeedError('The traffic reading is out of date');
    }
    const mph = (Math.abs(begin.beginPostmile - end.endPostmile) / seconds) * 3600;
    if (!(mph > 0 && mph < FASTEST_MPH)) throw new FeedError('No usable traffic reading');
    return Math.round(mph);
}
