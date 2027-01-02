import { plural } from "@/shared/lib/plural";
import type { ProgressCard } from "./card";

/** The words of a progress card, shared by the picture and the page around it. */
export const cardText = (card: ProgressCard) => card.locale === "ky"
    ? {
        subject: "Математика",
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
        subject: "Математика",
        title: card.name ? `Прогресс: ${card.name}` : "Мой прогресс",
        best: `Лучшая серия — ${card.best} ${plural(card.best, ["день", "дня", "дней"])}`,
        streak: `${plural(card.streak, ["день", "дня", "дней"])} подряд`,
        solved: `${plural(card.solved, ["задача решена", "задачи решены", "задач решено"])}`,
        mastered: `${plural(card.mastered, ["тема освоена", "темы освоены", "тем освоено"])}`,
        tagline: "Бесплатная подготовка к экзаменам",
        cta: "Попробуйте заниматься вместе со мной",
        start: "Начать бесплатно",
    };
