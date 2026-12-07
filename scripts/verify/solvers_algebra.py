"""Algebra tasks: the formula is read from the statement and solved with sympy."""
import sympy as sp

from latex import cases, formulas, interval_set, pairs, parse, x, y, a, b


def is_real_number(value):
    value = sp.simplify(value)
    return value.is_finite is not False and value.is_real is True


def satisfies(relation, point):
    """Both sides defined and real at the point, and the relation holds there."""
    sides = [relation.lhs, relation.rhs]
    values = [sp.simplify(side.subs(point)) for side in sides]
    if not all(v.is_real and v.is_finite for v in values):
        return False
    return bool(sp.simplify(relation.func(*values)))


def equation(task):
    (tex,) = formulas(task["prompt"])
    eq = parse(tex)
    candidates = sp.solve(eq.lhs - eq.rhs, x)
    roots = {sp.nsimplify(r) for r in candidates if r.is_real and satisfies(eq, {x: r})}
    return "set", sorted(roots, key=lambda r: float(r))


def inequality(task):
    (tex,) = formulas(task["prompt"])
    relation = parse(tex)
    truth = sp.solveset(relation, x, sp.S.Reals)
    # solveset keeps the domain of fractions; double-check the ends against the original inequality.
    for point in truth.boundary:
        if point in truth and not satisfies(relation, {x: point}):
            raise ValueError(f"boundary {point} does not satisfy the inequality")
    options = [interval_set(formulas(o)[0]) for o in task["options"]]
    return "choice-sets", (truth, options)


def system(task):
    tex = task["prompt"]
    equations = cases(tex[tex.index("\\begin{cases}"):tex.index("\\end{cases}") + len("\\end{cases}")])
    solutions = sp.solve([e.lhs - e.rhs for e in equations], [x, y], dict=True)
    truth = {(sp.nsimplify(s[x]), sp.nsimplify(s[y])) for s in solutions
             if s[x].is_real and s[y].is_real and all(satisfies(e, s) for e in equations)}
    options = [pairs(o) for o in task["options"]]
    return "choice-sets", (truth, options)


def expression(task):
    target, condition = formulas(task["prompt"])
    target, condition = parse(target), parse(condition)
    solved_a = sp.solve(condition.lhs - condition.rhs, a)
    values = {sp.simplify(target.subs(a, s)) for s in solved_a}
    (value,) = values
    if value.free_symbols:
        raise ValueError(f"the value depends on {value.free_symbols}")
    return "fields", [value]


SOLVERS = {
    "equation": equation,
    "inequality": inequality,
    "system": system,
    "expression": expression,
}


for solver in SOLVERS.values():
    solver.reads_task = True
