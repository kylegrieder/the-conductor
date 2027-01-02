import { press } from '../controls';
import { ZOOMS } from '../scene/areas';
import { EVERY, LANES } from '../scene/guardians-ride';
import type { Stage } from '../scene/overrides';
import { LEVELS } from '../scene/quality';
import type { AppState, Store } from '../store';
import { momentAt, wallClock, type Clock } from './dev-clock';
import { button, element, labelled, section, type Choice, type Controls } from './panel';
import type { Place } from './places';
import { LAYERS, RATES, SEASONS, SWITCHES, type DevSettings, type Waits } from './settings';

export interface Panel {
    readonly controls: Controls;
    readonly settings: DevSettings;
    readonly clock: Clock;
    readonly stage: Stage;
    readonly store: Store<AppState>;
    // Puts the settings into effect.
    apply(): void;
}

const percents = (name: string): readonly Choice[] => [
    ['', 'As the park has it'],
    ...[0, 0.25, 0.5, 0.75, 1].map((v): Choice => [String(v), `${v * 100}% ${name}`]),
];

const optional = (value: string) => (value === '' ? undefined : Number(value));

type Numeric = 'pace' | 'cloud' | 'rain' | 'ratio' | 'guests' | 'cars' | 'mickeyPace';

function numberSelect(
    panel: Panel,
    parent: HTMLElement,
    text: string,
    key: Numeric,
    choices: readonly Choice[],
): void {
    panel.controls.select(
        parent,
        text,
        choices,
        () => String(panel.settings[key] ?? ''),
        (value) => {
            panel.settings[key] = optional(value);
            panel.apply();
        },
    );
}

const speeds = (values: readonly number[]): readonly Choice[] => [
    ['', 'Usual'],
    ...values.map((v): Choice => [String(v), v === 0 ? 'Stopped' : `${v} times`]),
];

const RATE_NAMES = ['Frozen', 'Real speed', 'A minute a second', '10 minutes a second'];

export function timeSection(panel: Panel, body: HTMLElement): void {
    const { controls, clock } = panel;
    const parent = section(body, 'Time and date', true);
    const date = element('input', labelled(parent, 'Date in Anaheim'));
    date.type = 'date';
    const slider = element('input', labelled(parent, 'Time of day'));
    Object.assign(slider, { type: 'range', min: '0', max: '1439', step: '5' });
    const shown = element('output', parent);
    const read = () => clock.read() ?? Date.now();
    const jump = () => {
        const day = date.value || wallClock(read()).date;
        clock.set(momentAt(day, Number(slider.value)), clock.rate());
        panel.apply();
    };
    date.addEventListener('change', jump);
    slider.addEventListener('input', jump);
    const rates = RATES.map((rate, i): Choice => [
        String(rate),
        RATE_NAMES[i] ?? 'An hour a second',
    ]);
    controls.select(
        parent,
        'Speed of time',
        rates,
        () => String(clock.rate()),
        (value) => {
            clock.set(read(), Number(value));
            panel.apply();
        },
    );
    button(parent, 'Back to the present', () => {
        clock.clear();
        panel.apply();
    });
    const tick = () => {
        const { date: day, minutes } = wallClock(read());
        if (document.activeElement !== date) date.value = day;
        if (document.activeElement !== slider) slider.value = String(minutes);
        const two = (n: number) => String(n).padStart(2, '0');
        shown.textContent = `${day} ${two(Math.floor(minutes / 60))}:${two(minutes % 60)}`;
    };
    controls.live(tick);
    element('p', parent, 'Moves the sun, moon and fireworks. Waits follow the page timeline.');
}

const WAITS: readonly Choice[] = [
    ['', 'As the park has it'],
    ...[0, 15, 30, 60, 120, 180].map((m): Choice => [String(m), `All ${m} minutes`]),
    ['random', 'Randomised'],
    ['closed', 'All closed'],
];

const waitsValue = (waits: Waits | undefined): string => {
    if (!waits) return '';
    if (waits.kind === 'all') return String(waits.minutes);
    return waits.kind;
};

function waitsFor(value: string): Waits | undefined {
    if (value === '') return undefined;
    if (value === 'closed') return { kind: 'closed' };
    if (value === 'random') return { kind: 'random', seed: 1 + Math.floor(Math.random() * 9999) };
    return { kind: 'all', minutes: Number(value) };
}

export function parkSection(panel: Panel, body: HTMLElement): void {
    const { controls, settings, apply } = panel;
    const parent = section(body, 'Weather, crowds and waits');
    numberSelect(panel, parent, 'Cloud cover (dims the sun)', 'cloud', percents('cloud'));
    numberSelect(panel, parent, 'Rain', 'rain', percents('rain'));
    numberSelect(panel, parent, 'Guests', 'guests', percents('of a full house'));
    numberSelect(panel, parent, 'Cars', 'cars', percents('of rush hour'));
    const seasons: readonly Choice[] = [
        ['', 'By the date'],
        ['winter', 'Winter holidays'],
        ['halloween', 'Halloween'],
        ['lunar', 'Lunar New Year'],
        ['none', 'None'],
    ];
    controls.select(
        parent,
        'Season (decorations and example shows)',
        seasons,
        () => settings.season ?? '',
        (value) => {
            settings.season = SEASONS.find((season) => season === value);
            apply();
        },
    );
    const lamps: readonly Choice[] = [
        ['', 'As the park has it'],
        ['on', 'On'],
        ['off', 'Off'],
    ];
    controls.select(
        parent,
        'Lamps',
        lamps,
        () => settings.lamps ?? '',
        (value) => {
            settings.lamps = value === 'on' || value === 'off' ? value : undefined;
            apply();
        },
    );
    controls.select(
        parent,
        'Waits on the columns',
        WAITS,
        () => waitsValue(settings.waits),
        (v) => {
            settings.waits = waitsFor(v);
            apply();
        },
    );
    button(parent, 'Randomise the waits again', () => {
        settings.waits = waitsFor('random');
        apply();
    });
}

const SWITCH_NAMES = {
    towers: 'Wait columns',
    labels: 'Names',
    clips: 'Videos',
    mickey: 'Mickey',
};
const LAYER_NAMES = {
    guests: 'Guests',
    cars: 'Cars on the roads',
    trains: 'Trains and coasters',
    trams: 'Parking trams',
    buses: 'Buses',
    trees: 'Trees',
    water: 'Ground water',
};

export function layerSection(panel: Panel, body: HTMLElement): void {
    const { controls, settings, store, apply } = panel;
    const parent = section(body, 'Show and hide');
    for (const name of SWITCHES) {
        controls.check(
            parent,
            SWITCH_NAMES[name],
            () => store.get()[name],
            (on) => store.set({ [name]: on }),
        );
    }
    for (const layer of LAYERS) {
        const hidden = () => settings.hidden?.includes(layer) === true;
        controls.check(
            parent,
            LAYER_NAMES[layer],
            () => !hidden(),
            (on) => {
                const others = (settings.hidden ?? []).filter((other) => other !== layer);
                settings.hidden = on ? others : [...others, layer];
                apply();
            },
        );
    }
}

export function drawingSection(panel: Panel, body: HTMLElement): void {
    const { controls, settings, apply } = panel;
    const parent = section(body, 'Drawing');
    const levels: readonly Choice[] = [
        ['', 'Automatic'],
        ...Object.keys(LEVELS).map((level): Choice => [level, `Locked at ${level}`]),
    ];
    controls.select(
        parent,
        'Quality',
        levels,
        () => settings.level ?? '',
        (value) => {
            settings.level = (Object.keys(LEVELS) as (keyof typeof LEVELS)[]).find(
                (l) => l === value,
            );
            apply();
        },
    );
    const ratios: readonly Choice[] = [
        ['', 'From the quality'],
        ...[0.5, 0.7, 1, 1.25, 1.75, 2].map((v): Choice => [String(v), String(v)]),
    ];
    numberSelect(panel, parent, 'Pixel ratio', 'ratio', ratios);
    numberSelect(panel, parent, 'Motion speed', 'pace', speeds([0, 0.25, 0.5, 2, 4, 8]));
    controls.check(
        parent,
        'Wireframe',
        () => settings.wire === true,
        (on) => {
            settings.wire = on || undefined;
            apply();
        },
    );
    controls.check(
        parent,
        'Fog',
        () => !settings.noFog,
        (on) => {
            settings.noFog = !on || undefined;
            apply();
        },
    );
}

export function actionSection(panel: Panel, body: HTMLElement): void {
    const { controls, stage, store } = panel;
    const parent = section(body, 'Shows and Mickey');
    controls.check(
        parent,
        '1928 film',
        () => store.get().film,
        (film) => store.set({ film }),
    );
    button(parent, 'Fireworks now', () => stage.fireworks.launch(9));
    button(parent, 'Drop the Guardians tower now', () => {
        const { moving, ahead } = stage.uniforms;
        // The lift runs off the shared clock, so this skips ahead to the start of its next show.
        const turn = EVERY / LANES.length;
        const due = moving.value + ahead.value;
        ahead.value += Math.ceil(due / turn) * turn + 0.5 - due;
    });
    element('p', parent, 'The drop shows while the ride is running and the lamps are on.');
    numberSelect(panel, parent, 'Mickey’s speed', 'mickeyPace', speeds([0, 0.25, 0.5, 2, 4]));
    button(parent, 'Make Mickey talk', () => store.set(press(store.get(), 'fact')));
}

function places(parent: HTMLElement, text: string, list: readonly Place[], go: (p: Place) => void) {
    const select = element('select', labelled(parent, text));
    element('option', select, 'Choose…').value = '';
    list.forEach((place, i) => (element('option', select, place.name).value = String(i)));
    select.addEventListener('change', () => {
        const place = select.value === '' ? undefined : list[Number(select.value)];
        if (place) go(place);
        select.value = '';
    });
}

const ZOOM_NAMES = {
    clips: 'Video icons go beyond',
    lands: 'Land names from',
    parks: 'Park names from',
} as const;

export function zoomSection({ controls, settings, apply }: Panel, body: HTMLElement): void {
    const parent = section(body, 'Names and videos by distance');
    for (const [name, text] of Object.entries(ZOOM_NAMES)) {
        const key = name as keyof typeof ZOOM_NAMES;
        const usual = ZOOMS[key];
        const steps = [20, 25, 30, 35, 40, 45, 50, 60, 70, 80, 95, 110, 125, 140, 155, 170];
        controls.select(
            parent,
            text,
            [['', `Usual (${usual})`], ...steps.map((v): Choice => [String(v), String(v)])],
            () => String(settings.zooms?.[key] ?? ''),
            (value) => {
                const { [key]: _, ...others } = settings.zooms ?? {};
                const chosen = optional(value);
                const zooms = chosen === undefined ? others : { ...others, [key]: chosen };
                settings.zooms = Object.keys(zooms).length ? zooms : undefined;
                apply();
            },
        );
    }
    element('p', parent, 'Compare these with “distance” under Camera, which changes as you zoom.');
}

export const describeCamera = ({ stage }: Panel): string =>
    Object.entries(stage.viewer.orbit())
        .map(([name, value]) => `${name} ${value.toFixed(2)}`)
        .join(', ');

export function cameraSection(
    panel: Panel,
    body: HTMLElement,
    lands: readonly Place[],
    rides: readonly Place[],
): void {
    const parent = section(body, 'Camera');
    const go = ({ view }: Place) => panel.stage.viewer.flyTo(view);
    places(parent, 'Jump to a land', lands, go);
    places(parent, 'Jump to a ride', rides, go);
    const shown = element('output', parent);
    panel.controls.live(() => (shown.textContent = describeCamera(panel)));
    button(parent, 'Copy the camera position', () => {
        void navigator.clipboard?.writeText(describeCamera(panel));
    });
}
