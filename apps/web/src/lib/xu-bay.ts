/**
 * HIỆU ỨNG TIÊU XU (01.12.2026, mockup duyệt https://claude.ai/artifact/VSkzBWAD3bqVAtqajnCN6S): đồng xu bay theo
 * đường cong từ ví xuống chỗ vừa trả, số trong ví chạy lùi. Dùng chung: TopBar (viên xu) + ThuThachNgay (ví xu, bỏ chờ).
 * Xu bay là phần tử `position: fixed` gắn vào <body> — không bị `overflow: hidden` của hộp thoại cắt, tự gỡ khi xong.
 * Máy bật "giảm chuyển động" thì không bay (chỉ đổi số + "−N").
 */

/** Cùng hình với components/DongXu.vue. */
const DONG_XU = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><ellipse cx="12" cy="14" rx="10" ry="8" fill="#C27F00"/><rect x="2" y="11" width="20" height="3" fill="#C27F00"/><ellipse cx="12" cy="11" rx="10" ry="8" fill="#FFC531" stroke="#D08E00" stroke-width="1.4"/><ellipse cx="12" cy="11" rx="6" ry="4.6" fill="none" stroke="#D08E00" stroke-width="1.2" opacity=".6"/><path d="M7 9.4a5.5 4 0 0 1 4-2.6" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" opacity=".9"/></svg>';

export const giamChuyenDong = (): boolean => {
  try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; }
};

/** Số đồng bay theo số xu tiêu: 24 xu → 5, 500 xu trở lên → 8. */
export function soDongXu(xu: number): number {
  return Math.min(8, Math.max(5, Math.round(Math.log10(Math.max(1, xu)) * 3.2)));
}

interface Hop { left: number; top: number; width: number; height: number }

/**
 * Cho `n` đồng xu bay từ hộp `tu` tới tâm hộp `toi` (toạ độ màn hình — getBoundingClientRect). `khiCham(i)` gọi khi
 * đồng thứ i tới nơi (âm "keng", loé nút). Trả về số ms tới khi đồng cuối xong.
 */
export function bayXu(tu: Hop, toi: Hop, n: number, khiCham?: (i: number) => void): number {
  if (typeof document === 'undefined' || giamChuyenDong() || !document.body.animate) return 0;
  const ax = tu.left + tu.width / 2 - 10, ay = tu.top + tu.height / 2 - 10;
  const bx = toi.left + toi.width / 2 - 10, by = toi.top + toi.height / 2 - 10;
  const TRE = 90, CACH = 60, BAY = 620;
  for (let i = 0; i < n; i++) {
    const c = document.createElement('div');
    c.className = 'xu-bay';
    c.setAttribute('aria-hidden', 'true');
    c.style.cssText = 'position:fixed;left:0;top:0;width:20px;height:20px;z-index:9999;pointer-events:none;will-change:transform';
    c.innerHTML = DONG_XU;
    document.body.appendChild(c);
    // điểm điều khiển lệch sang hai bên → các đồng toả ra rồi chụm lại ở nút
    const lech = (i - (n - 1) / 2) * 16;
    const cx = (ax + bx) / 2 + lech * 2.4 - 40, cy = ay + 40 + Math.abs(lech) * 0.6;
    const kf: Keyframe[] = [];
    for (let s = 0; s <= 12; s++) {
      const p = s / 12, q = 1 - p;
      const x = q * q * ax + 2 * q * p * cx + p * p * (bx + lech * 0.35);
      const y = q * q * ay + 2 * q * p * cy + p * p * by;
      const co = 1 + Math.sin(p * Math.PI) * 0.25 - (p > 0.9 ? (p - 0.9) * 4 : 0);
      kf.push({ transform: `translate(${x}px,${y}px) rotate(${p * (i % 2 ? 260 : -260)}deg) scale(${co})`, opacity: p > 0.94 ? 0 : 1 });
    }
    const an = c.animate(kf, { duration: BAY, delay: TRE + i * CACH, easing: 'cubic-bezier(.45,0,.6,1)', fill: 'both' });
    const xong = (): void => { c.remove(); };
    an.onfinish = () => { xong(); try { khiCham?.(i); } catch { /* bỏ qua */ } };
    an.oncancel = xong;
  }
  return TRE + (n - 1) * CACH + BAY;
}

/** Số chạy từ `tu` tới `toi` (chậm dần về cuối). Trả về hàm huỷ. */
export function chaySo(tu: number, toi: number, dat: (v: number) => void, ms = 760, tre = 150): () => void {
  if (giamChuyenDong() || typeof requestAnimationFrame === 'undefined') { dat(toi); return () => undefined; }
  let raf = 0;
  const t0 = performance.now();
  const buoc = (now: number): void => {
    const p = Math.min(1, Math.max(0, (now - t0 - tre) / ms));
    dat(Math.round(tu + (toi - tu) * (1 - Math.pow(1 - p, 3))));
    if (p < 1) raf = requestAnimationFrame(buoc);
  };
  raf = requestAnimationFrame(buoc);
  return () => cancelAnimationFrame(raf);
}
