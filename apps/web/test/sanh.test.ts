// @vitest-environment node
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { AVATAR_HO_SO, MAU_HO_SO, type PublicRoom } from '@mm/engine';
import { CACH_MOI_LAI_MS, HAN_MOI_MS, MOI_MOI_PHUT, NHIP_PHONG_MS, moSanh, type Sanh, type XemPhong } from '../../node-server/src/sanh';

/**
 * SẢNH — mời người đang online vào phòng chờ (21.11.2026). Chạy server THẬT trên cổng tạm, máy giả nối
 * WebSocket như app: kiểm xác thực chủ phòng, lời mời tới đúng máy, và các luật chống làm phiền.
 */
const ROOT = new URL('../src/', import.meta.url);
const doc = (p: string): string => readFileSync(new URL(p, ROOT), 'utf8');

let gio = 1_000_000;
let phong: Record<string, XemPhong>;
let dsCongKhai: PublicRoom[] = [];
let soLanDoc = 0;
let sanh: Sanh;
let server: Server;
let goc = '';
const mo: WebSocket[] = [];

beforeEach(async () => {
  gio = 1_000_000;
  dsCongKhai = []; soLanDoc = 0;
  phong = {
    '482913': { status: 'lobby', hostToken: 'tok-chu', host: { ten: 'Hổ Con', mat: '🐯' }, nguoi: 2, may: 1, toiDa: 4, soThe: 12 }
  };
  sanh = moSanh({
    xemPhong: (ma) => phong[ma] ?? null, avatars: ['🦊'], now: () => gio,
    dsPhong: async () => { soLanDoc++; return dsCongKhai; },
    // Giả lớp tài khoản: phiên "phien-7" = tài khoản 7; mã khách hợp lệ = chuỗi dài ≥ 22
    xacDinh: (khach, token) => (token === 'phien-7' ? 'u:7' : typeof khach === 'string' && khach.length >= 22 ? `k:${khach}` : null)
  });
  server = createServer((req, res) => {
    const url = new URL(req.url ?? '/', 'http://x');
    if (!sanh.xuLyHttp(req, res, url)) { res.writeHead(404); res.end(); }
  });
  server.on('upgrade', (req, socket, head) => {
    const url = new URL(req.url ?? '/', 'http://x');
    if (!sanh.nhanUpgrade(req, url, socket, head)) socket.destroy();
  });
  await new Promise<void>((ok) => server.listen(0, '127.0.0.1', ok));
  goc = `127.0.0.1:${(server.address() as AddressInfo).port}`;
});
afterEach(async () => {
  for (const w of mo.splice(0)) { try { w.close(); } catch { /* đã đóng */ } }
  sanh.dong();
  await new Promise((ok) => server.close(ok));
});

/** Máy giả: nối sảnh, chờ `chao`, gom tin nhận được. */
async function may(ten = '', tt = 'chu', them = ''): Promise<{ ws: WebSocket; sid: string; tin: Record<string, unknown>[] }> {
  const ws = new WebSocket(`ws://${goc}/ws/sanh?ten=${encodeURIComponent(ten)}&tt=${tt}${them}`);
  mo.push(ws);
  const tin: Record<string, unknown>[] = [];
  const sid = await new Promise<string>((ok, hong) => {
    ws.onmessage = (e) => {
      const m = JSON.parse(String(e.data)) as Record<string, unknown>;
      tin.push(m);
      if (m.t === 'chao') ok(String(m.sid));
    };
    ws.onerror = () => hong(new Error('không nối được'));
  });
  return { ws, sid, tin };
}
const post = async (duong: string, body: unknown): Promise<{ status: number; j: Record<string, unknown> }> => {
  const r = await fetch(`http://${goc}${duong}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  return { status: r.status, j: (await r.json()) as Record<string, unknown> };
};
const cho = (ms = 60): Promise<void> => new Promise((ok) => setTimeout(ok, ms));
const CHU = { ma: '482913', token: 'tok-chu' };

describe('server: sanh.ts', () => {
  it('chỉ CHỦ PHÒNG (đúng token) xem được danh sách; tên và trạng thái đúng, không lộ mã máy', async () => {
    const a = await may('Cáo Nhỏ');
    const b = await may('', 'choi');
    expect((await post('/api/sanh/ds', { ma: '482913', token: 'sai' })).status).toBe(403);
    expect((await post('/api/sanh/ds', { ma: '999999', token: 'tok-chu' })).status).toBe(403);
    const { status, j } = await post('/api/sanh/ds', CHU);
    expect(status).toBe(200);
    const ds = j.ds as Array<Record<string, unknown>>;
    expect(ds.map((n) => n.sid)).toEqual([a.sid, b.sid]);   // người ở trang chủ lên trước
    expect(ds[0]).toMatchObject({ ten: 'Cáo Nhỏ', tt: 'chu', mat: '🦊' });
    expect(ds[1]).toMatchObject({ ten: '', tt: 'choi' });
    expect(Object.keys(ds[0]!).sort()).toEqual(['mat', 'sid', 'ten', 'tt']);
  });

  it('mời → đúng máy đó nhận thẻ mời (mã phòng, người mời, số người, số thẻ); máy khác không', async () => {
    const a = await may('A');
    const b = await may('B');
    const { j } = await post('/api/sanh/moi', { ...CHU, sid: a.sid });
    expect(j).toEqual({ ok: true, han: HAN_MOI_MS, cach: CACH_MOI_LAI_MS });
    await cho();
    const moi = a.tin.find((m) => m.t === 'moi');
    expect(moi).toMatchObject({ ma: '482913', tu: { ten: 'Hổ Con', mat: '🐯' }, nguoi: 2, toiDa: 4, soThe: 12, han: HAN_MOI_MS });
    expect(b.tin.some((m) => m.t === 'moi')).toBe(false);
  });

  it('chống làm phiền: một lời mời treo mỗi người, mời lại phải chờ, bị "Để sau" là khoá với phòng đó', async () => {
    phong['111111'] = { ...phong['482913']!, hostToken: 'tok-2' };
    const a = await may('A');
    expect((await post('/api/sanh/moi', { ...CHU, sid: a.sid })).j.ok).toBe(true);
    // phòng khác mời khi lời mời đầu còn treo
    expect((await post('/api/sanh/moi', { ma: '111111', token: 'tok-2', sid: a.sid })).j.loi).toBe('banMoi');
    // cùng phòng mời lại ngay
    expect((await post('/api/sanh/moi', { ...CHU, sid: a.sid })).j.loi).toBe('vuaMoi');
    // danh sách của chủ phòng thấy "đã mời" đang đếm ngược
    const ds = (await post('/api/sanh/ds', CHU)).j.ds as Array<Record<string, unknown>>;
    expect(ds[0]!.daMoi).toBe(HAN_MOI_MS);
    // …và còn bao lâu mới mời lại được (nút Mời thành vạch chờ suốt khoảng này, không sáng lại sau 20 giây)
    expect(ds[0]!.choMoi).toBe(CACH_MOI_LAI_MS);
    gio += HAN_MOI_MS + 1;
    const ds2 = (await post('/api/sanh/ds', CHU)).j.ds as Array<Record<string, unknown>>;
    expect(ds2[0]!.daMoi).toBeUndefined();
    expect(ds2[0]!.choMoi).toBe(CACH_MOI_LAI_MS - HAN_MOI_MS - 1);
    gio -= HAN_MOI_MS + 1;
    // người kia bấm Để sau → phòng đó bị khoá dù đã qua thời gian chờ
    const id = a.tin.find((m) => m.t === 'moi')!.id;
    a.ws.send(JSON.stringify({ t: 'tuChoi', id }));
    await cho();
    gio += CACH_MOI_LAI_MS + 1;
    expect((await post('/api/sanh/moi', { ...CHU, sid: a.sid })).j.loi).toBe('tuChoi');
    expect(((await post('/api/sanh/ds', CHU)).j.ds as Array<Record<string, unknown>>)[0]!.tuChoi).toBe(true);
    // phòng KHÁC vẫn mời được (lời mời cũ đã gỡ)
    expect((await post('/api/sanh/moi', { ma: '111111', token: 'tok-2', sid: a.sid })).j.ok).toBe(true);
  });

  it('phòng đầy / đang chơi / người đã thoát thì không mời được; mỗi phòng tối đa MOI_MOI_PHUT lời mời một phút', async () => {
    const a = await may('A');
    // 02.12.2026: chỉ mời khi đúng 1 người thật — 2 người thật trở lên thì chặn; kín ghế vì máy vẫn mời được (người vào thế chỗ máy)
    phong['482913'] = { ...phong['482913']!, nguoi: 2, may: 0 };
    expect((await post('/api/sanh/moi', { ...CHU, sid: a.sid })).j.loi).toBe('duNguoi');
    phong['482913'] = { ...phong['482913']!, nguoi: 4, may: 0 };
    expect((await post('/api/sanh/moi', { ...CHU, sid: a.sid })).j.loi).toBe('duNguoi');
    phong['482913'] = { ...phong['482913']!, nguoi: 1, may: 0, toiDa: 1 };
    expect((await post('/api/sanh/moi', { ...CHU, sid: a.sid })).j.loi).toBe('day');
    phong['482913'] = { ...phong['482913']!, nguoi: 4, may: 3, toiDa: 4 };
    expect((await post('/api/sanh/moi', { ...CHU, sid: 'khong-co' })).j.loi).toBe('khongCo');   // đã qua chốt phòng đầy
    phong['482913'] = { ...phong['482913']!, nguoi: 2, may: 1 };
    phong['482913'] = { ...phong['482913']!, nguoi: 2, status: 'playing' };
    expect((await post('/api/sanh/moi', { ...CHU, sid: a.sid })).j.loi).toBe('dangChoi');
    expect((await post('/api/sanh/ds', CHU)).j.ds).toEqual([]);
    phong['482913']!.status = 'lobby';
    expect((await post('/api/sanh/moi', { ...CHU, sid: 'khong-co' })).j.loi).toBe('khongCo');
    const ds: string[] = [];
    for (let i = 0; i <= MOI_MOI_PHUT; i++) ds.push((await may(`N${i}`)).sid);
    const kq: unknown[] = [];
    for (const sid of ds) { const { j } = await post('/api/sanh/moi', { ...CHU, sid }); kq.push(j.ok ?? j.loi); }
    expect(kq.slice(0, MOI_MOI_PHUT).every((x) => x === true)).toBe(true);
    expect(kq[MOI_MOI_PHUT]).toBe('nhieuQua');
  });

  it('bảng xếp hạng: danh tính gửi qua tin nhắn → online/rảnh; ở phòng online → "Đang chơi", không mời được', async () => {
    const a = await may('A');
    expect(sanh.trangThai('u:7')).toBeNull();   // chưa xưng danh
    a.ws.send(JSON.stringify({ t: 'ai', token: 'phien-7' }));
    await cho();
    expect(sanh.trangThai('u:7')).toEqual({ sid: a.sid, ban: false });
    // Vào phòng online: vẫn nối (để bảng hiện "Đang chơi") nhưng không có sid, không lên danh sách mời, mời bị chặn
    a.ws.send(JSON.stringify({ t: 'tt', tt: 'phong' }));
    await cho();
    expect(sanh.trangThai('u:7')).toEqual({ ban: true });
    expect((await post('/api/sanh/ds', CHU)).j.ds).toEqual([]);
    expect((await post('/api/sanh/moi', { ...CHU, sid: a.sid })).j.loi).toBe('banPhong');
    // Ra phòng: rảnh lại
    a.ws.send(JSON.stringify({ t: 'tt', tt: 'chu' }));
    await cho();
    expect(sanh.trangThai('u:7')).toEqual({ sid: a.sid, ban: false });
    // Danh tính giả không được nhận; đăng xuất (gửi lại không token) là thôi gắn
    const b = await may('B');
    b.ws.send(JSON.stringify({ t: 'ai', token: 'gia-mao' }));
    a.ws.send(JSON.stringify({ t: 'ai' }));
    await cho();
    expect(sanh.trangThai('u:7')).toBeNull();
  });

  it('tắt nhận lời mời (nm=0): vẫn lên tab Online của bảng (km, KHÔNG sid → không ai thách được), không lên danh sách mời (29.11.2026)', async () => {
    const a = await may('A', 'chu', '&nm=0');
    a.ws.send(JSON.stringify({ t: 'ai', token: 'phien-7' }));
    await cho();
    expect(sanh.dsAi()).toEqual(['u:7']);
    expect(sanh.trangThai('u:7')).toEqual({ ban: false, km: true });
    expect((await post('/api/sanh/ds', CHU)).j.ds).toEqual([]);
    expect((await post('/api/sanh/moi', { ...CHU, sid: a.sid })).j.loi).toBe('khongCo');
    a.ws.send(JSON.stringify({ t: 'tt', tt: 'phong' }));
    await cho();
    expect(sanh.trangThai('u:7')).toEqual({ ban: true, km: true });
  });

  it('khách: mã khách → `k:`; đóng app là hết online', async () => {
    const a = await may('Khách');
    const ma = 'abcdefghijklmnopqrstuvwxyz';
    a.ws.send(JSON.stringify({ t: 'ai', khach: ma }));
    await cho();
    expect(sanh.trangThai(`k:${ma}`)).toEqual({ sid: a.sid, ban: false });
    a.ws.close();
    await cho(100);
    expect(sanh.trangThai(`k:${ma}`)).toBeNull();
  });

  it('thách đấu: lời mời mang cờ `thach` tới máy kia, luật chống làm phiền y như mời thường', async () => {
    const a = await may('A');
    expect((await post('/api/sanh/moi', { ...CHU, sid: a.sid, thach: true })).j.ok).toBe(true);
    await cho();
    expect(a.tin.find((m) => m.t === 'moi')).toMatchObject({ thach: true, ma: '482913' });
    expect((await post('/api/sanh/moi', { ...CHU, sid: a.sid, thach: true })).j.loi).toBe('vuaMoi');
  });

  it('đóng app (socket đóng) là biến khỏi danh sách', async () => {
    const a = await may('A');
    a.ws.close();
    await cho(100);
    expect((await post('/api/sanh/ds', CHU)).j.ds).toEqual([]);
  });
});

describe('một người = một dòng: "đôi khi lỗi 2 Kiên" (01.12.2026)', () => {
  const PH = '&ph=abc123def456';
  it('cùng phiên app nối lại khi socket cũ chưa đóng (iPhone vào nền / đổi 5G): socket cũ bị đóng, danh sách + số chỉ còn 1', async () => {
    // Socket cũ "treo": app tưởng đã đóng nhưng server chưa biết — ở trang chủ
    const cu = await may('Kiên béo', 'chu', PH);
    let cuDong = false;
    cu.ws.addEventListener('close', () => { cuDong = true; });
    // App mở lại, vào phòng chờ của chính mình
    const moi = await may('Kiên béo', 'phong', PH);
    expect(moi.tin.find((m) => m.t === 'chao')?.tong).toBe(1);
    const { j } = await post('/api/sanh/ds', { ...CHU, v: 2 });
    expect((j.ds as { sid: string }[]).map((d) => d.sid)).toEqual([moi.sid]);
    expect(j.tong).toBe(1);
    expect(sanh.soNguoi()).toBe(1);
    expect((await post('/api/sanh/moi', { ...CHU, sid: cu.sid })).j.loi).toBe('khongCo');
    await cho(100);
    expect(cuDong).toBe(true);
    expect(sanh.soKetNoi()).toBe(1);
  });
  it('khác phiên mà cùng danh tính: KHÔNG đóng (có thể là hai máy thật) nhưng chỉ bản mới nhất lên danh sách / số; bản mới đóng thì bản cũ hiện lại', async () => {
    const a = await may('Kiên béo', 'chu', '&ph=mayaaaaaaaaa');
    a.ws.send(JSON.stringify({ t: 'ai', token: 'phien-7' }));
    await cho();
    const b = await may('Kiên béo', 'phong', '&ph=maybbbbbbbbb');
    b.ws.send(JSON.stringify({ t: 'ai', token: 'phien-7' }));
    const khac = await may('Người khác');
    await cho();
    expect(sanh.soKetNoi()).toBe(3);
    expect(sanh.soNguoi()).toBe(2);
    const { j } = await post('/api/sanh/ds', { ...CHU, v: 2 });
    expect((j.ds as { sid: string }[]).map((d) => d.sid).sort()).toEqual([b.sid, khac.sid].sort());
    expect(j.tong).toBe(2);
    expect(sanh.dsQuanTri().map((d) => d.sid).sort()).toEqual([b.sid, khac.sid].sort());
    // Số đẩy cho mọi máy cũng là số NGƯỜI
    await cho(1_100);
    expect(khac.tin.filter((m) => m.t === 'so').at(-1)?.tong).toBe(2);
    b.ws.close();
    await cho(100);
    expect(sanh.trangThai('u:7')).toEqual({ sid: a.sid, ban: false });
    expect(((await post('/api/sanh/ds', { ...CHU, v: 2 })).j.ds as { sid: string }[]).map((d) => d.sid).sort()).toEqual([a.sid, khac.sid].sort());
  });
  it('chủ phòng gửi `toi` (sid của mình): bản khác của CHÍNH MÌNH không bao giờ lên danh sách mời', async () => {
    const toi = await may('Kiên béo', 'phong', '&ph=mayaaaaaaaaa');
    toi.ws.send(JSON.stringify({ t: 'ai', token: 'phien-7' }));
    await cho();
    const mayKia = await may('Kiên béo', 'chu', '&ph=maybbbbbbbbb');
    mayKia.ws.send(JSON.stringify({ t: 'ai', token: 'phien-7' }));
    await cho();
    const ds = (await post('/api/sanh/ds', { ...CHU, v: 2, toi: toi.sid })).j.ds as { sid: string }[];
    expect(ds.map((d) => d.sid)).toEqual([]);
  });
  it('client: gửi mã phiên app (sessionStorage, không phải mã máy) khi nối, và `toi` khi hỏi danh sách mời', () => {
    const s = doc('lib/sanh.ts');
    expect(s).toMatch(/sessionStorage\.getItem\(KHOA_PHIEN\)/);
    expect(s).toMatch(/ph: phien \|\| \(phien = maPhien\(\)\)/);
    expect(s).toMatch(/toi: sidToi\.value/);
  });
});

describe('client: nối sảnh đúng lúc, giao diện', () => {
  it('lib/sanh.ts: giữ kết nối khi app đang hiện và bật nhận lời mời; ở phòng online thì báo `phong` (không đóng)', () => {
    const s = doc('lib/sanh.ts');
    // 29.11.2026: nối MỖI KHI app hiện (admin thấy cả người tắt lời mời); tắt nhận lời mời thì khai `nm=0`
    expect(s).toMatch(/const nenMo = \(\): boolean => typeof document !== 'undefined' && document\.visibilityState === 'visible';/);
    expect(s).toContain("nm: nhanLoiMoi.value ? '1' : '0'");
    // phòng online chỉ có mình với máy (02.12.2026): khai `choi` → vẫn mời được
    expect(s).toContain("trongPhongOnline.value && !phongChiMay.value ? 'phong'");
    expect(s).toContain("(!trongPhongOnline.value || phongChiMay.value)");
    // danh tính đi trong tin nhắn sau `chao`, KHÔNG trên URL
    expect(s).toContain("gui({ t: 'ai', ...danhTinhSanh() })");
    // đã nối thì gửi lại trạng thái hiện tại — tin `tt` gửi lúc socket còn CONNECTING bị rơi
    // 23.11.2026: tin `tt` kèm `mot` (đang chơi offline MỘT MÌNH — thi đấu vẫn hỏi người này)
    expect(s).toMatch(/m\.t === 'chao'[\s\S]{0,500}gui\(\{ t: 'tt', tt: ttHienTai\(\), mot: choiMotMinh\.value \}\)/);
    expect(s).not.toMatch(/URLSearchParams\(\{[^}]*(token|khach)/);
    expect(s).toContain("addEventListener('visibilitychange', canBang)");
    // mã phòng + token đi bằng POST body, không vào URL
    expect(s).toMatch(/method: 'POST'[\s\S]*body: JSON\.stringify\(body\)/);
  });
  it('App.vue: đang chơi offline mà nhận lời → dừng ván và hỏi lại trước khi bỏ', () => {
    const a = doc('App.vue');
    expect(a).toMatch(/session\.pause\(\); hoiBoVanMoi\.value = true/);
    expect(a).toContain('<LoiMoi @vao="vaoPhongMoi" />');
    expect(a).toMatch(/trongPhongOnline\.value = screen\.value === 'online' && !!onlineRef\.value\?\.trongPhong/);
  });
  it('phòng chờ: nút mời chỉ cho chủ phòng, phòng đang chờ và còn chỗ', () => {
    const o = doc('components/OnlineScreen.vue');
    // 02.12.2026: chủ phòng, phòng chờ, ĐÚNG 1 người thật, còn ghế hoặc có máy để nhường ghế
    expect(o).toMatch(/coTheMoi = computed\(\(\) => o\.isHost\.value && o\.room\.value\?\.status === 'lobby'/);
    expect(o).toMatch(/soNguoiThat\.value === 1 && \(conCho\.value > 0 \|\| coMay\.value\)/);
  });
  it('Cài đặt là trang con TRONG menu (24.11.2026): trang chính giữ Giao diện/Âm thanh/Nhạc + Luật chơi | Cập nhật; Rung, Ngôn ngữ, lời mời ở trang con', () => {
    const tb = doc('components/TopBar.vue');
    expect(tb).not.toContain('class="cd-trang');
    const chinh = tb.slice(tb.indexOf('key="chinh"'), tb.indexOf('key="cd"'));
    const con = tb.slice(tb.indexOf('key="cd"'), tb.indexOf('</header>'));
    for (const k of ["t('tb.giaoDien')", "t('tb.amThanh')", "t('tb.nhacNen')", 'moTrangCd', "t('tb.luatChoi')", 'kiemCapNhat']) expect(chinh).toContain(k);
    for (const k of ["t('tb.rung')", "t('tb.ngonNgu')"]) expect(chinh).not.toContain(k);
    for (const k of ["t('tb.rung')", "t('tb.ngonNgu')", "t('cd.nhanMoi')", "t('cd.baoPhong')", "t('cd.phienBan')"]) expect(con).toContain(k);
    // Ô "Nhạc nền" trong mục Cài đặt Premium (26.11.2026) là lối tắt Premium, không phải công tắc nhạc chung → bỏ khối đó ra rồi mới soát
    const conChung = con.replace(/<template v-if="daMuaPremium \|\| moiNangCap">[\s\S]*?<\/template>/, '');
    for (const k of ["t('tb.giaoDien')", "t('tb.amThanh')", "t('tb.nhacNen')"]) expect(conChung).not.toContain(k);
    // Back ở trang con là về menu, không đóng hẳn
    expect(tb).toMatch(/useBackCloser\(30\.5, \(\) => open\.value && trangCd\.value/);
  });
  it('phòng chờ không tràn ngang: cột danh sách người chơi khoá bằng bề ngang khung (Xiaomi 360px, 21.11.2026)', () => {
    const o = doc('components/OnlineScreen.vue');
    const khoi = o.slice(o.indexOf('.lobby-list {'), o.indexOf('}', o.indexOf('.lobby-list {')));
    expect(khoi).toContain('grid-template-columns: minmax(0, 1fr)');
    expect(o).toMatch(/li\.empty:has\(\.moi-online\) \{[\s\S]*?min-width: 0;/);
  });
  it('ping chỉ báo "chậm" từ 400ms (chủ dự án 21.11.2026 — server Dallas, VN thường ~280ms)', () => {
    expect(doc('composables/useOnlineRoom.ts')).toMatch(/if \(p < 100\) return 'good';\s*if \(p < 400\) return 'ok';/);
  });
  it('màn tối có màu riêng cho dải báo và dòng "Bạn" ở bảng xếp hạng', () => {
    expect(doc('components/DaiBao.vue')).toMatch(/:global\(\[data-theme='dark'\] \.dai-bao\.b-tot\)/);
    expect(doc('components/BangXepHang.vue')).toMatch(/:global\(\[data-theme='dark'\] \.panel\) \{ --toi-nen/);
  });
});

describe('icon: không dùng emoji hệ thống làm icon giao diện (21.11.2026)', () => {
  it('dải báo chỉ nhận tên icon vòng màu, không emoji', () => {
    const goi = [doc('composables/useBaoPhong.ts'), doc('components/OnlineScreen.vue')].join('\n');
    const ic = [...goi.matchAll(/baoNoi\(\{[^}]*\bic: '([^']+)'/g)].map((m) => m[1]!);
    expect(ic.length).toBeGreaterThan(5);
    for (const x of ic) expect(x, x).toMatch(/^[a-zA-Z]+$/);
  });
  it('không còn 📡 📴 🚪 ⚠️ 🔔 ⏳ 🧊 💔 🐞 trong giao diện', () => {
    const tep = ['components/OnlineGame.vue', 'components/PlayerStrip.vue', 'components/OnlineScreen.vue', 'components/NhacSanSang.vue',
      'components/EmojiBar.vue', 'components/ResultDialog.vue', 'components/BaoPhongDong.vue', 'components/TaiKhoanDialog.vue',
      'components/TopBar.vue', 'components/DebugDialog.vue', 'composables/useBaoPhong.ts', 'lib/nhac.ts'];
    for (const f of tep) {
      const s = doc(f).replace(/<!--[\s\S]*?-->/g, '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
      expect(s, f).not.toMatch(/[📡📴🚪⚠🔔⏳🧊💔🐞🎹🐋🎐]/u);
    }
  });
});

describe('số người online tính CẢ MÌNH, tính lại theo trạng thái kết nối (23.11.2026)', () => {
  it('hỏi đúng lúc sảnh vừa nối (lời chào chưa về) không đếm mình hai lần; một mình thì là 1', async () => {
    const { dangNoiSanh, ghiSoOnline, soNguoiOnline, soNguoiKhacOnline } = await import('@/lib/sanh');
    dangNoiSanh.value = false;
    ghiSoOnline(1);                       // server đã đếm mình, client chưa biết mình đã nối
    expect(soNguoiOnline.value).toBe(2);
    dangNoiSanh.value = true;             // lời chào về → biết "1" đó là mình
    expect(soNguoiOnline.value).toBe(1);
    expect(soNguoiKhacOnline.value).toBe(0);
    ghiSoOnline(3);
    expect(soNguoiOnline.value).toBe(3);
    dangNoiSanh.value = false;            // vừa rớt sảnh: số thô lúc hỏi vẫn còn tính mình
    expect(soNguoiOnline.value).toBe(3);
    ghiSoOnline(2);                       // không nối sảnh (tắt nhận lời mời): 2 người khác + mình
    expect(soNguoiOnline.value).toBe(3);
    ghiSoOnline('x'); ghiSoOnline(undefined);   // số hỏng: giữ số cũ
    expect(soNguoiOnline.value).toBe(3);
  });
});

describe('"Ai đang online" cho trang quản trị (28.11.2026)', () => {
  it('app gửi hd + tk → dsQuanTri có đủ; gói làm sạch (khoá lạ, chữ dài, ký tự điều khiển bị bỏ); đổi hd mới đổi mốc', async () => {
    const a = await may('Kiên');
    a.ws.send(JSON.stringify({ t: 'ai', token: 'phien-7' }));
    a.ws.send(JSON.stringify({ t: 'hd', hd: { l: 'cd', man: 13, the: 20, 'khoá lạ': 1, x: '<b>' + 'a'.repeat(50) }, tk: { xu: 1234, dh: 72, pr: true, ban: '1.10.139' } }));
    await cho();
    const [d] = sanh.dsQuanTri();
    expect(d).toMatchObject({ ten: 'Kiên', loaiTk: 'u', hd: { l: 'cd', man: 13, the: 20 }, tk: { xu: 1234, dh: 72, pr: true, ban: '1.10.139' } });
    expect(String(d!.hd!.x).length).toBe(24);
    expect(String(d!.hd!.x)).not.toContain('<');
    const moc = d!.hdLuc;
    gio += 5_000;
    a.ws.send(JSON.stringify({ t: 'hd', hd: { l: 'cd', man: 13, the: 20, x: '<b>' + 'a'.repeat(50) }, tk: { xu: 1300 } }));
    await cho();
    expect(sanh.dsQuanTri()[0]!.hdLuc).toBe(moc);          // cùng hoạt động: giữ mốc bắt đầu
    a.ws.send(JSON.stringify({ t: 'hd', hd: { l: 'chu' } }));
    await cho();
    expect(sanh.dsQuanTri()[0]!.hdLuc).toBe(gio);
  });

  it('app gửi hoạt động lúc nối + mỗi lần đổi; danh sách mời của chủ phòng KHÔNG lộ hd/tk', async () => {
    expect(doc('lib/sanh.ts')).toMatch(/gui\(\{ t: 'ai', \.\.\.danhTinhSanh\(\) \}\);\s*guiHd\(\);/);
    expect(doc('lib/sanh.ts')).toMatch(/watch\(hoatDong, guiHd, \{ deep: true \}\)/);
    const a = await may('A');
    a.ws.send(JSON.stringify({ t: 'hd', hd: { l: 'nhanh' }, tk: { xu: 5 } }));
    await cho();
    const ds = (await post('/api/sanh/ds', CHU)).j.ds as Array<Record<string, unknown>>;
    expect(Object.keys(ds[0]!).sort()).toEqual(['mat', 'sid', 'ten', 'tt']);
  });

  it('điền hồ sơ SAU khi nối sảnh → tên + con vật + màu mới lên ngay (29.11.2026: admin giữ mãi tên tự sinh)', async () => {
    expect(doc('lib/sanh.ts')).toMatch(/watch\(\[tenToi, hoSo\][\s\S]{0,200}t: 'ten'/);
    const a = await may('Gato Lila Chulo');
    const [mat, mau] = [AVATAR_HO_SO[5]!, MAU_HO_SO[3]!];
    a.ws.send(JSON.stringify({ t: 'ten', ten: 'Val', mat, mau }));
    await cho();
    expect(sanh.dsQuanTri()[0]).toMatchObject({ ten: 'Val', mat, mau });
    a.ws.send(JSON.stringify({ t: 'ten', ten: 'Val2', mat: '<script>', mau: 'red' }));   // ngoài danh sách: giữ cái cũ
    await cho();
    expect(sanh.dsQuanTri()[0]).toMatchObject({ ten: 'Val2', mat, mau });
  });
});

describe('danh sách phòng đẩy qua sảnh (29.11.2026)', () => {
  const p1 = { code: '111111', ten: 'A', nguoi: 1, toiDa: 4, luc: 1 } as unknown as PublicRoom;
  it('khai xemPhong → nhận ngay; đổi → nhận bản mới; không đổi → im; thôi xem → server thôi đọc', async () => {
    dsCongKhai = [p1];
    const a = await may('A');
    const b = await may('B');                                   // không xem danh sách: không nhận gì
    a.ws.send(JSON.stringify({ t: 'xemPhong', bat: true }));
    await cho(150);
    expect(a.tin.filter((m) => m.t === 'phong').at(-1)).toEqual({ t: 'phong', rooms: [p1] });
    const p2 = { ...p1, code: '222222' } as PublicRoom;
    dsCongKhai = [p1, p2];
    await cho(NHIP_PHONG_MS + 200);
    expect(a.tin.filter((m) => m.t === 'phong').at(-1)).toEqual({ t: 'phong', rooms: [p1, p2] });
    const truoc = a.tin.filter((m) => m.t === 'phong').length;
    await cho(NHIP_PHONG_MS + 200);
    expect(a.tin.filter((m) => m.t === 'phong').length, 'không đổi thì không gửi lại').toBe(truoc);
    expect(b.tin.some((m) => m.t === 'phong')).toBe(false);
    a.ws.send(JSON.stringify({ t: 'xemPhong', bat: false }));
    await cho(100);
    const doc0 = soLanDoc;
    await cho(NHIP_PHONG_MS + 200);
    expect(soLanDoc, 'không ai xem thì không đọc sổ phòng').toBe(doc0);
  });
});
