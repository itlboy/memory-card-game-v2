#!/usr/bin/env node
/**
 * GIỮ ASSET CỦA BẢN ĐANG CHẠY khi phát hành bản mới (04.12.2026, chủ dự án: "desktop sau khi cập nhật bị trắng trang" — lỗi
 * "Failed to load module script… text/html" cho `lib-<băm>.js`).
 *
 * Vì sao: Worker static assets thay TOÀN BỘ thư mục mỗi lần deploy → file /assets/* của bản trước biến mất ngay. Tab / service
 * worker còn đang chạy bản trước mà cần nạp thêm một mảnh (import động, mảnh chung) thì nhận về index.html (SPA fallback) →
 * trắng trang. Chạy SAU `pnpm build` (gói OTA đã đóng xong, không phình) và TRƯỚC deploy: đọc danh sách precache trong `sw.js`
 * ĐANG PHỤC VỤ (đủ mọi mảnh của bản đó), tải các file /assets/* chưa có vào `apps/web/dist/assets`. Chỉ giữ MỘT bản trước
 * (sw.js của bản trước chỉ liệt kê file của chính nó) nên không phình dần. Lỗi mạng: cảnh báo, KHÔNG chặn phát hành.
 * Lớp cứu thứ hai ở phía trình duyệt: script "tự cứu" trong index.html.
 *
 * 08.12.2026 BỎ SERVICE WORKER ở web (chủ dự án: "vào chơi cứ phải đợi update" → mở là tự tải bản mới như trang thường): sw.js
 * nay là bản TỰ HUỶ, không còn danh sách precache → mỗi bản tự ghi `asset-ds.json` (file /assets của CHÍNH nó) và bản sau đọc
 * file đó ở web đang chạy. Chưa có (lần chuyển đầu tiên) thì đọc precache trong sw.js cũ như trước.
 */
import { readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const GOC = process.env.GIU_ASSET_GOC ?? 'https://flipmatch.cozypi.com';
const DIST = join(dirname(fileURLToPath(import.meta.url)), '..', 'apps', 'web', 'dist');

async function chinh() {
  if (!existsSync(join(DIST, 'assets'))) { console.warn('[giu-asset-cu] chưa có dist/assets — bỏ qua'); return; }
  // Danh sách file /assets của BẢN NÀY (trước khi chép file cũ vào) — bản sau đọc để giữ lại
  const cuaBanNay = (await readdir(join(DIST, 'assets'))).filter((f) => /\.(js|css)$/.test(f)).map((f) => `assets/${f}`);
  await writeFile(join(DIST, 'asset-ds.json'), JSON.stringify(cuaBanNay));
  let ds = [];
  try {
    const r = await fetch(`${GOC}/asset-ds.json?t=${Date.now()}`, { cache: 'no-store' });
    if (r.ok && (r.headers.get('content-type') ?? '').includes('json')) ds = (await r.json()).filter((p) => /^assets\/[A-Za-z0-9._-]+\.(js|css)$/.test(p));
  } catch { /* chưa có → thử sw.js */ }
  if (!ds.length) {
    let sw;
    try {
      const r = await fetch(`${GOC}/sw.js?t=${Date.now()}`, { cache: 'no-store' });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      sw = await r.text();
    } catch (e) { console.warn(`[giu-asset-cu] không đọc được asset-ds.json lẫn sw.js đang chạy (${e.message}) — bỏ qua`); return; }
    ds = [...new Set([...sw.matchAll(/["'](assets\/[A-Za-z0-9._-]+\.(?:js|css))["']/g)].map((m) => m[1]))];
  }
  let moi = 0, loi = 0;
  await Promise.all(ds.map(async (p) => {
    const dich = join(DIST, p);
    if (existsSync(dich)) return;
    try {
      const r = await fetch(`${GOC}/${p}`);
      const loai = r.headers.get('content-type') ?? '';
      if (!r.ok || loai.includes('text/html')) throw new Error(`HTTP ${r.status} ${loai}`);
      await mkdir(dirname(dich), { recursive: true });
      await writeFile(dich, Buffer.from(await r.arrayBuffer()));
      moi++;
    } catch (e) { loi++; console.warn(`[giu-asset-cu] ${p}: ${e.message}`); }
  }));
  console.log(`[giu-asset-cu] bản đang chạy có ${ds.length} file /assets; giữ thêm ${moi} file cũ, ${loi} lỗi`);
}
await chinh();
