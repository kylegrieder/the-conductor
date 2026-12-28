import { readFile, writeFile } from 'node:fs/promises';

import { unpackMap } from '../page/map/packed-map';
import { packPark } from '../page/mini/packed-park';
import { miniPark } from './mini-park';

const map = unpackMap(JSON.parse(await readFile('page/map/resort.json', 'utf8')));
await writeFile('page/mini/park.json', `${JSON.stringify(packPark(miniPark(map)))}\n`);
