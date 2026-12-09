import { BOT_LEVELS, type BotLevel } from '@mm/engine';
import { laApp, nenApp, SITE_URL } from './native';
import { laCong, tenCong } from './nen-fb';

/** Nền tảng gửi lên GA (tham số + user property `nen_tang`): ios / android / web, bản cổng game là `cong_<tên cổng>`. */
const nenGa: string = laCong ? `cong_${tenCong}` : nenApp;
import { store } from './storage';
import { nhomLa } from './thu-nghiem-la';
import { gaDem, taoGaTrucTiep } from './ga-truc-tiep';
import { batOp, chiUtm, ganHanhTrinh, opThemChung, tenMay, opBuocMenu, opDem, opNguoi, opSuKien } from './openpanel';

/**
 * GOOGLE ANALYTICS 4 — game web + app (app nhận qua cập nhật nóng, không cần bản store).
 * Chủ dự án chốt 15.10.2026: dùng GA4, KHÔNG có hộp hỏi cookie.
 *
 * Cấu hình cố định (đừng nới): tắt Google Signals + cá nhân hoá quảng cáo, không gửi
 * dữ liệu cá nhân (tên, email, mã tài khoản). Người ở CHÂU ÂU (đoán theo múi giờ) chạy
 * KHÔNG COOKIE (`analytics_storage: denied` — GA vẫn đếm lượt ẩn danh), để không cần hộp
 * hỏi đồng ý. Trong app (capacitor://, https://localhost) không có cookie bền → dùng mã
 * ẩn danh sẵn có của máy (`store.clientId()`) làm client_id, và gán địa chỉ trang giả
 * định trên tên miền thật để báo cáo không lẫn "localhost".
 *
 * KHÔNG chạy: chưa có mã đo lường, đang test/phát triển cục bộ, hay trình duyệt tự động
 * (`navigator.webdriver` — công cụ đo và chụp ảnh store) — không làm bẩn số liệu.
 * Trang quyền riêng tư (mục "Usage analytics") phải khớp với những gì gửi ở đây.
 */
export const GA_ID = 'G-MZ4MDWZRH3';   // tài khoản GA "Cozy Pi" → thuộc tính "Flip Match" (15.10.2026)

/** Địa chỉ lúc nạp trang — trước mọi lần viết lại URL (xem page_location ở batPhanTich). */
const URL_DAU = typeof location === 'undefined' ? '' : location.href;

type Gtag = (...a: unknown[]) => void;
let gtag: Gtag | null = null;
/** Sự kiện gửi TRƯỚC khi `batPhanTich` chạy (nó ở onMounted của App — sau setup của con: `buoc_menu`
 *  immediate của MenuScreen tới trước) — giữ lại, gửi bù khi bật. Đo trên web thật 13.11.2026: thiếu cái
 *  này là MẤT bước đầu của phễu menu mỗi lần mở trang. Có trần, vì test/dev không bao giờ bật GA. */
const choGui: [string, Record<string, unknown>][] = [];
const CHO_TOI_DA = 20;

const chauAu = (): boolean => {
  try { return /^(Europe|Atlantic\/(Reykjavik|Canary|Madeira|Faroe|Azores))/.test(Intl.DateTimeFormat().resolvedOptions().timeZone); }
  catch { return false; }
};

/** Đang gửi bằng đường nào — cho dòng chẩn đoán ở trang Debug. */
let kieuGui: 'off' | 'gtag' | 'direct' = 'off';
/*
 * MÃ NGƯỜI CHƠI ẨN DANH (27.11.2026, chủ dự án chọn "cách 1"): `u<id tài khoản>` hoặc `k<16 hex mã băm khách>` — KHÔNG
 * phải tên (điều khoản GA cấm thông tin định danh). Gửi làm `user_id` + thuộc tính người dùng `ma_nguoi`; tra ra tên ở
 * server (`/api/thongke/ten`, khoá THONGKE_KEY). Châu Âu (không cookie) thì KHÔNG gắn mã. lib/taikhoan tính + gọi `datMaNguoi`.
 */
let maNguoi: string | null = null;
/** Mã người chơi ẩn danh hiện tại (`u…` / `k…`, null = chưa có / châu Âu) — thư báo lỗi gửi kèm để biết ai gửi. */
export const maNguoiHienTai = (): string | null => maNguoi;
const upChung: Record<string, string> = {};
export function datMaNguoi(ma: string | null): void {
  if (ma === maNguoi) return;
  maNguoi = chauAu() ? null : ma;
  if (maNguoi) upChung.ma_nguoi = maNguoi; else delete upChung.ma_nguoi;
  opNguoi(maNguoi);
  if (kieuGui === 'gtag' && gtag) {
    gtag('set', { user_id: maNguoi ?? undefined });
    gtag('set', 'user_properties', { ma_nguoi: maNguoi ?? undefined });
  }
}
let soGoi = 0;

/**
 * DÒNG CHẨN ĐOÁN (trang Debug): giao thức trang, đường gửi, số sự kiện game đã gọi, và số yêu cầu
 * `/g/collect` trình duyệt THẬT SỰ phát đi (đọc từ Resource Timing — đúng cho cả gtag.js lẫn gửi thẳng).
 * Gọi > 0 mà phát = 0 nghĩa là sự kiện không rời máy (đúng cảnh iOS trước 15.11.2026).
 */
export function chanDoanGa(): string {
  let phat = 0;
  try { phat = performance.getEntriesByType('resource').filter((e) => e.name.includes('/g/collect')).length; } catch { /* bỏ qua */ }
  const them = kieuGui === 'direct' ? ` ok ${gaDem.xong} err ${gaDem.loi}` : '';
  return `GA ${location.protocol} ${kieuGui} · call ${soGoi} · net ${phat}${them} · OP ${opDem.goi}/${opDem.xong}/${opDem.loi}`;
}

export function batPhanTich(): void {
  if (gtag || !/^G-[A-Z0-9]{6,}$/.test(GA_ID) || typeof window === 'undefined') return;
  if (import.meta.env.MODE === 'test' || import.meta.env.DEV || navigator.webdriver) return;
  if (!laApp && /^(localhost|127\.|\[::1\])/.test(location.hostname)) return;
  // OpenPanel tự dựng chạy song song GA, qua đúng các chốt chặn trên (lib/openpanel.ts)
  batOp({
    duong: laApp ? `/app/${nenApp}` : laCong ? `/cong/${tenCong}` : location.pathname + chiUtm(location.search),
    nguon: laApp ? undefined : document.referrer || undefined,
    maMay: chauAu() ? null : store.clientId(),
    chung: { nen_tang: nenGa, ban_web: __OTA_ID__, nhom_la: nhomLa.value }
  });
  opSuKien('mo_app', { lan_dau: lanDau });
  ganHanhTrinh();
  void docThietBi();
  /*
   * APP iOS (`capacitor://localhost`): gtag.js huỷ mọi sự kiện khi trang không chạy trên http/https
   * → 0 người ở /app/ios suốt từ khi công khai (15.11.2026). Tự gửi thẳng — xem lib/ga-truc-tiep.ts.
   * Android (`https://localhost`) và web vẫn đi gtag.js bên dưới.
   */
  if (!/^https?:$/.test(location.protocol)) {
    kieuGui = 'direct';
    const truc = taoGaTrucTiep({
      tid: GA_ID, cid: store.clientId(), dl: `https://flipmatch.cozypi.com/app/${nenApp}`,
      eu: chauAu(), up: Object.assign(upChung, { nen_tang: nenApp, ban_web: __OTA_ID__ }), uid: () => maNguoi
    });
    gtag = (lenh, ten, thamSo) => { if (lenh === 'event') truc(String(ten), (thamSo ?? {}) as Record<string, unknown>); };
    for (const [ten, thamSo] of choGui.splice(0)) gtag('event', ten, thamSo);
    return;
  }
  kieuGui = 'gtag';
  const w = window as unknown as { dataLayer: unknown[]; gtag: Gtag };
  w.dataLayer = w.dataLayer || [];
  // gtag CHUẨN đẩy `arguments`, không phải mảng — đổi sang mảng là GA bỏ qua lệnh
  // eslint-disable-next-line prefer-rest-params
  w.gtag = function () { w.dataLayer.push(arguments); };
  gtag = w.gtag;
  const eu = chauAu();
  gtag('consent', 'default', {
    ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied',
    analytics_storage: eu ? 'denied' : 'granted'
  });
  gtag('js', new Date());
  gtag('config', GA_ID, {
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
    ...(laApp ? {
      client_id: store.clientId(),
      client_storage: 'none',
      page_location: `https://flipmatch.cozypi.com/app/${nenApp}`
    } : laCong ? {
      // Bản cổng game chạy trong khung ở tên miền của cổng → gom về một đường dẫn riêng từng cổng (admin tab Tăng trưởng)
      page_location: `https://flipmatch.cozypi.com/cong/${tenCong}`
    } : URL_DAU.includes('utm_') ? {
      // Link mời / chia sẻ mang utm_*; App.vue có thể đã viết lại URL (?room=…) trước khi GA bật → đưa
      // địa chỉ LÚC MỞ để GA ghi đúng nguồn (17.11.2026)
      page_location: URL_DAU
    } : {})
  });
  gtag('set', 'user_properties', { nen_tang: nenGa, ban_web: __OTA_ID__, nhom_la: nhomLa.value, ...(maNguoi ? { ma_nguoi: maNguoi } : {}) });
  if (maNguoi) gtag('set', { user_id: maNguoi });
  for (const [ten, thamSo] of choGui.splice(0)) gtag('event', ten, thamSo);
  const s = document.createElement('script');
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`;
  document.head.appendChild(s);
}

/** Bậc số dư xu cho GA (`tieu_xu` so_du_truoc, 01.12.2026) — không gửi số chính xác. */
export function bacSoDu(xu: number): string {
  return xu < 1_000 ? '0-1k' : xu < 10_000 ? '1k-10k' : xu < 100_000 ? '10k-100k' : xu < 1_000_000 ? '100k-1tr' : '>1tr';
}

/** Một sự kiện. Tên snake_case ≤ 40 ký tự, tham số là số/chuỗi ngắn — KHÔNG dữ liệu cá nhân. */
export function suKien(ten: string, thamSo: Record<string, string | number | boolean | undefined> = {}): void {
  soGoi++;
  opSuKien(ten, thamSo);
  if (ten === 'buoc_menu' && typeof thamSo.buoc === 'string') opBuocMenu(thamSo.buoc);
  if (!gtag) { if (choGui.length < CHO_TOI_DA) choGui.push([ten, { nen_tang: nenGa, ...thamSo }]); return; }
  try { gtag('event', ten, { nen_tang: nenGa, nhom_la: nhomLa.value, ...thamSo }); } catch { /* không bao giờ làm hỏng game */ }
}

/**
 * MỞ MỘT CHỨC NĂNG (13.11.2026, chủ dự án: biết chức năng / menu / loại game nào được vào, cái nào ÍT
 * được vào, để tối ưu game). MỌI màn, hộp thoại, lối vào đều đi qua MỘT tên sự kiện `mo_chuc_nang` với
 * tham số `chuc_nang` — báo cáo GA xếp hạng nhiều → ít trong một bảng. Tên chức năng snake_case, cố định
 * (đổi tên là đứt chuỗi số liệu cũ). `motLan` = chỉ đếm lần đầu trong phiên (thứ bấm liên tục như emoji).
 */
const daDem = new Set<string>();
export function moChucNang(ten: string, thamSo: Record<string, string | number | boolean | undefined> = {}, motLan = false): void {
  if (motLan) { if (daDem.has(ten)) return; daDem.add(ten); }
  suKien('mo_chuc_nang', { chuc_nang: ten, ...thamSo });
}

/** Đổi một cài đặt (nền, âm thanh, nhạc, rung): `muc` = cài đặt nào, `gia_tri` = giá trị mới. */
export function doiCaiDat(muc: string, giaTri: string | boolean): void {
  suKien('doi_cai_dat', { muc, gia_tri: String(giaTri) });
}

/* ------------------------------------------------------------------------------------------------
 * ĐO ĐỂ TỐI ƯU (17.11.2026, chủ dự án duyệt): ~1/3 người mới vào rồi đi không chơi ván nào, ~18% quay
 * lại. Ba thứ dưới đây trả lời "vì sao": trang có LỖI không, tải có CHẬM không, người mới thấy gì đầu tiên.
 * ------------------------------------------------------------------------------------------------ */

const T0 = typeof performance === 'undefined' ? 0 : performance.now();
const msTuMo = (): number => Math.round((typeof performance === 'undefined' ? 0 : performance.now()) - T0);

/** Lần đầu máy này mở game (không có dữ liệu cũ). Đọc MỘT lần lúc nạp module rồi đánh dấu. */
const LAN_DAU_KEY = 'mm.daMo';
const lanDau: boolean = (() => {
  try {
    if (localStorage.getItem(LAN_DAU_KEY)) return false;
    localStorage.setItem(LAN_DAU_KEY, String(Date.now()));
    return true;
  } catch { return false; }
})();

/**
 * MÀN ĐẦU + THỜI GIAN TẢI: gọi một lần khi khung đầu của game ĐÃ VẼ. `man_hinh` = màn mở ra (menu, online qua
 * link mời, …), `lan_dau` = máy lần đầu mở game — lọc `lan_dau=true` là ra phễu người mới:
 * tai_xong → buoc_menu → van_bat_dau → van_ket_thuc.
 */
let daBaoTai = false;
export function baoTaiXong(man: string): void {
  if (daBaoTai) return;
  daBaoTai = true;
  suKien('tai_xong', { man_hinh: man, lan_dau: lanDau, ms_toi_menu: msTuMo() });
}

/** Ván ĐẦU TIÊN của phiên mang thêm `ms_tu_mo` (mở trang → bắt đầu ván) — người mới mất bao lâu mới chơi. */
let daVanDau = false;
export function thamSoVanDau(): Record<string, number | boolean> {
  if (daVanDau) return {};
  daVanDau = true;
  return { van_dau_phien: true, ms_tu_mo: msTuMo(), lan_dau: lanDau };
}

/**
 * LỖI JAVASCRIPT → GA (`loi_js`). Trước đây trang hỏng trên máy người chơi là mình KHÔNG BIẾT. Rút gọn
 * thông điệp (bỏ URL, email, số dài — không dữ liệu cá nhân), tối đa 5 lỗi khác nhau mỗi phiên để một
 * vòng lặp lỗi không xả hết hạn mức GA. `noi` = window | promise | vue.
 */
const loiDaGui = new Set<string>();
const LOI_TOI_DA = 5;
const LOI_BO_QUA = /ResizeObserver loop|Script error\.?$|Load failed|NetworkError|Failed to fetch|AbortError/i;
/**
 * Hai khung đầu của ngăn xếp, chỉ giữ `tệp:dòng:cột` (bỏ đường dẫn, bỏ query) — lỗi promise/Vue không có
 * `filename` nên trước đây không biết lỗi ở đâu. Đối chiếu với bản dựng theo `ban_web`.
 */
export function nganXep(e: unknown): string {
  const st = e instanceof Error && typeof e.stack === 'string' ? e.stack : '';
  const khung = [...st.matchAll(/([\w.-]+\.m?js)(?:\?[^:\s)]*)?:(\d+):(\d+)/g)].slice(0, 2).map((m) => `${m[1]}:${m[2]}:${m[3]}`);
  return khung.join(' < ').slice(0, 100);
}

/** Lỗi JS cuối cùng (đã rút gọn như trên) — cho nhật ký sự cố online (`lib/nhat-ky-may`). */
let loiCuoi: { gon: string; luc: number } | null = null;
export const loiGanDay = (tu: number): string | undefined => (loiCuoi && loiCuoi.luc >= tu ? loiCuoi.gon : undefined);

export function guiLoi(noi: string, e: unknown, nguon = ''): void {
  try {
    const tho = e instanceof Error ? `${e.name}: ${e.message}` : String((e as { message?: unknown })?.message ?? e);
    if (!tho || LOI_BO_QUA.test(tho)) return;
    const gon = tho
      .replace(/https?:\/\/\S+/g, '<url>')
      .replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '<email>')
      .replace(/\d{4,}/g, '#')
      // Tên biến bị rút gọn khác nhau theo từng bản dựng (`ve.value` / `Q.value` / `oe.value`) → gộp
      // làm một, kẻo một lỗi thành ba dòng trên admin.
      .replace(/(^|[^\w$.])[\w$]{1,3}(?=\.value\b)/g, '$1_')
      .slice(0, 100);
    loiCuoi = { gon, luc: Date.now() };
    if (loiDaGui.has(gon) || loiDaGui.size >= LOI_TOI_DA) return;
    loiDaGui.add(gon);
    suKien('loi_js', {
      noi, thong_diep: gon, nguon: nguon.replace(/^.*\//, '').replace(/\?.*$/, '').slice(0, 60),
      ngan_xep: nganXep(e), ban_web: __OTA_ID__
    });
  } catch { /* bắt lỗi không bao giờ được gây lỗi */ }
}

export function ganBatLoi(): void {
  if (typeof window === 'undefined') return;
  window.addEventListener('error', (ev) => {
    guiLoi('window', ev.error ?? ev.message, ev.filename ? `${ev.filename}:${ev.lineno}` : '');
  });
  window.addEventListener('unhandledrejection', (ev) => guiLoi('promise', ev.reason));
}

/**
 * Hậu tố cấp MÁY MẠNH NHẤT trong phòng online cho `che_do` (29.11.2026, bảng "Độ khó" trên admin): `online_may_divine`,
 * `tim_the_online_may_hard`… — tách được tỉ lệ người thắng từng cấp máy. Không có máy → ''.
 */
export function hauToMay(ds: readonly { may?: BotLevel }[]): string {
  let cao = -1;
  for (const n of ds) if (n.may) cao = Math.max(cao, BOT_LEVELS.indexOf(n.may));
  return cao < 0 ? '' : `_may_${BOT_LEVELS[cao]}`;
}

/** Kết quả của mình theo điểm: cao nhất một mình = thang, đồng cao nhất = hoa, còn lại thua. */
export function ketQuaTheoDiem(ds: readonly { id: string; diem: number }[], toi: string): 'thang' | 'thua' | 'hoa' | undefined {
  const minh = ds.find((n) => n.id === toi);
  if (!minh) return undefined;
  const cao = Math.max(...ds.map((n) => n.diem));
  if (minh.diem < cao) return 'thua';
  return ds.filter((n) => n.diem === cao).length > 1 ? 'hoa' : 'thang';
}

/** Hãng / đời máy / hệ điều hành thật cho OpenPanel (lib/openpanel `opThemChung`). Lỗi gì cũng bỏ qua. */
/*
 * QUỐC GIA "🇻🇳 Việt Nam" (02.12.2026, chủ dự án: "ghi hẳn tên quốc gia và gắn cờ"): OpenPanel chỉ có mã nước ("VN") ở cột
 * country. Đọc mã từ Cloudflare `/cdn-cgi/trace` (`loc=VN`, cùng tên miền game) → cờ + tên tiếng Việt (Intl.DisplayNames), gắn
 * vào MỌI sự kiện thành "Quốc gia". App: CapacitorHttp (không vướng CORS); web: chỉ khi đang ở tên miền của mình (trace không
 * có CORS). Nhớ 1 ngày. Chỉ OpenPanel, không GA (GA tự có quốc gia).
 */
const KHOA_NUOC = 'mm.op.nuoc';
const coNuoc = (ma: string): string => ma.toUpperCase().replace(/./g, (c) => String.fromCodePoint(0x1f1a5 + c.charCodeAt(0)));
export function tenNuoc(ma: string): string {
  if (!/^[A-Z]{2}$/i.test(ma) || /^(XX|T1)$/i.test(ma)) return ma;
  let ten = ma.toUpperCase();
  try { ten = new Intl.DisplayNames(['vi'], { type: 'region' }).of(ten) ?? ten; } catch { /* trình duyệt cũ: giữ mã */ }
  return `${coNuoc(ma)} ${ten}`;
}
async function docQuocGia(): Promise<void> {
  try {
    const nho = JSON.parse(localStorage.getItem(KHOA_NUOC) ?? 'null') as { ma?: string; luc?: number } | null;
    let ma = nho?.ma && Date.now() - Number(nho.luc) < 864e5 ? nho.ma : '';
    if (!ma) {
      let chu = '';
      if (laApp) {
        const { CapacitorHttp } = await import('@capacitor/core');
        const r = await CapacitorHttp.get({ url: `${SITE_URL}/cdn-cgi/trace` });
        chu = typeof r.data === 'string' ? r.data : '';
      } else if (/(^|\.)(cozypi\.com|hello314\.com)$/.test(location.hostname)) {
        chu = await (await fetch('/cdn-cgi/trace')).text();
      }
      ma = /^loc=([A-Z]{2})$/m.exec(chu)?.[1] ?? '';
      if (ma) localStorage.setItem(KHOA_NUOC, JSON.stringify({ ma, luc: Date.now() }));
    }
    if (ma) opThemChung({ quoc_gia: tenNuoc(ma) });
  } catch { /* không bao giờ làm hỏng game */ }
}
/*
 * NGÔN NGỮ (02.12.2026, chủ dự án: "có nên thống kê theo ngôn ngữ thay vì IP?"): quốc gia theo IP lệch khi người chơi dùng VPN
 * (vd người chơi Trung Quốc hiện là Mỹ), còn ngôn ngữ cho biết nhóm văn hoá nhưng trải nhiều nước. Ghi CẢ HAI để đối chiếu:
 * `ngon_ngu` = ngôn ngữ app đang dùng (i18n đặt <html lang>, đổi là ghi lại), `ngon_ngu_may` = ngôn ngữ hệ điều hành.
 */
function ganNgonNgu(): void {
  if (typeof document === 'undefined') return;
  const ghi = (): void => opThemChung({ ngon_ngu: document.documentElement.lang || '', ngon_ngu_may: (navigator.language || '').slice(0, 12) });
  ghi();
  try { new MutationObserver(ghi).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] }); } catch { /* bỏ qua */ }
}
async function docThietBi(): Promise<void> {
  void docQuocGia();
  ganNgonNgu();
  try {
    if (laApp) {
      const { Device } = await import('@capacitor/device');
      const i = await Device.getInfo();
      opThemChung({ hang: i.manufacturer, thiet_bi: tenMay(i.model), ma_may: i.model, hdh: i.operatingSystem, ban_hdh: i.osVersion });
      return;
    }
    const uad = (navigator as Navigator & { userAgentData?: { getHighEntropyValues(k: string[]): Promise<Record<string, string>> } }).userAgentData;
    if (uad?.getHighEntropyValues) {
      const v = await uad.getHighEntropyValues(['model', 'platform', 'platformVersion']);
      opThemChung({ thiet_bi: v.model || undefined, hdh: v.platform, ban_hdh: v.platformVersion });
    }
  } catch { /* không bao giờ làm hỏng game */ }
}
