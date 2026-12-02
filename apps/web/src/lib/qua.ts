import { ref } from 'vue';
import { SERVER_URL } from './native';
import { danhTinhSanh, ghiThuong } from './taikhoan';
import { store } from './storage';
import { suKien } from './phan-tich';

/**
 * HỘP QUÀ (02.12.2026 — máy chủ: apps/node-server/src/qua.ts). Quản trị tặng xu + lời nhắn cho một người chơi (vd cảm ơn góp ý).
 * App hỏi lúc mở (và khi đổi danh tính): máy chủ trả quà chưa nhận và ĐÁNH DẤU đã nhận ngay → app nhớ mã quà (`mm.quaDaNhan`)
 * để không cộng hai lần, hiện popup (HopQua.vue); bấm Nhận là cộng xu + ghi sổ thưởng (tài khoản: /api/me/thuong; khách: ngoài
 * bảng tuần — quà không tính điểm tuần).
 */
export interface Qua { id: number; xu: number; loi: string }
const KHOA = 'mm.quaDaNhan';
const docDa = (): number[] => { try { const v = JSON.parse(localStorage.getItem(KHOA) ?? '[]') as unknown; return Array.isArray(v) ? v.map(Number) : []; } catch { return []; } };
const ghiDa = (ds: number[]): void => { try { localStorage.setItem(KHOA, JSON.stringify(ds.slice(-50))); } catch { /* bỏ qua */ } };

/** Quà đang chờ người chơi bấm Nhận (đã lấy về, CHƯA cộng xu). Lưu lại để tắt app giữa chừng vẫn còn. */
const KHOA_CHO = 'mm.quaCho';
const docCho = (): Qua[] => { try { const v = JSON.parse(localStorage.getItem(KHOA_CHO) ?? '[]') as unknown; return Array.isArray(v) ? v as Qua[] : []; } catch { return []; } };
export const quaCho = ref<Qua[]>(docCho());
const luuCho = (): void => { try { localStorage.setItem(KHOA_CHO, JSON.stringify(quaCho.value)); } catch { /* bỏ qua */ } };

let dangHoi = false;
export async function kiemQua(): Promise<void> {
  if (dangHoi || typeof fetch === 'undefined') return;
  const dt = danhTinhSanh();
  if (!dt.token && !dt.khach) return;
  dangHoi = true;
  try {
    const r = await fetch(`${SERVER_URL}/api/qua/nhan`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(dt) });
    if (!r.ok) return;
    const j = (await r.json()) as { qua?: Qua[] };
    const da = new Set(docDa());
    const moi = (j.qua ?? []).filter((q) => Number.isFinite(q.id) && q.xu > 0 && !da.has(q.id) && !quaCho.value.some((x) => x.id === q.id));
    if (!moi.length) return;
    quaCho.value = [...quaCho.value, ...moi];
    luuCho();
    suKien('qua_den', { so: moi.length });
  } catch { /* mất mạng / máy chủ cũ: lần sau hỏi lại */ } finally { dangHoi = false; }
}

/** Bấm Nhận: cộng xu (một lần duy nhất theo mã quà), ghi sổ thưởng. Trả số xu đã cộng. */
export function nhanQua(id: number): number {
  const q = quaCho.value.find((x) => x.id === id);
  quaCho.value = quaCho.value.filter((x) => x.id !== id);
  luuCho();
  if (!q) return 0;
  const da = docDa();
  if (da.includes(id)) return 0;
  ghiDa([...da, id]);
  store.addScore(q.xu, false);
  ghiThuong(q.xu, 0);
  suKien('qua_nhan', { xu: q.xu });
  return q.xu;
}
