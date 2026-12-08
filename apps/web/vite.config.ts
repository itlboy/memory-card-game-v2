import { fileURLToPath, URL } from 'node:url';
import vue from '@vitejs/plugin-vue';
import { defineConfig, type Plugin } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import { maGoiOta } from '../../tools/ma-goi-ota.mjs';

/**
 * Phiên bản và NGÀY BUILD nhúng lúc build, hiện ở cuối bảng Luật chơi.
 *
 * Định dạng ngay tại đây theo giờ Việt Nam, KHÔNG gửi mốc ISO cho client tự
 * định dạng: máy người chơi có thể lệch múi giờ hoặc sai đồng hồ, lúc đó con số
 * hiện ra không còn là "ngày tôi build" nữa — mà đó chính là thứ cần biết khi
 * hỏi "máy bạn đang chạy bản nào".
 */
const buildAt = new Intl.DateTimeFormat('vi-VN', {
  timeZone: 'Asia/Ho_Chi_Minh',
  day: '2-digit', month: '2-digit', year: 'numeric',
  hour: '2-digit', minute: '2-digit', hour12: false
}).format(new Date());

/**
 * BẢN FACEBOOK INSTANT GAMES (`pnpm build:fb`, cờ `VITE_NEN=facebook` — xem lib/nen-fb.ts `laFacebook`).
 * Khác bản web ở bốn chỗ, TẤT CẢ chỉ bật khi có cờ (build web/app không đổi một byte cấu hình):
 *  · `base: './'` — Meta host gói zip ở thư mục con, đường dẫn tuyệt đối `/assets/…` sẽ 404;
 *  · ra thư mục `dist-fb`, KHÔNG đụng `dist` (thứ đang deploy và đóng gói OTA);
 *  · tắt PWA (không service worker, không manifest) — `disable` vẫn giữ module ảo `virtual:pwa-register`;
 *  · index.html: chèn SDK `fbinstant.8.0.js` TRƯỚC script game (Meta bắt buộc), bỏ thẻ Smart App Banner
 *    và preconnect (CSP của Meta tự lo), bỏ thẻ og (con bọ không đọc trang trong khung).
 */
const laFb = process.env.VITE_NEN === 'facebook';
/** Bản CỔNG GAME WEB (`pnpm build:cong`, lib/nen-fb.ts `laCong`): cùng `base: './'`, tắt PWA, bỏ thẻ banner/og — KHÔNG chèn SDK nào. Ra `dist-cong`. */
const laCong = process.env.VITE_NEN === 'cong';
const laNhung = laFb || laCong;
const SDK_FB = 'https://connect.facebook.net/en_US/fbinstant.8.0.js';
const htmlFacebook = (): Plugin => ({
  name: 'html-facebook',
  transformIndexHtml: {
    order: 'pre',
    handler: (html) => html
      .replace(/^\s*<meta name="apple-itunes-app"[^\n]*\n/m, '')
      .replace(/^\s*<meta (property="og:|name="twitter:)[^\n]*\n/gm, '')
      .replace(/^\s*<link rel="(icon|apple-touch-icon)"[^\n]*\n/gm, '')
      .replace('</head>', laFb ? `  <script src="${SDK_FB}"></script>\n</head>` : '</head>')
  }
});

export default defineConfig({
  ...(laNhung ? { base: './' } : {}),
  define: {
    __APP_VERSION__: JSON.stringify(process.env.npm_package_version ?? '1.1.0'),
    __BUILD_AT__: JSON.stringify(buildAt),
    // Mốc ISO để tính "bao lâu trước". Phải có CẢ HAI: ngày giờ đã định dạng thì
    // không lệch theo máy người chơi, còn tuổi bản build thì bắt buộc phải so với
    // đồng hồ của họ.
    __BUILD_ISO__: JSON.stringify(new Date().toISOString()),
    // Mã gói web cho OTA (lib/ota.ts so với manifest trên server) — theo COMMIT, cùng một hàm
    // với tools/dong-goi-ota.mjs (tools/ma-goi-ota.mjs): app CI build và server cùng commit là
    // cùng mã, app mới cài không tải lại gói y hệt.
    __OTA_ID__: JSON.stringify(maGoiOta())
  },
  plugins: [
    vue(),
    // Trình duyệt mobile giải phóng tab khi người chơi rời app; không có cache thì
    // quay lại là tải lại toàn bộ bundle + font + theme từ mạng (chờ vài giây).
    // Service worker cache app shell nên mở lại là hiện ngay, và chơi được offline.
    ...(laNhung ? [htmlFacebook()] : []),
    VitePWA({
      disable: laNhung,
      // SW TỰ HUỶ (08.12.2026, chủ dự án: "vào chơi cứ phải đợi update… tự động tải resource mới như một trang web bình thường"):
      // sw.js mới bỏ chờ, gỡ chính nó và tải lại các tab đang mở MỘT lần → máy đang giữ SW cũ (precache cả app, phục vụ bản cũ
      // trước rồi mới hiện màn "Đang cập nhật") thành trang thường: index.html `no-cache`, /assets/* băm cache 1 năm (_headers).
      // `workbox` bên dưới không còn dùng (giữ để dễ bật lại); manifest vẫn phát — "Thêm vào màn hình chính" vẫn được.
      // App native KHÔNG đổi: cập nhật nóng qua lib/ota `kiemOta`. Bỏ SW = mất chơi offline trên web (chủ dự án chọn).
      selfDestroying: true,
      registerType: 'prompt',
      includeAssets: ['data/themes.json'],
      manifest: {
        name: 'Lật Thẻ — Game Thẻ Bài Trí Nhớ',
        short_name: 'Lật Thẻ',
        description: 'Game thẻ bài trí nhớ: lật thẻ, tìm cặp giống nhau, phá kỷ lục của chính bạn.',
        lang: 'vi',
        start_url: '/',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#5cc2f2',
        theme_color: '#5cc2f2',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
        ]
      },
      workbox: {
        // KHÔNG skipWaiting (03.12.2026, đã thử): SW tự thế chỗ thì tab mở bản 1.11.89–1.11.94 chờ `onNeedRefresh` mãi → phủ
        // "Đang cập nhật" rồi báo lỗi mỗi 5 phút. Giữ SW CHỜ; lib/ota `apWeb` gửi SKIP_WAITING ở trang chủ (tab cũ cũng gửi được).
        globPatterns: ['**/*.{js,css,html,json,png,svg,woff2}'],
        // 665 SVG mặt bài chỉ máy không-Apple dùng (lib/emoji.ts): không nhét vào
        // precache (iPhone tải ~1MB vô ích), nạp dần lúc chơi và giữ trong cache.
        // Trang công khai + /site/ không thuộc game: không precache (thêm ~250KB vô ích).
        globIgnores: ['**/emoji/**', '**/site/**', '**/press/**', '**/{about,support,privacy,changes}.html', 'sitemap.xml'],
        runtimeCaching: [{
          urlPattern: ({ url }: { url: URL }) => url.pathname.startsWith('/emoji/'),
          handler: 'CacheFirst',
          options: { cacheName: 'emoji', expiration: { maxEntries: 1600 } }
        }],
        // Ván online phải luôn đi thẳng ra server — không bao giờ trả từ cache
        // Trang tĩnh (privacy/support) là file riêng — store của Apple/Google mở
        // thẳng URL đó, không được rơi về index.html của game
        // /ota/: gói cập nhật nóng của app — mở link zip trên trình duyệt từng vào game thì SW
        // trả index.html thay cho file (14.10.2026)
        // Trang công khai (about/support/privacy/changes) + tài nguyên của chúng ở /site/:
        // service worker KHÔNG được trả index.html của game thay cho chúng.
        // /<mã>/<trang>.html là bản dựng sẵn từng ngôn ngữ (tools/dung-trang-cong-khai.mjs).
        navigateFallbackDenylist: [/^\/app\/?$/, /^\/ws\//, /^\/api\//, /^\/ota\//, /^\/site\//, /^\/(privacy|support|about|changes)(\.html)?$/,
          /^\/[a-z]{2}(-[A-Z]{2})?\/(privacy|support|about|changes)(\.html)?$/, /^\/(sitemap\.xml|robots\.txt)$/, /^\/\.well-known\//,
          // Bản cổng game tự host (tools/nhung-cong-web.mjs) — trang riêng, KHÔNG được rơi về index.html của web
          /^\/cong\//,
          // Trang báo chí (public/press/) — trang tĩnh riêng
          /^\/press(\/|$)/],
        // Font đóng gói sẵn (styles/fonts.ts, file .woff2 cùng gốc) nên đã nằm trong
        // globPatterns ở trên — không còn cache font Google ở runtime.
      }
    })
  ],
  resolve: {
    alias: {
      // Trỏ thẳng vào mã nguồn TS của engine: HMR chạy xuyên package, không cần build lại
      '@mm/engine': fileURLToPath(new URL('../../packages/engine/src/index.ts', import.meta.url)),
      '@': fileURLToPath(new URL('./src', import.meta.url))
    }
  },
  build: {
    target: 'es2022', ...(laNhung ? { outDir: laFb ? 'dist-fb' : 'dist-cong' } : {}),
    rollupOptions: {
      output: {
        // TÁCH CODE (29.11.2026): thư viện Vue + bộ icon gần như KHÔNG đổi giữa các bản → file riêng `vendor-*.js`, tên băm
        // giữ nguyên qua các lần cập nhật nên OTA tải chênh lệch bỏ qua nó (trước đây nằm chung file chính, sửa 1 dòng là tải lại).
        manualChunks(id: string, { getModuleInfo }: { getModuleInfo: (id: string) => { isEntry: boolean; importers: readonly string[] } | null }): string | undefined {
          if (/[\\/]node_modules[\\/](@vue|vue|lucide-vue-next)[\\/]/.test(id)) return 'vendor';
          // Chỉ gom vào tầng `lib` những module NẠP NGAY (có chuỗi import TĨNH tới entry) — module chỉ màn tách dùng
          // (vd composables/useOnlineRoom) mà gom vào đây là bị kéo về nạp lúc mở app
          const napNgay = (m: string, da = new Set<string>()): boolean => {
            if (da.has(m)) return false;
            da.add(m);
            const info = getModuleInfo(m);
            return !!info && (info.isEntry || info.importers.some((x) => napNgay(x, da)));
          };
          //   lib: lưu trữ, âm thanh, tài khoản, OTA, i18n… (lib/ + composables/) — KHÔNG import component (.vue)
          if (/[\\/]apps[\\/]web[\\/]src[\\/](lib|composables)[\\/]/.test(id) && napNgay(id)) return 'lib';
          // Tách file chính theo TẦNG (29.11.2026, chủ dự án: "tách luôn file chính đi"): tầng dưới ít đổi, không kéo tầng trên.
          //   engine: luật chơi TS thuần (packages/engine) — không import gì của app
          if (/[\\/]packages[\\/]engine[\\/]src[\\/]/.test(id)) return 'engine';
          //   chu-vi: chữ tiếng Việt (ngôn ngữ mặc định, nạp ngay) — sửa chữ hay nhất, tách riêng để không kéo `lib`
          if (/[\\/]apps[\\/]web[\\/]src[\\/]locales[\\/]vi\.ts$/.test(id)) return 'chu-vi';
          return undefined;
        }
      }
    }
  }
});
