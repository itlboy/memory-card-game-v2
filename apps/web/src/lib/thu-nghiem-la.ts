/**
 * THỬ NGHIỆM A/B KIỂU LÁ (02.12.2026, chủ dự án: "lá bài thì thử nghiệm A/B testing được không? tôi thấy A ok đó nhưng vẫn muốn thử
 * nghiệm thêm" — mockup duyệt bản 4 https://claude.ai/artifact/CJeYfqYotyZKn5aAP2J8yj: mặt nhạt theo hình, viền đều không gờ, khe rộng, lưng phẳng không loá).
 * Chia 50/50 CỐ ĐỊNH theo máy (băm mã máy ẩn danh). Nhóm 'thach' → `<html data-la="thach">` (CSS ở styles/la-thach.css, khe ở useBoardFit `gapFor`); nhóm 'cu' giữ lá cũ.
 * Nhóm gắn vào MỌI sự kiện (`nhom_la`, OpenPanel "Thử nghiệm lá") + thuộc tính người dùng GA `nhom_la` → so số ván, tỉ lệ chơi hết,
 * thời lượng, quay lại giữa hai nhóm. Trang Debug đổi được nhóm (`mm.tn.la`) để xem cả hai.
 *
 * CHÍNH THỨC (02.12.2026, chủ dự án: "đẩy bản thẻ mới lên chính thức"): MỌI máy dùng lá thạch, hết chia 50/50. Debug vẫn đổi về lá
 * cũ để so; `nhom_la` vẫn gửi (biết máy nào đang tự chọn lá cũ).
 *
 * MẶT KEM (02.12.2026 tối, góp ý người chơi iPhone tiếng Trung: "图案和卡片背景色改得都难分辨了" — hình và màu nền khó phân
 * biệt): 1.11.70 về hẳn lá cũ, rồi chủ dự án chốt "giữ lá thạch chỉ đổi mặt về kem" — lá thạch (khe rộng, viền đều, lưng phẳng)
 * vẫn là mặc định, mặt ngửa nền kem chung (styles/la-thach.css). Khoá lưu `mm.tn.la2` (lựa chọn Debug cũ không còn tác dụng).
 */
import { ref } from 'vue';

export type NhomLa = 'thach' | 'cu';
const KHOA = 'mm.tn.la2';
function bam(s: string): number { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function chon(): NhomLa {
  try { const v = localStorage.getItem(KHOA); if (v === 'thach' || v === 'cu') return v; } catch { /* bỏ qua */ }
  if (import.meta.env.MODE === 'test') return 'cu';   // test chạy cố định trên lá cũ
  return 'thach';
}
export const nhomLa = ref<NhomLa>(chon());
function apDung(): void { if (typeof document !== 'undefined') document.documentElement.dataset.la = nhomLa.value === 'thach' ? 'thach' : 'cu'; }
apDung();
/** Debug: đổi nhóm của máy này (ghi đè phép chia). */
export function doiNhomLa(): void {
  nhomLa.value = nhomLa.value === 'thach' ? 'cu' : 'thach';
  try { localStorage.setItem(KHOA, nhomLa.value); } catch { /* bỏ qua */ }
  apDung();
}
/** Sắc độ (0–359) riêng của một hình — hai lá cùng hình cùng màu. */
export const sacLa = (kyHieu: string): number => bam(kyHieu) % 360;
