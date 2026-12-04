/**
 * Chụp ảnh bìa cổng game từ tools/bia-cong/bia.html ở 3 khổ CrazyGames (1920×1080 · 800×1200 · 800×800).
 *   node tools/bia-cong/chup.mjs [thư mục ra]   (mặc định: tools/bia-cong/ra/)
 * Ảnh ra là JPEG chất lượng cao (CrazyGames nhận JPG/PNG). Thư mục ra KHÔNG commit (gitignore riêng nếu cần).
 */
import { mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { moTrinhDuyet } from '../lib-playwright.mjs';

const DAY = dirname(fileURLToPath(import.meta.url));
const RA = resolve(process.argv[2] ?? join(DAY, 'ra'));
mkdirSync(RA, { recursive: true });
const b = await moTrinhDuyet('chromium');
for (const [k, w, h] of [['ngang', 1920, 1080], ['doc', 800, 1200], ['vuong', 800, 800]]) {
  const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  await p.goto(`file://${join(DAY, 'bia.html')}?k=${k}`, { waitUntil: 'networkidle' });
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(500);
  const out = join(RA, `cover-${w}x${h}.jpg`);
  await p.screenshot({ path: out, type: 'jpeg', quality: 92 });
  console.log('✓', out);
  await p.close();
}
await b.close();
