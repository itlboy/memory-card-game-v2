// @vitest-environment node
import { describe, expect, it } from 'vitest';
// @ts-expect-error — module .mjs ở tools/, không có kiểu
import { soatChuStore } from '../../../tools/soat-chu-store.mjs';

/**
 * Apple từ chối 1.11.3 (01.12.2026) và 1.14.0 (15.12.2026) vì chữ store nhắc Android và "Free".
 * Mọi chữ App Store thấy (ảnh, tên, phụ đề, từ khoá, promo, mô tả, Có gì mới) phải qua bộ soát này.
 */
describe('chữ App Store', () => {
  it('không nhắc nền tảng khác, không nhắc giá', () => {
    expect(soatChuStore()).toEqual([]);
  });
});
