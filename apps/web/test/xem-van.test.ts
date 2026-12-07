// @vitest-environment node
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { moSanh, type Sanh } from '../../node-server/src/sanh';

/**
 * XEM VÁN NGƯỜI KHÁC (02.12.2026, mockup duyệt https://claude.ai/artifact/LFxgEJ3vLzAfZuDUQSk2cC). Máy chủ sảnh THẬT trên cổng
 * tạm, các máy giả nối như app: người chơi phát ván, người xem vào xem / thả emoji, công tắc tương tác, danh sách cho sảnh.
 */
let sanh: Sanh;
let server: Server;
let goc = '';
const mo: WebSocket[] = [];

async function dung(xemVan?: boolean): Promise<void> {
  sanh = moSanh({ xemPhong: () => null, avatars: ['🦊'], ...(xemVan === undefined ? {} : { xemVan }) });
  server = createServer((req, res) => { const url = new URL(req.url ?? '/', 'http://x'); if (!sanh.xuLyHttp(req, res, url)) { res.writeHead(404); res.end(); } });
  server.on('upgrade', (req, socket, head) => { const url = new URL(req.url ?? '/', 'http://x'); if (!sanh.nhanUpgrade(req, url, socket, head)) socket.destroy(); });
  await new Promise<void>((ok) => server.listen(0, '127.0.0.1', ok));
  goc = `127.0.0.1:${(server.address() as AddressInfo).port}`;
}
beforeEach(() => dung());
afterEach(async () => {
  for (const w of mo.splice(0)) { try { w.close(); } catch { /* đã đóng */ } }
  sanh.dong();
  await new Promise((ok) => server.close(ok));
});

type May = { ws: WebSocket; sid: string; tin: Record<string, unknown>[]; gui: (m: unknown) => void; cuoi: (t: string) => Record<string, unknown> | undefined };
async function may(ten: string): Promise<May> {
  const ws = new WebSocket(`ws://${goc}/ws/sanh?ten=${encodeURIComponent(ten)}&tt=chu`);
  mo.push(ws);
  const tin: Record<string, unknown>[] = [];
  const sid = await new Promise<string>((ok, hong) => {
    ws.onmessage = (e) => { const m = JSON.parse(String(e.data)) as Record<string, unknown>; tin.push(m); if (m.t === 'chao') ok(String(m.sid)); };
    ws.onerror = () => hong(new Error('không nối được'));
  });
  return { ws, sid, tin, gui: (m) => ws.send(JSON.stringify(m)), cuoi: (t) => [...tin].reverse().find((x) => x.t === t) };
}
const cho = (ms = 60): Promise<void> => new Promise((ok) => setTimeout(ok, ms));
const BAN = { cols: 4, rows: 3, n: 12, o: [{ index: 0, state: 'up', symbol: '🐶' }], players: [] };

describe('máy chủ: xem ván người khác (xem-van.ts)', () => {
  it('lời chào có `xv`; XEM_VAN=0 thì không (app ẩn tính năng)', async () => {
    const a = await may('An');
    expect(a.cuoi('chao')?.xv).toBe(1);
    for (const w of mo.splice(0)) w.close();
    sanh.dong(); await new Promise((ok) => server.close(ok));
    await dung(false);
    const b = await may('Bình');
    expect(b.cuoi('chao')?.xv).toBeUndefined();
  });

  it('ván lên danh sách sảnh (vsDs) kèm loại ván từ `hd`; hết ván thì biến mất', async () => {
    const chu = await may('Mia');
    const xem = await may('Leo');
    xem.gui({ t: 'xemPhong', bat: true });
    chu.gui({ t: 'hd', hd: { l: 'may', may: 'rong', the: 20 } });
    chu.gui({ t: 'vs', bat: true, tt: true });
    await cho(1000);
    const ds = xem.cuoi('vsDs')?.ds as { sid: string; ten: string; hd: Record<string, unknown>; n: number; tt: boolean }[];
    expect(ds).toHaveLength(1);
    expect(ds[0]).toMatchObject({ sid: chu.sid, ten: 'Mia', hd: { l: 'may', may: 'rong', the: 20 }, n: 0, tt: true });
    chu.gui({ t: 'vs', bat: false });
    await cho(1000);
    expect(xem.cuoi('vsDs')?.ds).toEqual([]);
  });

  it('chỉ gửi bàn khi có người xem: người xem vào → người chơi nhận vsSo 1 → bàn chuyển tới người xem', async () => {
    const chu = await may('Mia');
    const xem = await may('Leo');
    chu.gui({ t: 'vs', bat: true, tt: true });
    await cho();
    chu.gui({ t: 'vsBan', v: BAN });   // chưa ai xem: máy chủ bỏ, không giữ
    await cho();
    xem.gui({ t: 'vsXem', sid: chu.sid });
    await cho();
    expect(xem.cuoi('vsVao')).toMatchObject({ sid: chu.sid, ten: 'Mia', tt: true, n: 1 });
    expect(xem.cuoi('vsBan')).toBeUndefined();
    expect(chu.cuoi('vsSo')?.n).toBe(1);
    chu.gui({ t: 'vsBan', v: BAN });
    await cho();
    expect(xem.cuoi('vsBan')?.v).toEqual(BAN);
    // người xem thứ hai vào sau: nhận NGAY bàn mới nhất
    const xem2 = await may('Kai');
    xem2.gui({ t: 'vsXem', sid: chu.sid });
    await cho();
    expect(xem2.cuoi('vsBan')?.v).toEqual(BAN);
    expect(chu.cuoi('vsSo')?.n).toBe(2);
    xem2.gui({ t: 'vsBo' });
    await cho();
    expect(chu.cuoi('vsSo')?.n).toBe(1);
  });

  it('emoji: tới người chơi + mọi người xem; tắt tương tác thì máy chủ nuốt và báo vsTt cho người xem', async () => {
    const chu = await may('Mia');
    const xem = await may('Leo');
    chu.gui({ t: 'vs', bat: true, tt: true });
    await cho();
    xem.gui({ t: 'vsXem', sid: chu.sid });
    await cho();
    xem.gui({ t: 'vsEm', e: '😂' });
    xem.gui({ t: 'vsEm', e: 'không-phải-emoji' });
    await cho();
    expect(chu.tin.filter((m) => m.t === 'vsEm').map((m) => m.e)).toEqual(['😂']);
    expect(xem.cuoi('vsEm')).toMatchObject({ e: '😂', toi: true });
    chu.gui({ t: 'vs', bat: true, tt: false });
    await cho();
    expect(xem.cuoi('vsTt')?.tt).toBe(false);
    xem.gui({ t: 'vsEm', e: '❤️' });
    await cho();
    expect(chu.tin.filter((m) => m.t === 'vsEm')).toHaveLength(1);
  });

  it('người chơi thả emoji lại → tới mọi người xem (kèm tên, cờ chu); emoji lạ bị bỏ', async () => {
    const chu = await may('Mia');
    const xem = await may('Leo');
    chu.gui({ t: 'vs', bat: true });
    await cho();
    xem.gui({ t: 'vsXem', sid: chu.sid });
    await cho();
    chu.gui({ t: 'vsEm', e: '❤️' });
    chu.gui({ t: 'vsEm', e: 'xx' });
    await cho();
    expect(xem.tin.filter((m) => m.t === 'vsEm')).toEqual([{ t: 'vsEm', e: '❤️', tu: 'Mia', chu: true }]);
  });

  it('chống spam emoji: tối đa 6 cái mỗi 5 giây', async () => {
    const chu = await may('Mia');
    const xem = await may('Leo');
    chu.gui({ t: 'vs', bat: true });
    await cho();
    xem.gui({ t: 'vsXem', sid: chu.sid });
    await cho();
    for (let i = 0; i < 10; i++) xem.gui({ t: 'vsEm', e: '😂' });
    await cho(100);
    expect(chu.tin.filter((m) => m.t === 'vsEm')).toHaveLength(6);
  });

  it('người chơi rời / đóng app → người xem nhận vsHet; ván không có / tự xem mình → vsHet', async () => {
    const chu = await may('Mia');
    const xem = await may('Leo');
    xem.gui({ t: 'vsXem', sid: chu.sid });   // chưa phát
    await cho();
    expect(xem.cuoi('vsHet')).toBeTruthy();
    chu.gui({ t: 'vs', bat: true });
    chu.gui({ t: 'vsXem', sid: chu.sid });
    await cho();
    expect(chu.cuoi('vsHet')).toBeTruthy();
    xem.tin.length = 0;
    xem.gui({ t: 'vsXem', sid: chu.sid });
    await cho();
    expect(xem.cuoi('vsVao')).toBeTruthy();
    chu.ws.close();
    await cho(100);
    expect(xem.cuoi('vsHet')).toBeTruthy();
  });

  it('gói bàn lớn (≤ 16 KB) qua được; tin khác vẫn trần 1 KB (bỏ, không đóng kết nối)', async () => {
    const chu = await may('Mia');
    const xem = await may('Leo');
    chu.gui({ t: 'vs', bat: true });
    await cho();
    xem.gui({ t: 'vsXem', sid: chu.sid });
    await cho();
    const lon = { ...BAN, o: Array.from({ length: 88 }, (_, i) => ({ index: i, state: 'matched', symbol: '🦄', by: 'p1' })) };
    chu.gui({ t: 'vsBan', v: lon });
    await cho();
    expect((xem.cuoi('vsBan')?.v as typeof lon).o).toHaveLength(88);
    chu.gui({ t: 'ten', ten: 'x'.repeat(1500) });   // tin thường > 1 KB: bị bỏ, kết nối vẫn sống
    await cho();
    expect((xem.cuoi('vsBan')?.v as typeof lon).o).toHaveLength(88);
    expect(chu.ws.readyState).toBe(1);
    expect(sanh.soNguoi()).toBe(2);
  });
});

describe('client: khung chung theo loại gói (lib/xem-van.ts)', () => {
  it('gói không có `k` là ghép cặp (app 1.11.63); `tim` / `mua` không mở gói ghép cặp', async () => {
    const m = await import('@/lib/xem-van');
    m.xemVanCua('abc');
    m.nhanTinXv({ t: 'vsVao', sid: 'abc', ten: 'Mia', mat: '🐼', hd: { l: 'tim' }, tt: true, n: 1 });
    m.nhanTinXv({ t: 'vsBan', v: { cols: 2, rows: 1, n: 2, o: [], players: [] } });
    expect(m.loaiXem.value).toBe('cap');
    expect(m.banXem.value?.cards).toHaveLength(2);
    m.nhanTinXv({ t: 'vsBan', v: { k: 'tim', soThe: 5, hinh: ['', '', '', '', ''], hinhDich: null, dich: null, nhip: 'up', chon: null, luot: 0, soLuot: 10, nguoi: [] } });
    expect(m.loaiXem.value).toBe('tim');
    expect(m.banXem.value).toBeNull();
    m.nhanTinXv({ t: 'vsBan', v: { k: 'mua', soCot: 6, soHang: 8, la: [[1, 0, 2.5, '🐶', 0]], diem: 0, cap: 1, chuoi: 0, xong: false } });
    expect(m.loaiXem.value).toBe('mua');
    m.thoiXemVan();
    expect(m.goiXem.value).toBeNull();
  });
  it('tên loại ván cho Tìm Thẻ / Mưa Thẻ', async () => {
    const { tenLoaiVan } = await import('@/lib/ten-loai-van');
    expect(tenLoaiVan({ l: 'tim', the: 5 })).toContain('Tìm Thẻ');
    expect(tenLoaiVan({ l: 'mua' })).toBe('Mưa Thẻ');
    // nói rõ chơi với ai (08.12.2026): không còn "2 người cùng máy" (đọc thành "với bot")
    expect(tenLoaiVan({ l: 'nhanh', n: 1 })).toBe('Chơi một mình');
    expect(tenLoaiVan({ l: 'nhanh', n: 2 })).toBe('Với 1 người');
    expect(tenLoaiVan({ l: 'nhanh', n: 3, the: 20 })).toMatch(/^Với 2 người · /);
    expect(tenLoaiVan({ l: 'may', n: 2 })).toBe('Với máy');
    expect(tenLoaiVan({ l: 'may', n: 3 })).toBe('Với 1 người và 1 máy');
    expect(tenLoaiVan({ l: 'nhanh', n: 3 })).not.toMatch(/máy/);
  });
});

describe('mời người đang đấu máy online (02.12.2026)', () => {
  it('app khai `choi` khi ở phòng online chỉ có máy → lên bảng mời kèm cờ `may`, mời được', async () => {
    const kai = await may('Kai');
    const leo = await may('Leo');
    kai.gui({ t: 'tt', tt: 'choi' });
    kai.gui({ t: 'hd', hd: { l: 'online', o: 'playing' } });
    await cho();
    const r = await fetch(`http://${goc}/api/sanh/ds-sanh`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ toi: leo.sid }) });
    const j = await r.json() as { ds: { sid: string; tt: string; may?: boolean }[] };
    expect(j.ds.find((d) => d.sid === kai.sid)).toMatchObject({ tt: 'choi', may: true });
  });
});
