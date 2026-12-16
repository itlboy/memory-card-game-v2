import type { VuaDoi } from './tri-nho';
import { computed, ref, shallowRef, watch, type ShallowRef, type WatchStopHandle } from 'vue';
import { laNuoc, unpackView, type GameView, type GhiVan, type KhoiDauVan, type MemoryGame, type NguoiXem, type NuocVan, type PlayerInit, type Summary, type WireView } from '@mm/engine';
import type { useGameSession } from '@/composables/useGameSession';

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
 *
 * XEM VÁN BẰNG SỰ KIỆN (04.12.2026, chủ dự án duyệt — CLAUDE.md mục cùng tên; máy chủ: xem-van.ts; engine: phat-lai.ts).
 * CHỈ ván ghép cặp (GameScreen truyền thêm phiên `useGameSession` vào `phatVan`); Tìm Thẻ / Mưa Thẻ giữ ảnh chụp.
 * Máy chủ có kho (lời chào `xvSk`) thì: người chơi gửi khởi đầu `vsDau` + từng nước `vsSk` (seq) LUÔN khi đang phát (không chờ
 * có người xem — người vào giữa chừng cần cả ván), ảnh chụp CHỈ khi máy chủ báo `vsSo.ban` (người xem app cũ / kho hỏng).
 * Người xem dựng engine y hệt (`useGameSession({ xem })`), đệm `DEM_MS` chống giật, tua nhanh phần đã cũ, hở seq → `vsLai`.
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
    score: number; moves: number; matched: number; totalPairs: number; combo: number; elapsed: number; timeLeft: number | null;
    movesLeft: number | null; lives: number | null; lifeLostKey: number; levelId?: number; multiplayer: boolean;
    starMisses?: readonly [number, number]; misses: number;
  };
  pl: object[] | null; cur: string; turnLeft: number | null; bonusFor: { playerId: string; key: number } | null;
  wrong: number[]; swap: { a: number; b: number; key: number } | null; vuaMo: { index: number; key: number; cuaToi: boolean } | null;
  rev: boolean; back: string; gain: { amount: number; index: number; index2?: number; chuoi?: number; key: number } | null;
  cols: number; rows: number;
  /** Tỷ số loạt (đường ảnh chụp) — như `KhoiDauXem.ui.sw`. */
  sw?: Record<string, number>;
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
  /* HAI NHỊP (16.12.2026, chủ dự án: "giao diện ăn mừng và thông báo kết quả ko giống họ… bị chậm đi một lúc"): gói đầu đi NGAY
     lúc ván xong (cảnh ăn mừng hai bên cùng lúc), gói sau thêm `mo` khi bảng kết quả bên người chơi mở. */
  mo?: boolean;
  /** Kết cục + seed cảnh ăn mừng của CHÍNH người chơi (đúng con vật, hoà khi chung máy). */
  lk?: 'thang' | 'thua' | 'hoa'; sd?: number;
  /** Số ván của loạt · số cặp · thẻ Chỉ số trí nhớ sau ván (kèm nhóm bàn đã đủ). */
  /** Màu nền avatar theo id người trong bảng. */
  mc?: Record<string, string>;
  sv?: number; cap?: number; tn?: VuaDoi & { du?: readonly boolean[] };
}
export const ketQuaPhat = shallowRef<KetQuaXem | null>(null);
/**
 * GƯƠNG từ một phiên ghép cặp — đúng các prop GameScreen đưa vào HudBar / PlayerStrip / BoardGrid / GhepFx. DÙNG CHUNG: người
 * chơi đóng vào ảnh chụp (đường cũ), người xem đường sự kiện dựng từ phiên phát lại của chính mình (04.12.2026).
 */
export function taoGuong(s: ReturnType<typeof useGameSession>, g: MemoryGame, levelId?: number): GuongCap {
  const p0 = s.players.value[0];
  return {
    hud: {
      score: p0?.score ?? 0, moves: s.moves.value, matched: s.matchedCount.value, totalPairs: s.totalPairs.value,
      combo: s.combo.value, elapsed: s.elapsed.value, timeLeft: s.timeLeft.value, movesLeft: s.movesLeft.value,
      // Nhiều người: mạng hiển thị trong chip từng người, không chiếm chỗ HUD
      lives: g.config.lives == null || g.isMultiplayer ? null : (p0?.lives ?? 0),
      lifeLostKey: s.lifeLost.value?.key ?? 0, ...(levelId ? { levelId } : {}),
      multiplayer: g.isMultiplayer, ...(g.config.starMisses ? { starMisses: g.config.starMisses } : {}),
      misses: p0?.quen ?? 0
    },
    // Dải người chơi CHỈ khi màn người chơi có (nhiều người / đấu máy) — ván một mình: điểm ở HUD như người chơi thấy
    pl: g.isMultiplayer ? s.players.value.map((p) => ({ ...p })) : null,
    cur: s.current.value?.id ?? '', turnLeft: s.turnTimeLeft.value, bonusFor: s.timeBonusFor.value,
    wrong: s.wrongPair.value, swap: s.swapPair.value, vuaMo: s.vuaMo.value, rev: s.revealingAll.value,
    back: s.backStyle.value, gain: s.lastGain.value, cols: g.config.cols, rows: g.config.rows
  };
}
export function datKetQuaPhat(kq: KetQuaXem | null): void { ketQuaPhat.value = kq; }
export interface DongVan {
  sid: string; ten: string; mat: string; mau?: string; qg?: string; ma?: string;
  hd: Record<string, string | number | boolean> | null;
  n: number; tt: boolean; luc: number;
}
export interface DangXem { sid: string; ten: string; mat: string; mau?: string; ma?: string; hd: DongVan['hd']; tt: boolean; n: number; ds?: NguoiXem[] }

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
/** Cửa gửi — trả `false` khi socket chưa mở (gói KHÔNG đi; phải gửi lại sau khi nối lại). */
let gui: (m: unknown) => boolean | void = () => false;
const guiDuoc = (m: unknown): boolean => gui(m) !== false;
/** lib/sanh.ts đặt cửa gửi (tránh nhập vòng). */
export function datCuaGuiXv(f: (m: unknown) => boolean | void): void { gui = f; }
/** Máy chủ có đường sự kiện (lời chào mang `xvSk` — có Redis). */
export const coXemSk = ref(false);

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

/* ---------- người chơi: đường sự kiện ---------- */
/** Phiên ghép cặp đang phát (GameScreen) — có thì đi đường sự kiện khi máy chủ hỗ trợ. */
export interface NguonSk {
  s: Pick<ReturnType<typeof useGameSession>, 'vanGhi' | 'backStyle'>;
  lv?: number;
  /** Tỷ số loạt (số ván thắng theo tên) LÚC VÀO VÁN — người xem vẽ viên tỷ số trong dải người chơi (08.12.2026: xem 2 người
   *  chơi chung máy thì mỗi ván mới đều hiện 0–0). Hàm vì GameScreen giữ nguyên qua các ván "Chơi lại". */
  sw?: () => Record<string, number> | undefined;
}
/** Khởi đầu kèm phần GIAO DIỆN người xem cần mà engine không có (mặt lưng bốc ngẫu nhiên, màn Chiến dịch). */
export type KhoiDauXem = KhoiDauVan & { ui?: { back?: string; lv?: number; sw?: Record<string, number> } };
let nguonSk: NguonSk | null = null;
let boTheoDoi: WatchStopHandle | null = null;
let vanPhat: { ghi: GhiVan; dau: KhoiDauXem } | null = null;
/** Seq cuối ĐÃ GỬI ĐƯỢC (socket mở) — nối lại thì máy chủ báo `vsCo` và gửi bù từ đó. */
let daGui = 0;
let dauDaGui = false;
/** Máy chủ báo có người cần ẢNH CHỤP (người xem app cũ / kho hỏng). */
let banCan = false;
const SK_MOI_GOI = 150;
/** Khởi đầu quá lớn cho một khung sảnh (máy chủ đóng kết nối nếu > 16 KB) — hiếm: ảnh chụp ván khôi phục bàn rất to. */
const TRAN_DAU = 15_000;
let vanQuaLon = false;
const diSk = (): boolean => coXemSk.value && !!nguonSk && !vanQuaLon;
let henSk = false;

function khai(): void {
  if (nenPhat.value) gui({ t: 'vs', bat: true, tt: choTuongTac.value, ...(diSk() ? { sk: 1 } : {}) });
}
function guiDau(): void {
  dauDaGui = false;
  if (!nenPhat.value || !diSk() || !vanPhat) return;
  if (!guiDuoc({ t: 'vsDau', d: vanPhat.dau, c: Date.now() })) return;
  dauDaGui = true; daGui = 0;
  guiSk();
  guiKq();
}
function guiSk(): void {
  if (!nenPhat.value || !diSk() || !vanPhat || !dauDaGui) return;
  const { ghi, dau } = vanPhat;
  while (daGui < ghi.nuoc.length) {
    const lo = ghi.nuoc.slice(daGui, daGui + SK_MOI_GOI);
    if (!guiDuoc({ t: 'vsSk', id: dau.id, sk: lo, c: Date.now() })) return;   // chưa mở: giữ lại, nối lại gửi bù
    daGui += lo.length;
  }
}
/** sanh.ts gọi NGAY TRƯỚC khi đóng socket (vào nền): đẩy mọi nước còn treo (vd nước "tạm dừng" vừa ghi) đồng bộ. */
export function xaXv(): void { henSk = false; guiSk(); }
/** Gom các nước cùng một lượt xử lý (lật + nhịp) vào một gói. */
function henGuiSk(): void {
  if (henSk) return;
  henSk = true;
  void Promise.resolve().then(() => { if (!henSk) return; henSk = false; guiSk(); });
}
function guiKq(): void {
  if (!nenPhat.value || !diSk() || !vanPhat || !dauDaGui) return;
  const tin = { t: 'vsKq', id: vanPhat.dau.id, kq: ketQuaPhat.value };
  if (JSON.stringify(tin).length <= TRAN_DAU) gui(tin);
}
watch(ketQuaPhat, () => guiKq());
function batVan(v: { ghi: GhiVan; dau: KhoiDauVan } | null): void {
  if (!v || !nguonSk) return;
  if (vanPhat?.ghi === v.ghi) { v.ghi.nghe = henGuiSk; guiSk(); return; }
  if (vanPhat) vanPhat.ghi.nghe = null;
  const sw = nguonSk.sw?.();
  vanPhat = { ghi: v.ghi, dau: { ...v.dau, ui: { back: nguonSk.s.backStyle.value, ...(nguonSk.lv ? { lv: nguonSk.lv } : {}), ...(sw && Object.keys(sw).length ? { sw: { ...sw } } : {}) } } };
  v.ghi.nghe = henGuiSk;
  daGui = 0;
  // Quá lớn: ván này đi đường ảnh chụp (khai lại `vs` không `sk` để máy chủ đòi ảnh chụp như app cũ)
  const lon = JSON.stringify(vanPhat.dau).length > TRAN_DAU;
  if (lon !== vanQuaLon) { vanQuaLon = lon; khai(); }
  guiDau();
}
function datNguon(n: NguonSk | null): void {
  if (n?.s === nguonSk?.s && n?.lv === nguonSk?.lv) return;
  boTheoDoi?.(); boTheoDoi = null;
  if (vanPhat) vanPhat.ghi.nghe = null;
  nguonSk = n;
  if (n) boTheoDoi = watch(() => n.s.vanGhi.value, batVan, { immediate: true });
}

/** Cần gửi ảnh chụp: máy chủ cũ / ván không ghép cặp → khi có người xem; đường sự kiện → chỉ khi máy chủ bảo. */
const canBan = (): boolean => soNguoiXem.value > 0 && (!diSk() || banCan);
function guiBan(): void {
  if (!nenPhat.value || !canBan() || !layBan) return;
  let v: object | null;
  try { v = layBan(); } catch { return; }
  if (!v) return;
  if (ketQuaPhat.value) v = { ...v, kq: ketQuaPhat.value };
  const j = JSON.stringify(v);
  if (j === banCuoi || j.length > TRAN_BAN) return;
  // CHỈ ghi nhớ khi gói đã đi (04.12.2026): trước đây socket chưa mở cũng ghi → bàn đó không bao giờ được gửi lại
  if (guiDuoc({ t: 'vsBan', v })) banCuoi = j;
}
function xetNhip(): void {
  const can = nenPhat.value && canBan();
  if (can && !nhip) { banCuoi = ''; guiBan(); nhip = setInterval(guiBan, nhipMs); }
  else if (!can && nhip) { clearInterval(nhip); nhip = undefined; }
}
/**
 * Màn chơi gọi: vào bàn → hàm đóng gói (ghép cặp: packView(publicView(...)); Tìm Thẻ: GoiTim; Mưa Thẻ: GoiMua) + nhịp gửi;
 * rời bàn → null. Đổi nhịp giữa chừng (sang chế độ khác) thì chạy lại vòng gửi.
 */
export function phatVan(f: (() => object | null) | null, nhip2 = NHIP_BAN_MS, nguon: NguonSk | null = null): void {
  /*
   * CHỜ TẮT (03.12.2026): người chơi bấm "Chơi lại" / "Cấp tiếp theo" là màn chơi dựng lại → phatVan(null) rồi phatVan(f) ngay.
   * Tắt liền thì máy chủ báo người xem "hết ván" và đẩy họ ra. Nay chờ `CHO_TAT_MS`: có ván mới trong khoảng đó → phát tiếp,
   * người xem ở lại và thấy "… vào ván mới!".
   */
  if (!f) {
    layBan = null;
    datNguon(null);
    if (dangPhat.value && !henTat) henTat = setTimeout(tatPhat, CHO_TAT_MS);
    return;
  }
  clearTimeout(henTat); henTat = undefined;
  const truoc = dangPhat.value;
  const skTruoc = truoc && diSk();
  layBan = f;
  if (nhip2 !== nhipMs) { nhipMs = nhip2; if (nhip) { clearInterval(nhip); nhip = undefined; } }
  dangPhat.value = true;
  banCuoi = '';
  if (!nguon) vanPhat = null;
  datNguon(nguon);
  if (!truoc || skTruoc !== diSk()) khai();
  xetNhip();
}
export const CHO_TAT_MS = 2500;
let henTat: ReturnType<typeof setTimeout> | undefined;
function tatPhat(): void {
  henTat = undefined;
  if (!dangPhat.value) return;
  dangPhat.value = false; layBan = null; ketQuaPhat.value = null;
  datNguon(null); vanPhat = null; banCan = false; vanQuaLon = false;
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
export const banXem = computed<GameView | null>(() => (loaiXem.value === 'cap' && goiXem.value ? unpackView(goiXem.value as unknown as WireView) : null));

/* ---------- người xem: đường sự kiện ---------- */
/** Đang vẽ theo đường nào: `ban` ảnh chụp (app cũ, Tìm Thẻ, Mưa Thẻ, kho hỏng) · `sk` phát lại sự kiện. */
export const cheDoXem = ref<'ban' | 'sk' | null>(null);
/** Khởi đầu của ván đang xem (đường sự kiện). */
export const vanXem = shallowRef<KhoiDauXem | null>(null);
/** Người chơi đang mất kết nối (máy chủ chờ 15 giây họ nối lại). */
export const nguoiMat = ref(false);
/** …và nước cuối máy chủ nhận của họ là TẠM DỪNG (vào nền) — màn xem báo "tạm dừng", không báo mất kết nối. */
export const nguoiMatDung = ref(false);
/**
 * ĐÓNG BĂNG ĐỒNG HỒ khi người chơi mất kết nối (04.12.2026, chủ dự án duyệt): không đứng thì đồng hồ người xem cứ chạy rồi
 * GIẬT LÙI khi nước "tạm dừng" tới muộn. Giữ giờ engine lúc nhận `vsMat`; `vsVe` / nạp lại ván thì chạy tiếp theo giờ thật
 * (phần đã lỡ áp im lặng như tua nhanh).
 */
let dongBang: number | null = null;
function datMat(v: boolean, dung = false): void {
  if (v && dongBang === null) dongBang = dongHoXem();
  if (!v) dongBang = null;
  nguoiMat.value = v;
  nguoiMatDung.value = v && dung;
}
/** CHÍNH MÌNH mất kết nối sảnh khi đang xem (đang tự nối lại). */
export const toiMatNoi = ref(false);
const kqSk = shallowRef<KetQuaXem | null>(null);
/** Khoảng đệm: phát nước đi trễ hơn người chơi chừng này để gói tới lệch nhịp vẫn đều tay. */
export const DEM_MS = 300;
/** Nước cũ hơn "bây giờ" quá chừng này thì áp IM LẶNG (tua nhanh tới hiện tại khi vào giữa ván / nối lại). */
export const TUA_MS = 1500;
/** Phiên engine người xem (XemVanSolo dựng `useGameSession({ xem })` rồi đăng ký). */
export interface PhienXem { napVan(d: KhoiDauVan, back?: string): void; apNuocXem(n: NuocVan, im?: boolean): void; game: ShallowRef<MemoryGame | null> }
let phienXem: PhienXem | null = null;
let tatCa: NuocVan[] = [];
let daAp = 0;
let seqXem = 0;
/** Đồng hồ người chơi − đồng hồ máy mình (lấy số LỚN nhất = gói tới nhanh nhất). */
let lech = Number.NEGATIVE_INFINITY;
let xinLaiLuc = 0;
/** Nước tới TRƯỚC khởi đầu (máy chủ chuyển nước mới trong lúc còn đang đọc kho cho `vsLai`) — giữ lại, có khởi đầu thì nhận. */
let nuocSom: { id: unknown; sk: unknown }[] = [];
/** Giờ engine phía người xem: giờ người chơi ước theo `lech`, lùi `DEM_MS`. */
export function dongHoXem(): number { return dongBang ?? Date.now() + (Number.isFinite(lech) ? lech : 0) - DEM_MS; }
/** Mỗi khung hình (useGameSession chế độ xem): áp các nước đã tới giờ. */
export function khungXem(): void {
  const d = vanXem.value, p = phienXem;
  if (!d || !p || p.game.value === null) return;
  const t = dongHoXem();
  while (daAp < tatCa.length) {
    const n = tatCa[daAp]!;
    if (d.t0 + n[2] > t) break;
    daAp++;
    p.apNuocXem(n, d.t0 + n[2] < t - TUA_MS);
  }
}
export function datPhienXem(p: PhienXem | null): void {
  phienXem = p;
  const d = vanXem.value;
  if (p && d) { p.napVan(d, d.ui?.back); daAp = 0; }
}
function docLech(c: unknown): void {
  if (typeof c === 'number' && Number.isFinite(c)) lech = Math.max(lech, c - Date.now());
}
function napVanXem(d: KhoiDauXem): void {
  dongBang = null;   // nạp lại (vào xem / xin lại / người chơi gửi lại sau khi nối lại): chạy theo giờ thật
  if (vanXem.value?.id !== d.id) kqSk.value = null;
  cheDoXem.value = 'sk';
  vanXem.value = d;
  tatCa = []; daAp = 0; seqXem = 0;
  phienXem?.napVan(d, d.ui?.back);
}
function nhanNuocSom(): void {
  const id = vanXem.value?.id;
  for (const x of nuocSom) if (x.id === id) nhanNuoc(x.sk);
  nuocSom = [];
}
function xinLai(): void {
  const t = Date.now();
  if (t - xinLaiLuc < 2000) return;
  xinLaiLuc = t;
  gui({ t: 'vsLai' });
}
function nhanNuoc(ds: unknown): void {
  if (!Array.isArray(ds)) return;
  for (const n of ds) {
    if (!laNuoc(n) || n[0] <= seqXem) continue;
    if (n[0] !== seqXem + 1) { xinLai(); return; }   // hở seq: xin cả ván từ máy chủ
    tatCa.push(n); seqXem = n[0];
  }
}
const laKhoiDau = (d: unknown): d is KhoiDauXem =>
  !!d && typeof d === 'object' && typeof (d as KhoiDauXem).id === 'string' && typeof (d as KhoiDauXem).t0 === 'number'
  && (typeof (d as KhoiDauXem).snap === 'string' || typeof (d as KhoiDauXem).cfg === 'object');
function datLaiXem(): void {
  cheDoXem.value = null; vanXem.value = null; kqSk.value = null; datMat(false); toiMatNoi.value = false;
  tatCa = []; daAp = 0; seqXem = 0; lech = Number.NEGATIVE_INFINITY; xinLaiLuc = 0; nuocSom = [];
}
/** Ván vừa kết thúc / người chơi rời (để màn xem báo rồi đưa về sảnh). */
export const vanHet = ref(false);
export const emojiXem = ref<{ e: string; id: number; toi?: boolean; ten?: string }[]>([]);
/** Kết quả ván người đang được xem (đường sự kiện: `vsKq`; ảnh chụp: gói mới nhất mang `kq`). */
export const ketQuaXem = computed<KetQuaXem | null>(() =>
  (cheDoXem.value === 'sk' ? kqSk.value : (goiXem.value?.kq as KetQuaXem | undefined) ?? null));
/** Lần cuối thấy kết quả — `vsHet` tới sau đó = người chơi đã nghỉ (khác rời giữa ván). */
export const daCoKetQua = ref(false);
watch(ketQuaXem, (k) => { if (k) daCoKetQua.value = true; });
let muonXem: string | null = null;

export function xemVanCua(sid: string): void {
  muonXem = sid; vanHet.value = false; goiXem.value = null; dangXem.value = null; emojiXem.value = []; daCoKetQua.value = false;
  datLaiXem();
  // `sk: 1` = app này hiểu đường sự kiện (máy chủ cũ bỏ qua trường này)
  gui({ t: 'vsXem', sid, sk: 1 });
}
export function thoiXemVan(): void {
  if (muonXem) gui({ t: 'vsBo' });
  muonXem = null; dangXem.value = null; goiXem.value = null; emojiXem.value = []; vanHet.value = false; daCoKetQua.value = false;
  datLaiXem();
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
      else {
        soNguoiXem.value = dangPhat.value ? n : 0; dsNguoiXem.value = dangPhat.value ? ds : [];
        // Máy chủ đường sự kiện luôn kèm `ban`; thiếu (máy chủ chưa coi ván này là sự kiện) = cần ảnh chụp như cũ
        banCan = m.ban !== false;
        xetNhip();
      }
      return true;
    }
    case 'vsVao': dangXem.value = m as unknown as DangXem; if (m.sk === 1 && !cheDoXem.value) cheDoXem.value = 'sk'; return true;
    case 'vsBan':
      if (dangXem.value && m.v && typeof m.v === 'object') { goiXem.value = m.v as Record<string, unknown>; cheDoXem.value = 'ban'; }
      return true;
    case 'vsTt': if (dangXem.value) dangXem.value = { ...dangXem.value, tt: m.tt === true }; return true;
    case 'vsHet': if (muonXem) { vanHet.value = true; datMat(false); } return true;
    /* --- đường sự kiện: người xem --- */
    case 'vsDau': if (dangXem.value && laKhoiDau(m.d)) { docLech(m.c); napVanXem(m.d); } return true;
    case 'vsLai':
      if (dangXem.value && laKhoiDau(m.d)) { docLech(m.c); napVanXem(m.d); nhanNuoc(m.sk); nhanNuocSom(); }
      return true;
    case 'vsSk':
      if (!dangXem.value) return true;
      if (!vanXem.value) { if (nuocSom.length < 50) nuocSom.push({ id: m.id, sk: m.sk }); return true; }
      if (m.id !== vanXem.value.id) { xinLai(); return true; }
      docLech(m.c); nhanNuoc(m.sk);
      return true;
    case 'vsKq': if (dangXem.value && m.id === vanXem.value?.id) kqSk.value = (m.kq as KetQuaXem | null) ?? null; return true;
    case 'vsMat': if (dangXem.value) datMat(true, m.dung === 1); return true;
    case 'vsVe': datMat(false); return true;
    /* --- đường sự kiện: người chơi --- */
    case 'vsCo':
      if (vanPhat && m.id === vanPhat.dau.id && Number.isInteger(m.seq)) {
        dauDaGui = true; daGui = Math.min(Number(m.seq), vanPhat.ghi.nuoc.length); guiSk(); guiKq();
      } else guiDau();
      return true;
    case 'vsXin': guiDau(); return true;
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
export function noiLaiXv(xv: boolean, sk = false): void {
  coXemVan.value = xv;
  coXemSk.value = xv && sk;
  banCuoi = '';   // nối lại: gửi lại bàn hiện thời (máy chủ có thể chưa có)
  if (!xv) return;
  khai();   // đường sự kiện: máy chủ trả `vsCo` → gửi bù phần nước còn thiếu
  if (muonXem) { toiMatNoi.value = false; gui({ t: 'vsXem', sid: muonXem, sk: 1 }); }
}
/** lib/sanh.ts: mất kết nối sảnh. */
export function matNoiXv(): void {
  soNguoiXem.value = 0; dsNguoiXem.value = []; xetNhip(); dsVan.value = [];
  dauDaGui = false;
  if (muonXem && dangXem.value) toiMatNoi.value = true;
}
