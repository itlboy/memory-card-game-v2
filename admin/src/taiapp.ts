/**
 * Ô "LƯỢT TẢI TRÊN STORE" (10.12.2026, chủ dự án: "cron đẩy lên trang web thống kê của chúng ta") — tab Tăng trưởng.
 * Số tải mới từ Google Play và App Store của từng app Cozy Pi (Lật Thẻ, Cozy Safe), KHÔNG qua GA.
 *
 * Worker không gọi API store (khoá store không nằm ở đây). Mỗi sáng máy chủ dự án chạy thongke-tai.yml (đầu ra mã hoá age),
 * giải mã trên máy, gói bằng admin/tools/tai-app-tom-tat.mjs rồi `wrangler secret put TAI_APP` — xem admin/README.md.
 * Vì sao secret mà không KV: token Cloudflare của dự án chỉ có quyền Workers Scripts (secret được, KV thì không);
 * bản tóm tắt nhỏ (≤ 5 KB, chỉ số tổng hợp).
 */
import { json } from './api.ts';

export interface AppTai {
  id: string; ten: string;
  den: { android?: string | null; ios?: string | null };
  tong: { android: number; ios: number };
  tuan: { android: number; ios: number };
  ngay: [string, number, number][];
  nuoc: [string, number, number][];
}
export interface GoiTai { c: string; a: AppTai[] }

/** Đọc + kiểm hình dạng (secret do người ghi tay được, đừng tin mù). */
export function docTaiApp(raw: string | undefined): GoiTai | null {
  if (!raw) return null;
  try {
    const g = JSON.parse(raw) as GoiTai;
    if (typeof g?.c !== 'string' || !Array.isArray(g.a)) return null;
    const ok = g.a.every((x) => typeof x?.id === 'string' && typeof x.ten === 'string' && Array.isArray(x.ngay) && Array.isArray(x.nuoc)
      && typeof x.tong?.android === 'number' && typeof x.tong?.ios === 'number');
    return ok ? g : null;
  } catch { return null; }
}

export function layTaiApp(env: { TAI_APP?: string }): Response {
  if (!env.TAI_APP) return json({ chuaCauHinh: true }, 503);
  const g = docTaiApp(env.TAI_APP);
  return g ? json(g, 200, { 'cache-control': 'no-store' }) : json({ loiChung: 'Số tải lưu sai định dạng.' }, 500);
}
