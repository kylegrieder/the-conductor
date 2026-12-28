import type { MiniPark } from './packed-park';
import type { Cube } from './quads';

interface Loop {
    readonly length: number;
    at(distance: number): readonly [x: number, z: number];
}

// Runs round a closed line at an even pace, whatever the spacing of its points.
export function loopOf(line: readonly number[]): Loop {
    const points = Array.from({ length: line.length / 2 }, (_, i) => {
        return [line[i * 2] ?? 0, line[i * 2 + 1] ?? 0] as const;
    });
    let length = 0;
    const legs = points.map((from, i) => {
        const to = points[(i + 1) % points.length] ?? from;
        const leg = { from, to, start: length, long: Math.hypot(to[0] - from[0], to[1] - from[1]) };
        length += leg.long;
        return leg;
    });
    return {
        length,
        at(distance) {
            const along = ((distance % length) + length) % length;
            const leg = legs.findLast(({ start }) => start <= along);
            if (!leg) return [0, 0];
            const share = leg.long ? (along - leg.start) / leg.long : 0;
            const { from, to } = leg;
            return [from[0] + (to[0] - from[0]) * share, from[1] + (to[1] - from[1]) * share];
        },
    };
}

interface Train {
    readonly loop: Loop;
    readonly speed: number;
    readonly trains: number;
    readonly height: number;
    readonly size: number;
    readonly cars: readonly number[];
}

const WHEEL = { cabins: 16, radius: 5.5, speed: 0.25, colours: [0xf6f6f1, 0xe8453c, 0xf2c13c] };

export function createMovers(park: MiniPark): (seconds: number) => readonly Cube[] {
    const trains: readonly Train[] = [
        {
            loop: loopOf(park.railroad),
            speed: 2,
            trains: 4,
            height: 1,
            size: 1.1,
            cars: [0x23262e, 0xd23c32, 0xf0c04a, 0xd23c32],
        },
        {
            loop: loopOf(park.monorail),
            speed: 5,
            trains: 2,
            height: 2.4,
            size: 1,
            cars: [0x3f7fe0, 0xf4f8ff, 0x3f7fe0, 0xf4f8ff, 0x3f7fe0],
        },
        {
            loop: loopOf(park.coaster),
            speed: 9,
            trains: 2,
            height: 3,
            size: 1,
            cars: [0xe8453c, 0xf2c13c, 0xe8453c],
        },
    ];

    function carsAt(seconds: number): readonly Cube[] {
        return trains.flatMap(({ loop, speed, trains: count, height, size, cars }) =>
            Array.from({ length: count }, (_, train) => {
                const front = seconds * speed + (train * loop.length) / count;
                return cars.map((colour, car) => {
                    const [x, z] = loop.at(front - car * size);
                    return { at: [x, height, z] as const, size, colour };
                });
            }).flat(),
        );
    }

    function wheelAt(seconds: number): readonly Cube[] {
        const [x = 0, z = 0] = park.wheel;
        const { cabins, radius, speed, colours } = WHEEL;
        const middle = radius + 0.8;
        const rim = Array.from({ length: cabins }, (_, i) => {
            const angle = seconds * speed + (i / cabins) * Math.PI * 2;
            const at = [
                x + Math.cos(angle) * radius,
                middle + Math.sin(angle) * radius,
                z,
            ] as const;
            return { at, size: 1.4, colour: colours[i % colours.length] ?? 0xffffff };
        });
        return [...rim, { at: [x, middle, z], size: 2.4, colour: 0xf2c13c }];
    }

    // The monorail and the trains run past the edge of what is drawn, and must not fly there.
    const isOnLand = ({ at: [x, , z] }: Cube): boolean => {
        const [column, row] = [Math.floor(x), Math.floor(z)];
        const inside = column >= 0 && column < park.columns;
        return inside && (park.kinds[row * park.columns + column] ?? 'nothing') !== 'nothing';
    };

    return (seconds) => [...carsAt(seconds).filter(isOnLand), ...wheelAt(seconds)];
}
