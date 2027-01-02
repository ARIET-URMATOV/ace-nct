import type { Metadata } from "next";
import Link from "next/link";
import { cardQuery, parseCard } from "@/features/share/card";
import { cardText } from "@/features/share/text";
import { getLocalize } from "@/shared/lib/text";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

const readCard = async ({ searchParams }: Props) => {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(await searchParams)) if (typeof value === "string") params.set(key, value);
    return parseCard(params);
};

export const generateMetadata = async (props: Props): Promise<Metadata> => {
    const card = await readCard(props);
    const text = cardText(card);
    const image = `/api/card?${cardQuery(card)}`;
    return {
        title: `${text.title} — AceNCT`,
        description: text.tagline,
        // Each card is someone's own link, not a page for search results.
        robots: { index: false },
        openGraph: { title: text.title, description: text.tagline, images: [{ url: image, width: 1200, height: 630 }] },
        twitter: { card: "summary_large_image", images: [image] },
    };
};

/** The page a shared progress link opens: the card and a way to start. */
export default async function CardPage(props: Props) {
    const card = await readCard(props);
    const text = cardText(card);
    // The picture stays in the author's language; the words around it follow the reader's.
    const { locale } = await getLocalize();
    const page = cardText({ ...card, locale });
    return (
        <div className="max-w-3xl mx-auto">
            <h1 className="sr-only">{text.title}</h1>
            {/* eslint-disable-next-line @next/next/no-img-element -- generated on request, next/image adds nothing here */}
            <img src={`/api/card?${cardQuery(card)}`} alt={`${text.title}: ${card.streak} ${text.streak}, ${card.solved} ${text.solved}, ${card.mastered}/${card.topics} ${text.mastered}`} width={1200} height={630} className="w-full h-auto border border-rule" />
            <div className="mt-8 flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-8">
                <p className="text-lg text-graphite">{page.cta}</p>
                <Link href="/subjects/math" className="px-6 py-2.5 rounded-sm bg-pen text-on-pen font-medium text-center hover:opacity-90">
                    {page.start}
                </Link>
            </div>
        </div>
    );
}
