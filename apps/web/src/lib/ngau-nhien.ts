/**
 * NHỊP ĐỔI NGẪU NHIÊN của hình nền + nhạc nền (26.11.2026 30 phút; 09.12.2026 hạ còn 10 phút. Chủ dự án 26.11: "khoảng 30 phút một lần nhé, và
 * không đổi khi trong ván"). Bản đầu đổi mỗi lần về trang chủ — chơi ván ngắn thì vài phút đổi một lần, loạn mắt.
 *
 * Mốc lần đổi cuối lưu ở localStorage để tính XUYÊN các lần mở app: mở lại sau 10 phút thì chưa đổi, sau 40 phút thì đổi.
 * Hình nền và nhạc dùng CHUNG một mốc nên đổi cùng lúc. App.vue hỏi `denGioDoi()` (lúc mở app, lúc rời ván, mỗi phút khi
 * đang ở ngoài ván, lúc app hiện lại) rồi mới gọi hai hàm đổi; đang trong ván thì App không hỏi.
 */
// 10 phút từ 09.12.2026 (chủ dự án: "nhạc nền giảm xuống 10 phút"), trước là 30
export const NHIP_NGAU_NHIEN_MS = 10 * 60_000;
const KHOA = 'mm.nn.luc';

/** Đã đủ NHIP_NGAU_NHIEN_MS (10 phút) kể từ lần đổi cuối chưa. Chưa có mốc (vừa bật, hoặc bộ nhớ bị xoá) = chưa: mốc được đặt lúc bật. */
export function denGioDoi(bayGio = Date.now()): boolean {
  let luc = NaN;
  try { luc = Number(localStorage.getItem(KHOA)); } catch { /* chế độ riêng tư */ }
  if (!Number.isFinite(luc) || luc <= 0) { ghiMocDoi(bayGio); return false; }
  // đồng hồ máy bị chỉnh lùi: mốc nằm ở tương lai → coi như vừa đổi, đặt lại mốc
  if (luc > bayGio) { ghiMocDoi(bayGio); return false; }
  return bayGio - luc >= NHIP_NGAU_NHIEN_MS;
}

/** Ghi "vừa đổi" — gọi sau mỗi lần đổi và lúc người chơi bật mục Ngẫu nhiên (bật là đổi ngay một lần). Tính luôn là vừa đổi hình nền. */
export function ghiMocDoi(bayGio = Date.now()): void {
  try { localStorage.setItem(KHOA, String(bayGio)); } catch { /* chế độ riêng tư */ }
  ghiMocCanh(bayGio);
}

/*
 * HÌNH NỀN ĐỔI SAU MỖI VÁN (09.12.2026, chủ dự án: "đổi sau mỗi ván, nhưng vẫn tối đa 1 lần trong 5 phút"). Mốc RIÊNG của hình
 * nền: rời ván mà đã ≥ 5 phút từ lần đổi hình nền trước thì đổi. Nhạc nền vẫn theo nhịp 30 phút chung ở trên (chưa đổi theo ván).
 */
export const NHIP_CANH_SAU_VAN_MS = 5 * 60_000;
const KHOA_CANH = 'mm.nn.canh';
export function ghiMocCanh(bayGio = Date.now()): void {
  try { localStorage.setItem(KHOA_CANH, String(bayGio)); } catch { /* chế độ riêng tư */ }
}
/** Đã đủ 5 phút kể từ lần đổi hình nền cuối chưa. Chưa có mốc = đủ (lần rời ván đầu tiên được đổi). Mốc ở tương lai = chưa. */
export function duNhipCanhSauVan(bayGio = Date.now()): boolean {
  let luc = NaN;
  try { luc = Number(localStorage.getItem(KHOA_CANH)); } catch { /* chế độ riêng tư */ }
  if (!Number.isFinite(luc) || luc <= 0) return true;
  if (luc > bayGio) { ghiMocCanh(bayGio); return false; }
  return bayGio - luc >= NHIP_CANH_SAU_VAN_MS;
}
