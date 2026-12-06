# Own cyclists for Street Profiles (1 unit = 1 cm). Original drawings that only match the flat Streetmix look.
# python3 draw.py writes app/public/generic/cyclist-*.svg and cargo-bike-*.svg
# viewBox 0 0 80 180 (cargo bike 0 0 100 180), centred on x = 40 (50), tyre on the bottom edge, head top at y = 5.
import math, os
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../app/public/generic")
INK, INKL = "#2a2b2a", "#444644"

def f(v):
    return ("%.1f" % v).rstrip("0").rstrip(".")

def P(col, pts):
    return '<path fill="%s" d="M%sZ"/>' % (col, "L".join("%s,%s" % (f(x), f(y)) for x, y in pts))

def D(col, d):
    return '<path fill="%s" d="%s"/>' % (col, d)

def R(col, x, y, w, h, rx=0):
    return '<rect fill="%s" x="%s" y="%s" width="%s" height="%s"%s/>' % (col, f(x), f(y), f(w), f(h), ' rx="%s"' % f(rx) if rx else "")

def E(col, cx, cy, rx, ry):
    return '<ellipse fill="%s" cx="%s" cy="%s" rx="%s" ry="%s"/>' % (col, f(cx), f(cy), f(rx), f(ry))

def mir(pts, cx=40):
    return [(2 * cx - x, y) for x, y in pts]

def limb(pts, ws, part="all"):
    """polygon around a centre line with width per point; part 'right' = the right half only (shadow facet)."""
    L, Rr = [], []
    for i, (x, y) in enumerate(pts):
        a = pts[max(i - 1, 0)]; b = pts[min(i + 1, len(pts) - 1)]
        dx, dy = b[0] - a[0], b[1] - a[1]; n = math.hypot(dx, dy) or 1
        nx, ny = -dy / n, dx / n
        h = ws[i] / 2
        L.append((x + nx * h, y + ny * h)); Rr.append((x - nx * h, y - ny * h))
    if part == "right":
        return pts + Rr[::-1]
    if part == "left":
        return L + pts[::-1]
    return L + Rr[::-1]

def limb2(light, dark, pts, ws):
    """limb in two tones: light, dark facet on the viewer's right half"""
    return P(light, limb(pts, ws)) + P(dark, limb(pts, ws, "right"))

def svg(body, w=80, name=""):
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 %d 180">%s</svg>\n' % (w, "".join(body))

def write(name, s):
    os.makedirs(OUT, exist_ok=True)
    with open(os.path.join(OUT, name + ".svg"), "w") as fh:
        fh.write(s)

# ---------------------------------------------------------------- parts
def wheel(cx=40, top=117, w=5.6):
    return [R(INK, cx - w / 2, top, w, 180 - top, w / 2), R(INKL, cx - w / 2, top + 3, 1.3, 180 - top - 8, .6)]

def helmet_in(c, cd, cx=40, y=5):
    # smooth dome with vents and a visor line (front)
    return [D(c, "M%s,%s C%s,%s %s,%s %s,%s L%s,%s Q%s,%s %s,%s Z" % (
                f(cx - 11), f(y + 17), f(cx - 12), f(y - 3), f(cx + 12), f(y - 3), f(cx + 11), f(y + 17),
                f(cx + 11), f(y + 18), f(cx), f(y + 15.5), f(cx - 11), f(y + 18))),
            D(cd, "M%s,%s Q%s,%s %s,%s L%s,%s Q%s,%s %s,%s Z" % (
                f(cx - 11), f(y + 14), f(cx), f(y + 11.5), f(cx + 11), f(y + 14),
                f(cx + 11), f(y + 18), f(cx), f(y + 15.5), f(cx - 11), f(y + 18))),
            R(cd, cx - 6, y + 3, 2, 6, 1), R(cd, cx - 1, y + 1.6, 2, 7, 1), R(cd, cx + 4, y + 3, 2, 6, 1)]

def helmet_out(c, cd, cx=40, y=5):
    return [D(c, "M%s,%s C%s,%s %s,%s %s,%s L%s,%s Q%s,%s %s,%s Z" % (
                f(cx - 11), f(y + 18), f(cx - 12), f(y - 3), f(cx + 12), f(y - 3), f(cx + 11), f(y + 18),
                f(cx + 11), f(y + 19), f(cx), f(y + 17.5), f(cx - 11), f(y + 19))),
            D(cd, "M%s,%s Q%s,%s %s,%s L%s,%s Q%s,%s %s,%s Z" % (
                f(cx - 11), f(y + 14), f(cx), f(y + 16), f(cx + 11), f(y + 14),
                f(cx + 11), f(y + 19), f(cx), f(y + 17.5), f(cx - 11), f(y + 19))),
            R(cd, cx - 5, y + 3, 2, 8, 1), R(cd, cx - 1, y + 1.5, 2, 9, 1), R(cd, cx + 3, y + 3, 2, 8, 1)]

def face(sk, skd, cx=40, y=14):
    # two-tone face, no eyes (Streetmix faces have none)
    return [D(sk, "M%s,%s L%s,%s L%s,%s Q%s,%s %s,%s Q%s,%s %s,%s Z" % (
                f(cx - 8.5), f(y), f(cx + 8.5), f(y), f(cx + 8.5), f(y + 12), f(cx + 7), f(y + 17.5), f(cx), f(y + 19.5),
                f(cx - 7), f(y + 17.5), f(cx - 8.5), f(y + 12))),
            D(skd, "M%s,%s L%s,%s L%s,%s Q%s,%s %s,%s L%s,%s Z" % (
                f(cx + 1), f(y), f(cx + 8.5), f(y), f(cx + 8.5), f(y + 12), f(cx + 7), f(y + 17.5), f(cx), f(y + 19.5), f(cx + 1), f(y + 12)))]

def shoe_in(x, y, c, cd):
    return [D(c, "M%s,%s L%s,%s L%s,%s Q%s,%s %s,%s Q%s,%s %s,%s Z" % (f(x - 5), f(y), f(x + 5), f(y), f(x + 5.5), f(y + 4), f(x + 5.5), f(y + 8.6), f(x), f(y + 8.6), f(x - 5.5), f(y + 8.6), f(x - 5.5), f(y + 4))),
            D(cd, "M%s,%s L%s,%s L%s,%s Q%s,%s %s,%s Z" % (f(x), f(y), f(x + 5), f(y), f(x + 5.5), f(y + 4), f(x + 5.5), f(y + 8.6), f(x), f(y + 8.6))),
            R(INK, x - 9, y + 7.5, 18, 2)]

def shoe_out(x, y, c, cd):
    return [R(INK, x - 9, y + 5, 18, 2),
            D(c, "M%s,%s L%s,%s L%s,%s Q%s,%s %s,%s L%s,%s Q%s,%s %s,%s Z" % (f(x - 4), f(y), f(x + 4), f(y), f(x + 5), f(y + 4), f(x + 5), f(y + 6.8), f(x + 3), f(y + 6.8), f(x - 3), f(y + 6.8), f(x - 5), f(y + 6.8), f(x - 5), f(y + 4))),
            D(cd, "M%s,%s L%s,%s L%s,%s Q%s,%s %s,%s L%s,%s Z" % (f(x), f(y), f(x + 4), f(y), f(x + 5), f(y + 4), f(x + 5), f(y + 6.8), f(x + 3), f(y + 6.8), f(x), f(y + 6.8)))]

def knee(c, cd, x, y, rx, ry):
    return [E(c, x, y, rx, ry), D(cd, "M%s,%s A%s,%s 0 0 1 %s,%s Z" % (f(x), f(y - ry), f(rx), f(ry), f(x), f(y + ry)))]

def head(view, s, cx=40):
    """head group, scaled by 1.1 about the head top (40, 5)"""
    inb = view == "in"
    sk, skd = s["skin"]
    hairc = s["hair"][0]; hairl = "#HAIRL"
    kind = s.get("hairstyle", "short")
    helm = s.get("helmet")
    o = []
    if inb:
        if kind == "ponytail":
            o += [D(hairc, "M%s,22 Q%s,31 %s,35 L%s,35 Q%s,31 %s,22 Z" % (f(cx - 3), f(cx - 2), f(cx - 2), f(cx + 2), f(cx + 2), f(cx + 3)))]
        o += face(sk, skd, cx)
        if helm:
            o += [E(sk, cx - 9.4, 22.5, 1.7, 2.6), E(skd, cx + 9.4, 22.5, 1.7, 2.6)]
            o += helmet_in(helm[0], helm[1], cx)
        else:
            fr_ = "Q%s,14 %s,12.5 Q%s,15 %s,19.5" % (f(cx + 3), f(cx - 2), f(cx - 6), f(cx - 8.6))
            if kind == "bob":
                o += [D(hairc, "M%s,31 L%s,20 C%s,1 %s,1 %s,20 L%s,31 L%s,31 L%s,17 %s L%s,31 Z" % (
                    f(cx - 11), f(cx - 11), f(cx - 12), f(cx + 12), f(cx + 11), f(cx + 11), f(cx + 8.6), f(cx + 8.6), fr_, f(cx - 8.6)))]
            else:
                o += [E(sk, cx - 9.4, 22.5, 1.7, 2.6), E(skd, cx + 9.4, 22.5, 1.7, 2.6)]
                o += [D(hairc, "M%s,21 L%s,20 C%s,1 %s,1 %s,20 L%s,21 L%s,17 %s Z" % (
                    f(cx - 10.2), f(cx - 10.2), f(cx - 11.5), f(cx + 11.5), f(cx + 10.2), f(cx + 8.6), f(cx + 8.6), fr_))]
    else:
        # back of the head: neck, ears, hairline at the nape
        o += [R(skd, cx - 4.5, 24, 9, 13, 2), E(sk, cx - 9.6, 22, 1.8, 2.6), E(skd, cx + 9.6, 22, 1.8, 2.6)]
        if helm:
            o += [D(hairc, "M%s,22 L%s,22 L%s,28 Q%s,31 %s,28 Z" % (f(cx - 9), f(cx + 9), f(cx + 7), f(cx), f(cx - 7))),
                  D(hairl, "M%s,22 L%s,22 L%s,28 Q%s,30 %s,29 Z" % (f(cx + 1), f(cx + 9), f(cx + 7), f(cx + 3), f(cx + 1)))]
            if kind == "ponytail":
                o += [D(hairc, "M%s,24 Q%s,38 %s,46 L%s,46 Q%s,38 %s,26 Z" % (f(cx - 2.6), f(cx - 3), f(cx - 2.2), f(cx + 2.2), f(cx + 3), f(cx + 2.6)))]
            o += helmet_out(helm[0], helm[1], cx)
        elif kind == "bob":
            o += [D(hairc, "M%s,22 C%s,2 %s,2 %s,22 L%s,32 Q%s,34 %s,32.5 Q%s,34 %s,32 Z" % (
                    f(cx - 10.8), f(cx - 11.5), f(cx + 11.5), f(cx + 10.8), f(cx + 10), f(cx + 5), f(cx), f(cx - 5), f(cx - 10)))]
            o += [D(hairl, "M%s,4.5 C%s,3 %s,10 %s,22 L%s,32 Q%s,34 %s,32.5 Z" % (f(cx + 1), f(cx + 8), f(cx + 11), f(cx + 10.8), f(cx + 10), f(cx + 5), f(cx + 1)))]
        else:
            o += [D(hairc, "M%s,22 C%s,3 %s,3 %s,22 L%s,27 Q%s,31 %s,27 Z" % (f(cx - 9.8), f(cx - 11), f(cx + 11), f(cx + 9.8), f(cx + 8.5), f(cx), f(cx - 8.5))),
                  D(hairl, "M%s,5.6 C%s,5.6 %s,11 %s,22 L%s,27 Q%s,30 %s,28.5 Z" % (f(cx + 1), f(cx + 7), f(cx + 10), f(cx + 9.8), f(cx + 8.5), f(cx + 4), f(cx + 1)))]
    o = [e for e in o if "#HAIRL" not in e]
    return ['<g transform="translate(%d 5) scale(1.1) translate(-%d -5)">' % (cx, cx)] + o + ["</g>"]

def fender_front(c, cx=40):
    return [R(c, cx - 3.9, 113, 7.8, 17, 3.6)]

# ---------------------------------------------------------------- rider
def rider(view, s, cx=40):
    inb = view == "in"
    out = []
    bars = s.get("bars", "flat")
    by = 74 if bars == "flat" else 66            # handlebar height
    bw = 29 if bars == "flat" else 25            # half-width of the handlebars
    sh_y = 38 if bars == "flat" else 36          # shoulder line
    fr, frd = s["frame"]
    (pl, pld), (sk, skd) = s["pants"], s["skin"]
    shoe, shoed = s["shoes"]
    skirt = s.get("skirt")
    ly = 113 if skirt else 100
    # ---- wheel, fork, frame
    out += wheel(cx)
    out += [P(fr, [(cx - 5.6, 106), (cx - 3.6, 106), (cx - 2.6, 150), (cx - 3.8, 150)]), P(frd, [(cx + 5.6, 106), (cx + 3.6, 106), (cx + 2.6, 150), (cx + 3.8, 150)]),
            R(fr, cx - 6.5, 104, 13, 4, 1.5), R(frd, cx - 1.6, by + 2, 3.2, 104 - by, .5), R(INKL, cx - 4.6, 148, 9.2, 3, 1)]
    if s.get("fender"):
        out += fender_front(fr if inb else frd, cx)
    if not inb:
        out += [P(fr, [(cx - 3, 96), (cx - 1, 96), (cx - 2.2, 148), (cx - 3.6, 148)]), P(frd, [(cx + 1, 96), (cx + 3, 96), (cx + 3.6, 148), (cx + 2.2, 148)])]
    # ---- rear rack / panniers / light (outbound), behind the legs
    if not inb:
        if s.get("rack"):
            out += [R(INKL, cx - 9, 101, 18, 2.5, 1)]
            if s.get("bag"):
                bc, bcd = s["bag"]
            out += [R("#b3302b", cx - 2.8, 108, 5.6, 5, .8)] if not s.get("bag") else []
        else:
            out += [R("#b3302b", cx - 2.8, 103, 5.6, 6, .8), R("#d9564c", cx - 2.8, 103, 2.6, 6, .8)]
        if s.get("fender"):
            out += [R(frd, cx - 3.9, 113, 7.8, 17, 3.6)]
    # ---- legs: left extended, right knee up (pedals 28 cm apart)
    legl = [(cx - 6, 80), (cx - 13.5, 104), (cx - 9.5, 131)]
    wl = [16, 12.5, 7.5]
    thr = [(cx + 5, 80), (cx + 10, 88)]
    shr = [(cx + 11.5, 92), (cx + 10, 105)]
    out += [P(pl, limb(legl, wl)), P(pld, limb(legl, wl, "right"))]
    out += [P(pl, limb(thr, [14, 12])), P(pld, limb(thr, [14, 12], "right"))]
    out += [P(pl, limb(shr, [10, 5.8])), P(pld, limb(shr, [10, 5.8], "right"))]
    out += knee(pl, pld, cx + 11.5, 89, 6.6, 7)
    if inb:
        out += shoe_in(cx - 9.5, 131, shoe, shoed) + shoe_in(cx + 10, 104, shoe, shoed)
    else:
        out += shoe_out(cx - 9.5, 133, shoe, shoed) + shoe_out(cx + 10, 106, shoe, shoed)
    if not inb and s.get("bag"):
        bc, bcd = s["bag"]
        out += [P(bc, [(cx - 7, 103), (cx + 7, 103), (cx + 8, 118), (cx - 8, 118)]), P(bcd, [(cx, 103), (cx + 7, 103), (cx + 8, 118), (cx, 118)]),
                R(bcd, cx - 7, 103, 14, 2.2, 1), R("#b3302b", cx - 2.8, 109, 5.6, 4.5, .8)]
    # ---- saddle (outbound: wider than the frame, peeks under the seat)
    sad = s.get("saddle", "#3a3b3a")
    if inb:
        out += [P(sad, [(cx - 3, 86), (cx + 3, 86), (cx + 2, 96), (cx - 2, 96)])]
    else:
        out += [P(sad, [(cx - 9, 84), (cx + 9, 84), (cx + 7, 93), (cx - 7, 93)]), R(frd, cx - 1.2, 93, 2.4, 8)]
    # ---- hips (seat) in trousers colour, or the skirt
    tc, tcd = s["top"]
    if skirt:
        sc, scd, hem = skirt
        sk_pts = "M%s,62 L%s,62 L%s,78 L%s,90 L%s,%s Q%s,%s %s,%s L%s,90 L%s,78 Z" % (f(cx - 10), f(cx + 10), f(cx + 13.5), f(cx + 19), f(cx + 18.5), f(hem), f(cx), f(hem + 4), f(cx - 18.5), f(hem), f(cx - 18), f(cx - 14))
        out += [D(sc, sk_pts), D(scd, "M%s,62 L%s,62 L%s,78 L%s,90 L%s,%s Q%s,%s %s,%s Z" % (f(cx + 1), f(cx + 10), f(cx + 13.5), f(cx + 19), f(cx + 18.5), f(hem), f(cx + 8), f(hem + 3), f(cx + 1), f(hem + 4)))]
    else:
        out += [P(pl, [(cx - 11, 70), (cx + 11, 70), (cx + 15.5, 78), (cx + 11, 89), (cx - 11, 89), (cx - 15.5, 78)]),
                P(pld, [(cx + 1, 70), (cx + 11, 70), (cx + 15.5, 78), (cx + 11, 89), (cx + 1, 89)])]
    # ---- torso
    if skirt:
        torso = [(cx - 9, sh_y), (cx + 9, sh_y), (cx + 12.5, sh_y + 3.5), (cx + 12, 52), (cx + 9, 63), (cx + 10, 72), (cx - 10, 72), (cx - 9, 63), (cx - 12, 52), (cx - 12.5, sh_y + 3.5)]
        torso_d = [(cx + 1, sh_y), (cx + 9, sh_y), (cx + 12.5, sh_y + 3.5), (cx + 12, 52), (cx + 9, 63), (cx + 10, 72), (cx + 1, 72)]
    else:
        torso = [(cx - 9, sh_y), (cx + 9, sh_y), (cx + 12.5, sh_y + 3.5), (cx + 12, 58), (cx + 11, 74), (cx - 11, 74), (cx - 12, 58), (cx - 12.5, sh_y + 3.5)]
        torso_d = [(cx + 1, sh_y), (cx + 9, sh_y), (cx + 12.5, sh_y + 3.5), (cx + 12, 58), (cx + 11, 74), (cx + 1, 74)]
    out += [R(skd, cx - 3.5, sh_y - 7, 7, 10)]
    out += [P(tc, torso), P(tcd, torso_d)]
    if inb and s.get("collar"):
        out += [P(skd, [(cx - 5, sh_y), (cx + 5, sh_y), (cx, sh_y + 8)])]
    # ---- handlebar (2.5 cm thick) with dark grips, arms, fists
    barc = "#3f403f"
    if bars == "flat":
        out += [P(barc, [(cx - 30, by - 1), (cx - 10, by + 2), (cx + 10, by + 2), (cx + 30, by - 1), (cx + 30, by + 1.5), (cx + 10, by + 4.5), (cx - 10, by + 4.5), (cx - 30, by + 1.5)])]
    else:
        out += [P(barc, [(cx - 27, by - 2), (cx - 10, by + 1), (cx + 10, by + 1), (cx + 27, by - 2), (cx + 27, by + .5), (cx + 10, by + 3.5), (cx - 10, by + 3.5), (cx - 27, by + .5)])]
    for sgn in (-1, 1):
        hx = cx + sgn * bw
        ex = cx + sgn * (bw + (4 if bars == "flat" else 2))
        pts = [(cx + sgn * 6, sh_y + 1.5), (cx + sgn * 15, sh_y + 4.5), (ex, (sh_y + by) / 2 + 3), (hx, by - 3)]
        out += [P(tc if sgn == -1 else tcd, limb(pts, [8, 9, 7.2, 5]))]
        if s.get("sleeve") == "short":
            out += [P(sk if sgn == -1 else skd, limb([(ex, (sh_y + by) / 2 + 9), (hx, by - 3)], [6, 4.8]))]
        out += [R(barc, hx - 5, by - 1.5, 10, 4, 2), R(sk if sgn == -1 else skd, hx - 3.2, by - 5, 6.4, 6.4, 2.6)]
    # ---- head
    out += head(view, s, cx)
    if inb and not s.get("nolight"):
        out += [E("#f7f4e6", cx, ly, 3, 2.4), R("#d9d6c6", cx - 3, ly + 1.5, 6, 1.4, .7)]
    return out

# ---------------------------------------------------------------- inbound extras (front basket etc.)
def basket_in(c, cd):
    return [R(INK, 34, 71, 1.2, 5), R(INK, 44.8, 71, 1.2, 5),
            P(c, [(31, 76), (49, 76), (47, 88), (33, 88)]), P(cd, [(40, 76), (49, 76), (47, 88), (40, 88)]),
            R(cd, 30, 74.5, 20, 2.4, 1), R(cd, 32, 82, 16, 1, .5)]

# ---------------------------------------------------------------- the riders
PAL = {
 "mh": dict(skin=("#c49a7c", "#a97c5e"), hair=("#2a2b2a", "#444644"), helmet=("#5a8fb8", "#3f6f95"),
            top=("#3e7f7a", "#2f6661"), pants=("#3b4558", "#2a3140"), shoes=("#dbdad7", "#bdbbb6"), frame=("#b8362f", "#8f2620"), bars="flat"),
 "m": dict(skin=("#e1c5b5", "#cfab97"), hair=("#543e36", "#3a2a24"), helmet=None, top=("#7a8450", "#626b3f"), sleeve="long",
           pants=("#b79f78", "#9a835f"), shoes=("#6b4a38", "#4f3527"), frame=("#ecdbb2", "#cdbb8e"), bars="flat", collar="skin"),
 "fh": dict(skin=("#755749", "#5a3f34"), hair=("#2a2b2a", "#444644"), helmet=("#d6808a", "#b8606b"), hairstyle="ponytail",
            top=("#e4e2dc", "#c9c7c0"), pants=("#5b5d5e", "#3f403f"), shoes=("#e8e6e1", "#c9c7c0"), frame=("#7fb5a2", "#5f9482"), bars="flat"),
 "f": dict(skin=("#d8b093", "#c0977a"), hair=("#9a4e32", "#7c3b25"), helmet=None, hairstyle="bob", sleeve="long",
           top=("#3d5a80", "#2e4766"), pants=("#2a2b2a", "#1c1d1c"), shoes=("#6b4a38", "#4f3527"), frame=("#8fb3c9", "#6e94ab"), bars="city",
           skirt=("#3d5a80", "#2e4766", 99), rack=True, fender=True, bag=("#b8924f", "#9a7a3c")),
}

def build(key, view):
    s = PAL[key]
    body = rider(view, s)
    if key == "f" and view == "in":
        body += basket_in("#c6a05c", "#a58442")
    return svg(body)

for key, nm in (("mh", "m-helmet"), ("m", "m"), ("fh", "f-helmet"), ("f", "f")):
    for view, vn in (("out", "outbound"), ("in", "inbound")):
        write("cyclist-%s-%s" % (nm, vn), build(key, view))

# ---------------------------------------------------------------- cargo bike (front box), viewBox 100 x 180, centre x = 50
def trap(y0, y1, top_hw=30, bot_hw=22.5, ybox0=110, ybox1=140):
    def hw(y):
        return top_hw + (bot_hw - top_hw) * (y - ybox0) / (ybox1 - ybox0)
    return hw

def cargo(view):
    inb = view == "in"
    o = []
    wood, woodd, woodl = "#c9a468", "#a8844a", "#dcbd84"
    fr, frd = "#3d6b58", "#2d5242"
    cx = 50
    rid = rider(view, dict(skin=("#c49a7c", "#a97c5e"), hair=("#2a2b2a", "#444644"), helmet=None, top=("#a8503a", "#8a3f2c"),
                           pants=("#5b5d5e", "#3f403f"), shoes=("#3f403f", "#2a2b2a"), frame=(fr, frd), bars="city", sleeve="long", fender=True, nolight=True), cx=cx)
    hw = trap(0, 0)
    y0, y1 = 110, 140
    box = [P(wood, [(cx - 30, y0), (cx + 30, y0), (cx + 22.5, y1), (cx - 22.5, y1)]),
           P(woodd, [(cx, y0), (cx + 30, y0), (cx + 22.5, y1), (cx, y1)]),
           P(woodd, [(cx - hw(125), 125), (cx + hw(125), 125), (cx + hw(126.4), 126.4), (cx - hw(126.4), 126.4)]),
           R(woodl, cx - 32, y0 - 3, 64, 5, 2.5)]
    if inb:
        o += [R(INK, cx - 2.8, 130, 5.6, 50, 2.8), R(INKL, cx - 2.8, 133, 1.3, 44, .6)]
        o += rid
        o += [D("#d8b43a", "M%s,115 L%s,106 Q%s,99 %s,99 L%s,99 Q%s,99 %s,106 L%s,115 Z" % (f(cx - 16), f(cx - 14), f(cx - 13), f(cx - 8), f(cx + 8), f(cx + 13), f(cx + 14), f(cx + 16))),
              P("#b8952a", [(cx + 1, 99), (cx + 8, 99), (cx + 13.5, 104), (cx + 16, 115), (cx + 1, 115)])]
        o += ['<g transform="translate(50 103) scale(.75) translate(-50 -33)">'] + [E("#e1c5b5", 40.6, 22.5, 1.7, 2.6), E("#cfab97", 59.4, 22.5, 1.7, 2.6)] + face("#e1c5b5", "#cfab97", 50, 14) \
              + [D("#7a4f33", "M41,26 L41,20 L44,20 L44,30 Z"), D("#7a4f33", "M59,26 L59,20 L56,20 L56,30 Z")] + helmet_in("#c0453a", "#9c3329", 50, 5) + ["</g>"]
        o += box
        o += [R(fr, cx - 3.9, 138, 7.8, 17, 3.6), E("#f7f4e6", cx, 147, 2.8, 2.3)]
    else:
        o += box
        o += rid
    return svg(o, 100)

write("cargo-bike-outbound", cargo("out"))
write("cargo-bike-inbound", cargo("in"))
