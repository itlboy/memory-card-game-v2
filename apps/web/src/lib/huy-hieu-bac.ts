/**
 * HUY HIỆU 5 BẬC CHỈ SỐ TRÍ NHỚ (29.11.2026, chủ dự án duyệt mockup https://claude.ai/artifact/11N8hVnFUiZpQTW5X7wuiq — "kim cương
 * hiện tại xấu lắm"). Mỗi bậc MỘT HÌNH riêng, càng lên càng cầu kỳ: Đồng tròn · Bạc hoa thị · Vàng nguyệt quế + sao · Bạch kim khiên
 * lục giác + sao 6 cánh + cánh 2 lớp · Kim cương viên giác cắt + vương miện + tia sáng (oai nhất). THÂN CHÍNH 5 bậc cùng cỡ (`CO`),
 * trang trí thêm ra ngoài. SVG 100×100, điểm đặt ĐÈ lên bằng HTML/canvas (tâm thân ~ y 44–46%).
 * Lớp động: `.xoay` (tia/sao sau lưng), `.quet` (vệt sáng), `.lap` (lấp lánh), `.toa` (hào quang) — CSS ở HuyHieuBac.vue; ảnh chia sẻ
 * (canvas) vẽ tĩnh. Mỗi lần gọi một bộ id gradient riêng (nhiều huy hiệu cùng trang không giẫm nhau).
 */
let uid = 0;
function duoi(c1: string, c2: string, y = 64, d = 34): string {
  return `<g><path d="M36 ${y} L28 ${y + d} L38 ${y + d - 5} L44 ${y + d + 4} L50 ${y + 6}Z" fill="${c1}"/><path d="M64 ${y} L72 ${y + d} L62 ${y + d - 5} L56 ${y + d + 4} L50 ${y + 6}Z" fill="${c2}"/></g>`;
}
/* CÙNG KÍCH CỠ THÂN CHÍNH (bản 3): phần thân (tròn / hoa thị / lục giác / viên kim cương) cùng bán kính ~31;
   nguyệt quế, cánh, vương miện, hào quang là trang trí THÊM ra ngoài — bậc cao trông "to" hơn nhờ trang trí, không nhờ thân */
const CO: readonly number[] = [0.94, 0.92, 1.07, 0.95, 0.76];
export function svgHuyHieu(b: number): string {
  return svg0(Math.max(0, Math.min(4, b))).replace('<svg viewBox="0 0 100 100">', `<svg viewBox="0 0 100 100"><g transform="translate(50 46) scale(${CO[b] ?? 1}) translate(-50 -46)">`).replace(/<\/svg>\s*$/, '</g></svg>');
}
function svg0(b: number): string {
  const u = `hh${uid++}`;
  if (b === 0) return `<svg viewBox="0 0 100 100">
    <defs><radialGradient id="${u}a" cx="35%" cy="28%" r="75%"><stop offset="0" stop-color="#f8d6b2"/><stop offset=".55" stop-color="#cf8a4b"/><stop offset="1" stop-color="#8f4c1a"/></radialGradient>
    <linearGradient id="${u}b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e6a873"/><stop offset="1" stop-color="#7a3e12"/></linearGradient></defs>
    ${duoi('#9c5a2a', '#7c4019', 60)}
    <circle cx="50" cy="44" r="33" fill="#6e3610"/><circle cx="50" cy="42" r="33" fill="url(#${u}b)"/>
    <circle cx="50" cy="42" r="26" fill="url(#${u}a)"/><circle cx="50" cy="42" r="26" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="2"/>
  </svg>`;
  if (b === 1) {
    let p = ''; for (let k = 0; k < 24; k++) { const r = k % 2 ? 31 : 36, a = (k / 24) * Math.PI * 2 - Math.PI / 2; p += `${k ? 'L' : 'M'}${(50 + r * Math.cos(a)).toFixed(1)} ${(42 + r * Math.sin(a)).toFixed(1)}`; }
    return `<svg viewBox="0 0 100 100">
    <defs><radialGradient id="${u}a" cx="35%" cy="28%" r="80%"><stop offset="0" stop-color="#ffffff"/><stop offset=".5" stop-color="#c9d1e0"/><stop offset="1" stop-color="#7d889f"/></radialGradient>
    <linearGradient id="${u}b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#eef2f8"/><stop offset="1" stop-color="#8590a8"/></linearGradient></defs>
    ${duoi('#5d7aa8', '#3f5a86', 60)}
    <path d="${p}Z" fill="#5b6479" transform="translate(0 2)"/><path d="${p}Z" fill="url(#${u}b)"/>
    <circle cx="50" cy="42" r="25" fill="url(#${u}a)" stroke="#6f7a90" stroke-width="2"/><circle cx="50" cy="42" r="21" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="1.5"/>
  </svg>`;
  }
  if (b === 2) {
    let la = '';
    for (const s of [-1, 1]) for (let k = 0; k < 6; k++) {
      const a = Math.PI / 2 + s * (0.55 + k * 0.36), x = 50 + 38 * Math.cos(a), y = 44 + 36 * Math.sin(a), rot = (a * 180 / Math.PI) + (s > 0 ? 90 : -90) + s * 25;
      la += `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="4.2" ry="8" transform="rotate(${rot.toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})" fill="${k % 2 ? '#7cbf3c' : '#5fa52c'}" stroke="#3d7a17" stroke-width=".8"/>`;
    }
    return `<svg viewBox="0 0 100 100">
    <defs><radialGradient id="${u}a" cx="35%" cy="28%" r="78%"><stop offset="0" stop-color="#fffbe0"/><stop offset=".5" stop-color="#ffdb3a"/><stop offset="1" stop-color="#e3a400"/></radialGradient>
    <linearGradient id="${u}b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff2a8"/><stop offset="1" stop-color="#d49400"/></linearGradient></defs>
    ${duoi('#d6303f', '#a81d2b', 60)}
    ${la}
    <circle cx="50" cy="46" r="29" fill="#b07a00"/><circle cx="50" cy="44" r="29" fill="url(#${u}b)"/>
    <circle cx="50" cy="44" r="23" fill="url(#${u}a)"/><circle cx="50" cy="44" r="23" fill="none" stroke="#fff6c4" stroke-opacity=".7" stroke-width="1.6"/>
    <path d="M50 4l3.2 6.6 7.2 1-5.2 5 1.3 7.1L50 20.3l-6.5 3.4 1.3-7.1-5.2-5 7.2-1z" fill="#ffe45c" stroke="#c78a00" stroke-width="1.2" transform="translate(50 15) scale(.72) translate(-50 -15)"/>
  </svg>`;
  }
  if (b === 3) {
    const hex = (r: number, cy: number): string => { let p = ''; for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2 - Math.PI / 2; p += `${k ? 'L' : 'M'}${(50 + r * Math.cos(a)).toFixed(1)} ${(cy + r * Math.sin(a)).toFixed(1)}`; } return p + 'Z'; };
    // Cánh 2 lớp lông vũ (lớp sau xanh băng đậm, lớp trước trắng)
    const canh = (s: number): string => `<g transform="translate(50 46) scale(${s} 1) translate(-50 -46)">
      <path d="M24 30 C10 22 -2 28 -3 40 C4 36 9 36 13 38 C1 40 -3 49 -1 56 C5 50 10 49 14 50 C5 54 3 62 6 67 C12 60 18 58 24 58 Z" fill="#8fc3e6" stroke="#4f86b0" stroke-width="1.1"/>
      <path d="M24 34 C12 29 4 34 3 42 C9 39 13 40 16 41 C7 44 5 50 6 55 C11 51 15 50 18 51 C11 55 10 60 12 63 C16 59 20 57 24 57 Z" fill="url(#${u}c)" stroke="#5c8fb5" stroke-width="1"/></g>`;
    let saoSau = ''; for (let k = 0; k < 12; k++) { const r2 = k % 2 ? 30 : 44, a = (k / 12) * Math.PI * 2 - Math.PI / 2; saoSau += `${k ? 'L' : 'M'}${(50 + r2 * Math.cos(a)).toFixed(1)} ${(46 + r2 * Math.sin(a)).toFixed(1)}`; }
    return `<svg viewBox="0 0 100 100">
    <defs><linearGradient id="${u}a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".45" stop-color="#cfe9f7"/><stop offset="1" stop-color="#7fb2d6"/></linearGradient>
    <linearGradient id="${u}b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e9f6ff"/><stop offset="1" stop-color="#4f86b0"/></linearGradient>
    <linearGradient id="${u}c" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#d9eefc"/><stop offset="1" stop-color="#ffffff"/></linearGradient>
    <linearGradient id="${u}s" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f4fbff"/><stop offset="1" stop-color="#9cc4e0"/></linearGradient>
    <radialGradient id="${u}g" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#e6f6ff"/><stop offset=".5" stop-color="#3fa2ff"/><stop offset="1" stop-color="#1546a8"/></radialGradient>
    <clipPath id="${u}k"><path d="${hex(34, 46)}"/></clipPath>
    <linearGradient id="${u}q" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".9"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>
    <path class="xoay cham" style="transform-origin:50px 46px" d="${saoSau}Z" fill="url(#${u}s)" stroke="#7fb2d6" stroke-width="1.2" stroke-linejoin="round"/>
    ${duoi('#3f84ad', '#2b6a92', 60, 40)}
    ${canh(1)}${canh(-1)}
    <path d="${hex(34, 48)}" fill="#2f6488"/><path d="${hex(34, 46)}" fill="url(#${u}b)"/>
    <path d="${hex(27, 46)}" fill="url(#${u}a)" stroke="#5c8fb5" stroke-width="1.5"/>
    <path d="M50 19 L50 26 M73.4 32.5 L67.4 36 M73.4 59.5 L67.4 56 M50 73 L50 66 M26.6 59.5 L32.6 56 M26.6 32.5 L32.6 36" stroke="#fff" stroke-opacity=".7" stroke-width="1.5"/>
    <g clip-path="url(#${u}k)"><rect class="quet" x="10" y="-10" width="14" height="120" fill="url(#${u}q)" transform="rotate(20 50 50)"/></g>
    <path d="M50 4 L56 12 L50 20 L44 12 Z" fill="url(#${u}g)" stroke="#e9f6ff" stroke-width="1.4"/>
    <path class="lap" d="M84 22 l1.6 4 4 1.6-4 1.6-1.6 4-1.6-4-4-1.6 4-1.6z" fill="#fff"/>
  </svg>`;
  }
  // Kim cương: brilliant cut nhìn từ trên
  const R = 38, cx = 50, cy = 46, r = 19;
  const dinh = (n: number, rr: number, lech = 0): [number, number][] => Array.from({ length: n }, (_, k) => { const a = ((k + lech) / n) * Math.PI * 2 - Math.PI / 2; return [cx + rr * Math.cos(a), cy + rr * Math.sin(a)] as [number, number]; });
  const ngoai = dinh(16, R, 0), ban = dinh(8, r, 0), sao = dinh(8, R * .72, .5);
  const MAU: readonly string[] = ['#bff3ff', '#7fd6ff', '#e9fbff', '#5fb4ff', '#ffd1f0', '#9fe6ff', '#ffffff', '#6ec2ff'];
  let mat = '';
  for (let k = 0; k < 8; k++) {
    const a = ban[k]!, b2 = ban[(k + 1) % 8]!, s = sao[k]!, o1 = ngoai[2 * k]!, o2 = ngoai[2 * k + 1]!, o3 = ngoai[(2 * k + 2) % 16]!;
    mat += `<path d="M${a} L${s} L${b2}Z" fill="${MAU[k]!}" opacity=".95"/>`;
    mat += `<path d="M${a} L${o1} L${o2} L${s}Z" fill="${MAU[(k + 3) % 8]!}"/>`;
    mat += `<path d="M${b2} L${s} L${o2} L${o3}Z" fill="${MAU[(k + 5) % 8]!}"/>`;
  }
  const P = (pts: [number, number][]): string => pts.map((p) => p.map((v) => v.toFixed(1)).join(' ')).join(' L');
  return `<svg viewBox="0 0 100 100">
    <defs><radialGradient id="${u}r" cx="50" cy="46" r="62" gradientUnits="userSpaceOnUse"><stop offset=".3" stop-color="#bfe9ff" stop-opacity=".9"/><stop offset="1" stop-color="#b59cff" stop-opacity="0"/></radialGradient>
    <linearGradient id="${u}v" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3a0"/><stop offset=".5" stop-color="#ffc928"/><stop offset="1" stop-color="#c78400"/></linearGradient>
    <radialGradient id="${u}h"><stop offset="0" stop-color="#9fe7ff" stop-opacity=".75"/><stop offset=".55" stop-color="#b59cff" stop-opacity=".35"/><stop offset="1" stop-color="#b59cff" stop-opacity="0"/></radialGradient>
    <linearGradient id="${u}t" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5fb8ff"/><stop offset=".5" stop-color="#2f6bff"/><stop offset="1" stop-color="#6a3cff"/></linearGradient>
    <clipPath id="${u}k"><path d="M${P(ngoai)}Z"/></clipPath>
    <linearGradient id="${u}q" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".85"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>
    <g class="xoay" style="transform-origin:50px 46px">${Array.from({ length: 12 }, (_, k) => `<path d="M50 46 L${(50 + 62 * Math.cos((k / 12) * Math.PI * 2 - .1)).toFixed(1)} ${(46 + 62 * Math.sin((k / 12) * Math.PI * 2 - .1)).toFixed(1)} L${(50 + 62 * Math.cos((k / 12) * Math.PI * 2 + .1)).toFixed(1)} ${(46 + 62 * Math.sin((k / 12) * Math.PI * 2 + .1)).toFixed(1)}Z" fill="url(#${u}r)"/>`).join('')}</g>
    <circle class="toa" cx="50" cy="46" r="52" fill="url(#${u}h)"/>
    ${duoi('#6a3cff', '#4a24c9', 62, 50)}
    <path d="M${P(ngoai.map(([x, y]) => [x, y + 2.5]))}Z" fill="#1b2f8a"/>
    <path d="M${P(ngoai)}Z" fill="#dff7ff" stroke="#2a4fd0" stroke-width="1.6" stroke-linejoin="round"/>
    <g stroke="#6aa8e8" stroke-width=".6" stroke-linejoin="round">${mat}</g>
    <path d="M${P(ban)}Z" fill="url(#${u}t)" stroke="#e9fbff" stroke-width="1.4"/>
    <g clip-path="url(#${u}k)"><rect class="quet" x="10" y="-10" width="16" height="120" fill="url(#${u}q)" transform="rotate(20 50 50)"/></g>
    <g transform="translate(0 -9)">
      <path d="M30 14 L34 -4 L42 8 L50 -10 L58 8 L66 -4 L70 14 Z" fill="url(#${u}v)" stroke="#8a5200" stroke-width="1.6" stroke-linejoin="round"/>
      <rect x="29" y="12" width="42" height="7" rx="2.5" fill="url(#${u}v)" stroke="#8a5200" stroke-width="1.4"/>
      <circle cx="50" cy="-10" r="3.2" fill="#ff5fa2" stroke="#8a5200" stroke-width="1"/><circle cx="34" cy="-4" r="2.4" fill="#5fd0ff" stroke="#8a5200" stroke-width=".9"/><circle cx="66" cy="-4" r="2.4" fill="#5fd0ff" stroke="#8a5200" stroke-width=".9"/>
      <path d="M50 9 l3 3.5-3 3.5-3-3.5z" fill="#ff5fa2"/><circle cx="39" cy="15.5" r="1.6" fill="#5fd0ff"/><circle cx="61" cy="15.5" r="1.6" fill="#5fd0ff"/>
    </g>
    <path class="lap" d="M86 14 l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#fff"/>
    <path class="lap d2" d="M12 66 l1.6 4 4 1.6-4 1.6-1.6 4-1.6-4-4-1.6 4-1.6z" fill="#fff"/>
    <path class="lap d3" d="M84 70 l1.3 3.2 3.2 1.3-3.2 1.3-1.3 3.2-1.3-3.2-3.2-1.3 3.2-1.3z" fill="#e8dcff"/>
  </svg>`;
}
