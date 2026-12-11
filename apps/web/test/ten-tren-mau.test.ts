import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/** Tên người (xanh lá) trên NỀN MÀU khó đọc (chủ dự án 11.12.2026) — các khối nền màu có tên phải gắn `tren-mau`. */
const doc = (f: string): string => readFileSync(resolve(__dirname, '../src/components', f), 'utf8');
describe('tên trên nền màu theo màu chữ của khối', () => {
  it.each([
    ['BaoVaoTran.vue', /class="ten tren-mau"><ChuTen/],
    ['DemNguocPhu.vue', /class="first tren-mau"/],
    ['DaiBao.vue', /class="dai-bao tren-mau"/],
    ['OnlineScreen.vue', /class="the-san tren-mau"/],
    ['ThachBao.vue', /lm-dai tren-mau/]
  ])('%s', (f, re) => { expect(doc(f)).toMatch(re); });
  it('CSS: .tren-mau .ten-nguoi kế thừa màu', () => {
    expect(readFileSync(resolve(__dirname, '../src/styles/global.css'), 'utf8')).toMatch(/\.tren-mau \.ten-nguoi \{ color: inherit; \}/);
  });
});
