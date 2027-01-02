import { describe, expect, it } from "vitest";
import { cardQuery, cleanName, MAX_NAME, parseCard, type ProgressCard } from "./card";

const card: ProgressCard = { subject: "russian", name: "Айбек", streak: 12, best: 20, solved: 143, mastered: 8, topics: 40, locale: "ky" };

describe("progress card", () => {
    it("survives the round trip through a link", () => {
        expect(parseCard(new URLSearchParams(cardQuery(card)))).toEqual(card);
    });

    it("clamps what a hand-edited link gets wrong", () => {
        const parsed = parseCard(new URLSearchParams("s=-3&b=1.5&t=abc&m=99&of=10&l=fr"));
        expect(parsed).toEqual({ subject: "math", name: "", streak: 0, best: 0, solved: 0, mastered: 10, topics: 10, locale: "ru" });
        expect(parseCard(new URLSearchParams("s=9&b=2")).best).toBe(9);
        expect(parseCard(new URLSearchParams("t=99999999")).solved).toBe(100_000);
    });

    it("keeps names short and printable", () => {
        expect(cleanName("  Айбек‮\u0007 ")).toBe("Айбек");
        expect(Array.from(cleanName("я".repeat(50)))).toHaveLength(MAX_NAME);
        expect(cleanName("😀".repeat(40))).toBe("😀".repeat(MAX_NAME));
    });

    it("falls back to math for an unknown subject", () => {
        expect(parseCard(new URLSearchParams("sj=chess")).subject).toBe("math");
    });

    it("leaves an empty name out of the link", () => {
        expect(cardQuery({ ...card, name: "" })).not.toContain("n=");
    });
});
