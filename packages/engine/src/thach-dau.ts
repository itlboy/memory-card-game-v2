import { apNuoc, dungVan, laNuoc, NUOC, type KhoiDauVan, type NuocVan } from './phat-lai.js';
import type { GameConfig } from './types.js';
import { BOARD_SIZES } from './campaign.js';

/**
 * THÁCH ĐẤU BẰNG BẢN GHI (10.12.2026, chủ dự án duyệt mockup https://claude.ai/artifact/4RifJp5huH7JDz6kMaUsa6 và
 * link thách https://claude.ai/artifact/7MvcYN1vie1QrWoMfbcWJn). Người thách chơi MỘT ván, server giữ seed + luật + nhật ký
 * nước (phat-lai.ts); người nhận chơi ĐÚNG bàn đó và đua với bản ghi. Luật thuần ở đây — server và app dùng chung.
 */
export const THACH = {
  /** Phí mỗi người được thách (chủ dự án: 300 "ít quá" → 2.000). */
  PHI: 2000,
  /** Thưởng cho người thắng mỗi cặp đấu — LUẬT CŨ (lời thách `cuoc = 0`, trước 1.13.27). */
  THUONG: 5000,
  /**
   * MỨC CƯỢC (11.12.2026, chủ dự án: "cho người dùng chọn số tiền cược 2k/5k/10k/20k, hệ thống lấy phí 20%", "người nhận cũng cược";
   * mockup https://claude.ai/artifact/ToUxdJVhEDT1LL8NM531L1). Hai bên cùng đặt; người thắng nhận cả hai phần trừ PHI_HT; hoà hoàn đủ
   * cả hai; từ chối / hết hạn hoàn đủ người thách. Link không cược.
   */
  CUOC: [2000, 5000, 10000, 20000] as readonly number[],
  /** Phí hệ thống trên tổng hai bên cược. */
  PHI_HT: 0.2,
  /**
   * LƯỢT TẠO mỗi ngày — một link = 1 lượt. 11.12.2026: 3 lượt × 5 người; 12.12.2026 chủ dự án: "mỗi ván cho thách 3 người, tối đa
   * 10 lượt" (nâng số lần, bớt người mỗi lần → muốn thách nhiều người phải chơi nhiều ván hơn).
   * Ngày tính theo GIỜ MÁY CHỦ + múi giờ máy (`tz`), không theo ngày máy gửi — đổi ngày trên điện thoại không lách được.
   */
  LAN_NGAY: 10,
  /** Mỗi lượt thách tối đa ngần này người. */
  NGUOI_LAN: 3,
  /** Số người gợi ý quanh hạng mình trên bảng TUẦN (10 trên + 10 dưới từ 11.12.2026 — chủ dự án: "10 người chơi trên và dưới thay vì
   *  5"; mép bảng dồn sang phía kia). */
  CUA_SO: 20,
  /** Bảng tuần này ít hơn số này (kể cả mình) → dùng bảng tuần trước. */
  BANG_TOI_THIEU: 11,
  /** Lời mời hết hạn sau 7 ngày (chủ dự án 10.12.2026: "cho lời thách đấu có hiệu lực trong 7 ngày"). */
  HAN_MS: 7 * 24 * 60 * 60 * 1000,
  /** Mỗi người nhận tối đa ngần này lời thách ĐANG CHỜ (chưa chơi, chưa hết hạn) — đầy thì không ai thách thêm được.
   *  10 từ 11.12.2026 (người gửi được 3 × 5 người/ngày). */
  CHO_TOI_DA: 10,
  /** Đã nhận bàn mà quá ngần này chưa gửi kết quả (tắt app / F5 / rớt mạng giữa ván) → tính THUA (bỏ ngang). */
  DANG_TOI_DA_MS: 60 * 60 * 1000,
  /** Link thách: 7 ngày, tối đa 50 người chơi. */
  LINK_HAN_MS: 7 * 24 * 60 * 60 * 1000,
  LINK_TOI_DA: 50,
  /** Bốn cấp số thẻ khi tạo thách đấu (chủ dự án 10.12.2026: 4 cấp, "thay 12 bằng 16"). */
  SO_THE: [16, 20, 30, 42] as const,
  /** Nước tối đa một ván (chặn gửi bậy) — bàn 42 thẻ chơi tệ cũng không tới. */
  NUOC_TOI_DA: 4000
} as const;

/**
 * THACH.CUA_SO người gần nhất quanh hạng `hang` trên bảng có `tong` người (kể cả mình): nửa trên + nửa dưới; ở mép bảng thì dồn sang
 * phía kia (hạng 1 → hạng 2..11; cuối bảng → 10 người trên). Trả khoảng hạng `[tu, den]` GỒM cả mình.
 */
export function cuaSoHang(hang: number, tong: number, n: number = THACH.CUA_SO): { tu: number; den: number } {
  const nua = Math.floor(n / 2);
  let tu = hang - nua, den = hang + (n - nua);
  if (tu < 1) { den += 1 - tu; tu = 1; }
  if (den > tong) { tu = Math.max(1, tu - (den - tong)); den = tong; }
  return { tu, den };
}

/**
 * Kết quả một bên của trận thách: XU ăn được trong ván (điểm engine — đã gồm chuỗi, phạt lật sai, thưởng giờ), thời gian
 * chơi (ms, không tính lúc tạm dừng / hé mở), số lượt lật cặp, có ghép hết không.
 */
export interface KetThach { xong: boolean; diem: number; ms: number; luot: number }

/**
 * So hai bên: 1 = `a` thắng, -1 = `b` thắng, 0 = hoà. AI ĂN ĐƯỢC NHIỀU XU HƠN THÌ THẮNG (chủ dự án 10.12.2026 — thay luật
 * "xong trước thắng" của mockup); bằng xu thì xong nhanh hơn (cùng 0,1 giây coi là bằng), vẫn bằng thì ít lượt hơn.
 */
export function soThach(a: KetThach, b: KetThach): 1 | -1 | 0 {
  if (a.diem !== b.diem) return a.diem > b.diem ? 1 : -1;
  const da = Math.round(a.ms / 100), db = Math.round(b.ms / 100);
  if (da !== db) return da < db ? 1 : -1;
  if (a.luot !== b.luot) return a.luot < b.luot ? 1 : -1;
  return 0;
}

/** Tiến độ bản ghi: mốc (ms chơi) mỗi lần XU đổi kèm số xu lúc đó, mốc từng cặp ghép được, và kết quả cuối. */
export interface TienDoBanGhi extends KetThach {
  moc: number[]; xu: [ms: number, diem: number][]; capTong: number;
  /** Ván ĐÃ KẾT THÚC theo luật (thắng, hoặc thua vì hết tim / hết giờ / hết lượt) — khác `xong` (lật hết bàn). */
  ket: boolean;
}

/**
 * Phát lại một ván ĐỘC LẬP (không cần giao diện) để lấy kết quả — server dùng để KHÔNG tin số máy gửi lên, app dùng để
 * vẽ thanh tiến độ của bản ghi. Ném lỗi khi dữ liệu hỏng (nước sai hình, quá dài, seq không liền).
 */
export function phatLaiThach(dau: KhoiDauVan, nuoc: readonly NuocVan[]): TienDoBanGhi {
  if (nuoc.length > THACH.NUOC_TOI_DA) throw new Error('quá nhiều nước');
  const g = dungVan(dau);
  const moc: number[] = [];
  const xu: [number, number][] = [];
  let truoc = -Infinity;
  for (let i = 0; i < nuoc.length; i++) {
    const n = nuoc[i]!;
    if (!laNuoc(n) || n[0] !== i + 1) throw new Error('nước hỏng');
    if (n[2] < truoc) throw new Error('nước lùi giờ');
    truoc = n[2];
    const d0 = g.players[0]?.score ?? 0;
    for (const ev of apNuoc(g, n, dau.t0)) {
      if (ev.type === 'match') moc.push(Math.round(g.elapsed(dau.t0 + n[2]) * 1000));
    }
    const d1 = g.players[0]?.score ?? 0;
    if (d1 !== d0) xu.push([Math.round(g.elapsed(dau.t0 + n[2]) * 1000), d1]);
    if (g.finished) break;
  }
  const capTong = g.cards.filter((c) => !c.blank).length / 2;
  const nguoi = g.players[0];
  const xong = g.status === 'won' && (nguoi?.pairs ?? 0) >= capTong;
  const cuoi = nuoc.length ? dau.t0 + nuoc[nuoc.length - 1]![2] : dau.t0;
  return { xong, ket: g.finished, diem: nguoi?.score ?? 0, ms: Math.round(g.elapsed(cuoi) * 1000), luot: g.moves, moc, xu, capTong };
}

/** Số xu bản ghi có ở thời điểm `ms` (ms chơi của người nhận) — thanh đua hiện số này. */
export function xuTaiMoc(t: TienDoBanGhi, ms: number): number {
  let d = 0;
  for (const [m, x] of t.xu) { if (m > ms) break; d = x; }
  return d;
}

/** Số cặp bản ghi đã ghép được ở thời điểm `ms` (ms chơi của người nhận). */
export function capTaiMoc(t: TienDoBanGhi, ms: number): number {
  let n = 0;
  while (n < t.moc.length && t.moc[n]! <= ms) n++;
  return n;
}

/** Luật được phép thách: ván MỘT người, không đấu máy, không thẻ đặc biệt ngẫu nhiên (bàn mới là thứ được so). */
export function cauHinhThachDuoc(cfg: GameConfig): boolean {
  return (cfg.players?.length ?? 1) <= 1 && !(cfg.specialRate && cfg.specialRate > 0) && !cfg.teamFlip && !cfg.teamTurn;
}

/** Luật có giới hạn (tim / giờ / số lượt): thua giữa chừng vẫn gửi thách được, xu tính tới lúc thua (chủ dự án 11.12.2026). */
export const coGioiHan = (cfg: GameConfig): boolean => !!(cfg.lives || cfg.timeLimit || cfg.moveLimit);
/** Bản ghi đủ điều kiện làm lời thách: lật hết bàn, HOẶC ván có giới hạn đã kết thúc vì hết giới hạn. */
export const vanGuiDuoc = (cfg: GameConfig, t: Pick<TienDoBanGhi, 'xong' | 'ket'>): boolean => t.xong || (t.ket && coGioiHan(cfg));
/** Số thẻ được thách: mọi cỡ bàn có trong BOARD_SIZES (từ 11.12.2026 thách tạo từ phòng online dùng đúng bàn của phòng). */
export const soTheThachDuoc = (n: number): boolean => BOARD_SIZES.some((b) => b.pairs * 2 === n);

/** Nhắc lại nước bắt đầu (bản ghi luôn mở bằng nó, trừ ván đếm ngược) — để app kiểm bản ghi trước khi gửi. */
export const NUOC_BAT_DAU = NUOC.batDau;

/** Xu người thắng nhận về (gồm cả phần mình đã cược) — `cuoc` 0 = lời thách luật cũ (THACH.THUONG). */
export function xuThang(cuoc: number): number {
  return cuoc > 0 ? Math.round(cuoc * 2 * (1 - THACH.PHI_HT)) : cuoc < 0 ? 0 : THACH.THUONG;
}
/** KHÔNG CƯỢC (11.12.2026, chủ dự án: "tạm thời bỏ cược tiền đi" — thách mời từ phòng): `cuoc` = −1 → không phí, không thưởng, không hoàn. */
export const KHONG_CUOC = -1;
/** Phí mỗi người nhận mà người thách trả lúc gửi — `cuoc` 0 = luật cũ (THACH.PHI). */
export const phiMoiNguoi = (cuoc: number): number => (cuoc > 0 ? cuoc : cuoc < 0 ? 0 : THACH.PHI);
