import type { Drawing, Shape } from "@/entities/content/model/types";

/**
 * Renders a task drawing as SVG. Coordinates are the drawing's own (y up); the picture is
 * scaled to fit and uses the site's colours, so it follows the light and dark themes.
 */

const WIDTH = 480;
const PAD = 28;
/** Tall graphs are squeezed vertically so they stay readable; figures keep their true shape. */
const MAX_HEIGHT = 560;

const OFFSET: Record<string, [number, number]> = {
    n: [0, -10], s: [0, 18], e: [10, 5], w: [-10, 5],
    ne: [8, -8], nw: [-8, -8], se: [8, 16], sw: [-8, 16],
};
const ANCHOR: Record<string, "start" | "middle" | "end"> = {
    n: "middle", s: "middle", e: "start", w: "end", ne: "start", nw: "end", se: "start", sw: "end",
};

export const DrawingView = ({ drawing, label }: { drawing: Drawing; label: string }) => {
    const [x0, y0, x1, y1] = drawing.view;
    const scale = (WIDTH - 2 * PAD) / (x1 - x0);
    const yScale = drawing.axes ? Math.min(scale, (MAX_HEIGHT - 2 * PAD) / (y1 - y0)) : scale;
    const height = (y1 - y0) * yScale + 2 * PAD;
    const X = (x: number) => PAD + (x - x0) * scale;
    const Y = (y: number) => height - PAD - (y - y0) * yScale;
    const clipId = `clip-${x0}-${y0}-${x1}-${y1}`.replace(/\./g, "_");
    const path = (points: [number, number][], closed?: boolean) =>
        points.map(([x, y], i) => `${i ? "L" : "M"}${X(x).toFixed(1)},${Y(y).toFixed(1)}`).join("") + (closed ? "Z" : "");

    const ticks = (from: number, to: number) => {
        const out: number[] = [];
        for (let v = Math.ceil(from); v <= Math.floor(to); v++) out.push(v);
        return out;
    };
    const nice = (raw: number) => [1, 2, 5, 10, 20, 25, 50].find((n) => n >= raw) ?? 100;
    const step = nice(28 / scale);
    const yStep = nice(22 / yScale);

    const shape = (s: Shape, i: number) => {
        switch (s.kind) {
            case "line":
                return <path key={i} d={path(s.points, s.closed)} fill="none" stroke={s.accent ? "var(--pen)" : "var(--graphite)"} strokeWidth={s.accent ? 2.25 : 1.6} strokeDasharray={s.dashed ? "6 5" : undefined} strokeLinejoin="round" strokeLinecap="round" />;
            case "circle":
                return <circle key={i} cx={X(s.centre[0])} cy={Y(s.centre[1])} r={s.r * scale} fill="none" stroke={s.accent ? "var(--pen)" : "var(--graphite)"} strokeWidth={1.6} strokeDasharray={s.dashed ? "6 5" : undefined} />;
            case "point": {
                const place = s.place ?? "ne";
                return (
                    <g key={i}>
                        <circle cx={X(s.at[0])} cy={Y(s.at[1])} r={s.open ? 3.6 : 3} fill={s.open ? "var(--sheet, white)" : "var(--graphite)"} stroke="var(--graphite)" strokeWidth={1.4} />
                        {s.label && (
                            <text x={X(s.at[0]) + OFFSET[place][0]} y={Y(s.at[1]) + OFFSET[place][1]} textAnchor={ANCHOR[place]} className="font-serif italic" fontSize={17} fill="var(--graphite)">{s.label}</text>
                        )}
                    </g>
                );
            }
            case "text":
                return <text key={i} x={X(s.at[0])} y={Y(s.at[1])} textAnchor="middle" dominantBaseline="middle" className="font-serif" fontSize={15} fill="var(--pencil)">{s.text}</text>;
            case "cell":
                return <rect key={i} x={X(s.at[0])} y={Y(s.at[1] + 1)} width={scale} height={scale}
                    fill={s.fill === "cut" ? "var(--graphite)" : s.fill === "accent" ? "var(--pen)" : "var(--rule)"} opacity={s.fill === "accent" ? 0.35 : 1} />;
        }
    };

    return (
        <figure className="my-2">
            <svg viewBox={`0 0 ${WIDTH} ${height.toFixed(0)}`} role="img" aria-label={label} className="w-full max-w-[480px] h-auto">
                {drawing.grid && (
                    <g stroke="var(--rule)" strokeWidth={1}>
                        {ticks(x0, x1).filter((v) => v % step === 0).map((v) => <line key={`gx${v}`} x1={X(v)} x2={X(v)} y1={Y(y0)} y2={Y(y1)} />)}
                        {ticks(y0, y1).filter((v) => v % yStep === 0).map((v) => <line key={`gy${v}`} y1={Y(v)} y2={Y(v)} x1={X(x0)} x2={X(x1)} />)}
                    </g>
                )}
                {drawing.axes && (
                    <g stroke="var(--pencil)" strokeWidth={1.2} fill="var(--pencil)" fontSize={12}>
                        <line x1={X(x0)} x2={X(x1)} y1={Y(0)} y2={Y(0)} />
                        <line x1={X(0)} x2={X(0)} y1={Y(y0)} y2={Y(y1)} />
                        <path d={`M${X(x1)},${Y(0)}l-8,-4v8z M${X(0)},${Y(y1)}l-4,8h8z`} stroke="none" />
                        {ticks(x0, x1 - 0.5).filter((v) => v !== 0 && v % step === 0).map((v) => <text key={`tx${v}`} x={X(v)} y={Y(0) + 15} textAnchor="middle" stroke="none">{v}</text>)}
                        {ticks(y0, y1 - 0.5).filter((v) => v !== 0 && v % yStep === 0).map((v) => <text key={`ty${v}`} x={X(0) - 6} y={Y(v) + 4} textAnchor="end" stroke="none">{v}</text>)}
                        <text x={X(x1) - 4} y={Y(0) - 8} textAnchor="end" stroke="none" className="font-serif italic" fontSize={15}>x</text>
                        <text x={X(0) + 8} y={Y(y1) + 12} stroke="none" className="font-serif italic" fontSize={15}>y</text>
                    </g>
                )}
                <defs><clipPath id={clipId}><rect x={PAD - 6} y={PAD - 6} width={WIDTH - 2 * PAD + 12} height={height - 2 * PAD + 12} /></clipPath></defs>
                <g clipPath={`url(#${clipId})`}>{drawing.shapes.filter((s) => s.kind !== "point" && s.kind !== "text").map(shape)}</g>
                {drawing.shapes.map((s, i) => (s.kind === "point" || s.kind === "text" ? shape(s, i) : null))}
            </svg>
        </figure>
    );
};
