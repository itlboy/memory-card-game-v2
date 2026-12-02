import { beforeEach, describe, expect, it, vi } from 'vitest';

/** HỘP QUÀ (lib/qua.ts, 02.12.2026): nhận quà cộng xu MỘT lần duy nhất theo mã quà, kể cả máy chủ trả lại quà đó. */
describe('lib/qua.ts', () => {
  beforeEach(() => { localStorage.clear(); vi.resetModules(); });

  it('nhận quà: cộng đúng số xu, popup đóng, lần nhận thứ hai không cộng nữa', async () => {
    localStorage.setItem('mm.quaCho', JSON.stringify([{ id: 7, xu: 10000, loi: 'cảm ơn' }]));
    const { quaCho, nhanQua } = await import('@/lib/qua');
    const { store } = await import('@/lib/storage');
    const truoc = store.totalScore();
    expect(quaCho.value).toHaveLength(1);
    expect(nhanQua(7)).toBe(10000);
    expect(store.totalScore()).toBe(truoc + 10000);
    expect(quaCho.value).toHaveLength(0);
    quaCho.value = [{ id: 7, xu: 10000, loi: 'cảm ơn' }];   // máy chủ lỡ trả lại cùng quà
    expect(nhanQua(7)).toBe(0);
    expect(store.totalScore()).toBe(truoc + 10000);
  });

  it('kiemQua: chưa có danh tính thì không hỏi; quà đã nhận bị lọc', async () => {
    const f = vi.fn(async () => new Response(JSON.stringify({ qua: [{ id: 1, xu: 5, loi: 'a' }, { id: 2, xu: 9, loi: 'b' }] })));
    vi.stubGlobal('fetch', f);
    localStorage.setItem('mm.quaDaNhan', JSON.stringify([1]));
    const tk = await import('@/lib/taikhoan');
    vi.spyOn(tk, 'danhTinhSanh').mockReturnValue({});
    const { kiemQua, quaCho } = await import('@/lib/qua');
    await kiemQua();
    expect(f).not.toHaveBeenCalled();
    vi.spyOn(tk, 'danhTinhSanh').mockReturnValue({ khach: 'x'.repeat(24) });
    await kiemQua();
    expect(quaCho.value.map((q) => q.id)).toEqual([2]);
    vi.unstubAllGlobals();
  });
});
