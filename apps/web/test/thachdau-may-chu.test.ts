import { Readable } from 'node:stream';
import { describe, expect, it } from 'vitest';
import { THACH } from '@mm/engine';
import { moThachDau, quanTriTuEnv, TAN_SUAT } from '../../node-server/src/thachdau';

/**
 * MÁY CHỦ THÁCH ĐẤU — các lỗ cày xu tìm ra khi rà soát trước công khai (12.12.2026). Pool giả: ghi lại mọi câu SQL, trả rỗng.
 */
function taoPool() {
  const sql: string[] = [];
  const c = { async query(s: string) { sql.push(s); return [[]]; }, release() {} };
  return {
    sql,
    pool: {
      async query(s: string) { sql.push(s); return [[]]; },
      async execute(s: string) { sql.push(s); return [{ affectedRows: 0, insertId: 0 }]; },
      async getConnection() { return c; }
    }
  };
}
async function mo(quanTri: string[] = []) {
  const p = taoPool();
  const td = await moThachDau({
    pool: p.pool as never, aiTu: (k) => (typeof k === 'string' ? `k:${k}` : null), cuaSoTuan: async () => null,
    thongTin: async () => ({}), bimat: 'thu', laQuanTri: (ai) => quanTri.includes(ai)
  });
  return { td: td!, ...p };
}
function goi(td: Awaited<ReturnType<typeof moThachDau>>, duong: string, than: unknown, ip = '1.1.1.1'): Promise<{ status: number; body: Record<string, unknown> }> {
  return new Promise((xong) => {
    const req = Object.assign(Readable.from([Buffer.from(JSON.stringify(than))]), { method: 'POST', headers: { 'cf-connecting-ip': ip }, socket: {} }) as never;
    const res = { setHeader() {}, headersSent: false } as never;
    td!.xuLy(req, res, new URL(`https://x${duong}`), (_r, body, status = 200) => xong({ status, body: body as Record<string, unknown> }));
  });
}
const NHIEU = Array.from({ length: THACH.NGUOI_LAN + 2 }, (_, i) => `tk${i}`);

describe('máy chủ thách đấu: chặn cày xu', () => {
  it('link KHÔNG thưởng người nhận (truy vấn thưởng phía người nhận lọc t.link = 0)', async () => {
    const { td, sql } = await mo();
    await goi(td, '/api/thach/thuong', { khach: 'a' });
    const den = sql.find((s) => s.includes("WHERE n.ai = ? AND n.trang = 'xong'"));
    expect(den).toBeDefined();
    expect(den).toContain('t.link = 0');
  });

  it('lời thường thiếu cuoc → 400 cuoc (không còn tính là luật cũ 0)', async () => {
    const { td } = await mo();
    expect((await goi(td, '/api/thach/tao', { khach: 'a', nguoi: ['tk1'] })).body).toEqual({ loi: 'cuoc' });
    expect((await goi(td, '/api/thach/tao', { khach: 'a', nguoi: ['tk1'], cuoc: 0 })).body).toEqual({ loi: 'cuoc' });
    expect((await goi(td, '/api/thach/tao', { khach: 'a', nguoi: ['tk1'], cuoc: 1234 })).body).toEqual({ loi: 'cuoc' });
  });

  it('mã debug cũ "1412" / dbg:true của người thường KHÔNG mở quyền debug', async () => {
    const { td } = await mo();
    for (const dbg of ['1412', true]) {
      const r = await goi(td, '/api/thach/tao', { khach: 'a', nguoi: NHIEU, cuoc: THACH.CUOC[0], dbg });
      expect(r).toMatchObject({ status: 400, body: { loi: 'nguoi' } });
    }
  });

  it('quản trị (THACH_ADMIN) xin dbg:true thì được quá NGUOI_LAN người (qua bước đếm người)', async () => {
    const { td } = await mo(['k:admin']);
    const r = await goi(td, '/api/thach/tao', { khach: 'admin', nguoi: NHIEU, cuoc: THACH.CUOC[0], dbg: true });
    expect(r.body.loi).not.toBe('nguoi');
  });

  it('quanTriTuEnv đọc danh sách cách dấu phẩy, rỗng = không ai', () => {
    expect(quanTriTuEnv(' u:1 , k:ab ')('u:1')).toBe(true);
    expect(quanTriTuEnv(' u:1 , k:ab ')('k:ab')).toBe(true);
    expect(quanTriTuEnv(undefined)('u:1')).toBe(false);
    expect(quanTriTuEnv('')('')).toBe(false);
  });

  it('giới hạn tần suất: quá ngưỡng /tim mỗi IP → 429', async () => {
    const { td } = await mo();
    for (let i = 0; i < TAN_SUAT.TIM; i++) expect((await goi(td, '/api/thach/tim', { khach: 'a', q: 'ab' }, '9.9.9.9')).status).toBe(200);
    expect((await goi(td, '/api/thach/tim', { khach: 'a', q: 'ab' }, '9.9.9.9')).status).toBe(429);
    expect((await goi(td, '/api/thach/tim', { khach: 'a', q: 'ab' }, '9.9.9.8')).status).toBe(200);
  });
});

describe('điểm tuần theo tiền thách đấu (31.12.2026)', () => {
  async function moGhi(hang: (s: string) => unknown[]) {
    const ghi: { s: string; v: unknown[] }[] = [];
    const pool = {
      async query(s: string) { return [hang(s)]; },
      async execute(s: string, v: unknown[] = []) { ghi.push({ s, v }); return [{ affectedRows: 1, insertId: 0 }]; },
      async getConnection() { return { async query() { return [[]]; }, release() {} }; }
    };
    const td = await moThachDau({ pool: pool as never, aiTu: (k) => (typeof k === 'string' ? `k:${k}` : null), cuaSoTuan: async () => null, thongTin: async () => ({}), bimat: 'thu', laQuanTri: () => false });
    return { td: td!, ghi };
  }
  it('/da-tru: trừ tuần = số người × cược, không xuống dưới 0', async () => {
    const { td, ghi } = await moGhi((s) => (s.includes('COUNT(n.ai)') ? [{ cuoc: 20000, link: 0, so: 3 }] : []));
    await goi(td, '/api/thach/da-tru', { khach: 'abc', ma: 'AAAAAAAA' });
    const w = ghi.find((g) => g.s.includes('weekly_scores'));
    expect(w?.s).toContain('GREATEST(0, score - ?)');
    expect(w?.v[0]).toBe(60000);
    expect(w?.v.slice(-2)).toEqual([1, 'abc']);
  });
  it('người nhận xác nhận thưởng thắng → cộng tuần xuThang(cược) đúng một lần', async () => {
    const { td, ghi } = await moGhi((s) => (s.includes('FROM thach WHERE ma') ? [{ id: 1, tu_ai: 'u:9', cuoc: 20000, phi_da: 1 }] : s.includes('SELECT ket FROM') ? [{ ket: 1 }] : []));
    await goi(td, '/api/thach/thuong/xac', { khach: 'abc', ma: ['td-AAAAAAAA-n'] });
    const w = ghi.filter((g) => g.s.includes('INSERT INTO weekly_scores'));
    expect(w).toHaveLength(1);
    expect(w[0]!.v[3]).toBe(32000);
  });
});
