"use client"
import { useEffect, useSyncExternalStore } from "react";

/**
 * Light or dark theme: the student's choice saved in the browser, otherwise the system setting.
 * Read through useSyncExternalStore, so there is no state to copy in an effect.
 */

const KEY = "theme";
const listeners = new Set<() => void>();

const read = (): boolean => {
    try {
        const saved = localStorage.getItem(KEY);
        if (saved) return saved === "dark";
    } catch {
        // Storage can be blocked; fall back to the system setting.
    }
    return window.matchMedia("(prefers-color-scheme: dark)").matches;
};

const subscribe = (listener: () => void) => {
    listeners.add(listener);
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    media.addEventListener("change", listener);
    window.addEventListener("storage", listener);
    return () => {
        listeners.delete(listener);
        media.removeEventListener("change", listener);
        window.removeEventListener("storage", listener);
    };
};

const useTheme = () => {
    const dark = useSyncExternalStore(subscribe, read, () => false);

    useEffect(() => {
        document.documentElement.classList.toggle("dark", dark);
    }, [dark]);

    const handleToggle = () => {
        try {
            localStorage.setItem(KEY, dark ? "light" : "dark");
        } catch {
            // The theme still switches for this visit.
        }
        listeners.forEach((l) => l());
    };

    return { dark, handleToggle };
};

export default useTheme;
