import type { Localized } from "@/entities/content";

/** Interface text in Russian and Kyrgyz, kept side by side for review. Safe in client and server code. */
export const L = (ru: string, ky: string): Localized => ({ ru, ky });
