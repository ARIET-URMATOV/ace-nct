import { ky2023 } from "./tsoomoKy2023";
import { ky2024 } from "./tsoomoKy2024";
import { ky2025 } from "./tsoomoKy2025";

/**
 * Kyrgyz versions of the ЦООМО bank tasks (tsoomo-olympiad.json), keyed by bank id.
 * Formulas are identical to the Russian text; String.raw keeps LaTeX backslashes as written.
 * The intuition uses the labels Маңызы / Негизги ачкыч / Эмнеге көңүл буруу керек / Чыгарылышы.
 *
 * DRAFT: written without a native-speaking math teacher's review. Please have these checked before launch.
 */
export interface KyrgyzProblem {
    topic: string;
    statement: string;
    intuition: string;
    figure?: string;
}

export const tsoomoKy: Record<string, KyrgyzProblem> = { ...ky2025, ...ky2024, ...ky2023 };
