"use client"
import { useState } from "react";
import type { Question } from "@/entities/content";
import { attemptWeight } from "@/entities/progress";
import { saveAttempt } from "@/entities/progress/store/progressStore";
import { QuestionCard, type AnswerResult } from "./QuestionCard";
import { useLocalize } from "@/shared/hooks/useLocalize";
import { L } from "@/shared/lib/bilingual";


export interface SessionSummary {
    total: number;
    correct: number;
    /** Correct, confident and without hints. */
    clean: number;
}

interface IPracticeSessionProps {
    questions: Question[];
    onFinish: (summary: SessionSummary) => void;
}

export const PracticeSession = ({ questions, onFinish }: IPracticeSessionProps) => {
    const l = useLocalize();
    const [index, setIndex] = useState(0);
    const [results, setResults] = useState<AnswerResult[]>([]);
    const question = questions[index];

    const handleAnswer = (r: AnswerResult) => {
        saveAttempt({ questionId: question.id, skillId: question.skillId, ...r, at: Date.now() });
        setResults((prev) => [...prev, r]);
    };

    const handleNext = () => {
        if (index + 1 < questions.length) {
            setIndex(index + 1);
            return;
        }
        onFinish({
            total: results.length,
            correct: results.filter((r) => r.correct).length,
            clean: results.filter((r) => attemptWeight(r) === 1).length,
        });
    };

    return (
        <div>
            <div className="mb-4">
                <div className="h-1 bg-rule overflow-hidden" aria-hidden="true">
                    <div
                        className="h-full bg-pen transition-[width] duration-300"
                        style={{ width: `${(results.length / questions.length) * 100}%` }}
                    />
                </div>
            </div>
            <QuestionCard
                key={question.id}
                question={question}
                label={l(L(`Задача ${index + 1} из ${questions.length}`, `${questions.length} маселенин ${index + 1}-си`))}
                onAnswer={handleAnswer}
                onNext={handleNext}
                isLast={index + 1 === questions.length}
            />
        </div>
    );
};
