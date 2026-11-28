import { getSkillDepth as depthOf, getSkillsForSubject, localize, type Skill } from "@/entities/content";
import { getLocalize, L } from "@/shared/lib/text";
import { Section } from "@/shared/ui/Section";

const skills = getSkillsForSubject("math");
const byId = new Map(skills.map((s) => [s.id, s]));

/** The example path the text talks about: quadratic equations rest on factoring, which rests on powers. */
const highlighted = new Set(["powers>factoring", "factoring>quadratic-equations"]);
const highlightedNodes = new Set(["powers", "factoring", "quadratic-equations"]);

const NODE_W = 244;
const NODE_H = 50;
const COL_GAP = 282;
const ROW_H = 74;

const columns: Skill[][] = [];
for (const s of skills) (columns[depthOf(s)] ??= []).push(s);
const height = Math.max(...columns.map((c) => c.length)) * ROW_H;
const width = (columns.length - 1) * COL_GAP + NODE_W;

const position = new Map<string, { x: number; y: number }>();
columns.forEach((col, depth) => {
    const top = (height - col.length * ROW_H) / 2;
    col.forEach((s, row) => position.set(s.id, { x: depth * COL_GAP, y: top + row * ROW_H + (ROW_H - NODE_H) / 2 }));
});

const Diagram = ({ locale }: { locale: "ru" | "ky" }) => (
    <svg viewBox={`-4 -4 ${width + 8} ${height + 36}`} className="w-full h-auto" role="img" aria-labelledby="skill-graph-title">
        <title id="skill-graph-title">{locale === "ky" ? "Математика боюнча темалардын картасы: бөлчөктөрдөн жана даражалардан квадраттык теңдемелерге чейин" : "Карта тем по математике: от дробей и степеней к квадратным уравнениям"}</title>
        {skills.flatMap((s) =>
            s.prerequisites.map((p) => {
                const from = position.get(p)!;
                const to = position.get(s.id)!;
                const x1 = from.x + NODE_W, y1 = from.y + NODE_H / 2, x2 = to.x, y2 = to.y + NODE_H / 2;
                const on = highlighted.has(`${p}>${s.id}`);
                return (
                    <path
                        key={`${p}>${s.id}`}
                        d={`M ${x1} ${y1} C ${x1 + 24} ${y1}, ${x2 - 24} ${y2}, ${x2} ${y2}`}
                        className={on ? "stroke-pen" : "stroke-pencil/50"}
                        strokeWidth={on ? 2.5 : 1.5}
                        fill="none"
                    />
                );
            }),
        )}
        {skills.map((s) => {
            const { x, y } = position.get(s.id)!;
            const on = highlightedNodes.has(s.id);
            return (
                <g key={s.id}>
                    <rect x={x} y={y} width={NODE_W} height={NODE_H} rx={2} className={`fill-sheet ${on ? "stroke-pen" : "stroke-rule"}`} strokeWidth={on ? 2 : 1.5} />
                    <text x={x + NODE_W / 2} y={y + NODE_H / 2} textAnchor="middle" dominantBaseline="central" className="fill-graphite" fontSize={17} fontWeight={on ? 600 : 400}>
                        {localize(s.title, locale)}
                    </text>
                </g>
            );
        })}
        {(() => {
            const f = position.get("factoring")!;
            return (
                <text x={f.x + NODE_W / 2} y={f.y + NODE_H + 24} textAnchor="middle" className="fill-redpen" fontSize={15}>
                    {locale === "ky" ? "каталардын көп кездешүүчү булагы" : "частый источник ошибок"}
                </text>
            );
        })()}
    </svg>
);

const SkillGraph = async () => {
    const l = await getLocalize();
    const t = (ru: string, ky: string) => l(L(ru, ky));
    return (
    <Section
        tinted
        title={t("Темы связаны между собой", "Темалар бири-бири менен байланышкан")}
        lead={t("Если не получаются квадратные уравнения, причина часто не в них, а в разложении на множители или в степенях. Система замечает это по ошибкам и предлагает сначала повторить базовую тему.", "Квадраттык теңдемелер чыкпаса, себеби көбүнчө аларда эмес, көбөйтүүчүлөргө ажыратууда же даражаларда болот. Система муну каталар боюнча байкап, адегенде базалык теманы кайталоону сунуштайт.")}
    >
        <figure>
            <div className="hidden md:block border border-rule bg-sheet p-5">
                <Diagram locale={l.locale} />
            </div>

            <ol className="md:hidden border border-rule divide-y divide-rule">
                {[...skills].sort((a, b) => depthOf(a) - depthOf(b)).map((s) => (
                    <li key={s.id} className="px-4 py-3">
                        <p className={`font-semibold ${highlightedNodes.has(s.id) ? "text-pen" : "text-graphite"}`}>{l(s.title)}</p>
                        <p className="text-sm text-pencil">
                            {s.prerequisites.length === 0
                                ? t("Базовая тема", "Базалык тема")
                                : `${t("Опирается на", "Таянат")}: ${s.prerequisites.map((p) => l(byId.get(p)!.title)).join(", ")}`}
                        </p>
                    </li>
                ))}
            </ol>

            <figcaption className="mt-3 text-sm text-pencil">
                <span className="font-semibold text-gold">{t("Рис. 3.", "3-сүрөт.")}</span>{" "}
                {t("Зависимости между темами курса математики. Выделена цепочка, на которую опираются квадратные уравнения.", "Математика курсунун темаларынын ортосундагы көз карандылыктар. Квадраттык теңдемелер таянган чынжыр белгиленген.")}
            </figcaption>
        </figure>
    </Section>
    );
};

export default SkillGraph;
