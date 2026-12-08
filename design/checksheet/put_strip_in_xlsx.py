"""Swap the header picture of check sheet KRWS-HR-RM13-102 Form 1 for the strip as native Excel shapes.
Usage: python3 put_strip_in_xlsx.py in.xlsx out.xlsx TableRoll-Strip.shapes.xml
The first picture on the sheet (anchored at B5) is replaced; everything else in the workbook is copied unchanged."""
import re, sys, zipfile

src, dst, shapes_path = sys.argv[1:4]
shapes = open(shapes_path, encoding='utf-8').read()
z = zipfile.ZipFile(src)
sheet = z.read('xl/worksheets/sheet1.xml').decode('utf-8')
drawing = z.read('xl/drawings/drawing1.xml').decode('utf-8')

# absolute position of the anchor cell, which Excel also stores on the group (EMU)
fmt = re.search(r'<sheetFormatPr[^>]*>', sheet).group(0)
def attr(tag, name, default):
    m = re.search(name + r'="([\d.]+)"', tag); return float(m.group(1)) if m else default
def_w = attr(fmt, 'defaultColWidth', attr(fmt, 'baseColWidth', 8) + 0.71)
def_h = attr(fmt, 'defaultRowHeight', 15)
cols = {}
for c in re.finditer(r'<col [^>]*>', sheet):
    lo, hi, w = int(attr(c.group(0), 'min', 0)), int(attr(c.group(0), 'max', 0)), attr(c.group(0), 'width', def_w)
    for i in range(lo, hi + 1): cols[i] = w
rows = {int(m.group(1)): float(m.group(2)) for m in re.finditer(r'<row [^>]*r="(\d+)"[^>]*ht="([\d.]+)"', sheet)}
px = lambda w: int(((256 * w + int(128 / 7)) / 256) * 7)          # Calibri 11: 7 px per character
first = re.search(r'<oneCellAnchor>.*?</oneCellAnchor>', drawing, re.S).group(0)
col = int(re.search(r'<col>(\d+)</col>', first).group(1)); row = int(re.search(r'<row>(\d+)</row>', first).group(1))
offx = sum(px(cols.get(i, def_w)) for i in range(1, col + 1)) * 9525
offy = round(sum(rows.get(i, def_h) for i in range(1, row + 1)) * 12700)

group = shapes.replace('@OFFX@', str(offx)).replace('@OFFY@', str(offy))
new_first = re.sub(r'<pic>.*</pic>', lambda m: group, first, flags=re.S)
drawing = drawing.replace(first, new_first, 1)
root = re.match(r'<\?xml[^>]*\?>\s*', drawing)
head = drawing.index('<wsDr') if '<wsDr' in drawing else drawing.index('<xdr:wsDr')
end = drawing.index('>', head)
tag = drawing[head:end]
for p, ns in (('xdr', 'http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing'), ('a', 'http://schemas.openxmlformats.org/drawingml/2006/main')):
    if f'xmlns:{p}=' not in tag: tag += f' xmlns:{p}="{ns}"'
drawing = drawing[:head] + tag + drawing[end:]

with zipfile.ZipFile(dst, 'w', zipfile.ZIP_DEFLATED) as out:
    for info in z.infolist():
        data = drawing.encode('utf-8') if info.filename == 'xl/drawings/drawing1.xml' else z.read(info.filename)
        out.writestr(info, data)
print('anchor', col, row, 'offset EMU', offx, offy)
