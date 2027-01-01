"use client"
import { useState } from "react";
import Link from "next/link";
import type { ChoiceQuestion, Localized } from "@/entities/content";
import { useLocalize } from "@/shared/hooks/useLocalize";
import { L } from "@/shared/lib/bilingual";

/** A real exercise in textbook form: choose, check, read the explanation. */
const text = {
    task: L("Задача 1.1", "1.1-маселе"),
    check: L("Проверить ответ", "Жоопту текшерүү"),
    right: L("Верно.", "Туура."),
    wrong: L("Неверно.", "Туура эмес."),
    again: L("Попробовать снова", "Кайра аракет кылуу"),
};

/**
 * The question comes from the server component as props: importing the content here would put
 * every task generator into the landing page's JavaScript.
 */
export const HeroDemo = ({ question, skillTitle }: { question: ChoiceQuestion; skillTitle: Localized }) => {
    const l = useLocalize();
    const [selected, setSelected] = useState<string | null>(null);
    const [checked, setChecked] = useState(false);
    const isCorrect = selected === question.correctOptionId;
    const chosen = question.options.find((o) => o.id === selected);

    const reset = () => {
        setSelected(null);
        setChecked(false);
    };

    return (
        <div className="border border-rule bg-sheet">
            <div className="flex items-baseline justify-between gap-4 border-b border-rule px-6 py-3 text-sm">
                <span className="font-semibold text-graphite">{l(text.task)}</span>
                <span className="text-pencil">{l(skillTitle)}</span>
            </div>

            <div className="px-6 pt-6 pb-5">
                <p id="hero-demo-prompt" className="font-serif text-2xl text-graphite mb-5">{l(question.prompt)}</p>
                <div className="space-y-2" role="radiogroup" aria-labelledby="hero-demo-prompt">
                    {question.options.map((o) => {
                        const showRight = checked && o.id === question.correctOptionId;
                        const showWrong = checked && o.id === selected && !isCorrect;
                        return (
                            <label
                                key={o.id}
                                className={`flex items-center gap-3 px-3 py-2.5 border cursor-pointer has-[:disabled]:cursor-default ${
                                    showRight ? "border-pen bg-pen-soft"
                                        : showWrong ? "border-redpen bg-redpen-soft"
                                            : o.id === selected ? "border-graphite" : "border-rule hover:border-pencil"
                                }`}
                            >
                                <input
                                    type="radio"
                                    name="hero-demo"
                                    value={o.id}
                                    checked={o.id === selected}
                                    disabled={checked}
                                    onChange={() => setSelected(o.id)}
                                    className="accent-[var(--pen)] w-4 h-4"
                                />
                                <span className="w-5 text-pencil">{o.id})</span>
                                <span className={`text-lg ${showWrong ? "line-through decoration-redpen" : "text-graphite"}`}>{l(o.text)}</span>
                            </label>
                        );
                    })}
                </div>
            </div>

            <div className="border-t border-rule px-6 py-4" aria-live="polite">
                {!checked ? (
                    <button
                        type="button"
                        disabled={!selected}
                        onClick={() => setChecked(true)}
                        className="px-5 py-2.5 rounded-sm bg-pen text-on-pen font-medium disabled:opacity-40"
                    >
                        {l(text.check)}
                    </button>
                ) : (
                    <div className="space-y-3">
                        <p className={`font-semibold ${isCorrect ? "text-pen" : "text-redpen"}`}>
                            {isCorrect ? l(text.right) : l(text.wrong)}
                        </p>
                        <p className="leading-relaxed text-graphite">
                            {isCorrect ? l(question.solution) : l(chosen?.explanation ?? question.solution)}
                        </p>
                        <div className="flex flex-wrap gap-x-6 gap-y-2 pt-1">
                            <Link href={`/practice/${question.skillId}`} className="text-pen font-medium underline underline-offset-4">
                                {l(L("Перейти к теме", "Темага өтүү"))} «{l(skillTitle)}»
                            </Link>
                            <button type="button" onClick={reset} className="text-pencil hover:text-graphite">
                                {l(text.again)}
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};
