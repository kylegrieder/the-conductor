import { readFileSync } from 'node:fs';

import type { ResortMap } from '../page/map/types';

export const RESORT = JSON.parse(readFileSync('page/map/resort.json', 'utf8')) as ResortMap;
