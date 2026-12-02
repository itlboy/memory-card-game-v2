import { mount } from '@vue/test-utils';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';

/**
 * BẢNG CHỌN NHẠC NỀN (26.11.2026) — chủ dự án: "nhạc nền bấm vào tôi cũng muốn ra trang settings giống như hình nền để
 * người dùng chọn các bản premium", và "tính năng premium nào cần có dấu premium… ngay cả người dùng premium — để họ
 * hiểu quyền lợi của mình".
 */
const nap = async (premium: boolean) => {
  localStorage.clear();
  if (premium) localStorage.setItem('mm.premium', '1');
  const { vi } = await import('vitest');
  vi.resetModules();
  const ChonNhac = (await import('@/components/ChonNhac.vue')).default;
  const pm = await import('@/lib/premium');
  const w = mount(ChonNhac, { props: { nhac: true, bai: 'dem' }, attachTo: document.body });
  return { w, pm };
};
/** Thứ tự bấm được trong bảng: Tắt · Ngẫu nhiên · 9 bài (3 thường rồi 6 Premium). */
const dong = (w: Awaited<ReturnType<typeof nap>>['w']) => w.findAll('.cn-ds .dong, .cn-ds .o-bai');

beforeEach(() => { document.body.innerHTML = ''; });

describe('bảng chọn nhạc nền', () => {
  it('bày ĐỦ Tắt + Ngẫu nhiên + 9 bài, bài đang phát có dấu ✓, tên bài không lặp chữ "Nhạc nền:"', async () => {
    const { w } = await nap(false);
    expect(dong(w)).toHaveLength(11);   // Tắt · Ngẫu nhiên · 9 bài
    expect(dong(w)[3]!.attributes('aria-checked')).toBe('true');
    expect(dong(w)[3]!.find('.dang').exists()).toBe(true);
    expect(dong(w)[2]!.find('b').text(), 'không lặp "Nhạc nền:", không kèm tên nhạc cụ trong ngoặc').toBe('Vui');
    w.unmount();
  });

  it('chưa có Premium: bấm bài thường thì đổi nhạc; bấm bài khoá thì ĐÓNG bảng và mở bảng Premium, KHÔNG đổi nhạc', async () => {
    const { w, pm } = await nap(false);
    await dong(w)[2]!.trigger('click');
    expect(w.emitted('chon')).toEqual([['keo']]);
    await dong(w)[5]!.trigger('click');
    expect(w.emitted('chon')).toHaveLength(1);
    expect(w.emitted('close')).toHaveLength(1);
    expect(pm.yeuCauPremium.value?.tu).toBe('nhac');
    w.unmount();
  });

  it('ĐÃ có Premium: bài Premium chọn được và VẪN đeo vương miện', async () => {
    const { w } = await nap(true);
    expect(dong(w).filter((d) => d.find('.vm').exists())).toHaveLength(6);
    await dong(w)[6]!.trigger('click');
    expect(w.emitted('chon')).toEqual([['chuong']]);
    expect(w.emitted('close')).toBeUndefined();
    expect(w.find('.cn-chu').exists(), 'dòng giải thích vương miện hiện cho cả người đã có Premium').toBe(true);
    w.unmount();
  });

  it('bấm "Tắt" thì tắt nhạc', async () => {
    const { w } = await nap(false);
    await dong(w)[0]!.trigger('click');
    expect(w.emitted('chon')).toEqual([['off']]);
    w.unmount();
  });
});

describe('dấu Premium hiện cho cả người đã có Premium', () => {
  const doc = (f: string): string => readFileSync(resolve(process.cwd(), 'src/components', f), 'utf8');
  it('hình nền: tiêu đề nhóm "👑 Premium" luôn hiện (cả người đã có Premium), vương miện từng ô chỉ khi chưa có', () => {
    // 03.12.2026 bảng gọn ("không bị thừa"): vương miện lặp trên 9 ô + dòng ghi chú cuối → MỘT tiêu đề nhóm luôn hiện
    const s = doc('ChonHinhNen.vue');
    expect(s).toMatch(/<span class="nhom-ten"><Crown /);
    expect(s).toContain(`<span v-if="!daMuaPremium" class="vm"`);
  });
  it('menu: dòng Hình nền và Nhạc nền luôn đeo vương miện', () => {
    const s = doc('TopBar.vue');
    expect(s.match(/<Crown class="vm-nho"/g)).toHaveLength(2);
    expect(s).not.toMatch(/<Crown v-if="moiNangCap" class="vm-nho"/);
  });
  it('bộ hình: bộ Premium đã mở vẫn có vương miện', () => {
    expect(doc('ThemePicker.vue')).toContain('v-if="x.premium && choiDuoc(x)" class="tick prem cua-minh"');
  });
});
