import type { MasteryLevel } from "../model/types";

const labels: Record<MasteryLevel, string> = {
    "not-started": "Не начато",
    learning: "Изучаю",
    solid: "Уверенно",
    mastered: "Освоено",
};

const filled: Record<MasteryLevel, number> = {
    "not-started": 0,
    learning: 1,
    solid: 2,
    mastered: 3,
};

/** Mastery as three filled segments, plus the level name. */
export const MasteryBadge = ({ level }: { level: MasteryLevel }) => (
    <span className="inline-flex items-center gap-2 shrink-0 whitespace-nowrap text-sm text-pencil">
        <span className="flex gap-0.5" aria-hidden="true">
            {[0, 1, 2].map((i) => (
                <span key={i} className={`w-4 h-1.5 ${i < filled[level] ? "bg-pen" : "bg-rule"}`} />
            ))}
        </span>
        {labels[level]}
    </span>
);
