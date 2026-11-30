import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';
import { banCua, thuongCapNhat, xuCuaBan } from '@/lib/ota';
import { store } from '@/lib/storage';

/** QUÀ CẬP NHẬT (1.11, 30.11.2026, mockup duyệt): xu = hai số đầu của bản, mỗi bản một lần, bản nào cũng thưởng. */
describe('quà cập nhật', () => {
  beforeEach(() => { localStorage.clear(); document.querySelectorAll('.qua-cap-nhat').forEach((e) => e.remove()); });

  it('số xu theo bản: 1.10.x → 110, 1.11.x → 111, 2.0.1 → 200; id OTA cắt phần băm', () => {
    expect(xuCuaBan('1.10.171')).toBe(110);
    expect(xuCuaBan('1.11.0')).toBe(111);
    expect(xuCuaBan('2.0.1')).toBe(200);
    expect(xuCuaBan('moi')).toBe(0);
    expect(xuCuaBan('')).toBe(0);
    expect(banCua('1.11.0-7eca059b64')).toBe('1.11.0');
  });

  it('mỗi bản nhận MỘT lần; bản sửa nhỏ kế tiếp vẫn được thưởng', () => {
    const truoc = store.totalScore();
    expect(thuongCapNhat('1.11.0', true)).toBe(111);
    expect(store.totalScore()).toBe(truoc + 111);
    expect(document.querySelector('.qua-cap-nhat small')?.textContent).toContain('1.11.0');
    expect(thuongCapNhat('1.11.0', true), 'mở lại app cùng bản: không thưởng lại').toBe(0);
    expect(store.totalScore()).toBe(truoc + 111);
    expect(thuongCapNhat('1.11.1', true), 'bản nào cũng thưởng').toBe(111);
    expect(store.totalScore()).toBe(truoc + 222);
  });

  it('chỉ thưởng khi VỪA cập nhật (lần cài đầu không có): gắn ở hai đường báo cập nhật xong', () => {
    const src = readFileSync(resolve(process.cwd(), 'src/lib/ota.ts'), 'utf8');
    expect(src).toContain("void noiTiepPhu().then(() => thuongCapNhat(banCua(__OTA_ID__)))");
    expect(src).toMatch(/\(truoc !== null && truoc !== __OTA_ID__\) \|\| vua\?\.id === __OTA_ID__\) khiHien\(\(\) => \{ void baoDaCapNhat\(\)\.then\(\(\) => thuongCapNhat\(banCua\(__OTA_ID__\)\)\); \}\)/);
  });

  it('ô cập nhật có làn lá bài bay (mây → lá → điện thoại), ✓ nằm giữa làn', () => {
    const src = readFileSync(resolve(process.cwd(), 'src/lib/ota.ts'), 'utf8');
    expect(src).toContain('<div class="mcn-lan" aria-hidden="true">');
    expect(src.match(/mcn-la"/g)).toHaveLength(1);   // sinh 4 lá bằng map
    const css = readFileSync(resolve(process.cwd(), 'src/styles/global.css'), 'utf8');
    expect(css, 'ô không đổi cao: thanh không giãn 46px nữa').not.toMatch(/\.man-cap-nhat\.xong \.mcn-thanh \{ height: 46px/);
  });
});
