import { mount } from '@vue/test-utils';
import { nextTick } from 'vue';
import { beforeEach, describe, expect, it } from 'vitest';
import TopBar from '@/components/TopBar.vue';

/**
 * Mẹo "Bấm vào đây để xem bạn đứng thứ mấy" chỉ hiện ở TRANG CHỦ TRỐNG (tự chơi thử 11.12.2026: mẹo đã bật thì ở mãi,
 * đè lên đầu màn Online và lên popup thách đấu).
 */
const cho = async (): Promise<void> => { await nextTick(); await new Promise((r) => setTimeout(r, 0)); await nextTick(); };
beforeEach(() => { localStorage.clear(); document.body.innerHTML = ''; });

describe('mẹo xếp hạng không đè màn khác', () => {
  const dung = () => mount(TopBar, { attachTo: document.body, props: { account: true, totalScore: 500, dungYen: false, trongVan: false, bxhMo: false } as never });

  it('hiện ở trang chủ, ẩn khi rời trang chủ, hiện lại khi về', async () => {
    const w = dung(); await cho();
    expect(w.find('.meo-xu').exists()).toBe(true);
    await w.setProps({ dungYen: true } as never); await cho();
    expect(w.find('.meo-xu').exists()).toBe(false);
    await w.setProps({ dungYen: false } as never); await cho();
    expect(w.find('.meo-xu').exists()).toBe(true);
    w.unmount();
  });

  it('ẩn khi có hộp thoại aria-modal mở, hiện lại khi đóng', async () => {
    const w = dung(); await cho();
    expect(w.find('.meo-xu').exists()).toBe(true);
    const hop = document.createElement('div'); hop.setAttribute('aria-modal', 'true'); document.body.appendChild(hop);
    await cho();
    expect(w.find('.meo-xu').exists()).toBe(false);
    hop.remove(); await cho();
    expect(w.find('.meo-xu').exists()).toBe(true);
    w.unmount();
  });
});
