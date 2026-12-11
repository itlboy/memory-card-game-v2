import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes } from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Pool, PoolConnection, ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { THACH, cauHinhThachDuoc, phatLaiThach, soThach, type GameConfig, type KhoiDauVan, type NuocVan } from '@mm/engine';
import type { CuaSoTuan, DongNguoi, HoSoNguoi } from './taikhoan.js';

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
export const VAN_NGAY = 30;
const THAN_TOI_DA = 400 * 1024;
const KIEU_VAN = ['nhanh', 'cd', 'may', 'ttn', 'thach', 'khac'] as const;
type KieuVan = typeof KIEU_VAN[number];

export interface ThachDauDeps {
  pool: Pool | null;
  aiTu: (khach: unknown, token: unknown) => string | null;
  cuaSoTuan: (ai: string, now: number) => Promise<CuaSoTuan | null>;
  timTen?: (q: string) => Promise<CuaSoTuan['ds']>;
  thongTin: (ai: string[]) => Promise<Record<string, DongNguoi>>;
  /** Thẻ người chơi trên bảng xếp hạng (taikhoan.ts `hoSo`). */
  hoSo?: (ai: string, now: number) => Promise<HoSoNguoi | null>;
  bimat: string;
  now?: () => number;
  /** Báo push cho người được thách (thongbao.ts `thachMoi`). */
  baoThach?: (ai: string[], ten: string) => void;
}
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
    c.lives ?? null, c.peekMs ?? 0, c.shuffleCount ?? 0, c.flipBackMs ?? null, c.specialRate ?? 0, c.powers ?? null]);
  return k(a) === k(b);
}

const maNgau = (): string => {
  const chu = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let s = '';
  for (let i = 0; i < 8; i++) s += chu[Math.floor(Math.random() * chu.length)];
  return s;
};
const ngayHopLe = (v: unknown, now: number): string | null => {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return null;
  const t = Date.parse(`${v}T12:00:00Z`);
  return Number.isFinite(t) && Math.abs(t - now) < 2 * 24 * 60 * 60 * 1000 ? v : null;
};

export async function moThachDau(d: ThachDauDeps): Promise<ThachDau | null> {
  const pool = d.pool;
  if (!pool) return null;
  const now = d.now ?? Date.now;
  /** Mã cũ (HMAC) — chỉ còn dùng làm mã chống trùng của thưởng, đổi là thưởng đã phát có mã khác. */
  const tkCu = (ai: string): string => createHmac('sha256', d.bimat).update(`thach:${ai}`).digest('base64url').slice(0, 16);
  const khoaTk = createHash('sha256').update(`tk:${d.bimat}`).digest();
  const tk = (ai: string): string => {
    const iv = randomBytes(12);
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
    PRIMARY KEY (thach_id, ai),
    INDEX idx_tn_ai (ai, trang)
  ) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);

  /** Dọn ván quá hạn mỗi giờ (ván thuộc một lời thách còn được tham chiếu thì cũng chỉ giữ tới hạn này). */
  const don = (): void => {
    void pool.execute('DELETE FROM van_luu WHERE luc < ?', [now() - VAN_NGAY * 86_400_000])
      .catch((e) => console.error('[thach] dọn ván lỗi:', (e as Error).message));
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
    if (cu[0]) await (c ?? pool!).execute('DELETE FROM van_luu WHERE ai = ? AND id <= ?', [ai, cu[0].id]);
    return { id: r.insertId, t, dau, so };
  }

  const dongVan = (r: RowDataPacket) => ({
    id: Number(r.id), kieu: String(r.kieu), soThe: Number(r.so_the), diem: Number(r.diem), ms: Number(r.ms), luot: Number(r.luot),
    xong: Number(r.xong) === 1, ket: String(r.ket), nhan: String(r.nhan), luc: Number(r.luc)
  });

  /** Số NGƯỜI đã mời trong ngày `ngay` (một link = 1). Hết hạn / bị từ chối vẫn tính — không hoàn lượt mời. */
  async function daDung(ai: string, ngay: string): Promise<number> {
    const [[c]] = await pool!.query<RowDataPacket[]>(
      `SELECT (SELECT COUNT(*) FROM thach_nguoi n JOIN thach t ON t.id = n.thach_id WHERE t.tu_ai = ? AND t.ngay = ? AND t.link = 0)
            + (SELECT COUNT(*) FROM thach WHERE tu_ai = ? AND ngay = ? AND link = 1) AS n`, [ai, ngay, ai, ngay]);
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

  /** Mọi lời thách liên quan tới `ai` trong `VAN_NGAY` ngày — gửi đi (kèm từng người nhận) và nhận được. */
  async function hop(ai: string) {
    const tu = now() - VAN_NGAY * 86_400_000;
    const [di] = await pool!.query<RowDataPacket[]>('SELECT * FROM thach WHERE tu_ai = ? AND luc > ? ORDER BY id DESC LIMIT 40', [ai, tu]);
    const [den] = await pool!.query<RowDataPacket[]>(
      `SELECT t.*, n.trang, n.diem AS n_diem, n.ms AS n_ms, n.luot AS n_luot, n.ket AS n_ket, n.van_id AS n_van, n.luc_xong
       FROM thach_nguoi n JOIN thach t ON t.id = n.thach_id WHERE n.ai = ? AND t.luc > ? ORDER BY t.id DESC LIMIT 60`, [ai, tu]);
    const ids = di.map((r) => r.id);
    const [nguoi] = ids.length
      ? await pool!.query<RowDataPacket[]>('SELECT * FROM thach_nguoi WHERE thach_id IN (?) ORDER BY luc_xong IS NULL, luc_xong', [ids])
      : [[] as RowDataPacket[]];
    const ten = await d.thongTin([...den.map((r) => String(r.tu_ai)), ...nguoi.map((r) => String(r.ai))]);
    const t = now();
    const trangThai = (trang: string, han: number) => (trang === 'cho' || trang === 'dang') && han < t ? 'het' : trang;
    return {
      di: di.map((r) => ({
        ma: String(r.ma), soThe: Number(r.so_the), diem: Number(r.diem), ms: Number(r.ms), luot: Number(r.luot), vanId: Number(r.van_id),
        link: Number(r.link) === 1, luc: Number(r.luc), han: Number(r.han),
        nguoi: nguoi.filter((n) => n.thach_id === r.id).map((n) => ({
          ...(ten[String(n.ai)] ?? { name: '', mat: '🙂' }), trang: trangThai(String(n.trang), Number(r.han)),
          diem: n.diem === null ? null : Number(n.diem), ms: n.ms === null ? null : Number(n.ms), luot: n.luot === null ? null : Number(n.luot),
          ket: n.ket === null ? null : -Number(n.ket), vanId: n.van_id === null ? null : Number(n.van_id)
        }))
      })),
      den: den.map((r) => ({
        ma: String(r.ma), tu: ten[String(r.tu_ai)] ?? { name: '', mat: '🙂' }, soThe: Number(r.so_the), diem: Number(r.diem), ms: Number(r.ms),
        luot: Number(r.luot), vanId: Number(r.van_id), link: Number(r.link) === 1, luc: Number(r.luc), han: Number(r.han),
        trang: trangThai(String(r.trang), Number(r.han)),
        toi: r.n_diem === null ? null : { diem: Number(r.n_diem), ms: Number(r.n_ms), luot: Number(r.n_luot), ket: Number(r.n_ket), vanId: Number(r.n_van) }
      }))
    };
  }

  /** Thưởng/hoàn chưa phát của `ai` — đánh dấu ĐÃ PHÁT ngay trong câu UPDATE (chỉ một máy nhận). */
  async function thuong(ai: string) {
    const t = now();
    const ra: { ma: string; xu: number; loai: 'thang' | 'hoan' }[] = [];
    // Người nhận thắng
    const [a] = await pool!.query<RowDataPacket[]>(
      `SELECT t.id, t.ma FROM thach_nguoi n JOIN thach t ON t.id = n.thach_id WHERE n.ai = ? AND n.trang = 'xong' AND n.ket = 1 AND n.thuong_den = 0`, [ai]);
    for (const r of a) {
      const [u] = await pool!.execute<ResultSetHeader>('UPDATE thach_nguoi SET thuong_den = 1 WHERE thach_id = ? AND ai = ? AND thuong_den = 0', [r.id, ai]);
      if (u.affectedRows === 1) ra.push({ ma: `td-${String(r.ma)}-n`, xu: THACH.THUONG, loai: 'thang' });
    }
    // Người thách: người nhận thua → thắng; hết hạn / từ chối → hoàn phí (link không có phí từng người → không hoàn)
    const [b] = await pool!.query<RowDataPacket[]>(
      `SELECT t.id, t.ma, t.link, t.han, n.ai, n.trang, n.ket, n.thuong_tu, n.hoan FROM thach t JOIN thach_nguoi n ON n.thach_id = t.id
       WHERE t.tu_ai = ? AND ((n.trang = 'xong' AND n.ket = -1 AND n.thuong_tu = 0)
         OR (t.link = 0 AND n.hoan = 0 AND (n.trang = 'bo' OR (n.trang IN ('cho', 'dang') AND t.han < ?))))`, [ai, t]);
    for (const r of b) {
      const thang = String(r.trang) === 'xong';
      const [u] = await pool!.execute<ResultSetHeader>(
        thang ? 'UPDATE thach_nguoi SET thuong_tu = 1 WHERE thach_id = ? AND ai = ? AND thuong_tu = 0'
          : 'UPDATE thach_nguoi SET hoan = 1 WHERE thach_id = ? AND ai = ? AND hoan = 0', [r.id, r.ai]);
      if (u.affectedRows === 1) ra.push({ ma: `td-${String(r.ma)}-${tkCu(String(r.ai)).slice(0, 6)}-${thang ? 't' : 'h'}`, xu: thang ? THACH.THUONG : THACH.PHI, loai: thang ? 'thang' : 'hoan' });
    }
    return ra;
  }

  type Json = (res: ServerResponse, body: unknown, status?: number) => void;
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
          `SELECT 1 AS x FROM thach t LEFT JOIN thach_nguoi n ON n.thach_id = t.id
           WHERE (t.van_id = ? OR n.van_id = ?) AND (t.tu_ai = ? OR n.ai = ?) LIMIT 1`, [id, id, ai, ai]);
        duoc = !!c;
      }
      if (!duoc) { json(res, { loi: 'khongDuoc' }, 403); return; }
      const ten = await d.thongTin([String(r.ai)]);
      json(res, { ...dongVan(r), nguoi: ten[String(r.ai)] ?? null, cuaToi: String(r.ai) === ai, dau: JSON.parse(String(r.dau)), nuoc: JSON.parse(String(r.nuoc)) });
    },

    /* ---------- thách đấu ---------- */
    async '/api/thach/ung-vien'(_b, ai, res, json) {
      if (!ai) { json(res, { cua: null }); return; }
      const c = await d.cuaSoTuan(ai, now());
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
      const ngay = ngayHopLe(b.ngay, now());
      json(res, { ...(await hop(ai)), daDung: ngay ? await daDung(ai, ngay) : 0 });
    },
    async '/api/thach/tao'(b, ai, res, json) {
      if (!ai) { json(res, { loi: 'danhTinh' }, 401); return; }
      const ngay = ngayHopLe(b.ngay, now());
      if (!ngay) { json(res, { loi: 'ngay' }, 400); return; }
      const link = b.link === true;
      const ds = Array.isArray(b.nguoi) ? [...new Set(b.nguoi.filter((x): x is string => typeof x === 'string'))] : [];
      if (!link && (ds.length < 1 || ds.length > THACH.NGUOI_NGAY)) { json(res, { loi: 'nguoi' }, 400); return; }
      if (await daDung(ai, ngay) + (link ? 1 : ds.length) > THACH.NGUOI_NGAY) { json(res, { loi: 'hetLuot' }, 409); return; }
      let dich: string[] = [];
      if (!link) {
        // TẠM THỜI thách được mọi người (10.12.2026): giải `tk`, chỉ cần là người có thật và không phải mình
        dich = [...new Set(ds.map(giaiTk).filter((x): x is string => !!x && x !== ai))];
        const co = dich.length === ds.length ? await d.thongTin(dich) : {};
        if (dich.length !== ds.length || dich.some((x) => !co[x])) { json(res, { loi: 'ngoaiCuaSo' }, 409); return; }
        const day = await dayHop(dich);
        if (day.size) { json(res, { loi: 'dayHop', tk: [...day].map(tk) }, 409); return; }
      }
      const dau = locDau(b.dau);
      if (!dau || !cauHinhThachDuoc(dau.cfg!)) { json(res, { loi: 'luat' }, 400); return; }
      const c = await pool!.getConnection();
      try {
        await c.beginTransaction();
        const v = await luuVan(ai, 'thach', b.dau, b.nuoc, 'thach', link ? 'link' : `${dich.length}`, c);
        if ('loi' in v) { await c.rollback(); json(res, { loi: v.loi }, 400); return; }
        if (!v.t.xong) { await c.rollback(); json(res, { loi: 'chuaXong' }, 400); return; }
        const t = now();
        let ma = maNgau(), id = 0;
        for (let i = 0; i < 5 && !id; i++) {
          try {
            const [r] = await c.execute<ResultSetHeader>(
              'INSERT INTO thach (ma, tu_ai, van_id, so_the, diem, ms, luot, link, ngay, luc, han) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
              [ma, ai, v.id, v.so, v.t.diem, v.t.ms, v.t.luot, link ? 1 : 0, ngay, t, t + (link ? THACH.LINK_HAN_MS : THACH.HAN_MS)]);
            id = r.insertId;
          } catch (e) { if ((e as { code?: string }).code !== 'ER_DUP_ENTRY') throw e; ma = maNgau(); }
        }
        for (const x of dich) await c.execute('INSERT INTO thach_nguoi (thach_id, ai) VALUES (?, ?)', [id, x]);
        await c.commit();
        if (dich.length && d.baoThach) {
          const toi = await d.thongTin([ai]).catch(() => ({} as Record<string, DongNguoi>));
          d.baoThach(dich, toi[ai]?.name ?? '');
        }
        json(res, { ma, vanId: v.id, diem: v.t.diem, ms: v.t.ms, luot: v.t.luot, han: t + (link ? THACH.LINK_HAN_MS : THACH.HAN_MS), phi: link ? 0 : dich.length * THACH.PHI });
      } catch (e) { await c.rollback().catch(() => {}); throw e; } finally { c.release(); }
    },
    /** Nhận bàn để đấu: trả luật + bản ghi người thách. Link: ai mở cũng thêm được (≤ LINK_TOI_DA, không phải chính mình). */
    async '/api/thach/nhan'(b, ai, res, json) {
      if (!ai) { json(res, { loi: 'danhTinh' }, 401); return; }
      const [[t]] = await pool!.query<RowDataPacket[]>('SELECT * FROM thach WHERE ma = ?', [String(b.ma ?? '')]);
      if (!t) { json(res, { loi: 'khongCo' }, 404); return; }
      if (Number(t.han) < now()) { json(res, { loi: 'het' }, 410); return; }
      if (String(t.tu_ai) === ai) { json(res, { loi: 'cuaMinh' }, 409); return; }
      if (Number(t.link) === 1) {
        const [[c]] = await pool!.query<RowDataPacket[]>('SELECT COUNT(*) AS n FROM thach_nguoi WHERE thach_id = ?', [t.id]);
        if (Number(c?.n ?? 0) >= THACH.LINK_TOI_DA) { json(res, { loi: 'day' }, 409); return; }
        await pool!.execute('INSERT IGNORE INTO thach_nguoi (thach_id, ai) VALUES (?, ?)', [t.id, ai]);
      }
      const [u] = await pool!.execute<ResultSetHeader>(
        "UPDATE thach_nguoi SET trang = 'dang', luc_nhan = ? WHERE thach_id = ? AND ai = ? AND trang = 'cho'", [now(), t.id, ai]);
      if (u.affectedRows !== 1) { json(res, { loi: 'daDau' }, 409); return; }
      const [[v]] = await pool!.query<RowDataPacket[]>('SELECT dau, nuoc FROM van_luu WHERE id = ?', [t.van_id]);
      if (!v) { json(res, { loi: 'khongCo' }, 404); return; }
      const ten = await d.thongTin([String(t.tu_ai)]);
      json(res, {
        ma: String(t.ma), tu: ten[String(t.tu_ai)] ?? { name: '', mat: '🙂' }, diem: Number(t.diem), ms: Number(t.ms), luot: Number(t.luot),
        dau: JSON.parse(String(v.dau)), nuoc: JSON.parse(String(v.nuoc))
      });
    },
    /** Gửi ván đã chơi (kể cả bỏ ngang = không xong): server phát lại, so với người thách, ghi kết quả. */
    async '/api/thach/ket'(b, ai, res, json) {
      if (!ai) { json(res, { loi: 'danhTinh' }, 401); return; }
      const [[t]] = await pool!.query<RowDataPacket[]>('SELECT * FROM thach WHERE ma = ?', [String(b.ma ?? '')]);
      if (!t) { json(res, { loi: 'khongCo' }, 404); return; }
      const [[n]] = await pool!.query<RowDataPacket[]>('SELECT trang FROM thach_nguoi WHERE thach_id = ? AND ai = ?', [t.id, ai]);
      if (!n || String(n.trang) !== 'dang') { json(res, { loi: 'chuaNhan' }, 409); return; }
      const [[vt]] = await pool!.query<RowDataPacket[]>('SELECT dau FROM van_luu WHERE id = ?', [t.van_id]);
      const dauMoi = locDau(b.dau), dauGoc = vt ? locDau(JSON.parse(String(vt.dau))) : null;
      if (!dauMoi || !dauGoc || !cungBan(dauMoi.cfg!, dauGoc.cfg!)) { json(res, { loi: 'khacBan' }, 400); return; }
      const v = await luuVan(ai, 'thach', b.dau, b.nuoc, '', String(t.ma));
      if ('loi' in v) { json(res, { loi: v.loi }, 400); return; }
      // Bỏ ngang (chưa lật hết bàn) là THUA — kể cả lúc bỏ đang nhiều xu hơn mốc (không cho "ăn đủ xu rồi thoát")
      const ket = v.t.xong ? soThach(v.t, { xong: true, diem: Number(t.diem), ms: Number(t.ms), luot: Number(t.luot) }) : -1;
      await pool!.execute('UPDATE van_luu SET ket = ? WHERE id = ?', [ket === 1 ? 'thang' : ket === -1 ? 'thua' : 'hoa', v.id]);
      const [u] = await pool!.execute<ResultSetHeader>(
        "UPDATE thach_nguoi SET trang = 'xong', van_id = ?, diem = ?, ms = ?, luot = ?, ket = ?, luc_xong = ? WHERE thach_id = ? AND ai = ? AND trang = 'dang'",
        [v.id, v.t.diem, v.t.ms, v.t.luot, ket, now(), t.id, ai]);
      if (u.affectedRows !== 1) { json(res, { loi: 'daDau' }, 409); return; }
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
