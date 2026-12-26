type Spot = readonly [x: number, z: number];

export interface HollywoodWalk {
    readonly line: readonly Spot[];
    readonly width: number;
    // How many times busier it is than other walks of its length.
    readonly weight?: number;
}

const walk = (weight: number, width: number, ...line: readonly Spot[]): HollywoodWalk => ({
    line,
    width,
    weight,
});

// Walks beside the trolley's rails, through the arches and round the models of both lands.
export const HOLLYWOOD_WALKS: readonly HollywoodWalk[] = [
    // The boulevard, on its road and on both pavements
    walk(0.87, 0.24, [5, 16.4], [9.5, 16.38], [14.8, 16.42]),
    walk(0.62, 0.12, [5.2, 15.42], [8.6, 15.42], [10.6, 15.5]),
    walk(0.62, 0.14, [12, 15.38], [16.6, 15.38]),
    walk(0.62, 0.12, [7.6, 16.58], [11.4, 16.56], [16, 16.58]),
    // Down to the campus, on both sides of the rails
    walk(0.99, 0.16, [17.78, 17.2], [17.8, 19.4], [17.82, 21.8]),
    walk(0.87, 0.16, [17.02, 17.4], [17, 19.4], [17.02, 21.8]),
    // Through both arches to the backlot
    walk(1.9, 0.34, [10.95, 15.5], [11.35, 14.42], [11.72, 13.4]),
    walk(0.9, 0.34, [17.5, 15.4], [17.5, 13.34], [17.35, 12.6]),
    // The lounge, the way past the painted wall, and through them
    walk(0.74, 0.3, [17.2, 11.3], [19.2, 11.3]),
    walk(0.62, 0.3, [18.9, 12], [19.8, 11.6]),
    walk(0.9, 0.3, [13.6, 10.78], [17, 10.86]),
    walk(0.62, 0.12, [14.5, 10.9], [14.5, 9.86]),
    walk(0.62, 0.12, [16.32, 10.9], [16.32, 9.9]),
    // Under the trees beside the theatre
    walk(0.4, 0.5, [18.4, 19.4], [20.4, 19.6], [23, 19.6]),
    walk(0.4, 0.5, [18.4, 20.9], [20.6, 20.8], [23, 20.8]),
    // The avenue from the tower to Cars Land, round the emblem plaza
    walk(0.93, 0.7, [17.3, 22.4], [15.6, 23.9], [14.6, 25.4]),
    walk(0.87, 0.6, [14.7, 26.7], [13.5, 27.35], [11.7, 28.05]),
    walk(1.35, 0.8, [11.6, 28.4], [10.9, 29.6]),
    walk(0.99, 0.4, [11.3, 30], [10.75, 31.4], [10.35, 32.9]),
    walk(0.99, 0.6, [10, 27.4], [8.4, 27.9]),
    walk(1.05, 0.5, [8.2, 28.1], [6.4, 28.4], [4.6, 28.4]),
    // Under the white canopies of the workshop, and the round roof of the lounge
    walk(1.5, 0.2, [6, 28.1], [6.02, 27], [5.85, 26.2], [6.05, 25.5]),
    walk(1.24, 0.12, [17.3, 10.56], [19.5, 10.56]),
    // Through the stone gateway into its court, and out past the stalls
    walk(1.24, 0.16, [7.7, 29.95], [7.78, 30.56], [7.8, 31.3]),
    walk(0.99, 0.3, [7.8, 31.35], [9.1, 31.35]),
    walk(0.99, 0.4, [8.75, 29.6], [9.7, 30.8], [10.3, 31.6]),
];
