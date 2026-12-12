import { describe, expect, it } from 'vitest';
import { configFromOptions, DEFAULT_OPTIONS, type GameConfig } from '@mm/engine';
import { thongTinTruocVan } from '../src/lib/truoc-van';

/** Tấm giới thiệu trước ván thách / online (11.12.2026, mockup duyệt JxNXPFtTahNRpw6wSjLXnL). */
describe('tấm giới thiệu thách đấu + online', () => {
  const cfg: GameConfig = { mode: 'classic', cols: 4, rows: 4, pairs: 8, symbols: [], seed: 1, lives: 6 };
  it('người thách: hai mặt + VS, nút phụ Đổi bàn', () => {
    const tt = thongTinTruocVan({ cfg, kieu: 'thach', thach: { vai: 'tao', toi: { mat: '🐧' }, doi: [{ ten: 'Minh', mat: '🦊' }] } });
    expect(tt.kieu).toBe('thach');
    expect(tt.vs).toBe(true);
    expect(tt.mat).toHaveLength(2);
    expect(tt.ten).toBe('Chơi phần của bạn');   // 12.12.2026: thay "Đặt mốc cho …"
  });
  it('người nhận: KHÔNG lộ xu của người thách trước khi chơi (12.12.2026)', () => {
    const tt = thongTinTruocVan({ cfg, kieu: 'thach', thach: { vai: 'nhan', toi: { mat: '🦊' }, doi: [{ ten: 'Kiên', mat: '🐧' }], moc: { xu: 870, ms: 15900 } } });
    expect(tt.o.some((x) => x.ic === 'xu')).toBe(false);
    expect(tt.ten).toBe('Chơi phần của bạn');
  });
  it('link: không VS, chỉ mặt mình', () => {
    const tt = thongTinTruocVan({ cfg, kieu: 'thach', thach: { vai: 'tao', toi: { mat: '🐧' }, doi: [], link: true } });
    expect(tt.vs).toBe(false);
    expect(tt.mat).toHaveLength(1);
  });
  it('online: có dòng giờ mỗi lượt, không nút phụ', () => {
    const c = configFromOptions({ options: DEFAULT_OPTIONS, level: 5, symbols: [], seed: 0, players: [{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }] });
    const tt = thongTinTruocVan({ cfg: c, kieu: 'online', online: { nguoi: [{ mat: '🐧' }, { mat: '🦊' }], diTruoc: 'A' } });
    expect(tt.o.some((x) => x.ic === 'luot')).toBe(true);
    expect(tt.phu).toBe('');
  });
});
