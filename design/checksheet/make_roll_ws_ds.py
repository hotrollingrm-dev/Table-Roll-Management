"""Roll edge picture for check sheet KRWS-HR-RM13-102 Form 1: WS frame on the left, DS frame on the right.
Built from the sheet's original roll picture (DS left / motor / Thai captions):
mirror the roll, drop the motor and captions, clean the stray line at the shaft end.
Usage: python3 -I make_roll_ws_ds.py original.png out_dir
Writes Roll-clean.png (no letters; the sheet adds WS/DS as Calibri text boxes) and Roll-WS-DS.png (letters baked in)."""
import sys
from PIL import Image, ImageDraw, ImageFont

src, out_dir = sys.argv[1], sys.argv[2]
im = Image.open(src).convert('RGB'); px = im.load()
# erase the caption in the middle of the roll: blend each row between the pixels either side (streaks are horizontal)
x0, x1 = 700, 828
for y in range(146, 190):
    a, b = px[x0, y], px[x1, y]
    for x in range(x0 + 1, x1):
        t = (x - x0) / (x1 - x0); px[x, y] = tuple(round(a[i] * (1 - t) + b[i] * t) for i in range(3))
ImageDraw.Draw(im).line([(1246, 211), (1336, 182)], fill=(255, 255, 255), width=7)   # stray line at the shaft end
roll = im.crop((190, 95, 1345, 268)).transpose(Image.FLIP_LEFT_RIGHT).point(lambda v: 255 if v > 246 else v)

W, H, OY = 1400, 330, 24
out = Image.new('RGB', (W, H), 'white'); ox = (W - roll.width) // 2
out.paste(roll, (ox, OY)); px = out.load()
for x in range(136, 230):                      # faint remainder of that line, now on the left
    yc = 116 + 29 * (x - 136) / 94
    for y in range(int(yc - 6), int(yc + 7)):
        if min(px[x, y]) > 150: px[x, y] = (255, 255, 255)
out.save(f'{out_dir}/Roll-clean.png')

# label centres (px) - put_strip_in_xlsx.py uses the same numbers for the Excel text boxes
LABELS = [('WS', ox + 1345 - 1127, (197, 90, 17)), ('DS', ox + 1345 - 403, (47, 84, 150))]
LABEL_Y = OY + 173 + 46
f = ImageFont.truetype('/usr/share/fonts/truetype/crosextra/Carlito-Bold.ttf', 72)   # metric twin of Calibri Bold
d = ImageDraw.Draw(out)
for txt, x, col in LABELS:
    d.text((x, LABEL_Y), txt, font=f, fill=col, anchor='mm')
out.save(f'{out_dir}/Roll-WS-DS.png')
print('labels', LABELS, 'y', LABEL_Y)
