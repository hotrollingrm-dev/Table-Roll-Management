/* One-row roll strip for the header of check sheet KRWS-HR-RM13-102 Form 1.
   Same box as the picture it replaces: 404.3 x 38.6 mm (Excel ext 14554200 x 1390650 EMU).
   Every roll is drawn as one bar in line order (top view, slab flows left -> right).
   Numbers follow the sheet's table: zone-local 1..n, zone D as EN/DL.
   Usage: node make_strip.js out.svg */
global.window = {};
require('../../js/layout-data.js');
const L = window.TRM_LAYOUT;
const fs = require('fs');

const W = 404.3, H = 38.6;
const CW = 386;   // the picture box overhangs the sheet's table by ~18 mm on the right; keep drawing inside the table edge
const FONT = "'Noto Sans Thai Looped','Noto Sans Thai','Leelawadee UI',Tahoma,sans-serif";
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
const nOther = 239 - 8;
const free = CW - LABEL_W - TAIL_W - PAD * 2 - ZGAP * 3 - EDGER_GAP - MILL_GAP - 8 * D_P;
const P = free / nOther;                             // pitch for every other roll
const BAR = Math.min(0.78, P * 0.56);

const s = [];
const t = (x, y, txt, size, o = {}) => s.push(`<text x="${x.toFixed(2)}" y="${y.toFixed(2)}" font-family="${FONT}" font-size="${size}" font-weight="${o.w || 400}" fill="${o.fill || INK}" text-anchor="${o.a || 'start'}"${o.ls ? ` letter-spacing="${o.ls}"` : ''}${o.tr ? ` transform="${o.tr}"` : ''}>${txt}</text>`);
const rect = (x, y, w, h, fill, o = {}) => s.push(`<rect x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${w.toFixed(2)}" height="${h.toFixed(2)}" rx="${o.rx || 0}" fill="${fill}"${o.stroke ? ` stroke="${o.stroke}" stroke-width="${o.sw || 0.25}"` : ''}${o.dash ? ` stroke-dasharray="${o.dash}"` : ''}/>`);
const line = (x1, y1, x2, y2, c, w, o = '') => s.push(`<line x1="${x1.toFixed(2)}" y1="${y1.toFixed(2)}" x2="${x2.toFixed(2)}" y2="${y2.toFixed(2)}" stroke="${c}" stroke-width="${w}" ${o}/>`);

// rows (mm)
const Y_TAG = 0.6, TAG_H = 4.2;
const Y_BAND = 5.6, BAND_H = 5.6;
const Y_ROLL = 12.4, ROLL_H = 13.2;
const Y_TICK = Y_ROLL + ROLL_H + 0.5;
const Y_NUM = Y_TICK + 5.6;
const Y_FLOW = 36.4;

rect(0, 0, W, H, '#FFFFFF');

// ---- left label column ----
rect(0.2, Y_BAND, LABEL_W - 1.6, Y_NUM + 1.2 - Y_BAND, '#E2EFD9', { rx: 0.8 });
t((LABEL_W - 1.4) / 2, Y_BAND + 9.6, 'TABLE ROLL', 2.7, { a: 'middle', w: 700 });
t((LABEL_W - 1.4) / 2, Y_BAND + 13.1, 'ZONE A–F', 2.7, { a: 'middle', w: 700 });
t((LABEL_W - 1.4) / 2, Y_BAND + 17.6, '239 ลูก', 2.5, { a: 'middle', fill: INK2, w: 600 });
t((LABEL_W - 1.4) / 2, Y_BAND + 21.2, 'เลขตามตาราง', 1.95, { a: 'middle', fill: INK3 });
t((LABEL_W - 1.4) / 2, Y_BAND + 23.9, 'ด้านล่าง', 1.95, { a: 'middle', fill: INK3 });

function tag(x, w, label, strong) {
  rect(x, Y_TAG, w, TAG_H, strong ? '#F8CBAD' : '#FBE3D3', { rx: 0.6 });
  t(x + w / 2, Y_TAG + 3.05, label, 2.3, { a: 'middle', w: 700, ls: 0.1 });
}

let x = LABEL_W + PAD;
const ranges = {};

function zone(k) {
  const rolls = by[k], c = ZC[k];
  const isD = k === 'D';
  const x0 = x;
  rolls.forEach((r, i) => {
    if (isD && r.id === 'D-DL1') x += MILL_GAP;   // the mill stand sits between EN1 and DL1
    const p = isD ? D_P : P;
    const cx = x + p / 2;
    const n = i + 1;
    const major = !isD && (n % 5 === 0);
    // the roll, seen from above: a bar across the line
    rect(cx - (isD ? 0.6 : BAR / 2), Y_ROLL, isD ? 1.2 : BAR, ROLL_H, c.bar, { rx: 0.15 });
    // ruler tick: long every 5, short otherwise
    line(cx, Y_TICK, cx, Y_TICK + (major ? 2.1 : 0.9), major ? INK : INK3, major ? 0.22 : 0.14);
    if (isD) {
      const lab = r.id.replace('D-', '');
      t(cx + 0.75, Y_TICK + 1.2, lab, 1.85, { w: 700, fill: c.text, tr: `rotate(90 ${(cx + 0.75).toFixed(2)} ${(Y_TICK + 1.2).toFixed(2)})` });
    } else {
      const N = rolls.length;
      // the zone's last number wins over a multiple of 5 that sits too close to it (50|51, 15|17)
      const crowded = n % 5 === 0 && n !== N && N - n < 3;
      if ((n === 1 || n % 5 === 0 || n === N) && !crowded) {
        const strong = n % 10 === 0 || n === 1 || n === N;
        t(cx, Y_NUM, String(n), strong ? 2.35 : 2.0, { a: 'middle', w: strong ? 700 : 500, fill: strong ? INK : INK2 });
      }
    }
    x += p;
  });
  ranges[k] = [x0, x];
  // zone band
  rect(x0, Y_BAND, x - x0, BAND_H, c.band, { rx: 0.6 });
  const label = isD ? 'D  EN / DL' : `${k}  1–${rolls.length}`;
  const wide = x - x0 > 24;
  t(x0 + (wide ? 1.4 : (x - x0) / 2), Y_BAND + 3.95, isD ? `<tspan font-weight="700">D</tspan><tspan dx="1.6" font-weight="600">EN / DL</tspan><tspan dx="1.6" fill="${INK2}" font-size="2.1">· 8 ลูก</tspan>` : wide ? `<tspan font-weight="700">${k}</tspan><tspan dx="1.6" font-weight="600" fill="${c.text}">1–${rolls.length}</tspan><tspan dx="1.6" fill="${INK2}" font-size="2.1">· ${rolls.length} ลูก</tspan>` : `<tspan font-weight="700">${k}</tspan><tspan dx="1.4" font-weight="600" fill="${c.text}">1–${rolls.length}</tspan>`,
    wide ? 2.9 : 2.6, { a: wide ? 'start' : 'middle', w: 700, fill: isD ? c.text : INK });
}

zone('A'); x += ZGAP;
zone('B');
// edger between B and C (from the GA layout)
const edX = x + EDGER_GAP / 2;
s.push(`<path d="M${(edX - 1.8).toFixed(2)},${Y_ROLL} h3.6 l-0.9,${ROLL_H} h-1.8 z" fill="#EEF0F3" stroke="${INK3}" stroke-width="0.25"/>`);
t(edX, Y_ROLL - 0.7, 'EDGER', 1.6, { a: 'middle', fill: INK3, w: 700 });
x += EDGER_GAP;
zone('C'); x += ZGAP;
const dStart = x;
zone('D');
// mill stand: EN rolls end at dStart + 4*D_P, DL rolls start after MILL_GAP
const mX = dStart + 4 * D_P + MILL_GAP / 2;
[[-4.6, 3.2], [-1.4, 2.4], [1.4, 2.4], [4.6, 3.2]].forEach(([dy, r]) => s.push(`<circle cx="${mX.toFixed(2)}" cy="${(Y_ROLL + ROLL_H / 2 + dy).toFixed(2)}" r="${r}" fill="#C9CDD3" stroke="#8B95A3" stroke-width="0.25"/>`));
tag(mX - 5, 10, 'HRM', true);
x += ZGAP;
zone('E'); x += ZGAP;
zone('F');

// CLEANING spans zone B, as on the current sheet
tag(ranges.B[0] + (ranges.B[1] - ranges.B[0]) / 2 - 11, 22, 'CLEANING');

// 150 mm shear + what lies beyond (outside this sheet)
const shX = x + 2.2;
s.push(`<path d="M${shX.toFixed(2)},${Y_ROLL} l2.2,2 v${(ROLL_H - 4).toFixed(2)} l-2.2,2 z" fill="#C9CDD3" stroke="${INK3}" stroke-width="0.25"/>`);
tag(shX - 4.2, 10.6, '150SH', true);
const tx = shX + 4.6;
rect(tx, Y_BAND, CW - tx - 0.3, Y_NUM + 1.2 - Y_BAND, '#F5F6F8', { rx: 0.8, stroke: RULE, sw: 0.25, dash: '1 0.7' });
t(tx + (CW - tx) / 2, Y_BAND + 6.0, 'G · H · I', 2.5, { a: 'middle', w: 700, fill: INK3 });
t(tx + (CW - tx) / 2, Y_BAND + 9.6, '→ 60SH → HFM', 2.1, { a: 'middle', fill: INK3 });
t(tx + (CW - tx) / 2, Y_BAND + 15.2, 'นอกขอบเขต', 2.1, { a: 'middle', fill: INK3, w: 600 });
t(tx + (CW - tx) / 2, Y_BAND + 18.4, 'check sheet นี้', 2.1, { a: 'middle', fill: INK3, w: 600 });

// flow direction across the inspected span
const fx0 = LABEL_W + PAD, fx1 = shX - 1;
line(fx0, Y_FLOW, fx1 - 2.4, Y_FLOW, INK2, 0.35);
s.push(`<path d="M${fx1.toFixed(2)},${Y_FLOW} l-2.6,-1.2 v2.4 z" fill="${INK2}"/>`);
rect((fx0 + fx1) / 2 - 58, Y_FLOW - 1.9, 116, 3.8, '#FFFFFF');
t((fx0 + fx1) / 2, Y_FLOW + 0.85, 'ทิศทาง slab  ·  ช่วงที่ตรวจ: Zone A → 150SH  ·  1 ขีด = 1 ลูก, ขีดยาว = ทุก 5 ลูก', 2.15, { a: 'middle', fill: INK2, w: 600 });

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}mm" height="${H}mm">\n${s.join('\n')}\n</svg>\n`;
fs.writeFileSync(process.argv[2] || 'TableRoll-Strip.svg', svg);
console.error('pitch', P.toFixed(3), 'mm, bar', BAR.toFixed(2), 'mm, end x', x.toFixed(1));
