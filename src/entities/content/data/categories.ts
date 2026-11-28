import type { Localized } from "../model/types";

/** Topic groups for exam tasks, in the order they are shown. */
export const categories = [
    { id: "algebra", name: { ru: "Алгебра", ky: "Алгебра" } },
    { id: "functions", name: { ru: "Функции и анализ", ky: "Функциялар жана анализ" } },
    { id: "trigonometry", name: { ru: "Тригонометрия", ky: "Тригонометрия" } },
    { id: "geometry", name: { ru: "Геометрия", ky: "Геометрия" } },
    { id: "word", name: { ru: "Текстовые задачи", ky: "Тексттик маселелер" } },
    { id: "numbers", name: { ru: "Числа и логика", ky: "Сандар жана логика" } },
    { id: "combinatorics", name: { ru: "Комбинаторика, вероятность и статистика", ky: "Комбинаторика, ыктымалдуулук жана статистика" } },
    { id: "comparison", name: { ru: "Сравнение величин", ky: "Чоңдуктарды салыштыруу" } },
    { id: "proofs", name: { ru: "Доказательства", ky: "Далилдөөлөр" } },
] as const satisfies readonly { id: string; name: Localized }[];

export type CategoryId = (typeof categories)[number]["id"];
