/**
 * HUY HIỆU CHUỖI GHÉP LIỀN (04.12.2026, chủ dự án duyệt mockup https://claude.ai/artifact/AVoYX71SVQnntFXDMAxWDx — kiểu K1
 * "quạt lá + số"): thay nhãn lửa ×N. Quạt lá bài + SỐ chuỗi to nghiêng viền đậm ĐÈ GIỮA quạt, kiểu đếm chuỗi game bắn súng.
 *  · Số lá = nấc nhân điểm: chuỗi 2 → 2 lá (×1,2) · 3 → 3 lá (×1,5) · ≥ 4 → 4 lá (×2). KHÔNG ghi hệ số (chủ dự án bỏ).
 *  · Số vẫn đếm 5, 6… 12…. LÁ VÀNG, lá TO hơn số, MỘT màu cho mọi chuỗi — chỉ số đổi (chủ dự án 04.12.2026).
 *  · Hiện ở MỘT chỗ: ChuoiFx.vue (đập xuống đầu bàn). CSS: styles/huy-chuoi.css.
 * Không emoji, không chữ — chỉ SVG + số (chuỗi tự sinh, không có dữ liệu người dùng → an toàn cho innerHTML / v-html).
 */
export function nacChuoi(chuoi: number): 2 | 3 | 4 | 5 | 6 {
  return chuoi >= 10 ? 6 : chuoi >= 5 ? 5 : (Math.max(2, Math.min(chuoi, 4)) as 2 | 3 | 4);
}

/** Quạt `n` lá (2–4) xoè quanh đáy; lá trước nhạt, lá sau đậm, viền trong trắng mờ. */
function quatLa(n: number): string {
  const W = 40, H = 32, w = 14, h = 19;
  let s = '';
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1) - 0.5, truoc = i === n - 1;
    s += `<g transform="translate(${W / 2} ${H - 3}) rotate(${(t * n * 13).toFixed(1)}) translate(${-w / 2} ${-h - 2})">`
      + `<rect width="${w}" height="${h}" rx="3" fill="${truoc ? 'url(#cnv1)' : 'url(#cnv2)'}" stroke="#8a5200" stroke-width="1.6"/>`
      + `<rect x="3" y="3" width="${w - 6}" height="${h - 6}" rx="1.5" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1.2"/></g>`;
  }
  // LÁ VÀNG (04.12.2026, chủ dự án: "đổi thành thẻ bài vàng, thẻ bài to hơn số") — lá trước sáng, lá sau đậm
  const defs = '<defs><linearGradient id="cnv1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff1a8"/><stop offset="1" stop-color="#ffc928"/></linearGradient>'
    + '<linearGradient id="cnv2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd24a"/><stop offset="1" stop-color="#e09a00"/></linearGradient></defs>';
  return `<svg class="cn-la" viewBox="0 0 ${W} ${H}" aria-hidden="true">${defs}${s}</svg>`;
}

/** HTML huy hiệu cho chuỗi `chuoi` (≥ 2). */
export function htmlHuyChuoi(chuoi: number): string {
  const n = Math.max(2, Math.floor(chuoi));
  return `<span class="cn" data-nac="${nacChuoi(n)}">${quatLa(Math.min(n, 4))}<span class="cn-so">${n}</span></span>`;
}
