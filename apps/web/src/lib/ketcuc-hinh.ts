/**
 * HÌNH CẢNH KẾT VÁN (14.12.2026, mockup chủ dự án duyệt https://claude.ai/artifact/3qy53JXDCxWS1yUDx9L4ZJ).
 *
 * - BỘ 10 CON VẬT tự vẽ SVG trên MỘT khung 128×128 (tai + đầu chung một đường viền, mắt/má/miệng cùng toạ độ),
 *   mỗi con đủ 3 nét mặt: cười (thắng) · khóc (thua) · hớn hở (hoà). Thêm loài = thêm một dòng `THU`.
 *   Mỗi ván bốc theo SEED (`chonThu`): xem lại / online dựng lại vẫn ra đúng con đó; hoà là hai con KHÁC nhau.
 * - Cảnh dựng thành CHUỖI HTML (v-html trong `KetCucFx.vue`) — toàn bộ chữ đưa vào đều qua `thoat()`.
 * - Lớp `k-…`, keyframe `kc-…` (CSS ở `styles/ketcuc-fx.css`): tiền tố riêng vì CSS này là TOÀN CỤC.
 * - Chuyển động lặp mãi (pháo hoa thắng/hoà, sấm chớp + nước mắt thua, thú nhún) CHỈ dùng transform/opacity
 *   (hoặc steps) — chạy bằng GPU, không chặn cú chạm "Chơi lại" (luật hiệu năng, test hieu-nang-css).
 */
let uid = 0;
const MUC = '#3a2420';
interface Loai {
  a: string; b: string; c: string; o: string; tai: 'meo' | 'tron' | 'tho' | 'ech' | 'cao' | 'heo' | 'ga'; mui: 'tam' | 'gau' | 'khong' | 'heo' | 'mo';
  van?: boolean; rau?: boolean; rang?: boolean; soc?: boolean; bom?: boolean; quang?: boolean;
  taiTrong?: string; taiMau?: string; mom?: string; ma?: string; may?: string; ny?: number; m?: number; ten?: string;
}
const THU: Record<string, Loai> = {
  meo:   {      a: '#ffd9a8', b: '#ffab55', c: '#ee8a2e', o: '#b85e14', tai: 'meo', mui: 'tam', van: true, rau: true },
  gau:   {      a: '#e8bf9c', b: '#bd8257', c: '#99603a', o: '#6b3a1c', tai: 'tron', taiTrong: '#f2cba7', mom: '#f8e0c7', mui: 'gau' },
  tho:   {      a: '#ffffff', b: '#f5f6fb', c: '#e0e3f0', o: '#a4abc8', tai: 'tho', mui: 'tam', rang: true },
  ech:   {      a: '#c4f7a0', b: '#7ad957', c: '#52b237', o: '#2f7d1f', tai: 'ech', mui: 'khong' },
  cao:   {      a: '#ffc48c', b: '#ff9447', c: '#ef7425', o: '#a9480f', tai: 'cao', mui: 'gau', ny: 89, m: 95 },
  heo:   {      a: '#ffe6ee', b: '#ffbfd2', c: '#f79bb8', o: '#c95b80', tai: 'heo', mui: 'heo', m: 102, ma: '#ff6f96' },
  ga:    {   a: '#fff9c4', b: '#ffe356', c: '#f7c41d', o: '#c48e00', tai: 'ga', mui: 'mo' },
  ho:    {       a: '#ffd696', b: '#ffad45', c: '#f5901a', o: '#b35d00', tai: 'tron', taiTrong: '#fff1dc', mom: '#fff8ee', mui: 'gau', soc: true },
  sutu:  {    a: '#ffdc8f', b: '#f5b04a', c: '#dc8a26', o: '#7a3a0c', tai: 'tron', taiTrong: '#b8621c', mom: '#fff0d0', mui: 'gau', bom: true, ma: '#d9773a', may: '#6b2e0a' },
  gautruc: { a: '#ffffff', b: '#f4f5f9', c: '#dcdfe8', o: '#8f97ad', tai: 'tron', taiMau: '#2d313d', mui: 'gau', quang: true }
};
/** Mười loài, thứ tự CỐ ĐỊNH (bốc theo seed — đổi thứ tự là ván cũ xem lại ra con khác). */
export const DS_THU = Object.keys(THU);
export type MatThu = 'cuoi' | 'khoc' | 'vui';

function mat1(x: number, y: number, r: number, toi?: boolean): string { // mắt mở: tròng đậm + 2 đốm sáng
  return `<ellipse cx="${x}" cy="${y}" rx="${r * .9}" ry="${r}" fill="${toi ? '#0d0f14' : MUC}"${toi ? ' stroke="#fff" stroke-width="1.6"' : ''}/>`
    + `<circle cx="${x - r * .32}" cy="${y - r * .36}" r="${r * .4}" fill="#fff"/><circle cx="${x + r * .34}" cy="${y + r * .34}" r="${r * .17}" fill="#fff"/>`;
}
export function veThu(k: string, mat: MatThu): string {
  const t = THU[k] ?? THU.meo!, id = 'g' + (++uid), O = t.o, ech = t.tai === 'ech';
  const G = `url(#${id}d)`;
  const ey = ech ? 40 : 72, ex1 = ech ? 38 : 43, ex2 = ech ? 90 : 85;
  const ny = t.ny || 84, my = t.m || (ech ? 86 : 90), w = ech ? 1.7 : 1;
  let s = `<svg class="k-con" viewBox="0 0 128 128"><defs>`
    + `<radialGradient id="${id}d" cx=".4" cy=".32" r=".8"><stop offset="0" stop-color="${t.a}"/><stop offset=".6" stop-color="${t.b}"/><stop offset="1" stop-color="${t.c}"/></radialGradient>`
    + `<radialGradient id="${id}b" cx=".5" cy=".4" r=".6"><stop offset="0" stop-color="#c9661c"/><stop offset=".7" stop-color="#9a4612"/><stop offset="1" stop-color="#6e2c08"/></radialGradient>`
    + `<clipPath id="${id}c"><ellipse cx="64" cy="${ech ? 80 : 74}" rx="${ech ? 54 : 50}" ry="${ech ? 38 : 44}"/></clipPath></defs>`;

  /* --- bóng dáng: [hình, màu]; vẽ viền chung một lượt rồi mới tô -> tai liền đầu, không đường nối --- */
  const sil: [string, string][] = [];
  if (t.bom) { let d = ''; const N = 18; for (let i = 0; i < N; i++) { const a = (i / N) * Math.PI * 2 - Math.PI / 2, b = ((i + .5) / N) * Math.PI * 2 - Math.PI / 2, ro = i % 2 ? 66 : 72;
      d += `${i ? 'L' : 'M'}${(64 + Math.cos(a) * 54).toFixed(1)} ${(74 + Math.sin(a) * 50).toFixed(1)} L${(64 + Math.cos(b) * ro).toFixed(1)} ${(74 + Math.sin(b) * (ro - 4)).toFixed(1)} `; }
    sil.push([`<path d="${d}Z"/>`, `url(#${id}b)`]); }
  if (t.tai === 'meo') sil.push([`<path d="M20 58 L23 16 Q25 10 31 14 L58 36Z M108 58 L105 16 Q103 10 97 14 L70 36Z"/>`, G]);
  if (t.tai === 'tron') sil.push([`<circle cx="29" cy="37" r="16"/><circle cx="99" cy="37" r="16"/>`, t.taiMau || G]);
  if (t.tai === 'tho') sil.push([`<ellipse cx="44" cy="22" rx="12" ry="30" transform="rotate(-12 44 22)"/><ellipse cx="84" cy="22" rx="12" ry="30" transform="rotate(12 84 22)"/>`, G]);
  if (t.tai === 'cao') sil.push([`<path d="M16 62 L19 10 Q21 4 27 8 L62 38Z M112 62 L109 10 Q107 4 101 8 L66 38Z"/>`, G]);
  if (t.tai === 'heo') sil.push([`<path d="M22 52 Q12 34 18 20 Q34 18 54 36Z M106 52 Q116 34 110 20 Q94 18 74 36Z"/>`, t.c]);
  if (t.tai === 'ga') sil.push([`<path d="M60 34 C50 24 52 10 61 15 C61 5 73 5 70 17 C79 12 82 24 68 34Z"/>`, G]);
  if (ech) sil.push([`<circle cx="38" cy="42" r="20"/><circle cx="90" cy="42" r="20"/>`, G]);
  sil.push([ech ? `<ellipse cx="64" cy="80" rx="54" ry="38"/>` : `<ellipse cx="64" cy="74" rx="50" ry="44"/>`, G]);
  s += `<g fill="none" stroke="${O}" stroke-width="7" stroke-linejoin="round">${sil.map((x) => x[0]).join('')}</g>`;
  s += sil.map((x) => `<g fill="${x[1]}">${x[0]}</g>`).join('');

  /* --- chi tiết tai --- */
  if (t.tai === 'meo') s += `<path d="M28 46 L30 22 L46 36Z M100 46 L98 22 L82 36Z" fill="#ffa3b8" stroke-linejoin="round" stroke="#ffa3b8" stroke-width="3"/>`;
  if (t.tai === 'tron' && !t.taiMau) s += `<circle cx="29" cy="38" r="8.5" fill="${t.taiTrong}"/><circle cx="99" cy="38" r="8.5" fill="${t.taiTrong}"/>`;
  if (t.tai === 'tho') s += `<ellipse cx="44" cy="24" rx="5.5" ry="21" fill="#ffb3c6" transform="rotate(-12 44 24)"/><ellipse cx="84" cy="24" rx="5.5" ry="21" fill="#ffb3c6" transform="rotate(12 84 24)"/>`;
  if (t.tai === 'cao') s += `<path d="M19 10 Q21 4 27 8 L36 16 L18 26Z M109 10 Q107 4 101 8 L92 16 L110 26Z" fill="#3a2418"/><path d="M26 48 L26 24 L44 38Z M102 48 L102 24 L84 38Z" fill="#fff4e8" stroke="#fff4e8" stroke-width="3" stroke-linejoin="round"/>`;
  if (t.tai === 'heo') s += `<path d="M26 44 Q20 34 23 26 Q34 26 45 37Z M102 44 Q108 34 105 26 Q94 26 83 37Z" fill="#ff93b3"/>`;

  /* --- hoa văn (cắt theo đầu) --- */
  let hv = '';
  if (t.van) hv += `<path d="M64 33 v9 M53 35 l2.5 8 M75 35 l-2.5 8" stroke="${O}" stroke-width="4.5" stroke-linecap="round" opacity=".75"/>`;
  if (t.soc) hv += `<path d="M64 31 v11 M52 34 l3 9 M76 34 l-3 9 M12 64 Q22 66 30 70 M12 76 Q22 76 28 79 M116 64 Q106 66 98 70 M116 76 Q106 76 100 79" stroke="#4a2608" stroke-width="5" stroke-linecap="round" fill="none"/>`;
  if (t.tai === 'cao') hv += `<path d="M10 78 Q38 70 64 98 Q90 70 118 78 L118 126 L10 126Z" fill="#fff6ec"/>`;
  if (t.quang) hv += `<ellipse cx="${ex1}" cy="${ey}" rx="13" ry="16" fill="#2d313d" transform="rotate(26 ${ex1} ${ey})"/><ellipse cx="${ex2}" cy="${ey}" rx="13" ry="16" fill="#2d313d" transform="rotate(-26 ${ex2} ${ey})"/>`;
  if (t.mom) hv += `<ellipse cx="64" cy="92" rx="20" ry="15" fill="${t.mom}"/>`;
  s += `<g clip-path="url(#${id}c)">${hv}</g>`;

  /* --- bóng thạch --- */
  s += ech ? `<ellipse cx="30" cy="32" rx="8" ry="4.5" transform="rotate(-30 30 32)" fill="#fff" opacity=".7"/><ellipse cx="82" cy="32" rx="8" ry="4.5" transform="rotate(-30 82 32)" fill="#fff" opacity=".7"/><ellipse cx="40" cy="66" rx="10" ry="4" transform="rotate(-18 40 66)" fill="#fff" opacity=".45"/>`
    : `<ellipse cx="42" cy="44" rx="15" ry="6.5" transform="rotate(-28 42 44)" fill="#fff" opacity=".62"/><circle cx="25" cy="59" r="3.2" fill="#fff" opacity=".62"/>`;

  /* --- má --- */
  const cy = ech ? 84 : 88;
  s += `<ellipse cx="${ech ? 28 : 25}" cy="${cy}" rx="8.5" ry="5.5" fill="${t.ma || '#ff7f9f'}" opacity=".5"/><ellipse cx="${ech ? 100 : 103}" cy="${cy}" rx="8.5" ry="5.5" fill="${t.ma || '#ff7f9f'}" opacity=".5"/>`;
  if (t.rau) s += `<path d="M6 80 L20 83 M7 89 L20 88 M122 80 L108 83 M121 89 L108 88" stroke="${O}" stroke-width="2.4" stroke-linecap="round" opacity=".55"/>`;

  /* --- mắt --- */
  const q = t.quang, sang = q ? '#fff' : MUC, r = ech ? 9 : 8.5;
  if (mat === 'cuoi') s += `<path d="M${ex1 - 8} ${ey + 3} Q${ex1} ${ey - 8} ${ex1 + 8} ${ey + 3} M${ex2 - 8} ${ey + 3} Q${ex2} ${ey - 8} ${ex2 + 8} ${ey + 3}" fill="none" stroke="${sang}" stroke-width="4.8" stroke-linecap="round"/>`;
  if (mat === 'vui') s += mat1(ex1, ey, r + .5, q) + mat1(ex2, ey, r + .5, q);
  if (mat === 'khoc') {
    s += mat1(ex1, ey, r + 1, q) + mat1(ex2, ey, r + 1, q);
    s += [ex1, ex2].map((x) => `<path d="M${x - 8} ${ey + 3} Q${x} ${ey + 13} ${x + 8} ${ey + 3} Q${x} ${ey + 7} ${x - 8} ${ey + 3}Z" fill="#7cc8ff"/>`).join('');
    const by = ey - (ech ? 15 : 15);
    s += `<path d="M${ex1 - 8} ${by + 1} Q${ex1 - 1} ${by - 2} ${ex1 + 7} ${by - 5} M${ex2 + 8} ${by + 1} Q${ex2 + 1} ${by - 2} ${ex2 - 7} ${by - 5}" fill="none" stroke="${q ? '#2d313d' : MUC}" stroke-width="${t.may ? 0 : 3.2}" stroke-linecap="round"/>`;
    const giot = (x: number, y: number) => `<path d="M${x} ${y - 7} C${x + 5} ${y - 1} ${x + 5.5} ${y + 6} ${x} ${y + 6} C${x - 5.5} ${y + 6} ${x - 5} ${y - 1} ${x} ${y - 7}Z" fill="#6cc0ff" stroke="#fff" stroke-width="1.8"/>`;
    s += giot(ex1 - 9, ey + 17) + giot(ex2 + 9, ey + 17);
  }

  if (t.may && mat !== 'khoc') s += `<path d="M${ex1 - 11} ${ey - 13} Q${ex1 - 1} ${ey - 19} ${ex1 + 9} ${ey - 13} M${ex2 + 11} ${ey - 13} Q${ex2 + 1} ${ey - 19} ${ex2 - 9} ${ey - 13}" fill="none" stroke="${t.may}" stroke-width="5.5" stroke-linecap="round"/>`;
  if (t.may && mat === 'khoc') s += `<path d="M${ex1 - 10} ${ey - 12} L${ex1 + 8} ${ey - 18} M${ex2 + 10} ${ey - 12} L${ex2 - 8} ${ey - 18}" fill="none" stroke="${t.may}" stroke-width="5.5" stroke-linecap="round"/>`;
  /* --- mũi --- */
  if (t.mui === 'gau') s += `<path d="M57.5 ${ny} Q64 ${ny - 4.5} 70.5 ${ny} Q69.5 ${ny + 5} 64 ${ny + 6} Q58.5 ${ny + 5} 57.5 ${ny}Z" fill="${MUC}"/><ellipse cx="61.5" cy="${ny - 1}" rx="2.4" ry="1.3" fill="#fff" opacity=".6"/>`;
  if (t.mui === 'tam') s += `<path d="M60 ${ny - 2} Q64 ${ny - 4} 68 ${ny - 2} Q66.5 ${ny + 2} 64 ${ny + 2.5} Q61.5 ${ny + 2} 60 ${ny - 2}Z" fill="#ff7f9f" stroke="#e0607f" stroke-width="1.4" stroke-linejoin="round"/>`;
  if (t.mui === 'heo') s += `<ellipse cx="64" cy="89" rx="15.5" ry="11" fill="#ff9cbb" stroke="${O}" stroke-width="2.6"/><ellipse cx="58.5" cy="89" rx="3" ry="4.2" fill="#b0405f"/><ellipse cx="69.5" cy="89" rx="3" ry="4.2" fill="#b0405f"/><ellipse cx="59" cy="84" rx="4" ry="1.6" fill="#fff" opacity=".55"/>`;

  /* --- miệng --- */
  if (t.mui === 'mo') {
    const B = 'fill="#ff9a1f" stroke="#c96a00" stroke-width="2.2" stroke-linejoin="round"';
    s += mat === 'cuoi' ? `<path d="M54 84 L74 84 L64 78Z" ${B}/><path d="M55 87 Q64 87 73 87 L64 99Z" fill="#d23a5c" stroke="#c96a00" stroke-width="2.2" stroke-linejoin="round"/><path d="M55 87 L73 87 L64 92Z" ${B}/>`
      : mat === 'khoc' ? `<path d="M54 85 L74 85 L64 80Z" ${B}/><path d="M56 88 L72 88 L64 98Z" ${B}/>`
      : `<path d="M55 83 L73 83 L64 92Z" ${B}/>`;
  } else if (mat === 'cuoi') {
    s += `<path d="M${64 - 11 * w} ${my} Q64 ${my + 3} ${64 + 11 * w} ${my} Q${64 + 10 * w} ${my + 15} 64 ${my + 15} Q${64 - 10 * w} ${my + 15} ${64 - 11 * w} ${my}Z" fill="#d23a5c" stroke="${MUC}" stroke-width="2.6" stroke-linejoin="round"/>`
      + `<path d="M${64 - 6 * w} ${my + 11} Q64 ${my + 6} ${64 + 6 * w} ${my + 11} Q64 ${my + 14.5} ${64 - 6 * w} ${my + 11}Z" fill="#ff8fa6"/>`;
  } else if (mat === 'khoc') {
    s += `<path d="M${64 - 8 * w} ${my + 9} Q${64 - 4 * w} ${my} 64 ${my + 1} Q${64 + 4 * w} ${my} ${64 + 8 * w} ${my + 9} Q64 ${my + 13} ${64 - 8 * w} ${my + 9}Z" fill="#b02a48" stroke="${MUC}" stroke-width="2.4" stroke-linejoin="round"/>`
      + `<path d="M${64 - 4 * w} ${my + 9.5} Q64 ${my + 6} ${64 + 4 * w} ${my + 9.5} Q64 ${my + 11.5} ${64 - 4 * w} ${my + 9.5}Z" fill="#ff8a9c"/>`;
  } else {
    s += `<path d="M${64 - 10 * w} ${my} Q${64 - 5 * w} ${my + 7} 64 ${my + 1} Q${64 + 5 * w} ${my + 7} ${64 + 10 * w} ${my}" fill="none" stroke="${MUC}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>`;
    if (t.rang) s += `<rect x="60" y="${my + 4}" width="8" height="7" rx="2" fill="#fff" stroke="${O}" stroke-width="1.4"/>`;
  }
  return s + '</svg>';
}

/* ======== CẢNH ======== */
function chu(s: string, chia = false): string {
  const arr = [...s]; let i = 0;
  return arr.map((c, k) => c === ' ' ? '<span class="k-l k-sp"></span>' : `<span class="k-l${chia ? (k < arr.length / 2 ? ' k-a' : ' k-b') : ''}${k === arr.length - 1 ? ' k-cuoi' : ''}" style="--i:${i++}" data-c="${thoat(c)}">${thoat(c)}</span>`).join('');
}
const MIEN = `<div class="k-mien"><svg viewBox="0 0 80 58"><defs><linearGradient id="kc-mv" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff4b0"/><stop offset=".5" stop-color="#ffcf33"/><stop offset="1" stop-color="#f29a00"/></linearGradient></defs><path d="M9 46 L4 13 Q4 9 8 11 L24 27 L37 6 Q40 2 43 6 L56 27 L72 11 Q76 9 76 13 L71 46 Z" fill="url(#kc-mv)" stroke="#7a4300" stroke-width="3.2" stroke-linejoin="round"/><rect x="7" y="42" width="66" height="12" rx="6" fill="url(#kc-mv)" stroke="#7a4300" stroke-width="3.2"/><path d="M14 46 H40" stroke="#fff" stroke-width="2.5" stroke-linecap="round" opacity=".7"/><circle cx="40" cy="30" r="6" fill="#ff5fa8" stroke="#fff" stroke-width="2"/><circle cx="20" cy="36" r="3.8" fill="#7ad7ff" stroke="#fff" stroke-width="1.6"/><circle cx="60" cy="36" r="3.8" fill="#3ddc97" stroke="#fff" stroke-width="1.6"/></svg></div>`;
const RUY = `<svg class="k-dai" viewBox="0 0 320 92" preserveAspectRatio="none"><defs><linearGradient id="kc-dg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff6b7d"/><stop offset=".55" stop-color="#f0324f"/><stop offset="1" stop-color="#c41c3c"/></linearGradient></defs>
  <path d="M2 34 L40 30 L40 80 L2 84 L16 58 Z" fill="#9c1230" stroke="#4a1a00" stroke-width="3" stroke-linejoin="round"/><path d="M318 34 L280 30 L280 80 L318 84 L304 58 Z" fill="#9c1230" stroke="#4a1a00" stroke-width="3" stroke-linejoin="round"/>
  <path d="M28 70 L40 80 L40 66Z M292 70 L280 80 L280 66Z" fill="#6e0a20"/>
  <path d="M20 16 Q160 2 300 16 L300 70 Q160 56 20 70 Z" fill="url(#kc-dg)" stroke="#4a1a00" stroke-width="3.5" stroke-linejoin="round"/>
  <path d="M34 24 Q160 12 286 24" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".45"/></svg>`;
const MAY = `<svg viewBox="0 0 120 64"><defs><linearGradient id="kc-mg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#c4cbe4"/></linearGradient></defs><path d="M24 56 Q6 56 6 42 Q6 28 22 28 Q24 10 44 10 Q58 10 64 20 Q72 12 84 14 Q100 16 100 32 Q114 32 114 44 Q114 56 98 56 Z" fill="url(#kc-mg)" stroke="#4a5590" stroke-width="3" stroke-linejoin="round"/><path d="M42 33 Q47 31 51 34 M69 34 Q73 31 78 33" fill="none" stroke="#3a3f66" stroke-width="2.6" stroke-linecap="round"/><path d="M45 39 Q48 42 51 39 M69 39 Q72 42 75 39" fill="none" stroke="#3a3f66" stroke-width="3" stroke-linecap="round"/><path d="M55 49 Q60 45 65 49" fill="none" stroke="#3a3f66" stroke-width="3" stroke-linecap="round"/><ellipse cx="38" cy="45" rx="5" ry="3" fill="#ffaac0" opacity=".8"/><ellipse cx="82" cy="45" rx="5" ry="3" fill="#ffaac0" opacity=".8"/><ellipse cx="34" cy="22" rx="7" ry="3" fill="#fff" transform="rotate(-20 34 22)"/></svg>`;
const BOP = `<svg class="k-bop" viewBox="0 0 100 100"><path d="M50 2 L60 32 L92 20 L72 46 L98 62 L66 64 L70 96 L50 72 L30 96 L34 64 L2 62 L28 46 L8 20 L40 32 Z" fill="#ffe14d" stroke="#3e0f5e" stroke-width="4" stroke-linejoin="round"/><path d="M50 30 L56 46 L72 48 L58 56 L62 72 L50 62 L38 72 L42 56 L28 48 L44 46 Z" fill="#ff9d2e"/></svg>`;
const TIM = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>`;
const BAT_TAY = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="m11 17 2 2a1 1 0 1 0 3-3"/><path d="m14 14 2.5 2.5a1 1 0 1 0 3-3l-3.88-3.88a3 3 0 0 0-4.24 0l-.88.88a1 1 0 1 1-3-3l2.81-2.81a5.79 5.79 0 0 1 7.06-.87l.47.28a2 2 0 0 0 1.42.25L21 4"/><path d="m21 3 1 11h-2"/><path d="M3 3 2 14l6.5 6.5a1 1 0 1 0 3-3"/><path d="M3 4h8"/></svg>`;
function giay(n: number): string {
  let h = '<div class="k-giay">';
  for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2 + Math.random() * .3, r = 90 + Math.random() * 120;
    h += `<i class="${['', 'k-tron', 'k-dai'][k % 3]}" style="--x:${Math.cos(a) * r}px;--y:${Math.sin(a) * r - 70}px;--r:${(Math.random() * 2 - 1) * 540}deg;--m:${MAU[k % MAU.length]};--t:${Math.random() * 160}ms"></i>`; }
  return h + '</div>';
}
function phao(x: number, y: number, t: number, m: string, m2: string, R = 58): string {
  let h = `<div class="k-phao" style="left:${(x / 3).toFixed(1)}%;top:${(y / 6).toFixed(1)}%;--t:${t}s;--m:${m}"><b class="k-ten"></b><div class="k-no"><s class="k-loe"></s>`;
  const N = 22;
  for (let k = 0; k < N; k++) { const a = k / N * 360 + (k % 2) * 4; h += `<i style="--a:${a}deg;--r:${R + (k % 3) * 6}px;--m:${k % 4 === 0 ? '#fff' : m}"></i>`; }
  for (let k = 0; k < 10; k++) h += `<i class="k-c" style="--a:${k * 36 + 18}deg;--r:${R * .5}px;--m:${m2}"></i>`;
  return h + '</div></div>';
}
// pháo ở hai mép trên + hai bên dưới chữ; tránh vùng chữ ở giữa
// 15.12.2026 (chủ dự án: "bên dưới trống trải quá, bắn pháo hoa toàn màn hình"): 11 quả phủ cả nửa dưới, tránh dải giữa có con vật + chữ
const PHAO: [number, number, number, string, string, number?][] = [[62, 70, .6, '#ffd23f', '#ff5fa8'], [238, 96, .85, '#7ad7ff', '#ffffff'], [150, 34, 1.65, '#ffffff', '#ffd23f', 50],
  [38, 290, 1.1, '#ff7ab8', '#ffd23f', 48], [264, 250, 1.35, '#3ddc97', '#ffffff', 48],
  [72, 455, .75, '#7ad7ff', '#ffd23f'], [232, 425, 1.0, '#ffd23f', '#ff5fa8'], [150, 530, 1.5, '#ff7ab8', '#ffffff'],
  [48, 560, 2.2, '#3ddc97', '#ffd23f', 50], [254, 555, 1.95, '#ffffff', '#7ad7ff', 50], [150, 400, 2.45, '#ffd23f', '#ffffff', 46]];
/** Thua: mưa xiên phủ toàn màn hình, sau con vật (15.12.2026) — dưới không còn trống. */
const MUA_NEN = `<div class="k-mua-nen">${Array.from({ length: 30 }, (_, k) => `<i style="left:${(k * 37) % 100 + 2}%;--d:${(0.7 + ((k * 13) % 5) * 0.08).toFixed(2)}s;--t:${((k * 271) % 900) / 1000}s"></i>`).join('')}</div>`;
const GIOT = [-1, 1].map((d) => Array.from({ length: 10 }, (_, k) => `<i class="k-giot" style="left:${d < 0 ? 36 : 104}px;--x:${d * (26 + (k * 7) % 22)}px;--y:${-(16 + (k * 11) % 20)}px;--g:${d * -35}deg;--t:${(k * 0.075 + (d > 0 ? .04 : 0)).toFixed(3)}s"></i>`).join('')).join('');
const MAU = ['#ffd23f', '#ff5fa8', '#7ad7ff', '#3ddc97', '#ffffff', '#ff8a3d', '#c4b5ff'];
const SET = '<svg class="k-set k-{c}" viewBox="0 0 34 58"><path d="M20 2 L4 30 L15 30 L9 56 L30 22 L18 22 L26 2Z" fill="#ffe14d" stroke="#5a3a00" stroke-width="3" stroke-linejoin="round"/><path d="M19 7 L9 27" stroke="#fff" stroke-width="2.5" stroke-linecap="round" opacity=".8"/></svg>';

/** Chữ người dùng / bản dịch vào HTML: thoát hết ký tự đặc biệt. */
function thoat(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}
function bam(seed: number): number {
  return Math.imul((seed >>> 0) ^ 0x5bd1e995, 2654435761) >>> 0;
}

/** Con vật của ván theo seed. Hoà: con thứ hai luôn KHÁC con thứ nhất. */
export function chonThu(seed: number): [string, string] {
  const n = DS_THU.length, h = bam(seed);
  const a = h % n, b = (a + 1 + ((h >>> 8) % (n - 1))) % n;
  return [DS_THU[a]!, DS_THU[b]!];
}

export interface ChuCanh {
  /** Tiêu đề (CHIẾN THẮNG! / THUA RỒI / HOÀ!) — `|` trong bản dịch cũ nghĩa là xuống dòng, nay gộp một dòng. */
  tieuDe: string;
  /** Viên chữ dưới tiêu đề (thua / hoà); không có thì bỏ. */
  vien?: string;
  /** Viên chữ là dòng an ủi "còn N cặp" của ván một mình (có lớp `fx-an-ui`). */
  anUi?: boolean;
}

/** Dựng HTML của một cảnh. `canh` 'ky-luc' dùng cảnh thắng (băng KỶ LỤC MỚI do component phủ lên). */
export function dungCanh(canh: 'thang' | 'ky-luc' | 'thua' | 'hoa', thu: [string, string], c: ChuCanh): string {
  const td = chu(c.tieuDe.replace(/\|/g, ' ').trim(), canh === 'hoa');
  const vien = c.vien ? `<div class="k-vien${c.anUi ? ' fx-an-ui' : ''}">${canh === 'hoa' ? BAT_TAY : TIM}${thoat(c.vien)}</div>` : '';
  if (canh === 'thang' || canh === 'ky-luc') {
    return `<div class="k-fx k-s-thang"><div class="k-mo-nen"></div><div class="k-tia"></div><div class="k-hao"></div>${PHAO.map((p) => phao(...p)).join('')}${giay(50)}`
      + `<div class="k-cum"><div class="k-thu"><div class="k-bong"></div><div class="k-than">${MIEN}${veThu(thu[0], 'cuoi')}</div></div>`
      + `<div class="k-bang">${RUY}<div class="k-chu fx-tieu-de fx-thang">${td}</div></div></div></div>`;
  }
  if (canh === 'thua') {
    const mua = Array.from({ length: 8 }, (_, k) => `<i style="left:${4 + k * 12}%;--t:${(k * 233) % 750}ms"></i>`).join('');
    return `<div class="k-fx k-s-thua"><div class="k-mo-nen"></div>${MUA_NEN}<div class="k-chop"></div>`
      + `<div class="k-cum"><div class="k-thu"><div class="k-may"><div class="k-may-giat">${MAY}</div>${SET.replace('{c}', 't')}${SET.replace('{c}', 'p')}<div class="k-mua">${mua}</div></div>`
      + `<div class="k-vung"><b></b><s></s></div><div class="k-than">${veThu(thu[0], 'khoc')}${GIOT}</div></div>`
      + `<div class="k-chu fx-tieu-de fx-thua">${td}</div>${vien}</div></div>`;
  }
  return `<div class="k-fx k-s-hoa"><div class="k-mo-nen"></div>${PHAO.map((p) => phao(...p)).join('')}${giay(40)}`
    + `<div class="k-cum"><div class="k-doi"><div class="k-thu k-t"><div class="k-bong"></div><div class="k-than">${veThu(thu[0], 'vui')}</div></div>`
    + `<div class="k-thu k-p"><div class="k-bong"></div><div class="k-than">${veThu(thu[1], 'vui')}</div></div>${BOP}</div>`
    + `<div class="k-chu fx-tieu-de fx-hoa"><span class="k-tron">${td}</span></div>${vien}</div></div>`;
}
