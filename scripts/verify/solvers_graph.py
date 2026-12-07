"""ОГЭ task 22: count common points of a graph and a line, for every value of the parameter."""
import re

import sympy as sp

from latex import formulas, number, interval_set, parse, x

k = sp.Symbol("k", real=True)


def condition(tex):
    """"x \\ge -4", "-2 \\le x \\le -1", "x < 3" → an interval."""
    tex = tex.strip().rstrip(".,").replace("\\geq", "\\ge").replace("\\leq", "\\le")
    m = re.fullmatch(r"(.+?)\s*(\\le|<)\s*x\s*(\\le|<)\s*(.+)", tex)
    if m:
        return sp.Interval(number(m.group(1)), number(m.group(4)), m.group(2) == "<", m.group(3) == "<")
    m = re.fullmatch(r"x\s*(\\ge|>|\\le|<)\s*(.+)", tex)
    op, bound = m.group(1), number(m.group(2))
    if op == "\\ge":
        return sp.Interval(bound, sp.oo)
    if op == ">":
        return sp.Interval.open(bound, sp.oo)
    if op == "\\le":
        return sp.Interval(-sp.oo, bound)
    return sp.Interval.open(-sp.oo, bound)


def pieces_of(prompt):
    tex = formulas(prompt)[0]
    tex = re.sub(r"^\s*y\s*=", "", tex)
    if "\\begin{cases}" in tex:
        body = re.search(r"\\begin\{cases\}(.*)\\end\{cases\}", tex, re.S).group(1)
        rows = [r for r in body.split("\\\\") if r.strip()]
        result = []
        for row in rows:
            expr, cond = row.split("&")
            result.append((parse(expr.strip().rstrip(",")), condition(cond)))
        return result
    return [(parse(tex), sp.Interval(-sp.oo, sp.oo))]


def real_zeros(expr):
    zeros = sp.solveset(expr, x, sp.S.Reals)
    if not isinstance(zeros, sp.FiniteSet):
        raise ValueError(f"cannot list the zeros of {expr}: {zeros}")
    return set(zeros)


def denominators(expr):
    return [node.base for node in sp.preorder_traversal(expr) if isinstance(node, sp.Pow) and node.exp.is_negative]


def defined(expr, point):
    value = expr.subs(x, point)
    return value.is_real is True and value.is_finite is True


class Graph:
    """The function as open sub-intervals, on each a rational function without modulus, plus single points."""

    def __init__(self, pieces, divide_by_x=False):
        self.parts = []  # (lo, hi, g)
        self.points = []  # (x0, value)
        self.divide_by_x = divide_by_x
        for expr, interval in pieces:
            breaks = set()
            for node in sp.preorder_traversal(expr):
                if isinstance(node, sp.Abs):
                    breaks |= real_zeros(node.args[0])
            for d in denominators(expr):
                breaks |= real_zeros(d)
            if divide_by_x:
                breaks.add(sp.Integer(0))
            lo, hi = interval.start, interval.end
            inner = sorted((b for b in breaks if lo < b < hi), key=float)
            cuts = [lo, *inner, hi]
            for a, b in zip(cuts, cuts[1:]):
                mid = (a + b) / 2 if a.is_finite and b.is_finite else (b - 1 if a == -sp.oo and b.is_finite else a + 1 if a.is_finite else sp.Integer(0))
                g = expr.replace(sp.Abs, lambda u: u if u.subs(x, mid) > 0 else -u)
                if divide_by_x:
                    g = g / x
                self.parts.append((a, b, sp.cancel(sp.together(g))))
            # Single points: cuts that belong to the interval and where the function is defined.
            for c in cuts:
                if c.is_finite and c in interval and defined(expr, c):
                    if divide_by_x and c == 0:
                        continue
                    value = expr.subs(x, c)
                    self.points.append((c, sp.nsimplify(value / c if divide_by_x else value)))
        # At x = 0 every line y = kx passes through the origin.
        self.origin = 0
        if divide_by_x:
            for expr, interval in pieces:
                if 0 in interval and defined(expr, 0) and sp.simplify(expr.subs(x, 0)) == 0:
                    self.origin = 1

    def count(self, m):
        found = set()
        for a, b, g in self.parts:
            numerator, _ = sp.fraction(sp.together(g - m))
            numerator = sp.expand(numerator)
            if numerator == 0:
                raise ValueError(f"constant piece equal to {m}")
            for r in sp.solve(numerator, x):
                if r.is_real and a < r < b and defined(g, r):
                    found.add(sp.nsimplify(r))
        for c, value in self.points:
            if sp.simplify(value - m) == 0:
                found.add(c)
        return len(found) + self.origin

    def critical(self):
        values = set()
        for a, b, g in self.parts:
            for end, side in ((a, "+"), (b, "-")):
                limit = sp.limit(g, x, end, side) if end.is_finite else sp.limit(g, x, end)
                if limit.is_finite and limit.is_real:
                    values.add(sp.nsimplify(limit))
            numerator, _ = sp.fraction(sp.together(sp.diff(g, x)))
            if sp.expand(numerator) != 0:
                for r in sp.solve(numerator, x):
                    if r.is_real and a < r < b:
                        values.add(sp.nsimplify(g.subs(x, r)))
        for _, value in self.points:
            values.add(value)
        return sorted(values, key=float)

    def where(self, wanted):
        cs = self.critical()
        tests = []
        if not cs:
            tests.append((sp.Interval(-sp.oo, sp.oo), sp.Integer(0)))
        else:
            tests.append((sp.Interval.open(-sp.oo, cs[0]), cs[0] - 1))
            for c, d in zip(cs, cs[1:]):
                tests.append((sp.Interval.open(c, d), (c + d) / 2))
            tests.append((sp.Interval.open(cs[-1], sp.oo), cs[-1] + 1))
            tests += [(sp.FiniteSet(c), c) for c in cs]
        result = sp.S.EmptySet
        for region, sample in tests:
            if self.count(sample) in wanted:
                result = sp.Union(result, region)
        return result

    def most(self):
        cs = self.critical()
        samples = list(cs) + [(c + d) / 2 for c, d in zip(cs, cs[1:])] + ([cs[0] - 1, cs[-1] + 1] if cs else [0])
        return max(self.count(s) for s in samples)


def graph(task):
    problem = task["problem"]
    g = Graph(pieces_of(task["prompt"]), divide_by_x=problem["line"] == "kx")
    if problem.get("ask") == "max":
        return "fields", [g.most()]
    truth = g.where(set(problem["counts"]))
    options = [interval_set(formulas(o)[0]) for o in task["options"]]
    return "choice-sets", (truth, options)


graph.reads_task = True

SOLVERS = {"graph": graph}
