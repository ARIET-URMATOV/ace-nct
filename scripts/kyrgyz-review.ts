/**
 * Builds docs/kyrgyz-review.csv: every Russian text next to its Kyrgyz version, for a teacher to check.
 * Run with `bun run kyrgyz-review`. Open the file in Google Sheets or Excel; the last column is for corrections.
 */
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { getQuestion, getTaskTypes, type Localized } from "@/entities/content";
import { mathQuestions, mathSkills, mathSubject } from "@/entities/content/data/math";
import { russianSkills, russianSubject } from "@/entities/content/data/russian";
import { bankProblems } from "@/entities/content/data/tsoomoBank";
import { tsoomoKy } from "@/entities/content/data/tsoomoKy";

type Row = { section: string; place: string; ru: string; ky: string };
const rows: Row[] = [];
const add = (section: string, place: string, ru: string, ky: string | undefined) => {
    if (/[А-Яа-яЁё]/.test(ru)) rows.push({ section, place, ru, ky: ky ?? "" });
};

/** Every Localized text in a value, with the field path where it was found. */
const walk = (value: unknown, path: string, visit: (path: string, text: Localized) => void) => {
    if (Array.isArray(value)) value.forEach((v, i) => walk(v, `${path}[${i}]`, visit));
    else if (value && typeof value === "object") {
        if ("ru" in value && typeof value.ru === "string") visit(path, value as Localized);
        else for (const [k, v] of Object.entries(value)) walk(v, path ? `${path}.${k}` : k, visit);
    }
};

// 1. The "Основа" course.
walk({ subject: mathSubject, skills: mathSkills, questions: mathQuestions }, "", (path, t) => add("Курс «Основа»", path, t.ru, t.ky));
// The Russian course: only names the interface shows; the tasks themselves stay in Russian.
for (const item of [russianSubject, ...russianSkills]) add("Русский язык", item.id, item.title.ru, item.title.ky);
add("Русский язык", "russian.description", russianSubject.description.ru, russianSubject.description.ky);

// 2. The olympiad bank, task by task.
for (const p of bankProblems) {
    const ky = tsoomoKy[p.id];
    add("Банк задач", `${p.id} тема`, p.topic, ky?.topic);
    add("Банк задач", `${p.id} условие`, p.statement, ky?.statement);
    add("Банк задач", `${p.id} разбор`, p.intuition, ky?.intuition);
    if (p.figure) add("Банк задач", `${p.id} рисунок`, p.figure, ky?.figure);
}

// 3. One generated variant of every task type: the generators write their Kyrgyz text themselves.
for (const type of [...getTaskTypes("math", "shodan"), ...getTaskTypes("math", "nidan")]) {
    if (!type.generate) continue;
    walk(getQuestion(`gen:${type.id}:1`), "", (path, t) => add("Сгенерированные варианты", `${type.id} ${path}`, t.ru, t.ky));
}

// 4. Interface texts: L("…", "…") and t("…", "…") pairs in the components.
const files = (dir: string): string[] =>
    readdirSync(dir).flatMap((name) => {
        const full = join(dir, name);
        return statSync(full).isDirectory() ? files(full) : /\.tsx?$/.test(name) && !name.includes(".test.") ? [full] : [];
    });
const pair = /\b(?:L|t)\(\s*(["`])((?:\\.|(?!\1)[^\\])*)\1,\s*(["`])((?:\\.|(?!\3)[^\\])*)\3\s*,?\s*\)/g;
for (const file of files("src")) {
    for (const m of readFileSync(file, "utf8").matchAll(pair)) add("Интерфейс", file.replace(/^src\//, ""), m[2], m[4]);
}

// 5. Interface texts kept in messages/*.json.
const ru = JSON.parse(readFileSync("messages/ru.json", "utf8"));
const kyMessages = JSON.parse(readFileSync("messages/ky.json", "utf8"));
const flat = (o: Record<string, unknown>, prefix = ""): [string, string][] =>
    Object.entries(o).flatMap(([k, v]) => (typeof v === "string" ? [[prefix + k, v] as [string, string]] : flat(v as Record<string, unknown>, `${prefix}${k}.`)));
const kyFlat = new Map(flat(kyMessages));
for (const [key, text] of flat(ru)) add("Интерфейс", `messages ${key}`, text, kyFlat.get(key));

const seen = new Set<string>();
const unique = rows.filter((r) => {
    const key = `${r.section}\u0000${r.ru}`;
    return seen.has(key) ? false : (seen.add(key), true);
});
const cell = (s: string) => `"${s.replace(/"/g, '""')}"`;
const csv = [
    ["Раздел", "Где", "Русский", "Кыргызча", "Исправление (заполняет преподаватель)"].map(cell).join(","),
    ...unique.map((r) => [r.section, r.place, r.ru, r.ky, ""].map(cell).join(",")),
].join("\r\n");
// The BOM makes Excel open the file as UTF-8.
writeFileSync("docs/kyrgyz-review.csv", "﻿" + csv + "\r\n");

const missing = unique.filter((r) => !r.ky).length;
console.log(`docs/kyrgyz-review.csv: ${unique.length} texts, ${missing} without Kyrgyz`);
for (const section of new Set(unique.map((r) => r.section))) {
    console.log(`  ${section}: ${unique.filter((r) => r.section === section).length}`);
}
