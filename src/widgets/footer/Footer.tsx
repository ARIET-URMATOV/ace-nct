import Link from 'next/link';

// TODO: replace with the real accounts before launch.
const socialLinks = [
    { name: 'Telegram', href: 'https://t.me/your_channel' },
    { name: 'Instagram', href: 'https://instagram.com' },
    { name: 'TikTok', href: 'https://tiktok.com' },
    { name: 'YouTube', href: 'https://youtube.com' },
];

const linkClass = 'text-on-band/75 hover:text-on-band underline-offset-4 hover:underline';

const Footer = () => {
    const currentYear = new Date().getFullYear();

    return (
        <footer className='bg-band text-on-band'>
            <div className='max-w-[1200px] mx-auto px-4 sm:px-6 py-14 grid gap-10 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr]'>
                <div className='max-w-sm'>
                    <p className='font-serif text-2xl font-semibold'>AceNCT</p>
                    <p className='mt-3 leading-relaxed text-on-band/75'>
                        Бесплатная подготовка к НЦТ, ОРТ и ОГЭ: последовательное изучение тем, разбор ошибок и повторение.
                    </p>
                </div>

                <nav aria-label='Разделы'>
                    <p className='font-semibold'>Разделы</p>
                    <ul className='mt-3 space-y-2'>
                        <li><Link href="/" className={linkClass}>Главная</Link></li>
                        <li><Link href="/subjects" className={linkClass}>Предметы</Link></li>
                        <li><Link href="/review" className={linkClass}>Тетрадь ошибок</Link></li>
                    </ul>
                </nav>

                <div>
                    <p className='font-semibold'>Контакты</p>
                    <ul className='mt-3 space-y-2'>
                        <li><a href="mailto:support@acenct.kg" className={linkClass}>support@acenct.kg</a></li>
                        <li><a href="tel:+996508100165" className={linkClass}>+996 508 100 165</a></li>
                    </ul>
                </div>

                <div>
                    <p className='font-semibold'>Соцсети</p>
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
