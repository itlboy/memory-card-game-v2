import { computed, ref, watch } from 'vue';
import { unpackView, type GameView, type WireView } from '@mm/engine';

/**
 * XEM VÁN NGƯỜI KHÁC (02.12.2026, mockup duyệt https://claude.ai/artifact/LFxgEJ3vLzAfZuDUQSk2cC; máy chủ:
 * apps/node-server/src/xem-van.ts). Đi nhờ kết nối sảnh (lib/sanh.ts) — sanh.ts chuyển tin `vs*` sang đây.
 *
 * NGƯỜI CHƠI: App.vue gọi `phatVan(layBan)` khi vào bàn chơi một mình, `phatVan(null)` khi rời. Bật "Cho người khác xem"
 * (mặc định BẬT) thì khai với máy chủ; CHỈ gửi bàn khi máy chủ báo có người xem (`soNguoiXem` > 0) — mỗi `NHIP_BAN_MS` lấy
 * bàn, khác lần trước mới gửi. "Cho người xem tương tác" tắt → máy chủ nuốt emoji, thanh emoji bên người xem bị khoá.
 *
 * NGƯỜI XEM: `xemVanCua(sid)` → `dangXem` (ai, loại ván) + `banXem` (GameView); `thaEmoji(e)`; `thoiXemVan()`.
 */
export interface DongVan {
  sid: string; ten: string; mat: string; mau?: string;
  hd: Record<string, string | number | boolean> | null;
  n: number; tt: boolean; luc: number;
}
export interface DangXem { sid: string; ten: string; mat: string; mau?: string; hd: DongVan['hd']; tt: boolean; n: number }

const KHOA = 'mm.xemVan';
function doc(): { cho: boolean; tt: boolean } {
  try { const o = JSON.parse(localStorage.getItem(KHOA) ?? '{}') as { cho?: boolean; tt?: boolean }; return { cho: o.cho !== false, tt: o.tt !== false }; }
  catch { return { cho: true, tt: true }; }
}
const daDoc = doc();
/** Công tắc "Cho người khác xem ván của tôi" — mặc định BẬT (chủ dự án 02.12.2026). */
export const choXemVan = ref(daDoc.cho);
/** Công tắc "Cho người xem tương tác" (thả emoji) — mặc định BẬT. */
export const choTuongTac = ref(daDoc.tt);
function luu(): void { try { localStorage.setItem(KHOA, JSON.stringify({ cho: choXemVan.value, tt: choTuongTac.value })); } catch { /* bỏ qua */ } }
export function datChoXemVan(v: boolean): void { choXemVan.value = v; luu(); }
export function datChoTuongTac(v: boolean): void { choTuongTac.value = v; luu(); }

/** Máy chủ có tính năng (lời chào sảnh mang `xv`). */
export const coXemVan = ref(false);
let gui: (m: unknown) => void = () => {};
/** lib/sanh.ts đặt cửa gửi (tránh nhập vòng). */
export function datCuaGuiXv(f: (m: unknown) => void): void { gui = f; }

/* ---------- người chơi ---------- */
export const NHIP_BAN_MS = 250;
/** Bàn quá trần này thì không gửi (máy chủ đóng kết nối nếu vượt 16 KB). */
const TRAN_BAN = 15_000;
let layBan: (() => WireView | null) | null = null;
/** Đang phát (đã khai với máy chủ). */
const dangPhat = ref(false);
export const soNguoiXem = ref(0);
/** Emoji người xem vừa thả — VanXemMep.vue vẽ nhỏ ở mép bàn. */
export const emojiDen = ref<{ e: string; id: number }[]>([]);
let idEm = 0;
let banCuoi = '';
let nhip: ReturnType<typeof setInterval> | undefined;

const nenPhat = computed(() => coXemVan.value && choXemVan.value && dangPhat.value);
function khai(): void {
  if (nenPhat.value) gui({ t: 'vs', bat: true, tt: choTuongTac.value });
}
function guiBan(): void {
  if (!nenPhat.value || soNguoiXem.value <= 0 || !layBan) return;
  let v: WireView | null;
  try { v = layBan(); } catch { return; }
  if (!v) return;
  const j = JSON.stringify(v);
  if (j === banCuoi || j.length > TRAN_BAN) return;
  banCuoi = j;
  gui({ t: 'vsBan', v });
}
function xetNhip(): void {
  const can = nenPhat.value && soNguoiXem.value > 0;
  if (can && !nhip) { banCuoi = ''; guiBan(); nhip = setInterval(guiBan, NHIP_BAN_MS); }
  else if (!can && nhip) { clearInterval(nhip); nhip = undefined; }
}
/** App.vue: vào bàn chơi một mình → hàm lấy bàn (packView(publicView(...))); rời bàn → null. */
export function phatVan(f: (() => WireView | null) | null): void {
  const truoc = dangPhat.value;
  layBan = f;
  dangPhat.value = !!f;
  banCuoi = '';
  if (f && !truoc) khai();
  if (!f && truoc) { if (coXemVan.value) gui({ t: 'vs', bat: false }); soNguoiXem.value = 0; emojiDen.value = []; }
  xetNhip();
}
watch([choXemVan, choTuongTac], ([cho], [choCu]) => {
  if (!dangPhat.value || !coXemVan.value) return;
  if (cho) khai();
  else if (choCu) { gui({ t: 'vs', bat: false }); soNguoiXem.value = 0; emojiDen.value = []; }
  xetNhip();
});

/* ---------- người xem ---------- */
export const dsVan = ref<DongVan[]>([]);
export const dangXem = ref<DangXem | null>(null);
export const banXem = ref<GameView | null>(null);
/** Ván vừa kết thúc / người chơi rời (để màn xem báo rồi đưa về sảnh). */
export const vanHet = ref(false);
export const emojiXem = ref<{ e: string; id: number; toi?: boolean }[]>([]);
let muonXem: string | null = null;

export function xemVanCua(sid: string): void {
  muonXem = sid; vanHet.value = false; banXem.value = null; dangXem.value = null; emojiXem.value = [];
  gui({ t: 'vsXem', sid });
}
export function thoiXemVan(): void {
  if (muonXem) gui({ t: 'vsBo' });
  muonXem = null; dangXem.value = null; banXem.value = null; emojiXem.value = []; vanHet.value = false;
}
export function thaEmoji(e: string): void { if (dangXem.value?.tt) gui({ t: 'vsEm', e }); }

function themEm<T extends { id: number }>(r: { value: T[] }, x: T): void {
  r.value = [...r.value.slice(-7), x];
  setTimeout(() => { r.value = r.value.filter((y) => y.id !== x.id); }, 2200);
}

/** lib/sanh.ts: tin sảnh mới → xử lý nếu là của tính năng này. */
export function nhanTinXv(m: Record<string, unknown>): boolean {
  switch (m.t) {
    case 'vsDs': dsVan.value = Array.isArray(m.ds) ? (m.ds as DongVan[]) : []; return true;
    case 'vsSo': {
      const n = Math.max(0, Number(m.n) || 0);
      if (dangXem.value) dangXem.value = { ...dangXem.value, n };
      else { soNguoiXem.value = dangPhat.value ? n : 0; xetNhip(); }
      return true;
    }
    case 'vsVao': dangXem.value = m as unknown as DangXem; return true;
    case 'vsBan': if (dangXem.value && m.v && typeof m.v === 'object') banXem.value = unpackView(m.v as WireView); return true;
    case 'vsTt': if (dangXem.value) dangXem.value = { ...dangXem.value, tt: m.tt === true }; return true;
    case 'vsHet': if (muonXem) vanHet.value = true; return true;
    case 'vsEm': {
      const e = String(m.e ?? '');
      if (!e) return true;
      if (dangXem.value) themEm(emojiXem, { e, id: ++idEm, ...(m.toi ? { toi: true } : {}) });
      else if (dangPhat.value && choTuongTac.value) themEm(emojiDen, { e, id: ++idEm });
      return true;
    }
    default: return false;
  }
}
/** lib/sanh.ts: vừa nhận lời chào (nối / nối lại). */
export function noiLaiXv(xv: boolean): void {
  coXemVan.value = xv;
  if (!xv) return;
  khai();
  if (muonXem) gui({ t: 'vsXem', sid: muonXem });
}
/** lib/sanh.ts: mất kết nối sảnh. */
export function matNoiXv(): void { soNguoiXem.value = 0; xetNhip(); dsVan.value = []; }
