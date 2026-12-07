import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { Localized } from "../../model/types";
import { verifierInput } from "../../../../../scripts/export-variants";
import { checkGenerated, SEEDS } from "../tsoomo/testkit";
import { sandanTasks as nidanTasks } from ".";

/** Every Localized text in a question, found by walking its fields. */
const texts = (value: unknown): Localized[] => {
    if (Array.isArray(value)) return value.flatMap(texts);
    if (value && typeof value === "object") {
        if ("ru" in value && typeof value.ru === "string") return [value as Localized];
        return Object.values(value).flatMap(texts);
    }
    return [];
};

/** Numbers as written in a text: "2,5" and "2{,}5" both give 2.5. */
/** Numbers as written in a text: "2,5" and "2{,}5" give 2.5; "292 820" with a narrow space gives 292820. */
const numbersIn = (s: string) => [...s.replace(/\{,\}/g, ",").replace(/(\d)\u202f(?=\d{3})/g, "$1").matchAll(/\d+(?:,\d+)?/g)].map((m) => Number(m[0].replace(",", ".")));

/** `\b` does not see Cyrillic letters, so word edges are checked with Unicode letter classes. */
const informal = /(?<!\p{L})(ты|тебе|тебя|твой|твоя|твои|приведи|раздели|сравни|подставь|вычисли|составь|упрости|определи|проверь|умножь|сложи|обозначь|найди|заметь|помни|посмотри|реши|запиши|переведи|вырази|не забудь|учти|подумай|попробуй)(?!\p{L})/iu;

describe.each(nidanTasks.map((t) => [t.id, t] as const))("%s", (_, type) => {
    const generate = type.generate!;

    it("generates deterministic, bilingual, renderable tasks", () => checkGenerated(generate));

    it("writes the same numbers in Russian and Kyrgyz", () => {
        const digits = (s: string) => (s.match(/\d+/g) ?? []).sort().join(" ");
        for (const seed of SEEDS.slice(0, 60)) {
            const q = generate(seed);
            for (const text of [q.prompt, q.solution, ...texts(q.intuition)]) {
                expect(digits(text.ky!), `seed ${seed}: ${text.ru}`).toBe(digits(text.ru));
            }
        }
    });

    it("addresses the student formally", () => {
        for (const seed of SEEDS.slice(0, 60)) {
            for (const text of texts(generate(seed))) expect(text.ru).not.toMatch(informal);
        }
    });

    it("states in the prompt every number the verifier solves with", () => {
        for (const seed of SEEDS) {
            const q = generate(seed);
            const given = Object.values((q.problem?.given ?? {}) as Record<string, number | number[]>).flat();
            for (const lang of ["ru", "ky"] as const) {
                const shown = numbersIn(q.prompt[lang]!);
                for (const value of given) expect(shown, `seed ${seed} ${lang}: ${value} in «${q.prompt[lang]}»`).toContain(value);
            }
        }
    });

    it("explains only wrong answers as mistakes", () => {
        for (const seed of SEEDS) {
            const q = generate(seed);
            if (q.kind !== "fields") continue;
            for (const m of q.mistakes) {
                expect(m.values.some((v, i) => Math.abs(v - q.fields[i].value) > 1e-9), `seed ${seed}`).toBe(true);
            }
        }
    });
});

/** The two-step check: the generator's answers against sympy, solving each statement anew. */
const python = join(process.cwd(), ".venv/bin/python");
describe.skipIf(!existsSync(python))("independent verification with sympy", () => {
    it("agrees with every generator on 4 variants per task type", () => {
        const lines = nidanTasks.flatMap((type) => SEEDS.slice(0, 4).map((seed) => {
            const q = type.generate!(seed);
            return JSON.stringify(verifierInput(q));
        }));
        const file = join(mkdtempSync(join(tmpdir(), "verify-")), "tasks.jsonl");
        writeFileSync(file, lines.join("\n"));
        let output = "";
        try {
            output = execFileSync(python, [join(process.cwd(), "scripts/verify/verify.py"), file], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
        } catch (error) {
            output = (error as { stdout: string }).stdout;
        }
        const failed = output.split("\n").filter(Boolean).map((l) => JSON.parse(l)).filter((v) => !v.ok);
        expect(failed).toEqual([]);
    }, 600_000);
});
