/** Number in Russian notation: decimal comma and a typographic minus, without float noise. */
export const num = (n: number) => {
    const rounded = Math.round(n * 1e9) / 1e9;
    const text = String(Math.abs(rounded)).replace(".", ",");
    return rounded < 0 ? `−${text}` : text;
};

const superscripts: Record<string, string> = { "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹" };
const subscripts: Record<string, string> = { "0": "₀", "1": "₁", "2": "₂", "3": "₃", "4": "₄", "5": "₅", "6": "₆", "7": "₇", "8": "₈", "9": "₉" };

export const sup = (n: number) => String(n).split("").map((d) => superscripts[d]).join("");
export const sub = (n: number) => String(n).split("").map((d) => subscripts[d]).join("");

/** "log₂ 8". */
export const log = (base: number, x: number) => `log${sub(base)} ${x}`;

/**
 * Polynomial from coefficients, highest power first, skipping zero terms:
 * poly([1, 0, -13, 0, 36]) → "x⁴ − 13x² + 36".
 */
export const poly = (coefficients: number[], variable = "x") => {
    const degree = coefficients.length - 1;
    const terms: string[] = [];
    coefficients.forEach((c, i) => {
        if (c === 0) return;
        const power = degree - i;
        const abs = Math.abs(c);
        const coef = power > 0 && abs === 1 ? "" : num(abs);
        const term = power === 0 ? coef : `${coef}${variable}${power > 1 ? sup(power) : ""}`;
        if (terms.length === 0) terms.push(c < 0 ? `−${term}` : term);
        else terms.push(c < 0 ? `− ${term}` : `+ ${term}`);
    });
    return terms.join(" ") || "0";
};
