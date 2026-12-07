import { index, integer, jsonb, pgTable, text, timestamp } from "drizzle-orm/pg-core";

/**
 * The task bank in Postgres (Neon in production).
 *
 * source_tasks — tasks of the ФИПИ open bank, kept as an internal reference: which real
 *   exam tasks each task type is modelled on. Never shown to students as is.
 * task_types — one row per task type of a rank, as defined in the code.
 * tasks — the bank task and generated variants of each type. A variant is stored only
 *   after an independent solver (scripts/verify) got the same answer as the generator.
 */

export const sourceTasks = pgTable("source_tasks", {
    /** "fipi-oge-40B442". */
    id: text("id").primaryKey(),
    /** "oge" | "ege". */
    exam: text("exam").notNull(),
    /** The number of the task in the exam paper, e.g. 21 for ОГЭ task 21. */
    examNumber: integer("exam_number"),
    /** The bank's own task number ("40B442"). */
    bankNumber: text("bank_number").notNull(),
    /** Codifier topics ("КЭС"). */
    topics: jsonb("topics").$type<string[]>().notNull(),
    /** Statement with formulas as LaTeX between $…$. */
    text: text("text").notNull(),
    /** Image URLs on the bank's site. */
    images: jsonb("images").$type<string[]>().notNull(),
    /** The task type it is modelled into, when one exists. */
    taskTypeId: text("task_type_id").references(() => taskTypes.id),
    fetchedAt: timestamp("fetched_at", { withTimezone: true }).notNull(),
}, (t) => [index("source_tasks_task_type").on(t.taskTypeId)]);

export const taskTypes = pgTable("task_types", {
    /** "oge21-river". */
    id: text("id").primaryKey(),
    subjectId: text("subject_id").notNull(),
    /** "shodan" | "nidan" | "sandan". */
    gradeId: text("grade_id").notNull(),
    category: text("category").notNull(),
    /** { ru, ky }. */
    title: jsonb("title").$type<{ ru: string; ky?: string }>().notNull(),
    /** "oge" | "ege" | "ort" | "olympiad". */
    exam: text("exam"),
    examNumber: integer("exam_number"),
    /** Order on the rank page. */
    position: integer("position").notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull(),
}, (t) => [index("task_types_grade").on(t.gradeId)]);

export const tasks = pgTable("tasks", {
    /** "bank:<type>" or "gen:<type>:<seed>", the same ids the site uses. */
    id: text("id").primaryKey(),
    taskTypeId: text("task_type_id").notNull().references(() => taskTypes.id, { onDelete: "cascade" }),
    /** "bank" | "variant". */
    origin: text("origin").notNull(),
    seed: integer("seed"),
    /** The question exactly as the site renders it. */
    question: jsonb("question").notNull(),
    /** The statement as data, which the independent solver re-solved. */
    problem: jsonb("problem"),
    /** Which solver confirmed the answer, e.g. "sympy 1.14". */
    verifiedBy: text("verified_by").notNull(),
    verifiedAt: timestamp("verified_at", { withTimezone: true }).notNull(),
}, (t) => [index("tasks_task_type").on(t.taskTypeId)]);
