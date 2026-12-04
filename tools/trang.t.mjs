import { moTrinhDuyet } from './lib-playwright.mjs';
const b = await moTrinhDuyet('chromium');
for (const [w, h, sw] of [[1440, 900, 'block'], [1440, 900, 'allow'], [390, 844, 'block']]) {
  const c = await b.newContext({ viewport: { width: w, height: h }, serviceWorkers: sw });
  await c.addInitScript(() => { localStorage.setItem('mm.lang', 'vi'); localStorage.setItem('mm.anCai', '1'); localStorage.setItem('mm.v2', JSON.stringify({ names: ['Rà soát'], hoSo: { mat: '🦊', mau: '#ff9a1f', xong: true } })); });
  const p = await c.newPage(); const loi = [];
  p.on('pageerror', (e) => loi.push('PE ' + e.message)); p.on('console', (m) => { if (m.type() === 'error') loi.push('C ' + m.text().slice(0, 200)); });
  p.on('requestfailed', (r) => loi.push('RF ' + r.url().slice(0, 120)));
  await p.goto('https://flipmatch.cozypi.com/'); await p.waitForTimeout(8000);
  console.log(w, sw, await p.evaluate(() => ({ app: document.querySelector('#app')?.children.length, chu: document.body.innerText.slice(0, 60), ota: document.documentElement.dataset })), loi.slice(0, 8));
  await p.screenshot({ path: `/private/tmp/claude-502/-Users-KienNT-Code-kien-my-secrets/df5caaf0-1a24-43d5-b731-78b84a27afe5/scratchpad/trang-${w}-${sw}.png` });
  await c.close();
}
await b.close();
