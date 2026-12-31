import { ref } from 'vue';
import { laApp, nenApp } from './native';
import { LINK_PLAY_APP, STORE_APP } from './goi-y-app';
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
interface DaXin { lan: number; luc: number; ds?: number[]; daBam?: boolean }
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
  // HỘP LỜI NHẮN (02.12.2026) là giao diện web → mọi bản app đều hiện được, không cần plugin. Đã bấm "Viết đánh giá" → thôi hỏi.
  if (!laApp) return false;
  let moLuc = 0;
  try { moLuc = Number(localStorage.getItem('mm.daMo')) || 0; } catch { /* chế độ riêng tư */ }
  const da = docDaXin();
  if (da.daBam || !duDieuKien(bayGio, moLuc, store.boDem().van ?? 0, da)) return false;
  const cu = da.ds ?? (da.lan > 0 ? Array<number>(da.lan).fill(da.luc) : []);
  const moi: DaXin = { lan: da.lan + 1, luc: bayGio, ds: [...cu.filter((t) => bayGio - t < DK.cuaSoNgay * NGAY), bayGio] };
  try { localStorage.setItem(KHOA, JSON.stringify(moi)); } catch { /* chế độ riêng tư */ }
  // HỘP CỦA HỆ ĐIỀU HÀNH (14.12.2026, chủ dự án duyệt): Apple 5.6.1 cấm hộp xin đánh giá tự vẽ, và chấm sao một chạm ngay trong
  // app ăn đứt "rời app sang store viết bài" (0 đánh giá US). Có plugin → gọi thẳng; bản app cũ chưa có plugin → tấm cũ.
  if (coPlugin()) {
    suKien('xin_danh_gia', { lan: moi.lan, ly_do: ly, cach: 'he_thong' });
    try {
      const { InAppReview } = await import('@capacitor-community/in-app-review');
      await InAppReview.requestReview();
      return true;
    } catch { /* plugin lỗi → rơi xuống tấm */ }
  }
  hopDanhGia.value = { ly, lan: moi.lan, thu: false };
  return true;
}

/*
 * HỘP LỜI NHẮN XIN ĐÁNH GIÁ (02.12.2026, mockup duyệt https://claude.ai/artifact/SrA1W3FyqwodRP3mhSFhCN + lời đã sửa trong
 * https://claude.ai/artifact/6VNuw2oUsgmdF6Ueued3MK): thay hộp của hệ điều hành bằng tấm của app → ĐẾM ĐƯỢC người chơi có bấm không
 * (`xin_danh_gia` = hiện · `xin_danh_gia_bam` · `xin_danh_gia_sau`). "Viết đánh giá" mở thẳng trang viết đánh giá trên store.
 * KHÔNG hỏi "có thích không" trước, KHÔNG xin riêng 5 sao/đánh giá tốt, KHÔNG tặng quà — luật Apple + Google.
 * Rủi ro: Apple từng nhắc app tự vẽ hộp xin đánh giá — bị nhắc thì iOS quay về hộp hệ thống (`thuHopDanhGia`), giữ tấm cho Android.
 */
export const hopDanhGia = ref<{ ly: KhoanhKhac | 'debug'; lan: number; thu: boolean } | null>(null);
export const LINK_VIET_DANH_GIA = nenApp === 'ios' ? `${STORE_APP.ios.url}?action=write-review` : nenApp === 'android' ? LINK_PLAY_APP : STORE_APP.android.url;
/** Bấm "Viết đánh giá": ghi sổ để không bao giờ hỏi lại (trừ hộp thử ở Debug). */
export function ghiDaBamDanhGia(): void {
  try { localStorage.setItem(KHOA, JSON.stringify({ ...docDaXin(), daBam: true })); } catch { /* bỏ qua */ }
}
/**
 * ĐO SAU KHI BẤM ĐI ĐÁNH GIÁ (04.12.2026, chủ dự án: "họ lại không làm phải không?" → duyệt đo): app không biết người chơi có chấm
 * sao trên store không, nhưng biết họ Ở STORE BAO LÂU. Sau khi bấm link đánh giá: app ẩn đi rồi quay lại → `danh_gia_ve`
 * (giay_o_store = số giây ở store; vài giây = đóng ngay, ≥ 20–30 giây = nhiều khả năng đã chấm/viết). Bấm mà app KHÔNG ẩn trong
 * 4 giây → `danh_gia_khong_mo` (link không mở được store). `noi_bam`: hop (tấm xin đánh giá) · menu (nút Đánh giá app).
 */
export function doSauKhiBamDanhGia(nguon: 'hop' | 'menu', thu = false): void {
  if (thu || typeof document === 'undefined') return;
  let anLuc = 0;
  const xong = (): void => { document.removeEventListener('visibilitychange', doi); clearTimeout(henMo); clearTimeout(henBo); };
  const doi = (): void => {
    if (document.hidden) { anLuc = Date.now(); clearTimeout(henMo); return; }
    if (anLuc) { suKien('danh_gia_ve', { noi_bam: nguon, giay_o_store: Math.round((Date.now() - anLuc) / 1000) }); xong(); }
  };
  document.addEventListener('visibilitychange', doi);
  const henMo = setTimeout(() => { if (!anLuc) { suKien('danh_gia_khong_mo', { noi_bam: nguon }); xong(); } }, 4000);
  const henBo = setTimeout(xong, 30 * 60_000);   // ở store quá 30 phút: thôi đo
}
/** Trang Debug: hiện tấm ngay, không điều kiện, không ăn lượt xin, không gửi thống kê. */
export function moHopDanhGiaThu(): void { hopDanhGia.value = { ly: 'debug', lan: 0, thu: true }; }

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

/**
 * NÚT "ĐÁNH GIÁ LẬT THẺ" TRÊN ANDROID (31.12.2026, chủ dự án gửi ảnh: link Play chỉ ra TẤM THU GỌN, không có chỗ chấm sao).
 * Play không có link mở thẳng ô viết đánh giá như iOS (`?action=write-review`). Nên: gọi HỘP CHẤM SAO CỦA GOOGLE ngay trong app
 * (In-App Review — hộp là activity riêng nên app bị ẩn → `document.hidden`). Google tự giới hạn số lần, có thể KHÔNG hiện gì: sau
 * 1,5 giây app vẫn không bị ẩn → mở trang app đầy đủ trong Play Store (`market://`). Người đang tham gia BETA không chấm sao công khai
 * được ở cả hai nơi — giới hạn của Google, không phải lỗi app.
 */
export async function moDanhGiaAndroid(linkPlay: string): Promise<void> {
  const moPlay = (): void => { location.href = linkPlay; };
  if (!coPlugin()) { moPlay(); return; }
  let daAn = false;
  const doi = (): void => { if (document.hidden) daAn = true; };
  document.addEventListener('visibilitychange', doi);
  try {
    const { InAppReview } = await import('@capacitor-community/in-app-review');
    await InAppReview.requestReview();
  } catch { /* lỗi → mở Play */ }
  setTimeout(() => { document.removeEventListener('visibilitychange', doi); if (!daAn && !document.hidden) moPlay(); }, 1500);
}
