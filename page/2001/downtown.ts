import { ConeGeometry, CylinderGeometry, SphereGeometry, type Vector3 } from 'three';

import { addBox, addPipe } from '../scene/boxes';
import { addDowntownDisney } from '../scene/downtown-disney';
import { RING_BAR, TOWERS } from '../scene/downtown-east';
import { addSign } from '../scene/downtown-signs';
import { DRUM } from '../scene/downtown-west';
import { contains, ring } from '../scene/outline';
import { around, type Pieces } from '../scene/pieces';
import { band } from '../scene/shapes';
import { borrowed } from './borrow';
import { addCinema, addSportsZone } from './downtown-halls';
import { addArriba, addBluesHouse } from './downtown-houses';
import { CINEMA_GROUND, JUNGLE_POOL, OPEN_GROUND } from './solid';
import { TENANTS } from './tenants';

// What has been rebuilt since, each to be drawn anew on its own ground.
const REBUILT = [
    CINEMA_GROUND,
    ...OPEN_GROUND,
    // The sports hall
    [-64.5, -3.95, -58, -3.95, -58, 0.52, -64.5, 0.52],
    // The building site, and the bowling alley with its terrace
    [-44.75, -6.15, -41.4, -6.15, -40.9, -4.4, -42.4, -2.1, -42.8, -1.2, -44.75, -1.2],
    [-41.4, -6.7, -36.7, -7.5, -36.95, -3.2, -37.6, -1.7, -39.6, -1.7, -40.5, -4.2],
    // The roof of the monorail's station, and the boards before the jungle restaurant
    [-52.7, -7.4, -50.45, -7.4, -50.45, 0.5, -52.7, 0.5],
    [-56, -1.37, -52.9, -1.37, -52.9, -0.4, -56, -0.4],
].map((outline) => ring(outline));
// The round shop and the bar in the middle of the square.
const ROUND = [
    [DRUM.x, DRUM.z, 1.2],
    [RING_BAR.x, RING_BAR.z, 1.15],
] as const;
// The beer garden on the roof of the pretzel shop.
const TERRACE = ring([-34.3, -0.3, -33.2, 0.4, -32.1, -1.6, -33.2, -2.2]);

// The fluted tower that stands against the music club, and was there from the start.
const [{ x: TOWER_X, z: TOWER_Z }] = TOWERS;
const isTower = (x: number, z: number) => Math.hypot(TOWER_X - x, TOWER_Z - z) < 0.37;

export const isRebuilt = ({ x, y, z }: Vector3): boolean =>
    (!isTower(x, z) && REBUILT.some((outline) => contains(outline, x, z))) ||
    ROUND.some(([ax, az, reach]) => Math.hypot(ax - x, az - z) < reach) ||
    (y > 0.69 && contains(TERRACE, x, z));

// Ochre walls and sea-green trim, which were painted pale later.
const COLOURS = {
    ...{ '#ddd7c8': '#dcc08a', '#c9c0ab': '#5fa08c', '#cfc7b4': '#c9b995' },
    ...{ '#d6d2c6': '#646a7c', '#bdb8aa': '#4a5066' },
};

// The LEGO store, as it was before its walls turned white.
function addToyShop(pieces: Pieces): void {
    const put = pieces.group(DRUM.x, DRUM.z);
    const { radius } = DRUM;
    put(new CylinderGeometry(radius, radius, 0.84, 32), '#e9c873', [0, 0.42, 0]);
    put(new CylinderGeometry(1.12, 0.94, 0.16, 32), '#cf9440', [0, 0.9, 0]);
    put(new CylinderGeometry(1.1, 1.12, 0.03, 32), '#e2b25c', [0, 0.995, 0]);
    const dome = new SphereGeometry(0.84, 28, 6, 0, Math.PI * 2, 0, Math.PI / 2);
    put(dome.scale(1, 0.34, 1), '#8f8a80', [0, 1, 0]);
    around(12, (angle) => {
        const [sin, cos] = [Math.sin(angle), Math.cos(angle)];
        const wall = pieces.group(DRUM.x + sin * radius, DRUM.z + cos * radius, 1, { turn: angle });
        addBox(wall, '#33505c', [-0.17, 0.17], [0.04, 0.4], [-0.05, 0.005]);
        addBox(wall, '#33505c', [-0.13, 0.13], [0.52, 0.74], [-0.05, 0.005]);
        const rib = Array.from({ length: 5 }, (_, i) => {
            const share = (i / 4) * (Math.PI / 2);
            return [
                sin * 0.85 * Math.cos(share),
                1 + 0.29 * Math.sin(share),
                cos * 0.85 * Math.cos(share),
            ] as const;
        });
        addPipe(put, '#76726a', rib, 0.008, 3);
    });
}

// Red arches over the monorail's platform, under a dark roof that is open at its sides.
function addStationArches(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    const [west, east, north, south] = [-52.4, -50.8, -6.95, -0.5];
    const [RED, ROOF] = ['#a3452f', '#57504a'];
    const bow = (z: number, lift: number) =>
        Array.from({ length: 9 }, (_, i) => {
            const share = i / 8;
            return [
                west - 0.1 + (east - west + 0.3) * share,
                0.95 + lift + Math.sin(share * Math.PI) * 0.75,
                z,
            ] as const;
        });
    put(band(bow(south + 0.15, 0.04), bow(north - 0.1, 0.04)), ROOF, [0, 0, 0]);
    for (let i = 0; i < 9; i++) {
        const z = north + ((south - north) * i) / 8;
        addPipe(put, RED, bow(z, 0), 0.028, 5);
        for (const [foot, head] of [
            [west, west - 0.08],
            [east + 0.04, east + 0.18],
        ] as const) {
            const post = [
                [foot, 0, z],
                [head, 0.98, z],
            ] as const;
            addPipe(put, RED, post, 0.03, 5);
        }
    }
    addBox(put, '#d9dfae', [west - 0.02, west + 0.42], [0, 0.42], [-6.6, -0.8]);
}

// Tables round an open-air bar, under red and white parasols and trees of steel.
function addRoundBar(pieces: Pieces): void {
    const put = pieces.group(RING_BAR.x, RING_BAR.z);
    put(new CylinderGeometry(0.34, 0.34, 0.2, 16), '#6a3f2c', [0, 0.1, 0]);
    put(new CylinderGeometry(0.37, 0.37, 0.02, 16), '#c9a070', [0, 0.21, 0]);
    put(new CylinderGeometry(1.02, 1.02, 0.12, 28, 1, true), '#2c6a58', [0, 0.08, 0]);
    around(9, (angle, i) => {
        const [x, z] = [Math.sin(angle) * 0.74, Math.cos(angle) * 0.74];
        put(new CylinderGeometry(0.008, 0.008, 0.34, 4), '#d8d4c8', [x, 0.17, z]);
        put(new ConeGeometry(0.2, 0.09, 8), i % 2 ? '#f3efe6' : '#b8303a', [x, 0.38, z]);
    });
    around(5, (angle) => {
        const [x, z] = [Math.sin(angle) * 0.36, Math.cos(angle) * 0.36];
        for (const lean of [0.5, 1.5]) {
            const branch = [
                [x, 0.2, z],
                [x, 0.6, z],
                [x * lean, 0.95, z * lean],
            ] as const;
            addPipe(put, '#c3c8c6', branch, 0.012, 4);
        }
    });
}

// The waterfalls' pool beside the jungle restaurant.
function addJunglePool(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    const { x, z } = JUNGLE_POOL;
    addBox(put, '#8d7a5c', x, [0, 0.07], z);
    addBox(put, '#3f9aa0', [x[0] + 0.05, x[1]], [0.05, 0.08], [z[0] + 0.05, z[1] - 0.05]);
    for (const at of [-5.6, -4.4, -3.5])
        addBox(put, '#cfe8ea', [x[1] - 0.02, x[1] + 0.03], [0.06, 0.58], [at - 0.12, at + 0.12]);
}

export function addDowntown2001(pieces: Pieces, today: Pieces): void {
    addDowntownDisney(borrowed(today, { without: isRebuilt, colours: COLOURS }), []);
    addToyShop(pieces);
    addStationArches(pieces);
    addRoundBar(pieces);
    addJunglePool(pieces);
    addCinema(pieces);
    addSportsZone(pieces);
    addBluesHouse(pieces);
    addArriba(pieces);
    TENANTS.forEach((sign) => addSign(pieces, sign));
}
