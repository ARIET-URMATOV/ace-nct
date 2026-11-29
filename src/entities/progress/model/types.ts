export interface Attempt {
    questionId: string;
    skillId: string;
    correct: boolean;
    /** The student said they were sure, not guessing. */
    confident: boolean;
    hintsUsed: number;
    /** Epoch milliseconds. */
    at: number;
    /**
     * Entrance-test answers count toward mastery but never go to the mistakes notebook.
     * Mock-exam answers are made without hints; their mistakes do go to the notebook.
     */
    source?: "practice" | "diagnostic" | "exam";
}

/** A question waiting in the mistakes notebook. */
export interface ReviewItem {
    questionId: string;
    /** Index into REVIEW_INTERVAL_DAYS of the next successful review. */
    step: number;
    dueAt: number;
}

export interface ProgressState {
    version: 1;
    attempts: Attempt[];
    reviews: Record<string, ReviewItem>;
    /** Exam date chosen by the student, "YYYY-MM-DD". */
    examDate?: string;
}

export type MasteryLevel = "not-started" | "learning" | "solid" | "mastered";

export interface SkillMastery {
    level: MasteryLevel;
    /** 0..1, weighted score over recent attempts. */
    score: number;
    attempts: number;
}

export const emptyProgress = (): ProgressState => ({ version: 1, attempts: [], reviews: {} });
