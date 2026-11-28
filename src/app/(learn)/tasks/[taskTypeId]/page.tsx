import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTaskType, localize } from "@/entities/content";
import { TaskPractice } from "@/features/grades/TaskPractice";

type Props = { params: Promise<{ taskTypeId: string }> };

export const generateMetadata = async ({ params }: Props): Promise<Metadata> => {
    const type = getTaskType((await params).taskTypeId);
    return { title: type ? `${localize(type.title)} — AceNCT` : "AceNCT" };
};

export default async function TaskPage({ params }: Props) {
    const { taskTypeId } = await params;
    if (!getTaskType(taskTypeId)) notFound();

    return (
        <div className="max-w-3xl mx-auto">
            <TaskPractice taskTypeId={taskTypeId} />
        </div>
    );
}
