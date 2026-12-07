"""ОГЭ task 21: each solver builds the equation from the statement numbers and solves it."""
import sympy as sp

from solvers_common import R, fields, only, real_roots, x


def train(p):
    g = p["given"]
    v, u, s = R(g["v"]), R(g["u"]), R(g["s"])
    relative = v - u if p["sameDirection"] else v + u
    return fields(relative * 1000 / 3600 * s)


def drying(p):
    g = p["given"]
    water_fresh, water_dried = R(g["p"]), R(g["q"])
    if p["ask"] == "fresh":
        dried = R(g["dried"])
        return fields(only(real_roots(sp.Eq(x * (100 - water_fresh), dried * (100 - water_dried)), x)))
    fresh = R(g["fresh"])
    return fields(only(real_roots(sp.Eq(fresh * (100 - water_fresh), x * (100 - water_dried)), x)))


def river(p):
    g = p["given"]
    s, dt, c = R(g["s"]), R(g["dt"]), R(g["c"])
    return fields(only(real_roots(sp.Eq(s / (x - c) - s / (x + c), dt), x, lambda r: r > c)))


def rates(p):
    g = p["given"]
    S, d, time = R(g["S"]), R(g["d"]), R(g["t"])
    slow = only(real_roots(sp.Eq(S / x - S / (x + d), time), x, lambda r: r > 0))
    return fields(slow if p["ask"] == "slow" else slow + d)


def ship(p):
    g = p["given"]
    s, v, stop, total = R(g["s"]), R(g["v"]), R(g["stop"]), R(g["total"])
    return fields(only(real_roots(sp.Eq(s / (v + x) + s / (v - x), total - stop), x, lambda r: 0 < r < v)))


def mixtures(p):
    g = p["given"]
    m1, m2, mix, equal = R(g["m1"]), R(g["m2"]), R(g["p"]), R(g["q"])
    c1, c2 = sp.symbols("c1 c2", real=True)
    solution = sp.solve([sp.Eq(m1 * c1 + m2 * c2, mix * (m1 + m2)), sp.Eq((c1 + c2) / 2, equal)], [c1, c2], dict=True)
    (s,) = solution
    if not (0 < s[c1] < 100 and 0 < s[c2] < 100):
        raise ValueError("concentration out of range")
    return fields(m1 * s[c1] / 100)


def runners(p):
    g = p["given"]
    d, minutes, k = R(g["d"]), R(g["m"]), R(g["k"])
    # After one hour the first ran x km and has d left: the lap is x + d.
    # The second (x + k km/h) finished the lap `minutes` before the hour.
    return fields(only(real_roots(sp.Eq((x + k) * (1 - minutes / 60), x + d), x, lambda r: r > 0)))


def raft(p):
    g = p["given"]
    s, swum, c = R(g["s"]), R(g["raft"]), R(g["c"])
    boat_time = swum / c - R(p["delayHours"])
    return fields(only(real_roots(sp.Eq(s / (x + c) + s / (x - c), boat_time), x, lambda r: r > c)))


def barge(p):
    g = p["given"]
    s1, s2, total, c = R(g["s1"]), R(g["s2"]), R(g["total"]), R(g["c"])
    return fields(only(real_roots(sp.Eq(s1 / (x + c) + s2 / (x - c), total), x, lambda r: r > c)))


def average(p):
    g = p["given"]
    s, v = R(g["s"]), R(g["v"])
    return fields(sum(s) / sum(si / vi for si, vi in zip(s, v)))


def halves(p):
    g = p["given"]
    a, b = R(g["a"]), R(g["b"])
    half = sp.Symbol("half", positive=True)
    return fields(sp.simplify(2 * half / (half / a + half / b)))


def cars_halves(p):
    g = p["given"]
    a, b = R(g["a"]), R(g["b"])
    return fields(only(real_roots(sp.Eq(2 / x, 1 / a + 1 / (x + b)), x, lambda r: r > 0)))


def meeting(p):
    g = p["given"]
    s, v1, v2, stop = R(g["s"]), R(g["v1"]), R(g["v2"]), R(g["stop"])
    time = only(real_roots(sp.Eq(v1 * (x - stop / 60) + v2 * x, s), x, lambda r: r > stop / 60))
    return fields(v2 * time)


SOLVERS = {
    "oge21-train": train,
    "oge21-drying": drying,
    "oge21-river": river,
    "oge21-rates": rates,
    "oge21-ship": ship,
    "oge21-mixtures": mixtures,
    "oge21-runners": runners,
    "oge21-raft": raft,
    "oge21-barge": barge,
    "oge21-average": average,
    "oge21-halves": halves,
    "oge21-cars-halves": cars_halves,
    "oge21-meeting": meeting,
}
