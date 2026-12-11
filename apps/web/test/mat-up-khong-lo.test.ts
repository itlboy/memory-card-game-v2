// LỖ HỔNG GIAN LẬN (tự chơi thử thách đấu 11.12.2026): ký hiệu của mọi lá ÚP nằm sẵn trong DOM (`.face.front` có emoji/ảnh),
// chỉ cần đọc HTML là biết hết bàn — thách đấu có cược xu nên phải bịt. Mặt trước chỉ được dựng khi lá ngửa / đã ghép / hé.
import { describe, expect, it, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import CardTile from '@/components/CardTile.vue';

const props = (o: Record<string, unknown> = {}) => ({
  card: { index: 0, pairId: 1, symbol: '🦊' }, dealOrder: 0, faceUp: false, matched: false, wrong: false,
  peeking: false, disabled: false, pending: false, coAnh: 256, ...o,
});
const lo = (w: ReturnType<typeof mount>): boolean => {
  const f = w.find('.face.front');
  return f.text().includes('🦊') || f.find('img').exists();
};

describe('lá úp không để lộ mặt trong DOM', () => {
  it('úp: mặt trước rỗng, nhãn đọc màn hình cũng không nói ký hiệu', () => {
    const w = mount(CardTile, { props: props() });
    expect(lo(w)).toBe(false);
    expect(w.attributes('aria-label') ?? '').not.toContain('🦊');
  });
  it('ngửa / đã ghép / hé cả bàn: có mặt', () => {
    for (const o of [{ faceUp: true }, { matched: true }, { peeking: true }]) expect(lo(mount(CardTile, { props: props(o) }))).toBe(true);
  });
  it('úp lại: giữ mặt cho hết cú lật rồi mới gỡ', async () => {
    vi.useFakeTimers();
    const w = mount(CardTile, { props: props({ faceUp: true }) });
    await w.setProps({ faceUp: false });
    expect(lo(w)).toBe(true);
    vi.advanceTimersByTime(3000); await w.vm.$nextTick();
    expect(lo(w)).toBe(false);
    vi.useRealTimers();
  });
});
