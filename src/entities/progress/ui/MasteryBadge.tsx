"use client"
import type { Localized } from "@/entities/content";
import { useLocalize } from "@/shared/hooks/useLocalize";
import { L } from "@/shared/lib/bilingual";
import type { MasteryLevel } from "../model/types";

export const masteryLabels: Record<MasteryLevel, Localized> = {
    "not-started": L("Не начато", "Башталган жок"),
    learning: L("Изучаю", "Үйрөнүүдө"),
    solid: L("Уверенно", "Ишенимдүү"),
    mastered: L("Освоено", "Өздөштүрүлдү"),
};

const filled: Record<MasteryLevel, number> = {
    "not-started": 0,
    learning: 1,
    solid: 2,
    mastered: 3,
};

/** Mastery as three filled segments, plus the level name. */
export const MasteryBadge = ({ level }: { level: MasteryLevel }) => {
    const l = useLocalize();
    return (
    <span className="inline-flex items-center gap-2 shrink-0 whitespace-nowrap text-sm text-pencil">
        <span className="flex gap-0.5" aria-hidden="true">
            {[0, 1, 2].map((i) => (
                <span key={i} className={`w-4 h-1.5 ${i < filled[level] ? "bg-pen" : "bg-rule"}`} />
            ))}
        </span>
        {l(masteryLabels[level])}
    </span>
    );
};
