import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { addCampusHalls } from '../page/scene/campus-halls';
import { addHeadquarters } from '../page/scene/campus-headquarters';
import { addCampusWorks } from '../page/scene/campus-works';
import { addDoorPile } from '../page/scene/door-pile';
import { addGuardiansTower } from '../page/scene/guardians-tower';
import { addHollywoodArches } from '../page/scene/hollywood-arch';
import { addHollywoodBacklot } from '../page/scene/hollywood-backlot';
import { addHollywoodBoulevard } from '../page/scene/hollywood-boulevard';
import { addHyperionTheater } from '../page/scene/hyperion-theater';
import type { Pieces } from '../page/scene/pieces';
import { addStoneCourt } from '../page/scene/stone-court';
import { addWebWorkshop } from '../page/scene/web-workshop';
import { floating, partsOf } from './parts';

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
});
