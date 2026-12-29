import { RIDES } from '../../shared/rides';
import { ALICE_WHIRL } from './alice';
import { CARS_WHIRLS } from './cars-whirls';
import { FANTASYLAND_WHIRLS } from './fantasyland-rides';
import { MATTERHORN_SLEDS } from './matterhorn-sleds';
import { PIER_WHIRLS } from './pier-rides';
import type { Whirl } from './whirl';

export const WHIRLS: readonly Whirl[] = [
    ALICE_WHIRL,
    MATTERHORN_SLEDS,
    ...FANTASYLAND_WHIRLS,
    ...PIER_WHIRLS,
    ...CARS_WHIRLS,
];

// How high the moving parts of each ride get, by the ride's id.
export const whirlTops = (): ReadonlyMap<string, number> =>
    new Map(
        WHIRLS.flatMap(({ ride, top }) => {
            const id = RIDES.find(({ name }) => name === ride)?.id;
            return id ? [[id, top] as const] : [];
        }),
    );
