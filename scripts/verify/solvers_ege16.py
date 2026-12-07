"""ЕГЭ task 16: each repayment schedule is simulated step by step; the unknown is solved for with sympy."""
import sympy as sp

from solvers_common import R, fields, only

u = sp.Symbol("u", real=True)


def yearly(S, rate, debts_after):
    """Payments of a yearly schedule: the debt grows by rate%, then drops to the next July value."""
    k = 1 + R(rate) / 100
    payments, debt = [], S
    for nxt in debts_after:
        payments.append(debt * k - nxt)
        debt = nxt
    return payments


def annuity(p):
    g = p["given"]
    k = 1 + R(g["rate"]) / 100
    n = p["years"]
    S, X = sp.symbols("S X")
    debt = S
    for _ in range(n):
        debt = debt * k - X
    eqs = [sp.Eq(debt, 0)]
    if p["ask"] == "total":
        eqs.append(sp.Eq(S, R(g["S"])))
    elif p["ask"] == "S":
        eqs.append(sp.Eq(n * X, R(g["total"])))
    else:
        eqs.append(sp.Eq(n * X - S, R(g["overpay"])))
    (sol,) = sp.linsolve(eqs, [S, X])
    S_value, X_value = sol
    return fields(S_value if p["ask"] == "S" else n * X_value)


def differentiated(p):
    g = p["given"]
    if p["ask"] == "years":
        S, r, total = R(g["S"]), R(g["r"]), R(g["total"])
        found = []
        for n in range(1, 200):
            debts = [S - S * i / n for i in range(1, n + 1)]
            if sum(yearly(S, r, debts)) == total:
                found.append(n)
        return fields(only(found, "term"))
    S, n, last = R(g["S"]), g["n"], R(g["last"])
    # The last payment: the remaining S/n with interest; the smallest whole r with payment ≥ last.
    for r in range(0, 1000):
        debts = [S - S * i / n for i in range(1, n + 1)]
        if yearly(S, r, debts)[-1] >= last:
            return fields(r)
    raise ValueError("no rate")


def two_stage(p):
    g = p["given"]
    r = g["r"]
    total = R(g["total"])
    S, x = sp.symbols("S x")
    if "D" in g:
        D = R(g["D"])
        eqs = [sp.Eq(S - 5 * x, D)]
    else:
        D = None
        eqs = [sp.Eq(S, R(g["S"]))]
    mid = S - 5 * x
    debts = [S - i * x for i in range(1, 6)] + [mid - mid / 5 * j for j in range(1, 6)]
    payments = yearly(S, r, debts)
    eqs.append(sp.Eq(sum(payments), total))
    (sol,) = sp.linsolve(eqs, [S, x])
    S_value, x_value = sol
    if not (S_value > 0 and x_value > 0):
        raise ValueError("not a valid schedule")
    return fields(sp.simplify(payments[0].subs({S: S_value, x: x_value})) * 1000)


def percent_decrease(p):
    g = p["given"]
    n, q = p["years"], R(g["q"])
    S, r = sp.symbols("S r", positive=True)
    debts = [S * (1 - q / 100) ** i for i in range(1, n)] + [0]
    k = 1 + r / 100
    payments, debt = [], S
    for nxt in debts:
        payments.append(debt * k - nxt)
        debt = nxt
    total = sum(payments)
    if p["ask"] == "total":
        return fields(total.subs({S: R(g["S"]), r: R(g["r"])}))
    if p["ask"] == "S":
        return fields(only(sp.solve(sp.Eq(total.subs(r, R(g["r"])), R(g["total"])), S)))
    return fields(only(sp.solve(sp.Eq(total.subs(S, R(g["S"])), R(g["total"])), r)))


def monthly(p):
    g = p["given"]
    N, r, year = g["N"], R(g["r"]), p["year"]
    A = sp.Symbol("A", positive=True)
    debt, paid_in_year = A, 0
    for month in range(1, N + 1):
        nxt = A - A * month / N
        payment = debt * (1 + r / 100) - nxt
        if (year - 1) * 12 < month <= year * 12:
            paid_in_year += payment
        debt = nxt
    if p["ask"] == "paid":
        return fields(paid_in_year.subs(A, R(g["A"])) * 1000)
    return fields(only(sp.solve(sp.Eq(paid_in_year * 1000, R(g["paid"])), A)))


def last_month(p):
    g = p["given"]
    n = g["n"]
    S, r, D = sp.symbols("S r D", positive=True)
    debt, total = S, 0
    for month in range(1, n + 2):
        nxt = S - (S - D) * month / n if month <= n else 0
        total += debt * (1 + r / 100) - nxt
        debt = nxt
    known = {sym: R(g[name]) for sym, name in ((S, "S"), (r, "r"), (D, "D")) if name in g}
    unknown = {"S": S, "r": r, "D": D}[p["ask"]]
    return fields(only(sp.solve(sp.Eq(total.subs(known), R(g["total"])), unknown)))


def interest_then_equal(p):
    g = p["given"]
    S, k = R(g["S"]), 1 + R(g["r"]) / 100
    X = sp.Symbol("X", positive=True)
    payments = [S * k - S] * 3  # only the interest: the debt stays S
    debt = (S * k - X) * k - X
    (x,) = sp.solve(sp.Eq(debt, 0), X)
    payments += [x, x]
    value = payments[-1] - payments[0] if p["ask"] == "difference" else sum(payments)
    return fields(value * 1000)


def two_equal(p):
    g = p["given"]
    S, k, Y = R(g["S"]), 1 + R(g["r"]) / 100, R(g["Y"])
    X = sp.Symbol("X", positive=True)
    debt = (S * k - X) * k - X
    return fields(only(sp.solve(sp.Eq(debt * k, Y), X)) * 1000)


def pension(p):
    rate, horizon = R(p["given"]["p"]), p["horizon"]
    values = {t: t * t * (1 + rate / 100) ** (horizon - t) for t in range(1, horizon + 1)}
    best = max(values.values())
    return fields(only([t for t, v in values.items() if v == best], "year"))


SOLVERS = {
    "ege16-annuity": annuity,
    "ege16-differentiated": differentiated,
    "ege16-two-stage": two_stage,
    "ege16-percent-decrease": percent_decrease,
    "ege16-monthly": monthly,
    "ege16-last-month": last_month,
    "ege16-interest-then-equal": interest_then_equal,
    "ege16-two-equal": two_equal,
    "ege16-pension": pension,
}
