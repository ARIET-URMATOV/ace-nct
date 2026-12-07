"""Sandan (olympiad): every answer found by exhaustive search, not by the generator's formula."""
from functools import lru_cache
from itertools import product
from math import gcd

import sympy as sp


def F(v):
    return "fields", [sp.Integer(v)]


def power_remainder(p):
    g = p["given"]
    a, n, b, k, m = (sp.Integer(g[x]) for x in "anbkm")
    return F((a ** n + b ** k) % m)  # exact big integers


def divisors(p):
    ds = sp.divisors(p["given"]["N"])
    return F(len([d for d in ds if d % 2 == 0]) if p["even"] else len(ds))


def linear(p):
    a, b, c = (p["given"][x] for x in "abc")
    return F(sum(1 for x in range(c // a + 1) for y in range(c // b + 1) if a * x + b * y == c))


def gcd_lcm(p):
    g, l = p["given"]["g"], p["given"]["l"]
    ds = sp.divisors(l)
    return F(sum(1 for a in ds for b in ds if a <= b and gcd(a, b) == g and sp.ilcm(a, b) == l))


def pigeonhole(p):
    k, counts = p["given"]["k"], p["counts"]
    # The largest draw with no colour k times, over every way of drawing; one more ball forces it.
    worst = max(sum(x) for x in product(*(range(c + 1) for c in counts)) if all(v < k for v in x))
    return F(worst + 1)


def kings(p):
    n = p["given"]["n"]
    rows = [m for m in range(1 << n) if m & (m << 1) == 0]
    best = {m: bin(m).count("1") for m in rows}
    for _ in range(n - 1):
        best = {m: bin(m).count("1") + max(v for q, v in best.items() if not (q & m or q & (m << 1) or q & (m >> 1))) for m in rows}
    return F(max(best.values()))


def paths(p):
    m, n, bx, by = (p["given"][x] for x in ("m", "n", "bx", "by"))
    ways = [[0] * (n + 1) for _ in range(m + 1)]
    for x in range(m + 1):
        for y in range(n + 1):
            if (x, y) == (bx, by):
                continue
            ways[x][y] = 1 if x == y == 0 else (ways[x - 1][y] if x else 0) + (ways[x][y - 1] if y else 0)
    return F(ways[m][n])


def digit_sum(p):
    d, S = p["digits"], p["given"]["S"]
    return F(sum(1 for x in range(10 ** (d - 1), 10 ** d) if sum(map(int, str(x))) == S))


# ── yes/no: the truth is found by search, then exactly one option must say it ──

def yes_no(task, truth):
    idx = [i for i, o in enumerate(task["options"]) if o.startswith("Да") == truth]
    return "choice-index", idx


def domino(task):
    p = task["problem"]
    n = p["given"]["n"]
    free = {(r, c) for r in range(1, n + 1) for c in range(1, n + 1)} - {tuple(x) for x in p["removed"]}

    # A tiling is a perfect matching between neighbouring free cells (found by augmenting paths).
    cells = sorted(free)
    left = [c for c in cells if sum(c) % 2 == 0]
    match = {}

    def augment(c, seen):
        for o in ((c[0] + 1, c[1]), (c[0] - 1, c[1]), (c[0], c[1] + 1), (c[0], c[1] - 1)):
            if o in free and o not in seen:
                seen.add(o)
                if o not in match or augment(match[o], seen):
                    match[o] = c
                    return True
        return False

    matched = sum(1 for c in left if augment(c, set()))
    return yes_no(task, 2 * matched == len(cells))


def friends(task):
    n, k = task["problem"]["given"]["n"], task["problem"]["given"]["k"]
    # Havel–Hakimi: join the vertex of largest remaining degree to the next ones; it succeeds
    # exactly when a graph with these degrees exists.
    degrees = [k] * n
    while True:
        degrees.sort(reverse=True)
        d = degrees.pop(0)
        if d == 0:
            return yes_no(task, True)
        if d > len(degrees):
            return yes_no(task, False)
        for i in range(d):
            degrees[i] -= 1
            if degrees[i] < 0:
                return yes_no(task, False)


def difference(task):
    n, target = task["problem"]["given"]["n"], task["problem"]["given"]["target"]

    @lru_cache(maxsize=None)
    def finals(state):
        if len(state) == 1:
            return frozenset(state)
        out = set()
        for i in range(len(state)):
            for j in range(i + 1, len(state)):
                rest = state[:i] + state[i + 1:j] + state[j + 1:] + (abs(state[i] - state[j]),)
                out |= finals(tuple(sorted(rest)))
        return frozenset(out)

    return yes_no(task, target in finals(tuple(range(1, n + 1))))


for f in (domino, friends, difference):
    f.reads_task = True

SOLVERS = {
    "sandan-power-remainder": power_remainder, "sandan-divisors": divisors, "sandan-linear": linear,
    "sandan-gcd-lcm": gcd_lcm, "sandan-pigeonhole": pigeonhole, "sandan-kings": kings,
    "sandan-paths": paths, "sandan-digit-sum": digit_sum,
    "sandan-domino": domino, "sandan-friends": friends, "sandan-difference": difference,
}
