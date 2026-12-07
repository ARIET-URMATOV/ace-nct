"""Plane geometry in coordinates with 30-digit precision, for the geometry solvers."""
from mpmath import acos, atan2, cos, findroot, mp, mpf, pi, sin, sqrt

mp.dps = 30


def P(x, y):
    return (mpf(x), mpf(y))


def add(a, b):
    return (a[0] + b[0], a[1] + b[1])


def sub(a, b):
    return (a[0] - b[0], a[1] - b[1])


def mul(a, k):
    return (a[0] * k, a[1] * k)


def dot(a, b):
    return a[0] * b[0] + a[1] * b[1]


def cross(a, b):
    return a[0] * b[1] - a[1] * b[0]


def dist(a, b):
    return sqrt(dot(sub(a, b), sub(a, b)))


def unit(a):
    n = sqrt(dot(a, a))
    return (a[0] / n, a[1] / n)


def polar(r, degrees):
    t = mpf(degrees) * pi / 180
    return (r * cos(t), r * sin(t))


def rot(a, degrees):
    t = mpf(degrees) * pi / 180
    return (a[0] * cos(t) - a[1] * sin(t), a[0] * sin(t) + a[1] * cos(t))


def lerp(a, b, s):
    return add(a, mul(sub(b, a), s))


def intersect(p1, d1, p2, d2):
    """Lines p1 + s·d1 and p2 + t·d2."""
    s = cross(sub(p2, p1), d2) / cross(d1, d2)
    return add(p1, mul(d1, s))


def line_dist(p, a, b):
    return abs(cross(sub(b, a), sub(p, a))) / dist(a, b)


def foot(p, a, b):
    d = sub(b, a)
    return add(a, mul(d, dot(sub(p, a), d) / dot(d, d)))


def angle(a, vertex, b):
    """Angle a-vertex-b in degrees."""
    u, v = sub(a, vertex), sub(b, vertex)
    return acos(dot(u, v) / sqrt(dot(u, u) * dot(v, v))) * 180 / pi


def circle3(a, b, c):
    """Centre and radius of the circle through three points."""
    ax, ay = a
    bx, by = b
    cx, cy = c
    d = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by))
    ux = ((ax**2 + ay**2) * (by - cy) + (bx**2 + by**2) * (cy - ay) + (cx**2 + cy**2) * (ay - by)) / d
    uy = ((ax**2 + ay**2) * (cx - bx) + (bx**2 + by**2) * (ax - cx) + (cx**2 + cy**2) * (bx - ax)) / d
    o = (ux, uy)
    return o, dist(o, a)


def line_circle(p, d, o, r):
    """Points p + s·d on the circle (o, r), sorted by s."""
    f = sub(p, o)
    A, B, C = dot(d, d), 2 * dot(f, d), dot(f, f) - r * r
    disc = B * B - 4 * A * C
    if disc < 0:
        return []
    roots = sorted([(-B - sqrt(disc)) / (2 * A), (-B + sqrt(disc)) / (2 * A)])
    return [add(p, mul(d, s)) for s in roots]


def bisector_dir(a, vertex, b):
    return add(unit(sub(a, vertex)), unit(sub(b, vertex)))


def solve(f, x0):
    return findroot(f, x0)


def bisect(f, lo, hi, steps=200):
    """A root of f on [lo, hi], where f changes sign; robust where secant steps wander off."""
    lo, hi = mpf(lo), mpf(hi)
    flo = f(lo)
    if flo * f(hi) > 0:
        raise ValueError("no sign change on the bracket")
    for _ in range(steps):
        mid = (lo + hi) / 2
        fm = f(mid)
        if fm == 0:
            return mid
        if (fm < 0) == (flo < 0):
            lo, flo = mid, fm
        else:
            hi = mid
    return (lo + hi) / 2


def roots_on(f, points):
    """All roots of f found by scanning the sample points: sign changes and exact zeros."""
    found = []
    prev = None
    for x in points:
        v = f(x)
        if v is None:
            prev = None
            continue
        if abs(v) < mpf(10) ** -25:
            found.append(x)
        elif prev is not None and prev[1] * v < 0:
            found.append(bisect(f, prev[0], x))
        prev = (x, v)
    unique = []
    for r in found:
        if all(abs(r - u) > mpf(10) ** -12 for u in unique):
            unique.append(r)
    return unique
