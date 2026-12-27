// Ink for Mickey as he was in Steamboat Willie (1928): no gloves, no colour, solid oval eyes.
const C = { ink: '#161514', white: '#f7f3ea', light: '#d9d4c9', mid: '#a5a099', dark: '#5d5953' };
const HEAD = 1.28;
const r = (n) => Math.round(n * 100) / 100;
const pt = ([x, y]) => `${r(x)} ${r(y)}`;
export function curve(points, closed = false, pull = 6) {
    const n = points.length;
    const at = (i) => (closed ? points[(i + n) % n] : points[Math.min(Math.max(i, 0), n - 1)]);
    let d = `M${pt(points[0])}`;
    for (let i = 0; i < (closed ? n : n - 1); i++) {
        const [a, b, c, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
        d += `C${pt([b[0] + (c[0] - a[0]) / pull, b[1] + (c[1] - a[1]) / pull])} ${pt([c[0] - (e[0] - b[0]) / pull, c[1] - (e[1] - b[1]) / pull])} ${pt(c)}`;
    }
    return d + (closed ? 'Z' : '');
}
const shape = (d, fill, w = 3) =>
    `<path d="${d}" fill="${fill}" stroke="${C.ink}" stroke-width="${w}"/>`;
const flat = (d, fill) => `<path d="${d}" fill="${fill}"/>`;
const line = (d, w = 2.4, colour = C.ink) =>
    `<path d="${d}" fill="none" stroke="${colour}" stroke-width="${w}"/>`;
const oval = (x, y, w, h, fill = C.ink) =>
    `<ellipse cx="${r(x)}" cy="${r(y)}" rx="${r(w)}" ry="${r(h)}" fill="${fill}"/>`;
const placed = (x, y, turn, inside, sx = 1, sy = 1) =>
    `<g transform="translate(${r(x)} ${r(y)}) rotate(${r(turn)}) scale(${r(sx)} ${r(sy)})">${inside}</g>`;

// Bare black hands need a pale inner line to read against his black body.
const HANDS = {
    open: 'M-5 -6Q4 -10 8 -9Q9 -22 15 -23Q21 -21 17 -9Q28 -17 33 -13Q35 -8 21 -2Q34 -3 35 3Q34 8 20 6Q27 11 25 15Q20 18 9 10Q0 10 -5 6Z',
    gather: 'M-5 -6Q4 -12 12 -15Q20 -18 22 -14Q21 -9 16 -7Q27 -9 29 -4Q28 0 19 1Q28 3 26 8Q21 12 12 9Q2 11 -5 6Z',
    fist: 'M-5 -6Q4 -13 14 -11Q22 -9 22 -2Q23 9 13 11Q3 11 -5 6Z',
};
const CREASE = {
    open: 'M17 -9L13 -4M21 -2L15 0M20 6L14 5',
    gather: 'M16 -7L12 -4M19 1L13 1',
    fist: 'M20 -5Q14 -6 11 -4M21 0Q15 -1 12 1M19 5Q14 4 12 6',
};
function hand({ w, turn, grip, stick = 0 }) {
    const baton =
        grip === 'fist'
            ? placed(
                  11,
                  0,
                  stick,
                  `<path d="M-14 -3.4L80 -1.9Q84 0 80 1.9L-14 3.4Q-18 0 -14 -3.4Z" fill="${C.white}" stroke="${C.ink}" stroke-width="2.4"/>`,
              )
            : '';
    const palm = `<path d="${HANDS[grip]}" fill="${C.ink}" stroke="${C.white}" stroke-width="1.6"/>`;
    const over =
        grip === 'fist'
            ? `<path d="M6 -10Q18 -13 21 -6Q23 2 18 9Q11 10 9 3Q5 -4 6 -10Z" fill="${C.ink}" stroke="${C.white}" stroke-width="1.6"/>`
            : '';
    return placed(w[0], w[1], turn, palm + baton + over + line(CREASE[grip], 1.6, C.white));
}
const limb = (points, w) =>
    line(curve(points, false, 4.6), w + 3, C.white) + line(curve(points, false, 4.6), w);

function shoe([x, y], lift) {
    return placed(
        x,
        y,
        lift,
        shape(
            'M-15 -12Q-4 -19 6 -14Q12 -17 25 -14Q42 -9 40 1Q38 6 24 6L-14 5Q-21 0 -15 -12Z',
            C.light,
            3,
        ) +
            line('M-17 0Q8 4 39 0', 2) +
            line('M8 -13Q12 -8 11 -4', 2),
    );
}

function eyes(spots, { look, lid, wink }) {
    return spots
        .map(([x, y, w, h], i) =>
            lid >= 1 || (wink && i === 1)
                ? line(`M${x - w - 3} ${y + 3}Q${x} ${y - 6} ${x + w + 3} ${y + 3}`, 3)
                : oval(x + look[0] * 3, y + look[1] * 3 + lid * h * 0.5, w, h * (1 - lid * 0.6)) +
                  (lid > 0.1
                      ? line(
                            `M${x - w - 4} ${y - h + h * 1.1 * lid}Q${x} ${y - h - 4 + h * 1.1 * lid} ${x + w + 4} ${y - h + h * 1.1 * lid}`,
                            2.2,
                        )
                      : ''),
        )
        .join('');
}
// The mouth runs from cheek to cheek and drops open below its own smile line.
function mouth([a, b, c], open) {
    const smile = `M${pt(a)}Q${pt(b)} ${pt(c)}`;
    if (open < 0.08)
        return (
            line(smile, 2.8) +
            line(`M${a[0] - 4} ${a[1] + 1}Q${a[0] - 1} ${a[1] - 4} ${a[0] + 4} ${a[1] - 3}`, 2.2)
        );
    const drop = 12 + open * 34;
    const top = (a[1] + 2 * b[1] + c[1]) / 4;
    const at = top + drop * 0.37;
    return (
        shape(`${smile}Q${pt([b[0] + 2, b[1] + drop])} ${pt(a)}Z`, C.ink, 2.4) +
        flat(
            `M${r(b[0] - 10)} ${r(at)}Q${r(b[0])} ${r(at - drop * 0.13)} ${r(b[0] + 11)} ${r(at)}Q${r(b[0])} ${r(at + drop * 0.16)} ${r(b[0] - 10)} ${r(at)}Z`,
            C.mid,
        ) +
        line(`M${a[0] - 4} ${a[1] + 1}Q${a[0] - 1} ${a[1] - 4} ${a[0] + 4} ${a[1] - 3}`, 2.2)
    );
}
// The chin drops with the mouth, so an open mouth never runs off the face.
function jaw([a, b, c], open) {
    if (open < 0.08) return '';
    const low = b[1] + (12 + open * 34) + 15;
    return shape(`M${a[0] - 3} ${a[1]}Q${b[0]} ${r(low)} ${c[0] + 2} ${c[1]}Z`, C.white, 2.4);
}
const nose = (x, y, w = 8.5, h = 6.5) => oval(x, y, w, h) + oval(x - 2, y - 2.4, 2.6, 1.5, C.white);
const skull = (ears) => ears.map(([x, y, s]) => oval(x, y, s, s)).join('') + oval(0, 0, 39, 38);

// Each angle of the head is a separate drawing, and the ears stay round in all of them.
const VIEWS = {
    three: (f) =>
        skull([
            [-33, -33, 23],
            [23, -42, 22],
        ]) +
        jaw(
            [
                [-13, 15],
                [14, 34],
                [43, 20],
            ],
            f.open,
        ) +
        shape(
            'M-15 29C-29 15 -26 -8 -14 -20C-5 -28 5 -23 8 -11C12 -24 24 -25 29 -13C32 -6 31 0 34 3C45 0 55 3 57 10C57 19 46 25 36 29C24 40 -1 42 -15 29Z',
            C.white,
            2.4,
        ) +
        eyes(
            [
                [-3, -4, 4.6, 10],
                [18, -5, 4, 9.5],
            ],
            f,
        ) +
        mouth(
            [
                [-13, 15],
                [14, 34],
                [43, 20],
            ],
            f.open,
        ) +
        nose(56, 3) +
        line('M33 5Q42 3 48 7', 2),
    front: (f) =>
        skull([
            [-32, -36, 23],
            [32, -36, 23],
        ]) +
        jaw(
            [
                [-23, 15],
                [0, 32],
                [23, 15],
            ],
            f.open,
        ) +
        shape(
            'M0 41C-22 41 -34 28 -32 12C-31 4 -27 1 -26 -6C-25 -23 -8 -28 0 -12C8 -28 25 -23 26 -6C27 1 31 4 32 12C34 28 22 41 0 41Z',
            C.white,
            2.4,
        ) +
        eyes(
            [
                [-12, -4, 4.8, 10.5],
                [12, -4, 4.8, 10.5],
            ],
            f,
        ) +
        mouth(
            [
                [-23, 15],
                [0, 32],
                [23, 15],
            ],
            f.open,
        ) +
        nose(0, 11, 9.5, 6.8) +
        line('M-10 6Q0 1 10 6', 2),
    dip: (f) =>
        skull([
            [-34, -30, 23],
            [22, -43, 22],
        ]) +
        jaw(
            [
                [-11, 23],
                [14, 38],
                [39, 32],
            ],
            f.open * 0.7,
        ) +
        shape(
            'M-12 34C-27 24 -26 4 -15 -7C-6 -15 5 -11 8 0C13 -12 25 -13 30 -2C33 5 32 11 35 14C46 13 55 18 55 25C53 33 43 36 34 38C22 45 0 45 -12 34Z',
            C.white,
            2.4,
        ) +
        eyes(
            [
                [-3, 8, 4.6, 8.5],
                [18, 7, 4, 8],
            ],
            f,
        ) +
        mouth(
            [
                [-11, 23],
                [14, 38],
                [39, 32],
            ],
            f.open * 0.7,
        ) +
        nose(54, 19) +
        line('M33 16Q41 15 46 19', 2),
    lift: (f) =>
        skull([
            [-35, -28, 23],
            [18, -44, 22],
        ]) +
        jaw(
            [
                [-14, 9],
                [15, 27],
                [44, 9],
            ],
            f.open,
        ) +
        shape(
            'M-17 26C-30 9 -27 -15 -15 -27C-6 -35 5 -30 8 -18C12 -31 24 -32 29 -20C32 -13 31 -8 34 -6C44 -12 55 -11 58 -4C59 6 48 14 38 20C26 34 -2 39 -17 26Z',
            C.white,
            2.4,
        ) +
        eyes(
            [
                [-3, -12, 4.6, 10.5],
                [18, -14, 4, 10],
            ],
            f,
        ) +
        mouth(
            [
                [-14, 9],
                [15, 27],
                [44, 9],
            ],
            f.open,
        ) +
        nose(57, -11) +
        line('M33 -5Q41 -9 48 -6', 2),
};

const cap = ([x, y, turn]) =>
    placed(
        x,
        y,
        turn,
        flat('M-17 0H17V13H-17Z', C.ink) +
            shape('M-19 3Q-27 -15 -11 -18Q4 -23 18 -16Q26 -11 18 3Z', C.light, 2.8) +
            shape('M-19 2Q0 8 19 1L19 8Q0 15 -18 9Z', C.dark, 2.6) +
            shape('M12 7Q27 5 33 11Q24 15 11 12Z', C.ink, 2) +
            line('M-8 -16Q-10 -8 -8 -2M7 -18Q8 -9 7 -3', 1.8, C.mid),
    );

const FACE = { look: [0.3, 0], lid: 0, wink: false, open: 0 };
function figure(p) {
    const [[nx, ny], [hx, hy]] = [p.neck, p.hips];
    const mid = [(nx + hx) / 2 + (p.belly ?? 0), (ny + hy) / 2];
    const w = p.width ?? 27;
    const torso = curve(
        [
            [nx - 11, ny - 4],
            [mid[0] - w * 0.86, mid[1] + 2],
            [hx - w, hy],
            [hx, hy + 14],
            [hx + w, hy],
            [mid[0] + w * 0.86, mid[1] + 2],
            [nx + 11, ny - 4],
        ],
        true,
        5.4,
    );
    const s = w + 4;
    const shorts = `M${r(hx - s + 3)} ${r(hy - 12)}Q${r(hx)} ${r(hy - 3)} ${r(hx + s - 3)} ${r(hy - 12)}Q${r(hx + s + 5)} ${r(hy + 8)} ${r(hx + s + 1)} ${r(hy + 25)}Q${r(hx + s * 0.55)} ${r(hy + 31)} ${r(hx + 4)} ${r(hy + 25)}L${r(hx)} ${r(hy + 16)}L${r(hx - 4)} ${r(hy + 25)}Q${r(hx - s * 0.55)} ${r(hy + 31)} ${r(hx - s - 1)} ${r(hy + 25)}Q${r(hx - s - 5)} ${r(hy + 8)} ${r(hx - s + 3)} ${r(hy - 12)}Z`;
    const buttons = [-11, 12]
        .map(
            (x) =>
                `<ellipse cx="${r(hx + x)}" cy="${r(hy + 6)}" rx="4.6" ry="6" fill="${C.white}" stroke="${C.ink}" stroke-width="2.2"/>`,
        )
        .join('');
    const [k1, k2] = p.knees;
    const [f1, f2] = [
        [172, 346],
        [224, 346],
    ];
    const leg = (x, knee, foot) => limb([[x, hy + 20], knee, [foot[0] - 2, foot[1] - 12]], 9);
    const arm = (a) => limb([a.s, a.e, a.w], 8.5);
    const head = placed(
        p.head[0],
        p.head[1],
        p.tilt,
        VIEWS[p.view]({ ...FACE, ...p.face }) + cap(p.cap),
        HEAD * (p.squash?.[0] ?? 1),
        HEAD * (p.squash?.[1] ?? 1),
    );
    const smear = p.smear
        ? `<path d="${curve(p.smear, true, 5)}" fill="${C.white}" opacity="0.75"/>`
        : '';
    return [
        limb([[hx - w * 0.7, hy + 8], ...p.tail], 3.4),
        leg(hx - 15, k1, f1),
        leg(hx + 15, k2, f2),
        shoe(f1, 0),
        shoe(f2, p.toe ?? 0),
        flat(torso, C.ink),
        shape(shorts, C.mid),
        buttons,
        smear,
        arm(p.baton),
        p.baton.front ? '' : hand(p.baton),
        p.free.front ? '' : arm(p.free) + hand(p.free),
        head,
        p.free.front ? arm(p.free) + hand(p.free) : '',
        p.baton.front ? hand(p.baton) : '',
    ].join('');
}
// The pale rim keeps black ink clear of a dark park.
export const svg = (p) => {
    const art = figure(p);
    const rim = art
        .replace(/<path[^>]*opacity="[^"]*"[^>]*\/>/g, '')
        .replace(/<(ellipse|path)([^>]*?)\/>/g, (_, tag, rest) => {
            const width = Number(/stroke-width="([\d.]+)"/.exec(rest)?.[1] ?? 0);
            const bare = rest
                .replace(/ (stroke|stroke-width)="[^"]*"/g, '')
                .replace(/fill="(?!none)[^"]*"/, `fill="${C.white}"`);
            return `<${tag}${bare} stroke="${C.white}" stroke-width="${r(width + 5)}"/>`;
        });
    return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1320" viewBox="0 0 400 440">\n<g stroke-linecap="round" stroke-linejoin="round">\n<g>${rim}</g>\n<g>${art}</g>\n</g>\n</svg>\n`;
};
