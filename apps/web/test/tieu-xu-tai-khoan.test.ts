// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { locTieu, ungVienDongBo } from '../../node-server/src/taikhoan';

/**
 * TIÊU XU "CÓ TỤT" TRÊN BẢNG XẾP HẠNG TỔNG (01.12.2026, chủ dự án chốt) — bỏ chờ Thử thách bằng xu.
 * Server giả dưới đây làm ĐÚNG như apps/node-server/src/taikhoan.ts: `/api/me/tieu` ghi sổ theo mã (lặp mã không trừ hai
 * lần), trừ total_score (không âm), KHÔNG đụng điểm tuần; `/api/me/dongbo` nâng bằng GREATEST(total, ungVienDongBo(…)).
 * Hai "máy" của cùng tài khoản = hai bản localStorage chụp lại rồi nạp lại module.
 */
interface Sv { total: number; daTieu: number; tuan: number; so: Map<string, number>; loiSauKhiTru: number; goiTieu: number }
let sv: Sv;
const hoSo = () => ({ id: 7, name: 'K', avatar: null, totalScore: sv.total, xuDaTieu: sv.daTieu, matches: 1, wins: 1, losses: 0, draws: 0, best: {}, achievements: [] });

function moServer(): void {
  vi.stubGlobal('fetch', vi.fn(async (url: string, init?: RequestInit) => {
    const than = init?.body ? JSON.parse(String(init.body)) as Record<string, unknown> : {};
    if (url.endsWith('/api/me/tieu')) {
      sv.goiTieu++;
      const t = locTieu(than);
      if (!t) return new Response('', { status: 400 });
      let daTru = sv.so.get(t.ma);
      if (daTru === undefined) {
        daTru = Math.min(t.xu, sv.total);
        sv.so.set(t.ma, daTru); sv.total -= daTru; sv.daTieu += daTru;
      }
      // mạng chập chờn: server ĐÃ trừ nhưng máy không nhận được trả lời
      if (sv.loiSauKhiTru > 0) { sv.loiSauKhiTru--; return new Response('', { status: 502 }); }
      return Response.json({ daTru, me: hoSo() });
    }
    if (url.endsWith('/api/me/dongbo')) {
      sv.total = Math.max(sv.total, ungVienDongBo(Number(than.totalScore), Number(than.xuDaThay ?? 0), sv.daTieu));
      return Response.json({ me: hoSo() });
    }
    if (url.endsWith('/api/me')) return Response.json({ me: hoSo() });
    return new Response('', { status: 404 });
  }));
}
/** Nạp lại module như mở app trên máy đang có localStorage hiện tại. */
async function napMay() {
  vi.resetModules();
  const tk = await import('@/lib/taikhoan');
  const { store } = await import('@/lib/storage');
  return { tk, store };
}
const chup = (): Record<string, string> => Object.fromEntries(Object.keys(localStorage).map((k) => [k, localStorage.getItem(k)!]));
const nap = (m: Record<string, string>): void => { localStorage.clear(); for (const [k, v] of Object.entries(m)) localStorage.setItem(k, v); };

async function dangNhapVoi(xuMay: number) {
  localStorage.setItem('mm.v2', JSON.stringify({ totalScore: xuMay }));
  localStorage.setItem('mm.auth', 'tk-7');
  const m = await napMay();
  m.tk.me.value = hoSo();
  await m.tk.dongBo();
  return m;
}

beforeEach(() => {
  localStorage.clear();
  sv = { total: 10_000, daTieu: 0, tuan: 400, so: new Map(), loiSauKhiTru: 0, goiTieu: 0 };
  moServer();
});
afterEach(() => { vi.unstubAllGlobals(); });

describe('tiêu xu theo tài khoản', () => {
  it('tiêu → server (BXH tổng) giảm đúng, điểm tuần giữ nguyên, máy giảm đúng; đồng bộ lại không hoàn', async () => {
    const { tk, store } = await dangNhapVoi(10_000);
    expect(tk.tieuXu(113, 'bo_cho')).toBe(true);
    await tk.guiXuCho();
    expect(sv.total).toBe(10_000 - 113);
    expect(sv.tuan).toBe(400);
    expect(store.totalScore()).toBe(10_000 - 113);
    expect(store.xuCho()).toEqual([]);
    await tk.dongBo();
    await tk.lamMoi();
    expect(sv.total).toBe(10_000 - 113);
    expect(store.totalScore()).toBe(10_000 - 113);
  });

  it('mạng chập chờn: server đã trừ mà máy không nhận được trả lời → gửi lại cùng mã KHÔNG trừ hai lần, không hoàn', async () => {
    const { tk, store } = await dangNhapVoi(10_000);
    sv.loiSauKhiTru = 1;
    tk.tieuXu(200, 'bo_cho');
    await tk.guiXuCho();
    expect(store.xuCho()).toHaveLength(1);          // chưa được nhận → còn chờ
    expect(sv.total).toBe(9_800);
    await tk.dongBo();                              // đồng bộ giữa chừng: không hoàn
    expect(store.totalScore()).toBe(9_800);
    expect(sv.total).toBe(9_800);
    await tk.guiXuCho();                            // gửi lại cùng mã
    expect(sv.goiTieu).toBe(2);
    expect(sv.total).toBe(9_800);
    expect(store.xuCho()).toEqual([]);
    expect(store.totalScore()).toBe(9_800);
  });

  it('server cũ (404) / mất mạng: giữ hàng chờ, đồng bộ không hoàn xu đang chờ', async () => {
    sv.total = 5_000;
    const { tk, store } = await dangNhapVoi(5_000);
    vi.stubGlobal('fetch', vi.fn(async (url: string) => (url.endsWith('/api/me/dongbo') || url.endsWith('/api/me')
      ? Response.json({ me: { ...hoSo(), xuDaTieu: undefined } }) : new Response('', { status: 404 }))));
    tk.tieuXu(50, 'bo_cho');
    await tk.guiXuCho();
    await tk.lamMoi();
    expect(store.xuCho()).toHaveLength(1);
    expect(store.totalScore()).toBe(4_950);
  });

  it('máy khác của tài khoản: thấy tiêu → hạ đúng phần đó; đồng bộ từ máy đó không hoàn lên server', async () => {
    // máy B đăng nhập trước, đồng bộ (10.000)
    await dangNhapVoi(10_000);
    const mayB = chup();
    // máy A tiêu 500
    nap({});
    const a = await dangNhapVoi(10_000);
    a.tk.tieuXu(500, 'bo_cho');
    await a.tk.guiXuCho();
    expect(sv.total).toBe(9_500);
    // máy B mở lại: còn 10.000 trên máy (cũ) → đồng bộ không được hoàn, và máy B tụt về 9.500
    nap(mayB);
    const b = await napMay();
    b.tk.me.value = { ...hoSo(), xuDaTieu: 0 };
    await b.tk.dongBo();
    expect(sv.total).toBe(9_500);
    expect(b.store.totalScore()).toBe(9_500);
  });

  it('khách chưa đăng nhập: chỉ trừ trên máy, không gọi mạng', async () => {
    localStorage.setItem('mm.v2', JSON.stringify({ totalScore: 300 }));
    const { tk, store } = await napMay();
    const f = vi.fn();
    vi.stubGlobal('fetch', f);
    expect(tk.tieuXu(20, 'bo_cho')).toBe(true);
    expect(store.totalScore()).toBe(280);
    expect(store.xuCho()).toEqual([]);
    expect(f).not.toHaveBeenCalled();
    expect(tk.tieuXu(281, 'bo_cho')).toBe(false);    // thiếu xu: không đổi gì
    expect(store.totalScore()).toBe(280);
  });

  it('sổ tiêu cũ chỉ trên máy (1.11.26–27) chuyển thành MỘT lần tiêu gửi server', async () => {
    localStorage.setItem('mm.v2', JSON.stringify({ totalScore: 9_800, xuDaTieu: 200 }));
    localStorage.setItem('mm.auth', 'tk-7');
    const { tk, store } = await napMay();
    tk.me.value = hoSo();
    await tk.dongBo();                                // server cũ chưa biết lần tiêu: 10.000
    expect(store.totalScore()).toBe(9_800);         // không hoàn
    await tk.guiXuCho();
    expect(sv.total).toBe(9_800);
    await tk.dongBo(); await tk.guiXuCho();
    expect(sv.total).toBe(9_800);                   // chỉ một lần
  });
});

describe('server: hàm thuần tiêu xu', () => {
  it('ungVienDongBo: app cũ (không gửi daThay) chỉ làm ứng viên thấp đi; app mới trừ phần máy khác tiêu', () => {
    expect(ungVienDongBo(10_000, 0, 0)).toBe(10_000);
    expect(ungVienDongBo(10_000, 0, 500)).toBe(9_500);     // app cũ giữ số trước khi tiêu → không hoàn
    expect(ungVienDongBo(9_500, 500, 500)).toBe(9_500);    // máy đã thấy hết
    expect(ungVienDongBo(9_500, 900, 500)).toBe(9_500);    // daThay lố → kẹp
    expect(ungVienDongBo(100, 0, 500)).toBe(0);
  });
  it('locTieu: mã, xu, nơi hợp lệ', () => {
    expect(locTieu({ ma: 'tabc12345', xu: 113, noi: 'bo_cho' })).toEqual({ ma: 'tabc12345', xu: 113, noi: 'bo_cho' });
    expect(locTieu({ ma: 'ngan', xu: 113, noi: 'bo_cho' })).toBeNull();
    expect(locTieu({ ma: 'tabc12345', xu: 0, noi: 'bo_cho' })).toBeNull();
    expect(locTieu({ ma: 'tabc12345', xu: 1.5, noi: 'bo_cho' })).toBeNull();
    expect(locTieu({ ma: 'tabc12345', xu: 10, noi: 'khac' })).toBeNull();
  });
});
