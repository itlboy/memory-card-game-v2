#!/usr/bin/env node
/**
 * ĐÓNG GÓI BẢN FACEBOOK INSTANT GAMES — chạy SAU `vite build` với `VITE_NEN=facebook`
 * (lệnh gộp: `pnpm --filter @mm/web build:fb`). Đọc `apps/web/dist-fb`, ghi `apps/web/lat-the-fb.zip`.
 *
 * Meta yêu cầu (tài liệu bundle-configuration + upload-bundle):
 *  · zip có `index.html` và `fbapp-config.json` NGAY Ở GỐC (không bọc trong thư mục);
 *  · gói đầu nên dưới 5 MB — nên BỎ khỏi zip mọi thứ game không cần lúc chạy trong Facebook:
 *    `emoji/` (43 MB, tải từ tên miền web — lib/nen-fb.ts `tn()`), trang công khai, ảnh og, file SEO.
 *
 * KHÔNG đụng `dist` (bản web đang deploy) hay `dist-ota`.
 */
import { readdirSync, readFileSync, statSync, writeFileSync, existsSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

// fflate cài ở apps/web (devDependency) — nạp từ đó, không từ gốc repo
const { zipSync } = createRequire(new URL('../apps/web/package.json', import.meta.url))('fflate');

/**
 * `node tools/dong-goi-fb.mjs cong` = gói BẢN CỔNG GAME WEB (28.11.2026, `pnpm build:cong`, docs/ban-cong.md): đọc `dist-cong`,
 * ghi `lat-the-cong-<VITE_CONG>.zip`, KHÔNG có fbapp-config/SDK. Cùng danh sách bỏ (emoji tải từ tên miền web).
 */
const CONG = process.argv[2] === 'cong';
const TEN_CONG = (process.env.VITE_CONG ?? '').replace(/[^a-z0-9-]/g, '') || 'khac';
const GOC = fileURLToPath(new URL(CONG ? '../apps/web/dist-cong' : '../apps/web/dist-fb', import.meta.url));
const ZIP = fileURLToPath(new URL(CONG ? `../apps/web/lat-the-cong-${TEN_CONG}.zip` : '../apps/web/lat-the-fb.zip', import.meta.url));

/** Cấu hình Meta đọc ở gốc zip. Giá trị PHẢI viết hoa ("portrait" bị từ chối). */
const CAU_HINH = {
  instant_games: {
    platform_version: 'RICH_GAMEPLAY',
    navigation_menu_version: 'NAV_FLOATING',
    orientation: 'PORTRAIT'
  }
};

/** Bỏ khỏi zip: thư mục (so theo phần đầu đường dẫn) và file ở gốc. */
const BO_THU_MUC = ['emoji', 'site', 'ota', '.well-known'];
const BO_FILE = /^(about|changes|privacy|support)\.html$|^og[-.].*|^sitemap\.xml$|^robots\.txt$|^llms\.txt$|^credits\.txt$|^_headers$|^[0-9a-f]{32}\.txt$|\.map$/;

if (!existsSync(join(GOC, 'index.html'))) {
  console.error(`Không thấy ${join(GOC, 'index.html')} — chạy vite build với VITE_NEN=facebook trước.`);
  process.exit(1);
}

/**
 * KHUNG THU NHỎ cho bản cổng (28.11.2026, chủ dự án chọn "thu nhỏ cả game theo chiều cao khung"): cổng game nhúng ở khung
 * NGANG THẤP (CrazyGames 800×450, 821×462…) mà game thiết kế cho màn dọc cao ≥ CAO_THIET_KE. Thay vì sửa CSS từng màn
 * (vh, lớp phủ fixed, Teleport ra body — thu bằng transform trên #app là vỡ), `index.html` của gói là một TRANG VỎ mang
 * game trong iframe con (`game.html`): iframe con luôn cao ≥ CAO_THIET_KE px CSS rồi được `transform: scale` cho vừa
 * khung thật. Trong iframe con mọi thứ (vh, fixed, media query) thấy đúng một màn cao như điện thoại → không sửa gì ở
 * game. Khung đủ cao (toàn màn hình, điện thoại dọc) thì tỉ lệ = 1, y như bản web. Chạy lại nhiều lần không sao.
 */
/*
 * 560 (04.12.2026, soát nộp lại CrazyGames — lần đầu bị từ chối vì chữ ~8px): 640 thu khung 800×450 còn 70% (chữ CSS 12px
 * hiện 8,4px). 560 → 80% (khung 907×510: 91%). Đủ vì bản cổng nay chạy GIAO DIỆN NGANG từ bề rộng 960 (lib/giao-dien-may.ts
 * `laCong`) — không còn là cột điện thoại cần cao 640. Đổi số này phải chụp lại 800×450 + 907×510 (tools/smoke-cong.mjs).
 */
const CAO_THIET_KE = 560;
/*
 * CẦU CRAZYGAMES SDK v3 trong trang vỏ (09.12.2026, chủ dự án: "B làm cho tử tế"; KHÔNG quảng cáo — chủ dự án chọn).
 * Nửa phía game: apps/web/src/lib/crazy.ts (giao thức ghi ở đó). Vỏ:
 *  - nạp SDK, `init()`; chỉ chạy khi environment là crazygames/local (domain khác SDK tự tắt → nạp game như thường)
 *  - LƯU TIẾN ĐỘ bằng Data module: game ghi localStorage (cùng tên miền với vỏ) → vỏ nhận sự kiện `storage`, gom mọi khoá
 *    `mm.*` thành một bản `lat-the` {luc, k} gửi lên SDK (chậm 3 s); lúc mở, bản trên SDK MỚI HƠN bản máy (`mm.cg.luc`)
 *    thì chép về localStorage TRƯỚC khi nạp game. Chờ init tối đa 2,5 s rồi nạp game dù SDK chưa xong.
 *  - gameplayStart/Stop, loadingStart/Stop, updateRoom/leftRoom, inviteLink, settings (muteAudio, disableChat),
 *    joinRoom listener, invite param / isInstantMultiplayer lúc mở, tên tài khoản CrazyGames.
 */
const CAU_CRAZY = `  var sdk = null, gameSan = false, lanDau = true, gp = null, phong, henLuu, KHOA = 'lat-the', LUC = 'mm.cg.luc';
  function guiGame(m) { try { m.cg = 1; k.contentWindow.postMessage(m, location.origin); } catch (e) {} }
  function khoiPhuc() {
    var raw = sdk.data.getItem(KHOA); if (!raw) return;
    var d = JSON.parse(raw), lucMay = +(localStorage.getItem(LUC) || 0);
    if (!d || !d.k || !(d.luc > lucMay)) return;
    for (var i = localStorage.length - 1; i >= 0; i--) { var x = localStorage.key(i); if (x && x.indexOf('mm.') === 0) localStorage.removeItem(x); }
    for (var key in d.k) if (key.indexOf('mm.') === 0) localStorage.setItem(key, d.k[key]);
    localStorage.setItem(LUC, String(d.luc));
  }
  function luu() {
    if (!sdk) return;
    try {
      var o = {}; for (var i = 0; i < localStorage.length; i++) { var x = localStorage.key(i); if (x && x.indexOf('mm.') === 0 && x !== LUC) o[x] = localStorage.getItem(x); }
      var luc = Date.now(); localStorage.setItem(LUC, String(luc));
      sdk.data.setItem(KHOA, JSON.stringify({ luc: luc, k: o }));
    } catch (e) {}
  }
  window.addEventListener('storage', function (e) {
    if (!sdk || !e.key || e.key.indexOf('mm.') !== 0 || e.key === LUC) return;
    clearTimeout(henLuu); henLuu = setTimeout(luu, 3000);
  });
  window.addEventListener('pagehide', function () { if (henLuu) { clearTimeout(henLuu); luu(); } });
  function apGp() { if (!sdk || gp === null) return; try { if (gp) sdk.game.gameplayStart(); else sdk.game.gameplayStop(); } catch (e) {} }
  function apPhong() {
    if (!sdk || phong === undefined) return;
    try {
      if (phong && phong.ma) sdk.game.updateRoom({ roomId: String(phong.ma), isJoinable: !!phong.moDuoc, inviteParams: { room: String(phong.ma) } });
      else sdk.game.leftRoom();
    } catch (e) {}
  }
  function guiTrangThai() {
    if (!sdk || !gameSan) return;
    var st = sdk.game.settings || {}, moi = null, inst = false;
    if (lanDau) { try { moi = sdk.game.getInviteParam('room'); } catch (e) {} try { inst = !!sdk.game.isInstantMultiplayer; } catch (e) {} }
    lanDau = false;
    var u = null; try { u = sdk.user && sdk.user.getUser ? sdk.user.getUser() : null; } catch (e) {}
    Promise.resolve(u).catch(function () { return null; }).then(function (nd) {
      guiGame({ t: 'trang-thai', muteAudio: !!st.muteAudio, disableChat: !!st.disableChat, ten: (nd && nd.username) || '', instant: inst, moi: moi || null });
    });
    try { sdk.game.loadingStop(); } catch (e) {}
    apGp(); apPhong();
  }
  window.addEventListener('message', function (e) {
    if (e.origin !== location.origin || e.source !== k.contentWindow) return;
    var d = e.data; if (!d || d.cg !== 1) return;
    if (d.t === 'tai-xong') { gameSan = true; guiTrangThai(); return; }
    if (d.t === 'gameplay') { gp = !!d.on; apGp(); return; }
    if (d.t === 'phong') { phong = d.ma ? { ma: d.ma, moDuoc: d.moDuoc } : null; apPhong(); return; }
    if (d.t === 'link-moi') {
      var url = ''; try { if (sdk) url = sdk.game.inviteLink({ room: String(d.ma) }); } catch (x) {}
      Promise.resolve(url).catch(function () { return ''; }).then(function (v) { guiGame({ t: 'link', id: d.id, url: String(v || '') }); });
    }
  });
  var hen = setTimeout(nap, 2500);
  var s = document.createElement('script');
  s.src = 'https://sdk.crazygames.com/crazygames-sdk-v3.js';
  s.onerror = nap;
  s.onload = function () {
    var S = window.CrazyGames && window.CrazyGames.SDK; if (!S) { nap(); return; }
    S.init().then(function () {
      if (S.environment !== 'crazygames' && S.environment !== 'local') { nap(); return; }
      sdk = S;
      if (!k.getAttribute('src')) { try { khoiPhuc(); } catch (e) {} }   // game đã chạy (SDK chậm quá 2,5 s) thì KHÔNG chép đè dưới chân nó
      clearTimeout(hen);
      try { S.game.loadingStart(); } catch (e) {}
      nap();
      try { S.game.addSettingsChangeListener(function (st) { guiGame({ t: 'cai-dat', muteAudio: !!(st && st.muteAudio), disableChat: !!(st && st.disableChat) }); }); } catch (e) {}
      try { S.game.addJoinRoomListener(function (p) { var ma = p && p.room; if (ma) guiGame({ t: 'vao-phong', ma: String(ma) }); }); } catch (e) {}
      try { if (S.user && S.user.addAuthListener) S.user.addAuthListener(function (nd) { if (gameSan) guiGame({ t: 'trang-thai', ten: (nd && nd.username) || '' }); }); } catch (e) {}
      guiTrangThai();
    }).catch(nap);
  };
  document.head.appendChild(s);`;

function dungKhungCong() {
  const goc = join(GOC, 'index.html'), game = join(GOC, 'game.html');
  const dangLaVo = readFileSync(goc, 'utf8').includes('id="khung-cong"');
  if (!dangLaVo) writeFileSync(game, readFileSync(goc));          // lần build mới: index.html của vite → game.html
  writeFileSync(goc, `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex">
<title>Flip Match</title>
<style>html,body{margin:0;height:100%;overflow:hidden;background:#0c0e1c}#khung-cong{position:absolute;left:0;top:0;border:0;transform-origin:0 0}</style>
</head>
<body>
<iframe id="khung-cong" title="Flip Match" allow="autoplay; clipboard-write; fullscreen"></iframe>
<script src="./khung-cong.js"></script>
</body>
</html>
`);
  writeFileSync(join(GOC, 'khung-cong.js'), `(function () {
  var CAO = ${CAO_THIET_KE}, k = document.getElementById('khung-cong');
  function xep() {
    var w = window.innerWidth, h = window.innerHeight, tl = Math.min(1, h / CAO);
    k.style.width = Math.ceil(w / tl) + 'px'; k.style.height = Math.ceil(h / tl) + 'px';
    k.style.transform = tl < 1 ? 'scale(' + tl + ')' : '';
  }
  xep(); window.addEventListener('resize', xep);
  function nap() { if (!k.getAttribute('src')) k.src = './game.html' + location.search + location.hash; }
  window.addEventListener('focus', function () { try { k.contentWindow.focus(); } catch (e) {} });
${TEN_CONG === 'crazygames' ? CAU_CRAZY : '  nap();'}
})();
`);
}
if (CONG) dungKhungCong();

function* duyet(thuMuc) {
  for (const ten of readdirSync(thuMuc)) {
    const duong = join(thuMuc, ten);
    if (statSync(duong).isDirectory()) yield* duyet(duong); else yield duong;
  }
}

const files = {};
let tong = 0;
for (const duong of duyet(GOC)) {
  const ten = relative(GOC, duong).split(sep).join('/');
  const dau = ten.split('/')[0];
  if (BO_THU_MUC.includes(dau)) continue;
  // Trang chơi dựng sẵn theo ngôn ngữ (`vi/index.html`…) chỉ có ở build web; phòng khi lọt vào
  if (/^[a-z]{2}(-[A-Z]{2})?\//.test(ten)) continue;
  if (!ten.includes('/') && BO_FILE.test(ten)) continue;
  const du = readFileSync(duong);
  files[ten] = du;
  tong += du.length;
}
if (!CONG) files['fbapp-config.json'] = Buffer.from(JSON.stringify(CAU_HINH, null, 2));

// Kiểm ngay tại đây thứ Meta sẽ từ chối, thay vì đợi tải lên mới biết
const html = files[CONG ? 'game.html' : 'index.html'].toString('utf8');
const loi = [];
if (!CONG && !html.includes('connect.facebook.net/en_US/fbinstant.')) loi.push('index.html thiếu thẻ SDK fbinstant');
if (CONG && /fbinstant|apple-itunes-app|apps\.apple\.com|play\.google\.com/.test(html)) loi.push('index.html bản cổng còn SDK Facebook / thẻ cài app');
if (/(src|href)="\/(?!\/)/.test(html)) loi.push('index.html còn đường dẫn tuyệt đối (src="/…" hoặc href="/…")');
if (!CONG && html.indexOf('fbinstant.') > html.indexOf('type="module"')) loi.push('SDK phải nằm TRƯỚC script game');
if (loi.length) { console.error('Gói KHÔNG hợp lệ:\n - ' + loi.join('\n - ')); process.exit(1); }

const zip = zipSync(files, { level: 9 });
writeFileSync(ZIP, zip);
const mb = (n) => (n / 1048576).toFixed(2) + ' MB';
console.log(`Gói ${CONG ? 'cổng ' + TEN_CONG : 'Facebook'}: ${Object.keys(files).length} file, ${mb(tong)} chưa nén → ${mb(zip.length)} (${ZIP})`);
if (!CONG && zip.length > 5 * 1048576) console.warn('CẢNH BÁO: zip trên 5 MB — Meta khuyến nghị gói đầu dưới 5 MB.');
if (CONG && Object.keys(files).length > 1500) { console.error('Quá 1500 file — CrazyGames từ chối.'); process.exit(1); }
if (CONG && tong > 20 * 1048576) console.warn('CẢNH BÁO: trên 20 MB — CrazyGames không đưa lên trang chủ di động (trần cứng 50 MB).');
