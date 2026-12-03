import { describe, expect, it } from 'vitest';
import { chenhTuanKhach, locThuong, THUONG_TOI_DA } from '../../node-server/src/taikhoan';

describe('thưởng Thử thách — máy chủ', () => {
  it('locThuong: mã, xu, phần tuần hợp lệ', () => {
    expect(locThuong({ ma: 'abcdefgh12', xu: 24000, tuan: 3000 })).toEqual({ ma: 'abcdefgh12', xu: 24000, tuan: 3000 });
    expect(locThuong({ ma: 'ngan', xu: 100, tuan: 0 })).toBeNull();
    expect(locThuong({ ma: 'abcdefgh12', xu: THUONG_TOI_DA + 1, tuan: 0 })).toBeNull();
    expect(locThuong({ ma: 'abcdefgh12', xu: 1000, tuan: 2000 })).toBeNull();   // tuần > xu
    expect(locThuong({ ma: 'abcdefgh12', xu: 40000, tuan: 6000 })).toBeNull();  // tuần > trần
  });
  it('chenhTuanKhach: trừ phần ngoài tuần, không âm; app cũ như trước', () => {
    expect(chenhTuanKhach(30000, 26000)).toBe(4000);
    expect(chenhTuanKhach(500, 26000)).toBe(0);
    expect(chenhTuanKhach(800, undefined)).toBe(800);
  });
});
