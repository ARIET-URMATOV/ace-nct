"use client"
import { useId, useState } from "react";
import { Check, Download, Link2, Share2 } from "lucide-react";
import { getSkill, getSkillsForSubject, getTaskType } from "@/entities/content";
import { getPracticeDays, getSkillMastery, getStreaks } from "@/entities/progress";
import { useProgress } from "@/entities/progress/store/progressStore";
import { useAccount } from "@/features/account/AccountProvider";
import { useLocalize } from "@/shared/hooks/useLocalize";
import { useNow } from "@/shared/hooks/useNow";
import { L } from "@/shared/lib/bilingual";
import { cardQuery, cardSubjects, cleanName, MAX_NAME, type ProgressCard } from "./card";

const text = {
    title: L("Поделиться прогрессом", "Прогресс менен бөлүшүү"),
    about: L(
        "Карточка с вашей серией и решёнными задачами: отправьте ссылку друзьям или сохраните картинку.",
        "Катарыңыз жана чыгарылган маселелериңиз менен карточка: шилтемени досторуңузга жөнөтүңүз же сүрөттү сактаңыз.",
    ),
    name: L("Имя на карточке (необязательно)", "Карточкадагы ат (милдеттүү эмес)"),
    share: L("Поделиться", "Бөлүшүү"),
    copy: L("Скопировать ссылку", "Шилтемени көчүрүү"),
    copied: L("Ссылка скопирована", "Шилтеме көчүрүлдү"),
    download: L("Скачать картинку", "Сүрөттү жүктөө"),
    preview: L("Так карточка будет выглядеть", "Карточка ушундай көрүнөт"),
};

/** Builds a progress card from the student's own progress and offers to send it. */
export const ShareProgress = ({ subjectId }: { subjectId: string }) => {
    const progress = useProgress();
    const now = useNow();
    const { user } = useAccount();
    const l = useLocalize();
    const id = useId();
    const [open, setOpen] = useState(false);
    const [name, setName] = useState<string | null>(null);
    const [previewName, setPreviewName] = useState<string | null>(null);
    const [copied, setCopied] = useState(false);

    if (!now || progress.attempts.length === 0) return null;

    const typed = name ?? user?.name ?? "";
    const streaks = getStreaks(getPracticeDays(progress.attempts), now);
    const skills = getSkillsForSubject(subjectId);
    // A course question carries its topic, an exam task its task type; either tells the subject.
    const inSubject = (skillId: string) => (getSkill(skillId)?.subjectId ?? getTaskType(skillId)?.subjectId) === subjectId;
    const card: ProgressCard = {
        subject: cardSubjects.find((id) => id === subjectId) ?? cardSubjects[0],
        name: cleanName(previewName ?? typed),
        streak: streaks.current,
        best: streaks.best,
        solved: new Set(progress.attempts.filter((a) => a.correct && inSubject(a.skillId)).map((a) => a.questionId)).size,
        mastered: skills.filter((s) => getSkillMastery(progress.attempts, s.id).level === "mastered").length,
        topics: skills.length,
        locale: l.locale,
    };
    const query = cardQuery({ ...card, name: cleanName(typed) });
    const url = `${window.location.origin}/card?${query}`;
    const image = `/api/card?${cardQuery(card)}`;

    const copy = async () => {
        try {
            await navigator.clipboard.writeText(url);
            setCopied(true);
            setTimeout(() => setCopied(false), 2500);
        } catch {
            window.prompt(l(text.copy), url);
        }
    };
    const share = async () => {
        try {
            await navigator.share({ title: "AceNCT", url });
        } catch {
            // The student closed the share sheet; nothing to do.
        }
    };

    const button = "inline-flex items-center gap-2 px-4 py-2 rounded-sm border border-graphite text-graphite text-sm font-medium hover:bg-paper";

    return (
        <section className="border border-rule bg-sheet" aria-labelledby={`${id}-title`}>
            <h2 id={`${id}-title`} className="border-b border-rule px-5 py-3 text-sm font-semibold text-graphite">{l(text.title)}</h2>
            <div className="px-5 py-4 space-y-4">
                <p className="text-sm leading-relaxed text-pencil">{l(text.about)}</p>
                {!open ? (
                    <button type="button" onClick={() => setOpen(true)} className={button}>
                        <Share2 className="w-4 h-4" aria-hidden="true" />
                        {l(text.title)}
                    </button>
                ) : (
                    <>
                        <div>
                            <label htmlFor={`${id}-name`} className="block text-sm text-pencil">{l(text.name)}</label>
                            <input
                                id={`${id}-name`}
                                value={typed}
                                maxLength={MAX_NAME}
                                onChange={(e) => setName(e.target.value)}
                                onBlur={() => setPreviewName(typed)}
                                className="mt-1.5 w-full px-3 py-2 border border-rule bg-sheet text-graphite focus:border-graphite focus:outline-none"
                            />
                        </div>
                        <figure>
                            {/* eslint-disable-next-line @next/next/no-img-element -- generated on request */}
                            <img src={image} alt={l(text.preview)} width={1200} height={630} className="w-full h-auto border border-rule" />
                        </figure>
                        <div className="flex flex-wrap gap-2">
                            {typeof navigator !== "undefined" && "share" in navigator && (
                                <button type="button" onClick={share} className={button}>
                                    <Share2 className="w-4 h-4" aria-hidden="true" />
                                    {l(text.share)}
                                </button>
                            )}
                            <button type="button" onClick={copy} className={button}>
                                {copied ? <Check className="w-4 h-4 text-pen" aria-hidden="true" /> : <Link2 className="w-4 h-4" aria-hidden="true" />}
                                {l(copied ? text.copied : text.copy)}
                            </button>
                            <a href={image} download="acenct-progress.png" className={button}>
                                <Download className="w-4 h-4" aria-hidden="true" />
                                {l(text.download)}
                            </a>
                        </div>
                        <p className="sr-only" role="status">{copied ? l(text.copied) : ""}</p>
                    </>
                )}
            </div>
        </section>
    );
};
