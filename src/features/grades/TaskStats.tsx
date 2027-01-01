"use client"
import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";

/**
 * "Решают верно 38% учеников": first unaided tries of all students, from /api/stats.
 * Shows nothing until there are enough attempts, or when the database is not set up.
 */
export const TaskStats = ({ taskTypeId }: { taskTypeId: string }) => {
    const t = useTranslations("Grade");
    const [stats, setStats] = useState<{ attempts: number; correct: number } | null>(null);

    useEffect(() => {
        let live = true;
        fetch(`/api/stats/${taskTypeId}`)
            .then((r) => (r.ok ? r.json() : null))
            .then((data) => {
                if (live && typeof data?.correct === "number") setStats(data);
            })
            // No statistics is not an error for the student: the line just stays hidden.
            .catch(() => {});
        return () => { live = false; };
    }, [taskTypeId]);

    if (!stats) return null;
    return (
        <p className="mt-2 text-sm text-pencil">
            {t("solveRate", { percent: Math.round((stats.correct / stats.attempts) * 100), attempts: stats.attempts })}
        </p>
    );
};
