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
      // Tượng Nữ thần Tự do
      'us-tudo': { nen: ['#2fb59a', '#126b5c'], ve: '<g fill="#fff"><path d="M30 2c3.5 3 4.5 6.5 2.5 10h-5c-2-3.5-1-7 2.5-10z"/><path d="M26.5 12h7l-1 3h-5z"/><path d="M28 15h4l12 16-4.5 3z"/><path d="M41.6 22.2L36.6 19.6L42.1 20.7zM42.2 20.5L38.7 16.1L43.3 19.4zM43.5 19.3L42 13.8L45 18.6zM45.2 18.6L46 13L46.8 18.6zM47 18.6L50 13.8L48.5 19.3zM48.7 19.4L53.3 16.1L49.8 20.5zM49.9 20.7L55.4 19.6L50.4 22.2z"/><circle cx="46" cy="24" r="4.5"/><path d="M39 29h15l4 25H35z"/><path d="M55 35l6-2 3.5 12-6 2z" opacity=".8"/><path d="M34 54h26v3H34z"/><path d="M37.5 57h19v20h-19z"/><path d="M43 61h8v9h-8z" fill="#000" opacity="0.18"/><path d="M32 77h30v5H32zM27 82h40v6H27z"/></g>' },
      // Cầu Cổng Vàng
      'us-cong': { nen: ['#ef6a3c', '#a32a17'], ve: '<g fill="#fff"><path fill-rule="evenodd" d="M23 84L24.4 16h7.2L33 84z M26.6 22h2.8v8h-2.8z M26.4 34h3.2v9h-3.2z M26.2 47h3.6v11h-3.6z"/><path d="M24 13.5h8v2.5h-8z"/><path fill-rule="evenodd" d="M67 84L68.4 16h7.2L77 84z M70.6 22h2.8v8h-2.8z M70.4 34h3.2v9h-3.2z M70.2 47h3.6v11h-3.6z"/><path d="M68 13.5h8v2.5h-8z"/><path d="M0 60h100v4H0z"/></g><g fill="none" stroke="#fff" stroke-linecap="round"><path stroke-width="2" d="M0 52Q16 42 28 17Q50 99 72 17Q84 42 100 52"/><path stroke-width="1" d="M36 41v19M42 52v8M58 52v8M64 41v19M14 44v16M86 44v16"/></g><g fill="#fff"><path d="M0 90c12-3 25-3 37 0s25 3 37 0 20-2 26 0v6H0z" opacity=".55"/></g>' },
      // Tòa nhà Empire State
      'us-empire': { nen: ['#5560e0', '#232a8a'], ve: '<g fill="#fff"><path d="M49.2 0h1.6v9h-1.6z"/><path d="M46.5 8h7v8h-7z"/><path d="M43 15h14v6H43z"/><path d="M40 20h20v7H40z"/><path d="M36 26h28v56H36z"/><path d="M30 60h40v22H30z"/><path d="M26 80h48v8H26z"/><path d="M40 30h1.6v48H40zM45 30h1.6v48H45zM50 30h1.6v48H50zM55 30h1.6v48H55zM59.5 30h1.6v48h-1.6z" fill="#000" opacity="0.18"/></g>' },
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
      // Vịnh Hạ Long
      'vn-halong': { nen: ['#1fa59a', '#0e5e63'], ve: '<g fill="#fff"><path d="M5 72l2-5c-2-8-1-20 1-28 1-6 3-8 5-7l2-5c2-2 4 1 5 4 2-2 5 0 6 6 2 8 1 20 0 28l2 7z" opacity=".85"/><path d="M64 72l2-7c-1-10 0-22 3-30l2-7c1-3 4-3 5 0l2-4c2-2 5 0 6 6 3 8 4 20 2 30l2 12z" opacity=".75"/><path d="M88 72c1-6 2-12 5-14 3 2 4 8 4 14z" opacity=".5"/><path d="M46.5 30v38h-11c0-14 3-28 11-38z"/><path d="M53.5 38v30h9c0-11-3-22-9-30z"/><path d="M38.5 44h8v1.2h-8zM36.8 52h9.7v1.2h-9.7zM35.8 60h10.7v1.2H35.8zM53.5 50h6v1.2h-6zM53.5 58h8v1.2h-8z" fill="#000" opacity="0.25"/><path d="M46.5 28h1.5v42h-1.5zM53.5 36h1.2v34h-1.2z"/><path d="M30 68h40l5-4c0 5-3 10-10 10H36c-4 0-6-2-6-6z"/><path d="M0 90c12-3 25-3 37 0s25 3 37 0 20-2 26 0v6H0z" opacity=".55"/></g>' },
      // Chùa Một Cột
      'vn-motcot': { nen: ['#e3a72a', '#9a5d08'], ve: '<g fill="#fff"><circle cx="50" cy="9.5" r="3"/><path d="M40.5 14.5c0-3 2-5 4.5-4.5-1.2.8-1.8 2.2-1.5 4.5zM59.5 14.5c0-3-2-5-4.5-4.5 1.2.8 1.8 2.2 1.5 4.5z"/><path d="M37 14h26v3.5H37z"/><path d="M37 17.5h26Q66 28 73 30c3 .5 6-.5 8-3.5-1 5-4.5 7.5-9.5 7.5H28.5c-5 0-8.5-2.5-9.5-7.5 2 3 5 4 8 3.5Q34 28 37 17.5z"/><path d="M34 34h32v14H34z"/><path d="M37 36.5h1.6v10H37zM41 36.5h1.6v10H41zM45 36.5h1.6v10H45zM53.4 36.5h1.6v10h-1.6zM57.4 36.5h1.6v10h-1.6zM61.4 36.5h1.6v10h-1.6zM49 36.5h2v10h-2z" fill="#000" opacity="0.2"/><path d="M29 48h42v4H29zM27 52h46v3.5H27z"/><path d="M44 68L28 55.5h5.5L47 66zM56 68L72 55.5h-5.5L53 66zM47 67l-8-11.5h4l6 10.5zM53 67l8-11.5h-4l-6 10.5z"/><path d="M33 59h34v2H33z"/><path d="M44 66h12l1 20H43z"/><path d="M73 55H76.3V59.4H79.6V63.8H82.9V68.2H86.2V72.6H89.5V77H92.8V81.4H96.1V85.8H90L73 62z"/><path d="M2 85.5h96v3H2z" opacity=".85"/><ellipse cx="18" cy="84" rx="6" ry="1.6" opacity=".8"/><ellipse cx="30" cy="84.5" rx="4" ry="1.2" opacity=".8"/><path d="M0 90c12-3 25-3 37 0s25 3 37 0 20-2 26 0v6H0z" opacity=".55"/></g>' },
      // Hồ Gươm – Tháp Rùa
      'vn-thaprua': { nen: ['#4fa3d8', '#1f5c95'], ve: '<g fill="#fff"><circle cx="50" cy="9" r="1.6"/><path d="M45 19c0-5 2-8 5-9 3 1 5 4 5 9z"/><path d="M42 19h16v3H42z"/><path d="M44 22h12v11H44z"/><path d="M50 25.4a2.6 2.6 0 1 0 .01 0z" fill="#000" opacity="0.25"/><path d="M37 33h26v3H37z"/><path d="M40 36h20v13H40z"/><path d="M43.5 49v-5a2.5 2.5 0 0 1 5 0v5zM51.5 49v-5a2.5 2.5 0 0 1 5 0v5z" fill="#000" opacity="0.25"/><path d="M33 49h34v3H33z"/><path d="M36 52h28v18H36z"/><path d="M39.5 70v-8a3 3 0 0 1 6 0v8zM47 70v-8a3 3 0 0 1 6 0v8zM54.5 70v-8a3 3 0 0 1 6 0v8z" fill="#000" opacity="0.25"/><path d="M16 80c8-9 60-9 70 0z"/><path d="M75 74h2v-8h-2z"/><circle cx="76" cy="61" r="5.5"/><circle cx="71.5" cy="64" r="3.5"/><path d="M14 80h74v2H14z"/><path d="M0 90c12-3 25-3 37 0s25 3 37 0 20-2 26 0v6H0z" opacity=".55"/></g>' },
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
      // Núi Sugarloaf
      'br-sugar': { nen: ['#2f9bd6', '#155e96'], ve: '<g fill="#fff"><path d="M4 86c4-12 10-22 20-25 9-2 15 5 20 13l3 12z" opacity=".7"/><path d="M42 86c8-18 12-40 20-58 5-10 15-10 17 2 2 18 5 38 9 56z"/></g><path d="M24 60Q48 47 70 19" fill="none" stroke="#fff" stroke-width="1.3"/><g fill="#fff"><path d="M46.6 41.5h1.2v4h-1.2z"/><rect x="43.5" y="45" width="7.5" height="6" rx="1.5"/><path d="M0 90c12-3 25-3 37 0s25 3 37 0 20-2 26 0v6H0z" opacity=".55"/></g>' },
      // Tượng Chúa Cứu Thế
      'br-cristo': { nen: ['#3ab04a', '#1d6a2a'], ve: '<g fill="#fff"><path d="M6 96c14-10 26-24 36-34h16c10 10 22 24 36 34z" opacity=".55"/><path d="M45 55h10v7H45z"/><path d="M46.5 21.5h7l3 34h-13z"/><rect x="29" y="22.5" width="42" height="4.2" rx="2"/><circle cx="50" cy="17" r="3.4"/></g>' },
      // Nhà thờ Brasília
      'br-brasilia': { nen: ['#f0a030', '#b85a0e'], ve: '<g fill="#fff"><path d="M26 80C26 56 43 44 43 32H57C57 44 74 56 74 80z" opacity=".3"/></g><g fill="none" stroke="#fff" stroke-linecap="round"><path stroke-width="3.4" d="M26.6 80C26.6 56 43.1 44 43.1 32Q43.1 22 34.4 12"/><path stroke-width="4" d="M34.4 80C34.4 56 45.4 44 45.4 32Q45.4 22 39.6 12"/><path stroke-width="4" d="M42.2 80C42.2 56 47.7 44 47.7 32Q47.7 22 44.8 12"/><path stroke-width="4" d="M50 80C50 56 50 44 50 32Q50 22 50 12"/><path stroke-width="4" d="M57.8 80C57.8 56 52.3 44 52.3 32Q52.3 22 55.2 12"/><path stroke-width="4" d="M65.6 80C65.6 56 54.6 44 54.6 32Q54.6 22 60.4 12"/><path stroke-width="3.4" d="M73.4 80C73.4 56 56.9 44 56.9 32Q56.9 22 65.6 12"/></g><g fill="#fff"><path d="M16 80h68v4H16z"/><path d="M0 90c12-3 25-3 37 0s25 3 37 0 20-2 26 0v6H0z" opacity=".55"/></g>' },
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
      // Khinh khí cầu
      'tr-kk': { nen: ['#e9473f', '#9a1f1a'], ve: '<g fill="#fff"><path d="M44 7C30 7 21 17 21 29c0 12 10 20 16 27h14c6-7 16-15 16-27 0-12-9-22-23-22z"/></g><path d="M44 7c-7 10-8 33-4 49M44 7c7 10 8 33 4 49M30 13c-4 10-3 26 6 41M58 13c4 10 3 26-6 41" fill="none" stroke="#000" stroke-opacity=".18" stroke-width="1.5"/><g fill="#fff"><path d="M38 56l2 6h1l-1.6-6zM50 56l-2 6h-1l1.6-6z"/><path d="M39 62h10v6H39z"/><circle cx="80" cy="18" r="6" opacity=".75"/><path d="M78.5 25h3v3h-3z" opacity=".75"/><circle cx="88" cy="40" r="3.6" opacity=".6"/><path d="M14 88l5-18h6l5 18z"/><ellipse cx="22" cy="69" rx="6" ry="3"/><path d="M58 88l6-26h6l6 26z"/><ellipse cx="67" cy="61" rx="7" ry="3.5"/><path d="M80 88l4-12h4l4 12z"/><ellipse cx="86" cy="75.5" rx="5" ry="2.5"/><path d="M0 88h100v8H0z" opacity=".5"/></g>' },
      // Tháp Galata
      'tr-galata': { nen: ['#6a5ae0', '#2f2492'], ve: '<g fill="#fff"><path d="M50 2l2 6h-4z"/><path d="M50 7 64 32H36z"/><path d="M34 32h32v6H34z"/><path d="M37 38h26l2 50H35z"/><path d="M28 88h44v6H28z"/></g><g fill="#2f2492" opacity=".5"><path d="M40 44a2 2 0 0 1 4 0v6h-4zM48 44a2 2 0 0 1 4 0v6h-4zM56 44a2 2 0 0 1 4 0v6h-4zM43 60h3v6h-3zM54 60h3v6h-3zM48 74a2 2 0 0 1 4 0v10h-4z"/></g>' },
      // Nhà thờ Xanh
      'tr-xanh': { nen: ['#1fa3a0', '#0e5e66'], ve: '<g fill="#fff"><path d="M3.4 82V40l1.6-10 1.6 10V82zM2.2 44h5.6v2h-5.6zM2.2 56h5.6v2h-5.6zM93.4 82V40l1.6-10 1.6 10V82zM92.2 44h5.6v2h-5.6zM92.2 56h5.6v2h-5.6zM10.4 82V22l1.6-10 1.6 10V82zM9.2 26h5.6v2h-5.6zM9.2 38h5.6v2h-5.6zM9.2 50h5.6v2h-5.6zM86.4 82V22l1.6-10 1.6 10V82zM85.2 26h5.6v2h-5.6zM85.2 38h5.6v2h-5.6zM85.2 50h5.6v2h-5.6zM18.4 82V28l1.6-10 1.6 10V82zM17.2 32h5.6v2h-5.6zM17.2 44h5.6v2h-5.6zM17.2 56h5.6v2h-5.6zM78.4 82V28l1.6-10 1.6 10V82zM77.2 32h5.6v2h-5.6zM77.2 44h5.6v2h-5.6zM77.2 56h5.6v2h-5.6z"/><path d="M49.2 32h1.6v7h-1.6z"/><path d="M32 57a18 18 0 0 1 36 0z"/><path d="M27 61a9 9 0 0 1 18 0zM55 61a9 9 0 0 1 18 0z"/><path d="M24 64a5 5 0 0 1 10 0zM66 64a5 5 0 0 1 10 0z"/><path d="M22 60h56v22H22z"/><path d="M28 68h3v8h-3zM36 68h3v8h-3zM44 66h4v10h-4zM52 66h4v10h-4zM61 68h3v8h-3zM69 68h3v8h-3z" fill="#000" opacity="0.22"/><path d="M2 82h96v4H2z"/><path d="M0 90c12-3 25-3 37 0s25 3 37 0 20-2 26 0v6H0z" opacity=".55"/></g>' },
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
      // Vạn Lý Trường Thành
      'cn-thanh': { nen: ['#c8423a', '#7a1d18'], ve: '<g fill="#fff"><path d="M0 96V71C14 63 24 51 36 47C48 43 56 59 68 53C80 47 88 35 100 31V96z" opacity=".5"/></g><path d="M0 66C14 58 24 46 36 42C48 38 56 54 68 48C80 42 88 30 100 26" fill="none" stroke="#fff" stroke-width="6"/><g fill="#fff"><path d="M2.2 58.3h2.4v2.6h-2.4zM8.6 53.8h2.4v2.6h-2.4zM14.7 49.2h2.4v2.6h-2.4zM20.4 44.7h2.4v2.6h-2.4zM26.1 40.7h2.4v2.6h-2.4zM31.8 37.6h2.4v2.6h-2.4zM37.7 35.8h2.4v2.6h-2.4zM43.2 36.5h2.4v2.6h-2.4zM48.3 38.8h2.4v2.6h-2.4zM53.3 41.5h2.4v2.6h-2.4zM58.4 43.4h2.4v2.6h-2.4zM63.9 43.5h2.4v2.6h-2.4zM69.7 40.8h2.4v2.6h-2.4zM75.2 37h2.4v2.6h-2.4zM80.3 32.8h2.4v2.6h-2.4zM85.3 28.6h2.4v2.6h-2.4zM90.4 24.7h2.4v2.6h-2.4zM95.9 21.6h2.4v2.6h-2.4z"/><path d="M31 27h10v14h-10zM31 24h2.4v3h-2.4zM34.6 24h2.4v3h-2.4zM38.2 24h2.4v3h-2.4zM81 19.5h10v14h-10zM81 16.5h2.4v3h-2.4zM84.6 16.5h2.4v3h-2.4zM88.2 16.5h2.4v3h-2.4z"/><path d="M34.5 31h3v4h-3zM84.5 23.5h3v4h-3z" fill="#000" opacity="0.25"/></g>' },
      // Thiên Đàn
      'cn-thiendan': { nen: ['#3a6fd8', '#1b357f'], ve: '<g fill="#fff"><circle cx="50" cy="8" r="3"/><path d="M49 10h2v5h-2z"/><path d="M48.5 14H51.5Q57.1 25.5 63 27H37Q42.9 25.5 48.5 14zM42 33H58Q60.5 41.5 69 43H31Q39.5 41.5 42 33zM36 50H64Q63.8 59.5 75 61H25Q36.2 59.5 36 50z"/><path d="M41 27h18v6H41zM35 43h30v7H35zM32 61h36v8H32z" opacity=".85"/><path d="M44 28.5h2v3h-2zM49 28.5h2v3h-2zM54 28.5h2v3h-2zM39 44.5h2v4h-2zM45 44.5h2v4h-2zM53 44.5h2v4h-2zM59 44.5h2v4h-2zM38 62.5h4v6.5h-4zM48 62.5h4v6.5h-4zM58 62.5h4v6.5h-4z" fill="#000" opacity="0.25"/><path d="M22 69h56v3.5H22zM15 72.5h70V76H15zM8 76h84v4H8z"/><path d="M0 90c12-3 25-3 37 0s25 3 37 0 20-2 26 0v6H0z" opacity=".55"/></g>' },
      // Tháp Minh Châu
      'cn-minhchau': { nen: ['#9a4fd0', '#4a1d86'], ve: '<g fill="#fff"><path d="M49.4 0h1.2v8h-1.2z"/><circle cx="50" cy="10" r="2.8"/><path d="M48.6 12h2.8v6h-2.8z"/><circle cx="50" cy="26" r="9"/><path d="M44 34h2.4v14H44zM48.8 34h2.4v14h-2.4zM53.6 34h2.4v14h-2.4z"/><circle cx="50" cy="40" r="2.6"/><circle cx="50" cy="58" r="11"/><path d="M28 88l14.5-24 3.5 2.5L32.5 88zM72 88L57.5 64 54 66.5 67.5 88zM47.5 68h5v20h-5z"/><path d="M24 86h52v3H24z"/><path d="M41 25h18v2H41zM39 57h22v2H39z" fill="#000" opacity="0.22"/></g>' },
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
      // Chichén Itzá
      'mx-chichen': { nen: ['#d9822b', '#8a4410'], ve: '<g fill="#fff"><path d="M10 86L10.8 82.8H89.2L90 86zM12.6 82.4L13.4 79.2H86.6L87.4 82.4zM15.1 78.8L15.9 75.6H84.1L84.9 78.8zM17.7 75.2L18.5 72H81.5L82.3 75.2zM20.2 71.6L21 68.4H79L79.8 71.6zM22.8 68L23.6 64.8H76.4L77.2 68zM25.3 64.4L26.1 61.2H73.9L74.7 64.4zM27.9 60.8L28.7 57.6H71.3L72.1 60.8zM30.4 57.2L31.2 54H68.8L69.6 57.2z"/><path d="M45 86L47 53.6h6L55 86z" fill="#000" opacity="0.16"/><path d="M43.6 86l2-32.4h1.4l-1.6 32.4zM56.4 86l-2-32.4h-1.4l1.6 32.4z"/><path d="M39 42h22v2.4H39zM41 44h18v10H41z"/><path d="M43.5 47h3v7h-3zM48.5 47h3v7h-3zM53.5 47h3v7h-3z" fill="#000" opacity="0.25"/></g>' },
      // Thiên thần Độc lập
      'mx-thienthan': { nen: ['#e0b020', '#946a06'], ve: '<g fill="#fff"><path d="M26 80h48v8H26z"/><path d="M31 70h38v10H31z"/><path d="M28.5 70v-5c0-2 1-3 2.5-3s2.5 1 2.5 3v5zM66.5 70v-5c0-2 1-3 2.5-3s2.5 1 2.5 3v5z"/><path d="M46 70l1.2-44h5.6L54 70z"/><path d="M46.5 44h7v1.6h-7zM46 58h8v1.6h-8z" fill="#000" opacity="0.2"/><path d="M44 23.5h12v3H44z"/><path d="M48 24l1-11h2.5l1 11z"/><circle cx="50.3" cy="10.6" r="1.9"/><path d="M49 14C46 10 44 6 43.5 2c2 3 4 6 6.5 10zM51.5 14c2-4 3.5-8 4-12 1 4 .5 8-2.5 13z" opacity=".85"/><path d="M51 13.5l7.5-8.5 1.2 1-7.3 8.6z"/></g><circle cx="60.5" cy="4.2" r="2.4" fill="none" stroke="#fff" stroke-width="1.3"/>' },
      // Cung Mỹ thuật Bellas Artes
      'mx-bellas': { nen: ['#3ab04a', '#1d6a2a'], ve: '<g fill="#fff"><path d="M49 4h2v6h-2z"/><circle cx="50" cy="11" r="2.4"/><path d="M46 18h8l-1-4h-6z"/><path d="M38 40C38 27 44 20 50 18c6 2 12 9 12 22z"/><path d="M44 39.5C44 30 46.5 23 49 20h1C48 24 46 31 46 39.5zM54 39.5C54 30 51.5 23 50 20h1c2.5 3 5 10 5 19.5z" fill="#000" opacity="0.18"/><path d="M36 40h28v6H36z"/><path d="M14 56a6 6 0 0 1 12 0zM74 56a6 6 0 0 1 12 0z"/><path d="M33 46h34v10H33z"/><path d="M10 56h80v28H10z"/><path d="M40 84V70a4 4 0 0 1 8 0v14zM52 84V70a4 4 0 0 1 8 0v14zM16 64h4v12h-4zM24 64h4v12h-4zM72 64h4v12h-4zM80 64h4v12h-4z" fill="#000" opacity="0.22"/><path d="M6 84h88v4H6z"/><path d="M0 90c12-3 25-3 37 0s25 3 37 0 20-2 26 0v6H0z" opacity=".55"/></g>' },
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
      // Chợ nổi
      'th-chonoi': { nen: ['#f08a2e', '#a8481a'], ve: '<g fill="#fff"><path d="M56 58h32l5-5c-1 5-3 8-8 8H60c-2 0-3-1-4-3z" opacity=".5"/><path d="M64 52l7-4.5 7 4.5c-4 1-10 1-14 0z" opacity=".5"/><path d="M4 70h86l7-7c-1 7-5 13-13 13H14c-5 0-9-2-10-6z"/><path d="M29 70c0-7 2.5-11 6-11s6 4 6 11z"/><path d="M21 59l14-7.5L49 59c-8 2.2-20 2.2-28 0z"/><circle cx="52" cy="66.5" r="3.6"/><circle cx="59" cy="66.5" r="3.6"/><circle cx="55.5" cy="61.5" r="3.6"/><circle cx="65" cy="67" r="3"/><circle cx="72" cy="67" r="3" opacity=".85"/></g><path d="M41 63L21 86" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/><g fill="#fff"><ellipse cx="20.5" cy="86" rx="2.4" ry="4.5" transform="rotate(41 20.5 86)"/><path d="M0 90c12-3 25-3 37 0s25 3 37 0 20-2 26 0v6H0z" opacity=".55"/></g>' },
      // Chùa Bình Minh (Wat Arun)
      'th-arun': { nen: ['#2f9a8a', '#145a50'], ve: '<g fill="#fff"><path d="M30.5 64.6h7v1.7h-7zM29.7 65.2h8.6v0.5h-8.6zM30.6 63.1h6.8v1.7h-6.8zM29.8 63.8h8.4v0.5h-8.4zM30.7 61.7h6.6v1.7h-6.6zM29.9 62.4h8.2v0.5h-8.2zM30.9 60.3h6.3v1.7h-6.3zM30.1 60.9h7.9v0.5h-7.9zM31.1 58.8h5.9v1.7h-5.9zM30.3 59.5h7.5v0.5h-7.5zM31.3 57.4h5.4v1.7h-5.4zM30.5 58.1h7v0.5h-7zM31.6 56h4.9v1.7h-4.9zM30.8 56.6h6.5v0.5h-6.5zM31.9 54.6h4.3v1.7h-4.3zM31.1 55.2h5.9v0.5h-5.9zM32.2 53.1h3.7v1.7h-3.7zM31.4 53.8h5.3v0.5h-5.3zM32.5 51.7h3v1.7h-3zM31.7 52.3h4.6v0.5h-4.6zM32.8 50.3h2.4v1.7h-2.4zM32 50.9h4v0.5h-4zM33.1 48.8h1.8v1.7h-1.8zM32.3 49.5h3.4v0.5h-3.4zM33 48.8L34 44L35 48.8zM31.8 47h4.4v.8h-4.4zM62.5 64.6h7v1.7h-7zM61.7 65.2h8.6v0.5h-8.6zM62.6 63.1h6.8v1.7h-6.8zM61.8 63.8h8.4v0.5h-8.4zM62.7 61.7h6.6v1.7h-6.6zM61.9 62.4h8.2v0.5h-8.2zM62.9 60.3h6.3v1.7h-6.3zM62.1 60.9h7.9v0.5h-7.9zM63.1 58.8h5.9v1.7h-5.9zM62.3 59.5h7.5v0.5h-7.5zM63.3 57.4h5.4v1.7h-5.4zM62.5 58.1h7v0.5h-7zM63.6 56h4.9v1.7h-4.9zM62.8 56.6h6.5v0.5h-6.5zM63.9 54.6h4.3v1.7h-4.3zM63.1 55.2h5.9v0.5h-5.9zM64.2 53.1h3.7v1.7h-3.7zM63.4 53.8h5.3v0.5h-5.3zM64.5 51.7h3v1.7h-3zM63.7 52.3h4.6v0.5h-4.6zM64.8 50.3h2.4v1.7h-2.4zM64 50.9h4v0.5h-4zM65.1 48.8h1.8v1.7h-1.8zM64.3 49.5h3.4v0.5h-3.4zM65 48.8L66 44L67 48.8zM63.8 47h4.4v.8h-4.4z" opacity=".7"/><path d="M41.5 62h17v4.3h-17zM40.7 63.8h18.6v1.4h-18.6zM41.7 57.9h16.6v4.3h-16.6zM40.9 59.8h18.2v1.4h-18.2zM42 53.9h16v4.3h-16zM41.2 55.7h17.6v1.4h-17.6zM42.4 49.9h15.2v4.3h-15.2zM41.6 51.7h16.8v1.4h-16.8zM42.9 45.8h14.3v4.3h-14.3zM42.1 47.7h15.9v1.4h-15.9zM43.4 41.8h13.1v4.3h-13.1zM42.6 43.6h14.7v1.4h-14.7zM44.1 37.8h11.8v4.3h-11.8zM43.3 39.6h13.4v1.4h-13.4zM44.8 33.8h10.4v4.3h-10.4zM44 35.6h12v1.4h-12zM45.5 29.7h8.9v4.3h-8.9zM44.7 31.5h10.5v1.4h-10.5zM46.3 25.7h7.4v4.3h-7.4zM45.5 27.5h9v1.4h-9zM47.1 21.7h5.9v4.3h-5.9zM46.3 23.5h7.5v1.4h-7.5zM47.8 17.6h4.4v4.3h-4.4zM47 19.5h6v1.4h-6zM49 17.6L50 4L51 17.6zM47.8 7h4.4v.8h-4.4zM18 70h8v2.2h-8zM17.2 70.9h9.6v0.7h-9.6zM18.1 68.1h7.8v2.2h-7.8zM17.3 69h9.4v0.7h-9.4zM18.2 66.1h7.5v2.2h-7.5zM17.4 67h9.1v0.7h-9.1zM18.4 64.2h7.2v2.2h-7.2zM17.6 65.1h8.8v0.7h-8.8zM18.6 62.2h6.7v2.2h-6.7zM17.8 63.1h8.3v0.7h-8.3zM18.9 60.3h6.2v2.2h-6.2zM18.1 61.2h7.8v0.7h-7.8zM19.2 58.3h5.6v2.2h-5.6zM18.4 59.2h7.2v0.7h-7.2zM19.6 56.4h4.9v2.2h-4.9zM18.8 57.3h6.5v0.7h-6.5zM19.9 54.4h4.2v2.2h-4.2zM19.1 55.3h5.8v0.7h-5.8zM20.3 52.5h3.5v2.2h-3.5zM19.5 53.4h5.1v0.7h-5.1zM20.6 50.5h2.8v2.2h-2.8zM19.8 51.4h4.4v0.7h-4.4zM21 48.6h2.1v2.2h-2.1zM20.2 49.5h3.7v0.7h-3.7zM21 48.6L22 42L23 48.6zM19.8 45h4.4v.8h-4.4zM74 70h8v2.2h-8zM73.2 70.9h9.6v0.7h-9.6zM74.1 68.1h7.8v2.2h-7.8zM73.3 69h9.4v0.7h-9.4zM74.2 66.1h7.5v2.2h-7.5zM73.4 67h9.1v0.7h-9.1zM74.4 64.2h7.2v2.2h-7.2zM73.6 65.1h8.8v0.7h-8.8zM74.6 62.2h6.7v2.2h-6.7zM73.8 63.1h8.3v0.7h-8.3zM74.9 60.3h6.2v2.2h-6.2zM74.1 61.2h7.8v0.7h-7.8zM75.2 58.3h5.6v2.2h-5.6zM74.4 59.2h7.2v0.7h-7.2zM75.6 56.4h4.9v2.2h-4.9zM74.8 57.3h6.5v0.7h-6.5zM75.9 54.4h4.2v2.2h-4.2zM75.1 55.3h5.8v0.7h-5.8zM76.3 52.5h3.5v2.2h-3.5zM75.5 53.4h5.1v0.7h-5.1zM76.6 50.5h2.8v2.2h-2.8zM75.8 51.4h4.4v0.7h-4.4zM77 48.6h2.1v2.2h-2.1zM76.2 49.5h3.7v0.7h-3.7zM77 48.6L78 42L79 48.6zM75.8 45h4.4v.8h-4.4z"/><path d="M26 66h48v6H26zM18 72h64v6H18zM10 78h80v6H10z"/><path d="M47 84L48.2 66h3.6L53 84z" fill="#000" opacity="0.2"/><path d="M0 90c12-3 25-3 37 0s25 3 37 0 20-2 26 0v6H0z" opacity=".55"/></g>' },
      // Xe tuk-tuk
      'th-tuktuk': { nen: ['#e3b420', '#946d05'], ve: '<g fill="#fff"><path d="M8 30c3 4 7 5 12 4h52c6 0 11-3 14-8l.5 3c-3 6-8 9-14 9H20c-6 0-10-3-12.5-8z"/><path d="M17 37h2.6v26H17zM58 37h2.6v26H58zM78 36h2.4v14H78z"/><path d="M12 52h50v14H12z"/><path d="M15 46h26v6H15z" opacity=".75"/><path d="M60 54l18-4h6l3 16H60z"/><path d="M64 56l12-3h5l1.5 7H64z" fill="#000" opacity="0.2"/><circle cx="86.5" cy="54" r="2.4"/><circle cx="26" cy="70" r="7"/><circle cx="78" cy="71" r="5.5"/><path d="M26 67a3 3 0 1 0 .01 0zM78 68.5a2.5 2.5 0 1 0 .01 0z" fill="#000" opacity="0.3"/><path d="M4 78h92v2H4z" opacity=".55"/></g>' },
    }
  }
};

/* Khung nhìn ĐỦ 300×600 (tỉ lệ gần màn điện thoại): bản cắt 90 đơn vị trời (0 90 300 510) làm màn dọc phải phóng to ~1,6 lần —
   mặt trời khổng lồ, mây mất mép (ảnh soát 02.12.2026). Neo trên + phủ kín: màn dài hơn thì chỉ hụt chút mép trái/phải.
   Dời cả cảnh LÊN 70 đơn vị (khung bắt đầu ở y=70): danh thắng nằm trên cụm nút trang chủ (thuyền Hạ Long từng bị nút Chiến dịch
   che); phần dưới đáy hụt được phủ bằng màu chân cảnh (`day`), vốn nằm sau các nút. */
const svg = (body, day = '#000', k = K300) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 70 ${k.W} 600" preserveAspectRatio="xMidYMin slice"><rect y="560" width="${k.W}" height="140" fill="${day}"/>${body.replace(/\s*\n\s*/g, '')}</svg>`;
/**
 * LÁ TRANH — BẢNG 6 MÀU NỀN SÂU (05.12.2026, chủ dự án: "mặt lưng các quốc gia hơi khó nhìn… nên chọn một số màu sắc nền nhất
 * định cho dễ nhìn"; mockup duyệt https://claude.ai/artifact/Q3fYRLRpCUQvRLx5xy2jJe — bản "6 màu + bỏ đường lượn trắng").
 * Cùng độ đậm với lưng Ngôi sao/Thiên hà để hình trắng nổi; mỗi nước 3 màu khác nhau để ba mặt lưng phân biệt được.
 */
const MAU_TRANH = { than: ['#3a5fcf', '#172a6e'], ngoc: ['#1d8a82', '#0a4548'], ruou: ['#c23a52', '#5e1024'], tim: ['#7a4cd0', '#331a72'], rung: ['#2e8f4e', '#0f4624'], dat: ['#c8652a', '#6a280c'] };
const TRANH_MAU = {
  'us-tudo': 'ngoc', 'us-cong': 'dat', 'us-empire': 'than', 'vn-halong': 'ngoc', 'vn-motcot': 'ruou', 'vn-thaprua': 'than',
  'br-sugar': 'than', 'br-cristo': 'rung', 'br-brasilia': 'tim', 'tr-kk': 'ruou', 'tr-galata': 'tim', 'tr-xanh': 'ngoc',
  'cn-thanh': 'ruou', 'cn-thiendan': 'than', 'cn-minhchau': 'tim', 'mx-chichen': 'dat', 'mx-thienthan': 'than', 'mx-bellas': 'rung',
  'th-chonoi': 'dat', 'th-arun': 'ngoc', 'th-tuktuk': 'tim'
};
/** Dải sóng nước dưới chân địa danh — lá tranh bỏ nó (chủ dự án: "bỏ đường lượn trắng ở nửa bên dưới mỗi lá"). */
/** Khung bao phần ĐÃ VẼ của từng địa danh (bản bỏ sóng), toạ độ viewBox 0 0 100 96: [x0, y0, x1, y1]. Đo bằng kênh alpha
 * (vẽ ảnh lên canvas, tìm điểm alpha > 20) ngày 05.12.2026 — VẼ LẠI hình nào thì đo lại hình đó. Lá tranh cắt khung VUÔNG quanh
 * tâm khung bao để địa danh nằm CHÍNH GIỮA lá (chủ dự án 05.12.2026: "cho biểu tượng nhỏ hơn và cân đối ở giữa, giờ có vẻ nó lệch
 * xuống dưới" — hình gốc nằm sát đáy viewBox, nhiều hình trống cả nửa trên như Chichén Itzá, chợ nổi). */
const KHUNG_TRANH = {"us-tudo":[26.5,2,66.8,87.8],"us-cong":[0,13.5,99.8,83.8],"us-empire":[26,0,73.8,87.8],"vn-halong":[5,23.3,96.8,73.8],"vn-motcot":[2,6.5,97.8,88.3],"vn-thaprua":[14,7.3,87.8,81.8],"br-sugar":[4,18.5,87.8,85.8],"br-cristo":[6,13.5,93.8,95.8],"br-brasilia":[16,10,83.8,83.8],"tr-kk":[0,6.5,99.8,95.8],"tr-galata":[28,2,71.8,93.8],"tr-xanh":[2,12.3,97.8,85.8],"cn-thanh":[0,16.5,99.8,95.8],"cn-thiendan":[8,5,91.8,79.8],"cn-minhchau":[24,0,75.8,88.8],"mx-chichen":[10,42,89.8,85.8],"mx-thienthan":[26,1,73.8,87.8],"mx-bellas":[6,4,93.8,87.8],"th-chonoi":[4,47.5,96.8,89.5],"th-arun":[10,4.3,89.8,83.8],"th-tuktuk":[4,26,95.8,79.8]};
const khungVuong = (ma) => {
  const [x0, y0, x1, y1] = KHUNG_TRANH[ma]; const S = Math.max(x1 - x0, y1 - y0) + 4;
  const r = (v) => +v.toFixed(1);
  return `${r((x0 + x1 - S) / 2)} ${r((y0 + y1 - S) / 2)} ${r(S)} ${r(S)}`;
};
const SONG = '<path d="M0 90c12-3 25-3 37 0s25 3 37 0 20-2 26 0v6H0z" opacity=".55"/>';
/** Trộn hai màu hex theo tỉ lệ t (0 = a, 1 = b) — màu trời sáng phía trên của lá tranh. */
const tron = (a, b, t) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');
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
      // Lá tranh (debug): màu nền lấy từ BẢNG 6 MÀU SÂU, hình địa danh BỎ dải sóng nước (chỉ bản tranh — lưng cũ giữ nguyên)
      const [m0, m1] = MAU_TRANH[TRANH_MAU[ma]];
      if (!KHUNG_TRANH[ma]) throw new Error(`Thiếu KHUNG_TRANH cho ${ma} — đo khung bao hình mới`);
      css += `:root[data-skin='keo'] { --lgt-${ma}: ${uri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${khungVuong(ma)}">${l.ve.replace(SONG, '')}</svg>`)}; }\n`;
      css += `[data-lung='${ma}'] { --lung-hinh: var(--lg-${ma}); --lung-co: 72%; --lung-tranh: var(--lgt-${ma}); --lt0: ${tron(m0, '#ffffff', .18)}; --lt1: ${m0}; --lt2: ${m1}; }\n`;
      css += `:root[data-skin='keo'][data-lung='${ma}'], :root[data-skin='keo'][data-theme='dark'][data-lung='${ma}'], .la-nho-lung[data-lung='${ma}'] { --card-back: linear-gradient(155deg, ${l.nen[0]}, ${l.nen[1]}); }\n`;
    }
  }
  /* LÁ TRANH (05.12.2026, MỞ CHO MỌI NGƯỜI cùng ngày — `html[data-la-tranh]` gắn sẵn ở index.html; mockup duyệt hướng A
     https://claude.ai/artifact/YCsL8j3jsSvWKeMKLG4ZNh): mặt lưng thành bức tranh tràn lá, KHÔNG viền trắng — trời chuyển màu
     (--lt0→--lt1→--lt2, bảng MAU_TRANH), địa danh `--lung-tranh` (bản bỏ dải sóng nếu có; không lớp đồi — 05.12 chủ dự án bỏ). Chiều sâu bằng ánh sáng (vệt sáng
     góc trên + mép sáng/tối trong), không nghiêng/thị sai trên bàn — rẻ như mặt lưng cũ: một ảnh địa danh + một ảnh đồi + gradient. */
  css += `:root[data-la-tranh][data-skin='keo'][data-canh^='qg-'][data-lung] .card .face.back {
  background: radial-gradient(120% 60% at 25% 0%, rgba(255, 255, 255, .3), transparent 60%), var(--lung-tranh) center / 58% auto no-repeat, linear-gradient(175deg, var(--lt0), var(--lt1) 45%, var(--lt2)) !important;
  border: 0 !important;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, .55), inset 0 0 0 1px rgba(255, 255, 255, .16), inset 0 -3px 8px rgba(0, 0, 0, .28), 0 2px 3px rgba(0, 0, 0, .2), 0 6px 14px rgba(10, 10, 50, .22) !important;
}\n`;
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
