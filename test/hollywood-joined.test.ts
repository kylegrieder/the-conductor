import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { addCampusDetails } from '../page/scene/campus-details';
import { addCampusHalls } from '../page/scene/campus-halls';
import { addHeadquarters } from '../page/scene/campus-headquarters';
import { addCampusWorks } from '../page/scene/campus-works';
import { addDoorPile } from '../page/scene/door-pile';
import { addGuardiansTower } from '../page/scene/guardians-tower';
import { addHollywoodArches, ARCHES } from '../page/scene/hollywood-arch';
import { addHollywoodBacklot } from '../page/scene/hollywood-backlot';
import { addHollywoodBoulevard } from '../page/scene/hollywood-boulevard';
import { addHyperionTheater } from '../page/scene/hyperion-theater';
import type { Pieces } from '../page/scene/pieces';
import { addStoneCourt } from '../page/scene/stone-court';
import { addWebWorkshop } from '../page/scene/web-workshop';
import { flickering, floating, partsOf } from './parts';

const MODELS: readonly (readonly [string, (pieces: Pieces) => void])[] = [
    ['boulevard', addHollywoodBoulevard],
    ['arches', addHollywoodArches],
    ['theatre and its painted sky', addHyperionTheater],
    ['backlot', addHollywoodBacklot],
    ['painted wall', addDoorPile],
    ['tower', addGuardiansTower],
    ['headquarters', addHeadquarters],
    ['workshop and its gantry', addWebWorkshop],
    ['halls', addCampusHalls],
    ['stone court', addStoneCourt],
    ['building site', addCampusWorks],
    [
        'details on the campus walls',
        (pieces) =>
            [addWebWorkshop, addCampusHalls, addCampusDetails].forEach((add) => add(pieces)),
    ],
];

describe('the models of Hollywood Land and Avengers Campus', () => {
    it.each(MODELS)('have no part that hangs in mid-air: %s', (_, draw) => {
        const parts = partsOf(draw);
        expect(parts.length).toBeGreaterThan(20);
        const spots = floating(parts).map(({ box }) =>
            box
                .getCenter(new Vector3())
                .toArray()
                .map((n) => +n.toFixed(2)),
        );
        expect(spots).toEqual([]);
    });

    it.each(MODELS)('have no two colours in one plane: %s', (_, draw) => {
        expect(flickering(partsOf(draw), 0.02)).toEqual([]);
    });

    it('leave a gap between every two letters over the arches', () => {
        const gold = partsOf(addHollywoodArches).filter(({ colour }) => colour === 'e0c48c');
        for (const { x, z, turn } of ARCHES) {
            const spans = gold
                .filter(({ box }) => Math.hypot(box.min.x - x, box.min.z - z) < 1)
                .map(({ corners }) => {
                    const along = corners.map(
                        (at) => (at.x - x) * Math.cos(turn) - (at.z - z) * Math.sin(turn),
                    );
                    return [Math.min(...along), Math.max(...along)] as const;
                })
                .sort(([a], [b]) => a - b);
            let [words, reach] = [0, -Infinity];
            for (const [from, to] of spans) {
                if (from > reach + 0.003) words++;
                reach = Math.max(reach, to);
            }
            expect(words).toBe('HOLLYWOODLAND'.length);
        }
    });
});
