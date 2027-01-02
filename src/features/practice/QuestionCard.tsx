"use client"
import { useState } from "react";
import { useTranslations } from "next-intl";
import { getSkill, isChoice, type Localized, type Question } from "@/entities/content";
import { checkAnswer, type Submission } from "@/entities/content/lib/check";
import { useLocalize } from "@/shared/hooks/useLocalize";
import { MathText } from "@/shared/ui/MathText";
import { DrawingView } from "@/shared/ui/DrawingView";
import { ReportProblem } from "./ReportProblem";
import { SUPPORT_EMAIL_SHOWN } from "./report";

export interface AnswerResult {
    correct: boolean;
    confident: boolean;
    hintsUsed: number;
}

interface IQuestionCardProps {
    question: Question;
    /** Shown in the card header, e.g. "Задача 2 из 5". */
    label: string;
    onAnswer: (result: AnswerResult) => void;
    onNext: () => void;
    isLast: boolean;
}

const primary = "px-5 py-2.5 rounded-sm bg-pen text-on-pen font-medium hover:opacity-90 disabled:opacity-40";
const secondary = "px-5 py-2.5 rounded-sm border border-graphite text-graphite font-medium hover:bg-paper disabled:opacity-40";
const input = "w-full min-w-0 px-3 py-2 border border-rule bg-sheet text-lg text-graphite focus:border-graphite";

/** The task text: prompt, condition, ОРТ comparison columns, a data table and a figure note. */
export const Statement = ({ question, promptId }: { question: Question; promptId: string }) => {
    const t = useTranslations("Task");
    const l = useLocalize();
    return (
        <div className="space-y-4">
            <p id={promptId} className="font-serif text-xl sm:text-2xl leading-snug text-graphite">
                <MathText text={l(question.prompt)} />
            </p>
            {question.condition && (
                <p className="border-l-2 border-gold pl-4 text-graphite"><MathText text={l(question.condition)} /></p>
            )}
            {isChoice(question) && question.columns && (
                <table className="w-full border border-rule text-center">
                    <thead>
                        <tr className="border-b border-rule text-sm text-pencil">
                            <th scope="col" className="w-1/2 py-2 font-semibold">{t("columnA")}</th>
                            <th scope="col" className="w-1/2 py-2 font-semibold border-l border-rule">{t("columnB")}</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr className="text-xl text-graphite">
                            <td className="py-4 px-2"><MathText text={l(question.columns.a)} /></td>
                            <td className="py-4 px-2 border-l border-rule"><MathText text={l(question.columns.b)} /></td>
                        </tr>
                    </tbody>
                </table>
            )}
            {question.table && (
                <table className="border border-rule text-left">
                    <thead>
                        <tr className="border-b border-rule text-sm text-pencil">
                            {question.table.columns.map((c, i) => (
                                <th key={i} scope="col" className="px-4 py-2 font-semibold">{l(c)}</th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {question.table.rows.map((row, i) => (
                            <tr key={i} className="border-b border-rule last:border-0">
                                {row.map((cell, j) => <td key={j} className="px-4 py-1.5 tabular-nums text-graphite">{cell}</td>)}
                            </tr>
                        ))}
                    </tbody>
                </table>
            )}
            {question.drawing && question.drawingIn !== "aside" && <DrawingView drawing={question.drawing} label={t("figure")} />}
            {question.figure && (
                <p className="text-sm text-pencil"><span className="font-semibold">{t("figure")}: </span><MathText text={l(question.figure)} /></p>
            )}
        </div>
    );
};

/** After answering: the four-part explanation for exam tasks, or the solution for course questions. */
export const Explanation = ({ question }: { question: Question }) => {
    const t = useTranslations("Task");
    const l = useLocalize();
    const parts: [string, Localized][] = question.intuition
        ? [
            [t("essence"), question.intuition.essence],
            [t("focus"), question.intuition.focus],
            [t("attention"), question.intuition.attention],
            [t("solution"), question.solution],
        ]
        : [[t("solution"), question.solution]];
    return (
        <dl className="space-y-3">
            {question.drawing && question.drawingIn === "aside" && (
                <div>
                    <dt className="text-sm font-semibold text-graphite">{t("drawing")}</dt>
                    <dd><DrawingView drawing={question.drawing} label={t("drawing")} /></dd>
                </div>
            )}
            {parts.map(([title, text]) => (
                <div key={title}>
                    <dt className="text-sm font-semibold text-graphite">{title}</dt>
                    <dd className="mt-0.5 leading-relaxed text-graphite"><MathText text={l(text)} /></dd>
                </div>
            ))}
        </dl>
    );
};

export const QuestionCard = ({ question, label, onAnswer, onNext, isLast }: IQuestionCardProps) => {
    const t = useTranslations("Task");
    const l = useLocalize();
    const [selected, setSelected] = useState<string | null>(null);
    const [fieldInputs, setFieldInputs] = useState<string[]>(() => (question.kind === "fields" ? question.fields.map(() => "") : []));
    const [setInput, setSetInput] = useState("");
    const [proofRevealed, setProofRevealed] = useState(false);
    const [hintsShown, setHintsShown] = useState(0);
    /** The drawing of an ОГЭ/ЕГЭ part 2 task, opened before answering; it counts as a hint. */
    const [drawingShown, setDrawingShown] = useState(false);
    const [unreadable, setUnreadable] = useState(false);
    const [result, setResult] = useState<(AnswerResult & { explanation?: Localized }) | null>(null);

    const answered = result !== null;
    const skill = getSkill(question.skillId);
    const promptId = `prompt-${question.id}`;
    const hintTitles = question.intuition ? [t("essence"), t("focus"), t("attention")] : [];

    const submission = (): Submission | null => {
        switch (question.kind) {
            case "fields": return { kind: "fields", inputs: fieldInputs };
            case "set": return { kind: "set", input: setInput };
            case "proof": return null;
            default: return selected ? { kind: "choice", optionId: selected } : null;
        }
    };

    const ready = question.kind === "fields" ? fieldInputs.every((v) => v.trim() !== "")
        : question.kind === "set" ? true
            : question.kind === "proof" ? false
                : selected !== null;

    const finish = (correct: boolean, confident: boolean, explanation?: Localized) => {
        const r = { correct, confident, hintsUsed: hintsShown + (drawingShown ? 1 : 0) };
        setResult({ ...r, explanation });
        onAnswer(r);
    };

    const answer = (confident: boolean) => {
        const s = submission();
        if (!s) return;
        const check = checkAnswer(question, s);
        if (check.status === "unreadable") {
            setUnreadable(true);
            return;
        }
        setUnreadable(false);
        finish(check.status === "correct", confident, check.status === "wrong" ? check.explanation : undefined);
    };

    const optionStyle = (id: string) => {
        if (!isChoice(question)) return "";
        if (answered && id === question.correctOptionId) return "border-pen bg-pen-soft";
        if (answered && id === selected) return "border-redpen bg-redpen-soft";
        if (id === selected) return "border-graphite";
        return answered ? "border-rule" : "border-rule hover:border-pencil";
    };

    /** The student's answer as text, for an error report. */
    const studentAnswer = (() => {
        if (!answered) return undefined;
        if (isChoice(question)) return selected ? l(question.options.find((o) => o.id === selected)!.text) : undefined;
        if (question.kind === "fields") return fieldInputs.join("; ");
        if (question.kind === "set") return setInput || "—";
        return undefined;
    })();

    const hintButton = hintsShown < question.hints.length && (
        <button type="button" onClick={() => setHintsShown((n) => n + 1)} className="self-start text-pen underline underline-offset-4 sm:mr-auto">
            {hintsShown === 0 ? t("showHint") : t("nextHint")}
        </button>
    );

    const drawingButton = question.drawing && question.drawingIn === "aside" && !drawingShown && !answered && (
        <button type="button" onClick={() => setDrawingShown(true)} className="self-start text-pen underline underline-offset-4">
            {t("showDrawing")}
        </button>
    );

    return (
        <div className="border border-rule bg-sheet">
            <div className="flex items-baseline justify-between gap-4 border-b border-rule px-5 sm:px-6 py-3 text-sm">
                <span className="font-semibold text-graphite">{label}</span>
                {skill && <span className="text-pencil">{l(skill.title)}</span>}
            </div>

            <div className="px-5 sm:px-6 py-6 space-y-5">
                <Statement question={question} promptId={promptId} />

                {isChoice(question) && (
                    <div className="space-y-2" role="radiogroup" aria-labelledby={promptId}>
                        {question.options.map((o) => (
                            <label key={o.id} className={`flex items-center gap-3 px-3 py-2.5 border cursor-pointer has-[:disabled]:cursor-default ${optionStyle(o.id)}`}>
                                <input
                                    type="radio"
                                    name={question.id}
                                    value={o.id}
                                    checked={o.id === selected}
                                    disabled={answered}
                                    onChange={() => setSelected(o.id)}
                                    className="accent-[var(--pen)] w-4 h-4 shrink-0"
                                />
                                <span className="w-5 shrink-0 text-pencil">{o.id})</span>
                                <span className={answered && o.id === selected && !result.correct ? "line-through decoration-redpen text-pencil" : "text-graphite"}>
                                    <MathText text={l(o.text)} />
                                </span>
                            </label>
                        ))}
                    </div>
                )}

                {question.kind === "fields" && question.answerFormat && (
                    <p className="text-sm text-pencil"><MathText text={l(question.answerFormat)} /></p>
                )}

                {question.kind === "fields" && (
                    <div className="grid gap-3 sm:grid-cols-2">
                        {question.fields.map((f, i) => (
                            <label key={i} className="flex items-center gap-3">
                                <span className="shrink-0 text-graphite">{f.label ? <MathText text={l(f.label)} /> : t("answer")}</span>
                                <input
                                    value={fieldInputs[i]}
                                    disabled={answered}
                                    autoComplete="off"
                                    onChange={(e) => setFieldInputs((prev) => prev.map((v, j) => (j === i ? e.target.value : v)))}
                                    className={input}
                                />
                                {f.suffix && <span className="shrink-0 text-pencil">{l(f.suffix)}</span>}
                            </label>
                        ))}
                    </div>
                )}

                {question.kind === "set" && (
                    <label className="block">
                        <span className="block text-sm text-pencil mb-1.5">{l(question.answerFormat)}</span>
                        <input
                            value={setInput}
                            disabled={answered}
                            autoComplete="off"
                            placeholder={t("setPlaceholder")}
                            onChange={(e) => setSetInput(e.target.value)}
                            className={input}
                        />
                    </label>
                )}

                {question.kind === "proof" && !answered && <p className="text-pencil">{t("proofPrompt")}</p>}

                {unreadable && <p className="text-sm text-redpen" role="alert">{t("unreadable")}</p>}

                {drawingShown && !answered && question.drawing && <DrawingView drawing={question.drawing} label={t("drawing")} />}

                {hintsShown > 0 && (
                    <ol className="space-y-2 leading-relaxed">
                        {question.hints.slice(0, hintsShown).map((h, i) => (
                            <li key={i}>
                                <span className="text-pencil">{hintTitles[i] ?? t("hint", { n: i + 1 })}: </span>
                                <span className="marker text-graphite"><MathText text={l(h)} /></span>
                            </li>
                        ))}
                    </ol>
                )}
            </div>

            <div className="border-t border-rule px-5 sm:px-6 py-5">
                {question.kind === "proof" && !answered ? (
                    proofRevealed ? (
                        <div className="space-y-5">
                            <Explanation question={question} />
                            <p className="text-pencil">{t("selfCheck")}</p>
                            <div className="grid grid-cols-2 gap-3 sm:flex">
                                <button type="button" onClick={() => finish(false, false)} className={secondary}>{t("solvedWrong")}</button>
                                <button type="button" onClick={() => finish(true, true)} className={primary}>{t("solvedRight")}</button>
                            </div>
                        </div>
                    ) : (
                        <div className="flex flex-col-reverse gap-4 sm:flex-row sm:items-center">
                            {hintButton}
                            {drawingButton}
                            <button type="button" onClick={() => setProofRevealed(true)} className={`${primary} sm:ml-auto`}>{t("showSolution")}</button>
                        </div>
                    )
                ) : !answered ? (
                    <div className="flex flex-col-reverse gap-4 sm:flex-row sm:items-center">
                        {hintButton}
                        {drawingButton}
                        <div className="grid grid-cols-2 gap-3 sm:ml-auto sm:flex">
                            <button type="button" disabled={!ready} onClick={() => answer(false)} className={secondary}>{t("notSure")}</button>
                            <button type="button" disabled={!ready} onClick={() => answer(true)} className={primary}>{t("sure")}</button>
                        </div>
                    </div>
                ) : (
                    <div className="space-y-5" aria-live="polite">
                        <p className={`font-semibold ${result.correct ? "text-pen" : "text-redpen"}`}>
                            {result.correct ? t("correct") : t("wrong")}{" "}
                            <span className="font-normal text-pencil">
                                {result.correct
                                    ? result.confident && result.hintsUsed === 0 ? t("counted") : t("again")
                                    : t("toNotebook")}
                            </span>
                        </p>

                        {result.explanation && (
                            <p className="border-l-2 border-redpen pl-4 leading-relaxed text-graphite">
                                <MathText text={l(result.explanation)} />
                            </p>
                        )}

                        {question.kind !== "proof" && <Explanation question={question} />}

                        {!result.correct && skill && (
                            <details className="text-graphite">
                                <summary className="cursor-pointer text-pen font-medium">{t("theory", { title: l(skill.title) })}</summary>
                                <p className="mt-2 whitespace-pre-line leading-relaxed">{l(skill.theory)}</p>
                            </details>
                        )}

                        <button type="button" onClick={onNext} className={`w-full sm:w-auto ${primary}`}>
                            {isLast ? t("finish") : t("next")}
                        </button>
                    </div>
                )}
            </div>

            {SUPPORT_EMAIL_SHOWN && (
                <div className="border-t border-rule px-5 sm:px-6 py-3">
                    <ReportProblem questionId={question.id} prompt={question.prompt} studentAnswer={studentAnswer} />
                </div>
            )}
        </div>
    );
};
