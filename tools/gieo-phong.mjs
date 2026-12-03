/*
 * GIEO PHÒNG THỬ cho server LOCAL (chụp màn sảnh online): `nhieu` = 5 phòng chờ (1–3 người) + 2 phòng đang chơi;
 * `choi` = chỉ 2 phòng đang chơi. Giữ socket `giay` giây rồi đóng hết.
 *   MM_SERVER=http://localhost:8799 node tools/gieo-phong.mjs nhieu 90
 * KHÔNG chạy với server thật (tạo phòng thật, báo chuông cho người chơi).
 */
const SERVER = process.env.MM_SERVER ?? 'http://localhost:8787';
if (!/localhost|127\.0\.0\.1/.test(SERVER)) { console.log('chỉ dùng với server local'); process.exit(1); }
const [kieu = 'nhieu', giay = '90'] = process.argv.slice(2);
const mkRoom = async () => (await (await fetch(`${SERVER}/api/rooms`, { method: 'POST' })).json()).code;
const mk = (code, name) => new Promise((res, rej) => {
  const ws = new WebSocket(`${SERVER.replace('http', 'ws')}/ws/${code}?name=${encodeURIComponent(name)}`);
  const hetgio = setTimeout(() => rej(new Error('không mở được socket')), 5000);
  ws.onerror = () => { clearTimeout(hetgio); rej(new Error('socket lỗi')); };
  ws.onopen = () => { clearTimeout(hetgio); res(ws); };
});
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const mo = [];
async function phongCho(ten) {
  const code = await mkRoom();
  for (const t of ten) { mo.push(await mk(code, t)); await sleep(120); }
}
async function phongChoi(ten, may) {
  const code = await mkRoom();
  const ws = [];
  for (const t of ten) { const w = await mk(code, t); ws.push(w); mo.push(w); await sleep(120); }
  for (let i = 0; i < may; i++) { ws[0].send(JSON.stringify({ t: 'bot', op: 'add', level: 'easy' })); await sleep(150); }
  for (const w of ws.slice(1)) { w.send(JSON.stringify({ t: 'ready', ready: true })); await sleep(100); }
  ws[0].send(JSON.stringify({ t: 'start' }));
}
if (kieu === 'nhieu') {
  await phongCho(['Bil']);
  await phongCho(['AzilE', 'Hà']);
  await phongCho(['Mia', 'Tú', 'Lan']);
  await phongCho(['Kiên']);
  await phongCho(['Nam', 'Vy']);
}
await phongChoi(['Marissa', 'Dogs game'], 0);
await phongChoi(['Quân'], 1);
console.log(`đã gieo (${kieu}), giữ ${giay}s`);
await sleep(Number(giay) * 1000);
for (const w of mo) { try { w.close(); } catch { /* đã đóng */ } }
process.exit(0);
