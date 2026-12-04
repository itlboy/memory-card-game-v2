import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/** ĐO SAU KHI BẤM ĐI ĐÁNH GIÁ (04.12.2026): số giây ở store khi quay lại; không ẩn app trong 4 giây = link không mở được store. */
const goi: [string, Record<string, unknown>][] = [];
vi.mock('@/lib/phan-tich', () => ({ suKien: (t: string, p: Record<string, unknown>) => { goi.push([t, p]); } }));
const { doSauKhiBamDanhGia } = await import('@/lib/xin-danh-gia');

let an = false;
const datAn = (v: boolean): void => { an = v; document.dispatchEvent(new Event('visibilitychange')); };
beforeEach(() => {
  goi.length = 0; an = false; vi.useFakeTimers();
  Object.defineProperty(document, 'hidden', { configurable: true, get: () => an });
});
afterEach(() => { vi.useRealTimers(); });

describe('đo sau khi bấm đánh giá', () => {
  it('rời app sang store 14 giây rồi quay lại → danh_gia_ve giay_o_store=14, một lần', () => {
    doSauKhiBamDanhGia('hop');
    vi.advanceTimersByTime(800); datAn(true);
    vi.advanceTimersByTime(14_000); datAn(false);
    vi.advanceTimersByTime(60_000); datAn(true); datAn(false);
    expect(goi).toEqual([['danh_gia_ve', { noi_bam: 'hop', giay_o_store: 14 }]]);
  });
  it('bấm mà app không ẩn trong 4 giây → danh_gia_khong_mo', () => {
    doSauKhiBamDanhGia('menu');
    vi.advanceTimersByTime(4100); datAn(true); datAn(false);
    expect(goi).toEqual([['danh_gia_khong_mo', { noi_bam: 'menu' }]]);
  });
  it('hộp thử ở Debug: không đo', () => {
    doSauKhiBamDanhGia('hop', true);
    vi.advanceTimersByTime(5000);
    expect(goi).toEqual([]);
  });
});
