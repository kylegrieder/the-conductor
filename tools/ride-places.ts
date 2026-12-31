import type { RidePlaces } from './build-map';

// Where each ride's queue starts, read off OpenStreetMap's queues and paths and the aerial photograph.
export const RIDE_PLACES: RidePlaces = {
    // Tom Sawyer Island
    '07952343-3498-404b-8337-734de9a185c1': { at: [-23.4, -28.3] },
    // Big Thunder Mountain
    '0de1413a-73ee-46cf-af2e-c491cc7c7d3b': { at: [-13.2, -36.8] },
    // Enchanted Tiki Room
    '106c1e5a-a5e7-42d7-96ab-bc100d8faf71': { at: [-6.6, -28.6] },
    // Jungle Cruise
    '1b83fda8-d60e-48e4-9a3d-90ddcbcd1001': { at: [-9.3, -26.9] },
    // Autopia
    '1da85181-bf0f-4ccc-b98e-243142f7347b': { at: [27.1, -38.6] },
    // Indiana Jones Adventure
    '2aedc657-1ee2-4545-a1ce-14753f28cc66': { at: [-12.5, -25.7] },
    // Rise of the Resistance
    '34b1d70f-11c4-42df-935e-d5582c9f1a8e': { at: [-38.4, -52.2] },
    // it's a small world
    '3638ac09-9fce-4a43-8c79-8ebbe17afce2': { at: [11, -58.3] },
    // Snow White's Enchanted Wish
    '4f0053e7-b8db-4833-b02f-35e1c91b4523': { at: [-0.2, -43.9] },
    // Winnie the Pooh
    '52a8ef64-d54c-4974-883f-027c3026e3f1': { at: [-37.8, -36.6] },
    // Disneyland Monorail
    '56d0bd6d-5106-4420-8f60-0005475c04c3': { at: [20.5, -39.4] },
    // Gadgetcoaster
    '59647168-d239-4161-8b24-92eb128e96fb': { at: [-3.4, -69] },
    // Canoes
    '5bd95ae8-181d-449c-8f04-a621e2448961': { at: [-28, -36.9] },
    // Nemo Submarine
    '64d44aaa-6857-4693-b24b-bcff6c6dcfa1': { at: [19.1, -39.9] },
    // Astro Orbitor
    '6c225598-91c9-44a3-95e2-7c423475db61': { at: [5, -33.2] },
    // Mark Twain Riverboat
    '6c30d5b0-8c0a-406f-9258-0b6c55d4a5e4': { at: [-13.4, -35] },
    // Roger Rabbit's Car Toon Spin
    '6ce9cdd1-0a43-459e-83cd-f4cace9cfa7b': { at: [7.2, -67.9] },
    // Pirates of the Caribbean
    '82aeb29b-504a-416f-b13f-f41fa5b766aa': { at: [-17.1, -26.4] },
    // Buzz Lightyear Astro Blasters
    '88197808-3c56-4198-a5a4-6066541251cf': { at: [10.9, -34.3] },
    // Casey Jr. Circus Train
    '8e686e4c-f3db-4d9c-a185-2d54b1fa8899': { at: [-1.5, -51.3] },
    // Pinocchio's Daring Journey
    '90ee50d4-7cc9-4824-b29d-2aac801acc29': { at: [-0.9, -46.2] },
    // Space Mountain, clear of its sign
    '9167db1d-e5e7-46da-a07f-ae30a87bc4c4': { at: [18.3, -27.8] },
    // Mr. Toad's Wild Ride
    '9d401ad3-49b2-469f-ac73-93eb429428fb': { at: [1.8, -46.2] },
    // Alice in Wonderland
    'a07f3110-013e-43bb-a182-e66bb8b5e28d': { at: [7.3, -46.9] },
    // Tiana's Bayou Adventure
    'a9076acd-7630-4bad-a8da-e6bd689ddcac': { at: [-29, -32.4] },
    // Millennium Falcon
    'b2c2549c-e9da-4fdd-98ea-1dcff596fed7': { at: [-20.5, -63.15] },
    // Peter Pan's Flight
    'c23af6ba-8515-406a-8a48-d0818ba0bfc9': { at: [1, -44.9] },
    // Storybook Land Canal Boats
    'cb929138-d77a-4dd2-983c-f651bbd1bd92': { at: [4.3, -50] },
    // Star Tours
    'cc718d11-fa15-44ee-87d0-ded989ad61bc': { at: [11.4, -32.8] },
    // Dumbo the Flying Elephant
    'cc980e8e-192f-48b6-848c-27784084e54b': { at: [-0.4, -50] },
    // Runaway Railway
    'cd670bff-81d1-4f34-8676-7bafdf49220a': { at: [5.1, -70.1] },
    // Mad Tea Party
    'e0cfed11-96d7-40f3-907f-5cfed172592a': { at: [7.5, -49.2] },
    // Adventureland Treehouse
    'e27b1db8-9ec9-4f8b-9ca6-fd6377de66ee': { at: [-14.9, -25] },
    // King Arthur Carrousel
    'f7904912-3f08-4563-b99e-fd59f43cc9f2': { at: [1.6, -48.7] },
    // Matterhorn Bobsleds
    'faaa8be9-cc1e-4535-ac20-04a535654bd0': { at: [9.4, -48.8] },
    // Haunted Mansion
    'ff52cb64-c1d5-4feb-9d43-5dbd429bac81': { at: [-26.6, -28.2] },
    // Golden Zephyr
    '10a5fc6f-5ad3-414b-9bdd-e6bae097b6ad': { at: [-30.1, 33.3] },
    // WEB SLINGERS
    '2295351d-ce6b-4c04-92d5-5b416372c5b5': { at: [1.3, 26.2] },
    // Jessie's Critter Carousel
    '388ad3f1-5cf5-4a9d-8d0e-6dfb817d7822': { at: [-20.1, 49] },
    // Monsters, Inc.
    '40524fba-5d84-49e7-9204-f493dbe2d5a4': { at: [17.3, 9.6] },
    // Mater's Jingle Jamboree
    '46097afe-a1ea-4807-93d3-14d14f36e55f': { at: [-2.4, 30.6] },
    // Pixar Pal-A-Round
    '4ca6cdbf-4c5f-45bf-b0dc-db83393ec208': { at: [-30, 46.1] },
    // Silly Symphony Swings
    '4f5b28d0-b78e-482b-8e2e-1f90756d6220': { at: [-35.7, 37.4] },
    // Incredicoaster
    '5d07a2b1-49ca-4de7-9d32-6d08edf69b08': { at: [-17.1, 49.7] },
    // Inside Out
    '6d876f4c-c3ff-4ae3-a2d8-d4b831e1039b': { at: [-34.3, 43.6] },
    // Soarin’
    '77f205a4-d482-4d91-a5ff-71e54a086ad2': { at: [-9.6, 10.9] },
    // Luigi's Joy to the Whirl
    '7a09a2f0-e226-4f3e-86f8-2598ab67ec44': { at: [6.2, 37.6] },
    // Toy Story Midway Mania!
    '86ab3069-110d-49c5-a7e7-29ddf28695a6': { at: [-25.9, 48.9] },
    // Mickey's PhilharMagic
    '8f586a2f-cef5-46d3-b822-fd622c4e9e33': { at: [9.7, 15.5] },
    // Grizzly River Run
    'b1d285a7-2444-4a7c-b7bb-d2d4d6428a85': { at: [-18.5, 17.7] },
    // Guardians of the Galaxy
    'b7678dab-5544-48d5-8fdc-c1a0127cfbcd': { at: [16.8, 24.5] },
    // Radiator Springs Racers
    'c60c768b-3461-465c-8f4f-b44b087506fc': { at: [3.2, 43.2] },
    // Jumpin' Jellyfish
    'c8a4b7b1-c1b2-4dfe-b73c-4e834b4a73db': { at: [-33.3, 33.3] },
    // Redwood Creek Challenge Trail
    'c9803366-6f37-4406-82af-7692357e3ca9': { at: [-22, 23.8] },
    // Little Mermaid
    'e1fbc7a1-2cd1-4282-b373-ac11d9d9d38a': { at: [-22.4, 33.3] },
    // Goofy's Sky School
    'f44a5072-3cda-4c7c-8574-33ad09d16cca': { at: [-35.4, 31.8] },
};
