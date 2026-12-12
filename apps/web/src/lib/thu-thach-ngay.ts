/**
 * THỬ THÁCH HÀNG NGÀY (01.12.2026, mockup duyệt thu-thach-ngay.html) — mở cho mọi người từ 1.11.28.
 *
 * Mỗi ngày một chuỗi `SO_CUA` cửa. Cửa x: bàn Cổ điển ít lá, giờ gấp, cộng LUẬT CỦA NGÀY theo vai cửa (01.12.2026, xem
 * khối "LUẬT CỦA NGÀY" — thay cho xáo x lần ở mọi cửa; cột `xao` của BANG_BAC chỉ còn là phần giờ bù đã tính sẵn).
 * Dùng lại tuỳ chọn của engine (`timeLimit`, `shuffleCount`, `lives`, `peekMs`, `powers`) — KHÔNG có engine riêng. Mỗi cửa tối đa 4 lượt: lượt 1–2 chơi liền, lượt 3 mở sau 30 phút kể
 * từ lúc trượt lượt 2, lượt 4 mở sau 30 phút kể từ lúc trượt lượt 3. Qua cửa = sang cửa sau với 4 lượt mới.
 * Xu mỗi cửa GIỮ LẠI; qua hết thì nhận tổng ×3 một lần; trượt cả 4 lượt ở một cửa → hết thử thách hôm đó, 0 xu.
 *
 * File này THUẦN (không import Vue/app), trừ đọc/ghi localStorage — có test `test/thu-thach-ngay.test.ts`.
 */
import { bayGio, conToi0hVN, ngayVN } from './gio-may-chu';
import { DO_KHO } from './thu-thach-do-kho';
import type { GameConfig, Power } from '@mm/engine';

/** Số cửa mỗi ngày: 3 hoặc 4 (bỏ cửa cuối khi 3). */
export const SO_CUA: 3 | 4 = 4;
export const LUOT_TOI_DA = 4;
/** Số lượt chơi liền được, không phải chờ. */
export const LUOT_LIEN = 2;
export const CHO_MS = 30 * 60 * 1000;
export const HE_SO_THUONG = 3;
/**
 * THANG ĐỘ KHÓ THEO LƯỢT (01.12.2026, chủ dự án: "các lần sẽ là các mức khó khác nhau, càng về sau càng dễ hơn … lần 1 sẽ
 * khó cực hạn"). Thưởng giảm theo lượt qua: xu cửa × hệ số này TRƯỚC khi cộng dồn (hệ số bậc khi nhận tổng giữ nguyên).
 */
export const HE_SO_LUOT: readonly number[] = [2, 1.5, 1.2, 1];
/** Mục tiêu p1 theo lượt (máy chuẩn của bậc, 1 ván) — như nhau ở mọi cửa. Ngày May mắn +15 (tối đa 95). */
export const MUC_TIEU_LUOT: readonly number[] = [10, 30, 55, 80];
const kepLuot = (l: number | undefined): number => Math.min(LUOT_TOI_DA - 1, Math.max(0, Math.round(l ?? 0)));
export const heSoLuot = (luot: number): number => HE_SO_LUOT[kepLuot(luot)]!;
/** Hệ số thưởng theo bậc trí nhớ Đồng → Kim cương (01.12.2026, mockup ttn-bac.html). */
export const HE_SO_BAC: readonly number[] = [2, 2, 3, 3, 4];
/** Bậc khi trạng thái cũ chưa ghi bậc (bản 1.11.15–16 dùng đúng bảng Vàng). */
export const BAC_CU = 2;

export interface Cua { the: number; cols: number; rows: number; giay: number; xao: number }
/*
 * SỐ THẺ 6 → 12 → 16 → 20 (01.12.2026 chủ dự án: "không dùng các số thẻ lạ làm xấu bàn chơi") — đúng các bàn vuông vắn
 * của chiến dịch. Số giây = `gio` đo của chiến dịch (6:13 · 12:26 · 16:36 · 20:51 giây, người khá, không xáo) × hệ số theo
 * bậc (Đồng ~1,9 → Kim cương ~1,1–1,25) + bù xáo. Đo lại bằng GA bảng `ttn` trước khi mở cho mọi người.
 */
const BAN: Record<number, [number, number]> = { 6: [2, 3], 12: [3, 4], 16: [4, 4], 20: [4, 5] };
const o = (the: number, giay: number, xao: number): Cua => {
  const [cols, rows] = BAN[the]!;
  return { the, cols, rows, giay, xao };
};
/*
 * ĐỀ THEO BẬC TRÍ NHỚ (chủ dự án: "thử thách cũng cần phù hợp trình độ mỗi người"; "chúng ta tự xếp là tốt nhất, không cho
 * người chơi chọn"). Mỗi ngày 5 đề, cùng bậc thì cùng đề. Bậc chốt lúc mở thử thách đầu ngày, giữ tới hết ngày.
 *
 * ĐỘ KHÓ ĐO ĐƯỢC (01.12.2026 chủ dự án: "Ngày Bom vẫn hơi dễ"; "trước mắt phải xác định được thế nào là dễ, thế nào là khó").
 * Thước đo + mục tiêu ở apps/web/test/do-thu-thach.test.ts: người chơi chuẩn của bậc = máy (Đồng–Vàng Gà cứng · Bạch kim Báo
 * đen · Kim cương Rồng thần, 1,25 s/lá), p1 = % qua ngay lượt 1, mục tiêu p1 cửa 1→4 = 85 / 55 / 35 / 20 (Dễ · Vừa · Khó · Khó),
 * trọn ngày ~45%. Bảng dưới là kết quả DÒ của công cụ đó (trung bình 7 luật): Đồng–Vàng khó bằng TIM (giờ rộng, khác nhau theo
 * bậc cho người thật), Bạch kim/Kim cương 1 tim + giờ gắt (máy giỏi gần như không quên — chỉ giờ làm khó được). Giờ ghi ở đây
 * là giờ GỐC; mỗi cặp ghép đúng engine cộng thêm 2 giây (MATCH_TIME_BONUS_MS). Đổi số → chạy lại công cụ đo.
 * Từ THANG LƯỢT (01.12.2026) bảng này chỉ còn là giờ THAM CHIẾU của bộ dò + bàn (số lá); giờ/tim/xáo thật ở thu-thach-do-kho.ts.
 */
export const BANG_BAC: readonly (readonly Cua[])[] = [
  [o(6, 14, 0), o(12, 50, 0), o(16, 70, 0), o(20, 95, 0)],  // Đồng
  [o(6, 13, 0), o(12, 44, 0), o(16, 62, 0), o(20, 86, 0)],  // Bạc
  [o(6, 12, 0), o(12, 40, 0), o(16, 56, 0), o(20, 72, 0)],  // Vàng
  [o(6, 12, 0), o(12, 18, 0), o(16, 25, 0), o(20, 21, 0)],  // Bạch kim
  [o(6, 12, 0), o(12, 17, 0), o(16, 22, 0), o(20, 15, 0)]   // Kim cương
];
/** Bàn từng cửa của bậc Vàng (bậc giữa, cũng là bậc của trạng thái cũ). */
export const BANG_CUA: readonly Cua[] = BANG_BAC[2]!;
const kepBac = (b: number | undefined): number => Math.min(4, Math.max(0, Math.round(b ?? BAC_CU)));
export const cacCua = (n: number = SO_CUA, bac: number = BAC_CU): readonly Cua[] => BANG_BAC[kepBac(bac)]!.slice(0, n);
/*
 * THƯỞNG THEO SỐ XU (02.12.2026, chủ dự án: "thưởng bằng 2% số xu của người đang có, tối thiểu 2000 xu"; duyệt "tối đa 20.000,
 * bảng tuần cộng phần cố định"). GỐC = 2% số xu lúc nhận, kẹp 2.000–20.000. Mỗi cửa góp ¼ gốc × hệ số LƯỢT qua (×2/×1,5/×1,2/×1)
 * → tối đa 40.000 khi qua cả 4 cửa ở lượt 1. Bảng TUẦN chỉ cộng phần cố định: ¼ × 2.000 × hệ số lượt (tối đa 4.000) — gửi riêng
 * (lib/taikhoan `ghiThuong`). Thay hệ số BẬC ×2–×4 cũ (HE_SO_BAC còn lại cho bản lưu cũ, không dùng tính thưởng nữa).
 *
 * TRẦN CỨNG 10.000 CHO CẢ 4 CỬA (02.12.2026, chủ dự án: "4 màn 40k nhiều quá… trần cứng 10k, có hệ số nhưng max là 10k cho tổng 4
 * cửa"): gốc kẹp 2.000–5.000 (×2 khi qua hết ở lượt 1 = 10.000), cộng thêm chặn `TRAN_TONG` cho chắc.
 */
export const THUONG_TI_LE = 0.02;
export const THUONG_TOI_THIEU = 2000;
export const THUONG_TOI_DA = 5_000;
export const TRAN_TONG = 10_000;
export const THUONG_TUAN = 2000;
/** Số xu hiện có — App.vue cắm vào (lib giữ thuần). */
let laySoXu: () => number = () => 0;
export function datLaySoXu(f: () => number): void { laySoXu = f; }
export const gocThuong = (soXu: number = laySoXu()): number =>
  Math.min(THUONG_TOI_DA, Math.max(THUONG_TOI_THIEU, Math.round(Math.max(0, soXu) * THUONG_TI_LE)));
/** Tổng hệ số lượt các cửa ĐÃ QUA (bản lưu cũ thiếu `luotQua` → ×1). */
const tongHeSo = (s: Pick<TrangThaiTT, 'cua' | 'luotQua'>, soCua: number = SO_CUA): number => {
  let t = 0;
  for (let i = 0; i < Math.min(s.cua, soCua); i++) { const l = s.luotQua?.[i]; t += l ? heSoLuot(l - 1) : 1; }
  return t;
};
/** Hệ số trung bình của các cửa đã qua (hiện "×1,6" ở bảng nhận thưởng); chưa qua cửa nào → 1. */
export const heSoThuong = (s: Pick<TrangThaiTT, 'cua' | 'luotQua'>, soCua: number = SO_CUA): number =>
  Math.min(s.cua, soCua) > 0 ? Math.round(tongHeSo(s, soCua) / Math.min(s.cua, soCua) * 100) / 100 : 1;
/** Phần một cửa góp vào thưởng nếu qua ở lượt `luot` (1-based). */
export const xuMotCua = (luot: number, soXu: number = laySoXu(), soCua: number = SO_CUA): number =>
  Math.round(gocThuong(soXu) / soCua * heSoLuot(luot - 1));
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
  /** Tổng số lần QUÊN (lật sai lá đã từng thấy) của mọi lượt hôm nay — in trên thẻ kết quả. */
  quen?: number;
  /** Đã xem hộp giới thiệu luật của ngày. */
  daGioiThieu?: boolean;
  /** Lượt (1-based) của cửa đang mở đã BỎ CHỜ bằng xu — mở ngay, không chờ 30 phút. */
  boCho?: number | null;
  /** Số lần đã bỏ chờ HÔM NAY (đếm chung mọi cửa) — định giá lần kế (`giaBoCho`). Ngày mới / ↺ debug = trạng thái mới = 0. */
  lanBoCho?: number;
}

/** Ngày của đề — theo giờ VN, mốc lấy từ giờ máy chủ (lib/gio-may-chu.ts; 01.12.2026, thay cho ngày theo đồng hồ máy). */
export function ngayDiaPhuong(d: Date): string { return ngayVN(d.getTime()); }

/**
 * Seed bàn của một cửa trong ngày (FNV-1a 32 bit). Lượt 1 (`luot` 0): cùng ngày + cùng bậc ra cùng bàn — mọi người so cùng đề.
 * MỖI LƯỢT CHƠI LẠI MỘT BÀN MỚI (02.12.2026, chủ dự án: "chơi lại vẫn giữ thẻ và vị trí y nguyên à? phải thay đổi chứ, không người
 * chơi nhớ hết") — lượt 2–4 thêm số lượt vào khoá: đổi cả hình lẫn vị trí, vẫn xác định (mở lại app giữa lượt ra đúng bàn đó).
 */
/*
 * MỖI NGƯỜI MỘT BÀN (02.12.2026, chủ dự án duyệt tính năng xem ván người khác: "cho mỗi người khác nhau đi, chỉ luật giống
 * thôi"). Trước đây cả thế giới cùng một bàn mỗi ngày → xem người khác chơi trước là biết sẵn vị trí thẻ. Nay thêm HẠT RIÊNG
 * của máy (ngẫu nhiên, sinh một lần, giữ trong localStorage — không phải mã máy, không gửi đi đâu) vào khoá: luật, số thẻ, giờ,
 * tim, thưởng vẫn y hệt mọi người; chỉ hình + vị trí là của riêng mình.
 */
const KHOA_HAT = 'mm.ttn.hat';
let hatNho: string | null = null;
export function hatRieng(): string {
  if (hatNho) return hatNho;
  try {
    const c = localStorage.getItem(KHOA_HAT);
    if (c && /^[a-z0-9]{10}$/.test(c)) return (hatNho = c);
  } catch { /* không có localStorage */ }
  const m = Array.from({ length: 10 }, () => '0123456789abcdefghijklmnopqrstuvwxyz'[Math.floor(Math.random() * 36)]).join('');
  try { localStorage.setItem(KHOA_HAT, m); } catch { /* bỏ qua */ }
  return (hatNho = m);
}
export function seedCua(ngay: string, cua: number, bac: number = BAC_CU, luot = 0, hat: string = hatRieng()): number {
  let h = 0x811c9dc5;
  for (const c of `ttn:${hat}:${ngay}:${kepBac(bac)}:${cua}${luot > 0 ? `:l${luot}` : ''}`) { h ^= c.charCodeAt(0); h = Math.imul(h, 0x01000193) >>> 0; }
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
  if (luot > LUOT_LIEN && s.boCho !== luot) {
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
export function ghiKetQua(s: TrangThaiTT, thang: boolean, xu: number, now: number, soCua: number = SO_CUA, quen = 0): TrangThaiTT {
  if (s.het || s.cua >= soCua) return { ...s, dang: null };
  const q = { quen: (s.quen ?? 0) + Math.max(0, Math.round(quen)) };
  if (thang) {
    // xu cửa × hệ số của lượt qua (lượt 1 ×2 … lượt 4 ×1)
    const x = Math.max(0, Math.round(xu * heSoLuot(s.thua.length)));
    return { ...s, ...q, cua: s.cua + 1, thua: [], xu: [...s.xu, x], luotQua: [...s.luotQua, s.thua.length + 1], dang: null, boCho: null };
  }
  const thua = [...s.thua, now];
  return { ...s, ...q, thua, het: thua.length >= LUOT_TOI_DA, dang: null };
}

/* ---------- BỎ CHỜ BẰNG XU + BÁO KHI LƯỢT MỞ (01.12.2026, chủ dự án duyệt) ---------- */
/*
 * GIÁ BỎ CHỜ THEO SỐ XU ĐANG CÓ (01.12.2026, chủ dự án: "lần 1 là 1%, lần 2 là 2%, lần 3 là 5%") — thay giá cố định 200 xu.
 * Lần thứ n trong NGÀY (giờ VN, đếm chung mọi cửa, `lanBoCho` của trạng thái): 1% · 2% · từ lần 3 trở đi 5% số xu hiện có
 * (`store.totalScore()` — đã trừ sổ xuDaTieu), làm tròn LÊN, tối thiểu `BO_CHO_TOI_THIEU`. Trừ qua `store.tieuXu`.
 */
export const TI_LE_BO_CHO: readonly number[] = [0.01, 0.02, 0.05];
export const BO_CHO_TOI_THIEU = 20;
/**
 * Giá bỏ chờ lần `lanThu` (1-based) trong ngày khi đang có `soXu` xu.
 * TRẦN GIÁ (03.12.2026, chủ dự án duyệt mockup RzPi17jSC2rWZ4zTbnicwq, chọn thay cho "hoàn xu khi qua hết"): giá không vượt
 * `tran` = số xu thưởng của chính cửa đó ở lượt sắp chơi (`tranBoCho`) — qua được cửa là không lỗ; ai muốn tiết kiệm vẫn chờ
 * 30 phút (móc kéo người chơi quay lại trong ngày, nên KHÔNG hoàn xu). Vẫn tối thiểu `BO_CHO_TOI_THIEU`.
 */
export function giaBoCho(soXu: number, lanThu: number, tran: number = Infinity): number {
  const ti = TI_LE_BO_CHO[Math.min(TI_LE_BO_CHO.length, Math.max(1, Math.round(lanThu))) - 1]!;
  // làm tròn 1e-6 trước khi ceil: 700 × 0,01 = 7,000000000000001 không được thành 8
  const gia = Math.ceil(Math.round(Math.max(0, soXu) * ti * 1e6) / 1e6);
  return Math.max(BO_CHO_TOI_THIEU, Math.min(gia, tran));
}
/** Trần giá bỏ chờ lúc này: xu thưởng cửa đang chờ nếu qua ở lượt sắp mở. Không đang chờ → không trần. */
export function tranBoCho(s: TrangThaiTT, now: number, soXu: number = laySoXu(), soCua: number = SO_CUA): number {
  const tt = tinhTrang(s, now, soCua);
  return tt.loai === 'cho' ? xuMotCua(tt.luot, soXu, soCua) : Infinity;
}
/** Lần bỏ chờ KẾ TIẾP hôm nay (1-based). */
export const lanBoChoKe = (s: Pick<TrangThaiTT, 'lanBoCho'>): number => (s.lanBoCho ?? 0) + 1;
/** Bỏ chờ lượt đang chờ (đủ xu thì App trừ xu rồi gọi) — tăng đếm lần bỏ chờ trong ngày. Không đang chờ → trả nguyên. */
export function boCho(s: TrangThaiTT, now: number, soCua: number = SO_CUA): TrangThaiTT {
  const tt = tinhTrang(s, now, soCua);
  return tt.loai === 'cho' ? { ...s, boCho: tt.luot, lanBoCho: lanBoChoKe(s) } : s;
}
/** Thiếu bao nhiêu xu để bỏ chờ lần `lanThu` (0 = đủ). */
export const thieuXuBoCho = (xu: number, lanThu = 1, tran = Infinity): number => Math.max(0, giaBoCho(xu, lanThu, tran) - Math.max(0, xu));
/**
 * Thông báo cần hẹn lúc này: đang chờ lượt và lượt mở TRƯỚC 0:00 giờ VN (qua ngày là đề mới, lượt cũ hết nghĩa) → hẹn;
 * còn lại (đã vào chơi, đã bỏ chờ, qua ngày, xong/hết) → null = huỷ hẹn cũ.
 */
export function henCanCo(s: TrangThaiTT, now: number, soCua: number = SO_CUA): { cua: number; luot: number; moLuc: number; khoa: string } | null {
  const tt = tinhTrang(s, now, soCua);
  if (tt.loai !== 'cho' || s.ngay !== ngayVN(now) || tt.moLuc >= now + conToi0hVN(now)) return null;
  return { cua: tt.cua, luot: tt.luot, moLuc: tt.moLuc, khoa: `${s.ngay}:${tt.cua}:${tt.luot}:${tt.moLuc}` };
}

/** Lượt dở còn treo (app bị tắt giữa ván) → tính là trượt, mốc = lúc bắt đầu. */
export function donLuotDo(s: TrangThaiTT, soCua: number = SO_CUA): TrangThaiTT {
  if (!s.dang) return s;
  return ghiKetQua(s, false, 0, s.dang.luc, soCua);
}

/** Xu ĐANG GIỮ (các cửa đã qua) theo số xu hiện có — chỉ nhận khi qua hết. */
export const tongXu = (s: TrangThaiTT, soXu: number = laySoXu(), soCua: number = SO_CUA): number =>
  Math.min(TRAN_TONG, Math.round(gocThuong(soXu) / soCua * tongHeSo(s, soCua)));
/**
 * Số xu DỰ KIẾN nếu qua hết từ giờ (ghi ở cửa cuối trên bản đồ — chủ dự án: "ghi số tiền ở cuối cửa 4 là đủ"): cửa đã qua theo lượt
 * thật, cửa đang mở theo lượt sắp chơi, cửa sau tính lượt 1. Hết lượt (trượt hẳn) → 0.
 */
export function duKienXu(s: TrangThaiTT, soXu: number = laySoXu(), soCua: number = SO_CUA): number {
  if (s.het) return 0;
  let t = 0;
  for (let i = 0; i < soCua; i++) {
    const l = i < s.cua ? (s.luotQua?.[i] ?? LUOT_TOI_DA) - 1 : i === s.cua ? Math.min(LUOT_TOI_DA - 1, s.thua.length) : 0;
    t += heSoLuot(l);
  }
  return Math.min(TRAN_TONG, Math.round(gocThuong(soXu) / soCua * t));
}
/** Thưởng cuối khi qua hết (trượt hẳn thì 0): gốc × hệ số trung bình. */
export const thuongCuoi = (s: TrangThaiTT, soCua: number = SO_CUA, soXu: number = laySoXu()): number =>
  !s.het && s.cua >= soCua ? tongXu(s, soXu, soCua) : 0;
/** Phần cộng BẢNG TUẦN của thưởng cuối: phần cố định 2.000 × hệ số trung bình. */
export const thuongTuan = (s: TrangThaiTT, soCua: number = SO_CUA): number =>
  !s.het && s.cua >= soCua ? Math.round(THUONG_TUAN / soCua * tongHeSo(s, soCua)) : 0;
export const nhanDuoc = (s: TrangThaiTT, soCua: number = SO_CUA): boolean => !s.daNhan && thuongCuoi(s, soCua) > 0;
export const daNhanThuong = (s: TrangThaiTT): TrangThaiTT => ({ ...s, daNhan: true });

/**
 * Cấu hình ván của một cửa ở một LƯỢT (0-based): bàn Cổ điển + [tim, giờ, xáo] của bảng thang lượt, rồi LUẬT CỦA NGÀY theo
 * vai cửa (xem `luatCua`). Chạy bằng engine như mọi ván offline — luật nào cũng là tuỳ chọn engine có sẵn.
 * Mỗi lượt một bàn mới (`seedCua` có lượt) — lượt sau dễ hơn nhờ nới giờ/tim/xáo, KHÔNG nhờ nhớ bàn cũ.
 */
export function cauHinhCua(cua: number, ngay: string, symbols: readonly string[], bac: number = BAC_CU, luot = 0): GameConfig {
  const c = BANG_BAC[kepBac(bac)]![cua]!;
  const luat = luatCua(cua, ngay);
  const powers = [...new Set(luat.flatMap((l) => THE_LUAT[l] ?? []))];
  const cfg: GameConfig = {
    mode: 'classic', cols: c.cols, rows: c.rows, pairs: c.the / 2, symbols,
    seed: seedCua(ngay, cua, bac, luot), timeLimit: gioCua(cua, ngay, bac, luot), shuffleCount: xaoCua(cua, ngay, bac, luot), xaoDeu: 2, phatMoLai: true,
    lives: timCua(cua, ngay, bac, luot), peekMs: luat.includes('xemTruoc') ? XEM_TRUOC[kepBac(bac)]! * 1000 : 0
  };
  if (powers.length) { cfg.powers = powers; cfg.specialRate = luat.includes('mayMan') ? 0.35 : 0.3; }
  return cfg;
}

/* ================= LUẬT CỦA NGÀY =================
 * 01.12.2026 — chủ dự án duyệt mockup luật của ngày (artifact VpBA7GrSyguKMH1WHuqn1c). Mỗi ngày (giờ VN) một luật, CỐ ĐỊNH
 * theo thứ trong tuần nên hai ngày liền không trùng và người chơi hẹn được ("Chủ Nhật là ngày Trùm"). Luật nào cũng là thứ
 * chiến dịch đã có — không có engine mới. Bốn cửa có VAI: Khởi động (bàn trơn) · Gặp luật · Thử trí nhớ (đếm tim) · Trùm
 * (luật + tim). Bậc chỉ đổi số tim và giây xem trước; thưởng giữ HE_SO_BAC.
 */
export type Luat = 'xemTruoc' | 'bom' | 'trao' | 'thep' | 'mayMan' | 'xao';
export type LuatNgay = Luat | 'trum';
/** Theo `getUTCDay()` của ngày VN: 0 = Chủ Nhật. */
export const LUAT_THEO_THU: readonly LuatNgay[] = ['trum', 'xemTruoc', 'bom', 'trao', 'thep', 'mayMan', 'xao'];
/** Chủ Nhật ghép hai luật — đổi cặp mỗi tuần, tất định theo số tuần. Không ghép May mắn (ngày dễ thở). */
export const CAP_TRUM: readonly (readonly [Luat, Luat])[] = [
  ['bom', 'xemTruoc'], ['trao', 'xao'], ['xemTruoc', 'thep'], ['bom', 'xao'],
  ['trao', 'xemTruoc'], ['bom', 'thep'], ['xao', 'thep'], ['bom', 'trao']
];
export const VAI = ['khoiDong', 'gapLuat', 'thuTriNho', 'trum'] as const;
export type Vai = typeof VAI[number];
/** Giây hé bàn của ngày Xem trước. */
export const XEM_TRUOC: readonly number[] = [3, 3, 2.5, 2, 1.5];
/**
 * BẢNG THANG LƯỢT (01.12.2026) — mỗi ô (luật hoặc cặp Chủ Nhật × bậc × cửa × lượt) có [tim | 0 = không đếm, giây gốc, số lần
 * xáo], SINH TỰ ĐỘNG bởi test/do-thu-thach.test.ts (CHINH=o GHI=1) vào thu-thach-do-kho.ts cho p1 sát `MUC_TIEU_LUOT`.
 * Lượt sau không khó hơn lượt trước (giờ, tim không giảm; xáo không tăng). Thiếu ô → giờ BANG_BAC, không tim, xáo theo trần.
 */
export const khoaDoKho = (ngay: string): string => {
  const l = luatNgay(ngay);
  return l === 'trum' ? `trum:${cacLuatNgay(ngay).join('+')}` : l;
};
const oDoKho = (cua: number, ngay: string, bac: number, luot: number): readonly [number, number, number] | undefined =>
  DO_KHO[khoaDoKho(ngay)]?.[kepBac(bac)]?.[cua]?.[kepLuot(luot)];
/**
 * TRẦN XÁO theo lượt — chủ dự án: "xáo thẻ cũng có nhưng đừng nhiều quá gây chán". Lượt 1 tối đa 1 lần, lượt 2 tối đa 1 lần
 * chỉ từ cửa 3, lượt 3–4 không xáo; ngày Xáo nhẹ lượt 1..4 xáo 2 · 2 · 1 · 0. Cửa 1 (khởi động, bàn trơn) không xáo.
 */
export function tranXao(cua: number, ngay: string, luot: number): number {
  if (cua <= 0) return 0;
  const l = kepLuot(luot);
  if (cacLuatNgay(ngay).includes('xao')) return [2, 2, 1, 0][l]!;
  return l === 0 ? 1 : l === 1 && cua >= 2 ? 1 : 0;
}
/** Giờ GỐC của cửa ở lượt (0-based), giây (engine còn cộng 2 giây mỗi cặp ghép đúng). */
export function gioCua(cua: number, ngay: string, bac: number = BAC_CU, luot = 0): number {
  return oDoKho(cua, ngay, bac, luot)?.[1] ?? BANG_BAC[kepBac(bac)]![cua]!.giay;
}
/** Tim của cửa ở lượt (null = không đếm). */
export function timCua(cua: number, ngay: string, bac: number = BAC_CU, luot = 0): number | null {
  const o = oDoKho(cua, ngay, bac, luot);
  return o && o[0] > 0 ? o[0] : null;
}
/** Số lần xáo của cửa ở lượt — không bao giờ vượt `tranXao`. */
export function xaoCua(cua: number, ngay: string, bac: number = BAC_CU, luot = 0): number {
  const tran = tranXao(cua, ngay, luot);
  return Math.min(tran, oDoKho(cua, ngay, bac, luot)?.[2] ?? tran);
}
/** Thẻ đặc biệt của từng luật (engine `GameConfig.powers`). */
const THE_LUAT: Partial<Record<Luat, Power[]>> = { bom: ['bomb'], trao: ['swap'], mayMan: ['x2', 'eye'] };
export const EMOJI_LUAT: Record<LuatNgay, string> = { xemTruoc: '👀', bom: '💣', trao: '🔄', thep: '❤️', mayMan: '🍀', xao: '🔀', trum: '👑' };

const NGAY_MS = 86_400_000;
/** Số ngày từ 1970-01-01 của chuỗi YYYY-MM-DD (không phụ thuộc múi giờ máy). */
function soNgay(ngay: string): number {
  const [y, m, d] = ngay.split('-').map(Number);
  return Math.floor(Date.UTC(y!, (m ?? 1) - 1, d ?? 1) / NGAY_MS);
}
const raNgay = (n: number): string => new Date(n * NGAY_MS).toISOString().slice(0, 10);
export const homQua = (ngay: string): string => raNgay(soNgay(ngay) - 1);
export const ngayMai = (ngay: string): string => raNgay(soNgay(ngay) + 1);
/** 0 = Chủ Nhật … 6 = Thứ Bảy. */
export const thuCua = (ngay: string): number => new Date(soNgay(ngay) * NGAY_MS).getUTCDay();
export const luatNgay = (ngay: string): LuatNgay => LUAT_THEO_THU[thuCua(ngay)]!;
/** Các luật đơn của ngày — Chủ Nhật là cặp của tuần đó. */
export function cacLuatNgay(ngay: string): readonly Luat[] {
  const l = luatNgay(ngay);
  if (l !== 'trum') return [l];
  return CAP_TRUM[Math.floor(soNgay(ngay) / 7) % CAP_TRUM.length]!;
}
/** Luật áp ở cửa (0-based): cửa 1 trơn · cửa 2 và 4 luật của ngày · cửa 3 chỉ đếm tim (ngày Xáo nhẹ thì xáo cả cửa 3). */
export function luatCua(cua: number, ngay: string): readonly Luat[] {
  const ds = cacLuatNgay(ngay);
  if (cua <= 0) return [];
  if (cua === 2) return ds.filter((l) => l === 'xao' && luatNgay(ngay) === 'xao');
  return ds;
}
/* ---------- CHUỖI NGÀY (qua cửa 1 là giữ lửa; mốc 3 · 7 · 30 thưởng xu) ---------- */
export const KHOA_CHUOI = 'mm.thuThach.chuoi';
export interface ChuoiNgay { so: number; ngayCuoi: string | null }
/** Thưởng xu ở mốc chuỗi — cộng bằng đúng đường của thưởng thử thách (store.addScore). */
export const MOC_CHUOI: Readonly<Record<number, number>> = { 3: 100, 7: 300, 30: 1500 };
/**
 * Ghi lửa hôm nay. Cùng ngày ghi lại (chơi lại sau nút reset debug) → KHÔNG cộng lần hai, không thưởng lần hai.
 * Hôm qua có lửa → +1; đứt → bắt đầu lại từ 1.
 */
export function ghiChuoi(c: ChuoiNgay, ngay: string): { chuoi: ChuoiNgay; moc: number | null } {
  if (c.ngayCuoi === ngay) return { chuoi: c, moc: null };
  const so = c.ngayCuoi === homQua(ngay) ? c.so + 1 : 1;
  return { chuoi: { so, ngayCuoi: ngay }, moc: MOC_CHUOI[so] ? so : null };
}
/** Chuỗi đang sống (hôm nay hoặc hôm qua còn lửa); đứt thì 0. */
export const chuoiHienTai = (c: ChuoiNgay, ngay: string): number =>
  c.ngayCuoi === ngay || c.ngayCuoi === homQua(ngay) ? c.so : 0;
export function docChuoi(): ChuoiNgay {
  try {
    const x = JSON.parse(localStorage.getItem(KHOA_CHUOI) ?? 'null') as Partial<ChuoiNgay> | null;
    if (x && typeof x.so === 'number') return { so: x.so, ngayCuoi: typeof x.ngayCuoi === 'string' ? x.ngayCuoi : null };
  } catch { /* hỏng thì làm lại */ }
  return { so: 0, ngayCuoi: null };
}
export function luuChuoi(c: ChuoiNgay): void {
  try { localStorage.setItem(KHOA_CHUOI, JSON.stringify(c)); } catch { /* chế độ riêng tư */ }
}

/* ---------- THẺ KẾT QUẢ + CHỮ KHOE (kiểu Wordle: chỉ kết quả, không lộ vị trí thẻ) ---------- */
export type OKetQua = 'q1' | 'q2' | 'q3' | 'q4' | 'tr' | '';
/** Mỗi cửa một ô: qua ở lượt mấy (q1–q4), trượt (tr) hay chưa tới (''). */
export function oKetQua(s: TrangThaiTT, soCua: number = SO_CUA): OKetQua[] {
  return Array.from({ length: soCua }, (_, i) => {
    if (i < s.cua) return `q${Math.min(4, Math.max(1, s.luotQua[i] ?? 1))}` as OKetQua;
    if (i === s.cua && s.het) return 'tr';
    return '';
  });
}
export const EMOJI_O: Record<OKetQua, string> = { q1: '🟩', q2: '🟨', q3: '🟧', q4: '🟧', tr: '🟥', '': '⬜' };
/** Số thứ tự thử thách: #1 = 01.12.2026 (ngày ra luật của ngày). */
export const soThuThach = (ngay: string): number => soNgay(ngay) - soNgay('2026-12-01') + 1;
/** Ghép chữ khoe — các mẩu chữ đã dịch do màn hình đưa vào; `chuoi`/`link` rỗng thì bỏ dòng. */
export function chuChiaSe(p: { dau: string; bac: string; o: readonly OKetQua[]; quen: string; chuoi?: string; link?: string }): string {
  return [p.dau, p.bac, `${p.o.map((x) => EMOJI_O[x]).join('')}  ${p.quen}`, p.chuoi, p.link].filter(Boolean).join('\n');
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
      // bậc kẹp 0..4: bản lưu lạ (sửa tay, bản sau đổi bảng) không được hiện khoá dịch thô "tn.bac.9"
      return { ...moi(ngay), ...tho, bac: kepBac(tho.bac), luotQua: Array.isArray(tho.luotQua) ? tho.luotQua : [] };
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
