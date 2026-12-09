import { reactive, ref } from 'vue';
import { laCong, tenCong } from './nen-fb';

/*
 * CRAZYGAMES SDK v3 (09.12.2026, chủ dự án: "B làm cho tử tế" — gắn SDK đầy đủ trước khi nộp lại; KHÔNG quảng cáo).
 * SDK nằm ở TRANG VỎ của bản cổng (tools/dong-goi-fb.mjs `dungKhungCong`, khung-cong.js) vì đó là trang CrazyGames nhúng;
 * game (game.html, iframe con CÙNG tên miền) nói chuyện với vỏ bằng postMessage. File này là nửa phía game:
 *   game → vỏ: tai-xong · gameplay {on} · phong {ma, moDuoc} | null · link-moi {id, ma}
 *   vỏ → game: trang-thai {muteAudio, disableChat, ten, instant, moi} · cai-dat {muteAudio, disableChat} · vao-phong {ma}
 *              · link {id, url}
 * Ngoài bản cổng CrazyGames mọi hàm là no-op. Vỏ chỉ trả lời khi SDK chạy (`environment` crazygames/local), nên chạy thử
 * gói ở máy không có SDK vẫn y như trước.
 */
export const laCrazy: boolean = laCong && tenCong === 'crazygames';

export const cg = reactive({
  /** CrazyGames tắt tiếng (đè lên nút âm thanh trong game). */
  muteAudio: false,
  /** CrazyGames tắt chat → ẩn chat emoji trong phòng online. */
  disableChat: false,
  /** Tên tài khoản CrazyGames (rỗng = khách). */
  ten: '',
});
/** Mã phòng cần vào (mở game từ link mời, hoặc bấm link mời khi đang chơi). App đọc rồi xoá. */
export const phongDuocMoi = ref<string | null>(null);
/** CrazyGames "Instant multiplayer": mở game là vào thẳng một phòng mới. App đọc rồi xoá. */
export const taoPhongNgay = ref(false);

type TinVo =
  | { t: 'trang-thai'; muteAudio?: boolean; disableChat?: boolean; ten?: string; instant?: boolean; moi?: string | null }
  | { t: 'cai-dat'; muteAudio?: boolean; disableChat?: boolean }
  | { t: 'vao-phong'; ma?: string }
  | { t: 'link'; id?: number; url?: string };

const laMa = (v: unknown): v is string => typeof v === 'string' && /^\d{6}$/.test(v);
const choLink = new Map<number, (url: string) => void>();
let soLink = 0;

function gui(m: Record<string, unknown>): void {
  if (!laCrazy || typeof window === 'undefined' || window.parent === window) return;
  try { window.parent.postMessage({ cg: 1, ...m }, location.origin); } catch { /* vỏ đã đi */ }
}

function nhan(e: MessageEvent): void {
  // Chỉ tin TRANG VỎ: cùng tên miền và đúng khung cha — trang khác không giả được lệnh
  if (e.origin !== location.origin || e.source !== window.parent) return;
  const d = e.data as ({ cg?: number } & TinVo) | null;
  if (!d || d.cg !== 1) return;
  if (d.t === 'trang-thai' || d.t === 'cai-dat') {
    if (typeof d.muteAudio === 'boolean') cg.muteAudio = d.muteAudio;
    if (typeof d.disableChat === 'boolean') cg.disableChat = d.disableChat;
  }
  if (d.t === 'trang-thai') {
    if (typeof d.ten === 'string') cg.ten = d.ten.trim().slice(0, 16);
    if (laMa(d.moi)) phongDuocMoi.value = d.moi;
    else if (d.instant) taoPhongNgay.value = true;
  } else if (d.t === 'vao-phong' && laMa(d.ma)) {
    phongDuocMoi.value = d.ma;
  } else if (d.t === 'link' && typeof d.id === 'number') {
    choLink.get(d.id)?.(typeof d.url === 'string' ? d.url : '');
    choLink.delete(d.id);
  }
}

if (laCrazy && typeof window !== 'undefined') {
  window.addEventListener('message', nhan);
  // Báo vỏ "game đã dựng xong" ngay khi module chạy (main.ts nạp sớm) — vỏ gọi loadingStop + gửi trạng thái
  queueMicrotask(() => gui({ t: 'tai-xong' }));
}

let gameplayDangBat = false;
/** Đang trong ván (gameplayStart) hay ở ngoài (gameplayStop). Gọi lại cùng giá trị là bỏ qua. */
export function baoGameplay(on: boolean): void {
  if (!laCrazy || on === gameplayDangBat) return;
  gameplayDangBat = on;
  gui({ t: 'gameplay', on });
}

let phongDaBao = '';
/** Trạng thái phòng online cho CrazyGames (updateRoom); null = đã rời phòng (leftRoom). */
export function baoPhong(p: { ma: string; moDuoc: boolean } | null): void {
  if (!laCrazy) return;
  const khoa = p ? `${p.ma}:${p.moDuoc}` : '';
  if (khoa === phongDaBao) return;
  phongDaBao = khoa;
  gui({ t: 'phong', ...(p ? { ma: p.ma, moDuoc: p.moDuoc } : { ma: null }) });
}

/** Link mời CrazyGames cho phòng `ma` (rỗng nếu SDK không có / quá 3 giây). */
export function linkMoi(ma: string): Promise<string> {
  if (!laCrazy || !laMa(ma)) return Promise.resolve('');
  return new Promise((xong) => {
    const id = ++soLink;
    const hen = setTimeout(() => { choLink.delete(id); xong(''); }, 3000);
    choLink.set(id, (url) => { clearTimeout(hen); xong(url); });
    gui({ t: 'link-moi', id, ma });
  });
}
