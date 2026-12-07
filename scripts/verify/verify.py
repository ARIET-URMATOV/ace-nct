"""
Independent check of generated tasks.

The generators in src/entities/content/generators compute their own answers. This script
re-solves every task from its statement data (`problem`) with sympy, without looking at the
generator's arithmetic, and compares. A task whose answer differs is rejected.

    python3 scripts/verify/verify.py tasks.jsonl > verdicts.jsonl

Input lines:  {"id", "prompt", "options", "problem": {"solver", ...}, "answer": {...}}
Output lines: {"id", "ok", "expected", "got", "error"}
"""

import json
import sys

import sympy as sp

from solvers import SOLVERS

TOL = sp.Rational(1, 10**9)


def close(a, b):
    """Numeric comparison at 30 digits; exact sympy values are evaluated, floats are taken as they are."""
    av, bv = sp.N(sp.sympify(a), 30), sp.N(sp.sympify(b), 30)
    return abs(av - bv) <= TOL * max(1, abs(bv))


def same_numbers(expected, got, ordered):
    if len(expected) != len(got):
        return False
    if ordered:
        return all(close(e, g) for e, g in zip(expected, got))
    rest = list(got)
    for e in expected:
        match = next((g for g in rest if close(e, g)), None)
        if match is None:
            return False
        rest.remove(match)
    return True


def parse_choice(text):
    return sp.sympify(text, locals={"oo": sp.oo, "Interval": sp.Interval, "Union": sp.Union, "FiniteSet": sp.FiniteSet, "EmptySet": sp.S.EmptySet, "pi": sp.pi, "sqrt": sp.sqrt})


def same_set(a, b):
    if isinstance(a, set) and isinstance(b, set):
        return len(a) == len(b) and all(any(close(p[0], q[0]) and close(p[1], q[1]) for q in b) for p in a)
    if isinstance(a, sp.Set) and isinstance(b, sp.Set):
        return sp.simplify(sp.Complement(a, b)) == sp.S.EmptySet and sp.simplify(sp.Complement(b, a)) == sp.S.EmptySet
    return a == b


def check(task):
    problem, answer = task["problem"], task["answer"]
    solver = SOLVERS[problem["solver"]]
    kind, value = solver(task) if getattr(solver, "reads_task", False) else solver(problem)

    if kind == "fields":
        got = [float(x) for x in answer["values"]]
        ok = same_numbers(value, got, ordered=True)
        return ok, [str(v) for v in value], got
    if kind == "set":
        got = [float(x) for x in answer["values"]]
        ok = same_numbers(value, got, ordered=False)
        return ok, sorted(str(v) for v in value), got
    if kind == "choice":
        # value: the true answer as a sympy object; exactly the marked option must equal it.
        choices = [parse_choice(c) for c in problem["choices"]]
        equal = [i for i, c in enumerate(choices) if same_set(c, value)]
        ok = equal == [answer["correct"]]
        return ok, str(value), {"correct": answer["correct"], "equal": equal}
    if kind == "choice-sets":
        # value: (truth, the set of each option as read from its text); only the marked one may match.
        truth, options = value
        equal = [i for i, o in enumerate(options) if same_set(o, truth)]
        ok = equal == [answer["correct"]]
        return ok, str(truth), {"correct": answer["correct"], "equal": equal, "options": [str(o) for o in options]}
    if kind == "choice-index":
        ok = value == [answer["correct"]]
        return ok, answer["correct"], {"matching": value}
    if kind == "claim":
        return bool(value), True, bool(value)
    raise ValueError(f"unknown result kind {kind}")


def main():
    path = sys.argv[1]
    bad = 0
    total = 0
    with open(path, encoding="utf-8") as lines:
        for line in lines:
            if not line.strip():
                continue
            task = json.loads(line)
            total += 1
            try:
                ok, expected, got = check(task)
                verdict = {"id": task["id"], "ok": ok, "expected": expected, "got": got}
            except Exception as error:  # a solver that cannot solve the task rejects it
                verdict = {"id": task["id"], "ok": False, "error": f"{type(error).__name__}: {error}"}
            if not verdict["ok"]:
                bad += 1
            print(json.dumps(verdict, ensure_ascii=False, default=str))
    print(f"verified {total - bad} of {total}", file=sys.stderr)
    sys.exit(1 if bad else 0)


if __name__ == "__main__":
    main()
