import { rememberedSettings } from './remembered-settings';

// A touch counts only as it lifts, and some assistive technology sends nothing but a click.
const GESTURES = ['pointerdown', 'pointerup', 'keydown', 'click'] as const;

export const startsWithMusic = (): boolean => rememberedSettings().music ?? true;
export const startsWithNoise = (): boolean => rememberedSettings().noise ?? true;

// Browsers refuse audio before a press or a key, so sound that starts on waits here for one.
export function awaitPress(onPress: () => void): { readonly pressed: boolean; stop(): void } {
    const gestures = new AbortController();
    if (navigator.userActivation?.hasBeenActive === true) return { pressed: true, stop() {} };
    const wake = () => {
        // Escape is a key that the browser does not count.
        if (navigator.userActivation?.hasBeenActive === false) return;
        gestures.abort();
        onPress();
    };
    const options = { capture: true, signal: gestures.signal };
    for (const type of GESTURES) document.addEventListener(type, wake, options);
    return { pressed: false, stop: () => gestures.abort() };
}
