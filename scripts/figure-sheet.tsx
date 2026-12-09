/**
 * A contact sheet of task drawings for review: bun scripts/figure-sheet.tsx [seed] [type-id regex] [out.html]
 */
import { renderToStaticMarkup } from "react-dom/server";
import { writeFileSync } from "node:fs";
import { nidanTasks } from "@/entities/content/generators/nidan";
import { sandanTasks } from "@/entities/content/generators/sandan";
import { DrawingView } from "@/shared/ui/DrawingView";
const seed = Number(process.argv[2] ?? 12345);
const filter = new RegExp(process.argv[3] ?? ".");
const cells: string[] = [];
const missing: string[] = [];
for (const t of [...nidanTasks, ...sandanTasks].filter((t) => filter.test(t.id))) {
    const q = t.generate!(seed);
    if (!q.drawing) { if (/^(oge23|oge24|oge25|ege14|ege17)/.test(t.id)) missing.push(t.id); continue; }
    cells.push(`<div class="c"><b>${t.id}</b>${renderToStaticMarkup(<DrawingView drawing={q.drawing} label={t.id} />)}</div>`);
}
writeFileSync(process.argv[4] ?? "sheet.html", `<!doctype html><meta charset=utf8><style>
:root{--graphite:#1A1F1D;--pencil:#555E5A;--rule:#D8DDDA;--pen:#0B5D3B;--sheet:#fff}
body{font-family:sans-serif;margin:8px;display:grid;grid-template-columns:repeat(5,1fr);gap:6px}
.c{border:1px solid #ddd;padding:4px;font-size:11px} svg{width:100%;height:auto;max-height:300px} .font-serif{font-family:serif}
</style>${cells.join("")}`);
console.log("figures:", cells.length, "missing:", missing);
