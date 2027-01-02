import Link from 'next/link';
import { getLocalize, L } from '@/shared/lib/text';
import { SUPPORT_EMAIL, SUPPORT_EMAIL_SHOWN } from '@/features/practice/report';

// TODO: replace with the real accounts before launch.
const socialLinks = [
    { name: 'Telegram', href: 'https://t.me/acenct' },
    { name: 'Instagram', href: 'https://instagram.com' },
    { name: 'TikTok', href: 'https://tiktok.com' },
    { name: 'YouTube', href: 'https://youtube.com' },
];

const linkClass = 'text-on-band/75 hover:text-on-band underline-offset-4 hover:underline';

const Footer = async () => {
    const l = await getLocalize();
    const t = (ru: string, ky: string) => l(L(ru, ky));
    const currentYear = new Date().getFullYear();

    return (
        <footer className='bg-band text-on-band'>
            <div className='max-w-[1200px] mx-auto px-4 sm:px-6 py-14 grid gap-10 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr]'>
                <div className='max-w-sm'>
                    <p className='font-serif text-2xl font-semibold'>AceNCT</p>
                    <p className='mt-3 leading-relaxed text-on-band/75'>
                        {t("Бесплатная подготовка к ОРТ и ОГЭ: последовательное изучение тем, разбор ошибок и повторение.", "ЖРТ жана ОГЭге акысыз даярдык: темаларды ырааты менен үйрөнүү, каталарды талдоо жана кайталоо.")}
                    </p>
                </div>

                <nav aria-label={t('Разделы', 'Бөлүмдөр')}>
                    <p className='font-semibold'>{t('Разделы', 'Бөлүмдөр')}</p>
                    <ul className='mt-3 space-y-2'>
                        <li><Link href="/" className={linkClass}>{t("Главная", "Башкы бет")}</Link></li>
                        <li><Link href="/subjects" className={linkClass}>{t("Предметы", "Предметтер")}</Link></li>
                        <li><Link href="/review" className={linkClass}>{t("Тетрадь ошибок", "Каталар дептери")}</Link></li>
                    </ul>
                </nav>

                <div>
                    <p className='font-semibold'>{t('Контакты', 'Байланыш')}</p>
                    <ul className='mt-3 space-y-2'>
                        {SUPPORT_EMAIL_SHOWN && <li><a href={`mailto:${SUPPORT_EMAIL}`} className={linkClass}>{SUPPORT_EMAIL}</a></li>}
                        <li><a href="tel:+996508100165" className={linkClass}>+996 508 100 165</a></li>
                    </ul>
                </div>

                <div>
                    <p className='font-semibold'>{t('Соцсети', 'Социалдык тармактар')}</p>
                    <ul className='mt-3 space-y-2'>
                        {socialLinks.map((social) => (
                            <li key={social.name}>
                                <a href={social.href} target="_blank" rel="noopener noreferrer" className={linkClass}>
                                    {social.name}
                                </a>
                            </li>
                        ))}
                    </ul>
                </div>
            </div>

            <div className='border-t border-on-band/15'>
                <p className='max-w-[1200px] mx-auto px-4 sm:px-6 py-5 text-sm text-on-band/60'>© {currentYear} AceNCT</p>
            </div>
        </footer>
    );
};

export default Footer;
