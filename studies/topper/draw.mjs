// Shared ink for Maestro Topper, an original California quail conductor.
export const C = {
    ink: '#1b1720',
    coat: '#12736f',
    coatDark: '#0b514f',
    lapel: '#0e8f86',
    cream: '#fff3da',
    vest: '#f1c66b',
    crown: '#8a4b2d',
    lid: '#c98a5e',
    mask: '#2a2430',
    grey: '#9fb0bd',
    greyDark: '#7f93a3',
    beak: '#f08a2c',
    beakDark: '#c9621b',
    tongue: '#e8605a',
    tie: '#e4533f',
    tieDark: '#b23628',
    leg: '#ee9a3a',
    stick: '#fff8e6',
    blush: '#e07a5a',
};
const r = (n) => Math.round(n * 10) / 10;
const r2 = (n) => Math.round(n * 1000) / 1000;
// Large enough for his eyes to act at the size of a phone.
const HEAD = 1.2;
const pt = ([x, y]) => `${r(x)} ${r(y)}`;
// A smooth contour through drawn points, so every cel is shaped by hand rather than turned at a joint.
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
const shape = (d, fill, w = 3.4) =>
    `<path d="${d}" fill="${fill}" stroke="${C.ink}" stroke-width="${w}"/>`;
const flat = (d, fill) => `<path d="${d}" fill="${fill}"/>`;
const line = (d, w = 2.4, colour = C.ink) =>
    `<path d="${d}" fill="none" stroke="${colour}" stroke-width="${w}"/>`;
const placed = (x, y, turn, inside, sx = 1, sy = 1) =>
    `<g transform="translate(${r(x)} ${r(y)}) rotate(${r(turn)}) scale(${sx} ${sy})">${inside}</g>`;

function leg(hip, knee, foot) {
    const d = curve([hip, knee, [foot[0], foot[1] - 5]]);
    const [x, y] = foot;
    const toes = `M${x - 7} ${y - 7}Q${x} ${y - 13} ${x + 6} ${y - 7}Q${x + 23} ${y - 6} ${x + 24} ${y}Q${x + 17} ${y + 3} ${x + 11} ${y}Q${x + 10} ${y + 6} ${x + 2} ${y + 6}Q${x - 3} ${y + 5} ${x - 3} ${y + 1}Q${x - 12} ${y + 4} ${x - 17} ${y}Q${x - 15} ${y - 6} ${x - 7} ${y - 7}Z`;
    return line(d, 12.5) + line(d, 6.5, C.leg) + shape(toes, C.leg, 3);
}

function sleeve([s, e, w], width = 23) {
    const d = curve([s, e, w], false, 4.6);
    return line(d, width + 6.5) + line(d, width, C.coat);
}

const cuff = `<path d="M-7 -13Q3 -15 6 -11L6 11Q2 15 -7 13Q-10 0 -7 -13Z" fill="${C.cream}" stroke="${C.ink}" stroke-width="3"/>`;
// Hands are feathers that behave as three fingers and a thumb, pointing along +x.
const grips = {
    fist: (stick) =>
        cuff +
        shape('M4 -11Q15 -18 26 -13Q33 -8 31 3Q30 14 18 15Q8 15 4 10Z', C.grey) +
        placed(
            18,
            0,
            stick,
            `<path d="M-13 -3.6L76 -2.2Q80 0 76 2.2L-13 3.6Q-18 0 -13 -3.6Z" fill="${C.stick}" stroke="${C.ink}" stroke-width="2.6"/><circle cx="-14" cy="0" r="5" fill="${C.tie}" stroke="${C.ink}" stroke-width="2.4"/>`,
        ) +
        shape(
            'M15 -13Q28 -17 33 -10Q35 -5 28 -4Q34 -1 32 4Q29 8 24 6Q27 12 20 14Q12 15 11 8Q8 -4 15 -13Z',
            C.grey,
            3,
        ) +
        line('M28 -4Q22 -4 19 -2M24 6Q19 6 17 5', 2.2) +
        shape('M7 -9Q12 -20 20 -17Q23 -12 16 -7Z', C.grey, 2.8),
    open: () =>
        cuff +
        shape(
            'M4 -10Q10 -14 14 -15Q17 -30 24 -31Q30 -28 24 -13Q38 -21 45 -17Q47 -11 29 -4Q45 -4 47 2Q46 8 27 7Q36 12 35 17Q29 21 15 13Q8 14 4 10Z',
            C.grey,
        ) +
        line('M24 -13Q20 -9 19 -6M29 -4Q24 -2 22 -1M27 7Q23 6 21 5', 2.1),
    gather: () =>
        cuff +
        shape(
            'M4 -11Q12 -18 20 -20Q29 -24 32 -19Q31 -13 23 -10Q36 -13 39 -7Q38 -1 27 0Q37 2 36 8Q32 13 20 11Q10 15 4 10Z',
            C.grey,
        ) +
        line('M23 -10Q18 -8 17 -5M27 0Q21 0 19 1', 2.1),
};

function eye(x, y, w, h, { look, lid, smile, wink }) {
    if (lid >= 1 || wink) {
        return line(
            `M${x - w} ${y + 2}Q${x} ${wink || smile ? y - 11 : y + 10} ${x + w} ${y + 2}`,
            4.6,
            C.cream,
        );
    }
    const id = `e${Math.round(x * 10)}_${Math.round(y * 10)}`.replace(/-/g, 'm');
    const oval = `M${x - w} ${y}A${w} ${h} 0 1 1 ${x + w} ${y}A${w} ${h} 0 1 1 ${x - w} ${y}Z`;
    const [px, py] = [x + look[0] * w * 0.42, y + look[1] * h * 0.4 + 1.5];
    const under = smile
        ? flat(
              `M${x - w - 2} ${y + h + 3}V${y + h * 0.62}Q${x} ${y + h * 0.18} ${x + w + 2} ${y + h * 0.62}V${y + h + 3}Z`,
              C.mask,
          ) +
          line(
              `M${x - w * 0.86} ${y + h * 0.56}Q${x} ${y + h * 0.2} ${x + w * 0.86} ${y + h * 0.56}`,
              2,
          )
        : '';
    const top =
        lid > 0
            ? flat(
                  `M${x - w - 2} ${y - h - 2}H${x + w + 2}V${y - h + 2 * h * lid}Q${x} ${y - h + 2 * h * lid + 4} ${x - w - 2} ${y - h + 2 * h * lid}Z`,
                  C.lid,
              ) +
              line(
                  `M${x - w} ${y - h + 2 * h * lid}Q${x} ${y - h + 2 * h * lid + 4} ${x + w} ${y - h + 2 * h * lid}`,
                  2.4,
              )
            : '';
    return (
        `<clipPath id="${id}"><path d="${oval}"/></clipPath>` +
        flat(oval, C.cream) +
        `<g clip-path="url(#${id})"><ellipse cx="${r(px)}" cy="${r(py)}" rx="${r(w * 0.52)}" ry="${r(h * 0.56)}" fill="${C.ink}"/><circle cx="${r(px + w * 0.18)}" cy="${r(py - h * 0.24)}" r="${r(w * 0.17)}" fill="#fff"/>${under}${top}</g>` +
        line(oval, 2.8)
    );
}

const brow = (x, y, w, tip) =>
    line(`M${x - w} ${y + tip}Q${x} ${y - 6} ${x + w} ${y - tip}`, 4.4, C.cream);

// Each view is its own drawing: the mask, the beak and the far eye are redrawn as the head comes round.
const views = {
    three: (f) =>
        shape(
            'M-41 -2C-43 -30 -22 -47 4 -46C30 -45 45 -25 43 1C42 27 24 43 0 43C-24 43 -40 24 -41 -2Z',
            C.crown,
        ) +
        flat(
            'M-30 14C-24 -2 -14 -14 -2 -18C16 -24 34 -18 40 -4C43 24 24 41 1 41C-14 41 -25 30 -30 14Z',
            C.cream,
        ) +
        flat(
            'M-22 15C-17 2 -9 -8 1 -11C15 -16 32 -12 37 1C39 23 22 36 3 36C-10 36 -18 27 -22 15Z',
            C.mask,
        ) +
        eye(1, -4, 12, 16, f) +
        eye(26, -5, 9, 15, f) +
        brow(0, -26 - f.brow * 5, 11, f.frown) +
        brow(25, -26 - f.brow * 4, 7, -f.frown) +
        beak(18, 13, 1, f),
    front: (f) =>
        shape(
            'M-43 0C-44 -29 -24 -46 0 -46C24 -46 44 -29 43 0C42 27 24 43 0 43C-24 43 -42 27 -43 0Z',
            C.crown,
        ) +
        flat(
            'M-35 6C-31 -13 -14 -20 0 -16C14 -20 31 -13 35 6C34 29 18 41 0 41C-18 41 -34 29 -35 6Z',
            C.cream,
        ) +
        flat(
            'M-28 8C-25 -7 -11 -13 0 -9C11 -13 25 -7 28 8C27 26 14 36 0 36C-14 36 -27 26 -28 8Z',
            C.mask,
        ) +
        eye(-14, -4, 12, 16, f) +
        eye(14, -4, 12, 16, { ...f, wink: f.winkFar }) +
        brow(-15, -26 - f.brow * 5, 11, f.frown) +
        brow(15, -26 - f.brow * 5, 11, -f.frown) +
        beak(0, 13, 0, f),
    dip: (f) =>
        shape(
            'M-42 4C-46 -26 -24 -46 5 -44C33 -42 46 -20 43 6C40 28 24 40 2 41C-22 42 -39 27 -42 4Z',
            C.crown,
        ) +
        flat(
            'M-28 24C-25 3 -12 -7 3 -10C20 -14 37 -9 42 5C41 28 22 40 3 40C-9 40 -19 35 -25 26Z',
            C.cream,
        ) +
        flat(
            'M-20 24C-16 9 -6 0 5 -3C20 -7 34 -2 38 9C36 28 21 36 5 36C-5 36 -12 32 -17 26Z',
            C.mask,
        ) +
        eye(3, 9, 12, 14, f) +
        eye(28, 8, 9, 13, f) +
        brow(2, -13 - f.brow * 4, 11, f.frown) +
        brow(28, -13 - f.brow * 4, 8, -f.frown) +
        beak(20, 28, 1, f),
    lift: (f) =>
        shape(
            'M-40 5C-44 -24 -26 -45 0 -47C27 -48 45 -29 43 -3C41 24 24 42 0 44C-22 44 -37 29 -40 5Z',
            C.crown,
        ) +
        flat(
            'M-33 6C-29 -12 -16 -24 -1 -28C17 -32 35 -25 41 -9C43 19 24 40 0 42C-16 41 -29 26 -33 6Z',
            C.cream,
        ) +
        flat(
            'M-25 6C-21 -9 -11 -18 1 -21C16 -25 32 -19 37 -4C39 19 22 35 2 37C-12 36 -21 23 -25 6Z',
            C.mask,
        ) +
        eye(0, -12, 12, 16, f) +
        eye(25, -14, 9, 15, f) +
        brow(-3, -32 - f.brow * 3, 11, f.frown) +
        brow(22, -32 - f.brow * 2, 7, -f.frown) +
        beak(18, 4, 1, f),
};

function beak(x, y, side, { open, grin }) {
    const [l, k] = [side ? -13 : -17, side ? 23 : 17];
    const drop = 5 + open * 17;
    const up = 2 + grin * 5;
    const mouth =
        open > 0.08
            ? shape(
                  `M${l} ${2 - up}Q${side * 3} ${8} ${k - 3} ${3 - up * (1 - side)}Q${k - 5} ${drop + 3} ${side * 4} ${drop + 7}Q${l + 3} ${drop + 3} ${l} ${2 - up}Z`,
                  C.beakDark,
                  2.8,
              ) +
              flat(
                  `M${l + 7} ${drop - 1}Q${side * 4} ${drop - 7 + open * 2} ${k - 9} ${drop - 1}Q${side * 4} ${drop + 6} ${l + 7} ${drop - 1}Z`,
                  C.tongue,
              )
            : line(
                  `M${l} ${2 - up}Q${side * 4} ${13} ${k - 4} ${5 - up * (1 - side)}`,
                  3.2,
                  C.beak,
              );
    const top = side
        ? shape(
              `M${l} ${1 - up}Q-6 -11 5 -11Q18 -10 25 3Q25 9 20 8Q12 3 4 5Q-6 6 ${l} ${1 - up}Z`,
              C.beak,
              2.8,
          )
        : shape(
              `M${l} ${1 - up}Q-9 -11 0 -11Q9 -11 ${k} ${1 - up}Q9 5 4 5Q0 12 -4 5Q-9 5 ${l} ${1 - up}Z`,
              C.beak,
              2.8,
          );
    const cheek = line(`M${l - 4} ${-1 - up}Q${l - 1} ${-up - 4} ${l + 3} ${2 - up}`, 2.4, C.cream);
    return `<g transform="translate(${x} ${y})">${mouth}${top}${cheek}<path d="M2 -7Q8 -7 12 -3" fill="none" stroke="#ffc98a" stroke-width="2.4"/></g>`;
}

// The plume is drawn from its root on the crown to its tip, and it always arrives last.
function plume(root, bend, tip) {
    const [dx, dy] = [tip[0] - bend[0], tip[1] - bend[1]];
    const len = Math.hypot(dx, dy) || 1;
    const [nx, ny] = [-dy / len, dx / len];
    const side = (p, w) => [p[0] + nx * w, p[1] + ny * w];
    const mid = [(bend[0] + tip[0]) / 2, (bend[1] + tip[1]) / 2];
    return shape(
        curve(
            [
                root,
                side(bend, 4),
                side(mid, 11),
                side(tip, 8),
                [tip[0] + (dx / len) * 8, tip[1] + (dy / len) * 8],
                side(tip, -8),
                side(mid, -10),
                side(bend, -4),
            ],
            true,
        ),
        C.mask,
        3,
    );
}

const FACE = {
    look: [0.7, 0],
    lid: 0,
    smile: false,
    wink: false,
    winkFar: false,
    brow: 0,
    frown: 0,
    open: 0,
    grin: 1,
};

export function cel(p) {
    const [[nx, ny], [px, py]] = [p.neck, p.pelvis];
    const w = p.width;
    const lean = nx - px;
    const mid = [px + lean * 0.45 + (p.belly ?? 0), (ny + py) / 2 + 8];
    const body = curve(
        [
            [nx - 21, ny + 2],
            [mid[0] - w, mid[1] - 8],
            [px - w * 0.93, py - 8],
            [px - w * 0.45, py + 16],
            [px + w * 0.5, py + 16],
            [px + w * 0.95, py - 8],
            [mid[0] + w, mid[1] - 8],
            [nx + 21, ny + 2],
        ],
        true,
        5.4,
    );
    const front = curve(
        [
            [nx - 5, ny],
            [mid[0] - w * 0.38, mid[1]],
            [px - w * 0.36, py + 8],
            [px + 6, py + 16],
            [px + w * 0.58, py + 8],
            [mid[0] + w * 0.6, mid[1]],
            [nx + 15, ny],
        ],
        true,
        5.4,
    );
    const [t1, t2] = p.tails;
    const tail = (tip, off) =>
        shape(
            curve(
                [
                    [px - w * 0.75 + off, py - 22],
                    [px - w * 0.98 + off, py + 4],
                    tip,
                    [px - w * 0.28 + off, py + 12],
                ],
                true,
                5,
            ),
            C.coatDark,
        );
    const buttons = [0.3, 0.52, 0.74]
        .map(
            (t) =>
                `<circle cx="${r(nx + 5 + (px + 6 - nx - 5) * t + (p.belly ?? 0) * 0.8)}" cy="${r(ny + (py + 14 - ny) * t + 6)}" r="3.4" fill="${C.ink}"/>`,
        )
        .join('');
    const lapels =
        shape(
            `M${r(nx - 17)} ${ny + 4}Q${r(mid[0] - w * 0.62)} ${ny + 20} ${r(mid[0] - w * 0.34)} ${r(mid[1] + 8)}Q${r(nx - 5)} ${ny + 26} ${r(nx + 2)} ${ny + 5}Z`,
            C.lapel,
            2.8,
        ) +
        shape(
            `M${r(nx + 17)} ${ny + 4}Q${r(mid[0] + w * 0.8)} ${ny + 20} ${r(mid[0] + w * 0.6)} ${r(mid[1] + 8)}Q${r(nx + 14)} ${ny + 24} ${r(nx + 8)} ${ny + 5}Z`,
            C.lapel,
            2.8,
        );
    const tie = placed(
        nx + 4,
        ny + 7,
        p.tie ?? 0,
        shape('M0 0Q-15 -13 -20 -8Q-23 1 -18 10Q-12 11 0 2Z', C.tie, 2.8) +
            shape('M0 0Q15 -13 20 -8Q23 1 18 10Q12 11 0 2Z', C.tie, 2.8) +
            shape('M-5 -4H5V6H-5Z', C.tieDark, 2.6),
    );
    const face = { ...FACE, ...p.face };
    const head = placed(
        p.head[0],
        p.head[1],
        p.tilt,
        plume([4, -41], p.plume[0], p.plume[1]) + views[p.view](face),
        r2(HEAD * (p.squash?.[0] ?? 1)),
        r2(HEAD * (p.squash?.[1] ?? 1)),
    );
    const arm = ({ s, e, w: wrist, turn, grip, stick = 0 }) => ({
        sleeve: sleeve([s, e, wrist]),
        hand: placed(wrist[0], wrist[1], turn, grips[grip](stick)),
    });
    const [free, baton] = [arm(p.free), arm(p.baton)];
    const [l, q] = p.knees;
    const all = [
        leg([px - 15, py + 8], l, [178, 345]),
        leg([px + 17, py + 8], q, [222, 345]),
        tail(t2, 12),
        tail(t1, 0),
        p.free.behind ? free.sleeve + free.hand : '',
        shape(body, C.coat),
        flat(front, C.vest),
        line(front, 2.8),
        buttons,
        lapels,
        p.smear ? flat(curve(p.smear, true, 5), C.stick).replace('/>', ' opacity="0.75"/>') : '',
        baton.sleeve,
        p.baton.front ? '' : baton.hand,
        tie,
        head,
        p.baton.front ? baton.hand : '',
        p.free.behind ? '' : free.sleeve + free.hand,
    ].join('');
    return all;
}
const OPEN =
    '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1320" viewBox="0 0 400 440">';
// The pale rim keeps his ink clear of a dark park, as on the site's present sheet.
export const svg = (p) => {
    const art = cel(p);
    const rim = art
        .replace(/<clipPath.*?<\/clipPath>/g, '')
        .replace(/ clip-path="[^"]*"/g, '')
        .replace(/fill="(?!none)[^"]*"/g, 'fill="#fff6e6"')
        .replace(/stroke="[^"]*"/g, 'stroke="#fff6e6"')
        .replace(/ opacity="[^"]*"/g, ' opacity="0"')
        .replace(/stroke-width="([\d.]+)"/g, (_, n) => `stroke-width="${r(Number(n) + 5.6)}"`);
    return `${OPEN}\n<g stroke-linecap="round" stroke-linejoin="round">\n<g>${rim}</g>\n<g>${art}</g>\n</g>\n</svg>\n`;
};
