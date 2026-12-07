#!/usr/bin/env python3
"""Own drawings of lane separators for Street Profiles (Bára Soukupová, 2026, MIT).
Family of the flexible post divider() in ../street-items/draw.py: flat colours, one shade per surface, no outlines, no text.
1 unit = 1 cm, ground = bottom edge of the viewBox. Writes to app/public/own/. Run: python3 evaluation/separators/draw.py"""
import os, random, sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', 'street-items'))
import draw as D
from draw import n, poly, rect, ell, path, circ, blade

D.OUT = os.path.join(HERE, '..', '..', 'app', 'public', 'own')
COMMENT = '%s. Own drawing, © Bára Soukupová, 2026, MIT. 1 px = 1 cm, %s'


def xat(p, q, y):
    """x of the segment p-q at height y"""
    t = (y - p[1]) / (q[1] - p[1])
    return p[0] + (q[0] - p[0]) * t


def clip(pts, clipper):
    """Sutherland-Hodgman: polygon pts clipped by a convex polygon (clockwise in screen coordinates)"""
    out = pts
    for i in range(len(clipper)):
        a, b = clipper[i], clipper[(i + 1) % len(clipper)]
        inp, out = out, []
        side = lambda p: (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])
        for j in range(len(inp)):
            p, q = inp[j], inp[(j + 1) % len(inp)]
            sp, sq = side(p), side(q)
            if sp >= 0:
                out.append(p)
            if (sp >= 0) != (sq >= 0):
                t = sp / (sp - sq)
                out.append((p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t))
        if not out:
            break
    return out


# ------------------------------------------------------------------ bump (zebra / armadillo)
def bump(y0=0):
    """hump 25 cm wide, 9 cm high, steeper on the traffic side (right); yellow band on the top. y0 = shift down."""
    blk, blk_l, blk_d, yel, yel_d = '#2b2e30', '#43484b', '#1d2022', '#f0c32c', '#d1a51d'
    prof = [(2.5, 12), (3.2, 10), (9, 5.2), (11.5, 3), (16.5, 3), (22, 5.6), (26.8, 10), (27.5, 12)]
    sh = lambda pts: [(x, y + y0) for x, y in pts]
    b = [poly(sh(prof), blk)]
    b.append(poly(sh([(2.5, 12), (3.2, 10), (9, 5.2), (11.5, 3), (13, 3), (7, 8.6), (5.5, 12)]), blk_l))
    b.append(poly(sh([(22, 5.6), (26.8, 10), (27.5, 12), (24, 12), (20.5, 7)]), blk_d))
    # yellow band over the top, from y = 3 to 6
    yb = 7
    xl = xat(prof[1], prof[2], yb)
    xr = xat(prof[5], prof[6], yb)
    cap = [(xl, yb), (xat(prof[2], prof[3], 4), 4), (11.5, 3), (16.5, 3), (xat(prof[4], prof[5], 4), 4), (xr, yb)]
    b.append(poly(sh(cap), yel))
    b.append(poly(sh([((cap[-1][0] + 16.5) / 2, 3.6), (16.5, 3), (xat(prof[4], prof[5], 4), 4), (xr, yb), (xr - 2.5, yb)]), yel_d))
    return ''.join(b)


# ------------------------------------------------------------------ kerb
def kerb():
    g, gl, gd, gt, w = '#a9a7a1', '#bcbab4', '#979590', '#cfcdc8', '#ecebe6'
    prof = [(2, 14), (2, 5.5), (5, 2), (27, 2), (30, 5.5), (30, 14)]
    b = [poly(prof, g)]
    b.append(poly([(2, 14), (2, 5.5), (5, 2), (8, 2), (8, 14)], gl))
    b.append(poly([(24, 14), (24, 2), (27, 2), (30, 5.5), (30, 14)], gd))
    b.append(rect(8.5, 2, 15, 2.6, w))                                          # white paint on the top
    b.append(rect(2, 12.2, 28, 1.8, gd))                                      # dirty foot
    return ''.join(b)


# ------------------------------------------------------------------ planter
def planter():
    r = random.Random(21)
    c, cl, cd, rim, rimd = '#b3b1ab', '#c3c1bb', '#9d9b95', '#cac8c2', '#8f8d88'
    g = ['#2c5f2f', '#437f3b', '#5f9a48', '#8da64e']
    b = []
    # plants behind the rim: low shrub mass and a few tall grasses
    for i in range(7):
        x = 12 + i * 6 + r.uniform(-1, 1)
        b.append(blade(x, 52, x + r.uniform(-9, 9), r.uniform(5, 22), 5, r.choice([g[0], g[1]])))
    for cx0, cy0, rr in ((20, 36, 13), (40, 34, 14), (30, 28, 12)):
        b.append(ell(cx0, cy0, rr, rr * .8, g[1]))
    for cx0, cy0, rr in ((17, 38, 9), (43, 36, 9), (30, 24, 8)):
        b.append(ell(cx0, cy0, rr, rr * .75, g[2]))
    for i in range(5):
        x = 14 + i * 8 + r.uniform(-1, 1)
        b.append(blade(x, 52, x + r.uniform(-7, 7), r.uniform(12, 30), 4.4, g[3]))
    # box
    b.append(rect(5, 48, 50, 42, c))
    b.append(rect(5, 48, 9, 42, cl))
    b.append(rect(46, 48, 9, 42, cd))
    b.append(rect(3, 45, 54, 7, rim))                                         # lip
    b.append(rect(3, 50, 54, 2, rimd))
    b.append(rect(5, 86, 50, 4, cd))                                          # foot in shade
    return ''.join(b)


# ------------------------------------------------------------------ bump with a post
def post(cx, top, bottom):
    b = []
    b.append(path('M%s %s L%s %s Q%s %s %s %s Q%s %s %s %s L%s %sZ' % (
        n(cx - 2.6), n(bottom), n(cx - 2.4), n(top + 3), n(cx - 2.4), n(top), n(cx), n(top),
        n(cx + 2.4), n(top), n(cx + 2.4), n(top + 3), n(cx + 2.6), n(bottom)), '#f1f1ec'))
    b.append(path('M%s %s L%s %s Q%s %s %s %s L%s %sZ' % (
        n(cx + .4), n(bottom), n(cx + .4), n(top + .1), n(cx + 2.4), n(top + .2), n(cx + 2.4), n(top + 3), n(cx + 2.6), n(bottom)), '#d6d8d4'))
    for y0 in (top + 8, top + 22):
        b.append(rect(cx - 2.5, y0, 5, 9, '#c4292c'))
        b.append(rect(cx + .4, y0, 2.1, 9, '#a82023'))
    b.append(rect(cx - 2.5, top + 17.2, 5, 1.6, '#e8e8e4'))
    return ''.join(b)


def bump_post():
    return bump(68) + post(14, 5, 73.5)


# ------------------------------------------------------------------ delineator panel
def panel():
    x0, x1, top, bot = 8, 22, 6, 105
    shape = [(x0, top + 3), (x0 + 3, top), (x1 - 3, top), (x1, top + 3), (x1, bot), (x0, bot)]
    b = [poly(shape, '#f1f1ec')]
    red = '#c4292c'
    s = 12                                   # vertical period of the stripes
    k = 0
    y = top - 14 - (x1 - x0)
    while y < bot:
        if k % 2 == 0:
            st = [(x0 - 1, y + (x1 - x0 + 2)), (x1 + 1, y), (x1 + 1, y + s), (x0 - 1, y + s + (x1 - x0 + 2))]
            # diagonal rising to the right: top edge slopes up to the right
            c = clip(st, shape)
            if len(c) > 2:
                b.append(poly(c, red))
        y += s
        k += 1
    b.append('<path d="%s" fill="#000" fill-opacity=".14"/>' % D.P((x1 - 3, top), (x1, top + 3), (x1, bot), (x1 - 3, bot)))
    b.append(rect(x0, top + 3, 1.2, bot - top - 3, '#fff', 0).replace('/>', ' fill-opacity=".5"/>'))
    # rubber foot
    b.append(path('M4 110 Q4 104.5 8.5 104.5 H21.5 Q26 104.5 26 110Z', '#3e4346'))
    b.append(rect(4, 107.5, 22, 2.5, '#2b2e30'))
    b.append(rect(8.5, 104.5, 13, 1.4, '#5a6064'))
    return ''.join(b)


def main():
    D.svg('separator-bump', 30, 12, COMMENT % ('Lane separator bump (zebra / armadillo type): low black rubber hump with a yellow reflective band on the top, seen end-on', 'height 9 cm, width 25 cm'), bump())
    D.svg('separator-kerb', 32, 14, COMMENT % ('Low concrete separation kerb with chamfered top edges and white paint on the top, seen end-on', 'height 12 cm, width 28 cm'), kerb())
    D.svg('separator-planter', 60, 90, COMMENT % ('Long concrete planter used as a cycle lane barrier, seen end-on, with shrubs and grasses', 'box 50 x 45 cm, plants to 85 cm'), planter())
    D.svg('separator-bump-post', 30, 80, COMMENT % ('Zebra bump with a short flexible white post with red reflective bands standing in it, seen end-on', 'height 75 cm'), bump_post())
    D.svg('separator-panel', 30, 110, COMMENT % ('Vertical red-white delineator panel (Leitbake) on a black rubber foot, seen from the front', 'board 14 cm wide, 99 cm tall, total height 105 cm'), panel())
    print('done')


if __name__ == '__main__':
    main()
