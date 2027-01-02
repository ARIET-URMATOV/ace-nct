import type { Localized } from "@/entities/content";
import type { ExamSpec } from "@/features/exam/model";

/**
 * Duel formats. A duel is a short exam both players sit with the same seed, so the same tasks;
 * the format reuses the exam machinery (ExamSpec, buildExam, isRight) on the server and in the browser.
 */
export interface DuelFormat {
    id: string;
    spec: ExamSpec;
    about: Localized;
}

const L = (ru: string, ky: string): Localized => ({ ru, ky });

export const duelFormats: DuelFormat[] = [
    {
        id: "ort",
        about: L("8 задач ОРТ с выбором ответа, 10 минут", "ЖРТнын жооп тандоочу 8 маселеси, 10 мүнөт"),
        spec: {
            id: "duel-ort",
            gradeId: "shodan",
            title: L("Дуэль: ОРТ", "Дуэль: ЖРТ"),
            minutes: 10,
            notes: [],
            parts: [{
                title: L("Задачи", "Маселелер"),
                items: [
                    { taskTypeIds: ["ort-compare-fractions", "ort-compare-logarithms"], count: 2 },
                    { taskTypeIds: ["ort-compare-operation", "ort-compare-condition"], count: 2 },
                    { taskTypeIds: ["ort-mean-table"], count: 2 },
                    { taskTypeIds: ["ort-percent-two-step"], count: 2 },
                ],
            }],
        },
    },
    {
        id: "olympiad",
        about: L("4 олимпиадные задачи Shodan с числовым ответом, 20 минут", "Shodan деңгээлиндеги сандык жооптуу 4 олимпиадалык маселе, 20 мүнөт"),
        spec: {
            id: "duel-olympiad",
            gradeId: "shodan",
            title: L("Дуэль: олимпиада", "Дуэль: олимпиада"),
            minutes: 20,
            notes: [],
            parts: [{
                title: L("Задачи", "Маселелер"),
                // First-day tasks: one numeric answer each, no proofs, so the server can check everything.
                items: [["01", "02", "03", "04", "05"], ["06", "08", "09", "11", "12"], ["13", "14", "16", "17", "18"], ["19", "21"]].map((numbers) => ({
                    taskTypeIds: ["2023", "2024", "2025"].flatMap((year) => numbers.map((n) => `tsoomo-${year}-d1-${n}`)),
                    count: 1,
                })),
            }],
        },
    },
];

export const getDuelFormat = (id: string) => duelFormats.find((f) => f.id === id);

/** A player's result as everyone may see it. */
export interface DuelPlayerView {
    name: string;
    started: boolean;
    finished: boolean;
    /** Shown once both have finished, or the other player can no longer finish. */
    correct?: number;
    ms?: number;
}

/** What GET /api/duels/<id> answers. */
export interface DuelView {
    id: string;
    /** Server time of the answer: the browser's clock may be off, the countdown follows the server's. */
    now: number;
    format: string;
    total: number;
    expired: boolean;
    players: DuelPlayerView[];
    /** The asking player's slot, when their token matches. */
    you?: number;
    /** Given to a player who has started: the tasks are built from it. */
    seed?: number;
    startedAt?: number;
    /** The asking player's own answers and score, once they have finished. */
    answers?: unknown;
}

/** Who won: the slot of the winner, "draw", or null while it is not decided. More correct wins, then less time. */
export const duelWinner = (players: DuelPlayerView[]): number | "draw" | null => {
    if (players.length < 2 || players.some((p) => p.correct === undefined || p.ms === undefined)) return null;
    const [a, b] = players as Required<DuelPlayerView>[];
    if (a.correct !== b.correct) return a.correct > b.correct ? 0 : 1;
    if (a.ms !== b.ms) return a.ms < b.ms ? 0 : 1;
    return "draw";
};
