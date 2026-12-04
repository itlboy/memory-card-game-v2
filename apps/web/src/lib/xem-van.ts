import { computed, ref, shallowRef, watch } from 'vue';
import { unpackView, type GameView, type NguoiXem, type PlayerInit, type Summary, type WireView } from '@mm/engine';

/**
 * XEM VÁN NGƯỜI KHÁC (02.12.2026, mockup duyệt https://claude.ai/artifact/LFxgEJ3vLzAfZuDUQSk2cC; máy chủ:
 * apps/node-server/src/xem-van.ts). Đi nhờ kết nối sảnh (lib/sanh.ts) — sanh.ts chuyển tin `vs*` sang đây.
 *
 * NGƯỜI CHƠI: App.vue gọi `phatVan(layBan)` khi vào bàn chơi một mình, `phatVan(null)` khi rời. Bật "Cho người khác xem"
 * (mặc định BẬT) thì khai với máy chủ; CHỈ gửi bàn khi máy chủ báo có người xem (`soNguoiXem` > 0) — mỗi `NHIP_BAN_MS` lấy
 * bàn, khác lần trước mới gửi. "Cho người xem tương tác" tắt → máy chủ nuốt emoji, thanh emoji bên người xem bị khoá.
 *
 * NGƯỜI XEM: `xemVanCua(sid)` → `dangXem` (ai, loại ván) + `goiXem` (gói bàn mới nhất); `thaEmoji(e)`; `thoiXemVan()`.
 *
 * KHUNG CHUNG CHO MỌI CHẾ ĐỘ (02.12.2026, chủ dự án: "có cơ chế nào cho toàn bộ ko?"): máy chủ chỉ chuyển nguyên gói, không
 * đọc bên trong. Gói mang `k` = loại: `cap` (ghép cặp — WireView như phòng online; gói KHÔNG có `k` cũng là `cap`, app
 * 1.11.63), `tim` (Tìm Thẻ — GoiTim), `mua` (Mưa Thẻ — GoiMua). Thêm chế độ mới = một hàm đóng gói ở màn chơi
 * (`phatVan(f)`) + một nhánh vẽ ở XemVanSolo. Nhịp gửi tuỳ chế độ (Mưa Thẻ lá rơi liên tục → dày hơn).
 */
export type LoaiGoi = 'cap' | 'tim' | 'mua';
/** Tìm Thẻ: đúng các prop BanVongTim cần + HUD. `hinh` chỉ có hình đang LỘ (như màn người chơi). */
export interface GoiTim {
  k: 'tim'; soThe: number; hinh: string[]; hinhDich: string | null; dich: number | null;
  nhip: 'cho' | 'xem' | 'up' | 'noi' | 'hoi' | 'dap-an' | 'xong'; chon: number | null;
  luot: number; soLuot: number; nguoi: { ten: string; diem: number; may?: string }[];
}
/** Ghép cặp: GƯƠNG — đúng các prop GameScreen đưa vào HudBar / PlayerStrip / BoardGrid / GhepFx (gói kèm bàn packView). */
export interface GuongCap {
  hud: {
    score: number; moves: number; matched: number; totalPairs: number; combo: number; chuoi?: number; elapsed: number; timeLeft: number | null;
    movesLeft: number | null; lives: number | null; lifeLostKey: number; levelId?: number; multiplayer: boolean;
    starMisses?: readonly [number, number]; misses: number;
  };
  pl: object[] | null; cur: string; turnLeft: number | null; bonusFor: { playerId: string; key: number } | null;
  wrong: number[]; swap: { a: number; b: number; key: number } | null; vuaMo: { index: number; key: number; cuaToi: boolean } | null;
  rev: boolean; back: string; gain: { amount: number; index: number; index2?: number; chuoi?: number; key: number } | null;
  cols: number; rows: number;
}
/** Mưa Thẻ: lá = [id, cột, y (đơn vị hàng), hình nếu đang ngửa ('' = úp), cờ (1 chọn · 2 ăn · 4 sai)]. */
export interface GoiMua {
  k: 'mua'; soCot: number; soHang: number; la: [number, number, number, string, number][];
  diem: number; cap: number; chuoi: number; xong: boolean;
}
/*
 * KẾT QUẢ CHO NGƯỜI XEM (03.12.2026, mockup duyệt https://claude.ai/artifact/JtDggu7xCDgSw8uGmJ5fEV — chủ dự án: "lúc kết thúc hơi
 * hụt hẫng… ko biết người đó thắng hay thua"). Màn chơi đặt `ketQuaPhat` lúc bảng kết quả của người chơi MỞ; mọi gói bàn gửi kèm
 * `kq` (ghép cặp + Tìm Thẻ, chưa áp Mưa Thẻ). Người xem vẽ ĐÚNG ResultDialog (chế độ `nguoiXem`) từ đây. Chỉ số liệu ván —
 * không có gì riêng tư. `dh` = mã danh hiệu vừa đạt.
 */
export interface KetQuaXem {
  s: Summary; rec: boolean; sao: boolean; mp: boolean; dh: string[];
  sm?: readonly [number, number]; kc?: 'thang' | 'thua' | 'hoa'; tt?: number; gcs?: string;
  nc?: PlayerInit[]; sw?: Record<string, number>; lv?: number;
}
export const ketQuaPhat = shallowRef<KetQuaXem | null>(null);
export function datKetQuaPhat(kq: KetQuaXem | null): void { ketQuaPhat.value = kq; }
export interface DongVan {
  sid: string; ten: string; mat: string; mau?: string;
  hd: Record<string, string | number | boolean> | null;
  n: number; tt: boolean; luc: number;
}
export interface DangXem { sid: string; ten: string; mat: string; mau?: string; hd: DongVan['hd']; tt: boolean; n: number; ds?: NguoiXem[] }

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
let layBan: (() => object | null) | null = null;
let nhipMs = NHIP_BAN_MS;
/** Đang phát (đã khai với máy chủ). */
const dangPhat = ref(false);
export const soNguoiXem = ref(0);
/** Ai đang xem (tên + mặt + màu) — ChipXem vẽ như phòng online. */
export const dsNguoiXem = ref<NguoiXem[]>([]);
/** Emoji người xem vừa thả — VanXemMep.vue vẽ nhỏ ở mép bàn. */
export const emojiDen = ref<{ e: string; id: number; ten?: string }[]>([]);
let idEm = 0;
let banCuoi = '';
let nhip: ReturnType<typeof setInterval> | undefined;

const nenPhat = computed(() => coXemVan.value && choXemVan.value && dangPhat.value);
function khai(): void {
  if (nenPhat.value) gui({ t: 'vs', bat: true, tt: choTuongTac.value });
}
function guiBan(): void {
  if (!nenPhat.value || soNguoiXem.value <= 0 || !layBan) return;
  let v: object | null;
  try { v = layBan(); } catch { return; }
  if (!v) return;
  if (ketQuaPhat.value) v = { ...v, kq: ketQuaPhat.value };
  const j = JSON.stringify(v);
  if (j === banCuoi || j.length > TRAN_BAN) return;
  banCuoi = j;
  gui({ t: 'vsBan', v });
}
function xetNhip(): void {
  const can = nenPhat.value && soNguoiXem.value > 0;
  if (can && !nhip) { banCuoi = ''; guiBan(); nhip = setInterval(guiBan, nhipMs); }
  else if (!can && nhip) { clearInterval(nhip); nhip = undefined; }
}
/**
 * Màn chơi gọi: vào bàn → hàm đóng gói (ghép cặp: packView(publicView(...)); Tìm Thẻ: GoiTim; Mưa Thẻ: GoiMua) + nhịp gửi;
 * rời bàn → null. Đổi nhịp giữa chừng (sang chế độ khác) thì chạy lại vòng gửi.
 */
export function phatVan(f: (() => object | null) | null, nhip2 = NHIP_BAN_MS): void {
  /*
   * CHỜ TẮT (03.12.2026): người chơi bấm "Chơi lại" / "Cấp tiếp theo" là màn chơi dựng lại → phatVan(null) rồi phatVan(f) ngay.
   * Tắt liền thì máy chủ báo người xem "hết ván" và đẩy họ ra. Nay chờ `CHO_TAT_MS`: có ván mới trong khoảng đó → phát tiếp,
   * người xem ở lại và thấy "… vào ván mới!".
   */
  if (!f) {
    layBan = null;
    if (dangPhat.value && !henTat) henTat = setTimeout(tatPhat, CHO_TAT_MS);
    return;
  }
  clearTimeout(henTat); henTat = undefined;
  const truoc = dangPhat.value;
  layBan = f;
  if (nhip2 !== nhipMs) { nhipMs = nhip2; if (nhip) { clearInterval(nhip); nhip = undefined; } }
  dangPhat.value = true;
  banCuoi = '';
  if (!truoc) khai();
  xetNhip();
}
export const CHO_TAT_MS = 2500;
let henTat: ReturnType<typeof setTimeout> | undefined;
function tatPhat(): void {
  henTat = undefined;
  if (!dangPhat.value) return;
  dangPhat.value = false; layBan = null; ketQuaPhat.value = null;
  if (coXemVan.value) gui({ t: 'vs', bat: false });
  soNguoiXem.value = 0; dsNguoiXem.value = []; emojiDen.value = [];
  xetNhip();
}
watch([choXemVan, choTuongTac], ([cho], [choCu]) => {
  if (!dangPhat.value || !coXemVan.value) return;
  if (cho) khai();
  else if (choCu) { gui({ t: 'vs', bat: false }); soNguoiXem.value = 0; dsNguoiXem.value = []; emojiDen.value = []; }
  xetNhip();
});

/* ---------- người xem ---------- */
export const dsVan = ref<DongVan[]>([]);
export const dangXem = ref<DangXem | null>(null);
/** Gói bàn mới nhất (thô) — XemVanSolo chọn cách vẽ theo `k`. */
export const goiXem = shallowRef<(Record<string, unknown> & { k?: LoaiGoi }) | null>(null);
export const loaiXem = computed<LoaiGoi | null>(() => (goiXem.value ? goiXem.value.k ?? 'cap' : null));
/** Ghép cặp: GameView đã mở gói. */
export const banXem = computed<GameView | null>(() => (loaiXem.value === 'cap' ? unpackView(goiXem.value as unknown as WireView) : null));
/** Ván vừa kết thúc / người chơi rời (để màn xem báo rồi đưa về sảnh). */
export const vanHet = ref(false);
export const emojiXem = ref<{ e: string; id: number; toi?: boolean; ten?: string }[]>([]);
/** Kết quả ván người đang được xem (gói mới nhất mang `kq`). */
export const ketQuaXem = computed<KetQuaXem | null>(() => (goiXem.value?.kq as KetQuaXem | undefined) ?? null);
/** Lần cuối thấy kết quả — `vsHet` tới sau đó = người chơi đã nghỉ (khác rời giữa ván). */
export const daCoKetQua = ref(false);
watch(ketQuaXem, (k) => { if (k) daCoKetQua.value = true; });
let muonXem: string | null = null;

export function xemVanCua(sid: string): void {
  muonXem = sid; vanHet.value = false; goiXem.value = null; dangXem.value = null; emojiXem.value = []; daCoKetQua.value = false;
  gui({ t: 'vsXem', sid });
}
export function thoiXemVan(): void {
  if (muonXem) gui({ t: 'vsBo' });
  muonXem = null; dangXem.value = null; goiXem.value = null; emojiXem.value = []; vanHet.value = false; daCoKetQua.value = false;
}
export function thaEmoji(e: string): void { if (dangXem.value?.tt) gui({ t: 'vsEm', e }); }
/** Người chơi thả emoji cho người xem — hiện bong bóng của chính mình ngay (như phòng online). */
export function thaEmojiChoNguoiXem(e: string, tenMinh: string): void {
  if (!dangPhat.value || soNguoiXem.value <= 0) return;
  gui({ t: 'vsEm', e });
  themEm(emojiDen, { e, id: ++idEm, ten: tenMinh });
}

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
      const ds = Array.isArray(m.ds) ? (m.ds as NguoiXem[]) : [];
      if (dangXem.value) dangXem.value = { ...dangXem.value, n, ds };
      else { soNguoiXem.value = dangPhat.value ? n : 0; dsNguoiXem.value = dangPhat.value ? ds : []; xetNhip(); }
      return true;
    }
    case 'vsVao': dangXem.value = m as unknown as DangXem; return true;
    case 'vsBan': if (dangXem.value && m.v && typeof m.v === 'object') goiXem.value = m.v as Record<string, unknown>; return true;
    case 'vsTt': if (dangXem.value) dangXem.value = { ...dangXem.value, tt: m.tt === true }; return true;
    case 'vsHet': if (muonXem) vanHet.value = true; return true;
    case 'vsEm': {
      const e = String(m.e ?? '');
      if (!e) return true;
      if (dangXem.value) themEm(emojiXem, { e, id: ++idEm, ...(m.toi ? { toi: true } : {}), ...(typeof m.tu === 'string' ? { ten: m.tu } : {}) });
      else if (dangPhat.value && choTuongTac.value) themEm(emojiDen, { e, id: ++idEm, ...(typeof m.tu === 'string' ? { ten: m.tu } : {}) });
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
export function matNoiXv(): void { soNguoiXem.value = 0; dsNguoiXem.value = []; xetNhip(); dsVan.value = []; }
