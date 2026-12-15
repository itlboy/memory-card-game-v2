import { huyHieuDangDeo } from './premium';
import { anCo } from './co-quoc-gia';
import { ref, shallowRef, watch } from 'vue';
import { store } from './storage';
import { daCo, dsHien, moKhoa } from './achievements';
/** Số danh hiệu đã có — đúng con số ô danh hiệu trên thanh trên (chỉ danh hiệu đang hiện). Bảng xếp hạng, 15.12.2026. */
const soDh = (): number => { const co = new Set(daCo.value); return dsHien.value.filter((a) => co.has(a.id)).length; };
import { laApp, nenApp, SERVER_URL } from './native';
import { laNhung } from './nen-fb';
import { datMaNguoi, moChucNang, suKien } from './phan-tich';
import { heSoXu } from './gio-vang-gio';

/**
 * TÀI KHOẢN phía client — đăng nhập Google hoặc Apple, hồ sơ, gửi kết quả ván.
 *
 * Nút nào hiện tuỳ NỀN: Google Identity Services là thư viện WEB, Google chặn nó
 * trong WebView của app gói (Capacitor) — nên trong app KHÔNG vẽ nút Google (bấm
 * là lỗi, đúng thứ App Review loại theo luật 2.1). Apple: app iOS dùng hộp thoại
 * native (plugin `@capgo/capacitor-social-login`), web dùng Apple JS — chỉ khi
 * server khai Services ID. Android chưa có Apple (phải qua trang chuyển hướng).
 *
 * Nguyên tắc: KHÔNG ĐĂNG NHẬP VẪN CHƠI Y NHƯ CŨ. Mọi thành tích vẫn ghi vào
 * localStorage như trước; tài khoản chỉ là lớp PHỦ THÊM: có đăng nhập thì mỗi
 * ván xong gửi thêm một bản lên server, và lúc đăng nhập thì đẩy bản lưu cục
 * bộ lên (server hợp theo MAX nên gọi lại không nhân đôi gì).
 *
 * Server Cloudflare dự phòng KHÔNG có tài khoản: `khoiDong()` dò
 * `/api/auth/config`, không có là `san = false` và nút đăng nhập không hiện.
 *
 * Phiên nằm ở localStorage (`mm.auth`) — cùng lý do với phiên online: phải
 * sống qua việc đóng tab. Server tự đặt hạn 30 ngày trong token.
 */

export interface HoSo {
  id: number;
  name: string;
  avatar: string | null;
  totalScore: number;
  /** Tổng xu tài khoản đã tiêu (server mới, 01.12.2026) — thiếu = server cũ. */
  xuDaTieu?: number;
  matches: number;
  wins: number;
  losses: number;
  draws: number;
  best: Record<string, { score: number; moves: number; seconds: number }>;
  achievements: string[];
}

export interface DongBxh {
  /** Tên TẮT (server cắt) — bảng công khai không mang tên thật, ảnh, id. Khách: tên tự đặt. */
  name: string; avatar: string | null; toi?: boolean; totalScore: number; wins: number; matches: number;
  /** Mặt thú: avatar hồ sơ người chơi tự chọn, chưa chọn thì server bốc ổn định theo id / mã khách. Server cũ không gửi. */
  mat?: string;
  /** Màu hồ sơ (25.11.2026) — vòng quanh mặt. Chưa chọn / server cũ: không có. */
  mau?: string;
  /** Huy hiệu Premium đang đeo (27.11.2026) — vẽ bằng DauPremium. Không đeo / server cũ: không có. */
  hh?: string;
  /** Nước (09.12.2026) — cờ sau tên. Ẩn cờ / server cũ: không có. */
  qg?: string;
  /** Tổng sao chiến dịch (15.12.2026) — dòng nhỏ dưới tên. 0 / server cũ: không có. */
  sao?: number;
  /** Số danh hiệu (15.12.2026) — cạnh số sao dưới tên. 0 / server cũ: không có. */
  dh?: number;
  /** Khách chưa đặt tên: số để hiện "Khách 4821". */
  khach?: number;
  /** Mã mờ danh tính (thách đấu, 10.12.2026) — bấm dòng mở thẻ người chơi + thách đúng người. Server cũ: không có. */
  tk?: string;
  /** Đang mở app (sảnh): `sid` khi rảnh — thách được; `ban` = đang ở phòng/ván online. Server cũ không gửi. */
  ol?: { sid?: string; ban: boolean; km?: true };
}

/** Nút "Phá" ở dòng kỷ lục (TaiKhoanDialog → App.vue): chế độ + màn/khoá cấp + số thẻ. */
export interface PhaKyLuc { mode: 'campaign' | 'classic'; cap: number; cells: number }

/** Hạng của người đang xem (cả khi ngoài top 20) + người ngay trên / ngay dưới. */
export interface HangToi extends DongBxh {
  /** null = bảng tuần, chưa có điểm tuần đó (vẫn hiện dòng mình, hạng "–"). */
  hang: number | null; tong: number;
  tren: (DongBxh & { hang: number }) | null;
  duoi: (DongBxh & { hang: number }) | null;
}

export type LoaiBxh = 'tuan' | 'tat';
/** Tuần đang xem (bảng tuần): `batDau` = thứ Hai 'YYYY-MM-DD' (UTC), `het` = mốc chốt (ms). */
export interface TuanBxh { batDau: string; het: number; nay: boolean; coTruoc: boolean }
export interface BangXh {
  top: DongBxh[]; toi?: HangToi;
  /** 3 người chót (dưới top đang hiện) kèm hạng — nhìn là biết bảng có bao nhiêu người. Server cũ không gửi. */
  cuoi?: (DongBxh & { hang: number })[];
  tuan?: TuanBxh;
}

export interface VanBao {
  ketQua: 'thang' | 'thua' | 'hoa';
  score: number;
  boardKey?: string;
  moves?: number;
  seconds?: number;
  achievements?: string[];
}

export const AUTH_KEY = 'mm.auth';

const SERVER = SERVER_URL;

/** Server này có tài khoản không (dò lúc mở app). */
export const san = ref(false);
export const googleClientId = ref('');
/** Nền này vẽ được nút nào — server bật VÀ nền chạy được. */
export const coGoogle = ref(false);
export const coApple = ref(false);
/**
 * Đăng nhập Google NATIVE trong app (09.11.2026). Chỉ bản app ≥ 1.5.0 mới mang SDK Google
 * (capacitor.config `providers.google`); bản cũ nhận gói web này qua cập nhật nóng nhưng
 * gọi plugin Google là lỗi — nên dò số phiên bản native trước khi vẽ nút.
 */
export const coGoogleApp = ref(false);
const BAN_CO_GOOGLE = '1.5.0';
/** Client OAuth iOS (công khai) — khớp URL scheme trong ios/App/App/Info.plist. */
const GOOGLE_IOS_CLIENT_ID = '43109043290-lfla0jfjm3kllm8t67uk2u60aqou08l5.apps.googleusercontent.com';
/** So "1.5.0" với "1.4.5.362": từng số, thiếu coi là 0. */
function banToiThieu(ban: string, can: string): boolean {
  const a = ban.split('.').map(Number), b = can.split('.').map(Number);
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const d = (a[i] || 0) - (b[i] || 0);
    if (d) return d > 0;
  }
  return true;
}
let appleWebId = '';
/** Hồ sơ đang đăng nhập; null = ẩn danh. */
export const me = shallowRef<HoSo | null>(null);
export const dangTai = ref(false);

/*
 * NHỚ HỒ SƠ TRÊN MÁY (09.11.2026, chủ dự án: "vào menu mất một lúc mới hiện đã đăng nhập —
 * trải nghiệm kém"). Trước đây mở app là `me` = null cho tới khi xong HAI lượt hỏi server nối
 * tiếp (`/api/auth/config` rồi `/api/me`), nên menu hiện "Đăng nhập" như người lạ vài giây.
 * Nay: có token + có bản hồ sơ đã lưu thì hiện NGAY từ khung đầu; server trả về thì ghi đè.
 * Token hết hạn (401) thì `goi()` xoá cả hai như cũ.
 */
const ME_KEY = 'mm.authMe';
function docMeLuu(): HoSo | null {
  try {
    if (!localStorage.getItem(AUTH_KEY)) return null;
    const v = JSON.parse(localStorage.getItem(ME_KEY) ?? 'null') as HoSo | null;
    return v && typeof v === 'object' ? v : null;
  } catch { return null; }
}
{
  const luu = docMeLuu();
  if (luu) { me.value = luu; san.value = true; }
}
watch(me, (m) => {
  try { m ? localStorage.setItem(ME_KEY, JSON.stringify(m)) : localStorage.removeItem(ME_KEY); } catch { /* riêng tư */ }
});

function docToken(): string | null {
  try { return localStorage.getItem(AUTH_KEY); } catch { return null; }
}
function ghiToken(t: string | null): void {
  try { t ? localStorage.setItem(AUTH_KEY, t) : localStorage.removeItem(AUTH_KEY); } catch { /* bỏ qua */ }
}

/*
 * THẺ MÁY (26.11.2026, chủ dự án: "logout ra khỏi google thì không thấy mình trên bảng xếp hạng… điểm chơi thêm
 * vẫn được cộng vào tài khoản"). Server cấp lúc đăng nhập / đồng bộ; ĐĂNG XUẤT KHÔNG XOÁ nó. Còn thẻ thì máy
 * đã đăng xuất vẫn (1) được bảng xếp hạng tô đúng dòng tài khoản và (2) cộng điểm ván mới vào tài khoản.
 * Thẻ chỉ dùng được cho hai việc đó (server chặn mọi đường khác). Bỏ thẻ khi: xoá tài khoản, server từ chối (401).
 */
const KHOA_THE_MAY = 'mm.auth.may';
function docTheMay(): string | null {
  try { return localStorage.getItem(KHOA_THE_MAY); } catch { return null; }
}
/** Máy đã đăng xuất nhưng còn gắn với một tài khoản (bảng xếp hạng coi là chủ dòng tài khoản đó, không phải khách). */
export const conTheMay = ref(!!docTheMay());
function ghiTheMay(t: string | null | undefined): void {
  if (t === undefined) return;
  try { t ? localStorage.setItem(KHOA_THE_MAY, t) : localStorage.removeItem(KHOA_THE_MAY); } catch { /* bỏ qua */ }
  conTheMay.value = !!t;
}

/**
 * Danh tính để SẢNH (lib/sanh.ts) biết dòng nào trên bảng xếp hạng là mình đang online: phiên đăng nhập, không thì
 * mã khách (chỉ khi đang hiện trên bảng). Server tự xác minh — gửi trong tin nhắn WebSocket, không lên URL.
 */
export function danhTinhSanh(): { token?: string; khach?: string } {
  const token = me.value ? docToken() : docTheMay();   // đã đăng xuất: thẻ máy → vẫn là dòng tài khoản đang online
  if (token) return { token };
  const k = store.khach(false);
  return k && !k.an && !k.daGop ? { khach: k.id } : {};
}

async function goi<T>(path: string, init: RequestInit = {}): Promise<T> {
  const phien = docToken();
  const token = phien ?? docTheMay();   // không có phiên thì gửi thẻ máy — server chỉ nhận nó ở bảng xếp hạng + ghi ván
  const res = await fetch(`${SERVER}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init.headers ?? {})
    }
  });
  if (res.status === 401) {
    // Phiên hết hạn hoặc tài khoản không còn: về ẩn danh, không báo lỗi ồn ào
    // Chỉ có thẻ máy mà đường ghi ván từ chối → thẻ hỏng / tài khoản đã xoá: bỏ thẻ (đường khác 401 thì thẻ không liên quan)
    if (!phien && path === '/api/me/van') ghiTheMay(null);
    ghiToken(null);
    me.value = null;
    throw new Error('401');
  }
  if (!res.ok) throw new Error(String(res.status));
  return res.json() as Promise<T>;
}

/**
 * Lúc mở app: dò server có tài khoản không; có token thì nạp hồ sơ.
 * Mọi lỗi mạng ở đây đều nuốt — tài khoản là lớp phủ, không được chặn trang chủ.
 */
export async function khoiDong(): Promise<void> {
  // Hỏi hồ sơ SONG SONG với cấu hình — không chờ nhau (trước đây nối tiếp = gấp đôi thời gian)
  const meP = docToken() ? goi<{ me: HoSo }>('/api/me').then((r) => r.me).catch(() => null) : null;
  try {
    const res = await fetch(`${SERVER}/api/auth/config`);
    if (!res.ok) { san.value = false; return; }
    const cfg = await res.json() as { googleClientId?: string; apple?: { app?: boolean; webClientId?: string } };
    googleClientId.value = cfg.googleClientId ?? '';
    appleWebId = cfg.apple?.webClientId ?? '';
    // Bản Facebook: thư viện đăng nhập Google/Apple bị CSP của Meta chặn và Meta cấm đăng nhập bên ngoài
    coGoogle.value = !!cfg.googleClientId && !laApp && !laNhung;
    coApple.value = nenApp === 'ios' ? !!cfg.apple?.app : nenApp === 'web' && !laNhung && !!appleWebId;
    if (laApp && cfg.googleClientId) {
      try {
        const { App } = await import('@capacitor/app');
        coGoogleApp.value = banToiThieu((await App.getInfo()).version, BAN_CO_GOOGLE);
      } catch { coGoogleApp.value = false; }
    }
    san.value = coGoogle.value || coGoogleApp.value || coApple.value;
    if (!san.value) return;
  } catch { san.value = false; return; }
  if (docToken()) {
    const moi = await meP;   // 401 thì goi() đã xoá token + hồ sơ
    if (moi) me.value = moi;
    await guiXuCho();   // lần tiêu còn chờ (mất mạng lần trước) đi TRƯỚC đồng bộ
    await guiThuongCho();
    /*
     * ĐỒNG BỘ NGAY LÚC MỞ APP, không chỉ lúc đăng nhập. Một tài khoản hai máy:
     * máy B chơi, máy A mở lên phải thấy điểm mới. Bản đầu chỉ nạp hồ sơ để
     * hiện avatar, nên điểm/kỷ lục/danh hiệu ở máy A đứng yên (người chơi báo).
     */
    await dongBo();
  }
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') void lamMoi();
    });
  }
}

/** Kéo hồ sơ mới nhất về (khi quay lại tab/app) — máy kia có thể vừa chơi. */
export async function lamMoi(): Promise<void> {
  if (!me.value) return;
  try {
    await guiXuCho();
    await guiThuongCho();
    const r = await goi<{ me: HoSo }>('/api/me');
    me.value = r.me;
    keoVeMay(r.me);
  } catch { /* 401 đã xử lý, lỗi mạng thì lần sau */ }
}

/**
 * Hoàn tất đăng nhập với ID token Google rồi ĐỒNG BỘ bản lưu cục bộ lên.
 * Trả về hồ sơ sau khi hợp nhất.
 */
export async function dangNhap(credential: string): Promise<HoSo> {
  return baoDangNhap('google', () => hoanTat('/api/auth/google', { credential }, 'google'));
}

/**
 * PHÂN TÍCH ĐĂNG NHẬP (17.11.2026): `dang_nhap { cach, ket_qua: ok|huy|loi, moi }` — trang admin đọc GA,
 * không đọc MySQL, nên số tài khoản mới phải đi đường này. `moi` = hồ sơ server trả về còn TRẮNG (chưa
 * ván, chưa điểm, chưa danh hiệu) trước khi đồng bộ bản máy — tài khoản vừa tạo, hoặc tạo rồi chưa từng
 * chơi khi đăng nhập. `loi` chỉ giữ mã ngắn, KHÔNG gửi email/tên.
 */
async function baoDangNhap(cach: 'google' | 'apple', lam: () => Promise<HoSo>): Promise<HoSo> {
  try {
    return await lam();
  } catch (e) {
    const m = String((e as Error)?.message ?? e);
    suKien('dang_nhap', { cach, ket_qua: m === 'huy' ? 'huy' : 'loi', loi: m === 'huy' ? undefined : m.replace(/[^\w.-]+/g, ' ').trim().slice(0, 40) });
    throw e;
  }
}

async function hoanTat(path: string, than: Record<string, unknown>, cach: 'google' | 'apple'): Promise<HoSo> {
  dangTai.value = true;
  try {
    const r = await goi<{ token: string; may?: string; me: HoSo }>(path, {
      method: 'POST', body: JSON.stringify(than)
    });
    ghiToken(r.token);
    ghiTheMay(r.may ?? null);   // tài khoản khác đăng nhập → thẻ của tài khoản cũ không ở lại
    suKien('dang_nhap', { cach, ket_qua: 'ok', moi: !r.me.matches && !r.me.totalScore && !r.me.achievements?.length });
    me.value = r.me;
    await dongBo();
    void guiHoSo();   // hồ sơ của máy này đi theo tài khoản lên bảng xếp hạng
    return me.value ?? r.me;
  } finally { dangTai.value = false; }
}

/** Đẩy bản lưu cục bộ lên tài khoản, rồi kéo phần tài khoản có mà máy này chưa có về. */
export async function dongBo(): Promise<void> {
  if (!me.value) return;
  try {
    const r = await goi<{ me: HoSo; may?: string }>('/api/me/dongbo', {
      method: 'POST',
      body: JSON.stringify({
        totalScore: store.totalScore(), best: store.allBest(), achievements: store.achievements(),
        // số tiêu của tài khoản mà xu máy này đã phản ánh — server trừ phần máy khác tiêu sau đó, không HOÀN xu (ungVienDongBo)
        xuDaThay: store.xuThay(me.value.id) ?? 0, manCd: store.manCdDaQua(), saoCd: store.saoCd(), dhCd: soDh(),
        khach: store.khach(false)?.id   // từng lên bảng dạng khách → server gộp và bỏ dòng khách
      })
    });
    if (store.khach(false)) store.ganKhach({ daGop: true });
    ghiTheMay(r.may);   // server cũ không gửi → giữ nguyên thẻ đang có
    me.value = r.me;
    keoVeMay(r.me);
  } catch { /* lần sau đăng nhập lại sẽ đồng bộ tiếp */ }
}

/**
 * Máy mới thì tài khoản cao hơn bản cục bộ: nâng bản cục bộ lên cho khớp.
 * Chỉ nâng LÊN, không hạ xuống — theme mở theo điểm, hạ là khoá lại thứ
 * người chơi đã có.
 */
function keoVeMay(h: HoSo): void {
  chuyenSoCu(h.id);
  const cho = store.xuCho().filter((x) => x.uid === h.id);
  /* TIÊU Ở MÁY KHÁC (01.12.2026): server tiêu nhiều hơn mốc máy này đã thấy → hạ xu máy này đúng phần chênh. Chỉ khi hàng chờ
     trống: còn lần tiêu chưa được nhận thì không phân biệt được phần nào của máy này → để lần sau. Lần đầu thấy → chỉ ghi mốc. */
  if (typeof h.xuDaTieu === 'number') {
    const thay = store.xuThay(h.id);
    if (thay === null) store.ghiXuThay(h.id, h.xuDaTieu);
    else if (!cho.length && h.xuDaTieu > thay) { store.giamXu(h.xuDaTieu - thay); store.ghiXuThay(h.id, h.xuDaTieu); }
  }
  // xu đã tiêu trên máy mà server CHƯA nhận (hàng chờ) — trừ ra, không thì đồng bộ hoàn lại xu vừa tiêu
  const thieu = h.totalScore - cho.reduce((a, x) => a + x.xu, 0) - store.totalScore();
  if (thieu > 0) store.addScore(thieu, false);   // đồng bộ từ server — đã tính giờ vàng lúc ghi ván, không nhân lại
  // Lặng lẽ: đồng bộ không phải là vừa đạt được gì
  moKhoa(h.achievements, { im: true });
  store.mergeBest(h.best);
}

/* ---------- TIÊU XU (01.12.2026, bỏ chờ Thử thách) — chủ dự án: tiêu là TỤT cả trên bảng xếp hạng tổng ----------
 * Trừ trên máy ngay; đang đăng nhập thì thêm vào hàng chờ `xuCho` (mã riêng) và gửi `/api/me/tieu`. Server ghi sổ `xu_tieu`
 * (UNIQUE mã → gửi lặp không trừ hai lần), trừ total_score (không âm), KHÔNG đụng bảng tuần. Mất mạng / server cũ (404) thì
 * giữ hàng chờ, gửi lại lúc mở app / quay lại app / lần tiêu sau. Khách chưa đăng nhập (05.12.2026): `guiKhach` gửi kèm
 * `daTieu` (tổng đã tiêu trên máy) → server hạ số trên bảng tổng; trước đó bảng của khách không bao giờ tụt. */
const maTieu = (): string => `t${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
/** Tiêu `xu` ở `noi`. Thiếu xu → false, không đổi gì. */
export function tieuXu(xu: number, noi: 'bo_cho' | 'thach'): boolean {
  if (!store.tieuXu(xu)) return false;
  const uid = me.value?.id;
  if (uid) {
    store.ghiXuCho([...store.xuCho(), { ma: maTieu(), xu: Math.round(xu), noi, uid }]);
    void guiXuCho();
  } else void guiKhach();   // khách: báo số dư + số đã tiêu → bảng tổng tụt ngay (05.12.2026)
  return true;
}
/*
 * THƯỞNG THỬ THÁCH (02.12.2026): bảng TUẦN chỉ cộng phần cố định (`tuan`), bảng TỔNG cộng đủ (`xu`). App đã cộng `xu` trên máy.
 *  - Tài khoản: hàng chờ `mm.thuongCho` → POST /api/me/thuong (mã chống cộng hai lần), giữ lại khi lỗi mạng / server cũ.
 *  - Khách: server tính tuần = phần CHÊNH tổng → máy cộng dồn phần ngoài tuần (`mm.xuNgoaiTuan`) và gửi kèm `/api/khach`.
 */
interface ThuongCho { ma: string; xu: number; tuan: number; uid: number }
const KHOA_THUONG = 'mm.thuongCho', KHOA_NGOAI_TUAN = 'mm.xuNgoaiTuan';
const docThuongCho = (): ThuongCho[] => { try { const v = JSON.parse(localStorage.getItem(KHOA_THUONG) ?? '[]'); return Array.isArray(v) ? v : []; } catch { return []; } };
const ghiThuongCho = (d: ThuongCho[]): void => { try { localStorage.setItem(KHOA_THUONG, JSON.stringify(d.slice(-20))); } catch { /* bỏ qua */ } };
const docNgoaiTuan = (): number => { try { return Math.max(0, Number(localStorage.getItem(KHOA_NGOAI_TUAN)) || 0); } catch { return 0; } };
const ghiNgoaiTuan = (n: number): void => { try { localStorage.setItem(KHOA_NGOAI_TUAN, String(Math.max(0, Math.round(n)))); } catch { /* bỏ qua */ } };
export function ghiThuong(xu: number, tuan: number): void {
  const uid = me.value?.id;
  if (uid) { ghiThuongCho([...docThuongCho(), { ma: maTieu(), xu: Math.round(xu), tuan: Math.round(tuan), uid }]); void guiThuongCho(); }
  else { ghiNgoaiTuan(docNgoaiTuan() + Math.max(0, xu - tuan)); void guiKhach(); }
}
let dangGuiThuong: Promise<void> | null = null;
export function guiThuongCho(): Promise<void> {
  if (!dangGuiThuong) dangGuiThuong = (async () => {
    const uid = me.value?.id;
    if (!uid) return;
    for (let x = docThuongCho().find((c) => c.uid === uid); x; x = docThuongCho().find((c) => c.uid === uid)) {
      let r: { me: HoSo };
      try { r = await goi<{ me: HoSo }>('/api/me/thuong', { method: 'POST', body: JSON.stringify({ ma: x.ma, xu: x.xu, tuan: x.tuan }) }); }
      catch (e) { if ((e as Error).message === '400') ghiThuongCho(docThuongCho().filter((c) => c.ma !== x.ma)); return; }
      ghiThuongCho(docThuongCho().filter((c) => c.ma !== x.ma));
      me.value = r.me;
      keoVeMay(r.me);
    }
  })().finally(() => { dangGuiThuong = null; });
  return dangGuiThuong;
}
let dangGuiXu: Promise<void> | null = null;
/** Gửi hàng chờ tiêu xu của tài khoản đang đăng nhập — tuần tự, dừng ở lỗi mạng đầu tiên. Gọi chồng thì chờ chung một lượt. */
export function guiXuCho(): Promise<void> {
  if (!dangGuiXu) dangGuiXu = guiXuChoTho().finally(() => { dangGuiXu = null; });
  return dangGuiXu;
}
async function guiXuChoTho(): Promise<void> {
  const uid = me.value?.id;
  if (!uid) return;
  {
    for (let x = store.xuCho().find((c) => c.uid === uid); x; x = store.xuCho().find((c) => c.uid === uid)) {
      let r: { daTru: number; me: HoSo };
      try {
        r = await goi<{ daTru: number; me: HoSo }>('/api/me/tieu', { method: 'POST', body: JSON.stringify({ ma: x.ma, xu: x.xu, noi: x.noi }) });
      } catch (e) {
        // 400 = server từ chối hẳn (không bao giờ nhận) → bỏ; còn lại (mạng, 404 server cũ, 5xx) → giữ, gửi lại sau
        if ((e as Error).message === '400') store.ghiXuCho(store.xuCho().filter((c) => c.ma !== x.ma));
        return;
      }
      store.ghiXuCho(store.xuCho().filter((c) => c.ma !== x.ma));
      const thay = store.xuThay(uid);
      store.ghiXuThay(uid, thay === null ? (r.me.xuDaTieu ?? r.daTru) : thay + r.daTru);
      me.value = r.me;
      keoVeMay(r.me);
    }
  }
}
/** Sổ tiêu cũ chỉ trên máy (1.11.26–27, chỉ debug) → một lần tiêu gửi server, MỘT lần. */
function chuyenSoCu(uid: number): void {
  if (store.xuCuDaChuyen()) return;
  store.ghiXuCuDaChuyen();
  const cu = store.xuDaTieu();
  if (cu > 0) store.ghiXuCho([...store.xuCho(), { ma: `socu-${uid}-${cu}`, xu: Math.min(cu, 500_000), noi: 'bo_cho', uid }]);
}

export function dangXuat(): void {
  ghiToken(null);
  me.value = null;
}

/**
 * Đăng nhập bằng Apple. Plugin nạp TRỄ (lần bấm đầu) — gói của nó kéo theo mã
 * cho cả chục nhà cung cấp, không có lý do bắt mọi người tải lúc mở trang.
 * Người chơi tự đóng hộp thoại thì ném `huy` để màn tài khoản im lặng.
 */
export async function dangNhapApple(): Promise<HoSo> {
  return baoDangNhap('apple', dangNhapAppleTho);
}
async function dangNhapAppleTho(): Promise<HoSo> {
  const { SocialLogin } = await import('@capgo/capacitor-social-login');
  await SocialLogin.initialize({
    apple: nenApp === 'web'
      ? { clientId: appleWebId, redirectUrl: location.origin, useProperTokenExchange: true }
      : { useProperTokenExchange: true }
  });
  let kq;
  try {
    kq = await SocialLogin.login({ provider: 'apple', options: { scopes: ['email', 'name'] } });
  } catch (e) {
    const m = String((e as Error)?.message ?? e);
    throw new Error(/cancel|1001|closed|popup_closed/i.test(m) ? 'huy' : m);
  }
  const r = kq.result as { idToken?: string | null; authorizationCode?: string; profile?: { givenName?: string | null; familyName?: string | null } };
  if (!r.idToken) throw new Error('401');
  // Apple chỉ đưa tên ở LẦN ĐẦU, và không nằm trong token
  const name = [r.profile?.givenName, r.profile?.familyName].filter(Boolean).join(' ');
  return hoanTat('/api/auth/apple', { idToken: r.idToken, code: r.authorizationCode, name: name || undefined }, 'apple');
}

/**
 * Đăng nhập Google trong APP (native, ≥ 1.5.0). Android: hộp chọn tài khoản của máy (Credential
 * Manager) với client WEB; iOS: GoogleSignIn với client iOS. Server nhận cả hai `aud`
 * (node-server/taikhoan.ts). Người chơi tự đóng hộp chọn thì ném `huy`.
 */
export async function dangNhapGoogleApp(): Promise<HoSo> {
  return baoDangNhap('google', dangNhapGoogleAppTho);
}
async function dangNhapGoogleAppTho(): Promise<HoSo> {
  const { SocialLogin } = await import('@capgo/capacitor-social-login');
  await SocialLogin.initialize({
    google: {
      webClientId: googleClientId.value,
      iOSClientId: GOOGLE_IOS_CLIENT_ID,
      iOSServerClientId: googleClientId.value,
      mode: 'online'
    }
  });
  let kq;
  try {
    kq = await SocialLogin.login({ provider: 'google', options: { scopes: ['email', 'profile'] } });
  } catch (e) {
    const m = String((e as Error)?.message ?? e);
    throw new Error(/cancel|canceled|cancelled|-5|12501|closed/i.test(m) ? 'huy' : m);
  }
  const r = kq.result as { idToken?: string | null };
  if (!r.idToken) throw new Error('401');
  return hoanTat('/api/auth/google', { credential: r.idToken }, 'google');
}

/**
 * XOÁ TÀI KHOẢN trên server (App Store và Google Play bắt buộc). Bản lưu trên
 * máy này giữ nguyên — nó có từ trước khi đăng nhập và là của máy.
 */
export async function xoaTaiKhoan(): Promise<void> {
  await goi<{ ok: boolean }>('/api/me', { method: 'DELETE' });
  ghiTheMay(null);
  dangXuat();
}

/**
 * Báo một ván vừa xong. Gọi ĐÚNG MỘT LẦN mỗi ván (từ watcher kết ván) — tổng
 * điểm và số ván cộng dồn ở server. Không đăng nhập thì không làm gì.
 */
export async function ghiVan(van: VanBao): Promise<void> {
  // Đã đăng xuất nhưng còn thẻ máy: ván vẫn cộng vào tài khoản (không dựng lại `me` — giao diện vẫn là đã đăng xuất)
  if (!me.value && !conTheMay.value) { void guiKhach(); return; }
  const daRa = !me.value;
  try {
    // Giờ vàng: điểm ván ×2 ở server cùng như tổng trên máy (store.addScore) — giữ hai tổng khớp nhau
    const r = await goi<{ me: HoSo }>('/api/me/van', { method: 'POST', body: JSON.stringify({ ...van, score: van.score * heSoXu(), manCd: store.manCdDaQua(), saoCd: store.saoCd(), dhCd: soDh() }) });
    if (daRa) { if (!me.value) moChucNang('van_the_may'); return; }
    me.value = r.me;
    keoVeMay(r.me);   // máy kia vừa chơi thì tổng ở server cao hơn máy này
  } catch { /* mất một ván trong sổ còn hơn làm phiền người chơi */ }
}

/**
 * BẢNG XẾP HẠNG CÓ KHÁCH (19.11.2026, mockup duyệt https://claude.ai/artifact/CYPTEG9edvmDEgEGFuEnzy):
 * chưa đăng nhập vẫn lên bảng chung bằng tên trong game + mặt thú. Máy gửi TỔNG điểm (không phải
 * từng ván) nên gửi lại bao nhiêu lần cũng không nhân đôi. Chưa chơi ván nào thì chưa gửi.
 */
export async function guiKhach(): Promise<void> {
  /*
   * Còn THẺ MÁY (đã đăng xuất nhưng máy vẫn gắn tài khoản): KHÔNG lên bảng dạng khách. Bản 1.10.20 quên chỗ này → máy
   * đăng nhập từ đầu (chưa từng có mã khách) đăng xuất ra là TẠO dòng khách mới mang cả tổng điểm kéo về từ tài khoản —
   * đúng thứ "dòng trùng" thẻ máy sinh ra để tránh (26.11.2026, dòng lạ "Kiên béo 2" 769.595 điểm / 19 ván).
   */
  if (me.value || conTheMay.value || !san.value) return;
  const k = store.khach(false) ?? (store.totalScore() > 0 ? store.khach() : null);
  if (!k || k.daGop) return;
  const d = store.boDem();
  // Đang ẨN vẫn gửi (20.11.2026): server giữ điểm + điểm tuần, chỉ không hiện — bấm "Hiện lại" là về bảng đủ điểm
  const hs = store.hoSo();
  // `daTieu` (05.12.2026): tổng xu đã tiêu trên máy — server trừ khỏi bảng tổng (tiêu là tụt hạng, như tài khoản)
  const body = JSON.stringify({ id: k.id, name: store.playerNames()[0] ?? '', totalScore: store.totalScore(), daTieu: store.xuDaTieu(), wins: d.wins, matches: Math.max(d.van ?? 0, d.wins), an: !!k.an,
    // Hồ sơ người chơi (25.11.2026): avatar + màu tự chọn lên bảng xếp hạng
    ...(hs?.xong ? { mat: hs.mat, mau: hs.mau } : {}), hh: huyHieuDangDeo.value, anCo: anCo.value, manCd: store.manCdDaQua(), saoCd: store.saoCd(), dhCd: soDh(), ...(docNgoaiTuan() ? { ngoaiTuan: docNgoaiTuan() } : {}) });
  // Y hệt lần vừa gửi xong → bỏ: mở bảng xếp hạng ngay sau ván khỏi chờ thêm một vòng mạng
  if (body === khachDaGui) return;
  try {
    const ngoai = docNgoaiTuan();
    const r = await goi<{ ok: boolean; thieu?: boolean }>('/api/khach', { method: 'POST', body });
    khachDaGui = body;
    maKhachTrenBang.value = k.id;
    /* CHƠI NHANH (05.12.2026): server chặn mỗi 30 giây chỉ +1 ván thắng / ván → vừa cắt bớt thì `thieu`. Gửi lại sau
       31 giây cho đủ — không thì nội dung y hệt lần trước bị bỏ qua (`khachDaGui`) và bảng thiếu ván tới ván sau. */
    if (r.thieu) { khachDaGui = ''; if (!henGuiLai) henGuiLai = setTimeout(() => { henGuiLai = undefined; void guiKhach(); }, 31_000); }
    if (ngoai) ghiNgoaiTuan(docNgoaiTuan() - ngoai);   // phần đã báo server; phần mới cộng trong lúc gửi giữ lại   // sảnh đã nối TRƯỚC khi có mã (ván thắng đầu) → lib/sanh.ts khai lại danh tính
    void capNhatMaGa();   // khách vừa có dòng trên bảng → có mã để gắn GA
  } catch { /* lần sau gửi tiếp — tổng điểm nên không mất gì */ }
}
let khachDaGui = '';
let henGuiLai: ReturnType<typeof setTimeout> | undefined;
/**
 * Mã khách vừa có dòng trên bảng (29.11.2026): mã chỉ sinh sau ván có điểm đầu tiên, lúc đó sảnh thường đã nối và đã
 * khai danh tính rỗng → admin "chưa có mã", lọc "đang online" trên bảng thiếu người này (ca Edyte Pierre hạng 91).
 */
export const maKhachTrenBang = ref<string | null>(null);

/**
 * HỒ SƠ (25.11.2026): đẩy avatar + màu lên bảng xếp hạng — đăng nhập thì vào tài khoản, khách thì đi kèm lần gửi điểm.
 * Gọi sau khi lưu hồ sơ và sau khi đăng nhập. Lỗi mạng: nuốt, lần lưu/đăng nhập sau gửi lại.
 */
export async function guiHoSo(): Promise<void> {
  const hs = store.hoSo();
  if (!hs?.xong || !san.value) return;
  if (!me.value) { void guiKhach(); return; }
  try { await goi<{ ok: boolean }>('/api/me/ho-so', { method: 'POST', body: JSON.stringify({ mat: hs.mat, mau: hs.mau, ten: store.playerNames()[0] ?? '', hh: huyHieuDangDeo.value, anCo: anCo.value }) }); }
  catch { /* lần sau gửi lại */ }
}

/** Đổi / tháo huy hiệu, hết Premium (huy hiệu tự gỡ) → báo lại bảng xếp hạng (27.11.2026). */
watch(huyHieuDangDeo, () => { void guiHoSo(); });
/** Bật/tắt "Hiện cờ nước tôi" (09.12.2026) → báo bảng xếp hạng ngay (khách: đi kèm lần gửi điểm). */
watch(anCo, () => { void guiHoSo(); });

/**
 * MÃ NGƯỜI CHƠI CHO GA (27.11.2026) — ẩn danh, tra ra tên ở server (`/api/thongke/ten`). Đăng nhập: `u<id>`; đã đăng xuất mà
 * máy còn THẺ MÁY: id trong thẻ (`m<id>.<hạn>.<ký>`); khách đã lên bảng: `k` + 16 hex đầu của sha256("mm-khach:" + mã khách)
 * — đúng 16 ký tự đầu `guest_hash` server lưu. Chưa có gì thì không gắn.
 */
export async function capNhatMaGa(): Promise<void> {
  if (me.value) { datMaNguoi(`u${me.value.id}`); return; }
  const may = /^m(\d+)\./.exec(docTheMay() ?? '');
  if (may) { datMaNguoi(`u${may[1]}`); return; }
  const k = store.khach(false);
  if (!k?.id || typeof crypto === 'undefined' || !crypto.subtle) { datMaNguoi(null); return; }
  try {
    const h = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`mm-khach:${k.id}`)));
    datMaNguoi(`k${[...h.slice(0, 8)].map((b) => b.toString(16).padStart(2, '0')).join('')}`);
  } catch { /* máy không có crypto.subtle: không gắn mã */ }
}
watch([me, conTheMay], () => { void capNhatMaGa(); }, { immediate: true });

/** Đặt tên trên bảng — cũng là tên khi chơi online (cùng ô nhớ). */
/** Trong các tên này, tên nào CHƯA ai dùng trên bảng xếp hạng (lib/ten-ngau-nhien.ts — tránh trùng tên tự tạo). */
export async function tenTrong(ds: string[]): Promise<string[]> {
  const r = await goi<{ trong: string[] }>('/api/ten/trong', { method: 'POST', body: JSON.stringify({ ds }) });
  return Array.isArray(r.trong) ? r.trong : [];
}

export async function datTenKhach(ten: string): Promise<void> {
  const tt = ten.trim().slice(0, 16);
  const ds = store.playerNames();
  store.savePlayerNames([tt, ...ds.slice(1)]);
  await guiKhach();
}

/**
 * "Ẩn tôi" / "Hiện lại" (20.11.2026, chủ dự án: "ẩn thôi ko xóa, sau họ thích thì cho họ hiện lại"): chỉ bật/tắt cờ
 * ẨN trên server — điểm, lịch sử tuần còn nguyên. Gửi lại tổng điểm kèm `an` là đủ (server ≥ 20.11 đọc cờ này).
 */
/** Khách đang ẩn khỏi bảng — công tắc ở Cài đặt (TopBar) và bảng xếp hạng cùng đọc một chỗ. */
export const khachDangAn = ref(!!store.khach(false)?.an);
export async function anKhach(an: boolean): Promise<void> {
  const k = store.khach(false);
  if (!k) return;
  store.ganKhach({ an });
  khachDangAn.value = an;
  khachDaGui = '';
  await guiKhach();
}

/**
 * `loai`: 'tat' = Mọi lúc (mặc định — hạng trên viên xu), 'tuan' = bảng tuần; `tuan` = thứ Hai của tuần cũ muốn xem
 * (bỏ trống = tuần này). Chỉ bảng Mọi lúc và bảng TUẦN NÀY được lưu làm "bảng lần trước".
 */
export type DongHang = DongBxh & { hang: number };
const thanBxh = (loai: LoaiBxh, tuan?: string): Record<string, unknown> => {
  const k = me.value || conTheMay.value ? null : store.khach(false);
  return { khach: k && !k.an && !k.daGop ? k.id : undefined, ...(loai === 'tuan' ? { loai, tuan } : {}) };
};
/** 20 dòng kế tiếp từ hạng `tu + 1` (tải thêm khi cuộn). `het` = đã giáp 3 người chót. Server cũ không hiểu → coi như hết. */
export async function trangBxh(loai: LoaiBxh, tuan: string | undefined, tu: number, so = 100): Promise<{ ds: DongHang[]; het: boolean }> {
  const r = await goi<{ ds?: DongHang[]; het?: boolean }>('/api/bxh', { method: 'POST', body: JSON.stringify({ ...thanBxh(loai, tuan), tu, so }) });
  return Array.isArray(r.ds) ? { ds: r.ds, het: r.het !== false } : { ds: [], het: true };
}
/** TÌM trong bảng (11.12.2026): tên chứa `q`, ≤ 100 người, kèm hạng thật ở bảng đang xem (`hang: null` = chưa chơi tuần đó).
 *  Server cũ không biết `tim` → trả trang đầu (có `het`) → coi như lỗi, trả null. */
export async function timBxh(loai: LoaiBxh, tuan: string | undefined, q: string): Promise<(Omit<DongHang, 'hang'> & { hang: number | null })[] | null> {
  try {
    const r = await goi<{ ds?: (Omit<DongHang, 'hang'> & { hang: number | null })[]; het?: boolean }>('/api/bxh', { method: 'POST', body: JSON.stringify({ ...thanBxh(loai, tuan), tim: q }) });
    return Array.isArray(r.ds) && r.het === undefined ? r.ds : null;
  } catch { return null; }
}
/** Mọi người đang online (kể cả ngoài top 20) kèm hạng thật — bộ lọc "người đang online". Server cũ → rỗng. */
export async function bxhOnline(loai: LoaiBxh, tuan?: string): Promise<DongHang[]> {
  const r = await goi<{ ds?: DongHang[] }>('/api/bxh', { method: 'POST', body: JSON.stringify({ ...thanBxh(loai, tuan), online: true }) });
  return Array.isArray(r.ds) ? r.ds.filter((d) => typeof d.hang === 'number') : [];
}
export async function bangXepHang(loai: LoaiBxh = 'tat', tuan?: string): Promise<BangXh> {
  if (!me.value) await guiKhach();   // hạng tính trên điểm MỚI NHẤT của máy
  const k = me.value || conTheMay.value ? null : store.khach(false);
  const b = await goi<BangXh>('/api/bxh', {
    method: 'POST',
    body: JSON.stringify({ khach: k && !k.an && !k.daGop ? k.id : undefined, ...(loai === 'tuan' ? { loai, tuan } : {}) })
  });
  if (!tuan) try { localStorage.setItem(khoaBxh(loai), JSON.stringify({ ai: aiDangXem(), b })); } catch { /* đầy / riêng tư */ }
  return b;
}

/*
 * BẢNG LẦN TRƯỚC (19.11.2026, chủ dự án: "trải nghiệm loading của bảng xếp hạng chưa tốt"). Mở bảng phải
 * chờ HAI vòng mạng (gửi điểm khách rồi mới hỏi bảng) → khung trống + chữ "Đang tải…" rồi giật cao lên.
 * Nay mỗi lần hỏi xong (kể cả lần TopBar hỏi hạng lúc mở app / sau ván) lưu lại; mở bảng hiện NGAY bản đó
 * rồi lặng lẽ thay bằng số mới. Gắn với người đang xem (tài khoản / khách): đổi người thì không dùng.
 */
const khoaBxh = (loai: LoaiBxh): string => (loai === 'tuan' ? 'mm.bxhTuan' : 'mm.bxh');
const aiDangXem = (): string => (me.value ? `u${me.value.id}` : conTheMay.value ? 'may' : 'khach');
export function bxhLanTruoc(loai: LoaiBxh = 'tat'): BangXh | null {
  try {
    const v = JSON.parse(localStorage.getItem(khoaBxh(loai)) ?? 'null') as { ai: string; b: BangXh } | null;
    // Bảng tuần đã qua tuần (chốt rồi) thì không đem ra làm "tuần này"
    if (v?.b?.tuan && v.b.tuan.het <= Date.now()) return null;
    return v && v.ai === aiDangXem() && Array.isArray(v.b?.top) ? v.b : null;
  } catch { return null; }
}

/** HẠNG 21+ LẦN TRƯỚC (12.12.2026, chủ dự án: "đã load 100 mà đến người thứ 20 vẫn hiện loading"): lưu 100 dòng kế top của bảng
 *  "tuần này" / "mọi lúc" — mở bảng là hiện ngay cả phần dưới, số mới về thì thay lặng lẽ. Gắn người xem + tuần như bảng lần trước. */
const khoaThem = (loai: LoaiBxh): string => `${khoaBxh(loai)}Them`;
export function luuThemLanTruoc(loai: LoaiBxh, tuan: string | undefined, ds: DongHang[], het?: number): void {
  try { localStorage.setItem(khoaThem(loai), JSON.stringify({ ai: aiDangXem(), tuan: tuan ?? '', het, ds: ds.slice(0, 100) })); } catch { /* đầy */ }
}
export function themLanTruoc(loai: LoaiBxh, tuan: string | undefined): DongHang[] {
  try {
    const v = JSON.parse(localStorage.getItem(khoaThem(loai)) ?? 'null') as { ai: string; tuan: string; het?: number; ds: DongHang[] } | null;
    // 14.12.2026 (chủ dự án: "bảng xếp hạng lẫn cả tuần trước"): hạng 21+ của "tuần này" lưu từ tuần đã chốt thì bỏ — trước đây
    // không gắn mốc hết tuần nên sang tuần mới vẫn đem 100 dòng tuần cũ ra nối dưới top mới. Bản lưu cũ không có `het` cũng bỏ.
    if (loai === 'tuan' && !tuan && !(v?.het && v.het > Date.now())) return [];
    return v && v.ai === aiDangXem() && v.tuan === (tuan ?? '') && Array.isArray(v.ds) ? v.ds : [];
  } catch { return []; }
}

/* ---------- Google Identity Services ---------- */

interface GoogleId {
  initialize(cfg: { client_id: string; callback: (r: { credential: string }) => void; ux_mode?: string }): void;
  renderButton(el: HTMLElement, cfg: Record<string, unknown>): void;
}
declare global {
  interface Window { google?: { accounts: { id: GoogleId } } }
}

let napGis: Promise<GoogleId> | null = null;

/** Nạp script GIS một lần. Trả về `google.accounts.id`. */
export function layGoogle(): Promise<GoogleId> {
  if (napGis) return napGis;
  napGis = new Promise<GoogleId>((resolve, reject) => {
    if (window.google?.accounts?.id) { resolve(window.google.accounts.id); return; }
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client';
    s.async = true;
    s.onload = () => {
      const g = window.google?.accounts?.id;
      g ? resolve(g) : reject(new Error('GIS không nạp được'));
    };
    s.onerror = () => { napGis = null; reject(new Error('Không tải được Google')); };
    document.head.appendChild(s);
  });
  return napGis;
}

/** Vẽ nút "Đăng nhập với Google" vào một phần tử; bấm xong thì `dangNhap()`. */
export async function veNutGoogle(el: HTMLElement, xong: (h: HoSo) => void, loi: (e: Error) => void): Promise<void> {
  const g = await layGoogle();
  g.initialize({
    client_id: googleClientId.value,
    callback: (r) => { dangNhap(r.credential).then(xong).catch(loi); }
  });
  g.renderButton(el, {
    theme: 'outline', size: 'large', shape: 'pill', text: 'signin_with', width: 280, locale: 'vi'
  });
}

/** Gom một mối để App/OnlineGame gọi và để test giả lập. */
export const taiKhoan = { san, me, dangTai, khoiDong, lamMoi, dangNhap, dangNhapApple, dangXuat, xoaTaiKhoan, ghiVan, dongBo, bangXepHang, guiKhach, tenTrong, veNutGoogle };
