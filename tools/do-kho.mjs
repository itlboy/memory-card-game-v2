#!/usr/bin/env node
/**
 * ĐO ĐỘ KHÓ qua GA4 (29.11.2026) — Claude tự chạy để đọc tỉ lệ người thắng từng cấp máy / từng màn chiến dịch, so với
 * MỤC TIÊU bậc thang chủ dự án chốt, rồi đề xuất chỉnh. Chỉ GA (sự kiện `van_ket_thuc` / `van_bo_do`), không DB riêng.
 *
 *   node ~/Code/kien/my-secrets/bin/secrets.mjs run google-analytics -- node tools/do-kho.mjs [số ngày = 2]
 *
 * Nguồn: `che_do` = chien_dich · choi_nhanh · dau_may_<cấp> · tim_the · tim_the_may_<cấp> · online[_may_<cấp>] ·
 * tim_the_online[_may_<cấp>] (hậu tố máy có từ app 1.10.152), `ket_qua` thang/thua/hoa/xong, `man`, `sao`, `so_the`,
 * `tuy_chon` (Tìm Thẻ: tốc độ), metric `giay`.
 * BẪY đọc số: vài người cày nhiều ván kéo lệch tỉ lệ (vd Gà mờ 266 ván thắng của 5 người) — luôn nhìn cột NGƯỜI;
 * dưới NGUONG_IT thì ghi "ít dữ liệu", đừng kết luận.
 */
import { readFileSync } from 'node:fs';
import { createSign } from 'node:crypto';

const NGAY = Math.max(1, Number(process.argv[2]) || 2);
/** Mục tiêu % NGƯỜI THẮNG từng cấp máy (chủ dự án duyệt 29.11.2026). */
const MUC_TIEU = { easy: [85, 95], normal: [60, 70], hard: [40, 50], insane: [20, 30], divine: [5, 15] };
const TEN_CAP = { easy: 'Gà mờ', normal: 'Thường', hard: 'Khó', insane: 'Siêu khó', divine: 'Rồng thần' };
const CAP = Object.keys(MUC_TIEU);
const NGUONG_IT = { van: 10, nguoi: 3 };

const SA = JSON.parse(readFileSync(process.env.GA_SA_FILE ?? '', 'utf8'));
const P = process.env.GA_PROPERTY_ID;
if (!P) throw new Error('Thiếu GA_PROPERTY_ID — chạy qua `secrets run google-analytics --`');

async function token() {
  const now = Math.floor(Date.now() / 1000);
  const b = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const dau = `${b({ alg: 'RS256', typ: 'JWT' })}.${b({ iss: SA.client_email, aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600, scope: 'https://www.googleapis.com/auth/analytics.readonly' })}`;
  const ky = createSign('RSA-SHA256').update(dau).sign(SA.private_key, 'base64url');
  const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${dau}.${ky}` }) });
  const j = await r.json();
  if (!j.access_token) throw new Error('Google token: ' + JSON.stringify(j));
  return j.access_token;
}
const TK = await token();
const suKien = (ten) => ({ filter: { fieldName: 'eventName', stringFilter: { value: ten } } });
const BO_BOT = { notExpression: { filter: { fieldName: 'hostName', inListFilter: { values: ['flipmatch-test.cozypi.com', 'thebai2.hello314.com', 'localhost'] } } } }; // lượt bot/dev — xem HOST_BOT ở admin/src/ga.ts
async function bao(dims, metrics, loc) {
  const r = await fetch(`https://analyticsdata.googleapis.com/v1beta/properties/${P}:runReport`, {
    method: 'POST', headers: { authorization: `Bearer ${TK}`, 'content-type': 'application/json' },
    body: JSON.stringify({ dateRanges: [{ startDate: `${NGAY - 1}daysAgo`, endDate: 'today' }], dimensions: dims.map((name) => ({ name })), metrics: metrics.map((name) => ({ name })), dimensionFilter: loc ? { andGroup: { expressions: [loc, BO_BOT] } } : BO_BOT, limit: 10000 })
  });
  const j = await r.json();
  if (j.error) throw new Error(`GA: ${j.error.message}`);
  return (j.rows ?? []).map((x) => ({ d: x.dimensionValues.map((v) => v.value), m: x.metricValues.map((v) => Number(v.value) || 0) }));
}

const CD = { filter: { fieldName: 'customEvent:che_do', stringFilter: { value: 'chien_dich' } } };
const [ketThuc, boDo, cdKq, cdBo, cdNguoi, cdNguoiQua] = await Promise.all([
  bao(['customEvent:che_do', 'customEvent:ket_qua', 'customEvent:tuy_chon'], ['eventCount', 'totalUsers'], suKien('van_ket_thuc')),
  bao(['customEvent:che_do'], ['eventCount', 'totalUsers'], suKien('van_bo_do')),
  bao(['customEvent:man', 'customEvent:ket_qua', 'customEvent:sao'], ['eventCount', 'totalUsers', 'customEvent:giay'],
    { andGroup: { expressions: [suKien('van_ket_thuc'), { filter: { fieldName: 'customEvent:che_do', stringFilter: { value: 'chien_dich' } } }] } }),
  bao(['customEvent:man'], ['eventCount', 'totalUsers'],
    { andGroup: { expressions: [suKien('van_bo_do'), { filter: { fieldName: 'customEvent:che_do', stringFilter: { value: 'chien_dich' } } }] } }),
  // NGƯỜI (không trùng) từng chơi màn / đã qua màn — "% người qua" không bị người chơi lại nhiều lần kéo lệch
  bao(['customEvent:man'], ['totalUsers'], { andGroup: { expressions: [{ filter: { fieldName: 'eventName', inListFilter: { values: ['van_ket_thuc', 'van_bo_do'] } } }, CD] } }),
  bao(['customEvent:man'], ['totalUsers'], { andGroup: { expressions: [suKien('van_ket_thuc'), CD, { filter: { fieldName: 'customEvent:ket_qua', stringFilter: { value: 'thang' } } }] } })
]);

const pc = (a, b) => (b ? Math.round((a / b) * 100) : 0);
const pad = (s, n) => String(s).padEnd(n);
const lpad = (s, n) => String(s).padStart(n);
/** Số người: GA không cộng được totalUsers giữa các dòng (một người nhiều dòng) → lấy MAX làm cận dưới. */
const nhanXet = (tile, [lo, hi], van, nguoi) => (van < NGUONG_IT.van || nguoi < NGUONG_IT.nguoi ? 'ít dữ liệu'
  : tile > hi ? `DỄ quá (+${tile - hi})` : tile < lo ? `KHÓ quá (−${lo - tile})` : 'đạt');

console.log(`ĐỘ KHÓ — ${NGAY} ngày gần nhất (GA, giờ thuộc tính). Mục tiêu = % người thắng.\n`);

/* ---------- Máy: theo họ chế độ × cấp ---------- */
const HO = [
  ['dau_may_', 'Ghép cặp · đấu máy'], ['tim_the_may_', 'Tìm Thẻ · đấu máy'],
  ['online_may_', 'Online ghép cặp có máy'], ['tim_the_online_may_', 'Tìm Thẻ online có máy']
];
const gom = new Map();   // khoá `${dau}|${cap}` → { thang, thua, hoa, bo, nguoi }
const lay = (k) => gom.get(k) ?? (gom.set(k, { thang: 0, thua: 0, hoa: 0, bo: 0, nguoi: 0, toc: new Map() }), gom.get(k));
const tach = (cheDo) => {
  for (const [dau] of [...HO].sort((a, b) => b[0].length - a[0].length)) {
    if (cheDo.startsWith(dau) && CAP.includes(cheDo.slice(dau.length))) return [dau, cheDo.slice(dau.length)];
  }
  return null;
};
for (const { d: [cd, kq, tc], m: [n, u] } of ketThuc) {
  const t = tach(cd); if (!t) continue;
  const x = lay(t.join('|'));
  if (kq === 'thang' || kq === 'thua' || kq === 'hoa') x[kq] += n;
  x.nguoi = Math.max(x.nguoi, u);
  if (t[0].startsWith('tim_the') && tc && tc !== '(not set)') {
    const y = x.toc.get(tc) ?? { thang: 0, van: 0 }; y.van += n; if (kq === 'thang') y.thang += n; x.toc.set(tc, y);
  }
}
for (const { d: [cd], m: [n] } of boDo) { const t = tach(cd); if (t) lay(t.join('|')).bo += n; }

for (const [dau, ten] of HO) {
  const dong = CAP.map((c) => [c, gom.get(`${dau}|${c}`)]).filter(([, x]) => x);
  console.log(`■ ${ten}`);
  if (!dong.length) { console.log('  (chưa có ván)\n'); continue; }
  console.log(`  ${pad('Cấp', 11)}${lpad('Ván', 5)}${lpad('Người≥', 8)}${lpad('Thắng', 7)}${lpad('Thua', 6)}${lpad('Hoà', 5)}${lpad('Bỏ dở', 7)}${lpad('%thắng', 8)}  ${pad('Mục tiêu', 9)} Nhận xét`);
  for (const [c, x] of dong) {
    const van = x.thang + x.thua + x.hoa, tile = pc(x.thang, van), mt = MUC_TIEU[c];
    console.log(`  ${pad(TEN_CAP[c], 11)}${lpad(van, 5)}${lpad(x.nguoi, 8)}${lpad(x.thang, 7)}${lpad(x.thua, 6)}${lpad(x.hoa, 5)}${lpad(x.bo, 7)}${lpad(tile + '%', 8)}  ${pad(mt.join('–') + '%', 9)} ${nhanXet(tile, mt, van, x.nguoi)}`);
    if (x.toc.size) console.log('    theo tốc độ: ' + [...x.toc].map(([k, y]) => `${k} ${pc(y.thang, y.van)}% (${y.van} ván)`).join(' · '));
  }
  console.log('');
}

/* ---------- Chiến dịch: từng màn ---------- */
const man = new Map();
const layMan = (k) => man.get(k) ?? (man.set(k, { thang: 0, thua: 0, bo: 0, ba: 0, giay: 0, nguoi: 0 }), man.get(k));
for (const { d: [m, kq, sao], m: [n, u, g] } of cdKq) {
  if (!/^\d+$/.test(m)) continue;
  const x = layMan(m);
  if (kq === 'thang') { x.thang += n; x.giay += g; if (sao === '3') x.ba += n; } else if (kq === 'thua') x.thua += n;
  x.nguoi = Math.max(x.nguoi, u);
}
for (const { d: [m], m: [n] } of cdBo) if (/^\d+$/.test(m)) layMan(m).bo += n;
for (const { d: [m], m: [u] } of cdNguoi) if (/^\d+$/.test(m)) { const x = layMan(m); x.nguoi = u; x.nguoiQua = 0; }
for (const { d: [m], m: [u] } of cdNguoiQua) if (man.has(m)) man.get(m).nguoiQua = u;
/** Mục tiêu % qua theo vị trí màn: 10 màn đầu ≥ 90 (giữ người mới); sau đó 55–90 (cửa ải ~50–60 là chủ ý). */
const mtMan = (i) => (i <= 10 ? [90, 100] : [55, 90]);
console.log('■ Chiến dịch — %người qua = người đã qua / người đã chơi màn (MỤC TIÊU so với cột này); %lượt = thắng / mọi lượt');
console.log(`  ${pad('Màn', 5)}${lpad('Lượt', 6)}${lpad('Người', 7)}${lpad('%người qua', 11)}${lpad('%lượt', 7)}${lpad('%bỏ', 5)}${lpad('%3★', 5)}${lpad('Giây/qua', 9)}  ${pad('Mục tiêu', 9)} Nhận xét`);
for (const [m, x] of [...man].sort((a, b) => Number(a[0]) - Number(b[0]))) {
  const luot = x.thang + x.thua + x.bo, qua = pc(x.thang, luot), mt = mtMan(Number(m)), nq = pc(x.nguoiQua ?? 0, x.nguoi);
  console.log(`  ${pad(m, 5)}${lpad(luot, 6)}${lpad(x.nguoi, 7)}${lpad(nq + '%', 11)}${lpad(qua + '%', 7)}${lpad(pc(x.bo, luot), 5)}${lpad(pc(x.ba, x.thang), 5)}${lpad(x.thang ? Math.round(x.giay / x.thang) : '–', 9)}  ${pad(mt.join('–') + '%', 9)} ${nhanXet(nq, mt, luot, x.nguoi)}`);
}
console.log('\nNgười≥ = số người của dòng đông nhất (GA không cộng được người giữa các dòng) — là cận dưới.');
