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
const may = (x, y0, s, dem = false) => {
  const y = y0 + 55;   // khung nhìn bắt đầu ở y=70 — hạ mây xuống cho khỏi lấp sau thanh trên cùng
  const sang = dem ? '#e4e8ff' : '#ffffff', bong = dem ? '#aab3e6' : '#e3eefb', op = dem ? .42 : .95;
  const cum = [[-1.1, .15, .55], [-.45, -.25, .75], [.35, -.35, .85], [1.05, .05, .6], [.1, .2, .7]];
  const tron = (mau, dy) => cum.map(([cx, cy, cr]) => `<circle cx="${x + cx * s}" cy="${y + cy * s + dy}" r="${cr * s}" fill="${mau}"/>`).join('');
  return `<g opacity="${op}"><clipPath id="m${x}${y}"><rect x="${x - 2.2 * s}" y="${y - 2 * s}" width="${4.4 * s}" height="${2.45 * s}"/></clipPath><g clip-path="url(#m${x}${y})">${tron(bong, s * .12)}${tron(sang, 0)}</g><rect x="${x - 1.55 * s}" y="${y + .38 * s}" width="${3.1 * s}" height="${.07 * s}" rx="${.035 * s}" fill="${bong}"/></g>`;
};
const troi = (p) => `<defs><linearGradient id="t" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${p.troi[0]}"/><stop offset=".6" stop-color="${p.troi[1]}"/><stop offset="1" stop-color="${p.troi[2]}"/></linearGradient>${p.nuoc ? `<linearGradient id="n" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${p.nuoc[0]}"/><stop offset="1" stop-color="${p.nuoc[1]}"/></linearGradient>` : ''}</defs><rect width="300" height="600" fill="url(#t)"/>`;

export const CANH = {
  us: {
    ngay: { troi: ['#ff9a6a', '#ffcf8a', '#ffe7c4'], nuoc: ['#3d8fd0', '#2563a8'], doi: '#5b7f3c', doi2: '#7aa04a', cau: '#d9462b', mt: '#ffef9e', day: '#2563a8', bg: '#ffb27a', lung: ['#2f5bd6', '#14287a'] },
    dem: { troi: ['#0d1340', '#28306e', '#56407a'], nuoc: ['#1a2a5c', '#0e1838'], doi: '#1c2a2a', doi2: '#263a34', cau: '#b43a2a', mt: '#f3efd6', day: '#0e1838', bg: '#1a1f55', lung: ['#203f9e', '#0b1a52'] },
    ve: (p, dem) => `${troi(p)}${dem ? sao(40, 7) + may(90, 120, 20, true) : may(70, 110, 22) + may(150, 72, 14)}
      <path d="M0 330 Q70 290 140 320 T300 300 V360 H0Z" fill="${p.doi2}"/>
      <rect y="340" width="300" height="260" fill="url(#n)"/>
      <path d="M0 312 Q60 250 92 232 Q150 300 208 232 Q240 250 300 312" stroke="${p.cau}" fill="none" stroke-width="2"/>
      <g fill="${p.cau}"><rect x="86" y="210" width="12" height="150" rx="2"/><rect x="202" y="210" width="12" height="150" rx="2"/><rect x="83" y="230" width="18" height="6"/><rect x="199" y="230" width="18" height="6"/><rect x="83" y="270" width="18" height="6"/><rect x="199" y="270" width="18" height="6"/><rect x="0" y="318" width="300" height="7"/></g>
      <g stroke="${p.cau}" stroke-width="1" opacity=".7">${Array.from({ length: 14 }, (_, i) => { const x = 104 + i * 7; return `<line x1="${x}" y1="${262 + Math.abs(i - 6.5) * 6}" x2="${x}" y2="318"/>`; }).join('')}</g>
      <path d="M0 360 Q40 330 90 352 L90 380 H0Z" fill="${p.doi}"/>
      ${dem ? '<g fill="#ffd77a">' + Array.from({ length: 12 }, (_, i) => `<circle cx="${8 + i * 25}" cy="318" r="1.6"/>`).join('') + '</g>' : ''}`,
    lung: {
      'us-sao': { nen: ['#2f5bd6', '#14287a'], ve: '<path d="M50 10 61 38 92 39 67 57 76 88 50 70 24 88 33 57 8 39 39 38Z" fill="#fff"/>' },
      'us-thap': { nen: ['#e0553a', '#9e2a18'], ve: '<g fill="#fff"><rect x="28" y="12" width="12" height="78" rx="2"/><rect x="60" y="12" width="12" height="78" rx="2"/><rect x="24" y="26" width="52" height="7"/><rect x="24" y="48" width="52" height="7"/><rect x="24" y="70" width="52" height="7"/></g>' }
    }
  },
  vn: {
    ngay: { troi: ['#7fd0f0', '#bfe9f5', '#eef9f2'], nuoc: ['#3fb5b0', '#1f7f8f'], nui: ['#6fae7e', '#4f8f63', '#3a7550'], buom: '#c8572e', mt: '#fff6c8', day: '#1f7f8f', bg: '#9adcf2', lung: ['#2aa3a8', '#14606e'] },
    dem: { troi: ['#0b1838', '#1c3466', '#355a7a'], nuoc: ['#173d55', '#0b2236'], nui: ['#2a4a48', '#1f3a3a', '#152c2c'], buom: '#a8492a', mt: '#f3efd6', day: '#0b2236', bg: '#132a52', lung: ['#1d7a80', '#0b3a44'] },
    ve: (p, dem) => `${troi(p)}${dem ? sao(36, 11) + may(200, 110, 18, true) : may(120, 98, 22) + may(48, 62, 12)}
      <g fill="${p.nui[0]}" opacity=".75"><path d="M150 330 C150 250 172 236 182 238 C196 242 200 280 200 330Z"/><path d="M220 330 C222 270 236 262 246 266 C258 272 262 300 262 330Z"/></g>
      <g fill="${p.nui[1]}"><path d="M20 340 C18 240 46 214 62 222 C80 232 84 290 86 340Z"/><path d="M240 345 C238 262 262 240 276 248 C292 258 296 300 298 345Z"/></g>
      <rect y="330" width="300" height="270" fill="url(#n)"/>
      <path d="M100 360 C98 290 118 270 132 276 C146 284 150 320 152 360Z" fill="${p.nui[2]}"/>
      <g transform="translate(176 336)"><path d="M0 22 H54 L46 30 H8Z" fill="#6b3a22"/><path d="M14 22 V-14 L4 20Z M28 22 V-26 L14 20Z M42 22 V-12 L32 20Z" fill="${p.buom}"/><g stroke="#5a2c18" stroke-width="1.2"><line x1="14" y1="22" x2="14" y2="-14"/><line x1="28" y1="22" x2="28" y2="-26"/><line x1="42" y1="22" x2="42" y2="-12"/></g></g>
      <g stroke="#fff" stroke-opacity="${dem ? .18 : .35}" stroke-width="2" stroke-linecap="round"><line x1="30" y1="400" x2="80" y2="400"/><line x1="160" y1="430" x2="230" y2="430"/><line x1="60" y1="470" x2="120" y2="470"/></g>`,
    lung: {
      'vn-non': { nen: ['#e8a33a', '#a8621a'], ve: '<path d="M50 14 92 70 Q50 82 8 70Z" fill="#fff"/><path d="M30 62 Q50 72 70 62" stroke="#a8621a" stroke-width="2" fill="none" opacity=".5"/>' },
      'vn-thuyen': { nen: ['#2aa3a8', '#14606e'], ve: '<path d="M14 72 H86 L76 84 H24Z" fill="#fff"/><path d="M34 70 V20 L20 68Z M52 70 V8 L36 68Z M70 70 V26 L56 68Z" fill="#fff"/>' }
    }
  },
  br: {
    ngay: { troi: ['#4fb8ef', '#9fdcf7', '#e9f8ff'], nuoc: ['#2aa8c8', '#16749a'], nui: ['#3f7a52', '#2d6343'], cat: '#f4d89a', co: '#2f8f3a', mt: '#fff2a6', day: '#f4d89a', bg: '#7fcdf3', lung: ['#2f9bd6', '#155e96'] },
    dem: { troi: ['#081a3c', '#16336a', '#2c4f86'], nuoc: ['#123a5a', '#08223a'], nui: ['#1c3a34', '#132a26'], cat: '#6a6050', co: '#183d24', mt: '#f3efd6', day: '#6a6050', bg: '#10264e', lung: ['#1f6fa8', '#0b3a66'] },
    ve: (p, dem) => `${troi(p)}${dem ? sao(36, 23) + may(90, 100, 18, true) : may(90, 96, 22) + may(170, 60, 12)}
      <path d="M150 340 C150 250 190 196 214 196 C240 196 262 252 266 340Z" fill="${p.nui[0]}"/>
      <path d="M60 340 C62 290 84 266 100 266 C118 266 132 296 134 340Z" fill="${p.nui[1]}"/>
      <path d="M100 268 L212 200" stroke="#333" stroke-width="1.2" opacity=".6"/><rect x="150" y="226" width="12" height="9" rx="2" fill="#d94a3a" transform="rotate(-30 156 230)"/>
      <rect y="336" width="300" height="264" fill="url(#n)"/>
      <path d="M0 470 Q150 440 300 470 V600 H0Z" fill="${p.cat}"/>
      <g fill="${p.co}"><path d="M40 470 C42 420 46 400 48 392 L52 392 C50 410 48 440 46 470Z"/>${[0, 1, 2, 3, 4].map((i) => `<path d="M50 392 Q${30 + i * 10} ${372 + (i % 2) * 6} ${22 + i * 14} ${398 - (i % 3) * 4}" stroke="${p.co}" stroke-width="5" fill="none" stroke-linecap="round"/>`).join('')}</g>
      ${dem ? '<g fill="#ffd77a">' + Array.from({ length: 10 }, (_, i) => `<circle cx="${12 + i * 30}" cy="${452 + (i % 2) * 3}" r="1.6"/>`).join('') + '</g>' : ''}`,
    lung: {
      'br-cap': { nen: ['#2f9bd6', '#155e96'], ve: '<path d="M6 22 L94 42" stroke="#fff" stroke-width="4" stroke-linecap="round"/><rect x="34" y="44" width="34" height="28" rx="6" fill="#fff"/><path d="M51 32 V44" stroke="#fff" stroke-width="4"/><rect x="40" y="50" width="9" height="9" rx="2" fill="#155e96"/><rect x="53" y="50" width="9" height="9" rx="2" fill="#155e96"/>' },
      'br-vet': { nen: ['#3ab04a', '#1d6a2a'], ve: '<path d="M38 26 C56 14 74 26 70 44 C68 58 56 64 50 82 L44 82 C46 66 34 60 34 46 C34 38 34 30 38 26Z" fill="#fff"/><circle cx="58" cy="32" r="4" fill="#1d6a2a"/><path d="M68 36 L80 40 L68 44Z" fill="#fff"/>' }
    }
  },
  tr: {
    ngay: { troi: ['#ffb07a', '#ffd6a8', '#fff1dc'], dat: ['#e7b98a', '#d39a68', '#b87c4c'], kk: ['#e9473f', '#f2b33a', '#3a8fe0', '#4ab45a'], mt: '#fff3b0', day: '#b87c4c', bg: '#ffc596', lung: ['#e9473f', '#9a1f1a'] },
    dem: { troi: ['#120d34', '#2c1f5c', '#5a3a6e'], dat: ['#5a4258', '#46324a', '#36263c'], kk: ['#b83a3a', '#c99a32', '#2e6fb8', '#3a8c48'], mt: '#f3efd6', day: '#36263c', bg: '#22184a', lung: ['#a8302a', '#5a1210'] },
    ve: (p, dem) => `${troi(p)}${dem ? sao(40, 31) : ''}
      ${[[200, 90, 16, 0], [120, 150, 22, 1], [250, 190, 12, 2], [60, 230, 14, 3], [170, 250, 10, 0]].map(([x, y, r, c]) => `<g transform="translate(${x} ${y})"><path d="M${-r} 0 A${r} ${r * 1.1} 0 1 1 ${r} 0 Q${r * .6} ${r * .9} ${r * .3} ${r * 1.3} H${-r * .3} Q${-r * .6} ${r * .9} ${-r} 0Z" fill="${p.kk[c]}"/><path d="M0 ${-r * 1.1} V${r * 1.3}" stroke="#fff" stroke-opacity=".35" stroke-width="${r * .25}"/><rect x="${-r * .28}" y="${r * 1.45}" width="${r * .56}" height="${r * .45}" rx="2" fill="#6b4226"/>${dem ? `<circle cx="0" cy="${r * 1.35}" r="${r * .22}" fill="#ffcf6a"/>` : ''}</g>`).join('')}
      <path d="M0 360 C40 330 70 350 110 336 C150 322 200 346 240 330 C270 320 290 334 300 330 V600 H0Z" fill="${p.dat[0]}"/>
      ${[[40, 360, 18, 70], [90, 372, 14, 56], [210, 356, 20, 80], [260, 370, 14, 60], [150, 380, 16, 64]].map(([x, y, w, h]) => `<path d="M${x - w} ${y + 20} C${x - w} ${y - h * .4} ${x - w * .4} ${y - h} ${x} ${y - h} C${x + w * .4} ${y - h} ${x + w} ${y - h * .4} ${x + w} ${y + 20}Z" fill="${p.dat[1]}"/><ellipse cx="${x}" cy="${y - h}" rx="${w * .55}" ry="${w * .3}" fill="${p.dat[2]}"/><rect x="${x - 3}" y="${y - h * .4}" width="6" height="8" rx="3" fill="${dem ? '#ffcf6a' : p.dat[2]}"/>`).join('')}
      <path d="M0 430 C80 410 160 440 300 418 V600 H0Z" fill="${p.dat[2]}"/>`,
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
    ve: (p, dem) => {
      const thap = [[58, 342], [150, 312], [244, 292]];
      return `${troi(p)}${dem ? sao(40, 41) + may(80, 110, 18, true) : may(70, 108, 20) + may(150, 66, 12)}
      <path d="M0 300 L40 252 L84 284 L136 226 L186 270 L232 238 L300 282 V420 H0Z" fill="${p.nui[0]}"/>
      <path d="M0 384 C60 334 100 300 150 320 C200 340 236 292 300 302 V600 H0Z" fill="${p.nui[1]}"/>
      <path d="M0 376 C60 326 100 292 150 312 C200 332 236 284 300 294" stroke="${p.bong}" stroke-width="11" fill="none"/>
      <path d="M0 372 C60 322 100 288 150 308 C200 328 236 280 300 290" stroke="${p.tuong}" stroke-width="8" fill="none"/>
      <path d="M0 366 C60 316 100 282 150 302 C200 322 236 274 300 284" stroke="${p.tuong}" stroke-width="4" stroke-dasharray="4 4" fill="none"/>
      ${thap.map(([x, y]) => `<g transform="translate(${x} ${y})"><rect x="-11" y="-26" width="22" height="30" fill="${p.tuong}"/><rect x="4" y="-26" width="7" height="30" fill="${p.bong}" opacity=".3"/><g fill="${p.tuong}"><rect x="-12" y="-32" width="5" height="6"/><rect x="-3" y="-32" width="6" height="6"/><rect x="7" y="-32" width="5" height="6"/></g><path d="M-4 4 V-6 A4 4 0 0 1 4 -6 V4Z" fill="${dem ? '#ffcf6a' : p.bong}"/><rect x="-7" y="-20" width="4" height="5" rx="1" fill="${dem ? '#ffcf6a' : p.bong}"/><rect x="3" y="-20" width="4" height="5" rx="1" fill="${dem ? '#ffcf6a' : p.bong}"/></g>`).join('')}
      <path d="M0 470 C90 430 200 462 300 440 V600 H0Z" fill="${p.nui[2]}"/>`;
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
    ve: (p, dem) => {
      let nha = '';
      for (let h = 0; h < 4; h++) {
        const y0 = 318 + h * 38;
        for (let i = 0, x = -8 + (h % 2) * 14; x < 300; i++) {
          const w = 26 + ((h * 7 + i * 5) % 3) * 5, cao = 26 + ((h + i * 3) % 3) * 5, mau = p.nha[(h * 3 + i * 2) % p.nha.length];
          const y = y0 - cao + Math.round(Math.abs(x + w / 2 - 150) * (h < 1 ? .2 : .06));
          nha += `<rect x="${x}" y="${y}" width="${w}" height="${cao + 40}" fill="${mau}"/><rect x="${x + w / 2 - 4}" y="${y + 9}" width="8" height="10" rx="4" fill="${p.cua}" opacity="${dem ? ((h + i) % 3 ? 1 : .35) : .45}"/>`;
          x += w + 1;
        }
      }
      const co = ['#e4572e', '#f2c14e', '#3fa7d6', '#59cd90', '#ee6c9a', '#8a7be0'];
      return `${troi(p)}${dem ? sao(40, 53) : ''}
      <path d="M0 322 C70 268 220 258 300 302 V600 H0Z" fill="${p.doi}"/>
      ${nha}
      <path d="M-4 150 Q80 196 176 160" stroke="${dem ? '#8a86b8' : '#6b5a4a'}" stroke-width="1.4" fill="none"/>
      ${Array.from({ length: 8 }, (_, i) => { const t = (i + .5) / 8, x = -4 + 180 * t, y = 150 + 92 * t * (1 - t) * 1.1 - 10 * t; return `<path d="M${x - 9} ${y} H${x + 9} V${y + 16} L${x + 6} ${y + 20} L${x + 3} ${y + 16} L${x} ${y + 20} L${x - 3} ${y + 16} L${x - 6} ${y + 20} L${x - 9} ${y + 16}Z" fill="${co[i % co.length]}" opacity="${dem ? .7 : .95}"/>`; }).join('')}
      <path d="M0 482 C100 466 200 486 300 470 V600 H0Z" fill="${p.dat}"/>`;
    },
    lung: {
      'mx-co': { nen: ['#ee6c9a', '#a8285a'], ve: '<path d="M18 10 H82 V70 L76 82 L69 70 L62 82 L56 70 L50 82 L44 70 L38 82 L31 70 L24 82 L18 70Z" fill="#fff"/><g fill="#a8285a" opacity=".55"><circle cx="50" cy="36" r="9"/><path d="M30 24 l5 5 -5 5 -5 -5Z M70 24 l5 5 -5 5 -5 -5Z M30 50 l5 5 -5 5 -5 -5Z M70 50 l5 5 -5 5 -5 -5Z"/></g>' },
      'mx-xr': { nen: ['#3ab04a', '#1d6a2a'], ve: '<g fill="#fff"><rect x="40" y="12" width="20" height="78" rx="10"/><path d="M40 56 H28 A8 8 0 0 1 20 48 V30 A6 6 0 0 1 32 30 V44 H40Z"/><path d="M60 46 H70 A8 8 0 0 0 78 38 V24 A6 6 0 0 0 66 24 V34 H60Z"/></g>' }
    }
  }
};

/* Khung nhìn ĐỦ 300×600 (tỉ lệ gần màn điện thoại): bản cắt 90 đơn vị trời (0 90 300 510) làm màn dọc phải phóng to ~1,6 lần —
   mặt trời khổng lồ, mây mất mép (ảnh soát 02.12.2026). Neo trên + phủ kín: màn dài hơn thì chỉ hụt chút mép trái/phải.
   Dời cả cảnh LÊN 70 đơn vị (khung bắt đầu ở y=70): danh thắng nằm trên cụm nút trang chủ (thuyền Hạ Long từng bị nút Chiến dịch
   che); phần dưới đáy hụt được phủ bằng màu chân cảnh (`day`), vốn nằm sau các nút. */
const svg = (body, day = '#000') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 70 300 600" preserveAspectRatio="xMidYMin slice"><rect y="560" width="300" height="140" fill="${day}"/>${body.replace(/\s*\n\s*/g, '')}</svg>`;
const uri = (s) => `url("data:image/svg+xml,${encodeURIComponent(s).replace(/'/g, '%27').replace(/\(/g, '%28').replace(/\)/g, '%29')}")`;

if (import.meta.url === `file://${process.argv[1]}`) {
  let css = `/* SINH TỰ ĐỘNG bởi tools/canh-quoc-gia.mjs — ĐỪNG SỬA TAY. Hình nền theo quốc gia (lib/canh.ts CANH_QG, mở cho mọi người 1.11.79). */\n`;
  for (const [nuoc, c] of Object.entries(CANH)) {
    const id = `qg-${nuoc}`;
    for (const dem of [false, true]) {
      const p = dem ? c.dem : c.ngay;
      const sel = `:root[data-skin='keo']${dem ? "[data-theme='dark']" : ''}[data-canh='${id}']`;
      css += `${sel} {\n  --bg: ${p.bg};\n  --canh-troi: linear-gradient(${p.troi.join(', ')});\n  --canh-doi: none;\n  --canh-deco: var(--thien-the), ${uri(svg(c.ve(p, dem), p.day))} center top / cover no-repeat;\n  --nen-man: linear-gradient(${p.troi[0]}, ${p.troi[2]});\n  --card-back: linear-gradient(155deg, ${p.lung[0]}, ${p.lung[1]});\n  --quat-vien: 3px solid #fff;\n}\n`;
    }
    css += `:root[data-skin='keo'][data-canh='${id}'] .la-quat { display: none; }\n`;
    // Ô xem trước ở bảng chọn hình nền (ChonHinhNen) — bản ngày
    css += `.hn .anh.${id} { background: ${uri(svg(c.ve(c.ngay, false), c.ngay.day))} center top / cover no-repeat; }\n.hn .anh.${id} i { display: none; }\n`;
    // Mặt lưng: hình trắng giữa lá + màu lưng riêng từng mặt (đặt trên <html> = mặt của cả ván, trên từng lá = lá đó)
    for (const [ma, l] of Object.entries(c.lung)) {
      css += `:root[data-skin='keo'] { --lg-${ma}: ${uri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 96">${l.ve}</svg>`)}; }\n`;
      css += `[data-lung='${ma}'] { --lung-hinh: var(--lg-${ma}); --lung-co: 46%; }\n`;
      css += `:root[data-skin='keo'][data-lung='${ma}'], :root[data-skin='keo'][data-theme='dark'][data-lung='${ma}'] { --card-back: linear-gradient(155deg, ${l.nen[0]}, ${l.nen[1]}); }\n`;
    }
  }
  const ra = new URL('../apps/web/src/styles/skins/keo-canh-qg.css', import.meta.url);
  writeFileSync(ra, css);
  console.log('✓', ra.pathname, Math.round(css.length / 1024), 'KB');
}
