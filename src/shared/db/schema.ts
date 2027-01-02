import { primaryKey, index, integer, jsonb, pgTable, text, timestamp } from "drizzle-orm/pg-core";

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

/*
 * Accounts. Passwords are stored only as scrypt hashes; a session cookie holds a random
 * token, and the database keeps only its SHA-256, so a leaked table cannot be replayed.
 */

export const users = pgTable("users", {
    id: text("id").primaryKey(),
    /** Lower-cased. */
    email: text("email").notNull().unique(),
    name: text("name").notNull(),
    /** "scrypt$N$r$p$salt$hash", base64 parts. */
    passwordHash: text("password_hash").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
});

export const sessions = pgTable("sessions", {
    /** SHA-256 of the cookie token, hex. */
    id: text("id").primaryKey(),
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
}, (t) => [index("sessions_user").on(t.userId)]);

/**
 * Rate limits: a counter per key ("login:<email>|<ip>", "login-ip:<ip>", "signup:<ip>") in a fixed
 * window. Counted atomically in the database, so parallel requests cannot slip past the limit.
 */
export const rateLimits = pgTable("rate_limits", {
    key: text("key").primaryKey(),
    hits: integer("hits").notNull(),
    windowStart: timestamp("window_start", { withTimezone: true }).notNull(),
});

/**
 * IPs a student has signed in from successfully (SHA-256 of the IP). The account-wide limit does
 * not apply to them, so a stranger guessing from elsewhere cannot lock the student out at home.
 */
export const knownIps = pgTable("known_ips", {
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    ipHash: text("ip_hash").notNull(),
    lastSeen: timestamp("last_seen", { withTimezone: true }).notNull(),
}, (t) => [primaryKey({ columns: [t.userId, t.ipHash] })]);

/** A student's progress: the same structure the site keeps in the browser. */
export const progress = pgTable("progress", {
    userId: text("user_id").primaryKey().references(() => users.id, { onDelete: "cascade" }),
    data: jsonb("data").notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull(),
});

/**
 * How often each task type is solved: first unaided tries only, counted across all variants.
 * No user ids or IPs: just two counters per type.
 */
export const answerStats = pgTable("answer_stats", {
    taskTypeId: text("task_type_id").primaryKey(),
    attempts: integer("attempts").notNull(),
    correct: integer("correct").notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull(),
});

/**
 * Duels: two students solve the same generated tasks, and the server checks both. No accounts:
 * each player holds a random token in the browser; only its SHA-256 is stored. A duel expires after a week.
 */
export const duels = pgTable("duels", {
    /** Short random id, the link is /duel/<id>. */
    id: text("id").primaryKey(),
    /** A duel format, see src/features/duel/model.ts. */
    format: text("format").notNull(),
    /** Fixes the tasks; told to a player only when they start. */
    seed: integer("seed").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
});

export const duelPlayers = pgTable("duel_players", {
    duelId: text("duel_id").notNull().references(() => duels.id, { onDelete: "cascade" }),
    /** 0 — who created the duel, 1 — who accepted it. */
    slot: integer("slot").notNull(),
    name: text("name").notNull(),
    tokenHash: text("token_hash").notNull(),
    /** Server time of the start: the clock is the server's, not the browser's. */
    startedAt: timestamp("started_at", { withTimezone: true }),
    finishedAt: timestamp("finished_at", { withTimezone: true }),
    answers: jsonb("answers"),
    correct: integer("correct"),
    /** Time spent, capped at the format's limit. */
    ms: integer("ms"),
}, (t) => [primaryKey({ columns: [t.duelId, t.slot] })]);

/**
 * Weekly league. Only students who joined it take part: their account name is shown to others.
 * Points are recomputed from the saved progress whenever it is synced (src/entities/league).
 */
export const leagueMembers = pgTable("league_members", {
    userId: text("user_id").primaryKey().references(() => users.id, { onDelete: "cascade" }),
    joinedAt: timestamp("joined_at", { withTimezone: true }).notNull(),
});

export const leaguePoints = pgTable("league_points", {
    /** The Monday the week starts on, "2027-01-04". */
    week: text("week").notNull(),
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    points: integer("points").notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull(),
}, (t) => [primaryKey({ columns: [t.week, t.userId] }), index("league_points_week").on(t.week, t.points)]);

/**
 * Telegram reminders. A student links their chat by opening the bot with a one-time code from the site;
 * only the code's SHA-256 is stored, and it lasts 15 minutes. /stop in the bot unlinks.
 */
export const telegramLinks = pgTable("telegram_links", {
    userId: text("user_id").primaryKey().references(() => users.id, { onDelete: "cascade" }),
    chatId: text("chat_id").notNull().unique(),
    /** The language of the reminders: the site's language when the student linked. */
    locale: text("locale").notNull(),
    linkedAt: timestamp("linked_at", { withTimezone: true }).notNull(),
    /** The Bishkek day of the last reminder, so a retried cron run does not send twice. */
    lastRemindedDay: integer("last_reminded_day"),
});

export const telegramCodes = pgTable("telegram_codes", {
    codeHash: text("code_hash").primaryKey(),
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    locale: text("locale").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
});
