import { describe, expect, it } from 'vitest';
import { MemoryGame } from '../src/game.js';
import type { Power } from '../src/types.js';
import { SYMBOLS } from './helpers.js';

/* `GameConfig.powers` (01.12.2026, chủ dự án duyệt mockup luật của ngày — artifact VpBA7GrSyguKMH1WHuqn1c): chọn RIÊNG
 * loại thẻ đặc biệt cho Thử thách hôm nay. Thiếu / rỗng thì như cũ. */
describe('GameConfig.powers — chỉ những loại thẻ được chọn', () => {
  const lay = (powers: Power[] | undefined, seed: number): Power[] => new MemoryGame({
    mode: 'classic', cols: 4, rows: 5, symbols: SYMBOLS, seed, specialRate: 0.4, powers
  }).cards.flatMap((c) => (c.power ? [c.power] : []));

  it('chỉ bom · chỉ tráo · ×2 + mắt thần', () => {
    for (let seed = 1; seed < 40; seed++) {
      expect(lay(['bomb'], seed).every((p) => p === 'bomb')).toBe(true);
      expect(lay(['bomb'], seed).length).toBeGreaterThan(0);
      expect(lay(['swap'], seed).every((p) => p === 'swap')).toBe(true);
      expect(lay(['x2', 'eye'], seed).every((p) => p === 'x2' || p === 'eye')).toBe(true);
    }
    expect(Array.from({ length: 40 }, (_, i) => lay(['x2', 'eye'], i + 1)).flat()).toContain('eye');
  });

  it('thiếu / rỗng = như cũ (cùng seed ra cùng bàn, chơi đơn không có đóng băng)', () => {
    for (let seed = 1; seed < 20; seed++) {
      expect(lay([], seed)).toEqual(lay(undefined, seed));
      expect(lay(undefined, seed).includes('freeze')).toBe(false);
    }
  });
});
