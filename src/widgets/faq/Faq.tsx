import type { ReactNode } from "react";
import { Section } from "@/shared/ui/Section";

const questions: { q: string; a: ReactNode }[] = [
    {
        q: "Обучение действительно бесплатное?",
        a: "Да. Без пробного периода, платных тарифов и рекламы.",
    },
    {
        q: "Нужна ли регистрация?",
        a: "Нет, решать задачи можно сразу. Сейчас прогресс сохраняется в браузере на этом устройстве. Учётные записи для работы с нескольких устройств появятся позже.",
    },
    {
        q: "Для каких классов предназначен курс?",
        a: "Для 9–11 классов и всех, кто готовится к поступлению. Темы начинаются с базовых, поэтому начать можно с любого уровня.",
    },
    {
        q: "Чем курс отличается от Telegram-каналов с ответами?",
        a: "Канал показывает ответ. Курс объясняет, почему ответ именно такой и в чём ошибка в вашем решении, а ошибочные задачи возвращаются на повторение, пока материал не будет усвоен.",
    },
    {
        q: "Какие предметы доступны?",
        a: "Сейчас доступна математика. Готовятся русский и кыргызский языки, физика, химия и другие предметы.",
    },
    {
        q: "На каком языке ведётся обучение?",
        a: "На русском. Версия на кыргызском языке готовится.",
    },
    {
        q: "Как сообщить об ошибке в задаче?",
        a: (
            <>
                Напишите на <a href="mailto:support@acenct.kg" className="text-pen underline underline-offset-4">support@acenct.kg</a> и
                укажите задачу и суть ошибки.
            </>
        ),
    },
];

const Faq = () => (
    <Section title="Вопросы и ответы" tinted>
        <div className="border-t-2 border-graphite divide-y divide-rule border-b border-b-rule">
            {questions.map(({ q, a }) => (
                <details key={q} className="group">
                    <summary className="flex cursor-pointer list-none items-start justify-between gap-6 py-5 font-semibold text-graphite hover:text-pen [&::-webkit-details-marker]:hidden">
                        {q}
                        <span className="relative mt-1.5 w-3.5 h-3.5 shrink-0" aria-hidden="true">
                            <span className="absolute left-0 right-0 top-1/2 h-0.5 -mt-px bg-current" />
                            <span className="absolute top-0 bottom-0 left-1/2 w-0.5 -ml-px bg-current group-open:hidden" />
                        </span>
                    </summary>
                    <p className="pb-5 -mt-1 leading-relaxed text-pencil max-w-2xl">{a}</p>
                </details>
            ))}
        </div>
    </Section>
);

export default Faq;
