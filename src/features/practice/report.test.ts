import { describe, expect, it } from "vitest";
import { reportMailto } from "./report";

describe("reportMailto", () => {
    const report = {
        questionId: "gen:ort-compare-condition:20",
        reason: "answer" as const,
        reasonName: "Неверный ответ или проверка",
        comment: "  Ответ (В) тоже подходит?  ",
        locale: "ky",
        prompt: "Сравните величины в колонках А и Б. & 1/2 + 3 = ?",
        studentAnswer: "Величины равны",
        page: "https://acenct.com/tasks/ort-compare-condition",
    };

    it("addresses support and puts the task id in the subject", () => {
        const url = new URL(reportMailto(report));
        expect(url.protocol).toBe("mailto:");
        expect(url.pathname).toBe("support@acenct.kg");
        expect(url.searchParams.get("subject")).toBe("Ошибка в задаче gen:ort-compare-condition:20");
    });

    it("keeps every field intact through encoding, including & and +", () => {
        const body = new URL(reportMailto(report)).searchParams.get("body")!;
        expect(body).toContain("Задача: gen:ort-compare-condition:20");
        expect(body).toContain("Тип ошибки: Неверный ответ или проверка");
        expect(body).toContain("Язык: ky");
        expect(body).toContain("Комментарий: Ответ (В) тоже подходит?");
        expect(body).toContain("Условие: Сравните величины в колонках А и Б. & 1/2 + 3 = ?");
        expect(body).toContain("Мой ответ: Величины равны");
    });

    it("marks an empty comment and leaves out a missing answer", () => {
        const body = new URL(reportMailto({ ...report, comment: " ", studentAnswer: undefined })).searchParams.get("body")!;
        expect(body).toContain("Комментарий: —");
        expect(body).not.toContain("Мой ответ");
    });
});
