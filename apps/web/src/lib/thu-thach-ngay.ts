/**
 * THỬ THÁCH HÀNG NGÀY (01.12.2026, mockup duyệt thu-thach-ngay.html) — CHỈ KHI DEBUG BẬT.
 *
 * Mỗi ngày một chuỗi `SO_CUA` cửa. Cửa x: bàn Cổ điển ít lá, giờ rất gấp, xáo thẻ x lần (dùng lại `shuffleCount` +
 * `timeLimit` của engine — KHÔNG có engine riêng). Mỗi cửa tối đa 4 lượt: lượt 1–2 chơi liền, lượt 3 mở sau 30 phút kể
 * từ lúc trượt lượt 2, lượt 4 mở sau 30 phút kể từ lúc trượt lượt 3. Qua cửa = sang cửa sau với 4 lượt mới.
 * Xu mỗi cửa GIỮ LẠI; qua hết thì nhận tổng ×3 một lần; trượt cả 4 lượt ở một cửa → hết thử thách hôm đó, 0 xu.
 *
 * File này THUẦN (không import Vue/app), trừ đọc/ghi localStorage — có test `test/thu-thach-ngay.test.ts`.
 */
import { bayGio, conToi0hVN, ngayVN } from './gio-may-chu';
import type { GameConfig } from '@mm/engine';

/** Số cửa mỗi ngày: 3 hoặc 4 (bỏ cửa cuối khi 3). */
export const SO_CUA: 3 | 4 = 4;
export const LUOT_TOI_DA = 4;
/** Số lượt chơi liền được, không phải chờ. */
export const LUOT_LIEN = 2;
export const CHO_MS = 30 * 60 * 1000;
export const HE_SO_THUONG = 3;
/** Hệ số thưởng theo bậc trí nhớ Đồng → Kim cương (01.12.2026, mockup ttn-bac.html). */
export const HE_SO_BAC: readonly number[] = [2, 2, 3, 3, 4];
/** Bậc khi trạng thái cũ chưa ghi bậc (bản 1.11.15–16 dùng đúng bảng Vàng). */
export const BAC_CU = 2;

export interface Cua { the: number; cols: number; rows: number; giay: number; xao: number }
/** Bàn từng cửa — số giây đo lại bằng tools/do-kho.mjs trước khi mở cho mọi người. */
export const BANG_CUA: readonly Cua[] = [
  /* 01.12.2026 chủ dự án: "hơi khó quá, nhất là màn 4" — nới giờ, cửa sau thêm giây mỗi cặp bù cho lần xáo (6 → 8 giây/cặp) */
  { the: 6, cols: 2, rows: 3, giay: 18, xao: 1 },
  { the: 8, cols: 2, rows: 4, giay: 26, xao: 2 },
  { the: 10, cols: 2, rows: 5, giay: 36, xao: 3 },
  { the: 12, cols: 3, rows: 4, giay: 48, xao: 4 }
];
/*
 * ĐỀ THEO BẬC TRÍ NHỚ (01.12.2026, chủ dự án: "thử thách cũng cần phù hợp trình độ mỗi người"; "chúng ta tự xếp là tốt nhất,
 * không cho người chơi chọn"). Mỗi ngày 5 đề, cùng bậc thì cùng đề. Bậc chốt lúc mở thử thách đầu ngày, giữ tới hết ngày.
 */
const o = (the: number, giay: number, xao: number): Cua => {
  const [cols, rows] = ({ 6: [2, 3], 8: [2, 4], 10: [2, 5], 12: [3, 4], 14: [2, 7] } as Record<number, [number, number]>)[the]!;
  return { the, cols, rows, giay, xao };
};
export const BANG_BAC: readonly (readonly Cua[])[] = [
  [o(6, 24, 0), o(8, 34, 1), o(10, 44, 1), o(10, 50, 2)],   // Đồng
  [o(6, 20, 1), o(8, 30, 1), o(10, 40, 2), o(12, 52, 2)],   // Bạc
  BANG_CUA.map((c, i) => (i === 3 ? { ...c, xao: 3 } : c)), // Vàng
  [o(6, 16, 1), o(8, 24, 2), o(10, 32, 3), o(12, 44, 4)],   // Bạch kim
  [o(8, 20, 1), o(10, 28, 2), o(12, 36, 3), o(14, 45, 4)]   // Kim cương
];
const kepBac = (b: number | undefined): number => Math.min(4, Math.max(0, Math.round(b ?? BAC_CU)));
export const cacCua = (n: number = SO_CUA, bac: number = BAC_CU): readonly Cua[] => BANG_BAC[kepBac(bac)]!.slice(0, n);
export const heSoThuong = (s: Pick<TrangThaiTT, 'bac'>): number => HE_SO_BAC[kepBac(s.bac)]!;
/** Bậc trí nhớ hiện tại — App.vue cắm vào (lib giữ thuần, không đọc store). Mặc định Đồng. */
let layBac: () => number = () => 0;
export function datLayBac(f: () => number): void { layBac = f; }

export interface TrangThaiTT {
  /** Ngày địa phương YYYY-MM-DD. */
  ngay: string;
  /** Cửa đang mở (0-based); = số cửa khi đã qua hết. */
  cua: number;
  /** Mốc (ms) các lượt TRƯỢT ở cửa đang mở. */
  thua: number[];
  /** Xu giữ lại của từng cửa đã qua. */
  xu: number[];
  /** Cửa đã qua ở lượt thứ mấy (1..4). */
  luotQua: number[];
  /** Trượt cả 4 lượt ở một cửa → hết thử thách hôm nay. */
  het: boolean;
  /** Bậc trí nhớ 0–4 chốt đầu ngày (thiếu = bản cũ → BAC_CU). */
  bac?: number;
  /** Đã nhận thưởng ×3. */
  daNhan: boolean;
  /** Lượt đang chơi dở (mở app lại mà còn dấu này = tính là trượt). */
  dang?: { cua: number; luc: number } | null;
}

/** Ngày của đề — theo giờ VN, mốc lấy từ giờ máy chủ (lib/gio-may-chu.ts; 01.12.2026, thay cho ngày theo đồng hồ máy). */
export function ngayDiaPhuong(d: Date): string { return ngayVN(d.getTime()); }

/** Seed bàn của một cửa trong ngày — cùng ngày + cùng bậc ra cùng bàn (FNV-1a 32 bit). */
export function seedCua(ngay: string, cua: number, bac: number = BAC_CU): number {
  let h = 0x811c9dc5;
  for (const c of `ttn:${ngay}:${kepBac(bac)}:${cua}`) { h ^= c.charCodeAt(0); h = Math.imul(h, 0x01000193) >>> 0; }
  return h >>> 0;
}

export const moi = (ngay: string, bac: number = BAC_CU): TrangThaiTT => ({ ngay, bac: kepBac(bac), cua: 0, thua: [], xu: [], luotQua: [], het: false, daNhan: false, dang: null });

export type TinhTrang =
  | { loai: 'choi'; cua: number; luot: number }
  | { loai: 'cho'; cua: number; luot: number; moLuc: number }
  | { loai: 'xong' }
  | { loai: 'het'; cua: number };

/** Lượt kế tiếp của cửa đang mở: chơi ngay, chờ, đã xong, hay hết lượt. */
export function tinhTrang(s: TrangThaiTT, now: number, soCua: number = SO_CUA): TinhTrang {
  if (s.het) return { loai: 'het', cua: s.cua };
  if (s.cua >= soCua) return { loai: 'xong' };
  const luot = s.thua.length + 1;
  if (luot > LUOT_LIEN) {
    const moLuc = s.thua[s.thua.length - 1]! + CHO_MS;
    if (now < moLuc) return { loai: 'cho', cua: s.cua, luot, moLuc };
  }
  return { loai: 'choi', cua: s.cua, luot };
}

/** Bắt đầu một lượt — ghi dấu "đang chơi" (bỏ ngang / tắt app giữa ván vẫn tính lượt). */
export function batDau(s: TrangThaiTT, now: number, soCua: number = SO_CUA): TrangThaiTT {
  const tt = tinhTrang(s, now, soCua);
  if (tt.loai !== 'choi') return s;
  return { ...s, dang: { cua: s.cua, luc: now } };
}

/** Ghi kết quả lượt ở cửa đang mở. Thắng: giữ xu, sang cửa sau. Thua: thêm một lượt trượt, đủ 4 là hết. */
export function ghiKetQua(s: TrangThaiTT, thang: boolean, xu: number, now: number, soCua: number = SO_CUA): TrangThaiTT {
  if (s.het || s.cua >= soCua) return { ...s, dang: null };
  if (thang) {
    return { ...s, cua: s.cua + 1, thua: [], xu: [...s.xu, Math.max(0, Math.round(xu))], luotQua: [...s.luotQua, s.thua.length + 1], dang: null };
  }
  const thua = [...s.thua, now];
  return { ...s, thua, het: thua.length >= LUOT_TOI_DA, dang: null };
}

/** Lượt dở còn treo (app bị tắt giữa ván) → tính là trượt, mốc = lúc bắt đầu. */
export function donLuotDo(s: TrangThaiTT, soCua: number = SO_CUA): TrangThaiTT {
  if (!s.dang) return s;
  return ghiKetQua(s, false, 0, s.dang.luc, soCua);
}

export const tongXu = (s: TrangThaiTT): number => s.xu.reduce((a, b) => a + b, 0);
/** Thưởng cuối: tổng × hệ số của bậc khi qua hết; trượt hẳn thì 0. */
export const thuongCuoi = (s: TrangThaiTT, soCua: number = SO_CUA): number =>
  !s.het && s.cua >= soCua ? tongXu(s) * heSoThuong(s) : 0;
export const nhanDuoc = (s: TrangThaiTT, soCua: number = SO_CUA): boolean => !s.daNhan && thuongCuoi(s, soCua) > 0;
export const daNhanThuong = (s: TrangThaiTT): TrangThaiTT => ({ ...s, daNhan: true });

/** Cấu hình ván của một cửa: bàn Cổ điển, giờ gấp, xáo x lần — chạy bằng engine như mọi ván offline. */
export function cauHinhCua(cua: number, ngay: string, symbols: readonly string[], bac: number = BAC_CU): GameConfig {
  const c = BANG_BAC[kepBac(bac)]![cua]!;
  return {
    mode: 'classic', cols: c.cols, rows: c.rows, pairs: c.the / 2, symbols,
    seed: seedCua(ngay, cua, bac), timeLimit: c.giay, shuffleCount: c.xao
  };
}

/** ms còn tới đề mới (0:00 giờ VN). */
export function conToiMai(now: Date): number { return conToi0hVN(now.getTime()); }
/** 29:41 / 1:02:03 */
export function dinhDangCho(ms: number): string {
  const g = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(g / 3600), m = Math.floor((g % 3600) / 60), s = g % 60;
  const hai = (n: number): string => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${hai(m)}:${hai(s)}` : `${m}:${hai(s)}`;
}

/* ---------- lưu (localStorage, theo ngày) ---------- */
export const KHOA = 'mm.thuThach';

export function doc(now: Date = new Date(bayGio())): TrangThaiTT {
  const ngay = ngayDiaPhuong(now);
  try {
    const tho = JSON.parse(localStorage.getItem(KHOA) ?? 'null') as Partial<TrangThaiTT> | null;
    if (tho && tho.ngay === ngay && Array.isArray(tho.thua) && Array.isArray(tho.xu)) {
      return { ...moi(ngay), ...tho, luotQua: Array.isArray(tho.luotQua) ? tho.luotQua : [] };
    }
  } catch { /* hỏng thì làm lại */ }
  // Ngày mới: chốt bậc NGAY và lưu — lên bậc giữa ngày không đổi đề đang chơi
  let bac = 0;
  try { bac = layBac(); } catch { /* chưa có số liệu → Đồng */ }
  const s = moi(ngay, bac);
  luu(s);
  return s;
}
export function luu(s: TrangThaiTT): void {
  try { localStorage.setItem(KHOA, JSON.stringify(s)); } catch { /* chế độ riêng tư: chỉ không nhớ */ }
}
