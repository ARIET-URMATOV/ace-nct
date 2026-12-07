import type { AnswerMistake, Localized } from "../../model/types";
import { int, pick, type Rng } from "../random";
import { L, num, t } from "./common";

/** Shared pieces for geometry generators. */

export const until = <T,>(rng: Rng, make: (rng: Rng) => T, ok: (value: T) => boolean): T => {
    for (;;) {
        const value = make(rng);
        if (ok(value)) return value;
    }
};

export const isWhole = (n: number) => Math.abs(n - Math.round(n)) < 1e-9;
export const isShort = (n: number) => isWhole(n * 10);

/** Primitive Pythagorean triples (a, b, c), a² + b² = c². */
export const TRIPLES: [number, number, number][] = [
    [3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25], [20, 21, 29], [9, 40, 41], [12, 35, 37], [11, 60, 61], [28, 45, 53], [33, 56, 65], [16, 63, 65],
];

/** A scaled triple with the legs in random order and the hypotenuse at most `max`. */
export const triple = (rng: Rng, max = 120): [number, number, number] =>
    until(rng, (r) => {
        const [a, b, c] = pick(r, TRIPLES);
        const k = int(r, 1, Math.max(1, Math.floor(max / c)));
        return (r() < 0.5 ? [a * k, b * k, c * k] : [b * k, a * k, c * k]) as [number, number, number];
    }, (v) => v[2] <= max);

/** √n simplified: { k, m } with n = k²·m and m square-free. */
export const radical = (n: number) => {
    let k = 1;
    let m = n;
    for (let d = 2; d * d <= m; d++) {
        while (m % (d * d) === 0) {
            m /= d * d;
            k *= d;
        }
    }
    return { k, m };
};

/** c·√n in LaTeX and as plain text, simplified: 5√12 → 10√3. */
export const surd = (c: number, n: number) => {
    const { k, m } = radical(n);
    const coef = c * k;
    const value = coef * Math.sqrt(m);
    if (m === 1) return { value, tex: t(coef), text: num(coef) };
    const lead = coef === 1 ? "" : t(coef);
    const leadText = coef === 1 ? "" : num(coef);
    return { value, tex: `${lead}\\sqrt{${m}}`, text: `${leadText}√${m}` };
};

export const SURD_FORMAT = L(
    "Если ответ содержит корень, запишите его так: 25√3.",
    "Эгер жоопто тамыр болсо, аны мындай жазыңыз: 25√3.",
);

/** One or more number boxes, with typical wrong answers. */
export const fieldsAnswer = (
    fields: { value: number; label?: Localized; suffix?: Localized }[],
    mistakes: AnswerMistake[] = [],
    surdFormat = false,
) => ({
    kind: "fields" as const,
    fields: fields.map((f) => ({ ...f, tolerance: isWhole(f.value * 1000) ? undefined : 1e-6 })),
    answerFormat: surdFormat ? SURD_FORMAT : undefined,
    mistakes: mistakes.filter((m) => m.values.every(Number.isFinite) && m.values.some((v, i) => Math.abs(v - fields[i].value) > 1e-6)),
});

export const wrong = (values: number[], ru: string, ky: string): AnswerMistake => ({ values, explanation: L(ru, ky) });

export const DEGREE = L("°", "°");

/** The fraction p/q closest to x with q ≤ maxDen (continued fractions). */
export const rational = (x: number, maxDen = 100000): [number, number] => {
    let [h0, h1, k0, k1] = [0, 1, 1, 0];
    let v = x;
    for (let i = 0; i < 40; i++) {
        const a = Math.floor(v);
        [h0, h1] = [h1, a * h1 + h0];
        [k0, k1] = [k1, a * k1 + k0];
        if (k1 > maxDen) return [h0, k0];
        if (Math.abs(x - h1 / k1) < 1e-12 * Math.max(1, Math.abs(x))) return [h1, k1];
        const frac = v - a;
        if (frac < 1e-15) break;
        v = 1 / frac;
    }
    return [h1, k1];
};

/** √(square) in exact form when square is rational: √(32/5) → "\dfrac{4\sqrt{10}}{5}". Null if not rational. */
export const exactRoot = (square: number) => {
    const [p, q] = rational(square, 2_000_000);
    if (Math.abs(p / q - square) > 1e-11 * Math.max(1, square) || q > 2_000_000) return null;
    // √(p/q) = √(p·q)/q
    const { k, m } = radical(p * q);
    const g = gcdInt(k, q);
    const [c, d] = [k / g, q / g];
    const value = Math.sqrt(square);
    const root = m === 1 ? "" : `\\sqrt{${m}}`;
    const rootText = m === 1 ? "" : `√${m}`;
    const top = m === 1 ? String(c) : `${c === 1 ? "" : c}${root}`;
    const topText = m === 1 ? String(c) : `${c === 1 ? "" : c}${rootText}`;
    return {
        value,
        tex: d === 1 ? top : `\\dfrac{${top}}{${d}}`,
        text: d === 1 ? topText : `${topText}/${d}`,
    };
};

const gcdInt = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcdInt(b, a % b));
