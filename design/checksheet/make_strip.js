/* One-row roll strip for the header of check sheet KRWS-HR-RM13-102 Form 1.
   Same box as the picture it replaces: 404.3 x 38.6 mm (Excel ext 14554200 x 1390650 EMU).
   Every roll is drawn as one bar in line order (top view, slab flows left -> right).
   Numbers follow the sheet's table: zone-local 1..n, zone D as EN/DL.

   The drawing is built once as a list of shapes, then written two ways:
     out.svg          picture (print / web)
     out.shapes.xml   native Excel shapes (one group) - put_strip_in_xlsx.py swaps it into the sheet,
                      so every bar, label and colour can be edited in Excel itself.
   Usage: node make_strip.js out.svg */
global.window = {};
require('../../js/layout-data.js');
const L = window.TRM_LAYOUT;
const fs = require('fs');

const W = 404.3, H = 38.6;
const CW = 386;   // the picture box overhangs the sheet's table by ~18 mm on the right; keep drawing inside the table edge
const FONT = "Calibri,Carlito,'Leelawadee UI','Noto Sans Thai',Tahoma,sans-serif";   // same font as the rest of the sheet
const XL_FONT = 'Calibri';   // one font for the whole sheet; Excel falls back for Thai glyphs exactly as it does in the cells
const INK = '#1B2430', INK2 = '#4B5563', INK3 = '#8B95A3', RULE = '#C7CED8';
// Zone colours follow the sheet's own colour code so the strip matches the table headers below it.
const ZC = {
  A: { band: '#D9D9D9', bar: '#6B7280', text: '#1B2430' },
  B: { band: '#FBD3B5', bar: '#D9620B', text: '#8A3A00' },
  C: { band: '#F7C6C6', bar: '#D23A3A', text: '#8E1E1E' },
  D: { band: '#FAD9C2', bar: '#C2571A', text: '#7A3410' },
  E: { band: '#F7C6CF', bar: '#C93A5A', text: '#8A1E38' },
  F: { band: '#FFE8A3', bar: '#B88A00', text: '#6B5000' }
};

const by = {};
L.ROLLS.forEach(r => (by[r.z.id] = by[r.z.id] || []).push(r));
['A', 'B', 'C', 'D', 'E', 'F'].forEach(k => by[k].sort((a, b) => a.x - b.x));

// ---- horizontal budget ----
const LABEL_W = 19, TAIL_W = 25, PAD = 1.2;
const ZGAP = 2.2, EDGER_GAP = 5.5, MILL_GAP = 9;
const D_P = 3.3;                                     // zone D gets room for EN/DL labels
const free = CW - LABEL_W - TAIL_W - PAD * 2 - ZGAP * 3 - EDGER_GAP - MILL_GAP - 8 * D_P;
const P = free / (239 - 8);                          // pitch for every other roll
const BAR = Math.min(0.78, P * 0.56);

// ---------------- shape list (mm) ----------------
const S = [];
let group = 'Strip';
const rect = (x, y, w, h, fill, o = {}) => S.push({ k: 'rect', x, y, w, h, fill, g: group, ...o });
const line = (x1, y1, x2, y2, stroke, sw, o = {}) => S.push({ k: 'line', x1, y1, x2, y2, stroke, sw, g: group, ...o });
const poly = (pts, fill, o = {}) => S.push({ k: 'poly', pts, fill, g: group, ...o });
const circle = (cx, cy, r, fill, o = {}) => S.push({ k: 'circle', cx, cy, r, fill, g: group, ...o });
// text: x,y = anchor point on the baseline; runs = [{t, w, fill, size, gap}] (gap = space before the run, mm)
const text = (x, y, runs, size, o = {}) => S.push({ k: 'text', x, y, size, a: o.a || 'start', rot: o.rot || 0, name: o.name, g: group,
  runs: (typeof runs === 'string' ? [{ t: runs }] : runs).map(r => ({ w: o.w || 400, fill: o.fill || INK, size, ...r })) });

// rows (mm)
const Y_TAG = 0.6, TAG_H = 4.2;
const Y_BAND = 5.6, BAND_H = 5.6;
const Y_ROLL = 12.4, ROLL_H = 13.2;
const Y_TICK = Y_ROLL + ROLL_H + 0.5;
const Y_NUM = Y_TICK + 5.6;
const Y_FLOW = 36.4;

// ---- left label column ----
group = 'Label';
const LX = (LABEL_W - 1.4) / 2;
rect(0.2, Y_BAND, LABEL_W - 1.6, Y_NUM + 1.2 - Y_BAND, '#E2EFD9', { rx: 0.8, name: 'Label box' });
text(LX, Y_BAND + 9.6, 'TABLE ROLL', 2.7, { a: 'middle', w: 700 });
text(LX, Y_BAND + 13.1, 'ZONE A–F', 2.7, { a: 'middle', w: 700 });
text(LX, Y_BAND + 17.6, '239 ลูก', 2.5, { a: 'middle', fill: INK2, w: 600 });
text(LX, Y_BAND + 21.2, 'เลขตามตาราง', 1.95, { a: 'middle', fill: INK3 });
text(LX, Y_BAND + 23.9, 'ด้านล่าง', 1.95, { a: 'middle', fill: INK3 });

function tag(x, w, label, strong) {
  group = 'Tag ' + label;
  rect(x, Y_TAG, w, TAG_H, strong ? '#F8CBAD' : '#FBE3D3', { rx: 0.6, name: 'Tag ' + label });
  text(x + w / 2, Y_TAG + 3.05, label, 2.3, { a: 'middle', w: 700 });
}

let x = LABEL_W + PAD;
const ranges = {};

function zone(k) {
  group = 'Zone ' + k;
  const rolls = by[k], c = ZC[k];
  const isD = k === 'D';
  const x0 = x;
  const N = rolls.length;
  const bandAt = S.length;          // band goes under the rolls: inserted here once its width is known
  rolls.forEach((r, i) => {
    if (isD && r.id === 'D-DL1') x += MILL_GAP;   // the mill stand sits between EN1 and DL1
    const p = isD ? D_P : P;
    const cx = x + p / 2;
    const n = i + 1;
    const lab = isD ? r.id.replace('D-', '') : String(n);
    const major = !isD && (n % 5 === 0);
    // the roll, seen from above: a bar across the line
    rect(cx - (isD ? 0.6 : BAR / 2), Y_ROLL, isD ? 1.2 : BAR, ROLL_H, c.bar, { rx: 0.15, name: `${k} ${lab}` });
    // ruler tick: long every 5, short otherwise
    line(cx, Y_TICK, cx, Y_TICK + (major ? 2.1 : 0.9), major ? INK : INK3, major ? 0.22 : 0.14, { name: `${k} ${lab} tick` });
    if (isD) {
      text(cx + 0.75, Y_TICK + 1.2, lab, 1.85, { w: 700, fill: c.text, rot: 90, name: `${k} ${lab} label` });
    } else {
      // the zone's last number wins over a multiple of 5 that sits too close to it (50|51, 15|17)
      const crowded = n % 5 === 0 && n !== N && N - n < 3;
      if ((n === 1 || n % 5 === 0 || n === N) && !crowded) {
        const strong = n % 10 === 0 || n === 1 || n === N;
        text(cx, Y_NUM, lab, strong ? 2.35 : 2.0, { a: 'middle', w: strong ? 700 : 500, fill: strong ? INK : INK2, name: `${k} ${lab} no.` });
      }
    }
    x += p;
  });
  ranges[k] = [x0, x];
  const keep = S.splice(bandAt);
  rect(x0, Y_BAND, x - x0, BAND_H, c.band, { rx: 0.6, name: `Zone ${k} band` });
  const wide = x - x0 > 24;
  const runs = isD
    ? [{ t: 'D', w: 700 }, { t: 'EN / DL', w: 600, gap: 1.6 }, { t: '· 8 ลูก', w: 600, fill: INK2, size: 2.1, gap: 1.6 }]
    : wide
      ? [{ t: k, w: 700 }, { t: `1–${N}`, w: 600, fill: c.text, gap: 1.6 }, { t: `· ${N} ลูก`, w: 600, fill: INK2, size: 2.1, gap: 1.6 }]
      : [{ t: k, w: 700 }, { t: `1–${N}`, w: 600, fill: c.text, gap: 1.4 }];
  text(x0 + (wide ? 1.4 : (x - x0) / 2), Y_BAND + 3.95, runs, wide ? 2.9 : 2.6,
    { a: wide ? 'start' : 'middle', w: 700, fill: isD ? c.text : INK, name: `Zone ${k} title` });
  S.push(...keep);
}

zone('A'); x += ZGAP;
zone('B');
// edger between B and C (from the GA layout)
group = 'Edger';
const edX = x + EDGER_GAP / 2;
poly([[edX - 1.8, Y_ROLL], [edX + 1.8, Y_ROLL], [edX + 0.9, Y_ROLL + ROLL_H], [edX - 0.9, Y_ROLL + ROLL_H]], '#EEF0F3', { stroke: INK3, sw: 0.25, name: 'Edger' });
text(edX, Y_ROLL - 0.7, 'EDGER', 1.6, { a: 'middle', fill: INK3, w: 700 });
x += EDGER_GAP;
zone('C'); x += ZGAP;
const dStart = x;
zone('D');
// mill stand: EN rolls end at dStart + 4*D_P, DL rolls start after MILL_GAP
group = 'Mill';
const mX = dStart + 4 * D_P + MILL_GAP / 2;
[[-4.6, 3.2], [-1.4, 2.4], [1.4, 2.4], [4.6, 3.2]].forEach(([dy, r], i) =>
  circle(mX, Y_ROLL + ROLL_H / 2 + dy, r, '#C9CDD3', { stroke: INK3, sw: 0.25, name: 'Mill roll ' + (i + 1) }));
tag(mX - 5, 10, 'HRM', true);
x += ZGAP;
zone('E'); x += ZGAP;
zone('F');

// CLEANING spans zone B, as on the current sheet
tag(ranges.B[0] + (ranges.B[1] - ranges.B[0]) / 2 - 11, 22, 'CLEANING');

// 150 mm shear + what lies beyond (outside this sheet)
const shX = x + 2.2;
group = 'Shear';
poly([[shX, Y_ROLL], [shX + 2.2, Y_ROLL + 2], [shX + 2.2, Y_ROLL + ROLL_H - 2], [shX, Y_ROLL + ROLL_H]], '#C9CDD3', { stroke: INK3, sw: 0.25, name: '150 shear' });
tag(shX - 4.2, 10.6, '150SH', true);
group = 'Beyond';
const tx = shX + 4.6, tcx = tx + (CW - tx) / 2;
rect(tx, Y_BAND, CW - tx - 0.3, Y_NUM + 1.2 - Y_BAND, '#F5F6F8', { rx: 0.8, stroke: RULE, sw: 0.25, dash: true, name: 'Beyond box' });
text(tcx, Y_BAND + 6.0, 'G · H · I', 2.5, { a: 'middle', w: 700, fill: INK3 });
text(tcx, Y_BAND + 9.6, '→ 60SH → HFM', 2.1, { a: 'middle', fill: INK3 });
text(tcx, Y_BAND + 15.2, 'นอกขอบเขต', 2.1, { a: 'middle', fill: INK3, w: 600 });
text(tcx, Y_BAND + 18.4, 'check sheet นี้', 2.1, { a: 'middle', fill: INK3, w: 600 });

// flow direction across the inspected span
group = 'Flow';
const fx0 = LABEL_W + PAD, fx1 = shX - 1, fmid = (fx0 + fx1) / 2, gapHalf = 58;
line(fx0, Y_FLOW, fmid - gapHalf, Y_FLOW, INK2, 0.35, { name: 'Flow line L' });
line(fmid + gapHalf, Y_FLOW, fx1 - 2.4, Y_FLOW, INK2, 0.35, { name: 'Flow line R' });
poly([[fx1, Y_FLOW], [fx1 - 2.6, Y_FLOW - 1.2], [fx1 - 2.6, Y_FLOW + 1.2]], INK2, { name: 'Flow arrow' });
text(fmid, Y_FLOW + 0.85, 'ทิศทาง slab  ·  ช่วงที่ตรวจ: Zone A → 150SH  ·  1 ขีด = 1 ลูก, ขีดยาว = ทุก 5 ลูก', 2.15, { a: 'middle', fill: INK2, w: 600, name: 'Flow caption' });

// ---------------- writer 1: SVG ----------------
const f2 = v => (+v).toFixed(2);
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
function svgOf(sh) {
  const st = sh.stroke ? ` stroke="${sh.stroke}" stroke-width="${sh.sw}"${sh.dash ? ' stroke-dasharray="1 0.7"' : ''}` : '';
  switch (sh.k) {
    case 'rect': return `<rect x="${f2(sh.x)}" y="${f2(sh.y)}" width="${f2(sh.w)}" height="${f2(sh.h)}" rx="${sh.rx || 0}" fill="${sh.fill}"${st}/>`;
    case 'line': return `<line x1="${f2(sh.x1)}" y1="${f2(sh.y1)}" x2="${f2(sh.x2)}" y2="${f2(sh.y2)}" stroke="${sh.stroke}" stroke-width="${sh.sw}"/>`;
    case 'poly': return `<polygon points="${sh.pts.map(p => p.map(f2).join(',')).join(' ')}" fill="${sh.fill}"${st}/>`;
    case 'circle': return `<circle cx="${f2(sh.cx)}" cy="${f2(sh.cy)}" r="${sh.r}" fill="${sh.fill}"${st}/>`;
    case 'text': {
      const spans = sh.runs.map(r => `<tspan${r.gap ? ` dx="${r.gap}"` : ''} font-weight="${r.w}" fill="${r.fill}" font-size="${r.size}">${esc(r.t)}</tspan>`).join('');
      const tr = sh.rot ? ` transform="rotate(${sh.rot} ${f2(sh.x)} ${f2(sh.y)})"` : '';
      return `<text x="${f2(sh.x)}" y="${f2(sh.y)}" font-family="${FONT}" font-size="${sh.size}" text-anchor="${sh.a}"${tr}>${spans}</text>`;
    }
  }
}
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}mm" height="${H}mm">\n<rect width="${W}" height="${H}" fill="#FFFFFF"/>\n${S.map(svgOf).join('\n')}\n</svg>\n`;
const out = process.argv[2] || 'TableRoll-Strip.svg';
fs.writeFileSync(out, svg);

// ---------------- writer 2: Excel DrawingML group ----------------
const EMU = 36000;                                  // per mm
const e = v => Math.round(v * EMU);
const hex = c => c.replace('#', '').toUpperCase();
let id = 10;
const fill = c => c ? `<a:solidFill><a:srgbClr val="${hex(c)}"/></a:solidFill>` : '<a:noFill/>';
const ln = sh => sh.stroke ? `<a:ln w="${e(sh.sw)}">${fill(sh.stroke)}${sh.dash ? '<a:prstDash val="dash"/>' : ''}</a:ln>` : '<a:ln><a:noFill/></a:ln>';
const xfrm = (x, y, w, h, o = '') => `<a:xfrm${o}><a:off x="${e(x)}" y="${e(y)}"/><a:ext cx="${Math.max(1, e(w))}" cy="${Math.max(1, e(h))}"/></a:xfrm>`;
const nv = (name, tx) => `<xdr:nvSpPr><xdr:cNvPr id="${id++}" name="${esc(name)}"/><xdr:cNvSpPr${tx ? ' txBox="1"' : ''}/></xdr:nvSpPr>`;
// rough advance width in mm, only used to size text boxes (text never wraps, so a generous box is fine)
const textW = sh => sh.runs.reduce((a, r) => a + (r.gap || 0) + [...r.t].length * r.size * 0.62, 0) + 1;
function xmlOf(sh) {
  const name = sh.name || (sh.k === 'text' ? sh.runs.map(r => r.t).join(' ') : sh.k);
  switch (sh.k) {
    case 'rect': {
      const r = sh.rx ? Math.min(50000, Math.round(sh.rx / Math.min(sh.w, sh.h) * 100000)) : 0;
      const geom = r ? `<a:prstGeom prst="roundRect"><a:avLst><a:gd name="adj" fmla="val ${r}"/></a:avLst></a:prstGeom>` : '<a:prstGeom prst="rect"><a:avLst/></a:prstGeom>';
      return `<xdr:sp macro="" textlink="">${nv(name)}<xdr:spPr>${xfrm(sh.x, sh.y, sh.w, sh.h)}${geom}${fill(sh.fill)}${ln(sh)}</xdr:spPr></xdr:sp>`;
    }
    case 'circle':
      return `<xdr:sp macro="" textlink="">${nv(name)}<xdr:spPr>${xfrm(sh.cx - sh.r, sh.cy - sh.r, sh.r * 2, sh.r * 2)}<a:prstGeom prst="ellipse"><a:avLst/></a:prstGeom>${fill(sh.fill)}${ln(sh)}</xdr:spPr></xdr:sp>`;
    case 'line': {
      const x = Math.min(sh.x1, sh.x2), y = Math.min(sh.y1, sh.y2);
      return `<xdr:cxnSp macro=""><xdr:nvCxnSpPr><xdr:cNvPr id="${id++}" name="${esc(name)}"/><xdr:cNvCxnSpPr/></xdr:nvCxnSpPr><xdr:spPr>${xfrm(x, y, Math.abs(sh.x2 - sh.x1), Math.abs(sh.y2 - sh.y1))}<a:prstGeom prst="line"><a:avLst/></a:prstGeom><a:ln w="${e(sh.sw)}">${fill(sh.stroke)}</a:ln></xdr:spPr></xdr:cxnSp>`;
    }
    case 'poly': {
      const xs = sh.pts.map(p => p[0]), ys = sh.pts.map(p => p[1]);
      const x = Math.min(...xs), y = Math.min(...ys), w = Math.max(...xs) - x, h = Math.max(...ys) - y;
      const pts = sh.pts.map(([px, py], i) => `<a:${i ? 'lnTo' : 'moveTo'}><a:pt x="${e(px - x)}" y="${e(py - y)}"/></a:${i ? 'lnTo' : 'moveTo'}>`).join('');
      return `<xdr:sp macro="" textlink="">${nv(name)}<xdr:spPr>${xfrm(x, y, w, h)}<a:custGeom><a:avLst/><a:gdLst/><a:ahLst/><a:cxnLst/><a:rect l="0" t="0" r="r" b="b"/><a:pathLst><a:path w="${e(w)}" h="${e(h)}">${pts}<a:close/></a:path></a:pathLst></a:custGeom>${fill(sh.fill)}${ln(sh)}</xdr:spPr></xdr:sp>`;
    }
    case 'text': {
      const tw = textW(sh), th = sh.size * 1.7;
      const algn = sh.a === 'middle' ? 'ctr' : sh.a === 'end' ? 'r' : 'l';
      let bx, by_, rot = '';
      if (sh.rot) {
        // rotated 90 deg clockwise about (x,y): the text runs downward from y, glyphs sit to the right of x
        const cx = sh.x + sh.size * 0.36, cy = sh.y + tw / 2;
        bx = cx - tw / 2; by_ = cy - th / 2; rot = ` rot="${sh.rot * 60000}"`;
      } else {
        bx = sh.a === 'middle' ? sh.x - tw / 2 : sh.a === 'end' ? sh.x - tw : sh.x;
        by_ = sh.y - sh.size * 0.36 - th / 2;         // centre the box on the x-height, not the baseline
      }
      const runs = sh.runs.map(r => {
        const sp = r.gap ? `<a:r><a:rPr lang="en-US" sz="${Math.round(r.size * 283.5)}"><a:latin typeface="${XL_FONT}"/></a:rPr><a:t xml:space="preserve"> </a:t></a:r>` : '';
        return sp + `<a:r><a:rPr lang="th-TH" sz="${Math.round(r.size * 283.5)}" b="${r.w >= 600 ? 1 : 0}">${fill(r.fill)}<a:latin typeface="${XL_FONT}"/><a:ea typeface="${XL_FONT}"/><a:cs typeface="${XL_FONT}"/></a:rPr><a:t>${esc(r.t)}</a:t></a:r>`;
      }).join('');
      return `<xdr:sp macro="" textlink="">${nv(name, true)}<xdr:spPr>${xfrm(bx, by_, tw, th, rot)}<a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:noFill/><a:ln><a:noFill/></a:ln></xdr:spPr><xdr:txBody><a:bodyPr wrap="none" lIns="0" tIns="0" rIns="0" bIns="0" anchor="ctr"><a:noAutofit/></a:bodyPr><a:lstStyle/><a:p><a:pPr algn="${algn}"/>${runs}</a:p></xdr:txBody></xdr:sp>`;
    }
  }
}
// sub-groups (Zone A, Zone B, Mill, ...) inside one group, so the strip moves as one piece but each part stays editable
function grp(name, body, x, y, w, h) {
  return `<xdr:grpSp><xdr:nvGrpSpPr><xdr:cNvPr id="${id++}" name="${esc(name)}"/><xdr:cNvGrpSpPr/></xdr:nvGrpSpPr><xdr:grpSpPr><a:xfrm><a:off x="${e(x)}" y="${e(y)}"/><a:ext cx="${e(w)}" cy="${e(h)}"/><a:chOff x="${e(x)}" y="${e(y)}"/><a:chExt cx="${e(w)}" cy="${e(h)}"/></a:xfrm></xdr:grpSpPr>${body}</xdr:grpSp>`;
}
function bounds(list) {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  const add = (a, b, c, d) => { x0 = Math.min(x0, a); y0 = Math.min(y0, b); x1 = Math.max(x1, c); y1 = Math.max(y1, d); };
  list.forEach(sh => {
    if (sh.k === 'rect') add(sh.x, sh.y, sh.x + sh.w, sh.y + sh.h);
    else if (sh.k === 'circle') add(sh.cx - sh.r, sh.cy - sh.r, sh.cx + sh.r, sh.cy + sh.r);
    else if (sh.k === 'line') add(Math.min(sh.x1, sh.x2), Math.min(sh.y1, sh.y2), Math.max(sh.x1, sh.x2), Math.max(sh.y1, sh.y2));
    else if (sh.k === 'poly') sh.pts.forEach(([a, b]) => add(a, b, a, b));
    else { const tw = textW(sh), th = sh.size * 1.7; if (sh.rot) add(sh.x - th, sh.y, sh.x + th, sh.y + tw); else add(sh.x - tw, sh.y - th, sh.x + tw, sh.y + th); }
  });
  return [x0, y0, x1 - x0, y1 - y0];
}
const order = [...new Set(S.map(s => s.g))];
const inner = order.map(g => { const list = S.filter(s => s.g === g); return grp(g, list.map(xmlOf).join(''), ...bounds(list)); }).join('');
const top = `<xdr:grpSp><xdr:nvGrpSpPr><xdr:cNvPr id="${id++}" name="Table roll strip"/><xdr:cNvGrpSpPr/></xdr:nvGrpSpPr><xdr:grpSpPr><a:xfrm><a:off x="@OFFX@" y="@OFFY@"/><a:ext cx="${e(W)}" cy="${e(H)}"/><a:chOff x="0" y="0"/><a:chExt cx="${e(W)}" cy="${e(H)}"/></a:xfrm></xdr:grpSpPr>`
  + `<xdr:sp macro="" textlink="">${nv('Strip background')}<xdr:spPr>${xfrm(0, 0, W, H)}<a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:solidFill><a:srgbClr val="FFFFFF"/></a:solidFill><a:ln><a:noFill/></a:ln></xdr:spPr></xdr:sp>`
  + inner + `</xdr:grpSp>`;
fs.writeFileSync(out.replace(/\.svg$/, '') + '.shapes.xml', top);
console.error('pitch', P.toFixed(3), 'mm, bar', BAR.toFixed(2), 'mm, shapes', S.length);
