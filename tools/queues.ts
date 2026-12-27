import { readFile, writeFile } from 'node:fs/promises';

import { unpackMap } from '../page/map/packed-map';
import { packQueues } from '../page/map/packed-queues';
import { queueLines } from '../page/scene/queue-lines';

const map = unpackMap(JSON.parse(await readFile('page/map/resort.json', 'utf8')));
await writeFile('page/map/queues.json', `${JSON.stringify(packQueues(queueLines(map)))}\n`);
