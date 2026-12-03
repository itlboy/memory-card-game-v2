import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Pool, ResultSetHeader, RowDataPacket } from 'mysql2/promise';

/**
 * HỘP QUÀ (02.12.2026, chủ dự án: "gửi lời cảm ơn người góp ý và tặng 10000 xu"). Quản trị gửi quà (xu + lời nhắn) tới MỘT người
 * chơi theo danh tính bảng xếp hạng (`u:<id>` tài khoản / `k:<guest_hash>` khách); app hỏi hộp quà lúc mở → hiện popup, cộng xu.
 *
 *  - Thêm quà: POST /api/quantri/qua { ma, xu, loi } (khoá quản trị, quantri.ts). `ma` nhận mã người chơi GA/OpenPanel
 *    (`u123` / `k` + 16 hex đầu guest_hash) — khách thì tra ra guest_hash đầy đủ, phải KHỚP DUY NHẤT.
 *  - Nhận quà: POST /api/qua/nhan { khach?, token? } → danh tính như sảnh (`aiTu`) → các quà chưa nhận, đánh dấu ĐÃ NHẬN ngay
 *    (UPDATE … WHERE nhan_luc IS NULL — hai máy hỏi cùng lúc chỉ một máy nhận). App tự cộng xu + ghi sổ thưởng.
 * Danh tính khách là băm của mã bí mật trên máy — không ai giả được để lấy quà của người khác.
 */
export const XU_TOI_DA = 1_000_000;

export interface QuaMoi { id: number; xu: number; loi: string }
export interface HopQua {
  xuLy(req: IncomingMessage, res: ServerResponse, url: URL, json: (res: ServerResponse, body: unknown, status?: number) => void): boolean;
  /** Quản trị thêm quà. */
  them(ma: string, xu: number, loi: string): Promise<{ id: number; dich: string } | { loi: string }>;
}

function docThan(req: IncomingMessage): Promise<Record<string, unknown> | null> {
  return new Promise((ok) => {
    let s = '';
    req.setEncoding('utf8');
    req.on('data', (c: string) => { s += c; if (s.length > 4096) { req.destroy(); ok(null); } });
    req.on('end', () => { try { const v = JSON.parse(s) as unknown; ok(v && typeof v === 'object' ? v as Record<string, unknown> : null); } catch { ok(null); } });
    req.on('error', () => ok(null));
  });
}

export async function moHopQua(pool: Pool | null, aiTu: (khach: unknown, token: unknown) => string | null, now: () => number = Date.now): Promise<HopQua | null> {
  if (!pool) return null;
  await pool.query(`CREATE TABLE IF NOT EXISTS qua (
    id        BIGINT       NOT NULL AUTO_INCREMENT PRIMARY KEY,
    dich      VARCHAR(80)  NOT NULL,
    xu        INT          NOT NULL,
    loi       TEXT         NOT NULL,
    luc       BIGINT       NOT NULL,
    nhan_luc  BIGINT       NULL,
    INDEX idx_qua_dich (dich, nhan_luc)
  ) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);

  async function tra(ma: string): Promise<string | { loi: string }> {
    const u = /^u(\d{1,12})$/.exec(ma);
    if (u) return `u:${u[1]}`;
    const k = /^k([0-9a-f]{16,64})$/.exec(ma);
    if (!k) return { loi: 'ma: cần u<id> hoặc k<hex>' };
    const [rows] = await pool!.query<RowDataPacket[]>('SELECT guest_hash FROM guest_scores WHERE guest_hash LIKE ? LIMIT 2', [`${k[1]}%`]);
    if (rows.length !== 1) return { loi: rows.length ? 'mã khách khớp nhiều người' : 'không thấy khách này' };
    return `k:${String(rows[0]!.guest_hash)}`;
  }

  return {
    async them(ma, xu, loi) {
      const n = Math.round(Number(xu));
      if (!Number.isFinite(n) || n <= 0 || n > XU_TOI_DA) return { loi: `xu: 1…${XU_TOI_DA}` };
      const chu = String(loi ?? '').trim().slice(0, 600);
      if (!chu) return { loi: 'loi: cần lời nhắn' };
      const dich = await tra(String(ma ?? '').trim());
      if (typeof dich !== 'string') return dich;
      const [r] = await pool.execute<ResultSetHeader>('INSERT INTO qua (dich, xu, loi, luc) VALUES (?, ?, ?, ?)', [dich, n, chu, now()]);
      return { id: r.insertId, dich };
    },
    xuLy(req, res, url, json) {
      if (url.pathname !== '/api/qua/nhan') return false;
      if (req.method !== 'POST') { json(res, { loi: 'phuongThuc' }, 405); return true; }
      void (async () => {
        const b = await docThan(req);
        const ai = b ? aiTu(b.khach, b.token) : null;
        if (!ai) { json(res, { qua: [] }); return; }
        const [rows] = await pool.query<RowDataPacket[]>('SELECT id, xu, loi FROM qua WHERE dich = ? AND nhan_luc IS NULL ORDER BY id LIMIT 5', [ai]);
        const ra: QuaMoi[] = [];
        for (const r of rows) {
          const [u] = await pool.execute<ResultSetHeader>('UPDATE qua SET nhan_luc = ? WHERE id = ? AND nhan_luc IS NULL', [now(), r.id]);
          if (u.affectedRows === 1) ra.push({ id: Number(r.id), xu: Number(r.xu), loi: String(r.loi) });
        }
        res.setHeader('Cache-Control', 'no-store');
        json(res, { qua: ra });
      })().catch((e) => { console.error('[qua] nhận quà lỗi:', (e as Error).message); if (!res.headersSent) json(res, { qua: [] }, 500); });
      return true;
    }
  };
}
