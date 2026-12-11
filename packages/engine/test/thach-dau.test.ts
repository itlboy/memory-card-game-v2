import { describe, expect, it } from 'vitest';
import { MemoryGame } from '../src/game.js';
import { GhiVan, NUOC, type KhoiDauVan } from '../src/phat-lai.js';
import { THACH, capTaiMoc, cauHinhThachDuoc, cuaSoHang, phatLaiThach, soThach, xuTaiMoc } from '../src/thach-dau.js';
import type { GameConfig } from '../src/types.js';
import { SYMBOLS } from './helpers.js';

const T0 = 1_765_000_000_000;
const cfg = (seed: number, pairs = 6): GameConfig => ({ mode: 'classic', cols: 3, rows: 4, symbols: SYMBOLS, seed, pairs });

/** Người chơi giả: mỗi cặp lật sai `sai` lần trước (lá chưa ghép khác cặp) rồi lật đúng; có thể tạm dừng giữa ván. */
function choi(c: GameConfig, nhip = 700, dung = 0, sai = 1): { dau: KhoiDauVan; nuoc: GhiVan['nuoc']; g: MemoryGame } {
  const g = new MemoryGame(c);
  const ghi = new GhiVan(T0);
  let now = T0;
  ghi.chay(g, NUOC.batDau, now);
  const lat = (o: number): void => { now += nhip; ghi.chay(g, NUOC.nhip, now); ghi.chay(g, NUOC.lat, now, o); };
  const nghi = (): void => { now += 1500; ghi.chay(g, NUOC.nhip, now); };
  let k = 0;
  while (!g.finished && k++ < 100) {
    const con = g.cards.filter((x) => !g.isMatched(x.index) && !x.blank);
    const a = con[0]!;
    for (let i = 0; i < sai; i++) {
      const b = con.find((x) => x.pairId !== a.pairId);
      if (!b) break;
      lat(a.index); lat(b.index); nghi();
    }
    if (dung && k === 2) { ghi.chay(g, NUOC.dung, now); now += dung; ghi.chay(g, NUOC.chay, now); }
    lat(a.index); lat(con.find((x) => x.pairId === a.pairId && x.index !== a.index)!.index); nghi();
  }
  return { dau: { id: 'v', t0: T0, cfg: g.config }, nuoc: ghi.nuoc, g };
}

describe('cửa sổ 10 người quanh hạng', () => {
  it('giữa bảng: 10 trên + 10 dưới', () => expect(cuaSoHang(43, 60)).toEqual({ tu: 33, den: 53 }));
  it('hạng 1: 20 người dưới', () => expect(cuaSoHang(1, 60)).toEqual({ tu: 1, den: 21 }));
  it('hạng 2: 1 trên + 19 dưới', () => expect(cuaSoHang(2, 60)).toEqual({ tu: 1, den: 21 }));
  it('cuối bảng: 20 người trên', () => expect(cuaSoHang(60, 60)).toEqual({ tu: 40, den: 60 }));
  it('bảng nhỏ hơn cửa sổ: cả bảng', () => expect(cuaSoHang(3, 6)).toEqual({ tu: 1, den: 6 }));
  it('luôn đúng 11 hạng (gồm mình) khi bảng đủ', () => {
    for (let h = 1; h <= 30; h++) { const c = cuaSoHang(h, 30); expect(c.den - c.tu).toBe(20); expect(h).toBeGreaterThanOrEqual(c.tu); expect(h).toBeLessThanOrEqual(c.den); }
  });
});

describe('so kết quả', () => {
  const k = (ms: number, luot = 10, diem = 500, xong = true) => ({ ms, luot, diem, xong });
  it('nhiều xu hơn thắng, dù chậm hơn và nhiều lượt hơn', () => { expect(soThach(k(40_000, 20, 900), k(17_000, 8, 800))).toBe(1); expect(soThach(k(17_000, 8, 800), k(40_000, 20, 900))).toBe(-1); });
  it('bằng xu thì xong nhanh hơn thắng', () => { expect(soThach(k(17_000), k(21_000))).toBe(1); });
  it('bằng xu, bằng giờ (cùng 0,1 giây) thì ít lượt hơn thắng', () => { expect(soThach(k(17_020, 9), k(16_990, 11))).toBe(1); });
  it('trùng hết: hoà', () => { expect(soThach(k(17_000, 9), k(17_000, 9))).toBe(0); });
});

describe('phát lại bản ghi', () => {
  it('khớp engine gốc: xong, thời gian, lượt, đủ mốc từng cặp', () => {
    const { dau, nuoc, g } = choi(cfg(11));
    const t = phatLaiThach(dau, nuoc);
    expect(t.xong).toBe(true);
    expect(t.capTong).toBe(6);
    expect(t.moc).toHaveLength(6);
    expect(t.luot).toBe(g.moves);
    expect(t.ms).toBe(Math.round(g.elapsed(T0 + nuoc[nuoc.length - 1]![2]) * 1000));
    expect([...t.moc].sort((a, b) => a - b)).toEqual(t.moc);
    expect(t.moc[5]).toBe(t.ms);
    expect(t.diem).toBe(g.players[0]!.score);
    expect(t.xu[t.xu.length - 1]![1]).toBe(t.diem);
  });
  it('xu theo thời gian: đúng số xu lúc đó', () => {
    const { dau, nuoc } = choi(cfg(9));
    const t = phatLaiThach(dau, nuoc);
    expect(xuTaiMoc(t, -1)).toBe(0);
    expect(xuTaiMoc(t, t.ms)).toBe(t.diem);
    const [m, x] = t.xu[1]!;
    expect(xuTaiMoc(t, m)).toBe(x);
  });
  it('chơi sai nhiều thì ít xu hơn trên cùng bàn', () => {
    const tot = phatLaiThach(...(Object.values(choi(cfg(21), 700, 0, 0)).slice(0, 2) as [KhoiDauVan, never]));
    const te = phatLaiThach(...(Object.values(choi(cfg(21), 700, 0, 2)).slice(0, 2) as [KhoiDauVan, never]));
    expect(tot.diem).toBeGreaterThan(te.diem);
    expect(soThach(tot, te)).toBe(1);
  });
  it('tạm dừng không tính vào thời gian', () => {
    const a = phatLaiThach(...Object.values(choi(cfg(5))).slice(0, 2) as [KhoiDauVan, never]);
    const b = phatLaiThach(...Object.values(choi(cfg(5), 700, 60_000)).slice(0, 2) as [KhoiDauVan, never]);
    expect(b.ms).toBe(a.ms);
  });
  it('mốc cặp theo thời gian', () => {
    const { dau, nuoc } = choi(cfg(3));
    const t = phatLaiThach(dau, nuoc);
    expect(capTaiMoc(t, -1)).toBe(0);
    expect(capTaiMoc(t, t.moc[2]!)).toBe(3);
    expect(capTaiMoc(t, t.ms)).toBe(6);
  });
  it('dữ liệu hỏng bị từ chối', () => {
    const { dau, nuoc } = choi(cfg(4));
    expect(() => phatLaiThach(dau, [nuoc[1]!, nuoc[0]!])).toThrow();
    expect(() => phatLaiThach(dau, [[1, 9, 0] as never])).toThrow();
    const lui = nuoc.map((n) => [...n]) as typeof nuoc;
    lui[3]![2] = -5;
    expect(() => phatLaiThach(dau, lui)).toThrow();
  });
  it('bỏ ngang: không xong', () => {
    const { dau, nuoc } = choi(cfg(8));
    expect(phatLaiThach(dau, nuoc.slice(0, 6)).xong).toBe(false);
  });
});

describe('luật được thách', () => {
  it('một người, không thẻ đặc biệt', () => {
    expect(cauHinhThachDuoc(cfg(1))).toBe(true);
    expect(cauHinhThachDuoc({ ...cfg(1), specialRate: 0.2 })).toBe(false);
    expect(cauHinhThachDuoc({ ...cfg(1), players: [{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }] })).toBe(false);
  });
  it('hằng số đã chốt', () => {
    expect(THACH.PHI).toBe(2000); expect(THACH.THUONG).toBe(5000); expect(THACH.CUA_SO).toBe(20); expect(THACH.HAN_MS).toBe(7 * 86_400_000); expect(THACH.CHO_TOI_DA).toBe(10); expect(THACH.LAN_NGAY).toBe(10); expect(THACH.NGUOI_LAN).toBe(3); expect(THACH.SO_THE).toEqual([16, 20, 30, 42]);
  });
});
