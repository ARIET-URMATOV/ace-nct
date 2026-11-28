import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getSkill, getSubjects, getSkillsForSubject, localize } from "@/entities/content";
import { SkillPractice } from "@/features/practice/SkillPractice";

type Props = { params: Promise<{ skillId: string }> };

export const generateStaticParams = () =>
    getSubjects().flatMap((s) => getSkillsForSubject(s.id).map((skill) => ({ skillId: skill.id })));

export const generateMetadata = async ({ params }: Props): Promise<Metadata> => {
    const skill = getSkill((await params).skillId);
    return { title: skill ? `${localize(skill.title)} — AceNCT` : "AceNCT" };
};

export default async function PracticePage({ params }: Props) {
    const skill = getSkill((await params).skillId);
    if (!skill) notFound();

    return (
        <div className="max-w-3xl mx-auto">
            <SkillPractice skill={skill} />
        </div>
    );
}
