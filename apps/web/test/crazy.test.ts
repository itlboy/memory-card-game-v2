import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';

/** CRAZYGAMES SDK (09.12.2026): nửa phía game (lib/crazy.ts) + cầu ở trang vỏ (tools/dong-goi-fb.mjs). */
const doc = (f: string): string => readFileSync(resolve(process.cwd(), f), 'utf8');
const nap = async () => {
  vi.resetModules();
  vi.stubEnv('VITE_NEN', 'cong');
  vi.stubEnv('VITE_CONG', 'crazygames');
  return import('@/lib/crazy');
};
const tin = (data: unknown, origin = location.origin, source: MessageEventSource | null = window): void => {
  window.dispatchEvent(new MessageEvent('message', { data, origin, source }));
};
afterEach(() => { vi.unstubAllEnvs(); });

describe('CrazyGames — phía game', () => {
  it('chỉ bật ở bản cổng crazygames', async () => {
    vi.resetModules();
    expect((await import('@/lib/crazy')).laCrazy).toBe(false);
    expect((await nap()).laCrazy).toBe(true);
  });

  it('nhận trạng thái từ vỏ: tắt tiếng, tắt chat, tên, link mời / vào thẳng phòng', async () => {
    const m = await nap();
    tin({ cg: 1, t: 'trang-thai', muteAudio: true, disableChat: true, ten: '  CrazyFox_123  ', moi: '482193' });
    expect(m.cg.muteAudio).toBe(true);
    expect(m.cg.disableChat).toBe(true);
    expect(m.cg.ten).toBe('CrazyFox_123');
    expect(m.phongDuocMoi.value).toBe('482193');
    expect(m.taoPhongNgay.value).toBe(false);   // có lời mời thì không tạo phòng mới
    tin({ cg: 1, t: 'cai-dat', muteAudio: false, disableChat: false });
    expect(m.cg.muteAudio).toBe(false);
    tin({ cg: 1, t: 'trang-thai', instant: true });
    expect(m.taoPhongNgay.value).toBe(true);
    tin({ cg: 1, t: 'vao-phong', ma: '123456' });
    expect(m.phongDuocMoi.value).toBe('123456');
  });

  it('bỏ qua tin giả: khác tên miền, khác khung, mã phòng sai', async () => {
    const m = await nap();
    tin({ cg: 1, t: 'cai-dat', muteAudio: true }, 'https://evil.example');
    tin({ cg: 1, t: 'cai-dat', muteAudio: true }, location.origin, null);
    tin({ cg: 1, t: 'vao-phong', ma: '12ab' });
    tin({ t: 'cai-dat', muteAudio: true });
    expect(m.cg.muteAudio).toBe(false);
    expect(m.phongDuocMoi.value).toBe(null);
  });

  it('nối vào app: tắt tiếng đè nút âm thanh, gameplay theo trongVan, phòng → updateRoom/leftRoom, ẩn chat', () => {
    const app = doc('src/App.vue');
    expect(app).toContain("sfx.enabled = soundLevel.value !== 'off' && !cg.muteAudio;");
    expect(app).toContain("if (!nhacBat.value || soundLevel.value === 'off' || cg.muteAudio) nhac.dung();");
    expect(app).toContain('watch(dangChoiThat, (v) => baoGameplay(v), { immediate: true });');
    expect(app).toMatch(/session\.paused\.value \|\| !!session\.game\.value\?\.finished/);
    const on = doc('src/components/OnlineScreen.vue');
    expect(on).toContain('if (laCrazy) return linkCg.value;');
    expect(on).toContain('onUnmounted(() => baoPhong(null));');
    expect(on).toContain('<EmojiDock v-if="!cg.disableChat" :o="o" />');
    expect(doc('src/components/KhungOnline.vue')).toContain('<EmojiDock v-if="!cg.disableChat" :o="o" />');
    expect(on).toMatch(/if \(\(thachCho\.value \|\| props\.taoNgay\) && !invited\.value\)/);
  });

  it('trang vỏ: SDK v3, chờ init có hạn, lưu tiến độ qua Data module, KHÔNG quảng cáo; CSP chỉ cho CrazyGames đóng khung', () => {
    const vo = doc('../../tools/dong-goi-fb.mjs');
    expect(vo).toContain("s.src = 'https://sdk.crazygames.com/crazygames-sdk-v3.js';");
    expect(vo).toContain('var hen = setTimeout(nap, 2500);');
    expect(vo).toContain("S.environment !== 'crazygames' && S.environment !== 'local'");
    expect(vo).toContain('sdk.data.setItem(KHOA');
    expect(vo).toContain('sdk.game.updateRoom(');
    expect(vo).not.toMatch(/requestAd|requestBanner/);   // chủ dự án 09.12.2026: không quảng cáo
    expect(doc('public/_headers')).toMatch(/\/cong\/crazygames\/\*\n\s+Content-Security-Policy: frame-ancestors 'self' https:\/\/crazygames\.com \*\.crazygames\.com capacitor:\/\/\*\.crazygames\.com/);
  });
});
