import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getSkillsForSubject, getSubjects } from "@/entities/content";
import { getLocalize, L } from "@/shared/lib/text";
import { plural } from "@/shared/lib/plural";

export const generateMetadata = async (): Promise<Metadata> => {
    const l = await getLocalize();
    return { title: `${l(L("Предметы", "Предметтер"))} — AceNCT` };
};

export default async function SubjectsPage() {
    const l = await getLocalize();
    const t = (ru: string, ky: string) => l(L(ru, ky));
    const count = (n: number) => (l.locale === "ky" ? `${n} тема` : `${n} ${plural(n, ["тема", "темы", "тем"])}`);
    return (
        <div className="max-w-3xl mx-auto">
            <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-graphite">{t("Предметы", "Предметтер")}</h1>
            <p className="mt-3 mb-10 text-lg leading-relaxed text-pencil max-w-2xl">
                {t("Темы каждого предмета изучаются последовательно, от базовых к сложным.", "Ар бир предметтин темалары базалыктан татаалга карай ырааты менен окулат.")}
            </p>
            <ul className="grid gap-4">
                {getSubjects().map((subject) => (
                    <li key={subject.id}>
                        <Link
                            href={`/subjects/${subject.id}`}
                            className="group flex items-center gap-4 border border-rule bg-sheet p-6 hover:border-graphite"
                        >
                            <div className="flex-1">
                                <h2 className="font-serif text-2xl font-semibold text-graphite group-hover:text-pen">{l(subject.title)}</h2>
                                <p className="mt-1 text-pencil">
                                    {l(subject.description)}. {count(getSkillsForSubject(subject.id).length)}
                                </p>
                            </div>
                            <ArrowRight className="w-5 h-5 text-pencil group-hover:text-pen" />
                        </Link>
                    </li>
                ))}
            </ul>
        </div>
    );
}
