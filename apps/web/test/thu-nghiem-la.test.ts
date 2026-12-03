import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { nhomLa, doiNhomLa, sacLa } from '@/lib/thu-nghiem-la';
import { computeFit, khe } from '@/composables/useBoardFit';

describe('thử nghiệm A/B kiểu lá', () => {
  it('test chạy trên lá cũ; đổi nhóm thì gắn data-la và nới khe', () => {
    expect(nhomLa.value).toBe('cu');
    expect(khe(390, 4)).toBe(6);
    doiNhomLa();
    expect(document.documentElement.dataset.la).toBe('thach');
    // khe theo cỡ lá: bàn 4 cột thoáng, bàn 8 cột (88 lá) không thưa hơn lá cũ là mấy
    expect(khe(390, 4)).toBeGreaterThanOrEqual(12);
    expect(khe(390, 8)).toBeLessThanOrEqual(7);
    expect(computeFit(390, 700, 8, 11).gap).toBeLessThanOrEqual(7);
    doiNhomLa();
    expect(document.documentElement.dataset.la).toBe('cu');
    localStorage.removeItem('mm.tn.la2');
  });
  it('mặt ngửa lá thạch NỀN KEM CHUNG, không tô màu riêng từng hình (02.12.2026 tối, góp ý "khó phân biệt")', () => {
    const css = readFileSync('src/styles/la-thach.css', 'utf8');
    expect(css).not.toMatch(/hsl\(var\(--sac-la/);
    expect(css).toContain('#fffdf2');
    expect(readFileSync('src/lib/thu-nghiem-la.ts', 'utf8')).toMatch(/return 'thach';/);
  });
  it('cùng hình cùng màu, màu trong 0–359', () => {
    expect(sacLa('🍓')).toBe(sacLa('🍓'));
    for (const s of ['🐠', '🍓', 'A', '7']) { expect(sacLa(s)).toBeGreaterThanOrEqual(0); expect(sacLa(s)).toBeLessThan(360); }
  });
  it('CSS lá thạch được nạp và chỉ áp dưới data-la="thach"', () => {
    expect(readFileSync('src/main.ts', 'utf8')).toContain("./styles/la-thach.css");
    const css = readFileSync('src/styles/la-thach.css', 'utf8');
    for (const dong of css.split('\n').filter((d) => /^[^ /*].*\{/.test(d))) expect(dong).toMatch(/^:root\[data-la='thach'\]/);
    expect(css).not.toMatch(/filter\s*:/);
    // độ dày lá chỉ tắt trên lá trong bàn — đặt ở :root là hỏng lá rơi / mưa thẻ (mép đè mặt)
    expect(css).not.toMatch(/:root\[data-la='thach'\]\s*\{[^}]*--day-la/);
  });
});
