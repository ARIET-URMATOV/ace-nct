import { describe, expect, it } from "vitest";
import type { Attempt, ProgressState } from "@/entities/progress/model/types";
import { reminderText } from "./model";

// Saturday 2027-01-02, 19:30 in Bishkek.
const now = Date.UTC(2027, 0, 2, 13, 30);
const DAY = 86_400_000;
const attempt = (at: number, questionId = `q${at}`): Attempt => ({ questionId, skillId: "s", correct: true, confident: true, hintsUsed: 0, at });
const progress = (attempts: Attempt[], reviews: ProgressState["reviews"] = {}): ProgressState => ({ version: 1, attempts, reviews });

describe("reminderText", () => {
    it("is quiet when the student practised today, even just after Bishkek midnight", () => {
        const justAfterMidnight = Date.UTC(2027, 0, 1, 18, 5);
        expect(reminderText(progress([attempt(justAfterMidnight)]), now, "ru")).toBeNull();
    });

    it("counts the streak up to yesterday and mentions due reviews", () => {
        const p = progress([attempt(now - DAY), attempt(now - 2 * DAY), attempt(now - 3 * DAY)], {
            a: { questionId: "a", step: 0, dueAt: now - 1000 },
            b: { questionId: "b", step: 1, dueAt: now + DAY },
        });
        expect(reminderText(p, now, "ru")).toBe([
            "Сегодня вы ещё не занимались.",
            "Решите хотя бы одну задачу, чтобы сохранить серию: 3 дня подряд.",
            "В тетради ошибок 1 задача ждёт повторения.",
            "https://acenct.com/subjects/math",
        ].join("\n"));
        expect(reminderText(p, now, "ky")).toContain("3 күндүк катарыңызды");
    });

    it("invites back without a streak, and stops after two quiet weeks", () => {
        expect(reminderText(progress([attempt(now - 5 * DAY)]), now, "ru")).toContain("Начните с одной задачи");
        expect(reminderText(progress([attempt(now - 15 * DAY)]), now, "ru")).toBeNull();
        expect(reminderText(progress([]), now, "ru")).toBeNull();
    });
});
