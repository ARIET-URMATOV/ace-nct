import type { Metadata } from "next";
import { ReviewPractice } from "@/features/practice/ReviewPractice";

export const metadata: Metadata = { title: "Тетрадь ошибок — AceNCT" };

export default function ReviewPage() {
    return (
        <div className="max-w-3xl mx-auto">
            <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-graphite">Тетрадь ошибок</h1>
            <p className="mt-3 mb-10 text-lg leading-relaxed text-pencil max-w-2xl">
                Задачи, в которых вы ошиблись или ответили наугад, возвращаются через 1, 3 и 7 дней, чтобы материал сохранился до экзамена.
            </p>
            <ReviewPractice />
        </div>
    );
}
