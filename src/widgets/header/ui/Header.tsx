"use client"
import Link from "next/link";
import Image from "next/image";
import { useEffect, useState } from "react";
import { useTranslations } from 'next-intl';
import MainButton from "@/shared/ui/button";
import LanguageSwitcher from "@/shared/ui/lang-switcher";
import { Switch } from "@nextui-org/react";
import { Moon, Sun, Menu, X } from 'lucide-react';
import logo from "@/../public/acenct-logo.svg"

import { Home, FileText, BookOpen, LogIn, UserPlus, ChevronRight } from 'lucide-react';
import { useTheme } from "@/app/providers/ThemeProvider";

const Header = () => {
    const [isScrolled, setIsScrolled] = useState(false);
    const [isMenuOpen, setIsMenuOpen] = useState(false);

    useEffect(() => {
        const handleScroll = () => {
            setIsScrolled(window.scrollY > 10);
        };

        window.addEventListener('scroll', handleScroll);
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);
    const t = useTranslations('HomePage');
    const { handleToggle, dark } = useTheme();

    useEffect(() => {
        if (isMenuOpen) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = 'unset';
        }
        return () => {
            document.body.style.overflow = 'unset';
        };
    }, [isMenuOpen]);

    const closeMenu = () => setIsMenuOpen(false);

    return (
        <>
            <header className={`fixed top-0 left-0 right-0 z-40 transition-all duration-300
                ${isScrolled
                    ? 'py-3 bg-white/70 dark:bg-[#0A0A0F]/70 backdrop-blur-2xl backdrop-saturate-200 shadow-sm border-b border-white/20 dark:border-white/5'
                    : 'py-5 max-sm:py-2 max-lg:py-3 bg-transparent dark:bg-transparent border-b border-transparent'
                }`}>
                <div className="max-w-[1280px] mx-auto px-4 flex items-center justify-between">
                    <Link href="/" className="flex items-center gap-2 cursor-pointer">
                        <Image loading="eager" src={logo} width={50} height={50} alt="AceNCT Logo" />
                        <p className="text-lg max-md:hidden font-bold bg-gradient-to-r from-[#1C352D] to-[#3D8D7A] bg-clip-text text-transparent">
                            AceNCT
                        </p>
                    </Link>

                    <nav className="block max-lg:hidden">
                        <ul className="flex items-center gap-9">
                            <li>
                                <Link href={"#"} className="dark:text-white relative cursor-pointer text-[16px] font-medium text-black after:absolute after:left-0 after:-bottom-1 after:h-[2px] after:w-0 after:bg-[#1C352D] dark:after:bg-[#3D8D7A] after:transition-all after:duration-300 hover:after:w-full">
                                    {t("header.homeTitle")}
                                </Link>
                            </li>
                            <li>
                                <Link href={"#"} className="dark:text-white relative cursor-pointer text-[16px] font-medium text-black after:absolute after:left-0 after:-bottom-1 after:h-[2px] after:w-0 after:bg-[#1C352D] dark:after:bg-[#3D8D7A] after:transition-all after:duration-300 hover:after:w-full">
                                    {t("header.testsTitle")}
                                </Link>
                            </li>
                            <li>
                                <Link href={"#"} className="dark:text-white relative cursor-pointer text-[16px] font-medium text-black after:absolute after:left-0 after:-bottom-1 after:h-[2px] after:w-0 after:bg-[#1C352D] dark:after:bg-[#3D8D7A] after:transition-all after:duration-300 hover:after:w-full">
                                    {t("header.subjectsTitle")}
                                </Link>
                            </li>
                        </ul>
                    </nav>

                    {/* Desktop content */}
                    <div className="max-lg:hidden flex items-center gap-4">
                        <LanguageSwitcher />
                        <Switch
                            isSelected={dark}
                            onValueChange={handleToggle}
                            startContent={<Sun className="w-4 h-4" />}
                            endContent={<Moon className="w-4 h-4" />}
                            size="md"
                            color="default"
                            classNames={{
                                wrapper: "group-data-[selected=true]:bg-[#1C352D] dark:group-data-[selected=true]:bg-[#3D8D7A]",
                            }}
                        />
                        <Link href="/login" className="text-sm font-medium text-gray-600 dark:text-gray-300 hover:text-[#1C352D] dark:hover:text-[#3D8D7A] transition-colors">
                            {t("buttons.login")}
                        </Link>
                        <MainButton toPath="/sign-up" text={t("buttons.signUp")} />
                    </div>

                    {/* Mobile content */}
                    <div className="max-lg:flex hidden items-center">
                        <button
                            onClick={() => setIsMenuOpen(!isMenuOpen)}
                            className="cursor-pointer w-10 h-10 rounded-lg flex justify-center items-center bg-[#1C352D]/10 dark:bg-[#3D8D7A]/10 
                                     hover:bg-[#1C352D]/20 dark:hover:bg-[#3D8D7A]/20
                                     transition-colors duration-300"
                            aria-label="Toggle menu"
                        >
                            <Menu className="w-5 h-5 text-[#1C352D] z-50 dark:text-[#3D8D7A]" />
                        </button>
                    </div>
                </div>
            </header>

            {/* Sidebar and Overlay */}
            <aside className={`fixed inset-0 z-50 lg:hidden ${isMenuOpen ? "pointer-events-auto" : "pointer-events-none"
                }`}>
                {/* Overlay */}
                <div
                    className={`absolute inset-0 bg-black/50 transition-opacity duration-300
                                ${isMenuOpen ? "opacity-100" : "opacity-0"}`}
                    onClick={closeMenu}
                />

                {/* Sidebar */}
                <div className={`absolute z-10 top-0 right-0 h-full w-[320px] max-sm:w-full
                            bg-white dark:bg-[#0A0A0F] shadow-xl
                            transform transition-transform duration-500
                            ${isMenuOpen ? "translate-x-0" : "translate-x-full"}`}>
                    <div className="flex flex-col h-full pt-12">
                        <button
                            onClick={closeMenu}
                            className="cursor-pointer absolute top-6 right-6 w-10 h-10 rounded-full
                                     bg-gray-100 dark:bg-gray-800
                                     flex items-center justify-center
                                     hover:bg-gray-200 dark:hover:bg-gray-700
                                     transition-colors duration-300"
                        >
                            <X className="w-5 h-5 text-gray-600 dark:text-gray-300" />
                        </button>

                        <nav className="flex-1 px-6">
                            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider px-4 mb-2">
                                Меню
                            </p>
                            <ul className="space-y-1">
                                <li>
                                    <Link
                                        href="#"
                                        className="flex items-center gap-4 p-4 rounded-xl
                                                 text-gray-700 dark:text-gray-200
                                                 hover:bg-[#1C352D]/10 dark:hover:bg-[#3D8D7A]/20
                                                 group transition-all duration-200"
                                        onClick={closeMenu}
                                    >
                                        <Home className="w-5 h-5 text-[#1C352D] dark:text-[#3D8D7A]" />
                                        <span className="font-medium flex-1">{t("header.homeTitle")}</span>
                                        <ChevronRight className="w-4 h-4 text-gray-400 group-hover:translate-x-1 transition-transform" />
                                    </Link>
                                </li>
                                <li>
                                    <Link
                                        href="#"
                                        className="flex items-center gap-4 p-4 rounded-xl
                                                 text-gray-700 dark:text-gray-200
                                                 hover:bg-[#1C352D]/10 dark:hover:bg-[#3D8D7A]/20
                                                 group transition-all duration-200"
                                        onClick={closeMenu}
                                    >
                                        <FileText className="w-5 h-5 text-[#1C352D] dark:text-[#3D8D7A]" />
                                        <span className="font-medium flex-1">{t("header.testsTitle")}</span>
                                        <ChevronRight className="w-4 h-4 text-gray-400 group-hover:translate-x-1 transition-transform" />
                                    </Link>
                                </li>
                                <li>
                                    <Link
                                        href="#"
                                        className="flex items-center gap-4 p-4 rounded-xl
                                                 text-gray-700 dark:text-gray-200
                                                 hover:bg-[#1C352D]/10 dark:hover:bg-[#3D8D7A]/20
                                                 group transition-all duration-200"
                                        onClick={closeMenu}
                                    >
                                        <BookOpen className="w-5 h-5 text-[#1C352D] dark:text-[#3D8D7A]" />
                                        <span className="font-medium flex-1">{t("header.subjectsTitle")}</span>
                                        <ChevronRight className="w-4 h-4 text-gray-400 group-hover:translate-x-1 transition-transform" />
                                    </Link>
                                </li>
                            </ul>

                            <div className="my-6 border-t border-gray-200 dark:border-gray-800"></div>

                            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider px-4 mb-2">
                                Аккаунт
                            </p>
                            <div className="space-y-2">
                                <Link
                                    href="/login"
                                    className="flex items-center gap-4 p-4 rounded-xl
                                             text-gray-700 dark:text-gray-200
                                             hover:bg-gray-100 dark:hover:bg-gray-800
                                             transition-all duration-200"
                                    onClick={closeMenu}
                                >
                                    <LogIn className="w-5 h-5 text-gray-500" />
                                    <span className="font-medium">{t("buttons.login")}</span>
                                </Link>
                                <Link
                                    href="/sign-up"
                                    className="flex items-center gap-4 p-4 rounded-xl
                                             bg-gradient-to-r from-[#1C352D] to-[#3D8D7A] 
                                             text-white shadow-lg shadow-[#3D8D7A]/20
                                             hover:shadow-xl hover:shadow-[#3D8D7A]/30
                                             transform hover:-translate-y-0.5
                                             transition-all duration-300"
                                    onClick={closeMenu}
                                >
                                    <UserPlus className="w-5 h-5" />
                                    <span className="font-medium">{t("buttons.signUp")}</span>
                                </Link>
                            </div>
                        </nav>

                        <div className="p-8 border-t border-gray-200 dark:border-gray-800">
                            <div className="flex items-center justify-between">
                                <LanguageSwitcher />
                                <Switch
                                    isSelected={dark}
                                    onValueChange={handleToggle}
                                    startContent={<Sun className="w-3 h-3" />}
                                    endContent={<Moon className="w-3 h-3" />}
                                    size="sm"
                                    color="default"
                                />
                            </div>
                            <p className="text-xs text-gray-400 text-center mt-4">
                                © 2026 AceNCT. Все права защищены.
                            </p>
                        </div>
                    </div>
                </div>
            </aside>


            <div className="max-lg:h-[72px] h-[80px]"></div>
        </>
    );
}

export default Header;