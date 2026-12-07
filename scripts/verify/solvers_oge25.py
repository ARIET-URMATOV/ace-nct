"""ОГЭ task 25: figures rebuilt in coordinates from the statement; unknown shapes found by root-finding."""
import sympy as sp
from mpmath import findroot

from geo import (P, add, angle, bisect, bisector_dir, circle3, cos, dist, foot, intersect, lerp, line_circle, line_dist,
                 mpf, mul, pi, polar, roots_on, rot, sin, sqrt, sub, unit)


def F(*values):
    return "fields", [sp.Float(str(v), 30) for v in values]


def on_circle(R, deg):
    return polar(R, deg)


def inscribed_diagonals(p):
    g = p["given"]
    a, b, phi = mpf(g["ab"]), mpf(g["cd"]), mpf(g["angle"])

    # Points on a circle at angles 0, u, u + 40, u + 40 + v (A, B, C, D in order); unknowns R, u, v.
    def eqs(R, u, v):
        A, B = on_circle(R, 0), on_circle(R, u)
        C, D = on_circle(R, u + 40), on_circle(R, u + 40 + v)
        K = intersect(A, sub(C, A), B, sub(D, B))
        return dist(A, B) - a, dist(C, D) - b, angle(A, K, B) - phi

    guess_R = sqrt((a * a + b * b + 2 * a * b * cos(phi * pi / 180)) / (4 * sin(phi * pi / 180) ** 2))
    u0 = 2 * sp.asin(min(0.99, float(a / (2 * guess_R)))) * 180 / sp.pi
    v0 = 2 * sp.asin(min(0.99, float(b / (2 * guess_R)))) * 180 / sp.pi
    R, u, v = findroot(lambda R, u, v: eqs(R, u, v), (guess_R * 1.05, mpf(float(u0)), mpf(float(v0))))
    if not (0 < u and 0 < v and u + 40 + v < 360):
        raise ValueError("not a convex inscribed quadrilateral")
    return F(R)


def bisector_altitude(p):
    g = p["given"]
    ratio = mpf(g["p"]) / g["q"]

    def triangle(theta):
        A = P(0, 0)
        B = polar(1, theta)
        C = P(1.4, 0)
        H = foot(B, A, C)
        Lp = intersect(A, bisector_dir(B, A, C), B, sub(H, B))
        return A, B, C, H, Lp

    def gap(theta):
        _, B, _, H, Lp = triangle(theta)
        return dist(B, Lp) / dist(Lp, H) - ratio

    theta = bisect(gap, mpf(1) / 1000, mpf(8999) / 100)
    A, B, C, _, _ = triangle(theta)
    _, R = circle3(A, B, C)
    return F(R * mpf(g["bc"]) / dist(B, C))


def tangent_trapezoid(p):
    g = p["given"]
    ad, bc = mpf(g["ad"]), mpf(g["bc"])
    results = []
    for h in (mpf(3), mpf(7)):  # the answer must not depend on the height
        B, A, C, D = P(0, 0), P(0, h), P(bc, 0), P(ad, h)
        # Centre (r, e): tangent to x = 0 at E = (0, e), through C and D.
        def eqs(r, e):
            return (bc - r) ** 2 + e**2 - r**2, (ad - r) ** 2 + (h - e) ** 2 - r**2
        r, e = findroot(lambda r, e: eqs(r, e), ((ad + bc) / 2, h / 2))
        E = P(0, e)
        results.append(line_dist(E, C, D))
    if abs(results[0] - results[1]) > mpf(10) ** -15:
        raise ValueError("depends on the height")
    return F(results[0])


def tangential_trapezoid(p):
    g = p["given"]
    perimeter, area = mpf(g["perimeter"]), mpf(g["area"])
    # Unknown bases a > b: a + b = sum of legs (incircle), legs equal (isosceles).
    s = perimeter / 2  # a + b
    leg = s / 2
    h = 2 * area / s
    half_diff = sqrt(leg**2 - h**2)
    a, b = s / 2 + half_diff, s / 2 - half_diff
    A, D = P(0, 0), P(a, 0)
    B, C = P(half_diff, h), P(half_diff + b, h)
    # check the incircle: the midline-height point is at distance h/2 from all four sides
    O = P(a / 2, h / 2)
    for X, Y in ((A, B), (B, C), (C, D), (D, A)):
        if abs(line_dist(O, X, Y) - h / 2) > mpf(10) ** -20:
            raise ValueError("no incircle")
    K = intersect(A, sub(C, A), B, sub(D, B))
    return F(line_dist(K, B, C) if p["to"] == "smaller" else line_dist(K, A, D))


def parallelogram_bisectors(p):
    g = p["given"]
    bc, d = mpf(str(g["bc"])), mpf(str(g["d"]))
    theta = mpf(64)

    def build(ab):
        A, D = P(0, 0), P(bc, 0)
        B = polar(ab, theta)
        C = add(B, D)
        K = intersect(A, bisector_dir(B, A, D), B, bisector_dir(A, B, C))
        return A, B, C, D, K

    ab = bisect(lambda ab: line_dist(build(ab)[4], build(ab)[0], build(ab)[1]) - d, mpf(10) ** -9, mpf(10) ** 6)
    A, B, C, D, _ = build(ab)
    return F(abs((B[0] - A[0]) * (D[1] - A[1]) - (B[1] - A[1]) * (D[0] - A[0])))


def bisector_median(p):
    Lv = sp.Integer(p["given"]["length"])
    ax, ay, cx, cy = sp.symbols("ax ay cx cy", real=True)
    # B at the origin, BE along the x-axis.
    E = (Lv, 0)
    eqs = [
        (cx - ax) * (E[1] - ay) - (cy - ay) * (E[0] - ax),  # E on AC
        ay * cx + ax * cy,                                    # BA and BC symmetric about BE
        ax - cx / 2,                                          # AD ⟂ BE, D = C/2
        (ay - cy / 2) ** 2 - Lv**2,                           # |AD| = L
    ]
    best = None
    for s in sp.solve(eqs, [ax, ay, cx, cy], dict=True):
        A, C = (s[ax], s[ay]), (s[cx], s[cy])
        if s[ax] > 0 and s[cx] > 0 and s[ay] != 0:
            # E must lie between A and C
            t = sp.simplify((E[0] - A[0]) / (C[0] - A[0])) if C[0] != A[0] else None
            if t is not None and 0 < t < 1:
                best = (A, C)
    A, C = best
    ab = sp.sqrt(A[0] ** 2 + A[1] ** 2)
    bc = sp.sqrt(C[0] ** 2 + C[1] ** 2)
    ac = sp.sqrt((A[0] - C[0]) ** 2 + (A[1] - C[1]) ** 2)
    return "fields", [sp.nsimplify(ab), sp.nsimplify(bc), sp.nsimplify(ac)]


def semicircle_orthocentre(p):
    g = p["given"]
    ad, md = mpf(g["ad"]), mpf(g["md"])
    tval = md * mpf(0.8)
    B, D, A = P(-tval, 0), P(0, 0), P(0, ad)
    # C on the x-axis with angle BMC = 90°, M = (0, md).
    M = P(0, md)
    cx = bisect(lambda c: (B[0] - M[0]) * (c - M[0]) + (B[1] - M[1]) * (0 - M[1]), mpf(10) ** -9, mpf(10) ** 6)
    C = P(cx, 0)
    H = intersect(A, sub(D, A), B, rot(sub(C, A), 90))
    return F(dist(A, H))


def tangent_to_ray(p):
    g = p["given"]
    am, an = sp.Integer(g["am"]), sp.Integer(g["an"])
    cosA = sp.sqrt(g["w"]) / g["D"]
    sinA = sp.sqrt(1 - cosA**2)
    ox, oy, r = sp.symbols("ox oy r", real=True)
    # A at the origin, AC along the x-axis, AB = direction (cos A, sin A), B on the upper side.
    u = (cosA, sinA)
    eqs = [
        (ox - am) ** 2 + oy**2 - r**2,
        (ox - an) ** 2 + oy**2 - r**2,
        (sinA * ox - cosA * oy) ** 2 - r**2,  # distance from O to the line AB
    ]
    good = []
    for s in sp.solve(eqs, [ox, oy, r], dict=True):
        if s[r] <= 0:
            continue
        # The tangent point is the foot of O on AB; it must lie on the ray (positive parameter).
        tpar = s[ox] * u[0] + s[oy] * u[1]
        if sp.N(tpar) > 0:
            good.append(sp.nsimplify(s[r]))
    good = sorted(set(good), key=float)
    if len(good) != 1:
        raise ValueError(f"radii {good}")
    return "fields", good


def tangent_circles(p):
    g = p["given"]
    r1, r2 = mpf(g["r1"]), mpf(g["r2"])
    O1, O2 = P(0, 0), P(r1 + r2, 0)
    points = []
    for sign in (1, -1):
        # A common external tangent n·X = c, |n| = 1, with O1, O2 on the same side.
        def eqs(phi, c):
            n = polar(1, phi)
            return (n[0] * O1[0] + n[1] * O1[1] - c) - r1, (n[0] * O2[0] + n[1] * O2[1] - c) - r2
        phi, c = findroot(lambda phi, c: eqs(phi, c), (180 + sign * 80, -r1))
        n = polar(1, phi)
        A = sub(O1, mul(n, r1))
        C = sub(O2, mul(n, r2))
        points.append((A, C))
    (A, C), (B, D) = points
    return F(line_dist(C, A, B) if dist(A, B) > 0 else 0)


def trapezoid_midlines(p):
    g = p["given"]
    alpha = mpf(g["alpha"])
    s1, s2 = mpf(g["first"]), mpf(g["second"])
    found = []
    for m_target, k_target in ((s1, s2), (s2, s1)):
        # Larger base AD = a on the x-axis, angles alpha at A and 90 − alpha at D, height h.
        def eqs(a, h):
            A, D = P(0, 0), P(a, 0)
            B = intersect(A, polar(1, alpha), P(0, h), P(1, 0))
            C = intersect(D, polar(1, 180 - (90 - alpha)), P(0, h), P(1, 0))
            b = C[0] - B[0]
            mid = (a + b) / 2
            seg = dist(lerp(A, D, mpf(1) / 2), lerp(B, C, mpf(1) / 2))
            return mid - m_target, seg - k_target
        try:
            a, h = findroot(lambda a, h: eqs(a, h), (m_target + k_target, k_target / 2))
        except ValueError:
            continue
        A, D = P(0, 0), P(a, 0)
        B = intersect(A, polar(1, alpha), P(0, h), P(1, 0))
        C = intersect(D, polar(1, 180 - (90 - alpha)), P(0, h), P(1, 0))
        b = C[0] - B[0]
        if h > 0 and b > 0 and a > b:
            found.append((a, b))
    if len(found) != 1:
        raise ValueError(f"solutions {found}")
    return F(*found[0])


def bisector_midpoint(p):
    g = p["given"]
    ab, cd, bc = mpf(g["ab"]), mpf(g["cd"]), mpf(g["bc"])

    def shape(ad):
        # Projections x (of AB) and y (of CD) onto the base: x + y = ad − bc, x² + h² = ab², y² + h² = cd².
        s = ad - bc
        x = (s - (cd**2 - ab**2) / s) / 2
        h2 = ab**2 - x**2
        if h2 <= 0:
            return None
        h = sqrt(h2)
        A, D = P(0, 0), P(ad, 0)
        B = P(x, h)
        C = add(B, P(bc, 0))
        return A, B, C, D

    def gap(ad):
        sh = shape(ad)
        if sh is None:
            return None
        A, B, C, D = sh
        M = lerp(A, B, mpf(1) / 2)
        u = bisector_dir(A, D, C)
        return (M[0] - D[0]) * u[1] - (M[1] - D[1]) * u[0]

    roots = roots_on(gap, [bc + mpf(i) / 50 for i in range(1, 6000)])
    if len(roots) != 1:
        raise ValueError(f"roots {roots}")
    A, B, C, D = shape(roots[0])
    h = B[1]
    return F((roots[0] + bc) / 2 * h)


def circumcentre_perpendicular(p):
    g = p["given"]
    ab, ac = mpf(g["ab"]), mpf(g["ac"])
    A, C = P(0, 0), P(ac, 0)
    B = polar(ab, 52)
    O, _ = circle3(A, B, C)
    D = intersect(B, rot(sub(O, A), 90), A, sub(C, A))
    return F(dist(C, D))


def parallelogram_incentre(p):
    g = p["given"]
    ao, to_ad, r = mpf(g["ao"]), mpf(g["toAD"]), mpf(g["r"])
    A = P(0, 0)
    O = P(sqrt(ao**2 - r**2), r)  # O above AC (the x-axis), at distance r from it
    # AB: the second tangent from A to the incircle; reflect AC about AO.
    ao_dir = unit(O)
    ab_dir = sub(mul(ao_dir, 2 * (ao_dir[0])), P(1, 0))  # reflection of (1, 0) about AO
    # BC: through C = (c, 0), tangent to the incircle (the other tangent from C).
    def build(c):
        C = P(c, 0)
        co = unit(sub(O, C))
        to_left = P(-1, 0)
        d = sub(mul(co, 2 * (co[0] * to_left[0] + co[1] * to_left[1])), to_left)  # reflect CA about CO
        B = intersect(A, ab_dir, C, d)
        Dp = add(A, sub(C, B))
        return C, B, Dp

    def gap(c):
        C, B, Dp = build(c)
        return line_dist(O, A, Dp) - to_ad

    # Two mirror solutions exist (the angles B and C swap); both must give the same area.
    grid = [O[0] * (1 + mpf(i) / 400) for i in range(1, 4000)]
    areas = []
    for c in roots_on(gap, grid):
        C, B, Dp = build(c)
        if B[1] <= 0:
            continue
        areas.append(abs((B[0] - A[0]) * (Dp[1] - A[1]) - (B[1] - A[1]) * (Dp[0] - A[0])))
    if not areas or any(abs(x - areas[0]) > mpf(10) ** -12 for x in areas):
        raise ValueError(f"areas {areas}")
    area = areas[0]
    return F(area)


def circle_tangent_side(p):
    g = p["given"]
    ad, bc, ab = mpf(g["ad"]), mpf(g["bc"]), mpf(g["ab"])

    def shape(alpha):
        A, D = P(0, 0), P(ad, 0)
        B = polar(ab, alpha)
        C = add(B, P(bc, 0))
        return A, B, C, D

    alpha = bisect(lambda al: angle(shape(al)[2], shape(al)[3], shape(al)[0]) + al - 90, mpf(1) / 100, mpf(8999) / 100)
    A, B, C, D = shape(alpha)
    M = lerp(A, B, mpf(1) / 2)
    n = rot(unit(sub(B, A)), 90)
    radii = []
    for s0 in (-3 * ab, 3 * ab):
        def gap(s):
            O = add(M, mul(n, s))
            return line_dist(O, C, D) - dist(O, A)
        try:
            s = findroot(gap, s0)
        except ValueError:
            continue
        radii.append(dist(add(M, mul(n, s)), A))
    radii = sorted(set(round(float(r), 9) for r in radii))
    if len(radii) != 1:
        raise ValueError(f"radii {radii}")
    return F(radii[0])


def equidistant_midpoint(p):
    g = p["given"]
    bc, Bdeg, Cdeg = mpf(g["bc"]), mpf(g["b"]), mpf(g["c"])
    A, D = P(-1, 0), P(1, 0)

    def pts(u, v):
        return on_circle(1, u), on_circle(1, v)

    def eqs(u, v):
        B, C = pts(u, v)
        return angle(A, B, C) - Bdeg, angle(B, C, D) - Cdeg

    u, v = findroot(lambda u, v: eqs(u, v), (mpf(150), mpf(60)))
    B, C = pts(u, v)
    if not (180 > u > v > 0):
        raise ValueError("not convex")
    return F(dist(A, D) * bc / dist(B, C))


SOLVERS = {
    "oge25-inscribed-diagonals": inscribed_diagonals,
    "oge25-bisector-altitude": bisector_altitude,
    "oge25-tangent-trapezoid": tangent_trapezoid,
    "oge25-tangential-trapezoid": tangential_trapezoid,
    "oge25-parallelogram-bisectors": parallelogram_bisectors,
    "oge25-bisector-median": bisector_median,
    "oge25-semicircle-orthocentre": semicircle_orthocentre,
    "oge25-tangent-to-ray": tangent_to_ray,
    "oge25-tangent-circles": tangent_circles,
    "oge25-trapezoid-midlines": trapezoid_midlines,
    "oge25-bisector-midpoint": bisector_midpoint,
    "oge25-circumcentre-perpendicular": circumcentre_perpendicular,
    "oge25-parallelogram-incentre": parallelogram_incentre,
    "oge25-circle-tangent-side": circle_tangent_side,
    "oge25-equidistant-midpoint": equidistant_midpoint,
}
