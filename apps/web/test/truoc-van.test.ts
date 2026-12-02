import { describe, expect, it } from 'vitest';
import { campaignSpec, type GameConfig } from '@mm/engine';
import { thongTinTruocVan } from '../src/lib/truoc-van';

const cfg = (x: Partial<GameConfig>): GameConfig => ({ mode: 'classic', cols: 4, rows: 4, symbols: [], seed: 1, ...x });

describe('tấm Trước khi vào màn', () => {
  it('chỉ hiện ô của điều kiện ván CÓ (giờ, mạng, xem trước, xáo) + luôn có số lá', () => {
    const a = thongTinTruocVan({ cfg: cfg({}), kieu: 'nhanh' });
    expect(a.o.map((o) => o.ic)).toEqual(['la']);
    const b = thongTinTruocVan({ cfg: cfg({ timeLimit: 60, lives: 3, peekMs: 2000, shuffleCount: 2 }), kieu: 'nhanh' });
    expect(b.o.map((o) => o.ic)).toEqual(['gio', 'tim', 'mat', 'xao', 'la']);
  });
  it('thẻ đặc biệt theo powers; không có tỉ lệ thì không có', () => {
    expect(thongTinTruocVan({ cfg: cfg({ powers: ['bomb'] }), kieu: 'ttn' }).dacBiet).toEqual([]);
    const c = thongTinTruocVan({ cfg: cfg({ specialRate: 0.3, powers: ['bomb', 'eye'] }), kieu: 'nhanh' });
    expect(c.dacBiet.map((d) => d.power)).toEqual(['bomb']);   // mắt thần không cần giải thích
  });
  it('chiến dịch có mốc sao, đấu máy có thẻ đối thủ', () => {
    const lv = campaignSpec(12);
    const d = thongTinTruocVan({ cfg: cfg({ mode: 'campaign' }), kieu: 'chien_dich', level: lv });
    expect(d.sao?.length).toBeGreaterThanOrEqual(2);
    const e = thongTinTruocVan({ cfg: cfg({}), kieu: 'may', bot: 'hard' });
    expect(e.may).toMatchObject({ bac: 3, tong: 5 });
  });
});
