import { describe, expect, it } from 'vitest';
import { nguoiThangLoat, thangLoatTheoTen } from '../src/online.js';

/*
 * TỶ SỐ LOẠT VỚI ĐỒNG ĐỘI (01.12.2026, chủ dự án: "chơi với bot online thấy tỷ số bot thắng từ -1 rồi tăng lên 0").
 * Ván đội: người đứng đầu là ĐỘI `doi-N` — server tra mã đội trong room.players hụt (không ai +1), client tra tên đội
 * hụt (số 0) → đội thắng cuộn "-1 → 0".
 */
describe('nguoiThangLoat', () => {
  it('ván thường: người đứng đầu; hoà: không ai', () => {
    expect(nguoiThangLoat([{ id: 'p1' }, { id: 'bot' }], false)).toEqual(['p1']);
    expect(nguoiThangLoat([{ id: 'p1' }, { id: 'bot' }], true)).toEqual([]);
    expect(nguoiThangLoat([], false)).toEqual([]);
  });
  it('ván đội: MỌI thành viên của đội đứng đầu (không phải mã `doi-N`)', () => {
    expect(nguoiThangLoat([{ id: 'doi-2', thanhVien: ['bot', 'bot2'] }, { id: 'doi-1', thanhVien: ['p1', 'bot3'] }], false)).toEqual(['bot', 'bot2']);
  });
});

describe('thangLoatTheoTen', () => {
  it('không đội ghép: chỉ khoá theo tên người, không bao giờ âm', () => {
    expect(thangLoatTheoTen([{ name: 'Kiên', thang: 2, doiSo: 1 }, { name: 'Máy', doiSo: 2 }, { name: 'Lỗi', thang: -3 }]))
      .toEqual({ Kiên: 2, Máy: 0, Lỗi: 0 });
  });
  it('đội ghép: thêm khoá TÊN ĐỘI ghép " & " theo thứ tự vào phòng (như server dựng ván) — tra được, không còn 0 → "-1"', () => {
    const ra = thangLoatTheoTen([
      { name: 'Kiên', thang: 1, doiSo: 1 }, { name: 'Gà mờ', thang: 3, doiSo: 2 },
      { name: 'Báo đen', thang: 1, doiSo: 1 }, { name: 'Gà cứng', thang: 3, doiSo: 2 }
    ]);
    expect(ra['Kiên & Báo đen']).toBe(1);
    expect(ra['Gà mờ & Gà cứng']).toBe(3);
    expect(ra.Kiên).toBe(1);
  });
  it('đổi đội giữa loạt: đội tính số ván ÍT NHẤT của thành viên', () => {
    expect(thangLoatTheoTen([{ name: 'A', thang: 2, doiSo: 1 }, { name: 'B', thang: 0, doiSo: 1 }, { name: 'C', doiSo: 2 }])['A & B']).toBe(0);
  });
});
