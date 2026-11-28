import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getSkillsForSubject, getSubjects, localize } from "@/entities/content";
import { plural } from "@/shared/lib/plural";

export const metadata: Metadata = { title: "Предметы — AceNCT" };

export default function SubjectsPage() {
    return (
        <div className="max-w-3xl mx-auto">
            <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-graphite">Предметы</h1>
            <p className="mt-3 mb-10 text-lg leading-relaxed text-pencil max-w-2xl">
                Темы каждого предмета изучаются последовательно, от базовых к сложным.
            </p>
            <ul className="grid gap-4">
                {getSubjects().map((subject) => (
                    <li key={subject.id}>
                        <Link
                            href={`/subjects/${subject.id}`}
                            className="group flex items-center gap-4 border border-rule bg-sheet p-6 hover:border-graphite"
                        >
                            <div className="flex-1">
                                <h2 className="font-serif text-2xl font-semibold text-graphite group-hover:text-pen">{localize(subject.title)}</h2>
                                <p className="mt-1 text-pencil">
                                    {localize(subject.description)} · {getSkillsForSubject(subject.id).length} {plural(getSkillsForSubject(subject.id).length, ["тема", "темы", "тем"])}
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
