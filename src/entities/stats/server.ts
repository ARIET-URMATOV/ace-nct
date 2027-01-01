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
    return reports;
};

/**
 * Adds a batch of answers to the counters, one upsert per task type.
 * Rate-limited per IP; the IP is kept only as a hash inside the limiter's short-lived counter.
 */
export const recordAnswers = async (db: BankDb, reports: AnswerReport[], ip = "unknown", now = new Date()) => {
    const ipHash = createHash("sha256").update(ip).digest("hex");
    const limited = await hit(db, `answers:${ipHash}`, LIMITS.answers, now);
    if (limited.blocked) return { error: "locked", until: limited.until } as const;

    const totals = new Map<string, { attempts: number; correct: number }>();
    for (const r of reports) {
        const t = totals.get(r.taskTypeId) ?? { attempts: 0, correct: 0 };
        t.attempts += 1;
        if (r.correct) t.correct += 1;
        totals.set(r.taskTypeId, t);
    }
    for (const [taskTypeId, t] of totals) {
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
