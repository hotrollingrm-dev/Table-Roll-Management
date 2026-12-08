"""Put the editable drawings into check sheet KRWS-HR-RM13-102 Form 1.
Usage: python3 -I put_strip_in_xlsx.py in.xlsx out.xlsx TableRoll-Strip.shapes.xml [Roll-clean.png]

1st picture (header at B5)  -> the roll strip as native Excel shapes (from make_strip.js)
2nd picture (roll DS/WS)    -> Roll-clean.png + "WS" / "DS" as Calibri text boxes, grouped
Everything else in the workbook is copied unchanged."""
import re, sys, zipfile

src, dst, shapes_path = sys.argv[1:4]
roll_png = sys.argv[4] if len(sys.argv) > 4 else None
FONT = 'Calibri'
NS_R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'

z = zipfile.ZipFile(src)
sheet = z.read('xl/worksheets/sheet1.xml').decode('utf-8')
drawing = z.read('xl/drawings/drawing1.xml').decode('utf-8')
rels = z.read('xl/drawings/_rels/drawing1.xml.rels').decode('utf-8')

# ---- cell geometry, to give groups the absolute offset Excel stores with them (EMU) ----
fmt = re.search(r'<sheetFormatPr[^>]*>', sheet).group(0)
def attr(tag, name, default):
    m = re.search(r'\b' + name + r'="([\d.]+)"', tag); return float(m.group(1)) if m else default
def_w = attr(fmt, 'defaultColWidth', attr(fmt, 'baseColWidth', 8) + 0.71)
def_h = attr(fmt, 'defaultRowHeight', 15)
cols = {}
for c in re.finditer(r'<col [^>]*>', sheet):
    t = c.group(0)
    for i in range(int(attr(t, 'min', 0)), int(attr(t, 'max', 0)) + 1): cols[i] = attr(t, 'width', def_w)
rows = {int(m.group(1)): float(m.group(2)) for m in re.finditer(r'<row [^>]*\br="(\d+)"[^>]*\bht="([\d.]+)"', sheet)}
px = lambda w: int(((256 * w + int(128 / 7)) / 256) * 7)          # Calibri 11: 7 px per character
def origin(anchor):
    g = lambda k: int(re.search(rf'<{k}>(-?\d+)</{k}>', anchor).group(1))
    x = sum(px(cols.get(i, def_w)) for i in range(1, g('col') + 1)) * 9525 + g('colOff')
    y = round(sum(rows.get(i, def_h) for i in range(1, g('row') + 1)) * 12700) + g('rowOff')
    return x, y

anchors = re.findall(r'<oneCellAnchor>.*?</oneCellAnchor>', drawing, re.S)

# ---- 1) header strip ----
first = anchors[0]
ox, oy = origin(first)
group = open(shapes_path, encoding='utf-8').read().replace('@OFFX@', str(ox)).replace('@OFFY@', str(oy))
drawing = drawing.replace(first, re.sub(r'<pic>.*</pic>', lambda m: group, first, flags=re.S), 1)

# ---- 2) roll picture with WS / DS as text ----
new_media = {}
if roll_png:
    from PIL import Image
    second = anchors[1]
    rid = re.search(r'r:embed="(rId\d+)"', second).group(1)
    target = re.search(rf'Target="([^"]+)" Id="{rid}"|Id="{rid}"[^>]*Target="([^"]+)"', rels)
    media = (target.group(1) or target.group(2)).lstrip('/')
    cx, cy = (int(v) for v in re.search(r'<ext cx="(\d+)" cy="(\d+)"', second).groups())
    iw, ih = Image.open(roll_png).size
    s = cx / iw                                      # EMU per image pixel
    ph = round(ih * s); shift = (cy - ph) // 2       # keep the old box, centre the (shorter) picture in it
    gx, gy = origin(second)
    def tb(i, name, text, rgb, ccx, ccy):
        w, h = round(140 * s), round(96 * s)
        return (f'<xdr:sp macro="" textlink=""><xdr:nvSpPr><xdr:cNvPr id="{i}" name="{name}"/><xdr:cNvSpPr txBox="1"/></xdr:nvSpPr>'
                f'<xdr:spPr><a:xfrm><a:off x="{ccx - w // 2}" y="{ccy - h // 2}"/><a:ext cx="{w}" cy="{h}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:noFill/><a:ln><a:noFill/></a:ln></xdr:spPr>'
                f'<xdr:txBody><a:bodyPr wrap="none" lIns="0" tIns="0" rIns="0" bIns="0" anchor="ctr"><a:noAutofit/></a:bodyPr><a:lstStyle/>'
                f'<a:p><a:pPr algn="ctr"/><a:r><a:rPr lang="en-US" sz="{round(72 * s / 12700 * 100)}" b="1"><a:solidFill><a:srgbClr val="{rgb}"/></a:solidFill>'
                f'<a:latin typeface="{FONT}"/><a:ea typeface="{FONT}"/><a:cs typeface="{FONT}"/></a:rPr><a:t>{text}</a:t></a:r></a:p></xdr:txBody></xdr:sp>')
    LABEL_Y = 243                                    # same numbers as make_roll_ws_ds.py
    body = (f'<xdr:grpSp><xdr:nvGrpSpPr><xdr:cNvPr id="900" name="Roll WS DS"/><xdr:cNvGrpSpPr/></xdr:nvGrpSpPr>'
            f'<xdr:grpSpPr><a:xfrm><a:off x="{gx}" y="{gy}"/><a:ext cx="{cx}" cy="{cy}"/><a:chOff x="0" y="0"/><a:chExt cx="{cx}" cy="{cy}"/></a:xfrm></xdr:grpSpPr>'
            f'<xdr:pic><xdr:nvPicPr><xdr:cNvPr id="901" name="Roll picture"/><xdr:cNvPicPr><a:picLocks noChangeAspect="1"/></xdr:cNvPicPr></xdr:nvPicPr>'
            f'<xdr:blipFill><a:blip xmlns:r="{NS_R}" r:embed="{rid}"/><a:stretch><a:fillRect/></a:stretch></xdr:blipFill>'
            f'<xdr:spPr><a:xfrm><a:off x="0" y="{shift}"/><a:ext cx="{cx}" cy="{ph}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></xdr:spPr></xdr:pic>'
            + tb(902, 'Label WS', 'WS', 'C55A11', round(340 * s), shift + round(LABEL_Y * s))
            + tb(903, 'Label DS', 'DS', '2F5496', round(1064 * s), shift + round(LABEL_Y * s))
            + '</xdr:grpSp>')
    drawing = drawing.replace(second, re.sub(r'<pic>.*</pic>', lambda m: body, second, flags=re.S), 1)
    new_media[media] = open(roll_png, 'rb').read()

# prefixes used above
head = drawing.index('<wsDr') if '<wsDr' in drawing else drawing.index('<xdr:wsDr')
end = drawing.index('>', head); tag = drawing[head:end]
for p, ns in (('xdr', 'http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing'), ('a', 'http://schemas.openxmlformats.org/drawingml/2006/main')):
    if f'xmlns:{p}=' not in tag: tag += f' xmlns:{p}="{ns}"'
drawing = drawing[:head] + tag + drawing[end:]

with zipfile.ZipFile(dst, 'w', zipfile.ZIP_DEFLATED) as out:
    for info in z.infolist():
        if info.filename == 'xl/drawings/drawing1.xml': data = drawing.encode('utf-8')
        else: data = new_media.get(info.filename) or z.read(info.filename)
        out.writestr(info, data)
print('strip at', ox, oy, '| roll picture', 'replaced' if roll_png else 'kept')
