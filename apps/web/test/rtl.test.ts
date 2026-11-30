import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { NGON_NGU, RTL, laRtl } from '@/lib/i18n';

/**
 * VIẾT PHẢI-SANG-TRÁI (1.11, 30.11.2026: ar · he · ur). `<html dir="rtl">` đảo giao diện — CSS phải dùng thuộc tính LOGIC.
 * Vùng an toàn của máy (safe-area-inset-left/right) là phía VẬT LÝ nên giữ padding-left/right (styles/global.css).
 */
const SRC = resolve(process.cwd(), 'src');
const duyet = (d: string): string[] => readdirSync(d).flatMap((f) => {
  const p = join(d, f);
  return statSync(p).isDirectory() ? duyet(p) : /\.(vue|css)$/.test(f) ? [p] : [];
});

describe('RTL', () => {
  it('ar, he, ur là ngôn ngữ viết phải-sang-trái và đều có trong NGON_NGU', () => {
    expect([...RTL].sort()).toEqual(['ar', 'he', 'ur']);
    for (const l of RTL) expect(NGON_NGU.some((x) => x.id === l)).toBe(true);
    expect(laRtl('en')).toBe(false);
  });

  it('CSS không dùng margin/padding/border/text-align trái-phải cố định (trừ vùng an toàn)', () => {
    const loi: string[] = [];
    for (const f of duyet(SRC)) {
      readFileSync(f, 'utf8').split('\n').forEach((dong, i) => {
        if (/safe-area-inset-(left|right)/.test(dong)) return;
        if (/(?<![\w-])(margin|padding|border)-(left|right)\b|text-align:\s*(left|right)\b/.test(dong)) loi.push(`${f.slice(SRC.length + 1)}:${i + 1}`);
      });
    }
    expect(loi, 'dùng margin-inline-start / padding-inline-end / text-align: start…').toEqual([]);
  });

  it('bàn thẻ giữ trái-sang-phải (online hai máy khác ngôn ngữ thấy cùng vị trí thẻ)', () => {
    expect(readFileSync(join(SRC, 'components/BoardGrid.vue'), 'utf8')).toMatch(/\.board \{[^}]*direction: ltr;/);
  });
});
