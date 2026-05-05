import { PagesConfig } from "@/shared/config/pages.config";
import { useTranslations } from "next-intl";

const t = useTranslations('HomePage')

export const headerMenu = [
    {
        title: t("header.homeTitle"),
        href: PagesConfig.HOME
    },
    {
        title: t("header.testsTitle"),
        href: PagesConfig.TESTS
    },
    {
        title: t("buttons.login"),
        href: PagesConfig.LOGIN
    },
    {
        title: t("header.subjectsTitle"),
        href: PagesConfig.SUBJECTS
    }
]