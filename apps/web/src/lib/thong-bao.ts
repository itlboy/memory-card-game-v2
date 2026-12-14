import { ref } from 'vue';
import { laApp, nenApp, SERVER_URL } from './native';
import { ngonNgu } from './i18n';
import { suKien } from './phan-tich';
import { danhTinhSanh } from './taikhoan';

/** Lần bấm thông báo "có người thách bạn" (tăng mỗi lần) — App.vue theo dõi để mở tab Thách đấu. */
export const moThachTuTb = ref(0);
/** Thông báo thách tới lúc app ĐANG MỞ (không bấm) — App tải lại hộp để popup kết quả / lời mời hiện ngay (14.12.2026). */
export const thachTbDen = ref(0);

/**
 * CHUÔNG "BÁO TÔI KHI CÓ PHÒNG MỚI" (18.11.2026) — server: apps/node-server/src/thongbao.ts.
 *
 * Chỉ có trong APP (iOS/Android), và chỉ khi:
 *  - bản app có plugin `@capacitor/push-notifications` (từ 1.8.17). Gói OTA mới chạy trên
 *    app cũ thì `isPluginAvailable` = false → GIẤU chuông. Nhờ vậy KHÔNG phải nâng
 *    `minNative` (nâng là cắt OTA của mọi máy 1.3.0–1.8.16);
 *  - server bật nền đó (`/api/thongbao/config`) — server Cloudflare dự phòng không có → 404 → giấu.
 *
 * Bấm chuông lần đầu mới XIN QUYỀN (không hỏi lúc mở app). Tắt = xoá mã máy khỏi server.
 * Mã máy giữ ở localStorage `mm.thongBao`; có mã nghĩa là đang bật.
 */

const KHOA = 'mm.thongBao';
/**
 * HAI CÔNG TẮC TRÊN CÙNG MỘT MÃ MÁY (giờ vàng, 28.11.2026): chuông "báo phòng mới" (`KHOA_PHONG` = '0' là tắt; vắng = bật,
 * giữ đúng máy cũ đã bật chuông) và "nhắc giờ vàng" (`KHOA_GV` = '1'). Mã máy (`KHOA`) còn khi ÍT NHẤT một công tắc bật;
 * cả hai tắt mới xoá mã khỏi server. Server: cột room_on / gv_on (apps/node-server/src/thongbao.ts).
 */
const KHOA_PHONG = 'mm.thongBao.phong';
const KHOA_GV = 'mm.gioVang';
/**
 * LỜI THÁCH (10.12.2026, mockup duyệt https://claude.ai/artifact/AuLZiaQMo6Hg6DsokRZ3xk): '1' = báo khi có người thách mình.
 * Công tắc THỨ BA trên cùng mã máy; gửi kèm danh tính (khach/tkToken) để server biết máy này của ai (thongbao.ts `player`).
 */
const KHOA_THACH = 'mm.thongBao.thach';
/** Mã máy đã tắt mà chưa báo được server (mất mạng lúc bấm) — thử lại lần mở app sau. */
const KHOA_TAT = 'mm.thongBao.tat';
const PLUGIN = 'PushNotifications';

/** Mục Lời thách được TỰ BẬT (chưa ai bấm) — Cài đặt hiện nhãn "Tự bật" tới khi người chơi chạm vào công tắc. */
const KHOA_TU_BAT = 'mm.thongBao.thachTuBat';
/** Số lần "Để sau" ở từng chỗ hỏi + lúc ẩn dải ở tab Thách đấu. */
const KHOA_HOI = 'mm.tbHoi';
/** Chuông có được vẽ không. */
export const coChuong = ref(false);
/** Chuông "báo phòng mới" đang bật. */
export const dangBat = ref(false);
/** Đang nhận nhắc giờ vàng (lib/gio-vang.ts). */
export const gioVangBat = ref(false);
/** Người chơi đã chặn thông báo ở Cài đặt máy — bấm chuông chỉ hiện lời chỉ đường. */
export const biChan = ref(false);
/** Đang nhận tin "có người thách bạn". */
export const thachBat = ref(false);

/** Tin Thách đấu đang bật nhờ tự bật (chưa ai chạm công tắc). */
export const tuBatThach = ref(false);

/*
 * XIN THÔNG BÁO ĐÚNG LÚC (11.12.2026, mockup duyệt https://claude.ai/artifact/6whT21EBcbxGn8SVXcNeUF): KHÔNG hỏi lúc mở app (iOS
 * chỉ cho hộp hệ thống hiện MỘT lần). Hai chỗ: `gui` = popup "Đã gửi lời thách", `tab` = dải cam đầu tab Thách đấu khi có lời
 * chờ. Mỗi chỗ tối đa HOI_TOI_DA lần "Để sau"; dải tab bấm × ẩn 7 ngày. Chỉ app có push (coChuong) và chưa nhận tin thách.
 */
export type ChoHoi = 'gui' | 'tab';
const HOI_TOI_DA = 2;
const AN_TAB_MS = 7 * 86_400_000;
type SoHoi = Partial<Record<ChoHoi, number>> & { anTab?: number };
const docHoi = (): SoHoi => { try { return JSON.parse(localStorage.getItem(KHOA_HOI) ?? '{}') as SoHoi; } catch { return {}; } };
export function nenHoi(cho: ChoHoi, now = Date.now()): boolean {
  if (!coChuong.value || thachBat.value) return false;
  const h = docHoi();
  if ((h[cho] ?? 0) >= HOI_TOI_DA) return false;
  return !(cho === 'tab' && h.anTab && now - h.anTab < AN_TAB_MS);
}
export function boQuaHoi(cho: ChoHoi): void {
  const h = docHoi();
  h[cho] = (h[cho] ?? 0) + 1;
  if (cho === 'tab') h.anTab = Date.now();
  try { localStorage.setItem(KHOA_HOI, JSON.stringify(h)); } catch { /* bỏ qua */ }
  suKien('tb_hoi', { cho, kq: 'de_sau', lan: h[cho] });
}
/** Bấm Bật ở chỗ hỏi: xin quyền + bật tin thách; ghi thống kê theo chỗ. */
export async function batTuChoHoi(cho: ChoHoi): Promise<'bat' | 'chan' | 'loi'> {
  const kq = await batThach();
  suKien('tb_hoi', { cho, kq });
  return kq;
}
/** Máy đã chặn: iOS mở thẳng trang Cài đặt của app (`app-settings:`), Android không có lối tương tự → trả false để hiện chỉ đường. */
export function moCaiDatMay(cho: ChoHoi): boolean {
  suKien('tb_hoi', { cho, kq: 'mo_cai_dat' });
  if (nenApp !== 'ios') return false;
  try { location.href = 'app-settings:'; return true; } catch { return false; }
}

function docMa(): string | null {
  try { return localStorage.getItem(KHOA); } catch { return null; }
}
const docCo = (k: string): string | null => { try { return localStorage.getItem(k); } catch { return null; } };
const ghiCo = (k: string, v: string | null): void => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch { /* bỏ qua */ } };
/** Đọc lại hai công tắc từ bộ nhớ máy. */
function docCongTac(): void {
  const co = !!docMa();
  dangBat.value = co && docCo(KHOA_PHONG) !== '0';
  gioVangBat.value = co && docCo(KHOA_GV) === '1';
  thachBat.value = co && docCo(KHOA_THACH) === '1';
  tuBatThach.value = thachBat.value && docCo(KHOA_TU_BAT) === '1';
}
function ghiMa(ma: string | null): void {
  try { if (ma) localStorage.setItem(KHOA, ma); else localStorage.removeItem(KHOA); } catch { /* bỏ qua */ }
  docCongTac();
}

/** Mã máy để server bỏ qua phòng của chính mình (gắn `?tb=` lúc tạo phòng). */
export function maMayHienTai(): string | null { return dangBat.value ? docMa() : null; }

function pluginCo(): boolean {
  const cap = (globalThis as { Capacitor?: { isPluginAvailable?: (n: string) => boolean } }).Capacitor;
  return laApp && cap?.isPluginAvailable?.(PLUGIN) === true;
}

async function guiLenServer(token: string): Promise<boolean> {
  try {
    const res = await fetch(`${SERVER_URL}/api/thongbao`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        token, nen: nenApp, lang: ngonNgu.value, lechPhut: -new Date().getTimezoneOffset(),
        phong: docCo(KHOA_PHONG) !== '0', gioVang: docCo(KHOA_GV) === '1',
        thach: docCo(KHOA_THACH) === '1', ...danhTinhGui()
      })
    });
    return res.ok;
  } catch { return false; }
}

/** Danh tính người chơi cho tin lời thách — `token` của body đã là mã máy push nên phiên tài khoản đi tên `tkToken`. */
function danhTinhGui(): { khach?: string; tkToken?: string } {
  const d = danhTinhSanh();
  return d.token ? { tkToken: d.token } : d.khach ? { khach: d.khach } : {};
}
/** Còn công tắc nào khác ngoài `bo` đang bật không (còn thì giữ mã máy, chỉ đổi cờ trên server). */
const conCongTacKhac = (bo: string): boolean =>
  [KHOA_PHONG, KHOA_GV, KHOA_THACH].some((k) => k !== bo && (k === KHOA_PHONG ? docCo(k) !== '0' : docCo(k) === '1'));

/** Đăng ký với APNs/FCM, chờ mã máy (tối đa 10 giây). */
async function layMa(): Promise<string | null> {
  const { PushNotifications } = await import('@capacitor/push-notifications');
  return new Promise<string | null>((resolve) => {
    let xong = false;
    const het = (v: string | null): void => { if (!xong) { xong = true; resolve(v); } };
    void PushNotifications.addListener('registration', (t) => het(t.value));
    void PushNotifications.addListener('registrationError', () => het(null));
    void PushNotifications.register().catch(() => het(null));
    setTimeout(() => het(null), 10_000);
  });
}

let daKhoiDong = false;

/** Gọi một lần lúc mở app (main.ts). Im lặng mọi lỗi — chuông là lớp phủ. */
export async function khoiDongThongBao(): Promise<void> {
  if (daKhoiDong || !pluginCo()) return;
  daKhoiDong = true;
  try {
    const res = await fetch(`${SERVER_URL}/api/thongbao/config`);
    if (!res.ok) return;
    const cfg = (await res.json()) as { ios?: boolean; android?: boolean };
    if (!(nenApp === 'ios' ? cfg.ios : cfg.android)) return;
  } catch { return; }
  coChuong.value = true;
  docCongTac();
  try { const cu = localStorage.getItem(KHOA_TAT); if (cu && cu !== docMa()) void tatTrenServer(cu); } catch { /* bỏ qua */ }

  const { PushNotifications } = await import('@capacitor/push-notifications');
  // Bấm vào thông báo → vào thẳng phòng, đi CÙNG lối với link mời (App.vue đọc ?room=). Tin giờ vàng → màn Chơi online.
  void PushNotifications.addListener('pushNotificationReceived', (n) => {
    if ((n.data as { thach?: unknown } | undefined)?.thach) thachTbDen.value++;
  });
  void PushNotifications.addListener('pushNotificationActionPerformed', (a) => {
    const d = a.notification.data as { room?: unknown; gv?: unknown; thach?: unknown } | undefined;
    const code = String(d?.room ?? '');
    if (d?.gv) { suKien('nhac_mo'); location.replace(`${location.pathname}?online=1`); return; }
    // Thách đấu: KHÔNG tải lại app (11.12.2026, rà soát: reload làm mất ván đang chơi) — App mở tab Thách đấu, đang chơi thì chờ ván xong
    if (d?.thach) { suKien('thach_tb_mo'); moThachTuTb.value++; return; }
    suKien('thong_bao_mo', { co_phong: /^\d{6}$/.test(code) });
    if (/^\d{6}$/.test(code)) location.replace(`${location.pathname}?room=${code}`);
  });

  if (!docMa()) return;
  baoDaMo();
  // Quay lại app (từ nền): báo server — tối đa 10 phút một lần
  document.addEventListener('visibilitychange', () => { if (!document.hidden) baoDaMo(); });
  // Đã bật từ trước: quyền còn không (người chơi có thể tắt ở Cài đặt máy)? Mã máy có
  // thể đổi (cài lại, khôi phục máy) → đăng ký lại mỗi lần mở, kèm ngôn ngữ hiện tại.
  const q = await PushNotifications.checkPermissions().catch(() => null);
  if (q?.receive !== 'granted') {
    biChan.value = q?.receive === 'denied';
    ghiCo(KHOA_GV, null);
    ghiCo(KHOA_THACH, null);
    await tatChuong(false);
    return;
  }
  const ma = await layMa();
  if (!ma) return;
  if (ma !== docMa()) void tatTrenServer(docMa());
  // BẬT SẴN TIN THÁCH ĐẤU (11.12.2026, mockup duyệt https://claude.ai/artifact/6whT21EBcbxGn8SVXcNeUF): máy đã cho phép thông báo
  // mà chưa từng bật/tắt mục Lời thách → tự bật (138 máy đăng ký, chỉ 1 máy nhận tin thách). Người chơi đã tắt ('0') thì thôi.
  if (docCo(KHOA_THACH) === null) { ghiCo(KHOA_THACH, '1'); ghiCo(KHOA_TU_BAT, '1'); suKien('thach_tb_tu_bat'); }
  ghiMa(ma);
  void guiLenServer(ma);
}

let baoLuc = 0;
/** Báo server "máy này vừa mở app" — server không nhắc giờ vàng người đã mở app từ 19:00 hôm đó. */
function baoDaMo(): void {
  const ma = docMa();
  if (!ma || Date.now() - baoLuc < 10 * 60_000) return;
  baoLuc = Date.now();
  void fetch(`${SERVER_URL}/api/thongbao/mo`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token: ma })
  }).catch(() => { /* mạng hỏng: lần sau */ });
}

/** Xin quyền + lấy mã máy. Dùng chung cho chuông và nhắc giờ vàng. */
async function xinQuyenVaMa(): Promise<{ kq: 'ok'; ma: string } | { kq: 'chan' | 'loi' }> {
  if (!pluginCo()) return { kq: 'loi' };
  const { PushNotifications } = await import('@capacitor/push-notifications');
  let q = await PushNotifications.checkPermissions().catch(() => null);
  if (q?.receive === 'prompt' || q?.receive === 'prompt-with-rationale') {
    q = await PushNotifications.requestPermissions().catch(() => null);
  }
  if (q?.receive !== 'granted') { biChan.value = true; return { kq: 'chan' }; }
  biChan.value = false;
  const ma = docMa() ?? await layMa();
  return ma ? { kq: 'ok', ma } : { kq: 'loi' };
}

/** Bật nhắc giờ vàng (tấm hỏi sau ván thắng, hoặc Cài đặt). Chưa bật chuông thì chuông vẫn TẮT. */
export async function batGioVang(): Promise<'bat' | 'chan' | 'loi'> {
  const r = await xinQuyenVaMa();
  if (r.kq !== 'ok') { suKien('nhac_bat', { kq: r.kq }); return r.kq; }
  const coMaCu = !!docMa();
  if (!coMaCu) ghiCo(KHOA_PHONG, '0');          // máy mới bật riêng giờ vàng: không nhận "phòng mới"
  ghiCo(KHOA_GV, '1');
  if (!(await guiLenServer(r.ma))) {
    ghiCo(KHOA_GV, null);
    if (!coMaCu) ghiCo(KHOA_PHONG, null);
    suKien('nhac_bat', { kq: 'loi' });
    return 'loi';
  }
  ghiMa(r.ma);
  suKien('nhac_bat', { kq: 'bat' });
  return 'bat';
}

/** Tắt nhắc giờ vàng. Chuông còn bật thì giữ mã máy, chỉ đổi cờ trên server. */
export async function tatGioVang(): Promise<void> {
  ghiCo(KHOA_GV, null);
  const ma = docMa();
  if (ma && conCongTacKhac(KHOA_GV)) void guiLenServer(ma);
  else { ghiMa(null); ghiCo(KHOA_PHONG, null); await tatTrenServer(ma); }
  docCongTac();
  suKien('nhac_tat');
}

/** Bật chuông. Trả về kết quả để màn hình báo người chơi. */
export async function batChuong(): Promise<'bat' | 'chan' | 'loi'> {
  const r = await xinQuyenVaMa();
  if (r.kq !== 'ok') { suKien('thong_bao_bat', { kq: r.kq }); return r.kq; }
  const ma = r.ma;
  ghiCo(KHOA_PHONG, null);
  if (!(await guiLenServer(ma))) { suKien('thong_bao_bat', { kq: 'loi' }); return 'loi'; }
  ghiMa(ma);
  suKien('thong_bao_bat', { kq: 'bat' });
  return 'bat';
}

async function tatTrenServer(ma: string | null): Promise<void> {
  if (!ma) return;
  let ok = false;
  try {
    ok = (await fetch(`${SERVER_URL}/api/thongbao/tat`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token: ma })
    })).ok;
  } catch { /* mạng hỏng */ }
  // Tắt mà server không nghe thấy là người chơi VẪN bị làm phiền — nhớ để thử lại.
  try { if (ok) localStorage.removeItem(KHOA_TAT); else localStorage.setItem(KHOA_TAT, ma); } catch { /* bỏ qua */ }
}

/** Tắt chuông "phòng mới". Nhắc giờ vàng còn bật thì giữ mã máy (server chỉ đổi room_on); không thì xoá hẳn khỏi server. */
export async function tatChuong(doNguoiBam = true): Promise<void> {
  const ma = docMa();
  if (ma && conCongTacKhac(KHOA_PHONG)) {
    ghiCo(KHOA_PHONG, '0');
    docCongTac();
    void guiLenServer(ma);
  } else {
    ghiMa(null);
    ghiCo(KHOA_PHONG, null);
    await tatTrenServer(ma);
  }
  if (doNguoiBam) suKien('thong_bao_tat');
}

/** Bật "Báo khi có người thách bạn" (ô ở Chơi nhanh · Thách đấu, hoặc Cài đặt). Máy mới bật riêng mục này: không nhận "phòng mới". */
export async function batThach(): Promise<'bat' | 'chan' | 'loi'> {
  const r = await xinQuyenVaMa();
  if (r.kq !== 'ok') { suKien('thach_tb_bat', { kq: r.kq }); return r.kq; }
  const coMaCu = !!docMa();
  if (!coMaCu) ghiCo(KHOA_PHONG, '0');
  ghiCo(KHOA_THACH, '1');
  ghiCo(KHOA_TU_BAT, null);
  if (!(await guiLenServer(r.ma))) {
    ghiCo(KHOA_THACH, null);
    if (!coMaCu) ghiCo(KHOA_PHONG, null);
    suKien('thach_tb_bat', { kq: 'loi' });
    return 'loi';
  }
  ghiMa(r.ma);
  suKien('thach_tb_bat', { kq: 'bat' });
  return 'bat';
}

/** Tắt tin lời thách. Công tắc khác còn bật thì giữ mã máy. */
export async function tatThach(): Promise<void> {
  ghiCo(KHOA_THACH, '0');   // '0' = người chơi TỰ TẮT → không tự bật lại (khoiDongThongBao)
  ghiCo(KHOA_TU_BAT, null); tuBatThach.value = false;
  const ma = docMa();
  if (ma && conCongTacKhac(KHOA_THACH)) void guiLenServer(ma);
  else { ghiMa(null); ghiCo(KHOA_PHONG, null); await tatTrenServer(ma); }
  docCongTac();
  suKien('thach_tb_tat');
}

/** Danh tính đổi (đăng nhập / đăng xuất): khai lại với server để tin lời thách tới đúng người. */
export function khaiLaiDanhTinh(): void {
  const ma = docMa();
  if (ma && docCo(KHOA_THACH) === '1') void guiLenServer(ma);
}
