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

/*
 * ĐẢO ĐÁ VÔI HẠ LONG (09.12.2026, bản 2 — chủ dự án: bản cột xám kẻ vạch "hơi xấu"). Đảo thật: cây PHỦ GẦN KÍN, vách đá
 * xám chỉ lộ một mảng phía nắng, đỉnh nhiều u tròn, sườn hơi phình, chân bị sóng khoét (vệt tối) + bóng dưới nước.
 * `u` = độ cao 4 u đỉnh (tỉ lệ h). `id` riêng cho clipPath của mảng đá.
 */
const daoHL = (id, cx, by, w, h, u, la, da, toi) => {
  const L = cx - w / 2, R = cx + w / 2, f = (n) => +n.toFixed(1), y = (r) => f(by - h * r), x = (r) => f(L + w * r);
  const vien = `M${x(.1)} ${by} C${x(-.04)} ${y(.3)} ${x(.0)} ${y(.76)} ${x(.13)} ${y(u[0])} Q${x(.23)} ${y(u[0] + .13)} ${x(.35)} ${y(u[1])} Q${x(.49)} ${y(u[1] + .15)} ${x(.62)} ${y(u[2])} Q${x(.75)} ${y(u[2] + .11)} ${x(.86)} ${y(u[3])} C${x(1.03)} ${y(.66)} ${x(.98)} ${y(.26)} ${x(.9)} ${by}Z`;
  const da1 = `M${x(-.1)} ${by} V${y(.62)} Q${x(.08)} ${y(.7)} ${x(.14)} ${y(.56)} Q${x(.22)} ${y(.66)} ${x(.3)} ${y(.5)} Q${x(.4)} ${y(.58)} ${x(.46)} ${y(.34)} Q${x(.5)} ${y(.16)} ${x(.44)} ${by}Z`;
  const da2 = `M${x(.66)} ${by} Q${x(.7)} ${y(.3)} ${x(.76)} ${y(.36)} Q${x(.8)} ${y(.24)} ${x(.86)} ${y(.3)} L${x(1.1)} ${by}Z`;
  const khe = `M${x(.12)} ${y(.5)} Q${x(.15)} ${y(.3)} ${x(.13)} ${y(.08)} M${x(.27)} ${y(.44)} Q${x(.3)} ${y(.26)} ${x(.28)} ${y(.06)} M${x(.38)} ${y(.36)} Q${x(.4)} ${y(.2)} ${x(.39)} ${y(.05)}`;
  return `<clipPath id="${id}"><path d="${vien}"/></clipPath>`
    + `<path d="M${x(.1)} ${by} Q${f(cx)} ${f(by + h * .2)} ${x(.9)} ${by}Z" fill="${toi}" opacity=".18"/>`
    + `<path d="${vien}" fill="${la}"/>`
    + `<g clip-path="url(#${id})"><path d="${da1}" fill="${da}"/><path d="${da2}" fill="${da}" opacity=".8"/>`
    + `<path d="${khe}" stroke="${toi}" stroke-opacity=".22" stroke-width="1.6" fill="none" stroke-linecap="round"/>`
    + `<path d="M${x(-.1)} ${by} V${f(by - 3.2)} Q${f(cx)} ${f(by - 6)} ${x(1.1)} ${f(by - 3.2)} V${by}Z" fill="${toi}" opacity=".32"/></g>`;
};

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
    ngay: { troi: ['#7fd0f0', '#bfe9f5', '#eef9f2'], nuoc: ['#3fb5b0', '#1f7f8f'], nui: ['#9fc8b6', '#5f9a72', '#447f5c'], da: ['#c2d3cc', '#a9b4ac', '#97a39a'], toi: '#1d3b33', buom: '#c8572e', mt: '#fff6c8', day: '#1f7f8f', bg: '#9adcf2', lung: ['#2aa3a8', '#14606e'] },
    dem: { troi: ['#0b1838', '#1c3466', '#355a7a'], nuoc: ['#173d55', '#0b2236'], nui: ['#2c4a4c', '#22403a', '#1a3630'], da: ['#3c5254', '#3e4c4e', '#36423f'], toi: '#081814', buom: '#a8492a', mt: '#f3efd6', day: '#0b2236', bg: '#132a52', lung: ['#1d7a80', '#0b3a44'] },
    dong: (p, dem) => [...(dem ? [] : [{ id: 'chim', lop: 'trai', tinh: false, x: 0, y: 170, kieu: 'troi', tu: -60, den: 900, giay: 75, nhap: 3,
      svg: '<g fill="none" stroke="#2d4a5a" stroke-width="1.4" stroke-linecap="round"><path d="M0 0 Q3 -3 6 0 Q9 -3 12 0"/><path d="M16 -6 Q18.5 -8.5 21 -6 Q23.5 -8.5 26 -6"/><path d="M10 8 Q12 6 14 8 Q16 6 18 8"/></g>' }]),
      { id: 'thuyen', lop: 'nen', x: 176, y: 336, kieu: 'troi', tu: -246, den: 144, giay: 90, nhap: 1.2,
      svg: `<path d="M0 22 H54 L46 30 H8Z" fill="#6b3a22"/><path d="M14 22 V-14 L4 20Z M28 22 V-26 L14 20Z M42 22 V-12 L32 20Z" fill="${p.buom}"/><g stroke="#5a2c18" stroke-width="1.2"><line x1="14" y1="22" x2="14" y2="-14"/><line x1="28" y1="22" x2="28" y2="-26"/><line x1="42" y1="22" x2="42" y2="-12"/></g>` }],
    ngang: true,
    ve: (p, dem, boDong = false, k = K300) => `${troi(p, k)}${dem ? lap(k, sao(36, 11)) + may(200, 110, 18, true) : may(120, 98, 22) + may(48, 62, 12)}
      ${nen(k, '<rect y="330" width="300" height="270" fill="url(#n)"/>')}
      ${lap(k, `<g opacity=".8">${daoHL('hlx1', 176, 331, 54, 74, [.93, 1, .9, .82], p.nui[0], p.da[0], p.toi)}${daoHL('hlx2', 240, 331, 44, 52, [.9, .97, 1, .86], p.nui[0], p.da[0], p.toi)}</g>`)}
      ${trai(k, daoHL('hlt', 50, 342, 74, 128, [.88, 1, .95, .8], p.nui[1], p.da[1], p.toi))}
      ${phai(k, daoHL('hlp', 268, 346, 64, 100, [.84, .95, 1, .88], p.nui[1], p.da[1], p.toi))}
      ${trai(k, `<g transform="translate(92 348) scale(.42)">${CANH.vn.thuyenTinh(p)}</g>`)}
      ${giua(k, daoHL('hlg', 124, 362, 54, 92, [.9, 1, .93, .84], p.nui[2], p.da[2], p.toi))}
      ${boDong ? '' : giua(k, datVat(CANH.vn.dong(p, dem)))}
      ${lap(k, `<g stroke="#fff" stroke-opacity="${dem ? .18 : .35}" stroke-width="2" stroke-linecap="round"><line x1="30" y1="400" x2="80" y2="400"/><line x1="160" y1="430" x2="230" y2="430"/><line x1="60" y1="470" x2="120" y2="470"/></g>`)}`,
    // THUYỀN ĐỨNG YÊN ở xa (09.12.2026, rà soát: cảnh cần một thuyền buồm neo cạnh đảo, ngoài thuyền trôi của lớp động)
    thuyenTinh: (p) => `<path d="M0 22 H54 L46 30 H8Z" fill="#6b3a22"/><path d="M14 22 V-14 L4 20Z M28 22 V-26 L14 20Z M42 22 V-12 L32 20Z" fill="${p.buom}"/><g stroke="#5a2c18" stroke-width="1.6"><line x1="14" y1="22" x2="14" y2="-14"/><line x1="28" y1="22" x2="28" y2="-26"/><line x1="42" y1="22" x2="42" y2="-12"/></g>`,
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
    ngay: { troi: ['#4fb8ef', '#9fdcf7', '#e9f8ff'], nuoc: ['#2aa8c8', '#16749a'], nui: ['#3f7a52', '#2d6343'], da: ['#9a9a92', '#7c7d78'], cat: '#f4d89a', co: '#2f8f3a', mt: '#fff2a6', day: '#f4d89a', bg: '#7fcdf3', lung: ['#2f9bd6', '#155e96'] },
    dem: { troi: ['#081a3c', '#16336a', '#2c4f86'], nuoc: ['#123a5a', '#08223a'], nui: ['#1c3a34', '#132a26'], da: ['#4a4c56', '#3a3c46'], cat: '#6a6050', co: '#183d24', mt: '#f3efd6', day: '#6a6050', bg: '#10264e', lung: ['#1f6fa8', '#0b3a66'] },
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
      ${giua(k, `<path d="M150 340 C150 250 190 196 214 196 C240 196 262 252 266 340Z" fill="${p.da[0]}"/>
      <path d="M196 206 C188 230 180 270 178 340 H150 C150 262 176 214 196 206Z" fill="${p.da[1]}" opacity=".55"/>
      <path d="M150 340 C152 312 160 296 172 290 C186 300 196 296 206 306 C222 296 240 300 254 296 C262 310 265 324 266 340Z" fill="${p.nui[0]}"/>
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
      'tr-galata': { nen: ['#6a5ae0', '#2f2492'], ve: '<g fill="#fff"><path d="M49.4 0h1.2v5h-1.2z"/><circle cx="50" cy="5.6" r="1.6"/><path d="M50 6 L67 31 H33Z"/><path d="M29 31h42v4H29z"/><path d="M32 35h36v10H32z"/><path d="M29 44h42v3H29z"/><path d="M34 47 H66 L68.5 86 H31.5Z"/><path d="M24 86h52v5H24z"/></g><g fill="#000" opacity=".25"><path d="M35.5 44v-5a1.6 1.6 0 0 1 3.2 0v5zM41.5 44v-5a1.6 1.6 0 0 1 3.2 0v5zM47.4 44v-5a1.6 1.6 0 0 1 3.2 0v5zM53.3 44v-5a1.6 1.6 0 0 1 3.2 0v5zM59.3 44v-5a1.6 1.6 0 0 1 3.2 0v5z"/><path d="M48 62a2 2 0 0 1 4 0v7h-4zM40 70a1.6 1.6 0 0 1 3.2 0v5h-3.2zM57 70a1.6 1.6 0 0 1 3.2 0v5h-3.2zM47.5 86v-7a2.5 2.5 0 0 1 5 0v7z"/></g><g fill="#000" opacity=".12"><path d="M58 47h8l2.5 39H59.5z"/><path d="M33 58h34.8v1.2H33zM32.4 74h35.2v1.2H32.4z"/></g>' },
      // Thánh đường Xanh (Hồi giáo, Istanbul)
      'tr-xanh': { nen: ['#1fa3a0', '#0e5e66'], ve: '<g fill="#fff"><path d="M3.7 84V31L5 22L6.3 31V84ZM2.4 36h5.2v1.6h-5.2zM2.4 50h5.2v1.6h-5.2zM11.7 84V19L13 10L14.3 19V84ZM10.4 24h5.2v1.6h-5.2zM10.4 38h5.2v1.6h-5.2zM10.4 52h5.2v1.6h-5.2zM19.7 84V25L21 16L22.3 25V84ZM18.4 30h5.2v1.6h-5.2zM18.4 44h5.2v1.6h-5.2zM77.7 84V25L79 16L80.3 25V84ZM76.4 30h5.2v1.6h-5.2zM76.4 44h5.2v1.6h-5.2zM85.7 84V19L87 10L88.3 19V84ZM84.4 24h5.2v1.6h-5.2zM84.4 38h5.2v1.6h-5.2zM84.4 52h5.2v1.6h-5.2zM93.7 84V31L95 22L96.3 31V84ZM92.4 36h5.2v1.6h-5.2zM92.4 50h5.2v1.6h-5.2z"/><path d="M49.3 22h1.4v8h-1.4z"/><circle cx="50" cy="22" r="1.4"/><path d="M35 48 A15 15 0 0 1 65 48Z"/><path d="M34 48h32v4H34z"/><path d="M24 58 A11 11 0 0 1 46 58Z"/><path d="M54 58 A11 11 0 0 1 76 58Z"/><path d="M42 54 A8 8 0 0 1 58 54Z"/><path d="M42 52h16v7H42z"/><path d="M26 66 A6 6 0 0 1 38 66Z"/><path d="M62 66 A6 6 0 0 1 74 66Z"/><path d="M44 64 A6 6 0 0 1 56 64Z"/><path d="M24 58h52v26H24z"/><path d="M2 84h96v4H2z"/></g><g fill="none" stroke="#000" stroke-opacity=".2" stroke-width="1.2"><path d="M35 48 A15 15 0 0 1 65 48M24 58 A11 11 0 0 1 35 48.6M65 48.6 A11 11 0 0 1 76 58M26 66 A6 6 0 0 1 38 66M62 66 A6 6 0 0 1 74 66M44 64 A6 6 0 0 1 56 64M24 58.6h52"/></g><g fill="#000" opacity=".22"><path d="M38 51h2v-2h-2zM44 51h2v-2h-2zM54 51h2v-2h-2zM60 51h2v-2h-2z"/><path d="M29 72a2 2 0 0 1 4 0v6h-4zM37 72a2 2 0 0 1 4 0v6h-4zM45 70a2.5 2.5 0 0 1 5 0v8h-5zM50 70a2.5 2.5 0 0 1 5 0v8h-5zM59 72a2 2 0 0 1 4 0v6h-4zM67 72a2 2 0 0 1 4 0v6h-4z"/></g><path d="M0 92c12-3 25-3 37 0s25 3 37 0 20-2 26 0v4H0z" fill="#fff" opacity=".55"/>' },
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
      'cn-thiendan': { nen: ['#3a6fd8', '#1b357f'], ve: '<g fill="#fff"><circle cx="50" cy="5" r="2.8"/><path d="M49 7h2v4h-2z"/><path d="M25 25C35 19 43 12.5 50 11.5C57 12.5 65 19 75 25C66 23.6 34 23.6 25 25Z"/><path d="M34 24h32v6H34z"/><path d="M21 38C32 32 42 26.5 50 26C58 26.5 68 32 79 38C68 36.6 32 36.6 21 38Z"/><path d="M30 37h40v7H30z"/><path d="M17 52C29 46 40 40.5 50 40C60 40.5 71 46 83 52C71 50.4 29 50.4 17 52Z"/><path d="M26 51h48v14H26z"/><path d="M36 25h1.2v5H36zM41.6 25h1.2v5h-1.2zM47.2 25h1.2v5h-1.2zM52.8 25h1.2v5h-1.2zM58.4 25h1.2v5h-1.2zM64 25h1.2v5H64zM32.6 38h1.2v6h-1.2zM38.6 38h1.2v6h-1.2zM44.6 38h1.2v6h-1.2zM50.6 38h1.2v6h-1.2zM56.6 38h1.2v6h-1.2zM62.6 38h1.2v6h-1.2zM29 52h1.4v13H29zM35 52h1.4v13H35zM41 52h1.4v13H41zM58 52h1.4v13H58zM64 52h1.4v13H64zM70 52h1.4v13H70z" fill="#000" opacity="0.2"/><path d="M45 65V56h10v9z" fill="#000" opacity="0.25"/><path d="M14 66h72v5H14zM9 73h82v5H9zM4 80h92v5H4z"/><path d="M14 64.6h72v.8H14zM9 71.6h82v.8H9zM4 78.6h92v.8H4z"/><path d="M14 69h72v.8H14zM9 76h82v.8H9zM4 83h92v.8H4z" fill="#000" opacity="0.15"/><path d="M46 85V66h8v19z" fill="#000" opacity="0.12"/></g>' },
      // Tháp Minh Châu
      'cn-minhchau': { nen: ['#9a4fd0', '#4a1d86'], ve: '<g fill="#fff"><path d="M49.4 0h1.2v8h-1.2z"/><circle cx="50" cy="10" r="2.8"/><path d="M48.6 12h2.8v6h-2.8z"/><circle cx="50" cy="26" r="9"/><path d="M44 34h2.4v14H44zM48.8 34h2.4v14h-2.4zM53.6 34h2.4v14h-2.4z"/><circle cx="50" cy="40" r="2.6"/><circle cx="50" cy="58" r="11"/><path d="M28 88l14.5-24 3.5 2.5L32.5 88zM72 88L57.5 64 54 66.5 67.5 88zM47.5 68h5v20h-5z"/><path d="M24 86h52v3H24z"/><path d="M41 25h18v2H41zM39 57h22v2H39z" fill="#000" opacity="0.22"/></g>' },
    }
  },
  /* MEXICO · GUANAJUATO: đồi phố nhà nhiều màu + dây cờ giấy papel picado. Chỉ nhà ở — không vẽ nhà thờ/vương cung (luật tránh
     tôn giáo). Dây cờ ở bên TRÁI để không đè mặt trời/trăng (87%), đầu phải buộc vào cột gỗ cắm trên mái (rà soát 09.12: dây dừng giữa trời). Đêm: cửa sổ sáng đèn. */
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
      ${giua(k, `<path d="M-4 150 Q80 196 176 160" stroke="${dem ? '#8a86b8' : '#6b5a4a'}" stroke-width="1.4" fill="none"/><rect x="175" y="156" width="2.6" height="110" rx="1" fill="${dem ? '#4a3a52' : '#7a5a3e'}"/><circle cx="176.3" cy="156" r="2.2" fill="${dem ? '#5a4a62' : '#8a6a4a'}"/>`)}
      ${boDong ? '' : datVat(CANH.mx.dong(p, dem))}
      ${nen(k, `<path d="M0 482 C100 466 200 486 300 470 V600 H0Z" fill="${p.dat}"/>`)}`;
    },
    lung: {
      // Chichén Itzá
      'mx-chichen': { nen: ['#d9822b', '#8a4410'], ve: '<g fill="#fff"><path d="M10 86L10.8 82.8H89.2L90 86zM12.6 82.4L13.4 79.2H86.6L87.4 82.4zM15.1 78.8L15.9 75.6H84.1L84.9 78.8zM17.7 75.2L18.5 72H81.5L82.3 75.2zM20.2 71.6L21 68.4H79L79.8 71.6zM22.8 68L23.6 64.8H76.4L77.2 68zM25.3 64.4L26.1 61.2H73.9L74.7 64.4zM27.9 60.8L28.7 57.6H71.3L72.1 60.8zM30.4 57.2L31.2 54H68.8L69.6 57.2z"/><path d="M45 86L47 53.6h6L55 86z" fill="#000" opacity="0.16"/><path d="M43.6 86l2-32.4h1.4l-1.6 32.4zM56.4 86l-2-32.4h-1.4l1.6 32.4z"/><path d="M39 42h22v2.4H39zM41 44h18v10H41z"/><path d="M43.5 47h3v7h-3zM48.5 47h3v7h-3zM53.5 47h3v7h-3z" fill="#000" opacity="0.25"/></g>' },
      // Thiên thần Độc lập
      'mx-thienthan': { nen: ['#e0b020', '#946a06'], ve: '<g fill="#fff"><path d="M26 80h48v8H26z"/><path d="M31 70h38v10H31z"/><path d="M28.5 70v-5c0-2 1-3 2.5-3s2.5 1 2.5 3v5zM66.5 70v-5c0-2 1-3 2.5-3s2.5 1 2.5 3v5z"/><path d="M46 70l1.2-44h5.6L54 70z"/><path d="M46.5 44h7v1.6h-7zM46 58h8v1.6h-8z" fill="#000" opacity="0.2"/><path d="M44 23.5h12v3H44z"/><path d="M48 24l1-11h2.5l1 11z"/><circle cx="50.3" cy="10.6" r="1.9"/><path d="M49 14C46 10 44 6 43.5 2c2 3 4 6 6.5 10zM51.5 14c2-4 3.5-8 4-12 1 4 .5 8-2.5 13z" opacity=".85"/><path d="M51 13.5l7.5-8.5 1.2 1-7.3 8.6z"/></g><circle cx="60.5" cy="4.2" r="2.4" fill="none" stroke="#fff" stroke-width="1.3"/>' },
      // Cung Mỹ thuật Bellas Artes
      'mx-bellas': { nen: ['#3ab04a', '#1d6a2a'], ve: '<g fill="#fff"><path d="M4 86h92v4H4z"/><path d="M10 54h80v32H10z"/><path d="M29 86V70a5 5 0 0 1 10 0v16zM45 86V70a5 5 0 0 1 10 0v16zM61 86V70a5 5 0 0 1 10 0v16z" fill="#000" opacity="0.25"/><path d="M15 60h6v8h-6zM79 60h6v8h-6z" fill="#000" opacity="0.2"/><path d="M14 48h72v6H14z"/><path d="M32 40h36v8H32z"/><path d="M29 41C29 27 38 19 50 19C62 19 71 27 71 41Z"/><path d="M50 19.5V41M42 21.6C39 27 38 34 38 41M58 21.6C61 27 62 34 62 41M35.4 26C32.6 30 31.6 35 31.6 41M64.6 26C67.4 30 68.4 35 68.4 41" fill="none" stroke="#000" stroke-opacity=".2" stroke-width="1"/><path d="M45 19.5C45 15.6 47.2 13.4 50 13.4C52.8 13.4 55 15.6 55 19.5Z"/><path d="M48 13.6V10.6h4v3z"/><path d="M42.4 8.4L50 4.4 57.6 8.4 54 8 50 10.6 46 8z"/><path d="M10 48.5C10 42.6 13 39.6 17 39.6C21 39.6 24 42.6 24 48.5ZM76 48.5C76 42.6 79 39.6 83 39.6C87 39.6 90 42.6 90 48.5Z"/><path d="M16.5 36h1v4h-1zM82.5 36h1v4h-1z"/></g>' },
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
      const nha = (x, y, s, lat = 1) => `<g transform="translate(${x} ${y}) scale(${s * lat} ${s})"><g stroke="${p.go}" stroke-width="3"><line x1="-26" y1="0" x2="-26" y2="34"/><line x1="0" y1="0" x2="0" y2="34"/><line x1="26" y1="0" x2="26" y2="34"/></g><rect x="-34" y="-3" width="68" height="6" fill="${p.go}"/><rect x="-28" y="-36" width="56" height="34" fill="${p.go}" opacity=".85"/><g fill="${sang}"><rect x="-20" y="-28" width="10" height="12" rx="1"/><rect x="10" y="-28" width="10" height="12" rx="1"/></g><path d="M-46 -30 L-36 -44 H36 L46 -30Z" fill="${p.mai}" opacity=".85"/><path d="M-34 -40 L0 -88 L34 -40Z" fill="${p.mai}"/><path d="M-6 -80 L10 -100 M6 -80 L-10 -100" stroke="${p.mai}" stroke-width="3.4" stroke-linecap="round"/></g>`;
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
      'th-chonoi': { nen: ['#f08a2e', '#a8481a'], ve: '<g fill="#fff"><path d="M56 58h32l5-5c-1 5-3 8-8 8H60c-2 0-3-1-4-3z" opacity=".5"/><path d="M64 52l7-4.5 7 4.5c-4 1-10 1-14 0z" opacity=".5"/><path d="M4 70h80c5 0 9-6 12-16 1.6 9-1.4 22-12 22H14c-5 0-9-2-10-6z"/><path d="M29 70c0-7 2.5-11 6-11s6 4 6 11z"/><path d="M19 60h32l-8-6.5H27z"/><path d="M28.4 53.6h13.2l-1.2-2H29.6z"/><circle cx="52" cy="66.5" r="3.6"/><circle cx="59" cy="66.5" r="3.6"/><circle cx="55.5" cy="61.5" r="3.6"/><circle cx="65" cy="67" r="3"/><circle cx="72" cy="67" r="3" opacity=".85"/></g><path d="M41 63L21 86" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/><g fill="#fff"><ellipse cx="20.5" cy="86" rx="2.4" ry="4.5" transform="rotate(41 20.5 86)"/><path d="M0 90c12-3 25-3 37 0s25 3 37 0 20-2 26 0v6H0z" opacity=".55"/></g>' },
      // Chùa Bình Minh (Wat Arun)
      'th-arun': { nen: ['#2f9a8a', '#145a50'], ve: `<g fill="#fff">${[[50, 12, 76, 11], [22, 46, 82, 6.4], [78, 46, 82, 6.4]].map(([cx, top, day, hw]) => { const h = day - top; let g = `<path d="M${cx} ${top}C${cx + hw * .25} ${top + h * .25} ${cx + hw * .95} ${top + h * .6} ${cx + hw} ${day}H${cx - hw}C${cx - hw * .95} ${top + h * .6} ${cx - hw * .25} ${top + h * .25} ${cx} ${top}Z"/><path d="M${cx - .5} ${top - (hw > 8 ? 9 : 6)}h1v${hw > 8 ? 9 : 6}h-1z"/>`; for (let k = 1; k <= 6; k++) { const y = top + h * k / 7, w = hw * Math.pow(k / 7, .55); g += `<path d="M${(cx - w).toFixed(1)} ${y.toFixed(1)}h${(2 * w).toFixed(1)}v1h-${(2 * w).toFixed(1)}z" fill="#000" opacity=".2"/>`; } return g; }).join('')}<path d="M47.6 6.4c0 1.4 1 2.2 2.4 2.2s2.4-.8 2.4-2.2h-.8c0 .8-.7 1.3-1.6 1.3s-1.6-.5-1.6-1.3z"/><path d="M24 76h52v6H24z"/><path d="M14 82h72v6H14z"/><path d="M6 88h88v4H6z"/><path d="M46 92V76h8v16z" fill="#000" opacity=".22"/><path d="M47 77h6v1h-6zM47 80h6v1h-6zM47 83h6v1h-6zM47 86h6v1h-6zM47 89h6v1h-6z"/></g>` },
      // Xe tuk-tuk
      'th-tuktuk': { nen: ['#e3b420', '#946d05'], ve: '<g fill="#fff"><path d="M8 30c3 4 7 5 12 4h52c6 0 11-3 14-8l.5 3c-3 6-8 9-14 9H20c-6 0-10-3-12.5-8z"/><path d="M17 37h2.6v26H17zM58 37h2.6v26H58zM78 36h2.4v14H78z"/><path d="M12 52h50v14H12z"/><path d="M15 46h26v6H15z" opacity=".75"/><path d="M60 54l18-4h6l3 16H60z"/><path d="M64 56l12-3h5l1.5 7H64z" fill="#000" opacity="0.2"/><circle cx="86.5" cy="54" r="2.4"/><circle cx="26" cy="70" r="7"/><circle cx="78" cy="71" r="5.5"/><path d="M26 67a3 3 0 1 0 .01 0zM78 68.5a2.5 2.5 0 1 0 .01 0z" fill="#000" opacity="0.3"/><path d="M4 78h92v2H4z" opacity=".55"/></g>' },
    }
  },
  de: {
    // Lâu đài Neuschwanstein trên đồi rừng, dãy Alps tuyết phía sau (09.12.2026 — Đức đông người chơi thứ 4)
    ngay: { troi: ['#7ec4ee', '#c4e6f6', '#eef8ee'], alp: '#b4c6dc', tuyet: '#ffffff', rung: ['#6aa35a', '#3f7a3e', '#2f6232'], tuong: '#f6f1e6', bong: '#d9cfbd', mai: '#53668a', cua: '#7d8ca8', da: '#a39b8c', tor: '#d9a07a', tau: '#d8342c', mt: '#fff6c8', day: '#2f6232', bg: '#a4d8f2', lung: ['#c23a52', '#5e1024'] },
    dem: { troi: ['#0a1434', '#1b2c5e', '#36497a'], alp: '#2e3a5a', tuyet: '#8e9cc0', rung: ['#22382c', '#172a20', '#11201a'], tuong: '#8e8ea6', bong: '#6c6c86', mai: '#2a3450', cua: '#ffd77a', da: '#3c3a4a', tor: '#6e5a5e', tau: '#a8302a', mt: '#f3efd6', day: '#11201a', bg: '#152452', lung: ['#9a2c40', '#40091a'] },
    // Tàu hoả vùng chạy MỘT CHIỀU dưới thung lũng (đêm sáng đèn cửa sổ) + dù lượn ban ngày (Tegelberg cạnh lâu đài nổi tiếng dù lượn)
    dong: (p, dem) => {
      const toa = (x) => `<rect x="${x}" y="-10" width="22" height="9" rx="2" fill="${p.tau}"/><rect x="${x + 3}" y="-8" width="16" height="3" rx=".8" fill="${dem ? '#ffe39a' : '#d8eef8'}"/><circle cx="${x + 5}" cy="-.6" r="1.4" fill="#222"/><circle cx="${x + 17}" cy="-.6" r="1.4" fill="#222"/>`;
      return [
        { id: 'tau', lop: 'nen', tinh: false, x: 0, y: 344, kieu: 'troi', tu: -90, den: 400, giay: 30,
          svg: `<g transform="scale(1.1)">${toa(-50)}${toa(-26)}<path d="M-2 -1 V-10 H14 Q21 -10 21 -4 V-1Z" fill="${p.tau}"/><path d="M12 -8.4 H16.5 Q19 -8.4 19.4 -5.6 H12Z" fill="${dem ? '#ffe39a' : '#d8eef8'}"/><circle cx="3" cy="-.6" r="1.4" fill="#222"/><circle cx="15" cy="-.6" r="1.4" fill="#222"/>${dem ? '<path d="M21 -4 L36 -7 V-1Z" fill="#fff6c0" opacity=".35"/>' : ''}</g>` },
        ...(dem ? [] : [{ id: 'du', lop: 'nen', tinh: false, x: 0, y: 150, kieu: 'troi', tu: 340, den: -40, giay: 80, nhap: 5,
          svg: '<g><path d="M-15 0 Q0 -9 15 0 Q0 -5 -15 0Z" fill="#f2b33a"/><path d="M-15 0 Q-7 -5.6 0 -6.3 V-3.4 Q-8 -3 -15 0Z" fill="#e9473f"/><g stroke="#4a4a5a" stroke-width=".4"><line x1="-14" y1="0" x2="0" y2="14"/><line x1="-6" y1="-2" x2="0" y2="14"/><line x1="6" y1="-2" x2="0" y2="14"/><line x1="14" y1="0" x2="0" y2="14"/></g><rect x="-1.4" y="13" width="2.8" height="5" rx="1.2" fill="#2f3a5a"/></g>' }])
      ];
    },
    ngang: true,
    ve: (p, dem, boDong = false, k = K300) => {
      const dinh = [[40, 238], [96, 212], [160, 234], [230, 222], [300, 240]];
      const tuyet = dinh.map(([x, y]) => `<path d="M${x} ${y} L${x - 13} ${y + 19} L${x - 6} ${y + 15} L${x} ${y + 22} L${x + 6} ${y + 15} L${x + 13} ${y + 19}Z" fill="${p.tuyet}"/>`).join('');
      const non = (x, y, w, h) => `<path d="M${x - 2} ${y + 2} L${x + w / 2} ${y - h} L${x + w + 2} ${y + 2}Z" fill="${p.mai}"/>`;
      const thap = (x, y, w, h, nh) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${p.tuong}"/><rect x="${x + w * .62}" y="${y}" width="${w * .38}" height="${h}" fill="${p.bong}" opacity=".7"/>${non(x, y, w, nh)}`;
      const cua = (xs, ys, w = 4, h = 7) => `<g fill="${p.cua}">${ys.map((y) => xs.map((x) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="1.6"/>`).join('')).join('')}</g>`;
      // Cửa sổ VÒM cao hẹp GHÉP ĐÔI như Palas thật (rà soát 09.12: lưới cửa vuông nhìn như khách sạn)
      const vom = (cap, ys) => `<g fill="${p.cua}">${ys.map((y) => cap.flat().map((x) => `<path d="M${x} ${y + 12}V${y + 1.7}A1.7 1.7 0 0 1 ${x + 3.4} ${y + 1.7}V${y + 12}Z"/>`).join('')).join('')}</g>`;
      const cay = (x, y, s) => `<path d="M${x} ${y} L${x + 6 * s} ${y - 18 * s} L${x + 12 * s} ${y}Z" fill="${p.rung[2]}"/>`;
      const lauDai = `<path d="M62 340 C78 310 96 300 110 300 L198 300 C212 302 226 318 238 340Z" fill="${p.rung[1]}"/><path d="M104 318 C108 306 112 302 120 302 L192 302 C198 304 202 310 206 318 L196 324 L180 316 L160 326 L140 316 L122 324Z" fill="${p.da}"/>${[[70, 334], [84, 322], [98, 330], [206, 326], [218, 334], [194, 336], [150, 338], [124, 336]].map(([x, y]) => cay(x, y, .9)).join('')}
        <rect x="70" y="282" width="24" height="22" fill="${p.tor}"/><g fill="${p.tor}"><rect x="70" y="278" width="4" height="4"/><rect x="77" y="278" width="4" height="4"/><rect x="84" y="278" width="4" height="4"/><rect x="90" y="278" width="4" height="4"/></g>
        ${thap(177, 204, 9.4, 98, 24)}<rect x="181.2" y="174" width="1" height="7" fill="${p.mai}"/>${thap(186, 250, 7, 52, 16)}
        ${thap(100, 256, 30, 46, 16)}${cua([106, 118], [266, 282])}
        ${thap(92, 262, 9, 40, 20)}
        ${thap(132, 226, 42, 76, 36)}${vom([[137, 141.6], [154, 158.6]], [238, 258, 278])}
        ${thap(125, 212, 9, 48, 22)}${thap(170, 222, 8, 34, 18)}${thap(116, 240, 7, 26, 15)}
        <rect x="80" y="300" width="132" height="6" fill="${p.bong}"/>`;
      return `${troi(p, k)}${dem ? lap(k, sao(38, 43)) : ''}
      ${lap(k, `<path d="M0 300 L40 238 L66 266 L96 212 L130 262 L160 234 L196 280 L230 222 L264 266 L300 240 V330 H0Z" fill="${p.alp}"/>${tuyet}`)}
      ${nen(k, `<path d="M0 318 C50 294 90 300 130 296 C180 292 230 302 300 312 V360 H0Z" fill="${p.rung[0]}"/>`)}
      ${lap(k, `<g opacity=".8">${[8, 30, 52, 228, 250, 272].map((x, i) => cay(x, 316 - (i % 2) * 4, .8)).join('')}</g>`)}
      ${giua(k, lauDai)}
      ${nen(k, `<rect y="342" width="300" height="2" fill="${p.da}" opacity=".7"/><path d="M0 344 H300 V600 H0Z" fill="${p.rung[1]}"/>`)}
      ${lap(k, [0, 22, 44, 66, 150, 172, 196, 218, 240, 262, 284].map((x, i) => cay(x - 4, 360 + (i % 3) * 6, 1 + (i % 2) * .3)).join(''))}`;
    },
    lung: {
      // Cổng Brandenburg
      'de-tor': { nen: ['#c23a52', '#5e1024'], ve: '<g fill="#fff"><path d="M6 84h88v4H6z"/><path d="M9 80h82v4H9z"/><path d="M12 44h4.5v36H12zM25 44h4.5v36H25zM38.5 44h4.5v36h-4.5zM57 44h4.5v36H57zM70.5 44h4.5v36h-4.5zM83.5 44h4.5v36h-4.5z"/><path d="M10 41h80v3H10z"/><path d="M9 32h82v9H9z"/><path d="M9 36h82v1.2H9z" fill="#000" opacity="0.18"/><path d="M30 24h40v8H30z"/><path d="M36 19h28v5H36z"/><path d="M38 19v-4.6l1.6-3.4h2.2l1.6 3.4V19zM44 19v-4.6l1.6-3.4h2.2l1.6 3.4V19zM50.6 19v-4.6l1.6-3.4h2.2l1.6 3.4V19zM56.6 19v-4.6l1.6-3.4h2.2l1.6 3.4V19z"/><path d="M48.4 19v-6h3.2v6z"/><circle cx="50" cy="10.6" r="1.7"/><path d="M52.6 13V1.6h1V13z"/><circle cx="53.1" cy="2.6" r="2.2" fill="none" stroke="#fff" stroke-width="1"/><path d="M1 56h8v28H1zM91 56h8v28h-8z"/><path d="M0 53h10v3H0zM90 53h10v3H90z"/></g>' },
      // Lâu đài Neuschwanstein
      'de-schloss': { nen: ['#7a4cd0', '#331a72'], ve: '<g fill="#fff"><path d="M6 92c8-10 16-14 26-14h40c10 0 18 4 24 14z" opacity=".55"/><path d="M40 44h26v36H40z"/><path d="M38 45l15-14 15 14z"/><path d="M70 30h7v50h-7z"/><path d="M68.5 31l5-22 5 22z"/><path d="M73 5h1v5h-1z"/><path d="M34 38h6v42h-6z"/><path d="M33 39l4-15 4 15z"/><path d="M64 42h5v20h-5z"/><path d="M63 43l3.5-11 3.5 11z"/><path d="M18 56h18v24H18z"/><path d="M16 57l11-9 11 9z"/><path d="M12 60h6v20h-6z"/><path d="M11 61l4-13 4 13z"/><path d="M78 64h14v16H78z"/><path d="M78 61h3v3h-3zM83.5 61h3v3h-3zM89 61h3v3h-3z"/><path d="M10 78h84v4H10z"/><path d="M44 50h3v5h-3zM51.5 50h3v5h-3zM59 50h3v5h-3zM44 60h3v5h-3zM51.5 60h3v5h-3zM59 60h3v5h-3zM44 70h3v5h-3zM51.5 70h3v5h-3zM59 70h3v5h-3zM22 62h3v5h-3zM29 62h3v5h-3z" fill="#000" opacity="0.2"/></g>' },
      // Tháp truyền hình Berlin
      'de-tv': { nen: ['#c8652a', '#6a280c'], ve: '<g fill="#fff"><path d="M49 0h2v17h-2z"/><path d="M47.4 15h5.2v7h-5.2z"/><circle cx="50" cy="34" r="13"/><ellipse cx="50" cy="34.6" rx="12.7" ry="2" fill="#000" opacity="0.22"/><path d="M44.6 46.4h10.8v2.6H44.6z"/><path d="M46.2 49h7.6l3 37H43.2z"/><path d="M20 86h60v4H20z"/><path d="M24 86l4-6h13l4 6zM55 86l4-6h13l4 6z" opacity=".8"/></g>' },
    }
  },
  cz: {
    // Praha: cầu Charles + tháp cầu Phố Cổ, nhà mái đỏ và lâu đài Praha trên đồi (không vẽ nhà thờ St. Vitus — luật tránh tôn giáo)
    ngay: { troi: ['#8ccbee', '#c9e6f5', '#f7f0e2'], nuoc: ['#6aa3bf', '#33708e'], doi: '#7ea65e', lau: '#f1e8d4', mai: ['#c8543a', '#d96a44', '#b84a32'], nha: ['#f2e2c0', '#e9c79c', '#f5ecd8', '#e8b58a', '#f0d6a8'], cua: '#7a6a5a', cau: '#b9a688', cau2: '#93806a', vom: '#3f7e9c', thap: '#7a6856', thapMai: '#4a5664', mt: '#fff3c0', day: '#33708e', bg: '#a8d6ef', lung: ['#3a5fcf', '#172a6e'] },
    dem: { troi: ['#0c1436', '#1e2c60', '#3e4a7e'], nuoc: ['#1d3a52', '#0e2236'], doi: '#22382a', lau: '#8a8498', mai: ['#5e2e2a', '#6a3428', '#552826'], nha: ['#6e6476', '#665a66', '#746a7a', '#6a5a60', '#70667a'], cua: '#ffd77a', cau: '#5a5262', cau2: '#433c4a', vom: '#14283a', thap: '#3a3440', thapMai: '#242a36', mt: '#f3efd6', day: '#0e2236', bg: '#16255a', lung: ['#2a4aa8', '#0e1c52'] },
    // Tàu du lịch sông Vltava trôi MỘT CHIỀU (đêm sáng cửa sổ) + chim ban ngày
    dong: (p, dem) => [
      { id: 'tau', lop: 'nen', x: 0, tinhX: 120, y: 392, kieu: 'troi', tu: 360, den: -70, giay: 65, nhap: 1,
        svg: `<g transform="scale(1.15)"><path d="M-32 0 H32 L26 8 H-27Z" fill="${dem ? '#cfc8d8' : '#f6f2ea'}"/><rect x="-24" y="-9" width="44" height="9" rx="2.5" fill="${dem ? '#2a3e66' : '#2f5d8a'}"/><g fill="${dem ? '#ffe39a' : '#cfe8f6'}">${[-21, -14, -7, 0, 7, 14].map((x) => `<rect x="${x}" y="-7" width="4.6" height="4" rx="1"/>`).join('')}</g><rect x="-30" y="1.5" width="60" height="1.2" fill="${dem ? '#8a7a9a' : '#c84a3a'}"/></g>` },
      ...(dem ? [] : [{ id: 'chim', lop: 'trai', tinh: false, x: 0, y: 160, kieu: 'troi', tu: -60, den: 900, giay: 75, nhap: 3,
        svg: '<g fill="none" stroke="#3d4a5a" stroke-width="1.4" stroke-linecap="round"><path d="M0 0 Q3 -3 6 0 Q9 -3 12 0"/><path d="M16 -6 Q18.5 -8.5 21 -6 Q23.5 -8.5 26 -6"/><path d="M10 8 Q12 6 14 8 Q16 6 18 8"/></g>' }])
    ],
    ngang: true,
    ve: (p, dem, boDong = false, k = K300) => {
      const nha = [[16, 286, 20, 30], [38, 280, 18, 36], [58, 288, 22, 28], [82, 284, 18, 32], [102, 292, 22, 24], [126, 288, 18, 28], [146, 296, 22, 20], [170, 300, 18, 16], [190, 302, 20, 14]];
      const nhaSvg = nha.map(([x, y, w, h], i) => `<rect x="${x}" y="${y}" width="${w}" height="${h + 10}" fill="${p.nha[i % 5]}"/><path d="M${x - 2} ${y + 1} L${x + w / 2} ${y - 12} L${x + w + 2} ${y + 1}Z" fill="${p.mai[i % 3]}"/><g fill="${p.cua}" opacity="${dem ? .9 : .55}"><rect x="${x + 3}" y="${y + 5}" width="3.4" height="5"/><rect x="${x + w - 6.4}" y="${y + 5}" width="3.4" height="5"/>${h > 22 ? `<rect x="${x + 3}" y="${y + 15}" width="3.4" height="5"/><rect x="${x + w - 6.4}" y="${y + 15}" width="3.4" height="5"/>` : ''}</g>`).join('');
      const petrin = `<g stroke="${dem ? '#5a5262' : '#7a6a5a'}" stroke-width="1" fill="none"><path d="M184 266 L189.4 228 M196 266 L190.6 228 M185.5 256 H194.5 M187 246 H193 M188 237 H192 M185.5 256 L193 246 M194.5 256 L187 246"/></g><rect x="188.6" y="222" width="2.8" height="7" fill="${dem ? '#5a5262' : '#7a6a5a'}"/>`;
      const lau = `<rect x="30" y="244" width="124" height="22" fill="${p.lau}"/><path d="M28 246 L36 234 H148 L156 246Z" fill="${p.mai[2]}"/><g fill="${p.cua}" opacity="${dem ? .9 : .45}">${Array.from({ length: 14 }, (_, i) => `<rect x="${35 + i * 8.4}" y="250" width="3.4" height="5"/><rect x="${35 + i * 8.4}" y="258" width="3.4" height="5"/>`).join('')}</g>`;
      const tru = [0, 60, 120, 180, 240, 300];
      const vom = tru.slice(0, -1).map((a, i) => { const b = tru[i + 1] - 7; const a2 = a + 7; const m = (a2 + b) / 2;
        // Lòng vòm là MẶT NƯỚC (09.12.2026, chủ dự án: "trên mobile cầu cao hơn mặt nước" — lòng vòm tô `vom` tối, bản đêm trùng màu trời → cầu lơ lửng);
        // chỉ dải bóng sát mép trên vòm giữ màu tối cho có chiều sâu
        return `<path d="M${a2} 352 V338 Q${m} 322 ${b} 338 V352Z" fill="${p.nuoc[0]}"/><path d="M${a2} 338 Q${m} 322 ${b} 338 V343 Q${m} 329 ${a2} 343Z" fill="${p.vom}" opacity=".85"/><path d="M${a2 + 2} 346 H${b - 2}" stroke="#fff" stroke-opacity="${dem ? .12 : .3}" stroke-width="1.2" stroke-linecap="round"/>`; }).join('');
      const cau = `<rect x="0" y="312" width="300" height="5" fill="${p.cau2}"/><rect x="0" y="317" width="300" height="35" fill="${p.cau}"/>${vom}${tru.map((x) => `<path d="M${x - 7} 352 V340 L${x} 334 L${x + 7} 340 V352Z" fill="${p.cau2}"/>`).join('')}`;
      const den = `<g>${Array.from({ length: 10 }, (_, i) => `<rect x="${14 + i * 30}" y="300" width="1.2" height="12" fill="${p.cau2}"/><circle cx="${14.6 + i * 30}" cy="299" r="${dem ? 2 : 1.4}" fill="${dem ? '#ffd77a' : p.cau2}"/>`).join('')}</g>`;
      const thapCau = `<rect x="226" y="226" width="32" height="126" fill="${p.thap}"/><rect x="246" y="226" width="12" height="126" fill="#000" opacity=".14"/><rect x="220" y="223" width="44" height="5" fill="${p.thap}"/><path d="M222 224 L242 178 L262 224Z" fill="${p.thapMai}"/><path d="M220 226 L223.5 204 L227 226Z M257 226 L260.5 204 L264 226Z" fill="${p.thapMai}"/><rect x="241.4" y="170" width="1.2" height="9" fill="${p.thapMai}"/><path d="M234 312 V292 C234 286 238 280 242 276 C246 280 250 286 250 292 V312Z" fill="${dem ? '#0c1220' : '#3a3028'}"/><g fill="${dem ? '#ffd77a' : '#4a3e34'}" opacity="${dem ? .85 : .6}"><path d="M232 262 V250 L235 246 L238 250 V262Z M246 262 V250 L249 246 L252 250 V262Z"/></g><rect x="230" y="272" width="24" height="10" fill="#000" opacity=".12"/>`;
      // LẬT NGANG cả cụm (tháp sang trái, lâu đài sang phải): đặt tháp bên phải thì chóp đâm vào mặt trời/trăng cố định góc phải
      const lat = (x) => `<g transform="translate(300 0) scale(-1 1)">${x}</g>`;
      return `${troi(p, k)}${dem ? lap(k, sao(36, 53)) : ''}
      ${nen(k, lat(`<path d="M0 304 C40 262 90 250 150 258 C200 264 240 286 300 296 V340 H0Z" fill="${p.doi}"/>`))}
      ${giua(k, lat(petrin + lau + nhaSvg))}
      ${trai(k, lat(`<rect x="266" y="300" width="34" height="20" fill="${p.nha[3]}"/><path d="M264 301 L283 288 L302 301Z" fill="${p.mai[1]}"/>`))}
      ${nen(k, '<rect y="330" width="300" height="270" fill="url(#n)"/>')}
      ${nen(k, cau + den)}
      ${giua(k, lat(thapCau))}
      ${lap(k, `<g stroke="#fff" stroke-opacity="${dem ? .16 : .3}" stroke-width="2" stroke-linecap="round"><line x1="20" y1="372" x2="70" y2="372"/><line x1="170" y1="420" x2="240" y2="420"/><line x1="50" y1="452" x2="110" y2="452"/></g>`)}
      ${dem ? lap(k, `<g stroke="#ffd77a" stroke-opacity=".22" stroke-width="1.6" stroke-linecap="round">${Array.from({ length: 10 }, (_, i) => { const x = 14.6 + i * 30; return `<line x1="${x - 5}" y1="358" x2="${x + 5}" y2="358"/><line x1="${x - 3}" y1="${363 + (i % 2) * 2}" x2="${x + 4}" y2="${363 + (i % 2) * 2}"/><line x1="${x - 2}" y1="369" x2="${x + 2}" y2="369"/>`; }).join('')}</g>`) : ''}
      ${boDong ? '' : datVat(CANH.cz.dong(p, dem))}`;
    },
    lung: {
      // Tháp cầu Phố Cổ (cửa vào cầu Charles)
      'cz-thap': { nen: ['#c23a52', '#5e1024'], ve: '<g fill="#fff"><path d="M34 34L50 3l16 31z"/><path d="M49.4 0h1.2v5h-1.2z"/><path d="M29 36l2.6-17 2.6 17zM65.8 36l2.6-17 2.6 17z"/><path d="M28 33h44v4.5H28z"/><path d="M32 37h36v51H32z"/><path d="M38 50v-6l2.5-3.4 2.5 3.4v6zM57 50v-6l2.5-3.4 2.5 3.4v6z" fill="#000" opacity="0.22"/><path d="M42 74V62C42 58 46 54.5 50 52C54 54.5 58 58 58 62V74z" fill="#000" opacity="0.3"/><path d="M0 70h32v4H0zM68 70h32v4H68z"/><path d="M0 74h32v14h-6c0-5-4-8-9-8s-9 3-9 8H0zM68 74h32v14h-6c0-5-4-8-9-8s-9 3-9 8h-8z"/><path d="M0 90c12-3 25-3 37 0s25 3 37 0 20-2 26 0v6H0z" opacity=".55"/></g>' },
      // Đồng hồ thiên văn Praha (Orloj)
      'cz-orloj': { nen: ['#2e8f4e', '#0f4624'], ve: `<g fill="#fff"><path d="M66 14h20v78H66z" opacity=".75"/><path d="M64 14l12-12 12 12z" opacity=".75"/><path d="M35 26L50 3l15 23z"/><path d="M49.3 1.6h1.4v3h-1.4z"/><circle cx="50" cy="1.6" r="1.4"/><path d="M30 26h40v66H30z"/><path d="M38 21v-5a2.5 2.5 0 0 1 5 0v5zM57 21v-5a2.5 2.5 0 0 1 5 0v5z" fill="#000" opacity="0.3"/><path d="M37 28h26v1.4H37z" fill="#000" opacity="0.2"/></g><g fill="none" stroke="#000" stroke-opacity=".32"><circle cx="50" cy="45" r="14" stroke-width="1.6"/><circle cx="50" cy="45" r="10.4" stroke-width="1"/><circle cx="50" cy="41.5" r="6.4" stroke-width="1.4"/><circle cx="50" cy="77" r="10" stroke-width="1.6"/><circle cx="50" cy="77" r="6" stroke-width="1"/></g><g fill="#000" fill-opacity=".38">${Array.from({ length: 24 }, (_, i) => { const a = i / 24 * Math.PI * 2; return `<circle cx="${(50 + Math.cos(a) * 12.2).toFixed(1)}" cy="${(45 + Math.sin(a) * 12.2).toFixed(1)}" r=".6"/>`; }).join('')}<path d="M49.4 45l.6-12 .6 12z"/><path d="M50 45l8.6 4.6-.7 1.1z"/><circle cx="50" cy="45" r="1.8"/><circle cx="50" cy="77" r="2.2"/></g>` },
      // Nhà Khiêu vũ (Tančící dům)
      'cz-dance': { nen: ['#7a4cd0', '#331a72'], ve: `<g fill="#fff"><path d="M14 30h30l6 4-10 22 3 22v6H17v-6l5-20z"/><path d="M16 36h28M19 42h24M21.6 48h20M22.4 56h18.6M22 64h19.6M20 72h22" stroke="#000" stroke-opacity=".2" stroke-width="1"/><path d="M19 84h2.4v8H19zM28.4 84h2.4v8h-2.4zM38 84h2.4v8H38z"/><path d="M46 30h38v62H46z"/>${Array.from({ length: 7 }, (_, r) => Array.from({ length: 4 }, (_, c) => `<rect x="${51 + c * 8.4}" y="${(34 + r * 8 + Math.sin((c + r) * 1.3) * 2.2).toFixed(1)}" width="4.6" height="4" fill="#000" opacity=".22"/>`).join('')).join('')}<circle cx="57" cy="21" r="9.5"/><path d="M54 30h6v-2h-6z"/></g><g fill="none" stroke="#000" stroke-opacity=".25" stroke-width=".9"><path d="M48.5 17c5 4 12 4 17 0M48 23c5 4 13 4 18 0M51 13c2 5 2 11 0 17M57 11.5c2.4 6 2.4 13 0 19M63 13c-2 5-2 11 0 17"/></g><path d="M10 92h80v4H10z" fill="#fff"/>` },
    }
  },
  in: {
    // Hawa Mahal (Cung điện Gió, Jaipur) — mặt tiền hồng nhiều tầng cửa sổ; diều bay (Jaipur nổi tiếng thả diều)
    ngay: { troi: ['#78c4ef', '#bfe3f5', '#fff0d6'], hong: '#e3826c', hong2: '#ef9c86', o: '#f9cdb9', toi: '#b25848', vien: '#fbeadf', duong: '#dcb98e', doi: '#caa47c', mt: '#fff2a6', day: '#c9a072', bg: '#9ed6f2', lung: ['#1d8a82', '#0a4548'] },
    dem: { troi: ['#0e1236', '#26265e', '#4a3a72'], hong: '#7a3e46', hong2: '#8c4a52', o: '#ffc56a', toi: '#46202a', vien: '#b8909a', duong: '#4a3a46', doi: '#3e3044', mt: '#f3efd6', day: '#3a2c38', bg: '#1c1f52', lung: ['#156860', '#06302e'] },
    dong: (p, dem) => dem ? [] : [[64, 150, '#e9473f', 0], [232, 128, '#3a8fe0', 1], [186, 186, '#f2b33a', 2]].map(([x, y, c, i]) => ({ id: `dieu${i}`, lop: 'giua', x, y, kieu: 'nhap', bien: 4, ngang: 6, giay: 5 + i * 1.2,
      svg: `<path d="M0 -10 L8 0 L0 12 L-8 0Z" fill="${c}"/><path d="M0 -10 V12 M-8 0 H8" stroke="#fff" stroke-opacity=".55" stroke-width=".7"/><path d="M0 12 q3 5 0 10 q-3 5 0 10" stroke="${c}" stroke-width="1.2" fill="none"/>` })),
    ngang: true,
    ve: (p, dem, boDong = false, k = K300) => {
      // HAWA MAHAL = các CỘT BAN CÔNG DỌC (jharokha) như ảnh thật, cột giữa cao nhất, hai bên thấp dần theo đường cong; đỉnh mỗi cột
      // một mái vòm nhỏ + chóp (rà soát 09.12: bản tầng ngang trông như kim tự tháp bậc). Ô cửa vẽ MỘT lần (<g id="o">) rồi <use> lại
      // — vẽ thẳng từng ô làm CSS nặng gấp 3 (cảnh có 5 bản: ngày, xem trước, đêm, 2 khổ ngang).
      const o = `<defs><g id="o"><rect x="-3.4" y="0" width="6.8" height="8.6" rx="3.2" fill="${p.o}"/><rect x="-4.4" y="9" width="8.8" height="1.3" fill="${p.vien}"/></g></defs>`;
      const ban = Array.from({ length: 13 }, (_, i) => { const cx = +(50 + 200 / 13 * (i + .5)).toFixed(1); return `M${cx - 5} 334V316Q${cx} 308 ${cx + 5} 316V334Z`; }).join('');
      const cot = Array.from({ length: 11 }, (_, i) => {
        const cx = +(66 + i * 16.8).toFixed(1), top = Math.round(300 - 98 * (1 - ((i - 5) / 5.9) ** 2));
        let g = `<rect x="${cx - 7.6}" y="${top}" width="15.2" height="${302 - top}" fill="${p.hong}"/><rect x="${cx + 3.6}" y="${top}" width="4" height="${302 - top}" fill="#000" opacity=".08"/><path d="M${cx - 8.4} ${top + .6}Q${cx} ${top - 11} ${cx + 8.4} ${top + .6}Z" fill="${p.hong2}"/><rect x="${cx - .5}" y="${top - 14}" width="1" height="5" fill="${p.vien}"/>`;
        for (let y = top + 5; y < 292; y += 13) g += `<use href="#o" x="${cx}" y="${y}"/>`;
        return g;
      }).join('');
      const mat = o + `<rect x="50" y="300" width="200" height="34" fill="${p.hong}"/><rect x="50" y="300" width="200" height="2.4" fill="${p.vien}"/><path d="${ban}" fill="${p.toi}"/>` + cot;
      const dinh = '';
      const benh = (x, w) => `<rect x="${x}" y="300" width="${w}" height="34" fill="${p.hong}"/><g fill="${p.hong}">${Array.from({ length: Math.floor(w / 8) }, (_, i) => `<rect x="${x + 1 + i * 8}" y="296" width="5" height="4"/>`).join('')}</g><g fill="${p.toi}">${Array.from({ length: Math.floor(w / 14) }, (_, i) => `<path d="M${x + 5 + i * 14} 334 V318 Q${x + 9 + i * 14} 312 ${x + 13 + i * 14} 318 V334Z"/>`).join('')}</g>`;
      return `${troi(p, k)}${dem ? lap(k, sao(36, 71)) : ''}
      ${lap(k, `<path d="M0 296 C30 266 70 262 110 276 C150 290 190 258 230 262 C260 266 280 280 300 286 V340 H0Z" fill="${p.doi}" opacity=".75"/><g fill="${p.doi}">${Array.from({ length: 9 }, (_, i) => `<rect x="${196 + i * 6}" y="${258 - (i % 2) * 3}" width="3.6" height="5"/>`).join('')}</g><rect x="196" y="262" width="52" height="6" fill="${p.doi}"/>`)}
      ${trai(k, benh(0, 44))}${phai(k, benh(256, 44))}
      ${giua(k, mat + dinh)}
      ${nen(k, `<rect y="334" width="300" height="266" fill="${p.duong}"/><rect y="334" width="300" height="3" fill="${p.vien}" opacity=".6"/>`)}
      ${boDong ? '' : giua(k, datVat(CANH.in.dong(p, dem)))}`;
    },
    lung: {
      // Lăng Taj Mahal
      'in-taj': { nen: ['#1d8a82', '#0a4548'], ve: '<g fill="#fff"><path d="M6 86h88v6H6z"/><path d="M10 40h4v46h-4zM86 40h4v46h-4z"/><path d="M9 50h6v2H9zM9 62h6v2H9zM9 74h6v2H9zM85 50h6v2h-6zM85 62h6v2h-6zM85 74h6v2h-6z"/><path d="M8.5 40.5c0-3 1.5-5 3.5-5.5 2 .5 3.5 2.5 3.5 5.5zM84.5 40.5c0-3 1.5-5 3.5-5.5 2 .5 3.5 2.5 3.5 5.5z"/><path d="M11.6 31h.8v4h-.8zM87.6 31h.8v4h-.8z"/><path d="M22 54h56v32H22z"/><path d="M37 42h26v44H37z"/><path d="M43 86V64C43 59 46.5 55.5 50 53C53.5 55.5 57 59 57 64V86z" fill="#000" opacity="0.25"/><path d="M26 66v-6C26 58 27.2 57 28.5 56C29.8 57 31 58 31 60v6zM26 82v-7C26 73 27.2 72 28.5 71C29.8 72 31 73 31 75v7zM69 66v-6C69 58 70.2 57 71.5 56C72.8 57 74 58 74 60v6zM69 82v-7C69 73 70.2 72 71.5 71C72.8 72 74 73 74 75v7z" fill="#000" opacity="0.22"/><path d="M50 8c-2 3-4 5-7 7-6 4-9 9-9 16 0 4.4 1.8 8.2 4.4 11h23.2c2.6-2.8 4.4-6.6 4.4-11 0-7-3-12-9-16-3-2-5-4-7-7z"/><path d="M49.3 0h1.4v9h-1.4z"/><circle cx="50" cy="4.4" r="1.5"/><path d="M24 54c0-4 2-6.4 4.5-7.2 2.5.8 4.5 3.2 4.5 7.2zM67 54c0-4 2-6.4 4.5-7.2 2.5.8 4.5 3.2 4.5 7.2z"/></g>' },
      // Hawa Mahal
      'in-hawa': { nen: ['#3a5fcf', '#172a6e'], ve: `<g fill="#fff"><path d="M6 62h88v28H6z"/>${Array.from({ length: 9 }, (_, i) => { const cx = 14 + i * 9, top = +(60 - 44 * (1 - ((i - 4) / 4.8) ** 2)).toFixed(1); let c = `<path d="M${cx - 4} ${top}h8v${(62 - top).toFixed(1)}h-8z"/><path d="M${cx - 4.6} ${top + .4}Q${cx} ${(top - 6.5).toFixed(1)} ${cx + 4.6} ${top + .4}z"/><path d="M${cx - .4} ${(top - 9).toFixed(1)}h.8v3h-.8z"/>`; for (let y = top + 4; y < 58; y += 8) c += `<rect x="${cx - 2}" y="${y.toFixed(1)}" width="4" height="5.4" rx="2" fill="#000" opacity=".25"/>`; c += `<rect x="${cx - 2}" y="66" width="4" height="6" rx="2" fill="#000" opacity=".25"/><path d="M${cx - 2.6} 90V82q2.6-4 5.2 0V90z" fill="#000" opacity=".25"/>`; return c; }).join('')}<path d="M6 76h88v1.6H6z" fill="#000" opacity=".18"/></g>` },
      // Cổng Ấn Độ (Mumbai)
      'in-gateway': { nen: ['#2e8f4e', '#0f4624'], ve: '<g fill="#fff"><path d="M28 30h44v56H28z"/><path d="M40 86V58C40 50 45 45 50 41C55 45 60 50 60 58V86z" fill="#000" opacity="0.28"/><path d="M34 34.5h32v4H34z" fill="#000" opacity="0.12"/><path d="M35 35.5h1.6v2H35zM38.6 35.5h1.6v2h-1.6zM42.2 35.5h1.6v2h-1.6zM45.8 35.5h1.6v2h-1.6zM49.4 35.5h1.6v2h-1.6zM53 35.5h1.6v2H53zM56.6 35.5h1.6v2h-1.6zM60.2 35.5h1.6v2h-1.6zM63.8 35.5h1.6v2h-1.6z" fill="#000" opacity="0.25"/><path d="M26 20h11v10H26zM63 20h11v10H63z"/><path d="M25.5 20.5c0-3 2.6-5.2 6-5.6 3.4.4 6 2.6 6 5.6zM62.5 20.5c0-3 2.6-5.2 6-5.6 3.4.4 6 2.6 6 5.6z"/><path d="M31 11.5h1v3.6h-1zM68 11.5h1v3.6h-1z"/><path d="M37 25h26v5H37z"/><path d="M8 54h20v32H8zM72 54h20v32H72z"/><path d="M13 86V72q5-7 10 0v14zM77 86V72q5-7 10 0v14z" fill="#000" opacity="0.25"/><path d="M7 49h6v5H7zM87 49h6v5h-6z"/><path d="M6.6 49.4c0-2.4 1.5-4 3.4-4.4 1.9.4 3.4 2 3.4 4.4zM86.6 49.4c0-2.4 1.5-4 3.4-4.4 1.9.4 3.4 2 3.4 4.4z"/><path d="M4 86h92v3H4z"/><path d="M0 90c12-3 25-3 37 0s25 3 37 0 20-2 26 0v6H0z" opacity=".55"/></g>' },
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
  'us-tudo': 'ngoc', 'us-cong': 'dat', 'us-empire': 'ruou', 'vn-halong': 'dat', 'vn-motcot': 'ruou', 'vn-thaprua': 'than',
  'br-sugar': 'ruou', 'br-cristo': 'rung', 'br-brasilia': 'tim', 'tr-kk': 'ruou', 'tr-galata': 'tim', 'tr-xanh': 'ngoc',
  'cn-thanh': 'ruou', 'cn-thiendan': 'than', 'cn-minhchau': 'tim', 'mx-chichen': 'dat', 'mx-thienthan': 'than', 'mx-bellas': 'rung',
  'th-chonoi': 'dat', 'th-arun': 'ngoc', 'th-tuktuk': 'tim',
  // 09.12.2026: màu lưng chọn TƯƠNG PHẢN với tông cảnh (chủ dự án: "mặt lưng phải nổi bật, đừng quá lẫn hình nền")
  'de-tor': 'ruou', 'de-schloss': 'tim', 'de-tv': 'dat', 'cz-thap': 'ruou', 'cz-orloj': 'rung', 'cz-dance': 'tim',
  'in-taj': 'ngoc', 'in-hawa': 'than', 'in-gateway': 'rung'
};
/** Dải sóng nước dưới chân địa danh — lá tranh bỏ nó (chủ dự án: "bỏ đường lượn trắng ở nửa bên dưới mỗi lá"). */
/** Khung bao phần ĐÃ VẼ của từng địa danh (bản bỏ sóng), toạ độ viewBox 0 0 100 96: [x0, y0, x1, y1]. Đo bằng kênh alpha
 * (vẽ ảnh lên canvas, tìm điểm alpha > 20) ngày 05.12.2026 — VẼ LẠI hình nào thì đo lại hình đó. Lá tranh cắt khung VUÔNG quanh
 * tâm khung bao để địa danh nằm CHÍNH GIỮA lá (chủ dự án 05.12.2026: "cho biểu tượng nhỏ hơn và cân đối ở giữa, giờ có vẻ nó lệch
 * xuống dưới" — hình gốc nằm sát đáy viewBox, nhiều hình trống cả nửa trên như Chichén Itzá, chợ nổi). */
const KHUNG_TRANH = {"us-tudo":[26.5,2,66.8,87.8],"us-cong":[0,13.5,99.8,83.8],"us-empire":[26,0,73.8,87.8],"vn-halong":[5,23.3,96.8,73.8],"vn-motcot":[2,6.5,97.8,88.3],"vn-thaprua":[14,7.3,87.8,81.8],"br-sugar":[4,18.5,87.8,85.8],"br-cristo":[6,13.5,93.8,95.8],"br-brasilia":[16,10,83.8,83.8],"tr-kk":[0,6.5,99.8,95.8],"tr-galata":[24,0,75.9,90.9],"tr-xanh":[0,10.1,99.9,95.9],"cn-thanh":[0,16.5,99.8,95.8],"cn-thiendan":[4,2.2,95.9,84.9],"cn-minhchau":[24,0,75.8,88.8],"mx-chichen":[10,42,89.8,85.8],"mx-thienthan":[26,1,73.8,87.8],"mx-bellas":[4,4.4,95.9,89.9],"th-chonoi":[4,47.5,96.3,89.7],"th-arun":[6,3,93.9,91.9],"th-tuktuk":[4,26,95.8,79.8],"de-tor":[0,0,99.9,87.9],"de-schloss":[6,5,95.9,91.9],"de-tv":[20,0,79.9,89.9],"cz-thap":[0,0,99.9,87.9],"cz-orloj":[30,0.2,87.9,91.9],"cz-dance":[10,11.4,89.9,95.9],"in-taj":[6,0,93.9,91.9],"in-hawa":[6,7,93.9,89.9],"in-gateway":[4,11.5,95.9,88.9]};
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
       Luật trong khung máy tính (`data-may`) THẮNG luật kéo-lên chung ở may-tinh.css nhờ lặp [data-canh] (độ đặc cao hơn).
       CANH GIỮA DỌC (`center center`, 09.12.2026 — chủ dự án: "cái cầu séc trên giao diện máy tính bị mất", MacBook 1512×780): neo
       mép trên thì màn rộng hơn 1,6 phóng theo bề ngang, danh thắng (y≈300 của 70–670) tụt xuống ~50% chiều cao, nằm sau nút
       Chiến dịch. Canh giữa: phần dư cắt đều trên/dưới → danh thắng ở ~36–41% mọi tỉ lệ. VatDong.vue dùng xMidYMid cho khớp. */
    if (c.ngang) {
      const kN = { W: W_NGANG };
      if (coDong) dongRa[id].ngang = { W: W_NGANG, ngay: c.dong(c.ngay, false).map((v) => vatTheoKho(v, kN)), dem: c.dong(c.dem, true).map((v) => vatTheoKho(v, kN)) };
      for (const dem of [false, true]) {
        const p = dem ? c.dem : c.ngay;
        const sel = `:root[data-skin='keo'][data-may]${dem ? "[data-theme='dark']" : ''}[data-canh='${id}'][data-canh]`;
        css += `${sel} #app {\n  background: var(--thien-the), ${uri(svg(c.ve(p, dem, coDong, kN), p.day, kN))} center center / cover no-repeat, ${dem ? 'rgba(16, 24, 66, .3)' : 'rgba(255, 255, 255, .12)'};\n}\n`;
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
      if (TRANH_MAU[ma] === 'than') css += `:root[data-theme='dark'][data-lung='${ma}'] { --lt0: #7d95ff; --lt1: #4a6cf0; --lt2: #2a3cb0; }\n`;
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
  css += `:root[data-la-tranh][data-skin='keo'][data-theme='dark'][data-canh^='qg-'][data-lung] .card .face.back {\n  box-shadow: inset 0 1px 0 rgba(255, 255, 255, .55), inset 0 0 0 1.5px rgba(255, 255, 255, .35), inset 0 -3px 8px rgba(0, 0, 0, .28), 0 0 10px rgba(170, 190, 255, .28), 0 6px 14px rgba(0, 0, 0, .35) !important;\n}\n`;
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
