import { laApp } from './native';
import { suKien } from './phan-tich';
import { store } from './storage';
import { vuaThang as vuaThangGv } from './gio-vang';

/**
 * XIN ĐÁNH GIÁ APP (26.11.2026, chủ dự án: "có nên xin review người dùng không? chúng ta đang cần review" → duyệt hướng dùng HỘP
 * ĐÁNH GIÁ CỦA HỆ ĐIỀU HÀNH, plugin @capacitor-community/in-app-review). Không tự vẽ hộp riêng dẫn ra store.
 *
 * LUẬT (bản 2, 29.11.2026 — chủ dự án duyệt kế hoạch: 7 ngày chỉ hỏi được 2 lần vì luật cũ quá chặt):
 *  - Hỏi lúc VUI (`KhoanhKhac`): vừa THẮNG một ván, qua MÀN CHỐT chiến dịch, LÊN BẬC Chỉ số trí nhớ, PHÁ KỶ LỤC — và đã về trang
 *    chủ. Không bao giờ giữa ván, không sau ván thua.
 *  - Đủ gắn bó: (dùng app ≥ 2 NGÀY và ≥ 5 ván) HOẶC ≥ 15 ván (người mới mà chơi nhiều trong ngày đầu cũng tính).
 *  - Thưa: cách lần trước ≥ 45 ngày, tối đa 3 lần trong 365 ngày (iOS cũng tự giới hạn 3 lần/năm và có thể KHÔNG hiện hộp — app
 *    không biết người chơi có thấy hay không, nên chỉ đếm số lần ĐÃ XIN).
 *  - KHÔNG đổi quà lấy đánh giá (tặng xu / Premium để xin 5 sao) — vi phạm luật cả App Store lẫn Google Play.
 * Bản app cũ nhận cập nhật nóng chưa có plugin → `isPluginAvailable` = false → im lặng (không nâng `minNative`).
 */
const KHOA = 'mm.danhGia';
const NGAY = 86_400_000;
export const DK = { ngayDung: 2, vanToiThieu: 5, vanNhieu: 15, cachNgay: 45, toiDa: 3, cuaSoNgay: 365 } as const;
/** `ds` = mốc các lần đã xin (bản 2); bản cũ chỉ có `lan` + `luc` (lần gần nhất). */
interface DaXin { lan: number; luc: number; ds?: number[] }
export type KhoanhKhac = 'thang' | 'man_chot' | 'len_bac' | 'ky_luc';

function docDaXin(): DaXin {
  try { const v = JSON.parse(localStorage.getItem(KHOA) ?? 'null') as DaXin | null; return v && v.lan >= 0 ? v : { lan: 0, luc: 0 }; } catch { return { lan: 0, luc: 0 }; }
}
function coPlugin(): boolean {
  const cap = (globalThis as { Capacitor?: { isPluginAvailable?: (n: string) => boolean } }).Capacitor;
  return laApp && cap?.isPluginAvailable?.('InAppReview') === true;
}

/** Có nên xin lúc này không (thuần — test gọi thẳng). */
export function duDieuKien(bayGio: number, moLuc: number, soVan: number, da: DaXin): boolean {
  const ganBo = (moLuc > 0 && bayGio - moLuc >= DK.ngayDung * NGAY && soVan >= DK.vanToiThieu) || soVan >= DK.vanNhieu;
  if (!ganBo) return false;
  // Số lần trong 365 ngày gần nhất; bản lưu cũ (chỉ có `lan` + `luc`) → coi các lần cũ đều nằm ở mốc `luc`
  const ds = da.ds ?? (da.lan > 0 ? Array<number>(da.lan).fill(da.luc) : []);
  if (ds.filter((t) => bayGio - t < DK.cuaSoNgay * NGAY).length >= DK.toiDa) return false;
  return !da.luc || bayGio - da.luc >= DK.cachNgay * NGAY;
}

let vuaThang = false;
let lyDo: KhoanhKhac = 'thang';
const UU_TIEN: Record<KhoanhKhac, number> = { thang: 0, ky_luc: 1, man_chot: 2, len_bac: 3 };
/** Gọi khi người chơi vừa THẮNG một ván (offline, đấu máy, online). */
export function ghiVuaThang(): void { ghiKhoanhKhac('thang'); vuaThangGv.value = true; }
/** Khoảnh khắc vui khác (qua màn chốt, lên bậc Chỉ số, phá kỷ lục) — giữ lý do "lớn" nhất trong lượt này cho GA. */
export function ghiKhoanhKhac(l: KhoanhKhac): void {
  if (!vuaThang || UU_TIEN[l] > UU_TIEN[lyDo]) lyDo = l;
  vuaThang = true;
}
/** Lần về trang chủ này đã hiện tấm hỏi bật nhắc giờ vàng — không xin đánh giá chồng lên (App.vue). */
export function boVuaThang(): void { vuaThang = false; }

/** Gọi khi về trang chủ. Chỉ xin nếu ván vừa rồi thắng và đủ mọi điều kiện ở trên. */
export async function thuXinDanhGia(bayGio = Date.now()): Promise<boolean> {
  if (!vuaThang) return false;
  vuaThang = false;
  const ly = lyDo; lyDo = 'thang';
  if (!coPlugin()) return false;
  let moLuc = 0;
  try { moLuc = Number(localStorage.getItem('mm.daMo')) || 0; } catch { /* chế độ riêng tư */ }
  const da = docDaXin();
  if (!duDieuKien(bayGio, moLuc, store.boDem().van ?? 0, da)) return false;
  const cu = da.ds ?? (da.lan > 0 ? Array<number>(da.lan).fill(da.luc) : []);
  const moi: DaXin = { lan: da.lan + 1, luc: bayGio, ds: [...cu.filter((t) => bayGio - t < DK.cuaSoNgay * NGAY), bayGio] };
  try { localStorage.setItem(KHOA, JSON.stringify(moi)); } catch { /* chế độ riêng tư */ }
  suKien('xin_danh_gia', { lan: moi.lan, ly_do: ly });
  try {
    const { InAppReview } = await import('@capacitor-community/in-app-review');
    await InAppReview.requestReview();
    return true;
  } catch { return false; }
}

/**
 * THỬ HỘP ĐÁNH GIÁ (01.12.2026, chủ dự án: "tôi muốn test thử hộp đó") — nút "Hộp đánh giá" ở trang debug. Gọi THẲNG hộp của
 * hệ điều hành: bỏ qua mọi điều kiện ở trên, KHÔNG ghi `mm.danhGia` (không ăn lượt xin của người chơi thật), KHÔNG gửi GA.
 * iOS/Google vẫn tự quyết có hiện hay không (TestFlight không bao giờ hiện, Android cài ngoài Play không hiện, quá số lần).
 */
export async function thuHopDanhGia(): Promise<'da-goi' | 'khong-co'> {
  if (!coPlugin()) return 'khong-co';
  try {
    const { InAppReview } = await import('@capacitor-community/in-app-review');
    await InAppReview.requestReview();
    return 'da-goi';
  } catch { return 'khong-co'; }
}
