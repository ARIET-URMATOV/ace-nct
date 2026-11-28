/** Seeded generator (mulberry32): the same seed always produces the same task. */
export const createRng = (seed: number) => {
    let a = seed >>> 0;
    return () => {
        a = (a + 0x6d2b79f5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
};

export type Rng = ReturnType<typeof createRng>;

/** Integer in [min, max]. */
export const int = (rng: Rng, min: number, max: number) => min + Math.floor(rng() * (max - min + 1));

export const pick = <T,>(rng: Rng, items: readonly T[]): T => items[int(rng, 0, items.length - 1)];

export const shuffle = <T,>(rng: Rng, items: readonly T[]): T[] => {
    const result = [...items];
    for (let i = result.length - 1; i > 0; i--) {
        const j = int(rng, 0, i);
        [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
};

/** A fresh random seed for a new task. */
export const randomSeed = () => Math.floor(Math.random() * 2 ** 31);
