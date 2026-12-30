import type { Mesh, Vector3 } from 'three';

import type { ResortMap } from '../map/types';
import { addAirfield } from '../scene/airfield';
import { addBayouCountry } from '../scene/bayou-country';
import { addBigThunder } from '../scene/big-thunder';
import { addDisneylandHotel } from '../scene/disneyland-hotel';
import { addDowntownDisney } from '../scene/downtown-disney';
import { addEsplanade } from '../scene/esplanade';
import { addFrontierland } from '../scene/frontierland';
import { addGadgetStation } from '../scene/gadget-coaster';
import { addGrandCalifornian } from '../scene/grand-californian';
import { addGrizzlyRiver } from '../scene/grizzly-river';
import { addHollywoodBacklot } from '../scene/hollywood-backlot';
import { addHollywoodBoulevard } from '../scene/hollywood-boulevard';
import { addHyperionTheater } from '../scene/hyperion-theater';
import { addPierCoaster } from '../scene/incredicoaster';
import type { Uniforms } from '../scene/materials';
import { addGardenDining } from '../scene/garden-dining';
import { addJellyfish } from '../scene/jumpin-jellyfish';
import { addStairs, addStation } from '../scene/sky-school';
import { addSwingsDeck } from '../scene/swings-deck';
import { addCastleTower, addLagoonWalk } from '../scene/paradise-gardens';
import { addParkingStructures } from '../scene/parking-structures';
import { createPieces, type Pieces } from '../scene/pieces';
import { addPierDecks } from '../scene/pier-decks';
import { addPierMidway } from '../scene/pier-midway';
import { addPixarPlaceHotel } from '../scene/pixar-place-hotel';
import { addRedwoodCreek } from '../scene/redwood-creek';
import { addKeelboat } from '../scene/river-boats';
import { addRailroadTrestles } from '../scene/railroad-trestles';
import { addRiverBridges } from '../scene/river-bridges';
import { addFransokyoRoofs } from '../scene/fransokyo-roofs';
import { addTerraceRail } from '../scene/fransokyo-terrace';
import { addInletBridge } from '../scene/san-fransokyo';
import { BARN, SIGN, TOWER } from '../scene/tiana';
import { addFence, type Line } from '../scene/timber';
import { addTomorrowland } from '../scene/tomorrowland';
import { addTiana } from '../scene/tiana';
import { addTollPlazas } from '../scene/toll-plazas';
import { addIsland } from '../scene/tom-sawyer-island';
import { addToontownDowntown } from '../scene/toontown-downtown';
import { addToontownHills } from '../scene/toontown-hills';
import { addToontownHouses } from '../scene/toontown-houses';
import { addToontownRailway } from '../scene/toontown-railway';
import { addToontownPark } from '../scene/toontown-park';
import { addToontownRoofs } from '../scene/toontown-roofs';
import { addToontownTheater } from '../scene/toontown-theater';
import { addTramStations } from '../scene/tram-stations';
import { addWaterside } from '../scene/waterside';
import { addWinery } from '../scene/winery';
import { addBacklot2001, addRanch2001 } from './backlot';
import { borrowed } from './borrow';
import { BRONZE } from './bronze';
import { addEntrance2001 } from './entrance';
import { addPier2001 } from './pier';
import { oldCurve } from './railroad';
import { inGalaxy, inToonRailway, inPixarStands } from './regions';

const build = (uniforms: Uniforms, ...draw: readonly ((pieces: Pieces) => void)[]): Mesh => {
    const pieces = createPieces({ windowed: true, rooted: true });
    draw.forEach((each) => each(pieces));
    return pieces.build(uniforms);
};
const later =
    (has: (x: number, z: number) => boolean) =>
    ({ x, z }: Vector3): boolean =>
        has(x, z);

// The tall tower that the Disneyland Hotel gained in 2023.
const isVillas = (x: number, z: number) => x < -75.6 && z > 12 && z < 16.2 && x > -79;
// The parking structure next to the first one, which opened in 2019.
const isSecondStructure = (x: number, z: number) => x < -56 && z > -57.4 && z < -41;

// Buzz Lightyear's mural and tower, the alien pizza, and the gulls from Finding Nemo.
const TOYS = [
    [12.3, -34.45, 1.35],
    [9, -34.35, 0.7],
    [19.86, -29.02, 1.6],
    [14.9, -42.2, 0.3],
] as const;
const isToyStory = ({ x, z }: Vector3): boolean =>
    TOYS.some(([ax, az, reach]) => Math.hypot(ax - x, az - z) < reach);

const isPrincess = ({ x, z }: Vector3): boolean =>
    [TOWER, BARN, SIGN].some((at) => Math.hypot(at.x - x, at.z - z) < 0.85);
// The red earth of Splash Mountain's briar patch, where today's hill is overgrown.
const BRIAR = {
    '#729443': '#a8693f',
    '#688a3e': '#9a5d38',
    '#82a34c': '#b87a4a',
    '#93a94f': '#8f7a3c',
};

// The rails from the bridge round to the boardwalk, where today's plaza and canopy open up.
const CORNER_RAILS: readonly Line[] = [
    [
        [-17.29, 0.3, 39.83],
        [-17.29, 0.3, 43.35],
        [-17.11, 0.3, 43.84],
        [-16.42, 0.3, 44.2],
        [-15.86, 0.3, 44.38],
    ],
    [
        [-16.45, 0.3, 39.83],
        [-16.44, 0.3, 42.86],
        [-16.06, 0.3, 42.87],
    ],
];

function addWaterfront2001(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    addLagoonWalk(put);
    addInletBridge(put, '#9a7f60', '#5d4a3a');
    addTerraceRail(pieces);
    for (const line of CORNER_RAILS)
        addFence(put, line, { colour: '#26292a', height: 0.13, bars: 2, gap: 0.24, thick: 0.01 });
}

export const createTomorrowland2001 = (map: ResortMap, uniforms: Uniforms): Mesh =>
    build(uniforms, (pieces) =>
        addTomorrowland(borrowed(pieces, { colours: BRONZE, without: isToyStory }), map),
    );

export const createRivers2001 = (map: ResortMap, uniforms: Uniforms): Mesh =>
    build(uniforms, (pieces) => {
        const old = borrowed(pieces, { without: later(inGalaxy) });
        addBigThunder(old);
        // The water tower with a tiara, the barn and the sign came with the princess
        addTiana(borrowed(pieces, { without: isPrincess, colours: BRIAR }));
        addBayouCountry(old);
        addRailroadTrestles(pieces.group(0, 0), map, oldCurve(map));
        addFrontierland(old);
        addRanch2001(pieces);
        addIsland(old);
        addKeelboat(old);
        addRiverBridges(old.group(0, 0));
    });

export const createToontown2001 = (map: ResortMap, uniforms: Uniforms): Mesh =>
    build(uniforms, (pieces) => {
        const old = borrowed(pieces, { without: later(inToonRailway) });
        addToontownTheater(old);
        addToontownHills(old);
        addToontownPark(old);
        addToontownHouses(old);
        addToontownDowntown(old);
        addToontownRoofs(old);
        addGadgetStation(old);
        addToontownRailway(pieces, map);
    });

export const createCalifornia2001 = (map: ResortMap, uniforms: Uniforms): Mesh =>
    build(
        uniforms,
        (pieces) =>
            addPierCoaster(
                borrowed(pieces, { colours: { '#c4202e': '#1f8a90', '#8e1620': '#14636b' } }),
                map,
            ),
        addPierDecks,
        (pieces) => addPierMidway(borrowed(pieces, { without: later(inPixarStands) })),
        addGardenDining,
        addJellyfish,
        addStation,
        (each: Pieces) => addStairs(each.group(0, 0)),
        addCastleTower,
        addSwingsDeck,
        addFransokyoRoofs,
        addWaterfront2001,
        (pieces) => addGrizzlyRiver(pieces, map),
        addRedwoodCreek,
        addAirfield,
        addWaterside,
        addWinery,
        addPier2001,
    );

export const createEntrance2001 = (uniforms: Uniforms): Mesh =>
    build(
        uniforms,
        addEsplanade,
        addHollywoodBoulevard,
        addHyperionTheater,
        addHollywoodBacklot,
        addEntrance2001,
        addBacklot2001,
    );

export const createWest2001 = (uniforms: Uniforms): Mesh =>
    build(uniforms, (pieces) => {
        const old = borrowed(pieces, {
            without: ({ x, z }) => isVillas(x, z) || isSecondStructure(x, z),
        });
        addDisneylandHotel(old);
        addPixarPlaceHotel(old);
        addParkingStructures(old);
        addTramStations(old);
        addTollPlazas(old);
        addDowntownDisney(old);
        addGrandCalifornian(old);
    });
