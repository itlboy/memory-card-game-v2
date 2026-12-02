import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { nhomLa, doiNhomLa, sacLa } from '@/lib/thu-nghiem-la';
import { gapFor } from '@/composables/useBoardFit';

describe('thử nghiệm A/B kiểu lá', () => {
  it('test chạy trên lá cũ; đổi nhóm thì gắn data-la và nới khe', () => {
    expect(nhomLa.value).toBe('cu');
    expect(gapFor(390)).toBe(6);
    doiNhomLa();
    expect(document.documentElement.dataset.la).toBe('thach');
    expect(gapFor(390)).toBeGreaterThan(6);
    expect(gapFor(800)).toBeGreaterThan(8);
    doiNhomLa();
    expect(document.documentElement.dataset.la).toBe('cu');
    localStorage.removeItem('mm.tn.la');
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
