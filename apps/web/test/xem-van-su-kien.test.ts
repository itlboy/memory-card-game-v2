// @vitest-environment node
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, describe, expect, it } from 'vitest';
import { moSanh, type Sanh } from '../../node-server/src/sanh';
import type { KhoVan } from '../../node-server/src/xem-van';

/**
 * XEM VÁN BẰNG SỰ KIỆN — MÁY CHỦ (04.12.2026, CLAUDE.md mục cùng tên). Máy chủ sảnh THẬT trên cổng tạm, kho Redis GIẢ trong RAM
 * (tắt / làm hỏng / làm mất dữ liệu được). Kiểm: lưu + chuyển sự kiện, người vào giữa chừng nhận cả ván, hở seq, kho mất dữ
 * liệu → xin người chơi gửi lại, kho hỏng → về ảnh chụp, app cũ hai chiều, chờ 15 giây khi người chơi mất kết nối.
 */
class KhoGia implements KhoVan {
  ds = new Map<string, string[]>();
  hong = false;
  daXoa: string[] = [];
  san(): boolean { return !this.hong; }
  private kiem(): void { if (this.hong) throw new Error('redis chết'); }
  async ghiDau(k: string, d: string): Promise<void> { this.kiem(); this.ds.set(k, [d]); }
  async them(k: string, n: string[]): Promise<void> { this.kiem(); this.ds.set(k, [...(this.ds.get(k) ?? []), ...n]); }
  async doc(k: string): Promise<string[]> { this.kiem(); return [...(this.ds.get(k) ?? [])]; }
  async xoa(k: string): Promise<void> { this.kiem(); this.ds.delete(k); this.daXoa.push(k); }
}

let sanh: Sanh;
let server: Server;
let goc = '';
let kho: KhoGia;
const mo: WebSocket[] = [];

async function dung(coKho = true): Promise<void> {
  kho = new KhoGia();
  sanh = moSanh({ xemPhong: () => null, avatars: ['🦊'], ...(coKho ? { khoVan: () => kho } : {}), xemVanChoMs: 400 });
  server = createServer((req, res) => { res.writeHead(404); res.end(); });
  server.on('upgrade', (req, socket, head) => { const url = new URL(req.url ?? '/', 'http://x'); if (!sanh.nhanUpgrade(req, url, socket, head)) socket.destroy(); });
  await new Promise<void>((ok) => server.listen(0, '127.0.0.1', ok));
  goc = `127.0.0.1:${(server.address() as AddressInfo).port}`;
}
afterEach(async () => {
  for (const w of mo.splice(0)) { try { w.close(); } catch { /* đã đóng */ } }
  sanh.dong();
  await new Promise((ok) => server.close(ok));
});

type May = { ws: WebSocket; sid: string; tin: Record<string, unknown>[]; gui: (m: unknown) => void; cuoi: (t: string) => Record<string, unknown> | undefined; tat: (t: string) => Record<string, unknown>[] };
async function may(ten: string, ph?: string): Promise<May> {
  const ws = new WebSocket(`ws://${goc}/ws/sanh?ten=${encodeURIComponent(ten)}&tt=chu${ph ? `&ph=${ph}` : ''}`);
  mo.push(ws);
  const tin: Record<string, unknown>[] = [];
  const sid = await new Promise<string>((ok, hong) => {
    ws.onmessage = (e) => { const m = JSON.parse(String(e.data)) as Record<string, unknown>; tin.push(m); if (m.t === 'chao') ok(String(m.sid)); };
    ws.onerror = () => hong(new Error('không nối được'));
  });
  return {
    ws, sid, tin, gui: (m) => ws.send(JSON.stringify(m)),
    cuoi: (t) => [...tin].reverse().find((x) => x.t === t), tat: (t) => tin.filter((x) => x.t === t)
  };
}
const cho = (ms = 60): Promise<void> => new Promise((ok) => setTimeout(ok, ms));
const DAU = { id: 'van1', t0: 1_000_000, cfg: { mode: 'classic', cols: 4, rows: 4, symbols: ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'], seed: 9 }, ui: { back: 'stars' } };
const N = (seq: number, o?: number): unknown[] => (o === undefined ? [seq, 1, seq * 100] : [seq, 2, seq * 100, o]);
const BAN = { cols: 4, rows: 4, n: 16, o: [], players: [] };

/** Người chơi app mới: khai sự kiện, gửi khởi đầu + `n` nước. */
async function phat(ten = 'Mia', n = 3, ph?: string): Promise<May> {
  const chu = await may(ten, ph);
  chu.gui({ t: 'vs', bat: true, tt: true, sk: 1 });
  chu.gui({ t: 'vsDau', d: DAU, c: 2_000_000 });
  if (n) chu.gui({ t: 'vsSk', id: 'van1', sk: Array.from({ length: n }, (_, i) => N(i + 1, i)), c: 2_000_100 });
  await cho();
  return chu;
}

describe('máy chủ: xem ván bằng sự kiện', () => {
  it('lời chào: `xvSk` chỉ khi có kho, `hb` (trả nhịp tim `p`) luôn có', async () => {
    await dung(false);
    const a = await may('An');
    expect(a.cuoi('chao')).toMatchObject({ xv: 1, hb: 1 });
    expect(a.cuoi('chao')?.xvSk).toBeUndefined();
    a.gui({ t: 'p' });
    await cho();
    expect(a.cuoi('p')).toEqual({ t: 'p' });
    for (const w of mo.splice(0)) w.close();
    sanh.dong(); await new Promise((ok) => server.close(ok));
    await dung();
    const b = await may('Bình');
    expect(b.cuoi('chao')?.xvSk).toBe(1);
  });

  it('khai `sk` → vsCo rỗng; khởi đầu + nước vào kho đúng thứ tự; người vào giữa chừng nhận cả ván (vsLai) rồi nước mới', async () => {
    await dung();
    const chu = await may('Mia');
    chu.gui({ t: 'vs', bat: true, tt: true, sk: 1 });
    await cho();
    expect(chu.cuoi('vsCo')).toEqual({ t: 'vsCo' });
    chu.gui({ t: 'vsDau', d: DAU, c: 2_000_000 });
    chu.gui({ t: 'vsSk', id: 'van1', sk: [N(1), N(2, 5)] });
    chu.gui({ t: 'vsSk', id: 'van1', sk: [N(2, 5), N(3)] });   // gửi bù trùng seq 2: bỏ
    await cho();
    const khoa = `${chu.sid}:van1`;
    expect(kho.ds.get(khoa)?.map((s) => JSON.parse(s))).toEqual([DAU, N(1), N(2, 5), N(3)]);
    const xem = await may('Leo');
    xem.gui({ t: 'vsXem', sid: chu.sid, sk: 1 });
    await cho();
    expect(xem.cuoi('vsVao')).toMatchObject({ sid: chu.sid, sk: 1 });
    expect(xem.cuoi('vsLai')).toMatchObject({ id: 'van1', d: DAU, sk: [N(1), N(2, 5), N(3)] });
    expect(typeof xem.cuoi('vsLai')?.c).toBe('number');
    expect(xem.cuoi('vsBan')).toBeUndefined();
    // người chơi không phải gửi ảnh chụp: mọi người xem đều đi đường sự kiện
    expect(chu.cuoi('vsSo')).toMatchObject({ n: 1, ban: false });
    chu.gui({ t: 'vsSk', id: 'van1', sk: [N(4, 7)], c: 2_000_500 });
    chu.gui({ t: 'vsKq', id: 'van1', kq: { s: { score: 10 } } });
    await cho();
    expect(xem.cuoi('vsSk')).toEqual({ t: 'vsSk', id: 'van1', sk: [N(4, 7)], c: 2_000_500 });
    expect(xem.cuoi('vsKq')).toMatchObject({ id: 'van1', kq: { s: { score: 10 } } });
    // người xem tự xin lại (thấy hở seq)
    xem.gui({ t: 'vsLai' });
    await cho();
    expect((xem.cuoi('vsLai')?.sk as unknown[]).length).toBe(4);
    // ván mới: kho bỏ ván cũ, người xem nhận khởi đầu mới
    chu.gui({ t: 'vsDau', d: { ...DAU, id: 'van2' } });
    await cho();
    expect(kho.ds.has(khoa)).toBe(false);
    expect((xem.cuoi('vsDau')?.d as { id: string }).id).toBe('van2');
    // hết ván: xoá khỏi kho
    chu.gui({ t: 'vs', bat: false });
    await cho();
    expect(kho.ds.size).toBe(0);
    expect(xem.cuoi('vsHet')).toBeTruthy();
  });

  it('người chơi gửi hở seq → máy chủ báo vsCo (đang có tới đâu) để gửi bù', async () => {
    await dung();
    const chu = await phat('Mia', 2);
    chu.gui({ t: 'vsSk', id: 'van1', sk: [N(5)] });
    await cho();
    expect(chu.cuoi('vsCo')).toEqual({ t: 'vsCo', id: 'van1', seq: 2 });
    expect(kho.ds.get(`${chu.sid}:van1`)).toHaveLength(3);
  });

  it('kho MẤT dữ liệu (hết hạn) khi có người vào xem → xin người chơi gửi lại (vsXin); gửi lại tới người xem', async () => {
    await dung();
    const chu = await phat('Mia', 3);
    kho.ds.clear();
    const xem = await may('Leo');
    xem.gui({ t: 'vsXem', sid: chu.sid, sk: 1 });
    await cho();
    expect(chu.cuoi('vsXin')).toBeTruthy();
    expect(xem.cuoi('vsLai')).toBeUndefined();
    chu.gui({ t: 'vsDau', d: DAU });
    chu.gui({ t: 'vsSk', id: 'van1', sk: [N(1), N(2), N(3)] });
    await cho();
    expect(xem.cuoi('vsDau')).toBeTruthy();
    expect(xem.cuoi('vsSk')?.sk).toEqual([N(1), N(2), N(3)]);
    expect(kho.ds.get(`${chu.sid}:van1`)).toHaveLength(4);
  });

  it('kho HỎNG → ván về đường ảnh chụp: người chơi được bảo gửi ảnh (ban), người xem sự kiện nhận vsBan', async () => {
    await dung();
    const chu = await phat('Mia', 2);
    const xem = await may('Leo');
    xem.gui({ t: 'vsXem', sid: chu.sid, sk: 1 });
    await cho();
    expect(chu.cuoi('vsSo')?.ban).toBe(false);
    kho.hong = true;
    chu.gui({ t: 'vsSk', id: 'van1', sk: [N(3)] });
    await cho();
    expect(chu.cuoi('vsSo')?.ban).toBe(true);
    chu.gui({ t: 'vsBan', v: BAN });
    await cho();
    expect(xem.cuoi('vsBan')?.v).toEqual(BAN);
    // ván MỚI thử lại kho (đã lành) → về đường sự kiện
    kho.hong = false;
    chu.gui({ t: 'vsDau', d: { ...DAU, id: 'van2' } });
    await cho();
    expect(chu.cuoi('vsSo')?.ban).toBe(false);
  });

  it('APP CŨ hai chiều: người xem cũ (không `sk`) → người chơi mới gửi CẢ ảnh chụp, chỉ người cũ nhận ảnh; người chơi cũ → người xem mới nhận ảnh', async () => {
    await dung();
    const chu = await phat('Mia', 2);
    const moi = await may('Leo');
    const cu = await may('Kai');
    moi.gui({ t: 'vsXem', sid: chu.sid, sk: 1 });
    cu.gui({ t: 'vsXem', sid: chu.sid });
    await cho();
    expect(cu.cuoi('vsVao')?.sk).toBeUndefined();
    expect(chu.cuoi('vsSo')).toMatchObject({ n: 2, ban: true });
    chu.gui({ t: 'vsBan', v: BAN });
    chu.gui({ t: 'vsSk', id: 'van1', sk: [N(3)] });
    await cho();
    expect(cu.cuoi('vsBan')?.v).toEqual(BAN);
    expect(cu.cuoi('vsSk')).toBeUndefined();
    expect(moi.cuoi('vsBan')).toBeUndefined();
    expect(moi.cuoi('vsSk')?.sk).toEqual([N(3)]);
    cu.gui({ t: 'vsBo' });
    await cho();
    expect(chu.cuoi('vsSo')).toMatchObject({ n: 1, ban: false });

    // người chơi app cũ: không khai sk, chỉ ảnh chụp
    const chuCu = await may('Old');
    chuCu.gui({ t: 'vs', bat: true, tt: true });
    await cho();
    const xem = await may('Ny');
    xem.gui({ t: 'vsXem', sid: chuCu.sid, sk: 1 });
    await cho();
    expect(xem.cuoi('vsVao')?.sk).toBeUndefined();
    expect(chuCu.cuoi('vsSo')).toEqual({ t: 'vsSo', n: 1, ds: [{ ten: 'Ny', mat: '🦊' }] });   // không có `ban` lạ cho app cũ
    chuCu.gui({ t: 'vsBan', v: BAN });
    await cho();
    expect(xem.cuoi('vsBan')?.v).toEqual(BAN);
  });

  it('máy chủ KHÔNG có kho: `sk` bị lờ, đi ảnh chụp như cũ', async () => {
    await dung(false);
    const chu = await may('Mia');
    chu.gui({ t: 'vs', bat: true, tt: true, sk: 1 });
    chu.gui({ t: 'vsDau', d: DAU });
    await cho();
    expect(chu.cuoi('vsCo')).toBeUndefined();
    const xem = await may('Leo');
    xem.gui({ t: 'vsXem', sid: chu.sid, sk: 1 });
    await cho();
    expect(xem.cuoi('vsVao')?.sk).toBeUndefined();
    expect(xem.cuoi('vsDau')).toBeUndefined();
  });

  it('CHỜ 15 GIÂY: người chơi (có mã phiên) mất kết nối → người xem nhận vsMat, KHÔNG bị đẩy; nối lại cùng phiên → vsVe, ván tiếp tục', async () => {
    await dung();
    const chu = await phat('Mia', 2, 'phienabc123');
    const xem = await may('Leo');
    xem.gui({ t: 'vsXem', sid: chu.sid, sk: 1 });
    await cho();
    const khoa = chu.sid;
    chu.ws.close();
    await cho(100);
    expect(xem.cuoi('vsMat')).toBeTruthy();
    expect(xem.cuoi('vsHet')).toBeUndefined();
    // vẫn trong danh sách / vẫn vào xem được trong lúc chờ
    const xem2 = await may('Kai');
    xem2.gui({ t: 'vsXem', sid: khoa, sk: 1 });
    await cho();
    expect(xem2.cuoi('vsVao')).toBeTruthy();
    expect(xem2.cuoi('vsMat')).toBeTruthy();
    const lai = await may('Mia', 'phienabc123');
    lai.gui({ t: 'vs', bat: true, tt: true, sk: 1 });
    await cho();
    expect(xem.cuoi('vsVe')).toBeTruthy();
    // máy chủ báo đang có tới seq 2 → app gửi bù
    expect(lai.cuoi('vsCo')).toEqual({ t: 'vsCo', id: 'van1', seq: 2 });
    lai.gui({ t: 'vsSk', id: 'van1', sk: [N(3), N(4)] });
    await cho();
    expect(xem.cuoi('vsSk')?.sk).toEqual([N(3), N(4)]);
    expect(lai.cuoi('vsSo')?.n).toBe(2);
    // khoá ván giữ nguyên (người xem nối lại vẫn tìm thấy)
    expect(kho.ds.has(`${khoa}:van1`)).toBe(true);
    await cho(500);
    expect(xem.cuoi('vsHet')).toBeUndefined();
  });

  it('mất kết nối quá hạn chờ → người xem vsHet, kho xoá ván; không mã phiên (app cũ) → vsHet ngay', async () => {
    await dung();
    const chu = await phat('Mia', 1, 'phienxyz789');
    const xem = await may('Leo');
    xem.gui({ t: 'vsXem', sid: chu.sid, sk: 1 });
    await cho();
    chu.ws.close();
    await cho(150);
    expect(xem.cuoi('vsHet')).toBeUndefined();
    await cho(400);
    expect(xem.cuoi('vsHet')).toBeTruthy();
    expect(kho.ds.size).toBe(0);

    const chu2 = await phat('Ny', 1);
    const xem2 = await may('Kai');
    xem2.gui({ t: 'vsXem', sid: chu2.sid, sk: 1 });
    await cho();
    chu2.ws.close();
    await cho(100);
    expect(xem2.cuoi('vsHet')).toBeTruthy();
  });

  it('không tự xem ván mình (kể cả kết nối khác cùng phiên app)', async () => {
    await dung();
    const chu = await phat('Mia', 1, 'phientuxem1');
    const minh = await may('Mia', 'phientuxem1');
    minh.gui({ t: 'vsXem', sid: chu.sid, sk: 1 });
    await cho();
    expect(minh.cuoi('vsHet')).toBeTruthy();
  });

  it('rớt kết nối NGAY sau nước tạm dừng → vsMat kèm `dung` (màn xem báo tạm dừng); nước khác sau đó thì không', async () => {
    await dung();
    const chu = await phat('Mia', 2, 'phiendung01');
    const xem = await may('Leo');
    xem.gui({ t: 'vsXem', sid: chu.sid, sk: 1 });
    await cho();
    chu.gui({ t: 'vsSk', id: 'van1', sk: [[3, 3, 900]] });
    await cho();
    chu.ws.close();
    await cho(100);
    expect(xem.cuoi('vsMat')).toEqual({ t: 'vsMat', dung: 1 });
    // người vào xem trong lúc chờ cũng được báo tạm dừng
    const xem2 = await may('Kai');
    xem2.gui({ t: 'vsXem', sid: chu.sid, sk: 1 });
    await cho();
    expect(xem2.cuoi('vsMat')).toEqual({ t: 'vsMat', dung: 1 });
    const lai = await may('Mia', 'phiendung01');
    lai.gui({ t: 'vs', bat: true, tt: true, sk: 1 });
    lai.gui({ t: 'vsSk', id: 'van1', sk: [[4, 4, 5000], [5, 2, 5100, 1]] });
    await cho();
    lai.ws.close();
    await cho(100);
    expect(xem.cuoi('vsMat')).toEqual({ t: 'vsMat' });
  });
});
