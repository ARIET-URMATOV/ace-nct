"""ОГЭ task 24 (proofs): build random figures that satisfy the statement and check the claim numerically."""
import random

from geo import (P, add, angle, bisector_dir, circle3, dist, foot, intersect, lerp, line_circle, line_dist, mpf, mul,
                 polar, rot, sub, unit)

EPS = mpf(10) ** -20
TRIES = 6


def close(a, b):
    return abs(a - b) < EPS * max(1, abs(b))


def area(*pts):
    s = 0
    for i in range(len(pts)):
        x1, y1 = pts[i]
        x2, y2 = pts[(i + 1) % len(pts)]
        s += x1 * y2 - x2 * y1
    return abs(s) / 2


def claim(check):
    def run(p):
        rng = random.Random(repr(p))
        return "claim", all(check(p, rng) for _ in range(TRIES))
    return run


def rnd(rng, lo, hi):
    return mpf(rng.uniform(lo, hi))


@claim
def trapezoid_similar(p, rng):
    g = p["given"]
    bc, ad, bd = mpf(g["bc"]), mpf(g["ad"]), mpf(g["bd"])
    B, C = P(0, 0), P(bc, 0)
    D = polar(bd, -rnd(rng, 20, 70))
    A = sub(D, P(ad, 0))
    return close(angle(C, B, D), angle(B, D, A)) and close(dist(B, C) / dist(B, D), dist(B, D) / dist(D, A))


@claim
def parallelogram_bisector(p, rng):
    a = rnd(rng, 30, 150)
    if p["variant"] == "BC":
        D, C = P(0, 0), P(1, 0)  # CD = 1
        A = polar(2, a)          # AD = 2 = BC
        B = add(A, sub(C, D))
        K = lerp(B, C, mpf(1) / 2)
        return close(angle(A, D, K), angle(K, D, C))
    A, B = P(0, 0), P(1, 0)      # AB = 1
    D = polar(2, a)              # AD = 2
    C = add(B, D)
    K = lerp(A, D, mpf(1) / 2)
    return close(angle(A, B, K), angle(K, B, C))


def acute_triangle(rng):
    while True:
        pts = [polar(1, rng.uniform(0, 360)) for _ in range(3)]
        if all(angle(pts[i - 1], pts[i], pts[(i + 1) % 3]) < 88 for i in range(3)):
            return pts


@claim
def altitudes_angles(p, rng):
    lab = p["labels"]
    pts = dict(zip("ABC", acute_triangle(rng)))
    X, Y, Z = pts[lab["x"]], pts[lab["y"]], pts[lab["z"]]
    X1 = foot(X, Y, Z)
    Z1 = foot(Z, X, Y)
    return close(angle(Z, Z1, X1), angle(Z, X, X1))


@claim
def equal_angles(p, rng):
    # A convex quadrilateral with ∠CDB = ∠CAB is cyclic; take points on a circle in order.
    t = sorted(rng.uniform(0, 360) for _ in range(4))
    pts = dict(zip("ABCD", [polar(1, x) for x in t]))
    s = p["shift"]
    r = lambda c: pts["ABCD"[("ABCD".index(c) + s) % 4]]
    A, B, C, D = r("A"), r("B"), r("C"), r("D")
    return close(angle(C, D, B), angle(C, A, B)) and close(angle(B, C, A), angle(B, D, A))


@claim
def bisectors_on_side(p, rng):
    a = rnd(rng, 30, 150)
    side = p["side"]
    # The side where the bisectors meet is twice as long as its neighbours.
    long_side = side in ("AD", "BC")
    A = P(0, 0)
    B = polar(1, a) if long_side else polar(2, a)
    D = P(2, 0) if long_side else P(1, 0)
    C = add(B, D)
    pts = {"A": A, "B": B, "C": C, "D": D}
    pairs = {"AD": ("B", "C"), "BC": ("A", "D"), "AB": ("C", "D"), "CD": ("A", "B")}
    p_, q_ = pairs[side]

    def bisector(v):
        i = "ABCD".index(v)
        prev, nxt = pts["ABCD"[i - 1]], pts["ABCD"[(i + 1) % 4]]
        return bisector_dir(prev, pts[v], nxt)

    M = intersect(pts[p_], bisector(p_), pts[q_], bisector(q_))
    s1, s2 = pts[side[0]], pts[side[1]]
    return line_dist(M, s1, s2) < EPS and close(dist(s1, M), dist(M, s2))


@claim
def bisectors_equidistant(p, rng):
    B, C = P(0, 0), P(rnd(rng, 3, 5), 0)
    ba = polar(1, rnd(rng, 100, 140))
    cd = polar(1, rnd(rng, 40, 80))
    O = intersect(B, add(unit(ba), P(1, 0)), C, add(unit(cd), P(-1, 0)))
    A = add(B, mul(ba, rnd(rng, 2, 4)))
    D = intersect(A, sub(O, A), C, cd)
    d1, d2, d3 = line_dist(O, A, B), line_dist(O, B, C), line_dist(O, C, D)
    return close(d1, d2) and close(d2, d3) and line_dist(O, A, D) < EPS


@claim
def line_through_centre(p, rng):
    A, B = P(0, 0), P(rnd(rng, 3, 6), 0)
    D = polar(rnd(rng, 2, 4), rnd(rng, 40, 140))
    C = add(B, D)
    O = lerp(A, C, mpf(1) / 2)
    direction = polar(1, rnd(rng, 30, 150))
    E = intersect(O, direction, A, sub(B, A))
    F = intersect(O, direction, D, sub(C, D))
    return close(dist(A, E), dist(C, F))


@claim
def intersecting_circles(p, rng):
    M, N = P(0, 0), P(rnd(rng, 1, 3), 0)
    r1, r2 = rnd(rng, 2, 4), rnd(rng, 2, 4)
    if not abs(r1 - r2) < dist(M, N) < r1 + r2:
        return True
    # Intersections from the radical line.
    x = (dist(M, N) ** 2 + r1**2 - r2**2) / (2 * dist(M, N))
    from geo import sqrt
    y = sqrt(r1**2 - x**2)
    S, T = P(x, y), P(x, -y)
    u, v = sub(N, M), sub(T, S)
    return abs(u[0] * v[0] + u[1] * v[1]) < EPS


@claim
def midline_point(p, rng):
    A, D = P(0, 0), P(rnd(rng, 6, 9), 0)
    h = rnd(rng, 2, 4)
    B, C = P(rnd(rng, 0.5, 2), h), P(rnd(rng, 3, 5), h)
    F = lerp(lerp(A, B, mpf(1) / 2), lerp(D, C, mpf(1) / 2), rnd(rng, 0, 1))
    return close(area(B, F, C) + area(A, F, D), area(A, B, C, D) / 2)


@claim
def obtuse_altitudes(p, rng):
    B = P(0, 0)
    A = polar(rnd(rng, 1, 3), 0)
    C = polar(rnd(rng, 1, 3), rnd(rng, 100, 160))
    A1 = foot(A, B, C)
    C1 = foot(C, A, B)
    return close(dist(A1, B) / dist(A, B), dist(C1, B) / dist(C, B)) and close(angle(A1, B, C1), angle(A, B, C))


@claim
def point_in_parallelogram(p, rng):
    A, B = P(0, 0), P(rnd(rng, 3, 6), 0)
    D = polar(rnd(rng, 2, 4), rnd(rng, 40, 140))
    C = add(B, D)
    E = add(mul(sub(B, A), rnd(rng, 0.1, 0.9)), mul(sub(D, A), rnd(rng, 0.1, 0.9)))
    pts = {"A": A, "B": B, "C": C, "D": D}
    s1, s2 = p["sides"]
    total = area(pts[s1[0]], E, pts[s1[1]]) + area(pts[s2[0]], E, pts[s2[1]])
    return close(total, area(A, B, C, D) / 2)


@claim
def trapezoid_midpoint(p, rng):
    A, D = P(0, 0), P(rnd(rng, 6, 9), 0)
    h = rnd(rng, 2, 4)
    B, C = P(rnd(rng, -1, 2), h), P(rnd(rng, 3, 5), h)
    K = lerp(C, D, mpf(1) / 2)
    return close(area(K, A, B), area(A, B, C, D) / 2)


@claim
def cyclic_extensions(p, rng):
    t = sorted(rng.uniform(0, 360) for _ in range(4))
    A, B, C, D = [polar(1, x) for x in t]
    K = intersect(A, sub(D, A), B, sub(C, B))
    return close(angle(K, A, B), angle(K, C, D)) and close(dist(K, A) / dist(K, C), dist(K, B) / dist(K, D))


@claim
def inner_tangent(p, rng):
    from geo import findroot
    r1, r2 = rnd(rng, 1, 2), rnd(rng, 1, 3)
    P_, Q = P(0, 0), P(r1 + r2 + rnd(rng, 0.5, 2), 0)
    # Inner tangent: n·X = c with P and Q on opposite sides.
    def eqs(phi, c):
        n = polar(1, phi)
        return (n[0] * P_[0] + n[1] * P_[1] - c) - r1, (n[0] * Q[0] + n[1] * Q[1] - c) + r2
    phi, c = findroot(lambda a, b: eqs(a, b), (mpf(190), mpf(-r1)))
    n = polar(1, phi)
    U = sub(P_, mul(n, r1))
    direction = rot(n, 90)
    X = intersect(U, direction, P_, sub(Q, P_))
    return close(dist(P_, X) / dist(X, Q), r1 / r2)


@claim
def diagonal_triangles(p, rng):
    A, D = P(0, 0), P(rnd(rng, 6, 9), 0)
    h = rnd(rng, 2, 4)
    B, C = P(rnd(rng, -1, 2), h), P(rnd(rng, 3, 5), h)
    X = intersect(A, sub(C, A), B, sub(D, B))
    return close(area(A, X, B), area(C, X, D))


SOLVERS = {
    "oge24-trapezoid-similar": trapezoid_similar,
    "oge24-parallelogram-bisector": parallelogram_bisector,
    "oge24-altitudes-angles": altitudes_angles,
    "oge24-equal-angles": equal_angles,
    "oge24-bisectors-on-side": bisectors_on_side,
    "oge24-bisectors-equidistant": bisectors_equidistant,
    "oge24-line-through-centre": line_through_centre,
    "oge24-intersecting-circles": intersecting_circles,
    "oge24-midline-point": midline_point,
    "oge24-obtuse-altitudes": obtuse_altitudes,
    "oge24-point-in-parallelogram": point_in_parallelogram,
    "oge24-trapezoid-midpoint": trapezoid_midpoint,
    "oge24-cyclic-extensions": cyclic_extensions,
    "oge24-inner-tangent": inner_tangent,
    "oge24-diagonal-triangles": diagonal_triangles,
}
