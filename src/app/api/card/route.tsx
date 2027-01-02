import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { parseCard } from "@/features/share/card";
import { cardText } from "@/features/share/text";

const fontDir = join(process.cwd(), "src/shared/fonts");
const fonts = Promise.all([
    readFile(join(fontDir, "GolosText-Regular.ttf")),
    readFile(join(fontDir, "GolosText-SemiBold.ttf")),
    readFile(join(fontDir, "SourceSerif4-SemiBold.ttf")),
]);

const ink = { sheet: "#FFFFFF", paper: "#F5F6F5", graphite: "#1A1F1D", pencil: "#555E5A", rule: "#D8DDDA", pen: "#0B5D3B", gold: "#86621A" };

/** GET /api/card?n=…&s=…&b=…&t=…&m=…&of=…&l=… — the progress card as a 1200×630 picture. */
export const GET = async (request: Request) => {
    const card = parseCard(new URL(request.url).searchParams);
    const text = cardText(card);
    const [regular, semibold, serif] = await fonts;

    const figures = [
        { value: String(card.streak), label: text.streak },
        { value: String(card.solved), label: text.solved },
        { value: `${card.mastered}/${card.topics}`, label: text.mastered },
    ];

    return new ImageResponse(
        (
            <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: ink.paper, fontFamily: "Golos", color: ink.graphite }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", background: ink.pen, color: "#FFFFFF", padding: "28px 64px" }}>
                    <div style={{ display: "flex", fontFamily: "Serif", fontSize: 40 }}>AceNCT</div>
                    <div style={{ display: "flex", fontSize: 26, opacity: 0.85 }}>{text.subject}</div>
                </div>
                <div style={{ display: "flex", flexDirection: "column", flex: 1, margin: "48px 64px 0", padding: "44px 56px", background: ink.sheet, border: `2px solid ${ink.rule}`, borderTop: `6px solid ${ink.graphite}` }}>
                    <div style={{ display: "flex", fontFamily: "Serif", fontSize: 60, lineHeight: 1.1 }}>{text.title}</div>
                    <div style={{ display: "flex", marginTop: 14, fontSize: 28, color: ink.pencil }}>{text.best}</div>
                    <div style={{ display: "flex", marginTop: "auto", borderTop: `2px solid ${ink.rule}`, paddingTop: 32 }}>
                        {figures.map((f, i) => (
                            <div key={f.label} style={{ display: "flex", flexDirection: "column", flex: 1, paddingLeft: i === 0 ? 0 : 36, borderLeft: i === 0 ? "none" : `2px solid ${ink.rule}` }}>
                                <div style={{ display: "flex", fontFamily: "Serif", fontSize: 76, color: ink.gold, lineHeight: 1 }}>{f.value}</div>
                                <div style={{ display: "flex", marginTop: 12, fontSize: 26, color: ink.pencil }}>{f.label}</div>
                            </div>
                        ))}
                    </div>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", padding: "22px 64px 26px", fontSize: 24, color: ink.pencil }}>
                    <div style={{ display: "flex" }}>{text.tagline}</div>
                    <div style={{ display: "flex", color: ink.pen, fontWeight: 600 }}>acenct.com</div>
                </div>
            </div>
        ),
        {
            width: 1200,
            height: 630,
            fonts: [
                { name: "Golos", data: regular, weight: 400, style: "normal" },
                { name: "Golos", data: semibold, weight: 600, style: "normal" },
                { name: "Serif", data: serif, weight: 600, style: "normal" },
            ],
            headers: { "Cache-Control": "public, max-age=86400, s-maxage=31536000, immutable" },
        },
    );
};
