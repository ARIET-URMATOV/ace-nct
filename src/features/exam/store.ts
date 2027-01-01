"use client"
import { useSyncExternalStore } from "react";
import type { ExamRun } from "./model";

const key = (examId: string) => `ace:exam:${examId}`;
const cache = new Map<string, ExamRun | null>();
const listeners = new Set<() => void>();

const load = (examId: string): ExamRun | null => {
    try {
        const raw = localStorage.getItem(key(examId));
        if (!raw) return null;
        const run = JSON.parse(raw) as ExamRun;
        // Sittings saved before free answers kept the chosen option id as a plain string.
        const answers = Object.entries(run.answers as Record<string, unknown>).map(([id, a]) =>
            [id, typeof a === "string" ? { kind: "choice", optionId: a } : a]);
        return { ...run, answers: Object.fromEntries(answers) };
    } catch {
        // Blocked storage or broken data: no sitting to resume.
        return null;
    }
};

/** The current sitting of an exam, or null when there is none. */
export const getRun = (examId: string): ExamRun | null => {
    if (!cache.has(examId)) cache.set(examId, load(examId));
    return cache.get(examId)!;
};

export const setRun = (examId: string, run: ExamRun | null) => {
    cache.set(examId, run);
    try {
        if (run) localStorage.setItem(key(examId), JSON.stringify(run));
        else localStorage.removeItem(key(examId));
    } catch {
        // The sitting still works in this tab; it just won't survive a reload.
    }
    listeners.forEach((l) => l());
};

const subscribe = (listener: () => void) => {
    listeners.add(listener);
    const onStorage = (e: StorageEvent) => {
        if (!e.key?.startsWith("ace:exam:")) return;
        cache.delete(e.key.slice("ace:exam:".length));
        listener();
    };
    window.addEventListener("storage", onStorage);
    return () => {
        listeners.delete(listener);
        window.removeEventListener("storage", onStorage);
    };
};

/** `undefined` while rendering on the server, before the browser storage is read. */
export const useExamRun = (examId: string) =>
    useSyncExternalStore(subscribe, () => getRun(examId), (): ExamRun | null | undefined => undefined);
