/**
 * Ô "PHIÊN BẢN TRÊN STORE" (11.12.2026, chủ dự án: "admin chúng ta thống kê được các phiên bản trên các nền tảng
 * hiện tại, bản nào đang nộp chưa duyệt") — tab Tăng trưởng. Mỗi app Cozy Pi × nền tảng: bản đang bán, bản đang
 * chờ duyệt (trạng thái App Store), bản trên kênh thử.
 *
 * Như taiapp.ts: Worker không gọi API store. Mỗi 3 giờ máy chủ dự án chạy phien-ban-store.yml (đầu ra mã hoá age),
 * giải mã, ghép ô Microsoft Store (chưa có API) rồi `wrangler secret put STORE_STATUS` — xem admin/README.md.
 */
import { json } from './api.ts';

export interface NenPhienBan {
  k: string;
  ban: string | null;
  cho: { v: string; t: string } | null;
  thu: string | null;
  thuLuc?: string | null;
  luc?: string | null;
  g?: string;
}
export interface GoiPhienBan { c: string; a: { id: string; ten: string; n: NenPhienBan[] }[]; loi?: string[] }

const chuoiHoacRong = (x: unknown) => x == null || typeof x === 'string';

/** Đọc + kiểm hình dạng (secret do người ghi tay được, đừng tin mù). */
export function docPhienBan(raw: string | undefined): GoiPhienBan | null {
  if (!raw) return null;
  try {
    const g = JSON.parse(raw) as GoiPhienBan;
    if (typeof g?.c !== 'string' || !Array.isArray(g.a)) return null;
    const ok = g.a.every((x) => typeof x?.id === 'string' && typeof x.ten === 'string' && Array.isArray(x.n)
      && x.n.every((n) => typeof n?.k === 'string' && chuoiHoacRong(n.ban) && chuoiHoacRong(n.thu)
        && (n.cho == null || (typeof n.cho.v === 'string' && typeof n.cho.t === 'string'))));
    return ok ? g : null;
  } catch { return null; }
}

export function layPhienBan(env: { STORE_STATUS?: string }): Response {
  if (!env.STORE_STATUS) return json({ chuaCauHinh: true }, 503);
  const g = docPhienBan(env.STORE_STATUS);
  return g ? json(g, 200, { 'cache-control': 'no-store' }) : json({ loiChung: 'Bảng phiên bản lưu sai định dạng.' }, 500);
}
