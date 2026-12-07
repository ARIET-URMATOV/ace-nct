"""ОГЭ task 23: every figure is built in coordinates from the statement numbers; the answer is measured."""
import sympy as sp

from geo import (P, add, angle, bisect, bisector_dir, circle3, dist, foot, intersect, lerp, line_circle, line_dist, mpf, mul,
                 polar, rot, solve, sqrt, sub, unit)


def F(*values):
    return "fields", [sp.Float(str(v), 30) for v in values]


F_ = F


def rhombus_height(p):
    g = p["given"]
    side = mpf(g["dh"]) + g["ch"]
    D, C = P(0, 0), P(side, 0)
    # A is at distance `side` from D and projects onto CD at H, DH = dh.
    A = P(g["dh"], sqrt(side**2 - mpf(g["dh"]) ** 2))
    assert abs(dist(A, D) - dist(C, D)) < 1e-20
    return F(line_dist(A, D, C))


def parallel_segments(p):
    g = p["given"]
    A, B = P(0, 0), P(g["ab"], 0)
    # C at distance AC from A at some angle; D on the same parallel line, DC = dc to the left of C.
    C = polar(mpf(g["ac"]), 50)
    D = sub(C, P(g["dc"], 0))
    M = intersect(A, sub(C, A), B, sub(D, B))
    return F(dist(M, C))


def altitude_circle(p):
    bh = mpf(p["given"]["bh"])
    B = P(0, 0)
    A, C = P(3, 0), P(0, 4)  # any right triangle at B, then scaled to the given altitude
    H = foot(B, A, C)
    k = bh / dist(B, H)
    A, C, H = mul(A, k), mul(C, k), mul(H, k)
    O, r = lerp(B, H, mpf(1) / 2), bh / 2
    Pp = [q for q in line_circle(B, sub(A, B), O, r) if dist(q, B) > 1e-15][0]
    K = [q for q in line_circle(B, sub(C, B), O, r) if dist(q, B) > 1e-15][0]
    return F(dist(Pp, K))


def trapezoid_bisectors(p):
    g = p["given"]
    af, bf = mpf(g["af"]), mpf(g["bf"])

    # Unknowns: AB and the angle A of the trapezoid (AD along the x-axis, BC parallel to it).
    def bisector_lengths(ab, a_deg):
        A, D = P(0, 0), P(1, 0)
        B = polar(ab, a_deg)
        C = add(B, P(1, 0))
        F_ = intersect(A, bisector_dir(B, A, D), B, bisector_dir(A, B, C))
        return dist(A, F_) - af, dist(B, F_) - bf

    ab, _ = solve(lambda u, v: bisector_lengths(u, v), (af + bf, 70))
    return F(ab)


def parallel_to_bases(p):
    g = p["given"]
    ad, bc, cf, df = mpf(g["ad"]), mpf(g["bc"]), mpf(g["cf"]), mpf(g["df"])
    A, D = P(0, 0), P(ad, 0)
    B = P(mpf(13) / 10, mpf(27) / 10)
    C = add(B, P(bc, 0))
    F = lerp(C, D, cf / (cf + df))
    E = intersect(F, P(1, 0), A, sub(B, A))
    return F_(dist(E, F))


def parallelogram_bisector(p):
    g = p["given"]
    bc = mpf(g["bk"]) + g["ck"]

    def bk_for(ab):
        A, D = P(0, 0), P(bc, 0)
        B = polar(ab, 65)
        C = add(B, sub(D, A))
        K = intersect(A, bisector_dir(B, A, D), B, sub(C, B))
        return dist(B, K) - g["bk"]

    ab = bisect(bk_for, mpf(10) ** -9, mpf(10) ** 6)
    return F(2 * (ab + bc))


def trapezoid_angles(p):
    g = p["given"]
    beta, gamma, cd = g["beta"], g["gamma"], mpf(g["cd"])
    # BC on the x-axis from B to C; A and D on a parallel line. Angle ABC = beta, BCD = gamma.
    B, C = P(0, 0), P(10, 0)
    D = add(C, polar(cd, 180 - gamma))  # direction from C making angle gamma with CB
    h = D[1]
    # A on the line y = h, the ray from B making angle beta with BC.
    dirA = polar(1, beta)
    A = intersect(B, dirA, P(0, h), P(1, 0))
    assert abs(angle(A, B, C) - beta) < 1e-15 and abs(angle(B, C, D) - gamma) < 1e-15
    return F(dist(A, B))


def leg_projection(p):
    g = p["given"]
    ah, ac = mpf(g["ah"]), mpf(g["ac"])
    A, C = P(0, 0), P(ac, 0)
    # B on the circle with diameter AC (right angle at B), above H.
    O, r = P(ac / 2, 0), ac / 2
    B = P(ah, sqrt(r**2 - (ah - r) ** 2))
    assert abs(foot(B, A, C)[0] - ah) < 1e-20
    return F(dist(A, B))


def circle_two_vertices(p):
    g = p["given"]
    ak, ratio = mpf(g["ak"]), mpf(str(g["ratio"]))
    # Triangle with AC = ratio·BC: BC = s, AC = ratio·s, angle C = 70°, large enough for K on AB.
    s = ak * 3
    C = P(0, 0)
    B = P(s, 0)
    A = polar(ratio * s, 70)
    K = lerp(A, B, ak / dist(A, B))
    O, r = circle3(B, C, K)
    Pp = [q for q in line_circle(A, sub(C, A), O, r) if dist(q, C) > 1e-15][0]
    return F(dist(K, Pp))


def parallel_line(p):
    g = p["given"]
    mn, ac, nc = mpf(g["mn"]), mpf(g["ac"]), mpf(g["nc"])

    def mn_for(bn):
        B = P(0, 0)
        C = P(bn + nc, 0)
        A = add(C, polar(ac, 110))
        N = P(bn, 0)
        M = intersect(N, sub(A, C), B, sub(A, B))
        return dist(M, N) - mn

    return F(bisect(mn_for, mpf(10) ** -9, mpf(10) ** 6))


def rhombus_angles(p):
    g = p["given"]
    d, diag = mpf(g["d"]), mpf(g["diag"])

    # Rhombus with diagonal AC = diag and the other diagonal 2x: distance from O to AB equals d.
    def gap(x):
        O, A, B = P(0, 0), P(-diag / 2, 0), P(0, x)
        return line_dist(O, A, B) - d

    x = bisect(gap, mpf(10) ** -9, diag * 1000)
    A, B, D = P(-diag / 2, 0), P(0, x), P(0, -x)
    a = angle(B, A, D)
    return F(min(a, 180 - a), max(a, 180 - a))


def centre_on_side(p):
    g = p["given"]
    r, ab = mpf(str(g["diameter"])) / 2, mpf(str(g["ab"]))
    B, A = P(0, 0), P(ab, 0)  # AB along the x-axis, tangent at B
    O = P(0, r)
    C = line_circle(A, sub(O, A), O, r)[1]  # the far intersection: the centre lies on AC
    return F(dist(A, C))


def law_of_sines(p):
    g = p["given"]
    b, c, R = g["b"], g["c"], mpf(g["r"])
    B = P(0, 0)
    C = P(1, 0)
    A = intersect(B, polar(1, b), C, polar(1, 180 - c))
    _, radius = circle3(A, B, C)
    return F(dist(B, C) * R / radius)


def hypotenuse_height(p):
    g = p["given"]
    a = mpf(g["a"])
    b = mpf(g["b"]) if p["legs"] else sqrt(mpf(g["c"]) ** 2 - a**2)
    C, A, B = P(0, 0), P(a, 0), P(0, b)
    return F(line_dist(C, A, B))


def chords(p):
    g = p["given"]
    ab, d1 = mpf(g["ab"]), mpf(g["d1"])
    O = P(0, 0)
    A, B = P(-ab / 2, d1), P(ab / 2, d1)
    r = dist(O, A)
    if p["ask"] == "distance":
        cd = mpf(g["cd"])
        # A chord through a point C of the circle, turned by phi from the radius CO; find phi with length cd.
        C = polar(r, 200)
        to_centre = unit(sub(O, C))

        def chord(phi):
            pts = line_circle(C, rot(to_centre, phi), O, r)
            return pts

        phi = bisect(lambda f: dist(*chord(f)) - cd, 0, mpf(8999) / 100)
        pts = chord(phi)
        return F(line_dist(O, pts[0], pts[1]))
    d2 = mpf(g["d2"])
    pts = line_circle(P(0, -d2), P(1, 0), O, r)
    return F(dist(pts[0], pts[1]))


SOLVERS = {
    "oge23-rhombus-height": rhombus_height,
    "oge23-parallel-segments": parallel_segments,
    "oge23-altitude-circle": altitude_circle,
    "oge23-trapezoid-bisectors": trapezoid_bisectors,
    "oge23-parallel-to-bases": parallel_to_bases,
    "oge23-parallelogram-bisector": parallelogram_bisector,
    "oge23-trapezoid-angles": trapezoid_angles,
    "oge23-leg-projection": leg_projection,
    "oge23-circle-two-vertices": circle_two_vertices,
    "oge23-parallel-line": parallel_line,
    "oge23-rhombus-angles": rhombus_angles,
    "oge23-centre-on-side": centre_on_side,
    "oge23-law-of-sines": law_of_sines,
    "oge23-hypotenuse-height": hypotenuse_height,
    "oge23-chords": chords,
}
