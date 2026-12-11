import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { KHONG_CUOC, phiMoiNguoi, soTheThachDuoc, vanGuiDuoc, xuThang, type GameConfig } from '@mm/engine';

/** THÁCH TỪ PHÒNG ONLINE (11.12.2026, debug): bàn của phòng, thua giữa chừng (có giới hạn) vẫn gửi. */
describe('thách từ phòng online', () => {
  it('mọi cỡ bàn của phòng đều thách được, cỡ lạ thì không', () => {
    expect(soTheThachDuoc(12)).toBe(true);
    expect(soTheThachDuoc(16)).toBe(true);
    expect(soTheThachDuoc(13)).toBe(false);
  });
  it('có tim/giờ/lượt: thua giữa chừng vẫn gửi; không giới hạn: phải lật hết', () => {
    const goc: GameConfig = { mode: 'classic', cols: 4, rows: 3, pairs: 6, symbols: [], seed: 1 };
    expect(vanGuiDuoc(goc, { xong: false, ket: true })).toBe(false);
    expect(vanGuiDuoc({ ...goc, lives: 3 }, { xong: false, ket: true })).toBe(true);
    expect(vanGuiDuoc({ ...goc, timeLimit: 60 }, { xong: false, ket: true })).toBe(true);
    expect(vanGuiDuoc({ ...goc, lives: 3 }, { xong: false, ket: false })).toBe(false);
    expect(vanGuiDuoc(goc, { xong: true, ket: true })).toBe(true);
  });
  it('mời chơi sau: chỉ debug, nằm trong bảng Mời (không thay nút Bắt đầu), tab có DauDebug', () => {
    const on = readFileSync(resolve(__dirname, '../src/components/OnlineScreen.vue'), 'utf8');
    expect(on).toMatch(/const banThach = computed<BanPhongThach \| null>\(\(\) => \{\n\s+const c = o\.room\.value\?\.config;\n\s+if \(!dangDebug\.value/);
    expect(on).not.toMatch(/nut-thach-phong/);
    const mo = readFileSync(resolve(__dirname, '../src/components/MoiOnline.vue'), 'utf8');
    expect(mo).toMatch(/co-dau-debug[^]*?<DauDebug \/>/);
  });
  it('chơi sau không cược: không phí, không thưởng', () => {
    expect(KHONG_CUOC).toBeLessThan(0);
    expect(phiMoiNguoi(KHONG_CUOC)).toBe(0);
    expect(xuThang(KHONG_CUOC)).toBe(0);
  });
  it('tab Chơi sau chỉ chọn người → ghế trong phòng; Bắt đầu gửi thách không cược', () => {
    const on = readFileSync(resolve(__dirname, '../src/components/OnlineScreen.vue'), 'utf8');
    expect(on).toMatch(/guiThach\(b\.soThe, ds, KHONG_CUOC, link\)/);
    expect(on).toMatch(/if \(coChoiSau\.value\) \{ batDauChoiSau\(\); return; \}/);
    expect(on).toMatch(/class="ghe-sau"/);
    const tm = readFileSync(resolve(__dirname, '../src/components/ThachMoi.vue'), 'utf8');
    expect(tm).toMatch(/v-if="!cheLink && !nhung" class="cuoc"/);
  });
});
