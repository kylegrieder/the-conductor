export type FactKind = 'land' | 'attraction';

// A date as exactly as it is known: a day as 1955-07-17, only a year, or the years in dispute.
export type KnownDate = string;

export interface Fact {
    readonly id: string;
    readonly name: string;
    readonly kind: FactKind;
    readonly was: string;
    readonly opened: KnownDate;
    readonly closed: KnownDate | 'still here';
    readonly now: string;
}

const FIRST_DAY = '1955-07-17';
const STILL = 'still here';

// Dates come from Wikipedia, D23 and Yesterland, and show no more than those agree on.
export const LANDS: readonly Fact[] = [
    {
        id: 'main-street',
        name: 'Main Street, U.S.A.',
        kind: 'land',
        was: 'A small American town of about 1900, with horse-drawn streetcars and a silent cinema.',
        opened: FIRST_DAY,
        closed: STILL,
        now: 'The same street, with many of its first buildings.',
    },
    {
        id: 'adventureland',
        name: 'Adventureland',
        kind: 'land',
        was: 'A short row of thatched and tin-roofed shops beside a single ride, the Jungle Cruise.',
        opened: FIRST_DAY,
        closed: STILL,
        now: 'Adventureland, which has since gained the Tiki Room, a treehouse and Indiana Jones.',
    },
    {
        id: 'frontierland',
        name: 'Frontierland',
        kind: 'land',
        was: 'A log stockade opened on to the river and a bare desert crossed by stagecoaches, wagons and mules.',
        opened: FIRST_DAY,
        closed: STILL,
        now: 'Frontierland, with Big Thunder Mountain where the desert was.',
    },
    {
        id: 'fantasyland',
        name: 'Fantasyland',
        kind: 'land',
        was: 'A castle courtyard dressed as a medieval tournament, with striped canopies and pennants.',
        opened: FIRST_DAY,
        closed: STILL,
        now: 'The storybook village that replaced the tournament fronts in 1983.',
    },
    {
        id: 'tomorrowland',
        name: 'Tomorrowland',
        kind: 'land',
        was: 'A look ahead to 1986 in white halls, many of them filled with exhibits by American companies.',
        opened: FIRST_DAY,
        closed: STILL,
        now: 'Tomorrowland, rebuilt in 1967 and again in 1998.',
    },
];

export const ATTRACTIONS: readonly Fact[] = [
    {
        id: 'station',
        name: 'Main Street Station',
        kind: 'attraction',
        was: 'The stop for the passenger train of yellow coaches, which went all the way round without calling at Frontierland.',
        opened: FIRST_DAY,
        closed: STILL,
        now: 'Main Street Station of the Disneyland Railroad.',
    },
    {
        id: 'castle',
        name: 'Sleeping Beauty Castle',
        kind: 'attraction',
        was: 'The way into Fantasyland, 77 feet tall. Its walk-through scenes did not open until April 1957.',
        opened: FIRST_DAY,
        closed: STILL,
        now: 'The same castle, in brighter colors.',
    },
    {
        id: 'carrousel',
        name: 'King Arthur Carrousel',
        kind: 'attraction',
        was: 'A carrousel just behind the castle, with horses in brown, tan, gray, black and white.',
        opened: FIRST_DAY,
        closed: STILL,
        now: 'An open courtyard. The carrousel was moved further back in 1982 and 1983.',
    },
    {
        id: 'peter-pan',
        name: "Peter Pan's Flight",
        kind: 'attraction',
        was: 'A ride in flying ships over London and Never Land, behind a tournament canopy.',
        opened: FIRST_DAY,
        closed: STILL,
        now: "Peter Pan's Flight.",
    },
    {
        id: 'mr-toad',
        name: "Mr. Toad's Wild Ride",
        kind: 'attraction',
        was: 'A reckless drive in a small motorcar, in the same hall as Peter Pan.',
        opened: FIRST_DAY,
        closed: STILL,
        now: "Mr. Toad's Wild Ride.",
    },
    {
        id: 'snow-white',
        name: "Snow White's Adventures",
        kind: 'attraction',
        was: 'A dark ride past the witch, in the hall across from Peter Pan.',
        opened: FIRST_DAY,
        closed: STILL,
        now: "Snow White's Enchanted Wish.",
    },
    {
        id: 'club-theater',
        name: 'Mickey Mouse Club Theater',
        kind: 'attraction',
        was: 'A cinema that showed Disney cartoons, at the far end of the western hall.',
        opened: '1955-08-27',
        closed: '1981',
        now: "Pinocchio's Daring Journey, since 1983.",
    },
    {
        id: 'tea-party',
        name: 'Mad Tea Party',
        kind: 'attraction',
        was: 'Spinning teacups directly behind the carrousel.',
        opened: FIRST_DAY,
        closed: STILL,
        now: 'The carrousel. The teacups moved to the east in the rebuilding of 1983.',
    },
    {
        id: 'dumbo',
        name: 'Dumbo Flying Elephants',
        kind: 'attraction',
        was: 'Ten gray elephants that circled in the air, open a month after the park.',
        opened: '1955-08-16',
        closed: STILL,
        now: 'Dumbo still flies, on a newer machine a little further east.',
    },
    {
        id: 'pirate-ship',
        name: 'Chicken of the Sea Pirate Ship',
        kind: 'attraction',
        was: 'A restaurant in a galleon with striped sails, afloat in a plain round pond.',
        opened: '1955-08-29',
        closed: '1982',
        now: 'Dumbo the Flying Elephant, which moved to this corner in 1983.',
    },
    {
        id: 'casey-jr',
        name: 'Casey Jr. Circus Train',
        kind: 'attraction',
        was: 'A small circus train that ran over bare banks, with none of the tiny villages yet.',
        opened: '1955-07-31',
        closed: STILL,
        now: 'Casey Jr., now among the villages of Storybook Land.',
    },
    {
        id: 'canal-boats',
        name: 'Canal Boats of the World',
        kind: 'attraction',
        was: 'Motorboats past unplanted banks. By the end of the year it was shut for rebuilding.',
        opened: FIRST_DAY,
        closed: '1955',
        now: 'Storybook Land Canal Boats, which opened in June 1956.',
    },
    {
        id: 'circus',
        name: 'Mickey Mouse Club Circus',
        kind: 'attraction',
        was: 'A real circus in a striped tent, which lasted for one holiday season.',
        opened: '1955-11-24',
        closed: '1956-01-08',
        now: 'The ground near the Matterhorn, which was built in 1959.',
    },
    {
        id: 'clock',
        name: 'Clock of the World',
        kind: 'attraction',
        was: 'A clock shaped like an hourglass, which told the time anywhere on Earth.',
        opened: FIRST_DAY,
        closed: '1966',
        now: 'The wide way into Tomorrowland from the hub.',
    },
    {
        id: 'moonliner',
        name: 'TWA Moonliner',
        kind: 'attraction',
        was: 'A rocket about 76 feet tall, painted for the airline TWA, that stood taller than anything else nearby.',
        opened: FIRST_DAY,
        closed: '1966 or 1967',
        now: 'A smaller copy has stood close by since 1998.',
    },
    {
        id: 'rocket-to-the-moon',
        name: 'Rocket to the Moon',
        kind: 'attraction',
        was: 'A make-believe flight round the Moon, shown in two round theaters.',
        opened: '1955-07-22',
        closed: '1966-09-05',
        now: 'Alien Pizza Planet, in the building that followed it.',
    },
    {
        id: 'flight-circle',
        name: 'Flight Circle',
        kind: 'attraction',
        was: 'A fenced ring where hobbyists flew model planes on wires, raced model cars and sailed model boats.',
        opened: '1955',
        closed: '1965 or 1966',
        now: 'Open ground in the middle of Tomorrowland.',
    },
    {
        id: 'circarama',
        name: 'Circarama, U.S.A.',
        kind: 'attraction',
        was: 'A film shown on a full ring of screens, with the audience standing in the middle.',
        opened: '1955',
        closed: '1997',
        now: 'Buzz Lightyear Astro Blasters.',
    },
    {
        id: 'autopia',
        name: 'Autopia',
        kind: 'attraction',
        was: 'Small gasoline cars on a miniature freeway, before America had many real ones.',
        opened: FIRST_DAY,
        closed: STILL,
        now: 'Autopia, whose present roads date from 2000.',
    },
    {
        id: 'phantom-boats',
        name: 'Phantom Boats',
        kind: 'attraction',
        was: 'Finned motorboats on a lagoon at the back of Tomorrowland.',
        opened: '1955',
        closed: '1956',
        now: 'The lagoon of Finding Nemo Submarine Voyage.',
    },
    {
        id: 'golden-horseshoe',
        name: 'Golden Horseshoe',
        kind: 'attraction',
        was: 'A saloon with a stage show that ran until 1986.',
        opened: FIRST_DAY,
        closed: STILL,
        now: 'The Golden Horseshoe.',
    },
    {
        id: 'mark-twain',
        name: 'Mark Twain',
        kind: 'attraction',
        was: 'A paddle steamer that went round an island nobody could visit yet.',
        opened: FIRST_DAY,
        closed: STILL,
        now: 'The Mark Twain Riverboat, on a river that has since been shortened.',
    },
    {
        id: 'keel-boats',
        name: 'Mike Fink Keel Boats',
        kind: 'attraction',
        was: 'Two small river boats that had opened on Christmas Day, six days earlier.',
        opened: '1955-12-25',
        closed: '1997',
        now: 'The Rivers of America, where they no longer run.',
    },
    {
        id: 'stagecoach',
        name: 'Stagecoach and wagons',
        kind: 'attraction',
        was: 'Horse-drawn coaches and covered wagons that carried guests across the bare desert.',
        opened: '1955',
        closed: '1959 or 1960',
        now: 'The land around Big Thunder Mountain Railroad.',
    },
    {
        id: 'mule-pack',
        name: 'Mule Pack',
        kind: 'attraction',
        was: 'A string of mules that carried guests along winding trails.',
        opened: '1955',
        closed: '1973',
        now: 'Big Thunder Mountain Railroad, since 1979.',
    },
    {
        id: 'indian-village',
        name: 'Indian Village',
        kind: 'attraction',
        was: 'Tepees near Adventureland, where Native Americans danced for guests. It moved up the river in 1956.',
        opened: '1955',
        closed: '1971',
        now: 'New Orleans Square.',
    },
    {
        id: 'frontierland-station',
        name: 'Frontierland Station',
        kind: 'attraction',
        was: 'The only stop of the freight train, whose passengers rode in cattle cars and gondolas.',
        opened: FIRST_DAY,
        closed: STILL,
        now: 'New Orleans Square Station.',
    },
    {
        id: 'jungle-cruise',
        name: 'Jungle Cruise',
        kind: 'attraction',
        was: 'Boats along a tropical river whose trees had only just been planted.',
        opened: FIRST_DAY,
        closed: STILL,
        now: 'The Jungle Cruise.',
    },
    {
        id: 'hotel',
        name: 'Disneyland Hotel',
        kind: 'attraction',
        was: 'Low blocks of rooms among lawns and orange trees, across West Street from the park.',
        opened: '1955-10-05',
        closed: '1999',
        now: 'Downtown Disney. The hotel lives on in newer towers behind it.',
    },
    {
        id: 'parking-lot',
        name: 'Parking lot',
        kind: 'attraction',
        was: 'About 100 acres for cars, on what had been orange groves a year and a half earlier.',
        opened: FIRST_DAY,
        closed: '1998',
        now: 'Disney California Adventure, which opened in 2001.',
    },
];

export const FACTS: readonly Fact[] = [...LANDS, ...ATTRACTIONS];

const DAY = new Intl.DateTimeFormat('en-US', { dateStyle: 'long', timeZone: 'UTC' });

export function dateText(date: KnownDate): string {
    if (date === STILL) return 'Still here';
    if (!/^\d{4}-\d\d-\d\d$/.test(date)) return date;
    return DAY.format(new Date(`${date}T00:00:00Z`));
}
