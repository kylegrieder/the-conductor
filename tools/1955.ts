import { writeFile } from 'node:fs/promises';

import { packMap } from '../page/map/packed-map';
import extract from './ohm-1955.json';
import { park1955 } from './park-1955';

await writeFile('page/map/1955.json', `${packMap(park1955(extract))}\n`);
