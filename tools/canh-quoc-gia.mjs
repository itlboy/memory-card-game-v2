#!/usr/bin/env node
/**
 * SINH CSS HÌNH NỀN THEO QUỐC GIA (02.12.2026, mockup duyệt https://claude.ai/artifact/EbMWNzuUNfKAmS5W23hrY6 — "làm cho chế độ
 * debug trước"). Cảnh vẽ bằng SVG (cùng hàm với mockup), nhúng data URI → apps/web/src/styles/skins/keo-canh-qg.css.
 * Sửa cảnh: sửa file này rồi chạy `node tools/canh-quoc-gia.mjs`. Đừng sửa tay file CSS sinh ra.
 *
 * Luật chọn cảnh (chủ dự án): danh thắng của nước nhiều người chơi; TRÁNH công trình tôn giáo và nơi có tranh chấp
 * (Brazil: núi Sugarloaf, không tượng Chúa Cứu Thế). Mỗi cảnh: bản ngày (sáng) + bản đêm (tối) + 2 mặt lưng.
 */
import { writeFileSync } from 'node:fs';

const sao = (n, seed) => { let s = seed, r = ''; for (let i = 0; i < n; i++) { s = s * 16807 % 2147483647; const x = s % 300; s = s * 16807 % 2147483647; const y = s % 260; r += `<circle cx="${x}" cy="${y}" r="${(s % 3) * .5 + .6}" fill="#fff" opacity=".8"/>`; } return r; };
/* Mây bông: cụm tròn, đáy phẳng, phần dưới đổ bóng (chủ dự án: mây elip "giả tạo") */
/* 03.12.2026: MÂY TÁCH THÀNH LỚP TRÔI RIÊNG (apps/web/src/components/MayTroi.vue, lib/may-troi.ts) — cảnh không vẽ mây nữa.
   `may()` trả rỗng; giữ các lời gọi để dễ đọc chỗ mây cũ từng nằm (hàm vẽ cũ: git log 1.11.86). */
const may = () => '';
const mayCu = (x, y0, s, dem = false) => {
  const y = y0 + 55;   // khung nhìn bắt đầu ở y=70 — hạ mây xuống cho khỏi lấp sau thanh trên cùng
  const sang = dem ? '#e4e8ff' : '#ffffff', bong = dem ? '#aab3e6' : '#e3eefb', op = dem ? .42 : .95;
  const cum = [[-1.1, .15, .55], [-.45, -.25, .75], [.35, -.35, .85], [1.05, .05, .6], [.1, .2, .7]];
  const tron = (mau, dy) => cum.map(([cx, cy, cr]) => `<circle cx="${x + cx * s}" cy="${y + cy * s + dy}" r="${cr * s}" fill="${mau}"/>`).join('');
  return `<g opacity="${op}"><clipPath id="m${x}${y}"><rect x="${x - 2.2 * s}" y="${y - 2 * s}" width="${4.4 * s}" height="${2.45 * s}"/></clipPath><g clip-path="url(#m${x}${y})">${tron(bong, s * .12)}${tron(sang, 0)}</g><rect x="${x - 1.55 * s}" y="${y + .38 * s}" width="${3.1 * s}" height="${.07 * s}" rx="${.035 * s}" fill="${bong}"/></g>`;
};
/*
 * GHÉP LỚP THEO KHỔ (03.12.2026, chủ dự án: "tách ra làm 2 thành phần để ghép nó cho phù hợp với mobile và desktop… ko phải vẽ mới").
 * Cảnh vẽ MỘT LẦN trong khổ 300 (điện thoại); mỗi phần khai thuộc lớp nào, bộ ghép đặt nó vào khổ W bất kỳ:
 *   nen  — trời, nước, đồi chân trời, mặt cầu: KÉO GIÃN theo bề ngang (scale W/300, 1)
 *   giua — danh thắng chính: giữ nguyên cỡ, đặt GIỮA
 *   trai / phai — vật ở mép: giữ cỡ, BÁM mép trái / phải
 *   lap  — sao, đèn, núi xa, sóng: NHÂN BẢN mỗi 300 đơn vị, lấy bản gốc làm tâm
 * Khổ 300: mọi lớp trả nguyên chuỗi → cảnh điện thoại không đổi. Máy tính dùng khổ `W_NGANG` (khung ≈ 1,6 : 1).
 */
export const K300 = { W: 300 };
export const W_NGANG = 960;
const lech = (k) => (k.W - 300) / 2;
const nen = (k, s) => (k.W === 300 ? s : `<g transform="scale(${k.W / 300} 1)">${s}</g>`);
const giua = (k, s) => (k.W === 300 ? s : `<g transform="translate(${lech(k)} 0)">${s}</g>`);
const trai = (_k, s) => s;
const phai = (k, s) => (k.W === 300 ? s : `<g transform="translate(${k.W - 300} 0)">${s}</g>`);
const lap = (k, s) => {
  if (k.W === 300 || !s) return s;
  const dau = lech(k) - 300 * Math.ceil(lech(k) / 300);
  let r = '';
  for (let o = dau; o < k.W; o += 300) r += `<g transform="translate(${o} 0)">${s}</g>`;
  return r;
};
/** Vật động theo lớp: `nen` → toạ độ x (và tu/den, điểm đường) giãn W/300; `giua` → dời giữa; `phai` → dời sát mép phải. */
const vatTheoKho = (v0, k) => {
  const { may, ...goc } = v0;
  if (k.W === 300) return goc;
  /* `may`: ghi đè RIÊNG khổ ngang (04.12.2026, chủ dự án: "cho nội dung chính của theme ra giữa màn") — vd khinh khí cầu bay ngang
     cả khung thì trên máy tính thành dập dềnh tại chỗ giữa cột giữa. Khổ 300 bỏ trường này → dữ liệu điện thoại y cũ. */
  const v = { ...goc, ...may };
  const lop = v.lop ?? 'giua';
  const fx = lop === 'nen' ? (x) => x * k.W / 300 : lop === 'phai' ? (x) => x + k.W - 300 : lop === 'trai' ? (x) => x : (x) => x + lech(k);
  const doi = { ...v, x: lop === 'nen' ? v.x * k.W / 300 : fx(v.x) };
  if (lop === 'nen' && v.tu !== undefined) { doi.tu = v.tu * k.W / 300; doi.den = v.den * k.W / 300; doi.giay = Math.round((v.giay ?? 10) * k.W / 300); }
  if (v.tinhX !== undefined) doi.tinhX = lop === 'nen' ? v.tinhX * k.W / 300 : fx(v.tinhX);
  if (v.duong) doi.duong = v.duong.map(([x, y]) => [fx(x), y]);
  if (v.diem) doi.diem = v.diem.map(([x, y]) => [fx(x), y]);
  return doi;
};

const troi = (p, k = K300) => `<defs><linearGradient id="t" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${p.troi[0]}"/><stop offset=".6" stop-color="${p.troi[1]}"/><stop offset="1" stop-color="${p.troi[2]}"/></linearGradient>${p.nuoc ? `<linearGradient id="n" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${p.nuoc[0]}"/><stop offset="1" stop-color="${p.nuoc[1]}"/></linearGradient>` : ''}</defs><rect width="${k.W}" height="600" fill="url(#t)"/>`;

/*
 * VẬT ĐỘNG (03.12.2026, chủ dự án: "hình nền làm 1/2 vật thể di chuyển"): mỗi cảnh khai `dong(p, dem)` = các vật TÁCH được
 * (vẽ ở gốc toạ độ của chính nó) + vị trí gốc (x, y) trong khung 300×600 + kiểu chuyển động. `ve(p, dem, boDong)`: boDong = true
 * thì cảnh KHÔNG vẽ các vật đó (lớp động vẽ thay, cùng viewBox nên khớp chỗ); false = vẽ đứng yên ở vị trí gốc như trước.
 * Kiểu: `troi` (trôi ngang tu→den rồi RA KHỎI MÀN, dập dềnh) · `cap` (chạy theo dây cáp bezier `duong`, đi rồi về, dừng ở mỗi ga —
 * cáp treo thật chạy vậy; motChieu: một chiều, vào ga mờ đi) · `nhap` (nhấp nhô tại chỗ) · `lac` (lắc quanh điểm treo, biên `bien` độ — cờ). Chủ dự án 03.12.2026: vật đi một chiều, không đưa đi đưa lại.
 */
// Cảnh tĩnh: vật đặt ở `tinhX` (vị trí cũ) nếu có; vật chỉ có ở lớp động (xe, chim) khai `tinh: false`
const datVat = (ds) => ds.filter((v) => v.tinh !== false).map((v) => `<g transform="translate(${v.tinhX ?? v.x} ${v.y})${v.xoay ? ` rotate(${v.xoay})` : ''}">${v.svg}</g>`).join('');

/* Mặt trên tường thành Trung Quốc: lấy mẫu đường cong của tường (M0 372 C60 322 100 288 150 308 C200 328 236 280 300 290), nhô
   lên 9 đơn vị, kéo dài ra ngoài hai mép (người đi ra khỏi màn) — cho vật kiểu `duong`. */
const bez3 = (a, b, c, d, u) => (1 - u) ** 3 * a + 3 * (1 - u) ** 2 * u * b + 3 * (1 - u) * u * u * c + u ** 3 * d;
const matTuong = [[-24, 393]].concat(...[[[0, 372], [60, 322], [100, 288], [150, 308]], [[150, 308], [200, 328], [236, 280], [300, 290]]].map(([a, b, c, d], k) =>
  Array.from({ length: 24 }, (_, i) => { const u = (i + (k ? 1 : 0)) / 24; return [+bez3(a[0], b[0], c[0], d[0], u).toFixed(1), +(bez3(a[1], b[1], c[1], d[1], u) - 9).toFixed(1)]; })),
  [[300, 281], [324, 285]]);

export const CANH = {
  us: {
    ngay: { troi: ['#ff9a6a', '#ffcf8a', '#ffe7c4'], nuoc: ['#3d8fd0', '#2563a8'], doi: '#5b7f3c', doi2: '#7aa04a', cau: '#d9462b', mt: '#ffef9e', day: '#2563a8', bg: '#ffb27a', lung: ['#2f5bd6', '#14287a'] },
    dem: { troi: ['#0d1340', '#28306e', '#56407a'], nuoc: ['#1a2a5c', '#0e1838'], doi: '#1c2a2a', doi2: '#263a34', cau: '#b43a2a', mt: '#f3efd6', day: '#0e1838', bg: '#1a1f55', lung: ['#203f9e', '#0b1a52'] },
    // XE CHẠY TRÊN CẦU (03.12.2026, chủ dự án): mặt cầu y = 318; chiều đi → làn xa, chiều về ← làn gần (lật ngang). Cảnh tĩnh không có xe.
    dong: (p, dem) => {
      const xe = (mau, lat) => `<g transform="scale(${lat ? -1 : 1} 1)"><rect x="-8" y="-6" width="16" height="5" rx="1.6" fill="${mau}"/><path d="M-4.5 -6 L-2.5 -9.5 H3.5 L5.5 -6Z" fill="${mau}"/><path d="M-2 -6.4 L-1 -8.6 H3 L4.3 -6.4Z" fill="${dem ? '#ffe9a8' : '#cfeeff'}"/><circle cx="-4.5" cy="-1" r="1.6" fill="#222"/><circle cx="4.5" cy="-1" r="1.6" fill="#222"/>${dem ? '<circle cx="8.4" cy="-3.6" r="1.4" fill="#fff6c0"/><path d="M9 -3.6 L22 -6 V-1.2Z" fill="#fff6c0" opacity=".35"/>' : ''}</g>`;
      return [
        { id: 'xe0', lop: 'nen', tinh: false, x: 0, y: 318, kieu: 'troi', tu: -30, den: 330, giay: 16, svg: `<g transform="scale(1.3)">${xe('#2f6fd6', false)}</g>` },
        { id: 'xe1', lop: 'nen', tinh: false, x: 0, y: 324, kieu: 'troi', tu: 330, den: -30, giay: 19, svg: `<g transform="scale(1.3)">${xe('#f2b33a', true)}</g>` },
        { id: 'xe2', lop: 'nen', tinh: false, x: 0, y: 318, kieu: 'troi', tu: -120, den: 420, giay: 24, svg: `<g transform="scale(1.3)">${xe('#ffffff', false)}</g>` },
        { id: 'xe3', lop: 'nen', tinh: false, x: 0, y: 324, kieu: 'troi', tu: 420, den: -120, giay: 28, svg: `<g transform="scale(1.3)">${xe('#e04a3a', true)}</g>` }
      ];
    },
    ngang: true,
    ve: (p, dem, boDong = false, k = K300) => `${troi(p, k)}${dem ? lap(k, sao(40, 7)) + may(90, 120, 20, true) : may(70, 110, 22) + may(150, 72, 14)}
      ${nen(k, `<path d="M0 330 Q70 290 140 320 T300 300 V360 H0Z" fill="${p.doi2}"/>`)}
      ${nen(k, '<rect y="340" width="300" height="260" fill="url(#n)"/>')}
      ${giua(k, `<path d="M0 312 Q60 250 92 232 Q150 300 208 232 Q240 250 300 312" stroke="${p.cau}" fill="none" stroke-width="2"/>
      <g fill="${p.cau}"><rect x="86" y="210" width="12" height="150" rx="2"/><rect x="202" y="210" width="12" height="150" rx="2"/><rect x="83" y="230" width="18" height="6"/><rect x="199" y="230" width="18" height="6"/><rect x="83" y="270" width="18" height="6"/><rect x="199" y="270" width="18" height="6"/></g>`)}
      ${nen(k, `<rect x="0" y="318" width="300" height="7" fill="${p.cau}"/>`)}
      ${giua(k, `<g stroke="${p.cau}" stroke-width="1" opacity=".7">${Array.from({ length: 14 }, (_, i) => { const x = 104 + i * 7; return `<line x1="${x}" y1="${262 + Math.abs(i - 6.5) * 6}" x2="${x}" y2="318"/>`; }).join('')}</g>`)}
      ${trai(k, `<path d="M0 360 Q40 330 90 352 L90 380 H0Z" fill="${p.doi}"/>`)}
      ${dem ? lap(k, '<g fill="#ffd77a">' + Array.from({ length: 12 }, (_, i) => `<circle cx="${8 + i * 25}" cy="318" r="1.6"/>`).join('') + '</g>') : ''}`,
    lung: {
      'us-sao': { nen: ['#2f5bd6', '#14287a'], ve: '<path d="M50 10 61 38 92 39 67 57 76 88 50 70 24 88 33 57 8 39 39 38Z" fill="#fff"/>' },
      'us-thap': { nen: ['#e0553a', '#9e2a18'], ve: '<g fill="#fff"><rect x="28" y="12" width="12" height="78" rx="2"/><rect x="60" y="12" width="12" height="78" rx="2"/><rect x="24" y="26" width="52" height="7"/><rect x="24" y="48" width="52" height="7"/><rect x="24" y="70" width="52" height="7"/></g>' }
    }
  },
  vn: {
    ngay: { troi: ['#7fd0f0', '#bfe9f5', '#eef9f2'], nuoc: ['#3fb5b0', '#1f7f8f'], nui: ['#6fae7e', '#4f8f63', '#3a7550'], buom: '#c8572e', mt: '#fff6c8', day: '#1f7f8f', bg: '#9adcf2', lung: ['#2aa3a8', '#14606e'] },
    dem: { troi: ['#0b1838', '#1c3466', '#355a7a'], nuoc: ['#173d55', '#0b2236'], nui: ['#2a4a48', '#1f3a3a', '#152c2c'], buom: '#a8492a', mt: '#f3efd6', day: '#0b2236', bg: '#132a52', lung: ['#1d7a80', '#0b3a44'] },
    dong: (p, dem) => [...(dem ? [] : [{ id: 'chim', lop: 'trai', tinh: false, x: 0, y: 170, kieu: 'troi', tu: -60, den: 900, giay: 75, nhap: 3,
      svg: '<g fill="none" stroke="#2d4a5a" stroke-width="1.4" stroke-linecap="round"><path d="M0 0 Q3 -3 6 0 Q9 -3 12 0"/><path d="M16 -6 Q18.5 -8.5 21 -6 Q23.5 -8.5 26 -6"/><path d="M10 8 Q12 6 14 8 Q16 6 18 8"/></g>' }]),
      { id: 'thuyen', lop: 'nen', x: 176, y: 336, kieu: 'troi', tu: -246, den: 144, giay: 90, nhap: 1.2,
      svg: `<path d="M0 22 H54 L46 30 H8Z" fill="#6b3a22"/><path d="M14 22 V-14 L4 20Z M28 22 V-26 L14 20Z M42 22 V-12 L32 20Z" fill="${p.buom}"/><g stroke="#5a2c18" stroke-width="1.2"><line x1="14" y1="22" x2="14" y2="-14"/><line x1="28" y1="22" x2="28" y2="-26"/><line x1="42" y1="22" x2="42" y2="-12"/></g>` }],
    ngang: true,
    ve: (p, dem, boDong = false, k = K300) => `${troi(p, k)}${dem ? lap(k, sao(36, 11)) + may(200, 110, 18, true) : may(120, 98, 22) + may(48, 62, 12)}
      ${lap(k, `<g fill="${p.nui[0]}" opacity=".75"><path d="M150 330 C150 250 172 236 182 238 C196 242 200 280 200 330Z"/><path d="M220 330 C222 270 236 262 246 266 C258 272 262 300 262 330Z"/></g>`)}
      ${trai(k, `<g fill="${p.nui[1]}"><path d="M20 340 C18 240 46 214 62 222 C80 232 84 290 86 340Z"/>`)}${k.W === 300 ? '' : '</g>'}${k.W === 300 ? '' : `<g fill="${p.nui[1]}">`}${phai(k, '<path d="M240 345 C238 262 262 240 276 248 C292 258 296 300 298 345Z"/></g>')}
      ${nen(k, '<rect y="330" width="300" height="270" fill="url(#n)"/>')}
      ${giua(k, `<path d="M100 360 C98 290 118 270 132 276 C146 284 150 320 152 360Z" fill="${p.nui[2]}"/>`)}
      ${boDong ? '' : giua(k, datVat(CANH.vn.dong(p, dem)))}
      ${lap(k, `<g stroke="#fff" stroke-opacity="${dem ? .18 : .35}" stroke-width="2" stroke-linecap="round"><line x1="30" y1="400" x2="80" y2="400"/><line x1="160" y1="430" x2="230" y2="430"/><line x1="60" y1="470" x2="120" y2="470"/></g>`)}`,
    lung: {
      'vn-non': { nen: ['#e8a33a', '#a8621a'], ve: '<path d="M50 14 92 70 Q50 82 8 70Z" fill="#fff"/><path d="M30 62 Q50 72 70 62" stroke="#a8621a" stroke-width="2" fill="none" opacity=".5"/>' },
      'vn-thuyen': { nen: ['#2aa3a8', '#14606e'], ve: '<path d="M14 72 H86 L76 84 H24Z" fill="#fff"/><path d="M34 70 V20 L20 68Z M52 70 V8 L36 68Z M70 70 V26 L56 68Z" fill="#fff"/>' }
    }
  },
  br: {
    ngay: { troi: ['#4fb8ef', '#9fdcf7', '#e9f8ff'], nuoc: ['#2aa8c8', '#16749a'], nui: ['#3f7a52', '#2d6343'], cat: '#f4d89a', co: '#2f8f3a', mt: '#fff2a6', day: '#f4d89a', bg: '#7fcdf3', lung: ['#2f9bd6', '#155e96'] },
    dem: { troi: ['#081a3c', '#16336a', '#2c4f86'], nuoc: ['#123a5a', '#08223a'], nui: ['#1c3a34', '#132a26'], cat: '#6a6050', co: '#183d24', mt: '#f3efd6', day: '#6a6050', bg: '#10264e', lung: ['#1f6fa8', '#0b3a66'] },
    // Cabin treo: móc (0, -2) nằm trên cáp trên — `duong` là cáp trên, lớp động đặt móc đúng điểm trên đường cong
    dong: (p, dem) => [
      // Thuyền buồm nhỏ trên biển (03.12.2026, chủ dự án: "brazil cho thêm một cái thuyền nhỏ ở biển") — chỉ ở lớp động
      { id: 'thuyen', lop: 'nen', tinh: false, x: 0, y: 360, kieu: 'troi', tu: 340, den: -40, giay: 85, nhap: .8,
        svg: `<path d="M-11 0 H11 L8 4 H-8Z" fill="${dem ? '#5a4030' : '#8a5a3a'}"/><path d="M0 0 V-17" stroke="${dem ? '#5a4030' : '#6b4226'}" stroke-width="1"/><path d="M1 -16 L10 -2 H1Z" fill="${dem ? '#c9cfe6' : '#ffffff'}"/><path d="M-1 -13 L-8 -2 H-1Z" fill="${dem ? '#b0b8d8' : '#f1f4fa'}"/><path d="M0 -17 L5 -15.5 L0 -14Z" fill="#e04a3a"/>${dem ? '<circle cx="-9" cy="-1.5" r="1.3" fill="#ffd77a"/>' : ''}` },
      { id: 'cabin', x: 154, y: 241, xoay: -8, kieu: 'cap', duong: [[101, 264], [158, 248], [213, 196]], moc: 2, giay: 16, dung: 3,   // cáp treo CHẠY ĐI RỒI VỀ (chủ dự án 03.12.2026: ngoại lệ của luật "đi một chiều")
      svg: `<path d="M0 -2 V7" stroke="#444" stroke-width="1.4"/><circle cx="0" cy="-2" r="1.6" fill="#444"/><rect x="-11" y="6" width="22" height="3" rx="1.5" fill="#9a2a20"/><rect x="-10" y="8" width="20" height="15" rx="4" fill="#e04a3a"/><g fill="${dem ? '#ffcf6a' : '#cfeeff'}"><rect x="-7" y="11" width="5.5" height="6" rx="1"/><rect x="-.5" y="11" width="5.5" height="6" rx="1"/><rect x="6" y="11" width="2" height="6" rx="1"/></g><rect x="-10" y="19" width="20" height="2" fill="#b83226"/>` }
    ],
    ngang: true,
    ve: (p, dem, boDong = false, k = K300) => `${troi(p, k)}${dem ? lap(k, sao(36, 23)) + may(90, 100, 18, true) : may(90, 96, 22) + may(170, 60, 12)}
      ${giua(k, `<path d="M150 340 C150 250 190 196 214 196 C240 196 262 252 266 340Z" fill="${p.nui[0]}"/>
      <path d="M60 340 C62 290 84 266 100 266 C118 266 132 296 134 340Z" fill="${p.nui[1]}"/>
      <g fill="${dem ? '#4a4a5a' : '#e8e2d4'}"><rect x="93" y="262" width="14" height="8" rx="1.5"/><rect x="206" y="193" width="15" height="8" rx="1.5"/></g>
      <g stroke="${dem ? '#8a90b0' : '#4a4a4a'}" stroke-width="1" fill="none" opacity=".8"><path d="M101 264 Q158 248 213 196"/><path d="M101 267 Q158 251 213 199"/></g>
      ${boDong ? '' : datVat(CANH.br.dong(p, dem))}`)}
      ${nen(k, '<rect y="336" width="300" height="264" fill="url(#n)"/>')}
      ${nen(k, `<path d="M0 470 Q150 440 300 470 V600 H0Z" fill="${p.cat}"/>`)}
      ${trai(k, `<g fill="${p.co}"><path d="M40 470 C42 420 46 400 48 392 L52 392 C50 410 48 440 46 470Z"/>${[0, 1, 2, 3, 4].map((i) => `<path d="M50 392 Q${30 + i * 10} ${372 + (i % 2) * 6} ${22 + i * 14} ${398 - (i % 3) * 4}" stroke="${p.co}" stroke-width="5" fill="none" stroke-linecap="round"/>`).join('')}</g>`)}
      ${dem ? lap(k, '<g fill="#ffd77a">' + Array.from({ length: 10 }, (_, i) => `<circle cx="${12 + i * 30}" cy="${452 + (i % 2) * 3}" r="1.6"/>`).join('') + '</g>') : ''}`,
    lung: {
      'br-cap': { nen: ['#2f9bd6', '#155e96'], ve: '<path d="M6 22 L94 42" stroke="#fff" stroke-width="4" stroke-linecap="round"/><rect x="34" y="44" width="34" height="28" rx="6" fill="#fff"/><path d="M51 32 V44" stroke="#fff" stroke-width="4"/><rect x="40" y="50" width="9" height="9" rx="2" fill="#155e96"/><rect x="53" y="50" width="9" height="9" rx="2" fill="#155e96"/>' },
      'br-vet': { nen: ['#3ab04a', '#1d6a2a'], ve: '<path d="M38 26 C56 14 74 26 70 44 C68 58 56 64 50 82 L44 82 C46 66 34 60 34 46 C34 38 34 30 38 26Z" fill="#fff"/><circle cx="58" cy="32" r="4" fill="#1d6a2a"/><path d="M68 36 L80 40 L68 44Z" fill="#fff"/>' }
    }
  },
  tr: {
    ngay: { troi: ['#ffb07a', '#ffd6a8', '#fff1dc'], dat: ['#e7b98a', '#d39a68', '#b87c4c'], kk: ['#e9473f', '#f2b33a', '#3a8fe0', '#4ab45a'], mt: '#fff3b0', day: '#b87c4c', bg: '#ffc596', lung: ['#e9473f', '#9a1f1a'] },
    dem: { troi: ['#120d34', '#2c1f5c', '#5a3a6e'], dat: ['#5a4258', '#46324a', '#36263c'], kk: ['#b83a3a', '#c99a32', '#2e6fb8', '#3a8c48'], mt: '#f3efd6', day: '#36263c', bg: '#22184a', lung: ['#a8302a', '#5a1210'] },
    // Máy tính: 3 quả to dập dềnh TẠI CHỖ trong cột giữa (`may`: [x, y] khổ 300 của cột giữa), 2 quả nhỏ vẫn trôi ngang cả khung làm nền
    dong: (p, dem) => [[200, 90, 16, 0, [200, 128]], [120, 150, 22, 1, [104, 178]], [250, 190, 12, 2], [60, 230, 14, 3, [250, 236]], [170, 250, 10, 0]].map(([x, y, r, c, mx], i) => ({
      id: `kk${i}`, lop: 'nen', x: 0, tinhX: x, y, kieu: 'troi', tu: -40, den: 340, giay: 120 + r * 3 + i * 9, nhap: 2 + r * 0.15,
      ...(mx ? { may: { lop: 'giua', kieu: 'nhap', x: mx[0], y: mx[1], tinhX: undefined, bien: 3 + r * .12, ngang: 6 + r * .3, giay: 6 + i * 1.3 } } : {}),
      svg: `<path d="M${-r} 0 A${r} ${r * 1.1} 0 1 1 ${r} 0 Q${r * .6} ${r * .9} ${r * .3} ${r * 1.3} H${-r * .3} Q${-r * .6} ${r * .9} ${-r} 0Z" fill="${p.kk[c]}"/><path d="M0 ${-r * 1.1} V${r * 1.3}" stroke="#fff" stroke-opacity=".35" stroke-width="${r * .25}"/><rect x="${-r * .28}" y="${r * 1.45}" width="${r * .56}" height="${r * .45}" rx="2" fill="#6b4226"/>${dem ? `<circle cx="0" cy="${r * 1.35}" r="${r * .22}" fill="#ffcf6a"/>` : ''}` })),
    ngang: true,
    ve: (p, dem, boDong = false, k = K300) => `${troi(p, k)}${dem ? lap(k, sao(40, 31)) : ''}
      ${boDong ? '' : datVat(CANH.tr.dong(p, dem))}
      ${nen(k, `<path d="M0 360 C40 330 70 350 110 336 C150 322 200 346 240 330 C270 320 290 334 300 330 V600 H0Z" fill="${p.dat[0]}"/>`)}
      ${lap(k, [[40, 360, 18, 70], [90, 372, 14, 56], [210, 356, 20, 80], [260, 370, 14, 60], [150, 380, 16, 64]].map(([x, y, w, h]) => `<path d="M${x - w} ${y + 20} C${x - w} ${y - h * .4} ${x - w * .4} ${y - h} ${x} ${y - h} C${x + w * .4} ${y - h} ${x + w} ${y - h * .4} ${x + w} ${y + 20}Z" fill="${p.dat[1]}"/><ellipse cx="${x}" cy="${y - h}" rx="${w * .55}" ry="${w * .3}" fill="${p.dat[2]}"/><rect x="${x - 3}" y="${y - h * .4}" width="6" height="8" rx="3" fill="${dem ? '#ffcf6a' : p.dat[2]}"/>`).join(''))}
      ${nen(k, `<path d="M0 430 C80 410 160 440 300 418 V600 H0Z" fill="${p.dat[2]}"/>`)}`,
    lung: {
      'tr-kk': { nen: ['#e9473f', '#9a1f1a'], ve: '<path d="M20 44 A30 32 0 1 1 80 44 Q70 62 60 70 H40 Q30 62 20 44Z" fill="#fff"/><path d="M50 12 V70" stroke="#9a1f1a" stroke-width="5" opacity=".3"/><rect x="40" y="76" width="20" height="13" rx="3" fill="#fff"/>' },
      'tr-den': { nen: ['#2c6fd0', '#173a86'], ve: '<path d="M50 8 V18" stroke="#fff" stroke-width="3"/><path d="M30 30 Q50 14 70 30 L76 58 Q50 76 24 58Z" fill="#fff"/><g fill="#173a86"><circle cx="40" cy="44" r="4"/><circle cx="50" cy="38" r="4"/><circle cx="60" cy="44" r="4"/><circle cx="50" cy="54" r="4"/></g><path d="M40 70 H60 L54 84 H46Z" fill="#fff"/>' }
    }
  },
  /* TRUNG QUỐC · VẠN LÝ TRƯỜNG THÀNH (chủ dự án đề xuất 02.12.2026): tường thành uốn theo sống núi + ba tháp canh. Công trình
     quân sự cổ, không tôn giáo, không tranh chấp. Đêm: cửa tháp sáng đèn. */
  cn: {
    ngay: { troi: ['#8fd3f4', '#c6ebf7', '#f1fbf4'], nui: ['#a9cfa4', '#6fa86a', '#4f8a4f'], tuong: '#c9a36b', bong: '#9c7a48', mt: '#fff6c8', day: '#4f8a4f', bg: '#a6dcf3', lung: ['#d6453a', '#8f1f18'] },
    dem: { troi: ['#0a1432', '#1b2d5e', '#34507a'], nui: ['#2a3f4c', '#1d3138', '#14252a'], tuong: '#6a5a48', bong: '#4a3e32', mt: '#f3efd6', day: '#14252a', bg: '#122650', lung: ['#a8302a', '#5a1210'] },
    // Chim bay ngang trời trên tường thành (03.12.2026) — hai đàn, mỗi đàn một chiều cao + tốc độ; đêm: bóng chim mờ.
    // NGƯỜI LEO TƯỜNG (chủ dự án: "làm gì đó di chuyển trên tường"): đi DỌC mặt tường (kiểu `duong` — đường gấp khúc lấy mẫu từ
    // chính đường cong của tường, nhô lên 9 đơn vị = mặt trên tường), một chiều rồi ra khỏi màn; đêm cầm đèn lồng.
    dong: (p, dem) => [
      ...[[0, '#d6453a', 95, false], [1, '#3a7bd5', 120, true], [2, '#f2b33a', 140, false]].map(([i, ao, giay, nguoc]) => ({
        id: `nguoi${i}`, lop: 'nen', tinh: false, x: 0, y: 0, kieu: 'duong', diem: matTuong, giay, nguoc,
        svg: `<g transform="scale(${nguoc ? -1.7 : 1.7} 1.7)"><path d="M-.9 0 L-.3 -2.6 M.9 0 L.3 -2.6" stroke="#4a3e32" stroke-width=".8" stroke-linecap="round"/><rect x="-1.3" y="-6.2" width="2.6" height="3.8" rx="1" fill="${ao}"/><circle cx="0" cy="-7.6" r="1.25" fill="#e8b98a"/>${dem ? '<path d="M1.4 -4.6 L2.6 -3.4" stroke="#4a3e32" stroke-width=".5"/><circle cx="2.8" cy="-2.6" r="1" fill="#ffcf6a"/><circle cx="2.8" cy="-2.6" r="2.6" fill="#ffcf6a" opacity=".25"/>' : ''}</g>`
      })),
      { id: 'chim0', lop: 'nen', tinh: false, x: 0, y: 150, kieu: 'troi', tu: -60, den: 700, giay: 60, nhap: 3, svg: dem ? '<g fill="none" stroke="#8a94c8" stroke-width="1.4" stroke-linecap="round"><path d="M0 0 Q3 -3 6 0 Q9 -3 12 0"/><path d="M16 -6 Q18.5 -8.5 21 -6 Q23.5 -8.5 26 -6"/><path d="M10 8 Q12 6 14 8 Q16 6 18 8"/></g>' : '<g fill="none" stroke="#3a4a3a" stroke-width="1.4" stroke-linecap="round"><path d="M0 0 Q3 -3 6 0 Q9 -3 12 0"/><path d="M16 -6 Q18.5 -8.5 21 -6 Q23.5 -8.5 26 -6"/><path d="M10 8 Q12 6 14 8 Q16 6 18 8"/></g>' },
      { id: 'chim1', lop: 'nen', tinh: false, x: 0, y: 205, kieu: 'troi', tu: 900, den: -300, giay: 85, nhap: 2.5, svg: `<g transform="scale(-.8 .8)">${dem ? '<g fill="none" stroke="#8a94c8" stroke-width="1.4" stroke-linecap="round"><path d="M0 0 Q3 -3 6 0 Q9 -3 12 0"/><path d="M16 -6 Q18.5 -8.5 21 -6 Q23.5 -8.5 26 -6"/><path d="M10 8 Q12 6 14 8 Q16 6 18 8"/></g>' : '<g fill="none" stroke="#3a4a3a" stroke-width="1.4" stroke-linecap="round"><path d="M0 0 Q3 -3 6 0 Q9 -3 12 0"/><path d="M16 -6 Q18.5 -8.5 21 -6 Q23.5 -8.5 26 -6"/><path d="M10 8 Q12 6 14 8 Q16 6 18 8"/></g>'}</g>` }
    ],
    ngang: true,
    ve: (p, dem, boDong = false, k = K300) => {
      // Tháp canh đứng TRÊN tường: tường giãn theo bề ngang (lớp nền) → tháp dời theo x đã giãn, KHÔNG giãn hình
      const thap = [[58, 342], [150, 312], [244, 292]].map(([x, y]) => [k.W === 300 ? x : x * k.W / 300, y]);
      return `${troi(p, k)}${dem ? lap(k, sao(40, 41)) + may(80, 110, 18, true) : may(70, 108, 20) + may(150, 66, 12)}
      ${nen(k, `<path d="M0 300 L40 252 L84 284 L136 226 L186 270 L232 238 L300 282 V420 H0Z" fill="${p.nui[0]}"/>
      <path d="M0 384 C60 334 100 300 150 320 C200 340 236 292 300 302 V600 H0Z" fill="${p.nui[1]}"/>
      <path d="M0 376 C60 326 100 292 150 312 C200 332 236 284 300 294" stroke="${p.bong}" stroke-width="11" fill="none"/>
      <path d="M0 372 C60 322 100 288 150 308 C200 328 236 280 300 290" stroke="${p.tuong}" stroke-width="8" fill="none"/>
      <path d="M0 366 C60 316 100 282 150 302 C200 322 236 274 300 284" stroke="${p.tuong}" stroke-width="4" stroke-dasharray="4 4" fill="none"/>`)}
      ${thap.map(([x, y]) => `<g transform="translate(${x} ${y})"><rect x="-11" y="-26" width="22" height="30" fill="${p.tuong}"/><rect x="4" y="-26" width="7" height="30" fill="${p.bong}" opacity=".3"/><g fill="${p.tuong}"><rect x="-12" y="-32" width="5" height="6"/><rect x="-3" y="-32" width="6" height="6"/><rect x="7" y="-32" width="5" height="6"/></g><path d="M-4 4 V-6 A4 4 0 0 1 4 -6 V4Z" fill="${dem ? '#ffcf6a' : p.bong}"/><rect x="-7" y="-20" width="4" height="5" rx="1" fill="${dem ? '#ffcf6a' : p.bong}"/><rect x="3" y="-20" width="4" height="5" rx="1" fill="${dem ? '#ffcf6a' : p.bong}"/></g>`).join('')}
      ${nen(k, `<path d="M0 470 C90 430 200 462 300 440 V600 H0Z" fill="${p.nui[2]}"/>`)}`;
    },
    lung: {
      'cn-thanh': { nen: ['#d6453a', '#8f1f18'], ve: '<g fill="#fff"><rect x="22" y="34" width="56" height="50" rx="3"/><rect x="20" y="22" width="11" height="12"/><rect x="44.5" y="22" width="11" height="12"/><rect x="69" y="22" width="11" height="12"/></g><path d="M42 84 V64 A8 8 0 0 1 58 64 V84Z" fill="#8f1f18"/>' },
      'cn-den': { nen: ['#e8a33a', '#a8621a'], ve: '<path d="M50 6 V16" stroke="#fff" stroke-width="3"/><rect x="38" y="16" width="24" height="7" rx="2" fill="#fff"/><ellipse cx="50" cy="48" rx="30" ry="26" fill="#fff"/><rect x="38" y="72" width="24" height="7" rx="2" fill="#fff"/><path d="M44 79 V92 M50 79 V94 M56 79 V92" stroke="#fff" stroke-width="2.5"/><path d="M50 24 V72 M36 28 Q26 48 36 68 M64 28 Q74 48 64 68" stroke="#a8621a" stroke-width="2.5" fill="none" opacity=".45"/>' }
    }
  },
  /* MEXICO · GUANAJUATO: đồi phố nhà nhiều màu + dây cờ giấy papel picado. Chỉ nhà ở — không vẽ nhà thờ/vương cung (luật tránh
     tôn giáo). Dây cờ ở bên TRÁI để không đè mặt trời/trăng (87%). Đêm: cửa sổ sáng đèn. */
  mx: {
    ngay: { troi: ['#6cc3f0', '#b4e2f7', '#fff3dc'], doi: '#c9a27a', nha: ['#f6cf6a', '#ef8a66', '#7cc0e4', '#8ad6ac', '#f39cbc', '#f8b486', '#ada2ec'], cua: '#6b4a3a', dat: '#a8794e', mt: '#fff2a6', day: '#a8794e', bg: '#8fd0f2', lung: ['#ee6c9a', '#a8285a'] },
    dem: { troi: ['#120f3a', '#2a2464', '#4a3c7a'], doi: '#3e3048', nha: ['#8f7a3a', '#8a3a26', '#2f6688', '#3a7a5c', '#8a4a66', '#8f603e', '#4f4a8a'], cua: '#ffcf6a', dat: '#2e2436', mt: '#f3efd6', day: '#2e2436', bg: '#1c1850', lung: ['#a83a6a', '#5a1234'] },
    // Dây cờ papel picado PHẤT PHƠ (03.12.2026): mỗi lá cờ lắc quanh điểm treo trên dây (kiểu `lac`) + một đàn chim bay ngang
    // + bóng bay (ngày) / đèn trời (đêm) bay lên (04.12.2026)
    dong: (p, dem) => {
      const co = ['#e4572e', '#f2c14e', '#3fa7d6', '#59cd90', '#ee6c9a', '#8a7be0'];
      return [
        ...Array.from({ length: 8 }, (_, i) => {
          const t = (i + .5) / 8, x = -4 + 180 * t, y = 150 + 92 * t * (1 - t) * 1.1 - 10 * t;
          return { id: `co${i}`, lop: 'trai', may: { lop: 'giua' }, x, y, kieu: 'lac', bien: 7, giay: 2.6 + (i % 3) * .5,
            svg: `<path d="M-9 0 H9 V16 L6 20 L3 16 L0 20 L-3 16 L-6 20 L-9 16Z" fill="${co[i % co.length]}" opacity="${dem ? .7 : .95}"/>` };
        }),
        // BÓNG BAY (ngày) / ĐÈN TRỜI globo de cantoya (đêm) rời phố bay lên rồi ra khỏi mép trên (04.12.2026) — mờ vào lúc rời mái nhà
        ...(dem
          ? [[70, 96, 14], [168, 112, -12], [246, 84, 10]].map(([x, giay, gio], i) => ({ id: `den${i}`, tinh: false, x, y: 440, kieu: 'troi', tu: 0, den: gio, tuY: 0, denY: -430, giay, nhap: .8, phai: true,
            svg: '<g transform="scale(1.2)"><circle r="11" cy="-2" fill="#ffb84a" opacity=".22"/><path d="M-5.5 -7 Q-7.5 1 -4 6 H4 Q7.5 1 5.5 -7 Q0 -11.5 -5.5 -7Z" fill="#ffcf6a"/><path d="M-3 -6 Q-4 1 -2 5" stroke="#ffe9a8" stroke-width="1.2" fill="none" opacity=".8"/><ellipse cy="6" rx="2.6" ry="1.4" fill="#fff6c8"/></g>' }))
          : [[228, 58, 26, [co[4], co[1], co[2]]], [140, 72, 18, [co[3], co[0], co[5]]]].map(([x, giay, gio, m], i) => ({ id: `bong${i}`, tinh: false, x, y: 430, kieu: 'troi', tu: 0, den: gio, tuY: 0, denY: -420, giay, nhap: 1.2, phai: true,
            svg: `<g transform="scale(1.35)"><g stroke="#6b5a4a" stroke-width=".6" fill="none"><path d="M0 0 Q-3 -9 -5 -15"/><path d="M0 0 Q1 -10 2 -19"/><path d="M0 0 Q4 -8 7 -13"/><path d="M0 0 Q-1 5 1 9"/></g>${[[-5, -20, m[0]], [7, -18, m[2]], [2, -24, m[1]]].map(([bx, by, c]) => `<ellipse cx="${bx}" cy="${by}" rx="4.3" ry="5.3" fill="${c}"/><ellipse cx="${bx - 1.4}" cy="${by - 2}" rx="1.1" ry="1.7" fill="#fff" opacity=".55"/>`).join('')}</g>` }))),
        ...(dem ? [] : [{ id: 'chim', lop: 'nen', tinh: false, x: 0, y: 118, kieu: 'troi', tu: 700, den: -80, giay: 70, nhap: 3, svg: `<g transform="scale(-1 1)"><g fill="none" stroke="#5a3a2a" stroke-width="1.4" stroke-linecap="round"><path d="M0 0 Q3 -3 6 0 Q9 -3 12 0"/><path d="M16 -6 Q18.5 -8.5 21 -6 Q23.5 -8.5 26 -6"/><path d="M10 8 Q12 6 14 8 Q16 6 18 8"/></g></g>` }])
      ];
    },
    ngang: true,
    ve: (p, dem, boDong = false, k = K300) => {
      // Phố nhà sinh theo luật → khổ rộng chỉ cần chạy vòng tới hết bề ngang; độ dốc đồi tính theo tâm khổ (khổ 300: y như cũ)
      let nha = '';
      for (let h = 0; h < 4; h++) {
        const y0 = 318 + h * 38;
        for (let i = 0, x = -8 + (h % 2) * 14; x < k.W; i++) {
          const w = 26 + ((h * 7 + i * 5) % 3) * 5, cao = 26 + ((h + i * 3) % 3) * 5, mau = p.nha[(h * 3 + i * 2) % p.nha.length];
          const y = y0 - cao + Math.round(Math.abs(x + w / 2 - k.W / 2) * (h < 1 ? .2 : .06) * 300 / k.W);
          nha += `<rect x="${x}" y="${y}" width="${w}" height="${cao + 40}" fill="${mau}"/><rect x="${x + w / 2 - 4}" y="${y + 9}" width="8" height="10" rx="4" fill="${p.cua}" opacity="${dem ? ((h + i) % 3 ? 1 : .35) : .45}"/>`;
          x += w + 1;
        }
      }
      const co = ['#e4572e', '#f2c14e', '#3fa7d6', '#59cd90', '#ee6c9a', '#8a7be0'];
      return `${troi(p, k)}${dem ? lap(k, sao(40, 53)) : ''}
      ${nen(k, `<path d="M0 322 C70 268 220 258 300 302 V600 H0Z" fill="${p.doi}"/>`)}
      ${nha}
      ${giua(k, `<path d="M-4 150 Q80 196 176 160" stroke="${dem ? '#8a86b8' : '#6b5a4a'}" stroke-width="1.4" fill="none"/>`)}
      ${boDong ? '' : datVat(CANH.mx.dong(p, dem))}
      ${nen(k, `<path d="M0 482 C100 466 200 486 300 470 V600 H0Z" fill="${p.dat}"/>`)}`;
    },
    lung: {
      'mx-co': { nen: ['#ee6c9a', '#a8285a'], ve: '<path d="M18 10 H82 V70 L76 82 L69 70 L62 82 L56 70 L50 82 L44 70 L38 82 L31 70 L24 82 L18 70Z" fill="#fff"/><g fill="#a8285a" opacity=".55"><circle cx="50" cy="36" r="9"/><path d="M30 24 l5 5 -5 5 -5 -5Z M70 24 l5 5 -5 5 -5 -5Z M30 50 l5 5 -5 5 -5 -5Z M70 50 l5 5 -5 5 -5 -5Z"/></g>' },
      'mx-xr': { nen: ['#3ab04a', '#1d6a2a'], ve: '<g fill="#fff"><rect x="40" y="12" width="20" height="78" rx="10"/><path d="M40 56 H28 A8 8 0 0 1 20 48 V30 A6 6 0 0 1 32 30 V44 H40Z"/><path d="M60 46 H70 A8 8 0 0 0 78 38 V24 A6 6 0 0 0 66 24 V34 H60Z"/></g>' }
    }
  },
  /* THÁI LAN · CHỢ NỔI (03.12.2026, ứng viên đã chọn từ 02.12): kênh nước, nhà sàn gỗ mái dốc hai bên bờ, dừa, thuyền gỗ chở trái
     cây với người bán đội nón lá rộng vành. Không vẽ chùa (luật tránh tôn giáo). Nhà + dừa cao để ở bên TRÁI, phía phải thấp để
     khỏi đè mặt trời/trăng (87%). Đêm: cửa sổ + dây đèn sáng, mặt nước có vệt phản chiếu. */
  th: {
    ngay: { troi: ['#78c6f0', '#bde6f6', '#fff0d2'], nuoc: ['#5fae8c', '#2f7a6a'], go: '#9a5a32', mai: '#b8452e', bo: '#5e9c4a', la: '#3f8a3a', ghe: '#7a4424', mt: '#fff2a6', day: '#2f7a6a', bg: '#9ad6f2', lung: ['#f08a2e', '#a8481a'] },
    dem: { troi: ['#0c1638', '#1f2f64', '#3e4c80'], nuoc: ['#1c3c4c', '#0e2230'], go: '#4e3226', mai: '#6e2a24', bo: '#1e3a2a', la: '#1a3424', ghe: '#3a2418', mt: '#f3efd6', day: '#0e2230', bg: '#16285a', lung: ['#b8601e', '#5e2a0c'] },
    dong: (p, dem) => {
      const qua = ['#f5a623', '#e94e3c', '#f7d23e', '#7cc24a', '#9b5bd0'];
      const thuyen = (s, k) => `<g transform="scale(${s})"><path d="M-34 -3 Q-18 9 0 9 Q18 9 34 -3 Q22 13 0 13 Q-22 13 -34 -3Z" fill="${p.ghe}"/><path d="M-34 -3 Q0 5 34 -3" stroke="${dem ? '#6a4630' : '#a8683e'}" stroke-width="2" fill="none"/>${[-22, -15, -8, 12, 19, 26].map((dx, i) => `<circle cx="${dx}" cy="${-1 - (i % 2) * 3}" r="3.6" fill="${qua[(i + k) % qua.length]}" opacity="${dem ? .75 : 1}"/>`).join('')}<rect x="-2" y="-17" width="8" height="15" rx="3" fill="${['#3a7bd5', '#e05a8a', '#2fa57a'][k % 3]}"/><circle cx="2" cy="-20" r="3.4" fill="#c98a5e"/><path d="M-9 -21 H13 L6 -27 H-2Z" fill="${dem ? '#9a8458' : '#e8c27a'}"/><path d="M8 -12 L18 6" stroke="${p.go}" stroke-width="1.8"/></g>`;
      // Thuyền chợ nổi: trôi MỘT CHIỀU dọc kênh rồi ra khỏi màn (chủ dự án: không đưa đi đưa lại), mỗi chiếc một nhịp, dập dềnh
      return [
        { id: 't0', lop: 'nen', x: 0, tinhX: 205, y: 362, kieu: 'troi', tu: -40, den: 340, giay: 70, nhap: .8, svg: thuyen(.7, 0) },
        { id: 't1', lop: 'nen', x: 0, tinhX: 62, y: 378, kieu: 'troi', tu: -50, den: 350, giay: 55, nhap: 1, svg: thuyen(1, 1) },
        { id: 't2', lop: 'nen', x: 0, tinhX: 170, y: 394, kieu: 'troi', tu: 350, den: -50, giay: 62, nhap: 1, svg: `<g transform="scale(-1 1)">${thuyen(.92, 2)}</g>` }
      ];
    },
    ngang: true,
    ve: (p, dem, boDong = false, k = K300) => {
      const sang = dem ? '#ffcf6a' : '#5a3420';
      const dua = (x, y, h, lech) => `<path d="M${x} ${y} Q${x + lech * .5} ${y - h * .5} ${x + lech} ${y - h}" stroke="${p.go}" stroke-width="4" fill="none" stroke-linecap="round"/>${[[-26, 6], [-18, -10], [0, -14], [18, -10], [26, 6]].map(([dx, dy]) => `<path d="M${x + lech} ${y - h} Q${x + lech + dx * .6} ${y - h + dy - 8} ${x + lech + dx} ${y - h + dy + 6}" stroke="${p.la}" stroke-width="5" fill="none" stroke-linecap="round"/>`).join('')}`;
      const nha = (x, y, s, lat = 1) => `<g transform="translate(${x} ${y}) scale(${s * lat} ${s})"><g stroke="${p.go}" stroke-width="3"><line x1="-26" y1="0" x2="-26" y2="34"/><line x1="0" y1="0" x2="0" y2="34"/><line x1="26" y1="0" x2="26" y2="34"/></g><rect x="-34" y="-3" width="68" height="6" fill="${p.go}"/><rect x="-28" y="-36" width="56" height="34" fill="${p.go}" opacity=".85"/><g fill="${sang}"><rect x="-20" y="-28" width="10" height="12" rx="1"/><rect x="10" y="-28" width="10" height="12" rx="1"/></g><path d="M-40 -34 L0 -78 L40 -34Z" fill="${p.mai}"/><path d="M-40 -34 L-46 -40 M40 -34 L46 -40 M0 -78 L-3 -86" stroke="${p.mai}" stroke-width="3" stroke-linecap="round"/></g>`;
      const qua = ['#f5a623', '#e94e3c', '#f7d23e', '#7cc24a', '#9b5bd0'];
      const thuyen = (x, y, s, k) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-34 -3 Q-18 9 0 9 Q18 9 34 -3 Q22 13 0 13 Q-22 13 -34 -3Z" fill="${p.ghe}"/><path d="M-34 -3 Q0 5 34 -3" stroke="${dem ? '#6a4630' : '#a8683e'}" stroke-width="2" fill="none"/>${[-22, -15, -8, 12, 19, 26].map((dx, i) => `<circle cx="${dx}" cy="${-1 - (i % 2) * 3}" r="3.6" fill="${qua[(i + k) % qua.length]}" opacity="${dem ? .75 : 1}"/>`).join('')}<rect x="-2" y="-17" width="8" height="15" rx="3" fill="${['#3a7bd5', '#e05a8a', '#2fa57a'][k % 3]}"/><circle cx="2" cy="-20" r="3.4" fill="#c98a5e"/><path d="M-9 -21 H13 L6 -27 H-2Z" fill="${dem ? '#9a8458' : '#e8c27a'}"/><path d="M8 -12 L18 6" stroke="${p.go}" stroke-width="1.8"/></g>`;
      // Khổ rộng: cụm dừa + nhà lớn bám TRÁI, hai nhà nhỏ + dừa thấp bám PHẢI; bờ và nước giãn; sóng lặp
      return `${troi(p, k)}${dem ? lap(k, sao(36, 61)) + may(70, 112, 18, true) : may(60, 104, 20) + may(150, 66, 12)}
      ${k.W === 300 ? `${dua(96, 330, 120, 10)}${dua(126, 330, 92, -8)}${dua(236, 330, 70, 6)}` : `${giua(k, dua(96, 330, 120, 10) + dua(126, 330, 92, -8) + dua(236, 330, 70, 6))}${phai(k, dua(236, 330, 70, 6))}`}
      ${nen(k, `<path d="M0 312 C40 300 90 306 150 318 C200 326 250 316 300 320 V346 H0Z" fill="${p.bo}"/>`)}
      ${k.W === 300 ? `${nha(44, 300, 1)}${nha(196, 314, .62)}${nha(262, 318, .55, .9)}` : `${giua(k, nha(44, 300, 1) + nha(196, 314, .62) + nha(262, 318, .55, .9))}${phai(k, nha(262, 318, .55, .9))}`}
      ${nen(k, '<rect y="338" width="300" height="262" fill="url(#n)"/>')}
      ${lap(k, `<g stroke="#fff" stroke-opacity="${dem ? .16 : .3}" stroke-width="2" stroke-linecap="round"><line x1="20" y1="372" x2="70" y2="372"/><line x1="180" y1="392" x2="250" y2="392"/><line x1="40" y1="432" x2="110" y2="432"/><line x1="200" y1="470" x2="270" y2="470"/></g>`)}
      ${dem ? giua(k, `<path d="M0 262 Q60 284 120 272" stroke="#8a86b8" stroke-width="1.2" fill="none"/><g fill="#ffcf6a">${Array.from({ length: 7 }, (_, i) => { const t = (i + .5) / 7; return `<circle cx="${120 * t}" cy="${262 + 40 * t * (1 - t) + 10 * t}" r="2.4"/>`; }).join('')}</g><g stroke="#ffcf6a" stroke-opacity=".35" stroke-width="2" stroke-linecap="round"><line x1="30" y1="350" x2="58" y2="350"/><line x1="36" y1="358" x2="52" y2="358"/></g>`) : ''}
      ${boDong ? '' : datVat(CANH.th.dong(p, dem))}`;
    },
    lung: {
      'th-voi': { nen: ['#2f9a8a', '#145a50'], ve: '<g fill="#fff"><ellipse cx="56" cy="50" rx="27" ry="20"/><circle cx="30" cy="42" r="15"/><path d="M19 48 Q12 66 20 82 L27 81 Q21 66 28 52Z"/><rect x="37" y="60" width="10" height="24" rx="4"/><rect x="63" y="60" width="10" height="24" rx="4"/><path d="M82 46 Q92 52 88 64" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/></g><path d="M34 30 Q48 32 46 52 Q38 56 33 48Z" fill="#145a50" opacity=".35"/><circle cx="26" cy="38" r="2.4" fill="#145a50"/>' },
      'th-thuyen': { nen: ['#f08a2e', '#a8481a'], ve: '<path d="M8 60 Q30 76 50 76 Q70 76 92 60 Q76 84 50 84 Q24 84 8 60Z" fill="#fff"/><g fill="#fff"><circle cx="24" cy="62" r="6"/><circle cx="36" cy="58" r="6"/><circle cx="70" cy="58" r="6"/><rect x="45" y="36" width="12" height="22" rx="4"/><circle cx="51" cy="31" r="5"/></g><path d="M34 26 H68 L58 16 H44Z" fill="#fff"/>' }
    }
  }
};

/* Khung nhìn ĐỦ 300×600 (tỉ lệ gần màn điện thoại): bản cắt 90 đơn vị trời (0 90 300 510) làm màn dọc phải phóng to ~1,6 lần —
   mặt trời khổng lồ, mây mất mép (ảnh soát 02.12.2026). Neo trên + phủ kín: màn dài hơn thì chỉ hụt chút mép trái/phải.
   Dời cả cảnh LÊN 70 đơn vị (khung bắt đầu ở y=70): danh thắng nằm trên cụm nút trang chủ (thuyền Hạ Long từng bị nút Chiến dịch
   che); phần dưới đáy hụt được phủ bằng màu chân cảnh (`day`), vốn nằm sau các nút. */
const svg = (body, day = '#000', k = K300) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 70 ${k.W} 600" preserveAspectRatio="xMidYMin slice"><rect y="560" width="${k.W}" height="140" fill="${day}"/>${body.replace(/\s*\n\s*/g, '')}</svg>`;
const uri = (s) => `url("data:image/svg+xml,${encodeURIComponent(s).replace(/'/g, '%27').replace(/\(/g, '%28').replace(/\)/g, '%29')}")`;

if (import.meta.url === `file://${process.argv[1]}`) {
  let css = `/* SINH TỰ ĐỘNG bởi tools/canh-quoc-gia.mjs — ĐỪNG SỬA TAY. Hình nền theo quốc gia (lib/canh.ts CANH_QG, mở cho mọi người 1.11.79). */\n`;
  const dongRa = {};
  for (const [nuoc, c] of Object.entries(CANH)) {
    const id = `qg-${nuoc}`;
    // Ảnh bản ngày khai MỘT lần (biến --anh-qg-*), nền ngày + ô xem trước cùng dùng — bớt ~1/3 dung lượng CSS
    // Nền: KHÔNG vẽ vật động (lớp VatDong.vue vẽ thay, cùng viewBox). Ô xem trước ở bảng chọn: vẽ đủ vật ở vị trí tĩnh.
    const coDong = !!c.dong;
    css += `:root { --anh-${id}: ${uri(svg(c.ve(c.ngay, false, coDong), c.ngay.day))}; }\n`;
    if (coDong) css += `:root { --anh-xem-${id}: ${uri(svg(c.ve(c.ngay, false, false), c.ngay.day))}; }\n`;
    if (coDong) dongRa[id] = { ngay: c.dong(c.ngay, false).map((v) => vatTheoKho(v, K300)), dem: c.dong(c.dem, true).map((v) => vatTheoKho(v, K300)) };
    /* KHỔ NGANG cho máy tính (cảnh khai `ngang: true` + đánh dấu lớp): ảnh `--anh-canh-ngang` + vật động đã dời theo lớp.
       Luật trong khung máy tính (`data-may`) THẮNG luật kéo-lên chung ở may-tinh.css nhờ lặp [data-canh] (độ đặc cao hơn). */
    if (c.ngang) {
      const kN = { W: W_NGANG };
      if (coDong) dongRa[id].ngang = { W: W_NGANG, ngay: c.dong(c.ngay, false).map((v) => vatTheoKho(v, kN)), dem: c.dong(c.dem, true).map((v) => vatTheoKho(v, kN)) };
      for (const dem of [false, true]) {
        const p = dem ? c.dem : c.ngay;
        const sel = `:root[data-skin='keo'][data-may]${dem ? "[data-theme='dark']" : ''}[data-canh='${id}'][data-canh]`;
        css += `${sel} #app {\n  background: var(--thien-the), ${uri(svg(c.ve(p, dem, coDong, kN), p.day, kN))} center top / cover no-repeat, ${dem ? 'rgba(16, 24, 66, .3)' : 'rgba(255, 255, 255, .12)'};\n}\n`;
      }
      css += `:root[data-skin='keo'][data-may][data-canh='${id}'][data-canh] .vat-dong { top: 0; height: 100%; }\n`;
    }
    for (const dem of [false, true]) {
      const p = dem ? c.dem : c.ngay;
      const sel = `:root[data-skin='keo']${dem ? "[data-theme='dark']" : ''}[data-canh='${id}']`;
      css += `${sel} {\n  --bg: ${p.bg};\n  --canh-troi: linear-gradient(${p.troi.join(', ')});\n  --canh-doi: none;\n  --anh-canh: ${dem ? uri(svg(c.ve(p, dem, coDong), p.day)) : `var(--anh-${id})`};\n  --canh-deco: var(--thien-the), var(--anh-canh) center top / cover no-repeat;\n  --nen-man: linear-gradient(${p.troi[0]}, ${p.troi[2]});\n  --card-back: linear-gradient(155deg, ${p.lung[0]}, ${p.lung[1]});\n  --quat-vien: 3px solid #fff;\n}\n`;
    }
    css += `:root[data-skin='keo'][data-canh='${id}'] .la-quat { display: none; }\n`;
    // Ô xem trước ở bảng chọn hình nền (ChonHinhNen) — bản ngày
    css += `.hn .anh.${id} { background: var(${coDong ? `--anh-xem-${id}` : `--anh-${id}`}) center 30% / cover no-repeat; }\n.hn .anh.${id} i { display: none; }\n`;
    // Mặt lưng: hình trắng giữa lá + màu lưng riêng từng mặt (đặt trên <html> = mặt của cả ván, trên từng lá = lá đó)
    for (const [ma, l] of Object.entries(c.lung)) {
      css += `:root[data-skin='keo'] { --lg-${ma}: ${uri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 96">${l.ve}</svg>`)}; }\n`;
      css += `[data-lung='${ma}'] { --lung-hinh: var(--lg-${ma}); --lung-co: 46%; }\n`;
      css += `:root[data-skin='keo'][data-lung='${ma}'], :root[data-skin='keo'][data-theme='dark'][data-lung='${ma}'], .la-nho-lung[data-lung='${ma}'] { --card-back: linear-gradient(155deg, ${l.nen[0]}, ${l.nen[1]}); }\n`;
    }
  }
  const ra = new URL('../apps/web/src/styles/skins/keo-canh-qg.css', import.meta.url);
  writeFileSync(ra, css);
  // Dữ liệu vật động cho app (VatDong.vue) — ngày/đêm mỗi cảnh: vị trí gốc, kiểu chuyển động, SVG của vật (vẽ ở gốc toạ độ)
  const raDong = new URL('../apps/web/src/lib/vat-dong-data.ts', import.meta.url);
  writeFileSync(raDong, `/* SINH TỰ ĐỘNG bởi tools/canh-quoc-gia.mjs — ĐỪNG SỬA TAY. Vật chuyển động trên hình nền quốc gia (VatDong.vue). */\n`
    + `import type { Vat } from './vat-dong';\n`
    + `export const VAT_DONG: Record<string, { ngay: Vat[]; dem: Vat[]; ngang?: { W: number; ngay: Vat[]; dem: Vat[] } }> = ${JSON.stringify(dongRa)};\n`);
  console.log('✓', raDong.pathname, Math.round(JSON.stringify(dongRa).length / 1024), 'KB');
  console.log('✓', ra.pathname, Math.round(css.length / 1024), 'KB');
}
