import { describe, expect, it } from 'vitest';
import vi from '@/locales/vi';
import en from '@/locales/en';

/**
 * THỬ THÁCH HÔM NAY ĐÃ DỊCH THẬT (01.12.2026, mở cho mọi người 1.11.28 — chủ dự án: "làm đầy đủ cho các ngôn ngữ").
 * Trước đó 26 ngôn ngữ để tạm tiếng Anh. Test này canh: mọi khoá `ttn.*` ở mọi ngôn ngữ (trừ en/vi) KHÁC bản tiếng Anh, và
 * placeholder `{n}`, `{h}`… khớp đúng bộ của bản tiếng Việt (thiếu/thừa/dịch nhầm placeholder là màn hiện "{n}" thô).
 */
const BO = import.meta.glob<{ default: Record<string, string> }>('../src/locales/*.ts', { eager: true });
/** Chữ trùng tiếng Anh HỢP LỆ: không có chữ cái (đơn vị "{n} s", "+{n} s") — lọc tự động bên dưới; thêm khoá cụ thể ở đây. */
const NGOAI_LE = new Set<string>([]);
const ph = (s: string): string => (s.match(/\{\w+\}/g) ?? []).sort().join(',');
const khoa = Object.keys(vi).filter((k) => k.startsWith('ttn.'));

describe('i18n Thử thách hôm nay', () => {
  it('có đủ khoá ttn.* và đủ 26 ngôn ngữ khác', () => {
    expect(khoa.length).toBeGreaterThan(90);
    expect(Object.keys(BO).length).toBe(28);
  });
  for (const [duong, mod] of Object.entries(BO)) {
    const loc = duong.match(/([\w-]+)\.ts$/)![1]!;
    if (loc === 'vi') continue;
    const d = mod.default;
    it(`${loc}: placeholder khớp bản vi`, () => {
      const sai = khoa.filter((k) => ph(d[k] ?? '') !== ph((vi as Record<string, string>)[k]!));
      expect(sai).toEqual([]);
    });
    if (loc === 'en') continue;
    it(`${loc}: không còn khoá ttn.* để tiếng Anh`, () => {
      const giong = khoa.filter((k) => !NGOAI_LE.has(k) && d[k] === (en as Record<string, string>)[k] && /\p{L}{2,}/u.test(d[k]!.replace(/\{\w+\}/g, '')));
      expect(giong).toEqual([]);
    });
  }
});
