#!/usr/bin/env node
/**
 * GOM ĐÁNH GIÁ (chỉ đọc) — App Store + Google Play, in ra log và Summary của run.
 *
 *   ASC_P8=<AuthKey_XXXX.p8> ASC_ISS=<Issuer ID> PLAY_SA=<service-account.json> \
 *     node tools/danh-gia.mjs [số tháng=6]
 *
 * Thiếu biến của bên nào thì bỏ qua bên đó. CI: .github/workflows/danh-gia.yml.
 *
 * Báo Discord: DA_THAY=<file json> giữ mã bài đã thấy + số lượt chấm lần trước (CI cất
 * bằng actions/cache). Có DISCORD_WEBHOOK_URL thì gửi tin khi có bài/lượt chấm MỚI, tag
 * DISCORD_USER_ID. File DA_THAY chưa có (lần đầu) = chỉ ghi nhớ, không báo — trừ
 * GUI_LUON=1 (chạy tay để thử) thì gửi bản tóm tắt dù không có gì mới.
 *
 * Nguồn và bẫy:
 * - Apple: API customerReviews CHỈ trả bài CÓ CHỮ; lượt chấm sao không lời không có ở
 *   đâu trong API → đếm qua iTunes lookup công khai, từng nước một (không có tổng toàn cầu).
 * - Google: API reviews.list chỉ trả bài viết/sửa trong 7 NGÀY qua. Lịch sử đầy đủ nằm ở
 *   báo cáo hàng loạt (bucket pubsite_prod_…/reviews/reviews_<gói>_<YYYYMM>.csv, UTF-16LE,
 *   có ô chứa dấu phẩy/xuống dòng) — tháng không ai đánh giá thì KHÔNG có file (404 là thường).
 *   Điểm trung bình: stats/ratings/ratings_<gói>_<YYYYMM>_overview.csv.
 * - Quyền service account trên Play Console: "Xem thông tin ứng dụng và tải báo cáo hàng loạt"
 *   (bucket) + "Trả lời bài đánh giá" (reviews.list). Thiếu cái nào thì in nhắc, không chết.
 */
import { readFileSync, appendFileSync, writeFileSync, existsSync } from 'node:fs';
import { basename } from 'node:path';
import { createPrivateKey, createSign, sign } from 'node:crypto';

const BUNDLE_ID = 'com.hello314.flipmatch';
const PKG = 'com.cozypi.flipmatch';
const TAI_KHOAN = '7460338735480907891';
const SO_THANG = Number(process.argv[2]) || 6;
const NUOC = ['vn', 'us', 'gb', 'ca', 'au', 'in', 'sg', 'my', 'ph', 'id', 'th', 'jp', 'kr', 'cn', 'tw', 'hk',
  'de', 'fr', 'es', 'it', 'nl', 'pl', 'se', 'ru', 'ua', 'tr', 'br', 'mx', 'ar', 'sa', 'ae', 'il', 'pk', 'za'];

const md = [];
const in_ = (s = '') => { console.log(s); md.push(s); };
const sao = (n) => '★'.repeat(n) + '☆'.repeat(5 - n);
const gon = (s, n = 400) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
const ngay = (d) => (d ? new Date(d).toISOString().slice(0, 10) : '?');
/** Mọi bài gom được: { id, dong } — dùng để so với lần trước. */
const tatCa = [];
const soLieu = { cham: 0, diemPlay: null };
const bai_ = (id, dong) => { tatCa.push({ id, dong }); in_(dong); };

/* ───────────── Apple ───────────── */
async function apple() {
  in_('## App Store');
  const appId = '6822105774';
  // Lượt chấm theo nước (công khai, gồm cả chấm sao không lời)
  const chams = [];
  await Promise.all(NUOC.map(async (c) => {
    const r = (await (await fetch(`https://itunes.apple.com/lookup?id=${appId}&country=${c}`)).json().catch(() => ({}))).results?.[0];
    if (r?.userRatingCount) chams.push({ c, n: r.userRatingCount, tb: r.averageUserRating });
  }));
  chams.sort((a, b) => b.n - a.n);
  const tong = chams.reduce((s, x) => s + x.n, 0);
  soLieu.cham = tong;
  in_(`Lượt chấm sao (${NUOC.length} nước đã soát): **${tong}**${chams.length ? ' — ' + chams.map((x) => `${x.c.toUpperCase()} ${x.n} (TB ${x.tb.toFixed(1)})`).join(', ') : ''}`);

  const { ASC_P8: p8, ASC_ISS: iss } = process.env;
  if (!p8 || !iss) { in_('_(không có khoá ASC — bỏ qua bài viết)_'); return; }
  const kid = basename(p8).match(/^AuthKey_([A-Z0-9]+)\.p8$/)?.[1];
  const khoa = createPrivateKey(readFileSync(p8));
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const now = Math.floor(Date.now() / 1000);
  const dt = `${b64({ alg: 'ES256', kid, typ: 'JWT' })}.${b64({ iss, iat: now, exp: now + 900, aud: 'appstoreconnect-v1' })}`;
  const jwt = `${dt}.${sign('sha256', Buffer.from(dt), { key: khoa, dsaEncoding: 'ieee-p1363' }).toString('base64url')}`;
  const get = async (u) => {
    const r = await fetch(u.startsWith('http') ? u : `https://api.appstoreconnect.apple.com${u}`, { headers: { Authorization: `Bearer ${jwt}` } });
    if (!r.ok) throw new Error(`ASC ${r.status} ${(await r.text()).slice(0, 200)}`);
    return r.json();
  };
  const app = (await get(`/v1/apps?filter[bundleId]=${BUNDLE_ID}`)).data?.[0];
  if (!app) { in_('✗ không thấy app trên ASC'); return; }
  const bai = []; const traLoi = new Set();
  let url = `/v1/apps/${app.id}/customerReviews?sort=-createdDate&limit=200&include=response`;
  while (url) {
    const j = await get(url);
    bai.push(...(j.data ?? []));
    for (const x of j.included ?? []) if (x.type === 'customerReviewResponses') traLoi.add(x.id);
    url = j.links?.next;
  }
  in_(`Bài viết có chữ: **${bai.length}**`);
  for (const b of bai) {
    const a = b.attributes;
    const daTra = b.relationships?.response?.data ? ' · đã trả lời' : '';
    bai_(`ios:${b.id}`, `- 🍎 ${sao(a.rating)} ${ngay(a.createdDate)} ${a.territory} — **${gon(a.title, 120)}** — ${gon(a.body)} _(${gon(a.reviewerNickname, 40)}${daTra})_`);
  }
}

/* ───────────── Google ───────────── */
function docCsv(txt) {
  // CSV đúng chuẩn: ô trong ngoặc kép có thể chứa phẩy, xuống dòng, "" thoát.
  const dong = []; let o = '', d = [], ngoac = false;
  for (let i = 0; i < txt.length; i++) {
    const ch = txt[i];
    if (ngoac) { if (ch === '"') { if (txt[i + 1] === '"') { o += '"'; i++; } else ngoac = false; } else o += ch; }
    else if (ch === '"') ngoac = true;
    else if (ch === ',') { d.push(o); o = ''; }
    else if (ch === '\n' || ch === '\r') { if (ch === '\r' && txt[i + 1] === '\n') i++; d.push(o); dong.push(d); d = []; o = ''; }
    else o += ch;
  }
  if (o || d.length) { d.push(o); dong.push(d); }
  const dau = dong.shift()?.map((x) => x.trim()) ?? [];
  return dong.filter((x) => x.some(Boolean)).map((x) => Object.fromEntries(dau.map((k, i) => [k, (x[i] ?? '').trim()])));
}

async function google() {
  in_('## Google Play');
  if (!process.env.PLAY_SA) { in_('_(không có service account — bỏ qua)_'); return; }
  const sa = JSON.parse(readFileSync(process.env.PLAY_SA, 'utf8'));
  const token = async (scope) => {
    const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
    const now = Math.floor(Date.now() / 1000);
    const dt = `${b64({ alg: 'RS256', typ: 'JWT' })}.${b64({ iss: sa.client_email, scope, aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 })}`;
    const ky = createSign('RSA-SHA256').update(dt).sign(sa.private_key).toString('base64url');
    const j = await (await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${dt}.${ky}` }) })).json();
    if (!j.access_token) throw new Error(`token Google: ${JSON.stringify(j)}`);
    return j.access_token;
  };

  // 1. Báo cáo hàng loạt: lịch sử đầy đủ + điểm trung bình
  const tkGcs = await token('https://www.googleapis.com/auth/devstorage.read_only');
  const BUCKET = `pubsite_prod_${TAI_KHOAN}`;
  const tai = async (ten) => {
    const r = await fetch(`https://storage.googleapis.com/storage/v1/b/${BUCKET}/o/${encodeURIComponent(ten)}?alt=media`, { headers: { Authorization: `Bearer ${tkGcs}` } });
    if (r.status === 404) return null;
    if (r.status === 403) throw Object.assign(new Error('403'), { quyen: true });
    if (!r.ok) throw new Error(`GCS ${ten} → ${r.status}`);
    const buf = Buffer.from(await r.arrayBuffer());
    return (buf[0] === 0xff && buf[1] === 0xfe ? buf.subarray(2).toString('utf16le') : buf.toString('utf8')).replace(/^﻿/, '');
  };
  const thang = [];
  for (let i = 0; i < SO_THANG; i++) { const d = new Date(); d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() - i); thang.push(`${d.getUTCFullYear()}${String(d.getUTCMonth() + 1).padStart(2, '0')}`); }
  const baiBucket = new Map();
  try {
    let diem = null;
    for (const t of thang) {
      const csv = await tai(`reviews/reviews_${PKG}_${t}.csv`);
      for (const h of csv ? docCsv(csv) : []) baiBucket.set(h['Review Link'] || `${h['Review Submit Millis Since Epoch']}`, h);
      if (!diem) {
        const rt = await tai(`stats/ratings/ratings_${PKG}_${t}_overview.csv`);
        const hang = rt ? docCsv(rt).filter((h) => h['Total Average Rating'] && h['Total Average Rating'] !== 'NA') : [];
        if (hang.length) diem = hang.at(-1);
      }
    }
    soLieu.diemPlay = diem ? Number(diem['Total Average Rating']) : null;
    in_(`Điểm trung bình cộng dồn: **${diem ? `${Number(diem['Total Average Rating']).toFixed(2)} (tới ${diem.Date})` : 'chưa có'}**`);
    in_(`Bài đánh giá ${SO_THANG} tháng qua (báo cáo hàng loạt, trễ ~1 ngày): **${baiBucket.size}**`);
    const ds = [...baiBucket.values()].sort((a, b) => Number(b['Review Submit Millis Since Epoch']) - Number(a['Review Submit Millis Since Epoch']));
    for (const h of ds) {
      const chu = [h['Review Title'], h['Review Text']].filter(Boolean).join(' — ');
      const daTra = h['Developer Reply Text'] ? ' · đã trả lời' : '';
      const ma = h['Review Link']?.match(/reviewId=([^&]+)/)?.[1] ?? h['Review Submit Millis Since Epoch'];
      bai_(`play:${ma}`, `- 🤖 ${sao(Number(h['Star Rating']) || 0)} ${ngay(Number(h['Review Submit Millis Since Epoch']))} ${h['Reviewer Language'] || ''} v${h['App Version Name'] || '?'} — ${gon(chu) || '_(chỉ chấm sao)_'} _(${h.Device || '?'}${daTra})_`);
    }
  } catch (e) {
    if (!e.quyen) throw e;
    in_(`✗ 403 ở bucket — service account ${sa.client_email} thiếu quyền "Xem thông tin ứng dụng và tải báo cáo hàng loạt xuống".`);
  }

  // 2. API: 7 ngày qua (mới hơn bucket), chỉ in bài bucket chưa có
  const tkApi = await token('https://www.googleapis.com/auth/androidpublisher');
  const r = await fetch(`https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${PKG}/reviews?maxResults=100`, { headers: { Authorization: `Bearer ${tkApi}` } });
  if (r.status === 403) { in_(`_(API reviews 403 — service account thiếu quyền "Trả lời bài đánh giá"; chỉ có số liệu từ bucket)_`); return; }
  if (!r.ok) { in_(`_(API reviews lỗi ${r.status})_`); return; }
  const moi = ((await r.json()).reviews ?? []).filter((x) => ![...baiBucket.keys()].some((k) => k.includes(x.reviewId)));
  in_(`Bài trong 7 ngày qua mà báo cáo chưa có: **${moi.length}**`);
  for (const x of moi) {
    const u = x.comments?.find((c) => c.userComment)?.userComment ?? {};
    const daTra = x.comments?.some((c) => c.developerComment) ? ' · đã trả lời' : '';
    bai_(`play:${x.reviewId}`, `- 🤖 ${sao(u.starRating ?? 0)} ${ngay(Number(u.lastModified?.seconds ?? 0) * 1000)} ${u.reviewerLanguage ?? ''} v${u.appVersionName ?? '?'} — ${gon(u.text) || '_(chỉ chấm sao)_'} _(${gon(x.authorName, 40) || 'ẩn danh'}${daTra})_`);
  }
}

in_(`# Đánh giá Lật Thẻ — ${new Date().toISOString().slice(0, 10)}`);
for (const [ten, f] of [['App Store', apple], ['Google Play', google]]) {
  try { await f(); } catch (e) { in_(`✗ ${ten}: ${e.message}`); process.exitCode = 1; }
  in_();
}
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, md.join('\n') + '\n');

/* ───────────── So với lần trước → Discord ───────────── */
const { DA_THAY, DISCORD_WEBHOOK_URL: hook, DISCORD_USER_ID: uid, GUI_LUON } = process.env;
if (DA_THAY && !process.exitCode) {
  const cu = existsSync(DA_THAY) ? JSON.parse(readFileSync(DA_THAY, 'utf8')) : null;
  const daThay = new Set(cu?.ids ?? []);
  const moi = cu ? tatCa.filter((x) => !daThay.has(x.id)) : [];
  const themCham = cu ? soLieu.cham - (cu.cham ?? 0) : 0;
  // Gộp, không thay: bài cũ rơi khỏi cửa sổ N tháng vẫn còn trong danh sách đã thấy.
  writeFileSync(DA_THAY, JSON.stringify({ ids: [...new Set([...daThay, ...tatCa.map((x) => x.id)])], cham: Math.max(soLieu.cham, cu?.cham ?? 0) }));
  console.log(cu ? `So với lần trước: ${moi.length} bài mới, lượt chấm App Store ${themCham >= 0 ? '+' : ''}${themCham}` : 'Lần đầu: chỉ ghi nhớ, không báo.');
  const coMoi = moi.length > 0 || themCham > 0;
  if (hook && (coMoi || GUI_LUON === '1')) {
    const dau = coMoi ? `${uid ? `<@${uid}> ` : ''}**Lật Thẻ có đánh giá mới**` : '**Lật Thẻ — đánh giá (chạy thử, không có gì mới)**';
    const dong = [dau];
    if (themCham > 0) dong.push(`App Store: +${themCham} lượt chấm sao (tổng ${soLieu.cham})`);
    for (const x of (coMoi ? moi : tatCa).slice(0, 10)) dong.push(x.dong.replace(/\*\*/g, '').replace(/_\(/g, '(').replace(/\)_/g, ')'));
    if ((coMoi ? moi : tatCa).length > 10) dong.push(`… và ${(coMoi ? moi : tatCa).length - 10} bài nữa`);
    dong.push(`Điểm Play: ${soLieu.diemPlay?.toFixed(2) ?? 'chưa có'} · App Store: ${soLieu.cham} lượt chấm`);
    let noiDung = dong.join('\n');
    if (noiDung.length > 1900) noiDung = noiDung.slice(0, 1890) + '…';
    const r = await fetch(hook, { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content: noiDung, allowed_mentions: { users: uid ? [uid] : [] } }) });
    console.log(r.ok ? '✓ đã gửi Discord' : `✗ Discord ${r.status}`);
    if (!r.ok) process.exitCode = 1;
  }
}
