import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

/**
 * MỜI NGƯỜI ONLINE KHI PHÒNG CHỈ CÓ MÌNH + MÁY (02.12.2026, chủ dự án: "cho phép mời người chơi online khác chơi nếu phòng đó chỉ
 * có họ và toàn bot; có 2 người trở lên thì không mời được nữa"). Đọc nguồn như room-lifecycle.test.ts (vitest chỉ có ở apps/web).
 */
const room = readFileSync(resolve(process.cwd(), '../server/src/room.ts'), 'utf8');
const sanh = readFileSync(resolve(process.cwd(), '../node-server/src/sanh.ts'), 'utf8');
const idx = readFileSync(resolve(process.cwd(), '../node-server/src/index.ts'), 'utf8');
const man = readFileSync(resolve(process.cwd(), 'src/components/OnlineScreen.vue'), 'utf8');

describe('nhường ghế máy', () => {
  it('server: phòng chờ kín mà ≤1 người thật → bỏ máy vào sau cùng TRƯỚC khi xét làm khán giả', () => {
    const i = room.indexOf('NHƯỜNG GHẾ MÁY');
    const j = room.indexOf('return this.acceptSpectator(goi, bv, name, anh, matHs, mau, ntk);', i);
    expect(i).toBeGreaterThan(0);
    expect(j).toBeGreaterThan(i);
    const khoi = room.slice(i, j);
    expect(khoi).toMatch(/filter\(\(p\) => !p\.may\)\.length <= 1/);
    expect(khoi).toMatch(/reverse\(\)\.find\(\(p\) => p\.may\)/);
    expect(khoi).toMatch(/!this\.room\.thiDau/);
    expect(khoi).toMatch(/!xemChuDong/);
  });
  it('sảnh: mời bị chặn khi đã có 2 người thật; kín ghế vì máy vẫn mời được', () => {
    expect(sanh).toMatch(/p\.nguoi - may >= 2\) \{ json\(res, \{ loi: 'duNguoi' \}\)/);
    expect(sanh).toMatch(/p\.nguoi >= p\.toiDa && may === 0/);
    expect(idx).toMatch(/may: r\.players\?\.filter\(\(p\) => p\.may\)\.length/);
  });
  it('app: nút mời chỉ khi đúng 1 người thật và (còn ghế hoặc có máy)', () => {
    expect(man).toMatch(/soNguoiThat\.value === 1 && \(conCho\.value > 0 \|\| coMay\.value\)/);
    expect(man).toMatch(/duNguoi: 'moi\.loi\.day'/);
  });
});
