"""ЕГЭ task 19: exhaustive search from the statement data; the marked option must state the result."""
from math import gcd

from latex import formulas  # noqa: F401  (kept for a uniform interface)


def triple_text(a, b, c):
    return f"а) {'да' if a else 'нет'}; б) {'да' if b else 'нет'}; в) {c}"


def products(p):
    g = p["given"]
    lo, hi = g["lo"], g["hi"]
    best_size, sums4 = 0, []

    def walk(chosen, start):
        nonlocal best_size
        best_size = max(best_size, len(chosen))
        if len(chosen) == 4:
            sums4.append(sum(chosen))
        for n in range(start, hi):
            if all(lo < m * n < hi for m in chosen):
                walk(chosen + [n], n + 1)

    walk([], 1)
    c = min(sums4) if p["ask"] == "min" else max(sums4)
    return best_size >= g["k1"], best_size >= g["k2"], c


def coins(p):
    g = p["given"]
    m, n, T = g["m"], g["n"], g["T"]

    def reachable(ones):
        return {2 * i + 5 * j + k for i in range(m + 1) for j in range(n + 1) for k in range(ones + 1)}

    base = reachable(0)
    need = 0
    while not all(s in reachable(need) for s in range(1, T + 1)):
        need += 1
    return g["s1"] in base, g["s2"] in base, need


def stones(p):
    g = p["given"]
    total = g["p"] * g["u"] + g["q"] * g["w"]
    diffs = {abs(total - 2 * (i * g["u"] + j * g["w"])) for i in range(g["p"] + 1) for j in range(g["q"] + 1)}
    return g["D"] in diffs, 0 in diffs, min(d for d in diffs if d > 0)


def boxes(p):
    g = p["given"]
    start = (g["x"], g["y"], 0)
    seen, stack = {start}, [start]
    while stack:
        s = stack.pop()
        for to in range(3):
            i, j = [k for k in range(3) if k != to]
            if s[i] and s[j]:
                t = list(s)
                t[i] -= 1
                t[j] -= 1
                t[to] += 2
                t = tuple(t)
                if t not in seen:
                    seen.add(t)
                    stack.append(t)
    S = g["S"]
    third = max(z for (a, b, z) in seen if a == 1)
    return (g["a1"], g["b1"], g["c1"]) in seen, (0, 0, S) in seen, third


def run(fn):
    def solve(task):
        truth = triple_text(*fn(task["problem"]))
        return "choice-index", [i for i, o in enumerate(task["options"]) if o == truth]
    solve.reads_task = True
    return solve


SOLVERS = {"ege19-products": run(products), "ege19-coins": run(coins), "ege19-stones": run(stones), "ege19-boxes": run(boxes)}
