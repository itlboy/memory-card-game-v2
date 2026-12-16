import { maNuoc, matHoSo, mauHoSo, tenAnToan, type PublicRoom } from '@mm/engine';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Duplex } from 'node:stream';
import { createHash, randomBytes } from 'node:crypto';
import { WebSocketServer, type WebSocket } from 'ws';
import { moThiDau, tdMoi, type GhiTd, type TdNguoi, type ThiDau } from './thidau.js';
import { moXemVan, type KhoVan, type PhatSong, type XemVan } from './xem-van.js';

/**
 * SẢNH — MỜI NGƯỜI ĐANG ONLINE VÀO PHÒNG CHỜ (21.11.2026, mockup duyệt
 * https://claude.ai/artifact/GGvThzwyg8EtsVTE6p7YpU mục 3). CHỈ Ở BẢN NODE, lớp phủ như tài khoản/thông báo:
 * bản Cloudflare không có → `/ws/sanh` bị từ chối, `/api/sanh/*` 404, client giấu nút.
 *
 * Ai MỜI ĐƯỢC (chủ dự án): người đang mở app và KHÔNG ở phòng chờ / ván online nào — đang ở trang chủ hay
 * đang chơi offline đều được. App giữ MỘT kết nối nhẹ tới `/ws/sanh` lúc đó (vào nền / vào phòng là đóng).
 * Server đặt `sid` ngẫu nhiên cho mỗi kết nối — KHÔNG dùng mã máy (`cid`) hay token, nên danh sách lộ ra
 * cho chủ phòng không chứa định danh bền nào. Chỉ nằm trong RAM, không ghi DB.
 *
 * CHỐNG LÀM PHIỀN (giữ chặt — dễ bị coi là spam):
 *  - chỉ CHỦ PHÒNG của phòng đang CHỜ và CÒN CHỖ mới xem danh sách / mời (xác thực bằng mã phòng + token);
 *  - mỗi người chỉ có MỘT lời mời đang treo; lời mời hết hạn sau `HAN_MOI_MS`;
 *  - cùng phòng mời lại cùng người phải chờ `CACH_MOI_LAI_MS`; bị "Để sau" là khoá hẳn với phòng đó;
 *  - mỗi phòng tối đa `MOI_MOI_PHUT` lời mời một phút.
 */
export const HAN_MOI_MS = 20_000;
export const CACH_MOI_LAI_MS = 2 * 60_000;
export const MOI_MOI_PHUT = 8;
export const TOI_DA_DS = 30;
/** Trần kết nối sảnh — máy 768 MB, mỗi socket rảnh ~ vài chục KB. */
export const TOI_DA_KET_NOI = 3000;
/**
 * Nhịp tim sảnh: máy không trả `pong` qua MỘT nhịp thì bị gỡ. 15 giây (28.11.2026, trước 30): iPhone khoá màn / chuyển app
 * thường KHÔNG đóng socket — với 30 giây, số online trên trang chủ còn đếm họ tới 60 giây sau khi họ đã đi (chủ dự án: "con
 * số online có vẻ hơi chậm"). Mỗi nhịp chỉ là một khung ping vài byte.
 */
const NHIP_TIM_MS = 15_000;
/** Gom các lần vào/ra sảnh trong chừng này rồi mới báo số online mới cho mọi người (`t: 'so'`). */
const GOM_BAO_SO_MS = 1_000;
const KHOA_TU_CHOI_MS = 60 * 60_000;

/**
 * `chu` trang chủ · `choi` đang chơi offline — cả hai MỜI ĐƯỢC. `phong` = đang ở phòng chờ / ván online
 * (21.11.2026, app giữ kết nối cả lúc đó để bảng xếp hạng hiện "Đang chơi"): KHÔNG mời được, không lên danh sách mời.
 */
export type TrangThai = 'chu' | 'choi' | 'phong';
/** `mat`: avatar HỒ SƠ người chơi tự chọn nếu app gửi (`?mat=`, 25.11.2026), không thì sảnh bốc. `mau`: màu hồ sơ, có thì kèm. */
export interface NguoiSanh { sid: string; ten: string; mat: string; mau?: string; tt: TrangThai; qg?: string; /** Mã người chơi mờ. */ ma?: string }
interface KetNoi extends NguoiSanh {
  ws: WebSocket; song: boolean; moi: { id: string; ma: string; het: number } | null;
  /** Danh tính trên bảng xếp hạng (`u:<id>` / `k:<mã băm khách>`) — app gửi sau khi nối, server tự xác minh. */
  ai: string | null;
  /** Phần thi đấu (thidau.ts). */
  td: TdNguoi;
  /** Cho thống kê thi đấu: nền tảng + ngôn ngữ app khai, nước theo header Cloudflare. */
  nt: string; nn: string; nuoc: string;
  /** Bật "Nhận lời mời chơi" (`nm=0` = tắt, kết nối chỉ để thi đấu): tắt thì KHÔNG lên danh sách mời / bảng xếp hạng. */
  nm: boolean;
  /** "Ai đang online" (quản trị, 28.11.2026): lúc nối, hoạt động app khai (`hd`) + lúc đổi, số liệu tài khoản (`tk`). */
  luc: number; hd: Record<string, string | number | boolean> | null; hdLuc: number; tk: Record<string, string | number | boolean> | null;
  /** Đang mở danh sách phòng công khai (app gửi `{ t: 'xemPhong', bat }`) → nhận `{ t: 'phong', rooms }` mỗi khi đổi. */
  xemPhong?: boolean;
  /** Mã PHIÊN APP (`?ph=`, 01.12.2026): ngẫu nhiên mỗi lần mở app, chỉ sống trong sessionStorage — KHÔNG phải mã máy. */
  ph: string;
  /** Đã bị kết nối mới hơn của CÙNG phiên app thay chỗ, đang chờ đóng — không lên danh sách / số đếm nữa. */
  cu?: true;
  /** Xem ván người khác (xem-van.ts): ván mình đang phát · sid ván mình đang xem · mốc thả emoji. */
  vs?: PhatSong; dangXem?: string; em?: number[];
}
/** Một dòng "Ai đang online" của trang quản trị — CHỈ API quản trị đọc. */
export interface DongQuanTri {
  sid: string; ten: string; mat: string; mau?: string; tt: TrangThai; nt: string; nn: string; nuoc: string;
  /** `u` tài khoản Google · `k` khách có mã · null chưa khai. */
  loaiTk: 'u' | 'k' | null; nm: boolean; luc: number; hd: Record<string, string | number | boolean> | null; hdLuc: number;
  tk: Record<string, string | number | boolean> | null;
}
/** Làm sạch gói `hd` / `tk` app gửi: tối đa 12 khoá ngắn, giá trị chữ ≤ 24 / số hữu hạn / bool. */
function sachGoi(v: unknown): Record<string, string | number | boolean> | null {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return null;
  const ra: Record<string, string | number | boolean> = {};
  for (const [k, x] of Object.entries(v as Record<string, unknown>).slice(0, 12)) {
    if (!/^[A-Za-z]{1,8}$/.test(k)) continue;
    if (typeof x === 'number' && Number.isFinite(x)) ra[k] = x;
    else if (typeof x === 'boolean') ra[k] = x;
    else if (typeof x === 'string') ra[k] = x.replace(/[\u0000-\u001f<>]/g, '').slice(0, 24);
  }
  return ra;
}
/** Trạng thái online của một dòng bảng xếp hạng: `sid` chỉ có khi đang rảnh (thách được). */
export interface OnlineBxh { sid?: string; ban: boolean }

/** Thứ sảnh cần biết về một phòng — index.ts đọc từ RoomDO. */
export interface XemPhong {
  status: string;
  hostToken: string;
  host: { ten: string; mat: string; anh?: string; mau?: string; tk?: string };
  nguoi: number;
  /** Số máy trong `nguoi` (thiếu = pod cũ → coi như 0). */
  may?: number;
  toiDa: number;
  soThe: number;
}

export interface Sanh {
  /** Người có danh tính `ai` có đang mở app (và bật nhận lời mời) không — cho bảng xếp hạng. */
  trangThai(ai: string): OnlineBxh | null;
  /** Trả true nếu đây là đường `/ws/sanh` (đã nhận xử lý). */
  nhanUpgrade(req: IncomingMessage, url: URL, socket: Duplex, head: Buffer): boolean;
  /** Trả true nếu đã trả lời request `/api/sanh/*`. */
  xuLyHttp(req: IncomingMessage, res: ServerResponse, url: URL): boolean;
  soKetNoi(): number;
  /** Số NGƯỜI đang online (01.12.2026): một danh tính = một người, bỏ kết nối cũ chờ đóng — số trên ô Chơi online. */
  soNguoi(): number;
  /** Danh tính (`u:<id>` / `k:<mã băm>`) của mọi người đang nối sảnh và bật nhận lời mời — bộ lọc online của bảng xếp hạng. */
  dsAi(): string[];
  /** Mọi kết nối sảnh, đủ chi tiết cho trang quản trị "Ai đang online". */
  dsQuanTri(): DongQuanTri[];
  /** Số liệu thi đấu hiện thời cho `/api/ping`. */
  thiDau(): ReturnType<ThiDau['soLieu']>;
  dong(): void;
  /** Nhiều pod: mất quyền giữ sảnh → đóng mọi kết nối (1012, app tự nối lại và được chuyển sang pod giữ mới). */
  xaKetNoi(): void;
  /** THÁCH ĐẤU TỨC THÌ (11.12.2026): báo `{t:'thach'}` cho mọi kết nối của các danh tính — app tải lại hộp, bật popup ngay. */
  baoThach(ai: string[]): number;
}

const CORS = { 'Access-Control-Allow-Origin': '*', 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' };
function json(res: ServerResponse, body: unknown, status = 200): void { res.writeHead(status, CORS); res.end(JSON.stringify(body)); }

function docBody(req: IncomingMessage): Promise<Record<string, unknown> | null> {
  return new Promise((ok) => {
    let s = '';
    req.setEncoding('utf8');
    req.on('data', (c: string) => { s += c; if (s.length > 2048) { req.destroy(); ok(null); } });
    req.on('end', () => { try { const v = JSON.parse(s) as unknown; ok(v && typeof v === 'object' ? v as Record<string, unknown> : null); } catch { ok(null); } });
    req.on('error', () => ok(null));
  });
}

const docTt = (v: unknown): TrangThai => (v === 'choi' || v === 'phong' ? v : 'chu');
/** Tên ở sảnh (danh sách mời): bỏ ký tự điều khiển, cắt 16, tên bậy → "***" (ten-xau, 28.11.2026). */
const tenSach = (v: unknown): string => tenAnToan(String(v ?? '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 16));

/** Nhịp đọc sổ phòng khi có người đang xem danh sách (ms). */
export const NHIP_PHONG_MS = 1_000;

export function moSanh(opts: {
  /** Nhiều pod: phòng có thể ở pod khác → được phép trả Promise. */
  xemPhong(ma: string): XemPhong | null | Promise<XemPhong | null>; avatars: readonly string[]; now?: () => number;
  /** Xác minh danh tính app gửi lên (phiên đăng nhập / mã khách) → khoá bảng xếp hạng, hoặc null. */
  xacDinh?(khach: unknown, token: unknown): string | null;
  /** Danh tính → mã người chơi mờ (thachdau.ts) — danh sách online / ván đang xem kèm để bấm avatar mở thẻ (16.12.2026). */
  maTk?(ai: string): string | undefined;
  /** Lập phòng thi đấu (thidau.ts) — thiếu thì tính năng thi đấu tắt. */
  taoPhongThiDau?(soThe: number, n: number): Promise<string | null>;
  diemTuanThiDau?(ai: string[]): Promise<Record<string, number>>;
  ghiThiDau?(loai: string, nguoi: { who: string | null; platform: string; lang: string; country: string } | null, duLieu: Record<string, unknown>): void;
  /** Công tắc "Gợi ý thi đấu" đổi trên một máy có đăng ký thông báo đẩy. */
  datPushThiDau?(token: string, bat: boolean): void;
  baoChoThiDau?(ten: string): void;
  /** Danh sách phòng công khai CẢ CỤM (bản `v=2`, có phòng đang chơi) — thiếu thì không đẩy danh sách phòng. */
  dsPhong?(): Promise<PublicRoom[]>;
  /** Xem ván người khác (xem-van.ts) — false thì tắt hẳn (biến môi trường `XEM_VAN=0`). Mặc định bật. */
  xemVan?: boolean;
  /** Kho Redis cho xem ván bằng sự kiện (cum.ts `khoVan`) — đọc lúc dùng; null = chỉ đường ảnh chụp. */
  khoVan?: () => KhoVan | null;
  /** Chờ người chơi mất kết nối bao lâu trước khi báo người xem "đã rời" (test đặt ngắn). */
  xemVanChoMs?: number;
}): Sanh {
  const now = opts.now ?? Date.now;
  const wss = new WebSocketServer({ noServer: true, maxPayload: 16_384 });
  const ketNoi = new Map<string, KetNoi>();
  /** `ma:sid` → mốc được mời lại. */
  const daMoi = new Map<string, number>();
  /** `ma:sid` → hết khoá (người kia bấm Để sau). */
  const tuChoi = new Map<string, number>();
  /** ma → các mốc mời trong phút qua. */
  const nhipPhong = new Map<string, number[]>();
  /** ai → sid của kết nối mới nhất mang danh tính đó (một người mở hai máy: máy sau thắng). */
  const theoAi = new Map<string, string>();

  /** Danh tính ẩn danh cho thống kê: băm `ai` (bền qua các lần mở app) hoặc `sid` khi chưa có danh tính. */
  const ghiTd: GhiTd = (loai, sid, d) => {
    const k = sid ? ketNoi.get(sid) : undefined;
    opts.ghiThiDau?.(loai, k ? { who: createHash('sha256').update(k.ai ?? `s:${k.sid}`).digest('hex').slice(0, 12), platform: k.nt, lang: k.nn, country: k.nuoc } : null, d);
  };
  const td: ThiDau | null = opts.taoPhongThiDau ? moThiDau({
    ketNoi, gui: (k, tin) => gui(k as KetNoi, tin), now,
    taoPhong: opts.taoPhongThiDau, ghi: ghiTd, baoCho: opts.baoChoThiDau, diemTuan: opts.diemTuanThiDau
  }) : null;
  // Nhịp riêng 10 giây cho thi đấu: người chờ hết hạn phải được báo sớm hơn nhịp tim 30 giây
  const nhipTd = setInterval(() => td?.nhip(), 10_000);
  nhipTd.unref?.();

  const nhipTim = setInterval(() => {
    const t = now();
    for (const k of ketNoi.values()) {
      if (!k.song) { try { k.ws.terminate(); } catch { /* đã đóng */ } continue; }
      k.song = false;
      try { k.ws.ping(); } catch { /* đã đóng */ }
    }
    for (const [k, v] of daMoi) if (v <= t) daMoi.delete(k);
    for (const [k, v] of tuChoi) if (v <= t) tuChoi.delete(k);
    for (const [k, v] of nhipPhong) { const c = v.filter((x) => x > t - 60_000); if (c.length) nhipPhong.set(k, c); else nhipPhong.delete(k); }
  }, NHIP_TIM_MS);
  nhipTim.unref?.();

  /*
   * MỘT NGƯỜI = MỘT DÒNG (01.12.2026, chủ dự án gửi ảnh: "đôi khi lỗi 2 Kiên" — bảng "Đang online · 2" của chủ phòng có
   * CHÍNH MÌNH hai lần: "Kiên béo · Ở trang chủ" kèm nút Mời, và "Kiên béo · Bạn · Đang chơi online"). Nguyên nhân: iPhone
   * vào nền / đổi mạng (5G) thì app đóng socket sảnh nhưng khung đóng không tới server; mở lại app là nối kết nối MỚI, còn
   * kết nối cũ nằm lại tới khi nhịp tim gỡ (15–30 giây) — danh sách và số đếm lại tính THEO KẾT NỐI nên ra hai dòng.
   * Hai lớp chặn:
   *  - cùng PHIÊN APP (`ph` — app sinh ngẫu nhiên, giữ trong sessionStorage, nên mở lại / tải lại trang vẫn cùng mã): nối
   *    mới là đóng hẳn kết nối cũ (chắc chắn cùng một máy, cùng một app);
   *  - cùng DANH TÍNH (`ai`) mà khác phiên (một người mở hai máy, hay app bị tắt hẳn rồi mở lại): KHÔNG đóng (có thể là hai
   *    máy thật), chỉ ẩn bản cũ khỏi danh sách mời / số đếm / trang quản trị — máy sau thắng như `theoAi`.
   */
  function hien(k: KetNoi): boolean { return !k.cu && !(k.ai && theoAi.get(k.ai) !== k.sid); }
  function soNguoi(): number { let n = 0; for (const k of ketNoi.values()) if (hien(k)) n++; return n; }
  /** `ai` mất kết nối đại diện (đóng / đổi danh tính): nhường cho kết nối mới nhất còn lại cùng danh tính, nếu có. */
  function nhuongAi(ai: string, boSid: string): void {
    if (theoAi.get(ai) !== boSid) return;
    theoAi.delete(ai);
    let moiNhat: KetNoi | undefined;
    for (const x of ketNoi.values()) if (x.sid !== boSid && !x.cu && x.ai === ai && (!moiNhat || x.luc >= moiNhat.luc)) moiNhat = x;
    if (moiNhat) theoAi.set(ai, moiNhat.sid);
  }

  function gui(k: KetNoi, tin: unknown): void { try { k.ws.send(JSON.stringify(tin)); } catch { /* đã đóng */ } }
  function baoThach(ai: string[]): number {
    if (!ai.length) return 0;
    const can = new Set(ai);
    let n = 0;
    for (const k of ketNoi.values()) if (k.ai && can.has(k.ai)) { gui(k, { t: 'thach' }); n++; }
    return n;
  }
  const xv: XemVan | null = opts.xemVan === false ? null : moXemVan({
    ketNoi, gui, hien, now, kho: opts.khoVan, choMatMs: opts.xemVanChoMs,
    guiTho: (k, tin) => { try { k.ws.send(tin); } catch { /* đã đóng */ } }
  });

  /*
   * SỐ ONLINE ĐẨY NGAY (28.11.2026, chủ dự án: "con số online ở trang chủ… có vẻ hơi chậm"). Trước đây trang chủ chỉ HỎI
   * `/api/rooms/public` mỗi 20 giây. Nay ai vào / ra sảnh là server báo `{ t: 'so', tong }` cho MỌI máy đang nối sảnh (gom
   * `GOM_BAO_SO_MS` để một đợt nhiều người vào chỉ thành một tin). Lần hỏi 20 giây vẫn giữ làm dự phòng. Client cũ bỏ qua
   * tin lạ (`onmessage` chỉ xử lý `chao`/`moi`/thi đấu).
   */
  /*
   * DANH SÁCH PHÒNG ĐẨY QUA SẢNH (29.11.2026, chủ dự án: "phòng online vẫn dùng cơ chế load định kỳ cũ do trước dùng CF
   * worker — chuyển sang websocket để load realtime"). App đang mở danh sách phòng thì khai `xemPhong`; còn ai xem thì mỗi
   * `NHIP_PHONG_MS` server đọc sổ phòng CẢ CỤM (Redis — phòng nằm ở pod nào cũng thấy) và CHỈ gửi khi danh sách đổi. Không
   * ai xem thì thôi đọc. App cũ không khai `xemPhong` → vẫn hỏi `/api/rooms/public` như trước.
   */
  let phongDaBao: PublicRoom[] | null = null;
  let phongJson = '';
  let nhipPhong2: ReturnType<typeof setInterval> | undefined;
  let dangDocPhong = false;
  async function docPhong(): Promise<void> {
    if (!opts.dsPhong || dangDocPhong) return;
    dangDocPhong = true;
    try {
      const ds = await opts.dsPhong();
      const j = JSON.stringify(ds);
      if (j === phongJson) return;
      phongJson = j; phongDaBao = ds;
      const tin = JSON.stringify({ t: 'phong', rooms: ds });
      for (const k of ketNoi.values()) if (k.xemPhong) { try { k.ws.send(tin); } catch { /* đã đóng */ } }
    } catch { /* Redis chập chờn: nhịp sau đọc lại */ } finally { dangDocPhong = false; }
  }
  function xetDayPhong(ngay = false): void {
    const coNguoiXem = [...ketNoi.values()].some((k) => k.xemPhong);
    if (coNguoiXem && !nhipPhong2) {
      nhipPhong2 = setInterval(() => { void docPhong(); }, NHIP_PHONG_MS);
      nhipPhong2.unref?.();
    } else if (!coNguoiXem && nhipPhong2) {
      clearInterval(nhipPhong2); nhipPhong2 = undefined;
      phongDaBao = null; phongJson = '';   // lần sau có người xem: đọc lại từ đầu, gửi đủ
    }
    if (coNguoiXem && ngay) void docPhong();
  }

  let henSo: ReturnType<typeof setTimeout> | undefined;
  let soDaBao = -1;
  function baoSo(): void {
    if (henSo) return;
    henSo = setTimeout(() => {
      henSo = undefined;
      const tong = soNguoi();
      if (tong === soDaBao) return;
      soDaBao = tong;
      for (const k of ketNoi.values()) gui(k, { t: 'so', tong });
    }, GOM_BAO_SO_MS);
    henSo.unref?.();
  }

  function moiKetNoi(ws: WebSocket, url: URL, nuoc = ''): void {
    const sid = randomBytes(5).toString('hex');
    const k: KetNoi = {
      sid, ws, song: true, moi: null, ai: null, td: tdMoi(url.searchParams.get('td') === '1', url.searchParams.get('mot') === '1'),
      nt: String(url.searchParams.get('nt') ?? '').slice(0, 8), nn: String(url.searchParams.get('nn') ?? '').slice(0, 8), nuoc, nm: url.searchParams.get('nm') !== '0',
      ten: tenSach(url.searchParams.get('ten')),
      // HỒ SƠ NGƯỜI CHƠI (25.11.2026, chủ dự án gửi ảnh danh sách "Đang online": mặt sảnh bốc ngẫu nhiên, không phải con
      // vật + màu người đó chọn). Chỉ nhận giá trị trong danh sách chung (engine ho-so.ts); app cũ không gửi → bốc như cũ.
      mat: matHoSo(url.searchParams.get('mat')) ?? opts.avatars[randomBytes(1)[0]! % opts.avatars.length] ?? '🙂',
      ...(mauHoSo(url.searchParams.get('mau')) ? { mau: mauHoSo(url.searchParams.get('mau')) } : {}),
      // Cờ ở danh sách "Đang online" (11.12.2026): nước từ header Cloudflare, app tắt "Hiện cờ nước tôi" thì gửi `anco=1`.
      ...(url.searchParams.get('anco') !== '1' && maNuoc(nuoc) ? { qg: maNuoc(nuoc) } : {}),
      tt: docTt(url.searchParams.get('tt')),
      luc: now(), hd: null, hdLuc: now(), tk: null,
      ph: /^[A-Za-z0-9]{8,32}$/.test(url.searchParams.get('ph') ?? '') ? url.searchParams.get('ph')! : ''
    };
    // Cùng phiên app nối lại: kết nối cũ chắc chắn đã bỏ (app chỉ giữ MỘT socket) — đóng hẳn, ẩn ngay khỏi danh sách/đếm
    if (k.ph) {
      for (const x of ketNoi.values()) {
        if (x.ph !== k.ph || x.cu) continue;
        x.cu = true;
        if (x.ai) nhuongAi(x.ai, x.sid);
        try { x.ws.terminate(); } catch { /* đã đóng */ }
      }
    }
    ketNoi.set(sid, k);
    ws.on('pong', () => { k.song = true; });
    // td.roi TRƯỚC khi gỡ khỏi `ketNoi`: thống kê còn tra được người này
    ws.on('close', () => { td?.roi(k); xv?.roi(k); ketNoi.delete(sid); xetDayPhong(); if (k.ai) nhuongAi(k.ai, sid); baoSo(); });
    ws.on('error', () => { /* close theo sau */ });
    ws.on('message', (raw) => {
      k.song = true;
      let m: Record<string, unknown>;
      // Gói lớn (tới 16 KB) CHỈ dành cho bàn chơi phát cho người xem; mọi tin khác vẫn giữ trần 1 KB như trước
      const dai = (raw as Buffer).length ?? String(raw).length;
      try { m = JSON.parse(String(raw)) as Record<string, unknown>; } catch { return; }
      if (dai > 1024 && m.t !== 'vsBan' && m.t !== 'vsDau' && m.t !== 'vsSk' && m.t !== 'vsKq') return;
      // NHỊP TIM PHÍA APP (04.12.2026): app gửi `p` mỗi 10 s, không nghe lại trong 25 s là tự nối lại (mạng chết im)
      if (m.t === 'p') { gui(k, { t: 'p' }); return; }
      if (xv?.tin(k, m)) return;
      if (m.t === 'gy' && typeof m.tb === 'string' && /^[A-Za-z0-9:_-]{20,250}$/.test(m.tb)) opts.datPushThiDau?.(m.tb, m.bat !== false);
      if (td?.tin(k, m)) return;
      if (m.t === 'tt') { k.tt = docTt(m.tt); k.td.mot = m.mot === true; td?.xet(); }
      else if (m.t === 'ai') {
        // Danh tính KHÔNG đi trên URL (log) — gửi trong tin nhắn, server xác minh (phiên ký / băm mã khách)
        const ai = opts.xacDinh?.(m.khach, m.token) ?? null;
        const cu = k.ai;
        k.ai = ai;
        const mtk = ai ? opts.maTk?.(ai) : undefined;
        if (mtk) k.ma = mtk; else delete k.ma;
        if (cu && cu !== ai) nhuongAi(cu, sid);
        if (ai && !k.cu) theoAi.set(ai, sid);
        baoSo();   // danh tính trùng người khác đang nối (máy cũ của chính họ) → số người đổi
      }
      else if (m.t === 'ten') {
        // Đổi tên / hồ sơ khi đang nối (29.11.2026: người mới nối sảnh TRƯỚC khi điền hồ sơ → admin giữ mãi tên tự sinh + mặt bốc)
        k.ten = tenSach(m.ten);
        const mat = matHoSo(m.mat), mau = mauHoSo(m.mau);
        if (mat) k.mat = mat;
        if (mau) k.mau = mau;
        xv?.doi();
      }
      else if (m.t === 'hd') {
        const hd = sachGoi(m.hd);
        if (JSON.stringify(hd) !== JSON.stringify(k.hd)) { k.hd = hd; k.hdLuc = now(); xv?.doi(); }
        k.tk = sachGoi(m.tk);
      }
      else if (m.t === 'xemPhong') {
        k.xemPhong = m.bat === true;
        if (k.xemPhong && phongDaBao !== null) gui(k, { t: 'phong', rooms: phongDaBao });   // có sẵn bản mới nhất: gửi ngay
        if (k.xemPhong) xv?.guiDs(k);   // ván một mình đang phát (xem-van.ts)
        xetDayPhong(true);
      }
      else if (m.t === 'tuChoi' && k.moi && m.id === k.moi.id) {
        tuChoi.set(`${k.moi.ma}:${sid}`, now() + KHOA_TU_CHOI_MS);
        k.moi = null;
      } else if (m.t === 'nhan' && k.moi && m.id === k.moi.id) k.moi = null;
    });
    gui(k, { t: 'chao', sid, han: HAN_MOI_MS, tong: soNguoi(), ...(td ? { td: 1 } : {}), ...(xv ? { xv: 1, ...(xv.coSk() ? { xvSk: 1 } : {}) } : {}), hb: 1 });
    baoSo();
    td?.xet();
  }

  /** Xác thực chủ phòng: phòng còn chờ + token đúng của chủ phòng. */
  async function xacThuc(req: IncomingMessage, res: ServerResponse): Promise<{ ma: string; p: XemPhong; b: Record<string, unknown> } | null> {
    const b = await docBody(req);
    const ma = String(b?.ma ?? '');
    const token = String(b?.token ?? '');
    if (!b || !/^\d{6}$/.test(ma) || !token) { json(res, { loi: 'sai' }, 400); return null; }
    const p = await opts.xemPhong(ma);
    if (!p || p.hostToken !== token) { json(res, { loi: 'khongPhaiChu' }, 403); return null; }
    return { ma, p, b };
  }

  type DongDs = NguoiSanh & { daMoi?: number; choMoi?: number; tuChoi?: true; may?: true };
  /*
   * DANH SÁCH KHỚP SỐ BÊN NGOÀI (27.11.2026, chủ dự án: bảng mời "không hiện tôi, không hiện người đang chơi online… số liệu
   * bên ngoài và ở đây rất không đúng; ai đang chơi thì báo đang chơi online, không mời được"). Client mới (`v: 2`) nhận CẢ người
   * đang ở phòng / ván online (`tt: 'phong'`, kể cả chủ phòng đang hỏi — client tự nhận ra mình bằng `sid` của lời chào), còn
   * người tắt "Nhận lời mời" chỉ được ĐẾM (`an`) — không lộ tên. Tổng = `tong` = số trên ô Chơi online. Client cũ giữ bản lọc
   * cũ (họ không biết vẽ dòng không mời được).
   */
  function dsCho(ma: string, coPhong = false, toi?: KetNoi): DongDs[] {
    const t = now();
    const ra: DongDs[] = [];
    // `toi` = kết nối sảnh của chính chủ phòng (app gửi `sid` của lời chào, 01.12.2026): bản khác của CHÍNH MÌNH (cùng
    // phiên app / cùng danh tính) không bao giờ lên danh sách — tránh nút Mời mời chính mình
    const laMinh = (k: KetNoi): boolean => !!toi && k !== toi && ((!!toi.ph && k.ph === toi.ph) || (!!toi.ai && k.ai === toi.ai));
    for (const k of ketNoi.values()) {
      if (!hien(k) || laMinh(k) || !k.nm || (k.tt === 'phong' && !coPhong)) continue;
      const khoa = `${ma}:${k.sid}`;
      const d = daMoi.get(khoa);
      ra.push({
        sid: k.sid, ten: k.ten, mat: k.mat, ...(k.mau ? { mau: k.mau } : {}), ...(k.qg ? { qg: k.qg } : {}), ...(k.ma ? { ma: k.ma } : {}), tt: k.tt,
        // Đang ở phòng online CHỈ có mình với máy (app khai `choi`, hd ở màn online — 02.12.2026): nhãn "đấu máy online"
        ...(k.tt === 'choi' && k.hd?.l === 'online' ? { may: true as const } : {}),
        ...(d && d > t && k.moi?.ma === ma && k.moi.het > t ? { daMoi: k.moi.het - t } : {}),
        // Còn bao lâu mới mời lại được (vạch đếm ngược trên nút Mời — chủ dự án 21.11.2026)
        ...(d && d > t ? { choMoi: d - t } : {}),
        ...((tuChoi.get(khoa) ?? 0) > t ? { tuChoi: true as const } : {})
      });
    }
    // Người rảnh ở trang chủ lên trước, rồi người đang chơi offline, người đang chơi online (không mời được) cuối
    const thu = { chu: 0, choi: 1, phong: 2 } as const;
    return ra.sort((a, b) => thu[a.tt] - thu[b.tt]).slice(0, TOI_DA_DS);
  }

  return {
    baoThach,
    nhanUpgrade(req, url, socket, head) {
      if (url.pathname !== '/ws/sanh') return false;
      if (ketNoi.size >= TOI_DA_KET_NOI) { socket.destroy(); return true; }
      const nuoc = String(req.headers['cf-ipcountry'] ?? '').replace(/[^A-Za-z]/g, '').slice(0, 2).toUpperCase();
      wss.handleUpgrade(req, socket, head, (ws) => moiKetNoi(ws, url, nuoc));
      return true;
    },
    xuLyHttp(req, res, url) {
      if (!url.pathname.startsWith('/api/sanh/')) return false;
      if (req.method !== 'POST') { json(res, { loi: 'phuongThuc' }, 405); return true; }
      // Pod khác (nơi nhận /api/thach) nhờ pod giữ sảnh báo. Chỉ là tin "hộp đổi, tải lại" — không mang dữ liệu, gọi bừa cũng vô hại.
      if (url.pathname === '/api/sanh/bao-thach') {
        void docBody(req).then((b) => {
          const ds = Array.isArray(b?.ai) ? (b!.ai as unknown[]).filter((x): x is string => typeof x === 'string' && /^[uk]:[\w-]{1,80}$/.test(x)).slice(0, 20) : [];
          json(res, { ok: true, n: baoThach(ds) });
        });
        return true;
      }
      if (url.pathname === '/api/sanh/ds') {
        void xacThuc(req, res).then((x) => {
          if (!x) return;
          const v2 = Number(x.b.v) >= 2;
          const ds = x.p.status === 'lobby' ? dsCho(x.ma, v2, ketNoi.get(String(x.b.toi ?? ''))) : [];
          const an = [...ketNoi.values()].filter((k) => hien(k) && !k.nm).length;
          json(res, { ds, tong: soNguoi(), ...(v2 ? { an } : {}), han: HAN_MOI_MS, cach: CACH_MOI_LAI_MS });
        });
        return true;
      }
      /*
       * DANH SÁCH NGƯỜI ONLINE TỪ SẢNH, CHƯA CÓ PHÒNG (02.12.2026, chủ dự án: "bấm mời thì hiện danh sách người chơi để mời, bấm mời
       * ai đó mới tạo phòng và gửi lời mời"). Chỉ máy ĐANG NỐI SẢNH (`toi` = sid lời chào) gọi được — cùng danh sách như bảng mời
       * trong phòng (người tắt nhận lời mời chỉ được đếm). Mời thật vẫn qua /api/sanh/moi sau khi app tạo phòng.
       */
      if (url.pathname === '/api/sanh/ds-sanh') {
        void docBody(req).then((b) => {
          const toi = ketNoi.get(String(b?.toi ?? ''));
          if (!toi) { json(res, { loi: 'khongCo' }, 403); return; }
          const ds = dsCho('', true, toi);
          const an = [...ketNoi.values()].filter((k) => hien(k) && !k.nm).length;
          json(res, { ds, tong: soNguoi(), an, han: HAN_MOI_MS, cach: CACH_MOI_LAI_MS });
        });
        return true;
      }
      if (url.pathname === '/api/sanh/moi') {
        void xacThuc(req, res).then((x) => {
          if (!x) return;
          const { ma, p, b } = x;
          const t = now();
          if (p.status !== 'lobby') { json(res, { loi: 'dangChoi' }); return; }
          // Chỉ mời khi phòng có ĐÚNG 1 người thật (chủ phòng); kín ghế vì máy vẫn mời được — người vào thế chỗ máy (room.ts)
          const may = p.may ?? 0;
          if (p.nguoi - may >= 2) { json(res, { loi: 'duNguoi' }); return; }
          if (p.nguoi >= p.toiDa && may === 0) { json(res, { loi: 'day' }); return; }
          const k = ketNoi.get(String(b.sid ?? ''));
          if (!k || !k.nm || k.cu) { json(res, { loi: 'khongCo' }); return; }
          if (k.tt === 'phong') { json(res, { loi: 'banPhong' }); return; }
          const khoa = `${ma}:${k.sid}`;
          if ((tuChoi.get(khoa) ?? 0) > t) { json(res, { loi: 'tuChoi' }); return; }
          if ((daMoi.get(khoa) ?? 0) > t) { json(res, { loi: 'vuaMoi', con: (daMoi.get(khoa) ?? t) - t }); return; }
          if (k.moi && k.moi.het > t) { json(res, { loi: 'banMoi' }); return; }
          const nhip = (nhipPhong.get(ma) ?? []).filter((x2) => x2 > t - 60_000);
          if (nhip.length >= MOI_MOI_PHUT) { json(res, { loi: 'nhieuQua' }); return; }
          nhip.push(t); nhipPhong.set(ma, nhip);
          const id = randomBytes(4).toString('hex');
          k.moi = { id, ma, het: t + HAN_MOI_MS };
          daMoi.set(khoa, t + CACH_MOI_LAI_MS);
          // `thach`: lời mời từ nút "Thách" ở bảng xếp hạng — chỉ đổi chữ trên thẻ, luật chống làm phiền y hệt
          gui(k, { t: 'moi', id, ma, han: HAN_MOI_MS, tu: p.host, nguoi: p.nguoi, toiDa: p.toiDa, soThe: p.soThe, ...(b.thach === true ? { thach: true } : {}) });
          json(res, { ok: true, han: HAN_MOI_MS, cach: CACH_MOI_LAI_MS });
        });
        return true;
      }
      json(res, { loi: 'khongCo' }, 404);
      return true;
    },
    soKetNoi: () => ketNoi.size,
    soNguoi,
    // Cả người tắt nhận lời mời (29.11.2026): vẫn lên tab Online của bảng xếp hạng, nhãn "không nhận lời mời", không nút Thách
    dsAi: () => [...theoAi.keys()],
    dsQuanTri: () => [...ketNoi.values()].filter(hien).map((k) => ({
      sid: k.sid, ten: k.ten, mat: k.mat, ...(k.mau ? { mau: k.mau } : {}), tt: k.tt, nt: k.nt, nn: k.nn, nuoc: k.nuoc,
      loaiTk: k.ai?.startsWith('u:') ? 'u' as const : k.ai?.startsWith('k:') ? 'k' as const : null,
      nm: k.nm, luc: k.luc, hd: k.hd, hdLuc: k.hdLuc, tk: k.tk
    })).sort((a, b) => a.luc - b.luc),
    thiDau: () => td?.soLieu() ?? { cho: 0, tran: 0, dot: false },
    trangThai(ai) {
      const sid = theoAi.get(ai);
      const k = sid ? ketNoi.get(sid) : undefined;
      if (!k) return null;
      // Tắt nhận lời mời: KHÔNG trả sid (không ai thách được), gắn `km` để app hiện nhãn
      if (!k.nm) return { ban: k.tt === 'phong', km: true };
      return k.tt === 'phong' ? { ban: true } : { sid: k.sid, ban: false };
    },
    xaKetNoi() {
      for (const k of ketNoi.values()) { try { k.ws.close(1012, 'restart'); } catch { /* đã đóng */ } }
    },
    dong() {
      clearInterval(nhipTim); clearInterval(nhipTd); clearInterval(nhipPhong2); td?.dong(); xv?.dong();
      for (const k of ketNoi.values()) { try { k.ws.close(1012, 'restart'); } catch { /* đã đóng */ } }
    }
  };
}
