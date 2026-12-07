"""Equations with a parameter: count the roots in x for many values of a; compare with every option."""
import mpmath
import sympy as sp

from latex import formulas
from plain import a, equation, interval_set, x

mpmath.mp.dps = 30
t = sp.Symbol("t", positive=True)
TOL = mpmath.mpf(10) ** -18


def to_polynomial_in_t(expr):
    """b^x terms → powers of t = b0^x for the smallest base b0; None if there are none."""
    expr = sp.expand_power_exp(sp.expand(expr))
    bases = sorted({p.base for p in expr.atoms(sp.Pow) if p.exp.has(x) and p.base.is_number}, key=float)
    if not bases:
        return None
    b0 = bases[0]
    def swap(p):
        k = sp.nsimplify(sp.log(p.base) / sp.log(b0)) * sp.simplify(p.exp / x)
        return t ** k
    return expr.replace(lambda e: e.is_Pow and e.exp.has(x) and e.base.is_number, swap), b0


def count_roots(expr):
    """Distinct real roots in x of expr = 0 (expr has no parameter left)."""
    as_t = to_polynomial_in_t(expr)
    if as_t is not None:
        poly_t, _ = as_t
        numerator = sp.numer(sp.together(poly_t))
        # Exact real roots (coefficients are rational at every sampled a); t = b0^x must be positive.
        return len({r for r in sp.real_roots(sp.Poly(sp.expand(numerator), t)) if r > 0})
    abs_terms = list(expr.atoms(sp.Abs))
    candidates = []
    for signs in range(2 ** len(abs_terms)):
        replaced = expr
        for i, term in enumerate(abs_terms):
            s = 1 if signs >> i & 1 else -1
            replaced = replaced.subs(term, s * term.args[0])
        numerator = sp.numer(sp.together(replaced))
        if numerator.free_symbols == set():
            continue
        candidates += sp.real_roots(sp.Poly(sp.expand(numerator), x))
    F = sp.lambdify(x, expr, "mpmath")
    den = sp.lambdify(x, sp.denom(sp.together(expr)), "mpmath")
    found = []
    for r in candidates:
        r = mpmath.mpf(sp.N(r, 30))
        try:
            if abs(den(r)) < TOL or abs(F(r)) > mpmath.mpf(10) ** -15:
                continue
        except (ZeroDivisionError, ValueError):
            continue
        if all(abs(r - f) > mpmath.mpf(10) ** -10 for f in found):
            found.append(r)
    return len(found)


def param_count(task):
    left, right = equation(next(f for f in formulas(task["prompt"]) if "=" in f))
    expr = left - right
    wanted = set(task["problem"]["counts"])
    sets = [interval_set(formulas(o)[0]) for o in task["options"]]
    ends = set()
    for s in sets:
        if s != sp.S.EmptySet:
            ends |= {b for b in s.boundary if b.is_finite}
    samples = [sp.Rational(i, 3) for i in range(-60, 61)] + [sp.Integer(v) for v in (-200, 200)]
    for e in ends:
        samples += [e, e + sp.Rational(1, 10**6), e - sp.Rational(1, 10**6)]
    truth = [count_roots(expr.subs(a, v)) in wanted for v in samples]
    matching = [i for i, s in enumerate(sets) if all(bool(s.contains(v)) == tr for v, tr in zip(samples, truth))]
    return "choice-index", matching


param_count.reads_task = True

SOLVERS = {"param-count": param_count}
