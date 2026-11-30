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
async function bao(dims, metrics, loc) {
  const r = await fetch(`https://analyticsdata.googleapis.com/v1beta/properties/${P}:runReport`, {
    method: 'POST', headers: { authorization: `Bearer ${TK}`, 'content-type': 'application/json' },
    body: JSON.stringify({ dateRanges: [{ startDate: `${NGAY - 1}daysAgo`, endDate: 'today' }], dimensions: dims.map((name) => ({ name })), metrics: metrics.map((name) => ({ name })), dimensionFilter: loc, limit: 10000 })
  });
  const j = await r.json();
  if (j.error) throw new Error(`GA: ${j.error.message}`);
  return (j.rows ?? []).map((x) => ({ d: x.dimensionValues.map((v) => v.value), m: x.metricValues.map((v) => Number(v.value) || 0) }));
}
const r = await bao(['languageCode', 'country'], ['activeUsers'], undefined);
const CO = new Set(['en','es','pt','fr','de','it','nl','sv','pl','cs','ro','hu','el','tr','uk','ru','ar','he','ur','hi','ms','id','th','ja','ko','zh','vi','iw','in','nb','no']);
const theoNN = {}; let tong = 0;
for (const x of r) { const nn = (x.d[0] || '').toLowerCase().split('-')[0]; const n = x.m[0]; tong += n; (theoNN[nn] ??= { n: 0, nuoc: {} }).n += n; theoNN[nn].nuoc[x.d[1]] = (theoNN[nn].nuoc[x.d[1]] ?? 0) + n; }
const thieu = Object.entries(theoNN).filter(([k]) => !CO.has(k) || k === 'nb' || k === 'no').sort((a, b) => b[1].n - a[1].n);
console.log('Tổng người (30 ngày, cộng theo nước):', tong);
console.log('Ngôn ngữ máy KHÔNG có trong app:');
for (const [k, v] of thieu) console.log(`  ${k || '(trống)'}: ${v.n} — ${Object.entries(v.nuoc).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([c, n]) => `${c} ${n}`).join(', ')}`);
console.log('Top ngôn ngữ có:', Object.entries(theoNN).filter(([k]) => CO.has(k)).sort((a, b) => b[1].n - a[1].n).slice(0, 12).map(([k, v]) => `${k} ${v.n}`).join(' · '));
