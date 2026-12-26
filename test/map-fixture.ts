import { readFileSync } from 'node:fs';

import { unpackMap } from '../page/map/packed-map';

export const RESORT = unpackMap(JSON.parse(readFileSync('page/map/resort.json', 'utf8')));
