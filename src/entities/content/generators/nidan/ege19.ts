import type { Localized } from "../../model/types";
import { createRng, int, shuffle, type Rng } from "../random";
import { plural } from "@/shared/lib/plural";
import { L, task, type Generator } from "./common";
import { until } from "./geometry";

/**
 * ЕГЭ профильного уровня, task 19: three linked questions about whole numbers. The answers come
 * from an exhaustive search, and the parameters are kept only when the general argument in the
 * explanation gives exactly the searched answer. The verifier searches again on its own.
 */

type Triple = [boolean, boolean, number];

const yes = (b: boolean) => L(b ? "да" : "нет", b ? "ооба" : "жок");
const tripleText = ([a, b, c]: Triple): Localized => ({
    ru: `а) ${yes(a).ru}; б) ${yes(b).ru}; в) ${c}`,
    ky: `а) ${yes(a).ky}; б) ${yes(b).ky}; в) ${c}`,
});

/** The correct triple and three others that differ in one part each. */
const tripleOptions = (rng: Rng, truth: Triple, otherC: number[]) => {
    const [a, b, c] = truth;
    const candidates: { t: Triple; why: Localized }[] = [
        { t: [!a, b, c], why: L("Ошибка в пункте а).", "а) пунктунда ката.") },
        { t: [a, !b, c], why: L("Ошибка в пункте б).", "б) пунктунда ката.") },
        ...otherC.filter((v) => v !== c).map((v) => ({ t: [a, b, v] as Triple, why: L("Ошибка в пункте в): проверьте оценку и пример.", "в) пунктунда ката: баалоону жана мисалды текшериңиз.") })),
    ];
    const chosen = [candidates[0], candidates[1], candidates[2] ?? { t: [!a, !b, c] as Triple, why: L("Ошибки в пунктах а) и б).", "а) жана б) пункттарында ката.") }];
    const all = shuffle(rng, [{ text: tripleText(truth) }, ...chosen.map((x) => ({ text: tripleText(x.t), explanation: x.why }))]);
    return { kind: "choice" as const, options: all, correct: all.findIndex((o) => o.text.ru === tripleText(truth).ru) };
};

/* ───────────── Pairwise products in a range ───────────── */

/** All sets of distinct naturals with every pairwise product strictly between lo and hi. */
const productSets = (lo: number, hi: number) => {
    const best = { size: 0, minSum4: Infinity, maxSum4: -Infinity, example4: [] as number[], exampleMax: [] as number[] };
    const walk = (chosen: number[], start: number) => {
        if (chosen.length > best.size) { best.size = chosen.length; best.exampleMax = [...chosen]; }
        if (chosen.length === 4) {
            const s = chosen.reduce((a, b) => a + b, 0);
            if (s < best.minSum4) { best.minSum4 = s; best.example4 = [...chosen]; }
            best.maxSum4 = Math.max(best.maxSum4, s);
        }
        for (let n = start; n < hi; n++) {
            if (chosen.every((m) => m * n > lo && m * n < hi)) walk([...chosen, n], n + 1);
        }
    };
    walk([], 1);
    return best;
};

const pairwiseProducts: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const v = until(rng, (g) => {
        const lo = int(g, 15, 70);
        const hi = lo + int(g, 30, 90);
        const b = productSets(lo, hi);
        const middle = Array.from({ length: hi }, (_, i) => i).filter((n) => n * n > lo && n * n < hi).length;
        return { lo, hi, b, middle };
    }, (x) => x.b.size >= 4 && x.b.size === x.middle + 2 && x.b.size <= 7);
    const { lo, hi, b, middle } = v;
    const askMin = rng() < 0.6;
    const k1 = b.size >= 5 ? b.size : b.size + 1;
    const k2 = k1 + 1;
    const truth: Triple = [b.size >= k1, b.size >= k2, askMin ? b.minSum4 : b.maxSum4];
    const sumWord = askMin ? L("наименьшее", "эң кичине") : L("наибольшее", "эң чоң");
    const middleNumbers = Array.from({ length: hi }, (_, i) => i).filter((n) => n * n > lo && n * n < hi);
    return task({
        taskTypeId: id, seed, difficulty: 3,
        prompt: L(
            `На доске написано несколько различных натуральных чисел, произведение любых двух из которых больше ${lo} и меньше ${hi}.\nа) Может ли на доске быть ${k1} чисел?\nб) Может ли на доске быть ${k2} чисел?\nв) Какое ${sumWord.ru} значение может принимать сумма чисел на доске, если их четыре?`,
            `Тактада бир нече ар түрдүү натуралдык сан жазылган, алардын каалаган экөөнүн көбөйтүндүсү ${lo} дөн чоң жана ${hi} дөн кичине.\nа) Тактада ${k1} сан болушу мүмкүнбү?\nб) Тактада ${k2} сан болушу мүмкүнбү?\nв) Эгер сандар төртөө болсо, алардын суммасы кандай ${sumWord.ky} мааниге ээ боло алат?`,
        ),
        intuition: {
            essence: L("Упорядочьте числа: $a_1 < a_2 < \\ldots < a_k$. Произведения соседних с краю чисел дают оценки на «средние» числа.", "Сандарды иреттеңиз: $a_1 < a_2 < \\ldots < a_k$. Четтеги коңшу сандардын көбөйтүндүлөрү «ортоңку» сандарга баа берет."),
            focus: L(`$a_2^2 > a_1a_2 > ${lo}$ и $a_{k-1}^2 < a_{k-1}a_k < ${hi}$: все числа от $a_2$ до $a_{k-1}$ лежат строго между $\\sqrt{${lo}}$ и $\\sqrt{${hi}}$.`, `$a_2^2 > a_1a_2 > ${lo}$ жана $a_{k-1}^2 < a_{k-1}a_k < ${hi}$: $a_2$ ден $a_{k-1}$ ге чейинки бардык сандар $\\sqrt{${lo}}$ менен $\\sqrt{${hi}}$ дун так ортосунда жатат.`),
            attention: L(`Между $\\sqrt{${lo}}$ и $\\sqrt{${hi}}$ лежат только ${middle} целых чисел (${middleNumbers.join(", ")}). Значит, чисел не больше ${middle + 2}.`, `$\\sqrt{${lo}}$ менен $\\sqrt{${hi}}$ дун ортосунда ${middle} гана бүтүн сан жатат (${middleNumbers.join(", ")}). Демек, сандар ${middle + 2} дөн көп эмес.`),
            solution: L(
                `Оценка: чисел не больше ${b.size}. Пример из ${b.size} чисел: ${b.exampleMax.join(", ")} — все попарные произведения лежат между ${lo} и ${hi}. а) ${yes(truth[0]).ru}. б) ${yes(truth[1]).ru}. в) Перебирая возможные четвёрки (средние числа берутся из ${middleNumbers.join(", ")}, крайние — из условий $a_1a_2 > ${lo}$ и $a_3a_4 < ${hi}$), получаем ${sumWord.ru} сумму ${truth[2]}${askMin ? `, например ${b.example4.join(" + ")}` : ""}. Ответ: ${tripleText(truth).ru}.`,
                `Баалоо: сандар ${b.size} дөн көп эмес. ${b.size} сандан турган мисал: ${b.exampleMax.join(", ")} — бардык жуп көбөйтүндүлөр ${lo} менен ${hi} дун ортосунда жатат. а) ${yes(truth[0]).ky}. б) ${yes(truth[1]).ky}. в) Мүмкүн болгон төрттүктөрдү тандап (ортоңку сандар ${middleNumbers.join(", ")} ден, четтегилер $a_1a_2 > ${lo}$ жана $a_3a_4 < ${hi}$ шарттарынан алынат), ${sumWord.ky} сумма ${truth[2]} алабыз${askMin ? `, мисалы ${b.example4.join(" + ")}` : ""}. Жообу: ${tripleText(truth).ky}.`,
            ),
        },
        answer: tripleOptions(rng, truth, [truth[2] + 1, truth[2] - 1, askMin ? b.maxSum4 : b.minSum4]),
        problem: { solver: "ege19-products", given: { lo, hi, k1, k2 }, ask: askMin ? "min" : "max" },
    });
};

/* ───────────── Coins of 2 and 5 ───────────── */

/** Every sum that i twos (≤ m), j fives (≤ n) and k ones (≤ ones) can make. */
const sums = (m: number, n: number, ones: number) => {
    const s = new Set<number>();
    for (let i = 0; i <= m; i++) for (let j = 0; j <= n; j++) for (let k = 0; k <= ones; k++) s.add(2 * i + 5 * j + k);
    return s;
};

const coins: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const v = until(rng, (g) => {
        const m = int(g, 3, 25), n = int(g, 5, 35);
        const total = 2 * m + 5 * n;
        const T = total + int(g, 1, 6);
        const can = sums(m, n, 0);
        const s1 = int(g, Math.floor(total / 2), total);
        const s2 = s1 + 1;
        let need = 0;
        for (;; need++) {
            const all = sums(m, n, need);
            if (Array.from({ length: T }, (_, i) => i + 1).every((x) => all.has(x))) break;
        }
        return { m, n, total, T, s1, s2, a: can.has(s1), b: can.has(s2), need };
    }, (x) => x.need === Math.max(1, x.T - x.total) && x.a !== x.b);
    const { m, n, total, T, s1, s2, a, b, need } = v;
    const truth: Triple = [a, b, need];
    const how = (s: number) => {
        for (let j = 0; j <= n; j++) if ((s - 5 * j) % 2 === 0 && s - 5 * j >= 0 && (s - 5 * j) / 2 <= m) return L(`$${s} = 2\\cdot ${(s - 5 * j) / 2} + 5\\cdot ${j}$`, `$${s} = 2\\cdot ${(s - 5 * j) / 2} + 5\\cdot ${j}$`);
        return L(`сумма $2i + 5j = ${s}$ при $i \\le ${m}$, $j \\le ${n}$ невозможна: при подходящей чётности не хватает двухрублёвых монет`, `$i \\le ${m}$, $j \\le ${n}$ болгондо $2i + 5j = ${s}$ суммасы мүмкүн эмес: жуптугу туура келгенде эки рублдук тыйындар жетишпейт`);
    };
    return task({
        taskTypeId: id, seed, difficulty: 3,
        prompt: L(
            `Есть ${m} монет по 2 рубля и ${n} монет по 5 рублей.\nа) Можно ли этими монетами набрать сумму ${s1} рублей?\nб) Можно ли этими монетами набрать сумму ${s2} рублей?\nв) Какое наименьшее количество монет, каждая по 1 рублю, нужно добавить, чтобы иметь возможность набрать любую целую сумму от 1 рубля до ${T} рублей включительно?`,
            `2 рублдан ${m} тыйын жана 5 рублдан ${n} тыйын бар.\nа) Бул тыйындар менен ${s1} рубль сумманы чогултууга болобу?\nб) Бул тыйындар менен ${s2} рубль сумманы чогултууга болобу?\nв) 1 рублдан ${T} рублга чейинки (кошо алганда) каалаган бүтүн сумманы чогулта алуу үчүн, ар бири 1 рублдук эң аз дегенде канча тыйын кошуу керек?`,
        ),
        intuition: {
            essence: L("Сумма из двухрублёвых и пятирублёвых монет: $2i + 5j$ с $i \\le m$, $j \\le n$. Чётность суммы определяется числом пятирублёвых монет.", "Эки жана беш рублдук тыйындардан сумма: $2i + 5j$, мында $i \\le m$, $j \\le n$. Сумманын жуптугу беш рублдук тыйындардын саны менен аныкталат."),
            focus: L(`Всего денег ${total} рублей. Чтобы набрать ${T}, рублёвых монет нужно не меньше ${T} − ${total} = ${T - total}; и сумму 1 без них не набрать.`, `Бардык акча ${total} рубль. ${T} ны чогултуу үчүн рублдук тыйындар ${T} − ${total} = ${T - total} дөн кем эмес керек; жана 1 сумманы аларсыз чогултууга болбойт.`),
            attention: L("Проверьте, что найденного количества хватает для каждой суммы: любую сумму можно добрать до нужной чётности одной рублёвой монетой.", "Табылган сан ар бир сумма үчүн жетиштүү экенин текшериңиз: каалаган сумманы бир рублдук тыйын менен керектүү жуптукка толуктоого болот."),
            solution: L(
                `а) ${a ? `Да: ${how(s1).ru}.` : `Нет: ${how(s1).ru}.`} б) ${b ? `Да: ${how(s2).ru}.` : `Нет: ${how(s2).ru}.`} в) Нужно не меньше $\\max(1; ${T} - ${total}) = ${need}$ рублёвых монет, и этого достаточно: с ${need} рублёвыми монетами набирается любая сумма от 1 до ${T}. Ответ: ${tripleText(truth).ru}.`,
                `а) ${a ? `Ооба: ${how(s1).ky}.` : `Жок: ${how(s1).ky}.`} б) ${b ? `Ооба: ${how(s2).ky}.` : `Жок: ${how(s2).ky}.`} в) Рублдук тыйындар $\\max(1; ${T} - ${total}) = ${need}$ дөн кем эмес керек, жана бул жетиштүү: ${need} рублдук тыйын менен 1 ден ${T} гө чейинки каалаган сумма чогулат. Жообу: ${tripleText(truth).ky}.`,
            ),
        },
        answer: tripleOptions(rng, truth, [need + 1, need - 1 > 0 ? need - 1 : need + 2, T - total + 1]),
        problem: { solver: "ege19-coins", given: { m, n, s1, s2, T } },
    });
};

/* ───────────── Stones of two masses in two groups ───────────── */

const stones: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const v = until(rng, (g) => {
        const u = int(g, 2, 15), w = int(g, u + 1, 30);
        const p = int(g, 2, 9), q = int(g, 2, 12);
        const M = p * u + q * w;
        const diffs = new Set<number>();
        for (let i = 0; i <= p; i++) for (let j = 0; j <= q; j++) diffs.add(Math.abs(M - 2 * (i * u + j * w)));
        const positive = [...diffs].filter((d) => d > 0);
        const minPos = Math.min(...positive);
        const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
        const step = 2 * gcd(u, w);
        const bound = ((M % step) + step) % step || step; // the smallest positive number ≡ M (mod 2·gcd)
        const D = 2 * int(g, 1, 6) + (M % 2);
        return { u, w, p, q, M, diffs, minPos, bound, D, step };
    }, (x) => x.minPos === x.bound && x.D !== 0);
    const { u, w, p, q, M, diffs, minPos, D, step } = v;
    const truth: Triple = [diffs.has(D), diffs.has(0), minPos];
    return task({
        taskTypeId: id, seed, difficulty: 3,
        prompt: L(
            `Есть ${p} камней, каждый массой ${u} тонн, и ${q} камней, каждый массой ${w} тонн.\nа) Можно ли разложить все эти камни на две группы так, чтобы разность суммарных масс камней в этих группах составила ${D} тонн?\nб) Можно ли разложить все эти камни на две группы, суммарные массы камней в которых равны?\nв) Все камни хотят разложить на две группы. Какое наименьшее положительное значение (в тоннах) может принимать разность суммарных масс камней в этих группах?`,
            `Ар биринин массасы ${u} тонна болгон ${p} таш жана ар биринин массасы ${w} тонна болгон ${q} таш бар.\nа) Бул таштардын баарын эки топко алардын суммардык массаларынын айырмасы ${D} тонна болгудай кылып бөлүүгө болобу?\nб) Бул таштардын баарын суммардык массалары барабар болгон эки топко бөлүүгө болобу?\nв) Бардык таштарды эки топко бөлүшмөкчү. Бул топтордогу таштардын суммардык массаларынын айырмасы эң кичине кандай оң мааниге (тонна менен) ээ боло алат?`,
        ),
        intuition: {
            essence: L(`Общая масса ${M} т. Если масса одной группы $S$, разность равна $|${M} - 2S|$.`, `Жалпы масса ${M} т. Эгер бир топтун массасы $S$ болсо, айырма $|${M} - 2S|$ ге барабар.`),
            focus: L(`$S$ делится на $\\gcd(${u}; ${w})$, поэтому разность $${M} - 2S$ сравнима с ${M} по модулю ${step}.`, `$S$ $\\gcd(${u}; ${w})$ ке бөлүнөт, ошондуктан $${M} - 2S$ айырмасы ${step} модулу боюнча ${M} менен салыштырымдуу.`),
            attention: L("Отсюда наименьшая возможная разность — наименьшее положительное число с тем же остатком; остаётся предъявить пример.", "Мындан мүмкүн болгон эң кичине айырма — ошол эле калдыктагы эң кичине оң сан; мисал келтирүү калат."),
            solution: L(
                `а) ${truth[0] ? `Да: подходит группа массы ${(M - D) / 2} т` : (M - D) % step !== 0 ? `Нет: разность должна давать остаток ${M % step} при делении на ${step}, а ${D} — нет` : `Нет: группу массы ${(M - D) / 2} т из этих камней не набрать`}. б) ${truth[1] ? `Да: в каждой группе по ${M / 2} т` : M % step !== 0 ? `Нет: разность сравнима с ${M % step} по модулю ${step} и не может быть нулём` : `Нет: группу массы ${M / 2} т из этих камней не набрать`}. в) Разность не меньше ${minPos} по делимости, и разбиение с разностью ${minPos} существует. Ответ: ${tripleText(truth).ru}.`,
                `а) ${truth[0] ? `Ооба: массасы ${(M - D) / 2} т болгон топ туура келет` : (M - D) % step !== 0 ? `Жок: айырма ${step} кө бөлгөндө ${M % step} калдык бериши керек, ал эми ${D} бербейт` : `Жок: бул таштардан массасы ${(M - D) / 2} т болгон топту чогултуу мүмкүн эмес`}. б) ${truth[1] ? `Ооба: ар бир топто ${M / 2} т` : M % step !== 0 ? `Жок: айырма ${step} модулу боюнча ${M % step} менен салыштырымдуу жана нөл боло албайт` : `Жок: бул таштардан массасы ${M / 2} т болгон топту чогултуу мүмкүн эмес`}. в) Бөлүнүмдүүлүк боюнча айырма ${minPos} дөн кем эмес, жана айырмасы ${minPos} болгон бөлүштүрүү бар. Жообу: ${tripleText(truth).ky}.`,
            ),
        },
        answer: tripleOptions(rng, truth, [minPos + step, minPos + 1, 0 === minPos ? 2 : 1]),
        problem: { solver: "ege19-stones", given: { p, u, q, w, D } },
    });
};

/* ───────────── Three boxes of stones ───────────── */

/** States reachable from (x, y, 0): take one stone from two boxes, put both into the third. */
const reachable = (x: number, y: number) => {
    const key = (s: number[]) => s.join(",");
    const seen = new Set<string>([key([x, y, 0])]);
    const queue = [[x, y, 0]];
    while (queue.length) {
        const s = queue.pop()!;
        for (let to = 0; to < 3; to++) {
            const [i, j] = [0, 1, 2].filter((k) => k !== to);
            if (s[i] === 0 || s[j] === 0) continue;
            const t = [...s];
            t[i]--; t[j]--; t[to] += 2;
            const k = key(t);
            if (!seen.has(k)) { seen.add(k); queue.push(t); }
        }
    }
    return seen;
};

const stoneWord = (n: number) => plural(n, ["камень", "камня", "камней"]);

const threeBoxes: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const v = until(rng, (g) => {
        const x = int(g, 20, 110), y = int(g, x + 1, 120);
        const states = reachable(x, y);
        const S = x + y;
        const allThird = states.has(`0,0,${S}`);
        let bestThird = -1;
        for (let z = S - 1; z >= 0; z--) if (states.has(`1,${S - 1 - z},${z}`)) { bestThird = z; break; }
        // Part а): a state with the same total.
        const a1 = int(g, 1, x), b1 = int(g, 1, y);
        const c1 = S - a1 - b1;
        return { x, y, S, states, allThird, bestThird, a1, b1, c1 };
    }, (q) => {
        if (q.c1 < 0 || q.bestThird < 0) return false;
        // Keep only cases where the mod-3 invariant alone decides every answer, as the explanation says.
        const m3 = (n: number) => ((n % 3) + 3) % 3;
        const fits = (a: number, b: number, c: number) => m3(a - b) === m3(q.x - q.y) && m3(b - c) === m3(q.y);
        const byInvariantThird = (() => {
            for (let z = q.S - 1; z >= 0; z--) if (fits(1, q.S - 1 - z, z)) return z;
            return -1;
        })();
        return fits(q.a1, q.b1, q.c1) === q.states.has(`${q.a1},${q.b1},${q.c1}`)
            && fits(0, 0, q.S) === q.allThird
            && byInvariantThird === q.bestThird;
    });
    const { x, y, S, states, allThird, bestThird, a1, b1, c1 } = v;
    const truth: Triple = [states.has(`${a1},${b1},${c1}`), allThird, bestThird];
    const mod = (n: number) => ((n % 3) + 3) % 3;
    return task({
        taskTypeId: id, seed, difficulty: 3,
        prompt: L(
            `Есть три коробки: в первой коробке ${x} ${stoneWord(x)}, во второй — ${y}, а в третьей коробке камней нет. За один ход берут по одному камню из любых двух коробок и кладут в оставшуюся. Сделали некоторое количество таких ходов.\nа) Могло ли в первой коробке оказаться ${a1} ${stoneWord(a1)}, во второй — ${b1}, а в третьей — ${c1}?\nб) Могло ли в третьей коробке оказаться ${S} ${stoneWord(S)}?\nв) В первой коробке оказался 1 камень. Какое наибольшее число камней могло оказаться в третьей коробке?`,
            `Үч куту бар: биринчи кутуда ${x} таш, экинчисинде — ${y}, ал эми үчүнчү кутуда таш жок. Бир жүрүштө каалаган эки кутудан бирден таш алып, калган кутуга салышат. Ушундай бир нече жүрүш жасалды.\nа) Биринчи кутуда ${a1} таш, экинчисинде — ${b1}, ал эми үчүнчүсүндө — ${c1} таш болуп калышы мүмкүн беле?\nб) Үчүнчү кутуда ${S} таш болуп калышы мүмкүн беле?\nв) Биринчи кутуда 1 таш калды. Үчүнчү кутуда эң көп дегенде канча таш болушу мүмкүн?`,
        ),
        intuition: {
            essence: L("Каждым ходом число камней в каждой коробке меняется на $-1$ или на $+2$ — то есть на одно и то же число по модулю 3.", "Ар бир жүрүштө ар бир кутудагы таштардын саны $-1$ге же $+2$ге өзгөрөт — башкача айтканда 3 модулу боюнча бир эле санга."),
            focus: L("Поэтому разности чисел камней в коробках не меняются по модулю 3 — это инвариант.", "Ошондуктан кутулардагы таштардын сандарынын айырмалары 3 модулу боюнча өзгөрбөйт — бул инвариант."),
            attention: L(`Сначала разности были ${x} − ${y} и ${y} − 0; их остатки при делении на 3: ${mod(x - y)} и ${mod(y)}. Проверьте их для каждого вопроса и постройте пример ходов, где ответ «да».`, `Башында айырмалар ${x} − ${y} жана ${y} − 0 эле; алардын 3кө бөлгөндөгү калдыктары: ${mod(x - y)} жана ${mod(y)}. Ар бир суроо үчүн аларды текшерип, жооп «ооба» болгон жерде жүрүштөрдүн мисалын түзүңүз.`),
            solution: L(
                `Инвариант: остатки разностей при делении на 3. а) Разности ${a1} − ${b1} и ${b1} − ${c1} дают остатки ${mod(a1 - b1)} и ${mod(b1 - c1)} против ${mod(x - y)} и ${mod(y)}: ${truth[0] ? "совпадают, и такое положение достигается" : "не совпадают — нельзя"}. б) Тогда в первых двух коробках по 0 камней, разность ${truth[1] ? "сравнима с исходной — это достижимо" : `0, а должна давать остаток ${mod(x - y)} — нельзя`}. в) При 1 камне в первой коробке инвариант ограничивает остаток числа камней в третьей; наибольшее подходящее значение ${bestThird}, и оно достигается. Ответ: ${tripleText(truth).ru}.`,
                `Инвариант: айырмалардын 3кө бөлгөндөгү калдыктары. а) ${a1} − ${b1} жана ${b1} − ${c1} айырмалары ${mod(x - y)} жана ${mod(y)} ордуна ${mod(a1 - b1)} жана ${mod(b1 - c1)} калдыктарын берет: ${truth[0] ? "дал келет, жана мындай абалга жетүүгө болот" : "дал келбейт — мүмкүн эмес"}. б) Анда алгачкы эки кутуда 0дөн таш, айырма ${truth[1] ? "баштапкы менен салыштырымдуу — жетүүгө болот" : `0, ал эми ${mod(x - y)} калдыгын бериши керек — мүмкүн эмес`}. в) Биринчи кутуда 1 таш болгондо инвариант үчүнчү кутудагы таштардын санынын калдыгын чектейт; эң чоң ылайыктуу маани ${bestThird}, жана ага жетүүгө болот. Жообу: ${tripleText(truth).ky}.`,
            ),
        },
        answer: tripleOptions(rng, truth, [bestThird + 1, bestThird + 3, S - 1]),
        problem: { solver: "ege19-boxes", given: { x, y, a1, b1, c1, S } },
    });
};

export const ege19 = {
    "ege19-products": { title: L("Попарные произведения в промежутке", "Аралыктагы жуп көбөйтүндүлөр"), make: pairwiseProducts },
    "ege19-coins": { title: L("Монеты по 2 и 5 рублей", "2 жана 5 рублдук тыйындар"), make: coins },
    "ege19-stones": { title: L("Камни двух масс: разбиение на группы", "Эки массадагы таштар: топторго бөлүү"), make: stones },
    "ege19-boxes": { title: L("Камни в трёх коробках: инвариант", "Үч кутудагы таштар: инвариант"), make: threeBoxes },
} satisfies Record<string, { title: Localized; make: Generator }>;
