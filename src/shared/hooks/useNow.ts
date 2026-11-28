"use client"
import { useSyncExternalStore } from "react";

let now = Date.now();

const subscribe = (listener: () => void) => {
    const id = setInterval(() => {
        now = Date.now();
        listener();
    }, 60_000);
    return () => clearInterval(id);
};

/** Current time, refreshed every minute. 0 during server rendering. */
export const useNow = () => useSyncExternalStore(subscribe, () => now, () => 0);
