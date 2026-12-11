import { describe, expect, it } from 'vitest';
import { CHU_KET, chuKet } from '../../node-server/src/thongbao';

describe('push kết quả cho người thách', () => {
  it('một người: tên + câu theo kết quả', () => {
    expect(chuKet('vi', 1, 'An', 1)).toEqual({ tieuDe: 'An đã đấu lời thách của bạn', than: 'Bạn thắng! Mở Lật Thẻ nhận +5.000 xu.' });
    expect(chuKet('vi', 1, 'An', -1).than).toContain('An thắng');
    expect(chuKet('vi', 1, 'An', 0).than).toContain('Hoà');
  });
  it('nhiều người gộp một tin, ngôn ngữ lạ về tiếng Anh', () => {
    expect(chuKet('vi', 3, 'An', 1).tieuDe).toBe('3 người đã đấu lời thách của bạn');
    expect(chuKet('pt-BR', 1, 'Ana', 1).tieuDe).toBe('Ana jogou seu desafio');
    expect(chuKet('xx', 1, 'A', 1).tieuDe).toBe('A played your challenge');
  });
  it('mọi ngôn ngữ đủ chỗ cho {ten}/{n}', () => {
    for (const c of Object.values(CHU_KET)) {
      expect(c.mot).toContain('{ten}'); expect(c.thua).toContain('{ten}'); expect(c.nhieu).toContain('{n}');
    }
  });
});
