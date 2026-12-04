/**
 * HUY HIỆU CHUỖI GHÉP LIỀN (04.12.2026, chủ dự án duyệt mockup https://claude.ai/artifact/AVoYX71SVQnntFXDMAxWDx — kiểu K1
 * "quạt lá + số"): thay nhãn lửa ×N. Quạt lá bài + SỐ chuỗi to nghiêng viền đậm ĐÈ GIỮA quạt, kiểu đếm chuỗi game bắn súng.
 *  · Số lá = nấc nhân điểm: chuỗi 2 → 2 lá (×1,2) · 3 → 3 lá (×1,5) · ≥ 4 → 4 lá (×2). KHÔNG ghi hệ số (chủ dự án bỏ).
 *  · Số vẫn đếm 5, 6… 12…; MÀU theo nấc: vàng (2) · cam (3) · đỏ (4) · tím (5–9) · KIM CƯƠNG xanh + quầng nhịp (≥ 10).
 *  · Dùng ở HAI chỗ, cùng một chuỗi HTML: viên điểm bay (GhepFx) và góc viên điểm trên HUD (HudBar). CSS: styles/huy-chuoi.css.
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
      + `<rect width="${w}" height="${h}" rx="3" fill="${truoc ? 'var(--n1)' : 'var(--n2)'}" stroke="var(--n3)" stroke-width="1.8"/>`
      + `<rect x="3" y="3" width="${w - 6}" height="${h - 6}" rx="1.5" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1.2"/></g>`;
  }
  return `<svg class="cn-la" viewBox="0 0 ${W} ${H}" aria-hidden="true">${s}</svg>`;
}

/** HTML huy hiệu cho chuỗi `chuoi` (≥ 2). */
export function htmlHuyChuoi(chuoi: number): string {
  const n = Math.max(2, Math.floor(chuoi));
  return `<span class="cn" data-nac="${nacChuoi(n)}">${quatLa(Math.min(n, 4))}<span class="cn-so">${n}</span></span>`;
}
