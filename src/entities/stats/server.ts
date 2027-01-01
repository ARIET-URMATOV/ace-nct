import { createHash } from "node:crypto";
import { eq, sql } from "drizzle-orm";
import { hit, LIMITS } from "@/entities/account/server";
import type { BankDb } from "@/entities/bank/queries";
import { getTaskType } from "@/entities/content";
import { answerStats } from "@/shared/db/schema";

/** One answer as the browser reports it. */
export interface AnswerReport {
    taskTypeId: string;
    correct: boolean;
}

/** The most answers one request may carry: a whole mock exam fits. */
export const MAX_BATCH = 50;

/** A real batch holds one practice session (5 tasks) or a mock exam (4 of a type); more is not a student. */
export const MAX_PER_TYPE = 10;

/** Below this many attempts a percentage says more about chance than about the task. */
export const MIN_ATTEMPTS = 30;

/** The reports in a request body, or null when it is not a list of known task types. */
export const parseReports = (body: unknown): AnswerReport[] | null => {
    if (!Array.isArray(body) || body.length === 0 || body.length > MAX_BATCH) return null;
    const reports: AnswerReport[] = [];
    for (const item of body) {
        if (typeof item !== "object" || item === null) return null;
        const { taskTypeId, correct } = item as Record<string, unknown>;
        if (typeof taskTypeId !== "string" || typeof correct !== "boolean" || !getTaskType(taskTypeId)) return null;
        reports.push({ taskTypeId, correct });
    }
    if (reports.some((r) => reports.filter((x) => x.taskTypeId === r.taskTypeId).length > MAX_PER_TYPE)) return null;
    return reports;
};

/**
 * Adds a batch of answers to the counters, one upsert per task type.
 * The limits count answers, not requests, so one IP cannot pile thousands of made-up answers onto
 * a task and skew its share. The IP is kept only as a hash inside the limiter's short-lived counters.
 */
export const recordAnswers = async (db: BankDb, reports: AnswerReport[], ip = "unknown", now = new Date()) => {
    const ipHash = createHash("sha256").update(ip).digest("hex");
    const limited = await hit(db, `answers:${ipHash}`, LIMITS.answers, now, reports.length);
    if (limited.blocked) return { error: "locked", until: limited.until } as const;

    const totals = new Map<string, { attempts: number; correct: number }>();
    for (const r of reports) {
        const t = totals.get(r.taskTypeId) ?? { attempts: 0, correct: 0 };
        t.attempts += 1;
        if (r.correct) t.correct += 1;
        totals.set(r.taskTypeId, t);
    }
    for (const [taskTypeId, t] of totals) {
        // Over the per-type limit the answers for this type are dropped; the rest of the batch still counts.
        const perType = await hit(db, `answers-type:${taskTypeId}|${ipHash}`, LIMITS.answersPerType, now, t.attempts);
        if (perType.blocked) continue;
        await db.insert(answerStats).values({ taskTypeId, ...t, updatedAt: now })
            .onConflictDoUpdate({
                target: answerStats.taskTypeId,
                set: {
                    attempts: sql`${answerStats.attempts} + ${t.attempts}`,
                    correct: sql`${answerStats.correct} + ${t.correct}`,
                    updatedAt: now,
                },
            });
    }
    return { ok: true } as const;
};

/** How a task type is solved; zeros when nobody has answered it yet. */
export const getTaskStats = async (db: BankDb, taskTypeId: string) => {
    const [row] = await db.select({ attempts: answerStats.attempts, correct: answerStats.correct })
        .from(answerStats).where(eq(answerStats.taskTypeId, taskTypeId));
    return row ?? { attempts: 0, correct: 0 };
};
