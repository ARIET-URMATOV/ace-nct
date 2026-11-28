"use client"
import { useId, useState } from "react";
import type { Localized } from "@/entities/content";
import { useLocalize } from "@/shared/hooks/useLocalize";
import { L } from "@/shared/lib/bilingual";
import { reportMailto, reportReasons, SUPPORT_EMAIL, type ReportReason } from "./report";

const reasonNames: Record<ReportReason, Localized> = {
    statement: L("Ошибка в условии", "Шартта ката бар"),
    answer: L("Неверный ответ или проверка", "Жооп же текшерүү туура эмес"),
    explanation: L("Ошибка в разборе или подсказке", "Талдоодо же кеңеште ката бар"),
    translation: L("Ошибка в переводе", "Котормодо ката бар"),
    other: L("Другое", "Башка"),
};

const text = {
    open: L("Сообщить об ошибке в задаче", "Маселедеги ката тууралуу кабарлоо"),
    title: L("Что не так с задачей?", "Маселеде эмне туура эмес?"),
    comment: L("Комментарий (необязательно)", "Комментарий (милдеттүү эмес)"),
    placeholder: L("Например: в ответе должно быть 12, а не 10", "Мисалы: жоопто 10 эмес, 12 болушу керек"),
    send: L("Написать письмо", "Кат жазуу"),
    cancel: L("Отмена", "Жокко чыгаруу"),
    how: L(
        "Откроется почтовая программа с готовым письмом: номер задачи и условие уже указаны.",
        "Даяр каты менен почта программасы ачылат: маселенин номери жана шарты көрсөтүлгөн.",
    ),
    thanks: L("Спасибо! Мы проверим задачу.", "Рахмат! Маселени текшеребиз."),
    fallback: L("Если письмо не открылось, напишите на", "Эгер кат ачылбаса, төмөнкү дарекке жазыңыз:"),
    fallbackId: L("и укажите номер задачи", "жана маселенин номерин көрсөтүңүз"),
};

interface IReportProblemProps {
    questionId: string;
    prompt: Localized;
    studentAnswer?: string;
}

/** A quiet link under a task that opens a short report and sends it by email. */
export const ReportProblem = ({ questionId, prompt, studentAnswer }: IReportProblemProps) => {
    const l = useLocalize();
    const id = useId();
    const [open, setOpen] = useState(false);
    const [reason, setReason] = useState<ReportReason>("statement");
    const [comment, setComment] = useState("");
    const [sent, setSent] = useState(false);

    if (sent) {
        return (
            <p className="text-sm leading-relaxed text-pencil" role="status">
                <span className="font-medium text-pen">{l(text.thanks)}</span>{" "}
                {l(text.fallback)} <a href={`mailto:${SUPPORT_EMAIL}`} className="text-pen underline underline-offset-4">{SUPPORT_EMAIL}</a>{" "}
                {l(text.fallbackId)}: <code className="select-all text-graphite">{questionId}</code>
            </p>
        );
    }

    if (!open) {
        return (
            <button type="button" onClick={() => setOpen(true)} className="text-sm text-pencil underline decoration-rule underline-offset-4 hover:text-graphite hover:decoration-pencil">
                {l(text.open)}
            </button>
        );
    }

    const href = reportMailto({
        questionId,
        reason,
        reasonName: reasonNames[reason].ru,
        comment,
        locale: l.locale,
        prompt: l(prompt),
        studentAnswer,
        page: typeof window === "undefined" ? "" : window.location.href,
    });

    return (
        <form className="space-y-4" onSubmit={(e) => e.preventDefault()}>
            <fieldset>
                <legend className="font-semibold text-graphite">{l(text.title)}</legend>
                <div className="mt-2 grid gap-1.5 sm:grid-cols-2">
                    {reportReasons.map((r) => (
                        <label key={r} className="flex items-center gap-2.5 py-1 cursor-pointer text-graphite">
                            <input
                                type="radio"
                                name={`${id}-reason`}
                                value={r}
                                checked={reason === r}
                                onChange={() => setReason(r)}
                                className="accent-[var(--pen)] w-4 h-4"
                            />
                            {l(reasonNames[r])}
                        </label>
                    ))}
                </div>
            </fieldset>
            <div>
                <label htmlFor={`${id}-comment`} className="block text-sm text-pencil">{l(text.comment)}</label>
                <textarea
                    id={`${id}-comment`}
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    rows={2}
                    placeholder={l(text.placeholder)}
                    className="mt-1.5 w-full px-3 py-2 border border-rule bg-sheet text-graphite placeholder:text-pencil/70 focus:border-graphite focus:outline-none"
                />
            </div>
            <p className="text-sm text-pencil">{l(text.how)}</p>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
                <a href={href} onClick={() => setSent(true)} className="px-5 py-2 rounded-sm border border-graphite text-graphite font-medium hover:bg-paper">
                    {l(text.send)}
                </a>
                <button type="button" onClick={() => setOpen(false)} className="text-pencil hover:text-graphite">{l(text.cancel)}</button>
            </div>
        </form>
    );
};
