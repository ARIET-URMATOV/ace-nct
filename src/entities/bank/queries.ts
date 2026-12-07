import { and, asc, count, eq } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import * as schema from "@/shared/db/schema";

/**
 * Reading the task bank from Postgres. Every function takes the database, so the same code
 * runs against Neon in production and against an in-memory PGlite in tests.
 */

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type BankDb = PgDatabase<PgQueryResultHKT, typeof schema, any>;

const { taskTypes, tasks, sourceTasks } = schema;

export interface TaskTypeFilter {
    gradeId?: string;
    exam?: string;
}

/** Task types with the number of stored variants and of ФИПИ tasks behind each. */
export const listTaskTypes = async (db: BankDb, filter: TaskTypeFilter = {}) => {
    const where = and(
        filter.gradeId ? eq(taskTypes.gradeId, filter.gradeId) : undefined,
        filter.exam ? eq(taskTypes.exam, filter.exam) : undefined,
    );
    const types = await db.select().from(taskTypes).where(where).orderBy(asc(taskTypes.position));
    const variantCounts = await db.select({ id: tasks.taskTypeId, n: count() }).from(tasks).groupBy(tasks.taskTypeId);
    const sourceCounts = await db.select({ id: sourceTasks.taskTypeId, n: count() }).from(sourceTasks).groupBy(sourceTasks.taskTypeId);
    const variants = new Map(variantCounts.map((r) => [r.id, r.n]));
    const sources = new Map(sourceCounts.map((r) => [r.id, r.n]));
    return types.map((t) => ({
        id: t.id,
        gradeId: t.gradeId,
        category: t.category,
        title: t.title,
        exam: t.exam,
        examNumber: t.examNumber,
        tasks: variants.get(t.id) ?? 0,
        sources: sources.get(t.id) ?? 0,
    }));
};

export const getTaskType = async (db: BankDb, id: string) => {
    const [type] = await db.select().from(taskTypes).where(eq(taskTypes.id, id));
    return type;
};

/** Stored tasks of a type: the bank task first, then verified variants by seed. */
export const listTasks = async (db: BankDb, taskTypeId: string, limit = 20, offset = 0) =>
    db.select({ id: tasks.id, origin: tasks.origin, question: tasks.question, verifiedBy: tasks.verifiedBy })
        .from(tasks)
        .where(eq(tasks.taskTypeId, taskTypeId))
        .orderBy(asc(tasks.origin), asc(tasks.seed))
        .limit(Math.min(Math.max(limit, 1), 100))
        .offset(Math.max(offset, 0));

export const getTask = async (db: BankDb, id: string) => {
    const [task] = await db.select({ id: tasks.id, taskTypeId: tasks.taskTypeId, origin: tasks.origin, question: tasks.question, verifiedBy: tasks.verifiedBy, verifiedAt: tasks.verifiedAt })
        .from(tasks).where(eq(tasks.id, id));
    return task;
};

/** Bank totals for a health check. */
export const bankStats = async (db: BankDb) => {
    const [[types], [stored], [sources]] = await Promise.all([
        db.select({ n: count() }).from(taskTypes),
        db.select({ n: count() }).from(tasks),
        db.select({ n: count() }).from(sourceTasks),
    ]);
    return { taskTypes: types.n, tasks: stored.n, sourceTasks: sources.n };
};
