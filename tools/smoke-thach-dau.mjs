/**
 * SMOKE LỊCH SỬ VÁN + THÁCH ĐẤU (10.12.2026) — server Node CÓ MySQL + GOOGLE_CLIENT_ID (CI docker.yml, bước smoke hồ sơ).
 *
 *   MM_SERVER=http://127.0.0.1:8093 MYSQL_URL=mysql://root:smoke@127.0.0.1:3306/thebai node tools/smoke-thach-dau.mjs
 *
 * Trên MySQL THẬT: 10 người gần nhất bảng tuần (và lùi tuần trước), tạo thách chỉ trong cửa sổ, lượt/ngày, nhận một lần,
 * server PHÁT LẠI ván để chấm (nhiều xu hơn thắng — không tin số máy gửi), khác bàn bị từ chối, thưởng/hoàn phát đúng một lần,
 * link thách (ai mở cũng chơi, bảng của link), lưu + xem lịch sử ván (chỉ chủ ván / người trong lời thách).
 * Ván chơi thật bằng engine (đóng gói tạm bằng esbuild). Khách giả = mã ngẫu nhiên, ghi thẳng guest_scores/weekly_scores.
 */
import { createHash, randomBytes } from 'node:crypto';
import { createRequire } from 'node:module';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const SERVER = process.env.MM_SERVER ?? 'http://127.0.0.1:8080';
const MYSQL_URL = process.env.MYSQL_URL;
if (!MYSQL_URL) { console.error('cần MYSQL_URL'); process.exit(2); }
const require = createRequire(new URL('../apps/node-server/package.json', import.meta.url));
const { createConnection } = require('mysql2/promise');
const { build } = require('esbuild');

const thuMuc = mkdtempSync(join(tmpdir(), 'smoke-thach-'));
await build({ entryPoints: [new URL('../packages/engine/src/index.ts', import.meta.url).pathname], bundle: true, format: 'esm', platform: 'node', outfile: join(thuMuc, 'engine.mjs'), logLevel: 'silent' });
const E = await import(pathToFileURL(join(thuMuc, 'engine.mjs')).href);

let loi = 0;
const ok = (dk, msg) => { console.log(`${dk ? '✓' : '✗'} ${msg}`); if (!dk) loi++; };
const goi = async (path, body) => {
  const res = await fetch(`${SERVER}${path}`, { method: 'POST', body: JSON.stringify(body), headers: { 'Content-Type': 'application/json' } });
  let data = null; try { data = await res.json(); } catch { /* không phải json */ }
  return { status: res.status, data };
};
const SYM = ['🐙', '🍋', '🦊', '🐠', '🍓', '🌵', '🐼', '🦁', '🐯', '🐨', '🐰', '🦄', '🐸', '🐻', '🦉'];
const T0 = Date.now();
/** Chơi một ván bằng engine: mỗi cặp lật sai `sai` lần trước rồi lật đúng. */
function choi(seed, sai = 0, pairs = 8, nhip = 600) {
  const cfg = { mode: 'classic', cols: 4, rows: 4, symbols: SYM, seed, pairs, players: [{ id: 'p1', name: 'P' }] };
  const g = new E.MemoryGame(cfg);
  const ghi = new E.GhiVan(T0);
  let now = T0;
  ghi.chay(g, E.NUOC.batDau, now);
  const lat = (o) => { now += nhip; ghi.chay(g, E.NUOC.nhip, now); ghi.chay(g, E.NUOC.lat, now, o); };
  const nghi = () => { now += 1500; ghi.chay(g, E.NUOC.nhip, now); };
  for (let k = 0; k < 50 && !g.finished; k++) {
    const con = g.cards.filter((x) => !g.isMatched(x.index) && !x.blank);
    const a = con[0];
    for (let i = 0; i < sai; i++) { const b = con.find((x) => x.pairId !== a.pairId); if (!b) break; lat(a.index); lat(b.index); nghi(); }
    lat(a.index); lat(con.find((x) => x.pairId === a.pairId && x.index !== a.index).index); nghi();
  }
  return { dau: { id: 'smk', t0: T0, cfg: g.config }, nuoc: ghi.nuoc, diem: g.players[0].score };
}

const db = await createConnection({ uri: MYSQL_URL });
const ngay = new Date().toISOString().slice(0, 10);
const tuanNay = (() => { const d = new Date(); const t = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()); const thu = (new Date(t).getUTCDay() + 6) % 7; return new Date(t - thu * 86400000).toISOString().slice(0, 10); })();
const tuanTruoc = new Date(Date.parse(tuanNay) - 7 * 86400000).toISOString().slice(0, 10);
// 25 khách trên bảng tuần này (cửa sổ 20 người từ 11.12.2026), điểm 100_000 + 1000·i (cao hơn mọi dòng khác của CI); "A" ở giữa (thứ 8 từ trên)
const ma = () => randomBytes(24).toString('base64url');
const bam = (k) => createHash('sha256').update(`mm-khach:${k}`).digest('hex');
const K = Array.from({ length: 25 }, (_, i) => ({ k: ma(), diem: 100_000 + (25 - i) * 1000, ten: `Smk${i + 1}` }));
for (const x of K) {
  x.h = bam(x.k);
  await db.execute('INSERT INTO guest_scores (guest_hash, name, total_score, wins, matches, created_at, updated_at) VALUES (?, ?, ?, 1, 1, ?, ?)', [x.h, x.ten, x.diem, Date.now(), Date.now()]);
  await db.execute('INSERT INTO weekly_scores (week_start, is_guest, player, score, wins, matches, updated_at) VALUES (?, 1, ?, ?, 1, 1, ?)', [tuanNay, x.h, x.diem, Date.now()]);
}
// "G": chỉ có hạng tuần trước → cửa sổ lùi sang tuần trước
const G = { k: ma() }; G.h = bam(G.k);
await db.execute('INSERT INTO guest_scores (guest_hash, name, total_score, wins, matches, created_at, updated_at) VALUES (?, ?, 5, 1, 1, ?, ?)', [G.h, 'SmkG', Date.now(), Date.now()]);
await db.execute('INSERT INTO weekly_scores (week_start, is_guest, player, score, wins, matches, updated_at) VALUES (?, 1, ?, 5, 1, 1, ?)', [tuanTruoc, G.h, Date.now()]);
const NGOAI = { k: ma() };   // người lạ, không trên bảng

try {
  const A = K[7], B = K[8], C = K[9], D = K[0], X = K[14];
  /* ---------- cửa sổ 20 người (10 trên + 10 dưới) ---------- */
  const uv = await goi('/api/thach/ung-vien', { khach: A.k });
  const cua = uv.data?.cua;
  ok(uv.status === 200 && cua && cua.nay === true, `ung-vien: bảng tuần này (${uv.status})`);
  ok(cua?.ds?.length === 20, `ung-vien: đúng 20 người (${cua?.ds?.length})`);
  ok(cua?.ds?.every((d) => typeof d.tk === 'string' && !('ai' in d)), 'ung-vien: chỉ trả tk, không lộ danh tính');
  const tkTen = Object.fromEntries((cua?.ds ?? []).map((d) => [d.name, d.tk]));
  ok(!!tkTen.Smk9 && !!tkTen.Smk10 && !tkTen.Smk8, 'ung-vien: có người kề trên/dưới, không có chính mình');
  // 12.12.2026: quyền debug chỉ cho danh tính quản trị (env THACH_ADMIN) — mã cũ '1412' / dbg:true của người thường KHÔNG mở cả bảng
  for (const dbg of ['1412', true]) {
    const uvDbg = (await goi('/api/thach/ung-vien', { khach: A.k, dbg })).data?.cua;
    ok(uvDbg?.ds?.length === 20, `ung-vien dbg=${dbg} của người thường: vẫn 20 người (${uvDbg?.ds?.length})`);
  }
  const uvD = (await goi('/api/thach/ung-vien', { khach: D.k })).data?.cua;
  ok(uvD?.ds?.length === 20 && uvD.ds.every((d) => d.hang > uvD.hang), 'ung-vien hạng đầu (trong nhóm smoke): 20 người dưới');
  const uvG = (await goi('/api/thach/ung-vien', { khach: G.k })).data?.cua;
  ok(uvG && uvG.nay === false, 'ung-vien: không có hạng tuần này → bảng tuần trước');
  ok((await goi('/api/thach/ung-vien', { khach: NGOAI.k })).data?.cua === null, 'ung-vien: không có hạng → null');

  /* ---------- tạo thách ---------- */
  const vanA = choi(101, 0);
  // Lời thường BẮT BUỘC có mức cược (12.12.2026) — mặc định mức thấp nhất
  const CUOC = E.THACH.CUOC[0], PHI = E.phiMoiNguoi(CUOC), THANG = E.xuThang(CUOC);
  const tao = (khach, nguoi, van = vanA, extra = {}) => goi('/api/thach/tao', { khach, nguoi, dau: van.dau, nuoc: van.nuoc, ngay, cuoc: CUOC, ...extra });
  ok((await tao(A.k, ['x'], vanA, { cuoc: E.KHONG_CUOC })).data?.loi === 'cuoc', 'tạo: thách miễn phí (KHONG_CUOC) tạm không nhận');
  const thieuCuoc = await goi('/api/thach/tao', { khach: A.k, nguoi: ['x'], dau: vanA.dau, nuoc: vanA.nuoc, ngay });
  ok(thieuCuoc.status === 400 && thieuCuoc.data?.loi === 'cuoc', `tạo: thiếu cược bị chặn (${thieuCuoc.status} ${thieuCuoc.data?.loi})`);
  const ngoai = await tao(A.k, ['khongCoTkNay123']);
  ok(ngoai.status === 409 && ngoai.data?.loi === 'ngoaiCuaSo', `tạo: tk giả bị chặn (${ngoai.status})`);
  const tkCuaA = Object.fromEntries(((await goi('/api/thach/ung-vien', { khach: B.k })).data?.cua?.ds ?? []).map((d) => [d.name, d.tk])).Smk8;
  ok((await tao(A.k, [tkCuaA])).data?.loi === 'ngoaiCuaSo', 'tạo: không tự thách chính mình');
  const t1 = await tao(A.k, [tkTen.Smk9, tkTen.Smk10]);
  ok(t1.status === 200 && /^[A-Z0-9]{8}$/.test(t1.data?.ma ?? ''), `tạo: được mã (${t1.status} ${t1.data?.loi ?? ''})`);
  ok(t1.data?.diem === vanA.diem, `tạo: server tự phát lại ra đúng xu (${t1.data?.diem} = ${vanA.diem})`);
  ok(t1.data?.phi === 2 * PHI, 'tạo: phí 2 người');
  const maT = t1.data?.ma;
  const chuaXong = { ...vanA, nuoc: vanA.nuoc.slice(0, 5) };
  ok((await tao(A.k, [tkTen.Smk9], chuaXong)).data?.loi === 'chuaXong', 'tạo: ván chưa xong bị từ chối');

  /* ---------- hộp ---------- */
  const hopA = (await goi('/api/thach/hop', { khach: A.k, ngay })).data;
  ok(hopA?.daDung === 1 && hopA.di?.[0]?.nguoi?.length === 2 && hopA.di[0].nguoi.every((n) => n.trang === 'cho'), `hộp người thách: dùng 1 lượt, 2 người chờ (${hopA?.daDung})`);
  ok(hopA?.di?.[0]?.phiNo === 2 * PHI, `hộp: báo phí CHƯA trừ (${hopA?.di?.[0]?.phiNo})`);
  const hopB = (await goi('/api/thach/hop', { khach: B.k, ngay })).data;
  ok(hopB?.den?.[0]?.ma === maT && hopB.den[0].trang === 'cho' && hopB.den[0].tu?.name === 'Smk8', 'hộp người nhận: thấy lời mời + tên người thách');

  /* ---------- nhận + kết quả ---------- */
  const nB = await goi('/api/thach/nhan', { khach: B.k, ma: maT });
  ok(nB.status === 200 && Array.isArray(nB.data?.nuoc) && nB.data?.dau?.cfg?.seed === 101, 'nhận: có bàn + bản ghi');
  // 12.12.2026: phản hồi /nhan rơi → bấm lại trong 2 phút vẫn nhận được bàn; quá 2 phút thì 'daDau'
  ok((await goi('/api/thach/nhan', { khach: B.k, ma: maT })).status === 200, 'nhận lại trong 2 phút (phản hồi rơi) vẫn được');
  await db.query("UPDATE thach_nguoi n JOIN thach t ON t.id = n.thach_id SET n.luc_nhan = ? WHERE t.ma = ? AND n.ai = ?", [Date.now() - 3 * 60_000, maT, `k:${B.h}`]);
  ok((await goi('/api/thach/nhan', { khach: B.k, ma: maT })).status === 409, 'nhận lần hai sau 2 phút bị chặn');
  ok((await goi('/api/thach/tra', { khach: B.k, ma: maT })).data?.ok === false, 'trả lại sau 2 phút: không được');
  ok((await goi('/api/thach/nhan', { khach: A.k, ma: maT })).data?.loi === 'cuaMinh', 'người thách không tự nhận');
  const khac = choi(999, 0);
  ok((await goi('/api/thach/ket', { khach: B.k, ma: maT, dau: khac.dau, nuoc: khac.nuoc })).data?.loi === 'khacBan', 'kết quả: khác bàn bị từ chối');
  const vanB = choi(101, 2);
  const kB = await goi('/api/thach/ket', { khach: B.k, ma: maT, dau: vanB.dau, nuoc: vanB.nuoc });
  ok(kB.status === 200 && kB.data?.ket === -1 && kB.data?.toi?.diem === vanB.diem && vanB.diem < vanA.diem, `kết quả: ít xu hơn → thua (${vanB.diem} < ${vanA.diem})`);
  const kB2 = await goi('/api/thach/ket', { khach: B.k, ma: maT, dau: vanB.dau, nuoc: vanB.nuoc });
  ok(kB2.status === 200 && kB2.data?.ket === -1 && kB2.data?.vanId === kB.data?.vanId, 'gửi lại kết quả: trả đúng kết quả đã ghi, không ghi ván mới');
  ok((await goi('/api/thach/bo', { khach: C.k, ma: maT })).data?.ok === true, 'từ chối lời mời');
  // Bỏ ngang (chưa lật hết bàn) = thua, dù xu lúc bỏ đã cao — người thách thắng thêm một cặp
  const t2 = await tao(A.k, [tkTen.Smk7]);
  ok(t2.status === 200, 'tạo lời thách thứ hai (cho Smk7)');
  ok((await goi('/api/thach/nhan', { khach: K[6].k, ma: t2.data?.ma })).status === 200, 'Smk7 nhận bàn');
  ok((await goi('/api/thach/tra', { khach: K[6].k, ma: t2.data?.ma })).data?.ok === true, 'trả lại trong 2 phút (máy thiếu xu cược) → về chờ');
  ok((await goi('/api/thach/nhan', { khach: K[6].k, ma: t2.data?.ma })).status === 200, 'Smk7 nhận lại bàn sau khi trả');
  const doDang = { ...vanB, nuoc: vanB.nuoc.slice(0, Math.floor(vanB.nuoc.length / 2)) };
  const kBo = await goi('/api/thach/ket', { khach: K[6].k, ma: t2.data?.ma, dau: doDang.dau, nuoc: doDang.nuoc });
  ok(kBo.status === 200 && kBo.data?.ket === -1 && kBo.data?.toi?.xong === false, `bỏ ngang → thua (${kBo.data?.ket})`);

  /* ---------- thưởng / hoàn ---------- */
  ok(((await goi('/api/thach/thuong', { khach: A.k })).data?.thuong ?? []).length === 0, 'chưa báo trừ phí → chưa có thưởng/hoàn');
  for (const m of [maT, t2.data?.ma]) ok((await goi('/api/thach/da-tru', { khach: A.k, ma: m })).data?.ok === true, `báo đã trừ phí ${m}`);
  ok((await goi('/api/thach/da-tru', { khach: A.k, ma: maT })).data?.ok === false, 'báo trừ phí lần hai: không đổi');
  ok(!(await goi('/api/thach/hop', { khach: A.k })).data?.di?.some((x) => x.phiNo), 'hộp: hết báo phí chưa trừ');
  const thA = (await goi('/api/thach/thuong', { khach: A.k })).data?.thuong ?? [];
  ok(thA.length === 3 && thA.filter((x) => x.loai === 'thang' && x.xu === THANG).length === 2 && thA.some((x) => x.loai === 'hoan' && x.xu === PHI), `thưởng người thách: 2 thắng + 1 hoàn (${JSON.stringify(thA)})`);
  ok(((await goi('/api/thach/thuong', { khach: A.k })).data?.thuong ?? []).length === 0, 'thưởng đang giao: máy khác hỏi không nhận trùng');
  await goi('/api/thach/thuong/xac', { khach: A.k, ma: thA.map((x) => x.ma) });
  const [[xac]] = await db.query("SELECT SUM(n.thuong_tu = 1) + SUM(n.hoan = 1) AS n FROM thach_nguoi n JOIN thach t ON t.id = n.thach_id WHERE t.tu_ai = ?", [`k:${A.h}`]);
  ok(Number(xac.n) === 3, `xác nhận thưởng: 3 mục đã phát xong (${xac.n})`);
  // Giao mà không xác nhận (phản hồi rơi) → quá 2 phút giao lại
  await db.query("UPDATE thach_nguoi n JOIN thach t ON t.id = n.thach_id SET n.thuong_tu = 2, n.giao_tu = 0 WHERE t.ma = ? AND n.trang = 'xong'", [maT]);
  ok(((await goi('/api/thach/thuong', { khach: A.k })).data?.thuong ?? []).length === 1, 'thưởng giao chưa xác nhận quá hạn → giao lại');
  ok(((await goi('/api/thach/thuong', { khach: B.k })).data?.thuong ?? []).length === 0, 'người thua không có thưởng');
  const hopA2 = (await goi('/api/thach/hop', { khach: A.k, ngay })).data;
  const nB2 = hopA2?.di?.find((x) => x.ma === maT)?.nguoi?.find((n) => n.name === 'Smk9');
  ok(nB2?.trang === 'xong' && nB2.ket === 1, 'hộp người thách: thấy mình thắng Smk9');

  /* ---------- CƯỢC (11.12.2026): mức ngoài danh sách bị chặn; thắng nhận xuThang(cuoc) ---------- */
  ok((await tao(A.k, [tkTen.Smk11], vanA, { cuoc: 3000 })).data?.loi === 'cuoc', 'cược: mức lạ bị chặn');
  const tc = await tao(A.k, [tkTen.Smk11], vanA, { cuoc: 5000 });
  ok(tc.status === 200 && tc.data?.cuoc === 5000 && tc.data?.phi === 5000, `cược: tạo mức 5.000, phí = cược (${tc.data?.phi})`);
  ok((await goi('/api/thach/hop', { khach: K[10].k, ngay })).data?.den?.find((x) => x.ma === tc.data?.ma)?.cuoc === 5000, 'cược: người nhận thấy mức cược');
  const nc = await goi('/api/thach/nhan', { khach: K[10].k, ma: tc.data?.ma });
  ok(nc.status === 200 && nc.data?.cuoc === 5000, 'cược: nhận bàn trả mức cược');
  ok((await goi('/api/thach/ket', { khach: K[10].k, ma: tc.data?.ma, dau: vanB.dau, nuoc: vanB.nuoc })).data?.ket === -1, 'cược: người nhận thua');
  await goi('/api/thach/da-tru', { khach: A.k, ma: tc.data?.ma });
  const thC = (await goi('/api/thach/thuong', { khach: A.k })).data?.thuong ?? [];
  ok(thC.some((x) => x.loai === 'thang' && x.xu === E.xuThang(5000) && x.xu === 8000), `cược: người thách thắng nhận 8.000 (${JSON.stringify(thC)})`);
  await goi('/api/thach/thuong/xac', { khach: A.k, ma: thC.map((x) => x.ma) });
  ok(((await goi('/api/thach/thuong', { khach: K[10].k })).data?.thuong ?? []).length === 0, 'cược: người thua không nhận gì');
  // Trả lại lượt trong ngày cho A (lượt đếm theo dòng `thach`, kể cả dbg) — các bước sau tính đúng 2 lượt đã dùng
  await db.query('DELETE n FROM thach_nguoi n JOIN thach t ON t.id = n.thach_id WHERE t.ma IN (?)', [[tc.data?.ma]]);
  await db.query('DELETE FROM thach WHERE ma IN (?)', [[tc.data?.ma]]);

  /* ---------- 5 người / ngày (đã mời 3) + thách người NGOÀI 10 người gần hạng (tạm mở 10.12.2026) ---------- */
  // Cửa sổ 20 người (10 trên + 10 dưới): A hạng 8 → thấy 1..21; Smk23 ngoài cửa sổ, lấy mã qua cửa sổ của Smk25
  const uvCuoi = (await goi('/api/thach/ung-vien', { khach: K[24].k })).data?.cua;
  const tkSmk2 = Object.fromEntries((uvCuoi?.ds ?? []).map((d) => [d.name, d.tk])).Smk23;
  ok(!tkTen.Smk23 && !!tkSmk2, 'Smk23 nằm ngoài cửa sổ của A');
  // Tìm tên toàn bộ người chơi (debug): thấy cả người ngoài cửa sổ, không có chính mình
  const tim = (await goi('/api/thach/tim', { khach: K[24].k, q: 'Smk2' })).data?.ds ?? [];
  ok(tim.some((d) => d.name === 'Smk23') && !tim.some((d) => d.name === 'Smk25') && tim.every((d) => typeof d.tk === 'string'), 'tìm tên thấy Smk23, không thấy chính mình');
  const sauNguoi = await tao(A.k, ['Smk1', 'Smk2', 'Smk3', 'Smk4'].map((n) => tkTen[n]));
  ok(sauNguoi.status === 400 && sauNguoi.data?.loi === 'nguoi', `một lượt 4 người bị chặn (tối đa 3) (${sauNguoi.status})`);
  const ngoaiCua = await tao(A.k, [tkSmk2, tkTen.Smk9]);
  ok(ngoaiCua.status === 200, `lượt thứ 3: thách người ngoài cửa sổ (${ngoaiCua.status} ${ngoaiCua.data?.loi ?? ''})`);
  ok(((await goi('/api/thach/hop', { khach: K[22].k })).data?.den ?? []).some((x) => x.ma === ngoaiCua.data?.ma), 'Smk23 thấy lời thách');
  // Lấp lượt còn lại trong ngày bằng bản sao dòng `thach` (10 lượt/ngày từ 12.12.2026 — chơi thật đủ chừng ấy ván thì chậm)
  const [[mau]] = await db.query('SELECT * FROM thach WHERE ma = ?', [ngoaiCua.data?.ma]);
  const [[daDungA]] = await db.query('SELECT COUNT(*) AS n FROM thach WHERE tu_ai = ? AND ngay = ?', [mau.tu_ai, mau.ngay]);
  for (let i = Number(daDungA.n); i < E.THACH.LAN_NGAY; i++) {
    await db.query('INSERT INTO thach (ma, tu_ai, van_id, so_the, diem, ms, luot, link, ngay, luc, han, phi_da, cuoc) VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, 1, ?)',
      [randomBytes(6).toString('hex').toUpperCase().slice(0, 8), mau.tu_ai, mau.van_id, mau.so_the, mau.diem, mau.ms, mau.luot, mau.ngay, mau.luc, mau.han, mau.cuoc]);
  }
  const het = await tao(A.k, [tkTen.Smk9]);
  ok(het.status === 409 && het.data?.loi === 'hetLuot', `lượt thứ ${E.THACH.LAN_NGAY + 1} bị chặn (${E.THACH.LAN_NGAY} lượt/ngày)`);
  ok((await goi('/api/thach/kiem', { khach: A.k, nguoi: [tkTen.Smk9] })).data?.loi === 'hetLuot', 'kiểm trước: hết lượt báo ngay');
  ok((await goi('/api/thach/kiem', { khach: A.k, nguoi: [tkTen.Smk9], dbg: true })).data?.loi === 'hetLuot', 'kiểm trước: dbg của người thường KHÔNG bỏ hạn lượt');
  const tim2 = (await goi('/api/thach/tim', { khach: K[24].k, q: 'Smk2' })).data?.ds ?? [];
  ok(tim2.find((d) => d.name === 'Smk23')?.tk === tim.find((d) => d.name === 'Smk23')?.tk, 'tk ổn định giữa hai lần tải');
  const dbg = await tao(A.k, [tkTen.Smk9], vanA, { dbg: '1412' });
  ok(dbg.status === 409 && dbg.data?.loi === 'hetLuot', `mã debug cũ không bỏ được hạn lượt (${dbg.status} ${dbg.data?.loi ?? ''})`);

  /* ---------- bỏ dở quá DANG_TOI_DA_MS (F5 / tắt app giữa ván) → thua ---------- */
  const tkSmk22 = Object.fromEntries((uvCuoi?.ds ?? []).map((d) => [d.name, d.tk])).Smk22;
  const tDo = await tao(K[20].k, [tkSmk22]);
  ok(tDo.status === 200 && (await goi('/api/thach/nhan', { khach: K[21].k, ma: tDo.data?.ma })).status === 200, 'Smk22 nhận bàn rồi bỏ dở');
  await db.query("UPDATE thach_nguoi n JOIN thach t ON t.id = n.thach_id SET n.luc_nhan = ? WHERE t.ma = ?", [Date.now() - E.THACH.DANG_TOI_DA_MS - 1000, tDo.data?.ma]);
  const denDo = ((await goi('/api/thach/hop', { khach: K[21].k })).data?.den ?? []).find((x) => x.ma === tDo.data?.ma);
  ok(denDo?.trang === 'xong' && denDo.toi?.ket === -1, `bỏ dở quá giờ → thua (${denDo?.trang} ${denDo?.toi?.ket})`);

  /* ---------- người nhận tối đa THACH.CHO_TOI_DA lời thách đang chờ ---------- */
  const tkSmk12 = tkTen.Smk12;
  const guiDay = [K[1], K[2], K[3], K[4], K[5], K[12], K[13], K[15], K[16], K[17]];
  ok(guiDay.length === E.THACH.CHO_TOI_DA, 'đủ người gửi cho hộp đầy');
  let vanCho = 0;
  for (const s of guiDay) {
    const r = await tao(s.k, [tkSmk12]);
    ok(r.status === 200, `${s.ten} thách Smk12 (${r.status} ${r.data?.loi ?? ''})`);
    vanCho = r.data?.vanId ?? vanCho;
  }
  const day = await tao(K[18].k, [tkSmk12]);
  ok(day.status === 409 && day.data?.loi === 'dayHop' && day.data?.tk?.length === 1, `lời thách thứ 11 tới Smk12 bị chặn: hộp đầy (${day.status} ${day.data?.loi})`);
  const kiemDay = (await goi('/api/thach/kiem', { khach: K[18].k, nguoi: [tkSmk12] })).data;
  ok(kiemDay?.loi === 'dayHop' && kiemDay?.tk?.[0] === tkSmk12, 'kiểm trước: hộp đầy báo đúng người');
  ok((await goi('/api/van/xem', { khach: K[11].k, id: vanCho })).status === 403, 'người nhận CHƯA đấu không xem được ván người thách');
  const uvA2 = (await goi('/api/thach/ung-vien', { khach: A.k })).data?.cua?.ds ?? [];
  ok(uvA2.find((d) => d.name === 'Smk12')?.day === true && !uvA2.find((d) => d.name === 'Smk10')?.day, 'ung-vien: đánh dấu người hộp đầy');

  /* ---------- thẻ người chơi (bảng xếp hạng) ---------- */
  const the9 = await goi('/api/thach/nguoi', { khach: A.k, tk: tkTen.Smk9 });
  ok(the9.status === 200 && the9.data?.hoSo?.hangTuan > 0 && the9.data.hoSo.totalScore >= K[8].diem, `thẻ người: hạng tuần + tổng xu (${JSON.stringify(the9.data?.hoSo)})`);
  ok(the9.data?.doi?.thang === 1 && the9.data.doi.thua === 0, `thẻ người: đối đầu tính phía người hỏi — A thắng Smk9 1 lần (${JSON.stringify(the9.data?.doi)})`);
  ok((await goi('/api/thach/nguoi', { khach: A.k, tk: tkSmk12 })).data?.day === true, 'thẻ người: báo hộp đầy');
  ok((await goi('/api/thach/nguoi', { khach: A.k, tk: 'gia' })).status === 404, 'thẻ người: tk giả → 404');

  /* ---------- link ---------- */
  const tlink = await goi('/api/thach/tao', { khach: D.k, link: true, dau: vanA.dau, nuoc: vanA.nuoc });
  ok(tlink.status === 200 && tlink.data?.phi === 0, 'tạo link');
  const maL = tlink.data?.ma;
  const nX = await goi('/api/thach/nhan', { khach: X.k, ma: maL });
  ok(nX.status === 200, 'người lạ mở link nhận được bàn');
  const vanX = choi(101, 0, 8, 400);
  const kX = await goi('/api/thach/ket', { khach: X.k, ma: maL, dau: vanX.dau, nuoc: vanX.nuoc });
  ok(kX.data?.ket === 1 || kX.data?.ket === 0, `link: chơi bằng xu, nhanh hơn → thắng/hoà (${kX.data?.ket}, ${vanX.diem} vs ${vanA.diem})`);
  const bang = (await goi('/api/thach/link', { ma: maL })).data;
  ok(bang?.bang?.length === 1 && bang.tu?.name === 'Smk1' && bang.het === false, 'trang link: bảng có 1 người');
  ok(bang?.vanId === tlink.data?.vanId, 'trang link: trả vanId ván người thách (xem lại)');
  // 12.12.2026: link KHÔNG thưởng người nhận (trước đây mỗi người thắng link +5.000 → cày xu bằng danh tính khách)
  ok(((await goi('/api/thach/thuong', { khach: X.k })).data?.thuong ?? []).length === 0, 'link: người thắng KHÔNG nhận xu');
  // Link: người chơi link THUA thì người tạo KHÔNG được thưởng (link không phí → không thành vòi xu)
  const Y = K[19];
  ok((await goi('/api/thach/nhan', { khach: Y.k, ma: maL })).status === 200, 'người thứ hai mở link');
  const kY = await goi('/api/thach/ket', { khach: Y.k, ma: maL, dau: vanA.dau, nuoc: vanA.nuoc.slice(0, 4) });
  ok(kY.data?.ket === -1, 'link: bỏ ngang → thua');
  ok(((await goi('/api/thach/thuong', { khach: D.k })).data?.thuong ?? []).length === 0, 'link: người tạo không nhận thưởng khi người chơi link thua');

  /* ---------- lịch sử ván ---------- */
  const v1 = choi(55, 1);
  const lv = await goi('/api/van/luu', { khach: A.k, kieu: 'nhanh', dau: v1.dau, nuoc: v1.nuoc, ket: 'thang' });
  ok(lv.status === 200 && lv.data?.diem === v1.diem, 'lưu ván: server tự tính xu');
  const ds = (await goi('/api/van/ds', { khach: A.k })).data?.van ?? [];
  ok(ds[0]?.id === lv.data?.id && ds.some((v) => v.kieu === 'thach'), `lịch sử: ván mới đầu danh sách + có ván thách (${ds.length})`);
  const xem = await goi('/api/van/xem', { khach: A.k, id: lv.data?.id });
  ok(xem.status === 200 && xem.data?.nuoc?.length === v1.nuoc.length && xem.data?.cuaToi === true, 'xem lại ván của mình');
  ok((await goi('/api/van/xem', { khach: NGOAI.k, id: lv.data?.id })).status === 403, 'người lạ không xem được ván');
  ok((await goi('/api/van/xem', { khach: B.k, id: t1.data?.vanId })).status === 200, 'người nhận xem được ván người thách');
  ok((await goi('/api/van/luu', { khach: A.k, kieu: 'nhanh', dau: v1.dau, nuoc: [[1, 9, 0]] })).status === 400, 'ván hỏng bị từ chối');
} finally {
  const hs = [...K.map((x) => x.h), G.h];
  const ais = hs.map((h) => `k:${h}`);
  await db.query('DELETE n FROM thach_nguoi n JOIN thach t ON t.id = n.thach_id WHERE t.tu_ai IN (?)', [ais]);
  await db.query('DELETE FROM thach_nguoi WHERE ai IN (?)', [ais]);
  await db.query('DELETE FROM thach WHERE tu_ai IN (?)', [ais]);
  await db.query('DELETE FROM van_luu WHERE ai IN (?)', [ais]);
  await db.query('DELETE FROM weekly_scores WHERE is_guest = 1 AND player IN (?)', [hs]);
  await db.query('DELETE FROM guest_scores WHERE guest_hash IN (?)', [hs]);
  await db.end();
  rmSync(thuMuc, { recursive: true, force: true });
}
console.log(loi ? `\n${loi} lỗi` : '\nSmoke thách đấu: xanh');
process.exit(loi ? 1 : 0);
