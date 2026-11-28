import { describe, expect, it } from "vitest";
import { evaluate, evaluateList, matches, sameSet } from "./expression";

describe("evaluate", () => {
    it.each([
        ["5", 5],
        ["−0,6", -0.6],
        ["27/13", 27 / 13],
        ["33 1/3", 100 / 3],
        ["4√13", 4 * Math.sqrt(13)],
        ["4sqrt(13)", 4 * Math.sqrt(13)],
        ["√208", Math.sqrt(208)],
        ["1 + 3π/2", 1 + (3 * Math.PI) / 2],
        ["1+3pi/2", 1 + (3 * Math.PI) / 2],
        ["2^(27/13)", 2 ** (27 / 13)],
        ["10^300", 1e300],
        ["(4√3 − 3)/10", (4 * Math.sqrt(3) - 3) / 10],
        ["2·3", 6],
        ["-2^2", -4],
        ["2^3^2", 512],
        ["3(2+1)", 9],
    ])("%s", (input, expected) => {
        expect(evaluate(input)).toBeCloseTo(expected as number, 9);
    });

    it.each(["", "abc", "2+", "(2", "1/0", "√", "2..3"])("rejects %j", (input) => {
        expect(evaluate(input)).toBeNull();
    });
});

describe("matching", () => {
    it("accepts equivalent forms", () => {
        expect(matches("4√13", Math.sqrt(208))).toBe(true);
        expect(matches("33,33", 100 / 3)).toBe(false);
        expect(matches("33,33", 100 / 3, 0.01)).toBe(true);
    });

    it("compares sets in any order", () => {
        expect(sameSet(evaluateList("3; −2")!, [-2, 3])).toBe(true);
        expect(sameSet(evaluateList("3")!, [-2, 3])).toBe(false);
        expect(evaluateList("3; x")).toBeNull();
    });
});
