"use client"
import { useMemo, useState } from "react";
import Link from "next/link";
import { getStaticQuestion, getQuestionsForSkill, getSkill, getSkillDepth, getSkillsForSubject, type Localized } from "@/entities/content";
import {
    buildDiagnostic,
    getDiagnosticResults,
    getNextDiagnosticQuestion,
    recommendStart,
    type DiagnosticAnswers,
    type DiagnosticResult,
} from "@/entities/progress";
import { saveAttempt } from "@/entities/progress/store/progressStore";
import { useLocalize } from "@/shared/hooks/useLocalize";
import { L } from "@/shared/lib/bilingual";
import { plural } from "@/shared/lib/plural";

const resultLabels: Record<DiagnosticResult, Localized> = {
    known: L("Знаете", "Билесиз"),
    partial: L("Частично", "Жарым-жартылай"),
    gap: L("Нужно изучить", "Үйрөнүү керек"),
    skipped: L("Не проверялась", "Текшерилген жок"),
};

const text = {
    order: L("Порядок прохождения", "Тапшыруу тартиби"),
    rule2: L("Если базовая тема не усвоена, зависящие от неё темы не проверяются: тест закончится раньше.", "Эгер базалык тема өздөштүрүлбөсө, ага көз каранды темалар текшерилбейт: тест эртерээк бүтөт."),
    rule3: L("Подсказок и разборов во время теста нет. Если не знаете ответ, нажмите «Не знаю», а не выбирайте наугад: так результат будет точнее.", "Тест учурунда кеңештер жана талдоолор жок. Жоопту билбесеңиз, болжолдоп тандабай, «Билбейм» баскычын басыңыз: ошондо натыйжа тагыраак болот."),
    rule4: L("Ошибки теста не попадают в тетрадь ошибок. По итогам вы получите рекомендованную тему, с которой стоит начать.", "Тесттин каталары каталар дептерине түшпөйт. Жыйынтыгында баштоо сунушталган теманы аласыз."),
    start: L("Начать тест", "Тестти баштоо"),
    dontKnow: L("Не знаю", "Билбейм"),
    submit: L("Ответить", "Жооп берүү"),
    results: L("Результаты", "Натыйжалар"),
    skipKnown: L("Темы, отмеченные как известные, можно пропустить или вернуться к ним позже.", "Белгилүү деп белгиленген темаларды өткөрүп жиберсеңиз же кийинчерээк кайтып келсеңиз болот."),
    allKnown: L("Все темы курса решены верно. Закрепите их: задачи среднего и сложного уровня есть в каждой теме.", "Курстун бардык темалары туура чыгарылды. Аларды бекемдеңиз: ар бир темада орто жана татаал деңгээлдеги маселелер бар."),
    startRecommended: L("Начать с рекомендованной темы", "Сунушталган темадан баштоо"),
    openMap: L("Открыть карту курса", "Курстун картасын ачуу"),
    table: L("Таблица 1.", "1-таблица."),
    tableCaption: L("Результаты входного теста по темам. «Не проверялась» означает, что тема опирается на тему, которую нужно изучить.", "Кирүү тестинин темалар боюнча натыйжалары. «Текшерилген жок» — тема үйрөнүү керек болгон темага таянат дегенди билдирет."),
    topic: L("Тема", "Тема"),
    result: L("Результат", "Натыйжа"),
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
    const l = useLocalize();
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
                <h2 className="border-b border-rule px-6 py-3 text-sm font-semibold text-graphite">{l(text.order)}</h2>
                <ul className="px-6 py-5 space-y-3 leading-relaxed text-graphite list-disc pl-10">
                    <li>{l(L(`По две задачи на каждую тему курса, от базовых тем к сложным: не более ${maxQuestions} задач, около 10 минут.`, `Курстун ар бир темасына экиден маселе, базалык темалардан татаалга: ${maxQuestions} маселеден ашпайт, болжол менен 10 мүнөт.`))}</li>
                    <li>{l(text.rule2)}</li>
                    <li>{l(text.rule3)}</li>
                    <li>{l(text.rule4)}</li>
                </ul>
                <div className="border-t border-rule px-6 py-4">
                    <button type="button" onClick={() => setStarted(true)} className={primaryButton}>{l(text.start)}</button>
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
                        <span className="font-semibold text-graphite">{l(L(`Задача ${asked + 1}`, `${asked + 1}-маселе`))}</span>
                        <span className="text-pencil">{l(skill.title)}</span>
                    </div>
                    <div className="px-6 py-6">
                        <p id={promptId} className="font-serif text-2xl text-graphite">{l(question.prompt)}</p>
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
                                    <span className="text-lg text-graphite">{l(o.text)}</span>
                                </label>
                            ))}
                        </div>
                    </div>
                    <div className="border-t border-rule px-6 py-4 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                        <button type="button" onClick={() => answer(null)} className={secondaryButton}>{l(text.dontKnow)}</button>
                        <button type="button" disabled={!selected} onClick={() => answer(selected)} className={primaryButton}>{l(text.submit)}</button>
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
                <h2 className="border-b border-rule px-6 py-3 text-sm font-semibold text-graphite">{l(text.results)}</h2>
                <div className="px-6 py-5">
                    <p className="font-serif text-3xl text-graphite">
                        {l(L(`Верно ${correct} из ${asked} ${plural(asked, ["задачи", "задач", "задач"])}`, `${asked} маселеден ${correct} туура`))}
                    </p>
                    {start ? (
                        <p className="mt-3 leading-relaxed text-graphite">
                            {l(L("Рекомендуем начать с темы", "Баштоо сунушталган тема:"))} <span className="font-semibold">«{l(getSkill(start)!.title)}»</span>.{" "}
                            {l(text.skipKnown)}
                        </p>
                    ) : (
                        <p className="mt-3 leading-relaxed text-graphite">
                            {l(text.allKnown)}
                        </p>
                    )}
                </div>
                <div className="border-t border-rule px-6 py-4 flex flex-col sm:flex-row gap-3">
                    {start && <Link href={`/practice/${start}`} className={primaryButton}>{l(text.startRecommended)}</Link>}
                    <Link href={`/subjects/${subjectId}`} className={start ? secondaryButton : primaryButton}>{l(text.openMap)}</Link>
                </div>
            </div>

            <table className="w-full text-left border-collapse">
                <caption className="caption-bottom pt-3 text-left text-sm text-pencil">
                    <span className="font-semibold text-gold">{l(text.table)}</span> {l(text.tableCaption)}
                </caption>
                <thead>
                    <tr className="border-b-2 border-graphite text-sm">
                        <th scope="col" className="py-2 pr-4 font-semibold text-pencil">{l(text.topic)}</th>
                        <th scope="col" className="py-2 font-semibold text-pencil">{l(text.result)}</th>
                    </tr>
                </thead>
                <tbody>
                    {plan.steps.map((step) => (
                        <tr key={step.skillId} className="border-b border-rule">
                            <th scope="row" className="py-3 pr-4 font-semibold text-graphite">{l(getSkill(step.skillId)!.title)}</th>
                            <td className={`py-3 ${resultStyles[results[step.skillId]]}`}>{l(resultLabels[results[step.skillId]])}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
};
