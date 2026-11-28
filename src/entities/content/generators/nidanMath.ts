import type { CategoryId, FieldsQuestion, Localized, Question, SetQuestion, TaskType } from "../model/types";
import { num, poly } from "./format";
import { createRng, int, pick } from "./random";

const t = (ru: string): Localized => ({ ru });

const ROOTS_FORMAT = t("Запишите все корни через точку с запятой в любом порядке, например: −2; 3. Если корней нет, оставьте поле пустым.");

/**
 * Biquadratic equation x⁴ + px² + q = 0, ОГЭ task 20 style.
 * Either both values of t = x² are positive (four roots) or one is negative (two roots).
 */
const biquadratic = (taskId: string) => (seed: number): SetQuestion => {
    const rng = createRng(seed);
    const id = `gen:${taskId}:${seed}`;
    const fourRoots = rng() < 0.6;

    if (fourRoots) {
        const a = int(rng, 1, 4);
        const b = int(rng, a + 1, 6);
        const [a2, b2] = [a * a, b * b];
        const equation = `${poly([1, 0, -(a2 + b2), 0, a2 * b2])} = 0`;
        return {
            id, skillId: taskId, difficulty: 3, kind: "set",
            prompt: t(`Решите уравнение ${equation}.`),
            answerFormat: ROOTS_FORMAT,
            values: [-b, -a, a, b],
            mistakes: [
                { values: [a, b], explanation: t(`Потеряны отрицательные корни: из x² = ${a2} следует x = ±${a}, из x² = ${b2} — x = ±${b}.`) },
                { values: [a2, b2], explanation: t(`${a2} и ${b2} — это значения t = x², а не x. Осталось решить уравнения x² = ${a2} и x² = ${b2}.`) },
                { values: [-a2, -b2, a2, b2], explanation: t(`Найдены значения t = x²; корни уравнения — это ±√t: x = ±${a}, x = ±${b}.`) },
            ],
            hints: [
                t("Сделайте замену t = x², t ≥ 0. Получится квадратное уравнение относительно t."),
                t(`t² − ${a2 + b2}t + ${a2 * b2} = 0, его корни t = ${a2} и t = ${b2} (по теореме Виета: сумма ${a2 + b2}, произведение ${a2 * b2}).`),
            ],
            solution: t(`Пусть t = x², t ≥ 0. Тогда t² − ${a2 + b2}t + ${a2 * b2} = 0, откуда t = ${a2} или t = ${b2} — оба значения неотрицательны. x² = ${a2} ⇒ x = ±${a}; x² = ${b2} ⇒ x = ±${b}. Ответ: −${b}; −${a}; ${a}; ${b}.`),
        };
    }

    const a = int(rng, 1, 5);
    const c = pick(rng, [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((v) => v !== a * a));
    const a2 = a * a;
    // (x² − a²)(x² + c) = x⁴ + (c − a²)x² − a²c
    const equation = `${poly([1, 0, c - a2, 0, -a2 * c])} = 0`;
    return {
        id, skillId: taskId, difficulty: 3, kind: "set",
        prompt: t(`Решите уравнение ${equation}.`),
        answerFormat: ROOTS_FORMAT,
        values: [-a, a],
        mistakes: [
            { values: [a], explanation: t(`Потерян отрицательный корень: из x² = ${a2} следует x = ±${a}.`) },
            { values: [-c, a2], explanation: t(`Это значения t = x². Значение t = −${c} не подходит, так как x² ≥ 0; из x² = ${a2} получаем x = ±${a}.`) },
            { values: [a2], explanation: t(`${a2} — значение t = x², а не x: x = ±${a}.`) },
        ],
        hints: [
            t("Сделайте замену t = x². Помните, что t = x² не может быть отрицательным."),
            t(`t² ${c - a2 >= 0 ? "+" : "−"} ${Math.abs(c - a2)}t − ${a2 * c} = 0, его корни t = ${a2} и t = −${c}.`),
        ],
        solution: t(`Пусть t = x², t ≥ 0. Тогда t² ${c - a2 >= 0 ? "+" : "−"} ${Math.abs(c - a2)}t − ${a2 * c} = 0, откуда t = ${a2} или t = −${c}. Значение t = −${c} не подходит. x² = ${a2} ⇒ x = ±${a}. Ответ: −${a}; ${a}.`),
    };
};

/**
 * A boat goes upstream and back, ОГЭ task 21 style:
 * S/(v − c) − S/(v + c) = Δt  ⇒  Δt·v² = Δt·c² + 2Sc.
 */
const riverBoat = (taskId: string) => (seed: number): FieldsQuestion => {
    const rng = createRng(seed);
    let v = 0, c = 0, dt = 0, s = 0;
    // Pick a speed, a current and a time difference that give a whole-number distance.
    for (;;) {
        c = int(rng, 1, 4);
        v = int(rng, c + 4, 24);
        dt = pick(rng, [1, 2, 3]);
        const distance = (dt * (v * v - c * c)) / (2 * c);
        if (Number.isInteger(distance) && distance >= 20 && distance <= 300) {
            s = distance;
            break;
        }
    }
    const product = dt * c * c + 2 * s * c;

    return {
        id: `gen:${taskId}:${seed}`,
        skillId: taskId,
        difficulty: 3,
        kind: "fields",
        prompt: t(`Моторная лодка прошла против течения реки ${s} км и вернулась в пункт отправления, затратив на обратный путь на ${dt} ч меньше. Найдите скорость лодки в неподвижной воде, если скорость течения равна ${c} км/ч. Ответ дайте в км/ч.`),
        fields: [{ label: t("$v =$"), suffix: t("км/ч"), value: v }],
        mistakes: [
            { values: [v + c], explanation: t(`${v + c} км/ч — скорость лодки по течению. Спрашивают скорость в неподвижной воде: ${v + c} − ${c} = ${v}.`) },
            { values: [v - c], explanation: t(`${v - c} км/ч — скорость лодки против течения. Скорость в неподвижной воде: ${v - c} + ${c} = ${v}.`) },
            { values: [-v, v], explanation: t(`Квадратное уравнение имеет корни ±${v}, но скорость не может быть отрицательной: в ответ идёт только ${v}.`) },
        ],
        hints: [
            t("Пусть x км/ч — скорость лодки в неподвижной воде. Тогда против течения она идёт со скоростью x − c, по течению — x + c."),
            t(`Время против течения больше на ${dt} ч: ${s}/(x − ${c}) − ${s}/(x + ${c}) = ${dt}.`),
        ],
        solution: t(`Пусть x км/ч — скорость лодки в неподвижной воде, x > ${c}. Против течения лодка шла ${s}/(x − ${c}) ч, обратно — ${s}/(x + ${c}) ч. По условию ${s}/(x − ${c}) − ${s}/(x + ${c}) = ${dt}. Умножив на (x − ${c})(x + ${c}), получим ${s}(x + ${c}) − ${s}(x − ${c}) = ${dt}(x² − ${c * c}), то есть ${2 * s * c} = ${dt}x² − ${dt * c * c}, ${dt}x² = ${product}, x² = ${num(product / dt)}, x = ${v} (отрицательный корень не подходит по смыслу задачи). Ответ: ${v}.`),
    };
};

const nidan = (id: string, source: string, category: CategoryId, title: string, make: (taskId: string) => (seed: number) => Question): TaskType => ({
    id,
    subjectId: "math",
    gradeId: "nidan",
    source: t(source),
    category,
    title: t(title),
    generate: make(id),
});

export const nidanMathTasks: TaskType[] = [
    nidan("oge20-biquadratic", "ОГЭ, часть 2, задание 20: уравнения", "algebra", "Биквадратное уравнение", biquadratic),
    nidan("oge21-river", "ОГЭ, часть 2, задание 21: текстовые задачи", "word", "Движение по реке", riverBoat),
];
