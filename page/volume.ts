const KEY = 'conductor:volumes';
export const DEFAULT_VOLUME = 0.3;
// The view that visitors arrive to lies between these, so pressing Music there is answered.
const [FADING_FROM, SILENT_FROM] = [110, 220];

export type Volumes = Readonly<Record<'music' | 'noise', number>>;
export const USUAL_VOLUMES: Volumes = { music: DEFAULT_VOLUME, noise: DEFAULT_VOLUME };

// Ears hear in steps of proportion, so a straight line would do most of its work near the bottom.
export const loudnessOf = (volume: number): number => volume ** 2;

// How much still reaches a camera this far away, from 0 to 1.
export const earshot = (distance: number): number =>
    Math.min(Math.max((SILENT_FROM - distance) / (SILENT_FROM - FADING_FROM), 0), 1);

const isVolume = (value: unknown): value is number =>
    typeof value === 'number' && value >= 0 && value <= 1;

// Anything may be in the storage, and browsers that block it throw.
export function rememberedVolumes(): Volumes {
    try {
        const found: unknown = JSON.parse(localStorage.getItem(KEY) ?? '{}');
        const { music, noise } = Object(found) as Record<string, unknown>;
        return {
            music: isVolume(music) ? music : DEFAULT_VOLUME,
            noise: isVolume(noise) ? noise : DEFAULT_VOLUME,
        };
    } catch {
        return USUAL_VOLUMES;
    }
}

export function rememberVolume(name: keyof Volumes, volume: number): void {
    try {
        localStorage.setItem(KEY, JSON.stringify({ ...rememberedVolumes(), [name]: volume }));
    } catch {
        /* The choice still holds for this visit. */
    }
}

// Shows each slider at its remembered place, and tells of every change while it is dragged.
export function listenToVolumes(
    onChange: (name: keyof Volumes, volume: number) => void,
    signal: AbortSignal,
): void {
    const volumes = rememberedVolumes();
    for (const slider of document.querySelectorAll<HTMLInputElement>('input[data-volume]')) {
        const name = slider.dataset.volume === 'noise' ? 'noise' : 'music';
        slider.valueAsNumber = volumes[name] * 100;
        const change = () => {
            const volume = slider.valueAsNumber / 100;
            rememberVolume(name, volume);
            onChange(name, volume);
        };
        slider.addEventListener('input', change, { signal });
    }
}
