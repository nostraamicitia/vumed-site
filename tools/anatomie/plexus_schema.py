"""Tekent de eigen schemaplaat 'plexus-brachialis-schema' (wortels -> trunci -> divisies -> fasciculi -> eindtakken).

Gebruik: python plexus_schema.py <uitmap>   -> basis.png + s1..s11.png (daarna export_webp.py naar anatomie/platen/<id>)
Nummers (px) en items staan in anatomie_platen.js; houd LABELS hieronder daarmee gelijk.
"""
import sys, os
from PIL import Image, ImageDraw, ImageFont

W, H, SC = 720, 560, 3          # tekenen op 3x en dan verkleinen = gladde lijnen
OUT = sys.argv[1]
os.makedirs(OUT, exist_ok=True)

FILL, EDGE = (236, 230, 216), (150, 138, 118)
HL_FILL, HL_EDGE = (250, 214, 64), (186, 146, 16)


def curve(a, b, bend=0.5, n=48):
    """S-vormige verbinding van a naar b (vertrekt en komt horizontaal aan); bend = waar de bocht zit."""
    c1 = (a[0] + (b[0]-a[0])*bend, a[1]); c2 = (a[0] + (b[0]-a[0])*bend, b[1])
    pts = []
    for i in range(n+1):
        t = i/n; u = 1-t
        pts.append((u**3*a[0] + 3*u*u*t*c1[0] + 3*u*t*t*c2[0] + t**3*b[0],
                    u**3*a[1] + 3*u*u*t*c1[1] + 3*u*t*t*c2[1] + t**3*b[1]))
    return pts

# --- geometrie (in 1x-coördinaten) ---
ROOT_X, TR_X0, TR_X1, CO_X0, CO_X1, BR_X = 640, 568, 452, 352, 232, 70
YR = {'C5': 120, 'C6': 182, 'C7': 254, 'C8': 326, 'T1': 392}
Y_TS, Y_TM, Y_TI = 165, 254, 350          # trunci
Y_CL, Y_CP, Y_CM = 176, 262, 348          # fasciculi

S = {}   # structuur -> lijst polylijnen (dikte, punten)
def add(key, w, pts): S.setdefault(key, []).append((w, pts))

# wortels (geen item, wel getekend)
add('wortel', 12, curve((ROOT_X, YR['C5']), (TR_X0, Y_TS)))
add('wortel', 12, curve((ROOT_X, YR['C6']), (TR_X0, Y_TS)))
add('wortel', 12, [(ROOT_X, YR['C7']), (TR_X0, Y_TM)])
add('wortel', 12, curve((ROOT_X, YR['C8']), (TR_X0, Y_TI)))
add('wortel', 12, curve((ROOT_X, YR['T1']), (TR_X0, Y_TI)))
# trunci
add(1, 15, [(TR_X0, Y_TS), (TR_X1, Y_TS)])
add(2, 15, [(TR_X0, Y_TM), (TR_X1, Y_TM)])
add(3, 15, [(TR_X0, Y_TI), (TR_X1, Y_TI)])
# divisies (anterior naar lat/med, posterior naar fasc. posterior) - geen item
for a, b in [((TR_X1, Y_TS), (CO_X0, Y_CL)), ((TR_X1, Y_TM), (CO_X0, Y_CL)), ((TR_X1, Y_TI), (CO_X0, Y_CM)),
             ((TR_X1, Y_TS), (CO_X0, Y_CP)), ((TR_X1, Y_TM), (CO_X0, Y_CP)), ((TR_X1, Y_TI), (CO_X0, Y_CP))]:
    add('divisie', 10, curve(a, b))
# fasciculi
add(4, 15, [(CO_X0, Y_CL), (CO_X1, Y_CL)])
add(5, 15, [(CO_X0, Y_CP), (CO_X1, Y_CP)])
add(6, 15, [(CO_X0, Y_CM), (CO_X1, Y_CM)])
# eindtakken
add(7, 11, curve((CO_X1, Y_CL), (BR_X, 96)))                       # musculocutaneus
add(8, 11, curve((CO_X1 + 10, Y_CP), (BR_X, 196), 0.35))           # axillaris (onder de rest)
add(9, 11, curve((CO_X1, Y_CP), (BR_X, 268)))                      # radialis
MJ = (150, 330)                                                    # samenkomst medianusvork
add(10, 11, curve((CO_X1, Y_CL), MJ, 0.3))
add(10, 11, curve((CO_X1, Y_CM), MJ, 0.3))
add(10, 11, [MJ, (BR_X, 340)])                                     # medianus
add(11, 11, curve((CO_X1, Y_CM), (BR_X, 440)))                     # ulnaris

ORDER = ['divisie', 8, 'wortel', 1, 2, 3, 5, 9, 4, 6, 7, 10, 11]   # onder -> boven

# nummer (cirkel) -> aanwijspunt op de structuur
LABELS = {1: ((510, 100), (500, Y_TS)), 2: ((510, 212), (500, Y_TM)), 3: ((510, 410), (500, Y_TI)),
          4: ((292, 120), (292, Y_CL)), 5: ((292, 214), (300, Y_CP)), 6: ((292, 404), (292, Y_CM)),
          7: ((40, 70), (90, 99)), 8: ((40, 172), (90, 197)), 9: ((40, 244), (90, 268)),
          10: ((40, 316), (90, 340)), 11: ((40, 470), (90, 436))}


def stroke(d, pts, w, fill, edge):
    p = [(x*SC, y*SC) for x, y in pts]
    for col, ww in ((edge, w+4), (fill, w)):        # lijn + cirkel op elk punt: geen naden in de bochten
        d.line(p, fill=col, width=int(ww*SC))
        r = ww*SC/2
        for q in p: d.ellipse((q[0]-r, q[1]-r, q[0]+r, q[1]+r), fill=col)


def font(sz):
    for f in ['/System/Library/Fonts/Helvetica.ttc', '/System/Library/Fonts/SFNS.ttf']:
        try: return ImageFont.truetype(f, sz*SC)
        except Exception: pass
    return ImageFont.load_default()

# basis
im = Image.new('RGB', (W*SC, H*SC), 'white'); d = ImageDraw.Draw(im)
# wervels
for k, y in YR.items():
    d.rounded_rectangle(((ROOT_X+18)*SC, (y-26)*SC, (ROOT_X+70)*SC, (y+22)*SC), radius=10*SC, fill=(222, 222, 222), outline=(170, 170, 170), width=2*SC)
for key in ORDER:
    for w, pts in S[key]: stroke(d, pts, w, FILL, EDGE)
for k, y in YR.items():
    d.text(((ROOT_X+44)*SC, y*SC), k, fill=(70, 70, 70), font=font(17), anchor='mm')
# kolomkoppen (Engels ezelsbruggetje mag: geeft geen antwoorden weg)
f = font(13)
for x, t in [(BR_X+20, 'eindtakken'), ((CO_X0+CO_X1)/2, 'fasciculi'), ((TR_X1+CO_X0)/2, 'divisies'), ((TR_X0+TR_X1)/2, 'trunci'), (ROOT_X+44, 'wortels')]:
    d.text((x*SC, 28*SC), t, fill=(120, 120, 120), font=f, anchor='mm')
for x in [CO_X1-12, CO_X0+8, TR_X1+8, TR_X0+10]:
    for y in range(50, H-20, 10): d.line((x*SC, y*SC, x*SC, (y+4)*SC), fill=(200, 200, 200), width=SC)
fn = font(15)
for no, (c, t) in LABELS.items():
    d.line((c[0]*SC, c[1]*SC, t[0]*SC, t[1]*SC), fill=(40, 40, 40), width=int(1.5*SC))
    r = 13*SC; d.ellipse((c[0]*SC-r, c[1]*SC-r, c[0]*SC+r, c[1]*SC+r), fill='white', outline=(40, 40, 40), width=2*SC)
    d.text((c[0]*SC, c[1]*SC), str(no), fill=(20, 20, 20), font=fn, anchor='mm')
im.resize((W, H), Image.LANCZOS).save(f'{OUT}/basis.png')

# lagen
for no in range(1, 12):
    L = Image.new('RGBA', (W*SC, H*SC), (0, 0, 0, 0)); d = ImageDraw.Draw(L)
    for w, pts in S[no]: stroke(d, pts, w, HL_FILL + (255,), HL_EDGE + (255,))
    L.resize((W, H), Image.LANCZOS).save(f'{OUT}/s{no}.png')
print('klaar', OUT)
