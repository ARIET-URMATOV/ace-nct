import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTaskType } from "@/entities/content";
import { TaskPractice } from "@/features/grades/TaskPractice";
import { getLocalize } from "@/shared/lib/text";

type Props = { params: Promise<{ taskTypeId: string }> };

export const generateMetadata = async ({ params }: Props): Promise<Metadata> => {
    const type = getTaskType((await params).taskTypeId);
    const l = await getLocalize();
    return { title: type ? `${l(type.title)} — AceNCT` : "AceNCT" };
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
