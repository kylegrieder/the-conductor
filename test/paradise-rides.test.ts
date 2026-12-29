import { Box3, InstancedMesh, Matrix4, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { RIDES } from '../shared/rides';
import { goldenZephyr } from '../page/scene/golden-zephyr';
import { jumpinJellyfish } from '../page/scene/jumpin-jellyfish';
import { createUniforms } from '../page/scene/materials';
import { createProps } from '../page/scene/props';
import { sillySwings } from '../page/scene/silly-swings';
import { TOWERS } from '../page/scene/swings-deck';
import { createWaterfront } from '../page/scene/waterfront-lands';
import { createWhirls, type Whirl } from '../page/scene/whirl';
import { RESORT } from './map-fixture';
import { firstHit, sceneryOf } from './sweep';

const uniforms = createUniforms();
const models = sceneryOf(createWaterfront(RESORT, uniforms), createProps(RESORT, uniforms));
const RIDES_HERE = [sillySwings, goldenZephyr, ...jumpinJellyfish];

function build(whirl: Whirl) {
    const rides = createWhirls([whirl], uniforms);
    const parts: InstancedMesh[] = [];
    rides.object.traverse((part) => {
        if (part instanceof InstancedMesh) parts.push(part);
    });
    const id = RIDES.find(({ name }) => name === whirl.ride)?.id ?? '';
    return { rides, parts, shut: () => rides.show([{ id, kind: 'closed' }]) };
}

// Every copy of a part where it stands in the park.
function placesOf(part: InstancedMesh, [x, z]: Whirl['at']): readonly Matrix4[] {
    return Array.from({ length: part.count }, (_, i) => {
        const place = new Matrix4();
        part.getMatrixAt(i, place);
        return place.premultiply(new Matrix4().makeTranslation(x, 0, z));
    }).filter((place) => place.determinant() !== 0);
}

function lowestOf(part: InstancedMesh, at: Whirl['at']): number {
    part.geometry.computeBoundingBox();
    const box = part.geometry.boundingBox ?? new Box3();
    return Math.min(...placesOf(part, at).map((place) => box.clone().applyMatrix4(place).min.y));
}

// Where the edges of a ride's vehicles cut through anything that stands still.
function struck(whirl: Whirl, parts: readonly InstancedMesh[]): readonly string[] {
    const [from, to] = [new Vector3(), new Vector3()];
    return parts.flatMap((part) => {
        const position = part.geometry.getAttribute('position');
        const corners = part.geometry.index?.array ?? [];
        return placesOf(part, whirl.at).flatMap((place) => {
            const found: string[] = [];
            for (let i = 0; i < corners.length; i += 3) {
                from.fromBufferAttribute(position, corners[i] ?? 0).applyMatrix4(place);
                to.fromBufferAttribute(position, corners[i + 1] ?? 0).applyMatrix4(place);
                const reach = from.distanceTo(to);
                const met = firstHit(models, from, to.sub(from), reach);
                if (met) found.push(`${part.name} ${met.toArray().map((n) => n.toFixed(2))}`);
            }
            return found;
        });
    });
}

// Where a rider's feet would be inside the roof of a tower at the edge of the swings' deck.
function inTowers(parts: readonly InstancedMesh[], at: Whirl['at']): number {
    const corner = new Vector3();
    return parts.reduce((sum, part) => {
        const position = part.geometry.getAttribute('position');
        for (const place of placesOf(part, at))
            for (let i = 0; i < position.count; i++) {
                corner.fromBufferAttribute(position, i).applyMatrix4(place);
                const under = corner.y < 0.945;
                if (
                    under &&
                    TOWERS.some(({ at: [x, , z] }) => Math.hypot(corner.x - x, corner.z - z) < 0.2)
                )
                    sum++;
            }
        return sum;
    }, 0);
}
const vehicles = (parts: readonly InstancedMesh[]) =>
    parts.filter(({ name }) => !/canopy|frame/.test(name));

describe.each(RIDES_HERE.map((whirl) => [whirl.parts[0]?.name ?? '', whirl] as const))(
    'the ride with the %s',
    (_, whirl) => {
        it('has guests aboard while it runs, and none once it closes', () => {
            const { rides, parts, shut } = build(whirl);
            const aboard = () =>
                parts
                    .filter(({ name }) => name.endsWith('riders'))
                    .flatMap((part) => placesOf(part, whirl.at)).length;
            rides.move(20);
            expect(aboard()).toBeGreaterThan(5);
            shut();
            expect(aboard()).toBe(0);
        });

        it('empties even when it closes between two runs', () => {
            const { rides, parts, shut } = build(whirl);
            rides.move(whirl.cycle.run - whirl.into + 1);
            shut();
            const riders = parts.filter(({ name }) => name.endsWith('riders'));
            expect(riders.flatMap((part) => placesOf(part, whirl.at))).toEqual([]);
        });

        it('comes to rest low over its deck, but not in it', () => {
            const { parts, shut } = build(whirl);
            shut();
            const deck = whirl.ride.startsWith('Jumpin') ? 0.02 : 0.42;
            for (const part of vehicles(parts).filter(({ name }) => !name.endsWith('riders')))
                if (!/jellyfish$/.test(part.name)) {
                    expect(lowestOf(part, whirl.at)).toBeGreaterThan(deck);
                    expect(lowestOf(part, whirl.at)).toBeLessThan(deck + 0.2);
                }
        });

        it('strikes nothing around it, at rest or in flight', () => {
            const { rides, parts } = build(whirl);
            const { run, rest } = whirl.cycle;
            const found = new Set<string>();
            for (let at = 0; at < run + rest; at += 6.7) {
                rides.move(at);
                for (const hit of struck(whirl, vehicles(parts))) found.add(hit);
            }
            expect([...found].slice(0, 12)).toEqual([]);
        });
    },
);

describe('the riders of the Silly Symphony Swings', () => {
    it('pass over the towers at the edge of the deck', () => {
        const { rides, parts } = build(sillySwings);
        let found = 0;
        for (let at = 0; at < sillySwings.cycle.run; at += 0.2) {
            rides.move(at);
            found += inTowers(vehicles(parts), sillySwings.at);
        }
        expect(found).toBe(0);
    });
});
