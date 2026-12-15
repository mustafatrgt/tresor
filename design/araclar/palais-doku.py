"""Votre Palais textures for the panel mockup (see design/README.md, "Votre Palais").

Usage: python3 palais-doku.py <dir with dis-rgb.png, ic-rgb.png and yan-rgb.png> <output dir>
  dis-rgb.png: TRESOR-04-VOTRE-PALAIS-KADEMELI-CMYK-BASKI.pdf at 180 dpi, ic-rgb.png: the cake box PDF
  (design layer only, -z 1) at 216 dpi, yan-rgb.png: VOTRE-PALAIS-YAN-DUVAR-KADEMELI-SUTUN-TABANLARI-R2.pdf (design
  layer only, -z 1) at 180 dpi; all drawn as CMYK with `-O 0` (the gold foil spot colour is set to
  overprint: simulated, it darkens into the bordo instead of showing gold) and turned into sRGB through FOGRA39.
"""
import sys
from PIL import Image, ImageDraw
Image.MAX_IMAGE_PIXELS = None
src = sys.argv[1]; out = sys.argv[2]
dis = Image.open(f'{src}/dis-rgb.png').convert('RGB'); DS = 180/72   # px per pt
ic = Image.open(f'{src}/ic-rgb.png').convert('RGB'); IS = 216/72
yan = Image.open(f'{src}/yan-rgb.png').convert('RGB')

B = [0, 235.28, 463.47, 693.08, 921.26, 1156.54]; W = B[5]; H = 232.44; D = 243.2; F = 240.9
def stepped(inset=0.0):
    i = inset
    return [(0+i, 0+i), (W-i, 0+i), (W-i, H-i), (B[4]-i, H-i), (B[4]-i, 2*H-i), (B[3]-i, 2*H-i), (B[3]-i, 3*H-i),
            (B[2]+i, 3*H-i), (B[2]+i, 2*H-i), (B[1]+i, 2*H-i), (B[1]+i, H-i), (0+i, H-i)]

def piece(x0, ytop):
    """A facade as printed (upright), from the outside sheet: x0 its left edge, ytop its top edge (device pt, y down)."""
    box = (round(x0*DS), round(ytop*DS), round((x0+W)*DS), round((ytop+3*H)*DS))
    return dis.crop(box)

def bordo_of(img):
    # The ground colour: a plain patch in the tower of the message facade, under its cover.
    patch = img.crop((round(560*DS), round(40*DS), round(600*DS), round(120*DS))).resize((1, 1), Image.BOX)
    return patch.getpixel((0, 0))

deco = piece(268.24, 267.28)   # decorated (front) facade
msg = piece(275.22, 1157.28)                # message (back) facade, under the cover
cover = piece(1550.0, 1157.28)              # the cover glued over it
msg_ground = bordo_of(msg)
ground = deco.crop((round(30*DS), round(560*DS), round(60*DS), round(600*DS))).resize((1,1), Image.BOX).getpixel((0,0))
print('ground', ground, 'message ground', msg_ground)

def masked(img, inset_pt, scale, ground):
    """The facade with a band along its outline (where the red cut line was drawn) painted in the ground colour;
    transparent outside the outline, so it pastes onto the net without covering the side walls around it."""
    w, h = img.size
    outline = lambda inset: [(u*scale, (3*H - v)*scale) for u, v in stepped(inset)]
    inner = Image.new('L', (w, h), 0); ImageDraw.Draw(inner).polygon(outline(inset_pt), fill=255)
    outer = Image.new('L', (w, h), 0); ImageDraw.Draw(outer).polygon(outline(0), fill=255)
    base = Image.new('RGB', (w, h), ground)
    base.paste(img, (0, 0), inner)
    base.putalpha(outer)
    return base

INSET = 3.6
# The net: u from -F to W+F, v from -3H to D+3H, at 2.5 px/pt, image top = highest v.
NS = 2.5
NW, NH = W + 2*F, D + 6*H
net = Image.new('RGB', (round(NW*NS), round(NH*NS)), ground)
def paste(img, u0, vtop):
    img = img.resize((round(W*NS), round(3*H*NS)), Image.LANCZOS)
    net.paste(img, (round((u0 + F)*NS), round((D + 3*H - vtop)*NS)), img)
paste(masked(msg, 9.5, DS, msg_ground), 0, D + 3*H)                      # back: upright above the floor
paste(masked(deco, INSET, DS, ground).rotate(180), 0, 0)               # front: turned round, below the floor
# The side walls, one panel per tier on each side of the front facade: each gets the side wall design (its panel
# between the two creases, 240.9 x 229.6 pt, the size of a tier's side wall), turned round with the facade.
# Its columns run the panel's whole height (1.6 to 228.4 pt from its top), the facade's do not: on the bottom tier
# they stand 12 to 225.2 pt from the tier's top, above it from 12 pt down to the tier below (230.4 and 232 pt on the
# second and third). So that the side and front columns meet at each corner at the same height, the design is
# stretched upright, tier by tier, to put its columns where the facade's are; the band left above is its ground.
SIDE_COLUMN = (1.6, 228.4)
FRONT_COLUMNS = [(12.0, 225.2), (12.0, 230.4), (12.0, 232.0)]
panel = yan.crop((round(27.5*DS), round(84.2*DS), round(268.44*DS), round(313.81*DS)))
side_ground = panel.crop((round(120*DS), round(205*DS), round(140*DS), round(215*DS))).resize((1, 1), Image.BOX).getpixel((0, 0))
for i, (left, right) in enumerate([(0, W), (B[1], B[4]), (B[2], B[3])]):
    (a0, a1), (b0, b1) = SIDE_COLUMN, FRONT_COLUMNS[i]
    k = (b1 - b0) / (a1 - a0)                              # stretch, and where the panel's top lands
    tall = panel.resize((round(F*NS), round(panel.height / DS * k * NS)), Image.LANCZOS)
    side = Image.new('RGB', (round(F*NS), round(H*NS)), side_ground)
    side.paste(tall, (0, round((b0 - a0*k)*NS)))
    side = side.rotate(180)
    top = round((D + 3*H + i*H)*NS)
    net.paste(side, (round(left*NS), top))                   # left: u from left - F to left
    net.paste(side, (round((right + F)*NS), top))            # right: u from right to right + F
net.save(f'{out}/palais-dis.jpg', quality=90, subsampling=0)
print('net', net.size)

cv = masked(cover, INSET, DS, msg_ground).convert('RGB')
cv.save(f'{out}/palais-kapak.jpg', quality=90, subsampling=0)
print('cover', cv.size)

# The cake box: the base and its four walls, from the inside print (y up in pt on a 1260 x 1278 sheet).
X0, X1, Y0, Y1 = 294.0, 966.0, 294.0, 983.5
box = (round(X0*IS), round((1278 - Y1)*IS), round(X1*IS), round((1278 - Y0)*IS))
ic.crop(box).save(f'{out}/palais-kutu.jpg', quality=90, subsampling=0)
print('box', ic.crop(box).size)
