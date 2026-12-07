import { describe, expect, it } from "vitest";
import { safeNext } from "./AuthForm";

describe("safeNext", () => {
    const origin = "https://acenct.com";
    it.each([
        ["/review", "/review"],
        ["/tasks/oge21-river?x=1#a", "/tasks/oge21-river?x=1#a"],
        [null, "/subjects"],
        ["https://evil.com", "/subjects"],
        ["//evil.com", "/subjects"],
        ["/\\evil.com", "/subjects"],
        ["/\\/evil.com", "/subjects"],
        ["javascript:alert(1)", "/subjects"],
    ])("%j → %j", (next, expected) => {
        expect(safeNext(next, origin)).toBe(expected);
    });
});
