/**
 * PHIÊN BẢN TRÊN CÁC STORE (11.12.2026, chủ dự án: "admin chúng ta thống kê được các phiên bản trên các nền tảng
 * hiện tại, bản nào đang nộp chưa duyệt") — chỉ ĐỌC API, in một JSON gọn ra stdout cho ô "Phiên bản trên store"
 * (admin/src/phienban.ts). Chạy trong phien-ban-store.yml (đầu ra mã hoá age), máy chủ dự án giải mã rồi
 * `wrangler secret put STORE_STATUS` — xem admin/README.md.
 *
 *   ASC_KEY_PATH=… ASC_KEY_ID=… ASC_ISSUER_ID=… PLAY_SA_JSON=… node admin/tools/phien-ban-store.mjs > phien-ban.json
 *
 * Nằm ở admin/tools chứ không ở tools/: đẩy main có tools/** là cloudflare.yml dựng lại game (ép cập nhật OTA).
 * Không phụ thuộc gói ngoài. Một khoá App Store Connect + một tài khoản dịch vụ Play của Cozy Pi đọc được cả hai app.
 *
 * Google Play KHÔNG báo trạng thái duyệt qua API: bản trên kênh production có thể vẫn đang chờ Google duyệt.
 * Microsoft Store chưa nối API: máy chủ dự án ghép ô đó từ một file tay (xem README).
 */
import { readFileSync } from 'node:fs';
import { createPrivateKey, createSign, sign } from 'node:crypto';

const APPS = [
  { id: 'latthe', ten: 'Lật Thẻ', ios: 'com.hello314.flipmatch', play: 'com.cozypi.flipmatch', ota: 'https://flipmatch.cozypi.com/ota/manifest.json' },
  { id: 'cozysafe', ten: 'Cozy Safe', ios: 'com.cozypi.cozysafe', mac: true, iosBeta: 'com.cozypi.cozysafe.beta', play: 'com.cozypi.cozysafe', playBeta: 'com.cozypi.cozysafe.beta' },
];
// Trạng thái App Store coi như đã qua (không phải "đang chờ").
const XONG = new Set(['READY_FOR_SALE', 'READY_FOR_DISTRIBUTION', 'REPLACED_WITH_NEW_VERSION', 'REMOVED_FROM_SALE', 'DEVELOPER_REMOVED_FROM_SALE']);

const { ASC_KEY_PATH, ASC_KEY_ID, ASC_ISSUER_ID, PLAY_SA_JSON } = process.env;
const loi = [];

// ---------- App Store Connect ----------
const ascKey = ASC_KEY_PATH ? createPrivateKey(readFileSync(ASC_KEY_PATH, 'utf8')) : null;
function ascToken() {
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const now = Math.floor(Date.now() / 1000);
  const h = b64({ alg: 'ES256', kid: ASC_KEY_ID, typ: 'JWT' });
  const b = b64({ iss: ASC_ISSUER_ID, iat: now, exp: now + 900, aud: 'appstoreconnect-v1' });
  return `${h}.${b}.${sign('sha256', Buffer.from(`${h}.${b}`), { key: ascKey, dsaEncoding: 'ieee-p1363' }).toString('base64url')}`;
}
async function asc(path, lan = 0) {
  const r = await fetch(`https://api.appstoreconnect.apple.com/v1${path}`, { headers: { Authorization: `Bearer ${ascToken()}` } });
  if (r.status >= 500 && lan < 3) { await new Promise((ok) => setTimeout(ok, 4000 * (lan + 1))); return asc(path, lan + 1); }
  if (!r.ok) throw new Error(`App Store ${r.status}`);
  return r.json();
}

async function appStore(bundle, platform) {
  // Lọc bundleId của Apple khớp cả tên dài hơn (com.cozypi.cozysafe ra luôn ….beta, thứ tự tuỳ lúc) → phải so đúng tên.
  // Lấy phần tử đầu là đọc nhầm app Beta: 17.12.2026 báo Discord "Cozy Safe iOS đã lên store bản null".
  const { data = [] } = await asc(`/apps?filter[bundleId]=${encodeURIComponent(bundle)}&fields[apps]=bundleId&limit=50`);
  const app = data.find((x) => x.attributes.bundleId === bundle);
  if (!app) return null;
  const { data: ver = [] } = await asc(`/apps/${app.id}/appStoreVersions?filter[platform]=${platform}&limit=8&fields[appStoreVersions]=versionString,appStoreState,appVersionState,createdDate`);
  ver.sort((p, q) => q.attributes.createdDate.localeCompare(p.attributes.createdDate));
  const st = (v) => v.attributes.appVersionState || v.attributes.appStoreState;
  const ban = ver.find((v) => ['READY_FOR_SALE', 'READY_FOR_DISTRIBUTION'].includes(st(v)) || v.attributes.appStoreState === 'READY_FOR_SALE');
  const moi = ver[0];
  const cho = moi && moi !== ban && !XONG.has(st(moi)) && !XONG.has(moi.attributes.appStoreState) ? moi : null;
  // TestFlight: bản dựng mới nhất của nền này (số phiên bản + số build).
  const b = await asc(`/builds?filter[app]=${app.id}&filter[preReleaseVersion.platform]=${platform}&sort=-uploadedDate&limit=1&fields[builds]=version,uploadedDate,processingState&include=preReleaseVersion&fields[preReleaseVersions]=version`);
  const bd = b.data?.[0], pv = b.included?.find((x) => x.type === 'preReleaseVersions');
  return {
    ban: ban?.attributes.versionString ?? null,
    cho: cho ? { v: cho.attributes.versionString, t: cho.attributes.appStoreState || st(cho) } : null,
    thu: bd ? `${pv?.attributes.version ?? '?'} (${bd.attributes.version})` : null,
    thuLuc: bd?.attributes.uploadedDate?.slice(0, 10) ?? null,
  };
}

// ---------- Google Play ----------
const sa = PLAY_SA_JSON ? JSON.parse(readFileSync(PLAY_SA_JSON, 'utf8')) : null;
let playTk = null;
async function playToken() {
  if (playTk) return playTk;
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const now = Math.floor(Date.now() / 1000);
  const h = b64({ alg: 'RS256', typ: 'JWT' });
  const b = b64({ iss: sa.client_email, scope: 'https://www.googleapis.com/auth/androidpublisher', aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 });
  const s = createSign('RSA-SHA256').update(`${h}.${b}`).sign(sa.private_key).toString('base64url');
  const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${h}.${b}.${s}` }) });
  const j = await r.json();
  if (!j.access_token) throw new Error('Google Play: không lấy được token');
  return (playTk = j.access_token);
}
async function playTracks(pkg) {
  const tk = await playToken();
  const base = `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${pkg}`;
  const goi = async (method, path) => {
    const r = await fetch(base + path, { method, headers: { Authorization: `Bearer ${tk}` } });
    if (!r.ok) throw new Error(`Google Play ${r.status}`);
    const t = await r.text(); return t ? JSON.parse(t) : {};
  };
  const edit = await goi('POST', '/edits');
  try {
    const { tracks = [] } = await goi('GET', `/edits/${edit.id}/tracks`);
    const ten = (r) => r ? `${r.name ?? '?'}` : null;
    const out = {};
    for (const t of tracks) {
      const rs = t.releases ?? [];
      const xong = rs.find((r) => r.status === 'completed');
      const dang = rs.find((r) => r.status === 'inProgress');
      out[t.track] = { xong: ten(xong), dang: dang ? `${ten(dang)} · ${Math.round((dang.userFraction ?? 0) * 100)}%` : null, nhap: ten(rs.find((r) => r.status === 'draft')) };
    }
    return out;
  } finally { await goi('DELETE', `/edits/${edit.id}`).catch(() => {}); }
}

// ---------- chạy ----------
const thu = async (nhan, f) => { try { return await f(); } catch (e) { loi.push(`${nhan}: ${e.message}`); return undefined; } };
const ra = { c: new Date().toISOString(), a: [] };
for (const a of APPS) {
  const n = [];
  if (ascKey) {
    const ios = await thu(`${a.ten} iOS`, () => appStore(a.ios, 'IOS'));
    if (ios !== undefined) n.push({ k: 'ios', ...(ios ?? { ban: null, cho: null, thu: null, g: 'không thấy app' }) });
    if (a.mac) {
      const mac = await thu(`${a.ten} Mac`, () => appStore(a.ios, 'MAC_OS'));
      if (mac !== undefined) n.push({ k: 'mac', ...(mac ?? { ban: null, cho: null, thu: null }) });
    }
    if (a.iosBeta) {
      // App beta riêng (release.yml beta=true): chỉ có TestFlight, không thấy app thì bỏ qua.
      const b = await thu(`${a.ten} iOS beta`, () => appStore(a.iosBeta, 'IOS'));
      if (b) n.push({ k: 'iosbeta', ban: null, cho: null, thu: b.thu, thuLuc: b.thuLuc });
    }
  }
  if (sa) {
    const tr = await thu(`${a.ten} Play`, () => playTracks(a.play));
    if (tr) {
      const p = tr.production ?? {};
      const thuK = ['beta', 'alpha', 'internal'].map((k) => tr[k]?.xong || tr[k]?.dang ? `${k}: ${tr[k].xong || tr[k].dang}` : null).filter(Boolean);
      n.push({ k: 'play', ban: p.xong ?? null, cho: p.dang ? { v: p.dang, t: 'ROLLOUT' } : p.nhap ? { v: p.nhap, t: 'DRAFT' } : null, thu: thuK.join(' · ') || null });
    }
    if (a.playBeta) {
      const tb = await thu(`${a.ten} Play beta`, () => playTracks(a.playBeta));
      if (tb) {
        const x = Object.entries(tb).map(([k, v]) => v.xong || v.dang ? `${k}: ${v.xong || v.dang}` : null).filter(Boolean);
        n.push({ k: 'playbeta', ban: null, cho: null, thu: x.join(' · ') || null });
      }
    }
  }
  if (a.ota) {
    const o = await thu(`${a.ten} web`, async () => {
      const r = await fetch(`${a.ota}?t=${Date.now()}`); if (!r.ok) throw new Error(`web ${r.status}`); return r.json();
    });
    if (o) n.push({ k: 'web', ban: String(o.id ?? '').split('-')[0] || null, cho: null, thu: null, luc: o.builtAt?.slice(0, 16) ?? null });
  }
  ra.a.push({ id: a.id, ten: a.ten, n });
}
if (loi.length) ra.loi = loi;
process.stdout.write(JSON.stringify(ra));
process.stderr.write(loi.length ? `lỗi: ${loi.join(' | ')}\n` : 'xong\n');
