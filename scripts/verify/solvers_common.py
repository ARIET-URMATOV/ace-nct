import sympy as sp

x, y, t, a, k, m = sp.symbols("x y t a k m", real=True)


def R(value):
    """Exact number from the statement: 2.5 → 5/2."""
    if isinstance(value, list):
        return [R(v) for v in value]
    # An exact fraction from the decimal as written (nsimplify could invent a strange "simpler" form).
    return sp.Rational(str(value))


def only(values, what="answer"):
    """The statement must determine exactly one answer."""
    values = list(dict.fromkeys(sp.nsimplify(v) for v in values))
    if len(values) != 1:
        raise ValueError(f"expected one {what}, got {values}")
    return values[0]


def real_roots(equation, symbol, condition=lambda v: True):
    roots = sp.solve(equation, symbol)
    return [r for r in roots if r.is_real and condition(r)]


def fields(*values):
    return "fields", [sp.nsimplify(v) for v in values]
