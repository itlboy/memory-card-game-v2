import { describe, expect, it } from 'vitest';
import {
  BANG_CUA, CHO_MS, KHOA, batDau, cacCua, cauHinhCua, dinhDangCho, doc, donLuotDo, ghiKetQua, luu, moi,
  nhanDuoc, ngayDiaPhuong, seedCua, thuongCuoi, thuongTuan, tinhTrang, tongXu, daNhanThuong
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
    const cfg = cauHinhCua(1, '2026-12-01', ['a', 'b', 'c', 'd', 'e']);   // Thứ Ba = ngày Bom, bậc Vàng, lượt 1
    expect(cfg).toMatchObject({ mode: 'classic', cols: 3, rows: 4, pairs: 6, powers: ['bomb'] });
    // [tim, giờ, xáo] lấy từ bảng thang lượt (thu-thach-do-kho.ts)
    const [tim, gio, xao] = DO_KHO.bom![2]![1]![0]!;
    expect(cfg.lives).toBe(tim || null);
    expect(cfg.timeLimit).toBe(gio);
    expect(cfg.shuffleCount).toBe(xao);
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

  it('qua cửa → cửa sau với 4 lượt mới; qua hết → 2% số xu × hệ số lượt, nhận một lần', () => {
    let s = moi('2026-12-01');
    s = ghiKetQua(s, false, 0, T0);
    s = ghiKetQua(s, true, 40, T0 + PHUT);
    expect(tinhTrang(s, T0 + PHUT)).toEqual({ loai: 'choi', cua: 1, luot: 1 });
    s = ghiKetQua(s, true, 30, T0);
    s = ghiKetQua(s, true, 50, T0);
    expect(thuongCuoi(s, 4, 0)).toBe(0);     // còn cửa 4
    s = ghiKetQua(s, true, 40, T0);
    expect(tinhTrang(s, T0)).toEqual({ loai: 'xong' });
    expect(s.luotQua).toEqual([2, 1, 1, 1]);
    // thưởng theo lượt qua: 40 × 1,5 (lượt 2) + (30 + 50 + 40) × 2 (lượt 1)
    expect(s.xu).toEqual([60, 60, 100, 80]);
    // 02.12.2026: gốc = 2% số xu (kẹp 2.000–5.000); mỗi cửa ¼ gốc × hệ số lượt → 1,5 + 2 + 2 + 2 = 7,5; TỔNG trần 10.000
    expect(tongXu(s, 500_000)).toBe(9375);         // gốc 5.000 (trần) × 7,5 / 4
    expect(thuongCuoi(s, 4, 500_000)).toBe(9375);
    expect(thuongCuoi(s, 4, 0)).toBe(3750);         // gốc tối thiểu 2.000
    expect(thuongTuan(s)).toBe(3750);               // bảng tuần: phần cố định 2.000 × hệ số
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
    expect(thuongCuoi(s, 3, 0)).toBe(4000);   // 3 cửa × ⅓ gốc 2.000 × 2 (qua lượt 1)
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
    expect(doc(hom).xu).toEqual([80]);   // qua lượt 1 → ×2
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
  it('5 bậc × 4 cửa, bàn kín; thưởng KHÔNG còn theo bậc (02.12.2026) — gốc kẹp 2.000–5.000, tổng ≤ 10.000', async () => {
    const m = await import('@/lib/thu-thach-ngay');
    expect(m.BANG_BAC).toHaveLength(5);
    for (const b of m.BANG_BAC) { expect(b).toHaveLength(4); for (const c of b) expect(c.cols * c.rows).toBe(c.the); }
    expect(m.thuongCuoi({ ...m.moi('2026-12-01', 4), cua: 4, xu: [10, 10, 10, 10] }, 4, 0)).toBe(2000);   // bản lưu cũ thiếu luotQua → ×1
    expect(m.thuongCuoi({ ...m.moi('2026-12-01', 0), cua: 4, xu: [10, 10, 10, 10] }, 4, 0)).toBe(2000);
    expect(m.gocThuong(0)).toBe(2000);
    expect(m.gocThuong(200_000)).toBe(4000);
    expect(m.gocThuong(5_000_000)).toBe(5000);
    // qua cả 4 cửa ở lượt 1 với rất nhiều xu: đúng trần 10.000; dự kiến đầu ngày cũng 10.000
    const het = { ...m.moi('2026-12-02'), cua: 4, luotQua: [1, 1, 1, 1], xu: [1, 1, 1, 1] };
    expect(m.thuongCuoi(het, 4, 5_000_000)).toBe(m.TRAN_TONG);
    expect(m.duKienXu(m.moi('2026-12-02'), 5_000_000)).toBe(10_000);
    // đang ở cửa 2 sau 1 lần trượt (lượt 2 = ×1,5), cửa 1 qua lượt 1: (2 + 1,5 + 2 + 2) / 4 × 5.000
    expect(m.duKienXu({ ...m.moi('2026-12-02'), cua: 1, luotQua: [1], xu: [1], thua: [1] }, 5_000_000)).toBe(9375);
    expect(m.duKienXu({ ...m.moi('2026-12-02'), het: true }, 5_000_000)).toBe(0);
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
    expect(c[0]).toMatchObject({ peekMs: 0, shuffleCount: 0 });
    expect(c[0]!.powers).toBeUndefined();
    expect(c[1]).toMatchObject({ powers: ['bomb'] });
    expect(c[2]!.powers).toBeUndefined();
    expect(c[3]).toMatchObject({ powers: ['bomb'] });
  });

  it('THANG LƯỢT: cấu hình theo lượt đọc đúng bảng, gioCua/timCua/xaoCua khớp cauHinhCua', async () => {
    const m = await import('@/lib/thu-thach-ngay');
    for (const luot of [0, 1, 2, 3]) for (const cua of [0, 1, 2, 3]) {
      const cfg = m.cauHinhCua(cua, '2026-12-01', SYM, 4, luot);
      const [tim, gio, xao] = DO_KHO.bom![4]![cua]![luot]!;
      expect(cfg.timeLimit).toBe(gio);
      expect(cfg.lives).toBe(tim || null);
      expect(cfg.shuffleCount).toBe(Math.min(xao, m.tranXao(cua, '2026-12-01', luot)));
      expect(m.gioCua(cua, '2026-12-01', 4, luot)).toBe(cfg.timeLimit);
      expect(m.timCua(cua, '2026-12-01', 4, luot)).toBe(cfg.lives);
      expect(m.xaoCua(cua, '2026-12-01', 4, luot)).toBe(cfg.shuffleCount);
      // MỖI LƯỢT MỘT BÀN MỚI (02.12.2026): lượt 1 = bàn chung của ngày, lượt sau khác hẳn (không nhớ bàn cũ được)
      expect(cfg.seed).toBe(m.seedCua('2026-12-01', cua, 4, luot));
      if (luot > 0) expect(cfg.seed).not.toBe(m.seedCua('2026-12-01', cua, 4, luot - 1));
    }
    expect(m.cauHinhCua(2, '2026-12-01', SYM, 2)).toEqual(m.cauHinhCua(2, '2026-12-01', SYM, 2, 0));
  });

  it('bậc đổi giây xem trước', async () => {
    const m = await import('@/lib/thu-thach-ngay');
    expect([0, 1, 2, 3, 4].map((b) => m.cauHinhCua(1, '2026-11-30', SYM, b).peekMs)).toEqual([3000, 3000, 2500, 2000, 1500]);
    expect(m.cauHinhCua(2, '2026-11-30', SYM, 0).peekMs).toBe(0);   // cửa 3 chỉ đếm tim
  });

  it('bảng thang lượt phủ đủ 6 luật + 8 cặp Chủ Nhật × 5 bậc × 4 cửa × 4 lượt; lượt sau không khó hơn; xáo trong trần', async () => {
    const m = await import('@/lib/thu-thach-ngay');
    const ngayCua = new Map<string, string>();
    for (let d = 0; d < 7 * 8; d++) { const n = new Date(Date.UTC(2026, 10, 30 + d)).toISOString().slice(0, 10); ngayCua.set(m.khoaDoKho(n), n); }
    expect(ngayCua.size).toBe(14);
    const deTim = (l: number): number => (l === 0 ? 99 : l);
    for (const [k, ngay] of ngayCua) {
      const b = DO_KHO[k];
      expect(b, k).toBeDefined();
      expect(b).toHaveLength(5);
      for (const bac of b!) {
        expect(bac).toHaveLength(4);
        bac.forEach((cua, ci) => {
          expect(cua).toHaveLength(4);
          const the = m.BANG_BAC[2]![ci]!.the;
          cua.forEach(([l, g, x], li) => {
            expect(l === 0 || (l >= 1 && l <= 6), `${k} tim`).toBe(true);
            expect(g, `${k} sàn giờ = số lá × 1 giây`).toBeGreaterThanOrEqual(the);
            expect(x, `${k} xáo trong trần`).toBeLessThanOrEqual(m.tranXao(ci, ngay, li));
            if (li > 0) {
              const [l0, g0, x0] = cua[li - 1]!;
              expect(g, `${k} giờ không giảm`).toBeGreaterThanOrEqual(g0);
              expect(deTim(l), `${k} tim không giảm`).toBeGreaterThanOrEqual(deTim(l0));
              expect(x, `${k} xáo không tăng`).toBeLessThanOrEqual(x0);
            }
          });
        });
      }
    }
  });

  it('trần xáo: lượt 1 ≤ 1, lượt 2 ≤ 1 từ cửa 3, lượt 3–4 không; ngày Xáo nhẹ 2·2·1·0; cửa 1 không xáo', async () => {
    const m = await import('@/lib/thu-thach-ngay');
    expect([0, 1, 2, 3].map((l) => [0, 1, 2, 3].map((c) => m.tranXao(c, '2026-12-01', l)))).toEqual([[0, 1, 1, 1], [0, 0, 1, 1], [0, 0, 0, 0], [0, 0, 0, 0]]);
    expect([0, 1, 2, 3].map((l) => m.tranXao(3, '2026-12-05', l))).toEqual([2, 2, 1, 0]);
    expect(m.tranXao(0, '2026-12-05', 0)).toBe(0);
  });

  it('May mắn: ×2 + mắt thần; Tráo đổi: chỉ thẻ tráo', async () => {
    const m = await import('@/lib/thu-thach-ngay');
    expect(m.cauHinhCua(1, '2026-12-04', SYM).powers).toEqual(['x2', 'eye']);
    expect(m.cauHinhCua(3, '2026-12-02', SYM).powers).toEqual(['swap']);
  });

  it('thưởng theo lượt qua: ×2 · ×1,5 · ×1,2 · ×1', async () => {
    const m = await import('@/lib/thu-thach-ngay');
    expect(m.HE_SO_LUOT).toEqual([2, 1.5, 1.2, 1]);
    for (let truot = 0; truot < 4; truot++) {
      let s = m.moi('2026-12-01', 2);
      for (let i = 0; i < truot; i++) s = m.ghiKetQua(s, false, 0, i);
      s = m.ghiKetQua(s, true, 100, 9);
      expect(s.xu).toEqual([[200, 150, 120, 100][truot]]);
      expect(s.luotQua).toEqual([truot + 1]);
    }
  });

  it('bỏ chờ bằng xu: chỉ khi đang chờ, mở lượt ngay; qua cửa thì xoá dấu', async () => {
    const m = await import('@/lib/thu-thach-ngay');
    let s = m.moi('2026-12-01', 2);
    expect(m.boCho(s, 0)).toBe(s);                      // không chờ → không đổi
    s = m.ghiKetQua(s, false, 0, 0);
    s = m.ghiKetQua(s, false, 0, 1000);
    expect(m.tinhTrang(s, 2000).loai).toBe('cho');
    s = m.boCho(s, 2000);
    expect(s.boCho).toBe(3);
    expect(m.tinhTrang(s, 2000)).toEqual({ loai: 'choi', cua: 0, luot: 3 });
    s = m.ghiKetQua(s, false, 0, 3000);                 // trượt lượt 3 → lượt 4 lại phải chờ
    expect(m.tinhTrang(s, 3001).loai).toBe('cho');
    s = m.ghiKetQua(m.boCho(s, 3001), true, 10, 4000);
    expect(s.boCho).toBeNull();
    expect(s.lanBoCho).toBe(2);                         // hai lần bỏ chờ hôm nay
    expect(m.thieuXuBoCho(5)).toBe(m.BO_CHO_TOI_THIEU - 5);
    expect(m.thieuXuBoCho(m.BO_CHO_TOI_THIEU)).toBe(0);
  });

  it('trần giá bỏ chờ = xu thưởng của cửa đó ở lượt sắp mở (03.12.2026) — qua cửa là không lỗ', async () => {
    const m = await import('@/lib/thu-thach-ngay');
    // 1 triệu xu: gốc kẹp 5.000 → cửa lượt 3 = 5.000/4 × 1,2 = 1.500 · lượt 4 = 1.250
    expect(m.xuMotCua(3, 1_000_000)).toBe(1500);
    expect(m.giaBoCho(1_000_000, 1, m.xuMotCua(3, 1_000_000))).toBe(1500);   // 10.000 → 1.500
    expect(m.giaBoCho(1_000_000, 2, m.xuMotCua(4, 1_000_000))).toBe(1250);   // 20.000 → 1.250
    expect(m.giaBoCho(1_000_000, 3, m.xuMotCua(3, 1_000_000))).toBe(1500);   // 50.000 → 1.500
    // ít xu: giá cũ rẻ hơn trần → giữ nguyên; trần không kéo xuống dưới tối thiểu 20
    expect(m.giaBoCho(20_000, 1, m.xuMotCua(3, 20_000))).toBe(200);
    expect(m.giaBoCho(0, 1, 5)).toBe(m.BO_CHO_TOI_THIEU);
    expect(m.thieuXuBoCho(1_000, 1, 1500)).toBe(0);                            // 1% của 1.000 = 10 → tối thiểu 20, đủ
    expect(m.thieuXuBoCho(1_000, 3, 1500)).toBe(0);
    // tranBoCho: chỉ có trần khi đang chờ; lượt sắp mở lấy từ trạng thái
    let s = m.moi('2026-12-01', 2);
    expect(m.tranBoCho(s, 0, 1_000_000)).toBe(Infinity);
    s = m.ghiKetQua(m.ghiKetQua(s, false, 0, 0), false, 0, 1);                // trượt 2 lượt → chờ lượt 3
    expect(m.tranBoCho(s, 2, 1_000_000)).toBe(1500);
    expect(m.tranBoCho(s, 2 + m.CHO_MS, 1_000_000)).toBe(Infinity);           // hết chờ → không trần
  });

  it('giá bỏ chờ = 1% · 2% · 5% số xu đang có theo lần trong ngày, làm tròn lên, tối thiểu 20', async () => {
    const m = await import('@/lib/thu-thach-ngay');
    expect(m.giaBoCho(11_240, 1)).toBe(113);           // 112,4 → 113
    expect(m.giaBoCho(11_240, 2)).toBe(225);           // 224,8 → 225
    expect(m.giaBoCho(11_240, 3)).toBe(562);
    expect(m.giaBoCho(11_240, 7)).toBe(562);           // từ lần 3 trở đi vẫn 5%
    expect(m.giaBoCho(700, 1)).toBe(20);               // 7 → tối thiểu 20 (không vì 7,000…01 mà thành 8)
    expect(m.giaBoCho(70_000, 1)).toBe(700);           // không làm tròn lố do số thực
    expect(m.giaBoCho(0, 1)).toBe(m.BO_CHO_TOI_THIEU);
    expect(m.thieuXuBoCho(0)).toBe(20);
    expect(m.thieuXuBoCho(100_000, 3)).toBe(0);
    // đếm lần theo trạng thái của NGÀY: ngày mới (moi) / ↺ debug (xoá khoá → moi) bắt đầu lại từ lần 1
    let s = m.moi('2026-12-01', 2);
    expect(m.lanBoChoKe(s)).toBe(1);
    s = m.ghiKetQua(m.ghiKetQua(s, false, 0, 0), false, 0, 1);
    s = m.boCho(s, 2);
    expect(m.lanBoChoKe(s)).toBe(2);
    s = m.ghiKetQua(s, true, 10, 3);                   // qua cửa: đếm lần KHÔNG xoá (đếm chung mọi cửa)
    expect(m.lanBoChoKe(s)).toBe(2);
    expect(m.lanBoChoKe(m.moi('2026-12-02', 2))).toBe(1);
  });

  it('bỏ chờ trừ xu qua store.tieuXu: đủ thì trừ + ghi sổ đã tiêu, thiếu thì không đổi', async () => {
    const { store } = await import('@/lib/storage');
    const m = await import('@/lib/thu-thach-ngay');
    const truoc = store.totalScore(), tieu = store.xuDaTieu();
    store.addScore(m.BO_CHO_TOI_THIEU + 50, false);
    expect(store.tieuXu(m.BO_CHO_TOI_THIEU)).toBe(true);
    expect(store.totalScore()).toBe(truoc + 50);
    expect(store.xuDaTieu()).toBe(tieu + m.BO_CHO_TOI_THIEU);
    expect(store.tieuXu(truoc + 51)).toBe(false);
    expect(store.totalScore()).toBe(truoc + 50);
  });

  it('hẹn báo lượt mở: chỉ khi đang chờ và mở trước 0h VN; vào chơi / bỏ chờ / qua ngày → huỷ (null)', async () => {
    const m = await import('@/lib/thu-thach-ngay');
    const t0 = Date.UTC(2026, 11, 1, 3, 0);   // 10:00 giờ VN 01.12
    let s = m.moi('2026-12-01', 2);
    expect(m.henCanCo(s, t0)).toBeNull();
    s = m.ghiKetQua(m.ghiKetQua(s, false, 0, t0), false, 0, t0);
    const h = m.henCanCo(s, t0 + 1);
    expect(h).toMatchObject({ cua: 0, luot: 3, moLuc: t0 + m.CHO_MS });
    expect(m.henCanCo(m.boCho(s, t0 + 1), t0 + 1)).toBeNull();          // bỏ chờ
    expect(m.henCanCo(s, t0 + m.CHO_MS)).toBeNull();                     // đã mở
    expect(m.henCanCo(s, Date.UTC(2026, 11, 1, 17, 5))).toBeNull();      // 00:05 VN 02.12 — qua ngày
    // trượt lúc 23:45 VN → lượt mở sau 0h → không hẹn
    const muon = Date.UTC(2026, 11, 1, 16, 45);
    const s2 = m.ghiKetQua(m.ghiKetQua(m.moi('2026-12-01', 2), false, 0, muon), false, 0, muon);
    expect(m.henCanCo(s2, muon + 1)).toBeNull();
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

describe('mỗi người một bàn (02.12.2026 — xem ván người khác không lộ vị trí thẻ)', () => {
  it('cùng ngày, cùng cửa: hạt khác → bàn khác; cùng hạt → y hệt', () => {
    expect(seedCua('2026-12-02', 1, 3, 0, 'aaaaaaaaaa')).not.toBe(seedCua('2026-12-02', 1, 3, 0, 'bbbbbbbbbb'));
    expect(seedCua('2026-12-02', 1, 3, 0, 'aaaaaaaaaa')).toBe(seedCua('2026-12-02', 1, 3, 0, 'aaaaaaaaaa'));
  });
  it('hạt riêng sinh một lần, giữ qua các lần gọi', async () => {
    const m = await import('@/lib/thu-thach-ngay');
    const a = m.hatRieng();
    expect(a).toMatch(/^[a-z0-9]{10}$/);
    expect(m.hatRieng()).toBe(a);
  });
});
