import { describe, expect, it } from "vitest";
import { recordAttempt } from "./engine";
import { mergeProgress, parseProgress } from "./merge";
import { emptyProgress, type Attempt } from "./types";

const attempt = (at: number, questionId: string, correct: boolean): Attempt => ({ questionId, skillId: "s", correct, confident: true, hintsUsed: 0, at });
const play = (attempts: Attempt[]) => attempts.reduce(recordAttempt, emptyProgress());

describe("mergeProgress", () => {
    it("joins two devices as if all answers were given on one", () => {
        const phone = [attempt(1, "q1", false), attempt(5, "q1", true)];
        const laptop = [attempt(3, "q2", false)];
        const merged = mergeProgress(play(phone), play(laptop));
        expect(merged).toEqual(play([...phone, ...laptop].sort((a, b) => a.at - b.at)));
    });

    it("counts the same answer once", () => {
        const a = play([attempt(1, "q1", false)]);
        expect(mergeProgress(a, a).attempts).toHaveLength(1);
    });

    it("keeps the exam date from either side, the incoming one first", () => {
        expect(mergeProgress({ ...emptyProgress(), examDate: "2027-05-20" }, emptyProgress()).examDate).toBe("2027-05-20");
        expect(mergeProgress({ ...emptyProgress(), examDate: "2027-05-20" }, { ...emptyProgress(), examDate: "2027-06-01" }).examDate).toBe("2027-06-01");
    });
});

describe("parseProgress", () => {
    it("accepts the site's own structure and rebuilds the notebook", () => {
        const state = play([attempt(1, "q1", false)]);
        expect(parseProgress(JSON.parse(JSON.stringify({ ...state, reviews: { fake: 1 } })))).toEqual(state);
    });

    it.each([
        null, 5, "x", { version: 2, attempts: [] }, { version: 1, attempts: "no" },
        { version: 1, attempts: [{ questionId: 1 }] },
        { version: 1, attempts: [{ ...attempt(1, "q", true), hintsUsed: -1 }] },
        { version: 1, attempts: [{ ...attempt(1, "q", true), source: "hacker" }] },
    ])("rejects %j", (value) => {
        expect(parseProgress(value)).toBeNull();
    });

    it("drops unknown fields and a malformed exam date", () => {
        const parsed = parseProgress({ version: 1, attempts: [{ ...attempt(1, "q", true), extra: "x" }], examDate: "tomorrow" });
        expect(parsed?.attempts[0]).not.toHaveProperty("extra");
        expect(parsed?.examDate).toBeUndefined();
    });
});
