"use client"
import Link from "next/link";
import { useTranslations } from "next-intl";
import { getTaskTypes, type GradeId } from "@/entities/content";
import { categories } from "@/entities/content/data/categories";
import { getSkillMastery } from "@/entities/progress";
import { useProgress } from "@/entities/progress/store/progressStore";
import { MasteryBadge } from "@/entities/progress/ui/MasteryBadge";
import { useLocalize } from "@/shared/hooks/useLocalize";
import { L } from "@/shared/lib/bilingual";

const examName = {
    oge: L("ОГЭ", "ОГЭ"),
    ege: L("ЕГЭ профильного уровня", "Профилдик ЕГЭ"),
} as const;

/** Task types of a grade, grouped by topic, with the student's level on each. */
export const TaskTypeList = ({ subjectId, gradeId }: { subjectId: string; gradeId: GradeId }) => {
    const t = useTranslations("Grade");
    const l = useLocalize();
    const progress = useProgress();

    const types = getTaskTypes(subjectId, gradeId);
    const groups = categories
        .map((c) => [l(c.name), types.filter((t) => t.category === c.id).map((type, i) => ({ type, number: String(i + 1) }))] as const)
        .filter(([, items]) => items.length > 0);

    return (
        <div className="space-y-12">
            {groups.map(([group, items]) => (
                <section key={group} aria-labelledby={`g-${group}`}>
                    <h2 id={`g-${group}`} className="font-serif text-2xl font-semibold text-graphite">{group}</h2>
                    <div className="mt-4 hidden sm:grid grid-cols-[48px_1fr_150px_150px] gap-4 border-b-2 border-graphite pb-2 text-sm font-semibold text-pencil">
                        <span>{t("number")}</span>
                        <span>{t("column")}</span>
                        <span />
                        <span>{t("level")}</span>
                    </div>
                    <ol className="mt-4 sm:mt-0">
                        {items.map(({ type, number }, i) => (
                            <li key={type.id} className="border-b border-rule">
                                <Link
                                    href={`/tasks/${type.id}`}
                                    className="group grid grid-cols-[40px_1fr] sm:grid-cols-[48px_1fr_150px_150px] gap-x-4 gap-y-1 py-3.5 hover:bg-paper"
                                >
                                    <span className="text-pencil tabular-nums sm:pl-1">{number || i + 1}</span>
                                    <span>
                                        <span className="text-graphite font-medium group-hover:text-pen group-hover:underline underline-offset-4">{l(type.title)}</span>
                                        {type.exam && (
                                            <span className="block text-sm text-pencil">
                                                {l(L(`${examName[type.exam.id].ru}, задание ${type.exam.number}`, `${examName[type.exam.id].ky}, ${type.exam.number}-тапшырма`))}
                                            </span>
                                        )}
                                    </span>
                                    <span className={`col-start-2 sm:col-start-auto text-sm ${type.generate ? "text-pen" : "text-pencil"}`}>
                                        {type.generate ? t("variants") : t("bankOnly")}
                                    </span>
                                    <span className="col-start-2 sm:col-start-auto">
                                        <MasteryBadge level={getSkillMastery(progress.attempts, type.id).level} />
                                    </span>
                                </Link>
                            </li>
                        ))}
                    </ol>
                </section>
            ))}
        </div>
    );
};
