/**
 * OPENPANEL TỰ DỰNG (01.12.2026, chủ dự án duyệt) — gửi SONG SONG với GA4, cùng tên sự kiện + tham số
 * (mọi thứ đi qua `suKien` ở lib/phan-tich). Máy chủ ở k8s nhà: `tk.cozypi.com` (sổ tay my-secrets
 * docs/services/openpanel.md). Không có thư viện: một `fetch` POST JSON tới `/track` cho mỗi sự kiện.
 *
 * - Client ID dưới đây là CÔNG KHAI (giống mã GA): máy chủ chỉ nhận từ origin trong danh sách cors của
 *   project (web, `localhost` = Android, `capacitor://localhost` = iOS, cổng game). Thêm tên miền/cổng
 *   mới mà quên khai cors là MẤT SẠCH sự kiện từ đó (máy chủ trả 401).
 * - `profileId`: mã người chơi ẩn danh của GA (`u…`/`k…`), chưa có thì mã máy `m<clientId>`. Châu Âu
 *   KHÔNG gửi profileId — máy chủ tự gộp theo băm IP+trình duyệt đổi muối mỗi ngày (tương đương không cookie).
 * - Không bao giờ làm hỏng game: mọi lỗi nuốt, chỉ đếm cho dòng chẩn đoán ở trang Debug.
 */
import { dichThuocTinh, tenMan, tenOp } from './openpanel-ten';

export const OP_API = 'https://tk.cozypi.com/api';
export const OP_CLIENT = 'b7bb64ee-4d67-4dc0-86e8-02d929a05e32';

type ThamSo = Record<string, unknown>;
export interface CauHinhOp {
  /** Đường dẫn giả định của màn đầu (giống page_location gửi GA: /app/ios, /cong/itch, hay đường thật). */
  duong: string;
  /** Trang dẫn tới (chỉ web; app không có). */
  nguon?: string;
  /** Mã máy ẩn danh bền (`store.clientId()`), null ở châu Âu. */
  maMay: string | null;
  /** Thuộc tính gắn vào MỌI sự kiện (nen_tang, ban_web). */
  chung: ThamSo;
  /** Tiêm để test. */
  gui?: (body: string) => Promise<unknown>;
}

export const opDem = { goi: 0, xong: 0, loi: 0 };
let cfg: CauHinhOp | null = null;
let maNguoi: string | null = null;
const cho: [string, ThamSo][] = [];
const CHO_TOI_DA = 20;

const guiMacDinh = (body: string): Promise<unknown> =>
  fetch(`${OP_API}/track`, {
    method: 'POST', body, keepalive: true, credentials: 'omit',
    headers: { 'content-type': 'application/json', 'openpanel-client-id': OP_CLIENT }
  }).then((r) => { if (!r.ok) throw new Error(String(r.status)); });

/*
 * MÃ HỒ SƠ CỐ ĐỊNH THEO MÁY (02.12.2026, chủ dự án: "trên openpanel có nhiều tài khoản duplicate"). Mã người chơi đi m<máy> → k<khách>
 * (sau ván đầu lên bảng) → u<tài khoản>; trước đây đổi mã là OpenPanel đẻ hồ sơ MỚI (2.3.0 không hỗ trợ `alias`). Nay: lần đầu chờ
 * tối đa `CHO_MA_MS` để có mã tốt nhất, CHỐT mã đó (`mm.op.pid`) và giữ mãi trên máy; mã hiện tại gửi kèm thuộc tính `ma_nguoi`.
 */
const PID_KEY = 'mm.op.pid';
const CHO_MA_MS = 3000;
const docPid = (): string | null => { try { return localStorage.getItem(PID_KEY); } catch { return null; } };
let pidChot: string | null = docPid();
let doiMa = false;
let henMa: ReturnType<typeof setTimeout> | undefined;
const choMa: [string, ThamSo][] = [];
function chotPid(): void {
  if (pidChot || !cfg?.maMay) return;
  pidChot = maNguoi ?? `m${cfg.maMay}`;
  try { localStorage.setItem(PID_KEY, pidChot); } catch { /* bỏ qua */ }
}
function xongDoiMa(): void {
  if (!doiMa) return;
  doiMa = false;
  clearTimeout(henMa);
  chotPid();
  for (const [ten, thamSo] of choMa.splice(0)) gui(ten, thamSo);
  guiTen();
}
function profileId(): string | undefined {
  if (!cfg?.maMay) return undefined;           // châu Âu
  return pidChot ?? maNguoi ?? `m${cfg.maMay}`;
}

function gui(ten: string, thamSo: ThamSo): void {
  if (!cfg) return;
  if (doiMa) { if (choMa.length < 60) choMa.push([ten, thamSo]); return; }
  const properties: ThamSo = { ...cfg.chung, ...(maNguoi && cfg.maMay ? { ma_nguoi: maNguoi } : {}) };
  for (const [k, v] of Object.entries(thamSo)) if (v !== undefined) properties[k] = v;
  // Tên thân thiện (lib/openpanel-ten) — tên gốc giữ ở `ma_su_kien` để đối chiếu GA
  let name = ten;
  if (ten === 'screen_view') { const tde = tenMan(String(thamSo.__path ?? '').replace(/\?.*$/, '')); if (tde) properties.__title = tde; }
  else { name = tenOp(ten, thamSo); if (name !== ten) properties.ma_su_kien = ten; }
  guiTho(JSON.stringify({ type: 'track', payload: { name, properties: dichThuocTinh(properties), profileId: profileId() } }));
}
function guiTho(body: string): void {
  if (!cfg) return;
  opDem.goi++;
  try {
    (cfg.gui ?? guiMacDinh)(body).then(() => { opDem.xong++; }, () => { opDem.loi++; });
  } catch { opDem.loi++; }
}

/*
 * UTM VÀO OPENPANEL (09.12.2026, chủ dự án: "tạo dashboard open panel để thống kê độ hiệu quả" bài đăng nhóm Facebook/Reddit):
 * worker OpenPanel đọc utm_* từ PHẦN QUERY của `__path` screen_view đầu phiên (parsePath → `__query` → cột utm_* của `sessions`).
 * Trước đây chỉ gửi `location.pathname` → mọi phiên utm rỗng. Chỉ giữ khoá utm_* (bỏ ?room=, ?online=… — mã phòng không lên
 * thống kê), mỗi giá trị cắt 100 ký tự.
 */
export function chiUtm(search: string): string {
  const goc = new URLSearchParams(search), giu = new URLSearchParams();
  for (const [k, v] of goc) if (/^utm_(source|medium|campaign|content|term)$/.test(k) && v) giu.set(k, v.slice(0, 100));
  const s = giu.toString();
  return s ? `?${s}` : '';
}

/** Bật (lib/phan-tich gọi sau khi qua các chốt chặn test/dev/webdriver). Gửi `screen_view` mở đầu rồi gửi bù hàng chờ. */
export function batOp(c: CauHinhOp): void {
  if (cfg) return;
  cfg = c;
  Object.assign(c.chung, chungCho);
  pidChot ??= docPid();
  if (!pidChot && c.maMay && !maNguoi) { doiMa = true; henMa = setTimeout(xongDoiMa, CHO_MA_MS); } else chotPid();
  gui('screen_view', { __path: c.duong, ...(c.nguon ? { __referrer: c.nguon } : {}) });
  for (const [ten, thamSo] of cho.splice(0)) gui(ten, thamSo);
  guiTen();
}

export function opSuKien(ten: string, thamSo: ThamSo = {}): void {
  if (!cfg) { if (cho.length < CHO_TOI_DA) cho.push([ten, thamSo]); return; }
  gui(ten, thamSo);
}

/** Mã người chơi ẩn danh (cùng giá trị gửi GA làm user_id). null = bỏ. */
export function opNguoi(ma: string | null): void {
  maNguoi = ma;
  if (doiMa && ma) { xongDoiMa(); return; }
  guiTen();
}

/*
 * TÊN CÔNG KHAI (01.12.2026, chủ dự án: "gửi tên công khai đi"): tên người chơi tự đặt — cái người khác vẫn thấy ở sảnh,
 * bảng xếp hạng — gửi làm `firstName` của hồ sơ OpenPanel (mục Profiles hiện tên thay vì mã). KHÔNG email, KHÔNG gửi GA
 * (điều khoản GA cấm). Châu Âu không có profileId → không gửi. Gửi lại khi tên hoặc mã người đổi. Trang quyền riêng tư
 * mục OpenPanel + khai báo store (docs/store-listing.md) phải khớp.
 */
let tenCong: string | null = null;
let tenDaGui = '';
function guiTen(): void {
  const pid = profileId();
  if (!cfg || !pid || doiMa || (!tenCong && !Object.keys(hoSoThem).length)) return;
  const payload = { profileId: pid, ...(tenCong ? { firstName: tenCong } : {}),
    properties: dichThuocTinh({ ...cfg.chung, ...hoSoThem, ...(maNguoi ? { ma_nguoi: maNguoi } : {}) }) };
  const khoa = JSON.stringify(payload);
  if (khoa === tenDaGui) return;          // không đổi gì → không gửi
  tenDaGui = khoa;
  guiTho(JSON.stringify({ type: 'identify', payload }));
}
/*
 * THÔNG TIN HỒ SƠ (01.12.2026, chủ dự án duyệt): mức gắn bó, tiến độ, Thử thách, tài khoản, cài đặt — gộp vào `properties`
 * của hồ sơ (lib/op-ho-so gom số liệu). Chỉ số liệu chơi game sẵn trên máy — không thêm loại dữ liệu cá nhân mới.
 */
const hoSoThem: ThamSo = {};
export function opHoSo(o: ThamSo): void {
  for (const [k, v] of Object.entries(o)) if (v !== undefined && v !== '') hoSoThem[k] = v;
  guiTen();
}
export function opTen(ten: string | null | undefined): void {
  tenCong = (ten ?? '').trim().slice(0, 40) || null;
  guiTen();
}

/* ------------------------------------------------------------------------------------------------
 * HÀNH TRÌNH TRỌN VẸN (01.12.2026, chủ dự án duyệt "làm cả ba"): CHỈ gửi OpenPanel, KHÔNG gửi GA (hạn mức GA).
 * 1. `screen_view` mỗi lần đổi màn/hộp thoại → luồng đi (User Flows) + thời gian ở mỗi màn.
 * 2. `ve_nen` / `tro_lai` khi ẩn / hiện app → thời lượng phiên thật.
 * 3. `bam_nut` mọi lần bấm nút (trừ thẻ trên bàn chơi) — mã nút = màn + class riêng của nút (ổn định qua 28
 *    ngôn ngữ), `nhan` = chữ trên nút để đọc cho dễ; KHÔNG lấy chữ ở vùng có tên người chơi.
 * ------------------------------------------------------------------------------------------------ */
let manGoc = '';
let buocMenu = '';
let duongCuoi = '';
const duongHienTai = (): string => (manGoc === '/menu' && buocMenu ? `/menu/${buocMenu}` : manGoc);
function phatMan(): void {
  const d = duongHienTai();
  if (!d || d === duongCuoi) return;
  duongCuoi = d;
  opSuKien('screen_view', { __path: d });
  /* "VÀO MÀN: <tên Việt>" (02.12.2026): danh sách sự kiện OpenPanel hiện screen_view bằng ĐƯỜNG DẪN ("/van/classic") — khó đọc.
     Không nhét chữ Việt vào `__path` được (worker phân tích như URL → mã hoá %C3%A1…), nên gửi kèm một sự kiện tên tiếng Việt;
     screen_view giữ nguyên cho báo cáo luồng đi / trang. */
  opSuKien('vao_man', { ten_man: tenMan(d) ?? d });
}
/** App.vue báo màn đang hiện (màn chính hoặc hộp thoại trên cùng), vd '/menu', '/van/campaign', '/thu-thach'. */
export function opManHinh(duong: string): void { manGoc = duong; phatMan(); }
/** MenuScreen báo bước (qua sự kiện buoc_menu): trang chủ là '/menu/players', bước chọn máy '/menu/bot'… */
export function opBuocMenu(buoc: string): void { buocMenu = buoc; phatMan(); }

/** Class chỉ để trang trí — bỏ khi đặt mã nút. */
const LOP_TRANG_TRI = /^(btn|btn-primary|primary|danger|link|thach|th-[\w-]+|tron|lon|nho|o|chon|nhay|active|on|off|lat|an|sai|up)$/;
/** Class báo hiệu có TÊN người chơi / chat (`.ten`, `.ten-kq`, `.name`, avatar, BXH, chat) — gặp ở chính nút, con
 *  của nút hay 4 tầng cha thì KHÔNG lấy chữ trên nút. `data-op-an` để tự đánh dấu chỗ khác. */
const LOP_TEN = /^(ten|name|opt-name)(-|$)|avatar|bxh|chat|nguoi-choi/;
function coTen(el: Element): boolean {
  const lopTen = (x: Element): boolean => x.hasAttribute('data-op-an') || [...x.classList].some((c) => LOP_TEN.test(c));
  let x: Element | null = el;
  for (let i = 0; x && i < 5; i++, x = x.parentElement) if (lopTen(x)) return true;
  for (const con of el.querySelectorAll('[class], [data-op-an]')) if (lopTen(con)) return true;
  return false;
}
const NUT = 'button, a[href], [role="button"], [role="tab"], [role="radio"], [role="switch"], [role="menuitem"], summary, input[type="checkbox"], select';
const BAM_TOI_DA = 400;   // trần mỗi phiên: vòng lặp/bấm loạn không xả hết đĩa
let soBam = 0;
let luocHien = Date.now();
let daGan = false;

export function maNut(el: Element): { nut: string; nhan?: string } {
  const lop = [...el.classList].filter((c) => !LOP_TRANG_TRI.test(c)).slice(0, 3).join('.');
  const nut = `${el.tagName.toLowerCase()}${lop ? `.${lop}` : ''}`;
  if (coTen(el)) return { nut };
  const tho = el.getAttribute('aria-label') || (el.textContent ?? '');
  const nhan = tho.replace(/\s+/g, ' ').trim().slice(0, 40);
  return { nut, ...(nhan ? { nhan } : {}) };
}

/** Gắn một lần (lib/phan-tich gọi trong batPhanTich). */
export function ganHanhTrinh(): void {
  if (daGan || typeof document === 'undefined') return;
  daGan = true;
  document.addEventListener('click', (e) => {
    try {
      const el = (e.target as Element | null)?.closest?.(NUT);
      if (!el || el.closest('.card') || soBam >= BAM_TOI_DA) return;
      soBam++;
      opSuKien('bam_nut', { man: tenMan(duongHienTai()) ?? duongHienTai(), ...maNut(el) });
    } catch { /* không bao giờ làm hỏng game */ }
  }, { capture: true, passive: true });
  document.addEventListener('visibilitychange', () => {
    const giay = Math.round((Date.now() - luocHien) / 1000);
    luocHien = Date.now();
    if (document.hidden) opSuKien('ve_nen', { man: duongHienTai(), giay_choi: giay });
    else opSuKien('tro_lai', { man: duongHienTai(), giay_vang: giay });
  });
}

/*
 * THIẾT BỊ + HỆ ĐIỀU HÀNH (01.12.2026, chủ dự án: "thống kê cả thiết bị, hệ điều hành"). OpenPanel tự đọc User-Agent nhưng:
 * iPhone chỉ ra "iPhone" (không đời máy); Android Chrome GIẤU máy → ghi "K", "Android 10", nhận nhầm tablet. Nên gửi kèm
 * MỌI sự kiện: `hang`, `thiet_bi` (tên dễ đọc — iPhone đổi mã "iPhone15,3" → "iPhone 14 Pro Max"), `ma_may` (mã gốc),
 * `hdh`, `ban_hdh`. App: @capacitor/device; web Chromium: userAgentData (high entropy); Safari web: chỉ có User-Agent.
 */
const IPHONE: Record<string, string> = {
  'iPhone12,1': 'iPhone 11', 'iPhone12,3': 'iPhone 11 Pro', 'iPhone12,5': 'iPhone 11 Pro Max', 'iPhone12,8': 'iPhone SE 2',
  'iPhone13,1': 'iPhone 12 mini', 'iPhone13,2': 'iPhone 12', 'iPhone13,3': 'iPhone 12 Pro', 'iPhone13,4': 'iPhone 12 Pro Max',
  'iPhone14,4': 'iPhone 13 mini', 'iPhone14,5': 'iPhone 13', 'iPhone14,2': 'iPhone 13 Pro', 'iPhone14,3': 'iPhone 13 Pro Max',
  'iPhone14,6': 'iPhone SE 3', 'iPhone14,7': 'iPhone 14', 'iPhone14,8': 'iPhone 14 Plus', 'iPhone15,2': 'iPhone 14 Pro',
  'iPhone15,3': 'iPhone 14 Pro Max', 'iPhone15,4': 'iPhone 15', 'iPhone15,5': 'iPhone 15 Plus', 'iPhone16,1': 'iPhone 15 Pro',
  'iPhone16,2': 'iPhone 15 Pro Max', 'iPhone17,3': 'iPhone 16', 'iPhone17,4': 'iPhone 16 Plus', 'iPhone17,1': 'iPhone 16 Pro',
  'iPhone17,2': 'iPhone 16 Pro Max', 'iPhone17,5': 'iPhone 16e', 'iPhone18,1': 'iPhone 17 Pro', 'iPhone18,2': 'iPhone 17 Pro Max',
  'iPhone18,3': 'iPhone 17', 'iPhone18,4': 'iPhone Air'
};
export function tenMay(ma: string): string {
  return IPHONE[ma] ?? (/^iPad/.test(ma) ? 'iPad' : ma);
}
/** Thêm thuộc tính vào MỌI sự kiện sau đó + gửi lại hồ sơ (gọi khi đọc xong thông tin máy — bất đồng bộ). */
export function opThemChung(them: ThamSo): void {
  const sach: ThamSo = {};
  for (const [k, v] of Object.entries(them)) if (v !== undefined && v !== '') sach[k] = v;
  if (cfg) Object.assign(cfg.chung, sach); else Object.assign(chungCho, sach);
  tenDaGui = '';
  guiTen();
}
const chungCho: ThamSo = {};

/** Chỉ cho test. */
export function _datLaiOp(): void {
  cfg = null; maNguoi = null; cho.length = 0; opDem.goi = opDem.xong = opDem.loi = 0; tenCong = null; tenDaGui = ''; pidChot = null; doiMa = false; clearTimeout(henMa); choMa.length = 0; for (const k of Object.keys(hoSoThem)) delete hoSoThem[k];
  manGoc = buocMenu = duongCuoi = ''; soBam = 0;
}
