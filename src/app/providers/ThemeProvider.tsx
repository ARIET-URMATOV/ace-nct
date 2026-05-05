"use client"
import { createContext, ReactNode, useContext, useEffect, useState } from 'react';


type ThemeContextValue = {
    dark: boolean;
    handleToggle: () => void;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

export const ThemeProvider = ({ children }: { children: ReactNode }) => {
    const [dark, setDark] = useState(false);

    useEffect(() => {

        const saved = localStorage.getItem("theme");
        const isDark = saved === "dark" ||
            (!saved && window.matchMedia("(prefers-color-scheme: dark)").matches);

        setDark(isDark);
        document.documentElement.classList.toggle("dark", isDark);
    }, []);

    const handleToggle = () => {
        const newDark = !dark;
        setDark(newDark);
        document.documentElement.classList.toggle("dark", newDark);
        localStorage.setItem("theme", newDark ? "dark" : "light");
    };
    return (
        <ThemeContext.Provider value={{ dark, handleToggle }}>
            {children}
        </ThemeContext.Provider>
    );
};

export const useTheme = () => {
    const context = useContext(ThemeContext);
    if (!context) {
        throw new Error('useTheme must be used within ThemeProvider');
    }
    return context;
};