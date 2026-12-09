import { ref } from 'vue';

/*
 * CỜ QUỐC GIA cạnh người chơi (09.12.2026, mockup duyệt https://claude.ai/artifact/2gZ8wdkdHxupjANCMkqqQg — chủ dự án: "kết hợp
 * như đề xuất"). Nước do SERVER đọc từ header Cloudflare (engine `maNuoc`), app không tự khai. Đây chỉ giữ công tắc
 * "Hiện cờ nước tôi" (Cài đặt online, đo bằng mo_chuc_nang `co_qg` {bat}): TẮT thì vào phòng gửi `?anco=1`, gửi điểm/hồ sơ kèm `anCo: true` → server không gắn cờ cho mình.
 * Chỗ hiện: chip trong ván = góc avatar (CoNuoc `goc`, chip người chờ lượt hẹp tới mức ẩn tên); bảng xếp hạng + phòng chờ = sau tên.
 */
const KHOA = 'mm.anCo';
export const anCo = ref((() => { try { return localStorage.getItem(KHOA) === '1'; } catch { return false; } })());
export function datAnCo(an: boolean): void {
  anCo.value = an;
  try { if (an) localStorage.setItem(KHOA, '1'); else localStorage.removeItem(KHOA); } catch { /* chế độ riêng tư */ }
}
/** 'VN' → '🇻🇳' (hai ký tự chỉ vùng) — tên file ảnh cờ Noto 3D có sẵn của bộ thẻ "Cờ quốc gia". */
export const coEmoji = (qg: string): string => String.fromCodePoint(...[...qg.toUpperCase()].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65));
