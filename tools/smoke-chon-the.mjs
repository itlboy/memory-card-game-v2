import { moGoiTin } from './lib-view.mjs';
/**
 * CHỌN SỐ THẺ TRƯỚC MỖI VÁN (23.11.2026) — E2E thật qua server (KHÔNG đặt CHON_THE=0).
 * Chạy: server node rồi `MM_SERVER=http://127.0.0.1:8092 node tools/smoke-chon-the.mjs`.
 *   1. Chủ phòng bấm Bắt đầu → phòng VẪN ở phòng chờ, `room.chon` có ba lựa chọn quanh số thẻ hiện tại, còn ≤ 10 giây.
 *   2. Số đông thắng: 2 phiếu cho ô cao nhất, 1 phiếu ô thấp nhất → mọi người đã chọn thì chốt SỚM, ván mở với ô cao nhất.
 *   3. Phiếu ngoài danh sách và phiếu của người xem bị bỏ.
 *   4. App cũ (không ai bỏ phiếu): hết ~10 giây vẫn vào ván, giữ nguyên số thẻ.
 *   (24.11.2026) Chốt xong server gửi `chon.ket` rồi giữ phòng ở phòng chờ đúng thời lượng hiệu ứng (engine `lichChot`)
 *   mới đếm ngược; trong lúc đó phiếu mới bị bỏ. (Đường "Chơi lại" dùng chung `moChonThe` —
 *      đã thử tay bằng gia-nguoi.mjs, chưa có trong smoke này.)
 */
const SERVER = process.env.MM_SERVER ?? 'http://127.0.0.1:8787';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const fail = (msg) => { console.log('✗ ' + msg); process.exit(1); };
const mkRoom = async () => (await (await fetch(`${SERVER}/api/rooms`, { method: 'POST' })).json()).code;
const mk = (code, q) => new Promise((res) => {
  const ws = new WebSocket(`${SERVER.replace('http', 'ws')}/ws/${code}?${q}`);
  const c = { ws, msgs: [], send: (m) => ws.send(JSON.stringify(m)) };
  ws.onmessage = (e) => c.msgs.push(moGoiTin(JSON.parse(e.data)));
  ws.onopen = () => res(c);
});
const phong = (c) => c.msgs.filter((m) => m.t === 'room' || m.t === 'welcome').at(-1)?.room;
const cho = async (dk, ms, chu) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const v = dk(); if (v) return v; await sleep(40); } fail(`quá ${ms} ms: ${chu}`); };
const soThe = (c) => c.msgs.filter((m) => (m.t === 'state' || m.t === 'events') && m.view).at(-1)?.view.cards.filter((x) => !x.blank).length;

// ---------- 1 + 2 + 3: ba người chơi, một người xem
{
  const code = await mkRoom();
  const a = await mk(code, 'name=An'); await sleep(150);
  const b = await mk(code, 'name=Binh'); const c = await mk(code, 'name=Chi'); await sleep(150);
  const x = await mk(code, 'name=Xem&xem=1'); await sleep(250);
  b.send({ t: 'ready', ready: true }); c.send({ t: 'ready', ready: true }); await sleep(300);
  const idCua = (k) => k.msgs.find((m) => m.t === 'welcome').playerId;
  a.send({ t: 'start' });
  const ch = await cho(() => phong(a)?.chon, 1500, 'bấm Bắt đầu mà không mở lượt chọn');
  if (phong(a).status !== 'lobby') fail(`đang chọn mà phòng đã sang ${phong(a).status} (app cũ sẽ thấy sai màn)`);
  if (ch.ds.length !== 3 || ch.con > 10000 || ch.con < 9000) fail(`lượt chọn sai: ${JSON.stringify(ch)}`);
  console.log(`✓ bấm Bắt đầu → mở lượt chọn ${ch.ds.join(' · ')}, còn ${ch.con} ms, phòng vẫn ở phòng chờ`);
  if (!phong(x)?.chon) fail('người xem không nhận được lượt chọn (để hiện bảng chỉ xem)');
  a.send({ t: 'start' });                                   // bấm lần nữa: không mở lượt mới
  x.send({ t: 'chon', the: ch.ds[0] });                      // người xem: bỏ
  a.send({ t: 'chon', the: 9999 });                          // ngoài danh sách: bỏ
  a.send({ t: 'chon', the: ch.ds[2] }); b.send({ t: 'chon', the: ch.ds[2] });
  await sleep(250);
  const giua = phong(a)?.chon;
  if (!giua || giua.id !== ch.id) fail('bấm Bắt đầu lần hai đã mở lượt chọn mới');
  if (Object.keys(giua.phieu).length !== 2 || giua.phieu[idCua(a)] !== ch.ds[2]) fail(`phiếu ghi sai: ${JSON.stringify(giua.phieu)}`);
  console.log('✓ phiếu ngoài danh sách và phiếu của người xem bị bỏ; bấm Bắt đầu lần hai không mở lượt mới');
  const t0 = Date.now();
  c.send({ t: 'chon', the: ch.ds[0] });
  const ket = await cho(() => phong(a)?.chon?.ket, 1200, 'mọi người đã chọn mà không chốt sớm');
  console.log(`✓ mọi người đã chọn → chốt sau ${Date.now() - t0} ms, không chờ hết giờ`);
  if (ket.the !== ch.ds[2] || ket.ly !== 'thang' || ket.dan.join() !== String(ch.ds[2])) fail(`kết quả chốt sai: ${JSON.stringify(ket)}`);
  if (phong(a).status !== 'lobby') fail('đang diễn hiệu ứng chốt mà phòng đã rời phòng chờ');
  b.send({ t: 'chon', the: ch.ds[0] }); await sleep(200);
  if (phong(a)?.chon?.phieu[idCua(b)] !== ch.ds[2]) fail('đã chốt mà vẫn nhận phiếu đổi ý');
  const t1 = Date.now();
  await cho(() => phong(a) && !phong(a).chon && phong(a).status !== 'lobby', ket.con + 1500, 'diễn xong hiệu ứng chốt mà không vào ván');
  console.log(`✓ chốt ${ket.the} (thắng rõ), diễn hiệu ứng ${Date.now() - t1} ms (máy chủ báo ${ket.con} ms) rồi mới đếm ngược`);
  const n = await cho(() => soThe(a), 8000, 'chốt rồi mà ván không mở');
  if (n !== ch.ds[2]) fail(`số đông chọn ${ch.ds[2]} mà ván mở ${n} thẻ`);
  console.log(`✓ số đông (2/3) chọn ${ch.ds[2]} → ván mở ${n} thẻ`);
  for (const k of [a, b, c, x]) k.ws.close();
}

// ---------- 4: không ai bỏ phiếu (app cũ)
{
  const code = await mkRoom();
  const a = await mk(code, 'name=Cu1'); await sleep(150);
  const b = await mk(code, 'name=Cu2'); await sleep(250);
  b.send({ t: 'ready', ready: true }); await sleep(300);
  const truoc = phong(a).config.level;
  const t0 = Date.now();
  a.send({ t: 'start' });
  await cho(() => phong(a)?.chon, 1500, 'không mở lượt chọn');
  const ketTrong = await cho(() => phong(a)?.chon?.ket, 11500, 'hết 10 giây mà không tự chốt');
  if (ketTrong.ly !== 'trong') fail(`không ai chọn mà kết quả là ${ketTrong.ly}`);
  await cho(() => phong(a) && !phong(a).chon && phong(a).status !== 'lobby', ketTrong.con + 1500, 'diễn xong mà không vào ván');
  const lau = Date.now() - t0;
  if (lau < 9500) fail(`không ai chọn mà chốt sau ${lau} ms (phải chờ đủ ~10 giây)`);
  if (phong(a).config.level !== truoc) fail('không ai chọn mà số thẻ vẫn đổi');
  console.log(`✓ không ai bỏ phiếu: tự chốt sau ${lau} ms, giữ nguyên số thẻ, vào ván như thường`);
  await cho(() => soThe(a), 8000, 'ván không mở');
  a.ws.close(); b.ws.close();
}
// ---------- 5 (15.12.2026): đã bấm Bắt đầu (đang chọn số thẻ) mà có người MỚI vào → khán giả, KHÔNG bị kéo vào ván
{
  const code = await mkRoom();
  const a = await mk(code, 'name=An'); await sleep(150);
  const b = await mk(code, 'name=Binh'); await sleep(150);
  b.send({ t: 'ready', ready: true }); await sleep(250);
  a.send({ t: 'start' });
  await cho(() => phong(a)?.chon, 1500, 'không mở lượt chọn');
  const m = await mk(code, 'name=Moi'); await sleep(300);
  const chao = m.msgs.find((x) => x.t === 'welcome');
  if (!chao?.spectator) fail('người vào lúc đang chọn số thẻ phải là KHÁN GIẢ (họ chưa ai thấy, chưa sẵn sàng)');
  if (phong(a).players.some((p) => p.name === 'Moi')) fail('người mới lọt vào danh sách người chơi');
  await cho(() => soThe(a), 15000, 'ván không mở');
  const v = a.msgs.filter((x) => (x.t === 'state' || x.t === 'events') && x.view).at(-1).view;
  if (v.players.some((p) => p.name === 'Moi')) fail('người mới bị dựng vào ván');
  console.log('✓ vào lúc đang chọn số thẻ → khán giả, ván chỉ có người đã sẵn sàng');
  a.ws.close(); b.ws.close(); m.ws.close();
}
console.log('✓ chọn số thẻ ổn');
process.exit(0);
