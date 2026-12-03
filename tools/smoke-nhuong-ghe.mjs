import { moGoiTin } from './lib-view.mjs';
/*
 * NHƯỜNG GHẾ MÁY (02.12.2026): phòng chờ kín vì máy mà chỉ 1 người thật → người mới vào THẾ CHỖ máy vào sau cùng (không thành
 * khán giả); đã có 2 người thật thì phòng kín là kín (người thứ ba thành khán giả).
 *   node apps/node-server (PORT=…) rồi  MM_SERVER=http://127.0.0.1:8799 node tools/smoke-nhuong-ghe.mjs
 */
const SERVER = process.env.MM_SERVER ?? 'http://127.0.0.1:8787';
const mkRoom = async () => (await (await fetch(`${SERVER}/api/rooms`, { method: 'POST' })).json()).code;
const mk = (code, name) => new Promise((res, rej) => {
  const ws = new WebSocket(`${SERVER.replace('http', 'ws')}/ws/${code}?name=${name}`);
  const c = { ws, msgs: [], closed: null };
  const hetgio = setTimeout(() => rej(new Error(`không mở được socket vào phòng ${code}`)), 5000);
  ws.onmessage = (e) => c.msgs.push(moGoiTin(JSON.parse(e.data)));
  ws.onclose = (e) => { c.closed = e.code; };
  ws.onerror = () => { clearTimeout(hetgio); rej(new Error('socket lỗi')); };
  ws.onopen = () => { clearTimeout(hetgio); res(c); };
});
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const chet = (msg) => { console.log('✗', msg); process.exit(1); };
const phong = (c) => [...c.msgs].reverse().find((m) => m.t === 'room' || m.t === 'welcome')?.room;
const gui = (c, m) => c.ws.send(JSON.stringify(m));

const code = await mkRoom();
const a = await mk(code, 'An');
await sleep(400);
for (let i = 0; i < 3; i++) { gui(a, { t: 'bot', op: 'add', level: 'easy' }); await sleep(250); }
await sleep(400);
let r = phong(a);
if (r.players.length !== 4 || r.players.filter((p) => p.may).length !== 3) chet(`chưa kín 1 người + 3 máy: ${JSON.stringify(r.players.map((p) => p.name))}`);
console.log('✓ phòng kín: 1 người + 3 máy');

const b = await mk(code, 'Binh');
await sleep(600);
const wb = b.msgs.find((m) => m.t === 'welcome');
if (!wb || wb.spectator) chet('Binh thành khán giả — đáng lẽ thế chỗ máy');
r = phong(a);
if (r.players.length !== 4 || r.players.filter((p) => p.may).length !== 2 || !r.players.some((p) => p.name === 'Binh')) chet(`không nhường ghế: ${JSON.stringify(r.players.map((p) => p.name))}`);
console.log('✓ Binh vào thế chỗ một máy (còn 2 máy)');

const c = await mk(code, 'Chi');
await sleep(600);
const wc = c.msgs.find((m) => m.t === 'welcome');
if (!wc?.spectator) chet('đã có 2 người thật mà Chi vẫn chiếm ghế máy');
r = phong(a);
if (r.players.filter((p) => p.may).length !== 2) chet('máy bị bỏ dù đã có 2 người thật');
console.log('✓ có 2 người thật: Chi vào làm khán giả, máy giữ nguyên');
for (const x of [a, b, c]) x.ws.close();
console.log('ĐẠT');
process.exit(0);
