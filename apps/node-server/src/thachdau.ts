import { createCipheriv, createDecipheriv, createHash, createHmac } from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Pool, PoolConnection, ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { THACH, cauHinhThachDuoc, phatLaiThach, soTheThachDuoc, vanGuiDuoc, phiMoiNguoi, soThach, xuThang, type GameConfig, type KhoiDauVan, type NuocVan } from '@mm/engine';
import { dauTuan, type CuaSoTuan, type DongNguoi, type HoSoNguoi } from './taikhoan.js';

/**
 * LỊCH SỬ VÁN + THÁCH ĐẤU BẰNG BẢN GHI (10.12.2026, chủ dự án duyệt mockup https://claude.ai/artifact/4RifJp5huH7JDz6kMaUsa6,
 * link thách https://claude.ai/artifact/7MvcYN1vie1QrWoMfbcWJn). App làm sau cờ DEBUG trước; server ghi cho mọi người từ đầu.
 *
 * LƯU VÁN: app gửi gói khởi đầu (seed + luật) + nhật ký nước (packages/engine phat-lai.ts) khi ván xong. Server PHÁT LẠI bằng
 * engine (`phatLaiThach`) để lấy xu / thời gian / lượt — KHÔNG tin số máy gửi. Giữ `VAN_GIU` ván mỗi người, `VAN_NGAY` ngày.
 *
 * THÁCH ĐẤU: người thách chơi một ván rồi gửi tới 1–3 người trong 10 người gần mình trên bảng TUẦN (`cuaSoTuan`), hoặc tạo
 * LINK (ai mở cũng chơi, 7 ngày, ≤ 50 người). Người nhận chơi ĐÚNG bàn đó (cùng seed + luật), server so bằng `soThach`
 * (nhiều xu hơn thắng). Hạn mức: `THACH.NGUOI_NGAY` NGƯỜI mỗi ngày theo NGÀY MÁY người thách (`ngay`) — đếm người, một link = 1
 * (10.12.2026, mockup https://claude.ai/artifact/AuLZiaQMo6Hg6DsokRZ3xk). TẠM THỜI thách được MỌI người (chủ dự án 10.12: "chưa
 * giới hạn 10 người") — danh sách 10 người gần hạng chỉ còn là gợi ý; `tk` giải ngược được nên bảng xếp hạng cũng gắn được.
 * XU: phí trừ ở máy (tieuXu 'thach'); thưởng/hoàn do server QUYẾT (`/api/thach/thuong` đánh dấu đã nhận trong cùng câu
 * UPDATE → hai máy hỏi cùng lúc chỉ một máy nhận), app cộng + ghi sổ thưởng tài khoản như hộp quà.
 *
 * Danh tính = `u:<id>` / `k:<guest_hash>` (`aiTu`, như sảnh/hộp quà). Danh sách người thách được trả kèm `tk` = danh tính MÃ HOÁ
 * AES-GCM bằng khoá server (không lộ guest_hash, máy không giả được); lúc tạo, server giải `tk` ra danh tính.
 */
export const VAN_GIU = 200;
/** Số người tối đa một lần khi DEBUG. Debug chỉ mở cho danh tính QUẢN TRỊ (`laQuanTri`, env THACH_ADMIN) — trước 12.12.2026 là mã
 *  '1412' nằm trong gói web, ai đọc gói cũng bỏ được hạn mức (rà soát trước khi công khai). */
export const DEBUG_NGUOI = 20;
/** Debug: danh sách gợi ý lấy cả bảng tuần, tối đa ngần này người. */
export const DEBUG_BANG = 300;
export const VAN_NGAY = 30;
const THAN_TOI_DA = 400 * 1024;
const KIEU_VAN = ['nhanh', 'cd', 'may', 'ttn', 'thach', 'khac'] as const;
type KieuVan = typeof KIEU_VAN[number];

export interface ThachDauDeps {
  pool: Pool | null;
  aiTu: (khach: unknown, token: unknown) => string | null;
  cuaSoTuan: (ai: string, now: number, n?: number) => Promise<CuaSoTuan | null>;
  timTen?: (q: string) => Promise<CuaSoTuan['ds']>;
  thongTin: (ai: string[]) => Promise<Record<string, DongNguoi>>;
  /** Thẻ người chơi trên bảng xếp hạng (taikhoan.ts `hoSo`). */
  hoSo?: (ai: string, now: number) => Promise<HoSoNguoi | null>;
  bimat: string;
  now?: () => number;
  /** Báo push cho người được thách (thongbao.ts `thachMoi`). */
  baoThach?: (ai: string[], ten: string) => void;
  /** Người nhận vừa đấu xong lời thách của `tuAi` — push báo người thách (11.12.2026). `ket` theo phía người thách. */
  baoKet?: (tuAi: string, ten: string, ket: 1 | 0 | -1) => void;
  /** Danh tính được dùng quyền debug (bỏ hạn lượt, ≤ DEBUG_NGUOI người, cả bảng tuần). Không có = không ai. */
  laQuanTri?: (ai: string) => boolean;
}
/** Danh sách quản trị từ env THACH_ADMIN: các danh tính `u:<id>` / `k:<guest_hash>` cách nhau dấu phẩy. */
export function quanTriTuEnv(v: string | undefined): (ai: string) => boolean {
  const ds = new Set((v ?? '').split(',').map((x) => x.trim()).filter(Boolean));
  return (ai) => ds.has(ai);
}
/** GIỚI HẠN TẦN SUẤT mỗi IP (12.12.2026, rà soát): /api/thach/* + /api/van/* chung một ngưỡng, /api/thach/tim (tìm tên cả bảng)
 *  ngưỡng riêng thấp hơn. Theo pod — đủ chặn vòng lặp spam, không cần chính xác tuyệt đối. */
export const TAN_SUAT = { CUA_SO_MS: 60_000, CHUNG: 120, TIM: 20 } as const;
export interface ThachDau {
  /** Mã mờ của một danh tính — bảng xếp hạng gắn vào từng dòng để bấm là thách đúng người. */
  tk(ai: string): string;
  xuLy(req: IncomingMessage, res: ServerResponse, url: URL, json: (res: ServerResponse, body: unknown, status?: number) => void): boolean;
}

function docThan(req: IncomingMessage): Promise<Record<string, unknown> | null> {
  return new Promise((ok) => {
    let s = '';
    req.setEncoding('utf8');
    req.on('data', (c: string) => { s += c; if (s.length > THAN_TOI_DA) { req.destroy(); ok(null); } });
    req.on('end', () => { try { const v = JSON.parse(s) as unknown; ok(v && typeof v === 'object' ? v as Record<string, unknown> : null); } catch { ok(null); } });
    req.on('error', () => ok(null));
  });
}

/** Kiểm gói khởi đầu nhận từ máy: phải có cfg (ván khôi phục từ ảnh chụp không lưu được — không seed để dựng lại). */
export function locDau(x: unknown): KhoiDauVan | null {
  if (!x || typeof x !== 'object') return null;
  const d = x as Record<string, unknown>;
  const c = d.cfg as Record<string, unknown> | undefined;
  if (typeof d.t0 !== 'number' || !Number.isFinite(d.t0) || !c || typeof c !== 'object') return null;
  if (!Number.isInteger(c.seed) || !Number.isInteger(c.cols) || !Number.isInteger(c.rows) || !Array.isArray(c.symbols)) return null;
  if ((c.cols as number) * (c.rows as number) > 120) return null;
  return { id: String(d.id ?? '').slice(0, 16), t0: d.t0, cfg: c as unknown as GameConfig, ...(typeof d.cd === 'number' ? { cd: d.cd } : {}) };
}

/** Hai luật có cùng bàn và cùng điều kiện (người nhận phải chơi đúng ván của người thách). */
export function cungBan(a: GameConfig, b: GameConfig): boolean {
  const k = (c: GameConfig) => JSON.stringify([c.mode, c.cols, c.rows, c.seed, c.pairs ?? null, c.symbols, c.timeLimit ?? null, c.moveLimit ?? null,
    c.lives ?? null, c.peekMs ?? 0, c.shuffleCount ?? 0, c.flipBackMs ?? null, c.specialRate ?? 0, c.powers ?? null, c.xaoDeu ?? false, c.phatMoLai ?? false]);
  return k(a) === k(b);
}

const maNgau = (): string => {
  const chu = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let s = '';
  for (let i = 0; i < 8; i++) s += chu[Math.floor(Math.random() * chu.length)];
  return s;
};
/**
 * NGÀY TÍNH LƯỢT theo GIỜ MÁY CHỦ + múi giờ máy (`tz` phút, như -getTimezoneOffset; 11.12.2026 — trước đây tin ngày máy gửi ±2 ngày,
 * đổi ngày điện thoại là có thêm lượt). Đổi múi giờ chỉ xê dịch được trong một ngày. Máy cũ không gửi `tz` → giờ Việt Nam.
 */
export const ngayTheoTz = (tz: unknown, now: number): string => {
  const p = typeof tz === 'number' && Number.isInteger(tz) && Math.abs(tz) <= 14 * 60 ? tz : 7 * 60;
  return new Date(now + p * 60_000).toISOString().slice(0, 10);
};

export async function moThachDau(d: ThachDauDeps): Promise<ThachDau | null> {
  const pool = d.pool;
  if (!pool) return null;
  const now = d.now ?? Date.now;
  /** Máy xin quyền debug (`dbg: true`) VÀ danh tính là quản trị (env THACH_ADMIN) — máy chủ quyết, không tin máy. */
  const laDebug = (b: Record<string, unknown>, ai: string): boolean => b.dbg === true && !!d.laQuanTri?.(ai);
  /** Đếm request mỗi IP trong cửa sổ TAN_SUAT.CUA_SO_MS. */
  const demIp = new Map<string, { tu: number; n: number }>();
  const quaTanSuat = (khoa: string, toiDa: number): boolean => {
    const t = now(), c = demIp.get(khoa);
    if (!c || t - c.tu >= TAN_SUAT.CUA_SO_MS) { demIp.set(khoa, { tu: t, n: 1 }); return false; }
    return ++c.n > toiDa;
  };
  setInterval(() => { const t = now(); for (const [k, c] of demIp) if (t - c.tu >= TAN_SUAT.CUA_SO_MS) demIp.delete(k); }, 60_000).unref();
  /** Mã cũ (HMAC) — chỉ còn dùng làm mã chống trùng của thưởng, đổi là thưởng đã phát có mã khác. */
  const tkCu = (ai: string): string => createHmac('sha256', d.bimat).update(`thach:${ai}`).digest('base64url').slice(0, 16);
  const khoaTk = createHash('sha256').update(`tk:${d.bimat}`).digest();
  // IV TẤT ĐỊNH theo danh tính (11.12.2026): cùng người → cùng `tk` ở mọi lần tải. IV ngẫu nhiên làm `tk` đổi mỗi lần → app không
  // nhận ra người đã thấy (popup kết quả báo lại mãi, chọn trùng một người hai lần). Vẫn mờ (không giải được nếu không có khoá);
  // IV = HMAC(danh tính) nên hai danh tính khác nhau không dùng chung IV.
  const tk = (ai: string): string => {
    const iv = createHmac('sha256', khoaTk).update(`iv:${ai}`).digest().subarray(0, 12);
    const c = createCipheriv('aes-256-gcm', khoaTk, iv);
    const ct = Buffer.concat([c.update(ai, 'utf8'), c.final()]);
    return Buffer.concat([iv, c.getAuthTag(), ct]).toString('base64url');
  };
  const giaiTk = (x: string): string | null => {
    try {
      const b = Buffer.from(x, 'base64url');
      if (b.length < 29 || b.length > 200) return null;
      const c = createDecipheriv('aes-256-gcm', khoaTk, b.subarray(0, 12));
      c.setAuthTag(b.subarray(12, 28));
      const ai = Buffer.concat([c.update(b.subarray(28)), c.final()]).toString('utf8');
      return /^[uk]:/.test(ai) ? ai : null;
    } catch { return null; }
  };

  await pool.query(`CREATE TABLE IF NOT EXISTS van_luu (
    id      BIGINT       NOT NULL AUTO_INCREMENT PRIMARY KEY,
    ai      VARCHAR(80)  NOT NULL,
    kieu    VARCHAR(8)   NOT NULL,
    so_the  INT          NOT NULL,
    diem    INT          NOT NULL,
    ms      INT          NOT NULL,
    luot    INT          NOT NULL,
    xong    TINYINT      NOT NULL,
    ket     VARCHAR(8)   NOT NULL DEFAULT '',
    nhan    VARCHAR(40)  NOT NULL DEFAULT '',
    dau     MEDIUMTEXT   NOT NULL,
    nuoc    MEDIUMTEXT   NOT NULL,
    luc     BIGINT       NOT NULL,
    INDEX idx_van_ai (ai, luc),
    INDEX idx_van_luc (luc)
  ) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
  await pool.query(`CREATE TABLE IF NOT EXISTS thach (
    id      BIGINT       NOT NULL AUTO_INCREMENT PRIMARY KEY,
    ma      CHAR(8)      NOT NULL,
    tu_ai   VARCHAR(80)  NOT NULL,
    van_id  BIGINT       NOT NULL,
    so_the  INT          NOT NULL,
    diem    INT          NOT NULL,
    ms      INT          NOT NULL,
    luot    INT          NOT NULL,
    link    TINYINT      NOT NULL DEFAULT 0,
    ngay    CHAR(10)     NOT NULL,
    luc     BIGINT       NOT NULL,
    han     BIGINT       NOT NULL,
    UNIQUE KEY uq_thach_ma (ma),
    INDEX idx_thach_tu (tu_ai, luc),
    INDEX idx_thach_ngay (tu_ai, ngay)
  ) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
  /* trang: cho (chưa đấu) · dang (đã nhận bàn) · xong · bo (từ chối). ket: kết quả NGƯỜI NHẬN (1 thắng, -1 thua, 0 hoà).
     thuong_den / thuong_tu / hoan: đã phát thưởng cho người nhận / người thách, đã hoàn phí cho người thách. */
  await pool.query(`CREATE TABLE IF NOT EXISTS thach_nguoi (
    thach_id   BIGINT       NOT NULL,
    ai         VARCHAR(80)  NOT NULL,
    trang      VARCHAR(4)   NOT NULL DEFAULT 'cho',
    van_id     BIGINT       NULL,
    diem       INT          NULL,
    ms         INT          NULL,
    luot       INT          NULL,
    ket        TINYINT      NULL,
    luc_nhan   BIGINT       NULL,
    luc_xong   BIGINT       NULL,
    thuong_den TINYINT      NOT NULL DEFAULT 0,
    thuong_tu  TINYINT      NOT NULL DEFAULT 0,
    hoan       TINYINT      NOT NULL DEFAULT 0,
    giao_den   BIGINT       NULL,
    giao_tu    BIGINT       NULL,
    PRIMARY KEY (thach_id, ai),
    INDEX idx_tn_ai (ai, trang)
  ) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
  /* NÂNG BẢNG (11.12.2026, rà soát): MySQL không có ADD COLUMN IF NOT EXISTS → dò information_schema.
     - thach.phi_da: máy đã báo TRỪ PHÍ chưa. Dòng cũ mặc định 1 (đã trừ theo cách cũ); dòng mới chèn 0, máy trừ xong gọi /da-tru.
     - thach_nguoi.giao_den / giao_tu: lúc GIAO thưởng (cờ = 2) — máy chưa xác nhận sau 2 phút thì giao lại (phản hồi rơi không mất xu). */
  const NANG: [bang: string, cot: string, cau: string][] = [
    ['thach', 'phi_da', 'ALTER TABLE thach ADD COLUMN phi_da TINYINT NOT NULL DEFAULT 1'],
    ['thach_nguoi', 'giao_den', 'ALTER TABLE thach_nguoi ADD COLUMN giao_den BIGINT NULL'],
    ['thach_nguoi', 'giao_tu', 'ALTER TABLE thach_nguoi ADD COLUMN giao_tu BIGINT NULL'],
    // Mức cược mỗi bên (11.12.2026). 0 = luật cũ (phí THACH.PHI, thắng THACH.THUONG, người nhận không mất gì).
    ['thach', 'cuoc', 'ALTER TABLE thach ADD COLUMN cuoc INT NOT NULL DEFAULT 0'],
    // Luật bàn tóm tắt (JSON {tim,gio,xem,xao}) — người nhận xem ở tấm giới thiệu TRƯỚC khi nhận bàn (/nhan = bắt đầu tính giờ). 11.12.2026
    ['thach', 'luat', 'ALTER TABLE thach ADD COLUMN luat VARCHAR(120) NULL'],
  ];
  for (const [bang, cot, cau] of NANG) {
    const [[co]] = await pool.query<RowDataPacket[]>(
      'SELECT 1 AS x FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?', [bang, cot]);
    if (!co) await pool.query(cau);
  }
  /** Lời thách nhận bàn rồi bỏ dở quá THACH.DANG_TOI_DA_MS (tắt app / F5 giữa ván) → THUA, như bỏ ngang. Chạy trước mọi đọc hộp. */
  async function chotDang(): Promise<void> {
    await pool!.execute(
      "UPDATE thach_nguoi SET trang = 'xong', ket = -1, diem = 0, ms = 0, luot = 0, luc_xong = ? WHERE trang = 'dang' AND luc_nhan < ?",
      [now(), now() - THACH.DANG_TOI_DA_MS]);
  }
  /** Khoá tuần tự /tao: kiểm lượt + đầy hộp rồi mới ghi, hai lần gửi song song không vượt hạn mức. Trong pod: hàng đợi Promise;
   *  GIỮA CÁC POD (12.12.2026, rà soát: nhiều pod là vượt hạn): thêm khoá MySQL GET_LOCK trên một kết nối riêng. Không lấy được
   *  khoá trong 5 s → vẫn chạy (khoá chỉ chặn đua, không đáng làm hỏng việc gửi). */
  let hangTao: Promise<unknown> = Promise.resolve();
  const coKhoa = async <T>(f: () => Promise<T>): Promise<T> => {
    const c = await pool.getConnection().catch(() => null);
    if (!c) return f();
    try {
      await c.query("SELECT GET_LOCK('thach_tao', 5)").catch(() => {});
      return await f();
    } finally { await c.query("SELECT RELEASE_LOCK('thach_tao')").catch(() => {}); c.release(); }
  };
  const tuanTu = <T>(f: () => Promise<T>): Promise<T> => { const g = () => coKhoa(f); const p = hangTao.then(g, g); hangTao = p.catch(() => {}); return p; };
  const GIAO_LAI_MS = 2 * 60 * 1000;
  /** Nhận lại bàn / trả lại lời thách được trong ngần này sau lúc nhận (chưa có kết quả). */
  const NHAN_LAI_MS = 2 * 60 * 1000;
  /** Kết quả gửi bù muộn (mất mạng lâu) vẫn nhận nếu ván bị chốt thua chưa quá ngần này và người thách chưa nhận thưởng. */
  const BU_MUON_MS = 24 * 3600 * 1000;

  /** Dọn ván quá hạn mỗi giờ (ván thuộc một lời thách còn được tham chiếu thì cũng chỉ giữ tới hạn này). */
  const don = (): void => {
    void pool.execute('DELETE FROM van_luu WHERE luc < ?', [now() - VAN_NGAY * 86_400_000])
      .catch((e) => console.error('[thach] dọn ván lỗi:', (e as Error).message));
    // Lời thách quá VAN_NGAY ngày (hộp chỉ hiện chừng ấy, ván của nó cũng đã bị dọn) — 12.12.2026, rà soát: trước đây không bao giờ dọn
    const cu = now() - VAN_NGAY * 86_400_000;
    void pool.execute('DELETE n FROM thach_nguoi n JOIN thach t ON t.id = n.thach_id WHERE t.luc < ? AND t.han < ?', [cu, now()])
      .then(() => pool.execute('DELETE FROM thach WHERE luc < ? AND han < ?', [cu, now()]))
      .catch((e) => console.error('[thach] dọn lời thách lỗi:', (e as Error).message));
  };
  don();
  setInterval(don, 3_600_000).unref();

  /** Phát lại + lưu một ván. Trả id và kết quả đã tính, hoặc lỗi. */
  async function luuVan(ai: string, kieu: KieuVan, dauTho: unknown, nuocTho: unknown, ket: string, nhan: string, c?: PoolConnection) {
    const dau = locDau(dauTho);
    if (!dau || !Array.isArray(nuocTho)) return { loi: 'van' } as const;
    let t;
    try { t = phatLaiThach(dau, nuocTho as NuocVan[]); } catch { return { loi: 'van' } as const; }
    const so = (dau.cfg!.pairs ?? Math.floor(dau.cfg!.cols * dau.cfg!.rows / 2)) * 2;
    const [r] = await (c ?? pool!).execute<ResultSetHeader>(
      'INSERT INTO van_luu (ai, kieu, so_the, diem, ms, luot, xong, ket, nhan, dau, nuoc, luc) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [ai, kieu, so, t.diem, t.ms, t.luot, t.xong ? 1 : 0, ket.slice(0, 8), nhan.slice(0, 40), JSON.stringify(dau), JSON.stringify(nuocTho), now()]);
    // Giữ VAN_GIU ván mới nhất mỗi người
    const [cu] = await (c ?? pool!).query<RowDataPacket[]>('SELECT id FROM van_luu WHERE ai = ? ORDER BY id DESC LIMIT 1 OFFSET ?', [ai, VAN_GIU]);
    // KHÔNG xoá ván còn được lời thách CÒN HẠN tham chiếu (12.12.2026, rà soát: người chơi nhiều đẩy mất ván thách → người nhận kẹt)
    if (cu[0]) await (c ?? pool!).execute('DELETE FROM van_luu WHERE ai = ? AND id <= ? AND id NOT IN (SELECT van_id FROM thach WHERE tu_ai = ? AND han > ?)', [ai, cu[0].id, ai, now()]);
    return { id: r.insertId, t, dau, so };
  }

  const dongVan = (r: RowDataPacket) => ({
    id: Number(r.id), kieu: String(r.kieu), soThe: Number(r.so_the), diem: Number(r.diem), ms: Number(r.ms), luot: Number(r.luot),
    xong: Number(r.xong) === 1, ket: String(r.ket), nhan: String(r.nhan), luc: Number(r.luc)
  });

  /** Số LƯỢT tạo trong ngày `ngay` (một link = 1 lượt, THACH.LAN_NGAY lượt/ngày). Hết hạn / bị từ chối vẫn tính. */
  async function daDung(ai: string, ngay: string): Promise<number> {
    const [[c]] = await pool!.query<RowDataPacket[]>('SELECT COUNT(*) AS n FROM thach WHERE tu_ai = ? AND ngay = ?', [ai, ngay]);
    return Number(c?.n ?? 0);
  }

  /**
   * Người nhận đã ĐẦY hộp: đang có ≥ `THACH.CHO_TOI_DA` lời thách chờ (chưa chơi xong, chưa hết hạn) — chủ dự án 10.12.2026:
   * "một người chỉ nhận được tối đa 5 lời mời thách đấu chờ thôi".
   */
  async function dayHop(ais: string[]): Promise<Set<string>> {
    if (!ais.length) return new Set();
    const [r] = await pool!.query<RowDataPacket[]>(
      `SELECT n.ai, COUNT(*) AS c FROM thach_nguoi n JOIN thach t ON t.id = n.thach_id
       WHERE n.ai IN (?) AND n.trang IN ('cho', 'dang') AND t.han > ? GROUP BY n.ai HAVING c >= ?`, [ais, now(), THACH.CHO_TOI_DA]);
    return new Set(r.map((x) => String(x.ai)));
  }

  /** Luật bàn gọn cho hộp thư: chỉ những gì tấm giới thiệu cần (số tim, giây, xem trước ms, số lần xáo). */
  const luatTom = (c: GameConfig): string => JSON.stringify({ tim: c.lives ?? 0, gio: c.timeLimit ?? 0, xem: c.peekMs ?? 0, xao: c.shuffleCount ?? 0 });
  const docLuat = (v: unknown): { tim: number; gio: number; xem: number; xao: number } | undefined => {
    if (typeof v !== 'string' || !v) return undefined;
    try { const o = JSON.parse(v) as Record<string, unknown>; return { tim: Number(o.tim) || 0, gio: Number(o.gio) || 0, xem: Number(o.xem) || 0, xao: Number(o.xao) || 0 }; } catch { return undefined; }
  };
  /** Mọi lời thách liên quan tới `ai` trong `VAN_NGAY` ngày — gửi đi (kèm từng người nhận) và nhận được. */
  async function hop(ai: string) {
    const tu = now() - VAN_NGAY * 86_400_000;
    const [di] = await pool!.query<RowDataPacket[]>('SELECT * FROM thach WHERE tu_ai = ? AND luc > ? ORDER BY id DESC LIMIT 100', [ai, tu]);
    const [den] = await pool!.query<RowDataPacket[]>(
      `SELECT t.*, n.trang, n.diem AS n_diem, n.ms AS n_ms, n.luot AS n_luot, n.ket AS n_ket, n.van_id AS n_van, n.luc_xong
       FROM thach_nguoi n JOIN thach t ON t.id = n.thach_id WHERE n.ai = ? AND t.luc > ? ORDER BY t.id DESC LIMIT 60`, [ai, tu]);
    const ids = di.map((r) => r.id);
    const [nguoi] = ids.length
      ? await pool!.query<RowDataPacket[]>('SELECT * FROM thach_nguoi WHERE thach_id IN (?) ORDER BY luc_xong IS NULL, luc_xong', [ids])
      : [[] as RowDataPacket[]];
    const ten = await d.thongTin([...den.map((r) => String(r.tu_ai)), ...nguoi.map((r) => String(r.ai))]);
    const t = now();
    // Hết hạn chỉ với lời CHƯA nhận — đã nhận bàn ('dang') thì chờ kết quả hoặc chotDang (bỏ dở quá giờ = thua)
    const trangThai = (trang: string, han: number) => trang === 'cho' && han < t ? 'het' : trang;
    return {
      di: di.map((r) => ({
        ma: String(r.ma), soThe: Number(r.so_the), diem: Number(r.diem), ms: Number(r.ms), luot: Number(r.luot), vanId: Number(r.van_id),
        link: Number(r.link) === 1, luc: Number(r.luc), han: Number(r.han), cuoc: Number(r.cuoc ?? 0),
        ...(Number(r.phi_da) === 0 && Number(r.link) === 0 ? { phiNo: nguoi.filter((n) => n.thach_id === r.id).length * phiMoiNguoi(Number(r.cuoc ?? 0)) } : {}),
        nguoi: nguoi.filter((n) => n.thach_id === r.id).map((n) => ({
          ...(ten[String(n.ai)] ?? { name: '', mat: '🙂' }), tk: tk(String(n.ai)), trang: trangThai(String(n.trang), Number(r.han)),
          diem: n.diem === null ? null : Number(n.diem), ms: n.ms === null ? null : Number(n.ms), luot: n.luot === null ? null : Number(n.luot),
          ket: n.ket === null ? null : -Number(n.ket), vanId: n.van_id === null ? null : Number(n.van_id)
        }))
      })),
      den: den.map((r) => ({
        // `tk` của người thách: nút "Thách lại" ở màn kết quả (11.12.2026)
        ma: String(r.ma), tu: { ...(ten[String(r.tu_ai)] ?? { name: '', mat: '🙂' }), tk: tk(String(r.tu_ai)) }, soThe: Number(r.so_the), diem: Number(r.diem), ms: Number(r.ms),
        luot: Number(r.luot), vanId: Number(r.van_id), link: Number(r.link) === 1, luc: Number(r.luc), han: Number(r.han), cuoc: Number(r.cuoc ?? 0),
        trang: trangThai(String(r.trang), Number(r.han)), luat: docLuat(r.luat),
        toi: r.n_diem === null ? null : { diem: Number(r.n_diem), ms: Number(r.n_ms), luot: Number(r.n_luot), ket: Number(r.n_ket), vanId: Number(r.n_van) }
      }))
    };
  }

  /**
   * THƯỞNG/HOÀN chưa phát của `ai`, GIAO HAI BƯỚC (11.12.2026, rà soát: trước đây đánh dấu đã phát trước khi máy nhận được → phản hồi
   * rơi là mất xu): cờ 0 → 2 (đang giao, `giao_*` = lúc giao) trong câu UPDATE có điều kiện (hai máy hỏi cùng lúc chỉ một máy nhận),
   * máy cộng xu rồi gọi `/api/thach/thuong/xac` → cờ 1. Giao quá GIAO_LAI_MS chưa xác nhận → giao lại (máy chống cộng trùng bằng mã).
   * Người thách chỉ được thưởng/hoàn khi ĐÃ TRỪ PHÍ (`phi_da = 1`); LINK không có thưởng cho CẢ HAI phía (không phí → không vòi xu; 12.12.2026 rà soát: người nhận link từng được 5.000 mỗi link).
   */
  /**
   * ĐIỂM TUẦN theo tiền thách đấu (31.12.2026, chủ dự án: "trừ vào tiền tuần và cả tiền chung", thắng/hoàn "cộng cả tuần",
   * "không cho trừ âm"). Xu chung vẫn đi đường máy (tieuXu / nhanThuong); bảng TUẦN do server ghi ở đúng các bước một-lần:
   * trừ khi `/da-tru` (phí người thách) và `/nhan` (cược người nhận), trả lại khi `/tra`, cộng khi XÁC NHẬN thưởng/hoàn (cờ 2 → 1).
   * Trừ không xuống dưới 0; tuần chưa có dòng thì không trừ gì.
   */
  async function doiTuan(ai: string, xu: number): Promise<void> {
    const m = /^(u|k):(.+)$/.exec(ai);
    if (!m || !xu) return;
    const t = now(), k = m[1] === 'k' ? 1 : 0;
    try {
      if (xu > 0) {
        await pool!.execute(
          `INSERT INTO weekly_scores (week_start, is_guest, player, score, wins, matches, updated_at) VALUES (?, ?, ?, ?, 0, 0, ?)
           ON DUPLICATE KEY UPDATE score = score + VALUES(score), updated_at = VALUES(updated_at)`, [dauTuan(t), k, m[2]!, Math.round(xu), t]);
      } else {
        await pool!.execute('UPDATE weekly_scores SET score = GREATEST(0, score - ?), updated_at = ? WHERE week_start = ? AND is_guest = ? AND player = ?',
          [Math.round(-xu), t, dauTuan(t), k, m[2]!]);
      }
    } catch (e) { console.error('[thach] doiTuan', e); }
  }

  async function thuong(ai: string) {
    await chotDang();
    const t = now(), cu = t - GIAO_LAI_MS;
    const ra: { ma: string; xu: number; loai: 'thang' | 'hoan' }[] = [];
    const [a] = await pool!.query<RowDataPacket[]>(
      `SELECT t.id, t.ma, t.cuoc, t.phi_da, n.ket FROM thach_nguoi n JOIN thach t ON t.id = n.thach_id WHERE n.ai = ? AND n.trang = 'xong' AND t.link = 0 AND t.cuoc >= 0
         AND ((t.phi_da = 1 AND (n.ket = 1 OR (n.ket = 0 AND t.cuoc > 0))) OR (t.phi_da = 0 AND t.han < ? AND t.cuoc > 0))
         AND (n.thuong_den = 0 OR (n.thuong_den = 2 AND n.giao_den < ?))`, [ai, t, cu]);
    for (const r of a) {
      const [u] = await pool!.execute<ResultSetHeader>(
        'UPDATE thach_nguoi SET thuong_den = 2, giao_den = ? WHERE thach_id = ? AND ai = ? AND (thuong_den = 0 OR (thuong_den = 2 AND giao_den < ?))',
        [t, r.id, ai, cu]);
      // Cược: thắng nhận cả hai phần trừ phí; hoà hoàn đúng phần mình cược
      // Người thách KHÔNG trả phí (phi_da = 0) tới hết hạn → hoàn đúng phần cược người nhận đã đặt, bất kể kết quả (12.12.2026, rà soát:
      // trước đây người nhận vẫn được thưởng dù người thách chưa trả → hai tài khoản in xu)
      if (u.affectedRows === 1 && Number(r.phi_da) === 0) { ra.push({ ma: `td-${String(r.ma)}-n`, xu: Number(r.cuoc), loai: 'hoan' }); continue; }
      if (u.affectedRows === 1) ra.push(Number(r.ket) === 1 ? { ma: `td-${String(r.ma)}-n`, xu: xuThang(Number(r.cuoc)), loai: 'thang' } : { ma: `td-${String(r.ma)}-n`, xu: Number(r.cuoc), loai: 'hoan' });
    }
    const [b] = await pool!.query<RowDataPacket[]>(
      `SELECT t.id, t.ma, t.cuoc, n.ai, n.trang, n.ket FROM thach t JOIN thach_nguoi n ON n.thach_id = t.id
       WHERE t.tu_ai = ? AND t.link = 0 AND t.phi_da = 1 AND t.cuoc >= 0 AND (
         (n.trang = 'xong' AND n.ket = -1 AND (n.thuong_tu = 0 OR (n.thuong_tu = 2 AND n.giao_tu < ?)))
         OR ((n.trang = 'bo' OR (n.trang = 'cho' AND t.han < ?) OR (n.trang = 'xong' AND n.ket = 0 AND t.cuoc > 0))
             AND (n.hoan = 0 OR (n.hoan = 2 AND n.giao_tu < ?))))`, [ai, cu, t, cu]);
    for (const r of b) {
      const thang = String(r.trang) === 'xong' && Number(r.ket) === -1;
      const cot = thang ? 'thuong_tu' : 'hoan';
      const [u] = await pool!.execute<ResultSetHeader>(
        `UPDATE thach_nguoi SET ${cot} = 2, giao_tu = ? WHERE thach_id = ? AND ai = ? AND (${cot} = 0 OR (${cot} = 2 AND giao_tu < ?))`, [t, r.id, r.ai, cu]);
      if (u.affectedRows === 1) ra.push({ ma: `td-${String(r.ma)}-${tkCu(String(r.ai)).slice(0, 6)}-${thang ? 't' : 'h'}`, xu: thang ? xuThang(Number(r.cuoc)) : phiMoiNguoi(Number(r.cuoc)), loai: thang ? 'thang' : 'hoan' });
    }
    return ra;
  }
  /** Máy xác nhận đã cộng các mã thưởng (`td-MA-n` / `td-MA-xxxxxx-t|h`) → cờ 2 → 1. */
  async function xacThuong(ai: string, ma: string[]): Promise<void> {
    for (const m of ma.slice(0, 100)) {
      const x = /^td-([A-Z0-9]{8})-(?:(n)|([A-Za-z0-9_-]{6})-([th]))$/.exec(m);
      if (!x) continue;
      const [[t]] = await pool!.query<RowDataPacket[]>('SELECT id, tu_ai, cuoc, phi_da FROM thach WHERE ma = ?', [x[1]]);
      if (!t) continue;
      if (x[2]) {
        const [u] = await pool!.execute<ResultSetHeader>('UPDATE thach_nguoi SET thuong_den = 1 WHERE thach_id = ? AND ai = ? AND thuong_den = 2', [t.id, ai]);
        if (u.affectedRows === 1) {
          const [[n]] = await pool!.query<RowDataPacket[]>('SELECT ket FROM thach_nguoi WHERE thach_id = ? AND ai = ?', [t.id, ai]);
          const c = Number(t.cuoc);
          await doiTuan(ai, Number(t.phi_da) === 1 && Number(n?.ket) === 1 ? xuThang(c) : c);   // khớp số `thuong()` đã giao
        }
        continue;
      }
      if (String(t.tu_ai) !== ai) continue;
      const [ns] = await pool!.query<RowDataPacket[]>('SELECT ai FROM thach_nguoi WHERE thach_id = ?', [t.id]);
      const n = ns.find((r) => tkCu(String(r.ai)).slice(0, 6) === x[3]);
      if (!n) continue;
      const cot = x[4] === 't' ? 'thuong_tu' : 'hoan';
      const [u] = await pool!.execute<ResultSetHeader>(`UPDATE thach_nguoi SET ${cot} = 1 WHERE thach_id = ? AND ai = ? AND ${cot} = 2`, [t.id, n.ai]);
      if (u.affectedRows === 1) await doiTuan(ai, x[4] === 't' ? xuThang(Number(t.cuoc)) : phiMoiNguoi(Number(t.cuoc)));
    }
  }

  type Json = (res: ServerResponse, body: unknown, status?: number) => void;
  /** Tạo lời thách — chạy tuần tự (`tuanTu`). Hạn mức: THACH.LAN_NGAY lượt/ngày, mỗi lượt ≤ THACH.NGUOI_LAN người. */
  async function taoThach(b: Record<string, unknown>, ai: string, res: ServerResponse, json: Json): Promise<void> {
      const ngay = ngayTheoTz(b.tz, now());
      const link = b.link === true;
      const ds = Array.isArray(b.nguoi) ? [...new Set(b.nguoi.filter((x): x is string => typeof x === 'string'))] : [];
      // DEBUG (11.12.2026, chủ dự án: "chế độ debug chưa được phép mời toàn bộ à"): bỏ hạn lượt/ngày, ≤ DEBUG_NGUOI người một lần.
      // CỬA MỀM như mật khẩu debug của app (MatKhauDebug.vue, mã nằm trong gói web) — hộp chờ 10 lời của người nhận vẫn chặn spam.
      const dbg = laDebug(b, ai);
      // Lời thường PHẢI gửi `cuoc` là một mức THACH.CUOC (12.12.2026, rà soát: thiếu cuoc từng tính 0 = luật cũ →
      // người gửi mất phí 2.000, người nhận thắng 5.000 → hai tài khoản một người lời 3.000 mỗi cặp). Link luôn 0, không thưởng.
      const cuoc = link ? 0 : Number(b.cuoc);
      // KHONG_CUOC (thách miễn phí) tạm KHÔNG nhận (12.12.2026, rà soát: app không dùng; miễn phí thì khách giả lấp đầy hộp người khác)
      if (!link && !THACH.CUOC.includes(cuoc)) { json(res, { loi: 'cuoc' }, 400); return; }
      if (!link && (ds.length < 1 || ds.length > (dbg ? DEBUG_NGUOI : THACH.NGUOI_LAN))) { json(res, { loi: 'nguoi' }, 400); return; }
      if (!dbg && await daDung(ai, ngay) >= THACH.LAN_NGAY) { json(res, { loi: 'hetLuot' }, 409); return; }
      let dich: string[] = [];
      if (!link) {
        // TẠM THỜI thách được mọi người (10.12.2026): giải `tk`, chỉ cần là người có thật và không phải mình
        dich = [...new Set(ds.map(giaiTk).filter((x): x is string => !!x && x !== ai))];
        const co = dich.length === ds.length ? await d.thongTin(dich) : {};
        if (dich.length !== ds.length || dich.some((x) => !co[x])) { json(res, { loi: 'ngoaiCuaSo' }, 409); return; }
        await chotDang();
        const day = await dayHop(dich);
        if (day.size) { json(res, { loi: 'dayHop', tk: [...day].map(tk) }, 409); return; }
      }
      const dau = locDau(b.dau);
      const soThe = dau ? (dau.cfg!.pairs ?? Math.floor(dau.cfg!.cols * dau.cfg!.rows / 2)) * 2 : 0;
      if (!dau || !cauHinhThachDuoc(dau.cfg!) || !soTheThachDuoc(soThe)) { json(res, { loi: 'luat' }, 400); return; }
      const c = await pool!.getConnection();
      try {
        await c.beginTransaction();
        const v = await luuVan(ai, 'thach', b.dau, b.nuoc, 'thach', link ? 'link' : `${dich.length}`, c);
        if ('loi' in v) { await c.rollback(); json(res, { loi: v.loi }, 400); return; }
        // Lật hết bàn, hoặc luật có tim/giờ/lượt đã thua giữa chừng (11.12.2026 — thách từ phòng online, xu tính tới lúc thua)
        if (!vanGuiDuoc(dau.cfg!, v.t)) { await c.rollback(); json(res, { loi: 'chuaXong' }, 400); return; }
        const t = now();
        let ma = maNgau(), id = 0;
        for (let i = 0; i < 5 && !id; i++) {
          try {
            const [r] = await c.execute<ResultSetHeader>(
              'INSERT INTO thach (ma, tu_ai, van_id, so_the, diem, ms, luot, link, ngay, luc, han, phi_da, cuoc, luat) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
              [ma, ai, v.id, v.so, v.t.diem, v.t.ms, v.t.luot, link ? 1 : 0, ngay, t, t + (link ? THACH.LINK_HAN_MS : THACH.HAN_MS), link ? 1 : 0, cuoc, luatTom(dau.cfg!)]);
            id = r.insertId;
          } catch (e) { if ((e as { code?: string }).code !== 'ER_DUP_ENTRY') throw e; ma = maNgau(); }
        }
        for (const x of dich) await c.execute('INSERT INTO thach_nguoi (thach_id, ai) VALUES (?, ?)', [id, x]);
        await c.commit();
        if (dich.length && d.baoThach) {
          const toi = await d.thongTin([ai]).catch(() => ({} as Record<string, DongNguoi>));
          d.baoThach(dich, toi[ai]?.name ?? '');
        }
        json(res, { ma, vanId: v.id, diem: v.t.diem, ms: v.t.ms, luot: v.t.luot, han: t + (link ? THACH.LINK_HAN_MS : THACH.HAN_MS), phi: link ? 0 : dich.length * phiMoiNguoi(cuoc), cuoc });
      } catch (e) { await c.rollback().catch(() => {}); throw e; } finally { c.release(); }
  }

  const DUONG: Record<string, (b: Record<string, unknown>, ai: string | null, res: ServerResponse, json: Json) => Promise<void>> = {
    /* ---------- lịch sử ván ---------- */
    async '/api/van/luu'(b, ai, res, json) {
      if (!ai) { json(res, { loi: 'danhTinh' }, 401); return; }
      const kieu = (KIEU_VAN as readonly unknown[]).includes(b.kieu) ? b.kieu as KieuVan : 'khac';
      const r = await luuVan(ai, kieu === 'thach' ? 'khac' : kieu, b.dau, b.nuoc, String(b.ket ?? ''), String(b.nhan ?? ''));
      if ('loi' in r) { json(res, { loi: r.loi }, 400); return; }
      json(res, { id: r.id, diem: r.t.diem, ms: r.t.ms, luot: r.t.luot, xong: r.t.xong });
    },
    async '/api/van/ds'(b, ai, res, json) {
      if (!ai) { json(res, { van: [] }); return; }
      const truoc = Number.isInteger(b.truoc) ? Number(b.truoc) : Number.MAX_SAFE_INTEGER;
      const [rows] = await pool!.query<RowDataPacket[]>(
        'SELECT id, kieu, so_the, diem, ms, luot, xong, ket, nhan, luc FROM van_luu WHERE ai = ? AND id < ? ORDER BY id DESC LIMIT 50', [ai, truoc]);
      json(res, { van: rows.map(dongVan) });
    },
    async '/api/van/xem'(b, ai, res, json) {
      const id = Number(b.id);
      if (!ai || !Number.isInteger(id)) { json(res, { loi: 'id' }, 400); return; }
      const [[r]] = await pool!.query<RowDataPacket[]>('SELECT * FROM van_luu WHERE id = ?', [id]);
      if (!r) { json(res, { loi: 'khongCo' }, 404); return; }
      // Xem được: ván của mình, hoặc ván thuộc một lời thách mình có mặt (người thách hoặc người nhận)
      let duoc = String(r.ai) === ai;
      if (!duoc) {
        const [[c]] = await pool!.query<RowDataPacket[]>(
          // Người nhận chỉ xem được ván người thách SAU KHI đã đấu xong / từ chối (11.12.2026, rà soát: trước đây xem trước rồi mới chơi)
          `SELECT 1 AS x FROM thach t LEFT JOIN thach_nguoi n ON n.thach_id = t.id
           WHERE (t.van_id = ? OR n.van_id = ?) AND (t.tu_ai = ? OR (n.ai = ? AND n.trang IN ('xong', 'bo'))) LIMIT 1`, [id, id, ai, ai]);
        duoc = !!c;
      }
      if (!duoc) { json(res, { loi: 'khongDuoc' }, 403); return; }
      const ten = await d.thongTin([String(r.ai)]);
      json(res, { ...dongVan(r), nguoi: ten[String(r.ai)] ?? null, cuaToi: String(r.ai) === ai, dau: JSON.parse(String(r.dau)), nuoc: JSON.parse(String(r.nuoc)) });
    },

    /* ---------- thách đấu ---------- */
    async '/api/thach/ung-vien'(b, ai, res, json) {
      if (!ai) { json(res, { cua: null }); return; }
      // DEBUG (11.12.2026, chủ dự án: "giới hạn mà tôi nói là số người trong bảng xếp hạng"): cả bảng tuần (≤ DEBUG_BANG người)
      const c = await d.cuaSoTuan(ai, now(), laDebug(b, ai) ? DEBUG_BANG : undefined);
      const day = c ? await dayHop(c.ds.map((x) => x.ai)) : new Set<string>();
      json(res, { cua: c && { ...c, ds: c.ds.map(({ ai: x, ...r }) => ({ ...r, tk: tk(x), ...(day.has(x) ? { day: true } : {}) })) } });
    },
    /** TÌM TÊN mọi người chơi (debug, 11.12.2026): để chủ dự án thách tài khoản khác của mình — máy chủ vốn đã cho thách mọi người. */
    async '/api/thach/tim'(b, ai, res, json) {
      const q = typeof b.q === 'string' ? b.q.trim().slice(0, 30) : '';
      if (!ai || q.length < 2 || !d.timTen) { json(res, { ds: [] }); return; }
      const ds = (await d.timTen(q)).filter((x) => x.ai !== ai);
      const day = await dayHop(ds.map((x) => x.ai));
      json(res, { ds: ds.map(({ ai: x, ...r }) => ({ ...r, tk: tk(x), ...(day.has(x) ? { day: true } : {}) })) });
    },
    /** THẺ NGƯỜI CHƠI (bấm dòng bảng xếp hạng, 10.12.2026 mockup https://claude.ai/artifact/TGJ5WN8tKtpGwDodP9Q2y5): hạng tuần + mọi
     *  lúc, xu, thắng/ván, đối đầu 30 ngày (thách đấu đã xong giữa hai người, phía mình), họ có đầy hộp không. */
    async '/api/thach/nguoi'(b, ai, res, json) {
      const dich = typeof b.tk === 'string' ? giaiTk(b.tk) : null;
      if (!dich) { json(res, { loi: 'khongCo' }, 404); return; }
      const t = now();
      const [ho, day] = await Promise.all([d.hoSo ? d.hoSo(dich, t) : null, dayHop([dich])]);
      let doi = { thang: 0, thua: 0 };
      if (ai && ai !== dich) {
        const [r] = await pool!.query<RowDataPacket[]>(
          `SELECT SUM(CASE WHEN (t.tu_ai = ? AND n.ket = -1) OR (t.tu_ai = ? AND n.ket = 1) THEN 1 ELSE 0 END) AS thang,
                  SUM(CASE WHEN (t.tu_ai = ? AND n.ket = 1) OR (t.tu_ai = ? AND n.ket = -1) THEN 1 ELSE 0 END) AS thua
           FROM thach_nguoi n JOIN thach t ON t.id = n.thach_id
           WHERE n.trang = 'xong' AND t.luc > ? AND ((t.tu_ai = ? AND n.ai = ?) OR (t.tu_ai = ? AND n.ai = ?))`,
          [ai, dich, ai, dich, t - 30 * 86_400_000, ai, dich, dich, ai]);
        doi = { thang: Number(r[0]?.thang ?? 0), thua: Number(r[0]?.thua ?? 0) };
      }
      json(res, { hoSo: ho, doi, day: day.has(dich), toi: ai === dich });
    },
    async '/api/thach/hop'(b, ai, res, json) {
      if (!ai) { json(res, { di: [], den: [], daDung: 0 }); return; }
      await chotDang();
      json(res, { toi: tk(ai), ...(await hop(ai)), daDung: await daDung(ai, ngayTheoTz(b.tz, now())) });
    },
    /** KIỂM TRƯỚC khi người thách bấm "Chơi & gửi" (11.12.2026, rà soát: trước đây chơi hết ván mới biết hết lượt / người nhận đầy
     *  hộp → ván mất trắng). Chỉ đọc; /tao vẫn kiểm lại (có thể đổi trong lúc chơi). */
    async '/api/thach/kiem'(b, ai, res, json) {
      if (!ai) { json(res, { ok: true }); return; }
      const dbg = laDebug(b, ai);
      if (!dbg && await daDung(ai, ngayTheoTz(b.tz, now())) >= THACH.LAN_NGAY) { json(res, { loi: 'hetLuot' }); return; }
      const ds = Array.isArray(b.nguoi) ? b.nguoi.filter((x): x is string => typeof x === 'string').slice(0, DEBUG_NGUOI) : [];
      const dich = ds.map((x) => [x, giaiTk(x)] as const).filter((x): x is readonly [string, string] => !!x[1]);
      if (dich.length) {
        await chotDang();
        const day = await dayHop(dich.map((x) => x[1]));
        if (day.size) { json(res, { loi: 'dayHop', tk: dich.filter((x) => day.has(x[1])).map((x) => x[0]) }); return; }
      }
      json(res, { ok: true });
    },
    async '/api/thach/tao'(b, ai, res, json) {
      if (!ai) { json(res, { loi: 'danhTinh' }, 401); return; }
      await tuanTu(() => taoThach(b, ai, res, json));
    },
    /** Máy đã trừ phí lời thách `ma` (sau khi tạo, hoặc trừ bù lúc mở app nếu phản hồi /tao bị rơi). */
    async '/api/thach/da-tru'(b, ai, res, json) {
      if (!ai) { json(res, { ok: false }); return; }
      const [u] = await pool!.execute<ResultSetHeader>('UPDATE thach SET phi_da = 1 WHERE ma = ? AND tu_ai = ? AND phi_da = 0', [String(b.ma ?? ''), ai]);
      if (u.affectedRows === 1) {
        const [[t]] = await pool!.query<RowDataPacket[]>('SELECT t.cuoc, t.link, COUNT(n.ai) AS so FROM thach t LEFT JOIN thach_nguoi n ON n.thach_id = t.id WHERE t.ma = ? GROUP BY t.id', [String(b.ma ?? '')]);
        if (t && Number(t.link) === 0) await doiTuan(ai, -Number(t.so) * phiMoiNguoi(Number(t.cuoc ?? 0)));
      }
      json(res, { ok: u.affectedRows === 1 });
    },
    /** Nhận bàn để đấu: trả luật + bản ghi người thách. Link: ai mở cũng thêm được (≤ LINK_TOI_DA, không phải chính mình). */
    async '/api/thach/nhan'(b, ai, res, json) {
      if (!ai) { json(res, { loi: 'danhTinh' }, 401); return; }
      await chotDang();
      const [[t]] = await pool!.query<RowDataPacket[]>('SELECT * FROM thach WHERE ma = ?', [String(b.ma ?? '')]);
      if (!t) { json(res, { loi: 'khongCo' }, 404); return; }
      if (Number(t.han) < now()) { json(res, { loi: 'het' }, 410); return; }
      if (String(t.tu_ai) === ai) { json(res, { loi: 'cuaMinh' }, 409); return; }
      if (Number(t.link) === 1) {
        const [[c]] = await pool!.query<RowDataPacket[]>('SELECT COUNT(*) AS n FROM thach_nguoi WHERE thach_id = ?', [t.id]);
        if (Number(c?.n ?? 0) >= THACH.LINK_TOI_DA) { json(res, { loi: 'day' }, 409); return; }
        await pool!.execute('INSERT IGNORE INTO thach_nguoi (thach_id, ai) VALUES (?, ?)', [t.id, ai]);
      }
      // Tìm ván người thách TRƯỚC khi nhận (12.12.2026, rà soát: trước đây đổi 'dang' rồi mới thấy mất ván → kẹt rồi bị chốt thua)
      const [[v]] = await pool!.query<RowDataPacket[]>('SELECT dau, nuoc FROM van_luu WHERE id = ?', [t.van_id]);
      if (!v) { json(res, { loi: 'khongCo' }, 404); return; }
      const [u] = await pool!.execute<ResultSetHeader>(
        "UPDATE thach_nguoi n JOIN thach t ON t.id = n.thach_id SET n.trang = 'dang', n.luc_nhan = ? WHERE n.thach_id = ? AND n.ai = ? AND n.trang = 'cho' AND t.han > ?",
        [now(), t.id, ai, now()]);
      if (u.affectedRows === 1 && Number(t.link) === 0 && Number(t.cuoc ?? 0) > 0) await doiTuan(ai, -Number(t.cuoc));   // cược người nhận
      if (u.affectedRows !== 1) {
        // NHẬN LẠI được trong NHAN_LAI_MS khi chưa có kết quả (phản hồi /nhan bị rơi → bấm lại không thành "đã đấu" rồi bị chốt thua)
        const [[n]] = await pool!.query<RowDataPacket[]>('SELECT trang, luc_nhan, van_id FROM thach_nguoi WHERE thach_id = ? AND ai = ?', [t.id, ai]);
        if (!n || String(n.trang) !== 'dang' || n.van_id !== null || Number(n.luc_nhan) < now() - NHAN_LAI_MS) { json(res, { loi: 'daDau' }, 409); return; }
      }
      const ten = await d.thongTin([String(t.tu_ai)]);
      json(res, {
        ma: String(t.ma), tu: { ...(ten[String(t.tu_ai)] ?? { name: '', mat: '🙂' }), tk: tk(String(t.tu_ai)) }, diem: Number(t.diem), ms: Number(t.ms), luot: Number(t.luot), cuoc: Number(t.cuoc ?? 0),
        dau: JSON.parse(String(v.dau)), nuoc: JSON.parse(String(v.nuoc))
      });
    },
    /** TRẢ LẠI lời thách vừa nhận (máy không trừ được cược — thiếu xu): về 'cho' nếu chưa quá NHAN_LAI_MS và chưa có kết quả. */
    async '/api/thach/tra'(b, ai, res, json) {
      if (!ai) { json(res, { ok: false }); return; }
      const [u] = await pool!.execute<ResultSetHeader>(
        "UPDATE thach_nguoi n JOIN thach t ON t.id = n.thach_id SET n.trang = 'cho', n.luc_nhan = NULL WHERE t.ma = ? AND t.link = 0 AND n.ai = ? AND n.trang = 'dang' AND n.van_id IS NULL AND n.luc_nhan >= ?",
        [String(b.ma ?? ''), ai, now() - NHAN_LAI_MS]);
      if (u.affectedRows === 1) {
        const [[t]] = await pool!.query<RowDataPacket[]>('SELECT cuoc FROM thach WHERE ma = ?', [String(b.ma ?? '')]);
        if (t && Number(t.cuoc) > 0) await doiTuan(ai, Number(t.cuoc));   // trả bàn = chưa cược
      }
      json(res, { ok: u.affectedRows === 1 });
    },
    /** Gửi ván đã chơi (kể cả bỏ ngang = không xong): server phát lại, so với người thách, ghi kết quả. */
    async '/api/thach/ket'(b, ai, res, json) {
      if (!ai) { json(res, { loi: 'danhTinh' }, 401); return; }
      const [[t]] = await pool!.query<RowDataPacket[]>('SELECT * FROM thach WHERE ma = ?', [String(b.ma ?? '')]);
      if (!t) { json(res, { loi: 'khongCo' }, 404); return; }
      const [[n]] = await pool!.query<RowDataPacket[]>('SELECT trang, ket, van_id, diem, ms, luot, luc_nhan, thuong_tu FROM thach_nguoi WHERE thach_id = ? AND ai = ?', [t.id, ai]);
      // GỬI LẠI sau khi đã ghi (phản hồi lần trước bị rơi): trả đúng kết quả đã ghi, không lưu thêm ván
      if (n && String(n.trang) === 'xong' && n.van_id !== null) {
        const [[vx]] = await pool!.query<RowDataPacket[]>('SELECT xong FROM van_luu WHERE id = ?', [n.van_id]);
        json(res, { ket: Number(n.ket), vanId: Number(n.van_id), toi: { diem: Number(n.diem), ms: Number(n.ms), luot: Number(n.luot), xong: Number(vx?.xong ?? 0) === 1 },
          doi: { diem: Number(t.diem), ms: Number(t.ms), luot: Number(t.luot) } });
        return;
      }
      // GỬI BÙ MUỘN (12.12.2026, rà soát: mất mạng quá 1 giờ → chotDang chốt thua, kết quả thật bị vứt): ván bị chốt (xong, chưa có
      // van_id) trong BU_MUON_MS và người thách CHƯA được giao thưởng → vẫn chấm ván thật
      const buMuon = !!n && String(n.trang) === 'xong' && n.van_id === null && Number(n.thuong_tu) === 0 && Number(n.luc_nhan) >= now() - BU_MUON_MS;
      if (!n || (String(n.trang) !== 'dang' && !buMuon)) { json(res, { loi: 'chuaNhan' }, 409); return; }
      const [[vt]] = await pool!.query<RowDataPacket[]>('SELECT dau FROM van_luu WHERE id = ?', [t.van_id]);
      const dauMoi = locDau(b.dau), dauGoc = vt ? locDau(JSON.parse(String(vt.dau))) : null;
      if (!dauMoi || !dauGoc || !cungBan(dauMoi.cfg!, dauGoc.cfg!)) { json(res, { loi: 'khacBan' }, 400); return; }
      const v = await luuVan(ai, 'thach', b.dau, b.nuoc, '', String(t.ma));
      if ('loi' in v) { json(res, { loi: v.loi }, 400); return; }
      // Bỏ ngang (chưa lật hết bàn) là THUA — kể cả lúc bỏ đang nhiều xu hơn mốc (không cho "ăn đủ xu rồi thoát").
      // Bàn có GIỚI HẠN (tim/giờ/lượt) mà hết giới hạn thì ván đã kết thúc hợp lệ → so xu như người thách (12.12.2026, rà soát:
      // trước đây hết tim ở 800 xu vẫn thua người hết tim ở 300 xu)
      const ket = vanGuiDuoc(dauGoc.cfg!, v.t) ? soThach(v.t, { xong: true, diem: Number(t.diem), ms: Number(t.ms), luot: Number(t.luot) }) : -1;
      await pool!.execute('UPDATE van_luu SET ket = ? WHERE id = ?', [ket === 1 ? 'thang' : ket === -1 ? 'thua' : 'hoa', v.id]);
      const [u] = await pool!.execute<ResultSetHeader>(
        "UPDATE thach_nguoi SET trang = 'xong', van_id = ?, diem = ?, ms = ?, luot = ?, ket = ?, luc_xong = ? WHERE thach_id = ? AND ai = ? AND (trang = 'dang' OR (trang = 'xong' AND van_id IS NULL AND thuong_tu = 0))",
        [v.id, v.t.diem, v.t.ms, v.t.luot, ket, now(), t.id, ai]);
      if (u.affectedRows !== 1) { json(res, { loi: 'daDau' }, 409); return; }
      // Báo người thách (push) — lời thách thường (link không báo: một link nhiều người đấu)
      if (Number(t.link) !== 1 && d.baoKet) {
        const baoKet = d.baoKet, tuAi = String(t.tu_ai), ketTu = ket === 1 ? -1 : ket === -1 ? 1 : 0;
        void d.thongTin([ai]).then((x) => baoKet(tuAi, x[ai]?.name ?? '', ketTu)).catch(() => {});
      }
      json(res, { ket, vanId: v.id, toi: { diem: v.t.diem, ms: v.t.ms, luot: v.t.luot, xong: v.t.xong }, doi: { diem: Number(t.diem), ms: Number(t.ms), luot: Number(t.luot) } });
    },
    async '/api/thach/bo'(b, ai, res, json) {
      if (!ai) { json(res, { loi: 'danhTinh' }, 401); return; }
      const [u] = await pool!.execute<ResultSetHeader>(
        "UPDATE thach_nguoi n JOIN thach t ON t.id = n.thach_id SET n.trang = 'bo' WHERE t.ma = ? AND n.ai = ? AND n.trang = 'cho'", [String(b.ma ?? ''), ai]);
      json(res, { ok: u.affectedRows === 1 });
    },
    async '/api/thach/thuong'(_b, ai, res, json) {
      json(res, { thuong: ai ? await thuong(ai) : [] });
    },
    async '/api/thach/thuong/xac'(b, ai, res, json) {
      if (ai && Array.isArray(b.ma)) await xacThuong(ai, b.ma.filter((x): x is string => typeof x === 'string'));
      json(res, { ok: true });
    },
    /** Trang link (không cần danh tính): ai thách, mốc cần vượt, bảng của link. */
    async '/api/thach/link'(b, ai, res, json) {
      const [[t]] = await pool!.query<RowDataPacket[]>('SELECT * FROM thach WHERE ma = ? AND link = 1', [String(b.ma ?? '')]);
      if (!t) { json(res, { loi: 'khongCo' }, 404); return; }
      const [ng] = await pool!.query<RowDataPacket[]>(
        "SELECT ai, diem, ms, luot, trang FROM thach_nguoi WHERE thach_id = ? AND trang = 'xong' ORDER BY diem DESC, ms ASC LIMIT 50", [t.id]);
      const [[dem]] = await pool!.query<RowDataPacket[]>('SELECT COUNT(*) AS n FROM thach_nguoi WHERE thach_id = ?', [t.id]);
      const ten = await d.thongTin([String(t.tu_ai), ...ng.map((r) => String(r.ai))]);
      const [[toi]] = ai ? await pool!.query<RowDataPacket[]>('SELECT trang FROM thach_nguoi WHERE thach_id = ? AND ai = ?', [t.id, ai]) : [[undefined]];
      json(res, {
        ma: String(t.ma), tu: ten[String(t.tu_ai)] ?? { name: '', mat: '🙂' }, soThe: Number(t.so_the), diem: Number(t.diem), ms: Number(t.ms),
        luot: Number(t.luot), han: Number(t.han), het: Number(t.han) < now(), vanId: Number(t.van_id), day: Number(dem?.n ?? 0) >= THACH.LINK_TOI_DA,
        cuaMinh: ai !== null && String(t.tu_ai) === ai, toi: toi ? String(toi.trang) : null,
        bang: ng.map((r) => ({ ...(ten[String(r.ai)] ?? { name: '', mat: '🙂' }), diem: Number(r.diem), ms: Number(r.ms), luot: Number(r.luot), toi: String(r.ai) === ai }))
      });
    }
  };

  return {
    tk,
    xuLy(req, res, url, json) {
      const f = DUONG[url.pathname];
      if (!f) return false;
      if (req.method !== 'POST') { json(res, { loi: 'phuongThuc' }, 405); return true; }
      // Chỉ đếm request đi qua tunnel Cloudflare (luôn mang cf-connecting-ip): gọi thẳng pod (smoke CI, nội bộ) không bị chặn,
      // và không gom mọi người chung một IP khi thiếu header
      const ip = req.headers['cf-connecting-ip'];
      if (typeof ip === 'string' && ip && (quaTanSuat(`c:${ip}`, TAN_SUAT.CHUNG) || (url.pathname === '/api/thach/tim' && quaTanSuat(`t:${ip}`, TAN_SUAT.TIM)))) {
        json(res, { loi: 'nhieu' }, 429); return true;
      }
      void (async () => {
        const b = await docThan(req);
        if (!b) { json(res, { loi: 'than' }, 400); return; }
        res.setHeader('Cache-Control', 'no-store');
        await f(b, d.aiTu(b.khach, b.token), res, json);
      })().catch((e) => {
        console.error('[thach] lỗi', url.pathname, (e as Error).message);
        if (!res.headersSent) json(res, { loi: 'server' }, 500);
      });
      return true;
    }
  };
}
