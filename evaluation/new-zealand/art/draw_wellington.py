# Wellington's Metlink city bus (Bara Soukup, 2. 12. 2026): own drawing, 1 unit = 1 cm, the views, scale and anchor of
# paris/ and graz/ (bus 360 wide, viewBox 0 0 360 360, the tyres' bottom at y = 360). python3 draw_wellington.py writes
# app/public/wellington/bus-inbound.svg (FRONT view) and bus-outbound.svg (REAR view). Nothing traced.
#
# Model: a GENERIC current Metlink single-decker, not one exact type. It is not established which model is the most
# common today (Alexander Dennis Enviro200 / BYD ADL Enviro200EV, Optare MetroCity, BCI Citirider, CRRC electric all run);
# the face (one large curved screen, display above it, folding bike rack over the bumper, angular headlights) is a
# mixture of the photographed buses, the proportions follow 2.55 m wide, about 3.3 m high, 12 m long.
# Livery (hex approximations from the photos): yellow front and front roof cap #f0c814, lime-green side roof, corner strips and rear body
# #c3d321, grey bumper #2b2e32, navy rear band #1c2536, black glass. No logos, no lettering, no fleet numbers;
# display: line number + bars (front: words left, number right; rear: a small number and bar).
# New Zealand drives on the left: the driver sits on the RIGHT of the bus, so in the FRONT view the driver's window and the
# wipers' pivot are on the LEFT of the picture; the doors are on the bus's LEFT = RIGHT of the front picture, LEFT of the rear.
# The rear (no rear photo was checked) is the plausible arrangement: lime upper, yellow lower, navy band.
# Commons models: "Metlink bus closeup.jpg", "Metlink Wellington (NZ) Optare MetroCity.jpg",
# "Metlink Tranzurban - BCI Citirider @ 23, Lambton Quay (20240208) (53543888695) (cropped).jpg",
# "Metlink CRRC CSR6127GLEV1 RBU86 on route 2 (54918233325).jpg", "Wellington Metlink bus.jpg", "Metlink Minimalism.jpg".
import os
PUB = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../app/public")
GLASS, SHINE, INK, TYRE = "#4a606f", "#7089a0", "#17191c", "#111"
YEL, LIME, NAVY, BUMP = "#f0c814", "#c3d321", "#1c2536", "#2b2e32"
LED = "#ffb21e"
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
def mir(s): return f'{s}<g transform="translate(360 0) scale(-1 1)">{s}</g>'
def nz_plate(x, y):  # NZ plate: white, black characters as a bar
    return (f'<rect x="{x}" y="{y}" width="52" height="11" rx="1.5" fill="#f7f7f5" stroke="#8f9398" stroke-width="1"/>'
            f'<rect x="{x + 6}" y="{y + 3.5}" width="40" height="4" fill="#17191c" opacity=".75"/>')

def front():
    # lime side roof with square shoulders; the yellow front cap steps in front of it (no dome)
    s = f'<path d="M52.5 40 V14 Q52.5 -6 72 -6 H288 Q307.5 -6 307.5 14 V40 Z" fill="{LIME}"/>'
    s += f'<path d="M52.5 288 V40 H307.5 V288 Z" fill="{YEL}"/>'
    s += f'<path d="M76 40 V8 Q76 -2 88 -2 H272 Q284 -2 284 8 V40 Z" fill="{YEL}"/><path d="M76 40 V8 Q76 -2 88 -2 H272 Q284 -2 284 8 V40" stroke="#000" stroke-opacity=".2" stroke-width="2" fill="none"/>'
    # lime side strips running down the corners, with a yellow corner pillar inside them
    s += f'<path d="M52.5 40 H57 V222 H52.5 Z M303 40 H307.5 V222 H303 Z" fill="{LIME}"/>'
    s += '<path d="M57 30 H62 V222 H57 Z M298 30 H303 V222 H298 Z" fill="#000" opacity=".07"/>'
    s += '<rect x="62" y="30" width="236" height="188" rx="6" fill="#101113"/>'
    # destination display: a wide black panel, two rows of amber bars (destination, via), the line number at the right
    s += '<rect x="70" y="33" width="220" height="36" rx="2" fill="#0a0b0c"/>'
    s += words(78, 38, 132, 10, LED) + words(78, 54, 104, 8, LED) + digits("29", 232, 38, 24, LED)
    # windscreen: lighter, one large pane, a slim upright door-side pane (picture right)
    s += f'<path d="M66 73 H262 V212 H66 Z" fill="{GLASS}"/><path d="M274 73 H294 V212 H274 Z" fill="{GLASS}"/>'
    s += '<rect x="262" y="73" width="12" height="139" fill="#101113"/>'
    s += f'<path d="M84 73 L140 73 L112 212 H78 Z" fill="{SHINE}" opacity=".5"/><path d="M200 73 L228 73 L218 120 L190 120 Z" fill="{SHINE}" opacity=".4"/>'
    s += '<path d="M66 73 H98 V212 H66 Z" fill="#0c0d0e" opacity=".25"/>'
    s += '<g stroke="#0b0c0d" stroke-width="2.5" stroke-linecap="round"><path d="M100 210 L180 180"/><path d="M178 210 L252 182"/></g>'
    s += '<path d="M104 150 Q116 126 132 150 L134 212 H102 Z" fill="#1d252c" opacity=".6"/><ellipse cx="128" cy="192" rx="12" ry="9" fill="#0c0d0e" opacity=".6"/>'
    # body edge under the screen
    s += f'<path d="M52.5 218 H307.5" stroke="#000" stroke-opacity=".18" stroke-width="3"/>'
    # headlights: slim angular units in the yellow corners, a small clear lamp; a yellow indicator/fog lamp below
    hl = ('<path d="M58 228 H92 L98 238 H58 Z" fill="#2a2c2e"/><path d="M62 231 H88 L91 236 H62 Z" fill="#fdfefb"/>'
          '<path d="M58 258 H74 V268 H58 Z" fill="#e0a40c" stroke="#8a6a08" stroke-width="1.5"/>')
    s += mir(hl)
    # black grille behind the rack, plate below
    s += '<rect x="112" y="228" width="136" height="36" rx="3" fill="#17191c"/><path d="M118 236 H242 M118 244 H242 M118 252 H242" stroke="#3a3d40" stroke-width="2"/>'
    # a narrow light-grey folded bike rack left of centre (about a quarter of the width): open frame, grille shows through
    s += '<path d="M102 222 H166 L170 262 H98 Z" fill="none" stroke="#b9bec3" stroke-width="3.5" stroke-linejoin="round"/><path d="M118 224 L116 262 M150 224 L152 262 M100 244 H168" stroke="#b9bec3" stroke-width="2.5"/><path d="M98 262 H170" stroke="#9aa0a6" stroke-width="4" stroke-linecap="round"/>'
    s += nz_plate(154, 266)
    # thin black bumper strip
    s += f'<path d="M52.5 276 H307.5 V284 Q307.5 288 302 288 H58 Q52.5 288 52.5 284 Z" fill="{INK}"/>'
    # mirrors on long arms from the screen corners: yellow housing, flat grey face; the door side (picture right) larger
    s += f'<path d="M60 36 Q40 30 34 52" stroke="{INK}" stroke-width="3.5" fill="none"/><rect x="22" y="50" width="20" height="46" rx="4" fill="{YEL}" stroke="{INK}" stroke-width="2"/><rect x="26" y="56" width="12" height="34" rx="2" fill="#7f8b93"/>'
    s += f'<path d="M300 36 Q326 28 332 54" stroke="{INK}" stroke-width="4.5" fill="none"/><rect x="318" y="52" width="26" height="64" rx="5" fill="{YEL}" stroke="{INK}" stroke-width="2"/><rect x="323" y="59" width="16" height="50" rx="2" fill="#7f8b93"/>'
    s += f'<rect x="70" y="288" width="34" height="32" rx="4" fill="{TYRE}"/><rect x="256" y="288" width="34" height="32" rx="4" fill="{TYRE}"/>'
    return s

def back():
    s = f'<path d="M52.5 288 V46 Q52.5 12 90 10 H270 Q307.5 12 307.5 46 V288 Z" fill="{LIME}"/>'
    # yellow lower body, a thin navy strip at the bottom (flush with the body)
    s += f'<path d="M52.5 150 H307.5 V288 H52.5 Z" fill="{YEL}"/><path d="M52.5 150 H307.5" stroke="#000" stroke-opacity=".1" stroke-width="2"/>'
    s += f'<path d="M52.5 272 H307.5 V288 H52.5 Z" fill="{NAVY}"/>'
    s += '<path d="M72 34 Q74 26 88 26 H272 Q286 26 288 34 V118 Q288 124 282 124 H78 Q72 124 72 118 Z" fill="#101113"/>'
    s += f'<rect x="78" y="32" width="204" height="86" rx="3" fill="{GLASS}"/><path d="M94 32 L132 32 L116 118 H90 Z" fill="{SHINE}" opacity=".45"/>'
    # the rear shows only the line number, at the upper right of the glass
    s += '<rect x="226" y="36" width="46" height="22" rx="2" fill="#0c0d0e"/>' + digits("29", 236, 39, 16, LED)
    s += mir('<path d="M53 170 H66 Q73 170 73 178 V258 Q73 264 65 264 H53 Z" fill="#17191c"/><circle cx="63.5" cy="188" r="6" fill="#cf1a1f"/><circle cx="63.5" cy="208" r="5.5" fill="#e08c1e"/><circle cx="63.5" cy="240" r="5.5" fill="#eceff0"/>')
    s += '<rect x="166" y="20" width="28" height="4" rx="2" fill="#a8141a"/>'
    # engine hatch: one panel with louvre slats
    s += '<rect x="100" y="166" width="160" height="70" rx="4" fill="#f0c814" stroke="#000" stroke-opacity=".3" stroke-width="2"/>'
    s += '<path d="' + "".join(f"M112 {y}H248" for y in range(176, 232, 8)) + '" stroke="#000" stroke-opacity=".28" stroke-width="3"/>'
    s += nz_plate(154, 244)
    s += f'<rect x="64" y="288" width="46" height="32" rx="4" fill="{TYRE}"/><rect x="250" y="288" width="46" height="32" rx="4" fill="{TYRE}"/>'
    s += f'<path d="M298 24 Q316 22 320 36 V48" stroke="{INK}" stroke-width="5" fill="none"/><rect x="312" y="48" width="20" height="50" rx="6" fill="{INK}"/>'
    s += f'<path d="M62 24 Q44 22 40 36 V48" stroke="{INK}" stroke-width="5" fill="none"/><rect x="28" y="48" width="20" height="50" rx="6" fill="{INK}"/>'
    return s

def svg(name, comment, body):
    os.makedirs(f"{PUB}/wellington", exist_ok=True)
    with open(f"{PUB}/wellington/{name}.svg", "w") as f:
        f.write(f'<svg viewBox="0 0 360 360" xmlns="http://www.w3.org/2000/svg">\n<!-- {comment} 1 unit = 1 cm. -->\n<g transform="translate(0 40)">\n{body}\n</g>\n</svg>\n')

M = "Wellington: a generic Metlink city bus in yellow, lime green and navy"
svg("bus-inbound", f"{M}, front view (driver on the right of the bus).", front())
svg("bus-outbound", f"{M}, rear view.", back())
