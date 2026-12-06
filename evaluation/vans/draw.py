#!/usr/bin/env python3
"""Neutral delivery van and 12 t box lorry, front and rear (1 unit = 1 cm).
Writes app/public/generic/{van,lorry}-{inbound,outbound}.svg. Bára Soukupová, 2026, own drawing, MIT."""
import os

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "app", "public", "generic")

def r(x, y, w, h, fill, rx=0, extra=""):
    return f'<rect x="{x:g}" y="{y:g}" width="{w:g}" height="{h:g}"' + (f' rx="{rx:g}"' if rx else "") + f' fill="{fill}"{extra}/>'

def p(d, fill, extra=""):
    return f'<path d="{d}" fill="{fill}"{extra}/>'

def line(d, col, w, extra=""):
    return f'<path d="{d}" stroke="{col}" stroke-width="{w:g}" fill="none" stroke-linecap="round"{extra}/>'

def pair(cx, s):
    """s drawn on the left half, then mirrored about x=cx."""
    return s + f'<g transform="translate({2*cx:g},0) scale(-1,1)">{s}</g>'

def plate(x, y):
    """Long narrow EU plate 52 x 11 cm, blank, blue band on the left end."""
    return r(x, y, 52, 11, "#f8f8f6", 1, ' stroke="#8e9296" stroke-width="1"') + r(x, y, 6, 11, "#1f4fa3", 1)

def tyre(x, top, w, ground, col="#141517"):
    """Tyre seen from the front/rear: rounded top, slight bulge, flat bottom on the ground, a lighter tread line."""
    d = f"M{x+1} {ground} L{x-1} {top+14} Q{x-1} {top} {x+9} {top} H{x+w-9} Q{x+w+1} {top} {x+w+1} {top+14} L{x+w-1} {ground} Z"
    return p(d, col) + r(x + 2, ground - 3, w - 4, 3, "#2a2d31")

def stripes(x0, x1, y, h, step=14):
    d = "".join(f"M{x} {y}h7l-5 {h}h-7z" for x in range(x0, x1 - 6, step))
    return r(x0, y, x1 - x0, h, "#f4f4f2") + p(d, "#c8312f")

def svg(vb, comment, body):
    return f'<svg viewBox="{vb}" xmlns="http://www.w3.org/2000/svg">\n  <!-- {comment} -->\n' + "\n".join("  " + l for l in body) + "\n</svg>\n"

BODY, EDGE, DARK, GLASS, SHADE = "#f1f2f0", "#c6c9cb", "#2b2f33", "#2c3944", "#d9dcdc"
TYRE, LIGHT, AMBER, RED, BUMP = "#141517", "#f6f7f4", "#f2a33a", "#b3262b", "#3c4046"

# ---------------------------------------------------------------- van
VAN_BODY = "M27.5 238 V150 L37.5 52 Q40 16 66 16 H194 Q220 16 222.5 52 L232.5 150 V238 Z"

def van(rear):
    cx = 130
    o = []
    # mirrors on arms
    o.append(pair(cx, line("M33 82 L22 82", DARK, 4) + r(6, 62, 17, 46, DARK, 6)))
    # tyres under the bumper, with a bit of wheel arch
    o.append(pair(cx, r(29, 224, 30, 30, "#26292d", 10) + tyre(33, 230, 22, 270)))
    o.append(p(VAN_BODY, BODY, f' stroke="{EDGE}" stroke-width="2"'))
    if not rear:
        # sloping windscreen with a gently curved lower edge, wipers
        o.append(p("M46 34 Q46 29 52 29 H208 Q214 29 214 34 L222 118 Q130 132 38 118 Z", DARK))
        o.append(p("M52 40 H208 L215 114 Q130 126 45 114 Z", GLASS))
        o.append(p("M62 42 L112 42 L82 112 L54 110 Z", "#46596a", ' opacity=".5"'))
        o.append(p("M168 42 L188 42 L178 76 L160 76 Z", "#46596a", ' opacity=".4"'))
        o.append(line("M70 112 L124 100", "#0b0c0d", 2.5) + line("M190 112 L136 100", "#0b0c0d", 2.5))
        # short bonnet as a lighter band
        o.append(p("M36 124 Q130 138 224 124 L231 142 Q130 154 29 142 Z", "#fbfbfa"))
        o.append(line("M30 142 Q130 154 230 142", EDGE, 1.5))
        # slim long headlights reaching up into the bonnet line, a thin grille bar between them
        o.append(pair(cx, p("M29 130 Q42 126 60 134 Q80 142 98 148 V166 Q98 172 92 172 H38 Q30 172 30 166 Z", LIGHT, ' stroke="#8e9296" stroke-width="1.5"')
                      + r(36, 160, 44, 5, AMBER, 2)))
        o.append(r(102, 152, 56, 8, "#5b6168", 3) + r(106, 154, 48, 2, "#a3a7aa", 1))
        # body-coloured bumper, dark air intake under the plate, a slim dark lip
        o.append(r(26, 174, 208, 56, BODY, 8, f' stroke="{EDGE}" stroke-width="1.5"'))
        o.append(pair(cx, r(34, 194, 26, 8, "#6b7075", 3)))
        o.append(plate(104, 188))
        o.append(p("M84 207 H176 L170 222 H90 Z", "#26292d"))
        o.append(r(30, 228, 200, 10, "#26292d", 4))
    else:
        o.append(p("M42 26 H126 V206 H34 Z", SHADE, ' opacity=".55"') + p("M134 26 H218 L226 206 H134 Z", SHADE, ' opacity=".55"'))
        o.append(r(46, 40, 70, 44, GLASS, 5) + r(144, 40, 70, 44, GLASS, 5))
        o.append(p("M52 44 H80 L62 80 H50 Z", "#46596a", ' opacity=".45"'))
        o.append(line("M130 22 V208", EDGE, 3))
        o.append(r(120, 120, 4, 22, "#8e9296", 2) + r(136, 120, 4, 22, "#8e9296", 2))
        o.append(pair(cx, r(29, 150, 4, 22, "#a3a7aa")))
        o.append(r(98, 20, 64, 6, RED, 3))
        o.append(pair(cx, r(29, 124, 13, 84, RED, 4) + r(29, 124, 13, 14, AMBER, 3) + r(32, 176, 7, 14, "#e8e8e6", 1)))
        o.append(r(24, 208, 212, 30, "#26292d", 6) + plate(104, 212))
        o.append(r(60, 226, 140, 7, "#8e9296", 2) + r(64, 232, 132, 7, "#26292d", 2))
        o.append(pair(cx, r(34, 242, 20, 8, "#7a8085", 3) + r(41, 244, 6, 4, "#3c4046", 1)))
    return o

# ---------------------------------------------------------------- lorry
def mirror(cx, rear):
    # an arm from the top of the A-pillar, a tall narrow head and the close-up mirror under it
    s = line("M47 136 L30 132", DARK, 4) + r(8, 108, 22, 48, DARK, 7)
    s += line("M19 154 V160", DARK, 3) + r(10, 160, 16, 18, DARK, 5)
    return pair(cx, s)

def lorry(rear):
    cx = 160
    o = []
    if not rear:
        o.append(p("M35 280 V36 Q35 20 51 20 H269 Q285 20 285 36 V280 Z", "#e4e6e5", f' stroke="{EDGE}" stroke-width="2"'))
        o.append(r(35, 20, 250, 8, "#d3d6d7", 4))
        # cab-over cab: one flat face, roof at 285 cm, a little narrower at the roof
        o.append(pair(cx, r(40, 22, 12, 5, AMBER, 2)))
        o.append(p("M45 346 V140 L50 110 Q53 95 68 95 H252 Q267 95 270 110 L275 140 V346 Z", BODY, f' stroke="{EDGE}" stroke-width="2"'))
        o.append(p("M56 95 H264 L266 116 H54 Z", "#c6c9cb") + r(54, 116, 212, 14, "#d3d6d7"))
        o.append(r(120, 100, 80, 5, AMBER, 2))
        o.append(p("M62 133 H258 L262 226 Q160 236 58 226 Z", DARK))
        o.append(p("M68 139 H252 L256 220 Q160 230 64 220 Z", GLASS))
        o.append(p("M80 141 L128 141 L98 218 L72 216 Z", "#46596a", ' opacity=".5"'))
        o.append(p("M214 141 L236 141 L230 182 L208 182 Z", "#46596a", ' opacity=".4"'))
        o.append(line("M96 214 L152 202", "#0b0c0d", 3) + line("M224 214 L168 202", "#0b0c0d", 3))
        # wide dark grille band with an empty badge spot
        o.append(r(54, 238, 212, 42, "#26292d", 4) + "".join(r(60, y, 200, 6, "#3f444a", 1) for y in (242, 252, 262, 272)))
        o.append(r(150, 246, 20, 20, "#c6c9cb", 10))
        # bumper with low headlights in the corners, amber indicators, plate; skirt with wheel arches and steps
        o.append(r(45, 290, 230, 34, "#3c4046", 6))
        o.append(pair(cx, r(50, 294, 46, 22, LIGHT, 3, ' stroke="#8e9296" stroke-width="2"') + r(100, 298, 16, 12, AMBER, 2)))
        o.append(plate(134, 300))
        o.append(pair(cx, r(62, 322, 40, 28, "#26292d", 12) + tyre(67, 326, 30, 380)))
        o.append(pair(cx, r(45, 321, 15, 8, "#8e9296", 2) + r(45, 334, 15, 8, "#8e9296", 2)))
    else:
        o.append(pair(cx, r(40, 322, 62, 40, TYRE, 8)))
        o.append(p("M35 322 V36 Q35 20 51 20 H269 Q285 20 285 36 V322 Z", "#e4e6e5", f' stroke="{EDGE}" stroke-width="2"'))
        o.append(r(35, 20, 250, 8, "#d3d6d7", 4))
        o.append(r(48, 40, 224, 246, "#c6c9cb", 3) + r(54, 46, 212, 234, "#d9dcdc", 2))
        o.append("".join(line(f"M54 {y} H266", "#c1c4c6", 2.5) for y in range(56, 276, 12)))
        o.append(r(148, 258, 24, 10, "#8e9296", 3))
        o.append(pair(cx, r(35, 40, 8, 246, "#c6c9cb") + r(37, 80, 4, 30, "#a3a7aa")))
        o.append(p("M276 24 Q285 30 285 50 V318 Q285 320 282 320 V46 Z", "#000", ' opacity=".06"'))
        # chassis frame under the box, tail lights low on the rear panel, underrun bar
        o.append(stripes(48, 272, 288, 10))
        o.append(pair(cx, stripes(36, 54, 266, 32, 9)))
        o.append(r(40, 300, 240, 12, "#55595e", 2) + r(40, 312, 240, 10, "#3c4046", 2))
        o.append(plate(134, 311))
        o.append(r(46, 340, 228, 6, "#8e9296", 2) + r(46, 344, 228, 3, "#26292d", 2))
        o.append(pair(cx, r(52, 326, 6, 8, "#8e9296")))
        # dual rear tyres side by side, hub disc between, mudguard over them
        o.append(pair(cx, tyre(46, 328, 24, 380) + tyre(78, 328, 24, 380) + r(70, 346, 8, 34, "#7a8085", 2) + r(70, 372, 8, 8, "#3c4046", 2)
                      + r(40, 322, 66, 12, "#3c4046", 6)))
        o.append(pair(cx, r(46, 316, 6, 8, "#26292d")))
        o.append(pair(cx, r(40, 318, 44, 16, RED, 3) + r(40, 318, 14, 16, AMBER, 3) + r(70, 322, 12, 8, "#e8e8e6", 1)))
        o.append(mirror(cx, True))
    if not rear:
        o.append(mirror(cx, False))
    return o

def main():
    vc = "Neutral delivery van, %s: the van of every place without one of its own (Bára Soukupová, 2026, own drawing, MIT). The common shape of today's panel vans, not after any one make: white body, %s. 1 px = 1 cm, 2.05 m wide without mirrors, 2.55 m tall."
    lc = "Neutral 12 t box lorry, %s: the city distribution lorry (Bára Soukupová, 2026, own drawing, MIT). Not after any one make: %s. 1 px = 1 cm, cab 2.35 m, box 2.50 m wide, 3.60 m tall."
    files = {
        "van-inbound.svg": svg("0 0 260 270", vc % ("front", "a big windscreen over a short bonnet, LED headlights, a grille and a dark bumper, mirrors on arms, no plate of a state"), van(False)),
        "van-outbound.svg": svg("0 0 260 270", vc % ("rear", "two tall rear doors with a vertical split and small windows, tall tail lights in the corners, a bumper with a step"), van(True)),
        "lorry-inbound.svg": svg("0 0 320 380", lc % ("front", "a flat cab with a big windscreen and a visor, the plain box body above and behind the roof, large mirrors, a dark bumper"), lorry(False)),
        "lorry-outbound.svg": svg("0 0 320 380", lc % ("rear", "the plain box with a roller shutter, tail lights low on the bumper, an underrun bar, dual rear wheels"), lorry(True)),
    }
    for name, s in files.items():
        with open(os.path.join(OUT, name), "w") as f:
            f.write(s)
        print(name, len(s.encode()), "bytes")

if __name__ == "__main__":
    main()
