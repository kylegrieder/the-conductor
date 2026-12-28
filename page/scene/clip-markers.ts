import { Vector3, type PerspectiveCamera } from 'three';

import { CLIPS, type Clip } from '../clips';
import { areaOf, overlaps, placeLabels, type Area } from './labels';

const SIZE = 36;
const MOST = 9;
const MOST_ON_PHONES = 5;
const PHONE = 600;
// Keeps a window that is already up from trading places with its neighbour as the camera sways.
const STAYING_BONUS = 12;
const OPEN_BONUS = 1000;
const STAYING_REACH = 1.08;

// A video that is being watched stays open, however far the camera goes from it.
export const inReach = (
    away: number,
    reach: number,
    { shown, inUse }: { readonly shown: boolean; readonly inUse: boolean },
): boolean => inUse || away <= reach * (shown ? STAYING_REACH : 1);

export interface ClipEvents {
    readonly enter: (clip: Clip, marker: HTMLElement) => void;
    readonly leave: () => void;
    readonly press: (clip: Clip, marker: HTMLElement, byKey: boolean) => void;
    readonly hidden: (clip: Clip) => void;
}
interface MarkerBox {
    readonly id: string;
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly priority: number;
    readonly inUse: boolean;
}
export interface ClipMarkers {
    setShown(shown: boolean): void;
    // Only those within reach of the camera are shown, since the rest are too small to make out.
    place(camera: PerspectiveCamera, taken: readonly Area[], reach: number): void;
    // While somebody points at a window or watches it, the camera should hold still.
    inUse(): boolean;
    stop(): void;
}

function createMarker(clip: Clip, { enter, leave, press }: ClipEvents) {
    const node = document.createElement('button');
    node.type = 'button';
    node.ariaLabel = `Watch a clip of ${clip.area}`;
    node.ariaExpanded = 'false';
    node.setAttribute('aria-controls', 'clip');
    let pointed = false;
    // A window can drift under a mouse at rest, which is nobody asking for a video.
    node.addEventListener('pointermove', ({ pointerType, movementX, movementY }) => {
        if (pointed || pointerType !== 'mouse' || !(movementX || movementY)) return;
        pointed = true;
        enter(clip, node);
    });
    node.addEventListener('pointerleave', () => {
        pointed = false;
        leave();
    });
    node.addEventListener('click', ({ detail }) => press(clip, node, detail === 0));
    const [x, z, y = 1.6] = clip.at;
    return { clip, node, at: new Vector3(x, y, z), shown: false };
}

// A window that is being watched stays put when the name of a ride drifts across it.
export function placeMarkers(
    boxes: readonly MarkerBox[],
    screen: { readonly width: number; readonly height: number },
    most: number,
    taken: readonly Area[],
): readonly string[] {
    const kept = boxes.filter(({ inUse }) => inUse).map(areaOf);
    const others = taken.filter((area) => !kept.some((box) => overlaps(area, box)));
    return placeLabels(boxes, screen, most, others);
}

// Little screens that stand over each area, and give way to the names of the rides.
export function createClipMarkers(
    host: HTMLElement,
    events: ClipEvents,
    onHidden: () => void,
): ClipMarkers {
    const markers = CLIPS.map((clip) => createMarker(clip, events));
    const at = new Vector3();
    let visible = true;
    host.replaceChildren(...markers.map(({ node }) => node));
    return {
        setShown(next) {
            visible = next;
        },
        place(camera, taken, reach) {
            const { clientWidth: width, clientHeight: height } = host;
            const boxes = markers.flatMap(({ clip, node, at: stand, shown }) => {
                if (!visible) return [];
                at.copy(stand).project(camera);
                const away = stand.distanceTo(camera.position);
                const inUse = node.ariaExpanded === 'true' || document.activeElement === node;
                if (at.z >= 1 || !inReach(away, reach, { shown, inUse })) return [];
                const [x, y] = [((at.x + 1) * width) / 2, ((1 - at.y) * height) / 2];
                const bonus = (shown ? STAYING_BONUS : 0) + (inUse ? OPEN_BONUS : 0);
                const priority = bonus - away;
                return [{ id: clip.area, x, y, width: SIZE, priority, inUse }];
            });
            const most = width <= PHONE ? MOST_ON_PHONES : MOST;
            const chosen = new Set(placeMarkers(boxes, { width, height }, most, taken));
            for (const marker of markers) {
                const { clip, node } = marker;
                const box = boxes.find(({ id }) => id === clip.area);
                const shown = box !== undefined && chosen.has(clip.area);
                if (marker.shown && !shown) events.hidden(clip);
                if (!shown && document.activeElement === node) onHidden();
                marker.shown = shown;
                node.classList.toggle('shown', shown);
                if (shown)
                    node.style.transform = `translate(${box.x}px, ${box.y}px) translate(-50%, -100%)`;
            }
        },
        inUse: () => host.querySelector(':hover, :focus-visible, [aria-expanded="true"]') !== null,
        stop() {
            host.replaceChildren();
        },
    };
}
