# Christchurch Metro bus (Bara Soukup, 2. 12. 2026): own drawing, 1 unit = 1 cm, views, scale and anchor as in
# app/public/paris/ and amsterdam/ (buses 360 x 360, the tyres' bottom at y = 360). python3 draw_christchurch.py
# writes app/public/christchurch/bus-inbound.svg (front) and bus-outbound.svg (rear).
#
# Model: the current electric 12 m city bus of Environment Canterbury's Metro network, a Yutong E12 / Geely C12e type
# (the Yutong electrics came with Go Bus from late 2021; the 2024-25 deliveries are Geely C12e, a Yutong subsidiary).
# 2.55 m wide, about 3.2 m high: an almost flat roof with a boxy battery / air-conditioning pod set back on it, flat
# vertical face, one-piece windscreen reaching nearly to the bumper, a wide LED display in the top rail of the glass
# (destination at the left, route number at the right edge), mirror boxes on arms, a fold-down front bike rack.
# New Zealand drives on the left: the driver sits on the RIGHT of the bus (the viewer's left in the front view), the
# doors are on the bus's left side. Livery (round 2, after the critic): teal all over, roof and pod included, in one
# solid dark green-teal (#0f807a), a dark grey bumper, no stripe or swoosh, no logos or lettering.
# Models (Wikimedia Commons, only checked by file page, nothing traced): Christchurch Wikicon 2025 Friday Photowalk 06
# buses on manchester.jpg (solid teal body and roof pod), Route 97 5-10-2020.jpg (display, front bike rack),
# 20250224 MO 8438 at Town Hall.jpg and Yutong e12 transport canberra.jpg (Yutong E12 shape: flat roof, rear pod).
import os
PUB = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../app/public")
GLASS, SHINE, INK, TYRE = "#2c3944", "#46596a", "#17191c", "#111"
LED, AMBER = "#f4f6ff", "#4ddf7e"  # AMBER is the display green (Christchurch: green on black)
TEAL, TEAL_D, BUMP = "#0f807a", "#0b6663", "#2b2e31"

def mir(s):
    return f'{s}<g transform="translate(360 0) scale(-1 1)">{s}</g>'
DIG = {"1": "bc", "2": "abged", "3": "abgcd", "4": "fgbc", "5": "afgcd", "6": "afgedc", "7": "abc", "8": "abcdefg", "9": "abcdfg", "0": "abcdef"}
def digits(t, x, y, h, col):
    w, s = h * .55, h * .15
    seg = {"a": (0, 0, w, s), "g": (0, (h - s) / 2, w, s), "d": (0, h - s, w, s), "f": (0, 0, s, h / 2), "b": (w - s, 0, s, h / 2), "e": (0, h / 2, s, h / 2), "c": (w - s, h / 2, s, h / 2)}
    out = ""
    for ch in t:
        if ch == "1": x -= w - s
        for k in DIG[ch]:
            a, b, c, d = seg[k]
            out += f"M{x + a:.1f} {y + b:.1f}h{c:.1f}v{d:.1f}h{-c:.1f}Z"
        x += w + h * .2
    return f'<path d="{out}" fill="{col}"/>'
def words(x, y, w, h, col):
    return "".join(f'<rect x="{x + a * w:.1f}" y="{y}" width="{b * w:.1f}" height="{h}" fill="{col}"/>' for a, b in ((0, .36), (.42, .16), (.64, .36)))
def nz_plate(x, y):  # the New Zealand plate: white, black figures, a thin dark border
    return (f'<rect x="{x}" y="{y}" width="52" height="11" rx="1.5" fill="#f7f7f5" stroke="#2a2d30" stroke-width="1"/>'
            f'<rect x="{x + 7}" y="{y + 3.5}" width="38" height="4" fill="#17191c" opacity=".75"/>')


# round 4 (Bára's session, from the photo on Manchester Street): the lower face is teal like the body, the bike rack grey steel
FASCIA, BUMPER_D, YEL, YEL_D = TEAL, "#1a1d20", "#9aa0a6", "#5d6268"

def pod(w0=70):
    # deep roof module: a domed pod, darker teal, with a lighter top edge and a seam
    return (f'<path d="M{w0} 18 Q{w0 + 4} -12 {w0 + 30} -14 H{360 - w0 - 30} Q{360 - w0 - 4} -12 {360 - w0} 18 Z" fill="{TEAL_D}"/>'
            f'<path d="M{w0 + 12} -6 Q{w0 + 18} -9 {w0 + 34} -9 H{360 - w0 - 34} Q{360 - w0 - 18} -9 {360 - w0 - 12} -6" fill="none" stroke="#fff" stroke-opacity=".2" stroke-width="3" stroke-linecap="round"/>'
            f'<rect x="{w0 + 40}" y="6" width="{360 - 2 * w0 - 80}" height="2" fill="#000" opacity=".22"/>')

def shell():
    return f'<path d="M52.5 288 V34 Q52.5 14 74 14 H286 Q307.5 14 307.5 34 V288 Z" fill="{TEAL}"/>'

def mirror_front(side):  # side 0 = viewer's left; long thin arms, small head, convex lower mirror
    if side:
        return f'<g transform="translate(360 0) scale(-1 1)">{mirror_front(0)}</g>'
    return (f'<path d="M54 70 L33 76 M54 112 L33 108" stroke="{INK}" stroke-width="3" stroke-linecap="round" fill="none"/>'
            f'<rect x="19" y="62" width="17" height="38" rx="5" fill="{INK}"/><rect x="21.5" y="65" width="12" height="32" rx="3.5" fill="#3b4650" opacity=".7"/>'
            f'<circle cx="26" cy="116" r="8" fill="{INK}"/><circle cx="26" cy="116" r="5.8" fill="#4d5c68" opacity=".8"/>')

def mirror_back(side):  # from behind: the backs of the housings, smaller (further away), short arms
    if side:
        return f'<g transform="translate(360 0) scale(-1 1)">{mirror_back(0)}</g>'
    return (f'<path d="M53 78 L40 80" stroke="{INK}" stroke-width="3" stroke-linecap="round"/>'
            f'<rect x="26" y="68" width="15" height="30" rx="6" fill="{TEAL_D}"/><rect x="28" y="71" width="5" height="24" rx="2.5" fill="#fff" opacity=".13"/><rect x="26" y="68" width="15" height="30" rx="6" fill="none" stroke="{INK}" stroke-width="1.5"/>')

def headlight(inner):  # angular multi-lamp cluster on the fascia's corner (viewer's left)
    return (f'<path d="M58 232 H112 L121 240 L116 264 H63 Q58 264 58 259 Z" fill="#0d0f11"/>'
            f'<path d="M63 237 H108 L113 242 H63 Z" fill="#fdfefb"/><path d="M63 246 H80 V252 H63 Z" fill="#f2a33a"/>'
            f'<circle cx="98" cy="252" r="6" fill="#222a30" stroke="#6a7278" stroke-width="1"/><circle cx="98" cy="252" r="3.2" fill="#e9f1f6"/>'
            f'<circle cx="86" cy="259" r="2" fill="#e9f1f6"/>'
            f'<rect x="66" y="274" width="22" height="10" rx="3" fill="#0d0f11"/><circle cx="77" cy="279" r="3.5" fill="#d7e8e4"/>')

def rack():
    s = f'<path d="M116 292 L124 280 H236 L244 292 Z" fill="{YEL}" stroke="{YEL_D}" stroke-width="1"/>'
    s += f'<rect x="140" y="283" width="28" height="6" rx="3" fill="{YEL_D}"/><rect x="192" y="283" width="28" height="6" rx="3" fill="{YEL_D}"/>'
    s += f'<g fill="{YEL}" stroke="{YEL_D}" stroke-width="1"><rect x="128" y="244" width="7" height="39" rx="2"/><rect x="225" y="244" width="7" height="39" rx="2"/><rect x="128" y="244" width="104" height="6" rx="2"/></g>'
    s += nz_plate(154, 255)
    return s

def front():
    s = pod()
    s += shell()
    # display in the roof-edge band: green on black; destination at the left, route number at the right
    s += '<rect x="92" y="21" width="176" height="22" rx="4" fill="#0c0d0e"/>'
    s += words(104, 27, 100, 10, AMBER) + digits("80", 226, 25, 14, AMBER)
    # wrap-around windscreen with rounded top corners, down to the dark fascia
    s += f'<path d="M58 228 V76 Q58 49 88 49 H272 Q302 49 302 76 V228 Z" fill="#101113"/>'
    s += f'<path d="M63 224 V77 Q63 54 89 54 H271 Q297 54 297 77 V224 Z" fill="{GLASS}"/>'
    s += f'<path d="M84 54 L134 54 L108 224 H82 Z" fill="{SHINE}" opacity=".45"/><path d="M236 54 L262 54 L252 120 L226 120 Z" fill="{SHINE}" opacity=".35"/>'
    # cab: driver on the right of the bus (viewer's left), steering wheel; door glazing and step at the viewer's right
    s += '<path d="M82 224 Q84 168 96 156 Q104 150 124 150 Q138 154 142 224 Z" fill="#141a20" opacity=".78"/><circle cx="110" cy="132" r="12" fill="#141a20" opacity=".78"/>'
    s += '<ellipse cx="112" cy="190" rx="25" ry="8" fill="none" stroke="#0a0c0e" stroke-width="4" transform="rotate(-8 112 190)"/><rect x="62" y="204" width="86" height="20" fill="#0a0c0e" opacity=".5"/>'
    s += f'<rect x="262" y="58" width="2.5" height="166" fill="#0b0c0d" opacity=".6"/><rect x="266" y="58" width="31" height="166" fill="#6b8190" opacity=".3"/><rect x="266" y="212" width="31" height="12" fill="#0a0c0e" opacity=".5"/>'
    # wipers parked low from single pivots, the driver-side blade (viewer's left) longer
    s += '<g stroke="#0b0c0d" stroke-linecap="round"><path d="M98 223 L206 208" stroke-width="3"/><path d="M214 223 L292 211" stroke-width="3"/><path d="M98 223 L108 216 M214 223 L222 217" stroke-width="1.6"/></g>'
    # dark fascia 70 cm tall with angular clusters, emblem, bumper
    s += f'<path d="M54 226 H306 V288 Q306 294 300 294 H60 Q54 294 54 288 Z" fill="{FASCIA}"/>'
    s += f'<path d="M54 268 H306 V288 Q306 294 300 294 H60 Q54 294 54 288 Z" fill="{BUMPER_D}"/><rect x="54" y="268" width="252" height="1.5" fill="#fff" opacity=".1"/>'
    s += mir(headlight(0))
    s += f'<circle cx="180" cy="236" r="6" fill="#c9ced1"/><circle cx="180" cy="236" r="3.5" fill="{TEAL_D}"/>'
    s += rack()
    s += mirror_front(0) + mirror_front(1)
    s += f'<rect x="70" y="294" width="34" height="26" rx="4" fill="{TYRE}"/><rect x="256" y="294" width="34" height="26" rx="4" fill="{TYRE}"/>'
    return s

def lights():  # compact vertical cluster at the corner (viewer's left): brake, indicator, tail, reversing
    return (f'<rect x="54" y="168" width="20" height="74" rx="6" fill="#17191c"/>'
            '<rect x="58" y="173" width="12" height="26" rx="3" fill="#cf1a1f"/><rect x="58" y="202" width="12" height="12" rx="2.5" fill="#e08c1e"/>'
            '<rect x="58" y="217" width="12" height="10" rx="2.5" fill="#a5161a"/><rect x="58" y="230" width="12" height="8" rx="2.5" fill="#eceff0"/>')

def back():
    s = pod()
    s += shell()
    # route number display at the roof edge, centred
    s += '<rect x="150" y="21" width="60" height="20" rx="3.5" fill="#0c0d0e"/>' + digits("80", 164, 25, 12, AMBER)
    # large rear window across about 2/3 of the width, rounded top corners
    s += f'<path d="M88 124 V70 Q88 48 112 48 H248 Q272 48 272 70 V124 Z" fill="#101113"/>'
    s += f'<path d="M93 120 V71 Q93 53 113 53 H247 Q267 53 267 71 V120 Z" fill="{GLASS}"/><path d="M110 53 L148 53 L128 120 H108 Z" fill="{SHINE}" opacity=".45"/>'
    # plain teal skin, a small access hatch
    s += f'<rect x="150" y="150" width="60" height="38" rx="3" fill="{TEAL_D}" opacity=".5"/><rect x="150" y="150" width="60" height="38" rx="3" fill="none" stroke="#000" stroke-opacity=".3" stroke-width="1.2"/><rect x="171" y="166" width="18" height="3" rx="1.5" fill="#000" opacity=".4"/>'
    s += mir(lights())
    # low dark bumper with the plate on it
    s += f'<path d="M56 272 H304 V288 Q304 294 298 294 H62 Q56 294 56 288 Z" fill="{BUMP}"/><rect x="56" y="272" width="248" height="1.5" fill="#fff" opacity=".1"/>' + nz_plate(154, 276)
    s += mirror_back(0) + mirror_back(1)
    s += f'<rect x="64" y="294" width="46" height="26" rx="4" fill="{TYRE}"/><rect x="250" y="294" width="46" height="26" rx="4" fill="{TYRE}"/>'
    return s

def svg(name, comment, body):
    os.makedirs(f"{PUB}/christchurch", exist_ok=True)
    with open(f"{PUB}/christchurch/{name}.svg", "w") as f:
        f.write(f'<svg viewBox="0 0 360 360" xmlns="http://www.w3.org/2000/svg">\n<!-- {comment} 1 unit = 1 cm. -->\n<g transform="translate(0 40)">\n{body}\n</g>\n</svg>\n')
T = "Christchurch: Metro's Yutong E12 / Geely C12e type electric bus in solid teal with a dark bumper"
svg("bus-inbound", f"{T}, front view (driver on the right).", front())
svg("bus-outbound", f"{T}, rear view.", back())
