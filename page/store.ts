import type { ParkSnapshot } from '../shared/contract';

export interface AppState {
    readonly snapshot: ParkSnapshot | undefined;
    readonly now: number;
    readonly status: string;
}

export interface Store<T> {
    get(): T;
    set(change: Partial<T>): void;
    subscribe(listener: (state: T) => void): () => void;
}

export function createStore<T extends object>(initial: T): Store<T> {
    let state = initial;
    const listeners = new Set<(state: T) => void>();
    return {
        get: () => state,
        set(change) {
            const next = { ...state, ...change };
            const keys = Object.keys(change) as (keyof T)[];
            if (keys.every((key) => Object.is(state[key], next[key]))) return;
            state = next;
            listeners.forEach((listener) => listener(state));
        },
        subscribe(listener) {
            listeners.add(listener);
            return () => void listeners.delete(listener);
        },
    };
}
