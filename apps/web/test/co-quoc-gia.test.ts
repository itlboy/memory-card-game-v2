import { mount } from '@vue/test-utils';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it, vi } from 'vitest';

/** CỜ QUỐC GIA cạnh người chơi (09.12.2026, mockup duyệt https://claude.ai/artifact/2gZ8wdkdHxupjANCMkqqQg). */
const doc = (f: string): string => readFileSync(resolve(process.cwd(), f), 'utf8');

describe('cờ quốc gia', () => {
  it('engine: chỉ nhận mã ISO hai chữ, bỏ mã giả của Cloudflare', async () => {
    const { maNuoc } = await import('@mm/engine');
    expect(maNuoc('VN')).toBe('VN');
    expect(maNuoc(' mx ')).toBe('MX');
    for (const x of ['', 'XX', 'T1', 'EU', 'A1', 'VNM', 'V1', null, 7, '<b>']) expect(maNuoc(x), String(x)).toBeUndefined();
  });

  it('mã nước → emoji cờ (tên file ảnh Noto có sẵn)', async () => {
    const { coEmoji } = await import('@/lib/co-quoc-gia');
    expect(coEmoji('VN')).toBe('🇻🇳');
    expect(coEmoji('us')).toBe('🇺🇸');
  });

  it('CoNuoc: vẽ ảnh cờ + tên nước cho trình đọc màn hình; mã lạ không vẽ; `goc` bám góc dưới trái avatar', async () => {
    const CoNuoc = (await import('@/components/CoNuoc.vue')).default;
    const w = mount(CoNuoc, { props: { qg: 'VN', goc: true } });
    expect(w.find('img').attributes('src')).toMatch(/1f1fb-1f1f3\.webp$/);
    expect(w.find('.co-nuoc').classes()).toContain('goc');
    expect(w.find('.co-nuoc').attributes('aria-label')).toBeTruthy();
    for (const qg of ['', 'XYZ', undefined, null]) expect(mount(CoNuoc, { props: { qg } }).find('.co-nuoc').exists()).toBe(false);
    const css = doc('src/components/CoNuoc.vue');
    expect(css).toMatch(/\.co-nuoc\.goc \{[^}]*inset-inline-start:[^}]*bottom:/);
  });

  it('công tắc "Hiện cờ nước tôi": mặc định hiện, tắt thì nhớ', async () => {
    localStorage.clear();
    vi.resetModules();
    const m = await import('@/lib/co-quoc-gia');
    expect(m.anCo.value).toBe(false);
    m.datAnCo(true);
    expect(localStorage.getItem('mm.anCo')).toBe('1');
    vi.resetModules();
    expect((await import('@/lib/co-quoc-gia')).anCo.value).toBe(true);
  });

  it('đường đi: nước do SERVER đọc từ header (xoá giá trị client gửi), app chỉ gửi có ẩn hay không', () => {
    expect(doc('src/composables/useOnlineRoom.ts')).toContain("if (anCo.value) params.set('anco', '1');");
    const node = doc('../node-server/src/index.ts');
    expect(node).toContain("url.searchParams.delete('_qg');");
    expect(node).toContain("req.headers['cf-ipcountry']");
    expect(doc('../server/src/index.ts')).toContain("forward.searchParams.delete('_qg');");
    const room = doc('../server/src/room.ts');
    expect(room).toContain("url.searchParams.get('anco') === '1' ? undefined : maNuoc(url.searchParams.get('_qg'))");
    expect(room.match(/\.\.\.\(p\.qg \? \{ qg: p\.qg \} : \{\}\)/g)).toHaveLength(2);
    const tk = doc('../node-server/src/taikhoan.ts');
    expect(tk).toContain("than?.anCo === true ? '' : (maNuoc(req.headers['cf-ipcountry']) ?? null)");
    expect(tk).toContain('COALESCE(u.qg, g.qg) AS qg');
  });

  it('hiện ở: chip trong ván + phòng chờ = góc avatar; bảng xếp hạng = sau tên', () => {
    expect(doc('src/components/DaiNguoiChoi.vue').match(/<CoNuoc :qg="\w+\.qg" goc \/>/g)).toHaveLength(4);
    expect(doc('src/components/OnlineGame.vue').match(/<CoNuoc :qg="qgCua\(/g)).toHaveLength(1);
    expect(doc('src/components/OnlineScreen.vue').match(/<CoNuoc :qg="p\.qg"/g)).toHaveLength(2);
    expect(doc('src/components/BangXepHang.vue').match(/<CoNuoc :qg=/g)).toHaveLength(5);   // + danh sách tìm (11.12.2026); 12.12.2026 bỏ bục
  });
});
