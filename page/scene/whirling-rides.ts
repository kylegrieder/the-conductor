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
