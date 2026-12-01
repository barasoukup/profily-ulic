# The vehicles of Paris and Amsterdam (Bara Soukup, 1. 12. 2026): own drawings, 1 unit = 1 cm, the views, scale and anchor
# of the other sets (wien, north-america-art/vehicles/draw.py: buses 360 x 360 with the tyres' bottom at y = 360, trams
# 320 x 600 with the rail's top at y = 600). python3 draw.py writes app/public/paris/ and app/public/amsterdam/. The
# photos (only as models, nothing traced) and the dimensions are in SOURCES.md. Liveries by colours and bands only: no
# logos, no lettering of the operators, no fleet numbers; on the display a line number, the destination as bars.
import os
PUB = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../app/public")
GLASS, SHINE, INK, TYRE = "#2c3944", "#46596a", "#17191c", "#111"

def mir(s):  # the mirror image of a bus part about its axis (x = 180)
    return f'{s}<g transform="translate(360 0) scale(-1 1)">{s}</g>'
def mirt(s):  # of a tram part (x = 160)
    return f'{s}<g transform="translate(320 0) scale(-1 1)">{s}</g>'

DIG = {"1": "bc", "2": "abged", "3": "abgcd", "4": "fgbc", "5": "afgcd", "6": "afgedc", "7": "abc", "8": "abcdefg", "9": "abcdfg", "0": "abcdef"}
def digits(t, x, y, h, col):  # plain block figures (no font), w = 0.55 h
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
def words(x, y, w, h, col):  # an illegible destination: bars
    return "".join(f'<rect x="{x + a * w:.1f}" y="{y}" width="{b * w:.1f}" height="{h}" fill="{col}"/>' for a, b in ((0, .36), (.42, .16), (.64, .36)))

def svg(town, name, vb, comment, body, roof=None):
    os.makedirs(f"{PUB}/{town}", exist_ok=True)
    r = f' data-roof="{roof}"' if roof else ""
    with open(f"{PUB}/{town}/{name}.svg", "w") as f:
        f.write(f'<svg viewBox="{vb}"{r} xmlns="http://www.w3.org/2000/svg">\n<!-- {comment} 1 unit = 1 cm. -->\n{body}\n</svg>\n')

LED = "#f4f6ff"   # the white LEDs of the displays of Île-de-France Mobilités and of GVB's buses
AMBER = "#ffb21e"

# ---------- Paris: Heuliez GX 337 ELEC (2.55 m wide, about 3.3 m over the batteries on the roof), RATP in the livery
# of Île-de-France Mobilités: a white roof, a silver body, a light blue band under the windscreen and the blue panel of
# the rear. ----------
SILVER, SILVER_D, IDFM_BLUE, WHITE = "#c5cacf", "#959ba1", "#4fa3e0", "#f3f4f4"
def fr_plate(x, y):  # the French plate: white, the blue bands of the EU and of the region at its ends
    return (f'<rect x="{x}" y="{y}" width="52" height="11" rx="1.5" fill="#f7f7f5" stroke="#8f9398" stroke-width="1"/>'
            f'<rect x="{x}" y="{y}" width="5" height="11" fill="#1f45a8"/><rect x="{x + 47}" y="{y}" width="5" height="11" fill="#1f45a8"/>'
            f'<rect x="{x + 9}" y="{y + 3.5}" width="34" height="4" fill="#3a3d40" opacity=".55"/>')

def gx_front():
    s = ''
    # the batteries' fairing on the roof, white, with rounded ends
    s += f'<path d="M78 18 Q84 -8 112 -10 H248 Q276 -8 282 18 Z" fill="{WHITE}"/><path d="M78 18 Q84 -8 112 -10 H248 Q276 -8 282 18 Z" fill="#000" opacity=".05"/>'
    # shell: silver; the white cap over the display, rounded forward
    s += f'<path d="M52.5 288 V52 Q52.5 14 94 12 Q180 6 266 12 Q307.5 14 307.5 52 V288 Z" fill="{SILVER}"/>'
    s += f'<path d="M52.5 58 V52 Q52.5 14 94 12 Q180 6 266 12 Q307.5 14 307.5 52 V58 Q300 40 270 37 H90 Q60 40 52.5 58 Z" fill="{WHITE}"/>'
    # the black glass of display and windscreen in one, its frame running down the corners
    s += '<path d="M60 58 Q62 40 90 38 H270 Q298 40 300 58 L303 196 Q303 204 295 205 Q180 212 65 205 Q57 204 57 196 Z" fill="#101113"/>'
    s += '<rect x="80" y="43" width="200" height="28" rx="3" fill="#0c0d0e"/><rect x="88" y="46" width="34" height="22" rx="1.5" fill="#e8a5dc"/>' + digits("72", 94, 49, 16, "#1c2a6b") + words(132, 51, 136, 12, LED)
    s += f'<path d="M66 78 H294 L292 194 Q180 201 68 194 Z" fill="{GLASS}"/><path d="M84 78 L130 78 L102 197 L80 196 Z" fill="{SHINE}" opacity=".5"/><path d="M250 78 L272 78 L262 124 L240 124 Z" fill="{SHINE}" opacity=".4"/>'
    s += '<g stroke="#0b0c0d" stroke-width="2.5" stroke-linecap="round"><path d="M110 198 L178 168"/><path d="M234 198 L292 168"/></g>'
    # the light blue band under the windscreen and up the corners
    s += f'<path d="M52.5 206 Q180 216 307.5 206 V222 Q180 232 52.5 222 Z" fill="{IDFM_BLUE}"/>'
    s += mir(f'<path d="M52.5 70 Q53 60 56 58 V208 H52.5 Z" fill="{IDFM_BLUE}"/>')
    # the silver nose: a slight bulge, a lighter strip across (the maker's name in the original, here plain)
    s += f'<path d="M64 226 Q180 236 296 226" stroke="#fff" stroke-opacity=".5" stroke-width="3" fill="none"/><path d="M92 244 Q180 252 268 244" stroke="#000" stroke-opacity=".12" stroke-width="2" fill="none"/>'
    # headlights: two round LEDs in a black wedge at each lower corner, the indicator above
    s += mir('<path d="M53 232 L94 240 Q100 242 98 248 L92 268 Q90 274 84 273 L56 270 Q53 269 53 264 Z" fill="#17191c"/><circle cx="68" cy="250" r="7.5" fill="#d9dfe3"/><circle cx="68" cy="250" r="5" fill="#fdfefb"/><circle cx="84" cy="258" r="6" fill="#d9dfe3"/><circle cx="84" cy="258" r="4" fill="#fdfefb"/><rect x="62" y="236" width="14" height="5" rx="2" fill="#f2a33a"/>')
    s += '<g fill="#2a2d30"><rect x="118" y="252" width="6" height="14" rx="2"/><rect x="236" y="252" width="6" height="14" rx="2"/></g>'
    # bumper: silver with a dark lower lip, the plate
    s += f'<path d="M52 268 L170 274 L180 270 L190 274 L308 268 V286 Q308 294 300 294 H60 Q52 294 52 286 Z" fill="{SILVER_D}"/><path d="M60 290 H300" stroke="#3a3d40" stroke-width="4"/>'
    s += fr_plate(154, 262)
    # mirrors hung from the roof on both sides
    s += f'<path d="M58 30 Q44 28 40 40 V50" stroke="{INK}" stroke-width="5" fill="none"/><rect x="30" y="50" width="18" height="42" rx="6" fill="{INK}"/>'
    s += f'<path d="M302 30 Q316 28 320 40 V50" stroke="{INK}" stroke-width="5" fill="none"/><rect x="312" y="50" width="18" height="42" rx="6" fill="{INK}"/>'
    s += f'<rect x="70" y="294" width="34" height="26" rx="4" fill="{TYRE}"/><rect x="256" y="294" width="34" height="26" rx="4" fill="{TYRE}"/>'
    return s

def gx_back():
    s = f'<path d="M84 16 Q90 -6 114 -8 H246 Q270 -6 276 16 Z" fill="{WHITE}"/><path d="M84 16 Q90 -6 114 -8 H246 Q270 -6 276 16 Z" fill="#000" opacity=".05"/>'
    s += f'<path d="M52.5 288 V48 Q52.5 12 92 10 H268 Q307.5 12 307.5 48 V288 Z" fill="{SILVER}"/>'
    # white upper part with the rear window, the blue panel below it
    s += f'<path d="M52.5 150 V48 Q52.5 12 92 10 H268 Q307.5 12 307.5 48 V150 Z" fill="{WHITE}"/>'
    s += f'<path d="M52.5 128 H307.5 V230 Q307.5 244 294 244 H66 Q52.5 244 52.5 230 Z" fill="{IDFM_BLUE}"/>'
    s += '<path d="M78 38 Q80 28 94 28 H266 Q280 28 282 38 V110 Q282 116 276 116 H84 Q78 116 78 110 Z" fill="#101113"/>'
    s += f'<path d="M84 42 Q85 34 96 34 H264 Q275 34 276 42 V106 Q276 110 272 110 H88 Q84 110 84 106 Z" fill="{GLASS}"/><path d="M100 34 L136 34 L118 110 H96 Z" fill="{SHINE}" opacity=".45"/>'
    s += '<rect x="214" y="38" width="54" height="26" rx="2" fill="#0c0d0e"/><rect x="220" y="41" width="42" height="20" rx="2" fill="#e8812c"/>' + digits("72", 230, 43, 16, "#fff")
    # light clusters: narrow black strips at the corners, red in their lower half; a small high brake light
    s += mir('<path d="M53 140 H68 Q76 140 76 150 V244 Q76 252 68 252 H53 Z" fill="#17191c"/><circle cx="64" cy="164" r="5.5" fill="#e08c1e"/><circle cx="64" cy="210" r="7.5" fill="#cf1a1f"/><circle cx="64" cy="232" r="5.5" fill="#eceff0" stroke="#8f9398" stroke-width="1.5"/><circle cx="64" cy="188" r="5.5" fill="#eceff0" stroke="#8f9398" stroke-width="1.5"/>')
    s += '<rect x="166" y="20" width="28" height="4" rx="2" fill="#a8141a"/>'
    # silver bumper, plate, reflectors
    s += f'<rect x="52.5" y="244" width="255" height="44" fill="{SILVER}"/><rect x="52.5" y="240" width="255" height="6" fill="{WHITE}"/><path d="M52.5 246 H307.5" stroke="#000" stroke-opacity=".2" stroke-width="2"/>'
    s += f'<path d="M50 268 H310 V286 Q310 294 302 294 H58 Q50 294 50 286 Z" fill="{SILVER_D}"/><path d="M58 290 H302" stroke="#3a3d40" stroke-width="4"/>'
    s += fr_plate(154, 254) + mir('<rect x="62" y="274" width="16" height="6" rx="2" fill="#b3161c"/>')
    s += f'<path d="M296 22 Q318 20 322 38 V46" stroke="{INK}" stroke-width="5" fill="none"/><rect x="314" y="46" width="20" height="50" rx="7" fill="{INK}"/>'
    s += f'<path d="M64 22 Q42 20 38 38 V46" stroke="{INK}" stroke-width="5" fill="none"/><rect x="26" y="46" width="20" height="50" rx="7" fill="{INK}"/>'
    s += f'<rect x="64" y="294" width="46" height="26" rx="4" fill="{TYRE}"/><rect x="250" y="294" width="46" height="26" rx="4" fill="{TYRE}"/><rect x="108" y="290" width="144" height="12" fill="#2a2c2e"/>'
    return s

PARIS = "Paris: RATP's Heuliez GX 337 ELEC in the livery of Île-de-France Mobilités (white roof, silver body, light blue bands)"
svg("paris", "bus-inbound", "0 0 360 360", f"{PARIS}, front view.", f'<g transform="translate(0 40)">\n{gx_front()}\n</g>')
svg("paris", "bus-outbound", "0 0 360 360", f"{PARIS}, rear view.", f'<g transform="translate(0 40)">\n{gx_back()}\n</g>')

# ---------- Amsterdam: GVB's VDL Citea SLF-120 Electric (2.55 m, about 3.3 m over the roof's batteries): white with
# GVB's blue below, the blue rising round the headlights. ----------
GVB_BLUE, GVB_BLUE_D = "#1f5cb8", "#174a96"
def nl_plate(x, y):  # the Dutch plate: yellow, the EU band at the left
    return (f'<rect x="{x}" y="{y}" width="52" height="11" rx="1.5" fill="#f4c400" stroke="#6b5a00" stroke-width="1"/>'
            f'<rect x="{x}" y="{y}" width="6" height="11" fill="#1f45a8"/><rect x="{x + 10}" y="{y + 3.5}" width="36" height="4" fill="#17191c" opacity=".7"/>')

def citea_front():
    s = f'<path d="M62 20 Q70 -16 108 -18 H252 Q290 -16 298 20 Z" fill="{WHITE}"/><path d="M62 20 Q70 -16 108 -18 H252 Q290 -16 298 20" fill="#000" fill-opacity=".07" stroke="#9aa0a5" stroke-width="1.5"/>'
    s += f'<path d="M52.5 288 V50 Q52.5 14 92 12 Q180 6 268 12 Q307.5 14 307.5 50 V288 Z" fill="{WHITE}"/>'
    # black display band and windscreen in one frame
    s += '<path d="M58 46 Q60 30 86 29 Q180 24 274 29 Q300 30 302 46 V202 Q302 208 296 208 H64 Q58 208 58 202 Z" fill="#101113"/>'
    s += '<rect x="72" y="32" width="216" height="36" rx="3" fill="#0c0d0e"/>' + digits("22", 84, 38, 24, LED) + words(132, 43, 140, 14, LED)
    s += f'<path d="M64 72 H296 V203 H64 Z" fill="{GLASS}"/><path d="M84 72 L130 72 L104 203 H80 Z" fill="{SHINE}" opacity=".5"/><path d="M250 72 L272 72 L262 118 L240 118 Z" fill="{SHINE}" opacity=".4"/>'
    s += '<g stroke="#0b0c0d" stroke-width="2.5" stroke-linecap="round"><path d="M96 204 L170 180"/><path d="M220 204 L290 176"/></g>'
    # blue below: high at the corners round the headlights, lower in the middle
    s += f'<path d="M52.5 216 Q60 216 66 224 L86 248 Q98 262 130 264 H230 Q262 262 274 248 L294 224 Q300 216 307.5 216 V288 H52.5 Z" fill="{GVB_BLUE}"/>'
    # headlights: three small round LEDs in a black pod at each corner
    s += mir('<path d="M55 226 L100 236 Q106 238 102 244 L96 250 Q92 254 86 253 L56 248 Z" fill="#17191c"/><circle cx="66" cy="237" r="4.5" fill="#fdfefb"/><circle cx="77" cy="240" r="4.5" fill="#fdfefb"/><circle cx="88" cy="243" r="4" fill="#fdfefb"/><rect x="60" y="246" width="12" height="3" rx="1.5" fill="#f2a33a"/>')
    s += f'<path d="M52 278 H308 V288 Q308 294 302 294 H58 Q52 294 52 288 Z" fill="#3a3d40"/>'
    s += nl_plate(154, 270)
    # mirrors on arms from the roof's edge
    s += f'<path d="M62 26 Q44 24 40 38 V50" stroke="{INK}" stroke-width="5" fill="none"/><rect x="28" y="50" width="20" height="50" rx="6" fill="{INK}"/>'
    s += f'<path d="M298 26 Q316 24 320 38 V50" stroke="{INK}" stroke-width="5" fill="none"/><rect x="312" y="50" width="20" height="50" rx="6" fill="{INK}"/>'
    s += f'<rect x="70" y="294" width="34" height="26" rx="4" fill="{TYRE}"/><rect x="256" y="294" width="34" height="26" rx="4" fill="{TYRE}"/>'
    return s

def citea_back():
    s = f'<path d="M76 18 Q84 -6 112 -8 H248 Q276 -6 284 18 Z" fill="{WHITE}"/><path d="M76 18 Q84 -6 112 -8 H248 Q276 -6 284 18 Z" fill="#000" opacity=".05"/>'
    s += f'<path d="M52.5 288 V46 Q52.5 12 90 10 H270 Q307.5 12 307.5 46 V288 Z" fill="{WHITE}"/>'
    # the large black rear window with the route display at its top
    s += '<path d="M70 36 Q72 26 86 26 H274 Q288 26 290 36 V124 Q290 130 284 130 H76 Q70 130 70 124 Z" fill="#101113"/>'
    s += '<rect x="92" y="32" width="176" height="24" rx="2" fill="#0c0d0e"/>' + digits("22", 102, 36, 16, AMBER) + words(138, 40, 120, 9, AMBER)
    s += f'<rect x="76" y="62" width="208" height="62" rx="3" fill="{GLASS}"/><path d="M94 62 L130 62 L114 124 H90 Z" fill="{SHINE}" opacity=".45"/>'
    s += '<rect x="156" y="3" width="48" height="9" rx="2" fill="#d6d9da"/><path d="M161 6 H199 M161 9.5 H199" stroke="#9aa0a5" stroke-width="1.5"/><rect x="170" y="16" width="20" height="5" rx="2.5" fill="#cf1a1f"/>'
    # blue lower part, light clusters at the corners
    s += f'<path d="M52.5 236 H307.5 V288 H52.5 Z" fill="{GVB_BLUE}"/>'
    s += mir('<path d="M53 146 H66 Q73 146 73 154 V240 Q73 250 64 250 H53 Z" fill="#17191c"/><circle cx="63" cy="164" r="6.5" fill="#cf1a1f"/><circle cx="63" cy="186" r="6" fill="#eceff0"/><circle cx="63" cy="206" r="6" fill="#eceff0"/><circle cx="63" cy="228" r="5" fill="#e08c1e"/>')
    s += mir('<rect x="90" y="270" width="10" height="6" rx="2" fill="#b3161c"/>')
    s += nl_plate(154, 252)
    s += f'<path d="M50 280 H310 V288 Q310 294 302 294 H58 Q50 294 50 288 Z" fill="#3a3d40"/>'
    s += f'<path d="M298 24 Q316 22 320 36 V48" stroke="{INK}" stroke-width="5" fill="none"/><rect x="312" y="48" width="20" height="50" rx="6" fill="{INK}"/>'
    s += f'<path d="M62 24 Q44 22 40 36 V48" stroke="{INK}" stroke-width="5" fill="none"/><rect x="28" y="48" width="20" height="50" rx="6" fill="{INK}"/>'
    s += f'<rect x="64" y="294" width="46" height="26" rx="4" fill="{TYRE}"/><rect x="250" y="294" width="46" height="26" rx="4" fill="{TYRE}"/><rect x="108" y="290" width="144" height="12" fill="#2a2c2e"/>'
    return s

AMS_BUS = "Amsterdam: GVB's VDL Citea SLF-120 Electric in white and GVB's blue"
svg("amsterdam", "bus-inbound", "0 0 360 360", f"{AMS_BUS}, front view.", f'<g transform="translate(0 40)">\n{citea_front()}\n</g>')
svg("amsterdam", "bus-outbound", "0 0 360 360", f"{AMS_BUS}, rear view.", f'<g transform="translate(0 40)">\n{citea_back()}\n</g>')

# ---------- Amsterdam: GVB's 15G (CAF Urbos 100), 2.40 m wide, double-ended: the same face at both ends, white lights
# in front, red at the rear. Trams: 320 x 600, the rail's top at y = 600. ----------
RAILS = '<rect x="78" y="588" width="14" height="10" fill="#8f9193"/><rect x="228" y="588" width="14" height="10" fill="#8f9193"/><rect x="74" y="598" width="22" height="2" fill="#a7a9ab"/><rect x="224" y="598" width="22" height="2" fill="#a7a9ab"/>'
def panto(roof):  # a single arm seen from the front, up to the contact wire (the app draws its own over it)
    return (f'<rect x="120" y="{roof - 8}" width="80" height="7" rx="2" fill="#4a4e52"/><path d="M151 {roof - 8} L154 {(roof + 60) / 2} H166 L169 {roof - 8} Z" fill="#6b6e72"/>'
            f'<path d="M150 {(roof + 60) / 2} L118 64 M170 {(roof + 60) / 2} L202 64" stroke="#6b6e72" stroke-width="4.5" stroke-linecap="round"/><path d="M63 82 Q66 62 82 60 H238 Q254 62 257 82" stroke="#4a4e52" stroke-width="4.5" fill="none" stroke-linecap="round"/><rect x="98" y="50" width="124" height="4" fill="#4a4e52"/>')

def urbos(front):
    W = "#f5f6f6"
    s = panto(244) + '<path d="M72 262 L84 246 Q86 244 92 244 H228 Q234 244 236 246 L248 262 Z" fill="#c9cdcf"/>'
    # body: white, rounded shoulders
    s += f'<path d="M46 586 Q40 560 40 520 V306 Q40 262 84 258 Q160 252 236 258 Q280 262 280 306 V520 Q280 560 274 586 Z" fill="{W}"/>'
    s += '<path d="M40 306 Q40 262 84 258 Q160 252 236 258 Q280 262 280 306" stroke="#000" stroke-opacity=".08" stroke-width="3" fill="none"/>'
    # the marker light at the top of the face
    s += f'<rect x="146" y="266" width="28" height="6" rx="3" fill="{"#fff6cf" if front else "#ff3b2f"}" stroke="#9a9ea2" stroke-width="1"/>'
    # the black glass mask, narrower at its top, swelling out to the sides lower down
    s += '<path d="M64 306 Q66 280 100 278 Q160 274 220 278 Q254 280 256 306 Q268 340 270 400 L268 462 Q266 472 256 472 H64 Q54 472 52 462 L50 400 Q52 340 66 300 Z" fill="#101113"/>'
    s += '<rect x="86" y="285" width="148" height="40" rx="3" fill="#0c0d0e"/><rect x="94" y="290" width="12" height="8" fill="#7ad38a"/>' + digits("19", 150, 289, 13, AMBER) + words(104, 308, 112, 10, AMBER)
    s += f'<path d="M70 332 H250 Q260 366 262 400 L260 460 H60 L58 400 Q60 366 70 332 Z" fill="#25313b"/><path d="M88 332 L130 332 L100 460 H70 Z" fill="{SHINE}" opacity=".5"/><path d="M222 332 L242 332 L236 384 L216 384 Z" fill="{SHINE}" opacity=".4"/>'
    s += '<path d="M150 466 L214 380" stroke="#0b0c0d" stroke-width="3" stroke-linecap="round"/>'
    # the angular light units under the glass: white LEDs in front, red at the rear
    L = "#fdfefb" if front else "#ff3b2f"
    s += mirt(f'<path d="M58 484 L104 478 Q112 478 110 486 L102 502 Q99 508 92 507 L64 504 Q56 503 56 495 Z" fill="#2a2d30"/><path d="M63 488 L102 483 L96 498 L68 500 Z" fill="none" stroke="{L}" stroke-width="3.5" stroke-dasharray="3 2.5"/>')
    # the black band sweeping down from the sides to the middle, the white below it, GVB's blue skirt
    s += '<path d="M40 506 Q58 508 80 520 Q104 530 124 530 H196 Q216 530 240 520 Q262 508 280 506 V530 Q262 532 240 544 Q216 558 196 558 H124 Q104 558 80 544 Q58 532 40 530 Z" fill="#17191c"/>'
    s += '<rect x="118" y="528" width="84" height="30" rx="4" fill="#202326"/>'
    s += f'<path d="M40.5 540 Q48 556 80 562 Q160 572 240 562 Q272 556 279.5 540 V560 Q280 572 274 586 Q272 590 266 590 H54 Q48 590 46 586 Q40 572 40.5 560 Z" fill="{GVB_BLUE}"/><path d="M46 585 H274" stroke="{GVB_BLUE_D}" stroke-width="4"/>'
    s += RAILS
    return s

AMS_TRAM = "Amsterdam: GVB's 15G (CAF Urbos 100) in white with a black face and GVB's blue skirt"
for d, f in (("inbound", True), ("outbound", False)):
    svg("amsterdam", f"tram-{d}", "0 0 320 600", f"{AMS_TRAM}, {'front' if f else 'rear'} view (double-ended).", urbos(f), 244)
