import { beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

/** NHIỆM VỤ ONLINE 3 VÁN (02.12.2026, mockup duyệt EsdTH59uAmwMYHubQAMW4i). */
vi.mock('@/lib/taikhoan', () => ({ ghiThuong: vi.fn() }));
vi.mock('@/lib/phan-tich', () => ({ suKien: vi.fn() }));

beforeEach(() => { localStorage.clear(); vi.resetModules(); });

describe('nhiệm vụ chơi 3 ván online', () => {
  it('chỉ ván CÓ NGƯỜI THẬT KHÁC mới tính; đủ 3 thì dừng đếm; nhận một lần', async () => {
    const m = await import('@/lib/nhiem-vu-online');
    const { store } = await import('@/lib/storage');
    const { ghiThuong } = await import('@/lib/taikhoan');
    expect(m.ghiVanNv(false)).toBe(0);           // chỉ mình + máy: không tính
    expect(m.nhanNv()).toBe(0);                  // chưa đủ
    expect(m.ghiVanNv(true)).toBe(1);
    expect(m.ghiVanNv(true)).toBe(2);
    expect(m.nhanDuocNv.value).toBe(false);
    expect(m.ghiVanNv(true)).toBe(3);
    expect(m.ghiVanNv(true)).toBe(3);            // không vượt 3
    expect(m.nhanDuocNv.value).toBe(true);
    const truoc = store.totalScore();
    const xu = m.nhanNv();
    expect(xu).toBe(m.thuongNv(truoc));
    expect(store.totalScore()).toBe(truoc + xu);
    expect(ghiThuong).toHaveBeenCalledWith(xu, Math.min(xu, m.THUONG_TUAN_NV));
    expect(m.nhanNv()).toBe(0);                  // nhận một lần
    expect(m.nhanDuocNv.value).toBe(false);
  });

  it('thưởng = mức cao nhất của Thử thách, trần 10.000', async () => {
    const m = await import('@/lib/nhiem-vu-online');
    expect(m.thuongNv(0)).toBe(4000);            // gốc tối thiểu 2.000 × 2
    expect(m.thuongNv(5_000_000)).toBe(10_000);  // trần
  });

  it('sang ngày mới thì đếm lại từ 0', async () => {
    localStorage.setItem('mm.nvOnline', JSON.stringify({ ngay: '2000-01-01', van: 3, daNhan: true }));
    const m = await import('@/lib/nhiem-vu-online');
    expect(m.nvOnline.value.van).toBe(0);
    expect(m.nvOnline.value.daNhan).toBe(false);
  });

  it('hai màn online gọi ghiVanNv: chỉ người chơi (không phải người xem), đếm người thật khác (máy không tính)', () => {
    const game = readFileSync(resolve(process.cwd(), 'src/components/OnlineGame.vue'), 'utf8');
    const tim = readFileSync(resolve(process.cwd(), 'src/components/OnlineTimThe.vue'), 'utf8');
    expect(game).toMatch(/if \(!o\.spectator\.value\) ghiVanNv\(!!o\.room\.value\?\.players\.some\(\(p\) => p\.id !== o\.myId\.value && !p\.may\)\)/);
    expect(tim).toMatch(/if \(!xem\.value\) ghiVanNv\(moi\.nguoi\.some\(\(n\) => n\.id !== toiId\.value && !n\.may\)\)/);
  });
});
