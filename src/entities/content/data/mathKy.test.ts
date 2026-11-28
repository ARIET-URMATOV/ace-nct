import { describe, expect, it } from "vitest";
import type { Localized } from "../model/types";
import { mathQuestions, mathSkills, mathSubject } from "./math";
import { mathKy } from "./mathKy";

/** Every Localized text in a value, found by walking its fields. */
const texts = (value: unknown): Localized[] => {
    if (Array.isArray(value)) return value.flatMap(texts);
    if (value && typeof value === "object") {
        if ("ru" in value && typeof value.ru === "string") return [value as Localized];
        return Object.values(value).flatMap(texts);
    }
    return [];
};

const all = texts([mathSubject, mathSkills, mathQuestions]);
const hasWords = (s: string) => /[А-Яа-яЁё]/.test(s);

describe("Основа course in Kyrgyz", () => {
    it("has a Kyrgyz version of every text with words", () => {
        const missing = all.filter((t) => hasWords(t.ru) && !t.ky).map((t) => t.ru);
        expect(missing).toEqual([]);
    });

    it("keeps the same formulas and numbers as the Russian text", () => {
        // Kyrgyz attaches case endings to numbers ("150дүн"), so compare digit runs, not words.
        const digits = (s: string) => (s.match(/\d+/g) ?? []).sort().join(" ");
        const differing = all.filter((t) => t.ky && digits(t.ru) !== digits(t.ky)).map((t) => t.ru);
        expect(differing).toEqual([]);
    });

    it("has no unused Kyrgyz entries", () => {
        const used = new Set(all.map((t) => t.ru));
        expect(Object.keys(mathKy).filter((ru) => !used.has(ru))).toEqual([]);
    });
});
