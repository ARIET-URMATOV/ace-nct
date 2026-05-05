import { BarChart3, Clock, MousePointerClick } from "lucide-react"
import { ISteps } from "./types";

export const steps: ISteps[] = [
    {
        number: 1,
        title: "Выбери предмет и тему",
        description:
            "Математика, физика, история — любой предмет. Все темы структурированы по классам и разделам.",
        icon: MousePointerClick,
    },
    {
        number: 2,
        title: "Реши тест с таймером",
        description:
            "Как на реальном экзамене. Ограничение по времени помогает тренировать скорость.",
        icon: Clock,
    },
    {
        number: 3,
        title: "Увидишь ошибки и прогресс",
        description:
            "После теста показываются ошибки и статистика, чтобы отслеживать прогресс.",
        icon: BarChart3,
    },
];