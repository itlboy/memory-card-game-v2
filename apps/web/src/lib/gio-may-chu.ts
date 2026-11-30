/**
 * GIỜ MÁY CHỦ (01.12.2026, chủ dự án: "lấy ngày theo giờ máy chủ") — Thử thách hàng ngày đổi đề cùng lúc cho cả
 * thế giới và không ăn gian được bằng chỉnh đồng hồ máy. Hỏi `/api/gio` một lần mỗi lần mở app, nhớ ĐỘ LỆCH
 * (giờ máy chủ − giờ máy) vào localStorage; chưa hỏi được (offline, máy chủ cũ) thì dùng độ lệch nhớ lần trước, chưa
 * có thì 0 (= giờ máy).
 * NGÀY tính theo giờ Việt Nam (UTC+7) cố định: đề mới lúc 0:00 giờ VN cho mọi người, ở đâu cũng vậy.
 */
import { SERVER_URL } from './native';

const KHOA = 'mm.lechGio';
const MUI_GIO_MS = 7 * 3600_000;
let lech = ((): number => { try { const n = Number(localStorage.getItem(KHOA)); return Number.isFinite(n) ? n : 0; } catch { return 0; } })();

/** Bây giờ theo giờ máy chủ (ms). */
export const bayGio = (): number => Date.now() + lech;

/** Hỏi giờ máy chủ; trừ nửa thời gian đi-về cho khớp. Lỗi thì giữ độ lệch cũ. */
export async function dongBoGio(): Promise<void> {
  try {
    const t0 = Date.now();
    const r = await fetch(`${SERVER_URL}/api/gio`, { cache: 'no-store' });
    if (!r.ok) return;
    const { gio } = await r.json() as { gio?: number };
    const t1 = Date.now();
    if (!Number.isFinite(gio)) return;
    lech = Math.round(Number(gio) + (t1 - t0) / 2 - t1);
    try { localStorage.setItem(KHOA, String(lech)); } catch { /* bỏ qua */ }
  } catch { /* offline: giữ độ lệch cũ */ }
}

/** "2026-12-01" theo giờ VN của mốc `ms`. */
export function ngayVN(ms: number): string {
  const d = new Date(ms + MUI_GIO_MS);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
}
/** ms còn tới 0:00 giờ VN hôm sau. */
export function conToi0hVN(ms: number): number {
  const ngay = 86_400_000;
  return ngay - ((ms + MUI_GIO_MS) % ngay);
}
