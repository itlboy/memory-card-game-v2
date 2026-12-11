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
  it('phòng chơi thường KHÔNG có thách đấu (tách riêng, 11.12.2026)', () => {
    const on = readFileSync(resolve(__dirname, '../src/components/OnlineScreen.vue'), 'utf8');
    expect(on).not.toMatch(/banThach|choiSau|thach-gui/);
    const mo = readFileSync(resolve(__dirname, '../src/components/MoiOnline.vue'), 'utf8');
    expect(mo).not.toMatch(/ThachMoi/);
  });
  it('chơi xong ván link không văng ra trang chủ: mở tab Thách đấu', () => {
    const app = readFileSync(resolve(__dirname, '../src/App.vue'), 'utf8');
    expect(app).toMatch(/moTabThach\(\);\n\s+thachLink\.value = \{ ma: r\.ma, moi: true \}/);
  });
  it('chơi sau không cược: không phí, không thưởng', () => {
    expect(KHONG_CUOC).toBeLessThan(0);
    expect(phiMoiNguoi(KHONG_CUOC)).toBe(0);
    expect(xuThang(KHONG_CUOC)).toBe(0);
  });
  it('Thách mới: đổi bàn như phòng (ChonBanThach), thẻ đặc biệt khoá, Tìm Thẻ để sau', () => {
    const tm = readFileSync(resolve(__dirname, '../src/components/ThachMoi.vue'), 'utf8');
    expect(tm).toMatch(/<ChonBanThach v-if="moBan"/);
    expect(tm).not.toMatch(/v-for="n in THACH\.SO_THE"/);
    expect(tm).toMatch(/special: 0/);
    expect(tm).toMatch(/@click="bamTimThe"/);
    const cb = readFileSync(resolve(__dirname, '../src/components/ChonBanThach.vue'), 'utf8');
    expect(cb).toMatch(/Exclude<OptionKey, 'special'>/);
  });
  it('người nhận thấy tấm giới thiệu TRƯỚC khi nhận bàn (/nhan tính giờ)', () => {
    const app = readFileSync(resolve(__dirname, '../src/App.vue'), 'utf8');
    const i = app.indexOf('function dauThachDau(');
    const j = app.indexOf('async function dauThachDauThat(');
    expect(i).toBeGreaterThan(0);
    expect(j).toBeGreaterThan(i);
    const than = app.slice(i, j);
    expect(than).toMatch(/hoiTruocVan\(/);
    expect(than).not.toMatch(/nhanThach\(/);
  });
  it('online: tấm giới thiệu thay số đếm ngược chỉ khi debug', () => {
    const og = readFileSync(resolve(__dirname, '../src/components/OnlineGame.vue'), 'utf8');
    expect(og).toMatch(/if \(!dangDebug\.value \|\| o\.countdownLeft\.value === null/);
  });
});
