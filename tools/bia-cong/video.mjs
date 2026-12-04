/**
 * VIDEO GAMEPLAY cho cổng game (CrazyGames: 2 video 15–20 s, không tiếng, ngang 16:9 + dọc 2:3, khung đầu = ảnh bìa).
 *   VITE_CONG=crazygames pnpm build:cong          (bản cổng ở apps/web/dist-cong)
 *   node tools/bia-cong/chup.mjs RA               (ảnh bìa — khung đầu video)
 *   node tools/bia-cong/video.mjs RA
 * Quay bản cổng THẬT bằng Playwright recordVideo (cắt từ lúc bàn hiện): Quick Play bàn 16 lá bộ động vật → lật sai một lần → ghép liền mọi cặp
 * (hiệu ứng chuỗi hai lá vàng) → bảng kết quả. Mặt lá đọc từ DOM (ảnh mặt trước có sẵn) để ván luôn đẹp, không phụ thuộc may rủi.
 * ffmpeg: ảnh bìa 1,2 s → xfade 0,5 s → gameplay; H.264 yuv420p, không tiếng, 30 fps.
 */
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { existsSync, mkdirSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { moTrinhDuyet } from '../lib-playwright.mjs';

const DAY = dirname(fileURLToPath(import.meta.url));
const GOC = resolve(DAY, '../../apps/web/dist-cong');
const RA = resolve(process.argv[2] ?? join(DAY, 'ra'));
mkdirSync(RA, { recursive: true });
if (!existsSync(join(GOC, 'index.html'))) { console.error('Chưa có apps/web/dist-cong — chạy VITE_CONG=crazygames pnpm build:cong'); process.exit(1); }

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.jpg': 'image/jpeg' };
const server = createServer(async (q, r) => {
  try { const p = join(GOC, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); r.writeHead(200, { 'Content-Type': MIME[extname(p)] ?? 'application/octet-stream' }); r.end(await readFile(p)); }
  catch { r.writeHead(404); r.end(); }
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const URL_GOC = `http://127.0.0.1:${server.address().port}/`;
const b = await moTrinhDuyet('chromium');
const nghi = (ms) => new Promise((ok) => setTimeout(ok, ms));

async function quay(ten, w, h, tl) {
  const tam = join(RA, `tam-${ten}`); rmSync(tam, { recursive: true, force: true });
  // Quay ĐỦ khổ (w×h); game trong iframe của trang vỏ chạy ở khổ nhỏ hơn (w/tl × h/tl) rồi PHÓNG ×tl cho kín khung — game to rõ
  // trong video mà vẫn nét (trình duyệt vẽ lại theo tỉ lệ; recordVideo không tự phóng khung nhỏ, chỉ đặt vào góc)
  const c = await b.newContext({ viewport: { width: w, height: h }, recordVideo: { dir: tam, size: { width: w, height: h } } });
  // KHÔNG đưa tên người chơi thật vào video quảng bá: chặn bảng xếp hạng + danh sách phòng + sảnh (khay hiện trạng thái rỗng)
  await c.route(/\/api\/(bxh|rooms)/, (r) => r.abort());
  if (c.routeWebSocket) await c.routeWebSocket(/\/ws\//, (ws) => ws.close());
  await c.addInitScript(() => {
    localStorage.setItem('mm.lang', 'en'); localStorage.setItem('mm.anCai', '1'); localStorage.setItem('mm.canh', 'goc'); localStorage.setItem('mm.canh.nn', '0');
    localStorage.setItem('mm.premium.tang', String(Date.now())); localStorage.setItem('mm.premium.chiNut', '1');
    localStorage.setItem('mm.v2', JSON.stringify({ names: ['Alex'], hoSo: { mat: '🦊', mau: '#ff9a1f', xong: true }, prefs: { themes: ['animals'] } }));   // bộ ĐỘNG VẬT: lá đẹp, dễ nhận
  });
  const p = await c.newPage(); const t0 = Date.now();
  await p.goto(URL_GOC);
  await p.evaluate(([w, h, tl]) => {
    const k = document.getElementById('khung-cong');
    const dat = () => { k.style.width = Math.round(w / tl) + 'px'; k.style.height = Math.round(h / tl) + 'px'; k.style.transform = `scale(${tl})`; };
    dat(); window.addEventListener('resize', () => setTimeout(dat, 0));
  }, [w, h, tl]);
  let f = null;
  for (let i = 0; i < 80 && !f; i++) { f = p.frames().find((x) => x.url().includes('game.html')) ?? null; if (!f) await nghi(150); }
  await f.waitForSelector('button', { timeout: 20000 });
  await nghi(2000);
  await f.getByRole('button', { name: /^Quick Play/ }).first().click(); await nghi(700);
  await f.locator('button').filter({ hasText: /^\s*16\s*$/ }).first().click(); await nghi(300);          // bàn 16 lá = 8 cặp → đủ 15–20 s
  await f.getByRole('button', { name: /^Start/ }).first().click(); await nghi(700);
  await f.locator('.tv button').filter({ hasText: /Start|Play/ }).first().click();
  const batDau = Date.now() - t0 + 150;              // mốc cắt đầu video: bàn vừa hiện (bỏ phần menu)
  await nghi(1500);
  const mat = await f.evaluate(() => [...document.querySelectorAll('.card[data-index]')].map((e) => ({ i: +e.dataset.index, k: e.querySelector('.front img')?.getAttribute('src') ?? e.querySelector('.front')?.textContent })));
  const nhom = {}; for (const m of mat) (nhom[m.k] ??= []).push(m.i);
  const cap = Object.values(nhom).filter((v) => v.length === 2);
  const lat = async (i, cho = 380) => { await f.locator(`.card[data-index="${i}"]`).click(); await nghi(cho); };
  // một lần lật sai cho thấy "nhớ vị trí", rồi ghép liền
  if (cap.length >= 2) { await lat(cap[0][0]); await lat(cap[1][0], 1100); }
  for (const [x, y] of cap) { await lat(x, 330); await lat(y, 900); }
  await nghi(3400);                                  // bảng kết quả + sao
  const ketThuc = Date.now() - t0;
  const video = p.video(); await c.close();
  const nguon = await video.path();
  return { nguon, batDau: batDau / 1000, dai: (ketThuc - batDau) / 1000, tam };
}

function ghep(ten, w, h, bia, v) {
  const out = join(RA, `video-${ten}-${w}x${h}.mp4`);
  const dai = Math.min(v.dai, 18.3);                 // tổng ≤ 20 s: 1,2 bìa + gameplay − 0,5 xfade
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error',
    '-loop', '1', '-t', '1.7', '-i', bia,
    '-ss', String(v.batDau), '-t', String(dai), '-i', v.nguon,
    '-filter_complex', `[0:v]scale=${w}:${h},setsar=1,fps=30,format=yuv420p[a];[1:v]scale=${w}:${h},setsar=1,fps=30,format=yuv420p[b];[a][b]xfade=transition=fade:duration=0.5:offset=1.2,format=yuv420p[v]`,
    '-map', '[v]', '-an', '-c:v', 'libx264', '-preset', 'slow', '-crf', '19', '-movflags', '+faststart', out]);
  rmSync(v.tam, { recursive: true, force: true });
  const s = Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', out]).toString());
  console.log(`✓ ${out} — ${s.toFixed(1)} s`);
}

try {
  for (const [ten, w, h, bia, tl] of [['ngang', 1920, 1080, 'cover-1920x1080.jpg', 1.5], ['doc', 800, 1200, 'cover-800x1200.jpg', 1.5]]) {
    const v = await quay(ten, w, h, tl);
    ghep(ten, w, h, join(RA, bia), v);
  }
} finally { await b.close(); server.close(); }
