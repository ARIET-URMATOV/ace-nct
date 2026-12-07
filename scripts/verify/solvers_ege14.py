"""ЕГЭ task 14: each solid is rebuilt in 3D from the statement data; part а) is checked too."""
import sympy as sp
from mpmath import acos, cos, mp, mpf, pi, sin, sqrt

mp.dps = 30


def V(*c):
    return [mpf(v) for v in c]


def sub(a, b):
    return [x - y for x, y in zip(a, b)]


def dot(a, b):
    return sum(x * y for x, y in zip(a, b))


def cross(a, b):
    return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]


def norm(a):
    return sqrt(dot(a, a))


def plane_dist(P, A, B, C):
    n = cross(sub(B, A), sub(C, A))
    return abs(dot(n, sub(P, A))) / norm(n)


def angle_deg(u, v):
    return acos(abs(dot(u, v)) / (norm(u) * norm(v))) * 180 / pi


def F(v):
    return "fields", [sp.Float(str(v), 30)]


def cylinder(p):
    theta, phi = mpf(p["given"]["theta"]), mpf(p["given"]["phi"])
    ab, h = mpf(p["ab"]), mpf(p["h"])
    t = theta * pi / 180
    # B at the origin, BA along x, BC along y (∠B = 90°, AC is a diameter).
    B = V(0, 0, 0)
    bc = ab * cos(t) / sin(t)
    A, C = V(ab, 0, 0), V(0, bc, 0)
    C1 = [C[0], C[1], h]
    if abs(angle_deg(sub(C1, A), sub(C, B)) - phi) > mpf(10) ** -9:
        raise ValueError("part а fails")
    if p["ask"] == "distance":
        u = sub(C1, A)
        return F(norm(cross(sub(B, A), u)) / norm(u))
    radius = norm(sub(C, A)) / 2
    return F(2 * pi * radius * h)


def pyramid(p):
    a, b = mpf(p["given"]["a"]), mpf(p["given"]["b"])
    A, B, C, D = V(-a / 2, -a / 2, 0), V(a / 2, -a / 2, 0), V(a / 2, a / 2, 0), V(-a / 2, a / 2, 0)
    h = sqrt(b * b - norm(A) ** 2)
    S = V(0, 0, h)
    if abs(norm(sub(S, A)) - b) > mpf(10) ** -20:
        raise ValueError("bad pyramid")
    # part а: AB ∥ (SCD): the direction AB is orthogonal to the normal of SCD
    n = cross(sub(C, S), sub(D, S))
    if abs(dot(n, sub(B, A))) > mpf(10) ** -18:
        raise ValueError("part а fails")
    if p["ask"] == "distance":
        return F(plane_dist(A, S, C, D))
    return F(abs(dot(n, V(0, 0, 1))) / norm(n))  # cos of the dihedral angle with the base


def box(p):
    g = p["given"]
    a, b, c = mpf(g["p"]), mpf(g["q"]), mpf(g["r"])
    A, B, D, A1 = V(0, 0, 0), V(a, 0, 0), V(0, b, 0), V(0, 0, c)
    vol = abs(dot(sub(B, A), cross(sub(D, A), sub(A1, A)))) / 6
    if abs(vol - a * b * c / 6) > mpf(10) ** -18:
        raise ValueError("part а fails")
    return F(plane_dist(A, A1, B, D))


def prism(p):
    a = mpf(p["given"]["a"])
    c = mpf(p["c"])
    A, B, C = V(0, 0, 0), V(a, 0, 0), V(a / 2, a * sqrt(3) / 2, 0)
    A1, B1, C1 = [A[0], A[1], c], [B[0], B[1], c], [C[0], C[1], c]
    K = [(A1[i] + B1[i]) / 2 for i in range(3)]
    # The section meets B1C1 at L: solve L = B1 + s(C1 − B1) in the plane AKC.
    n = cross(sub(K, A), sub(C, A))
    d = sub(C1, B1)
    s = dot(n, sub(A, B1)) / dot(n, d)
    L = [B1[i] + s * d[i] for i in range(3)]
    parallel = norm(cross(sub(L, K), sub(C, A))) < mpf(10) ** -18
    isosceles = abs(norm(sub(K, A)) - norm(sub(L, C))) < mpf(10) ** -18
    if not (parallel and isosceles and 0 < s < 1):
        raise ValueError("part а fails")
    return F(plane_dist(B, A, K, C))


SOLVERS = {"ege14-cylinder": cylinder, "ege14-pyramid": pyramid, "ege14-box": box, "ege14-prism": prism}
