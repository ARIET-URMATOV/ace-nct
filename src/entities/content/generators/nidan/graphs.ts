import type { End, Piece } from "./algebra";
import type { Drawing, Shape } from "../../model/types";
import { t } from "./common";

/**
 * Graphs made of pieces — parabolas, lines and hyperbolas p/x + c — for ОГЭ task 22.
 * The generator uses this to find for which m the line y = m meets the graph a given
 * number of times; the verifier finds the same set on its own with sympy.
 */

export type Fn =
    | { kind: "poly"; a: number; b: number; c: number }
    | { kind: "hyp"; p: number; c: number };

export interface Segment {
    from: number;
    to: number;
    fromClosed: boolean;
    toClosed: boolean;
    fn: Fn;
}

export interface Graph {
    segments: Segment[];
    /** Points removed from the domain, e.g. where a cancelled factor was zero. */
    holes: number[];
}

const EPS = 1e-9;
const same = (a: number, b: number) => Math.abs(a - b) < EPS;
const round = (v: number) => Math.round(v * 1e9) / 1e9;

export const poly = (a: number, b: number, c: number): Fn => ({ kind: "poly", a, b, c });
export const hyp = (p: number, c = 0): Fn => ({ kind: "hyp", p, c });

export const value = (fn: Fn, x: number) => (fn.kind === "poly" ? fn.a * x * x + fn.b * x + fn.c : fn.p / x + fn.c);

const inside = (s: Segment, x: number) =>
    (x > s.from + EPS || (s.fromClosed && same(x, s.from))) && (x < s.to - EPS || (s.toClosed && same(x, s.to)));

const defined = (g: Graph, s: Segment, x: number) =>
    inside(s, x) && !g.holes.some((h) => same(h, x)) && !(s.fn.kind === "hyp" && same(x, 0));

/** Solutions of f(x) = m on the whole graph. */
export const solutions = (g: Graph, m: number): number[] => {
    const found: number[] = [];
    for (const s of g.segments) {
        const fn = s.fn;
        let xs: number[] = [];
        if (fn.kind === "hyp") {
            if (!same(m, fn.c)) xs = [fn.p / (m - fn.c)];
        } else if (Math.abs(fn.a) < EPS) {
            if (Math.abs(fn.b) > EPS) xs = [(m - fn.c) / fn.b];
        } else {
            const d = fn.b * fn.b - 4 * fn.a * (fn.c - m);
            if (Math.abs(d) < EPS) xs = [-fn.b / (2 * fn.a)];
            else if (d > 0) xs = [(-fn.b - Math.sqrt(d)) / (2 * fn.a), (-fn.b + Math.sqrt(d)) / (2 * fn.a)];
        }
        for (const x of xs) if (defined(g, s, x) && !found.some((f) => same(f, x))) found.push(x);
    }
    return found;
};

/** Values of m where the number of solutions can change. */
export const criticalValues = (g: Graph): number[] => {
    const values: number[] = [];
    for (const s of g.segments) {
        const fn = s.fn;
        for (const x of [s.from, s.to]) if (Number.isFinite(x) && !(fn.kind === "hyp" && same(x, 0))) values.push(value(fn, x));
        if (fn.kind === "poly" && Math.abs(fn.a) > EPS) {
            const vx = -fn.b / (2 * fn.a);
            if (vx > s.from && vx < s.to) values.push(value(fn, vx));
        }
        if (fn.kind === "hyp") values.push(fn.c);
    }
    for (const h of g.holes) {
        const s = g.segments.find((seg) => h >= seg.from - EPS && h <= seg.to + EPS);
        if (s) values.push(value(s.fn, h));
    }
    return [...new Set(values.map(round))].sort((a, b) => a - b);
};

/** An end written as a decimal: 6.25 → "6{,}25". */
export const decimal = (v: number): End => ({ value: round(v), tex: t(round(v)) });

/**
 * The set of m for which `want(count)` holds, as pieces: single points and open or
 * half-open intervals between critical values.
 */
export const setWhere = (g: Graph, want: (count: number) => boolean): Piece[] => {
    const cs = criticalValues(g);
    type Atom = { kind: "point"; v: number } | { kind: "gap"; from?: number; to?: number };
    const atoms: Atom[] = [];
    cs.forEach((c, i) => {
        atoms.push({ kind: "gap", from: i === 0 ? undefined : cs[i - 1], to: c });
        atoms.push({ kind: "point", v: c });
    });
    atoms.push({ kind: "gap", from: cs.length ? cs[cs.length - 1] : undefined });
    const sample = (a: Atom) => {
        if (a.kind === "point") return a.v;
        if (a.from === undefined && a.to === undefined) return 0;
        if (a.from === undefined) return a.to! - 1;
        if (a.to === undefined) return a.from + 1;
        return (a.from + a.to) / 2;
    };
    const included = atoms.map((a) => want(solutions(g, sample(a)).length));

    const pieces: Piece[] = [];
    let i = 0;
    while (i < atoms.length) {
        if (!included[i]) { i++; continue; }
        let j = i;
        while (j + 1 < atoms.length && included[j + 1]) j++;
        const first = atoms[i];
        const last = atoms[j];
        if (i === j && first.kind === "point") pieces.push({ point: decimal(first.v) });
        else {
            const from = first.kind === "point" ? first.v : first.from;
            const to = last.kind === "point" ? last.v : last.to;
            pieces.push({
                from: from === undefined ? undefined : decimal(from),
                to: to === undefined ? undefined : decimal(to),
                fromClosed: first.kind === "point",
                toClosed: last.kind === "point",
            });
        }
        i = j + 1;
    }
    return pieces;
};

/** The largest number of common points with a horizontal line. */
export const maxCount = (g: Graph) => {
    const cs = criticalValues(g);
    const samples = [...cs, ...cs.slice(1).map((c, i) => (c + cs[i]) / 2), (cs[0] ?? 0) - 1, (cs[cs.length - 1] ?? 0) + 1];
    return Math.max(...samples.map((m) => solutions(g, m).length));
};

/** "ровно две общие точки" and its Kyrgyz version, for the line y = m or y = kx. */
export const countPhrase = (count: number | "one-or-two"): { ru: string; ky: string } => {
    if (count === "one-or-two") return { ru: "имеет с графиком одну или две общие точки", ky: "график менен бир же эки жалпы чекитке ээ болот" };
    if (count === 0) return { ru: "не имеет с графиком общих точек", ky: "график менен жалпы чекиттерге ээ болбойт" };
    const ru = ["", "ровно одну общую точку", "ровно две общие точки", "ровно три общие точки", "ровно четыре общие точки"][count];
    const ky = ["", "так бир жалпы чекитке", "так эки жалпы чекитке", "так үч жалпы чекитке", "так төрт жалпы чекитке"][count];
    return { ru: `имеет с графиком ${ru}`, ky: `график менен ${ky} ээ болот` };
};

/** Rounded, and never −0 (JSON would store it as 0). */
const clean = (v: number) => round(v) + 0;

/**
 * The graph as a drawing: each piece sampled inside a window around the interesting points,
 * open dots where a value is not taken, and dashed lines y = m at the critical values.
 */
export const graphDrawing = (g: Graph, critical = criticalValues(g)): Drawing => {
    const xs: number[] = [0], ys: number[] = [0, ...critical];
    for (const s of g.segments) {
        for (const x of [s.from, s.to]) {
            if (!Number.isFinite(x) || (s.fn.kind === "hyp" && same(x, 0))) continue;
            xs.push(x); ys.push(value(s.fn, x));
        }
        if (s.fn.kind === "poly" && Math.abs(s.fn.a) > EPS) {
            const v = -s.fn.b / (2 * s.fn.a);
            if (inside(s, v)) { xs.push(v); ys.push(value(s.fn, v)); }
        }
        // A hyperbola: show both branches near the asymptotes, a few units each way.
        if (s.fn.kind === "hyp") { const k = Math.min(Math.abs(s.fn.p), 6); xs.push(-k - 1, k + 1); ys.push(s.fn.c - 4, s.fn.c + 4); }
    }
    for (const h of g.holes) xs.push(h);
    const fit = (vals: number[], min: number, limit: number) => {
        const span = Math.max(...vals) - Math.min(...vals);
        const margin = Math.max(2, Math.ceil(span * 0.12));
        let lo = Math.floor(Math.min(...vals)) - margin, hi = Math.ceil(Math.max(...vals)) + margin;
        if (hi - lo < min) { const grow = Math.ceil((min - (hi - lo)) / 2); lo -= grow; hi += grow; }
        return [Math.max(lo, -limit), Math.min(hi, limit)];
    };
    const [x0, x1] = fit(xs, 8, 15);
    const [y0, y1] = fit(ys, 8, 60);
    const shapes: Shape[] = critical.filter((m) => m > y0 && m < y1)
        .map((m) => ({ kind: "line" as const, points: [[x0, clean(m)], [x1, clean(m)]] as [number, number][], dashed: true, accent: true }));
    for (const s of g.segments) {
        const from = Math.max(s.from, x0), to = Math.min(s.to, x1);
        if (from >= to) continue;
        let run: [number, number][] = [];
        const flush = () => { if (run.length > 1) shapes.push({ kind: "line", points: run }); run = []; };
        const N = 160;
        for (let i = 0; i <= N; i++) {
            const x = from + ((to - from) * i) / N;
            if (s.fn.kind === "hyp" && Math.abs(x) < 1e-3) { flush(); continue; }
            const y = value(s.fn, x);
            if (y < y0 - 1 || y > y1 + 1 || (s.fn.kind === "hyp" && i > 0 && Math.sign(x) !== Math.sign(run.at(-1)?.[0] ?? x))) { flush(); if (y < y0 - 1 || y > y1 + 1) continue; }
            run.push([clean(x), clean(Math.max(y0 - 1, Math.min(y1 + 1, y)))]);
        }
        flush();
        for (const [x, closed] of [[s.from, s.fromClosed], [s.to, s.toClosed]] as const) {
            if (!Number.isFinite(x) || x < x0 || x > x1 || (s.fn.kind === "hyp" && same(x, 0))) continue;
            const y = value(s.fn, x);
            if (y < y0 || y > y1) continue;
            const takenElsewhere = g.segments.some((o) => o !== s && defined(g, o, x) && same(value(o.fn, x), y));
            shapes.push({ kind: "point", at: [clean(x), clean(y)], open: !closed && !takenElsewhere });
        }
    }
    for (const h of g.holes) {
        const s = g.segments.find((seg) => inside(seg, h));
        if (s) shapes.push({ kind: "point", at: [clean(h), clean(value(s.fn, h))], open: true });
    }
    return { view: [x0, y0, x1, y1], axes: true, grid: true, shapes };
};
