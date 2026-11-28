import type { CategoryId, FieldsQuestion, Localized, Question, SetQuestion, TaskType } from "../model/types";
import { num, poly } from "./format";
import { createRng, int, pick } from "./random";

/** Text in Russian and Kyrgyz. */
const L = (ru: string, ky: string): Localized => ({ ru, ky });
/** A formula: the same in both languages. */
const f = (text: string): Localized => ({ ru: text, ky: text });

const ROOTS_FORMAT = L(
    "Запишите все корни через точку с запятой в любом порядке, например: −2; 3. Если корней нет, оставьте поле пустым.",
    "Бардык тамырларды каалаган тартипте үтүрлүү чекит менен бөлүп жазыңыз, мисалы: −2; 3. Тамырлар жок болсо, талааны бош калтырыңыз.",
);

const SOLVE = (equation: string) => L(`Решите уравнение ${equation}.`, `${equation} теңдемесин чыгарыңыз.`);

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
            prompt: SOLVE(equation),
            answerFormat: ROOTS_FORMAT,
            values: [-b, -a, a, b],
            mistakes: [
                { values: [a, b], explanation: L(
                    `Потеряны отрицательные корни: из x² = ${a2} следует x = ±${a}, из x² = ${b2} — x = ±${b}.`,
                    `Терс тамырлар жоголгон: x² = ${a2} болсо, x = ±${a}; x² = ${b2} болсо, x = ±${b}.`,
                ) },
                { values: [a2, b2], explanation: L(
                    `${a2} и ${b2} — это значения t = x², а не x. Осталось решить уравнения x² = ${a2} и x² = ${b2}.`,
                    `${a2} жана ${b2} — бул x'тин эмес, t = x²тин маанилери. Эми x² = ${a2} жана x² = ${b2} теңдемелерин чыгаруу калды.`,
                ) },
                { values: [-a2, -b2, a2, b2], explanation: L(
                    `Найдены значения t = x²; корни уравнения — это ±√t: x = ±${a}, x = ±${b}.`,
                    `t = x²тин маанилери табылды; теңдеменин тамырлары — ±√t: x = ±${a}, x = ±${b}.`,
                ) },
            ],
            hints: [
                L("Сделайте замену t = x², t ≥ 0. Получится квадратное уравнение относительно t.", "t = x², t ≥ 0 алмаштыруусун жасаңыз. t'ге карата квадраттык теңдеме чыгат."),
                L(
                    `t² − ${a2 + b2}t + ${a2 * b2} = 0, его корни t = ${a2} и t = ${b2} (по теореме Виета: сумма ${a2 + b2}, произведение ${a2 * b2}).`,
                    `t² − ${a2 + b2}t + ${a2 * b2} = 0, анын тамырлары t = ${a2} жана t = ${b2} (Виеттин теоремасы боюнча: суммасы ${a2 + b2}, көбөйтүндүсү ${a2 * b2}).`,
                ),
            ],
            solution: L(
                `Пусть t = x², t ≥ 0. Тогда t² − ${a2 + b2}t + ${a2 * b2} = 0, откуда t = ${a2} или t = ${b2} — оба значения неотрицательны. x² = ${a2} ⇒ x = ±${a}; x² = ${b2} ⇒ x = ±${b}. Ответ: −${b}; −${a}; ${a}; ${b}.`,
                `t = x², t ≥ 0 болсун. Анда t² − ${a2 + b2}t + ${a2 * b2} = 0, мындан t = ${a2} же t = ${b2} — эки маани тең терс эмес. x² = ${a2} ⇒ x = ±${a}; x² = ${b2} ⇒ x = ±${b}. Жообу: −${b}; −${a}; ${a}; ${b}.`,
            ),
        };
    }

    const a = int(rng, 1, 5);
    const c = pick(rng, [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((v) => v !== a * a));
    const a2 = a * a;
    // (x² − a²)(x² + c) = x⁴ + (c − a²)x² − a²c
    const equation = `${poly([1, 0, c - a2, 0, -a2 * c])} = 0`;
    return {
        id, skillId: taskId, difficulty: 3, kind: "set",
        prompt: SOLVE(equation),
        answerFormat: ROOTS_FORMAT,
        values: [-a, a],
        mistakes: [
            { values: [a], explanation: L(`Потерян отрицательный корень: из x² = ${a2} следует x = ±${a}.`, `Терс тамыр жоголгон: x² = ${a2} болсо, x = ±${a}.`) },
            { values: [-c, a2], explanation: L(
                `Это значения t = x². Значение t = −${c} не подходит, так как x² ≥ 0; из x² = ${a2} получаем x = ±${a}.`,
                `Булар t = x²тин маанилери. t = −${c} мааниси туура келбейт, анткени x² ≥ 0; x² = ${a2} болсо, x = ±${a}.`,
            ) },
            { values: [a2], explanation: L(`${a2} — значение t = x², а не x: x = ±${a}.`, `${a2} — x'тин эмес, t = x²тин мааниси: x = ±${a}.`) },
        ],
        hints: [
            L("Сделайте замену t = x². Помните, что t = x² не может быть отрицательным.", "t = x² алмаштыруусун жасаңыз. t = x² терс боло албасын унутпаңыз."),
            (() => {
                const equationT = `t² ${c - a2 >= 0 ? "+" : "−"} ${Math.abs(c - a2)}t − ${a2 * c} = 0`;
                return L(`${equationT}, его корни t = ${a2} и t = −${c}.`, `${equationT}, анын тамырлары t = ${a2} жана t = −${c}.`);
            })(),
        ],
        solution: (() => {
            const equationT = `t² ${c - a2 >= 0 ? "+" : "−"} ${Math.abs(c - a2)}t − ${a2 * c} = 0`;
            return L(
                `Пусть t = x², t ≥ 0. Тогда ${equationT}, откуда t = ${a2} или t = −${c}. Значение t = −${c} не подходит. x² = ${a2} ⇒ x = ±${a}. Ответ: −${a}; ${a}.`,
                `t = x², t ≥ 0 болсун. Анда ${equationT}, мындан t = ${a2} же t = −${c}. t = −${c} мааниси туура келбейт. x² = ${a2} ⇒ x = ±${a}. Жообу: −${a}; ${a}.`,
            );
        })(),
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
        prompt: L(
            `Моторная лодка прошла против течения реки ${s} км и вернулась в пункт отправления, затратив на обратный путь на ${dt} ч меньше. Найдите скорость лодки в неподвижной воде, если скорость течения равна ${c} км/ч. Ответ дайте в км/ч.`,
            `Моторлуу кайык дарыянын агымына каршы ${s} км жүрүп, жөнөгөн жерине кайтып келди; кайтуу жолуна ${dt} саат аз убакыт кетти. Агымдын ылдамдыгы ${c} км/саат болсо, кайыктын тынч суудагы ылдамдыгын табыңыз. Жоопту км/саат менен бериңиз.`,
        ),
        fields: [{ label: f("$v =$"), suffix: L("км/ч", "км/саат"), value: v }],
        mistakes: [
            { values: [v + c], explanation: L(
                `${v + c} км/ч — скорость лодки по течению. Спрашивают скорость в неподвижной воде: ${v + c} − ${c} = ${v}.`,
                `${v + c} км/саат — кайыктын агым боюнча ылдамдыгы. Тынч суудагы ылдамдык суралып жатат: ${v + c} − ${c} = ${v}.`,
            ) },
            { values: [v - c], explanation: L(
                `${v - c} км/ч — скорость лодки против течения. Скорость в неподвижной воде: ${v - c} + ${c} = ${v}.`,
                `${v - c} км/саат — кайыктын агымга каршы ылдамдыгы. Тынч суудагы ылдамдык: ${v - c} + ${c} = ${v}.`,
            ) },
            { values: [-v, v], explanation: L(
                `Квадратное уравнение имеет корни ±${v}, но скорость не может быть отрицательной: в ответ идёт только ${v}.`,
                `Квадраттык теңдеменин тамырлары ±${v}, бирок ылдамдык терс боло албайт: жоопко ${v} гана кирет.`,
            ) },
        ],
        hints: [
            L(
                "Пусть x км/ч — скорость лодки в неподвижной воде. Тогда против течения она идёт со скоростью x − c, по течению — x + c.",
                "x км/саат — кайыктын тынч суудагы ылдамдыгы болсун. Анда агымга каршы ал x − c ылдамдык менен, агым боюнча — x + c ылдамдык менен жүрөт.",
            ),
            L(
                `Время против течения больше на ${dt} ч: ${s}/(x − ${c}) − ${s}/(x + ${c}) = ${dt}.`,
                `Агымга каршы убакыт ${dt} саатка көп: ${s}/(x − ${c}) − ${s}/(x + ${c}) = ${dt}.`,
            ),
        ],
        solution: (() => {
            const algebra = `${s}(x + ${c}) − ${s}(x − ${c}) = ${dt}(x² − ${c * c})`;
            const steps = `${2 * s * c} = ${dt}x² − ${dt * c * c}, ${dt}x² = ${product}, x² = ${num(product / dt)}, x = ${v}`;
            return L(
                `Пусть x км/ч — скорость лодки в неподвижной воде, x > ${c}. Против течения лодка шла ${s}/(x − ${c}) ч, обратно — ${s}/(x + ${c}) ч. По условию ${s}/(x − ${c}) − ${s}/(x + ${c}) = ${dt}. Умножив на (x − ${c})(x + ${c}), получим ${algebra}, то есть ${steps} (отрицательный корень не подходит по смыслу задачи). Ответ: ${v}.`,
                `x км/саат — кайыктын тынч суудагы ылдамдыгы болсун, x > ${c}. Агымга каршы кайык ${s}/(x − ${c}) саат, кайра — ${s}/(x + ${c}) саат жүрдү. Шарт боюнча ${s}/(x − ${c}) − ${s}/(x + ${c}) = ${dt}. (x − ${c})(x + ${c}) көбөйтүндүсүнө көбөйтүп, ${algebra} алабыз, башкача айтканда ${steps} (терс тамыр маселенин маанисине туура келбейт). Жообу: ${v}.`,
            );
        })(),
    };
};

const nidan = (id: string, source: string, category: CategoryId, title: Localized, make: (taskId: string) => (seed: number) => Question): TaskType => ({
    id,
    subjectId: "math",
    gradeId: "nidan",
    source: { ru: source },
    category,
    title,
    generate: make(id),
});

export const nidanMathTasks: TaskType[] = [
    nidan("oge20-biquadratic", "ОГЭ, часть 2, задание 20: уравнения", "algebra", L("Биквадратное уравнение", "Биквадраттык теңдеме"), biquadratic),
    nidan("oge21-river", "ОГЭ, часть 2, задание 21: текстовые задачи", "word", L("Движение по реке", "Дарыя боюнча кыймыл"), riverBoat),
];
