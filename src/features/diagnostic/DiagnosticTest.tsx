"use client"
import { useMemo, useState } from "react";
import Link from "next/link";
import { getStaticQuestion, getQuestionsForSkill, getSkill, getSkillDepth, getSkillsForSubject, localize } from "@/entities/content";
import {
    buildDiagnostic,
    getDiagnosticResults,
    getNextDiagnosticQuestion,
    recommendStart,
    type DiagnosticAnswers,
    type DiagnosticResult,
} from "@/entities/progress";
import { saveAttempt } from "@/entities/progress/store/progressStore";
import { plural } from "@/shared/lib/plural";

const resultLabels: Record<DiagnosticResult, string> = {
    known: "Знаете",
    partial: "Частично",
    gap: "Нужно изучить",
    skipped: "Не проверялась",
};

const resultStyles: Record<DiagnosticResult, string> = {
    known: "text-pen",
    partial: "text-gold",
    gap: "text-redpen",
    skipped: "text-pencil",
};

/** Saves one entrance-test answer; `null` means "Не знаю". Returns whether it was correct. */
const saveDiagnosticAnswer = (questionId: string, optionId: string | null) => {
    const question = getStaticQuestion(questionId)!;
    const correct = optionId === question.correctOptionId;
    saveAttempt({
        questionId: question.id,
        skillId: question.skillId,
        correct,
        confident: optionId !== null,
        hintsUsed: 0,
        at: Date.now(),
        source: "diagnostic",
    });
    return correct;
};

const primaryButton = "px-6 py-2.5 rounded-sm bg-pen text-on-pen font-medium text-center hover:opacity-90 disabled:opacity-40";
const secondaryButton = "px-6 py-2.5 rounded-sm border border-graphite text-graphite font-medium text-center hover:bg-paper";

export const DiagnosticTest = ({ subjectId }: { subjectId: string }) => {
    const { skills, plan } = useMemo(() => {
        const skills = getSkillsForSubject(subjectId);
        const plan = buildDiagnostic(
            skills.map((s) => ({ ...s, depth: getSkillDepth(s) })),
            Object.fromEntries(skills.map((s) => [s.id, getQuestionsForSkill(s.id)])),
        );
        return { skills, plan };
    }, [subjectId]);
    const maxQuestions = plan.steps.reduce((n, s) => n + s.questionIds.length, 0);

    const [started, setStarted] = useState(false);
    const [answers, setAnswers] = useState<DiagnosticAnswers>({});
    const [selected, setSelected] = useState<string | null>(null);

    const next = getNextDiagnosticQuestion(plan, skills, answers);
    const asked = Object.keys(answers).length;

    const answer = (optionId: string | null) => {
        if (!next) return;
        const correct = saveDiagnosticAnswer(next.questionId, optionId);
        setAnswers((prev) => ({ ...prev, [next.questionId]: correct }));
        setSelected(null);
    };

    if (!started) {
        return (
            <div className="border border-rule bg-sheet">
                <h2 className="border-b border-rule px-6 py-3 text-sm font-semibold text-graphite">Порядок прохождения</h2>
                <ul className="px-6 py-5 space-y-3 leading-relaxed text-graphite list-disc pl-10">
                    <li>По две задачи на каждую тему курса, от базовых тем к сложным: не более {maxQuestions} задач, около 10 минут.</li>
                    <li>Если базовая тема не усвоена, зависящие от неё темы не проверяются: тест закончится раньше.</li>
                    <li>Подсказок и разборов во время теста нет. Если не знаете ответ, нажмите «Не знаю», а не выбирайте наугад: так результат будет точнее.</li>
                    <li>Ошибки теста не попадают в тетрадь ошибок. По итогам вы получите рекомендованную тему, с которой стоит начать.</li>
                </ul>
                <div className="border-t border-rule px-6 py-4">
                    <button type="button" onClick={() => setStarted(true)} className={primaryButton}>Начать тест</button>
                </div>
            </div>
        );
    }

    if (next) {
        const question = getStaticQuestion(next.questionId)!;
        const skill = getSkill(next.skillId)!;
        const promptId = `diag-${question.id}`;
        return (
            <div>
                <div className="mb-4 h-1 bg-rule" aria-hidden="true">
                    <div className="h-full bg-pen transition-[width] duration-300" style={{ width: `${(asked / maxQuestions) * 100}%` }} />
                </div>
                <div className="border border-rule bg-sheet">
                    <div className="flex items-baseline justify-between gap-4 border-b border-rule px-6 py-3 text-sm">
                        <span className="font-semibold text-graphite">Задача {asked + 1}</span>
                        <span className="text-pencil">{localize(skill.title)}</span>
                    </div>
                    <div className="px-6 py-6">
                        <p id={promptId} className="font-serif text-2xl text-graphite">{localize(question.prompt)}</p>
                        <div className="mt-5 space-y-2" role="radiogroup" aria-labelledby={promptId}>
                            {question.options.map((o) => (
                                <label
                                    key={o.id}
                                    className={`flex items-center gap-3 px-3 py-2.5 border cursor-pointer ${o.id === selected ? "border-graphite" : "border-rule hover:border-pencil"}`}
                                >
                                    <input
                                        type="radio"
                                        name={question.id}
                                        value={o.id}
                                        checked={o.id === selected}
                                        onChange={() => setSelected(o.id)}
                                        className="accent-[var(--pen)] w-4 h-4"
                                    />
                                    <span className="w-5 text-pencil">{o.id})</span>
                                    <span className="text-lg text-graphite">{localize(o.text)}</span>
                                </label>
                            ))}
                        </div>
                    </div>
                    <div className="border-t border-rule px-6 py-4 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                        <button type="button" onClick={() => answer(null)} className={secondaryButton}>Не знаю</button>
                        <button type="button" disabled={!selected} onClick={() => answer(selected)} className={primaryButton}>Ответить</button>
                    </div>
                </div>
            </div>
        );
    }

    const results = getDiagnosticResults(plan, skills, answers);
    const start = recommendStart(plan, skills, results);
    const correct = Object.values(answers).filter(Boolean).length;

    return (
        <div className="space-y-8">
            <div className="border border-rule bg-sheet">
                <h2 className="border-b border-rule px-6 py-3 text-sm font-semibold text-graphite">Результаты</h2>
                <div className="px-6 py-5">
                    <p className="font-serif text-3xl text-graphite">
                        Верно {correct} из {asked} {plural(asked, ["задачи", "задач", "задач"])}
                    </p>
                    {start ? (
                        <p className="mt-3 leading-relaxed text-graphite">
                            Рекомендуем начать с темы <span className="font-semibold">«{localize(getSkill(start)!.title)}»</span>.
                            Темы, отмеченные как известные, можно пропустить или вернуться к ним позже.
                        </p>
                    ) : (
                        <p className="mt-3 leading-relaxed text-graphite">
                            Все темы курса решены верно. Закрепите их: задачи среднего и сложного уровня есть в каждой теме.
                        </p>
                    )}
                </div>
                <div className="border-t border-rule px-6 py-4 flex flex-col sm:flex-row gap-3">
                    {start && <Link href={`/practice/${start}`} className={primaryButton}>Начать с рекомендованной темы</Link>}
                    <Link href={`/subjects/${subjectId}`} className={start ? secondaryButton : primaryButton}>Открыть карту курса</Link>
                </div>
            </div>

            <table className="w-full text-left border-collapse">
                <caption className="caption-bottom pt-3 text-left text-sm text-pencil">
                    <span className="font-semibold text-gold">Таблица 1.</span> Результаты входного теста по темам.
                    «Не проверялась» означает, что тема опирается на тему, которую нужно изучить.
                </caption>
                <thead>
                    <tr className="border-b-2 border-graphite text-sm">
                        <th scope="col" className="py-2 pr-4 font-semibold text-pencil">Тема</th>
                        <th scope="col" className="py-2 font-semibold text-pencil">Результат</th>
                    </tr>
                </thead>
                <tbody>
                    {plan.steps.map((step) => (
                        <tr key={step.skillId} className="border-b border-rule">
                            <th scope="row" className="py-3 pr-4 font-semibold text-graphite">{localize(getSkill(step.skillId)!.title)}</th>
                            <td className={`py-3 ${resultStyles[results[step.skillId]]}`}>{resultLabels[results[step.skillId]]}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
};
