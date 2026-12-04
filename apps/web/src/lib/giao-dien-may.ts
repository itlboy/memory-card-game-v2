/**
 * GIAO DIỆN MÁY TÍNH (03.12.2026, mockup duyệt https://claude.ai/artifact/FdJnCjf5nyntasvApHJjdE — phương án A trong KHUNG BAO
 * QUANH): cửa sổ rộng + chuột thì app không còn là cột điện thoại giữa màn mà là một khung bo tròn trải gần kín cửa sổ, có thanh
 * điều hướng trái (ThanhTrai.vue), trang chủ dồn chức năng chính vào giữa, màn chơi có cánh trái (giờ + người chơi + emoji).
 *
 * MỞ CHO MỌI NGƯỜI 1.11.108 (04.12.2026, chủ dự án: "mở giao diện máy tính cho mọi người luôn"): bật khi
 * `(min-width: 1100px) and (hover: hover) and (pointer: fine)`. Điện thoại, iPad, app iOS/Android không bao giờ khớp media đó.
 * Công tắc Debug "Giao diện máy tính" còn giữ để TẮT trên máy này (`mm.tn.may` = '0') — so với cột điện thoại cũ.
 *
 * Dấu hiệu cho CSS: `<html data-may>` (styles/may-tinh.css), thêm `data-may-gon` khi cửa sổ < 1300px (thanh trái chỉ còn icon).
 * Logic ván / online / tính điểm KHÔNG đọc cờ này — chỉ bố cục.
 */
import { computed, ref, watch } from 'vue';
import { moChucNang } from './phan-tich';
import { laApp } from './native';
import { laCong } from './nen-fb';

const KHOA = 'mm.tn.may';
/*
 * BẢN CỔNG (CrazyGames…, 04.12.2026): khung NGANG thu nhỏ (trang vỏ cao ≥ 560 → iframe ~1000×560) — bật giao diện ngang từ
 * 960px và chỉ cần màn ngang, KHÔNG đòi chuột (CrazyGames di động 800×450 cảm ứng vẫn là khung ngang).
 */
const MEDIA = laCong ? '(min-width: 960px) and (min-aspect-ratio: 5/4)' : '(min-width: 1100px) and (hover: hover) and (pointer: fine)';
/* Thanh gọn (chỉ icon, ẩn sidebar phải) dưới 1300px; BẢN CỔNG dưới 1100 (04.12.2026, chủ dự án chụp CrazyGames 1216×684: "nhiều khoảng
   trống thế") — `--giua` tự co theo chỗ còn lại (may-tinh.css) nên từ ~1100 đã đủ chỗ cho cả thanh trái đầy đủ lẫn sidebar phải. */
const MEDIA_GON = laCong ? '(max-width: 1099.98px)' : '(max-width: 1299.98px)';

function doc(): boolean {
  try { return localStorage.getItem(KHOA) !== '0'; } catch { return true; }
}

/** Bật (mặc định) / tắt bằng Debug trên máy này. */
export const coMay = ref(doc());
const khop = ref(false);
const gon = ref(false);

/** Đang dùng giao diện máy tính (cờ bật + cửa sổ đủ rộng + chuột). */
// App gói (iOS/Android) KHÔNG BAO GIỜ dùng (iPad gắn bàn phím có trackpad vẫn khớp media "chuột") — chỉ bản web trên máy tính.
export const laMay = computed(() => !laApp && coMay.value && khop.value);
/** Cửa sổ máy tính hẹp (1100–1300px): thanh trái chỉ còn icon. */
export const laMayGon = computed(() => laMay.value && gon.value);

function apDung(): void {
  if (typeof document === 'undefined') return;
  const d = document.documentElement.dataset;
  if (laMay.value) d.may = ''; else delete d.may;
  if (laMayGon.value) d.mayGon = ''; else delete d.mayGon;
  if (laCong) d.cong = '';   // styles/may-tinh.css: nhãn nhỏ to lên trong khung thu nhỏ của cổng
}

if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
  const m = window.matchMedia(MEDIA);
  const g = window.matchMedia(MEDIA_GON);
  khop.value = m.matches; gon.value = g.matches;
  m.addEventListener?.('change', (e) => { khop.value = e.matches; apDung(); });
  g.addEventListener?.('change', (e) => { gon.value = e.matches; apDung(); });
}
apDung();
// THỐNG KÊ: bao nhiêu phiên chạy giao diện máy tính (một lần mỗi phiên, lúc nó bật) — `gon` = cửa sổ 1100–1300px
watch(laMay, (v) => { if (v) moChucNang('giao_dien_may', { gon: laMayGon.value }, true); }, { immediate: true });

/** Debug: bật/tắt giao diện máy tính trên máy này. */
export function datCoMay(bat: boolean): void {
  coMay.value = bat;
  try { if (bat) localStorage.removeItem(KHOA); else localStorage.setItem(KHOA, '0'); } catch { /* bỏ qua */ }
  apDung();
}

/*
 * BẤM NỀN LÀ ĐÓNG POPUP (03.12.2026, chủ dự án: "các popup bấm ra ngoài ko tự tắt"). Trên điện thoại nhiều hộp (Thử thách,
 * Danh hiệu, Luật chơi…) là màn phủ kín cột, không có "bên ngoài"; trên khung máy tính chúng thành hộp giữa màn nên cần đóng
 * khi bấm nền. Một cửa chung: bấm ĐÚNG lớp nền `.overlay[aria-modal]` → bắn phím Esc lên nó — mọi hộp đã tự đóng bằng Esc theo
 * cách riêng của nó (hỏi lại, quay về bước trước…). Hộp đã có `@click.self` (Báo lỗi…) đóng trước, Esc bắn vào phần tử đã gỡ, vô hại.
 * Trừ màn BẮT BUỘC: cập nhật (`.man-cap-nhat`, không phải .overlay), chào hồ sơ lần đầu (`.hs-phu.chao`).
 *
 * CHỈ HỘP ĐỂ XEM mới đóng khi bấm nền (04.12.2026, chủ dự án hỏi "bấm ra ngoài thì tắt luôn, có nên?"). Hộp CÓ TRẠNG THÁI
 * — lỡ tay là mất — không đóng, phải bấm nút: hỏi xác nhận / báo phòng đóng (`role=alertdialog`), bảng kết quả ván (Esc =
 * về menu), tài khoản (đang đăng nhập/gõ mã), mật khẩu Debug. Báo lỗi (`.bl-phu`) và Hồ sơ (`.hs-phu`) tự lo bằng
 * `@click.self` — chỉ đóng khi chưa gõ/đổi gì — nên cửa chung bỏ qua, không bắn Esc đè lên. Phòng online đang chờ là màn
 * (OnlineScreen), không phải hộp, nên vốn không bị đóng; hộp "Mời bạn" trong phòng đóng thì phòng vẫn còn.
 */
const KHONG_DONG_NGOAI = '[role="alertdialog"], .hs-phu, .bl-phu, [aria-labelledby="resTitle"], .tk-phu';
if (typeof document !== 'undefined') {
  document.addEventListener('click', (e) => {
    if (!laMay.value) return;
    const el = e.target;
    if (!(el instanceof HTMLElement) || !el.classList.contains('overlay') || el.getAttribute('aria-modal') !== 'true') return;
    if (el.matches(KHONG_DONG_NGOAI)) return;
    el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  });
}
