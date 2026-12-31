import type { BuildingStyle, FenceKind, Flat, MesaKind, ResortMap } from '../page/map/types';
import type { Point } from './map-geometry';

// Buildings with a look of their own, by OpenStreetMap way.
export const BUILDING_STYLES = new Map<number, BuildingStyle>([
    // Roger Rabbit's Car Toon Spin and Runaway Railway, behind their fronts
    [133337113, 'toonstage'],
    [987163640, 'toonstage'],
    // Sheds and roofs behind Mickey's Toontown
    [118694623, 'backstage'],
    [169803043, 'backstage'],
    [328670709, 'backstage'],
    [170560406, 'backstage'],
    [1082430144, 'backstage'],
    [1082430145, 'backstage'],
    [516271212, 'backstage'],
    [1038939059, 'backstage'],
    // The Fantasyland Theatre's rooms, and the sheds and stores behind Storybook Land
    [131936892, 'backstage'],
    [337850428, 'backstage'],
    [135489196, 'backstage'],
    [135489207, 'backstage'],
    [111560990, 'backstage'],
    [133953462, 'backstage'],
    [592205416, 'backstage'],
    [756414041, 'backstage'],
    [135489216, 'backstage'],
    [107526279, 'backstage'],
    // "it's a small world"
    [499783300, 'smallworld'],
    // The Fantasyland Theatre's tent, and the two stars on it
    [133824348, 'tent'],
    [122504794, 'star'],
    [122504795, 'star'],
    // The two tunnels that the canal boats of Storybook Land pass through
    [132507531, 'drawn'],
    [257224181, 'drawn'],
    [157026429, 'drawn'],
    [264721113, 'drawn'],
    // First Aid, and the halls behind the lockers
    [77334979, 'backlot'],
    [336462737, 'backlot'],
    [377262674, 'backlot'],
    // Disneyland's entrance: the halls on both sides, then the roofs over the gates
    [236518580, 'gatehouse'],
    [236518582, 'gatehouse'],
    [997592571, 'gatehouse'],
    [997592572, 'gatehouse'],
    [176381374, 'gatehouse'],
    [176381375, 'gatehouse'],
    [88237897, 'turnstiles'],
    [130986172, 'turnstiles'],
    [130986173, 'turnstiles'],
    [197757069, 'turnstiles'],
    // The Jolly Holiday Bakery Café
    [631985983, 'cottage'],
    // The old Mineral Hall, on the corner of Rancho del Zocalo
    [251114444, 'mission'],
    // The halls behind Route 66 and their yard
    [181562419, 'backstage'],
    [159130757, 'backstage'],
    [159130758, 'backstage'],
    [169202600, 'backstage'],
    // Space Mountain and the Magic Eye Theater
    [372931495, 'spaceport'],
    [122744359, 'courtyard'],
    // The ride buildings of the Haunted Mansion, Pirates of the Caribbean and Indiana Jones
    [178254960, 'backstage'],
    [824031784, 'sagehall'],
    [824031782, 'backstage'],
    [146447324, 'whitehall'],
    [592205496, 'greenhall'],
    [199305706, 'greenhall'],
    // The teal and pale grey sheds by the railroad
    [427068318, 'tealhall'],
    [427068321, 'tealhall'],
    [589774321, 'tealhall'],
    [197570344, 'showhall'],
    [427068319, 'showhall'],
    // Those of Tiana's Bayou Adventure, Winnie the Pooh and Big Thunder Mountain, with its train shed
    [361504826, 'backstage'],
    [178238509, 'backstage'],
    [122744025, 'backstage'],
    [107526325, 'backstage'],
    [49884638, 'backstage'],
    // Fantasmic's boat shed
    [485465507, 'backstage'],
    [753212209, 'backstage'],
    // The ride buildings of the Millennium Falcon and Rise of the Resistance
    [515673763, 'backstage'],
    [607524502, 'backstage'],
    // The halls of the yard behind the Millennium Falcon
    [617512965, 'backstage'],
    [515673760, 'backstage'],
    [515673761, 'backstage'],
    [617512966, 'backstage'],
    // The Adventureland Bazaar
    [500610785, 'adobe'],
    // The halls and sheds behind Pixar Pier and Paradise Gardens
    [49824709, 'showhall'],
    [49824692, 'showhall'],
    [49824693, 'showhall'],
    [49824683, 'showhall'],
    [49824685, 'showhall'],
    [263309755, 'showhall'],
    [336697424, 'backstage'],
    [122763728, 'backstage'],
    [107526345, 'backstage'],
    [298051792, 'backstage'],
    [339007185, 'backstage'],
    [600554493, 'backstage'],
    [123418104, 'tealhall'],
    [123418108, 'backstage'],
    // The Little Mermaid's palace and San Fransokyo's halls, whose many roofs are drawn one by one
    [337426362, 'drawn'],
    // The brick house under the bakery's silo
    [49824607, 'drawn'],
    [408071563, 'drawn'],
    [534139871, 'drawn'],
    [122091403, 'drawn'],
    // Boardwalk Pizza & Pasta and its pavilions
    [49824809, 'drawn'],
    [339006412, 'drawn'],
    [337844253, 'drawn'],
    [337844254, 'drawn'],
    [356357068, 'drawn'],
    [356357069, 'drawn'],
    [356357071, 'drawn'],
    [356357072, 'drawn'],
    // The Wine Country Trattoria
    [430885555, 'drawn'],
    // Knick's Knacks, the ice cream stand beside it and the boards between them
    [49824676, 'drawn'],
    [49824680, 'drawn'],
    [284627811, 'drawn'],
    // Pixar Place Hotel, Parkside Market and the stairs of the northern parking structure
    [734584452, 'drawn'],
    [1254353988, 'drawn'],
    [200396309, 'drawn'],
    // Paradise Garden Grill, the shop by Golden Zephyr and the hall beside the Mermaid
    [49824810, 'gardenhall'],
    [441105047, 'gardenhall'],
    [337265672, 'gardenhall'],
    [122630778, 'seaside'],
    [112630942, 'gardenhall'],
    // The sheds beside the palace and the cannery
    [197891135, 'backlot'],
    [49824673, 'backlot'],
    [1185064676, 'backlot'],
    [381880221, 'drawn'],
    // Rushin' River Outfitters, Humphrey's and the Smokejumpers Grill
    [437242279, 'clapboard'],
    [49824834, 'shed'],
    [676908479, 'shed'],
]);

// Main Street's blocks, whose shopfronts are drawn one by one in main-street.ts.
const BACKLOTS = [
    // City Hall, the Opera House, the Plaza Inn and the lockers
    249854260, 132551289, 29653788, 205033412,
    // The Emporium's block, and the block of the Magic Shop and the Cinema
    185026162, 377262675,
    // Carnation Café to Refreshment Corner
    1409846708, 1409846707, 1409846706, 185026174, 185026169,
    // Disney Clothiers to Main Street Photo Supply
    205033411,
];
// Fantasyland's ride buildings, whose village fronts are drawn in fantasyland.ts.
const RIDE_BUILDINGS = [186254388, 186254389, 186254765, 186254767, 1195943999, 375647636];
// New Orleans Square, whose house fronts are drawn in new-orleans.ts.
const HOUSES = [11281957];
// The River Belle Terrace, whose house fronts are drawn in adventureland.ts.
const RIVER_BELLE = [136453369];
// The Golden Horseshoe, the Stage Door Café, Pioneer Mercantile and Rancho del Zocalo, whose
// fronts are drawn in frontierland.ts.
const FRONTIERLAND = [616075967, 616075970, 524871039, 210671491];
// Midway Mania and its neighbour, the restrooms and the crescent behind Jessie's carousel, whose
// fronts are drawn in pier-midway.ts.
const PIER = [113878103, 118424339, 49824808, 122098715];
[...BACKLOTS, ...RIDE_BUILDINGS, ...HOUSES, ...RIVER_BELLE, ...FRONTIERLAND, ...PIER].forEach(
    (way) => BUILDING_STYLES.set(way, 'backlot'),
);

// Pieces of something that is already drawn whole.
export const HIDDEN_WAYS: ReadonlySet<number> = new Set([
    // The Grand Californian and the roofs over its drive, drawn wing by wing
    183945740, 18438396, 18438397, 18438403, 189523873, 189523874, 408801401,
    // Roofs of the monorail's western station and the parking structure's escalators
    337900419, 152418126, 312700737,
    // The bank of Grizzly River Run that grizzly-rapids.ts draws
    331486653,
    // Rocks in front of the Treehouse's waterwheel
    361609159,
    // The tents over Dumbo's queue, the shed over Casey Jr.'s tunnel, the Matterhorn's
    // awnings, and the rocks under Storybook Land's gardens
    583353737, 583353738, 107526334, 584215492, 584215493, 584108083, 584090313, 583353802,
    109193425, 123417666, 131172299, 332488616, 338874826,
    // The stalls and shelters of the gardens north of the Matterhorn, drawn in mall-gardens.ts
    107526236, 107526253, 107955639, 131170967, 131234742, 292675007, 308926001, 651621899,
    // San Fransokyo's gate house, and lower parts that share walls with their own blocks
    108865270, 229747056, 122091407, 122091402, 122091411, 122091412, 534139872,
    // The base of the "it's a small world" clock tower
    135699826, 285388485,
    // The canopy of the Silly Symphony Swings
    151678432,
    // The railroad station's platforms, drawn with the station
    193657779, 443327358,
    // Raised parts of City Hall, the Opera House and the Plaza Inn
    135567112, 135567113, 185572639, 135567304, 135567305, 135567307, 177629827, 177633124,
    134712812, 134712815, 134712826, 134712827, 134712828,
    // Parts of the Emporium's block
    184549145, 184549148, 185023406, 186352251, 1409846709, 1409846710, 1409846711, 1409846712,
    // Parts of the two eastern blocks
    185025988, 185025989, 185025990, 185025994, 185026553, 186352256, 311072157, 185026168,
    185026171,
    // Dumbo the Flying Elephant, and a cable over its courtyard
    150571060, 150571072, 150571075, 185022543,
    // Parts of Sleeping Beauty Castle
    132311785, 160998709, 331440221, 331430135, 331430139,
    // Fantasyland's village, the Red Rose Taverne, the Mad Hatter and the Royal Theatre
    186255743, 185405692, 185405694, 185405977, 313194168, 185405981, 185406096, 185406458,
    185406459, 185406461, 185406722, 185406733, 185409308, 185571541, 185571542, 185571545,
    185571548, 299167013, 289703841, 359403613,
    // Parts of the Jolly Holiday Bakery Café
    186257002, 616456231,
    // Tomorrowland's old PeopleMover track and its station, drawn in tomorrowland.ts
    371961449,
    // The Galactic Grill's roofs and stage, the monorail station, and the ramp to its dock
    203536035, 146334830, 146334834, 288608886, 191893874, 191893876, 191893878, 316758022,
    // The cover over the PeopleMover's track by Alien Pizza Planet
    168832911,
    // Inner parts of the building Space Mountain shares with the Magic Eye Theater
    122193481, 122744354, 122744355, 122744356, 122744357, 122744358, 135566807,
    // Another outline and inner parts of Launch Bay, and of Autopia's station
    30658951, 168833461, 168833462, 168833465,
    // New Orleans Square's houses, Tiana's Palace and the front of Pirates of the Caribbean
    824253931, 824253932, 824253933, 824253934, 824253935, 824253936, 824253937, 824253938,
    824253939, 824392584, 825068277, 825068278, 825068279, 825068492, 824035410, 824041974,
    824047847, 199152058, 203427468, 108428278, 123303434, 123303436, 123303438, 123303440,
    123303443, 123303445, 123303454, 123303460, 123303466,
    // The Haunted Mansion's north wing and Madame Leota's carriage house
    1149822477, 1329126145,
    // New Orleans Square's railroad station and the radio house that burned down
    107804132, 260889908, 260889907,
    // Indiana Jones Adventure's temple, truck and powerhouse
    280444175, 280444176, 280444177, 280444179, 280444180, 177630323, 308678529,
    // The Jungle Cruise's boathouse and dock
    194261873, 264724213, 264724214, 187742221, 187742225, 136619540, 107804150, 136619538,
    // The Enchanted Tiki Room, the Tiki Juice Bar and the Tropical Hideaway
    653252856, 108039683, 204092261, 362819705, 660423598, 660423600,
    // Big Thunder Mountain's rocks and station, and the town of Rainbow Ridge
    122634163, 122634161, 185252217, 185252218, 185252219, 249164682, 249164683, 115458317,
    49884643, 266074156, 185249877, 123412144, 123412145, 109502928, 435248339, 435913347,
    435910963, 435912347, 435910962, 435911119, 435911120, 435910464, 435910463, 435912892,
    435910466, 435912891, 435910239,
    // Frontierland's porches, Westward Ho, the shooting gallery and the blockhouses at the gate
    616075973, 524871041, 203325172, 203325173, 154076064, 107804151, 129583047,
    // The patio of Rancho del Zocalo
    1007814689,
    // The Mark Twain's landing and its two kiosks
    146430146, 199112085, 199112090,
    // Lafitte's Tavern, the mill, the treehouse, the fort and the huts of Tom Sawyer Island
    107526331, 436200008, 506136610, 506136609, 207160981, 207160983, 155297109, 109193409,
    589707570, 589707571, 589707572, 589707574, 109193437, 109193428, 753194618, 201224392,
    319647085, 119090429, 201224398, 155391879,
    // The wreck beside the Rivers of America, the settler's cabin and the tipis
    156768541, 156768860, 754146230, 753197492, 753197494, 753197495, 753197496, 753197497,
    753197498, 753197500, 753197501,
    // The Hungry Bear's lodge, its decks and its upper walk
    248196061, 618364232, 192753491, 123414042, 173420324, 123406602,
    // The rocks over Mike Fink's cabin and beside the barn, and the petrified tree
    511214438, 731218372, 824642218,
    // The ledge beside the railroad north of Big Thunder Mountain, drawn in big-thunder-rocks.ts
    593846477,
    // The boulders that the railroad crosses beside the Big Thunder Trail, drawn in north-bank.ts
    753214925,
    // The rock that Chip 'n' Dale's coaster runs through
    386586950,
    // The kerb of rock across the path into Bayou Country
    361502506,
    // Sheds over the railroad's tunnel behind Tiana's Bayou Adventure
    107403736, 325930772,
    // The blue canopy over a street of San Fransokyo, drawn with its halls
    428705413,
    // A red tunnel of the Incredicoaster, drawn with its track
    182136186,
    // The Millennium Falcon's control tower and hangar, drawn in falcon-berth.ts
    991483090, 991488084, 991488085,
    // The domes, covered walks and stalls of Black Spire Outpost
    583817952, 589108568, 675355270, 675584609, 675685650, 700981538, 700981541, 675370511,
    736697289, 736697292, 675354664, 1105425781, 675354663, 705316172, 706587447, 694322088,
    675685391, 617512967, 675355267, 675355266, 675355268,
    // The gun turret and rocks round the queue of Rise of the Resistance
    704176364, 607524503, 700782181, 700782182, 700782183, 700782929,
    // The houses of Mickey, Minnie and Goofy, and parts of Donald's boat
    186539115, 185253879, 49884532, 188307537, 152963094, 153146832, 587354380, 603527585, 15635319,
    // The depot of Mickey's Toontown, its coaster's station, and the front of the El CapiTOON
    421940771, 107280551, 14558732, 186354935, 186354939,
    // Its food hall, drawn in toontown-theater.ts
    161308590, 133337114, 133337115,
    // Its western hills and the grocer's stand, which only the map calls plain buildings
    107280567, 185254144, 107280554,
    // The rocks behind Minnie's house, which are drawn with those hills
    333377470,
    // Pixar Pier's gateway and the Lamplight Lounge
    376306074, 376306342, 382827692, 382827707, 382827710, 107526370, 109688518, 123050069,
    123050070, 123050073, 174875004, 174875005, 174875008, 174859655, 327531407, 112293941,
    591497227,
    // The fountain kiosks in Paradise Bay, and its square viewing platforms
    107897079, 107897088, 107897105, 107897107, 107897109, 107897121, 304759996, 304759997,
    304760000, 304760057, 304760058, 362895637, 362895638,
    // Two sheds that the Incredicoaster's track runs through
    336943395, 583079124,
    // The banks beside Mountain Road, Jessie's Critter Carousel and a canopy inside it, Inside Out,
    // Poultry Palace, the wheel's station and the roofs of the Incredicoaster's station
    122098726, 121865045, 183946306, 332481161, 332534369, 332534371, 120639750, 122098718,
    107918245, 99409018, 150725489, 121870860, 339628293, 174425337, 122630262, 194882113,
    194882116, 580260275, 597967676,
    // The Little Mermaid's front, its rotunda, and the rides of Paradise Gardens
    337747257, 337422997, 337425009, 337426360, 337438794, 337663892, 49824831, 130351586,
    342771467, 109197839, 109197841, 108865231,
    // The gazebo that was demolished in 2026
    336272510,
    // The towers of San Fransokyo's bridge, and a canopy over its wharf
    1204304223, 1204304224, 120334119,
    // Cocina Cucamonga and the bar beside it
    49824674, 122091409, 122091410, 174875507, 311523767, 1193002692,
    // The hangar of Soarin' and the lookout beside it
    121865023, 312369808, 1085873689, 312369809, 346647759, 1085873685, 1085873686, 1085873687,
    1085873688, 590266315,
    // Grizzly River Run's mill, turntable, lift and covered bridge
    107526336, 154271978, 3694216, 333377091, 111949555,
    // The lookouts and camp circles of the Redwood Creek Challenge Trail
    107526269, 107526282, 120110008, 120110011, 414351135, 107920634, 107920636,
    // The Cadillac Range, Radiator Cap and the rocks between the racers' roads
    359510920, 753161663, 193659656, 193659657, 336453735, 336942663, 359512257, 359842133,
    359842217, 359842297, 360429512, 390183180, 390183181, 390292786, 390293360, 425620005,
    425620008, 739674534,
    // The queue of Radiator Springs Racers, its water tower and the knobs over the middle lane
    359510915, 170189359, 170564787, 170564788, 170564789, 359842085,
    // Flo's V8 Café, Ramone's, Radiator Springs Curios, Luigi's and the awning of the Cozy Cones
    337560481, 336245089, 336245091, 336449632, 336942164, 337560245, 337561731, 323939859,
    323944059, 323944060, 428705532, 113656586, 428705531, 336617702, 112392312, 173904076,
    113656587, 174883118, 755357932, 120588747,
    // The two sheds between the turntables of Mater's Jingle Jamboree
    336617704, 336617706,
    // The rocks at the tip of the beach beside Golden Zephyr
    339519639,
    // The Esplanade's ticket booths, kiosk and covers, and the entrance of California Adventure
    107526318, 107526229, 109184280, 1570236633, 672808818, 336959185, 337091631, 916399078,
    336767927, 916399077, 336767928,
    // The Sepulveda Building, Oswald's and the block south of the bridge
    168104572, 337262561, 152958298, 337262562, 150429464, 337090617, 337262560, 430701487,
    430700595,
    // The sheds behind them, and the Fountain Pump Room
    538858135, 538858136, 538858137, 538858138, 538858139, 538858140, 538858141, 174223908,
    888252796, 336940721, 336964132, 219057257,
    // The block beside the gate with its porch, the Five & Dime, Big Top Toys and Elias & Company
    336961461, 1052876668, 337090677, 337091202, 538857611, 432205356, 432205361, 123418192,
    337089260, 337089261,
    // The bridge that carries the monorail, and the wings, turret and porches of Carthay Circle
    121879031, 338063116, 338063109, 336940997, 336948504,
    // The ride tower of Avengers Campus with the halls at its foot
    123423747, 123423748, 123423749, 237074300, 237074302, 237074610, 243895847, 243895850,
    257735097, 313039853,
    // Hollywood Boulevard, its painted street, the theatres and the animation building
    49824967, 49825081, 109502889, 109502922, 118271470, 121783262, 121783269, 121783275, 127409412,
    127409413, 144283156, 155535359, 157291294, 159930598, 168831183, 168831184, 180775267,
    180775310, 184541144, 184541147, 184541148, 201074243, 432191220, 936424720, 938629954,
    // The backlot's stages, lounge, stalls and water tower
    49824919, 49824922, 49825084, 108865247, 109851479, 112132426, 121783266, 121783267, 121783270,
    121783271, 122090395, 127473695, 184540948, 188171538, 329418327, 591983295, 616726414,
    616751048, 616751050,
    // Avengers Campus: its workshop, canopies, headquarters, halls and stone court
    49824622, 49824626, 109972874, 556161039, 721810397, 721815747, 721815751, 721817344, 722376600,
    797193567, 839394793, 951809892, 951841620, 951841621, 951842062, 951842102, 951842103,
    951845315, 954775826, 980768332, 980768333, 980768334, 980768335, 980770821, 983088450,
    983735383, 983748360, 983358329, 1464488817,
    // The green arcade by Paradise Gardens' waterside, drawn in garden-dining.ts
    113662304, 113662307, 113662310,
    // The blue shade round Jessie's carousel, drawn in pier-midway.ts
    150725489,
    // The unfinished buildings south of it, and a hut where a wall stands now
    1463558969, 1520176666,
]);

// The footbridge to the turning platform of Grizzly River Run, clear of the rafts that pass its end.
export const CUT_BRIDGES: ReadonlyMap<number, Flat> = new Map([
    [277974285, [-16.05, 20.2, -16.1, 20.6, -15.2, 21.2, -15, 20.9, -15.8, 20.4, -15.86, 20.18]],
]);

// Canals so narrow that boats only fit between banks drawn to the nearest ten centimetres:
// Storybook Land's and "it's a small world"'s.
export const NARROW_CANALS: ReadonlySet<number> = new Set([1763405, 3536193]);

// Ponds cut back to the part that no road covers, as x, z, x, z.
export const CUT_PONDS: ReadonlyMap<number, Flat> = new Map([
    // Below the waterfall of Ornament Valley, whose far end is inside the bend of the winding road
    [
        169688360,
        [-7.2, 49.3, -7.05, 49.2, -6.8, 49.6, -7.2, 50.4, -7.4, 50.4, -7.6, 50.3, -7.4, 49.7],
    ],
]);

// Outlines cut back to what is drawn as a plain block, as x, z, x, z.
export const CUT_OUTLINES: ReadonlyMap<number, readonly Flat[]> = new Map([
    // Space Mountain's courtyard, up to the walls of the wings on either side of it
    [
        122744359,
        [
            [
                14.75, -27.4, 15.8, -27.6, 17, -27.5, 17.66, -26.8, 17.66, -24, 16.6, -23.1, 13.95,
                -24.2, 13.3, -26.1,
            ],
        ],
    ],
    [
        372931495,
        [
            [
                11, -24.8, 11.1, -26.1, 12.3, -28.6, 13.5, -28.2, 13.9, -28.6, 14.4, -28.5, 14.6,
                -27.8, 14.75, -27.4, 13.3, -26.1, 13.95, -24.2, 11.3, -23.5,
            ],
            [
                17.66, -26.1, 18.9, -26.7, 19.4, -26.4, 19.4, -25.8, 20.3, -25.3, 20.6, -25.3, 20.6,
                -25.5, 21.5, -24.9, 19, -20.7, 18.3, -19.8, 17.2, -19.1, 16.9, -19.6, 17.3, -21.2,
                16.6, -23.1, 17.66, -24,
            ],
        ],
    ],
    // The hangar at the queue of Rise of the Resistance, without the rock on either side
    [617512966, [[-34.4, -57.95, -33.45, -56.35, -30.95, -57.75, -31.5, -58.8]]],
    // The workshop inside the loop of Chip 'n' Dale's coaster, clear of its track
    [112306054, [[-3.3, -65.6, -3.3, -65.78, -2.45, -65.78, -2.6, -65.3]]],
    // The Wine Country Trattoria, without the trees north of its court
    [
        430885555,
        [
            [
                -11.5, 27.7, -9, 27.3, -8.2, 27.2, -7.3, 27, -7.2, 27.6, -7.4, 27.6, -7.3, 27.9,
                -8.5, 28.2, -8.5, 29.2, -11.2, 29.7, -11.4, 28.7, -12.4, 28.8, -12.6, 27.8,
            ],
        ],
    ],
    // Toy Story Midway Mania! and the arcade beside it, set back behind their seaside fronts
    [
        113878103,
        [
            [
                -25.69, 49.46, -23.12, 49.96, -23, 49.7, -22.4, 50, -22.2, 50.7, -21.8, 50.9, -22.5,
                52, -22.4, 52.6, -21.7, 53, -22, 53.6, -22.8, 53.8, -23.8, 53.3, -24.2, 52, -24,
                51.6, -25.5, 50.8, -26, 51.7, -28.4, 50.4, -28.4, 50.2, -29.3, 49.8, -29.7, 49.1,
                -29.4, 48.7, -29.14, 48.83, -27.29, 49.88, -26.7, 50, -26.5, 49.8, -26, 50.1,
            ],
        ],
    ],
    [
        122098731,
        [
            [
                -25.6, 49.5, -25.6, 49.7, -25.2, 49.9, -25, 49.7, -24.9, 49.66, -23.7, 50.2, -23.4,
                50.9, -23.6, 51.2, -24, 51, -23.9, 50.9, -24.2, 50.8, -24.3, 51.1, -23.3, 51.6,
                -23.1, 51.1, -22.7, 51.1, -22.4, 50.6, -22.5, 50.1, -23, 49.8, -23.1, 49.98, -24.9,
                49.64,
            ],
        ],
    ],
    [
        118424339,
        [
            [
                -29.3, 48.8, -29.7, 49.1, -30.2, 49, -30.4, 48.7, -31.8, 48.2, -32.1, 48.4, -33.1,
                47.9, -33.5, 47.5, -34.3, 46.3, -34.2, 46.3, -34.4, 45.9, -34.4, 45.4, -34.2, 45.2,
                -33.3, 45, -33.3, 45.1, -33.1, 45.1, -32.6, 45.8, -32.5, 46.2, -32.6, 46.4, -32.5,
                46.5, -32.3, 46.3, -31.6, 47, -31.75, 47.42,
            ],
        ],
    ],
    // Roger Rabbit's Car Toon Spin and Runaway Railway, set back behind their fronts
    [
        133337113,
        [
            [
                7.8, -72.8, 11.1, -72.8, 11.1, -66.8, 10.2, -65.72, 10.08, -65.6, 9.67, -65.95,
                9.26, -66.3, 8.85, -66.65, 9, -66.9, 9.2, -66.9, 9.2, -67.2, 8.1, -68.14, 8.08,
                -68.35, 7.99, -68.5, 7.99, -69.27, 7.5, -69.83, 7.26, -70.46, 7.26, -70.95, 8.1,
                -71, 8.1, -71.8, 7.8, -71.8,
            ],
        ],
    ],
    [
        987163640,
        [
            [
                4.9, -72.7, 4.9, -71.9, 5, -71.8, 4.9, -71.7, 5.3, -71.4, 5, -70.98, 5.9, -70.46,
                6.2, -70.6, 6.2, -70.4, 6.5, -70.45, 6.52, -71.1, 7.25, -71.12, 7.26, -70.98, 8.1,
                -71, 8.1, -71.8, 7.8, -71.8, 7.8, -72.8, 7.5, -72.8, 7.5, -73.6, 3, -73.6, 3, -73.3,
                2.8, -73.3, 2.8, -72.9, 2.6, -72.9, 2.6, -72.5, 3, -72.5, 3, -72.7,
            ],
        ],
    ],
    // The block beside Mickey's garden wall, and the hall behind the painted hill
    [
        185254144,
        [
            [
                -5.1, -69.2, -5, -69.2, -5.4, -69.1, -5.4, -69.3, -5.7, -69.5, -5.7, -69.6, -6.1,
                -69.6, -6.1, -70.7, -3.8, -70.7, -3.8, -70.36, -4.3, -70.4, -4.4, -70.1, -4.6,
                -70.1, -5.3, -69.6,
            ],
        ],
    ],
    [
        868763698,
        [
            [
                11.1, -78.3, -6, -78.3, -6, -74.7, -6.2, -74.7, -6.2, -73.6, -4.7, -73.6, -4.5,
                -73.9, -3.4, -73.9, -3.2, -73.6, 10.8, -73.6, 10.8, -77.2, 11.1, -77.3,
            ],
        ],
    ],
    // The block beside the village gate
    [
        583817954,
        [
            [
                -16.6, -56.5, -16.3, -57.3, -15.7, -57, -15.6, -57.3, -15.9, -57.9, -15.2, -58.3,
                -14.9, -57.75, -14.85, -56.9, -14.4, -56.3, -14.8, -55.9, -16, -56.3,
            ],
        ],
    ],
    // The ride building of Tiana's Bayou Adventure, without the hill in front of it
    [
        361504826,
        [
            [
                -38.3, -31.2, -38.3, -31.4, -41.1, -31.4, -41.1, -29.4, -42, -28.6, -40.9, -27.4,
                -40.3, -28, -38.3, -28,
            ],
        ],
    ],
    // Its hill, open in front for the pool at the foot of the drop
    [
        178238511,
        [
            [
                -35.8, -32.5, -35.9, -32.8, -35.2, -33.2, -34.8, -33.7, -34.6, -34.2, -34.1, -34.6,
                -33.6, -34.8, -33, -35, -32.1, -34.9, -31.9, -34, -30.6, -33.5, -30.1, -33.2, -30.5,
                -33, -30.3, -32.6, -31.1, -32.2, -31.2, -31.9, -31.6, -31.6, -32.2, -31.5, -32.9,
                -31.1, -33.7, -31, -34.9, -31.1, -35.4, -30.9, -35.9, -31.6, -38.2, -30.4, -38.2,
                -31.1, -36.4, -32,
            ],
        ],
    ],
    // The Haunted Mansion's ride building, without its passage under the railroad
    [
        178254960,
        [
            [
                -30.5, -25.1, -29.9, -25.4, -29.5, -26.1, -30.5, -27.5, -31.7, -29.2, -32.2, -30,
                -32.6, -29.8, -34.6, -30.7, -37.6, -28.8, -33.3, -22.3, -30.5, -24.2,
            ],
        ],
    ],
    // Indiana Jones Adventure's ride building, without the passage beneath its temple
    [
        824031782,
        [
            [
                -15.8, -20.8, -16.1, -21.5, -17.7, -18.1, -17.8, -16, -18.1, -15.7, -17.8, -15.5,
                -19.7, -12.4, -21.1, -12.4, -21.1, -12, -23.8, -12, -23.8, -11.3, -24.6, -11.3,
                -24.6, -11, -25.4, -11, -25.5, -11.6, -26.2, -11.6, -26.2, -11, -26.6, -11, -26.6,
                -4.8, -18, -4.8, -18, -11.1, -19.2, -11.1, -19.2, -12.1, -17.4, -15.1, -17.3, -17.9,
                -16.6, -19.4, -16.5, -19.3,
            ],
        ],
    ],
    // The ride building of Rise of the Resistance, back behind the face of the rock
    [
        607524502,
        [
            [
                -41, -61.5, -39.2, -58.5, -38.6, -57.55, -37.4, -57.55, -36.9, -58.65, -36, -59.3,
                -34.5, -59.3, -33.4, -58.7, -32.4, -59.35, -31.3, -59.7, -30.9, -60.55, -29.5,
                -60.65, -29.1, -61.6, -28.7, -62.7, -28, -63.1, -27.5, -63.1, -30.3, -67.8,
            ],
        ],
    ],
    // The show building of Radiator Springs Racers, behind the range and the two mouths of the road
    [
        753161662,
        [
            [
                -7, 54, -4.6, 54, -4.6, 54.1, -5.5, 54.1, -5.5, 54.7, -6, 54.7, -6, 57.3, 1.9, 57.2,
                1.9, 56.5, 3.1, 56.5, 4.6, 54.5, 3.2, 53.4, 1.8, 52.2, 1.8, 51.3, -2.9, 51.3, -2.9,
                51.6, -7, 51.6,
            ],
        ],
    ],
    // New Orleans Square's four blocks, set back behind their house fronts
    [
        11281957,
        [
            [
                -23.1, -23.3, -22.5, -22.7, -22.7, -21.9, -23.1, -21.7, -23.8, -21.75, -24.5, -22.6,
                -24.1, -22.8,
            ],
            [-24, -21.25, -23.1, -21.05, -23.1, -20.4, -23.5, -19.7, -23.6, -19.3, -24.45, -20.5],
            [
                -21.85, -23.7, -20.5, -23.65, -19.95, -23.1, -20.65, -22.2, -21.1, -22.25, -21.6,
                -21.4, -22.1, -21.55,
            ],
            [
                -18.55, -23.7, -18.2, -23.9, -17.5, -23.4, -17.9, -22.6, -20.2, -21.1, -20.6, -21.2,
                -21.2, -21, -22.3, -20.5, -22.5, -20.8, -21.7, -21.2, -21.1, -21.15, -19.95, -21.8,
                -20, -22.1,
            ],
        ],
    ],
]);

// Bridges with a height of their own, drawn with their lands.
export const RAISED_BRIDGES: ReadonlySet<number> = new Set([
    798262057, 794585390,
    // The racers' road over their queue and over itself
    730869353, 730869354, 730869355,
    // The Hungry Bear's zig-zag, and the catwalk under Big Thunder's track
    797752624, 799275775,
    // Tom Sawyer Island's suspension bridge, treehouse walk and Castle Rock stair
    798249863, 119090423, 126153829, 119021056,
    // The rope bridges of the Redwood Creek Challenge Trail
    794583287, 794583288, 794583289,
    // The landing inside the Grand Californian's own gate, drawn with its pergola
    651354001,
]);

// Bridges over water that are drawn one by one in river-bridges.ts.
export const TIMBER_BRIDGES: ReadonlySet<number> = new Set([
    // Frontierland's gate, the Big Thunder Trail and the barrel bridge
    565669439, 798248304, 798249861, 119090424,
    // The docks of the rafts and the Mark Twain
    824070459, 107902669, 395897520,
    // The bridge to Pixar Pier and its curved boardwalk
    798535379, 798534978,
    // The planked walk round Paradise Bay
    122742627, 113715797, 573768004, 573768005, 573768009,
    // The arched bridges of "it's a small world"
    798246933, 800149049,
    // San Fransokyo's bridge
    408072019,
    // Mountain Road, the way out of Grizzly River Run, its lift and the head of the Scenic Route
    651473873, 111936073, 437475727, 794584424, 651361684,
]);

// Bridges whose planks the map does not mention.
export const PLANK_BRIDGES: ReadonlySet<number> = new Set([
    // The Skipper’s Walk and its neighbour
    662247065, 798260691,
    // Tom Sawyer Island, Big Thunder Mountain's queue and the way to Winnie the Pooh
    798250021, 798251702, 798251704, 798251705, 799242304, 799242305, 795868945,
    // The Redwood Creek Challenge Trail's log decks
    794583282, 794583284, 794583286, 798532390, 798533002,
]);

// Alleys that the map shows as open to guests, and the closed island's rope bridge and rock stair.
export const BACKSTAGE_WAYS: ReadonlySet<number> = new Set([
    310706962, 358814103, 384305678, 119090423, 119021056,
    // The service lane between the Grand Californian and Soarin', which is no way into the park
    107907340, 826286434, 432719553, 826433608, 167295016, 826290860, 727614246,
    // The platform and ramps of Mickey's Toontown Depot, drawn with the raised railroad
    133728383, 133728398, 133728390, 133729049,
    // A path where Toontown's western hills stand
    1214704675,
    // Walks beside the middle of Pixar Pier's curved boardwalk, which one broad deck replaces
    174420557, 387948538, 591497224, 1476272892, 1476272893, 1476272894, 1452655387,
]);

// Bridges for cars at the edge of the resort, which are drawn as streets.
export const ROAD_BRIDGES: ReadonlySet<number> = new Set([
    799570230, 799572982, 799572983, 796236678,
]);

// Hills and rockwork that are mapped as buildings, with heights in map units.
export const MESA_WAYS: ReadonlyMap<number, { readonly kind: MesaKind; readonly height: number }> =
    new Map([
        // The hill under the salt dome of Tiana's Bayou Adventure
        [178238511, { kind: 'bayou', height: 1.05 }],
        // The rock field of Big Thunder Mountain
        [196827012, { kind: 'thunder', height: 0.42 }],
        // The hill over the Finding Nemo Submarine Voyage
        [134991863, { kind: 'lagoon', height: 0.45 }],
        // Castle Rock on Tom Sawyer Island
        [201225819, { kind: 'castlerock', height: 0.64 }],
    ]);

// Scenery that nobody has mapped, placed by eye.
export const EXTRA_PROPS: ResortMap['props'] = [
    { kind: 'rotunda', x: -19.1, z: 31.9, turn: 0, base: 0 },
];

// Gates and ends of walls that nobody has mapped, read off the aerial photograph.
// Trees that the aerial photograph shows a little way from where the map has them.
export const MOVED_TREES: readonly { readonly from: Point; readonly to: Point }[] = [
    // Beside the sign and the raised deck at the way in to Space Mountain
    { from: [17.3, -28.1], to: [17.05, -28.5] },
    { from: [16.2, -28.5], to: [16.05, -28.85] },
];

// Where the map runs a path through a wall, so that its corners there are left out.
export const WALLED_OFF: readonly { readonly at: Point; readonly reach: number }[] = [
    { at: [-25.3, 7.3], reach: 0.5 },
];

export const EXTRA_FENCES: readonly {
    readonly kind: FenceKind;
    readonly line: readonly Point[];
}[] = [
    // Between Downtown Disney and the Grand Californian's courtyard, beside World of Disney
    {
        kind: 'high',
        line: [
            [-26.4, 7.25],
            [-24.5, 7.25],
        ],
    },
    // Galaxy's Edge
    {
        kind: 'wall',
        line: [
            [-13.85, -61.69],
            [-15.1, -61.7],
        ],
    },
    {
        kind: 'wall',
        line: [
            [-39.21, -55.0],
            [-39.17, -54.6],
        ],
    },
    // Between Big Thunder and Fantasyland, and behind Frontierland
    {
        kind: 'wall',
        line: [
            [-6.95, -49.31],
            [-6.55, -48.99],
        ],
    },
    {
        kind: 'wall',
        line: [
            [-10.76, -38.21],
            [-11.05, -37.95],
        ],
    },
    // Beside Main Street and New Orleans Square
    // Hollywood Land
    {
        kind: 'wall',
        line: [
            [8.89, 8.25],
            [8.89, 9.0],
        ],
    },
    {
        kind: 'wall',
        line: [
            [19.24, 9.05],
            [20.06, 10.26],
        ],
    },
    {
        kind: 'wall',
        line: [
            [19.73, 12.45],
            [19.69, 12.9],
        ],
    },
    // Avengers Campus, and the yard between the Ancient Sanctum and the Cozy Cone Motel
    {
        kind: 'wall',
        line: [
            [14.37, 23.79],
            [14.5, 24.05],
        ],
    },
    {
        kind: 'wall',
        line: [
            [-0.4, 24.82],
            [0.05, 24.83],
        ],
    },
    {
        kind: 'wall',
        line: [
            [21.0, 25.3],
            [20.6, 25.6],
        ],
    },
    {
        kind: 'wall',
        line: [
            [5.6, 29.7],
            [5.4, 30.05],
        ],
    },
    {
        kind: 'wall',
        line: [
            [6.08, 29.9],
            [6.7, 30.45],
        ],
    },
    {
        kind: 'wall',
        line: [
            [6.6, 33.55],
            [6.95, 32.75],
        ],
    },
];
