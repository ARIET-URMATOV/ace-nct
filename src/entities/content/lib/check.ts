import { evaluate, evaluateList, sameSet } from "@/shared/lib/expression";
import type { Localized, Question } from "../model/types";

/** What the student submitted, by question kind. */
export type Submission =
    | { kind: "choice"; optionId: string }
    | { kind: "fields"; inputs: string[] }
    | { kind: "set"; input: string }
    | { kind: "proof"; solved: boolean };

export type CheckResult =
    | { status: "correct" }
    | { status: "wrong"; explanation?: Localized }
    /** The input could not be read as a number: ask to fix it, do not count it as an attempt. */
    | { status: "unreadable" };

const close = (a: number, b: number, tolerance?: number) =>
    Math.abs(a - b) <= (tolerance ?? 1e-9 * Math.max(1, Math.abs(b)));

export const checkAnswer = (q: Question, s: Submission): CheckResult => {
    switch (q.kind) {
        case "fields": {
            if (s.kind !== "fields") return { status: "unreadable" };
            const values = s.inputs.map(evaluate);
            if (values.some((v) => v === null)) return { status: "unreadable" };
            const nums = values as number[];
            if (q.fields.every((f, i) => close(nums[i], f.value, f.tolerance))) return { status: "correct" };
            const mistake = q.mistakes.find((m) => m.values.length === nums.length && m.values.every((v, i) => close(nums[i], v)));
            return { status: "wrong", explanation: mistake?.explanation };
        }
        case "set": {
            if (s.kind !== "set") return { status: "unreadable" };
            const values = s.input.trim() === "" ? [] : evaluateList(s.input);
            if (values === null) return { status: "unreadable" };
            if (sameSet(values, q.values)) return { status: "correct" };
            const mistake = q.mistakes.find((m) => sameSet(values, m.values));
            return { status: "wrong", explanation: mistake?.explanation };
        }
        case "proof":
            return s.kind === "proof" && s.solved ? { status: "correct" } : { status: "wrong" };
        default: {
            if (s.kind !== "choice") return { status: "unreadable" };
            if (s.optionId === q.correctOptionId) return { status: "correct" };
            return { status: "wrong", explanation: q.options.find((o) => o.id === s.optionId)?.explanation };
        }
    }
};
