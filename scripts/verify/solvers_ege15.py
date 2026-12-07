"""Inequalities checked numerically: the true solution set must match the marked option point by point."""
import mpmath
import sympy as sp

from latex import formulas
from plain import inequality, interval_set, x

mpmath.mp.dps = 30
ZERO = mpmath.mpf(10) ** -18


def truth_at(F, rel, t):
    try:
        v = F(t)
    except (ZeroDivisionError, ValueError, OverflowError):
        return False
    if isinstance(v, mpmath.mpc):
        if abs(v.imag) > ZERO:
            return False
        v = v.real
    if not mpmath.isfinite(v):
        return False
    if abs(v) < ZERO:
        return rel in (">=", "<=")
    return v > 0 if rel in (">=", ">") else v < 0


def exact_truth(expression, rel, point):
    """At an end of an interval the value is computed exactly: a zero denominator is undefined, not huge."""
    value = sp.simplify(expression.subs(x, point))
    if value.has(sp.zoo, sp.nan, sp.oo, -sp.oo) or value.is_real is False:
        return False
    v = sp.N(value, 40)
    if not v.is_real:
        return False
    if abs(v) < sp.Float(10) ** -25:
        return rel in (">=", "<=")
    return bool(v > 0) if rel in (">=", ">") else bool(v < 0)


def inequality_numeric(task):
    left, rel, right = inequality(formulas(task["prompt"])[0])
    F = sp.lambdify(x, left - right, "mpmath")
    sets = [interval_set(formulas(o)[0]) for o in task["options"]]
    # Sample points: a grid, every end of every option (exactly and just beside it).
    ends = set()
    for s in sets:
        for b in s.boundary if s != sp.S.EmptySet else []:
            if b.is_finite:
                ends.add(b)
    points = [sp.Rational(i, 7) for i in range(-420, 421)] + [sp.Integer(i) for i in (-1000, 1000)]
    for e in ends:
        points += [e, e + sp.Rational(1, 10**7), e - sp.Rational(1, 10**7)]
    expression = left - right
    truth = [exact_truth(expression, rel, t) if t in ends else truth_at(F, rel, mpmath.mpf(sp.N(t, 40))) for t in points]
    matching = []
    for i, s in enumerate(sets):
        if all(bool(s.contains(t)) == tr for t, tr in zip(points, truth)):
            matching.append(i)
    return "choice-index", matching


inequality_numeric.reads_task = True

SOLVERS = {"inequality-numeric": inequality_numeric}
