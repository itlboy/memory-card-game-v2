import { describe, expect, it } from 'vitest';
import { campaignSpec, type GameConfig } from '@mm/engine';
import { thongTinTruocVan } from '../src/lib/truoc-van';

const cfg = (x: Partial<GameConfig>): GameConfig => ({ mode: 'classic', cols: 4, rows: 4, symbols: [], seed: 1, ...x });

describe('tấm Trước khi vào màn', () => {
  it('luôn đủ Số thẻ · Mạng · Thời gian (không áp = Không giới hạn); xem trước, xáo chỉ khi có', () => {
    const a = thongTinTruocVan({ cfg: cfg({}), kieu: 'nhanh' });
    expect(a.o.map((o) => o.ic)).toEqual(['la', 'tim', 'gio']);
    expect(a.o.filter((o) => o.vo).map((o) => o.ic)).toEqual(['tim', 'gio']);
    expect(a.o[1]!.v).toBe(a.o[2]!.v);   // cùng chữ "Không giới hạn"
    const b = thongTinTruocVan({ cfg: cfg({ timeLimit: 60, lives: 3, peekMs: 2000, shuffleCount: 2 }), kieu: 'nhanh' });
    expect(b.o.map((o) => o.ic)).toEqual(['la', 'tim', 'gio', 'mat', 'xao']);
    expect(b.o.some((o) => o.vo)).toBe(false);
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
