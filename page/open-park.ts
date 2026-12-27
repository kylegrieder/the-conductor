export interface ParkStage<Loaded> {
    load(): Promise<Loaded>;
    show(): void;
    start(loaded: Loaded): void | Promise<void>;
    fallBack(): void;
}

export async function openPark<Loaded>(stage: ParkStage<Loaded>): Promise<void> {
    try {
        const loaded = await stage.load();
        // The canvas has no size until it is shown, and the park needs one to start.
        stage.show();
        await stage.start(loaded);
    } catch (error) {
        stage.fallBack();
        throw new Error('The 3D park could not start', { cause: error });
    }
}
