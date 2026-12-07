"""Reading the formulas students see: from the statement LaTeX to sympy."""
import re

import sympy as sp
from sympy.parsing.latex import parse_latex

x, y, a, b = sp.symbols("x y a b", real=True)
SYMBOLS = {"x": x, "y": y, "a": a, "b": b}


def clean(tex):
    tex = tex.replace("\\dfrac", "\\frac").replace("{,}", ".").replace("−", "-")
    # Decimals become exact fractions: 4.5 → \frac{45}{10}.
    tex = re.sub(r"(\d+)\.(\d+)", lambda m: "\\frac{%s%s}{%s}" % (m.group(1), m.group(2), 10 ** len(m.group(2))), tex)
    tex = tex.replace("\\left", "").replace("\\right", "").replace("\\big", "").replace("\\Big", "")
    tex = re.sub(r"\\(ge|geq)\b", r"\\geq", tex)
    tex = re.sub(r"\\(le|leq)\b", r"\\leq", tex)
    # The parser wants an explicit product between "}" or ")" and "(": √11(x − 7), (x − 1)(x + 2).
    tex = re.sub(r"([}\)])\s*\(", r"\1\\cdot(", tex)
    # ...between a variable and "(": x(x + 1), not touching commands like \cdot(.
    tex = re.sub(r"(?<![\\a-zA-Z])([xyab])\s*\(", r"\1\\cdot(", tex)
    # ...and between a number and "(": 5(x + 3).
    tex = re.sub(r"(\d)\s*\(", r"\1\\cdot(", tex)
    return tex.strip().rstrip(".,")


def parse(tex):
    expr = parse_latex(clean(tex), backend="lark")
    # The parser creates its own symbols; use real ones so that sympy solves over the reals.
    return expr.subs({s: SYMBOLS[s.name] for s in expr.free_symbols if s.name in SYMBOLS})


def formulas(text):
    return re.findall(r"\$([^$]+)\$", text)


def cases(tex):
    """Equations of a system: \\begin{cases} e1, \\\\ e2. \\end{cases}"""
    body = re.search(r"\\begin\{cases\}(.*)\\end\{cases\}", tex, re.S).group(1)
    return [parse(part.strip().rstrip(".,")) for part in body.split("\\\\") if part.strip()]


def number(tex):
    """A number as written in an answer: "-3", "\\dfrac{3}{2}", "4 - \\sqrt{7}"."""
    return sp.nsimplify(parse(tex))


def interval_set(tex):
    """An answer in school notation: "(-\\infty; 2] \\cup \\{5\\}", "\\varnothing"."""
    tex = tex.strip()
    if tex == "\\varnothing":
        return sp.S.EmptySet
    result = sp.S.EmptySet
    for part in tex.split("\\cup"):
        part = part.strip()
        if part.startswith("\\{"):
            values = part[2:-2].split(";")
            result = sp.Union(result, sp.FiniteSet(*[number(v) for v in values]))
            continue
        left_open = part[0] == "("
        right_open = part[-1] == ")"
        low, high = [s.strip() for s in part[1:-1].split(";")]
        lo = -sp.oo if low == "-\\infty" else number(low)
        hi = sp.oo if high in ("+\\infty", "\\infty") else number(high)
        result = sp.Union(result, sp.Interval(lo, hi, left_open, right_open))
    return result


def pairs(text):
    """Solutions of a system as written in an option: "$(1; 4)$, $(-1; 4)$"."""
    found = set()
    for f in formulas(text):
        inner = f.strip()[1:-1]
        first, second = [s.strip() for s in inner.split(";")]
        found.add((number(first), number(second)))
    return found
