import type { ChoiceQuestion, Localized, Skill, Subject } from "../model/types";
import { mathKy } from "./mathKy";

/** Russian text with its Kyrgyz version from mathKy.ts, when there is one. */
const t = (ru: string): Localized => (ru in mathKy ? { ru, ky: mathKy[ru] } : { ru });

export const mathSubject: Subject = {
    id: "math",
    title: t("Математика"),
    description: t("Дроби, проценты, степени, уравнения"),
};

export const mathSkills: Skill[] = [
    {
        id: "fractions",
        subjectId: "math",
        title: t("Действия с дробями"),
        prerequisites: [],
        theory: t(
            "Складывать и вычитать можно только дроби с одинаковым знаменателем: сначала приведите их к общему знаменателю.\n" +
            "Умножение: числитель на числитель, знаменатель на знаменатель.\n" +
            "Деление: умножьте на перевёрнутую вторую дробь: a/b ÷ c/d = a/b · d/c.\n" +
            "Смешанное число сначала переведите в неправильную дробь: 1 1/2 = 3/2.",
        ),
    },
    {
        id: "percentages",
        subjectId: "math",
        title: t("Проценты"),
        prerequisites: ["fractions"],
        theory: t(
            "1% — это одна сотая: p% от числа = число · p/100.\n" +
            "Увеличить на p% — умножить на (1 + p/100), уменьшить на p% — умножить на (1 − p/100).\n" +
            "«На сколько процентов изменилось» считают от исходного значения: изменение / старое · 100%.",
        ),
    },
    {
        id: "powers",
        subjectId: "math",
        title: t("Степени"),
        prerequisites: [],
        theory: t(
            "aᵐ · aⁿ = aᵐ⁺ⁿ — при умножении показатели складываются.\n" +
            "(aᵐ)ⁿ = aᵐⁿ — при возведении степени в степень показатели перемножаются.\n" +
            "a⁰ = 1 для любого a ≠ 0.\n" +
            "a⁻ⁿ = 1/aⁿ — отрицательный показатель даёт дробь, а не отрицательное число.",
        ),
    },
    {
        id: "linear-equations",
        subjectId: "math",
        title: t("Линейные уравнения"),
        prerequisites: ["fractions"],
        theory: t(
            "Цель — оставить x одного с одной стороны.\n" +
            "Перенося слагаемое через знак «=», меняйте его знак.\n" +
            "Раскрывая скобки, умножайте число перед скобкой на каждое слагаемое внутри.\n" +
            "В конце разделите обе части на коэффициент при x.",
        ),
    },
    {
        id: "factoring",
        subjectId: "math",
        title: t("Разложение на множители"),
        prerequisites: ["powers"],
        theory: t(
            "Вынесите общий множитель: 4x² − 2x = 2x(2x − 1).\n" +
            "Разность квадратов: a² − b² = (a − b)(a + b).\n" +
            "Квадрат суммы: a² + 2ab + b² = (a + b)².\n" +
            "x² + px + q = (x − x₁)(x − x₂), где x₁ + x₂ = −p и x₁ · x₂ = q.\n" +
            "Проверяйте себя: раскройте скобки и сравните с исходным выражением.",
        ),
    },
    {
        id: "quadratic-equations",
        subjectId: "math",
        title: t("Квадратные уравнения"),
        prerequisites: ["linear-equations", "factoring"],
        theory: t(
            "Уравнение ax² + bx + c = 0.\n" +
            "Дискриминант D = b² − 4ac. Если D > 0 — два корня, D = 0 — один, D < 0 — действительных корней нет.\n" +
            "Корни: x = (−b ± √D) / (2a).\n" +
            "Если c = 0, вынесите x за скобки — не делите на x, иначе потеряете корень x = 0.\n" +
            "У x² = k при k > 0 два корня: ±√k.",
        ),
    },
];

export const mathQuestions: ChoiceQuestion[] = [
    // Дроби
    {
        id: "fractions-1",
        skillId: "fractions",
        difficulty: 1,
        prompt: t("Вычислите: 2/3 + 1/4"),
        options: [
            { id: "a", text: t("3/7"), explanation: t("Сложили отдельно числители и знаменатели. Так делать нельзя — сначала нужен общий знаменатель.") },
            { id: "b", text: t("11/12") },
            { id: "c", text: t("3/12"), explanation: t("Знаменатель общий, но числители не домножены: 2/3 = 8/12, а не 2/12.") },
            { id: "d", text: t("2/12"), explanation: t("Это произведение дробей, а нужна сумма.") },
        ],
        correctOptionId: "b",
        hints: [t("Приведите дроби к общему знаменателю. Какое наименьшее число делится и на 3, и на 4?"), t("2/3 = 8/12, 1/4 = 3/12.")],
        solution: t("Общий знаменатель 12: 2/3 = 8/12, 1/4 = 3/12. 8/12 + 3/12 = 11/12."),
    },
    {
        id: "fractions-2",
        skillId: "fractions",
        difficulty: 1,
        prompt: t("Вычислите: 3/4 · 2/9"),
        options: [
            { id: "a", text: t("1/6") },
            { id: "b", text: t("5/13"), explanation: t("Сложили числители и знаменатели. При умножении их перемножают.") },
            { id: "c", text: t("27/8"), explanation: t("Это результат деления 3/4 ÷ 2/9, а нужно умножение.") },
            { id: "d", text: t("6/13"), explanation: t("Числители перемножены верно, а знаменатели сложены. Знаменатели тоже перемножают: 4 · 9 = 36.") },
        ],
        correctOptionId: "a",
        hints: [t("Числитель умножьте на числитель, знаменатель — на знаменатель."), t("Получится 6/36. Можно ли сократить?")],
        solution: t("3/4 · 2/9 = 6/36 = 1/6."),
    },
    {
        id: "fractions-3",
        skillId: "fractions",
        difficulty: 2,
        prompt: t("Вычислите: 5/6 ÷ 5/3"),
        options: [
            { id: "a", text: t("25/18"), explanation: t("Дроби перемножены. При делении вторую дробь нужно перевернуть.") },
            { id: "b", text: t("2"), explanation: t("Это 5/3 ÷ 5/6 — делимое и делитель перепутаны местами.") },
            { id: "c", text: t("1/2") },
            { id: "d", text: t("1/3"), explanation: t("Проверьте сокращение: 5/6 · 3/5 = 15/30, а 15/30 = 1/2.") },
        ],
        correctOptionId: "c",
        hints: [t("Деление на дробь — это умножение на перевёрнутую дробь."), t("5/6 · 3/5 = ?")],
        solution: t("5/6 ÷ 5/3 = 5/6 · 3/5 = 15/30 = 1/2."),
    },
    {
        id: "fractions-4",
        skillId: "fractions",
        difficulty: 2,
        prompt: t("Вычислите: 1 1/2 − 2/3"),
        options: [
            { id: "a", text: t("5/6") },
            { id: "b", text: t("−1/6"), explanation: t("Потеряна целая часть: 1 1/2 — это 3/2, а не 1/2.") },
            { id: "c", text: t("13/6"), explanation: t("Дроби сложены, а нужно вычесть.") },
        ],
        correctOptionId: "a",
        hints: [t("Переведите 1 1/2 в неправильную дробь."), t("3/2 − 2/3: общий знаменатель 6.")],
        solution: t("1 1/2 = 3/2 = 9/6, 2/3 = 4/6. 9/6 − 4/6 = 5/6."),
    },

    // Проценты
    {
        id: "percentages-1",
        skillId: "percentages",
        difficulty: 1,
        prompt: t("Найдите 20% от 150."),
        options: [
            { id: "a", text: t("7,5"), explanation: t("150 разделили на 20. Но 20% — это 20/100, то есть 150 · 0,2.") },
            { id: "b", text: t("130"), explanation: t("Из 150 вычли 20 — проценты превратились в обычное число.") },
            { id: "c", text: t("30") },
            { id: "d", text: t("300"), explanation: t("Умножили на 2 вместо 0,2.") },
        ],
        correctOptionId: "c",
        hints: [t("20% = 20/100 = 0,2."), t("150 · 0,2 = ?")],
        solution: t("20% от 150 = 150 · 0,2 = 30."),
    },
    {
        id: "percentages-2",
        skillId: "percentages",
        difficulty: 1,
        prompt: t("Товар стоил 800 сом, цену подняли на 15%. Сколько он стоит теперь?"),
        options: [
            { id: "a", text: t("815 сом"), explanation: t("Прибавили 15 сом, а не 15% от цены.") },
            { id: "b", text: t("920 сом") },
            { id: "c", text: t("120 сом"), explanation: t("120 сом — это только надбавка. Её нужно прибавить к старой цене.") },
            { id: "d", text: t("680 сом"), explanation: t("Цену уменьшили, а по условию её подняли.") },
        ],
        correctOptionId: "b",
        hints: [t("Сначала найдите 15% от 800."), t("Надбавка 120 сом. Какой стала цена?")],
        solution: t("15% от 800 = 120. Новая цена 800 + 120 = 920 сом (или 800 · 1,15 = 920)."),
    },
    {
        id: "percentages-3",
        skillId: "percentages",
        difficulty: 2,
        prompt: t("Цена снизилась с 500 до 400 сом. На сколько процентов?"),
        options: [
            { id: "a", text: t("25%"), explanation: t("Изменение разделили на новую цену (100 / 400). Процент изменения считают от исходной: 100 / 500.") },
            { id: "b", text: t("20%") },
            { id: "c", text: t("80%"), explanation: t("80% — это доля новой цены от старой (400 / 500), а спрашивают, на сколько она снизилась.") },
            { id: "d", text: t("100%"), explanation: t("100 — это изменение в сомах, а не в процентах.") },
        ],
        correctOptionId: "b",
        hints: [t("На сколько сом снизилась цена?"), t("Процент изменения считают от старой цены: 100 / 500.")],
        solution: t("Цена снизилась на 100 сом. 100 / 500 = 0,2 = 20%."),
    },
    {
        id: "percentages-4",
        skillId: "percentages",
        difficulty: 3,
        prompt: t("Цену подняли на 10%, а потом снизили на 10%. Как изменилась цена по сравнению с исходной?"),
        options: [
            { id: "a", text: t("Не изменилась"), explanation: t("Второе снижение считается от уже повышенной цены, поэтому 10% «вверх» и 10% «вниз» — разные суммы.") },
            { id: "b", text: t("Выросла на 1%"), explanation: t("Знак перепутан: 1,1 · 0,9 = 0,99 — это меньше 1.") },
            { id: "c", text: t("Снизилась на 1%") },
            { id: "d", text: t("Снизилась на 10%"), explanation: t("Учтено только второе изменение.") },
        ],
        correctOptionId: "c",
        hints: [t("Попробуйте на числе: пусть цена была 100 сом."), t("100 · 1,1 = 110. Сколько будет 110 · 0,9?")],
        solution: t("Цена умножается на 1,1, а затем на 0,9: 1,1 · 0,9 = 0,99. Цена стала 99% от исходной — снизилась на 1%."),
    },

    // Степени
    {
        id: "powers-1",
        skillId: "powers",
        difficulty: 1,
        prompt: t("Упростите: 2³ · 2⁴"),
        options: [
            { id: "a", text: t("2¹²"), explanation: t("Показатели перемножены. Это правило для (aᵐ)ⁿ, а при умножении степеней показатели складывают.") },
            { id: "b", text: t("4⁷"), explanation: t("Основания перемножены. Основание остаётся тем же: 2.") },
            { id: "c", text: t("2⁷") },
            { id: "d", text: t("4¹²"), explanation: t("Перемножены и основания, и показатели. Основание сохраняется, показатели складываются.") },
        ],
        correctOptionId: "c",
        hints: [t("Основания одинаковые. Что происходит с показателями при умножении?"), t("aᵐ · aⁿ = aᵐ⁺ⁿ.")],
        solution: t("2³ · 2⁴ = 2³⁺⁴ = 2⁷ = 128."),
    },
    {
        id: "powers-2",
        skillId: "powers",
        difficulty: 1,
        prompt: t("Упростите: (3²)³"),
        options: [
            { id: "a", text: t("3⁵"), explanation: t("Показатели сложены — это правило для умножения степеней. Здесь степень возводится в степень.") },
            { id: "b", text: t("3⁶") },
            { id: "c", text: t("3⁸"), explanation: t("Двойку возвели в куб (2³ = 8). Показатели нужно перемножить: 2 · 3.") },
        ],
        correctOptionId: "b",
        hints: [t("(3²)³ = 3² · 3² · 3²."), t("(aᵐ)ⁿ = aᵐⁿ.")],
        solution: t("(3²)³ = 3²·³ = 3⁶ = 729."),
    },
    {
        id: "powers-3",
        skillId: "powers",
        difficulty: 1,
        prompt: t("Чему равно 5⁰?"),
        options: [
            { id: "a", text: t("0"), explanation: t("Частая ошибка. Любое ненулевое число в нулевой степени равно 1.") },
            { id: "b", text: t("1") },
            { id: "c", text: t("5"), explanation: t("5 — это 5¹. В нулевой степени получается 1.") },
            { id: "d", text: t("Не определено"), explanation: t("Не определено только 0⁰. Для 5 всё определено: 5⁰ = 1.") },
        ],
        correctOptionId: "b",
        hints: [t("5³ / 5³ = 5³⁻³ = 5⁰. А чему равно число, делённое само на себя?")],
        solution: t("5⁰ = 1, потому что 5⁰ = 5ⁿ / 5ⁿ = 1."),
    },
    {
        id: "powers-4",
        skillId: "powers",
        difficulty: 2,
        prompt: t("Чему равно 2⁻³?"),
        options: [
            { id: "a", text: t("−8"), explanation: t("Отрицательный показатель не делает число отрицательным — он переворачивает его в дробь.") },
            { id: "b", text: t("−6"), explanation: t("2 умножили на −3. Степень — это не умножение основания на показатель.") },
            { id: "c", text: t("8"), explanation: t("Это 2³. Минус в показателе означает дробь: 1/2³.") },
            { id: "d", text: t("1/8") },
        ],
        correctOptionId: "d",
        hints: [t("a⁻ⁿ = 1/aⁿ.")],
        solution: t("2⁻³ = 1/2³ = 1/8."),
    },

    // Линейные уравнения
    {
        id: "linear-equations-1",
        skillId: "linear-equations",
        difficulty: 1,
        prompt: t("Решите уравнение: 3x + 5 = 20"),
        options: [
            { id: "a", text: t("x = 15"), explanation: t("Нашли 3x = 15, но не разделили на 3.") },
            { id: "b", text: t("x = 5") },
            { id: "c", text: t("x = 25/3"), explanation: t("5 перенесли вправо без смены знака: 3x = 20 + 5. При переносе знак меняется.") },
        ],
        correctOptionId: "b",
        hints: [t("Перенесите 5 вправо, не забыв поменять знак."), t("3x = 15. Что дальше?")],
        solution: t("3x = 20 − 5 = 15, x = 15 / 3 = 5. Проверка: 3 · 5 + 5 = 20."),
    },
    {
        id: "linear-equations-2",
        skillId: "linear-equations",
        difficulty: 1,
        prompt: t("Решите уравнение: 2(x − 3) = 10"),
        options: [
            { id: "a", text: t("x = 6,5"), explanation: t("Двойку умножили только на x: 2x − 3. Её нужно умножить на каждое слагаемое: 2x − 6.") },
            { id: "b", text: t("x = 2"), explanation: t("Перенесли −3 без смены знака: x = 5 − 3. Должно быть x = 5 + 3.") },
            { id: "c", text: t("x = 8") },
        ],
        correctOptionId: "c",
        hints: [t("Можно разделить обе части на 2 или раскрыть скобки."), t("x − 3 = 5.")],
        solution: t("x − 3 = 10 / 2 = 5, x = 5 + 3 = 8. Проверка: 2 · (8 − 3) = 10."),
    },
    {
        id: "linear-equations-3",
        skillId: "linear-equations",
        difficulty: 2,
        prompt: t("Решите уравнение: x/4 + 1 = 3"),
        options: [
            { id: "a", text: t("x = 1/2"), explanation: t("Нашли x/4 = 2, но разделили 2 на 4 вместо умножения. Чтобы избавиться от деления на 4, умножают на 4.") },
            { id: "b", text: t("x = 8") },
            { id: "c", text: t("x = 16"), explanation: t("1 перенесли без смены знака: x/4 = 3 + 1.") },
        ],
        correctOptionId: "b",
        hints: [t("Сначала перенесите 1 вправо."), t("x/4 = 2. Какое число, делённое на 4, даёт 2?")],
        solution: t("x/4 = 3 − 1 = 2, x = 2 · 4 = 8."),
    },
    {
        id: "linear-equations-4",
        skillId: "linear-equations",
        difficulty: 2,
        prompt: t("Решите уравнение: 5x − 7 = 2x + 8"),
        options: [
            { id: "a", text: t("x = 15/7"), explanation: t("2x перенесли без смены знака и получили 7x. Слагаемые с x собирают так: 5x − 2x.") },
            { id: "b", text: t("x = 1/3"), explanation: t("−7 перенесли без смены знака: 3x = 8 − 7. Должно быть 3x = 8 + 7.") },
            { id: "c", text: t("x = 5") },
        ],
        correctOptionId: "c",
        hints: [t("Соберите x слева, числа справа. Каждый перенос меняет знак."), t("3x = 15.")],
        solution: t("5x − 2x = 8 + 7, 3x = 15, x = 5. Проверка: 25 − 7 = 18 и 10 + 8 = 18."),
    },

    // Разложение на множители
    {
        id: "factoring-1",
        skillId: "factoring",
        difficulty: 1,
        prompt: t("Разложите на множители: x² − 9"),
        options: [
            { id: "a", text: t("(x − 3)²"), explanation: t("(x − 3)² = x² − 6x + 9 — это не то же самое. Здесь разность квадратов.") },
            { id: "b", text: t("(x − 3)(x + 3)") },
            { id: "c", text: t("(x + 3)²"), explanation: t("(x + 3)² = x² + 6x + 9. Раскройте скобки и сравните.") },
            { id: "d", text: t("(x − 9)(x + 9)"), explanation: t("Это x² − 81. 9 — это 3², поэтому в скобках будет 3.") },
        ],
        correctOptionId: "b",
        hints: [t("9 = 3². Какая формула подходит для a² − b²?")],
        solution: t("x² − 9 = x² − 3² = (x − 3)(x + 3)."),
    },
    {
        id: "factoring-2",
        skillId: "factoring",
        difficulty: 1,
        prompt: t("Разложите на множители: x² + 6x + 9"),
        options: [
            { id: "a", text: t("(x + 3)²") },
            { id: "b", text: t("(x + 9)²"), explanation: t("(x + 9)² = x² + 18x + 81. Свободный член 9 — это 3².") },
            { id: "c", text: t("(x + 3)(x − 3)"), explanation: t("Это x² − 9, разность квадратов. Здесь средний член 6x — формула квадрата суммы.") },
            { id: "d", text: t("(x + 6)(x + 3)"), explanation: t("Раскройте скобки: x² + 9x + 18. Не совпадает.") },
        ],
        correctOptionId: "a",
        hints: [t("Сравните с a² + 2ab + b². Чему равно b?"), t("b = 3, и 2 · x · 3 = 6x.")],
        solution: t("x² + 6x + 9 = x² + 2 · x · 3 + 3² = (x + 3)²."),
    },
    {
        id: "factoring-3",
        skillId: "factoring",
        difficulty: 1,
        prompt: t("Вынесите общий множитель: 4x² − 2x"),
        options: [
            { id: "a", text: t("2x(2x + 1)"), explanation: t("Знак внутри скобки потерян: 2x(2x + 1) = 4x² + 2x.") },
            { id: "b", text: t("2(2x² − 1)"), explanation: t("Это 4x² − 2: из второго слагаемого пропал x. Общий множитель здесь 2x.") },
            { id: "c", text: t("2x(2x − 1)") },
            { id: "d", text: t("4x(x − 2)"), explanation: t("Раскройте: 4x² − 8x. Не совпадает.") },
        ],
        correctOptionId: "c",
        hints: [t("На что делятся оба слагаемых: 4x² и 2x?")],
        solution: t("Общий множитель 2x: 4x² − 2x = 2x · 2x − 2x · 1 = 2x(2x − 1)."),
    },
    {
        id: "factoring-4",
        skillId: "factoring",
        difficulty: 2,
        prompt: t("Разложите на множители: x² − 5x + 6"),
        options: [
            { id: "a", text: t("(x + 2)(x + 3)"), explanation: t("Это x² + 5x + 6: знак среднего члена другой.") },
            { id: "b", text: t("(x − 2)(x − 3)") },
            { id: "c", text: t("(x − 1)(x − 6)"), explanation: t("Произведение 1 · 6 = 6 подходит, но сумма 1 + 6 = 7, а нужно 5.") },
            { id: "d", text: t("(x − 6)(x + 1)"), explanation: t("Это x² − 5x − 6: произведение −6, а нужно +6.") },
        ],
        correctOptionId: "b",
        hints: [t("Найдите два числа: их сумма 5, а произведение 6."), t("Это 2 и 3. Какие знаки в скобках?")],
        solution: t("2 + 3 = 5 и 2 · 3 = 6, поэтому x² − 5x + 6 = (x − 2)(x − 3)."),
    },

    // Квадратные уравнения
    {
        id: "quadratic-equations-1",
        skillId: "quadratic-equations",
        difficulty: 1,
        prompt: t("Решите уравнение: x² = 16"),
        options: [
            { id: "a", text: t("x = 4"), explanation: t("Потерян второй корень: (−4)² тоже равно 16.") },
            { id: "b", text: t("x = 8"), explanation: t("16 разделили на 2. Нужно извлечь корень: √16 = 4.") },
            { id: "c", text: t("x = ±4") },
            { id: "d", text: t("x = ±8"), explanation: t("8² = 64, а не 16.") },
        ],
        correctOptionId: "c",
        hints: [t("Какие числа в квадрате дают 16? Их два.")],
        solution: t("x = ±√16 = ±4. Проверка: 4² = 16 и (−4)² = 16."),
    },
    {
        id: "quadratic-equations-2",
        skillId: "quadratic-equations",
        difficulty: 1,
        prompt: t("Решите уравнение: x² − 5x + 6 = 0"),
        options: [
            { id: "a", text: t("x = −2; x = −3"), explanation: t("Знаки перепутаны. Подставьте x = −2: 4 + 10 + 6 ≠ 0.") },
            { id: "b", text: t("x = 1; x = 6"), explanation: t("Произведение 6 подходит, но сумма корней должна быть 5.") },
            { id: "c", text: t("x = 2; x = 3") },
        ],
        correctOptionId: "c",
        hints: [t("Разложите левую часть на множители."), t("(x − 2)(x − 3) = 0. Когда произведение равно нулю?")],
        solution: t("x² − 5x + 6 = (x − 2)(x − 3) = 0, значит x = 2 или x = 3."),
    },
    {
        id: "quadratic-equations-3",
        skillId: "quadratic-equations",
        difficulty: 2,
        prompt: t("Решите уравнение: 2x² + 3x − 2 = 0"),
        options: [
            { id: "a", text: t("x = 1/2; x = −2") },
            { id: "b", text: t("x = 2; x = −1/2"), explanation: t("Похоже, потерян минус перед b: x = (−b ± √D) / 2a, то есть (−3 ± 5) / 4.") },
            { id: "c", text: t("x = 1; x = −4"), explanation: t("Разделили на 2, а знаменатель 2a = 2 · 2 = 4.") },
        ],
        correctOptionId: "a",
        hints: [t("D = b² − 4ac. Здесь a = 2, b = 3, c = −2."), t("D = 9 + 16 = 25, √D = 5.")],
        solution: t("D = 3² − 4 · 2 · (−2) = 25. x = (−3 ± 5) / 4: x₁ = 2/4 = 1/2, x₂ = −8/4 = −2."),
    },
    {
        id: "quadratic-equations-4",
        skillId: "quadratic-equations",
        difficulty: 2,
        prompt: t("Решите уравнение: x² + 4x + 5 = 0"),
        options: [
            { id: "a", text: t("x = −1; x = −5"), explanation: t("(x + 1)(x + 5) = x² + 6x + 5 — средний член другой. Посчитайте дискриминант.") },
            { id: "b", text: t("x = −2"), explanation: t("−b / 2a — это вершина параболы, а не корень. Сначала проверьте знак D.") },
            { id: "c", text: t("Действительных корней нет") },
        ],
        correctOptionId: "c",
        hints: [t("Посчитайте дискриминант."), t("D = 16 − 20. Какой у него знак?")],
        solution: t("D = 4² − 4 · 1 · 5 = −4 < 0, поэтому действительных корней нет."),
    },
    {
        id: "quadratic-equations-5",
        skillId: "quadratic-equations",
        difficulty: 3,
        prompt: t("Решите уравнение: x² − 3x = 0"),
        options: [
            { id: "a", text: t("x = 3"), explanation: t("Обе части разделили на x и потеряли корень x = 0. На переменную делить нельзя — выносите её за скобки.") },
            { id: "b", text: t("x = 0; x = 3") },
            { id: "c", text: t("x = 0; x = −3"), explanation: t("Знак перепутан: x − 3 = 0 даёт x = 3.") },
        ],
        correctOptionId: "b",
        hints: [t("Вынесите x за скобки."), t("x(x − 3) = 0.")],
        solution: t("x(x − 3) = 0, значит x = 0 или x − 3 = 0, то есть x = 3."),
    },
];
