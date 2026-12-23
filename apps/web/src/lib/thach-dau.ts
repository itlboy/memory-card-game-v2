import { computed, ref } from 'vue';
import { BOARD_SIZES, DEFAULT_OPTIONS, OPTION_KEYS, THACH, phiMoiNguoi, xuThang, type BoardOptions, type KhoiDauVan, type NuocVan, type OptLevel } from '@mm/engine';
import { SERVER_URL, SITE_URL } from './native';
import { danhTinhSanh, me, ghiThuong, tieuXu } from './taikhoan';
import { dangDebug } from './debug';
import { store } from './storage';
import { suKien } from './phan-tich';

/**
 * THÁCH ĐẤU + LỊCH SỬ VÁN (10.12.2026, mockup duyệt https://claude.ai/artifact/4RifJp5huH7JDz6kMaUsa6 — máy chủ:
 * apps/node-server/src/thachdau.ts, luật chung: packages/engine thach-dau.ts).
 *
 * - Lịch sử ván: mọi ván một mình / đấu máy có seed gửi lên `/api/van/luu` khi xong (mất mạng thì gửi bù lúc mở app).
 *   Máy chủ PHÁT LẠI để tự tính xu — không tin số máy gửi. Xem lại bằng chế độ người xem của useGameSession.
 * - Thách đấu: chọn 1–3 người trong 10 người gần hạng mình trên bảng Tuần, CHƠI VÁN CỦA MÌNH TRƯỚC, xong bàn mới gửi
 *   (lúc đó mới trừ phí). Người nhận đấu với bản ghi trong 7 ngày (THACH.HAN_MS). NHIỀU XU HƠN THẮNG (hoà xu → nhanh hơn → ít lượt hơn).
 * - Thưởng / hoàn phí máy chủ phát ĐÚNG MỘT LẦN (đánh dấu ngay trong UPDATE); máy nhớ mã để không cộng hai lần.
 *
 * File này không import .vue. Màn: components/ThachDau.vue, LichSuVan.vue, XemLaiVan.vue; luồng ván ở App.vue (thDang).
 */

export interface NguoiCong { name: string; mat: string; mau?: string; hh?: string; qg?: string; khach?: number; tk?: string; ol?: { sid?: string; ban: boolean; km?: true } }
/** `day`: người này đã có đủ THACH.CHO_TOI_DA lời thách đang chờ — không thách thêm được. */
export interface UngVien extends NguoiCong { tk: string; hang: number; totalScore: number; day?: boolean }
/** `diem`: điểm tuần CỦA MÌNH (dòng "Bạn" — không phải tổng xu). */
export interface CuaSo { tuan: string; nay: boolean; hang: number; tong: number; diem?: number; ds: UngVien[] }
/** Bàn lấy từ PHÒNG ONLINE (thách từ phòng, 11.12.2026): cỡ + luật + biểu tượng của mọi bộ phòng chọn. `tom` = chữ "bộ · luật" như
 *  dòng Bàn ở phòng chờ; `boDacBiet` = phòng bật thẻ đặc biệt nhưng thách bỏ (báo một dòng). */
export interface BanPhongThach {
  level: number; options: import('@mm/engine').BoardOptions; symbols: string[]; soThe: number; tom: string; hinh: string[]; boDacBiet: boolean;
  /** Bộ thẻ đã chọn (rỗng = mọi bộ miễn phí) — để mở lại Thách mới đúng bàn. */
  themeIds?: string[];
}
export type TrangNguoi = 'cho' | 'dang' | 'xong' | 'bo' | 'het';
export interface KetSo { diem: number; ms: number; luot: number }
/** `phiNo`: phí máy CHƯA báo đã trừ (phản hồi tạo bị rơi) — taiHop trừ bù rồi báo /da-tru. */
export interface ThachDi {
  ma: string; soThe: number; diem: number; ms: number; luot: number; vanId: number; link: boolean; luc: number; han: number; phiNo?: number;
  /** Mức cược mỗi bên (0/thiếu = luật cũ). */
  cuoc?: number;
  nguoi: (NguoiCong & { trang: TrangNguoi; diem: number | null; ms: number | null; luot: number | null; ket: number | null; vanId: number | null })[];
}
export interface ThachDen {
  ma: string; tu: NguoiCong; soThe: number; diem: number; ms: number; luot: number; vanId: number; link: boolean; luc: number; han: number; cuoc?: number;
  trang: TrangNguoi; toi: (KetSo & { ket: number; vanId: number }) | null;
  /** Luật bàn tóm tắt (tim, giây, xem trước ms, số lần xáo) — tấm giới thiệu trước khi nhận bàn. Lời cũ không có. */
  luat?: { tim: number; gio: number; xem: number; xao: number };
}
export interface Hop { di: ThachDi[]; den: ThachDen[]; daDung: number }
/** Thẻ người chơi trên bảng xếp hạng (`/api/thach/nguoi`). `doi`: đối đầu thách đấu 30 ngày, phía MÌNH. */
export interface TheNguoi {
  hoSo: { hangTuan: number | null; hangTat: number | null; totalScore: number; wins: number; matches: number; manCd?: number | null; saoCd?: number | null; dhCd?: number | null } | null;
  doi: { thang: number; thua: number }; day: boolean; toi: boolean;
}
export interface DongVan { id: number; kieu: string; soThe: number; diem: number; ms: number; luot: number; xong: boolean; ket: string; nhan: string; luc: number }
export type KieuVanLuu = 'nhanh' | 'cd' | 'may' | 'ttn' | 'khac';

async function goi<T>(path: string, body: Record<string, unknown> = {}): Promise<{ ok: boolean; status: number; data: T }> {
  const r = await fetch(`${SERVER_URL}${path}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...danhTinhSanh(), ...body })
  });
  let data = {} as T;
  try { data = (await r.json()) as T; } catch { /* máy chủ cũ / lỗi mạng giữa chừng */ }
  return { ok: r.ok, status: r.status, data };
}

/** Múi giờ máy (phút, dương = phía đông). Máy chủ tính NGÀY theo giờ của nó + múi này (11.12.2026) — đổi ngày máy không lách được lượt. */
export const muiGio = (): number => -new Date().getTimezoneOffset();
/** Máy này đã từng dính tới thách đấu (chơi link / tạo / nhận) → mở app là tải hộp + nhận thưởng, kể cả khi không bật debug. */
const KHOA_CO = 'mm.thachCo';
export const daDungThach = (): boolean => { try { return localStorage.getItem(KHOA_CO) === '1'; } catch { return false; } };
const ghiDaDung = (): void => { try { localStorage.setItem(KHOA_CO, '1'); } catch { /* bỏ qua */ } };

/* ---------- LỊCH SỬ VÁN: gửi lên (có hàng chờ gửi bù) ---------- */

const KHOA_CHO = 'mm.vanChoGui';
const CHO_TOI_DA = 6;   // ~1–3 KB/ván — giữ ít, mất ván cũ nhất cũng không sao
interface VanCho { kieu: KieuVanLuu; dau: KhoiDauVan; nuoc: NuocVan[]; ket: string; nhan: string }
const docCho = (): VanCho[] => { try { const v = JSON.parse(localStorage.getItem(KHOA_CHO) ?? '[]') as unknown; return Array.isArray(v) ? v as VanCho[] : []; } catch { return []; } };
const ghiCho = (ds: VanCho[]): void => { try { localStorage.setItem(KHOA_CHO, JSON.stringify(ds.slice(-CHO_TOI_DA))); } catch { /* đầy bộ nhớ: bỏ */ } };

let dangGui = false;
/** Gửi các ván đang chờ (gọi lúc mở app / vừa xong ván). Lỗi 4xx = ván hỏng → bỏ; lỗi mạng / 5xx → giữ lại lần sau. */
export async function guiVanCho(): Promise<void> {
  if (dangGui || typeof fetch === 'undefined') return;
  const dt = danhTinhSanh();
  if (!dt.token && !dt.khach) return;
  dangGui = true;
  try {
    for (let ds = docCho(); ds.length; ds = docCho()) {
      const v = ds[0]!;
      let r: { status: number };
      try { r = await goi('/api/van/luu', { ...v }); } catch { return; }
      if (r.status >= 500 || r.status === 404) return;   // 404 = máy chủ chưa có tính năng: giữ lại
      ghiCho(docCho().slice(1));
    }
  } finally { dangGui = false; }
}

/** Ghi một ván vừa xong vào hàng chờ rồi gửi. Ván khôi phục từ ảnh chụp (không seed) thì bỏ — máy chủ không dựng lại được. */
export function luuVanVuaXong(kieu: KieuVanLuu, v: { ghi: { nuoc: readonly NuocVan[] }; dau: KhoiDauVan } | null, ket: string, nhan = ''): void {
  if (!v?.dau.cfg || !v.ghi.nuoc.length || v.ghi.nuoc.length > THACH.NUOC_TOI_DA) return;
  ghiCho([...docCho(), { kieu, dau: v.dau, nuoc: [...v.ghi.nuoc], ket, nhan: nhan.slice(0, 40) }]);
  void guiVanCho();
}

export async function dsVan(truoc?: number): Promise<DongVan[] | null> {
  try { const r = await goi<{ van?: DongVan[] }>('/api/van/ds', truoc ? { truoc } : {}); return r.ok ? r.data.van ?? [] : null; } catch { return null; }
}
export interface VanDayDu extends DongVan { nguoi: NguoiCong | null; cuaToi: boolean; dau: KhoiDauVan; nuoc: NuocVan[] }
export async function xemVan(id: number): Promise<VanDayDu | null> {
  try { const r = await goi<VanDayDu>('/api/van/xem', { id }); return r.ok ? r.data : null; } catch { return null; }
}

/* ---------- THÁCH ĐẤU ---------- */

/** Hộp thách: gửi đi + nhận được + lượt đã dùng hôm nay. null = chưa tải / máy chủ chưa có. */
export const hop = ref<Hop | null>(null);
/** Lời mời đang chờ mình đấu (còn hạn). Lời đã nhận bàn mà bỏ dở ('dang') không đấu lại được — máy chủ tự chốt thua sau 1 giờ. */
export const moiCho = computed(() => (hop.value?.den ?? []).filter((d) => d.trang === 'cho' && d.han > Date.now()));
/** Số LƯỢT thách còn hôm nay (THACH.LAN_NGAY lượt/ngày, mỗi lượt ≤ THACH.NGUOI_LAN người; một link = 1 lượt). */
export const conLuot = computed(() => Math.max(0, THACH.LAN_NGAY - (hop.value?.daDung ?? 0)));
/** Thách đấu MỞ CHO MỌI NGƯỜI chưa — đổi thành true lúc phát hành công khai (popup giới thiệu ThachBao tự bật theo cờ này). */
export const THACH_CONG_KHAI = true;   // MỞ CHO MỌI NGƯỜI 12.12.2026 (chủ dự án: "làm đi rồi triển khai công khai nhé")
/** MỘT CỜ cho mọi chỗ hiện Thách đấu (12.12.2026, rà soát: trước đây ~20 chỗ khoá cứng bằng debug, lật THACH_CONG_KHAI không đủ).
 *  Quyền RIÊNG của debug (≤ 20 người, không hạn lượt, tìm cả bảng) vẫn theo dangDebug — và máy chủ chỉ cho quản trị. */
export const thachMo = computed(() => THACH_CONG_KHAI || dangDebug.value);
/** NHÃN "MỚI" của Thách đấu (12.12.2026, chủ dự án: "triển khai thì cho thách đấu nút mới"): hiện tới khi mở tab Thách đấu lần đầu. */
const KHOA_DA_XEM = 'mm.thachDaXem';
export const thachDaXem = ref<boolean>((() => { try { return localStorage.getItem(KHOA_DA_XEM) === '1'; } catch { return true; } })());
export function danhDauThachDaXem(): void {
  if (thachDaXem.value) return;
  thachDaXem.value = true;
  try { localStorage.setItem(KHOA_DA_XEM, '1'); } catch { /* bỏ qua */ }
}
/** Huy hiệu bình thí nghiệm trên nút Thách đấu: chỉ khi CHƯA công khai. */
export const DAU_THACH = !THACH_CONG_KHAI;
/** Debug: số người tối đa một lần (máy chủ DEBUG_NGUOI), không hạn lượt/ngày. */
export const DEBUG_NGUOI = 20;
/** Tab đang mở ở sảnh Online (11.12.2026: Thách đấu là tab cạnh Phòng chơi) — nhớ qua lúc chơi ván thách. */
export const tabOnline = ref<'phong' | 'thach'>('phong');

const KHOA_DA_BAO = 'mm.thachDaBao';
const KHOA_DA_NHAN = 'mm.thachDaNhan';
const KHOA_DA_TRU = 'mm.thachDaTru';
const docMang = (k: string): string[] => { try { const v = JSON.parse(localStorage.getItem(k) ?? '[]') as unknown; return Array.isArray(v) ? v.map(String) : []; } catch { return []; } };
const ghiMang = (k: string, ds: string[]): void => { try { localStorage.setItem(k, JSON.stringify(ds.slice(-200))); } catch { /* bỏ qua */ } };

/** Thưởng vừa nhận (App hiện một dòng báo). */
export const thuongVua = ref<{ xu: number; thang: number; hoan: number } | null>(null);
/** Số hàng "Ví: N xu" (ViXuThach) đang hiện ở kết quả thách — có thì App không báo dòng thưởng/hoàn nữa (23.12.2026). */
export const viThachHien = ref(0);
/** Đang tải hộp + nhận thưởng: popup kết quả người thách chờ xong mới bật, để số dư đã gồm thưởng (ví chạy đúng số, 23.12.2026). */
export const hopDangTai = ref(false);

/** Lúc bắt đầu lần tải hộp đang chạy (0 = rảnh). iOS đóng băng JS lúc app xuống nền — fetch dở có khi không bao giờ về, cờ kẹt là
 *  hộp không bao giờ tải lại nữa (14.12.2026: thông báo thách tới mà vào app không có popup kết quả) → quá 15 s coi như rảnh. */
let dangTai = 0;
/** Tải hộp + nhận thưởng/hoàn (mở app, đổi danh tính, mở màn Thách đấu, vừa đấu xong). */
/**
 * MÃ NGƯỜI CHƠI CỦA MÌNH (16.12.2026): mã mờ máy chủ cấp — đúng mã dòng của mình trên bảng xếp hạng. Gửi kèm khi vào phòng online để
 * người khác bấm avatar mở được thẻ người chơi. Nhớ theo danh tính: đổi tài khoản thì mã cũ bỏ, chờ lần tải hộp thách kế tiếp.
 */
const KHOA_TK_TOI = 'mm.tkToi';
const aiNay = (): string => { const d = danhTinhSanh(); return d.token ? `u${me.value?.name ?? ''}` : `k${d.khach ?? ''}`; };
export function tkToi(): string | undefined {
  try { const x = JSON.parse(localStorage.getItem(KHOA_TK_TOI) ?? 'null') as { ai: string; tk: string } | null; return x && x.ai === aiNay() ? x.tk : undefined; } catch { return undefined; }
}
function datTkToi(tk: string): void { try { localStorage.setItem(KHOA_TK_TOI, JSON.stringify({ ai: aiNay(), tk })); } catch { /* bỏ qua */ } }

export async function taiHop(): Promise<void> {
  if ((dangTai && Date.now() - dangTai < 15_000) || typeof fetch === 'undefined') return;
  const dt = danhTinhSanh();
  if (!dt.token && !dt.khach) return;
  dangTai = Date.now();
  hopDangTai.value = true;
  try {
    await guiBuKet();   // kết quả chờ gửi lên trước, để hộp tải về đã có kết quả đó
    const r = await goi<Hop & { toi?: string }>('/api/thach/hop', { tz: muiGio() });
    if (!r.ok) return;
    if (r.data.toi) datTkToi(r.data.toi);
    hop.value = { di: r.data.di ?? [], den: r.data.den ?? [], daDung: r.data.daDung ?? 0 };
    // thống kê: lời mời mới lần đầu thấy / lời mời hết hạn chưa đấu
    const daBao = new Set(docMang(KHOA_DA_BAO));
    const moi = hop.value.den.filter((d) => !d.link && !daBao.has(d.ma));
    for (const d of moi) {
      if (d.trang === 'cho') suKien('thach_moi_nhan', { so_the: d.soThe });
      else if (d.trang === 'het') suKien('thach_het_han', { so_the: d.soThe });
      if (d.trang !== 'dang') daBao.add(d.ma);
    }
    ghiMang(KHOA_DA_BAO, [...daBao]);
    // TRỪ BÙ phí của lời thách mà phản hồi tạo bị rơi (máy chủ đã ghi, máy chưa trừ) — trước khi nhận thưởng/hoàn
    for (const g of hop.value.di) if (g.phiNo) await truPhi(g.ma, g.phiNo);
    await nhanThuong();
  } catch { /* mất mạng: lần sau */ } finally { dangTai = 0; hopDangTai.value = false; }
}

/**
 * TRỪ PHÍ một lời thách đúng một lần (nhớ mã ở máy) rồi báo máy chủ `/da-tru`. Máy chủ chỉ trả thưởng/hoàn cho người thách khi đã
 * báo trừ (11.12.2026, rà soát: trước đây mất phản hồi tạo là lời thách vẫn đi mà không mất phí).
 */
export async function truPhi(ma: string, phi: number): Promise<void> {
  const da = docMang(KHOA_DA_TRU);
  if (!da.includes(ma)) {
    // Thiếu xu (tieuXu từ chối) → KHÔNG ghi đã trừ, KHÔNG báo /da-tru (12.12.2026, rà soát): máy chủ giữ phiNo, lần mở app sau trừ lại;
    // chưa trừ thì người thách không được thưởng/hoàn.
    if (phi > 0 && !tieuXu(phi, 'thach')) return;
    da.push(ma);
    ghiMang(KHOA_DA_TRU, da);
  }
  try { await goi('/api/thach/da-tru', { ma }); } catch { /* lần mở app sau báo lại (phiNo còn) */ }
}

/** NGƯỜI NHẬN ĐẶT CƯỢC (11.12.2026, chủ dự án: "người nhận cũng cược"): trừ đúng một lần theo mã lúc nhận bàn. Máy chủ coi như đã
 *  cược khi đã nhận bàn (thắng nhận xuThang, hoà hoàn đủ). */
export function truCuoc(ma: string, cuoc: number): boolean {
  const k = `n:${ma}`;
  const da = docMang(KHOA_DA_TRU);
  if (da.includes(k) || !(cuoc > 0)) return true;
  if (!tieuXu(cuoc, 'thach')) return false;   // thiếu xu: không cho vào ván (12.12.2026, rà soát — trước đây vẫn chơi như đã cược)
  da.push(k);
  ghiMang(KHOA_DA_TRU, da);
  return true;
}
/** Mức cược chọn lần trước (nhớ ở máy). */
const KHOA_CUOC = 'mm.thachCuoc';
export const cuocChon = ref<number>((() => { try { const v = Number(localStorage.getItem(KHOA_CUOC)); return THACH.CUOC.includes(v) ? v : THACH.CUOC[0]!; } catch { return THACH.CUOC[0]!; } })());
export function datCuoc(v: number): void {
  if (!THACH.CUOC.includes(v)) return;
  cuocChon.value = v;
  try { localStorage.setItem(KHOA_CUOC, String(v)); } catch { /* bỏ qua */ }
}

/**
 * BÀN THÁCH NHỚ LẦN TRƯỚC (11.12.2026, mockup duyệt https://claude.ai/artifact/JxNXPFtTahNRpw6wSjLXnL): Thách mới đổi bàn như phòng
 * online — cỡ (level), bộ thẻ (`themeIds` rỗng = mọi bộ miễn phí), 5 tuỳ chọn. Thẻ đặc biệt luôn tắt (thách chơi một mình, hai bên
 * phải cùng bàn). Lần đầu: bàn 16 thẻ, chơi thường.
 */
export interface CauBanThach { level: number; themeIds: string[]; options: BoardOptions }
const KHOA_BAN = 'mm.thachBan';
const BAN_GOC = (): CauBanThach => ({ level: BOARD_SIZES.find((b) => b.pairs * 2 === 16)?.level ?? 1, themeIds: [], options: { ...DEFAULT_OPTIONS } });
export const banChon = ref<CauBanThach>((() => {
  try {
    const v = JSON.parse(localStorage.getItem(KHOA_BAN) ?? 'null') as Partial<CauBanThach> | null;
    if (!v || !BOARD_SIZES.some((b) => b.level === v.level)) return BAN_GOC();
    const o = { ...DEFAULT_OPTIONS };
    for (const k of OPTION_KEYS) { const m = Number(v.options?.[k]); if (m >= 0 && m <= 3) o[k] = m as OptLevel; }
    return { level: v.level!, themeIds: Array.isArray(v.themeIds) ? v.themeIds.map(String) : [], options: { ...o, special: 0 } };
  } catch { return BAN_GOC(); }
})());
export function datBan(c: CauBanThach): void {
  banChon.value = { level: c.level, themeIds: [...c.themeIds], options: { ...c.options, special: 0 } };
  try { localStorage.setItem(KHOA_BAN, JSON.stringify(banChon.value)); } catch { /* bỏ qua */ }
}

/** Nhận thưởng thắng / hoàn phí: cộng xu một lần theo mã, ghi sổ thưởng (ngoài bảng tuần), rồi XÁC NHẬN với máy chủ. */
async function nhanThuong(): Promise<void> {
  const r = await goi<{ thuong?: { ma: string; xu: number; loai: 'thang' | 'hoan' }[] }>('/api/thach/thuong');
  if (!r.ok) return;
  const xac = (r.data.thuong ?? []).map((x) => x.ma);
  const da = docMang(KHOA_DA_NHAN);
  let thang = 0, hoan = 0;
  for (const x of r.data.thuong ?? []) {
    if (da.includes(x.ma) || !(x.xu > 0)) continue;
    da.push(x.ma);
    ghiMang(KHOA_DA_NHAN, da);
    store.addScore(x.xu, false);
    ghiThuong(x.xu, 0);
    if (x.loai === 'thang') thang += x.xu; else hoan += x.xu;
  }
  if (thang || hoan) {
    thuongVua.value = { xu: thang + hoan, thang, hoan };
    suKien('thach_thuong', { thang, hoan });
  }
  // Đã cộng (hoặc đã cộng từ lần trước) → xác nhận; rơi thì máy chủ giao lại sau 2 phút, mã chống cộng trùng
  if (xac.length) { try { await goi('/api/thach/thuong/xac', { ma: xac }); } catch { /* lần sau */ } }
}

export async function ungVien(): Promise<CuaSo | null | 'loi'> {
  try { const r = await goi<{ cua?: CuaSo | null }>('/api/thach/ung-vien', dangDebug.value ? { dbg: true } : {}); return r.ok ? r.data.cua ?? null : 'loi'; } catch { return 'loi'; }
}
/** Tìm tên trên TOÀN BỘ người chơi (debug, 11.12.2026 — thách tài khoản khác của mình). Lỗi → []. */
export async function timNguoi(q: string): Promise<UngVien[]> {
  try { const r = await goi<{ ds?: UngVien[] }>('/api/thach/tim', { q }); return r.ok ? r.data.ds ?? [] : []; } catch { return []; }
}
/** Thẻ người chơi (bấm dòng bảng xếp hạng). Lỗi mạng / server cũ → null (thẻ vẫn hiện số có sẵn trên dòng). */
/** Bộ nhớ thẻ người chơi 2 phút (12.12.2026, chủ dự án: "bấm vào người chơi một lúc mới hiện thông tin"): mở lại hiện ngay. */
const boNhoThe = new Map<string, { luc: number; the: TheNguoi }>();
export function theNguoiCo(tk: string): TheNguoi | null {
  const c = boNhoThe.get(tk);
  return c && Date.now() - c.luc < 120_000 ? c.the : null;
}
const dangHoiThe = new Map<string, Promise<TheNguoi | null>>();
export async function theNguoi(tk: string): Promise<TheNguoi | null> {
  const dang = dangHoiThe.get(tk);
  if (dang) return dang;
  const p = (async () => {
    try {
      const r = await goi<TheNguoi>('/api/thach/nguoi', { tk });
      if (r.ok) boNhoThe.set(tk, { luc: Date.now(), the: r.data });
      return r.ok ? r.data : null;
    } catch { return null; } finally { dangHoiThe.delete(tk); }
  })();
  dangHoiThe.set(tk, p);
  return p;
}

export interface KetTao { ma: string; vanId: number; diem: number; ms: number; luot: number; han: number; phi: number; cuoc?: number }
/** Gửi lời thách (sau khi đã chơi xong ván của mình). Lỗi: hetLuot · nguoi · ngoaiCuaSo · dayHop · chuaXong · luat · van · mang.
 *  Thành công → App trừ phí bằng `truPhi` (máy chủ nhớ phí chưa trừ, mở app lần sau trừ bù). */
export async function taoThach(o: { nguoi?: string[]; link?: boolean; cuoc?: number; dau: KhoiDauVan; nuoc: readonly NuocVan[] }): Promise<KetTao | { loi: string }> {
  try {
    ghiDaDung();
    const r = await goi<KetTao & { loi?: string }>('/api/thach/tao', {
      nguoi: o.nguoi, link: o.link || undefined, cuoc: o.link ? undefined : o.cuoc, dau: o.dau, nuoc: o.nuoc, tz: muiGio(),
      // debug: XIN bỏ hạn lượt, ≤ 20 người một lần — máy chủ chỉ cho danh tính quản trị (env THACH_ADMIN)
      ...(dangDebug.value ? { dbg: true } : {})
    });
    return r.ok ? r.data : { loi: r.data.loi ?? 'mang' };
  } catch { return { loi: 'mang' }; }
}

/** Kiểm trước khi chơi ván tạo thách: hết lượt hôm nay / người nhận đầy hộp (`tk` của họ). Mạng lỗi / máy chủ cũ → null (cho chơi,
 *  /tao kiểm lại sau). */
export async function kiemThach(nguoi: string[]): Promise<{ loi: 'hetLuot' | 'dayHop'; tk?: string[] } | null> {
  try {
    const r = await goi<{ ok?: boolean; loi?: string; tk?: string[] }>('/api/thach/kiem', { nguoi, tz: muiGio(), ...(dangDebug.value ? { dbg: true } : {}) });
    if (!r.ok) return null;
    if (r.data.loi === 'hetLuot') return { loi: 'hetLuot' };
    if (r.data.loi === 'dayHop') return { loi: 'dayHop', tk: r.data.tk ?? [] };
    return null;
  } catch { return null; }
}

export interface BanNhan { ma: string; tu: NguoiCong; diem: number; ms: number; luot: number; cuoc?: number; dau: KhoiDauVan; nuoc: NuocVan[] }
/** Nhận bàn để đấu (một lần — mở lại sau khi nhận thì máy chủ báo daDau). */
export async function nhanThach(ma: string): Promise<BanNhan | { loi: string }> {
  damBaoDanhTinh();
  ghiDaDung();
  try { const r = await goi<BanNhan & { loi?: string }>('/api/thach/nhan', { ma }); return r.ok ? r.data : { loi: r.data.loi ?? 'mang' }; } catch { return { loi: 'mang' }; }
}

export interface KetDau { ket: 1 | 0 | -1; vanId: number; toi: KetSo & { xong: boolean }; doi: KetSo }
/** Gửi ván đã đấu (kể cả bỏ ngang). Máy chủ phát lại rồi chấm; gửi lại sau khi đã ghi → máy chủ trả đúng kết quả cũ. */
/** KẾT QUẢ CHỜ GỬI (11.12.2026 rà soát): /ket hỏng vì mạng → lưu ván ở máy, gửi bù lúc tải hộp / có mạng lại. Máy chủ chấm lại
 *  từ chính ván đó và /ket chạy lại an toàn (trả kết quả cũ) — không để lời thách nằm `dang` rồi bị chốt thua oan sau 1 giờ. */
const KHOA_KET_CHO = 'mm.thachKetCho';
type KetCho = { ma: string; dau: KhoiDauVan; nuoc: readonly NuocVan[] };
const docKetCho = (): KetCho[] => { try { const v = JSON.parse(localStorage.getItem(KHOA_KET_CHO) ?? '[]') as unknown; return Array.isArray(v) ? v as KetCho[] : []; } catch { return []; } };
const ghiKetCho = (ds: KetCho[]): void => { try { if (ds.length) localStorage.setItem(KHOA_KET_CHO, JSON.stringify(ds.slice(-5))); else localStorage.removeItem(KHOA_KET_CHO); } catch { /* đầy bộ nhớ */ } };
export function luuKetCho(ma: string, dau: KhoiDauVan, nuoc: readonly NuocVan[]): void {
  ghiKetCho([...docKetCho().filter((x) => x.ma !== ma), { ma, dau, nuoc }]);
}
let dangGuiBu = false;
async function guiBuKet(): Promise<void> {
  const ds = docKetCho();
  if (!ds.length || dangGuiBu) return;
  dangGuiBu = true;
  try {
    for (const x of ds) {
      try {
        const r = await goi<{ loi?: string }>('/api/thach/ket', { ma: x.ma, dau: x.dau, nuoc: x.nuoc });
        if (r.ok || r.status < 500) { ghiKetCho(docKetCho().filter((y) => y.ma !== x.ma)); if (r.ok) suKien('thach_ket_bu'); }
      } catch { break; }   // còn mất mạng: lần sau
    }
  } finally { dangGuiBu = false; }
}
if (typeof window !== 'undefined') window.addEventListener('online', () => { void guiBuKet().then(() => taiHop()); });

export async function guiKetThach(ma: string, dau: KhoiDauVan, nuoc: readonly NuocVan[]): Promise<KetDau | { loi: string }> {
  for (let lan = 0; lan < 3; lan++) {
    try {
      const r = await goi<KetDau & { loi?: string }>('/api/thach/ket', { ma, dau, nuoc });
      if (r.ok) return r.data;
      if (r.status < 500) return { loi: r.data.loi ?? 'loi' };
    } catch { /* thử lại */ }
    await new Promise((ok) => setTimeout(ok, 1200 * (lan + 1)));
  }
  return { loi: 'mang' };
}

/* ---------- THÁCH BẰNG LINK (mockup duyệt https://claude.ai/artifact/7MvcYN1vie1QrWoMfbcWJn) ---------- */

/** Link mở thẳng trang thách: `?t=MÃ` (App.vue đọc lúc mở). */
export const urlThach = (ma: string): string => `${SITE_URL}/?t=${ma}`;
export const laMaThach = (x: string | null): x is string => !!x && /^[A-Z0-9]{8}$/.test(x);

export interface TrangLink {
  ma: string; tu: NguoiCong; soThe: number; diem: number; ms: number; luot: number; han: number; het: boolean; day: boolean; vanId: number;
  cuaMinh: boolean; toi: TrangNguoi | null; bang: (NguoiCong & KetSo & { toi: boolean })[];
}
/** Người mở link chưa có danh tính nào (máy mới) → tạo mã khách ngay để nhận + gửi kết quả được. */
function damBaoDanhTinh(): void {
  const dt = danhTinhSanh();
  if (!dt.token && !dt.khach) store.khach(true);
}
export async function xemLink(ma: string): Promise<TrangLink | { loi: string }> {
  damBaoDanhTinh();
  try { const r = await goi<TrangLink & { loi?: string }>('/api/thach/link', { ma }); return r.ok ? r.data : { loi: r.data.loi ?? 'mang' }; } catch { return { loi: 'mang' }; }
}

/** Trả lại lời thách vừa nhận (máy không trừ được cược): máy chủ đưa về 'cho' trong 2 phút sau lúc nhận (12.12.2026, rà soát). */
export async function traThach(ma: string): Promise<boolean> {
  try { const r = await goi<{ ok?: boolean }>('/api/thach/tra', { ma }); return !!r.data.ok; } catch { return false; }
}
export async function boThach(ma: string): Promise<boolean> {
  try { const r = await goi<{ ok?: boolean }>('/api/thach/bo', { ma }); return !!r.data.ok; } catch { return false; }
}

/**
 * XU MỘT VÁN THÁCH ĐÃ XONG, theo phía mình (11.12.2026, cược). `xu` > 0 nhận, < 0 mất, 0 không đổi; `hoan` = tiền trả lại.
 * Luật cũ (`cuoc` 0): người nhận thắng +THUONG, thua/hoà 0; người thách thua/hoà −PHI, bỏ/hết hạn hoàn PHI.
 */
/** Chữ xu ngắn: "+3.200" / "−2.000" / "hoàn 2.000" / "". */
export function chuXu(x: { xu: number; hoan: boolean }, num: (n: number) => string, hoan: (n: string) => string): string {
  return x.hoan ? hoan(num(x.xu)) : x.xu > 0 ? `+${num(x.xu)}` : x.xu < 0 ? `−${num(-x.xu)}` : '';
}
export function xuVanDen(d: ThachDen): { xu: number; hoan: boolean } {
  const c = d.cuoc ?? 0, k = d.toi?.ket;
  if (d.trang !== 'xong' || c < 0) return { xu: 0, hoan: false };   // c < 0 = không cược
  if (k === 1) return { xu: xuThang(c), hoan: false };
  if (k === 0) return { xu: c, hoan: c > 0 };
  return { xu: -c, hoan: false };
}
export function xuVanDi(g: ThachDi, ket: number | null, trang: TrangNguoi): { xu: number; hoan: boolean } {
  const c = g.cuoc ?? 0;
  if (g.link || c < 0) return { xu: 0, hoan: false };   // link / không cược: không thưởng, không phí
  if (trang === 'het' || trang === 'bo') return { xu: phiMoiNguoi(c), hoan: true };
  if (ket === 1) return { xu: xuThang(c), hoan: false };
  if (ket === 0 && c > 0) return { xu: c, hoan: true };
  return { xu: -phiMoiNguoi(c), hoan: false };
}
