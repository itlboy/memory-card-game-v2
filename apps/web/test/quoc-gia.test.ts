import { describe, expect, it } from 'vitest';
import { tenNuoc } from '@/lib/phan-tich';

/** Quốc gia "🇻🇳 Việt Nam" cho OpenPanel (02.12.2026, chủ dự án: "ghi hẳn tên quốc gia và gắn cờ"). */
describe('tên quốc gia kèm cờ', () => {
  it('mã 2 chữ → cờ + tên tiếng Việt', () => {
    expect(tenNuoc('VN')).toBe('🇻🇳 Việt Nam');
    expect(tenNuoc('us').startsWith('🇺🇸 ')).toBe(true);
    expect(tenNuoc('BR')).toMatch(/^🇧🇷 /);
  });
  it('mã lạ của Cloudflare (XX, T1 = Tor) giữ nguyên', () => {
    expect(tenNuoc('XX')).toBe('XX');
    expect(tenNuoc('T1')).toBe('T1');
  });
});
