/**
 * NHIỆM VỤ ONLINE: CHƠI 3 VÁN MỖI NGÀY (02.12.2026, mockup duyệt https://claude.ai/artifact/EsdTH59uAmwMYHubQAMW4i; chủ dự án:
 * "mỗi ngày nếu ai đó chơi hết 3 ván phòng online sẽ được thưởng giống như thử thách hàng ngày — đòn bẩy giữ chân, thêm người chơi").
 *
 * Ván TÍNH: chơi tới hết (bảng kết quả hiện ra), mình là người chơi (không phải người xem), có ÍT NHẤT 1 NGƯỜI THẬT KHÁC — phòng
 * chỉ mình với máy thì không tính (cày bằng máy dễ). Thắng thua đều tính. Ngày theo giờ VN từ đồng hồ máy chủ (như Thử thách).
 * Thưởng = mức cao nhất của Thử thách: gốc 2% số xu (2.000–5.000) × 2, tối đa 10.000; bảng tuần cộng phần cố định 2.000 × 2.
 * Đếm ở MÁY như Thử thách (cùng mức tin cậy; thưởng nhỏ, có trần) — server không cần đổi.
 */
import { computed, ref } from 'vue';
import { bayGio, ngayVN } from './gio-may-chu';
import { gocThuong, THUONG_TUAN, TRAN_TONG } from './thu-thach-ngay';
import { store } from './storage';
import { ghiThuong } from './taikhoan';
import { suKien } from './phan-tich';

export const SO_VAN_NV = 3;
const KHOA = 'mm.nvOnline';
interface NvOnline { ngay: string; van: number; daNhan: boolean }

const homNay = (): string => ngayVN(bayGio());
function doc(): NvOnline {
  try {
    const d = JSON.parse(localStorage.getItem(KHOA) ?? 'null') as NvOnline | null;
    if (d && d.ngay === homNay()) return { ngay: d.ngay, van: Math.max(0, Math.min(SO_VAN_NV, Math.trunc(d.van) || 0)), daNhan: !!d.daNhan };
  } catch { /* hỏng thì làm lại */ }
  return { ngay: homNay(), van: 0, daNhan: false };
}
function luu(d: NvOnline): void {
  try { localStorage.setItem(KHOA, JSON.stringify(d)); } catch { /* chế độ riêng tư */ }
}

/** Trạng thái hôm nay (đọc lại mỗi lần cần — qua 0h tự sang ngày mới). */
export const nvOnline = ref<NvOnline>(doc());
export function lamMoiNv(): void { nvOnline.value = doc(); }

/** Xu thưởng khi xong (theo số xu đang có). */
export const thuongNv = (soXu: number): number => Math.min(TRAN_TONG, gocThuong(soXu) * 2);
/** Phần cộng bảng tuần (như Thử thách qua hết ở lượt 1). */
export const THUONG_TUAN_NV = THUONG_TUAN * 2;

export const xongNv = computed(() => nvOnline.value.van >= SO_VAN_NV);
export const nhanDuocNv = computed(() => xongNv.value && !nvOnline.value.daNhan);

/**
 * Ghi một ván online vừa xong. `coNguoiKhac` = có ít nhất một người thật khác cùng chơi (không tính máy).
 * Trả về số ván hôm nay SAU khi ghi (để bảng kết quả báo "2/3").
 */
export function ghiVanNv(coNguoiKhac: boolean): number {
  const d = doc();
  if (coNguoiKhac && d.van < SO_VAN_NV) { d.van += 1; luu(d); suKien('nv_online_van', { van: d.van }); }
  nvOnline.value = d;
  return d.van;
}

/**
 * Nhận thưởng: cộng xu (không nhân Giờ vàng — như Thử thách), ghi sổ thưởng (tài khoản: /api/me/thuong; khách: phần ngoài tuần).
 * Trả số xu đã cộng, 0 nếu chưa đủ / đã nhận.
 */
export function nhanNv(): number {
  const d = doc();
  if (d.van < SO_VAN_NV || d.daNhan) return 0;
  const xu = thuongNv(store.totalScore());
  d.daNhan = true;
  luu(d);
  nvOnline.value = d;
  store.addScore(xu, false);
  ghiThuong(xu, Math.min(xu, THUONG_TUAN_NV));
  suKien('nv_online_nhan', { xu });
  return xu;
}

/*
 * TỰ NHẬN + POPUP BÁO XONG (14.12.2026, mockup duyệt https://claude.ai/artifact/24bcV3xXFscpm6hrmYF9RZ; chủ dự án: "hiện tại ko tự
 * động cộng mà người dùng phải bấm vào"): đủ 3 ván là xu tự vào ví và NvXongPopup bật lên báo. `nvBao` = số xu vừa cộng (null = ẩn).
 * Gọi ở: hết ván online (trễ tới khi bảng kết quả hiện) + mở app / vào sảnh (ai đủ 3 ván từ trước mà chưa bấm nhận).
 */
export const nvBao = ref<number | null>(null);
let henBao: ReturnType<typeof setTimeout> | undefined;
export function tuNhanNv(treMs = 0): void {
  if (!nhanDuocNv.value || henBao) return;
  const lam = (): void => {
    henBao = undefined;
    const xu = nhanNv();
    if (xu > 0) { nvBao.value = xu; suKien('nv_online_tu_nhan', { xu }); }
  };
  if (treMs > 0) henBao = setTimeout(lam, treMs); else lam();
}
