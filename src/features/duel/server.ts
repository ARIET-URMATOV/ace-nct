import { createHash, randomBytes, randomInt } from "node:crypto";
import { and, eq, isNull, lt } from "drizzle-orm";
import { hit, LIMITS } from "@/entities/account/server";
import type { BankDb } from "@/entities/bank/queries";
import type { Submission } from "@/entities/content/lib/check";
import { cleanName } from "@/features/share/card";
import { buildExam, isRight, type ExamAnswers } from "@/features/exam/model";
import { duelPlayers, duels } from "@/shared/db/schema";
import { getDuelFormat, type DuelView } from "./model";

export const DUEL_DAYS = 7;
/** Slack for the network between the browser's last answer and the server. */
const GRACE_MS = 15_000;
const ID_ALPHABET = "abcdefghijkmnpqrstuvwxyz23456789";

const sha256 = (value: string) => createHash("sha256").update(value).digest("hex");
const newId = () => Array.from({ length: 10 }, () => ID_ALPHABET[randomInt(ID_ALPHABET.length)]).join("");
const newToken = () => randomBytes(24).toString("base64url");

export type DuelError = "bad-request" | "not-found" | "full" | "expired" | "forbidden" | "locked";

/** A player's name: cleaned, 1–30 characters. */
const playerName = (name: unknown) => {
    const clean = typeof name === "string" ? cleanName(name) : "";
    return clean.length > 0 ? clean : null;
};

const limited = async (db: BankDb, ip: string, now: Date) =>
    (await hit(db, `duel:${sha256(ip)}`, LIMITS.duels, now)).blocked;

/** Creates a duel; the creator takes slot 0. */
export const createDuel = async (db: BankDb, input: { format?: unknown; name?: unknown }, ip = "unknown", now = new Date()) => {
    const format = typeof input.format === "string" ? getDuelFormat(input.format) : undefined;
    const name = playerName(input.name);
    if (!format || !name) return { error: "bad-request" } as const;
    if (await limited(db, ip, now)) return { error: "locked" } as const;
    if (randomInt(20) === 0) await pruneDuels(db, now);
    const id = newId();
    const token = newToken();
    await db.insert(duels).values({ id, format: format.id, seed: randomInt(1, 2 ** 31 - 1), createdAt: now, expiresAt: new Date(now.getTime() + DUEL_DAYS * 86_400_000) });
    await db.insert(duelPlayers).values({ duelId: id, slot: 0, name, tokenHash: sha256(token) });
    return { id, token, slot: 0 } as const;
};

const findDuel = async (db: BankDb, id: string) => {
    const [duel] = await db.select().from(duels).where(eq(duels.id, id));
    if (!duel) return null;
    const players = await db.select().from(duelPlayers).where(eq(duelPlayers.duelId, id)).orderBy(duelPlayers.slot);
    return { duel, players };
};

const slotFor = (players: { slot: number; tokenHash: string }[], token: unknown) =>
    typeof token === "string" && token.length > 0 ? players.find((p) => p.tokenHash === sha256(token))?.slot : undefined;

/** Accepts a duel: the second player takes slot 1. Two people racing for it cannot both get in. */
export const joinDuel = async (db: BankDb, id: string, input: { name?: unknown }, ip = "unknown", now = new Date()) => {
    const name = playerName(input.name);
    if (!name) return { error: "bad-request" } as const;
    const found = await findDuel(db, id);
    if (!found) return { error: "not-found" } as const;
    if (found.duel.expiresAt <= now) return { error: "expired" } as const;
    if (found.players.length >= 2) return { error: "full" } as const;
    if (await limited(db, ip, now)) return { error: "locked" } as const;
    const token = newToken();
    const inserted = await db.insert(duelPlayers).values({ duelId: id, slot: 1, name, tokenHash: sha256(token) })
        .onConflictDoNothing().returning({ slot: duelPlayers.slot });
    if (inserted.length === 0) return { error: "full" } as const;
    return { id, token, slot: 1 } as const;
};

/** Starts the player's clock (once; a second call keeps the first time) and tells them the seed. */
export const startDuel = async (db: BankDb, id: string, token: unknown, now = new Date()) => {
    const found = await findDuel(db, id);
    if (!found) return { error: "not-found" } as const;
    const slot = slotFor(found.players, token);
    if (slot === undefined) return { error: "forbidden" } as const;
    if (found.duel.expiresAt <= now) return { error: "expired" } as const;
    await db.update(duelPlayers).set({ startedAt: now })
        .where(and(eq(duelPlayers.duelId, id), eq(duelPlayers.slot, slot), isNull(duelPlayers.startedAt)));
    const [player] = await db.select({ startedAt: duelPlayers.startedAt }).from(duelPlayers)
        .where(and(eq(duelPlayers.duelId, id), eq(duelPlayers.slot, slot)));
    return { seed: found.duel.seed, startedAt: player.startedAt!.getTime(), now: now.getTime() } as const;
};

const isSubmission = (value: unknown): value is Submission => {
    if (typeof value !== "object" || value === null) return false;
    const s = value as Record<string, unknown>;
    switch (s.kind) {
        case "choice": return typeof s.optionId === "string" && s.optionId.length <= 20;
        case "fields": return Array.isArray(s.inputs) && s.inputs.length <= 10 && s.inputs.every((v) => typeof v === "string" && v.length <= 100);
        case "set": return typeof s.input === "string" && s.input.length <= 200;
        default: return false;
    }
};

/**
 * Finishes the player's sitting: the server rebuilds the tasks from the seed and checks every answer.
 * Time counts from the server's start. The browser sends the answers itself when time is up; answers
 * arriving later than that (plus a little slack for the network) score nothing, or anyone could start,
 * look the answers up at leisure and send them an hour later.
 */
export const finishDuel = async (db: BankDb, id: string, token: unknown, sent: unknown, now = new Date()) => {
    const found = await findDuel(db, id);
    if (!found) return { error: "not-found" } as const;
    const slot = slotFor(found.players, token);
    if (slot === undefined) return { error: "forbidden" } as const;
    const player = found.players[slot];
    if (!player.startedAt) return { error: "bad-request" } as const;
    const format = getDuelFormat(found.duel.format)!;
    const questions = buildExam(format.spec, found.duel.seed);
    if (typeof sent !== "object" || sent === null || Array.isArray(sent)) return { error: "bad-request" } as const;
    const ids = new Set(questions.map((q) => q.question.id));
    const answers: ExamAnswers = {};
    for (const [questionId, submission] of Object.entries(sent)) {
        if (!ids.has(questionId) || !isSubmission(submission)) return { error: "bad-request" } as const;
        answers[questionId] = submission;
    }
    const limit = format.spec.minutes * 60_000;
    const spent = now.getTime() - player.startedAt.getTime();
    const late = spent > limit + GRACE_MS;
    const correct = late ? 0 : questions.filter((q) => isRight(q, answers)).length;
    const updated = await db.update(duelPlayers)
        .set({ finishedAt: now, answers, correct, ms: Math.min(spent, limit) })
        .where(and(eq(duelPlayers.duelId, id), eq(duelPlayers.slot, slot), isNull(duelPlayers.finishedAt)))
        .returning({ slot: duelPlayers.slot });
    // Finishing twice keeps the first result.
    if (updated.length === 0) return { error: "bad-request" } as const;
    return { correct, total: questions.length, late } as const;
};

/**
 * The duel as a player or a visitor sees it. Scores are hidden until both players have a result,
 * or the other one cannot get one any more (never joined or started before the duel expired, or ran out of time).
 */
export const getDuel = async (db: BankDb, id: string, token: unknown, now = new Date()): Promise<DuelView | null> => {
    const found = await findDuel(db, id);
    if (!found) return null;
    const format = getDuelFormat(found.duel.format)!;
    const limit = format.spec.minutes * 60_000 + GRACE_MS;
    const expired = found.duel.expiresAt <= now;
    const you = slotFor(found.players, token);
    const done = (p: (typeof found.players)[number]) =>
        p.finishedAt !== null || (p.startedAt !== null && now.getTime() - p.startedAt.getTime() > limit) || (expired && p.startedAt === null);
    const reveal = expired || (found.players.length === 2 && found.players.every(done));
    const me = you === undefined ? undefined : found.players[you];
    return {
        id,
        now: now.getTime(),
        format: format.id,
        total: buildExam(format.spec, found.duel.seed).length,
        expired,
        players: found.players.map((p) => {
            const view = { name: p.name, started: p.startedAt !== null, finished: p.finishedAt !== null };
            if (p.finishedAt !== null) return reveal || p.slot === you ? { ...view, correct: p.correct!, ms: p.ms! } : view;
            // Revealed without a result: the player ran out of time or never played, which scores nothing.
            return reveal ? { ...view, correct: 0, ms: format.spec.minutes * 60_000 } : view;
        }),
        ...(me?.startedAt ? { you, seed: found.duel.seed, startedAt: me.startedAt.getTime() } : you !== undefined ? { you } : {}),
        ...(me?.finishedAt ? { answers: me.answers } : {}),
    };
};

/** Removes duels that expired more than a week ago; called now and then from duel creation. */
export const pruneDuels = (db: BankDb, now = new Date()) =>
    db.delete(duels).where(lt(duels.expiresAt, new Date(now.getTime() - DUEL_DAYS * 86_400_000)));
