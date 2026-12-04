import { describe, expect, it } from 'vitest';
import { MemoryGame } from '../src/game.js';
import { GhiVan, NUOC, apNuoc, dungVan, laNuoc, type KhoiDauVan, type NuocVan } from '../src/phat-lai.js';
import { Rng } from '../src/rng.js';
import type { GameConfig } from '../src/types.js';
import { SYMBOLS } from './helpers.js';

/**
 * XEM VÁN BẰNG SỰ KIỆN — RỦI RO SỐ MỘT LÀ TÍNH TẤT ĐỊNH (04.12.2026). Người xem dựng lại engine từ seed + config rồi phát
 * lại nhật ký nước đi; mọi con số (điểm, chuỗi, mạng, đồng hồ, xáo thẻ, thẻ đặc biệt) phải KHỚP TỪNG BYTE với máy người chơi.
 *
 * Mô phỏng y vòng rAF của useGameSession: khung hình cách nhau thất thường 5–45 ms, mỗi khung một `tick`, thỉnh thoảng lật
 * (có cả lật bậy: ô đã ghép, ô đang mở, bấm lúc bàn khoá), tạm dừng / chạy tiếp. So `snapshot()` của bản phát lại với bản
 * gốc SAU MỖI NƯỚC, và chứng minh mọi lời gọi KHÔNG được ghi thật sự không đổi gì (nếu không, `dauVet` thiếu trường).
 */
const T0 = 1_764_806_400_000;

interface KetQuaMoPhong { dau: KhoiDauVan; nuoc: NuocVan[]; chup: string[]; goc: MemoryGame }

function moPhong(o: { cfg?: GameConfig; goc?: MemoryGame; seed: number; khung?: number; khon?: number; cd?: number; dung?: number }): KetQuaMoPhong {
  const r = new Rng(o.seed);
  const g = o.goc ?? new MemoryGame(o.cfg!);
  let now = T0;
  const ghi = new GhiVan(T0);
  const chup: string[] = [];
  const dau: KhoiDauVan = { id: 'v1', t0: T0, ...(o.goc ? { snap: o.goc.snapshot() } : { cfg: g.config }), ...(o.cd ? { cd: o.cd } : {}) };
  let dangDung = false;
  /** Gọi qua bộ ghi; lời gọi không được ghi thì trạng thái PHẢI y nguyên. */
  const goi = (loai: (typeof NUOC)[keyof typeof NUOC], o2?: number): void => {
    const truoc = g.snapshot();
    const n = ghi.nuoc.length;
    ghi.chay(g, loai, now, o2);
    if (ghi.nuoc.length > n) chup.push(g.snapshot());
    else expect(g.snapshot(), `lời gọi ${loai} không ghi mà trạng thái đổi — dauVet() thiếu trường`).toBe(truoc);
  };
  // Đếm ngược (Chớp nhoáng / nhiều người): engine chưa chạy, rồi start đúng lúc hết đếm
  if (o.cd) { now += o.cd; goi(NUOC.batDau); }
  else if (!o.goc) goi(NUOC.batDau);
  const khung = o.khung ?? 6000;
  for (let i = 0; i < khung && !g.finished; i++) {
    now += 5 + r.int(41);
    if (dangDung) {
      if (r.next() < 0.02) { goi(NUOC.chay); dangDung = false; }
      continue;
    }
    if (r.next() < (o.dung ?? 0.002)) { goi(NUOC.dung); dangDung = true; continue; }
    goi(NUOC.nhip);
    if (r.next() < 0.12) {
      // "Khôn": biết đôi của lá đang mở (đẩy ván tới đích, có cả thưởng thời gian); không thì bấm bừa, kể cả ô bậy
      let o2 = r.int(g.cards.length);
      const mo = g.selection[0];
      if (mo !== undefined && r.next() < (o.khon ?? 0.4)) {
        const doi = g.cards.find((c) => c.index !== mo && !c.blank && c.pairId === g.cards[mo]!.pairId);
        if (doi) o2 = doi.index;
      }
      goi(NUOC.lat, o2);
    }
  }
  return { dau, nuoc: ghi.nuoc, chup, goc: g };
}

/** Phát lại qua JSON (như qua mạng + Redis) và so ảnh chụp sau từng nước. */
function phatLaiVaSo(k: KetQuaMoPhong): MemoryGame {
  const dau = JSON.parse(JSON.stringify(k.dau)) as KhoiDauVan;
  const nuoc = JSON.parse(JSON.stringify(k.nuoc)) as NuocVan[];
  const g = dungVan(dau);
  expect(nuoc.length).toBeGreaterThan(0);
  nuoc.forEach((n, i) => {
    expect(laNuoc(n)).toBe(true);
    expect(n[0]).toBe(i + 1);
    apNuoc(g, n, dau.t0);
    expect(g.snapshot(), `lệch ở nước #${n[0]} ${JSON.stringify(n)}`).toBe(k.chup[i]);
  });
  expect(g.snapshot()).toBe(k.goc.snapshot());
  return g;
}

const CO_BAN: Omit<GameConfig, 'seed'> = { mode: 'classic', cols: 4, rows: 4, symbols: SYMBOLS };
const CAU_HINH: [string, Omit<GameConfig, 'seed'>, { cd?: number; khon?: number }?][] = [
  ['cổ điển 4×4', CO_BAN],
  ['đua giờ + thẻ đặc biệt + xáo thẻ', { ...CO_BAN, mode: 'time', cols: 6, rows: 4, timeLimit: 45, specialRate: 0.6, shuffleCount: 3 }],
  ['sinh tồn + Chớp nhoáng (hé bài, đếm ngược) + xáo dày', { ...CO_BAN, mode: 'survival', cols: 6, rows: 6, lives: 3, peekMs: 3000, shuffleCount: 6 }, { cd: 3000 }],
  ['giới hạn nước', { ...CO_BAN, cols: 5, rows: 4, moveLimit: 14 }],
  ['hết giờ (đua giờ ngắn, bấm bừa)', { ...CO_BAN, mode: 'time', cols: 6, rows: 6, timeLimit: 8 }, { khon: 0 }],
  ['luật của ngày: chỉ thẻ Tráo + mắt thần, sao theo lỗi', { ...CO_BAN, cols: 6, rows: 4, specialRate: 1, powers: ['swap', 'eye'], starMisses: [6, 2] }],
  ['bàn lẻ ô (3×3, 4 cặp)', { ...CO_BAN, cols: 3, rows: 3, pairs: 4 }],
  ['đấu máy: hai người, đồng hồ lượt, đóng băng', { ...CO_BAN, cols: 6, rows: 4, players: [{ id: 'p1', name: 'An' }, { id: 'bot', name: 'Máy' }], turnLimit: 6, specialRate: 0.5 }, { cd: 3000 }],
  ['ba người cùng máy + xáo thẻ + mạng', { ...CO_BAN, cols: 6, rows: 5, players: [{ id: 'p1', name: 'A' }, { id: 'p2', name: 'B' }, { id: 'bot2', name: 'C' }], lives: 4, shuffleCount: 4 }]
];

describe('phát lại ván từ seed + nhật ký nước đi (xem ván bằng sự kiện)', () => {
  for (const [ten, cfg, them] of CAU_HINH) {
    for (const seed of [7, 4242, 990_001]) {
      it(`${ten} — seed ${seed}`, () => {
        const k = moPhong({ cfg: { ...cfg, seed }, seed: seed + 1, cd: them?.cd, khon: them?.khon });
        phatLaiVaSo(k);
      });
    }
  }

  it('ván nào cũng tới được kết cục, và kết cục khớp (điểm thưởng thời gian, sao)', () => {
    let xong = 0;
    for (const [, cfg, them] of CAU_HINH) {
      const k = moPhong({ cfg: { ...cfg, seed: 31 }, seed: 32, khung: 20_000, khon: them?.khon ?? 0.7, cd: them?.cd });
      const g = phatLaiVaSo(k);
      if (g.finished) { xong++; expect(JSON.stringify(g.summary())).toBe(JSON.stringify(k.goc.summary())); }
    }
    expect(xong).toBeGreaterThanOrEqual(CAU_HINH.length - 1);
  });

  it('tạm dừng dày (chuyển app liên tục) vẫn khớp từng nước', () => {
    phatLaiVaSo(moPhong({ cfg: { ...CO_BAN, mode: 'time', cols: 6, rows: 4, timeLimit: 60, peekMs: 2000, seed: 5 }, seed: 6, dung: 0.05, cd: 3000 }));
  });

  it('ván KHÔI PHỤC sau F5 (không còn seed nào dựng lại phần đã chơi): khởi đầu bằng ảnh chụp', () => {
    const truoc = moPhong({ cfg: { ...CO_BAN, cols: 6, rows: 4, specialRate: 0.5, shuffleCount: 3, lives: 5, seed: 77 }, seed: 78, khung: 300 });
    expect(truoc.goc.finished).toBe(false);
    const khoiPhuc = MemoryGame.restore(truoc.goc.snapshot());
    phatLaiVaSo(moPhong({ goc: khoiPhuc, seed: 79 }));
  });

  it('nhịp rỗng (khung hình không có gì xảy ra) KHÔNG thành nước — nhật ký gọn', () => {
    const k = moPhong({ cfg: { ...CO_BAN, seed: 3 }, seed: 4, khung: 3000 });
    const nhip = k.nuoc.filter((n) => n[1] === NUOC.nhip).length;
    const lat = k.nuoc.filter((n) => n[1] === NUOC.lat).length;
    // Nhịp có tác dụng ≈ số lần úp lại thẻ sai — cùng cỡ số nước lật, không phải hàng nghìn khung hình
    expect(nhip).toBeLessThanOrEqual(lat);
  });

  it('laNuoc chặn dữ liệu bậy', () => {
    for (const x of [null, [], [0, 2, 5], [1, 9, 5], [1, 2, 'a'], [1, 2, 3, 1.5], [1, 2, 3, 4, 5], { 0: 1 }]) expect(laNuoc(x)).toBe(false);
    expect(laNuoc([1, 2, 30, 4])).toBe(true);
    expect(laNuoc([2, 1, 50])).toBe(true);
  });
});
