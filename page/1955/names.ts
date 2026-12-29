import { Vector3, type PerspectiveCamera } from 'three';

import { touched, type Area } from '../scene/label-places';
import type { Point } from '../scene/pick';
import { FACTS } from './facts';
import { findRoom, fitting } from './find-room';
import type { OldPark } from './old-park';
import { tierOf, topOf, type Tier } from './views';

// Keeps a name that is already up from trading places with its neighbour as the camera sways.
const STAYING_BONUS = 6;
// A name the keyboard is on must not vanish while the camera sways.
const FOCUS_BONUS = 1000;
const SOLID = 'header > *, #filters, #timeline, #credit, #ride';

export interface Names {
    place(camera: PerspectiveCamera, tier: Tier): void;
    pick(point: Point): string | undefined;
    measure(): void;
}

function buttons(park: OldPark, onChoose: (id: string) => void) {
    return FACTS.map(({ id, name }) => {
        const node = document.createElement('button');
        node.type = 'button';
        node.textContent = name;
        // The pointer goes to the park below, so only the keyboard and screen readers press these.
        node.addEventListener('click', () => onChoose(id));
        const [x, z] = park.spots[id] ?? [0, 0];
        const at = new Vector3(x, topOf(id), z);
        return { id, node, at, tier: tierOf(id), shown: false, width: 0, height: 0 };
    });
}

export function createNames(
    host: HTMLElement,
    park: OldPark,
    onChoose: (id: string) => void,
    onHidden: () => void,
): Names {
    const names = buttons(park, onChoose);
    host.replaceChildren(...names.map(({ node }) => node));
    const at = new Vector3();
    let keepClear: readonly Area[] = [];
    let last: Tier | undefined;

    function measure(): void {
        keepClear = [...document.querySelectorAll(SOLID)].map((part) =>
            part.getBoundingClientRect(),
        );
        for (const name of names) {
            name.width = name.node.offsetWidth;
            name.height = name.node.offsetHeight;
        }
    }

    return {
        measure,
        place(camera, tier) {
            if (tier !== last) {
                last = tier;
                host.classList.toggle('far', tier === 'lands');
                measure();
            }
            const screen = { width: host.clientWidth, height: host.clientHeight };
            const boxes = names.flatMap(({ id, node, at: stand, width, height, ...name }) => {
                if (name.tier !== tier) return [];
                at.copy(stand).project(camera);
                if (at.z >= 1) return [];
                const x = ((at.x + 1) * screen.width) / 2;
                const y = ((1 - at.y) * screen.height) / 2;
                const focused = document.activeElement === node ? FOCUS_BONUS : 0;
                const bonus = focused + (name.shown ? STAYING_BONUS : 0);
                const priority = bonus - stand.distanceTo(camera.position);
                return [{ id, x, y, width, height, priority }];
            });
            // Only the few names of the lands move aside, because the many attractions would jostle.
            const shown =
                tier === 'lands'
                    ? findRoom(boxes, screen, keepClear)
                    : fitting(boxes, screen, keepClear);
            const places = new Map(shown.map((box) => [box.id, box]));
            for (const name of names) {
                const box = places.get(name.id);
                name.shown = box !== undefined;
                if (!name.shown && document.activeElement === name.node) onHidden();
                name.node.classList.toggle('shown', name.shown);
                if (name.shown && box)
                    name.node.style.transform = `translate(${box.x}px, ${box.y}px) translate(-50%, -100%)`;
            }
        },
        pick(point) {
            const areas = names.map(({ node, shown }) =>
                shown ? node.getBoundingClientRect() : undefined,
            );
            return names[touched(point, areas)]?.id;
        },
    };
}
