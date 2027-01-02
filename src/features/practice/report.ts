export const SUPPORT_EMAIL = "support@acenct.kg";

/** Hidden until the mailbox is set up and there is an audience: the address, the FAQ answer and the report link. */
export const SUPPORT_EMAIL_SHOWN = false;

export const reportReasons = ["statement", "answer", "explanation", "translation", "other"] as const;
export type ReportReason = (typeof reportReasons)[number];

export interface ProblemReport {
    questionId: string;
    reason: ReportReason;
    reasonName: string;
    comment: string;
    locale: string;
    /** The task text as the student saw it. */
    prompt: string;
    /** What the student answered, if they did. */
    studentAnswer?: string;
    page: string;
}

/**
 * A mailto: link with the report filled in. The question id is enough to reproduce the task:
 * "gen:<type>:<seed>" regenerates the same variant.
 */
export const reportMailto = (r: ProblemReport) => {
    const subject = `Ошибка в задаче ${r.questionId}`;
    const body = [
        `Задача: ${r.questionId}`,
        `Тип ошибки: ${r.reasonName}`,
        `Язык: ${r.locale}`,
        `Страница: ${r.page}`,
        "",
        `Комментарий: ${r.comment.trim() || "—"}`,
        "",
        `Условие: ${r.prompt}`,
        ...(r.studentAnswer ? [`Мой ответ: ${r.studentAnswer}`] : []),
    ].join("\n");
    return `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
};
