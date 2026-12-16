/**
 * BẤM AVATAR → THẺ NGƯỜI CHƠI (16.12.2026, chủ dự án: "các chỗ có avatar người dùng mà bấm vào thì cũng hiện popup thông tin người
 * dùng giống như trong bảng xếp hạng"). `v-xem-nguoi="n"` gắn vào Ô AVATAR; không có `tk` (máy, app cũ chưa gửi mã) thì avatar trơ
 * như trước. App.vue vẽ đúng MỘT thẻ (XemNguoiHop). KHÔNG gắn ở bàn đang chơi (chạm nhầm giữa lượt) và ở chỗ chọn người (ThachMoi).
 */
import { shallowRef, type Directive } from 'vue';
import { theNguoi, tkToi } from './thach-dau';
import { moChucNang } from './phan-tich';
import { sfx } from './audio';

export interface NguoiXemThe {
  tk?: string; ten: string; mat?: string; mau?: string; hh?: string; qg?: string;
  /** Đang ở phòng / đang online — chấm trạng thái; không biết thì bỏ trống (thẻ không ghi "Offline" bừa). */
  ol?: { sid?: string; ban: boolean };
  /** Chỗ bấm (thống kê). */
  tu: string;
}
export const nguoiDangXem = shallowRef<(NguoiXemThe & { tk: string; toi: boolean }) | null>(null);

type O = HTMLElement & { _ng?: NguoiXemThe; _go?: () => void };
const mo = (n: NguoiXemThe | undefined): void => {
  if (!n?.tk) return;
  nguoiDangXem.value = { ...n, tk: n.tk, toi: n.tk === tkToi() };
  sfx.select();
  moChucNang('the_nguoi', { tu: n.tu });
};
function dat(el: O, n: NguoiXemThe | undefined): void {
  el._ng = n;
  const duoc = !!n?.tk;
  el.classList.toggle('xem-nguoi', duoc);
  // Trong một nút khác (dòng phòng) thì không lồng thêm vai nút — bàn phím vẫn dùng nút ngoài
  if (duoc && !el.closest('button, [aria-hidden="true"]')) {
    el.setAttribute('role', 'button'); el.tabIndex = 0; el.setAttribute('aria-label', n!.ten);
  } else if (el.getAttribute('role') === 'button') { el.removeAttribute('role'); el.removeAttribute('tabindex'); el.removeAttribute('aria-label'); }
}
export const vXemNguoi: Directive<O, NguoiXemThe | undefined> = {
  mounted(el, b) {
    dat(el, b.value);
    const bam = (e: Event): void => { if (!el._ng?.tk) return; e.stopPropagation(); e.preventDefault(); mo(el._ng); };
    // Chạm xuống là xin dữ liệu trước — tới lúc nhả tay thường đã về (như bảng xếp hạng)
    const nap = (): void => { if (el._ng?.tk) void theNguoi(el._ng.tk); };
    const phim = (e: KeyboardEvent): void => { if (e.key === 'Enter' || e.key === ' ') bam(e); };
    el.addEventListener('click', bam); el.addEventListener('pointerdown', nap, { passive: true }); el.addEventListener('keydown', phim);
    el._go = () => { el.removeEventListener('click', bam); el.removeEventListener('pointerdown', nap); el.removeEventListener('keydown', phim); };
  },
  updated(el, b) { dat(el, b.value); },
  unmounted(el) { el._go?.(); }
};
