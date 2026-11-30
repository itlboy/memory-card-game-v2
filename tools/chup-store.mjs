/**
 * CHỤP ẢNH STORE bằng Chrome thật (CDP).
 * MÀN APP luôn chụp ở cỡ iPhone 15 Pro Max — 430×932 điểm × 3 (28.11.2026, chủ dự án: "ảnh chụp màn hình hơi dài quá…
 * phải đúng cỡ màn hình iPhone 15 Pro Max"; trước chụp 440×956 = 16/17 Pro Max, còn Android chụp 360×640 = 16:9 bè).
 * Khung ảnh RA: iPhone 1290×2796 (App Store nhận ở mục APP_IPHONE_67 — cỡ 6,7"/6,9"), Android 1080×1920 (Play không nhận
 * ảnh dài hơn 2:1 nên khung ngoài thấp hơn máy, máy bên trong vẫn đúng tỉ lệ iPhone), iPad 2064×2752 (màn app = khung).
 *
 *   node tools/chup-store.mjs <url server> <thư mục ra> [lang=en] [buoc...]
 *   NEN=toi node tools/chup-store.mjs …   → bộ ảnh giao diện TỐI
 *
 * Server phải chạy bản build mới (vd. `pnpm node:dev` → :8080) vì ảnh phòng
 * online cần API thật. Profile sạch + bỏ service worker, cùng lý do do-menu-tren.
 */
import { moChrome } from './lib-chrome.mjs';
import { createRequire } from 'node:module';
import { rmSync, writeFileSync, mkdirSync } from 'node:fs';
const require = createRequire(new URL('../apps/node-server/package.json', import.meta.url));
const WebSocket = require('ws');

const [URL_APP = 'http://127.0.0.1:8080', OUT = 'store-shots', LANG = 'en', ...BUOC] = process.argv.slice(2);
const CHROME = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
// KHUNG=android: 360×640 × 3 = 1080×1920 (9:16). Google Play từ chối ảnh dài hơn
// 2:1, mà khung iPhone 6.9" là 2,17:1 — nên Android cần bộ riêng.
// KHUNG=ipad: 1032×1376 × 2 = 2064×2752 — iPad 13" (APP_IPAD_PRO_3GEN_129), bắt buộc
// vì app khai hỗ trợ iPad (TARGETED_DEVICE_FAMILY 1,2).
const KHUNG = { android: { W: 360, H: 640, S: 3 }, ipad: { W: 1032, H: 1376, S: 2 } }[process.env.KHUNG] ?? { W: 430, H: 932, S: 3 };
/** Cỡ MÀN APP lúc chụp ảnh thô: iPhone 15 Pro Max cho cả iPhone lẫn Android; iPad thì chính khung iPad. */
const MAY = process.env.KHUNG === 'ipad' ? KHUNG : { W: 430, H: 932, S: 3 };
const { W, H, S } = KHUNG, PORT = 9334;
mkdirSync(OUT, { recursive: true });
const PROFILE = `/tmp/mm-shot-${process.pid}`;
const chrome = moChrome(CHROME, [`--remote-debugging-port=${PORT}`, '--headless=new', '--no-first-run', '--hide-scrollbars',
  '--no-sandbox', `--user-data-dir=${PROFILE}`, 'about:blank'], PROFILE);
export const cho = (ms) => new Promise((r) => setTimeout(r, ms));
let targets;
// Chrome trên máy CI có lúc khởi động >10 s (30.11.2026: hỏng nhóm hu/el/uk/ar) — chờ tới 30 s
for (let i = 0; i < 120 && !targets?.some?.((t) => t.type === 'page'); i++) { try { targets = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); } catch { /* chưa lên */ } if (!targets?.some?.((t) => t.type === 'page')) await cho(250); }
const ws = new WebSocket(targets.find((t) => t.type === 'page').webSocketDebuggerUrl);
await new Promise((r) => ws.once('open', r));
let id = 0; const dang = new Map();
ws.on('message', (m) => { const d = JSON.parse(m); if (d.id && dang.has(d.id)) { dang.get(d.id)(d); dang.delete(d.id); } });
const goi = (method, params = {}) => new Promise((r) => { const i = ++id; dang.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const js = async (expr) => {
  const d = await goi('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
  if (d.result?.exceptionDetails) throw new Error('JS: ' + (d.result.exceptionDetails.exception?.description ?? d.result.exceptionDetails.text));
  return d.result?.result?.value;
};
const chup = async (ten) => {
  const d = await goi('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
  writeFileSync(`${OUT}/${ten}.png`, Buffer.from(d.result.data, 'base64'));
  console.log(`✓ ${OUT}/${ten}.png`);
};
/** Bấm phần tử có chữ chứa `chu` (nút, ô chọn), KHÔNG phân biệt hoa thường — nhãn
 *  English từng đổi "Quick play" → "Quick Play" và kịch bản gãy. */
const bam1 = (chu, sel = 'button, [role=button], .option, a') => js(`(() => {
  // Ưu tiên nút BẮT ĐẦU bằng chữ (28.11.2026: tiếng Ý "Gioca" — chứa trong "2giocatori" nên bấm nhầm ô 2 người)
  const ds = [...document.querySelectorAll(${JSON.stringify(sel)})].filter((e) => e.offsetParent), c = ${JSON.stringify(chu.toLowerCase())};
  const el = ds.find((e) => e.textContent.trim().toLowerCase().startsWith(c)) ?? ds.find((e) => e.textContent.toLowerCase().includes(c));
  if (!el) throw new Error('không thấy: ' + ${JSON.stringify(chu)} + ' — trên màn: ' + JSON.stringify([...document.querySelectorAll('button, .option')].filter((e) => e.offsetParent).map((e) => e.textContent.trim().replace(/\\s+/g, ' ').slice(0, 30))));
  el.click(); return true;
})()`);
/** Bấm phần tử có chữ ĐÚNG BẰNG `chu` (bỏ khoảng trắng) — "4cards" không được trúng "24cards". */
const bamDung1 = (chu, sel = 'button, [role=button], .option') => js(`(() => {
  const el = [...document.querySelectorAll(${JSON.stringify(sel)})].find((e) => e.offsetParent && e.textContent.replace(/\\s+/g, '').toLowerCase() === ${JSON.stringify(chu.toLowerCase())});
  if (!el) throw new Error('không thấy (đúng): ' + ${JSON.stringify(chu)} + ' — trên màn: ' + JSON.stringify([...document.querySelectorAll('button, .option')].filter((e) => e.offsetParent).map((e) => e.textContent.trim().replace(/\\s+/g, ' ').slice(0, 30))));
  el.click(); return true;
})()`);
/** Máy CI chậm: nút của bước sau có thể chưa hiện — thử lại tới 10 giây rồi mới báo lỗi. */
async function thuLai(f) {
  for (let i = 0; ; i++) {
    try { return await f(); } catch (e) { if (i >= 20) throw e; await cho(500); }
  }
}
const bam = (chu, sel) => thuLai(() => bam1(chu, sel));
const bamDung = (chu, sel) => thuLai(() => bamDung1(chu, sel));
const chuTrenMan = () => js(`[...document.querySelectorAll('button, .option')].filter((e) => e.offsetParent).map((e) => e.textContent.trim().replace(/\\s+/g, ' ').slice(0, 50))`);

await goi('Network.enable');
await goi('Network.setBypassServiceWorker', { bypass: true });
await goi('Emulation.setDeviceMetricsOverride', { width: MAY.W, height: MAY.H, deviceScaleFactor: MAY.S, mobile: true });
/** Đổi sang cỡ KHUNG ẢNH RA trước khi ghép (kịch bản v2 gọi) — iPhone: trùng cỡ màn app, không đổi gì. */
const doiKhung = () => goi('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: S, mobile: true });
await goi('Emulation.setTouchEmulationEnabled', { enabled: true });
/* VÙNG AN TOÀN như iPhone 15 Pro Max (28.11.2026): đảo động + thanh trạng thái 59pt trên, vạch vuốt 34pt dưới. Máy thật chừa
   chỗ này qua `env(safe-area-inset-*)` ở #app (global.css); Chrome headless trả 0 nên ép thẳng — kịch bản v2 vẽ thanh trạng
   thái + đảo động + vạch vuốt vào đúng chỗ trống đó lúc ghép. iPad không có tai thỏ: bỏ qua. */
await goi('Page.enable');   // addScriptToEvaluateOnNewDocument chỉ chạy khi miền Page đã bật
// Chỉ bộ iPHONE: Android không có đảo động / vạch vuốt kiểu iOS (Play không ưa ảnh lộ giao diện nền tảng khác), iPad không tai thỏ
if (!process.env.KHUNG) await goi('Page.addScriptToEvaluateOnNewDocument', { source: `document.addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = '#app{padding-top:59px!important;padding-bottom:34px!important}'; document.head.appendChild(s); });` });
// NEN=toi: máy để giao diện TỐI — game mặc định "Tự động" theo máy nên ra Kẹo tối (ảnh trang công khai, 18.10.2026)
if (process.env.NEN === 'toi') await goi('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'dark' }] });
// Khung Android: giả UA Android như máy thật. Mặt bài nay là Noto 3D trên MỌI máy
// (lib/emoji.ts), UA còn quyết định những thứ khác theo nền (nút, emoji giao diện).
if (process.env.KHUNG === 'android') await goi('Emulation.setUserAgentOverride', { userAgent: 'Mozilla/5.0 (Linux; Android 13; Mi 10S) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/129.0 Mobile Safari/537.36' });
await goi('Page.navigate', { url: `${URL_APP}/?lang=${LANG}` });
await cho(1500);
await js(`localStorage.clear(); sessionStorage.clear(); localStorage.setItem('mm.lang', ${JSON.stringify(LANG)}); true`);
await goi('Page.reload', { ignoreCache: true });
// Khung iPad tải lâu hơn (đo: 2 giây còn trắng trơn, 4 giây đủ)
await cho(process.env.KHUNG === 'ipad' ? 5000 : 2000);

export const ctx = { goi, js, chup, bam, bamDung, cho, chuTrenMan, doiKhung };
if (BUOC[0] === 'do') { console.log(JSON.stringify(await chuTrenMan(), null, 1)); await chup('do'); process.exit(0); }
// KICHBAN=<đường dẫn> để chạy kịch bản khác (vd. chụp hiệu ứng theo mốc thời gian)
const kichBan = await import(process.env.KICHBAN ? new URL(`file://${process.env.KICHBAN}`) : new URL('./chup-store-kichban.mjs', import.meta.url));
await kichBan.chay(ctx);
process.exit(0);
