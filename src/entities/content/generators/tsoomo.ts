import type { Question } from "../model/types";
import { y2025a } from "./tsoomo/y2025a";
import { y2025b } from "./tsoomo/y2025b";
import { y2024a } from "./tsoomo/y2024a";
import { y2024b } from "./tsoomo/y2024b";
import { y2023a } from "./tsoomo/y2023a";
import { y2023b } from "./tsoomo/y2023b";

/**
 * Variant generators for the ЦООМО bank, keyed by task type id ("tsoomo-2025-d1-01").
 * Each makes a task with other names and numbers but the same solving algorithm,
 * explained in the same four parts as the bank: Суть, Главный фокус, На что обратить внимание, Решение.
 */
export const tsoomoGenerators: Record<string, (taskTypeId: string) => (seed: number) => Question> = {
    ...y2025a,
    ...y2025b,
    ...y2024a,
    ...y2024b,
    ...y2023a,
    ...y2023b,
};
