/**
 * GIAO DIỆN MÁY TÍNH (03.12.2026, mockup duyệt https://claude.ai/artifact/FdJnCjf5nyntasvApHJjdE — phương án A trong KHUNG BAO
 * QUANH): cửa sổ rộng + chuột thì app không còn là cột điện thoại giữa màn mà là một khung bo tròn trải gần kín cửa sổ, có thanh
 * điều hướng trái (ThanhTrai.vue), trang chủ dồn chức năng chính vào giữa, màn chơi có cánh trái (giờ + người chơi + emoji).
 *
 * CHỈ BẬT KHI: cờ Debug "Giao diện máy tính" (`mm.tn.may`) VÀ `(min-width: 1100px) and (hover: hover) and (pointer: fine)`.
 * Điện thoại, iPad, app iOS/Android không bao giờ khớp media đó → không đổi gì. Tắt cờ là về cột cũ ngay.
 *
 * Dấu hiệu cho CSS: `<html data-may>` (styles/may-tinh.css), thêm `data-may-gon` khi cửa sổ < 1300px (thanh trái chỉ còn icon).
 * Logic ván / online / tính điểm KHÔNG đọc cờ này — chỉ bố cục.
 */
import { computed, ref } from 'vue';

const KHOA = 'mm.tn.may';
const MEDIA = '(min-width: 1100px) and (hover: hover) and (pointer: fine)';
const MEDIA_GON = '(max-width: 1299.98px)';

function doc(): boolean {
  try { return localStorage.getItem(KHOA) === '1'; } catch { return false; }
}

/** Cờ Debug (lưu theo máy). */
export const coMay = ref(doc());
const khop = ref(false);
const gon = ref(false);

/** Đang dùng giao diện máy tính (cờ bật + cửa sổ đủ rộng + chuột). */
export const laMay = computed(() => coMay.value && khop.value);
/** Cửa sổ máy tính hẹp (1100–1300px): thanh trái chỉ còn icon. */
export const laMayGon = computed(() => laMay.value && gon.value);

function apDung(): void {
  if (typeof document === 'undefined') return;
  const d = document.documentElement.dataset;
  if (laMay.value) d.may = ''; else delete d.may;
  if (laMayGon.value) d.mayGon = ''; else delete d.mayGon;
}

if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
  const m = window.matchMedia(MEDIA);
  const g = window.matchMedia(MEDIA_GON);
  khop.value = m.matches; gon.value = g.matches;
  m.addEventListener?.('change', (e) => { khop.value = e.matches; apDung(); });
  g.addEventListener?.('change', (e) => { gon.value = e.matches; apDung(); });
}
apDung();

/** Debug: bật/tắt giao diện máy tính trên máy này. */
export function datCoMay(bat: boolean): void {
  coMay.value = bat;
  try { if (bat) localStorage.setItem(KHOA, '1'); else localStorage.removeItem(KHOA); } catch { /* bỏ qua */ }
  apDung();
}
