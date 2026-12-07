"""ЕГЭ task 17: figures rebuilt in coordinates; part а) is checked as well."""
import sympy as sp

from geo import P, angle, bisect, circle3, dist, intersect, mpf, polar, rot, sqrt, sub

EPS = mpf(10) ** -18


def F(v):
    return "fields", [sp.Float(str(v), 30)]


def tangent_angle(p):
    ac, ab = mpf(p["given"]["ac"]), mpf(p["given"]["ab"])
    # B and C ends of a diameter; A on the circle with |AB| = ab, |AC| = ac (so BC² = ab² + ac²).
    r = sqrt(ab * ab + ac * ac) / 2
    B, C = P(0, -r), P(0, r)
    y = (ab * ab - 2 * r * r) / (2 * r)
    A = P(sqrt(r * r - y * y), y)
    if abs(dist(A, C) - ac) > EPS:
        raise ValueError("bad figure")
    # Tangents at A and B meet at N.
    N = intersect(A, rot(A, 90), B, P(1, 0))
    O = P(0, 0)
    no = sub(O, N)
    parallel = abs(no[0] * (C[1] - A[1]) - no[1] * (C[0] - A[0])) < EPS * 10**4
    if not parallel:
        raise ValueError("part а fails")
    return F(dist(N, O))


def isosceles_split(p):
    ac, b = mpf(p["given"]["ac"]), mpf(str(p["given"]["bd"]))
    B, C = P(0, 0), P(b, 0)

    def shape(h):
        w = sqrt(b * b - h * h)
        return P(-w, -h), P(w, -h)

    h = bisect(lambda h: dist(shape(h)[0], C) - ac, mpf(10) ** -12, b - mpf(10) ** -12)
    A, D = shape(h)
    if abs(angle(B, A, C) - angle(C, A, D)) > mpf(10) ** -15:
        raise ValueError("part а fails")
    return F(dist(C, D))


def orthocentre(p):
    a, b = mpf(p["given"]["a"]), mpf(p["given"]["b"])
    bc = mpf(p["bc"])
    B, C = P(0, 0), P(bc, 0)
    A = intersect(B, polar(1, b), C, polar(1, 180 - (180 - a - b)))
    H = intersect(A, P(0, 1), B, rot(sub(C, A), 90))
    O, _ = circle3(A, B, C)
    if abs(dist(A, H) - dist(A, O)) > mpf(10) ** -15:
        raise ValueError("part а fails")
    return F(abs((H[0] - A[0]) * (O[1] - A[1]) - (H[1] - A[1]) * (O[0] - A[0])) / 2)


SOLVERS = {"ege17-tangent-angle": tangent_angle, "ege17-isosceles-split": isosceles_split, "ege17-orthocentre": orthocentre}
