import { moTrinhDuyet } from './lib-playwright.mjs';
const S='/private/tmp/claude-502/-Users-KienNT-Code-kien-my-secrets/df5caaf0-1a24-43d5-b731-78b84a27afe5/scratchpad/';
const b = await moTrinhDuyet('chromium');
const ctx = await b.newContext({ viewport:{width:1600,height:900} });
await ctx.addInitScript(() => { if (!sessionStorage.getItem('x')) { sessionStorage.setItem('x','1'); localStorage.setItem('mm.v2', JSON.stringify({ prefs: { debug: false } })); localStorage.setItem('mm.lang','vi'); localStorage.setItem('mm.anCai','1'); localStorage.setItem('mm.premium.tang', String(Date.now()+864e5)); } });
const p = await ctx.newPage(); await p.goto('http://localhost:3011/'); await p.waitForTimeout(2000);
const o = p.locator('.hs-phu input'); if (await o.count()) { await o.fill('Kiên'); await p.locator('.hs-phu button:has-text("Vào chơi")').click(); await p.waitForTimeout(1500); }
for (const [ten, nut] of [['cd','Chiến dịch'],['tn','Chỉ số trí nhớ'],['ttn','Thử thách hôm nay']]) {
  await p.goto('http://localhost:3011/'); await p.waitForTimeout(1200);
  await p.locator(`button:has-text("${nut}")`).first().click(); await p.waitForTimeout(1200);
  await p.screenshot({ path: S+`chu-${ten}.png` });
}
await b.close();
