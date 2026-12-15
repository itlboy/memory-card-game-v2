import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { CANH_QG } from '../src/lib/canh';

/* ADMIN HIỆN TÊN ĐỦ MỌI HÌNH NỀN QUỐC GIA (15.12.2026, chủ dự án: "theme quốc gia vẫn ko hiện tên đầy đủ trong admin" —
   thêm Đức/Séc/Ấn Độ mà quên hai bảng tên của admin, nên hiện mã trần `qg-cz`). Thêm nước mới phải thêm cả ở đây. */
describe('admin: tên hình nền quốc gia', () => {
  const thongke = readFileSync(resolve(process.cwd(), '../../admin/src/thongke.ts'), 'utf8');
  const trang = readFileSync(resolve(process.cwd(), '../../admin/src/trang.ts'), 'utf8');
  it.each([...CANH_QG])('%s có tên trong TEN_CANH và AO_CANH', (k) => {
    expect(thongke.match(/const TEN_CANH[^\n]*/)?.[0]).toContain(`'${k}':`);
    expect(trang.match(/var AO_CANH[^\n]*/)?.[0]).toContain(`'${k}':`);
  });
});
