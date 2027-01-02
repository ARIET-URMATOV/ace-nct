import { plural } from "@/shared/lib/plural";
import type { CardSubject, ProgressCard } from "./card";

const subjects: Record<CardSubject, { ru: string; ky: string }> = {
    math: { ru: "Математика", ky: "Математика" },
    russian: { ru: "Русский язык", ky: "Орус тили" },
};

/** The words of a progress card, shared by the picture and the page around it. */
export const cardText = (card: ProgressCard) => card.locale === "ky"
    ? {
        subject: subjects[card.subject].ky,
        title: card.name ? `${card.name}: прогресс` : "Менин прогрессим",
        best: `Эң мыкты катар — ${card.best} күн`,
        streak: "күн катары менен",
        solved: "маселе чыгарылды",
        mastered: "тема өздөштүрүлдү",
        tagline: "Экзамендерге акысыз даярдык",
        cta: "Мен сыяктуу даярданып көрүңүз",
        start: "Акысыз баштоо",
    }
    : {
        subject: subjects[card.subject].ru,
        title: card.name ? `Прогресс: ${card.name}` : "Мой прогресс",
        best: `Лучшая серия — ${card.best} ${plural(card.best, ["день", "дня", "дней"])}`,
        streak: `${plural(card.streak, ["день", "дня", "дней"])} подряд`,
        solved: `${plural(card.solved, ["задача решена", "задачи решены", "задач решено"])}`,
        mastered: `${plural(card.mastered, ["тема освоена", "темы освоены", "тем освоено"])}`,
        tagline: "Бесплатная подготовка к экзаменам",
        cta: "Попробуйте заниматься вместе со мной",
        start: "Начать бесплатно",
    };
