import type { Localized } from "../../model/types";
import { shuffle, type Rng } from "../random";
import { frac } from "./common";

/**
 * LaTeX building blocks for algebra tasks: polynomials, interval answers and choice options.
 * Intervals are written in Russian school notation: (−∞; 3] ∪ {5}.
 */

/** |c| in LaTeX with a decimal comma; a coefficient 1 before x is not written. */
const coef = (c: number, power: number) => (power > 0 && Math.abs(c) === 1 ? "" : String(Math.round(Math.abs(c) * 1e9) / 1e9).replace(".", "{,}"));

/** Polynomial in LaTeX from coefficients, highest power first: [1, 4, 0, -36] → "x^3 + 4x^2 - 36". */
export const texPoly = (coefficients: number[], variable = "x") => {
    const degree = coefficients.length - 1;
    const terms: string[] = [];
    coefficients.forEach((c, i) => {
        if (c === 0) return;
        const power = degree - i;
        const v = power === 0 ? "" : power === 1 ? variable : `${variable}^${power}`;
        const term = `${coef(c, power)}${v}`;
        terms.push(terms.length === 0 ? (c < 0 ? `-${term}` : term) : c < 0 ? `- ${term}` : `+ ${term}`);
    });
    return terms.join(" ") || "0";
};

/** "x - 4", "x + 2" or "x" for a shift by h. */
export const shifted = (h: number, variable = "x") => (h === 0 ? variable : h > 0 ? `${variable} - ${h}` : `${variable} + ${-h}`);

/** "(x - 4)" or "x". */
export const paren = (h: number, variable = "x") => (h === 0 ? variable : `(${shifted(h, variable)})`);

/** A number in LaTeX, negative with a minus: "-3", "\dfrac{1}{2}". */
export const texNum = (p: number, q = 1) => frac(p, q);

/** An end of an interval: its value and how it is written. */
export interface End {
    value: number;
    tex: string;
}

export const end = (p: number, q = 1): End => ({ value: p / q, tex: texNum(p, q) });

/** h ± √c; when c is a perfect square the end is a whole number. */
export const rootEnd = (h: number, sign: 1 | -1, c: number): End => {
    const r = Math.round(Math.sqrt(c));
    if (r * r === c) return end(h + sign * r);
    const root = `\\sqrt{${c}}`;
    if (h === 0) return { value: sign * Math.sqrt(c), tex: sign < 0 ? `-${root}` : root };
    return { value: h + sign * Math.sqrt(c), tex: `${h} ${sign < 0 ? "-" : "+"} ${root}` };
};

/** A piece of a set of numbers: an interval (missing end = infinity) or a single point. */
export type Piece =
    | { from?: End; to?: End; fromClosed?: boolean; toClosed?: boolean }
    | { point: End };

const pieceTex = (p: Piece) => {
    if ("point" in p) return `\\{${p.point.tex}\\}`;
    const left = p.from ? `${p.fromClosed ? "[" : "("}${p.from.tex}` : "(-\\infty";
    const right = p.to ? `${p.to.tex}${p.toClosed ? "]" : ")"}` : "+\\infty)";
    return `${left}; ${right}`;
};

/** The set in LaTeX, without dollars: "(-\infty; -4] \cup [2; 7]"; empty — "\varnothing". */
export const setTex = (pieces: Piece[]) => {
    if (pieces.length === 0) return "\\varnothing";
    // Neighbouring single points are written together: {−1; 1}.
    const parts: string[] = [];
    let points: string[] = [];
    const flush = () => {
        if (points.length) parts.push(`\\{${points.join("; ")}\\}`);
        points = [];
    };
    for (const p of pieces) {
        if ("point" in p) points.push(p.point.tex);
        else {
            flush();
            parts.push(pieceTex(p));
        }
    }
    flush();
    return parts.join(" \\cup ");
};

/** Whether x belongs to the set: for tests. */
export const inSet = (pieces: Piece[], x: number) =>
    pieces.some((p) => {
        if ("point" in p) return Math.abs(p.point.value - x) < 1e-12;
        const okFrom = !p.from || x > p.from.value || (p.fromClosed === true && Math.abs(x - p.from.value) < 1e-12);
        const okTo = !p.to || x < p.to.value || (p.toClosed === true && Math.abs(x - p.to.value) < 1e-12);
        return okFrom && okTo;
    });

/** Option text for a set of numbers. */
export const setOption = (pieces: Piece[]): Localized => {
    const tex = `$${setTex(pieces)}$`;
    return { ru: tex, ky: tex };
};

/** A pair (x; y) as LaTeX: "(1; 4)". */
export const pairTex = (x: End, y: End) => `(${x.tex}; ${y.tex})`;

/** Option text for the solutions of a system: "$(1; 4)$, $(-1; 4)$". */
export const pairsOption = (pairs: [End, End][]): Localized => {
    const text = pairs.map(([x, y]) => `$${pairTex(x, y)}$`).join(", ");
    return { ru: text, ky: text };
};

export interface WrongOption {
    text: Localized;
    explanation: Localized;
}

/**
 * The correct option among the wrong ones, in a random order. Wrong options that
 * coincide with the correct one or with each other are dropped; at most `count` options.
 */
export const options = (rng: Rng, correct: Localized, wrong: WrongOption[], count = 4) => {
    const seen = new Set([correct.ru]);
    const distinct = wrong.filter((w) => !seen.has(w.text.ru) && (seen.add(w.text.ru), true)).slice(0, count - 1);
    const all = shuffle(rng, [{ text: correct }, ...distinct]);
    return {
        kind: "choice" as const,
        options: all,
        correct: all.findIndex((o) => o.text === correct),
    };
};
