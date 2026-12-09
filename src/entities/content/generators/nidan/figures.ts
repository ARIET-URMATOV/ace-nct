import type { Drawing, Problem, Shape } from "../../model/types";

/**
 * Drawings for the Nidan geometry types, built from each task's own data (`problem.given`),
 * so every variant gets a figure that matches its numbers. On ОГЭ/ЕГЭ part 2 the student draws
 * the figure, so these are shown on request and with the solution, not in the statement.
 */

type P = [number, number];
type Pts = Record<string, P>;

const rad = (deg: number) => (deg * Math.PI) / 180;
const add = (a: P, b: P): P => [a[0] + b[0], a[1] + b[1]];
const sub = (a: P, b: P): P => [a[0] - b[0], a[1] - b[1]];
const mul = (a: P, k: number): P => [a[0] * k, a[1] * k];
const lerp = (a: P, b: P, t: number): P => add(a, mul(sub(b, a), t));
const len = (a: P) => Math.hypot(a[0], a[1]);
const dist = (a: P, b: P) => len(sub(a, b));
const dir = (deg: number): P => [Math.cos(rad(deg)), Math.sin(rad(deg))];
const unit = (a: P) => mul(a, 1 / len(a));
const perp = (a: P): P => [-a[1], a[0]];

/** The foot of the perpendicular from p to line ab. */
const foot = (p: P, a: P, b: P): P => {
    const d = sub(b, a);
    const t = ((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1]) / (d[0] * d[0] + d[1] * d[1]);
    return lerp(a, b, t);
};

/** Where lines ab and cd meet. */
const meet = (a: P, b: P, c: P, d: P): P => {
    const r = sub(b, a), s = sub(d, c);
    const t = ((c[0] - a[0]) * s[1] - (c[1] - a[1]) * s[0]) / (r[0] * s[1] - r[1] * s[0]);
    return add(a, mul(r, t));
};

/** The circle through three points. */
const circum = (a: P, b: P, c: P) => {
    const d = 2 * (a[0] * (b[1] - c[1]) + b[0] * (c[1] - a[1]) + c[0] * (a[1] - b[1]));
    const sq = (p: P) => p[0] * p[0] + p[1] * p[1];
    const centre: P = [
        (sq(a) * (b[1] - c[1]) + sq(b) * (c[1] - a[1]) + sq(c) * (a[1] - b[1])) / d,
        (sq(a) * (c[0] - b[0]) + sq(b) * (a[0] - c[0]) + sq(c) * (b[0] - a[0])) / d,
    ];
    return { centre, r: dist(centre, a) };
};

/** The point on a bisector: from vertex v between rays to a and b. */
const bisector = (v: P, a: P, b: P): P => add(v, add(unit(sub(a, v)), unit(sub(b, v))));

/** Finds x in [lo, hi] with f(x) = 0 when f changes sign there. */
const solve = (f: (x: number) => number, lo: number, hi: number): number | null => {
    let a = lo, b = hi, fa = f(a);
    if (!Number.isFinite(fa) || fa * f(b) > 0) return null;
    for (let i = 0; i < 80; i++) {
        const m = (a + b) / 2, fm = f(m);
        if (fa * fm <= 0) b = m;
        else { a = m; fa = fm; }
    }
    return (a + b) / 2;
};

/** Oblique projection for solids: depth goes up and to the right. */
const p3 = (x: number, y: number, z: number): P => [x + 0.42 * y, z + 0.32 * y];

const arc = (c: P, r: number, from: number, to: number, n = 64): P[] =>
    Array.from({ length: n + 1 }, (_, i) => add(c, mul(dir(from + ((to - from) * i) / n), r)));

interface Spec {
    pts: Pts;
    /** Closed polygons and open paths by point names, e.g. "ABCD"; names with digits as "B1". */
    polygons?: string[];
    paths?: string[];
    dashed?: string[];
    accent?: string[];
    circles?: { centre: P; r: number; dashed?: boolean }[];
    curves?: { points: P[]; dashed?: boolean }[];
    /** Points drawn without a label. */
    hidden?: string[];
}

/** "B1" → "B₁". */
const subscript = (name: string) => name.replace(/\d/g, (d) => "₀₁₂₃₄₅₆₇₈₉"[Number(d)]);

/** Splits "AB1C" into ["A", "B1", "C"]. */
const names = (s: string) => s.match(/[A-Z][0-9]*/g) ?? [];

/** Lays the spec out: scaled to a 10-unit width, labels placed away from the figure's centre. */
const figure = (spec: Spec): Drawing | undefined => {
    const all = Object.values(spec.pts);
    const extra = (spec.circles ?? []).flatMap((c) => [add(c.centre, [c.r, c.r]), sub(c.centre, [c.r, c.r])]);
    const bounds = [...all, ...extra, ...(spec.curves ?? []).flatMap((c) => c.points)];
    if (bounds.some((p) => !Number.isFinite(p[0]) || !Number.isFinite(p[1]))) return undefined;
    const xs = bounds.map((p) => p[0]), ys = bounds.map((p) => p[1]);
    const [minX, maxX, minY, maxY] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    const size = Math.max(maxX - minX, (maxY - minY) * 1.25, 1e-9);
    const k = 10 / size;
    const T = (p: P): [number, number] => [round((p[0] - minX) * k), round((p[1] - minY) * k)];
    const centre = mul(all.reduce((s, p) => add(s, p), [0, 0] as P), 1 / all.length);
    const place = (p: P) => {
        const d = sub(p, centre);
        if (len(d) < 1e-9) return "ne" as const;
        const a = (Math.atan2(d[1], d[0]) * 180) / Math.PI;
        const dirs = ["e", "ne", "n", "nw", "w", "sw", "s", "se"] as const;
        return dirs[((Math.round(a / 45) % 8) + 8) % 8];
    };
    const line = (s: string, closed: boolean, extraProps: Partial<Extract<Shape, { kind: "line" }>> = {}): Shape =>
        ({ kind: "line", points: names(s).map((n) => T(spec.pts[n])), ...(closed ? { closed } : {}), ...extraProps });
    const shapes: Shape[] = [
        ...(spec.circles ?? []).map((c): Shape => ({ kind: "circle", centre: T(c.centre), r: round(c.r * k), ...(c.dashed ? { dashed: true } : {}) })),
        ...(spec.curves ?? []).map((c): Shape => ({ kind: "line", points: c.points.map(T), ...(c.dashed ? { dashed: true } : {}) })),
        ...(spec.polygons ?? []).map((s) => line(s, true)),
        ...(spec.paths ?? []).map((s) => line(s, false)),
        ...(spec.dashed ?? []).map((s) => line(s, false, { dashed: true })),
        ...(spec.accent ?? []).map((s) => line(s, false, { accent: true })),
        ...Object.entries(spec.pts).map(([name, p]): Shape => ({
            kind: "point", at: T(p), ...(spec.hidden?.includes(name) ? {} : { label: subscript(name), place: place(p) }),
        })),
    ];
    const h = (maxY - minY) * k;
    return { view: [-1.2, -1.2, round(11.2), round(h + 1.2)], shapes };
};

const round = (v: number) => Math.round(v * 1000) / 1000 + 0;

type Given = Record<string, number>;
type Builder = (g: Given, p: Problem) => Spec | undefined;

const builders: Record<string, Builder> = {
    /* ── ОГЭ 23 ── */
    "oge23-rhombus-height": ({ dh, ch }) => {
        const a = dh + ch, h = Math.sqrt(a * a - dh * dh);
        const D: P = [0, 0], C: P = [a, 0], H: P = [dh, 0], A: P = [dh, h];
        return { pts: { A, B: add(A, [a, 0]), C, D, H }, polygons: ["ABCD"], paths: ["AH"] };
    },
    "oge23-parallel-segments": ({ ab, dc, ac }) => {
        const h = Math.min(ac * 0.55, ab * 0.8), A: P = [0, 0], B: P = [ab, 0];
        const C: P = [Math.sqrt(Math.max(ac * ac - h * h, 1)), h], D = sub(C, [dc, 0]);
        return { pts: { A, B, C, D, M: meet(A, C, B, D) }, paths: ["AB", "DC", "AC", "BD"] };
    },
    "oge23-altitude-circle": ({ bh }) => {
        const H: P = [0, 0], B: P = [0, bh], A: P = [-bh * 0.75, 0], C: P = [bh / 0.75, 0];
        return { pts: { A, B, C, H, P: foot(H, A, B), K: foot(H, C, B) }, polygons: ["ABC"], paths: ["BH", "PK"], circles: [{ centre: [0, bh / 2], r: bh / 2 }] };
    },
    "oge23-trapezoid-bisectors": ({ af, bf }) => {
        const half = Math.atan(bf / af) * 180 / Math.PI, ab = Math.hypot(af, bf);
        const A: P = [0, 0], B = mul(dir(2 * half), ab), C = add(B, [ab * 0.7, 0]);
        const D: P = [Math.max(C[0], 0) + ab * 0.6, 0];
        return { pts: { A, B, C, D, F: mul(dir(half), af) }, polygons: ["ABCD"], paths: ["AF", "BF"] };
    },
    "oge23-parallel-to-bases": ({ ad, bc, cf, df }) => {
        const h = ad * 0.45, s = (ad - bc) / 2 * 0.8, A: P = [0, 0], D: P = [ad, 0], B: P = [s, h], C: P = [s + bc, h];
        const t = cf / (cf + df);
        return { pts: { A, B, C, D, E: lerp(B, A, t), F: lerp(C, D, t) }, polygons: ["ABCD"], paths: ["EF"] };
    },
    "oge23-parallelogram-bisector": ({ bk, ck }) => {
        const A: P = [0, 0], B = mul(dir(60), bk), bc = bk + ck;
        return { pts: { A, B, C: add(B, [bc, 0]), D: [bc, 0], K: add(B, [bk, 0]) }, polygons: ["ABCD"], paths: ["AK"] };
    },
    "oge23-trapezoid-angles": ({ beta, gamma, cd }) => {
        const h = cd * Math.sin(rad(gamma)), ab = h / Math.sin(rad(180 - beta));
        const A: P = [0, 0], B = mul(dir(180 - beta), ab), C = add(B, [Math.max(h, cd * 0.5) * 1.2, 0]);
        const D = sub(C, mul(dir(gamma), cd));
        return { pts: { A, B, C, D }, polygons: ["ABCD"] };
    },
    "oge23-leg-projection": ({ ah, ac }) => {
        const A: P = [0, 0], C: P = [ac, 0], H: P = [ah, 0];
        return { pts: { A, B: [ah, Math.sqrt(ah * (ac - ah))], C, H }, polygons: ["ABC"], paths: ["BH"] };
    },
    "oge23-circle-two-vertices": () => {
        const A: P = [0, 0], B = mul(dir(55), 6), C: P = [8, 0], K = lerp(A, B, 0.45);
        const P_ = mul(unit(C), (dist(A, K) * dist(A, B)) / dist(A, C));
        const c = circum(B, C, K);
        return { pts: { A, B, C, K, P: P_ }, polygons: ["ABC"], paths: ["KP"], circles: [c] };
    },
    "oge23-parallel-line": ({ mn, ac }) => {
        const A: P = [0, 0], C: P = [ac, 0], B: P = [ac * 0.35, ac * 0.7], k = mn / ac;
        return { pts: { A, B, C, M: lerp(B, A, k), N: lerp(B, C, k) }, polygons: ["ABC"], paths: ["MN"] };
    },
    "oge23-rhombus-angles": ({ d, diag }) => {
        const p = diag / 2, q = 1 / Math.sqrt(1 / (d * d) - 1 / (p * p));
        const O: P = [0, 0], A: P = [-p, 0], B: P = [0, q], C: P = [p, 0], D: P = [0, -q];
        return { pts: { A, B, C, D, O, X: foot(O, A, B) }, polygons: ["ABCD"], paths: ["AC", "BD"], dashed: ["OX"], hidden: ["X"] };
    },
    "oge23-centre-on-side": ({ diameter, ab }) => {
        const r = diameter / 2, O: P = [0, 0], B: P = [0, r], A: P = [-ab, r];
        return { pts: { A, B, C: add(O, mul(unit(sub(O, A)), r)), O }, polygons: ["ABC"], circles: [{ centre: O, r }] };
    },
    "oge23-law-of-sines": ({ b, c, r }) => ({
        pts: { A: mul(dir(90), r), B: mul(dir(90 + 2 * c), r), C: mul(dir(90 - 2 * b), r) },
        polygons: ["ABC"], circles: [{ centre: [0, 0], r }],
    }),
    "oge23-hypotenuse-height": (g, p) => {
        const legA = g.a, legB = p.legs ? g.b : Math.sqrt(g.c * g.c - g.a * g.a);
        const C: P = [0, 0], A: P = [legB, 0], B: P = [0, legA];
        return { pts: { A, B, C, H: foot(C, A, B) }, polygons: ["ABC"], paths: ["CH"] };
    },
    "oge23-chords": ({ ab, d1, d2: given2, cd }) => {
        // Either the second distance or the second chord is given, depending on the question.
        const r = Math.hypot(ab / 2, d1), d2 = given2 ?? Math.sqrt(Math.max(r * r - (cd / 2) ** 2, 0));
        const half = Math.sqrt(Math.max(r * r - d2 * d2, 0));
        const O: P = [0, 0];
        return {
            pts: { A: [-ab / 2, -d1], B: [ab / 2, -d1], C: [-half, d2], D: [half, d2], O, M: [0, -d1], N: [0, d2] },
            paths: ["AB", "CD"], dashed: ["MN"], circles: [{ centre: O, r }], hidden: ["M", "N"],
        };
    },

    /* ── ОГЭ 25 ── */
    "oge25-inscribed-diagonals": ({ ab, cd, angle }) => {
        const total = 2 * angle;
        const alpha = solve((x) => Math.sin(rad(x / 2)) * cd - Math.sin(rad((total - x) / 2)) * ab, 0.01, total - 0.01) ?? total / 2;
        const rest = (360 - total) / 2, start = 200;
        const at = (deg: number) => dir(deg);
        const A = at(start), B = at(start + alpha), C = at(start + alpha + rest), D = at(start + total + rest);
        return { pts: { A, B, C, D, K: meet(A, C, B, D) }, polygons: ["ABCD"], paths: ["AC", "BD"], circles: [{ centre: [0, 0], r: 1 }] };
    },
    "oge25-bisector-altitude": ({ p, q, bc }) => {
        const a = Math.acos(q / p), s = Math.min((bc * 0.9) / Math.sin(a), bc * 1.2);
        const A: P = [0, 0], B = mul([Math.cos(a), Math.sin(a)], s), H: P = [B[0], 0];
        const C: P = [B[0] + Math.sqrt(Math.max(bc * bc - B[1] * B[1], 1)), 0];
        return { pts: { A, B, C, H, L: meet(A, bisector(A, B, C), B, H) }, polygons: ["ABC"], paths: ["BH", "AL"], hidden: ["L"] };
    },
    "oge25-tangent-trapezoid": ({ ad, bc }) => {
        const h = ad * 0.6, k = 1 - bc / ad;
        const y0 = solve((y) => y * y * k - 2 * h * y + (bc * bc - bc * ad + h * h), 0, h) ?? h / 2;
        const r = (ad * ad + y0 * y0) / (2 * ad), E: P = [0, y0], C: P = [bc, h], D: P = [ad, 0];
        return { pts: { A: [0, 0], B: [0, h], C, D, E, F: foot(E, C, D) }, polygons: ["ABCD"], dashed: ["EF"], circles: [{ centre: [r, y0], r }], hidden: ["F"] };
    },
    "oge25-tangential-trapezoid": ({ perimeter, area }) => {
        const l = perimeter / 4, h = (4 * area) / perimeter, diff = Math.sqrt(Math.max(l * l - h * h, 0));
        const a = perimeter / 4 + diff, b = perimeter / 4 - diff;
        const A: P = [0, 0], D: P = [a, 0], B: P = [(a - b) / 2, h], C: P = [(a + b) / 2, h];
        return { pts: { A, B, C, D, O: meet(A, C, B, D) }, polygons: ["ABCD"], paths: ["AC", "BD"], circles: [{ centre: [a / 2, h / 2], r: h / 2, dashed: true }] };
    },
    "oge25-parallelogram-bisectors": ({ bc, d }) => {
        const ab = (2 * d) / Math.sin(rad(60)), A: P = [0, 0], B = mul(dir(60), ab), D: P = [bc, 0], C = add(B, [bc, 0]);
        return { pts: { A, B, C, D, K: meet(A, bisector(A, B, D), B, bisector(B, A, C)) }, polygons: ["ABCD"], paths: ["AK", "BK"] };
    },
    "oge25-bisector-median": ({ length: L }) => {
        const A: P = [-L / 2, 0], D: P = [L / 2, 0], B: P = [0, (3 * L) / 4];
        return { pts: { A, B, C: [L, (-3 * L) / 4], D, E: [0, -L / 4] }, polygons: ["ABC"], paths: ["AD", "BE"] };
    },
    "oge25-semicircle-orthocentre": ({ ad, md }) => {
        const x = md * 0.8, B: P = [-x, 0], C: P = [(md * md) / x, 0], A: P = [0, ad];
        const mid = (B[0] + C[0]) / 2, r = (C[0] - B[0]) / 2;
        return { pts: { A, B, C, D: [0, 0], M: [0, md], H: [0, (md * md) / ad] }, polygons: ["ABC"], paths: ["AD"], curves: [{ points: arc([mid, 0], r, 0, 180) }] };
    },
    "oge25-tangent-to-ray": ({ am, an, w, D: den }) => {
        const angle = Math.acos(Math.sqrt(w) / den), A: P = [0, 0], M: P = [am, 0], N: P = [an, 0];
        const T = mul([Math.cos(angle), Math.sin(angle)], Math.sqrt(am * an));
        const O = meet(T, add(T, perp([Math.cos(angle), Math.sin(angle)])), [(am + an) / 2, 0], [(am + an) / 2, 1]);
        return { pts: { A, B: mul([Math.cos(angle), Math.sin(angle)], an * 1.25), C: [an * 1.2, 0], M, N }, paths: ["AB", "AC"], circles: [{ centre: O, r: dist(O, M) }] };
    },
    "oge25-tangent-circles": ({ r1, r2 }) => {
        const O1: P = [0, 0], O2: P = [r1 + r2, 0], phi = Math.acos((r1 - r2) / (r1 + r2));
        const u: P = [Math.cos(phi), Math.sin(phi)], v: P = [Math.cos(phi), -Math.sin(phi)];
        return {
            pts: { A: mul(u, r1), B: mul(v, r1), C: add(O2, mul(u, r2)), D: add(O2, mul(v, r2)) },
            paths: ["AC", "BD"], dashed: ["AB", "CD"], circles: [{ centre: O1, r: r1 }, { centre: O2, r: r2 }],
        };
    },
    "oge25-trapezoid-midlines": ({ alpha, first, second }) => {
        const big = Math.max(first, second), small = Math.min(first, second), a = big + small, b = big - small;
        const A: P = [0, 0], D: P = [a, 0], P_ = mul(dir(alpha), a * Math.cos(rad(alpha)));
        const B = lerp(P_, A, b / a), C = lerp(P_, D, b / a);
        return { pts: { A, B, C, D, M: lerp(A, B, 0.5), N: lerp(D, C, 0.5), K: lerp(B, C, 0.5), L: lerp(A, D, 0.5) }, polygons: ["ABCD"], dashed: ["MN", "KL"], hidden: ["M", "N", "K", "L"] };
    },
    "oge25-bisector-midpoint": ({ ab, cd, bc }) => {
        const make = (a: number) => {
            const A: P = [0, 0], B = mul([Math.cos(a), Math.sin(a)], ab), C = add(B, [bc, 0]);
            const D: P = [C[0] + Math.sqrt(Math.max(cd * cd - C[1] * C[1], 0)), 0];
            return { A, B, C, D };
        };
        const miss = (a: number) => {
            const { A, B, C, D } = make(a), M = lerp(A, B, 0.5), u = unit(sub(A, D)), w = unit(sub(C, D)), m = unit(sub(M, D));
            return Math.acos(u[0] * m[0] + u[1] * m[1]) - Math.acos(w[0] * m[0] + w[1] * m[1]);
        };
        const a = solve(miss, 0.15, Math.PI - 0.15) ?? 1.1;
        const { A, B, C, D } = make(a);
        return { pts: { A, B, C, D, M: lerp(A, B, 0.5) }, polygons: ["ABCD"], paths: ["DM"] };
    },
    "oge25-circumcentre-perpendicular": ({ ab, ac }) => {
        const A: P = [0, 0], B = mul(dir(70), ab), C: P = [ac, 0], O = circum(A, B, C).centre;
        return { pts: { A, B, C, O, D: meet(B, add(B, perp(sub(O, A))), A, C) }, polygons: ["ABC"], paths: ["AO", "BD"] };
    },
    "oge25-parallelogram-incentre": ({ ao, toAD, r }) => {
        const th = Math.asin(toAD / ao), half = Math.asin(r / ao), H = toAD + r;
        const A: P = [0, 0], O = mul([Math.cos(th), Math.sin(th)], ao);
        const B = mul([Math.cos(th + half), Math.sin(th + half)], H / Math.sin(th + half));
        const C = mul([Math.cos(th - half), Math.sin(th - half)], H / Math.sin(th - half));
        return { pts: { A, B, C, D: sub(C, B), O }, polygons: ["ABCD"], paths: ["AC"], circles: [{ centre: O, r }] };
    },
    "oge25-circle-tangent-side": ({ ad, bc, ab }) => {
        const pa = (ab * ad) / (ad - bc), pd = Math.sqrt(Math.max(ad * ad - pa * pa, 1));
        const A0: P = [pa, 0], D0: P = [0, pd], B0 = mul(A0, bc / ad), C0 = mul(D0, bc / ad);
        const m = (A0[0] + B0[0]) / 2, y = Math.sqrt(Math.max(m * m - (A0[0] - m) ** 2, 0)), O0: P = [m, y];
        // Turn the figure so that AD is horizontal and the legs meet above it.
        const ang = Math.atan2(D0[1] - A0[1], D0[0] - A0[0]);
        const R = (p: P): P => { const c = Math.cos(Math.PI - ang), s = Math.sin(Math.PI - ang); return [p[0] * c - p[1] * s, -(p[0] * s + p[1] * c)]; };
        return { pts: { A: R(A0), B: R(B0), C: R(C0), D: R(D0) }, polygons: ["ABCD"], circles: [{ centre: R(O0), r: m }] };
    },
    "oge25-equidistant-midpoint": ({ bc, b, c }) => {
        const tc = 2 * b - 180, tb = 360 - 2 * c, R = bc / (2 * Math.sin(rad((tb - tc) / 2)));
        return { pts: { A: [-R, 0], B: mul(dir(tb), R), C: mul(dir(tc), R), D: [R, 0], M: [0, 0] }, polygons: ["ABCD"], circles: [{ centre: [0, 0], r: R, dashed: true }] };
    },

    /* ── ОГЭ 24: proofs, a generic figure with the usual letters ── */
    "oge24-trapezoid-similar": ({ bc, ad }) => {
        const h = ad * 0.5, s = (ad - bc) / 2;
        return { pts: { A: [0, 0], B: [s, h], C: [s + bc, h], D: [ad, 0] }, polygons: ["ABCD"], paths: ["BD"] };
    },
    "oge24-bisectors-equidistant": () => {
        const A: P = [0, 0], D: P = [10, 0], B: P = [1.5, 5], C: P = [7, 6];
        const N = meet(B, bisector(B, A, C), A, D);
        return { pts: { A, B, C, D, N }, polygons: ["ABCD"], paths: ["BN", "CN"] };
    },
    "oge24-line-through-centre": () => {
        const A: P = [0, 0], B: P = [3, 5], C: P = [12, 5], D: P = [9, 0], N = lerp(A, C, 0.5);
        const Pp = lerp(A, B, 0.3), E = add(N, sub(N, Pp));
        return { pts: { A, B, C, D, N, P: Pp, E }, polygons: ["ABCD"], paths: ["AC", "BD", "PE"] };
    },
    "oge24-intersecting-circles": () => {
        const E: P = [0, 0], F: P = [2.2, 0], r1 = 4, d = 2.2;
        const x = (d * d + r1 * r1 - 3 * 3) / (2 * d) , y = Math.sqrt(r1 * r1 - x * x);
        return { pts: { E, F, M: [x, y], N: [x, -y] }, paths: ["EF", "MN"], circles: [{ centre: E, r: r1 }, { centre: F, r: 3 }] };
    },
    "oge24-midline-point": () => {
        const A: P = [0, 0], B: P = [2.5, 5], C: P = [7.5, 5], D: P = [11, 0], N = lerp(lerp(A, B, 0.5), lerp(D, C, 0.5), 0.4);
        return { pts: { A, B, C, D, N, M: lerp(A, B, 0.5), K: lerp(D, C, 0.5) }, polygons: ["ABCD"], paths: ["BN", "CN", "AN", "DN"], dashed: ["MK"], hidden: ["M", "K"] };
    },
    "oge24-obtuse-altitudes": () => {
        const A: P = [0, 0], B: P = [9, 0], C: P = [-2.5, 4.5];
        const C1 = foot(C, A, B), B1 = foot(B, A, C);
        return { pts: { A, B, C, C1, B1 }, polygons: ["ABC"], paths: ["CC1", "BB1"], dashed: ["AC1", "AB1"] };
    },
    "oge24-trapezoid-midpoint": () => {
        const A: P = [0, 0], B: P = [2.5, 5], C: P = [7.5, 5], D: P = [11, 0];
        return { pts: { A, B, C, D, N: lerp(C, D, 0.5) }, polygons: ["ABCD"], paths: ["AN", "BN"] };
    },
    "oge24-cyclic-extensions": () => {
        const A = dir(215), B = dir(150), C = dir(60), D = dir(-35), N = meet(A, D, B, C);
        return { pts: { A, B, C, D, N }, polygons: ["ABCD"], dashed: ["DN", "CN"], circles: [{ centre: [0, 0], r: 1 }] };
    },
    "oge24-inner-tangent": () => {
        const M: P = [0, 0], N: P = [10, 0], r1 = 2.4, r2 = 3.6, K: P = [10 * r1 / (r1 + r2), 0];
        const t = Math.asin((r1 + r2) / 10), u = dir(90 - (t * 180) / Math.PI);
        return { pts: { M, N, K, A: add(M, mul(u, r1)), B: sub(N, mul(u, r2)) }, paths: ["MN", "AB"], dashed: ["MA", "NB"], circles: [{ centre: M, r: r1 }, { centre: N, r: r2 }] };
    },
    "oge24-diagonal-triangles": () => {
        const A: P = [0, 0], B: P = [2.5, 5], C: P = [7, 5], D: P = [11, 0];
        return { pts: { A, B, C, D, N: meet(A, C, B, D) }, polygons: ["ABCD"], paths: ["AC", "BD"] };
    },

    /* ── ЕГЭ 14: solids in oblique projection, hidden edges dashed ── */
    "ege14-box": ({ p, q, r }) => {
        const v = (x: number, y: number, z: number) => p3(x, y, z);
        return {
            pts: { A: v(0, 0, 0), B: v(p, 0, 0), C: v(p, q, 0), D: v(0, q, 0), A1: v(0, 0, r), B1: v(p, 0, r), C1: v(p, q, r), D1: v(0, q, r) },
            paths: ["ABCC1D1A1A", "BB1C1", "A1B1"], dashed: ["AD", "DC", "DD1", "A1D", "BD"], accent: ["A1B"],
        };
    },
    "ege14-pyramid": ({ a, b }) => {
        const hgt = Math.sqrt(Math.max(b * b - (a * a) / 2, 1)), v = (x: number, y: number, z: number) => p3(x, y, z);
        return { pts: { A: v(0, 0, 0), B: v(a, 0, 0), C: v(a, a, 0), D: v(0, a, 0), S: v(a / 2, a / 2, hgt) }, paths: ["ABCS", "AS", "BS"], dashed: ["AD", "DC", "DS"] };
    },
    "ege14-prism": ({ a }, p) => {
        const c = typeof p.c === "number" ? p.c : a, s = (a * Math.sqrt(3)) / 2, v = (x: number, y: number, z: number) => p3(x, y, z);
        const A = v(0, 0, 0), B = v(a, 0, 0), C = v(a / 2, s, 0), A1 = v(0, 0, c), B1 = v(a, 0, c), C1 = v(a / 2, s, c);
        return { pts: { A, B, C, A1, B1, C1, K: lerp(A1, B1, 0.5) }, paths: ["ABB1A1A", "A1C1B1", "BC"], dashed: ["AC", "CC1"], accent: ["AK", "KC"] };
    },
    "ege14-cylinder": (_, p) => {
        const h = typeof p.h === "number" ? Math.min(Math.max(p.h, 1), 3.5) : 2;
        const ring = (z: number) => Array.from({ length: 73 }, (_, i) => p3(Math.cos(rad(i * 5)), Math.sin(rad(i * 5)), z));
        const bAngle = 115;
        const A = p3(-1, 0, 0), C = p3(1, 0, 0), B = p3(Math.cos(rad(bAngle)), Math.sin(rad(bAngle)), 0), C1 = p3(1, 0, h);
        return { pts: { A, B, C, C1 }, curves: [{ points: ring(0) }, { points: ring(h) }], paths: ["AC", "AB", "BC", "CC1", "AC1"], dashed: ["BC1"] };
    },

    /* ── ЕГЭ 17 ── */
    "ege17-tangent-angle": ({ ac, ab }) => {
        const r = Math.hypot(ac, ab) / 2, O: P = [0, 0], B: P = [0, -r], C: P = [0, r];
        const angle = solve((t) => dist(add(O, mul(dir(t), r)), B) - ab, -89.9, 89.9) ?? 10;
        const A = mul(dir(angle), r), N = meet(B, add(B, [1, 0]), A, add(A, perp(A)));
        return { pts: { A, B, C, N, O }, paths: ["NA", "NB", "BC", "AC"], dashed: ["NO"], circles: [{ centre: O, r }] };
    },
    "ege17-isosceles-split": ({ ac, bd }) => {
        const xb = (ac * ac - 2 * bd * bd) / (2 * bd), h = Math.sqrt(Math.max(bd * bd - xb * xb, 0));
        if (!(xb > 0 && h > 0)) return undefined;
        const A: P = [0, 0], B: P = [xb, h];
        return { pts: { A, B, C: add(B, [bd, 0]), D: [2 * xb, 0] }, polygons: ["ABCD"], paths: ["BD", "AC"] };
    },
    "ege17-orthocentre": ({ a }) => {
        const A: P = [0, 0], C: P = [10, 0], B = mul(dir(a), 8);
        const M = foot(B, A, C), N = foot(C, A, B), H = meet(B, M, C, N), O = circum(A, B, C).centre;
        return { pts: { A, B, C, M, N, H, O }, polygons: ["ABC"], paths: ["BM", "CN", "AH", "AO"] };
    },
};

/** The drawing for a task, or nothing when its type has no figure or the data does not fit. */
export const figureFor = (taskTypeId: string, problem: Problem | undefined): Drawing | undefined => {
    const build = builders[taskTypeId];
    if (!build || !problem) return undefined;
    try {
        const spec = build((problem.given ?? {}) as Given, problem);
        return spec && figure(spec);
    } catch {
        return undefined;
    }
};

export const hasFigure = (taskTypeId: string) => taskTypeId in builders;
