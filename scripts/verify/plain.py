"""
LaTeX → sympy for the formulas our task statements use: \\dfrac, \\sqrt, \\sin, \\cos, \\log_b,
powers, \\pi, \\left(…\\right). A tiny converter to plain notation, parsed by sympy with
implicit multiplication ("2x", "sin 2x").
"""
import re

import sympy as sp
from sympy.parsing.sympy_parser import convert_xor, implicit_multiplication_application, parse_expr, standard_transformations

TRANSFORMS = standard_transformations + (implicit_multiplication_application, convert_xor)
x = sp.Symbol("x", real=True)
a = sp.Symbol("a", real=True)


def group(s, i):
    """The {…} group starting at s[i] == '{': (inside, index after it)."""
    assert s[i] == "{", s[i:]
    depth = 0
    for j in range(i, len(s)):
        if s[j] == "{":
            depth += 1
        elif s[j] == "}":
            depth -= 1
            if depth == 0:
                return s[i + 1:j], j + 1
    raise ValueError("unbalanced braces")


def paren(s, i):
    """The (…) group starting at s[i] == '(': (inside, index after it)."""
    depth = 0
    for j in range(i, len(s)):
        if s[j] == "(":
            depth += 1
        elif s[j] == ")":
            depth -= 1
            if depth == 0:
                return s[i + 1:j], j + 1
    raise ValueError("unbalanced parentheses")


def convert(s):
    s = s.replace("\\left(", "(").replace("\\right)", ")").replace("\\left[", "[").replace("\\right]", "]")
    s = re.sub(r"\|([^|]+)\|", r"Abs(\1)", s)
    s = s.replace("\\dfrac", "\\frac").replace("{,}", ".")
    # Decimals become exact fractions: 6.75 → (675/100).
    s = re.sub(r"(\d+)\.(\d+)", lambda m: f"({int(m.group(1) + m.group(2))}/{10 ** len(m.group(2))})", s).replace("−", "-").replace("\\cdot", "*").replace("\\,", "")
    out, i = [], 0
    while i < len(s):
        if s.startswith("\\frac", i):
            a, i = group(s, i + 5)
            b, i = group(s, i)
            out.append(f"(({convert(a)})/({convert(b)}))")
        elif s.startswith("\\sqrt", i):
            a, i = group(s, i + 5)
            out.append(f"sqrt({convert(a)})")
        elif s.startswith("\\log_", i):
            base, i = group(s, i + 5)
            power = None
            if s.startswith("^", i):
                power, i = group(s, i + 1)
            if s.startswith("(", i):
                arg, i = paren(s, i)
            else:
                m = re.match(r"\s*([\d.]+|\\frac\{[^}]*\}\{[^}]*\})", s[i:])
                arg, i = m.group(1), i + m.end()
            term = f"log({convert(arg)}, {convert(base)})"
            out.append(f"({term})**({convert(power)})" if power else term)
        elif s.startswith("^{", i):
            a, i = group(s, i + 1)
            out.append(f"**({convert(a)})")
        elif s.startswith("\\sin", i) or s.startswith("\\cos", i):
            out.append(" " + s[i + 1:i + 4] + " ")
            i += 4
        elif s.startswith("\\pi", i):
            out.append(" pi ")
            i += 3
        else:
            out.append(s[i])
            i += 1
    return "".join(out)


def expr(tex):
    return parse_expr(convert(tex), local_dict={"x": x, "a": a, "pi": sp.pi, "sqrt": sp.sqrt, "log": sp.log, "sin": sp.sin, "cos": sp.cos, "Abs": sp.Abs}, transformations=TRANSFORMS)


RELATIONS = {"\\ge": ">=", "\\le": "<=", ">": ">", "<": "<"}


def inequality(tex):
    """"left \\ge right" → (left, relation, right)."""
    for token, rel in RELATIONS.items():
        if token in tex:
            left, right = tex.split(token)
            return expr(left), rel, expr(right)
    raise ValueError(f"no relation in {tex}")


def equation(tex):
    left, right = tex.split("=")
    return expr(left), expr(right)


def segment(tex):
    """"\\left[a; b\\right]" → (a, b)."""
    inner = tex.replace("\\left[", "[").replace("\\right]", "]").strip()
    a, b = inner[1:-1].split(";")
    return expr(a), expr(b)


def interval_set(tex):
    """An answer in school notation, "(−\\infty; 2] \\cup \\{5; 7\\}", with ends of any form we write."""
    tex = tex.strip()
    if tex == "\\varnothing":
        return sp.S.EmptySet
    result = sp.S.EmptySet
    for part in tex.split("\\cup"):
        part = part.strip()
        if part.startswith("\\{"):
            result = sp.Union(result, sp.FiniteSet(*[sp.nsimplify(expr(v)) for v in part[2:-2].split(";")]))
            continue
        left_open, right_open = part[0] == "(", part[-1] == ")"
        low, high = [s.strip() for s in part[1:-1].split(";")]
        lo = -sp.oo if low == "-\\infty" else expr(low)
        hi = sp.oo if high in ("+\\infty", "\\infty") else expr(high)
        result = sp.Union(result, sp.Interval(lo, hi, left_open, right_open))
    return result
