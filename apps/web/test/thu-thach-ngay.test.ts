import { describe, expect, it } from 'vitest';
import {
  BANG_CUA, CHO_MS, KHOA, batDau, cacCua, cauHinhCua, dinhDangCho, doc, donLuotDo, ghiKetQua, luu, moi,
  nhanDuoc, ngayDiaPhuong, seedCua, thuongCuoi, tinhTrang, tongXu, daNhanThuong
} from '@/lib/thu-thach-ngay';
import { DO_KHO } from '@/lib/thu-thach-do-kho';

/** THỬ THÁCH HÀNG NGÀY — lượt, chờ 30 phút, thưởng ×3, bàn theo ngày. */
describe('lib/thu-thach-ngay.ts', () => {
  const T0 = new Date(2026, 11, 1, 9, 0).getTime();
  const PHUT = 60_000;

  it('cửa x: bàn tăng dần, xáo x lần; 3 cửa thì bỏ cửa cuối', () => {
    expect(BANG_CUA.map((c) => c.the)).toEqual([6, 12, 16, 20]);
    for (const c of BANG_CUA) expect(c.cols * c.rows).toBe(c.the);
    expect(cacCua(3)).toHaveLength(3);
    expect(cacCua(4)).toHaveLength(4);
  });

  it('cấu hình ván dùng engine thường: Cổ điển, giờ của cửa, luật của ngày, seed theo ngày', () => {
    const cfg = cauHinhCua(1, '2026-12-01', ['a', 'b', 'c', 'd', 'e']);   // Thứ Ba = ngày Bom
    expect(cfg).toMatchObject({ mode: 'classic', cols: 3, rows: 4, pairs: 6, shuffleCount: 0, powers: ['bomb'] });
    // tim + giờ lấy từ bảng đo (thu-thach-do-kho.ts) — 01.12.2026 cửa 2 cũng đếm tim
    expect(cfg.lives).toBe(DO_KHO.bom![2]![0]![0]);
    expect(cfg.timeLimit).toBe(DO_KHO.bom![2]![0]![1]);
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

/* 01.12.2026 — chủ dự án duyệt mockup luật của ngày (artifact VpBA7GrSyguKMH1WHuqn1c). */
describe('luật của ngày', () => {
  const NGAY_TUAN = ['2026-11-30', '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06'];   // T2 → CN
  const SYM = Array.from({ length: 12 }, (_, i) => String(i));

  it('luật cố định theo thứ, ngày tính theo giờ VN (CI chạy UTC)', async () => {
    const m = await import('@/lib/thu-thach-ngay');
    expect(NGAY_TUAN.map(m.luatNgay)).toEqual(['xemTruoc', 'bom', 'trao', 'thep', 'mayMan', 'xao', 'trum']);
    // 23:30 UTC thứ Hai 30.11 = 6:30 sáng thứ Ba 01.12 giờ VN → ngày Bom
    expect(m.luatNgay(m.ngayDiaPhuong(new Date(Date.UTC(2026, 10, 30, 23, 30))))).toBe('bom');
    expect(m.luatNgay(m.ngayDiaPhuong(new Date(Date.UTC(2026, 10, 30, 16, 59))))).toBe('xemTruoc');
    expect(m.homQua('2026-12-01')).toBe('2026-11-30');
    expect(m.ngayMai('2026-12-31')).toBe('2027-01-01');
  });

  it('Chủ Nhật ghép hai luật, đổi cặp theo tuần, tất định', async () => {
    const m = await import('@/lib/thu-thach-ngay');
    const cn = ['2026-12-06', '2026-12-13', '2026-12-20'].map((n) => m.cacLuatNgay(n));
    for (const c of cn) expect(c).toHaveLength(2);
    expect(cn[0]).not.toEqual(cn[1]);
    expect(cn[1]).not.toEqual(cn[2]);
    expect(m.cacLuatNgay('2026-12-06')).toEqual(m.cacLuatNgay('2026-12-06'));
    expect(m.cacLuatNgay('2026-12-01')).toEqual(['bom']);
  });

  it('vai cửa: cửa 1 trơn · cửa 2 luật · cửa 3 tim · cửa 4 luật + tim', async () => {
    const m = await import('@/lib/thu-thach-ngay');
    const c = [0, 1, 2, 3].map((i) => m.cauHinhCua(i, '2026-12-01', SYM, 2));   // ngày Bom, bậc Vàng
    expect(c[0]).toMatchObject({ lives: null, peekMs: 0, shuffleCount: 0 });
    expect(c[0]!.powers).toBeUndefined();
    expect(c[1]).toMatchObject({ powers: ['bomb'] });
    expect(c[2]!.powers).toBeUndefined();
    expect(c[3]).toMatchObject({ powers: ['bomb'] });
    // cửa 2–4 đều đếm tim; tim + giờ theo bảng đo; cửa 1 theo BANG_BAC
    for (const i of [1, 2, 3]) expect(c[i]).toMatchObject({ lives: DO_KHO.bom![2]![i - 1]![0], timeLimit: DO_KHO.bom![2]![i - 1]![1] });
    expect(c[0]!.timeLimit).toBe(m.BANG_BAC[2]![0]!.giay);
    expect(c.map((x, i) => x.timeLimit === m.gioCua(i, '2026-12-01', 2))).toEqual([true, true, true, true]);
  });

  it('bậc chỉ đổi tim và giây xem trước', async () => {
    const m = await import('@/lib/thu-thach-ngay');
    expect([0, 1, 2, 3, 4].map((b) => m.timCua(2, '2026-12-01', b))).toEqual(DO_KHO.bom!.map((h) => h[1]![0]));
    expect([0, 1, 2, 3, 4].map((b) => m.cauHinhCua(1, '2026-11-30', SYM, b).peekMs)).toEqual([3000, 3000, 2500, 2000, 1500]);
    expect(m.cauHinhCua(2, '2026-11-30', SYM, 0).peekMs).toBe(0);   // cửa 3 chỉ đếm tim
  });

  it('Trí nhớ thép: cửa 1 không đếm, cửa 2–4 đếm tim theo bảng đo', async () => {
    const m = await import('@/lib/thu-thach-ngay');
    expect([0, 1, 2, 3].map((i) => m.timCua(i, '2026-12-03', 2))).toEqual([null, ...DO_KHO.thep![2]!.map((o) => o[0])]);
  });

  it('bảng đo phủ đủ 6 luật + 8 cặp Chủ Nhật × 5 bậc × cửa 2–4, số hợp lệ', async () => {
    const m = await import('@/lib/thu-thach-ngay');
    const khoa = new Set<string>();
    for (let d = 0; d < 7 * 8; d++) khoa.add(m.khoaDoKho(new Date(Date.UTC(2026, 10, 30 + d)).toISOString().slice(0, 10)));
    expect(khoa.size).toBe(14);
    for (const k of khoa) {
      const b = DO_KHO[k];
      expect(b, k).toBeDefined();
      expect(b).toHaveLength(5);
      for (const h of b!) { expect(h).toHaveLength(3); for (const [l, g] of h) { expect(l).toBeGreaterThanOrEqual(1); expect(l).toBeLessThanOrEqual(6); expect(g).toBeGreaterThanOrEqual(5); } }
    }
  });

  it('Xáo nhẹ: cửa 2–4 xáo 1–2 lần; May mắn: ×2 + mắt thần; Tráo đổi: chỉ thẻ tráo', async () => {
    const m = await import('@/lib/thu-thach-ngay');
    expect([0, 1, 2, 3].map((i) => m.cauHinhCua(i, '2026-12-05', SYM).shuffleCount)).toEqual([0, 1, 1, 2]);
    expect(m.cauHinhCua(1, '2026-12-04', SYM).powers).toEqual(['x2', 'eye']);
    expect(m.cauHinhCua(3, '2026-12-02', SYM).powers).toEqual(['swap']);
  });

  it('chuỗi ngày: giữ, không cộng hai lần trong ngày, đứt, mốc thưởng 3 · 7 · 30', async () => {
    const m = await import('@/lib/thu-thach-ngay');
    let c = { so: 0, ngayCuoi: null as string | null };
    let r = m.ghiChuoi(c, '2026-12-01'); c = r.chuoi;
    expect(c).toEqual({ so: 1, ngayCuoi: '2026-12-01' });
    expect(r.moc).toBeNull();
    r = m.ghiChuoi(c, '2026-12-01');   // reset debug rồi qua cửa 1 lần nữa
    expect(r.chuoi).toBe(c);
    expect(r.moc).toBeNull();
    c = m.ghiChuoi(c, '2026-12-02').chuoi;
    r = m.ghiChuoi(c, '2026-12-03'); c = r.chuoi;
    expect(c.so).toBe(3);
    expect(r.moc).toBe(3);
    expect(m.MOC_CHUOI[3]).toBeGreaterThan(0);
    expect(m.chuoiHienTai(c, '2026-12-04')).toBe(3);   // hôm nay chưa chơi, lửa còn
    expect(m.chuoiHienTai(c, '2026-12-05')).toBe(0);   // bỏ một ngày → đứt
    expect(m.ghiChuoi(c, '2026-12-05').chuoi.so).toBe(1);
    let d = { so: 6, ngayCuoi: '2026-12-06' as string | null };
    expect(m.ghiChuoi(d, '2026-12-07').moc).toBe(7);
    d = { so: 29, ngayCuoi: '2026-12-06' };
    expect(m.ghiChuoi(d, '2026-12-07').moc).toBe(30);
    expect(m.ghiChuoi({ so: 8, ngayCuoi: '2026-12-06' }, '2026-12-07').moc).toBeNull();
    m.luuChuoi(c);
    expect(m.docChuoi()).toEqual(c);
  });

  it('ô kết quả + chữ khoe kiểu Wordle (không lộ vị trí thẻ)', async () => {
    const m = await import('@/lib/thu-thach-ngay');
    let s = m.moi('2026-12-01', 2);
    s = m.ghiKetQua(s, true, 10, 0, 4, 0);
    s = m.ghiKetQua(s, false, 0, 1, 4, 2);
    s = m.ghiKetQua(s, true, 10, 2, 4, 1);
    expect(s.quen).toBe(3);
    expect(m.oKetQua(s)).toEqual(['q1', 'q2', '', '']);
    for (let i = 0; i < 4; i++) s = m.ghiKetQua(s, false, 0, 3 + i);
    expect(m.oKetQua(s)).toEqual(['q1', 'q2', 'tr', '']);
    const chu = m.chuChiaSe({ dau: 'Lật Thẻ · Thử thách #1 💣 Ngày Bom', bac: 'Bậc Vàng', o: ['q1', 'q2', 'q3', 'q1'], quen: 'quên 3 lần', chuoi: '🔥 8 ngày liền', link: 'https://x' });
    expect(chu).toBe('Lật Thẻ · Thử thách #1 💣 Ngày Bom\nBậc Vàng\n🟩🟨🟧🟩  quên 3 lần\n🔥 8 ngày liền\nhttps://x');
    expect(m.chuChiaSe({ dau: 'a', bac: 'b', o: ['q4', 'tr', ''], quen: 'q' })).toBe('a\nb\n🟧🟥⬜  q');
    expect(m.soThuThach('2026-12-01')).toBe(1);
    expect(m.soThuThach('2026-12-31')).toBe(31);
  });
});
