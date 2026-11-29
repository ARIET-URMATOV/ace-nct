"use client"
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Flag } from "lucide-react";
import { getTaskType, randomSeed, type Localized } from "@/entities/content";
import { saveAttempt } from "@/entities/progress/store/progressStore";
import { Explanation, Statement } from "@/features/practice/QuestionCard";
import { useLocalize } from "@/shared/hooks/useLocalize";
import { L } from "@/shared/lib/bilingual";
import { plural } from "@/shared/lib/plural";
import { MathText } from "@/shared/ui/MathText";
import { buildExam, deadline, formatClock, getExam, isRight, scoreExam, type ExamQuestion, type ExamRun, type ExamSpec } from "./model";
import { getRun, setRun, useExamRun } from "./store";

const primary = "px-5 py-2.5 rounded-sm bg-pen text-on-pen font-medium text-center hover:opacity-90 disabled:opacity-40";
const secondary = "px-5 py-2.5 rounded-sm border border-graphite text-graphite font-medium text-center hover:bg-paper disabled:opacity-40";

const text = {
    rulesTitle: L("Как проходит тест", "Тест кантип өтөт"),
    rules: [
        L("Подсказок и проверки во время теста нет. Между задачами можно переходить и отмечать сомнительные флажком.", "Тест учурунда кеңештер жана текшерүү жок. Маселелердин ортосунда өтүп, күмөндүүлөрүн желекче менен белгилесеңиз болот."),
        L("Тест сохраняется в браузере: если закрыть страницу, его можно продолжить. Время при этом идёт.", "Тест браузерде сакталат: баракты жапсаңыз, аны улантсаңыз болот. Бул учурда убакыт өтө берет."),
        L("Когда время закончится, тест завершится автоматически. Ошибки попадут в тетрадь ошибок.", "Убакыт бүткөндө тест автоматтык түрдө аяктайт. Каталар каталар дептерине түшөт."),
        L("Это сокращённая версия теста. Полная версия появится, когда будут готовы все типы задач ОРТ.", "Бул тесттин кыскартылган версиясы. Толук версия ЖРТнын бардык маселе түрлөрү даяр болгондо кошулат."),
    ],
    start: L("Начать тест", "Тестти баштоо"),
    timeLeft: L("Осталось времени", "Калган убакыт"),
    finish: L("Завершить тест", "Тестти аяктоо"),
    back: L("Назад", "Артка"),
    next: L("Далее", "Кийинки"),
    flag: L("Отметить", "Белгилөө"),
    unflag: L("Снять отметку", "Белгини алуу"),
    questions: L("Задачи", "Маселелер"),
    legendAnswered: L("есть ответ", "жооп бар"),
    legendFlagged: L("отмечено", "белгиленген"),
    confirmGo: L("Завершить", "Аяктоо"),
    confirmBack: L("Вернуться к тесту", "Тестке кайтуу"),
    result: L("Результат", "Натыйжа"),
    timeUp: L("Время вышло.", "Убакыт бүттү."),
    byPart: L("По частям", "Бөлүктөр боюнча"),
    byTopic: L("По темам", "Темалар боюнча"),
    topic: L("Тема", "Тема"),
    solved: L("Верно", "Туура"),
    practise: L("Потренироваться", "Машыгуу"),
    review: L("Разбор задач", "Маселелерди талдоо"),
    right: L("Верно", "Туура"),
    wrong: L("Неверно", "Туура эмес"),
    none: L("Без ответа", "Жоопсуз"),
    yourAnswer: L("ваш ответ", "сиздин жообуңуз"),
    correctAnswer: L("правильный ответ", "туура жооп"),
    again: L("Новый вариант теста", "Тесттин жаңы варианты"),
    notebook: L("Открыть тетрадь ошибок", "Каталар дептерин ачуу"),
};

/** Saves every answer of a sitting and marks it finished; safe to call twice. */
const finishRun = (spec: ExamSpec, questions: ExamQuestion[], at: number) => {
    const run = getRun(spec.id);
    if (!run || run.finishedAt) return;
    const finishedAt = Math.min(at, deadline(spec, run));
    for (const q of questions) {
        const answered = q.question.id in run.answers;
        saveAttempt({
            questionId: q.question.id,
            skillId: q.question.skillId,
            correct: isRight(q, run.answers),
            confident: answered,
            hintsUsed: 0,
            at: finishedAt,
            source: "exam",
        });
    }
    setRun(spec.id, { ...run, finishedAt });
};

const Intro = ({ spec, onStart }: { spec: ExamSpec; onStart: () => void }) => {
    const l = useLocalize();
    const total = spec.parts.reduce((n, p) => n + p.items.reduce((m, i) => m + i.count, 0), 0);
    return (
        <div className="border border-rule bg-sheet">
            <h2 className="border-b border-rule px-6 py-3 text-sm font-semibold text-graphite">{l(text.rulesTitle)}</h2>
            <div className="px-6 py-5 space-y-4 leading-relaxed text-graphite">
                <p className="font-serif text-2xl">
                    {l(L(`${total} задач, ${spec.minutes} минут`, `${total} маселе, ${spec.minutes} мүнөт`))}
                </p>
                <ol className="space-y-1">
                    {spec.parts.map((part) => (
                        <li key={part.title.ru}>
                            {l(part.title)}: {part.items.reduce((m, i) => m + i.count, 0)}
                        </li>
                    ))}
                </ol>
                <ul className="list-disc pl-5 space-y-2 text-pencil">
                    {text.rules.map((rule) => <li key={rule.ru}>{l(rule)}</li>)}
                </ul>
            </div>
            <div className="border-t border-rule px-6 py-4">
                <button type="button" onClick={onStart} className={primary}>{l(text.start)}</button>
            </div>
        </div>
    );
};

const Clock = ({ spec, run, questions }: { spec: ExamSpec; run: ExamRun; questions: ExamQuestion[] }) => {
    const l = useLocalize();
    const [now, setNow] = useState(() => Date.now());

    useEffect(() => {
        const id = setInterval(() => {
            setNow(Date.now());
            const current = getRun(spec.id);
            if (current && !current.finishedAt && Date.now() >= deadline(spec, current)) finishRun(spec, questions, Date.now());
        }, 1000);
        return () => clearInterval(id);
    }, [spec, questions]);

    const left = deadline(spec, run) - now;
    return (
        <div>
            <p className="text-xs text-pencil">{l(text.timeLeft)}</p>
            <p className={`font-serif text-4xl font-semibold tabular-nums ${left < 5 * 60_000 ? "text-redpen" : "text-graphite"}`} role="timer" aria-live="off">
                {formatClock(left)}
            </p>
        </div>
    );
};

const Running = ({ spec, run, questions }: { spec: ExamSpec; run: ExamRun; questions: ExamQuestion[] }) => {
    const l = useLocalize();
    const [index, setIndex] = useState(0);
    const [confirming, setConfirming] = useState(false);
    const current = questions[index];
    const q = current.question;
    const chosen = run.answers[q.id];
    const flagged = run.flagged.includes(q.id);
    const answeredCount = questions.filter((x) => x.question.id in run.answers).length;
    const unanswered = questions.length - answeredCount;

    const update = (patch: Partial<ExamRun>) => setRun(spec.id, { ...run, ...patch });
    const choose = (optionId: string) => update({ answers: { ...run.answers, [q.id]: optionId } });
    const toggleFlag = () => update({ flagged: flagged ? run.flagged.filter((id) => id !== q.id) : [...run.flagged, q.id] });
    const go = (i: number) => {
        setIndex(i);
        setConfirming(false);
    };

    return (
        <div className="grid gap-6 lg:grid-cols-[1fr_280px] lg:items-start">
            <aside className="border border-rule bg-sheet lg:order-last lg:sticky lg:top-6">
                <div className="flex items-end justify-between gap-4 border-b border-rule px-5 py-4">
                    <Clock spec={spec} run={run} questions={questions} />
                    <p className="text-sm text-pencil tabular-nums">
                        {l(L(`Отвечено ${answeredCount} из ${questions.length}`, `${questions.length} маселеден ${answeredCount} жооп берилди`))}
                    </p>
                </div>
                <nav aria-label={l(text.questions)} className="px-5 py-4">
                    {spec.parts.map((part, p) => (
                        <div key={part.title.ru} className="mb-3 last:mb-0">
                            <p className="mb-1.5 text-xs text-pencil">{l(part.title)}</p>
                            <ol className="grid grid-cols-8 lg:grid-cols-6 gap-1">
                                {questions.map((x, i) => x.part !== p ? null : (
                                    <li key={x.question.id}>
                                        <button
                                            type="button"
                                            onClick={() => go(i)}
                                            aria-current={i === index ? "step" : undefined}
                                            aria-label={l(L(`Задача ${i + 1}`, `${i + 1}-маселе`))}
                                            className={`relative w-full aspect-square text-sm tabular-nums border ${
                                                x.question.id in run.answers ? "bg-pen border-pen text-on-pen" : "border-rule text-graphite hover:border-pencil"
                                            } ${i === index ? "outline outline-2 outline-offset-1 outline-graphite" : ""}`}
                                        >
                                            {i + 1}
                                            {run.flagged.includes(x.question.id) && (
                                                <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-gold" aria-hidden="true" />
                                            )}
                                        </button>
                                    </li>
                                ))}
                            </ol>
                        </div>
                    ))}
                    <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-pencil">
                        <span className="inline-flex items-center gap-1.5"><span className="w-3 h-3 bg-pen" aria-hidden="true" />{l(text.legendAnswered)}</span>
                        <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-gold" aria-hidden="true" />{l(text.legendFlagged)}</span>
                    </p>
                </nav>
                <div className="border-t border-rule px-5 py-4">
                    {confirming ? (
                        <div className="space-y-3" role="alertdialog" aria-label={l(text.finish)}>
                            <p className="text-sm text-graphite">
                                {unanswered > 0
                                    ? l(L(
                                        `Без ответа ${unanswered} ${plural(unanswered, ["задача", "задачи", "задач"])}: они будут засчитаны как ошибки. Завершить тест?`,
                                        `${unanswered} маселе жоопсуз калды: алар ката катары эсептелет. Тестти аяктайсызбы?`,
                                    ))
                                    : l(L("Все задачи решены. Завершить тест?", "Бардык маселелер чыгарылды. Тестти аяктайсызбы?"))}
                            </p>
                            <div className="flex flex-wrap gap-3">
                                <button type="button" onClick={() => finishRun(spec, questions, Date.now())} className={primary}>{l(text.confirmGo)}</button>
                                <button type="button" onClick={() => setConfirming(false)} className="text-pencil hover:text-graphite">{l(text.confirmBack)}</button>
                            </div>
                        </div>
                    ) : (
                        <button type="button" onClick={() => setConfirming(true)} className={`w-full ${secondary}`}>{l(text.finish)}</button>
                    )}
                </div>
            </aside>

            <section className="border border-rule bg-sheet" aria-labelledby={`exam-${q.id}`}>
                <div className="flex items-baseline justify-between gap-4 border-b border-rule px-5 sm:px-6 py-3 text-sm">
                    <span className="font-semibold text-graphite">
                        {l(L(`Задача ${index + 1} из ${questions.length}`, `${questions.length} маселенин ${index + 1}-си`))}
                    </span>
                    <span className="text-pencil">{l(spec.parts[current.part].title)}</span>
                </div>
                <div className="px-5 sm:px-6 py-6 space-y-5">
                    <Statement question={q} promptId={`exam-${q.id}`} />
                    <div className="space-y-2" role="radiogroup" aria-labelledby={`exam-${q.id}`}>
                        {q.options.map((o) => (
                            <label
                                key={o.id}
                                className={`flex items-center gap-3 px-3 py-2.5 border cursor-pointer ${o.id === chosen ? "border-graphite bg-paper" : "border-rule hover:border-pencil"}`}
                            >
                                <input
                                    type="radio"
                                    name={q.id}
                                    value={o.id}
                                    checked={o.id === chosen}
                                    onChange={() => choose(o.id)}
                                    className="accent-[var(--pen)] w-4 h-4"
                                />
                                <span className="w-6 text-pencil">{o.id})</span>
                                <span className="text-lg text-graphite"><MathText text={l(o.text)} /></span>
                            </label>
                        ))}
                    </div>
                </div>
                <div className="border-t border-rule px-5 sm:px-6 py-4 flex flex-wrap items-center gap-3">
                    <button type="button" onClick={toggleFlag} aria-pressed={flagged} className="inline-flex items-center gap-2 text-pencil hover:text-graphite aria-pressed:text-gold">
                        <Flag className="w-4 h-4" aria-hidden="true" />
                        {flagged ? l(text.unflag) : l(text.flag)}
                    </button>
                    <div className="ml-auto flex gap-3">
                        <button type="button" disabled={index === 0} onClick={() => go(index - 1)} className={secondary}>{l(text.back)}</button>
                        {index + 1 < questions.length ? (
                            <button type="button" onClick={() => go(index + 1)} className={primary}>{l(text.next)}</button>
                        ) : (
                            <button type="button" onClick={() => setConfirming(true)} className={primary}>{l(text.finish)}</button>
                        )}
                    </div>
                </div>
            </section>
        </div>
    );
};

const Results = ({ spec, run, questions, onAgain }: { spec: ExamSpec; run: ExamRun; questions: ExamQuestion[]; onAgain: () => void }) => {
    const l = useLocalize();
    const score = scoreExam(spec, questions, run.answers);
    const spent = run.finishedAt! - run.startedAt;
    const timeUp = run.finishedAt! >= deadline(spec, run);
    const minutes = Math.floor(spent / 60_000);
    const seconds = Math.floor((spent % 60_000) / 1000);
    const percent = Math.round((score.correct / score.total) * 100);
    const typeTitle = (id: string): Localized => getTaskType(id)?.title ?? { ru: id };

    return (
        <div className="space-y-10">
            <section className="border border-rule bg-sheet" aria-labelledby="exam-result">
                <h2 id="exam-result" className="border-b border-rule px-6 py-3 text-sm font-semibold text-graphite">{l(text.result)}</h2>
                <div className="px-6 py-5">
                    <p className="font-serif text-4xl font-semibold text-graphite">
                        {score.correct} <span className="text-2xl font-normal text-pencil">/ {score.total} · {percent}%</span>
                    </p>
                    <p className="mt-2 text-pencil">
                        {timeUp ? `${l(text.timeUp)} ` : ""}
                        {l(L(`Время: ${minutes} мин ${seconds} с из ${spec.minutes} мин.`, `Убакыт: ${spec.minutes} мүнөттөн ${minutes} мүн ${seconds} сек.`))}
                        {score.unanswered > 0 && ` ${l(L(`Без ответа: ${score.unanswered}.`, `Жоопсуз: ${score.unanswered}.`))}`}
                    </p>
                </div>
                <div className="border-t border-rule px-6 py-4 flex flex-col sm:flex-row gap-3">
                    <button type="button" onClick={onAgain} className={primary}>{l(text.again)}</button>
                    {score.correct < score.total && <Link href="/review" className={secondary}>{l(text.notebook)}</Link>}
                </div>
            </section>

            <div className="grid gap-8 lg:grid-cols-[1fr_2fr]">
                <table className="w-full self-start text-left border-collapse">
                    <caption className="pb-2 text-left font-semibold text-graphite">{l(text.byPart)}</caption>
                    <tbody>
                        {spec.parts.map((part, i) => (
                            <tr key={part.title.ru} className="border-b border-rule">
                                <th scope="row" className="py-2.5 pr-4 font-normal text-graphite">{l(part.title)}</th>
                                <td className="py-2.5 text-right tabular-nums text-graphite">{score.byPart[i].correct} / {score.byPart[i].total}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                <table className="w-full text-left border-collapse">
                    <caption className="pb-2 text-left font-semibold text-graphite">{l(text.byTopic)}</caption>
                    <thead>
                        <tr className="border-b-2 border-graphite text-sm text-pencil">
                            <th scope="col" className="py-2 pr-4 font-semibold">{l(text.topic)}</th>
                            <th scope="col" className="py-2 pr-4 font-semibold text-right">{l(text.solved)}</th>
                            <th scope="col" className="py-2"><span className="sr-only">{l(text.practise)}</span></th>
                        </tr>
                    </thead>
                    <tbody>
                        {score.byType.map((t) => (
                            <tr key={t.taskTypeId} className="border-b border-rule">
                                <th scope="row" className="py-2.5 pr-4 font-normal text-graphite">{l(typeTitle(t.taskTypeId))}</th>
                                <td className={`py-2.5 pr-4 text-right tabular-nums ${t.correct < t.total ? "text-redpen" : "text-pen"}`}>{t.correct} / {t.total}</td>
                                <td className="py-2.5 text-right">
                                    {t.correct < t.total && (
                                        <Link href={`/tasks/${t.taskTypeId}`} className="text-sm text-pen underline underline-offset-4">{l(text.practise)}</Link>
                                    )}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            <section aria-labelledby="exam-review">
                <h2 id="exam-review" className="mb-4 font-serif text-2xl font-semibold text-graphite">{l(text.review)}</h2>
                <ol className="border-t-2 border-graphite">
                    {questions.map((x, i) => {
                        const chosen = run.answers[x.question.id];
                        const status = chosen === undefined ? "none" : isRight(x, run.answers) ? "right" : "wrong";
                        return (
                            <li key={x.question.id} className="border-b border-rule">
                                <details className="group">
                                    <summary className="flex cursor-pointer list-none items-baseline gap-4 py-3 [&::-webkit-details-marker]:hidden">
                                        <span className="w-8 tabular-nums text-pencil">{i + 1}.</span>
                                        <span className="flex-1 text-graphite group-hover:text-pen">{l(typeTitle(x.taskTypeId))}</span>
                                        <span className={`text-sm ${status === "right" ? "text-pen" : status === "wrong" ? "text-redpen" : "text-pencil"}`}>
                                            {l(text[status])}
                                        </span>
                                    </summary>
                                    <div className="pb-6 pl-12 space-y-5">
                                        <Statement question={x.question} promptId={`review-${x.question.id}`} />
                                        <ul className="space-y-1.5">
                                            {x.question.options.map((o) => {
                                                const correct = o.id === x.question.correctOptionId;
                                                const mine = o.id === chosen;
                                                return (
                                                    <li
                                                        key={o.id}
                                                        className={`flex flex-wrap gap-x-3 px-3 py-2 border ${correct ? "border-pen bg-pen-soft" : mine ? "border-redpen bg-redpen-soft" : "border-rule"}`}
                                                    >
                                                        <span className="w-6 text-pencil">{o.id})</span>
                                                        <span className="text-graphite"><MathText text={l(o.text)} /></span>
                                                        {(correct || mine) && (
                                                            <span className="ml-auto text-sm text-pencil">
                                                                {[mine && l(text.yourAnswer), correct && l(text.correctAnswer)].filter(Boolean).join(", ")}
                                                            </span>
                                                        )}
                                                    </li>
                                                );
                                            })}
                                        </ul>
                                        {status === "wrong" && x.question.options.find((o) => o.id === chosen)?.explanation && (
                                            <p className="border-l-2 border-redpen pl-4 leading-relaxed text-graphite">
                                                <MathText text={l(x.question.options.find((o) => o.id === chosen)!.explanation!)} />
                                            </p>
                                        )}
                                        <Explanation question={x.question} />
                                    </div>
                                </details>
                            </li>
                        );
                    })}
                </ol>
            </section>
        </div>
    );
};

/** A timed mock exam: rules, the sitting with a question grid, then the result and a full review. */
export const ExamSession = ({ examId }: { examId: string }) => {
    const spec = getExam(examId)!;
    const run = useExamRun(examId);
    const seed = run?.seed;
    const questions = useMemo(() => (seed === undefined ? [] : buildExam(spec, seed)), [spec, seed]);

    const start = () => setRun(spec.id, { examId: spec.id, seed: randomSeed(), startedAt: Date.now(), answers: {}, flagged: [] });

    if (run === undefined) return <div className="h-[420px] border border-rule bg-sheet" aria-hidden="true" />;
    if (run === null) return <Intro spec={spec} onStart={start} />;
    if (run.finishedAt) return <Results spec={spec} run={run} questions={questions} onAgain={start} />;
    return <Running spec={spec} run={run} questions={questions} />;
};
