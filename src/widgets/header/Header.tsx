"use client"
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useTranslations } from 'next-intl';
import { Moon, Sun } from 'lucide-react';
import { useThemeContext } from "@/app/providers/ThemeProvider";
import logo from "@/../public/acenct-logo.svg"
import { useLocalize } from "@/shared/hooks/useLocalize";
import { L } from "@/shared/lib/bilingual";
import { LanguageSwitch } from "./LanguageSwitch";
import { useAccount } from "@/features/account/AccountProvider";

const navLinks = [
    { href: "/", key: "header.homeTitle" },
    { href: "/subjects", key: "header.subjectsTitle" },
    { href: "/review", key: "header.reviewTitle" },
    { href: "/duel", key: "header.duelTitle" },
    { href: "/league", key: "header.leagueTitle" },
] as const;

const Header = () => {
    const t = useTranslations('HomePage');
    const { handleToggle, dark } = useThemeContext()
    const pathname = usePathname();
    const l = useLocalize();
    const { user, ready, available, signOut } = useAccount();

    const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

    return (
        <header className="bg-sheet border-t-[3px] border-t-pen border-b border-b-rule">
            <div className="max-w-[1200px] mx-auto px-4 sm:px-6 flex flex-wrap items-center gap-x-4 md:gap-x-10">
                <Link href="/" className="flex items-center gap-3 py-4 text-graphite">
                    <Image loading="eager" src={logo} width={34} alt="" className="h-auto" />
                    <span className="font-serif text-xl font-semibold">AceNCT</span>
                    <span className="hidden md:block h-6 w-px bg-rule" aria-hidden="true" />
                    <span className="hidden md:block text-sm text-pencil">{l(L("Подготовка к экзаменам", "Экзамендерге даярдык"))}</span>
                </Link>

                <nav className="order-last w-full border-t border-rule md:order-none md:w-auto md:border-0 overflow-x-auto" aria-label={l(L("Основная навигация", "Негизги навигация"))}>
                    <ul className="flex items-center gap-4 sm:gap-7">
                        {navLinks.map((link) => (
                            // The logo leads home too, so on a phone the "Главная" link gives its room to the others.
                            <li key={link.href} className={link.href === "/" ? "hidden sm:block" : undefined}>
                                <Link
                                    href={link.href}
                                    aria-current={isActive(link.href) ? "page" : undefined}
                                    className="block whitespace-nowrap py-3 md:py-5 text-sm sm:text-[15px] text-pencil border-b-2 border-transparent hover:text-graphite aria-[current=page]:text-graphite aria-[current=page]:border-pen"
                                >
                                    {t(link.key)}
                                </Link>
                            </li>
                        ))}
                    </ul>
                </nav>

                <div className="ml-auto flex items-center gap-2 py-3">
                    <LanguageSwitch />
                    <button
                        type="button"
                        onClick={handleToggle}
                        aria-label={dark ? l(L("Светлая тема", "Жарык тема")) : l(L("Тёмная тема", "Караңгы тема"))}
                        className="w-9 h-9 grid place-items-center text-pencil hover:text-graphite"
                    >
                        {dark ? <Sun className="w-[18px] h-[18px]" /> : <Moon className="w-[18px] h-[18px]" />}
                    </button>
                    {available && (user ? (
                        <>
                            <span className="max-sm:hidden px-2 text-[15px] text-pencil" title={user.email}>{user.name}</span>
                            <button type="button" onClick={() => void signOut()} className="px-3 py-2 text-[15px] text-graphite hover:text-pen">
                                {l(L("Выйти", "Чыгуу"))}
                            </button>
                        </>
                    ) : ready && (
                        <>
                            <Link href={`/login?next=${encodeURIComponent(pathname)}`} className="px-3 py-2 text-[15px] text-graphite hover:text-pen">
                                {t("buttons.login")}
                            </Link>
                            <Link href={`/signup?next=${encodeURIComponent(pathname)}`} className="max-sm:hidden px-4 py-2 rounded-sm text-[15px] font-medium bg-pen text-on-pen hover:opacity-90">
                                {t("buttons.signUp")}
                            </Link>
                        </>
                    ))}
                </div>
            </div>
        </header>
    );
}

export default Header
