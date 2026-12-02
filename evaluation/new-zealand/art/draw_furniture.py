# New Zealand street furniture (Bara Soukup, 2. 12. 2026, round 3): own drawings, 1 unit = 1 cm, same viewBox and anchor as
# app/public/czechia/bench-center.svg (90 x 90, ground at y = 90, backrest at the left, you sit facing right) and
# lamp-left.svg / lamp-right.svg (370 x 930, foot on x = 348 / 22, arm to the left / right, ground at y = 930).
# python3 draw_furniture.py writes app/public/new-zealand/{bench-center,lamp-left,lamp-right}.svg.
#
# MODELS (not traced; the look follows the photos, one real model each, no hybrid):
#  - Bench: the Wellington Cuba Street bench ("File:Bench on Cuba Street in Wellington (6154769285).jpg"): weathered grey-brown
#    hardwood slats as one long board from the seat into a reclined back, a reddish-brown timber edge rail along the front of
#    the seat and the top of the back, slim round red steel tube legs on round foot plates, red steel ribs behind the back.
#    No armrests, no cast frame (those belong to the Wellington waterfront bench, which has a flat seat and no back: not used).
#  - Light: Queen Street, Auckland ("File:Queen Street in Auckland 01.jpg" and neighbours on Commons): plain straight galvanised
#    pale-grey pole that continues about 60 cm above the arm, a ring collar where a straight horizontal 2 m arm leaves it, slim
#    pale silver-grey cobra-style LED head about 65 cm long in the arm's colour, plain slim base with a small door, one strapped
#    sensor box. Left out on purpose: banner arms, signal and camera brackets, name plates (they vary pole by pole).
import os
PUB = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../app/public/new-zealand")
os.makedirs(PUB, exist_ok=True)

def w(name, s):
    with open(f"{PUB}/{name}.svg", "w") as f:
        f.write(s)

import math
RD, RDL, RDD = "#c2362e", "#d9564c", "#8f2620"        # red steel tube
SL, SLE, SLT = "#a0968a", "#7d7266", "#b8aea2"        # weathered grey-brown hardwood, gap line, sun-bleached top
RAIL, RAILD = "#8a4b36", "#6b3626"                    # reddish-brown timber edge rail
CL = [(75, 47), (56, 48.6), (37, 50.2), (31, 50.6), (28.6, 49.4), (27, 46.5), (26.2, 42), (20.5, 7)]

def offset(pts, d):
    out = []
    for i, (x, y) in enumerate(pts):
        a = pts[max(i - 1, 0)]; b = pts[min(i + 1, len(pts) - 1)]
        dx, dy = b[0] - a[0], b[1] - a[1]; n = math.hypot(dx, dy)
        out.append((x - dy / n * d, y + dx / n * d))
    return out

def poly(pts):
    return " ".join(f"{x:.1f} {y:.1f}" for x, y in pts)

def line(pts):
    return "M" + " L".join(f"{x:.1f} {y:.1f}" for x, y in pts)

def resample(pts, step=1.5):
    # smooth the centreline (Catmull-Rom) and cut it into equal arc-length steps
    dense = []
    P = [pts[0]] + pts + [pts[-1]]
    for i in range(1, len(P) - 2):
        p0, p1, p2, p3 = P[i - 1], P[i], P[i + 1], P[i + 2]
        for k in range(20):
            t = k / 20
            dense.append(tuple(0.5 * ((2 * p1[j]) + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t * t
                                     + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t ** 3) for j in (0, 1)))
    dense.append(pts[-1])
    out = [dense[0]]; acc = 0.0
    for (x0, y0), (x1, y1) in zip(dense, dense[1:]):
        acc += math.hypot(x1 - x0, y1 - y0)
        if acc >= step:
            out.append((x1, y1)); acc = 0.0
    if out[-1] != dense[-1]:
        out.append(dense[-1])
    return out

H = 2.4                                   # half thickness of the board
SM = resample(CL)
up, lo = offset(SM, -H), offset(SM, H)
def ribbon(pts, d0, d1):
    return poly(offset(pts, d0) + offset(pts, d1)[::-1])
RL = 4                                    # rail length in points (about 9 cm)
def rail(pts, d):
    return poly(offset(pts, -d) + offset(pts, d)[::-1])
rail_front = rail(SM[:RL], H + 0.25)
rail_top = rail(SM[-RL:], H + 0.25)
rib = offset([q for q in SM if q[0] < 31 and q[1] < 51], -3.3)                 # red steel rib behind the reclined back
bench = f'''<svg viewBox="0 0 90 90" xmlns="http://www.w3.org/2000/svg">
  <!-- Typical New Zealand city-centre bench, side view (Wellington, Cuba Street type): weathered grey-brown hardwood slats as
       one board from the seat into a reclined back, reddish-brown timber edge rails at the front of the seat and the top of
       the back, slim round red steel legs on round foot plates, a red steel rib behind the back. No armrests.
       1 unit = 1 cm, seat 43 cm, back to 83 cm, depth 60 cm. Back on the left, you sit facing right. -->
  <!-- far legs, darker, offset a little -->
  <path d="M64.5 51 L64.5 88" stroke="{RDD}" stroke-width="2.2" fill="none"/>
  <path d="M33.5 52 L33.5 88" stroke="{RDD}" stroke-width="2.2" fill="none"/>
  <!-- steel rib behind the back, with its bend down into the rear leg -->
  <polygon points="{ribbon(rib, -1, 1)}" fill="{RDD}"/>
  <!-- near legs: slim round tubes, a light edge on the lit side, round foot plates -->
  <path d="M30 51 L30 88.6" stroke="{RD}" stroke-width="2.6" fill="none"/>
  <path d="M30.8 51 L30.8 88.6" stroke="{RDL}" stroke-width="0.8" fill="none"/>
  <path d="M68.5 48 L68.5 88.6" stroke="{RD}" stroke-width="2.6" fill="none"/>
  <path d="M69.3 48 L69.3 88.6" stroke="{RDL}" stroke-width="0.8" fill="none"/>
  <path d="M25.4 90 H34.6 V89.1 Q34.6 88 33.4 88 H26.6 Q25.4 88 25.4 89.1Z" fill="{RDD}"/>
  <path d="M63.9 90 H73.1 V89.1 Q73.1 88 71.9 88 H65.1 Q63.9 88 63.9 89.1Z" fill="{RDD}"/>
  <!-- slatted board: one continuous plane, a sun-bleached upper face and long strips (no beads) -->
  <polygon points="{poly(up + lo[::-1])}" fill="{SL}" stroke="{SLE}" stroke-width="0.6" stroke-linejoin="round"/>
  <polygon points="{ribbon(SM, -H, -H + 0.9)}" fill="{SLT}"/>
  <polygon points="{ribbon(SM, -H * 0.1 - 0.2, -H * 0.1 + 0.2)}" fill="{SLE}"/>
  <polygon points="{ribbon(SM, H * 0.5 - 0.2, H * 0.5 + 0.2)}" fill="{SLE}"/>
  <!-- reddish-brown timber edge rails: front of the seat and top of the back -->
  <polygon points="{rail_front}" fill="{RAIL}" stroke="{RAILD}" stroke-width="0.5" stroke-linejoin="round"/>
  <polygon points="{rail_top}" fill="{RAIL}" stroke="{RAILD}" stroke-width="0.5" stroke-linejoin="round"/>
</svg>
'''
w("bench-center", bench)

# ---- lamp: foot at x = 348, arm to the left. Pale galvanised silver-grey (Auckland, Queen Street).
P, PS, PD = "#c4c8c9", "#a3a8aa", "#8b9092"
G = "#dfe5e6"
AY = 110                                   # arm height (y), arm horizontal
lamp_body = f'''
    <!-- pole: straight, plain, continues 70 cm above the arm; slim; domed cap -->
    <path d="M342.5 36 Q348 30 353.5 36 L355.5 826 H340.5Z" fill="{P}"/>
    <path d="M350.6 33 Q352.5 34 353.5 36 L355.5 826 H351.8Z" fill="{PS}"/>
    <!-- arm: straight, horizontal, 2 m, leaves the pole at a collar -->
    <rect x="150" y="{AY - 3.5}" width="198" height="7" fill="{P}"/>
    <rect x="150" y="{AY + 1}" width="198" height="2.5" fill="{PS}"/>
    <!-- collar where the arm leaves the pole, and a ring lower down -->
    <rect x="338.5" y="{AY - 11}" width="19" height="22" rx="2" fill="{P}"/>
    <rect x="351" y="{AY - 11}" width="6.5" height="22" rx="2" fill="{PS}"/>
    <rect x="338.5" y="{AY - 11}" width="19" height="3" rx="1.2" fill="{PD}"/>
    <rect x="339" y="190" width="18" height="4" rx="1.5" fill="{PS}"/>
    <!-- strapped sensor box on the road-side face of the pole -->
    <rect x="330.5" y="282" width="12" height="26" rx="2" fill="{PS}"/>
    <rect x="339.5" y="282" width="3" height="26" rx="1.2" fill="{PD}"/>
    <rect x="339" y="284" width="18" height="2.2" fill="{PD}"/><rect x="339" y="304" width="18" height="2.2" fill="{PD}"/>
    <!-- cobra-style LED head, about 65 cm, pale silver-grey like the arm, arm enters it through a short clamp -->
    <path d="M154 {AY - 6} L96 {AY - 5} Q86 {AY - 4} 85 {AY + 1} Q85 {AY + 6} 94 {AY + 7} L152 {AY + 9} Q158 {AY + 9} 158 {AY + 2} Q158 {AY - 6} 154 {AY - 6}Z" fill="{P}"/>
    <path d="M154 {AY + 2} L96 {AY + 3} Q85 {AY + 3} 85 {AY + 1} Q85 {AY + 6} 94 {AY + 7} L152 {AY + 9} Q158 {AY + 9} 158 {AY + 2}Z" fill="{PS}"/>
    <path d="M98 {AY + 6.2} L146 {AY + 7.6}" stroke="{G}" stroke-width="1.6" fill="none"/>
    <rect x="144" y="{AY - 8.5}" width="10" height="5" rx="1.5" fill="{PS}"/>
    <!-- slim plain base, small door -->
    <path d="M340.5 826 L338.5 930 H357.5 L355.5 826Z" fill="{P}"/>
    <path d="M351.8 826 H355.5 L357.5 930 H353Z" fill="{PS}"/>
    <rect x="343.5" y="866" width="8" height="28" rx="1" fill="{PS}" stroke="{PD}" stroke-width="1"/>
'''
w("lamp-left", f'''<svg viewBox="0 0 370 930" xmlns="http://www.w3.org/2000/svg">
  <!-- Typical New Zealand city-centre street light (Auckland, Queen Street type): plain straight pale galvanised pole that
       continues above the arm, a straight horizontal 2 m arm to the left over the road leaving at a collar, slim silver-grey
       cobra-style LED head, a strapped sensor box, plain base with a small door. No banner arm, camera bracket or name plate.
       1 unit = 1 cm, foot on x = 348 as in czechia/lamp-left.svg. -->
{lamp_body}</svg>
''')
w("lamp-right", f'''<svg viewBox="0 0 370 930" xmlns="http://www.w3.org/2000/svg">
  <!-- The same New Zealand street light, arm to the right: mirror of lamp-left.svg, foot on x = 22. -->
  <g transform="matrix(-1 0 0 1 370 0)">
{lamp_body}  </g>
</svg>
''')
