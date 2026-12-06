#!/usr/bin/env python3
"""Own drawings of street items for Street Profiles (Bára Soukupová, 2026, MIT).
Replaces the used Streetmix drawings (parklet, food truck, vendor, utility pole, historic lamp, jersey barrier,
bike lane post, flowers) by our own ones: flat colours, one shade per surface, no outlines, no gradients, no text.
1 unit = 1 cm; the viewBox and the ground line are the same as the originals' in app/public/streetmix/.
Writes to app/public/own/ under the same file names. Run: python3 evaluation/street-items/draw.py"""
import math, os, random

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'app', 'public', 'own')


def n(x):
    s = ('%.1f' % x).rstrip('0').rstrip('.')
    return '0' if s in ('-0', '') else s


def P(*pts):
    """polygon path from points"""
    return 'M' + ' L'.join('%s %s' % (n(x), n(y)) for x, y in pts) + 'Z'


def path(d, fill, extra=''):
    return '<path d="%s" fill="%s"%s/>' % (d, fill, extra)


def poly(pts, fill):
    return path(P(*pts), fill)


def rect(x, y, w, h, fill, rx=0):
    return '<rect x="%s" y="%s" width="%s" height="%s" fill="%s"%s/>' % (
        n(x), n(y), n(w), n(h), fill, (' rx="%s"' % n(rx)) if rx else '')


def circ(x, y, r, fill):
    return '<circle cx="%s" cy="%s" r="%s" fill="%s"/>' % (n(x), n(y), n(r), fill)


def ell(x, y, rx, ry, fill, rot=0):
    if not rot:
        return '<ellipse cx="%s" cy="%s" rx="%s" ry="%s" fill="%s"/>' % (n(x), n(y), n(rx), n(ry), fill)
    t = math.radians(rot)
    dx, dy = rx * math.cos(t), rx * math.sin(t)
    return path('M%s %sA%s %s %s 1 0 %s %sA%s %s %s 1 0 %s %sZ' % (
        n(x - dx), n(y - dy), n(rx), n(ry), n(rot), n(x + dx), n(y + dy), n(rx), n(ry), n(rot), n(x - dx), n(y - dy)), fill)


def line(x1, y1, x2, y2, w, col, cap='butt'):
    return '<path d="M%s %sL%s %s" stroke="%s" stroke-width="%s" stroke-linecap="%s" fill="none"/>' % (
        n(x1), n(y1), n(x2), n(y2), col, n(w), cap)


def mirror(body, W):
    return '<g transform="matrix(-1 0 0 1 %s 0)">%s</g>' % (n(W), body)


def svg(name, W, H, comment, body):
    s = '<svg viewBox="0 0 %d %d" xmlns="http://www.w3.org/2000/svg">\n  <!-- %s -->\n%s\n</svg>\n' % (W, H, comment, body)
    os.makedirs(OUT, exist_ok=True)
    with open(os.path.join(OUT, name + '.svg'), 'w') as f:
        f.write(s)
    if len(s) > 8000:
        print('TOO BIG', name, len(s))


def blade(x, y, tx, ty, w, fill):
    """grass blade, base width w, curved to the tip"""
    mx, my = (x + tx) / 2, (y + ty) / 2
    dx = tx - x
    cx = mx + (-6 if dx > 0 else 6) * 0.0 + dx * 0.12
    return path('M%s %sQ%s %s %s %sQ%s %s %s %sZ' % (
        n(x - w / 2), n(y), n(cx - w / 3), n(my), n(tx), n(ty), n(cx + w / 2), n(my), n(x + w / 2), n(y)), fill)


# ------------------------------------------------------------------ parklet
def parklet():
    r = random.Random(7)
    g1, g2, g3, g4 = '#2f6232', '#437f3b', '#5f9a48', '#8da64e'
    wood, wood_l, wood_d, dark = '#a9835a', '#c2a070', '#7a5b3b', '#4d3b2b'
    b = []
    # end screen: horizontal timber slats between two posts, planter box on top
    b.append(rect(48, 168, 166, 57, '#4d3b2b'))
    for i in range(6):
        b.append(rect(54, 170 + i * 9.2, 154, 7.6, wood))
    b.append(rect(48, 160, 7, 65, wood_d))
    b.append(rect(207, 160, 7, 65, wood_d))
    # plants behind the planter: tall grasses and two leafy shrubs
    for i in range(33):
        x = 60 + i * 4.6 + r.uniform(-2, 2)
        h = r.uniform(62, 96) if 85 < x < 190 else r.uniform(26, 56)
        b.append(blade(x, 150, x + r.uniform(-18, 18), 150 - h, 3, r.choice([g2, g3, g4, g1])))
    for cx0, cy0, rr in ((96, 134, 30), (178, 134, 26)):
        for k in range(9):
            ang = r.uniform(0, 6.28)
            d = r.uniform(0, rr * .55)
            b.append(ell(cx0 + d * math.cos(ang) * 1.3, cy0 - 6 + d * math.sin(ang) * .6, 11, 6, r.choice([g1, g2, g2, g3]), r.uniform(-50, 50)))
    # planter box
    b.append(rect(48, 140, 166, 24, wood_d))
    b.append(rect(48, 140, 166, 3, '#94704a'))
    b.append(rect(52, 150, 158, 1.5, dark))
    # traffic-side wall seen edge-on: planter + steel post with reflector
    b.append(rect(214, 168, 26, 57, wood_d))
    b.append(rect(214, 168, 26, 3, '#94704a'))
    for i in range(14):
        x = 217 + i * 1.9 + r.uniform(-1, 1)
        b.append(blade(x, 170, x + r.uniform(-12, 9), 170 - r.uniform(30, 56), 2.6, r.choice([g2, g3, g1])))
    b.append(ell(226, 162, 12, 9, g2))
    b.append(rect(232, 110, 5, 115, '#3b4247'))
    b.append(rect(232, 110, 5, 3, '#59626a'))
    b.append(rect(232, 120, 5, 9, '#e0a030'))
    # bench towards the sidewalk: seat 45 cm, backrest to 95 cm
    b.append(rect(8, 188, 38, 37, wood_d))
    b.append(rect(8, 188, 38, 2.5, dark))
    b.append(poly([(37, 182), (45, 182), (47, 130), (40, 130)], wood))
    b.append(poly([(40, 130), (47, 130), (47.4, 126), (40.4, 126)], wood_l))
    b.append(rect(2, 180, 46, 7, wood))
    b.append(rect(2, 180, 46, 2, wood_l))
    # deck: 15 cm, top boards and joists
    b.append(rect(0, 225, 240, 15, '#8f6c46'))
    b.append(rect(0, 225, 240, 4.5, wood_l))
    b.append(rect(6, 234, 228, 6, dark))
    return ''.join(b)


# ------------------------------------------------------------------ food truck
def foodtruck():
    """our European panel van (app/public/generic/van-inbound.svg, same scale) painted teal, with a hatch flap on the left"""
    van = open(os.path.join(OUT, '..', 'generic', 'van-inbound.svg')).read()
    van = van[van.index('-->') + 3:van.rindex('</svg>')]
    for old, new in (('#f1f2f0', '#5c8f8a'), ('#c6c9cb', '#3f716c'), ('#fbfbfa', '#6fa19b'), ('#f6f7f4', '#6fa19b')):
        van = van.replace(old, new)
    b = ['<g transform="translate(98 50)">' + van + '</g>']
    # roof extractor
    b.append(rect(198, 56, 52, 12, '#9aa0a3', 2))
    b.append(rect(204, 50, 40, 7, '#b4b9bb', 2))
    # hatch flap on the sidewalk side: hinged at about 2.0 m, sticks out sideways and up, gas strut, warm valance
    b.append(line(131, 160, 74, 106, 2.4, '#8d9296'))
    b.append(poly([(134, 108), (134, 116), (46, 100), (46, 92)], '#3f716c'))
    b.append(poly([(134, 108), (134, 110), (46, 94), (46, 92)], '#7fb0aa'))
    b.append(rect(42, 94, 5, 24, '#e0a030'))
    b.append(rect(129, 104, 6, 14, '#8d9296'))
    # narrow counter shelf and bracket
    b.append(rect(96, 196, 30, 4, '#a3a8ab'))
    b.append(rect(104, 200, 3, 12, '#7c8185'))
    # A-frame menu board, blank
    b.append(poly([(18, 320), (21, 320), (41, 236), (38, 236)], '#2b3033'))
    b.append(poly([(64, 320), (61, 320), (41, 236), (44, 236)], '#2b3033'))
    b.append(rect(36, 233, 10, 5, '#454c50', 1))
    b.append(rect(24, 294, 34, 2.5, '#454c50'))
    return ''.join(b)


# ------------------------------------------------------------------ vendor
def vendor():
    b = []
    cl = ''
    # umbrella pole behind the person
    b.append(rect(68.5, 22, 3, 120, '#6b6f72'))
    b.append(circ(70, 8, 2.6, '#6b6f72'))
    for i in range(8):                       # canopy: eight vertical strips under a dome
        xa, xb = 6 + i * 16, 22 + i * 16
        top = lambda x: 40 - 120 * ((x - 6) / 128) * (1 - (x - 6) / 128)
        pts = [(xa, top(xa)), ((xa + xb) / 2, top((xa + xb) / 2)), (xb, top(xb)), (xb, 40), (xa, 40)]
        b.append(poly(pts, '#b8473c' if i % 2 == 0 else '#efe9d8'))
    for i in range(8):                       # scalloped hem
        b.append(ell(14 + i * 16, 40, 8, 3.2, '#b8473c' if i % 2 == 0 else '#efe9d8'))
    # person
    b.append(rect(58, 150, 11, 63, '#4d5358'))
    b.append(rect(71, 150, 11, 63, '#4d5358'))
    b.append(rect(56, 212, 14, 8, '#3a2f28', 3))
    b.append(rect(70, 212, 14, 8, '#3a2f28', 3))
    b.append(path('M52 66 Q70 58 88 66 L90 124 L88 156 H52 L50 124Z', '#e6dcc3'))
    b.append(path('M56 92 H84 V156 H56Z', '#f1ece0'))
    b.append(rect(65, 58, 10, 9, '#a87c5c'))
    b.append(ell(70, 50, 9.5, 11, '#b88a68'))
    b.append(path('M60 47 Q61 36 70 36 Q80 36 80 47 Z', '#3a4a5a'))
    b.append(rect(58, 45, 24, 3.5, '#3a4a5a', 1.5))
    # handcart: two wheels seen edge-on, axle, crate, counter
    for x in (23, 111):
        b.append(rect(x, 164, 6, 56, '#2a2c2e', 3))
        b.append(rect(x + 1.5, 188, 3, 8, '#8d9296'))
    b.append(rect(29, 191, 82, 3, '#6b6f72'))
    b.append(rect(37, 186, 3, 34, '#6b6f72'))
    b.append(rect(100, 186, 3, 34, '#6b6f72'))
    b.append(rect(30, 146, 80, 42, '#8f6c46'))
    for y in (158, 170, 181):
        b.append(rect(30, y, 80, 1.6, '#6a4f33'))
    b.append(rect(26, 141, 88, 6, '#b99567'))
    b.append(rect(26, 141, 88, 2, '#d0b184'))
    # glass display with goods
    b.append(rect(34, 126, 72, 15, '#c9a14a'))
    for x, c in ((38, '#b8381f'), (52, '#f0b92a'), (66, '#b8381f'), (80, '#5f9a3a'), (92, '#f0b92a')):
        b.append(ell(x + 6, 136, 7, 5, c))
    b.append(path('M32 141 L36 114 H104 L108 141Z', '#cfe0e4', ' opacity=".25"'))
    b.append(rect(32, 139, 76, 2.4, '#7d848a'))
    b.append(poly([(36, 114), (104, 114), (105, 117), (35, 117)], '#7d848a'))
    # arms resting on the counter in front of the display
    for sx, hx in ((1, 56), (-1, 84)):
        sh = 70 + sx * -18
        b.append(poly([(sh - 3, 68), (sh + 4, 70), (hx + 4, 138), (hx - 5, 138)], '#d9ceb2'))
        b.append(ell(hx, 141, 5.5, 4, '#b88a68'))
    return ''.join(b)


# ------------------------------------------------------------------ utility pole
def pole(transformer_left=True):
    wd, wl, wk = '#7a6a55', '#8f7e66', '#5f5140'
    por, pord = '#a2b3a8', '#7f9186'
    b = []
    cx = 120

    def hw(y):
        return 10.5 + 5.5 * (y - 10) / 910

    # shaft with a chamfered top
    b.append(poly([(cx - hw(10), 14), (cx - hw(10) + 3, 9), (cx + hw(10) - 3, 9), (cx + hw(10), 14),
                   (cx + hw(920), 920), (cx - hw(920), 920)], wd))
    b.append(poly([(cx - hw(10), 14), (cx - hw(10) + 6, 14), (cx - hw(920) + 9, 920), (cx - hw(920), 920)], wl))
    b.append(poly([(cx + 2, 12), (cx + hw(10), 14), (cx + hw(920), 920), (cx + 6, 920)], wk))
    for x0, y0, y1 in ((-2, 190, 330), (3, 420, 600), (-5, 640, 780), (1, 300, 380)):
        b.append(line(cx + x0, y0, cx + x0 + 1, y1, 1, wk))
    b.append(circ(cx + 4, 600, 2.2, '#4b3f31'))
    b.append(ell(cx - 3, 380, 4, 5.5, '#6a5a46'))
    # braces and two crossarms
    for (y, x1, x2) in ((60, 20, 220), (148, 20, 220)):
        for s in (-1, 1):
            b.append(poly([(cx + s * 9, y + 40), (cx + s * 9, y + 31), (cx + s * 62, y + 12), (cx + s * 62, y + 16)], wk))
        b.append(rect(x1, y, x2 - x1, 16, wd))
        b.append(rect(x1, y, x2 - x1, 3.5, wl))
        b.append(rect(x1, y + 11.5, x2 - x1, 4.5, wk))
        b.append(rect(cx - 13, y - 1, 26, 18, wd))
        b.append(circ(cx - 5, y + 7, 2, '#4b3f31'))
        b.append(circ(cx + 5, y + 7, 2, '#4b3f31'))
        for xi in (40, 96, 144, 200):
            b.append(rect(xi - 2, y - 7, 4, 8, '#6a5a46'))
            b.append(path('M%s %sh16 l-2 5 h-12 z' % (n(xi - 8), n(y - 6)), por))
            b.append(rect(xi - 6, y - 11, 12, 6, por))
            b.append(rect(xi - 4.5, y - 15, 9, 5, por))
            b.append(rect(xi - 8, y - 6, 16, 1.6, pord))
            b.append(rect(xi - 6, y - 11, 12, 1.4, pord))
            b.append(rect(xi - 4.5, y - 15, 9, 1.4, pord))
            b.append(circ(xi, y - 17, 3, '#26292b'))
    # pole-mounted transformer can with bracket bands and leads
    s = -1 if transformer_left else 1
    tx = cx + s * 36
    b.append(rect(tx - 22, 200, 44, 76, '#cfd1cf', 4))
    b.append(rect(tx - 22, 200, 14, 76, '#bfc2c0', 4))
    b.append(rect(tx - 25, 195, 50, 8, '#a7aaa9', 4))
    b.append(rect(tx - 22, 218, 44, 3, '#b2b5b4'))
    b.append(rect(tx - 22, 254, 44, 3, '#b2b5b4'))
    bx0 = cx + s * 12 - (14 if s < 0 else 0)
    b.append(rect(bx0, 208, 14, 6, '#4b3f31'))
    b.append(rect(bx0, 258, 14, 6, '#4b3f31'))
    bs = (tx - 9, tx + 9)
    for bx in bs:
        b.append(rect(bx - 2.5, 182, 5, 14, por))
        b.append(rect(bx - 4, 185, 8, 2.4, pord))
        b.append(rect(bx - 4, 190, 8, 2.4, pord))
    for bx, t in zip(bs, (96, 40) if s < 0 else (144, 200)):
        b.append('<path d="M%s 182 L%s 150" stroke="#26292b" stroke-width="1.8" fill="none"/>' % (n(bx), n(t)))
    return ''.join(b)


# ------------------------------------------------------------------ historic lamp
def lamp():
    fe, fl, fd = '#2d3532', '#434c48', '#1d2321'
    gl, gh = '#d6d5ae', '#ece8c6'
    cx = 61
    b = []
    # plinth and fluted cast base
    b.append(poly([(cx - 17, 460), (cx - 17, 453), (cx - 14, 450), (cx + 14, 450), (cx + 17, 453), (cx + 17, 460)], fe))
    b.append(rect(cx - 15, 442, 30, 9, fe))
    b.append(rect(cx - 17, 438, 34, 5, fl))
    b.append(path('M%s 438 C%s 410 %s 392 %s 360 H%s C%s 392 %s 410 %s 438Z' % (
        n(cx - 13), n(cx - 12), n(cx - 8), n(cx - 7), n(cx + 7), n(cx + 8), n(cx + 12), n(cx + 13)), fe))
    for dx in (-8, -3, 2, 7):
        b.append(path('M%s 434 C%s 410 %s 392 %s 364 h2 C%s 392 %s 410 %s 434Z' % (
            n(cx + dx * 1.3), n(cx + dx * 1.15), n(cx + dx * .65), n(cx + dx * .75),
            n(cx + dx * .65 + 1.5), n(cx + dx * 1.15 + 1.6), n(cx + dx * 1.3 + 1.6)), fl))
    b.append(rect(cx - 10, 356, 20, 6, fl))
    b.append(rect(cx - 8, 351, 16, 5, fe))
    # shaft, slightly tapering, with a lit left edge
    b.append(poly([(cx - 4.8, 352), (cx - 3.4, 60), (cx + 3.4, 60), (cx + 4.8, 352)], fe))
    b.append(poly([(cx - 4.8, 352), (cx - 3.4, 60), (cx - 1.6, 60), (cx - 2.2, 352)], fl))
    b.append(poly([(cx + 2.4, 352), (cx + 1.8, 60), (cx + 3.4, 60), (cx + 4.8, 352)], fd))
    # lamplighter's ladder bar
    b.append(rect(cx - 14, 138, 28, 3, fe))
    b.append(circ(cx - 14, 139.5, 3.2, fe))
    b.append(circ(cx + 14, 139.5, 3.2, fe))
    # capital with a leaf collar, then spire and finial
    b.append(path('M%s 76 Q%s 64 %s 56 H%s Q%s 64 %s 76Z' % (n(cx - 4), n(cx - 11), n(cx - 6), n(cx + 6), n(cx + 11), n(cx + 4)), fe))
    b.append(rect(cx - 7, 74, 14, 4, fl))
    b.append(rect(cx - 6, 52, 12, 5, fe))
    b.append(poly([(cx - 3.4, 52), (cx - 1.4, 30), (cx + 1.4, 30), (cx + 3.4, 52)], fe))
    b.append(ell(cx, 26, 4.2, 6, fe))
    b.append(poly([(cx - 1.4, 21), (cx, 8), (cx + 1.4, 21)], fe))
    # scroll bracket to the left, volute at the shaft, hook for the lantern
    b.append('<path d="M%s 84 C%s 60 %s 58 26 58 M26 58 V63" stroke="%s" stroke-width="3.4" fill="none" stroke-linecap="round"/>' % (
        n(cx), n(cx - 8), n(cx - 22), fe))
    b.append('<path d="M%s 70 C%s 76 %s 80 %s 74 C%s 69 %s 66 %s 68" stroke="%s" stroke-width="2.2" fill="none" stroke-linecap="round"/>' % (
        n(cx - 4), n(cx - 12), n(cx - 24), n(cx - 24), n(cx - 24), n(cx - 18), n(cx - 18), fe))
    lx = 26
    lan = len(b)
    # lantern: roof, four-pane glazing (two seen), base plate and drop
    b.append(poly([(lx - 3, 62), (lx + 3, 62), (lx + 3, 66), (lx - 3, 66)], fe))
    b.append(path('M%s 66 L%s 66 L%s 86 Q%s 88 %s 88 H%s Q%s 88 %s 86Z' % (
        n(lx - 3), n(lx + 3), n(lx + 22), n(lx), n(lx), n(lx), n(lx), n(lx - 22)), fe))
    b.append(poly([(lx - 22, 86), (lx - 3, 66), (lx + 3, 66), (lx + 22, 86), (lx + 22, 89), (lx - 22, 89)], fe))
    b.append(poly([(lx - 3, 66), (lx + 3, 66), (lx + 14, 78), (lx + 8, 78)], fl))
    b.append(poly([(lx - 17, 89), (lx + 17, 89), (lx + 12, 128), (lx - 12, 128)], fe))
    b.append(poly([(lx - 14.5, 91), (lx - 1.5, 91), (lx - 1.5, 125), (lx - 10.5, 125)], gl))
    b.append(poly([(lx + 1.5, 91), (lx + 14.5, 91), (lx + 10.5, 125), (lx + 1.5, 125)], gl))
    b.append(poly([(lx - 12, 93), (lx - 8, 93), (lx - 9.6, 112), (lx - 12.4, 112)], gh))
    b.append(rect(lx - 1.5, 89, 3, 39, fe))
    b.append(rect(lx - 15, 126, 30, 4, fe))
    b.append(poly([(lx - 8, 130), (lx + 8, 130), (lx + 3, 136), (lx - 3, 136)], fl))
    b.append(poly([(lx - 1.4, 136), (lx + 1.4, 136), (lx, 144)], fe))
    b[lan:] = ['<g transform="translate(%d 62) scale(1.16) translate(%d -62)">' % (lx, -lx)] + b[lan:] + ['</g>']
    return ''.join(b)


# ------------------------------------------------------------------ jersey barrier
def jersey():
    prof = [(4, 120), (4, 112), (21.5, 84), (26.8, 23), (43.2, 23), (48.5, 84), (66, 112), (66, 120)]
    b = [poly(prof, '#a9a7a1')]
    b.append('<g transform="translate(35 120) scale(.88 .93) translate(-35 -120)">' + poly(prof, '#bcbab4') + '</g>')
    b.append(poly([(26.8, 23), (43.2, 23), (43.4, 27), (26.6, 27)], '#d4d3ce'))
    b.append(rect(4, 112, 62, 1.4, '#9a9892'))
    return ''.join(b)


# ------------------------------------------------------------------ bike lane post
def divider():
    b = []
    b.append(path('M1 80 Q1 75 6 75 H14 Q19 75 19 80Z', '#4f5558'))
    b.append(rect(1, 78, 18, 2, '#3c4144'))
    b.append(circ(5, 78.4, .9, '#8a9196'))
    b.append(circ(15, 78.4, .9, '#8a9196'))
    b.append(path('M7.2 76 L7.6 19 Q7.6 15.6 10 15.6 Q12.4 15.6 12.4 19 L12.8 76Z', '#f1f1ec'))
    b.append(path('M10.6 76 L10.7 15.7 Q12.4 15.8 12.4 19 L12.8 76Z', '#d6d8d4'))
    for y0 in (24, 38):
        b.append(rect(7.5, y0, 5, 7, '#c4292c'))
        b.append(rect(10.6, y0, 2, 7, '#a82023'))
    b.append(rect(7.4, 31, 5.2, 1.4, '#e8e8e4'))
    return ''.join(b)


# ------------------------------------------------------------------ flowers
def flowers(c1, c2, centre, seed, spikes):
    r = random.Random(seed)
    greens = ['#2c5f2f', '#3f7a3a', '#5b9a45', '#78ad55']
    leaves = {g: [] for g in greens}
    dots = {c1: [], c2: [], centre or 'x': []}

    def leaf(bx, ang, L, wd, fill):
        a = math.radians(ang)
        tx, ty = bx + L * math.cos(a), 80 - L * math.sin(a)
        px, py = math.sin(a) * wd, math.cos(a) * wd
        mx, my = bx + L * .5 * math.cos(a), 80 - L * .5 * math.sin(a)
        leaves[fill].append('M%s 80Q%s %s %s %sQ%s %s %s 80Z' % (
            n(bx), n(mx + px), n(my + py), n(tx), n(ty), n(mx - px), n(my - py), n(bx)))

    for i in range(20):
        leaf(r.uniform(24, 88), r.uniform(30, 150), r.uniform(22, 36), r.uniform(3, 5), greens[0])
    for i in range(16):
        leaf(r.uniform(24, 88), r.uniform(40, 140), r.uniform(16, 26), r.uniform(2.6, 4), greens[1])
    for i in range(14):
        leaf(r.uniform(26, 86), r.uniform(55, 125), r.uniform(10, 18), r.uniform(2.2, 3.4), greens[2 + i % 2])
    b = [rect(17, 76, 78, 4, '#5b4636', 2)]
    for g in greens[:2]:
        b.append(path(''.join(leaves[g]), g))
    for i in range(12):                              # rounded leaves low at the front
        b.append(ell(r.uniform(24, 88), r.uniform(68, 77), r.uniform(6, 9), r.uniform(3.5, 5), r.choice(greens[1:]), r.uniform(-25, 25)))
    for g in greens[2:]:
        b.append(path(''.join(leaves[g]), g))
    stems = []
    for i in range(spikes):                          # tall stems with spikes of small flowers
        x = 27 + i * (58 / max(spikes - 1, 1)) + r.uniform(-3, 3)
        top = r.uniform(24, 36)
        lean = r.uniform(-5, 5)
        stems.append('M%s 76Q%s %s %s %s' % (n(x), n(x + lean * .3), n((76 + top) / 2), n(x + lean), n(top + 6)))
        for k in range(8):
            dots[c2 if k % 3 == 0 else c1].append((x + lean * (1 - k * .02) + r.uniform(-1.8, 1.8), top + 6 + k * 3.3, 2.9 - k * .12))
    b.append('<path d="%s" stroke="#3f7a3a" stroke-width="1" fill="none"/>' % ''.join(stems))
    for i in range(30):                              # flower heads among the leaves
        dots[c2 if i % 3 == 0 else c1].append((r.uniform(22, 90), r.uniform(44, 72), r.uniform(2.3, 3.4)))
        if centre and i % 3:
            dots[centre].append((dots[c1][-1][0], dots[c1][-1][1], .9))
    for c, lst in dots.items():
        if lst:
            b.append('<g fill="%s">%s</g>' % (c, ''.join('<circle cx="%s" cy="%s" r="%s"/>' % (n(x), n(y), n(rr)) for x, y, rr in lst)))
    return ''.join(b)


COMMENT = '%s. Own drawing, Bára Soukupová, 2026, MIT. 1 px = 1 cm, %s'


def main():
    pk = parklet()
    c = COMMENT % ('Parklet in a parking lane seen end-on: 15 cm timber deck, bench towards the sidewalk, slatted end screen with a planter, planter and steel post on the traffic side', 'opens to the left (sidewalk on the left)')
    svg('yerba-buena-parklet-left-v02', 240, 240, c, pk)
    svg('yerba-buena-parklet-right-v02', 240, 240, c.replace('left (sidewalk on the left)', 'right (sidewalk on the right)'), mirror(pk, 240))
    ft = foodtruck()
    c = COMMENT % ('Food truck, neutral modern step van seen from the front, serving hatch with a raised awning and a blank menu board', 'serving side on the left, ground y = 320')
    svg('foodtruck-left', 450, 320, c, ft)
    svg('foodtruck-right', 450, 320, c.replace('left, ground', 'right, ground'), mirror(ft, 450))
    svg('vendor-handcart', 140, 220, COMMENT % ('Street vendor behind a two-wheeled handcart with a glass display, under a striped umbrella', 'vendor 1.75 m'), vendor())
    for side, tl in (('left', True), ('right', False)):
        svg('utility-pole-' + side, 240, 920, COMMENT % ('Wooden utility pole 9 m with two crossarms, pin insulators and a transformer can on the %s' % side, 'ground at the bottom edge'), pole(tl))
    lp = lamp()
    c = COMMENT % ('Historic cast-iron street lamp of the Central European kind: fluted base, slender shaft, scroll bracket, four-pane lantern, lantern on the %s', 'height 4.5 m, shaft at x = 60')
    svg('lamp-traditional-left', 120, 460, c % 'left', lp)
    svg('lamp-traditional-right', 120, 460, c % 'right', mirror(lp, 120))
    svg('jersey-barrier-concrete', 70, 120, COMMENT % ('Concrete New Jersey barrier seen end-on (wide foot, short vertical, slopes, narrow top)', 'height 97 cm, base 62 cm'), jersey())
    svg('bike-lane-divider', 20, 80, COMMENT % ('Flexible white delineator post with two red reflective bands on a rubber base', 'height 64 cm'), divider())
    for col, (c1, c2, ctr, seed, sp) in {
            'red': ('#c8262f', '#e0524f', '', 11, 5), 'yellow': ('#f0bd22', '#f6d868', '', 12, 5),
            'blue': ('#4a6fc2', '#86a0e2', '', 13, 6), 'white': ('#f5f5ef', '#dedfd4', '#e8b930', 14, 4)}.items():
        svg('flowers-' + col, 100, 80, COMMENT % ('Low bed of flowering perennials, %s flowers among green leaves' % col, 'bed 76 cm wide'), flowers(c1, c2, ctr, seed, sp))
    print('done')


if __name__ == '__main__':
    main()
