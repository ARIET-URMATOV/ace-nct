"use client"
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { clearProgress, getProgress, onProgressChange, replaceProgress } from "@/entities/progress/store/progressStore";
import type { ProgressState } from "@/entities/progress";

/**
 * The signed-in student and the link between this browser's progress and the account.
 * On sign-in the browser's progress is sent once and the merged result comes back; after that,
 * every change is saved a few seconds later. Without an account everything stays in the browser.
 */

export interface AccountUser {
    id: string;
    email: string;
    name: string;
}

export type AccountError = "invalid-email" | "weak-password" | "invalid-name" | "email-taken" | "wrong-credentials" | "locked" | "unavailable" | "network";

interface AccountContextValue {
    user: AccountUser | null;
    /** False until the first check; accounts may also be switched off (no database). */
    ready: boolean;
    available: boolean;
    signIn: (email: string, password: string) => Promise<AccountError | null>;
    signUp: (name: string, email: string, password: string) => Promise<AccountError | null>;
    signOut: () => Promise<void>;
}

const AccountContext = createContext<AccountContextValue | null>(null);

const SAVE_DELAY = 3000;

const post = async (url: string, body?: unknown, method = "POST") => {
    const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: body === undefined ? undefined : JSON.stringify(body),
        credentials: "same-origin",
    });
    const data = await response.json().catch(() => ({}));
    return { ok: response.ok, status: response.status, data };
};

export const AccountProvider = ({ children }: { children: ReactNode }) => {
    const [user, setUser] = useState<AccountUser | null>(null);
    const [ready, setReady] = useState(false);
    const [available, setAvailable] = useState(true);
    const applying = useRef(false);

    /** Sends this browser's progress and takes the merged copy back. */
    const sync = useCallback(async () => {
        try {
            const { ok, data } = await post("/api/progress", getProgress(), "PUT");
            if (ok && data.progress) {
                applying.current = true;
                replaceProgress(data.progress as ProgressState);
                applying.current = false;
            }
        } catch {
            // Offline: the browser keeps the progress and the next change tries again.
        }
    }, []);

    useEffect(() => {
        let cancelled = false;
        fetch("/api/auth/me", { credentials: "same-origin" })
            .then((r) => r.json())
            .then((data) => {
                if (cancelled) return;
                setAvailable(data.available !== false);
                setUser(data.user ?? null);
            })
            .catch(() => setAvailable(false))
            .finally(() => !cancelled && setReady(true));
        return () => { cancelled = true; };
    }, []);

    // While signed in: one merge now, then save every change a few seconds after it.
    useEffect(() => {
        if (!user) return;
        void sync();
        let timer: ReturnType<typeof setTimeout> | undefined;
        const unsubscribe = onProgressChange(() => {
            if (applying.current) return;
            clearTimeout(timer);
            timer = setTimeout(() => void sync(), SAVE_DELAY);
        });
        return () => {
            clearTimeout(timer);
            unsubscribe();
        };
    }, [user, sync]);

    const signIn = useCallback(async (email: string, password: string) => {
        try {
            const { ok, data } = await post("/api/auth/login", { email, password });
            if (!ok) return (data.error ?? "network") as AccountError;
            setUser(data.user);
            return null;
        } catch {
            return "network" as const;
        }
    }, []);

    const signUp = useCallback(async (name: string, email: string, password: string) => {
        try {
            const { ok, data } = await post("/api/auth/signup", { name, email, password });
            if (!ok) return (data.error ?? "network") as AccountError;
            setUser(data.user);
            return null;
        } catch {
            return "network" as const;
        }
    }, []);

    const signOut = useCallback(async () => {
        await sync();
        await post("/api/auth/logout").catch(() => undefined);
        setUser(null);
        // The progress is saved in the account; on a shared computer it should not stay here.
        clearProgress();
    }, [sync]);

    return (
        <AccountContext.Provider value={{ user, ready, available, signIn, signUp, signOut }}>
            {children}
        </AccountContext.Provider>
    );
};

export const useAccount = () => {
    const value = useContext(AccountContext);
    if (!value) throw new Error("useAccount must be used inside AccountProvider");
    return value;
};
