import { describe, expect, it } from 'vitest';
import {
  BANG_CUA, CHO_MS, KHOA, batDau, cacCua, cauHinhCua, dinhDangCho, doc, donLuotDo, ghiKetQua, luu, moi,
  nhanDuoc, ngayDiaPhuong, seedCua, thuongCuoi, tinhTrang, tongXu, daNhanThuong
} from '@/lib/thu-thach-ngay';

/** THỬ THÁCH HÀNG NGÀY — lượt, chờ 30 phút, thưởng ×3, bàn theo ngày. */
describe('lib/thu-thach-ngay.ts', () => {
  const T0 = new Date(2026, 11, 1, 9, 0).getTime();
  const PHUT = 60_000;

  it('cửa x: bàn tăng dần, xáo x lần; 3 cửa thì bỏ cửa cuối', () => {
    expect(BANG_CUA.map((c) => [c.the, c.giay, c.xao])).toEqual([[6, 18, 1], [12, 40, 2], [16, 56, 2], [20, 78, 3]]);
    for (const c of BANG_CUA) expect(c.cols * c.rows).toBe(c.the);
    expect(cacCua(3)).toHaveLength(3);
    expect(cacCua(4)).toHaveLength(4);
  });

  it('cấu hình ván dùng engine thường: Cổ điển, giờ + số lần xáo của cửa, seed theo ngày', () => {
    const cfg = cauHinhCua(1, '2026-12-01', ['a', 'b', 'c', 'd', 'e']);
    expect(cfg).toMatchObject({ mode: 'classic', cols: 3, rows: 4, pairs: 6, timeLimit: 40, shuffleCount: 2 });
    expect(cfg.seed).toBe(seedCua('2026-12-01', 1));
    expect(seedCua('2026-12-01', 1)).toBe(seedCua('2026-12-01', 1));
    expect(seedCua('2026-12-01', 1)).not.toBe(seedCua('2026-12-02', 1));
    expect(seedCua('2026-12-01', 1)).not.toBe(seedCua('2026-12-01', 2));
  });

  it('lượt 1 và 2 chơi liền; lượt 3 chờ 30 phút sau lượt 2; lượt 4 chờ 30 phút sau lượt 3', () => {
    let s = moi('2026-12-01');
    expect(tinhTrang(s, T0)).toEqual({ loai: 'choi', cua: 0, luot: 1 });
    s = ghiKetQua(s, false, 0, T0);
    expect(tinhTrang(s, T0 + 1)).toEqual({ loai: 'choi', cua: 0, luot: 2 });
    s = ghiKetQua(s, false, 0, T0 + PHUT);
    expect(tinhTrang(s, T0 + PHUT + 29 * PHUT)).toEqual({ loai: 'cho', cua: 0, luot: 3, moLuc: T0 + PHUT + CHO_MS });
    expect(tinhTrang(s, T0 + PHUT + CHO_MS)).toEqual({ loai: 'choi', cua: 0, luot: 3 });
    // đang chờ thì không bắt đầu được
    expect(batDau(s, T0 + 2 * PHUT).dang).toBeFalsy();
    const t3 = T0 + PHUT + CHO_MS + 5 * PHUT;
    s = ghiKetQua(s, false, 0, t3);
    expect(tinhTrang(s, t3 + 10 * PHUT).loai).toBe('cho');
    expect(tinhTrang(s, t3 + CHO_MS)).toEqual({ loai: 'choi', cua: 0, luot: 4 });
  });

  it('trượt cả 4 lượt ở một cửa → hết thử thách, 0 xu (kể cả xu cửa trước)', () => {
    let s = moi('2026-12-01');
    s = ghiKetQua(s, true, 50, T0);
    for (let i = 0; i < 4; i++) s = ghiKetQua(s, false, 0, T0 + i * CHO_MS);
    expect(s.het).toBe(true);
    expect(tinhTrang(s, T0 + 9 * CHO_MS)).toEqual({ loai: 'het', cua: 1 });
    expect(thuongCuoi(s)).toBe(0);
    expect(nhanDuoc(s)).toBe(false);
  });

  it('qua cửa → cửa sau với 4 lượt mới; qua hết → tổng ×3, nhận một lần', () => {
    let s = moi('2026-12-01');
    s = ghiKetQua(s, false, 0, T0);
    s = ghiKetQua(s, true, 40, T0 + PHUT);
    expect(tinhTrang(s, T0 + PHUT)).toEqual({ loai: 'choi', cua: 1, luot: 1 });
    s = ghiKetQua(s, true, 30, T0);
    s = ghiKetQua(s, true, 50, T0);
    expect(thuongCuoi(s)).toBe(0);           // còn cửa 4
    s = ghiKetQua(s, true, 40, T0);
    expect(tinhTrang(s, T0)).toEqual({ loai: 'xong' });
    expect(s.luotQua).toEqual([2, 1, 1, 1]);
    expect(tongXu(s)).toBe(160);
    expect(thuongCuoi(s)).toBe(480);
    expect(nhanDuoc(s)).toBe(true);
    s = daNhanThuong(s);
    expect(nhanDuoc(s)).toBe(false);
    // ghi thêm sau khi xong: không đổi gì
    expect(ghiKetQua(s, true, 99, T0).xu).toEqual(s.xu);
  });

  it('3 cửa: qua 3 cửa là xong', () => {
    let s = moi('2026-12-01');
    for (let i = 0; i < 3; i++) s = ghiKetQua(s, true, 10, T0, 3);
    expect(tinhTrang(s, T0, 3)).toEqual({ loai: 'xong' });
    expect(thuongCuoi(s, 3)).toBe(90);
  });

  it('lượt dở (tắt app giữa ván) tính là trượt, mốc = lúc bắt đầu', () => {
    let s = batDau(moi('2026-12-01'), T0);
    expect(s.dang).toEqual({ cua: 0, luc: T0 });
    s = donLuotDo(s);
    expect(s.dang).toBeNull();
    expect(s.thua).toEqual([T0]);
    expect(donLuotDo(s)).toBe(s);
  });

  it('lưu theo ngày: hôm sau đọc ra thử thách mới', () => {
    const hom = new Date(Date.UTC(2026, 11, 1, 16, 50));   // 23:50 giờ VN — ngày tính theo giờ VN, CI chạy UTC
    let s = ghiKetQua(moi(ngayDiaPhuong(hom)), true, 40, hom.getTime());
    luu(s);
    expect(doc(hom).xu).toEqual([40]);
    expect(doc(new Date(Date.UTC(2026, 11, 1, 17, 1)))).toEqual(moi('2026-12-02', 0));   // 00:01 giờ VN
    localStorage.setItem(KHOA, '{hỏng');
    expect(doc(hom)).toEqual(moi('2026-12-01', 0));
    s = moi('x');
  });

  it('định dạng đếm ngược', () => {
    expect(dinhDangCho(29 * 60_000 + 41_000)).toBe('29:41');
    expect(dinhDangCho(3_723_000)).toBe('1:02:03');
    expect(dinhDangCho(-5)).toBe('0:00');
  });
});

describe('ngày theo giờ VN (giờ máy chủ)', () => {
  it('23:30 UTC 30.11 đã là 01.12 ở VN; còn 30 phút... tới 0h VN', async () => {
    const { ngayVN, conToi0hVN } = await import('@/lib/gio-may-chu');
    const ms = Date.UTC(2026, 10, 30, 16, 30); // 23:30 giờ VN 30.11
    expect(ngayVN(ms)).toBe('2026-11-30');
    expect(conToi0hVN(ms)).toBe(30 * 60_000);
    expect(ngayVN(ms + 31 * 60_000)).toBe('2026-12-01');
  });
});

describe('đề theo bậc trí nhớ', () => {
  it('5 bậc × 4 cửa, bàn kín, hệ số thưởng tăng theo bậc', async () => {
    const m = await import('@/lib/thu-thach-ngay');
    expect(m.BANG_BAC).toHaveLength(5);
    for (const b of m.BANG_BAC) { expect(b).toHaveLength(4); for (const c of b) expect(c.cols * c.rows).toBe(c.the); }
    expect(m.thuongCuoi({ ...m.moi('2026-12-01', 4), cua: 4, xu: [10, 10, 10, 10] })).toBe(160);
    expect(m.thuongCuoi({ ...m.moi('2026-12-01', 0), cua: 4, xu: [10, 10, 10, 10] })).toBe(80);
  });
  it('cùng ngày khác bậc → khác bàn; ngày mới chốt bậc từ layBac', async () => {
    const m = await import('@/lib/thu-thach-ngay');
    expect(m.seedCua('2026-12-01', 0, 1)).not.toBe(m.seedCua('2026-12-01', 0, 3));
    localStorage.removeItem(m.KHOA); m.datLayBac(() => 4);
    expect(m.doc(new Date(Date.UTC(2026, 11, 5, 3))).bac).toBe(4);
    m.datLayBac(() => 1);   // lên/xuống bậc giữa ngày không đổi đề
    expect(m.doc(new Date(Date.UTC(2026, 11, 5, 5))).bac).toBe(4);
  });
});
