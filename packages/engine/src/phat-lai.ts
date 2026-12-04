import { MemoryGame } from './game.js';
import type { GameConfig, GameEvent } from './types.js';

/**
 * XEM VÁN BẰNG SỰ KIỆN (04.12.2026, chủ dự án duyệt — thay cách gửi cả bàn 4 lần/giây cho người xem ván chơi một mình).
 *
 * Người chơi gửi MỘT lần "khởi đầu" (seed + GameConfig, hoặc ảnh chụp nếu ván được khôi phục sau F5) rồi từng NƯỚC ĐI có
 * `seq` tăng dần. Người xem dựng lại engine y hệt và phát lại các nước ở đúng mốc ms → điểm, chuỗi, mạng, đồng hồ, xáo thẻ
 * đều tự tính, khớp từng con số (test/phat-lai.test.ts chứng minh: so `snapshot()` sau MỖI nước).
 *
 * Engine phụ thuộc thời gian: `flip(i, now)`, `tick(now)` (úp lại thẻ sai, hết hé mở, hết giờ…), tạm dừng/chạy tiếp. Nên
 * "nước đi" không chỉ là lật thẻ — mọi lời gọi LÀM ĐỔI TRẠNG THÁI đều được ghi, kể cả nhịp `tick` (chỉ nhịp có tác dụng —
 * nhận ra bằng `MemoryGame.dauVet()`; nhịp rỗng ở mỗi khung hình thì bỏ). Thiếu một nhịp là lệch: hết hé mở đặt
 * `startedAt = now` ĐÚNG lúc nhịp chạy, lệch vài ms là điểm thưởng thời gian có thể lệch 1 giây.
 */
export const NUOC = { batDau: 0, nhip: 1, lat: 2, dung: 3, chay: 4 } as const;
export type LoaiNuoc = (typeof NUOC)[keyof typeof NUOC];
/** `[seq, loại, ms tính từ t0, ô]` — `ô` chỉ có ở nước lật. `seq` bắt đầu từ 1, liền nhau. */
export type NuocVan = [number, LoaiNuoc, number] | [number, LoaiNuoc, number, number];

/** Gói "khởi đầu" — đủ dựng lại đúng ván, KHÔNG chứa bàn (trừ ván khôi phục từ ảnh chụp). */
export interface KhoiDauVan {
  /** Mã ván (người chơi tự sinh) — ván mới là mã mới. */
  id: string;
  /** Mốc thời gian (đồng hồ người chơi) mà mọi `t` của nước đi tính từ đó. */
  t0: number;
  /** Ván mới: seed + luật (engine tự chia bài theo seed). */
  cfg?: GameConfig;
  /** Ván khôi phục sau F5: ảnh chụp lúc bắt đầu ghi (không có seed nào dựng lại được phần đã chơi). */
  snap?: string;
  /** Đếm ngược trước khi ván chạy (ms tính từ t0) — người xem vẽ 3-2-1 như người chơi. */
  cd?: number;
}

function lam(g: MemoryGame, loai: LoaiNuoc, now: number, o?: number): GameEvent[] {
  switch (loai) {
    case NUOC.batDau: return g.start(now);
    case NUOC.nhip: return g.tick(now);
    case NUOC.lat: return g.flip(o ?? -1, now);
    case NUOC.dung: g.tamDungVan(now); return [];
    case NUOC.chay: g.chayTiepVan(now); return [];
    default: return [];
  }
}

/**
 * Bộ ghi phía NGƯỜI CHƠI: mọi lời gọi làm đổi engine đi qua `chay()`. Lời gọi có tác dụng (nhả sự kiện, hoặc `dauVet`
 * đổi) thì thành một nước có `seq` kế tiếp và báo cho `nghe`.
 */
export class GhiVan {
  readonly nuoc: NuocVan[] = [];
  nghe: ((n: NuocVan) => void) | null = null;
  constructor(readonly t0: number) {}
  chay(g: MemoryGame, loai: LoaiNuoc, now: number, o?: number): GameEvent[] {
    const truoc = g.dauVet();
    const ev = lam(g, loai, now, o);
    if (ev.length || g.dauVet() !== truoc) {
      const seq = this.nuoc.length + 1;
      const n: NuocVan = loai === NUOC.lat ? [seq, loai, now - this.t0, o ?? -1] : [seq, loai, now - this.t0];
      this.nuoc.push(n);
      this.nghe?.(n);
    }
    return ev;
  }
}

/** Dựng engine từ gói khởi đầu (người xem). */
export function dungVan(d: KhoiDauVan): MemoryGame {
  if (d.snap) return MemoryGame.restore(d.snap);
  if (!d.cfg) throw new Error('khởi đầu thiếu cfg/snap');
  return new MemoryGame(d.cfg);
}

/** Phát lại MỘT nước lên engine của người xem — đúng lời gọi người chơi đã làm, đúng mốc. */
export function apNuoc(g: MemoryGame, n: NuocVan, t0: number): GameEvent[] {
  return lam(g, n[1], t0 + n[2], n[3]);
}

/** Kiểm hình dạng một nước nhận qua mạng (không tin dữ liệu ngoài). */
export function laNuoc(x: unknown): x is NuocVan {
  if (!Array.isArray(x) || x.length < 3 || x.length > 4) return false;
  const [seq, loai, t, o] = x as unknown[];
  return Number.isInteger(seq) && (seq as number) > 0 && Number.isInteger(loai) && (loai as number) >= 0 && (loai as number) <= 4
    && typeof t === 'number' && Number.isFinite(t) && (o === undefined || Number.isInteger(o));
}
