import { createApp } from 'vue';
import App from './App.vue';
import { sfx } from './lib/audio';
import { nhac } from './lib/nhac';
import { laApp } from './lib/native';
import { laFacebook, laNhung } from './lib/nen-fb';
import { fbBatDau, fbKhoiDong, fbTienDo } from './lib/facebook';
import { ganNutBackAndroid, ganVuotLuiIos } from './lib/nut-back';
import { ganLinkMoi } from './lib/link-moi';
/*
 * TÁCH CODE (29.11.2026, chủ dự án: "file cập nhật có vẻ lớn quá… làm cẩn thận"): các màn ít mở (Online, Tìm Thẻ, Mưa Thẻ, Chỉ số,
 * Premium, Debug, các hộp thoại…) là file riêng, nạp lúc mở (App.vue `defineAsyncComponent`). Nạp HỎNG (bản web cũ còn trong tab
 * trong khi server/SW đã sang bản mới → tên file cũ không còn; rớt mạng giữa chừng) → TẢI LẠI TRANG MỘT LẦN để lấy bản khớp.
 * Chặn lặp: lần tải lại trong 30 giây không tải lại nữa (lỗi thật thì để Vue báo, không quay vòng).
 */
window.addEventListener('vite:preloadError', (e) => {
  try {
    const luc = Number(sessionStorage.getItem('mm.taiLaiTach') || 0);
    if (Date.now() - luc < 30_000) return;
    sessionStorage.setItem('mm.taiLaiTach', String(Date.now()));
  } catch { return; }
  e.preventDefault();
  location.reload();
});
import './styles/fonts';   // font đóng gói sẵn — xem styles/fonts.ts
import './styles/global.css';
import './styles/card-backs.css';
import './styles/la-thach.css';
import './styles/theme-grid.css';
import './styles/ketcuc-fx.css';
import './styles/skins/keo.css';
import './styles/skins/keo-thach.css';
import './styles/skins/keo-canh.css';
import './styles/skins/keo-lung.css';
import './styles/may-tinh.css';
import './lib/giao-dien-may';
import './styles/skins/keo-canh-qg.css';   // hình nền theo quốc gia (debug) — SINH bởi tools/canh-quoc-gia.mjs
import './styles/skins/keo-la.css';
import { ganSkin } from './lib/skin';
import { ganCanh } from './lib/canh';
import { ganLung } from './lib/lung-la';
import { napTuDien, ngonNgu } from './lib/i18n';
import { ganBatLoi, guiLoi, suKien } from './lib/phan-tich';
import { ketQuaVeTrang } from './lib/appUrl';
import { datBaoLichSu } from './lib/lich-su';
import { ganNhatKyMay } from './lib/nhat-ky-may';
import { xoaKyLucCu } from './lib/tim-the';

// Lỗi JS → GA (lib/phan-tich.ts `guiLoi`) — gắn SỚM NHẤT để bắt cả lỗi lúc nạp
ganBatLoi();
// Vòng lặp ghi lịch sử chạm hạn mức (lib/lich-su.ts, 02.12.2026 — Safari 100 lần/10 giây làm app tự lùi gói): báo MỘT lần kèm ngăn xếp
datBaoLichSu((chiTiet) => suKien('ls_qua_nhieu', { chi_tiet: chiTiet }));
// Mốc nền / treo / mất mạng cho nhật ký sự cố online (lib/nhat-ky-may.ts) — gắn sớm để có cả mốc trước khi vào phòng
ganNhatKyMay();
// Kỷ lục Tìm Thẻ theo giờ xem cũ (trước 28.11.2026) — chủ dự án: "Xoá đi"
xoaKyLucCu();
// Vừa áp gói OTA: có về đúng trang đang đứng không (lib/appUrl `khoiPhucTrang`)
if (ketQuaVeTrang) {
  suKien('ota_ve_trang', ketQuaVeTrang);
  // Chẩn đoán đọc được ngay trên GA thời gian thực (tham số chưa đăng ký custom dimension thì không đọc được): ota_ve_<kết quả>_<trang>_<lần>
  suKien(`ota_ve_${ketQuaVeTrang.ket_qua}_${ketQuaVeTrang.trang.split(/[,+]/)[0] || 'trong'}_${ketQuaVeTrang.lan}`.slice(0, 40));
}

// iOS Safari bỏ qua user-scalable=no — chặn pinch-zoom bằng gesture event
for (const ev of ['gesturestart', 'gesturechange', 'gestureend']) {
  document.addEventListener(ev, (e) => e.preventDefault(), { passive: false });
}

// Cache app shell để rời app rồi quay lại là hiện ngay (mobile hay giải phóng
// tab); bản mới tự thay khi có deploy. Thiếu SW cũng không sao — app vẫn chạy.
// Trong app iOS gói bằng Capacitor web nằm sẵn trong máy, SW chỉ thêm một lớp cache lệch bản.
// Bản Facebook: không service worker (khung của Meta, origin không phải của mình)
// 03.12.2026: SW KHÔNG tự tải lại trang (vite.config `registerType: 'prompt'` + skipWaiting) — lib/ota `kiemWeb` canh trang chủ
// rồi mới kéo SW mới về + phủ "Đang cập nhật" + tải lại, y như bản app.
// 08.12.2026 BỎ SW ở web (vite.config `selfDestroying`): mở trang là tải bản mới như trang thường, KHÔNG màn "Đang cập nhật",
// KHÔNG tự tải lại khi đang mở (chủ dự án: "lần đầu tự động tải resource mới thôi"). Lưới an toàn: trang mới tự gỡ mọi SW còn
// sót + xoá kho precache/emoji của SW cũ (sw.js tự huỷ chỉ gỡ đăng ký, không xoá kho). `registerSW` / `kiemWeb` không gọi nữa.
if (!laApp && !laNhung && 'serviceWorker' in navigator) {
  void navigator.serviceWorker.getRegistrations().then((ds) => Promise.all(ds.map((r) => r.unregister()))).catch(() => {});
  if ('caches' in window) void caches.keys().then((ks) => Promise.all(ks.filter((k) => /workbox|precache|emoji/.test(k)).map((k) => caches.delete(k)))).catch(() => {});
}

// Mở sẵn cho console: `sfx.volume = 2.5` để thử âm lượng (giá trị được nhớ lại).
// Không có dòng này thì `sfx` chỉ là biến trong module, console không thấy.
(window as unknown as { sfx: typeof sfx }).sfx = sfx;
// Tương tự cho nhạc nền: `nhac.dung()` / `nhac.chay('van')` để nghe thử hai tâm trạng
(window as unknown as { nhac: typeof nhac }).nhac = nhac;

// Skin gắn TRƯỚC khi mount: không loé giao diện mặc định một khung hình
ganSkin();
ganCanh();
ganLung();   // mặt lưng lá theo hình nền — trước khi mount để lá đầu tiên đã đúng hình
// Chờ từ điển của ngôn ngữ đầu (chunk riêng, lib/i18n.ts) — mount trước là loé tiếng Việt một nhịp
// Bản Facebook: SDK phải `initializeAsync` XONG trước mọi lời gọi khác; màn chờ của Meta chỉ tắt
// khi gọi `startGameAsync` (lib/facebook.ts). Web/app: `fbKhoiDong()` trả về ngay, không đổi gì.
void fbKhoiDong().then(() => napTuDien(ngonNgu.value)).finally(() => {
  fbTienDo(80);
  const app = createApp(App);
  // Lỗi trong component Vue không tới window.onerror — báo riêng, vẫn in ra console như mặc định
  app.config.errorHandler = (err, _vm, info) => { guiLoi('vue', err, info); console.error(err); };
  app.mount('#app');
  napSanFont();
  // Hai rAF = sau khi trình duyệt THẬT SỰ vẽ khung đầu, mới bỏ màn chờ của Facebook
  if (laFacebook) requestAnimationFrame(() => requestAnimationFrame(() => void fbBatDau()));
});

// MÀN CHỜ (app): giữ tới khi game vẽ xong khung đầu rồi mờ dần — cả iOS lẫn Android.
// Không có bước này thì iOS bỏ màn chờ ngay lúc WebView mở, trước khi game kịp vẽ,
// nên người chơi gần như không thấy nó (Android thì thấy) — chủ dự án báo 14.10.2026.
// Hai rAF = sau khi trình duyệt THẬT SỰ vẽ. capacitor.config có chốt 3 giây phòng JS lỗi.
ganNutBackAndroid();
ganVuotLuiIos();
// Link mời https://…/?room=CODE mở thẳng app → vào phòng (lib/link-moi.ts)
ganLinkMoi();
// Chuông "báo tôi khi có phòng mới" (lib/thong-bao.ts) — chỉ app có plugin + server bật
if (laApp) void import('./lib/thong-bao').then((m) => m.khoiDongThongBao());
// Cập nhật nóng: báo gói chạy được NGAY (không thì plugin quay về gói trước), rồi kiểm bản mới
void import('./lib/ota').then((m) => { void m.baoSanSang(); return m.kiemOta(); });
// Gói cài bằng zip OTA thiếu ảnh emoji 512 (zip phải < 25MiB) → dùng 256 (lib/emoji.ts)
if (laApp) void import('./lib/emoji').then((m) => m.kiemCo512());

if (laApp) {
  requestAnimationFrame(() => requestAnimationFrame(() => {
    void import('@capacitor/splash-screen')
      .then(({ SplashScreen }) => SplashScreen.hide({ fadeOutDuration: 300 }))
      .catch(() => { /* không có plugin (web) — bỏ qua */ });
  }));
}

/*
 * NẠP SẴN FONT lúc rảnh (30.11.2026, chủ dự án: "bấm vào menu lần đầu chiều rộng có thay đổi chút"). Trình duyệt chỉ tải một
 * độ đậm khi có chữ đầu tiên dùng nó: menu ☰ dùng Be Vietnam Pro 600 + Nunito 700 mà trang chủ chưa dùng → lần mở đầu chữ
 * vẽ bằng font dự phòng rồi đổi sang font thật, menu (rộng theo chữ) nhích bề ngang. Đo 30.11: lần mở đầu tải 8 file font,
 * lần sau 0. Nạp trước mọi độ đậm đang khai trong styles/fonts.ts cho bảng chữ Latin/Việt/Cyrillic — file nằm sẵn trong
 * gói app nên không tốn mạng; mẫu chữ chỉ chạm các unicode-range cần, KHÔNG kéo Devanagari/CJK.
 */
function napSanFont(): void {
  if (typeof document === 'undefined' || !document.fonts?.load) return;
  const chay = (): void => {
    const MAU = 'AaĐđẞßŁłИи';
    const DS = [
      ...[400, 500, 600, 700, 800].map((w) => `${w} 16px "Be Vietnam Pro"`),
      ...[700, 800, 900].map((w) => `${w} 16px Grandstander`),
      '400 16px Nunito', '700 16px Nunito'
    ];
    for (const f of DS) void document.fonts.load(f, MAU).catch(() => { /* font không khai: bỏ qua */ });
  };
  const ric = (globalThis as { requestIdleCallback?: (f: () => void, o?: { timeout: number }) => void }).requestIdleCallback;
  if (ric) ric(chay, { timeout: 2500 }); else setTimeout(chay, 1200);
}
