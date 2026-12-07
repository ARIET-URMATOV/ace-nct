"""ЕГЭ task 13: read the equation and the segment from the statement; find all roots numerically."""
import mpmath
import sympy as sp

from latex import formulas
from plain import equation, segment, x

mpmath.mp.dps = 30
EPS = mpmath.mpf(10) ** -15


def defined_value(F, t):
    try:
        v = F(t)
    except (ZeroDivisionError, ValueError, OverflowError):
        return None
    if isinstance(v, mpmath.mpc):
        if abs(v.imag) > EPS:
            return None
        v = v.real
    if not mpmath.isfinite(v):
        return None
    return v


def minimise(F, a, b):
    """Golden-section search for the minimum of |F| on [a, b]."""
    g = (mpmath.sqrt(5) - 1) / 2
    c, d = b - g * (b - a), a + g * (b - a)
    fc, fd = abs(defined_value(F, c) or mpmath.inf), abs(defined_value(F, d) or mpmath.inf)
    for _ in range(220):
        if fc < fd:
            b, d, fd = d, c, fc
            c = b - g * (b - a)
            fc = abs(defined_value(F, c) or mpmath.inf)
        else:
            a, c, fc = c, d, fd
            d = a + g * (b - a)
            fd = abs(defined_value(F, d) or mpmath.inf)
    return (a + b) / 2


def roots(expression, lo, hi, samples=6000):
    F = sp.lambdify(x, expression, "mpmath")
    lo, hi = mpmath.mpf(sp.N(lo, 40)), mpmath.mpf(sp.N(hi, 40))
    pts = [lo + (hi - lo) * i / samples for i in range(samples + 1)]
    vals = [defined_value(F, t) for t in pts]
    found = []
    for i, t in enumerate(pts):
        v = vals[i]
        if v is None:
            continue
        left = vals[i - 1] if i > 0 else None
        right = vals[i + 1] if i < samples else None
        is_min = (left is None or abs(v) <= abs(left)) and (right is None or abs(v) <= abs(right))
        sign_change = right is not None and v * right < 0
        if not (is_min or sign_change):
            continue
        a, b = pts[max(i - 1, 0)], pts[min(i + 1, samples)]
        r = minimise(F, a, b)
        r = min(max(r, lo), hi)
        for candidate in (r, lo, hi):
            val = defined_value(F, candidate)
            scale = max(1, max(abs(w) for w in vals if w is not None))
            # A root lies inside the domain: the function is defined on both sides of it
            # (near the edge of a root's domain a fraction can tend to zero without a root).
            interior = all(defined_value(F, candidate + d) is not None for d in (mpmath.mpf(10) ** -10, -mpmath.mpf(10) ** -10))
            if val is not None and interior and abs(val) < mpmath.mpf(10) ** -12 * scale:
                if all(abs(candidate - f) > mpmath.mpf(10) ** -8 for f in found):
                    found.append(candidate)
                break
    return sorted(found)


def solve_on_segment(task):
    eq_tex, seg_tex = formulas(task["prompt"])[:2]
    left, right = equation(eq_tex)
    lo, hi = segment(seg_tex)
    return "set", [sp.Float(str(r), 25) for r in roots(left - right, lo, hi)]


solve_on_segment.reads_task = True

SOLVERS = {"trig-roots": solve_on_segment, "real-roots": solve_on_segment}
