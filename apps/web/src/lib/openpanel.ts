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

function profileId(): string | undefined {
  if (!cfg?.maMay) return undefined;           // châu Âu
  return maNguoi ?? `m${cfg.maMay}`;
}

function gui(ten: string, thamSo: ThamSo): void {
  if (!cfg) return;
  opDem.goi++;
  const properties: ThamSo = { ...cfg.chung };
  for (const [k, v] of Object.entries(thamSo)) if (v !== undefined) properties[k] = v;
  const body = JSON.stringify({ type: 'track', payload: { name: ten, properties, profileId: profileId() } });
  try {
    (cfg.gui ?? guiMacDinh)(body).then(() => { opDem.xong++; }, () => { opDem.loi++; });
  } catch { opDem.loi++; }
}

/** Bật (lib/phan-tich gọi sau khi qua các chốt chặn test/dev/webdriver). Gửi `screen_view` mở đầu rồi gửi bù hàng chờ. */
export function batOp(c: CauHinhOp): void {
  if (cfg) return;
  cfg = c;
  gui('screen_view', { __path: c.duong, ...(c.nguon ? { __referrer: c.nguon } : {}) });
  for (const [ten, thamSo] of cho.splice(0)) gui(ten, thamSo);
}

export function opSuKien(ten: string, thamSo: ThamSo = {}): void {
  if (!cfg) { if (cho.length < CHO_TOI_DA) cho.push([ten, thamSo]); return; }
  gui(ten, thamSo);
}

/** Mã người chơi ẩn danh (cùng giá trị gửi GA làm user_id). null = bỏ. */
export function opNguoi(ma: string | null): void {
  maNguoi = ma;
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
      opSuKien('bam_nut', { man: duongHienTai(), ...maNut(el) });
    } catch { /* không bao giờ làm hỏng game */ }
  }, { capture: true, passive: true });
  document.addEventListener('visibilitychange', () => {
    const giay = Math.round((Date.now() - luocHien) / 1000);
    luocHien = Date.now();
    if (document.hidden) opSuKien('ve_nen', { man: duongHienTai(), giay_choi: giay });
    else opSuKien('tro_lai', { man: duongHienTai(), giay_vang: giay });
  });
}

/** Chỉ cho test. */
export function _datLaiOp(): void {
  cfg = null; maNguoi = null; cho.length = 0; opDem.goi = opDem.xong = opDem.loi = 0;
  manGoc = buocMenu = duongCuoi = ''; soBam = 0;
}
