"use client"
import { useState } from "react";
import Link from "next/link";
import { getSkill, getStaticQuestion, localize } from "@/entities/content";

const question = getStaticQuestion("fractions-1")!;
const skill = getSkill(question.skillId)!;

/** A real exercise in textbook form: choose, check, read the explanation. */
export const HeroDemo = () => {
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
                <span className="font-semibold text-graphite">Задача 1.1</span>
                <span className="text-pencil">{localize(skill.title)}</span>
            </div>

            <div className="px-6 pt-6 pb-5">
                <p id="hero-demo-prompt" className="font-serif text-2xl text-graphite mb-5">{localize(question.prompt)}</p>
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
                                <span className={`text-lg ${showWrong ? "line-through decoration-redpen" : "text-graphite"}`}>{localize(o.text)}</span>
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
                        Проверить ответ
                    </button>
                ) : (
                    <div className="space-y-3">
                        <p className={`font-semibold ${isCorrect ? "text-pen" : "text-redpen"}`}>
                            {isCorrect ? "Верно." : "Неверно."}
                        </p>
                        <p className="leading-relaxed text-graphite">
                            {isCorrect ? localize(question.solution) : localize(chosen?.explanation ?? question.solution)}
                        </p>
                        <div className="flex flex-wrap gap-x-6 gap-y-2 pt-1">
                            <Link href={`/practice/${skill.id}`} className="text-pen font-medium underline underline-offset-4">
                                Перейти к теме «{localize(skill.title)}»
                            </Link>
                            <button type="button" onClick={reset} className="text-pencil hover:text-graphite">
                                Попробовать снова
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};
