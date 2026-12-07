import type { End, Piece } from "./algebra";

/**
 * Solving an inequality f(x) ≥ 0 (or ≤ 0, > 0, < 0) by a sign chart: the critical points split
 * the line into gaps, the sign of f in each gap is taken at a sample point, and each critical
 * point is checked on its own. f returns NaN outside the domain.
 */

export type Relation = "\\ge" | "\\le" | ">" | "<";

const holds = (v: number, rel: Relation) => (rel === "\\ge" ? v >= -1e-12 : rel === "\\le" ? v <= 1e-12 : rel === ">" ? v > 1e-12 : v < -1e-12);

export const flip = (rel: Relation): Relation => ({ "\\ge": "\\le", "\\le": "\\ge", ">": "<", "<": ">" } as const)[rel];

export const solveBySigns = (f: (x: number) => number, points: End[], rel: Relation): Piece[] => {
    const cs = [...points].sort((a, b) => a.value - b.value).filter((p, i, all) => i === 0 || Math.abs(p.value - all[i - 1].value) > 1e-12);
    type Atom = { kind: "gap"; from?: End; to?: End } | { kind: "point"; at: End };
    const atoms: Atom[] = [];
    cs.forEach((c, i) => {
        atoms.push({ kind: "gap", from: i === 0 ? undefined : cs[i - 1], to: c });
        atoms.push({ kind: "point", at: c });
    });
    atoms.push({ kind: "gap", from: cs[cs.length - 1] });
    const sample = (a: Atom) => {
        if (a.kind === "point") return a.at.value;
        if (!a.from && !a.to) return 0;
        if (!a.from) return a.to!.value - 1;
        if (!a.to) return a.from.value + 1;
        return (a.from.value + a.to.value) / 2;
    };
    const ok = atoms.map((a) => {
        const v = f(sample(a));
        return Number.isFinite(v) && holds(v, rel);
    });
    const pieces: Piece[] = [];
    let i = 0;
    while (i < atoms.length) {
        if (!ok[i]) { i++; continue; }
        let j = i;
        while (j + 1 < atoms.length && ok[j + 1]) j++;
        const first = atoms[i], last = atoms[j];
        if (i === j && first.kind === "point") pieces.push({ point: first.at });
        else pieces.push({
            from: first.kind === "point" ? first.at : first.from,
            to: last.kind === "point" ? last.at : last.to,
            fromClosed: first.kind === "point",
            toClosed: last.kind === "point",
        });
        i = j + 1;
    }
    return pieces;
};

/** The same pieces with every end switched between included and excluded. */
export const flipEnds = (pieces: Piece[]): Piece[] =>
    pieces.map((p) => ("point" in p ? p : { ...p, fromClosed: p.from ? !p.fromClosed : false, toClosed: p.to ? !p.toClosed : false }));
