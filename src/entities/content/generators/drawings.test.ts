import { describe, expect, it } from "vitest";
import { nidanTasks } from "./nidan";
import { sandanTasks } from "./sandan";
import { shodanMathTasks } from "./shodanMath";
import { SEEDS } from "./tsoomo/testkit";

/** Drawings are stored as JSON with the task: only finite numbers, and everything inside the view. */
const withDrawings = [...shodanMathTasks, ...nidanTasks, ...sandanTasks].filter((t) => t.generate && t.generate(SEEDS[0]).drawing);

describe("drawings", () => {
    it("exist", () => expect(withDrawings.length).toBeGreaterThan(0));

    it.each(withDrawings.map((t) => [t.id, t] as const))("%s: plain data, finite and in view", (_, type) => {
        const drawings = SEEDS.slice(0, 20).map((seed) => type.generate!(seed).drawing);
        // A builder may give up on data it cannot draw, but not often.
        expect(drawings.filter(Boolean).length).toBeGreaterThanOrEqual(16);
        for (const d of drawings) {
            if (!d) continue;
            expect(JSON.parse(JSON.stringify(d))).toEqual(d);
            const [x0, y0, x1, y1] = d.view;
            expect(x1).toBeGreaterThan(x0);
            expect(y1).toBeGreaterThan(y0);
            for (const s of d.shapes) {
                const pts = s.kind === "line" ? s.points : s.kind === "circle" ? [s.centre] : [s.at];
                for (const [x, y] of pts) {
                    expect(Number.isFinite(x) && Number.isFinite(y)).toBe(true);
                    if (s.kind === "point" || s.kind === "text") {
                        expect(x).toBeGreaterThanOrEqual(x0);
                        expect(x).toBeLessThanOrEqual(x1);
                    }
                }
            }
        }
    });
});
