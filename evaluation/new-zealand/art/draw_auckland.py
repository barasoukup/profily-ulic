# Auckland's bus (Bara Soukup, 2. 12. 2026): own drawing, 1 unit = 1 cm, view/scale/anchor as paris/ and amsterdam/ (buses
# 360 x 360, tyres' bottom at y = 360). python3 draw_auckland.py writes app/public/auckland/bus-inbound.svg (front) and
# bus-outbound.svg (rear). Liveries by colours and bands only: no logos, no operator lettering, no fleet numbers; the display
# has a line number and the destination as bars.
#
# Model: Alexander Dennis Enviro200 MMC (Kiwi Bus Builders / Enviro200 XLB family), the low-floor 2-axle city bus of the AT Metro
#   contracts (Ritchies, Go Bus, Transdev, NZ Bus), also the shape of the BYD-ADL electric version. Drawn 2.55 m wide, about 3.3 m
#   high with the roof cap (real: about 3.0 m diesel, 3.4 m electric), so a little tall but tolerable. The driver is on the RIGHT,
#   the doors on the LEFT (NZ drives left): front view = driver's cab on the viewer's LEFT, glazed door side on our RIGHT.
# Livery (AT Metro standard, from the Commons photos below, round 4): a black mask over display and windscreen, silver face below it, the navy of the sides wrapping the lower corners,
#   low silver bumper wrap over a near-black strip; rear mostly navy with silver corner posts and black louvres. Hex are read off the photos by eye (no colour chart, no official hex):
#   navy #1d2840 (gunmetal), silver #d5d8dc, royal-blue roof stripe #2d4aa8, yellow #e6c41a on the kerb-side mirror head and door grab (round 3). Rear: the
#   rear photo is missing on Commons, the rear is built from the front colours and the Enviro200's known layout (not verified).
# Commons files used as models (looked at / described, nothing traced):
#   File:Auckland Ritchies - Enviro200 XLB @ 95B, Fanshawe Street (20240203) (53543455346).jpg (CC BY-SA 2.0, Takeshi Aida)
#   File:27W AT Metro Bus on Symonds Street, Auckland.jpg
#   File:NZ Bus (Infratil) FYT416 (11624503924).jpg (Enviro200, NZ Bus, Auckland)
#   File:Auckland Transport-Go Bus Transport Kiwi Bus Builders bodied Volvo B7RLE.jpg
import os
PUB = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../app/public")
GLASS, SHINE, INK, TYRE = "#2c3944", "#46596a", "#17191c", "#111"
LED, AMBER = "#f4f6ff", "#ffb21e"
SILVER, SILVER_D, ATBLUE, ROYAL, YEL, BUMP = "#d5d8dc", "#a4aab1", "#1d2840", "#2d4aa8", "#e6c41a", "#1c1e21"

def mir(s): return f'{s}<g transform="translate(360 0) scale(-1 1)">{s}</g>'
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
def svg(name, comment, body):
    os.makedirs(f"{PUB}/auckland", exist_ok=True)
    with open(f"{PUB}/auckland/{name}.svg", "w") as f:
        f.write(f'<svg viewBox="0 0 360 360" xmlns="http://www.w3.org/2000/svg">\n<!-- {comment} 1 unit = 1 cm. -->\n<g transform="translate(0 40)">\n{body}\n</g>\n</svg>\n')

def nz_plate(x, y):  # the New Zealand plate: white, black figures, a thin black frame
    return (f'<rect x="{x}" y="{y}" width="52" height="11" rx="1.5" fill="#f7f7f5" stroke="#3a3d40" stroke-width="1"/>'
            f'<rect x="{x + 8}" y="{y + 3.5}" width="36" height="4" fill="#17191c" opacity=".75"/>')

def front():
    s = f'<rect x="104" y="-12" width="152" height="14" rx="4" fill="{SILVER_D}"/>'
    s += f'<path d="M52.5 24 Q52.5 -2 92 -4 Q180 -9 268 -4 Q307.5 -2 307.5 24 Z" fill="{SILVER}"/><rect x="52.5" y="19" width="255" height="5" fill="{ROYAL}"/>'
    # silver upper face (roof edge, A-pillars, frame round the display), navy lower face
    s += f'<path d="M52.5 288 V52 Q52.5 24 52.5 24 H307.5 V288 Z" fill="{SILVER}"/>'
    # round 4 (Bára's session, from the photos 27W and the Ritchies XLB): the display and windscreen sit in one black mask, the lower
    # face is silver; the navy of the sides only wraps round the lower corners
    s += f'<path d="M52.5 150 Q60 150 64 158 V288 H52.5 Z" fill="{ATBLUE}"/><path d="M307.5 150 Q300 150 296 158 V288 H307.5 Z" fill="{ATBLUE}"/>'
    s += '<path d="M64 26 H296 V180 Q296 212 268 216 Q180 224 92 216 Q64 212 64 180 Z" fill="#0a0b0d"/>'
    # destination display inset from the corners, thin silver surround; amber/white-amber text, destination left, number right
    s += '<rect x="74" y="29" width="212" height="31" rx="3" fill="#0a0b0d"/>'
    s += words(84, 38, 130, 12, AMBER) + digits("27", 236, 36, 20, AMBER)
    # two-piece windscreen, driver's cab (our left) a shade darker
    s += '<path d="M66 64 H294 V176 Q294 206 268 210 Q180 218 92 210 Q66 206 66 176 Z" fill="#0a0b0d"/>'
    s += f'<path d="M70 67 H176 V212 Q130 214 94 206 Q70 200 70 176 Z" fill="{GLASS}"/><path d="M184 67 H290 V176 Q290 200 266 206 Q230 214 184 212 Z" fill="{GLASS}"/>'
    s += f'<path d="M86 67 L128 67 L106 202 H84 Z" fill="{SHINE}" opacity=".45"/><path d="M236 67 L260 67 L250 116 L226 116 Z" fill="{SHINE}" opacity=".35"/>'
    s += '<path d="M70 67 H104 V198 H74 Q70 192 70 176 Z" fill="#000" opacity=".2"/>'
    s += '<g stroke="#050607" stroke-width="2.5" stroke-linecap="round"><path d="M74 204 L150 186"/><path d="M190 210 L268 188"/></g>'
    # glazed door edge and the yellow grab on our right pillar
    s += f'<path d="M290 72 V176 Q290 194 282 200" stroke="{SHINE}" stroke-width="3" fill="none" opacity=".7"/>'
    s += f'<rect x="296" y="84" width="5" height="96" rx="2.5" fill="{YEL}"/>'
    # headlamps in the navy, at the corners
    s += mir('<rect x="58" y="220" width="34" height="16" rx="6" fill="#0d0f12"/><circle cx="70" cy="228" r="5" fill="#fdfefb"/><rect x="78" y="225" width="10" height="6" rx="2" fill="#f2a33a"/>')
    # low silver bumper wrap curving up at the corners, black plastic strip at the bottom
    s += f'<path d="M52.5 252 Q60 254 96 264 Q180 276 264 264 Q300 254 307.5 252 V280 H52.5 Z" fill="{SILVER}"/>'
    s += f'<path d="M52 280 H308 V288 Q308 294 302 294 H58 Q52 294 52 288 Z" fill="{BUMP}"/>'
    s += nz_plate(154, 262)
    # mirrors: driver side (our left) black, kerb side (our right) yellow head
    s += f'<path d="M62 30 Q44 28 40 42 V52" stroke="{INK}" stroke-width="5" fill="none"/><rect x="30" y="52" width="18" height="46" rx="6" fill="{INK}"/>'
    s += f'<path d="M298 30 Q316 28 320 42 V50" stroke="{INK}" stroke-width="5" fill="none"/><rect x="310" y="50" width="22" height="34" rx="6" fill="{YEL}"/><rect x="312" y="86" width="18" height="26" rx="5" fill="{YEL}"/>'
    s += f'<rect x="70" y="294" width="34" height="26" rx="4" fill="{TYRE}"/><rect x="256" y="294" width="34" height="26" rx="4" fill="{TYRE}"/>'
    return s

def back():
    s = f'<rect x="104" y="-12" width="152" height="14" rx="4" fill="{SILVER_D}"/>'
    s += f'<path d="M52.5 22 Q52.5 -2 92 -4 Q180 -9 268 -4 Q307.5 -2 307.5 22 Z" fill="{SILVER}"/><rect x="52.5" y="17" width="255" height="5" fill="{ROYAL}"/>'
    # mostly navy rear, silver only on the corner posts
    s += f'<path d="M52.5 288 V22 H307.5 V288 Z" fill="{ATBLUE}"/>'
    s += f'<rect x="52.5" y="22" width="24" height="266" fill="{SILVER}"/><rect x="283.5" y="22" width="24" height="266" fill="{SILVER}"/>'
    # rear destination display in a dark panel, window below
    s += '<rect x="84" y="28" width="192" height="24" rx="3" fill="#0a0b0d"/>' + words(92, 35, 100, 9, AMBER) + digits("27", 222, 33, 16, AMBER)
    s += f'<rect x="84" y="58" width="192" height="64" rx="4" fill="{GLASS}"/><path d="M102 58 L138 58 L122 122 H98 Z" fill="{SHINE}" opacity=".45"/>'
    # black engine louvres, navy hatch below with the plate
    s += '<rect x="84" y="134" width="192" height="44" rx="2" fill="#0a0b0d"/>'
    s += "".join(f'<rect x="88" y="{y}" width="184" height="2.6" fill="#2b2f33"/>' for y in (139, 147, 155, 163, 171))
    s += '<path d="M84 186 H276 V270 H84 Z" fill="none" stroke="#000" stroke-opacity=".3" stroke-width="2"/>'
    s += nz_plate(154, 236)
    # vertical tail clusters in the silver posts: amber over red, the white reverse lamp low
    s += mir('<rect x="56" y="124" width="16" height="132" rx="6" fill="#17191c"/><rect x="59" y="130" width="10" height="34" rx="4" fill="#e08c1e"/><rect x="59" y="168" width="10" height="46" rx="4" fill="#cf1a1f"/><rect x="59" y="218" width="10" height="14" rx="4" fill="#eceff0"/><rect x="59" y="236" width="10" height="14" rx="4" fill="#cf1a1f"/>')
    s += f'<path d="M52 280 H308 V288 Q308 294 302 294 H58 Q52 294 52 288 Z" fill="{BUMP}"/>'
    s += f'<path d="M298 28 Q316 26 320 40 V50" stroke="{INK}" stroke-width="5" fill="none"/><rect x="310" y="50" width="22" height="34" rx="6" fill="{YEL}"/><rect x="312" y="86" width="18" height="26" rx="5" fill="{YEL}"/>'
    s += f'<path d="M62 28 Q44 26 40 40 V50" stroke="{INK}" stroke-width="5" fill="none"/><rect x="30" y="50" width="18" height="46" rx="6" fill="{INK}"/>'
    s += f'<rect x="64" y="294" width="46" height="26" rx="4" fill="{TYRE}"/><rect x="250" y="294" width="46" height="26" rx="4" fill="{TYRE}"/><rect x="108" y="290" width="144" height="12" fill="#2a2c2e"/>'
    return s

A = "Auckland: an Alexander Dennis Enviro200 (Kiwi Bus Builders) in AT Metro's navy and silver"
svg("bus-inbound", f"{A}, front view.", front())
svg("bus-outbound", f"{A}, rear view.", back())
