/**
 * Evaluates a student's typed answer, e.g. "27/13", "4√13", "1 + 3π/2", "2^(27/13)", "33 1/3", "−0,6".
 * A small recursive-descent parser: numbers, + − * / ^, brackets, √ and sqrt(), π.
 * Returns null for anything it cannot read.
 */
export const evaluate = (input: string): number | null => {
    const mixed = input.trim().match(/^(-?\d+)\s+(\d+)\s*\/\s*(\d+)$/);
    if (mixed) {
        const [whole, n, d] = [Number(mixed[1]), Number(mixed[2]), Number(mixed[3])];
        return d === 0 ? null : whole + Math.sign(whole || 1) * (n / d);
    }

    const source = input
        .replace(/[−–—]/g, "-")
        .replace(/[×·∙]/g, "*")
        .replace(/[:÷]/g, "/")
        .replace(/,/g, ".")
        .replace(/sqrt/gi, "√")
        .replace(/pi|п/gi, "π")
        .replace(/\s+/g, "");
    if (!source) return null;

    let pos = 0;
    const peek = () => source[pos];
    const startsPrimary = (c: string | undefined) => c !== undefined && /[\d.(π√]/.test(c);

    const expr = (): number => {
        let value = term();
        while (peek() === "+" || peek() === "-") {
            const op = source[pos++];
            const right = term();
            value = op === "+" ? value + right : value - right;
        }
        return value;
    };

    const term = (): number => {
        let value = unary();
        for (;;) {
            if (peek() === "*" || peek() === "/") {
                const op = source[pos++];
                const right = unary();
                value = op === "*" ? value * right : value / right;
            } else if (startsPrimary(peek())) {
                value *= power(); // implicit multiplication: 4√13, 3π, 2(x)
            } else {
                return value;
            }
        }
    };

    // A sign applies after the power: −2^2 = −4.
    const unary = (): number => {
        if (peek() === "-") {
            pos++;
            return -unary();
        }
        if (peek() === "+") {
            pos++;
            return unary();
        }
        return power();
    };

    const power = (): number => {
        const base = primary();
        if (peek() === "^") {
            pos++;
            return base ** unary();
        }
        return base;
    };

    const primary = (): number => {
        const c = peek();
        if (c === "(") {
            pos++;
            const value = expr();
            if (peek() !== ")") throw new Error("bracket");
            pos++;
            return value;
        }
        if (c === "π") {
            pos++;
            return Math.PI;
        }
        if (c === "√") {
            pos++;
            return Math.sqrt(power());
        }
        const match = source.slice(pos).match(/^\d+(\.\d+)?|^\.\d+/);
        if (!match) throw new Error("number");
        pos += match[0].length;
        return Number(match[0]);
    };

    try {
        const value = expr();
        return pos === source.length && Number.isFinite(value) ? value : null;
    } catch {
        return null;
    }
};

/** Compares a typed answer with the expected value. */
export const matches = (input: string, expected: number, tolerance?: number) => {
    const value = evaluate(input);
    if (value === null) return false;
    return Math.abs(value - expected) <= (tolerance ?? 1e-9 * Math.max(1, Math.abs(expected)));
};

/** Splits a set answer like "−2; 3" into values; null if any part is unreadable. */
export const evaluateList = (input: string): number[] | null => {
    const parts = input.split(";").map((p) => p.trim()).filter(Boolean);
    const values = parts.map(evaluate);
    return values.some((v) => v === null) ? null : (values as number[]);
};

/** Same numbers in any order (each expected value matched exactly once). */
export const sameSet = (values: number[], expected: number[], tolerance = 1e-9) => {
    if (values.length !== expected.length) return false;
    const left = [...expected];
    for (const v of values) {
        const i = left.findIndex((e) => Math.abs(e - v) <= tolerance * Math.max(1, Math.abs(e)));
        if (i === -1) return false;
        left.splice(i, 1);
    }
    return true;
};
