"""A3 landscape check-sheet layout of all 239 table rolls (top view, flow left -> right, wrapped into rows).
Units are millimetres (viewBox 0 0 420 297)."""
import json, subprocess, sys
out_svg = sys.argv[1]
data = json.loads(subprocess.check_output(['node', '-e', '''
global.window={};require('/home/user/table-roll-management/js/layout-data.js');const L=window.TRM_LAYOUT;
console.log(JSON.stringify({zones:L.ZONES.map(z=>({id:z.id,name:z.name,th:z.th,count:z.count,dEnd:Math.round(z.dEnd*1000),dMid:Math.round(z.dMid*1000),len:Math.round(z.len*1000)})),
rolls:L.ROLLS.map(r=>({id:r.id,z:r.z.id}))}));''']).decode())
Z = {z['id']: z for z in data['zones']}
byz = {k: [r for r in data['rolls'] if r['z'] == k] for k in Z}
for k, lst in byz.items():
    for i, r in enumerate(lst):
        r['code'] = r['id'] if k == 'D' else f"{k}{i+1}"
        r['no'] = r['id'].replace('#', '').replace('D-', '')
COL = {'A': '#3B6FD8', 'B': '#14957C', 'C': '#7A5BD0', 'D': '#D2691E', 'E': '#1C93C4', 'F': '#B04A7A'}
INK, INK2, INK3, RULE = '#141C27', '#4A5668', '#8A95A5', '#C9D1DC'
FONT = "'Noto Sans Thai Looped','Noto Sans Thai','Leelawadee UI','Tahoma',sans-serif"
MONO = "'JetBrains Mono','Consolas','Courier New',monospace"
P = 7.6            # roll pitch (mm)
X0 = 12            # left edge of rows
s = []
def t(x, y, txt, size, fill=INK, anchor='start', weight=400, fam=FONT, extra=''):
    s.append(f'<text x="{x:.2f}" y="{y:.2f}" font-family="{fam}" font-size="{size}" font-weight="{weight}" fill="{fill}" text-anchor="{anchor}" {extra}>{txt}</text>')
def rect(x, y, w, h, fill, stroke='none', sw=0.3, rx=0, extra=''):
    s.append(f'<rect x="{x:.2f}" y="{y:.2f}" width="{w:.2f}" height="{h:.2f}" rx="{rx}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}" {extra}/>')

# ---------------- title block ----------------
rect(0, 0, 420, 297, '#FFFFFF')
t(12, 15, 'Table Roll Layout · Roughing Mill Line', 7.2, weight=700)
t(12, 21.5, 'ผังตำแหน่ง Table Roll โซน A–F · รวม 239 ลูก · มุมมองด้านบน ทิศทาง slab จากซ้ายไปขวา แล้วต่อแถวถัดไป', 3.6, INK2)
doc = [('บริษัท', 'UACJ (Thailand) · Hot Rolling Mill'), ('อ้างอิง', 'แบบ GA โซน A–F'), ('ใช้กับ', 'Check sheet ตรวจรอยแตกผิว KRWS-HR-RM13-102')]
for i, (k, v) in enumerate(doc):
    t(296, 11 + i * 5, k, 2.7, INK3); t(312, 11 + i * 5, v, 2.9, INK, weight=600)
s.append(f'<line x1="12" y1="26" x2="408" y2="26" stroke="{INK}" stroke-width="0.6"/>')

# ---------------- rows ----------------
def roll(x, ytop, h, r, color):
    w = 3.4
    cx = x + P / 2
    rect(cx - w / 2, ytop, w, h, '#E9EDF2', INK2, 0.28, 1.2)           # roll body
    rect(cx - w / 2 - 0.35, ytop - 1.4, w + 0.7, 1.6, '#AEB7C2', INK2, 0.2, 0.3)   # chock DS
    rect(cx - w / 2 - 0.35, ytop + h - 0.2, w + 0.7, 1.6, '#AEB7C2', INK2, 0.2, 0.3)  # chock WS
    no = r['no']
    size = 2.75 if len(no) <= 3 else 2.2
    t(cx, ytop + h + 5.0, no, size, INK, 'middle', 700, MONO)
    if r['z'] != 'D':
        t(cx, ytop + h + 8.1, r['code'], 1.9, color, 'middle', 600, MONO)

def zone_band(x, y, w, zid, label):
    c = COL[zid]
    rect(x, y, w, 6.2, c + '1F', 'none', 0, 1.2)
    rect(x, y, 6.2, 6.2, c, 'none', 0, 1.2)
    t(x + 3.1, y + 4.45, zid, 3.6, '#FFFFFF', 'middle', 700)
    t(x + 8, y + 4.35, label, 2.75, INK, weight=600)

def equipment(x, y, w, h, name):
    rect(x, y, w, h, '#F3F5F8', INK3, 0.3, 1.2, 'stroke-dasharray="1.2 0.8"')
    t(x + w / 2, y + h / 2 + 1, name, 2.5, INK2, 'middle', 600, extra=f'transform="rotate(-90 {x + w/2:.2f} {y + h/2 + 1:.2f})"' if w < 14 else '')

rows_y = [32, 75, 118, 161, 204]
ROLL_H = 19
def row_marks(y, n, cont_from=None, cont_to=None):
    t(X0 - 1, y + 10 + 3.6, 'DS', 2.1, INK3, 'end', 600)
    t(X0 - 1, y + 10 + ROLL_H - 1, 'WS', 2.1, INK3, 'end', 600)
    t(4, y + 22, str(n), 5, INK3, 'middle', 700)

def simple_row(y, rlist, zid, label, n, cont_to, extra_end=None):
    zone_band(X0, y, len(rlist) * P, zid, label)
    x = X0
    for r in rlist:
        roll(x, y + 10, ROLL_H, r, COL[zid]); x += P
    if extra_end:
        extra_end(x + 3, y + 8)
    row_marks(y, n, cont_to=cont_to)
    # flow arrow
    s.append(f'<path d="M{X0},{y+39.8} h{len(rlist)*P - 2}" stroke="{INK3}" stroke-width="0.35" marker-end="url(#arr)"/>')

A = byz['A']; zA = Z['A']
simple_row(rows_y[0], A[:48], 'A', f"Mill Approach Table · No. 1–48 (จาก 95) · Ø{zA['dEnd']}/{zA['dMid']}×{zA['len']}", 1, 2)
simple_row(rows_y[1], A[48:], 'A', f"Mill Approach Table · No. 49–95 · Ø{zA['dEnd']}/{zA['dMid']}×{zA['len']}", 2, 3)
zB = Z['B']
simple_row(rows_y[2], byz['B'], 'B', f"Slab Receiving Table · No. 96–146 · 51 ลูก · Ø{zB['dEnd']}/{zB['dMid']}×{zB['len']}", 3, 4)

# row 4: Edger + C + Mill(D) + E
y = rows_y[3]; x = X0
equipment(x, y + 8, 9, ROLL_H + 4, 'EDGER'); x += 9 + 2.5
zC, zD, zE = Z['C'], Z['D'], Z['E']
zone_band(x, y, len(byz['C']) * P, 'C', f"R-Mill Entry · No. 147–163 · Ø{zC['dEnd']}/{zC['dMid']}")
for r in byz['C']:
    roll(x, y + 10, ROLL_H, r, COL['C']); x += P
x += 2.5
D = byz['D']           # D-EN4..D-EN1, D-DL1..D-DL4 in flow order
dw = 8 * P + 13
zone_band(x, y, dw, 'D', 'Mill Feed (ในแท่น Mill) · EN ขาเข้า / DL ขาออก')
for r in D[:4]:
    roll(x, y + 10, ROLL_H, r, COL['D']); x += P
rect(x + 0.5, y + 8, 12, ROLL_H + 4, '#E4EBF7', '#3D6DB6', 0.4, 1.2)
t(x + 6.5, y + 8 + (ROLL_H + 4) / 2 + 1, 'R-MILL', 2.5, '#3D6DB6', 'middle', 700, extra=f'transform="rotate(-90 {x+6.5:.2f} {y + 8 + (ROLL_H+4)/2 + 1:.2f})"')
x += 13
for r in D[4:]:
    roll(x, y + 10, ROLL_H, r, COL['D']); x += P
x += 2.5
zone_band(x, y, len(byz['E']) * P, 'E', f"R-Mill Delivery · No. 172–189 · Ø{zE['dEnd']}/{zE['dMid']}")
for r in byz['E']:
    roll(x, y + 10, ROLL_H, r, COL['E']); x += P
row_marks(y, 4, cont_to=5)
s.append(f'<path d="M{X0},{y+39.8} h{x - X0 - 2}" stroke="{INK3}" stroke-width="0.35" marker-end="url(#arr)"/>')

# row 5: F + Shear
zF = Z['F']
def shear(xx, yy):
    equipment(xx, yy, 9, ROLL_H + 4, '150 SH')
simple_row(rows_y[4], byz['F'], 'F', f"150mm Shear Entry Table · No. 190–239 · 50 ลูก · Ø{zF['dEnd']}/{zF['dMid']}×{zF['len']}", 5, None, shear)

# ---------------- summary table + legend ----------------
ty = 247
s.append(f'<line x1="12" y1="{ty-4}" x2="408" y2="{ty-4}" stroke="{RULE}" stroke-width="0.4"/>')
cols = [(12, 'โซน'), (24, 'ชื่อโซน'), (88, 'จำนวน'), (104, 'No.'), (140, 'รหัสในแผน'), (176, 'ขนาด Ø ปลาย/กลาง × ยาว (mm)')]
for cx, h in cols: t(cx, ty, h, 2.5, INK2, weight=600)
rngs = {'A': ('1–95', 'A1–A95'), 'B': ('96–146', 'B1–B51'), 'C': ('147–163', 'C1–C17'), 'D': ('EN1–4, DL1–4', 'D-EN / D-DL'), 'E': ('172–189', 'E1–E18'), 'F': ('190–239', 'F1–F50')}
for i, zid in enumerate('ABCDEF'):
    yy = ty + 5 + i * 4.6; z = Z[zid]
    rect(12, yy - 3.1, 4.2, 4.2, COL[zid], rx=0.8); t(14.1, yy, zid, 2.6, '#FFFFFF', 'middle', 700)
    t(24, yy, z['name'], 2.6); t(98, yy, str(z['count']), 2.6, INK, 'end', 700, MONO)
    t(104, yy, rngs[zid][0], 2.5, INK, fam=MONO); t(140, yy, rngs[zid][1], 2.5, INK, fam=MONO)
    t(176, yy, f"{z['dEnd']} / {z['dMid']} × {z['len']}", 2.5, INK, fam=MONO)
yy = ty + 5 + 6 * 4.6
s.append(f'<line x1="12" y1="{yy-3.4}" x2="230" y2="{yy-3.4}" stroke="{RULE}" stroke-width="0.3"/>')
t(24, yy, 'รวมทั้งไลน์', 2.6, weight=700); t(98, yy, '239', 2.6, INK, 'end', 700, MONO)

# legend / notes
lx = 250
t(lx, ty, 'วิธีอ่าน', 2.5, INK2, weight=600)
roll(lx - 2, ty + 3, 9, {'no': '152', 'code': 'C6', 'z': 'C'}, COL['C'])
t(lx + 8, ty + 6.5, 'ตัวเลขใหญ่ = No. ลูก (เลขที่ใช้ในแอป)', 2.4)
t(lx + 8, ty + 10.5, 'ตัวเลขเล็กสี = รหัสในแผนเปลี่ยน (โซน + ลำดับในโซน)', 2.4)
t(lx + 8, ty + 14.5, 'DS = Drive side · WS = Work side (ฝั่งมอเตอร์)', 2.4)
t(lx + 8, ty + 18.5, 'ลูกศร = ทิศทาง slab · เลขเทาซ้ายสุด = ลำดับแถว อ่านแถว 1 → 5', 2.4)
t(lx, ty + 25.5, 'หมายเหตุ', 2.5, INK2, weight=600)
t(lx, ty + 29.5, 'ระยะห่างในรูปเท่ากันทุกลูก ไม่ใช่มาตราส่วนจริง ลำดับลูกตามแบบ GA', 2.3, INK2)
t(lx, ty + 33.3, 'โซน F: แบบ GA มี 50 ตำแหน่ง แต่ตารางสเปกระบุ 40 ลูก ควรตรวจนับหน้างาน', 2.3, INK2)
t(lx, ty + 37.1, 'โซน D: ชื่อ EN/DL ตั้งขึ้นเพื่อระบุตำแหน่ง แบบไม่มีเลขลูก', 2.3, INK2)

svg = f'''<svg xmlns="http://www.w3.org/2000/svg" width="420mm" height="297mm" viewBox="0 0 420 297">
<title>Table Roll Layout · Roughing Mill Line (A3)</title>
<defs><marker id="arr" viewBox="0 0 6 6" refX="5" refY="3" markerWidth="4" markerHeight="4" orient="auto"><path d="M0,0 L6,3 L0,6 z" fill="{INK3}"/></marker></defs>
{chr(10).join(s)}
</svg>'''
open(out_svg, 'w').write(svg)
print('ok', len(svg))
