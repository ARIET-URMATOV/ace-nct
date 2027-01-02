/**
 * A progress card: a link and a picture a student can send to friends.
 *
 * Progress lives in the browser, so the numbers travel in the link itself. Nothing is stored and
 * nothing identifies the student except the name they type; a made-up card fools no one but its author.
 */

/** Subjects a card can be about; the first is the default for links made before cards had a subject. */
export const cardSubjects = ["math", "russian"] as const;
export type CardSubject = (typeof cardSubjects)[number];

export interface ProgressCard {
    subject: CardSubject;
    /** What the student wants to be called on the card; may be empty. */
    name: string;
    /** Current streak, days. */
    streak: number;
    /** Best streak, days. */
    best: number;
    /** Distinct tasks solved. */
    solved: number;
    /** Topics mastered, out of `topics`. */
    mastered: number;
    topics: number;
    locale: "ru" | "ky";
}

export const MAX_NAME = 30;
const MAX_COUNT = 100_000;

const count = (value: string | null | undefined) => {
    const n = Number(value);
    return Number.isInteger(n) && n >= 0 ? Math.min(n, MAX_COUNT) : 0;
};

/** Control characters and surrounding spaces removed, at most MAX_NAME characters. */
export const cleanName = (name: string) =>
    Array.from(name.replace(/[\u0000-\u001f\u007f-\u009f​-‏‪-‮⁦-⁩]/g, "").trim()).slice(0, MAX_NAME).join("");

/** The card a link describes. Any value out of range is clamped rather than rejected. */
export const parseCard = (params: URLSearchParams): ProgressCard => {
    const topics = count(params.get("of"));
    const streak = count(params.get("s"));
    const subject = cardSubjects.find((id) => id === params.get("sj")) ?? cardSubjects[0];
    return {
        subject,
        name: cleanName(params.get("n") ?? ""),
        streak,
        best: Math.max(streak, count(params.get("b"))),
        solved: count(params.get("t")),
        mastered: Math.min(count(params.get("m")), topics),
        topics,
        locale: params.get("l") === "ky" ? "ky" : "ru",
    };
};

/** The query string of a card, the inverse of parseCard. */
export const cardQuery = (card: ProgressCard) => {
    const params = new URLSearchParams();
    params.set("sj", card.subject);
    if (card.name) params.set("n", card.name);
    params.set("s", String(card.streak));
    params.set("b", String(card.best));
    params.set("t", String(card.solved));
    params.set("m", String(card.mastered));
    params.set("of", String(card.topics));
    params.set("l", card.locale);
    return params.toString();
};
