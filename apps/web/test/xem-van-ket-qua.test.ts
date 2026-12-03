import { afterEach, describe, expect, it, vi } from 'vitest';

/* Kết quả cho người xem + giữ người xem khi người chơi "Chơi lại" (03.12.2026, lib/xem-van.ts). */
async function nap() {
  vi.resetModules();
  const xv = await import('@/lib/xem-van');
  const da: Record<string, unknown>[] = [];
  xv.datCuaGuiXv((m) => da.push(m as Record<string, unknown>));
  xv.noiLaiXv(true);
  return { xv, da };
}
afterEach(() => { vi.useRealTimers(); });

describe('xem ván: chờ tắt + kết quả', () => {
  it('Chơi lại trong 2,5 giây: KHÔNG báo tắt, người xem ở lại', async () => {
    vi.useFakeTimers();
    const { xv, da } = await nap();
    xv.phatVan(() => ({ k: 'cap', a: 1 }));
    expect(da.filter((m) => m.t === 'vs' && m.bat === true)).toHaveLength(1);
    xv.phatVan(null);
    vi.advanceTimersByTime(1000);
    xv.phatVan(() => ({ k: 'cap', a: 2 }));
    vi.advanceTimersByTime(5000);
    expect(da.some((m) => m.t === 'vs' && m.bat === false), 'không báo tắt').toBe(false);
    expect(da.filter((m) => m.t === 'vs' && m.bat === true), 'không khai lại').toHaveLength(1);
  });
  it('rời bàn thật: báo tắt sau CHO_TAT_MS', async () => {
    vi.useFakeTimers();
    const { xv, da } = await nap();
    xv.phatVan(() => ({ k: 'cap' }));
    xv.phatVan(null);
    vi.advanceTimersByTime(xv.CHO_TAT_MS - 10);
    expect(da.some((m) => m.t === 'vs' && m.bat === false)).toBe(false);
    vi.advanceTimersByTime(20);
    expect(da.some((m) => m.t === 'vs' && m.bat === false)).toBe(true);
  });
  it('gói bàn gửi kèm `kq` khi bảng kết quả mở; người xem đọc ra ketQuaXem', async () => {
    vi.useFakeTimers();
    const { xv, da } = await nap();
    xv.phatVan(() => ({ k: 'cap', ban: 1 }));
    xv.nhanTinXv({ t: 'vsSo', n: 1, ds: [] });
    const kq = { s: { score: 870 }, rec: true, sao: false, mp: false, dh: [] } as unknown as Parameters<typeof xv.datKetQuaPhat>[0];
    xv.datKetQuaPhat(kq);
    vi.advanceTimersByTime(xv.NHIP_BAN_MS + 10);
    const ban = da.filter((m) => m.t === 'vsBan').at(-1) as { v: { kq?: unknown } } | undefined;
    expect(ban?.v.kq).toEqual(kq);
    // phía người xem
    xv.xemVanCua('x');
    xv.nhanTinXv({ t: 'vsVao', sid: 'x', ten: 'Mia', mat: '🐼', hd: null, tt: true, n: 1 });
    xv.nhanTinXv({ t: 'vsBan', v: ban!.v });
    expect(xv.ketQuaXem.value?.s.score).toBe(870);
  });
});
