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

/** Chỉ cho test. */
export function _datLaiOp(): void { cfg = null; maNguoi = null; cho.length = 0; opDem.goi = opDem.xong = opDem.loi = 0; }
