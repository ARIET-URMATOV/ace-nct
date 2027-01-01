"use client"
import { useSyncExternalStore } from "react";
import { reportAttempt } from "@/entities/stats/client";
import { recordAttempt } from "../model/engine";
import { emptyProgress, type Attempt, type ProgressState } from "../model/types";

const STORAGE_KEY = "ace:progress";

const serverSnapshot = emptyProgress();
let state: ProgressState | null = null;
const listeners = new Set<() => void>();

const load = (): ProgressState => {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        const parsed = raw ? (JSON.parse(raw) as ProgressState) : null;
        if (parsed?.version === 1) return parsed;
    } catch {
        // Storage can be blocked (private mode) or hold broken data: start fresh.
    }
    return emptyProgress();
};

const getSnapshot = () => (state ??= load());

const subscribe = (listener: () => void) => {
    listeners.add(listener);
    // Keep several open tabs in sync.
    const onStorage = (e: StorageEvent) => {
        if (e.key !== STORAGE_KEY) return;
        state = load();
        listener();
    };
    window.addEventListener("storage", onStorage);
    return () => {
        listeners.delete(listener);
        window.removeEventListener("storage", onStorage);
    };
};

const commit = (next: ProgressState) => {
    state = next;
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
        // Progress still works for this visit, it just won't survive a reload.
    }
    listeners.forEach((l) => l());
};

export const saveAttempt = (attempt: Attempt) => {
    void reportAttempt(attempt, getSnapshot().attempts);
    commit(recordAttempt(getSnapshot(), attempt));
};

/** The progress in this browser right now. */
export const getProgress = () => getSnapshot();

/** Replaces the progress with a merged copy from the account. */
export const replaceProgress = (next: ProgressState) => commit(next);

/** Forgets the progress in this browser (after signing out on a shared computer). */
export const clearProgress = () => commit(emptyProgress());

/** Calls `listener` after every change made in this tab. */
export const onProgressChange = (listener: () => void) => {
    listeners.add(listener);
    return () => { listeners.delete(listener); };
};

/** `null` clears the exam date. */
export const setExamDate = (examDate: string | null) =>
    commit({ ...getSnapshot(), examDate: examDate ?? undefined });

export const useProgress = () => useSyncExternalStore(subscribe, getSnapshot, () => serverSnapshot);
