import { Vector3, type PerspectiveCamera } from 'three';

import { CLIPS, type Clip } from '../clips';
import { placeLabels, type Area } from './labels';

const SIZE = 36;
const MOST = 9;
const MOST_ON_PHONES = 5;
const PHONE = 600;
// Keeps a window that is already up from trading places with its neighbour as the camera sways.
const STAYING_BONUS = 12;
const OPEN_BONUS = 1000;

export interface ClipEvents {
    readonly enter: (clip: Clip, marker: HTMLElement) => void;
    readonly leave: () => void;
    readonly press: (clip: Clip, marker: HTMLElement) => void;
    readonly hidden: (clip: Clip) => void;
}
export interface ClipMarkers {
    setShown(shown: boolean): void;
    place(camera: PerspectiveCamera, taken: readonly Area[]): void;
    stop(): void;
}

function createMarker(clip: Clip, { enter, leave, press }: ClipEvents) {
    const node = document.createElement('button');
    node.type = 'button';
    node.ariaLabel = `Watch a clip of ${clip.area}`;
    node.ariaExpanded = 'false';
    node.addEventListener('pointerenter', ({ pointerType }) => {
        if (pointerType === 'mouse') enter(clip, node);
    });
    node.addEventListener('pointerleave', leave);
    node.addEventListener('click', () => press(clip, node));
    const [x, z, y = 1.6] = clip.at;
    return { clip, node, at: new Vector3(x, y, z), shown: false };
}

// Little screens that stand over each area, and give way to the names of the rides.
export function createClipMarkers(host: HTMLElement, events: ClipEvents): ClipMarkers {
    const markers = CLIPS.map((clip) => createMarker(clip, events));
    const at = new Vector3();
    let visible = true;
    host.replaceChildren(...markers.map(({ node }) => node));
    return {
        setShown(next) {
            visible = next;
        },
        place(camera, taken) {
            const { clientWidth: width, clientHeight: height } = host;
            const boxes = markers.flatMap(({ clip, node, at: stand, shown }) => {
                if (!visible) return [];
                at.copy(stand).project(camera);
                if (at.z >= 1) return [];
                const [x, y] = [((at.x + 1) * width) / 2, ((1 - at.y) * height) / 2];
                const inUse = node.ariaExpanded === 'true' || document.activeElement === node;
                const bonus = (shown ? STAYING_BONUS : 0) + (inUse ? OPEN_BONUS : 0);
                const priority = bonus - stand.distanceTo(camera.position);
                return [{ id: clip.area, x, y, width: SIZE, priority }];
            });
            const most = width <= PHONE ? MOST_ON_PHONES : MOST;
            const chosen = new Set(placeLabels(boxes, { width, height }, most, taken));
            for (const marker of markers) {
                const { clip, node } = marker;
                const box = boxes.find(({ id }) => id === clip.area);
                const shown = box !== undefined && chosen.has(clip.area);
                if (marker.shown && !shown) events.hidden(clip);
                marker.shown = shown;
                node.classList.toggle('shown', shown);
                if (shown)
                    node.style.transform = `translate(${box.x}px, ${box.y}px) translate(-50%, -100%)`;
            }
        },
        stop() {
            host.replaceChildren();
        },
    };
}
