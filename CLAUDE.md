# Lật Thẻ (Memory Match) — ghi chú cho Claude

## BẢN ĐỒ TÀI LIỆU — đổi một thứ, biết phải đổi theo ở đâu (15.10.2026)

- **`docs/ban-do.md`** — mọi "sự thật" công khai (60 màn, 15 ngôn ngữ, 48 bộ hình, hơn 100
  danh hiệu, email, tên miền, ID store…) kèm NGUỒN GỐC trong code và MỌI CHỖ nhắc lại
  (trang công khai, bản dịch, trang store, README, CLAUDE.md). Đổi sự thật = đi hết hàng
  đó; thêm chỗ nhắc lại mới = thêm vào bảng trong cùng commit.
- **`docs/ngon-ngu.md`** — thêm/bớt/đổi ngôn ngữ: 14 chỗ + bảng mã từng hệ.
- **`docs/trang-cong-khai.md`** — 4 trang công khai (about/changes/support/privacy), dựng
  theo ngôn ngữ cho SEO, Google Search Console, thêm mục "Có gì mới".
- **`docs/seo.md`** — SEO web + store (18.10.2026): trang chơi theo ngôn ngữ `/<mã>/`, từ khoá từng
  thị trường, luật nhãn hiệu "Memory". Đổi tiêu đề/từ khoá là đổi theo bảng đó.
- **`docs/ban-cong.md`** — BẢN CỔNG GAME WEB (CrazyGames, itch.io…) + **bảng YÊU CẦU CỦA CỔNG**. Làm tính năng/giao diện mới
  là soát mục "LUẬT KHI PHÁT TRIỂN" ở đầu file đó (link ra ngoài, nút mua, popup chặn, đường dẫn tài nguyên, server).
- `docs/i18n-style.md` (thuật ngữ dịch) · `docs/store-listing.md` (chữ store 15 ngôn ngữ) ·
  `docs/mobile-ci.md` (ra bản app). Trang studio `cozypi.com` ở repo riêng `itlboy/cozypi-site`.

- **TÊN MIỀN: bảng TÊN MIỀN ở cuối `docs/ban-do.md`** (18.10.2026). Mẫu: `<game>.cozypi.com` = web
  (Worker), `<game>-api.cozypi.com` = server game riêng (k8s, chỉ API — đường khác 404). Client
  chọn server ở MỘT chỗ: `SERVER_URL` (`lib/native.ts`). Deploy web (`pnpm release`) KHÔNG khởi động
  lại server API; pod chỉ thay khi code server đổi.

## HIỆU NĂNG — không để nóng máy, không giật (08.12.2026, chủ dự án: "chơi một lúc thấy hơi nóng máy", "hiệu ứng thắng cuối ván còn giật giật", 1.12.12)

Chốt bằng **`apps/web/test/hieu-nang-css.test.ts`** (CI chặn) — đọc chú thích đầu file. Luật:
- **Hoạt ảnh VÔ HẠN chỉ làm động `transform` / `opacity`.** `box-shadow`, `outline`, `filter`, `background-position`, `left`/`top`/
  `width`/`height` vô hạn = vẽ lại (hoặc tính bố cục) 60 lần/giây suốt màn đó. Không đổi được (lớp giả bị `overflow: hidden` cắt…)
  thì `steps(n)` — vd chip lượt `chip-breathe` `steps(6)`: quầng vẫn "thở", vẽ lại ~7 lần/giây thay vì 60 SUỐT CẢ VÁN. Test có
  danh sách `NO_CU` (nợ cũ ngoài bàn chơi — sửa dần rồi gỡ) và `NGOAI_LE` (đã xét, có lý do).
- **Hiệu ứng / lớp phủ hiện bất chợt KHÔNG dùng ký tự phông game không có** (♪ ♫ ✦ ★…) hay emoji dạng CHỮ: lần đầu trình duyệt lục
  phông dự phòng + định hình chữ (~140 ms) ngay trong lượt bố cục bị ép (`getBoundingClientRect` ngay sau khi chèn) → khung treo
  200–280 ms đúng lúc thắng; lần hai mượt nên thử bằng tay hay bỏ sót. Vẽ bằng SVG / `anhEmoji()`.
- **Vật nền** (`VatDong`, `MayTroi`, `IconBay`) đứng yên khi `dangChoiNen` (bàn chơi, ván online `playing/ended/xem/xemvan`); ngoài
  bàn chơi `VatDong` vẽ tối đa 30 khung/giây (vật trôi chậm, 60 chỉ gấp đôi việc).
- **Đo thật trước khi đoán**: Playwright + Chrome hãm CPU ×4 (`Emulation.setCPUThrottlingRate`), `Performance.getMetrics` (Task/
  Script/RecalcStyle/Layout), đếm khoảng hở khung `requestAnimationFrame` > 50 ms, `document.getAnimations()` lọc `running` + thuộc
  tính keyframe, trace `devtools.timeline` tìm việc dài nhất. Bẫy đo: CHỤP MÀN HÌNH giữa lúc đo tự tạo một khung treo; đo "giữa ván"
  phải chờ `playing` (phòng chờ/đếm ngược nền vẫn động — đúng thiết kế); hiệu ứng kết ván bốc biến thể NGẪU NHIÊN → đo từng biến
  thể qua `xemThuFx` (trang Debug), mỗi cái hai lượt (lần đầu ≠ lần sau).

## BẢN WEB KHÔNG CÒN SERVICE WORKER (08.12.2026, 1.12.14 — chủ dự án: "vào chơi cứ phải đợi update… tự động tải resource mới như một trang web bình thường", "lần đầu tự động tải resource mới thôi")

**Mục dưới (03.12) nay chỉ còn là LỊCH SỬ cho web.** `vite.config` bật `selfDestroying`: `sw.js` mới bỏ chờ → gỡ chính nó →
xoá kho cất → tải lại tab MỘT lần; `main.ts` không gọi `registerSW` / `kiemWeb` nữa, chỉ tự gỡ SW + xoá kho `workbox|precache|emoji`
còn sót (lưới an toàn). Web giờ là trang thường: `index.html` `no-cache`, `/assets/*` băm cache 1 năm (`public/_headers`) → mở là
bản mới, KHÔNG màn "Đang cập nhật", KHÔNG thưởng 1.000 xu cập nhật ở web, KHÔNG tự tải lại khi đang mở (lần mở sau mới có bản mới).
Mất chơi offline trên web (chủ dự án chọn). **App native KHÔNG đổi** — vẫn `kiemOta` + phủ % như cũ.
- **Đã thử đầu-cuối (Chrome hồ sơ bền, server tự viết đổi thư mục = phát hành):** máy giữ SW cũ mở lại sau khi phát hành bản tự
  huỷ → 1,5 giây đầu vẫn bản CŨ (SW cũ đứng trước mọi yêu cầu — không tránh được) → ≤ 7,5 giây ra bản mới, 0 SW, 0 kho, thấy màn
  cập nhật LẦN CUỐI; phát hành tiếp → mở ra bản mới ngay, không SW, không màn cập nhật.
- `tools/giu-asset-cu.mjs` (giữ /assets bản trước để tab đang mở nạp mảnh động không trắng trang) nay đọc **`asset-ds.json`** (mỗi bản
  tự ghi danh sách /assets của nó); chưa có thì đọc precache `sw.js` cũ (chỉ lần chuyển đầu).
- Bật lại SW (nếu sau này cần offline): bỏ `selfDestroying`, khôi phục khối `registerSW` trong `main.ts` (git log 08.12.2026) — đọc
  hết các bẫy ở mục dưới trước.

## CẬP NHẬT BẢN WEB NHƯ BẢN APP (03.12.2026, 1.11.89)

Service worker `registerType: 'prompt'` (KHÔNG `autoUpdate`: nó chỉ hỏi bản mới khi tải lại trang, rồi TỰ tải lại ở bất kỳ màn nào
— chủ dự án: "bản cũ vẫn chơi một lúc mới yêu cầu reload"). `lib/ota.ts` `kiemWeb`: đọc `/ota/manifest.json` lúc mở, khi tab hiện
lại (≥ 1 phút) và mỗi 5 phút; có mã mới → chờ TRANG CHỦ (cùng `apDuocBayGio` như app) → phủ "Đang cập nhật" + % → SW mới
thế chỗ → tải lại → "Cập nhật xong!" + 1.000 xu (cùng sổ với app).
- **Bẫy đã đo (Playwright, hai tab):** tab A cho SW mới thế chỗ thì thư viện TỰ tải lại MỌI tab đang mở, kể cả tab đang chơi dở.
  Chặn bằng `onNeedReload` → `swThe()`: tab đó chờ về trang chủ mới tải lại.
- **Bẫy 1.11.89–1.11.94 (đo trên Chrome chủ dự án 03.12.2026):** SW mới đã CHỜ sẵn từ trước thì thư viện không báo `onNeedRefresh`
  → trang không cho phép → kẹt bản cũ kể cả tải lại. Nay `apWeb` gửi thẳng `SKIP_WAITING` cho `reg.waiting`. Tab khác đang chơi giữ
  SW cũ không cho thế chỗ (đo: 1 tab 0,2 giây, 2 tab có lúc đứng mãi). `unregister()` + tải lại KHÔNG cứu được (Chrome đăng ký
  lại ngay, trang vẫn qua SW cũ — 1.11.95 đã thử, đo trên Chrome chủ dự án) → gỡ phủ lặng lẽ, ≤ 5 phút sau gửi lại. Sổ `mm.webThu`
  dùng chung mọi tab nên chỉ nhịn 2 phút.
  KHÔNG bật `skipWaiting` trong workbox: tab bản cũ chờ `onNeedRefresh` mãi → phủ rồi báo lỗi mỗi 5 phút.
- **Có SW thì KHÔNG tải lại mù**: kể cả lần đầu vào (trang chưa do SW điều khiển), tải lại sẽ đi qua SW CŨ và ra bản cũ. Phải
  chờ SW mới cài xong (`CHO_SW_MS`), không tới thì gỡ phủ và thử lần sau; sổ `mm.webThu` chặn phủ lại cùng mã trong 2 phút.
- Báo "Cập nhật xong" CHỈ ở trang MỚI (`noiTiepPhu` nhờ `ghiVuaAp('phu')`); `apWeb` không gọi `baoXong` trước khi tải lại —
  gọi cả hai chỗ là hiện hai lần (chủ dự án 04.12.2026). Thử đầu-cuối: đếm `.man-cap-nhat.xong` qua lần tải lại phải = 1.
  BẪY TRẮNG TRANG sau cập nhật (04.12.2026, lỗi "Failed to load module script… text/html" cho lib-<băm>.js; ẩn danh thì
  chạy): Worker static assets thay CẢ thư mục mỗi deploy → mảnh /assets/ của bản trước mất, SPA fallback trả index.html. Hai
  lớp: `tools/giu-asset-cu.mjs` (trong `pnpm release`, sau build, trước deploy) chép file /assets/ của bản đang chạy (đọc
  precache trong sw.js live) vào dist — giữ đúng MỘT bản trước; script "tự cứu" đầu index.html: nạp mảnh /assets/ lỗi →
  gỡ SW + xoá precache + tải lại, tối đa 1 lần/60s. Trình duyệt đang kẹt bản CŨ (chưa có script) thì phải Ctrl+Shift+R.
  BẪY "Chưa cập nhật được" (04.12.2026, F5 thì được): mạng chậm thì SW mới CÀI quá 12 giây → `apWeb` gỡ phủ báo lỗi. Nay còn
  `reg.installing` thì chờ tới 60s; hết hạn thì im lặng (chỉ báo khi offline), cài xong `controllerchange` → `swThe` tự áp.
- Thử ở máy: build với `OTA_ID=<mã>` (cả `vite build` lẫn `dong-goi-ota.mjs`), `vite preview`, build lại mã khác.

## XEM VÁN BẰNG SỰ KIỆN (04.12.2026, chủ dự án duyệt — chỉ ván GHÉP CẶP chơi một mình / đấu máy; Tìm Thẻ, Mưa Thẻ giữ ảnh chụp)

Trước: người chơi gửi CẢ BÀN (tới 15 KB) 4 lần/giây cho người xem. Nay gửi **khởi đầu + từng nước**, người xem tự chạy engine.
- **Engine** `packages/engine/src/phat-lai.ts`: `GhiVan.chay(g, loại, now, ô)` bọc MỌI lời gọi làm đổi engine (start · tick ·
  flip · tạm dừng · chạy tiếp). Nước = `[seq, loại, ms từ t0, ô?]`, seq từ 1 liền nhau. `tick` chỉ ghi khi nhả sự kiện HOẶC
  `MemoryGame.dauVet()` đổi (gần như mọi khung hình là nhịp rỗng → không ghi). `KhoiDauVan` = `{id, t0, cfg}` (seed + luật,
  KHÔNG bàn) hoặc `{snap}` khi ván khôi phục sau F5 (không seed nào dựng lại phần đã chơi), `cd` = đếm ngược.
  **BẪY tất định:** engine phụ thuộc giờ — hết hé bài đặt `startedAt = now` ĐÚNG lúc tick chạy, nên phải ghi cả nhịp tick có
  tác dụng, không chỉ lần lật. Thêm trạng thái mới mà `tick()`/tạm dừng đụng tới thì PHẢI thêm vào `dauVet()` —
  `test/phat-lai.test.ts` (9 kiểu bàn × 3 seed, so `snapshot()` sau MỖI nước, và chứng minh lời gọi không ghi thì không đổi gì)
  sẽ đỏ. Ngẫu nhiên phía UI không đụng engine: `backStyle` (gửi kèm `ui.back`), máy chọn nước bằng `botRng(seed)` nhưng nước
  của máy cũng là `flip` đã ghi → người xem KHÔNG chạy máy.
- **App** (`composables/useGameSession.ts`): `vanGhi` (ghi + khởi đầu, mới mỗi `start`/`adopt`). Chế độ xem
  `useGameSession({ xem: { dongHo, moiKhung } })`: không tick, không máy, không rung/Premium; `napVan(d)` + `apNuocXem(n, im)` —
  `im` = tua nhanh im lặng. `lib/xem-van.ts`: GameScreen gọi `phatVan(goiCap, NHIP_BAN_MS, { s, lv })`. Người xem đệm
  `DEM_MS` 300, đồng hồ = giờ máy + `lech` (max của `c − giờ nhận`, gói nào cũng mang `c` = giờ người chơi), nước cũ hơn
  `TUA_MS` áp im lặng; hở seq → `vsLai` (hãm 2 s); nước tới trước khởi đầu được giữ lại (`nuocSom`).
- **Giao thức** (đi nhờ socket sảnh): chào `xvSk` (máy chủ có Redis) · người chơi `vs {sk:1}` → `vsCo {id?, seq?}` (máy chủ có
  tới đâu — gửi bù) · `vsDau {d, c}` · `vsSk {id, sk, c}` (≤150 nước/gói) · `vsKq {id, kq}` · `vsXin` (kho mất → gửi lại cả ván
  từ RAM) · `vsSo.ban` (có người cần ẢNH CHỤP → gửi thêm `vsBan`). Người xem: `vsXem {sid, sk:1}` → `vsVao {sk:1}` + `vsLai {d,
  sk, c}` · `vsLai` (xin lại) · `vsMat`/`vsVe` (người chơi mất / về).
- **Kết quả cho người xem đi HAI NHỊP** (16.12.2026, chủ dự án: "ăn mừng và thông báo kết quả ko giống họ… bị chậm"): gói `kq` gửi NGAY
  lúc ván xong (kèm `lk` kết cục, `sd` seed con vật, `tn` thẻ chỉ số, `mc` màu avatar), gửi lại với `mo: true` khi bảng người chơi mở. ĐỪNG
  đợi bảng mở mới gửi (người xem trễ trọn một cảnh). watchEffect ở App.vue phải `flush: 'post'` (sau watch(session.summary)). Về trang
  chủ KHÔNG xoá `kq` (người xem thấy nhầm "vào ván mới!") — `tatPhat` tự dọn; người xem giữ bảng ≥ 5 giây rồi mới báo "đã nghỉ".
- **Máy chủ** (`apps/node-server/src/xem-van.ts`): sổ `phat` theo KHOÁ = sid lúc bắt đầu phát (người chơi nối lại đổi sid, khoá
  giữ nguyên). Kho `cum.ts khoVan`: danh sách Redis `lt:xv:<khoá>:<id>` (phần tử đầu = khởi đầu), hạn 10 phút gia hạn mỗi lần
  ghi, xoá khi hết ván; lệnh kho xếp hàng theo ván (`p.cho`) giữ thứ tự. Kho trả rỗng → `vsXin`; kho lỗi / `status != ready` →
  `hong`: ván đó về ảnh chụp (`ban: true`), ván MỚI thử lại kho. Không có REDIS_URL → không `xvSk` → mọi thứ như cũ.
- **App cũ** (bắt buộc giữ): người chơi cũ không khai `sk` → đường ảnh chụp, người xem mới vẽ từ `vsBan` như trước. Người xem
  cũ (không `sk`) → `ban: true`, người chơi mới gửi CẢ HAI, máy chủ chỉ chuyển ảnh chụp cho người cần. `vsSo` tới người chơi cũ
  không có `ban`.
- **Chờ 15 giây** (`CHO_MAT_MS`): socket người chơi đóng mà có mã phiên `ph` → người xem `vsMat` ("… đang mất kết nối…" trên
  bàn), KHÔNG đẩy ra; cùng phiên nối lại + khai `vs` → gắn lại ván, `vsVe`. Không `ph` (app rất cũ) → hết ngay như trước.
  Nhịp tim phía app (`sanh.ts`): máy chủ chào `hb` → app gửi `{t:'p'}` mỗi 10 s, 25 s im lặng thì tự đóng để nối lại. Người xem
  tự mất mạng → "Mất kết nối — đang nối lại…", nối lại thì `vsXem` lại và tua tới hiện tại.
- **Lỗi đã sửa:** `banCuoi` ghi cả khi socket chưa mở → bàn đó không bao giờ gửi lại. Nay `gui()` (sanh.ts) trả boolean, chỉ ghi
  khi đi được; nối lại xoá `banCuoi`. Nước đi cũng chỉ tính "đã gửi" khi socket nhận.
- **Bẫy thứ tự (đã xử, chủ dự án duyệt 04.12.2026)**: GameScreen tự dừng khi app ẩn (và `pagehide`), nhưng listener
  visibilitychange của sanh.ts đăng ký SỚM hơn nên chạy trước. Nay sanh.ts đóng TRỄ `TRE_DONG_MS` (150 ms), gọi `xaXv()` (đẩy
  đồng bộ nước còn treo) rồi mới `dong()`. Socket đã chết thì máy chủ dựa nước cuối: là tạm dừng → `vsMat {dung:1}` → màn xem
  báo "… đang tạm dừng". Trong lúc người chơi mất kết nối, đồng hồ người xem ĐÓNG BĂNG (`dongBang` trong `dongHoXem`);
  `vsVe` / nạp lại ván thì chạy tiếp theo giờ thật (phần lỡ áp im lặng). Khung sảnh trần 16 KB:
  khởi đầu quá 15 KB (ảnh chụp bàn rất to) → ván đó đi ảnh chụp (`vanQuaLon`).
- Test: engine `phat-lai.test.ts` · máy chủ `apps/web/test/xem-van-su-kien.test.ts` (kho giả: mất dữ liệu, hỏng, app cũ hai
  chiều, chờ 15 s) · hai đầu app `apps/web/test/xem-van-phat-lai.test.ts` (người chơi thật ↔ người xem thật, vào giữa ván,
  mất kết nối gửi bù — so `snapshot()`). CHƯA thử hai máy thật.
- **Người xem = trải nghiệm như người chơi, KHÔNG lên sổ (15.12.2026, 1.15.5)**: hết ván có KetCucFx rồi mới tới bảng kết quả
  (`HIEN_BANG_MS`) — XemVanSolo theo kết cục NGƯỜI CHƠI (`kq.kc`, một mình xong ván = thắng), phòng online (OnlineGame /
  OnlineTimThe) là cảnh mừng người thắng. Người xem KHÔNG `ghiVanBoDem` / `earned` / `moKhoa` / `ghiVan` / `addScore` — mọi
  nhánh kết ván phải chặn `spectator` / `xem` TRƯỚC các lệnh đó (lỗi cũ: ván thường online người xem được mở danh hiệu).
  Xem Tìm Thẻ dùng đúng khuôn HUD của TimThe (viên xu + lượt + dải người khi đấu máy), nút trái = thoát xem.

## GIAO DIỆN MÁY TÍNH (03.12.2026, mockup duyệt https://claude.ai/artifact/FdJnCjf5nyntasvApHJjdE — 1.11.88; MỞ CHO MỌI NGƯỜI 1.11.108, 04.12.2026)

Phương án A trong KHUNG BAO QUANH: `#app` thành khung bo tròn cách mép 16px (rộng tối đa 1680px), thanh trên trong suốt,
THANH TRÁI (`ThanhTrai.vue`, chỉ ở màn menu) thay lối "về trang chủ rồi bấm ô", trang chủ dồn CHỨC NĂNG CHÍNH vào cột giữa (chủ dự
án: "các chức năng chính phải ở giữa"), màn chơi offline có CÁNH TRÁI (HUD + người chơi xếp dọc + thanh emoji).
- Bật khi (mặc định, mọi người): KHÔNG có `mm.tn.may` = '0' (Debug tắt được để so cột cũ) **và** `(min-width: 1100px) and (hover: hover) and (pointer: fine)` —
  `lib/giao-dien-may.ts` gắn `<html data-may>` (+ `data-may-gon` dưới 1300px: thanh trái chỉ còn icon). Điện thoại / iPad / app
  không bao giờ khớp. Mọi luật ở `styles/may-tinh.css`, MỖI selector bắt đầu bằng `:root[data-may]`; logic ván không đọc cờ.
- Responsive, KHÔNG phải hai bản: thành phần dùng chung, bản máy chỉ đổi cách xếp. Màn chưa có bố cục riêng tự thành bảng ở
  cột giữa. Tính năng mới thiết kế một lần như cũ; chỉ khi muốn màn đó dùng hết bề ngang mới cần mockup desktop.
- **BA CỘT ĐỐI XỨNG, NỘI DUNG CHÍNH LUÔN Ở GIỮA** (mockup bản 6 https://claude.ai/artifact/PbbfxB24bmVrV9N34fWZNh, chủ dự án
  03.12.2026: "nội dung chính luôn ở giữa… hai side bar cũng ko cách nội dung chính quá xa"): [thanh trái] khe [cột giữa] khe
  [sidebar phải]. Tâm cột giữa = tâm khung trên MỌI màn (trang chủ, trang con, sảnh online, popup, bàn chơi) — trang không có
  sidebar phải vẫn GIỮ tâm, cột phải để trống. Bản 4 từng căn mỗi màn theo vùng riêng → nhảy 56–170px khi chuyển màn.
- **CỘT GIỮA DÁNG ĐỨNG 4:3, CAO SUỐT KHUNG** (mockup bản 8, chủ dự án 04.12.2026: "nhiều chỗ giao diện vẫn to ngang và thấp rất khó
  chịu", "giữ tỷ lệ tương đương điện thoại, to hơn chút" → chốt 4:3, "cứ cao hết lên"): `--cao` = cửa sổ − 70, `--giua` = ¾ `--cao`
  kẹp 480–660 (laptop 540×720, 1080p 660×880). Trang chủ, trang con, sảnh online VÀ mọi hộp thoại `.overlay[aria-modal] > .panel/.ttn`
  dùng đúng bề rộng này; bảng toàn màn cao kín. Thanh trên NỔI (absolute, pointer-events chỉ ở nút) để cột giữa chạy từ mép trên;
  màn chơi / Tìm Thẻ / bàn online vẫn chừa 84px. ĐỪNG cho trang con rộng hơn `--giua`: 860px từng làm nút thành thanh dài mà thấp.
  Bàn chơi CŨNG nằm trong cột này (xem dưới).
- **CO GIÃN CÓ GIỚI HẠN, không fix cứng** (chủ dự án: "ko nên fix cứng"): biến ở đầu khối "BA CỘT" trong may-tinh.css —
  `--rail` 200–240, `--giua` (xem trên), `--cot-phai` 280–320 (dưới 280 chữ "2/4 người" bị cắt), `--khe` 20–32. Mọi vị trí (thanh
  trái, thanh trên, popup, menu Cài đặt, thiên thể `--tt-x`) tính từ `--x0` = (bề rộng trong khung − `--giua`) / 2. Đổi bề rộng
  là đổi biến, ĐỪNG viết số px rời. Cửa sổ < 1300px: thanh trái chỉ icon, khay phòng ẩn.
- **BẪY đã dính**: (1) tên biến CSS trùng skin — `--canh` là ẢNH NỀN CẢNH của skin tối, đặt `--canh: 300px` từng làm lưới màn
  chơi vô hiệu CHỈ ở nền tối (bàn 2 người lệch 157px). Biến mới soát `grep -rn -e "--tên:" apps/web/src` trước. (2) `.board-wrap` là ô
  lưới: thiếu `min-width: 0` thì bàn cũ đẩy khung rộng ra rồi ResizeObserver đo theo → bàn tràn cột.
- **BÀN CHƠI = CỘT GIỮA, Y NHƯ ĐIỆN THOẠI; HAI BÊN GIỮ NGUYÊN** (chủ dự án 04.12.2026: "chỉ đổi giao diện giữa thôi còn 2 bên giữ
  nguyên, bàn chơi sẽ giống điện thoại… đỡ rủi ro nhất"): màn chơi / Tìm Thẻ / online chạy NGUYÊN bố cục điện thoại trong khối 4:3,
  thanh trái + sidebar phải hiện mọi màn. KHÔNG thêm luật bàn riêng cho máy tính (1.11.99–101 có lưới cánh trái + bàn 1100px +
  lá ép đứng ở useBoardFit — đã gỡ hết, useBoardFit về y bản điện thoại). Giữa ván: "Trang chủ" ở thanh trái = goHome (hỏi thoát),
  mở hộp từ hai bên = tạm dừng (`tamDungVan`), vào phòng từ sidebar = hỏi thoát trước. Khoảng trống giữa thanh trái: `TriNhoMini.vue`.
- **SIDEBAR PHẢI** (`SidebarPhai.vue`, cấp App như thanh trái — KHÔNG nằm trong lưới trang chủ): Phòng đang chờ + Xếp hạng tuần
  (`XepHangMini.vue`) trên mọi màn kể cả trong ván; sảnh online chỉ Xếp hạng (danh sách phòng đã ở giữa).
- KHÔNG TRÙNG (04.12.2026, 1.11.105): cửa sổ rộng thì thanh trái KHÔNG có Xếp hạng / Chỉ số (đã có bảng ở sidebar phải + khay
  `TriNhoMini`) — hai nút đó mang `.tt-chi-gon`, chỉ hiện khi `data-may-gon` (lúc đó sidebar phải + khay bị ẩn). Khay Phòng đang
  chờ không ghi "N online" (ô Chơi online đã có). `XepHangMini` tải xong gọi `ghiHang` — không thì viên 🏆 (chỉ hỏi lúc mở app /
  khi điểm mình tăng) lệch với bảng khi bị người khác vượt (đã thấy 45 vs 51).
- Thanh trái rộng: Trang chủ → KHAY Danh hiệu (`DanhHieuMini.vue`: số đạt + 3 sắp đạt, cùng cách chọn với DanhHieuDialog) → khay
  Chỉ số → khoảng trống → Cài đặt/Luật/Báo lỗi (1.11.106). Thanh gọn: khay ẩn (`.tt-dh`), nút icon `.tt-chi-gon` hiện lại.
- VẬT CHÍNH CỦA NỀN Ở CỘT GIỮA (1.11.106, chủ dự án: "cho nội dung chính của theme ra giữa màn"): anh đào = 2 cành rủ từ hai mép
  trên cột giữa (`--ad-canh-vt` dời cành sẵn có, cành phải lật chỉ ở may-tinh.css; cửa sổ hẹp hạ `--ad-top` khỏi đè logo); TR khinh
  khí cầu to dập dềnh tại chỗ, MX dây cờ, TH nhà sàn + dừa + dây đèn đêm → lớp `giua`. Vật động ghi đè khổ ngang bằng trường
  `may` trong `dong` (vatTheoKho gộp vào; khổ 300 bỏ đi → dữ liệu điện thoại y cũ — sinh lại phải so như vậy).
- BẤM NỀN CHỈ ĐÓNG HỘP ĐỂ XEM (`lib/giao-dien-may.ts` `KHONG_DONG_NGOAI`): hỏi xác nhận (`alertdialog`), bảng kết quả, Tài khoản
  không đóng; Báo lỗi / Hồ sơ tự lo `dongNgoai` — chỉ đóng khi chưa gõ/đổi gì. Phòng online đang chờ là màn, không bị đóng.
- Máy tính riêng: dải báo (DaiBao) nằm dưới thanh trên trong cột giữa; bấm NỀN (main / #app) ở trang con = về trang chủ
  (App.vue `bamNgoaiTrangCon`); lá bài bay (IconBay) to 40–52px, chỉ hiện giữa hai sidebar; tạm dừng (`.tam-dung`) là kính mờ — bản
  điện thoại vẽ lại `--canh` khổ dọc, trên khung rộng thành hai chân cầu khổng lồ.
- BẪY: `::before` (pseudo-element) đặt trong `:is(...)` làm CẢ luật vô hiệu — tách selector riêng.
- Kiểm trước phát hành: đo tự động (Playwright) tâm `#app` / `.cd-khung` / trang con / `.tv-nen > *` / `.board` ở 1100, 1366,
  1440, 1920, 2560 — phải trùng nhau; khe trái = khe phải.
- Dùng thuộc tính LOGIC (`padding-inline-start`, `inset-inline-start`) — test/rtl.test.ts chặn left/right cố định.
- Còn lại (đợt sau): màn chơi online (chat mở sẵn ở cánh phải), sảnh online dạng lưới, Danh hiệu/Xếp hạng thành trang trong cột
  giữa, khoảng trống dọc giữa quạt lá và nút Chiến dịch. Đo lượt dùng: `mo_chuc_nang` = `giao_dien_may` (một lần mỗi phiên).
- HÌNH NỀN QUỐC GIA trên máy tính: CẢ 7 nước đã ghép lớp (`tools/canh-quoc-gia.mjs`, `ngang: true`, lớp nen/giua/trai/phai/lap; 1.11.104).
  Khổ 300 mọi lớp trả nguyên chuỗi → sinh lại phải so: không dòng CSS cũ nào đổi, vật động `ngay`/`dem` y cũ (chỉ thêm `lop`).
  Vật có `tinhX` cũng dời theo lớp (vatTheoKho). Tháp canh Trung Quốc: tường giãn (nen) nhưng tháp KHÔNG giãn — dời theo x đã giãn.
- 10 NƯỚC từ 1.12.21 (09.12.2026, thêm Đức · Séc · Ấn Độ — top 10 nước người chơi chưa có cảnh). Luật vẽ: CẢNH tránh công trình
  tôn giáo / nơi tranh chấp (mặt lưng thì được), mặt trời/trăng UI cố định góc phải trên — tháp cao đặt bên trái. Mặt lưng phải
  TÁCH khỏi nền (`TRANH_MAU` chọn màu tương phản với trời của chính cảnh; bản tối có viền sáng + lá 'than' sáng hơn). Vẽ lại
  icon lưng = đo lại `KHUNG_TRANH` (bbox alpha). BẪY đã gặp: chóp tháp có gạch ngang nhìn thành THÁNH GIÁ (Wat Arun cũ) — soát
  mọi chóp nhọn. Dàn lặp (cửa sổ Hawa Mahal) dùng `<defs>` + `<use>` kẻo CSS phình (~85 KB/nước là bình thường).
- CỜ QUỐC GIA cạnh người chơi (1.12.23, mockup duyệt https://claude.ai/artifact/2gZ8wdkdHxupjANCMkqqQg, "kết hợp"): nước do SERVER
  đọc từ header `cf-ipcountry` — Node gắn `?_qg=` vào yêu cầu vào phòng (xoá giá trị client gửi), bản Worker lấy `request.cf.country`;
  `maNuoc` (engine) bỏ mã giả XX/T1/EU/A1…. Bảng xếp hạng: cột `qg` (users + guest_scores) ghi lúc gửi điểm/hồ sơ; `''` = người chơi
  đã TẮT "Hiện cờ nước tôi" (Cài đặt online, `mm.anCo`, đo `mo_chuc_nang` `co_qg`) — giữ ẩn qua các lần gửi điểm cho tới khi bật lại.
  Vẽ: `CoNuoc.vue` dùng ảnh cờ Noto 3D có sẵn (phóng 122% cho kín khung 3:2) — không emoji (Windows chỉ ra hai chữ cái). CHỖ ĐẶT:
  chip trong ván + thẻ phòng chờ = góc DƯỚI TRÁI avatar (`goc`, kẹp 15–20px — chip người chờ lượt ẩn cả tên; avatar thẻ phòng chờ
  52px theo em là cờ to đè tên); bảng xếp hạng + danh sách thi đấu = sau tên (cờ ở góc che gần hết avatar nhỏ của bảng).
- TÊN ĐỊA DANH (1.12.21, QuatLa.vue `.ten-canh`): cảnh `qg-*` hiện viên chữ mờ `pm.nen.<cảnh>` ~3 s khi vào trang chủ / đổi cảnh,
  chạm vùng cảnh là hiện lại (sự kiện `xem_ten_canh` {canh}). `bottom: 74px` vì nút Chỉ số trí nhớ nổi lấn 64px cuối khung quạt.

## BÁO CHUỖI + XÁO LÁ (04.12.2026 — mockup duyệt bản 8 https://claude.ai/artifact/AVoYX71SVQnntFXDMAxWDx, 1.11.117)

- Báo chuỗi ghép liền ở MỘT chỗ: `ChuoiFx.vue` — HAI lá vàng xếp quạt + SỐ ở giữa ngay dưới, đập xuống đầu bàn (chớp trắng,
  vầng tia, quạt bung, vệt sáng, số đập, 2 vòng + chùm sao; bàn rung từ chuỗi 3), tan ~1,6 s. Mọi người chơi (Premium thêm
  vương miện); ở GameScreen + OnlineGame + XemVanSolo. Chủ dự án chốt qua nhiều vòng: KHÔNG lửa, KHÔNG ở HUD / viên điểm,
  một màu cho mọi chuỗi ("đổi số là đủ"), chỉ 2 lá. Viên "🔥 Chuỗi N" cũ của GhepPremiumFx đã bỏ. Dòng "Chuỗi dài nhất"
  cuối ván dùng icon hai lá xoè; danh hiệu combo dùng 🃏.
- Xáo lá / thẻ Tráo đổi: `swap-move` 1,15 s ba nhịp (nhấc + sáng viền → bay → đáp) thay 0,58 s; `SWAP_MS` 1200 ở
  useGameSession + useOnlineRoom PHẢI khớp (test flows "thông báo đợi thẻ đáp" đo theo nó).

## GIỜ VÀNG MỖI TỐI (28.11.2026, mockup duyệt https://claude.ai/artifact/TdLTzxW8Hc61MU3F23cvkk)

Mục tiêu 100 người online: hẹn mọi người vào CÙNG một giờ. 20:00–21:00 **theo giờ máy** người chơi ("giờ vàng thế giới" — một
giờ chung — chủ dự án để sau). Logic giờ: `lib/gio-vang.ts` (thuần, có test).
- **MỌI ván trong giờ được ×2 xu** (chủ dự án 28.11.2026: mục tiêu là số người MỞ APP cùng lúc, không chỉ chơi online). Nhân ở HAI cửa
  chung — `store.addScore`/`saveResult` (tổng máy) và `taiKhoan.ghiVan` (điểm gửi server), logic thuần ở `lib/gio-vang-gio.ts`
  (không import gì của app: storage dùng nó, tránh vòng import). Đường đồng bộ server → máy gọi `addScore(x, false)` — không nhân.
  Đừng nhân thêm ở từng màn (sẽ thành ×4). Mỗi lần nhân → `lanX2` → App báo dải "Giờ vàng: ×2 xu" + sự kiện gio_vang_x2.
- Nhãn vàng DƯỚI VIÊN XU ở thanh trên (TopBar): "20:00" trong 3 tiếng trước, "×2 xu" trong giờ. KHÔNG đè nhãn "N online" ở
  ô Chơi online (chủ dự án: số người online phải luôn thấy). Sảnh online KHÔNG có dải giờ vàng (chủ dự án bỏ 28.11.2026) —
  chỉ còn nhãn dưới viên xu và dải báo "×2 xu" khi được cộng.
- Nhắc 19:55: chỉ máy TỰ BẬT (`batGioVang`), tối đa 1 tin/ngày địa phương, không gửi nếu đã mở app từ 19:00. Server
  `vongGioVang` (thongbao.ts) chạy mỗi phút, GIÀNH tin bằng `UPDATE … gv_day <> hôm nay` → nhiều pod không gửi trùng.
- **Hai công tắc trên MỘT mã máy**: chuông "báo phòng mới" (cột `room_on`, localStorage `mm.thongBao.phong`) và nhắc giờ vàng
  (`gv_on`, `mm.gioVang`). Máy chỉ bật giờ vàng KHÔNG nhận tin phòng mới/thi đấu. Cả hai tắt mới xoá mã khỏi server.
- Hỏi bật nhắc: tấm `HoiNhacGioVang` khi về trang chủ sau ván THẮNG (dùng chung tín hiệu `ghiVuaThang` của xin-danh-gia), chỉ
  app, tối đa 2 lần cách ≥ 7 ngày; lần đã hỏi thì KHÔNG xin đánh giá chồng lên. Bật/tắt lại ở Cài đặt.
- Bấm tin → `?online=1`. Đo: `mo_chuc_nang` gio_vang_vao / gio_vang_x2; sự kiện nhac_hoi / nhac_bat / nhac_mo / nhac_tat.
- Bản cổng game: không có thông báo (không phải app) — chỉ nhãn, dải và ×2 xu.
- Tin nhắc: "Mở Lật Thẻ — chơi gì cũng được gấp đôi xu" (CHU_GV ở thongbao.ts, 15 thứ tiếng).

## BẢN CỔNG GAME — luật khi phát triển (28.11.2026, chủ dự án: "note lại yêu cầu của cổng để kỹ thuật biết")

Game còn chạy trong khung của cổng game web: CrazyGames NHÚNG THẲNG `flipmatch.cozypi.com/cong/crazygames/` (mỗi lần deploy
web là cổng đổi theo — lỗi web là lỗi luôn trên CrazyGames), itch.io nhận gói do CI đẩy. Cờ lúc build: `laCong` / `laNhung`
(`lib/nen-fb.ts`). Bảng yêu cầu đầy đủ + nguồn: `docs/ban-cong.md`. Khi thêm/đổi tính năng, soát:

1. **Không link ra ngoài ở bản cổng**: không link App Store/Google Play, không link về web của mình, không "tải app", không
   quảng bá game khác. Thứ gì in link (chia sẻ ảnh, QR, lời mời) → ẩn hoặc rút gọn bằng `laCong`.
2. **Không quảng cáo tự gắn, không thanh toán riêng**: nút MUA Premium khi mở bán → ẩn ở bản cổng (cổng chỉ cho mua qua SDK của họ).
   Bản app + web chính KHÔNG có quảng cáo (chủ dự án chốt) — quảng cáo của cổng, nếu có, chỉ trong nhánh `laCong`.
3. **Không chặn đường vào ván**: cổng chấm "vào ván ≤ 1 cú bấm". Popup/màn bắt buộc mới (chào, quà, hỏi quyền) → ở bản cổng
   thay bằng dải báo (`baoNoi`, `DaiBao`) hoặc bỏ. Không đăng nhập Google/Apple, không nút toàn màn hình riêng.
4. **Đường dẫn tài nguyên viết trong chuỗi JS phải bọc `tn()`** (`/img/…`, `/emoji/…`) — bản nhúng chạy ở thư mục con. CSS
   `url()` và thuộc tính tĩnh của template thì Vite tự lo. Quên là vỡ ảnh chỉ ở bản cổng (đã dính: ảnh bảng Premium 28.11).
5. **Khung ngang thấp** (CrazyGames 800×450 → 1920×1080): trang vỏ tự thu nhỏ game cho cao ≥ 560 px (04.12.2026, trước 640) và
   bản cổng chạy GIAO DIỆN NGANG từ bề rộng 960 (`laCong` trong lib/giao-dien-may.ts, không đòi chuột) — màn nào cũng phải vừa
   ~1000×560 CSS; chữ thu còn 80% (800×450) / 91% (907×510): nhãn phụ trong bản cổng nâng lên 13px (`:root[data-cong]` ở
   styles/may-tinh.css). CrazyGames từng từ chối vì chữ ~8px (30.11) — đo chữ nhỏ nhất trước khi nộp lại.
   Bản cổng: thanh gọn chỉ dưới 1100 (web: 1300) và VẪN có sidebar phải bản hẹp 180px — khung CrazyGames không trống hai bên.
   Rejected thì portal KHOÁ nộp lại (Game Info/Versions/QA tắt) — chỉ còn gửi Support xin xét lại. Mặc định TIẾNG ANH khi trình duyệt dùng tiếng chưa hỗ trợ.
6. **Server phải nhận mọi Origin**: API `Access-Control-Allow-Origin: *`, WebSocket không kiểm Origin. Thêm kiểm Origin = bản
   cổng mất online. Bản cổng cũ (itch.io) chạy tiếp với server mới → giữ tương thích như app cũ.
7. **Thử trước khi phát hành**: `VITE_CONG=crazygames pnpm build:cong && node tools/smoke-cong.mjs` (iframe, cỡ khung cổng,
   không 404/link ngoài/tràn). Đổi màn đầu / luồng vào ván thì xem thêm ảnh 800×450.
8. **Đo**: bản cổng gửi GA `page_location = /cong/<tên>`, `nen_tang = cong_<tên>` — admin tách nền tảng "Cổng game".

## Ràng buộc thiết kế BẮT BUỘC

- **MOCKUP LUÔN CÓ CẢ SÁNG VÀ TỐI** (chủ dự án 21.11.2026, "note lại để ko bị lỗi"): mọi mockup giao diện đặt
  bản sáng và bản tối cạnh nhau (khung ép theme riêng); code xong chụp kiểm cả hai. Màn tối từng bị quên:
  dải báo và dòng "Bạn" ở bảng xếp hạng chói vì chỉ có màu sáng. Màu riêng cho tối viết
  `:global([data-theme='dark'] .lop)` — `:global(x) y` trong CSS scoped làm RƠI mất ` y`.
- **ICON KIỂU MỚI, KHÔNG EMOJI HỆ THỐNG** (chủ dự án 21.11.2026: 📡 📴 🚪 ⚠️ 🔔… là "icon kiểu cũ, rất xấu"):
  icon giao diện (nút, trạng thái, dải báo) dùng Lucide (`lucide-vue-next`); icon có nghĩa trạng thái dùng
  `IconVong` (lib/icon-vong.ts — vòng màu theo nghĩa: xanh tốt · đỏ mạng/lỗi · vàng cần làm · xám rời · tím
  gợi ý), `baoNoi({ ic })` chỉ nhận tên trong `ICON_VONG`. Emoji chỉ còn ở chỗ là NỘI DUNG: mặt người chơi,
  hình lá bài, chat nhanh, huy hiệu danh hiệu, ô trang chủ (ảnh Noto 3D), hiệu ứng. Không để emoji trong
  chuỗi dịch. `test/sanh.test.ts` canh danh sách file chính.

- **KHÔNG SCROLL trên mobile**: mọi màn hình (wizard chọn chế độ/lưới/theme,
  lobby online, màn chơi, bản đồ Chiến dịch) phải hiển thị TRỌN VẸN trong
  viewport — nút hành động chính (Bắt đầu, Tạo phòng…) không bao giờ bị đẩy
  ra ngoài màn hình. Cơ chế: `#app` khoá `100dvh`; panel là flex column
  chiếm trọn chỗ; bước hiện tại (`.step-body`) `flex: 1; min-height: 0`;
  lưới lựa chọn `grid-auto-rows: minmax(0, 1fr); overflow: hidden` để các ô
  tự nén theo chỗ còn lại. Thêm lựa chọn mới = ô nhỏ lại, KHÔNG dài trang ra.
- Lưới lựa chọn phải **tròn hàng** (không ô lẻ thừa hàng cuối):
  12 cỡ bàn = 2×6; 12 theme = 3×4 / 4×3; 4 mức số người (1..4) = BỐN THANH NGANG
  xếp dọc như bước mức máy (lưới 2×2 bị chê "hơi trống" 12.10.2026) — chơi
  chung một máy TỐI ĐA 4 người (chủ dự án chốt: 10 người "không chơi nổi");
  online cũng TỐI ĐA 4 (`ROOM_LIMITS.maxPlayers`, hạ từ 10 ngày 15.10.2026); máy chơi cùng tính vào 4 chỗ đó. Dải lối tắt dùng lớp `lt-chip`, KHÔNG `.chip` (toàn cục, xếp cột).
  Từ 11.10.2026 "Chơi nhanh" gộp cả một mình lẫn nhiều người: bước đầu là ô to Chiến dịch +
  ba ô vuông (Chơi nhanh · Đấu máy · Online) + dải lối tắt (`.loi-tat`, NGOÀI
  lưới ô vì lưới chia đều 1fr), số người hỏi ở bước `count`.
- **iPHONE DUO (máy gập, bán 23.10.2026) — 17.11.2026:** màn NGOÀI 466×678 điểm (rộng mà THẤP — vùng app
  ~466×594), màn TRONG 626×890 và **KHÔNG theo khoá xoay dọc** của app (Info.plist chỉ khai Portrait vẫn bị
  nằm ngang ~890×586). Bàn dọc trên khung ngang thì `useBoardFit.nenXoay` hoán hàng↔cột (lá to hơn ≥15% mới
  xoay; màn dọc không bao giờ xoay) — chỉ đổi CÁCH HIỂN THỊ: BoardGrid đặt lá bằng `grid-row/column`, thứ tự
  lá + ô trống + luật giữ nguyên, phím mũi tên đổi theo. App dựng bằng SDK < iOS 27.1 bị VIỀN ĐEN ở màn
  trong → job iOS chạy image `xcode-27` (preview GitHub, chọn Xcode 27.x mới nhất). Đo: `MAY=duongoai,
  duotrong,duongang pnpm do:safari` (có đo cả bàn 12/42/88 thẻ).
- Hiệu ứng `:hover` phải bọc trong `@media (hover: hover)` — thiết bị cảm
  ứng giữ trạng thái hover của lần chạm trước, gây "2 ô cùng sáng".
- Kích thước chạm tối thiểu 44px (NF-07) — NGOẠI LỆ đã chốt: hai cỡ bàn lớn
  nhất (72 và 88 thẻ) cố ý phá ngưỡng, là bàn siêu khó người chơi tự chọn;
  mọi cỡ ≤56 thẻ vẫn phải giữ, có test canh. Lưới lẻ ô (3×3, 5×5) có ô trống
  chính giữa; mặt sau lá bài cả bàn PHẢI giống hệt nhau (khác = đánh dấu bài).
- **CẢNH KẾT VÁN: MỘT CẢNH CỐ ĐỊNH CHO MỖI TÌNH HUỐNG** (bộ mới 11.10.2026, chủ
  dự án duyệt mockup https://claude.ai/artifact/YQ6amnuWjzsHQeisNB1iC4 và chốt
  THAY bộ cũ). Thắng có ≥3 BIẾN THỂ bốc THEO SEED ván
  (`BIEN_THE`, `bocBienThe`): thắng = pháo giấy · pháo hoa đêm · vương miện;
  thua CHỈ CÒN SƯ TỬ KHÓC (đập vỡ màn + tan thành tro BỎ 18.10.2026; game over TV đen bỏ 14.10.2026).
  **THÚ (18.10.2026, mockup duyệt https://claude.ai/artifact/GB9pZQcPh43548oRPi83up):** mọi cảnh
  có một con thú ĐỨNG TRÊN chữ, cả cụm `.fx-cum` canh GIỮA màn (chủ dự án: "chữ phải hiện giữa màn
  hình") — thắng GẤU TRÚC mắt mở nhìn thẳng, cười TO miệng chữ D kiểu mèo 😸 (không răng nanh), rung người + NỐT NHẠC ♪♫ bay ra (KHÔNG
  chữ "ha": mỗi nước viết tiếng cười một kiểu — jaja, 哈哈, 555); thua SƯ TỬ khóc to "oa oa" (mắt
  nhắm "> <", nước mắt phun); hoà HAI CHÚ CHUỘT cụng đầu. Thú là SVG TỰ VẼ `public/img/{gau-truc-cuoi,
  su-tu-khoc,chuot}.svg` (Noto 3D chỉ có mặt trung tính) — gấu trúc từng bị chê "ác" (quầng mắt xếch,
  miệng há đỏ), sư tử "nữ tính" (bờm cánh hoa): giữ mắt hiền, bờm nhọn hai lớp, chất 3D bóng.
  Nền phủ tối + chữ một màu ở cả ba cảnh. Một nhịp chung: thú nảy 0,15s, chữ ĐẬP 0,35s, thú cử
  động từ 0,8s; tiếng `sfx.gauCuoi/suTuKhoc/chuotHoa` khớp mốc đó. Vương miện cắm lên đầu gấu trúc. Pháo hoa đêm còn nền tối nhưng DỊU về 50% đúng lúc bảng kết quả hiện (`fx-diu`, mốc `--hien-bang`). Kỷ lục = biến thể thắng + băng
  vàng. Thêm biến thể: id ở `BIEN_THE` + nhánh `chayCanh` + template + CSS + tiếng
  `TIENG_BIEN_THE` (test canh đủ). TIẾNG THUA phát Ở KetCucFx theo biến thể,
  KHÔNG ở chỗ gọi (phát cả hai là chồng hai tiếng thua). Canvas hạt PHẢI nằm trên
  lớp nền tối (z 2) và dưới chữ (z 3) — từng nằm dưới, pháo hoa gần như vô hình.
  Duyệt biến thể trên máy thật: menu → nút "🐞 Debug" cạnh chữ Cài đặt → trang Debug → "Xem thử hiệu ứng" (bật debug: chạm 7 lần vào chữ "Cài đặt" trong menu, hoặc 7 lần vào dòng phiên bản cuối Luật chơi, hoặc `?debug=1` — nút bật KHÔNG nằm sẵn trên màn; công cụ debug ở TRANG RIÊNG `DebugDialog.vue` (nội dung `DebugMenu.vue`), menu chỉ có nút "🐞 Debug" cạnh chữ Cài đặt khi debug bật — chủ dự án chê để thẳng trong menu "nhiều settings quá", 16.10.2026). Bốn cảnh:
  thắng · kỷ lục · thua · hoà (cảnh "máy trêu" đã BỎ 14.10.2026 — đấu máy hiện y như
  đấu người; dòng an ủi "còn N cặp" CHỈ ở ván một mình, prop `motMinh`), chọn ở
  `chonCanh()`. `lib/ketcuc-fx.ts` lo chọn cảnh, mốc `HIEN_BANG_MS` (App và
  OnlineGame đọc, đừng chép tay số) và chuyển động JS; chữ lớn là CSS có delay ở
  `styles/ketcuc-fx.css`; `KetCucFx.vue` là component DUY NHẤT. Cảnh CHẠM BÀN
  THẺ (gợn sóng, lá rơi) bằng thuộc tính RIÊNG `translate/rotate/scale`, KHÔNG
  `transform` — lá đang dùng transform để lật, ghi đè là lộ mặt. Dọn cảnh phải
  `cancel()` mọi animation, không thì Chơi lại ra bàn thiếu lá. Lá rơi so le tối
  đa 600ms tổng (90ms/lá thì bàn 88 thẻ mất 8 giây — harness bắt). Tiếng vẫn ở
  chỗ gọi (`victory/win`), mốc khớp cảnh; tiếng THUA (cả thua máy, thua online) do
  KetCucFx phát theo biến thể — `defeat` (máy cười) không còn ai gọi. Huy hiệu danh hiệu: `MoKhoaFx` (z 19) bay vào viên
  🏅, viên chỉ nhích khi chạm (`dangKhoe`), khoe sau khi bảng kết quả hiện
  (`moKhoa(ids, { treMs })`), bậc cao trước.
- **MẶT SAU LÁ BÀI NẰM Ở SỔ RIÊNG.** Thêm/sửa/xoá chỉ đụng hai file:
  · mặt sau: một tên trong `CARD_BACKS` (engine) + một khối ở
  `styles/card-backs.css`. Thiếu khối là lá bài ra Ô TRẮNG TRƠN.
  Mọi mặt sau dùng chung khuôn
  SVG `viewBox="0 0 100 133"` + `center / 100% 100%` để hoạ tiết đứng đúng chỗ ở
  mọi cỡ thẻ, và CẢ BÀN dùng một kiểu (khác nhau = đánh dấu bài).
- **`summary.status === 'won'` KHÔNG PHẢI "TÔI THẮNG"** — nó chỉ nói BÀN ĐÃ SẠCH.
  Đấu máy mà máy dọn nhiều cặp hơn thì vẫn 'won', nên đọc `status` trần là thua
  bot vẫn được pháo hoa (đã xảy ra thật, người chơi báo). Dùng
  `session.loaiKetCuc` (offline) / `loaiKetCuc` ở OnlineGame (online); cả hai
  nhận ra ván đấu máy qua BẢNG XẾP HẠNG chứ không qua cờ `botLevel` — cờ đó tắt
  được giữa ván. HOÀ là kết cục thứ ba, không được rơi vào nhánh thua.
- **CÓ `viewport-fit=cover` THÌ PHẢI CÓ `env(safe-area-inset-*)`.** index.html
  đặt `cover` để trang trải ra tận mép máy, nhưng thế cũng là cho trang TRÙM
  LÊN dải home indicator ở đáy — dải đó iOS giữ cho cử chỉ hệ thống, nút nào
  nằm trong là bị hệ thống ăn mất cú chạm (vuốt lên ra màn hình chính, giữ lâu
  thì gọi trợ lý ảo). Người chơi báo đúng chuyện này. Đệm ở `#app` kèm
  `box-sizing: border-box`: #app khoá `100dvh` nên đệm nằm TRONG chiều cao đã
  khoá, không phá luật KHÔNG SCROLL. Thứ TELEPORT ra `<body>` (EmojiBlast) nằm
  ngoài #app nên phải tự cộng `env()`. Đo trên iPhone 14 giả lập: đáy hàng nút
  từ 33px (trong dải 34px) lên 67px.
- **Vùng chạm ≠ HÌNH của nút.** Nút nhỏ mà vẫn phải 44px thì nới vùng chạm bằng
  `::after { inset: -8px }`, đừng phình cái nút lên (nút thoát 44px từng kéo cao
  cả HUD). Nhớ ghi đè cả `min-width`/`min-height` — `.btn` toàn cục đặt 44px.
- **Không lộ bài, kể cả trong một khung hình.** Mọi animation bắt đầu ở
  `rotateY(180deg)` là mặt TRƯỚC hướng ra ngoài; đừng bật animation lật bằng
  selector trạng thái (`:not(.up)` đúng với cả lá chưa từng lật) — để JS gắn
  class đúng lúc lá ĐỔI mặt. Đây là lỗi đã xảy ra thật, thấy rõ khi F5 giữa ván.
- **CHẠM VÀO LÁ BÀI — ba lớp, ba lý do khác nhau** (`CardTile.vue`):
  · **Ngón tay đặt xuống** (`.card.nhan`): PHÓNG TO 1,06 + rung một nhịp theo
  trục lật (`rotate: y`), KHÔNG ĐỔI MÀU MẶT LƯNG (chủ dự án 12.10.2026). Bản cũ
  lún 0,94 + thay lớp hoạ tiết bằng nền TRẮNG đục 92% — trạng thái nhấn kẹt là lá
  đứng yên thành Ô TRẮNG, đúng dạng "lá trắng" người chơi báo. Đây là phản hồi
  DUY NHẤT người chơi điện thoại có trước khi biết kết quả. Phải có
  `setPointerCapture`, và ba chốt chống kẹt: `lostpointercapture`, lá đổi trạng
  thái, tự nhả sau 1,5 giây (`nhaNhan`).
  · **Hover** (`.card.wob-hover`): phóng to 1,05 — vào 0,28s, ra 1s. Dùng
  `transition` chứ KHÔNG `animation`: animation không cắt giữa nhịp cho êm được,
  nên bản cũ phải chạy hết 1,4s và rời chuột rồi lá vẫn to thêm hơn một giây
  (người chơi báo). `z-index: 4` vì lá to ra là mép chờm sang ô bên cạnh.
  · **Loé viền** (`.card.loe`, 520ms): dấu "lá này VỪA MỞ", phát cho MỌI lá vừa
  mở — kể cả lá do đối thủ hoặc do MÁY mở. Trên bàn 56–88 thẻ không ai thấy đối
  phương mở lá nào (đã bị phản ánh); vòng sáng chạy ra ngoài mép nên bắt được
  mắt ở tầm nhìn ngoại vi. Tín hiệu đi từ event `flip` → `vuaMo` (ở cả
  `useGameSession` và `useOnlineRoom`) → BoardGrid → CardTile.
- **CHIA THẺ: CẢ BÀN HIỆN CÙNG LÚC, LÚN RỒI NỞ** (`lib/timing.ts` + keyframes `deal`,
  chủ dự án 16.10.2026): mọi lá chạy CHUNG một nhịp, không trễ theo hàng hay theo thẻ — lá
  hiện ở cỡ 0,92 rồi nở về 1 (nở quá 1,015 rồi mới về, không thì cái nở dừng đột ngột).
  Lịch sử để đừng dựng lại: so le 28ms mỗi THẺ + bay từ xa + lắc 2,4 giây ("giật") → lệch
  100ms mỗi HÀNG thành gợn sóng (vẫn "không mượt") → cùng lúc.
  `DEAL_ANIM_MS` (520ms) PHẢI khớp `animation: deal 0.52s` trong CSS: JS dùng con
  số đó để biết lá đã nằm yên (`settled`, tức mở lại hover) — bản cũ khai 2,4s
  nên nó khoá hover hơn hai giây sau khi lá đã yên.
- **Lắc thẻ phải cùng trục với cú lật** (`rotateY`, không `rotateZ`), biên độ
  giảm dần; một lá chỉ một animation chạy cùng lúc (cái sau đè cái trước).
- Cỡ chữ wizard dùng chung `.option strong` / `.option small` ở wizard.css.
  KHÔNG ghi đè cỡ chữ theo dáng ô — đã gây chuyện bước 1 chữ 18px trong khi các
  bước sau 22,7px.
- **MỌI NÚT ĐỀU CÓ TIẾNG, gắn ở MỘT chỗ.** `App.vue` bắt ở PHA CAPTURE của document,
  HAI NHỊP: `pointerdown` chỉ GHI MỐC (`sfx.ghiMocCham()`), `click` mới gọi
  `sfx.clickMacDinh()` — chờ `CHO_MS` 40ms, thấy `mocPhat` đã nhích kể từ lúc chạm là bỏ
  (nút đã tự kêu). ĐỪNG quyết từ `pointerdown`: giữ tay quá khoảng chờ là tiếng mặc định
  kêu TRƯỚC rồi tiếng riêng kêu lúc nhả tay → HAI tiếng (lỗi thật 18.10.2026, "Chơi nhanh"). Đừng đi gắn
  `sfx` vào từng handler: app đã hơn 60 nút và mỗi nút thêm sau sẽ lại là một
  nút im lặng — đúng lỗi "bấm thoát bàn không kêu gì" người chơi đã báo. Muốn
  một nút chủ đích không kêu thì đặt `data-nosfx`. Có
  `test/nut-co-tieng.test.ts` canh cả hai nửa.
- **CHI PHÍ CỦA MỘT NHỊP CẬP NHẬT BÀN TÍNH THEO SỐ LÁ — bàn 88 thẻ ONLINE là ca
  xấu nhất.** Server broadcast lại CẢ view mỗi nhịp đồng hồ lượt, không chỉ khi
  có nước đi, nên mỗi giây Vue patch lại 88 component dù trên bàn không đổi gì.
  Offline cùng chi phí đó mà không ai thấy vì bàn chỉ đổi lúc người chơi bấm.
  Ba luật rút ra, đã đo trên bàn 8×11 (ms mỗi nhịp, Chrome desktop):
  · mặt sau vẽ bằng ẢNH NỀN, KHÔNG `mask` — mask là một bộ đệm nhân điểm ảnh cho
  MỖI lá: mask+hàng auto 0,94ms · mask+hàng `1fr` 1,38ms · ảnh nền+`1fr` 0,88ms.
  Hoạ tiết vốn là mực TRẮNG kèm opacity từng nét nên hai cách cho ra cùng hình.
  · các computed dựng bàn (`cards`, `faceUp`, `matchedSet` ở OnlineGame) phải
  GIỮ NGUYÊN THAM CHIẾU khi chữ ký nội dung không đổi (`giuNeuGiong`) — nhịp đồng
  hồ khi đó không đụng tới bàn thẻ. Chữ ký phải sinh từ chính dữ liệu dựng ra,
  viết tay là có ngày thiếu một mẩu và bàn đứng hình.
  · bàn ≥56 thẻ BỎ cú lắc 2,2 giây sau khi lật (chỉ còn transition 340ms): lá
  ~34px thì cái lắc gần như không thấy, mà máy vẫn vẽ lại lá đó suốt 2,2 giây.
  Đo bằng harness Chrome headless (`--dump-dom` + `document.title`), đừng đoán;
  FPS/rAF KHÔNG đo được ở máy này (thiếu display link), nên đo ms style+layout.
- **BANNER "ĐẾN LƯỢT …" NAY CHỈ CÒN Ở BÀN NHIỀU NGƯỜI THẬT CHUNG MỘT MÁY.**
  Ở đó nó là lời gọi ĐƯA MÁY cho người kế tiếp. Hai chỗ còn lại đã tắt vì chip
  của người đang đi nay nở rộng + gradient tím, nói đủ rồi, mà banner thì đập
  vào giữa màn hình MỖI LƯỢT:
  · ONLINE: công tắc `BAO_DEN_LUOT` ở đầu `useOnlineRoom.ts` (`false`);
  · ĐẤU BOT / MÁY CHƠI CÙNG: nhận ra máy bằng MÃ (`laBot()` — bot, bot2, bot3) TRONG DANH
  SÁCH NGƯỜI CHƠI, không bằng cờ `botLevel` — cờ đó tắt được giữa ván, cùng lý do vì sao chỗ
  xét thắng/thua đọc bảng xếp hạng chứ không đọc cờ. Banner chỉ hiện khi ≥2 NGƯỜI THẬT và
  lượt tới là người (`soNguoiThat`).
  Chuyện ĐÓNG BĂNG vẫn báo ở cả hai: đó là SỰ KIỆN hiếm, không phải nhịp lặp
  mỗi lượt, và chip chỉ đeo được một icon chứ không kể được chuyện. Người chơi
  đã bác bản "chỉ bỏ banner của người khác, giữ banner của mình" — đừng dựng lại.
- **ĐỔI CỠ NÚT EMOJI THÌ PHẢI TÍNH LẠI MỐC ẨN BỚT.** Thanh emoji không cho
  xuống hàng và không cho nút co lại; máy hẹp thì ẩn từ CUỐI danh sách, nên mốc
  tính từ cỡ nút thật: n nút cần `(cỡ + gap)·n − gap`. Nút nay 40px + gap 4 →
  391/347/303/259px cho 9/8/7/6 nút. Để nguyên mốc cũ khi phóng nút là máy hẹp
  cố nhét 9 nút vào chỗ đủ 7 và cả thanh tràn. `test/diem-trong-chip.test.ts`
  SUY RA mốc từ cỡ nút chứ không chép tay, nên quên là đỏ.
- **LÁ NGƯỜI KHÁC MỞ ≠ LÁ MÌNH MỞ.** Bàn 88 thẻ giữa ván có mấy chục lá ngửa,
  một vòng loé 520ms lẫn mất, và nhìn lại cũng không biết lá nào vừa mở (người
  chơi phản ánh). Nay `vuaMo` mang thêm `cuaToi`:
  · lá MÌNH mở — giữ một nhịp 520ms, chỉ là dấu xác nhận (ngón tay đã biết chỗ);
  · lá ĐỐI THỦ / MÁY mở — nở HAI nhịp trong 1,4s (một nhịp thì chớp mắt là lỡ)
  rồi ĐỂ LẠI viền vàng tới khi lá úp lại hoặc được ghép. Phần "để lại" mới là
  cái giải quyết "nhìn lại không biết lá nào" — hiệu ứng động chỉ nói lúc đang
  chạy. Chọn bằng bài kiểm tra nhận diện (bấm đúng lá, đo ms) chứ không cảm tính.
  Sự kiện `flip` KHÔNG mang `playerId` (payload cố ý gọn, NF-04) nên nhận ra lá
  mình bằng `pending` (online) và bằng người-đang-đi (offline đấu bot).
  **Viền nằm NGOÀI mép lá thì phải nâng z-index của CẢ LÁ** (5: trên wob-hover 4,
  dưới hai mốc 6/7 của Tráo đổi) — không thì lá bên phải, vẽ sau trong DOM, đè
  mất cạnh phải của viền. Đã bắt được đúng lỗi đó trên mockup.
- **Ô TRẮNG TRƠN GIỮA BÀN TO = LỚP GPU BỊ THẢ, KHÔNG PHẢI LỖI TRẠNG THÁI.**
  Người chơi báo: lá ĐÃ TỪNG NGỬA, lúc úp lại thành ô trắng; chỉ gặp ở bàn 88
  thẻ. Đã loại hai nhánh: engine không có đường nào sinh thẻ rỗng (`buildDeck`
  NÉM LỖI khi theme thiếu biểu tượng) và bấm dồn dập không tái hiện được
  (`test/the-trang.test.ts`). Còn lại: `will-change: transform` xin cho MỖI lá
  đang động một lớp ghép, bàn 88 thẻ thì một nước của người cộng một nước của
  bot là hàng chục lớp sống 2,2 giây; iOS thả backing store khi thiếu bộ nhớ và
  chỗ bị thả hiện ra TRẮNG. Cách chữa: bàn ≥56 thẻ KHÔNG xin lớp riêng nữa
  (`banLon` → class `ban-lon`; bản huỷ `will-change: auto` phải đứng SAU khối
  xin vì cùng độ đặc hiệu). Cú lắc ở bàn to thì GIỮ — đã có lần cắt rồi trả
  lại, đó là quyết định của chủ dự án.
  **ĐỪNG THÊM NỀN DỰ PHÒNG CHO `.card`.** Đã thử (một màu phẳng dưới hai mặt
  thẻ, để lớp hỏng ra lá sẫm màu thay vì lỗ trắng) và đã GỠ: nó đổi diện mạo mà
  không ai yêu cầu (lá thôi biến mất lúc quay qua 90°, và sắc tối lộ ở mép trên
  theme sáng), rồi đẻ thêm lỗi khi vá vội. Chữa đúng chỗ là lớp GPU, không phải
  che triệu chứng bằng một lớp sơn.
- **MẶT BOT BÁO ĐEN LÀ SVG, KHÔNG PHẢI EMOJI.** Avatar là chuỗi chạy xuyên
  engine/lưu trữ; báo đen mang KHOÁ `MAT_BAO_DEN` (`:bao-den:`) và `MatBot.vue`
  là cửa duy nhất dịch khoá ra hình. Màn có bot (PlayerStrip, MenuScreen,
  GameScreen) KHÔNG được in `{{ avatar }}` thẳng — `test/mat-bot.test.ts` canh.
  Từ 1.6.0 ONLINE CŨNG CÓ MÁY: OnlineScreen/OnlineGame vẽ mặt qua `MatNguoi` (→ `MatBot`), tên
  qua `tenNguoi()` (máy dịch theo mức, nhận ra qua `laBotId` + mặt). Thang 5 mức:
  🐣 gà mờ · 🐥 gà cứng · báo đen (SVG tự vẽ) · 🐯 mãnh hổ · rồng thần (`MAT_RONG_VANG`,
  Twemoji 🐉 đổi sang vàng — CC-BY 4.0. Ghi công BẮT BUỘC theo giấy phép: nay ở
  `public/credits.txt` và trong chế độ debug của RulesDialog — chủ dự án bỏ dòng ghi
  công khỏi màn thường 11.10.2026, đừng xoá nốt hai chỗ này).
- **THANH TRÊN LÀ STACKING CONTEXT RIÊNG (backdrop-filter) NÊN PHẢI CÓ `z-index`.**
  Menu thả xuống trong header từng bị `<main>` (đứng sau trong DOM) vẽ đè dù
  menu đặt `z-index: 15` — z-index của con không thoát được context của cha.
  `.topbar { position: relative; z-index: 15 }` (dưới hộp thoại 20). Đo bằng
  `pnpm do:menu` (Chrome CDP, `elementFromPoint` tại tâm từng mục, ba cỡ máy,
  cần `localhost:8080` đang chạy dist mới). Harness PHẢI profile sạch + bỏ qua
  service worker: PWA precache index.html nên dùng lại profile là đo bản cũ —
  đã dính, cho kết quả xanh/đỏ ngược nhau.
- **RUNG THEO SỐ NHỊP, KHÔNG THEO ĐỘ DÀI** (`lib/rung.ts`, chốt 10.10.2026):
  sai 1 chạm nhẹ · chuỗi 1 → 1 · 2–3 → 2 · 4–5 → 3 (cuối mạnh) · 6+ → 4, chốt
  ở 4. Taptic Engine iPhone chỉ có cú chạm rời, không có "rung dài". Web trên
  iPhone KHÔNG rung được (Safari không có `navigator.vibrate`) — chỉ bản app
  (`@capacitor/haptics`) và Android; máy không rung được thì công tắc trong menu
  TỰ ẨN. Chỉ rung theo nước CỦA MÌNH (offline lọc máy bằng `laBot()`, online lọc `myId` /
  `myTurn`). Gắn đúng hai chỗ phát `sfx.match`/`sfx.miss`, có `test/rung.test.ts`.
  Thêm plugin Capacitor là phải `cap sync ios` (đã có trong `build:ios`).
- **DANH HIỆU: 153 MỤC (15.10.2026), MỘT CỬA MỞ KHOÁ** (`lib/achievements.ts`, 11.10.2026).
  Mở khoá CHỈ qua `moKhoa()` (cập nhật viên 🏅 + hàng đợi khoe `MoKhoaToast`),
  đừng gọi thẳng `store.unlockAchievements`. Danh hiệu đếm đọc `ThongKe`
  (`store.boDem` + điểm + tiến độ Chiến dịch; `wins` lấy MAX với tài khoản) và
  xét CẢ KHI THUA. Mỗi cỡ bàn là một lần chinh phục riêng — thắng bàn to không mở
  bàn nhỏ. `chinhPhuc.cells` phải là cỡ CÓ THẬT trong `BOARD_SIZES` (không có bàn
  8 thẻ — từng lặng lẽ mở nhầm bàn 4 thẻ, test bắt). Danh hiệu theme chép tay
  `THEME_DH`, test canh khớp `themes.json`: thêm theme là thêm một dòng ở đây.
  Bảng kết quả có khối `@media (max-height: 640px)` ở CUỐI file: trên SE bảng
  từng cao 633px/553px, nút "Về menu" lòi khỏi màn hình (đã thế từ trước khi có
  danh hiệu, tiêu đề bị cắt). `pnpm do:menu` chơi thật một ván 2×2 và canh.
- **ĐỔI MÀN TỨC THÌ, KHÔNG HIỆU ỨNG** (chủ dự án 16.10.2026: thoát ván mà còn thấy trang
  trượt/mờ là "không được nhanh"). Bản cũ mờ + trượt 10px ~0,3 giây, hai màn chồng nhau một
  nhịp (cần cả `ghimKhungRoi` để khung không phình) — đã gỡ hết, đừng dựng lại.
- **THOÁT VÁN = VỀ BƯỚC TRƯỚC KHI VÀO VÁN** (16.10.2026): nút thoát trong ván + nút Back về
  đúng bước wizard đang đứng lúc bấm Bắt đầu (`?w=` nhớ ở sessionStorage `mm.buocTruoc`,
  `veBuocTruoc` ở App.vue); bấm LOGO vẫn về trang chủ, lau sạch URL. Vào từ lối tắt trang
  chủ thì "bước trước" chính là trang chủ.
- **NÚT ↻ CHƠI LẠI TRÊN HUD** chỉ ở ván một mình / đấu máy (ván nhiều người chung máy thì
  không); ván chưa xong thì LUÔN hỏi xác nhận (kể cả chưa lật lá nào); dùng chung `replay()`.
- Thông báo trong ván nổi ở `.notice-bar` (cao 0px, đè HUD), không hiện giữa bàn
  và không chiếm chỗ của bàn thẻ.

- **ĐA NGÔN NGỮ (bắt đầu 12.10.2026): MỌI chữ người chơi thấy đi qua `t()`.**
  Bộ dịch tự viết `lib/i18n.ts`; từ điển `locales/vi.ts` (bản GỐC, giữ đúng từng
  chữ — test giao diện đọc tiếng Việt) và `locales/en.ts` (khai kiểu `TuDien`:
  thiếu khoá là typecheck đỏ). Khoá ghép động (`opt.${key}.${muc}`) đi `td()`.
  MẶC ĐỊNH TIẾNG VIỆT, KHÔNG đoán theo trình duyệt (người Việt hay cài máy tiếng
  Anh); đổi ở menu Cài đặt hoặc `?lang=en`, nhớ ở localStorage `mm.lang`.
  `test/i18n.test.ts` chống sót ba lớp: đúng bộ khoá + không rỗng + tham số `{n}`
  khớp; mọi khoá động có thật; và CHẶN CHỮ TIẾNG VIỆT VIẾT CỨNG trong các file đã
  chuyển (`DA_CHUYEN`) — thêm chữ mới phải thêm khoá vào CẢ HAI từ điển. Dòng cố ý
  giữ tiếng Việt ghi `i18n-bo-qua`. LỚP THỨ TƯ (`test/i18n-man-hinh.test.ts`) là
  lớp QUAN TRỌNG NHẤT: dựng từng màn ở cả hai ngôn ngữ, gom MỌI chữ hiển thị (text +
  aria-label + title + placeholder) và đỏ khi bản English còn dấu tiếng Việt HOẶC
  còn cụm GIỐNG HỆT bản tiếng Việt. Ba lớp kia chỉ nhìn mã nguồn nên đã để lọt
  "Khởi đầu" lên trang chủ English (chủ dự án báo, có ảnh): chữ đến từ DỮ LIỆU (tên
  danh hiệu, theme, máy, "Bạn") qua props; chữ không dấu như "Thua" lọt cả phép dò
  dấu. Màn dịch xong phải THÊM vào lớp này. Tên do app đặt dịch LÚC VẼ qua
  `lib/ten.ts` (`tenNguoi`, `tenBot`), dữ liệu ván giữ chữ gốc. Danh hiệu là getter
  (`dh()` trong achievements.ts) nên đổi ngôn ngữ là tên đổi theo. App iOS ĐOÁN
  ngôn ngữ theo máy (khác web) vì đó là lựa chọn thật của người dùng.
  15 NGÔN NGỮ (12 từ 12.10.2026, thêm it · tr · zh-TW 15.10.2026) — danh sách `NGON_NGU`
  ở lib/i18n.ts là NGUỒN DUY NHẤT; mã ngôn ngữ khác nhau giữa app / iOS / Android / App
  Store / Play / store-listing, và thêm một ngôn ngữ là đổi ĐỦ 14 CHỖ — làm theo
  **`docs/ngon-ngu.md`**, đừng làm theo trí nhớ. Số định dạng theo ngôn ngữ (`num`/
  `numShort` đọc `bcp()`; "tr" chỉ ở tiếng Việt, ngôn ngữ khác "M"). Lớp kiểm trên màn
  hình chạy cho MỌI ngôn ngữ và so cả với bản English; từ đồng nguyên hợp lệ khai TỪNG
  từ theo ngôn ngữ ở `DONG_NGUYEN`. Ngôn ngữ khác chỉ dò ký tự RIÊNG tiếng Việt (dò cả
  bộ dấu là bắt nhầm "Memória"). `pnpm do:ngon-ngu` đo chữ tràn nút trên iPhone SE cho
  cả 15 ngôn ngữ, đo KHUNG CHỮ ĐANG HIỆN (không scrollWidth) và bỏ qua `.sr-only`
  (tiêu đề chỉ cho trình đọc màn hình, khung 1px — từng báo "tràn" giả ở mọi màn).
  Tên app không vừa thanh trên thì chỉ giữ biểu tượng (`anTen` ở TopBar, đo thật).
  Trung phồn thể (zh-TW) nhận từ thẻ máy zh-Hant/TW/HK/MO, xét TRƯỚC khi cắt về "zh".
  Chưa có tiếng Ả Rập (phải-sang-trái, phải lật bố cục).
  BẢN DỊCH (13.10.2026, chủ dự án đòi "chuyên nghiệp"): bảng thuật ngữ + văn phong ở
  `docs/i18n-style.md` — bàn = "board" (KHÔNG "table"), "Vs Computer", danh hiệu =
  Achievements, tên máy không đuôi "bot"; English viết Title Case cho nút/tiêu đề,
  ngôn ngữ khác theo lệ của chính nó. Thêm chữ mới là theo bảng đó, rồi `pnpm do:ngon-ngu`
  (một chữ dài hơn ở menu — "Карамель" — đủ làm cả menu tiếng Nga lòi khỏi màn).
  TÊN APP: "Lật Thẻ" (vi) / "Flip Match" (en) — chủ dự án chốt 12.10.2026 vì tên có
  dấu khó với người nước ngoài. Khoá `tb.thuongHieu` + `chung.tieuDeTrang` (tiêu đề
  tab, đặt trong `lib/i18n.ts`); app iOS đọc tên từ `ios/App/App/{en,vi}.lproj/
  InfoPlist.strings` + `CFBundleLocalizations` — đổi tên là đổi CẢ hai chỗ. Tên PWA
  (vite.config) và thẻ og (index.html) là tệp tĩnh một ngôn ngữ, còn tiếng Việt. Đợt 1 xong: thanh trên, trang chủ + wizard,
  màn chơi, bảng kết quả, cảnh kết ván, danh hiệu, tài khoản, tên theme/máy. Đợt 2: online; đợt 3:
  Luật chơi, tên theme, nhãn engine (`optionSummary` đang dịch tạm theo mẫu ở
  MenuScreen), lỗi server (dịch theo MÃ lỗi ở client), thẻ og. Chuyển xong file nào
  thì thêm vào `DA_CHUYEN`.

## MƯA THẺ — CHẾ ĐỘ THẺ RƠI (27.10.2026, chủ dự án chơi thử từng nhịp rồi chốt)

- **ĐANG ẨN (28.10.2026, chủ dự án: "cần nghiên cứu thêm")**: công tắc `MUA_THE_MO = false` ở `lib/mua-the.ts` —
  không bước Thể loại, không nhãn "Mới", không mục Luật chơi, `?mua=1` chỉ mở khi debug. Lối vào duy nhất: trang Debug.
  Bật lại = `true`.
- LỐI VÀO: Chơi nhanh → bước THỂ LOẠI (`kieu`: Thường / Mưa Thẻ) — chủ dự án chốt sau khi thử ô thứ tư ở
  trang chủ ("nhiều nút quá"). Ô Chơi nhanh + ô Mưa Thẻ đeo nhãn "Mới". Thoát Mưa Thẻ = về bước Thể loại.
- Luật THUẦN ở `lib/mua-the.ts` (`VanMuaThe`, test `test/mua-the.test.ts`), màn `MuaThe.vue`, URL `?mua=1`.
- FONT: nút hành động dùng `btn`/`btn-primary` (font tiêu đề), KHÔNG `thach` trần (không đặt font — chủ dự án
  bắt lỗi ba lần); nhãn/số/tiêu đề đặt `--font-display`. `test/mua-the-font.test.ts` canh nút. Màn tạm dừng
  DÙNG CHUNG `TamDung.vue` với ván thường.
  KHÔNG đi qua engine/`MemoryGame` — vòng lặp rAF riêng, vị trí lá ghi thẳng `transform` (Vue chỉ vẽ lại khi
  chữ ký ngửa/chọn đổi). Không online, không bot.
- Đã chốt (đừng đảo lại khi chưa hỏi): rơi thì NGỬA, chạm đáy mới ÚP (thử úp sau vài giây — "khó phết");
  bàn N cột → lá cặp rơi TRONG N lá kế tiếp, vị trí ngẫu nhiên, không mốc dưới (giữ chỗ trước, `hinhKe`); chia vào cột THẤP; cột đầy thì ĐÓNG, đầy HẾT mới thua; chạm sai
  KHÔNG khoá (lộ 0,6s, lá thứ ba chạm ngay — chỉ chế độ này); LÊN CẤP THEO ĐIỂM (`mocCap`), không theo giờ;
  điểm = `pairScore` của bàn thường × cấp; lá VUÔNG, số hàng tự tính theo chiều cao (`hangChoGieng`);
  số cột 4→8 (mặc định 6; 7–8 dưới 44px là cố ý, như bàn 72/88); KHÔNG vạch cột, KHÔNG tô đỏ cột;
  hình trộn từ MỌI theme, cột × 4 hình mỗi ván; chạm so với LÁ VỪA CHẠM (1→2 lệch → 3 trùng 2 là ăn), combo = ăn
  LIÊN TIẾP (không giới hạn giờ), chạm lệch đứt chuỗi; KHÔNG nền mưa (đã thử: "trên điện thoại đau mắt"); luật trên màn chỉ MỘT câu ("không cần giải thích rườm rà"). Điểm cộng vào tổng xu; kỷ lục riêng theo số cột.
- Lá đang nổ phải bỏ `box-shadow` của khung (skin Kẹo đặt !important) — không thì còn sót cái viền.

## TÌM THẺ — KIỂU CHƠI KHÔNG GHÉP CẶP (26.11.2026, bản chơi thử duyệt https://claude.ai/artifact/ESzywRX1pBqhx72tD1u1tz)

- **MỞ CHO MỌI NGƯỜI từ 1.10.71 (27.11.2026)**: `TIM_THE_MO = true` ở `lib/tim-the.ts` (trước đó chỉ người bật debug thấy;
  `hienTim` = `TIM_THE_MO || dangDebug`). Máy trực phòng mở ~30% số ván bằng Tìm Thẻ (biến `TIM_TI_LE=0.3` ở compose Dallas).
  Lối vào = HÀNG "KIỂU CHƠI" (Thường | Tìm Thẻ) NGAY TRONG màn Chơi nhanh và Đấu với máy (27.11.2026, mockup duyệt
  https://claude.ai/artifact/VSDue1KpVaC8WXysMR7iHR — "trong setup màn thì cho chọn loại thay vì cho hẳn đường đi khác bên
  ngoài"). KHÔNG còn bước Thể loại cho Tìm Thẻ (bước đó chỉ còn cho Mưa Thẻ) và KHÔNG còn màn cấu hình riêng: chọn Tìm
  Thẻ thì BanChon (`tim`) chỉ giữ dòng Bộ thẻ, `ChonTimThe.vue` vẽ Số thẻ + Độ khó, Bắt đầu là vào ván (TimThe.vue chia
  bàn ngay ở `onMounted`); đối thủ = một mình (Chơi nhanh) / mức máy đang chọn (Đấu với máy). Kiểu nhớ ở `mm.kieuChoi`.
  Hết ván, "Đổi cấu hình" = về lại màn đó. Mở cho mọi người = `TIM_THE_MO = true`.
- **ONLINE (chặng 2, 27.11.2026, mockup duyệt https://claude.ai/artifact/5rwkt1SVgamVqoED4nEWz6)**: chủ phòng chọn Kiểu chơi
  ở phòng chờ (`config.kieu = 'tim'`, hàng hai viên như màn setup); số thẻ + độ khó chủ phòng đặt ở bảng Bàn chơi
  (`ChonTimThe` trong wizard, `config.timSoThe/timDoKho`); chưa chọn thì lựa chọn nhớ của chủ phòng, không có thì **5 thẻ** (`TIM_THE_SO_THE_MAC_DINH`) — đừng viết `?? 9` rải rác. Bắt đầu → cả phòng biểu quyết SỐ THẺ ±1 bậc bằng chính popup
  ghép cặp `ChonSoThe` (`luaChonSoThe` trên `TIM_THE_SO_THE`); độ KHÓ KHÔNG biểu quyết (chủ dự án 27.11.2026). Nhịp ván do SERVER dẫn:
  engine `PhongTimThe` (`tim-the-phong.ts`, test riêng) — room.ts giữ ở ô `tim` RIÊNG (KHÔNG đụng `game` của ghép cặp),
  hẹn alarm theo `henKe`, phát `t:'tim'`. Ván KHÔNG lưu (dậy giữa ván → về phòng chờ, `load`). Client khai `?tim=1`; thiếu
  thì Bắt đầu báo `tim-client-cu` (như `dd`). Giờ chọn đo TẠI MÁY người chơi, server kẹp (không quá giờ server, không sớm
  hơn `TIM_PHONG_LECH_MS`) và chờ thêm `TIM_PHONG_TRE_MS` cho lời chọn đang trên đường. Màn `OnlineTimThe.vue`: cùng luật
  "chỉ có bàn thẻ" + hàng người chơi; đang chọn chỉ lộ AI đã chọn, đáp án mới hiện mặt dưới lá. Phòng có máy: không xu,
  không lên sổ (như ghép cặp online). Máy trực phòng (`phong-bot.ts`) rời ghế khi phòng chuyển sang Tìm Thẻ; phòng máy tự mở Tìm Thẻ thì bỏ phiếu bàn 4–7 thẻ.
- **HẾT VÁN = ĐÚNG đồ của ghép cặp** (27.11.2026, chủ dự án): KetCucFx (ăn mừng) rồi ResultDialog với prop `timThe` (số
  lượt) — `tomTatTimThe` (lib/tim-the) dựng `Summary`, `moves`/`pairs` = SỐ LƯỢT ĐÚNG, bảng tự đổi nhãn "Đúng x/N".
- Luật THUẦN + TẤT ĐỊNH ở ENGINE (`packages/engine/src/tim-the.ts`, `VanTimThe`, test `test/tim-the.test.ts`) — không ở
  web như Mưa Thẻ, vì phòng online (chặng 2, CHƯA làm) chạy cùng luật trên server. Màn: `components/TimThe.vue`.
- Đã chốt (đừng đảo lại khi chưa hỏi): một LƯỢT = một bàn MỚI: ngửa cho xem → úp → hỏi MỘT thẻ → chọn MỘT lần → cả
  bàn ngửa (đúng viền xanh, chọn sai viền đỏ) → bàn khác. Đầu MỖI lượt bàn nằm ÚP `TIM_THE_CHO_MS` (3 giây) với
  ĐẾM 3-2-1 TRÊN LỚP PHỦ TỐI (`DemNguocPhu.vue` — CÙNG kiểu `.countdown` của ghép cặp online; chủ dự án 27.11.2026: "lật thẻ
  hơi bất ngờ… chuẩn bị tinh thần để ghi nhớ") rồi mới lật cho xem. Online: lượt ĐẦU server bỏ `cho` (phòng vừa đếm ngược vào
  ván cũng trên lớp phủ đó) — không đếm hai lần. Lá giữ nguyên qua các lượt nên thấy lá úp xuống rồi lật lên.
  Hàng người chơi online mang `data-chip-for` + mặt `.av` để bong bóng chat (lib/neo-bong) neo đúng — thiếu là bong bóng rơi
  lên mép trên màn (lỗi 1.10.107). Màn online mới có hàng người chơi thì PHẢI gắn hai thứ này.
  Hàng người chơi cũng báo MẤT MẠNG / ĐÃ RỜI (mờ .55 + nhãn `.netbad` như chip ghép cặp; hàng 3–4 người chỉ còn biểu tượng)
  — dải báo chung chỉ hiện lúc chuyện xảy ra, người VÀO XEM SAU chỉ biết qua hàng này (27.11.2026).
  **BÀN VÒNG TRÒN (1.10.105, 27.11.2026, mockup duyệt https://claude.ai/artifact/84a1NKjn98ViN2Koj51K7U)** — MỘT thành phần
  dùng chung `components/BanVongTim.vue` cho chơi đơn, online và người xem; cách xếp ở `bayVong` (lib/tim-the, test
  `tim-the-bay-ban`). Thẻ cần tìm ở TÂM, BẰNG lá thường (lưng vàng, khung vàng đôi, quầng sáng — markup riêng, không `.card`,
  để skin không đè), lá khác trên elip, lá đầu 12 giờ theo chiều kim đồng hồ; màn ngang elip nằm ngang. Nhịp: `xem` vòng ngoài
  ngửa → `up` úp → `noi` (`TIM_THE_NOI_MS` 0,6 giây, chỉ cho cú lật) thẻ giữa ngửa → `hoi` thẻ giữa ngửa tới hết giờ.
  VẠCH GIỜ quanh cạnh thẻ giữa (hao từ 12 giờ theo chiều kim đồng hồ, xanh→vàng→đỏ; chạy CẢ lúc nhìn `xem` lẫn lúc tìm `hoi`, lúc nhìn không gõ trống) — chủ dự án chọn, khác hẳn thanh giờ cũ
  đã bỏ. QUẦNG SÁNG chạy vòng ~1 giây/vòng CHỈ khi lá đang úp, không nhích lá; bấm thì dừng ở lá đó, lá có viền TRẮNG (chưa
  nói đúng/sai) + nhún + sóng, KHÔNG đổi cỡ. Hết giờ chưa chọn (và người xem): quầng chậm dần ~1 giây về THẺ ĐÁP ÁN rồi mới
  lật (`@lat`; chốt điểm/tiếng lúc đó) — vì thế `TIM_THE_DAP_AN_MS` = 3 giây. Đúng: nảy + viền xanh + ✓; sai: mờ .55 + đỏ + ✕;
  còn lại mờ .28. Nhạc trống "thình-thịch" lúc chọn, nhanh dần khi vạch vàng/đỏ, tắt khi mình đã chọn — đi theo NÚT NHẠC
  (`sfx.trongBat`, App đặt). Tiếng: `sfx.timGiua/timChon/timQuay/timDich/timHet/timTrong`. KHÔNG chữ nào trên bàn.
  **NGUYÊN TẮC: KHÔNG GÌ ĐƯỢC KÉO MẮT KHỎI BÀN** (chủ dự án 27.11.2026: "Ko nên làm gì gây sự mất tập trung"): màn chơi
  CHỈ có bàn thẻ + hàng người chơi — KHÔNG bảng thông báo, KHÔNG số giây nhảy; đúng/sai = viền thẻ + ✓/✕. Câu chữ chỉ còn
  cho trình đọc màn hình. Thêm gì vào màn chơi thì hỏi: nó có bắt mắt rời bàn không? Ván = 5 lượt (10 → 5 ngày 28.11.2026), KHÔNG đồng hồ cả ván,
  KHÔNG tim. Số thẻ TẠM chỉ 3·4·5·6·7, MẶC ĐỊNH 5 (27.11.2026 bỏ 12, 16 "không ai giải được", rồi 8, 9 "khó quá, người
  chơi nản"; cấu hình cũ về 5). Lựa chọn số thẻ + độ khó NHỚ ở `mm.timThe.chon`, CHUNG cho chơi đơn và chủ phòng online
  (chuyển phòng sang Tìm Thẻ / sửa Bàn chơi đều đọc + ghi). Server ép số thẻ lạ về mặc định (`timSoTheHopLe`). Độ khó x = giây
  xem MỖI thẻ: TỐC ĐỘ Chậm 3 · Vừa 2 · Nhanh 1 (chủ dự án 28.11.2026 đổi tên Dễ/Vừa/Khó → Chậm/Vừa/Nhanh; khoá vẫn `de`/`vua`/`kho` vì nằm trên dây + khoá kỷ lục; trước 1,5 · 1 · 0,75, trước nữa 1 · 0,75 · 0,5); giờ xem = x × số thẻ;
  giờ chọn = BẰNG giờ xem (27.11.2026; trước là một nửa), SÀN 2 giây. Điểm lượt đúng = 10 × số thẻ × (1 + phần giờ còn lại) × hệ số chuỗi (như ghép
  cặp) × hệ số độ khó (1 · 1,25 · 1,5) — theo SỐ THẺ vì điểm = xu, cố định 100 thì bàn 3 thẻ thành chỗ cày xu.
  Nhiều người: chờ cả phòng chọn mới chấm; đúng nhanh nhất +5 × số thẻ (không nhân); trùng điểm = đồng hạng.
- Máy: 5 mức sẵn có, mỗi mức "nhớ chắc" 2·3·5·8·11 thẻ (× 1 · 0,85 · 0,7 theo độ khó), còn lại đoán mò → đúng
  (k+1)/n, trần 97%; chọn sau 60–95% … 20–45% giờ chọn. Đối thủ chọn NGAY trong màn cấu hình (một mình / 5 máy).
- Thưởng: xu = điểm của mình, thua vẫn được, mọi mức máy kể cả Gà mờ đều có xu (15.12.2026 "cứ chơi là có xu"; trước Gà mờ 0 xu). Đấu máy lên sổ tài khoản + bộ đếm thắng máy như ghép
  cặp; một mình chỉ đếm ván/chuỗi ngày + `dongBo`. CHƯA tính Chỉ số trí nhớ, danh hiệu (công thức dựa trên ghép cặp).
  Bàn vòng màn dọc NHÍCH LÊN 40% khoảng trống trên (`TIM_BAN_NHICH_LEN`, chủ dự án 28.11.2026 "chưa ở trung tâm mắt"); số đếm
  3-2-1 đặt ĐÚNG tâm thẻ giữa (`BanVongTim.tamGiua()` → `DemNguocPhu` prop `tam`). Mockup duyệt https://claude.ai/artifact/Y318uAKvc9s2m34DG2g3RS
  NỀN TỐI (28.11.2026, mockup duyệt https://claude.ai/artifact/S1nts7FLBXrEjSLfToE7Xn): KHÔNG còn `filter: brightness` cho mọi nút;
  chỉ NỀN ô màu to (`.neon.g-*`) + chip màu trang chủ bị phủ dịu bằng bóng TRONG (`--th-trong` inset, keo-thach.css) — chữ/icon/emoji giữ sáng.
  MÁY (bot) online có Ô MÀU như người (28.11.2026): `mauMay(seed, đã dùng)` ở engine — room.ts lúc chủ "Thêm máy", phong-bot
  gửi `?mau=` theo tên. CẬP NHẬT GIỮ TRANG: `keepUrlPathAfterReload: true` (capacitor.config, cần bản native) + `nhoTrang` dự phòng;
  GA `ota_ve_trang` {ket_qua: url_san|da_dat|qua_han|hong, trang, lan}. BẪY (28.11.2026, chủ dự án tái hiện mỗi lần: phòng chờ / trang
  Cài đặt bấm Cập nhật → về trang chủ): dấu `mm.otaTrang` KHÔNG xoá ở lần nạp đầu mà giữ 15 s (WebView có thể nạp HAI lần); menu /
  trang Cài đặt nhớ qua `nhoMenu` (TopBar) → `menuKhoiPhuc`.
  MẸO LẦN ĐẦU (28.11.2026, mockup duyệt https://claude.ai/artifact/23vzn9H7Zh5qTGRSZprbGX): `lib/meo-tim-the.ts` + prop `meo`
  của BanVongTim — bong bóng trên lá cao nhất lúc `xem` ("Nhớ vị trí từng lá") và `noi`/`hoi` ("Lá nào giống thẻ giữa?" + viền vàng
  thẻ giữa); không phủ tối, không chặn chạm; chạm bàn hoặc hết pha hỏi đầu = xong hẳn (`mm.meo.timThe`). Không cho người xem.
  Script chụp store đặt sẵn cờ này. GA `mo_chuc_nang` `meo_tim_the_xem|hoi`.
  Kỷ lục riêng theo cỡ bàn + tốc độ, chỉ ván một mình (`mm.timThe.kyLuc2.<n>.<de|vua|kho>`; 28.11.2026 xoá khoá cũ `kyLuc.` vì đổi giờ xem) — CHỈ để bắn "kỷ lục mới" cuối ván, KHÔNG hiện cúp ở màn chọn ("Kỷ lục ko để chỗ đó").
- GA: DÙNG LẠI `van_bat_dau` / `van_ket_thuc` / `van_bo_do` với `che_do` = `tim_the` | `tim_the_may_<mức>`, độ khó ở
  `tuy_chon`, số thẻ ở `so_the` — so được với ghép cặp trong cùng báo cáo. `van_ket_thuc` thêm `diem so_dung so_luot
  chuoi_dai ky_luc` (CHƯA đăng ký custom dimension — khoá GA trong my-secrets chỉ Viewer). Mở màn: `mo_chuc_nang tim_the`.
- BẪY đã dính: lớp trạng thái gốc `.dau` trùng lớp `.dau` của huy hiệu avatar trong CÙNG file scoped → cả màn thành
  chấm 18px ở góc (màn cấu hình "trống trơn"). Vòng đúng/sai phải là `::after` riêng — box-shadow trên `.card` bị skin
  Kẹo (!important) đè, màn tối mất hẳn. Gốc KHÔNG `height: 100%` (main không có chiều cao xác định) mà `align-self: stretch`.

## GOOGLE ANALYTICS 4 (15.10.2026, chủ dự án chốt: GA4, KHÔNG hộp hỏi cookie)

- **ĐO ĐỘ KHÓ (29.11.2026):** `tools/do-kho.mjs` (chạy `secrets run google-analytics -- node tools/do-kho.mjs [ngày]`) đọc
  `van_ket_thuc`/`van_bo_do` → % người thắng từng cấp máy (đấu máy, Tìm Thẻ, online có máy) và % người qua từng màn chiến
  dịch, so với MỤC TIÊU bậc thang chủ dự án duyệt (Gà mờ 85–95 · Thường 60–70 · Khó 40–50 · Siêu khó 20–30 · Rồng thần
  5–15; chiến dịch 10 màn đầu ≥90). Chỉ GA, KHÔNG lưu DB. Ván online gửi `che_do` = `online_may_<cấp>` /
  `tim_the_online_may_<cấp>` (máy mạnh nhất phòng, `hauToMay`) + `ket_qua` của mình. Đổi tên `che_do` là vỡ công cụ này.

- Một mã `G-MZ4MDWZRH3` (tài khoản GA "Cozy Pi" → thuộc tính "Flip Match") cho game web,
  app (qua phần web — tới app bằng cập nhật nóng), 4 trang công khai và `cozypi.com`.
- **APP iOS ĐI ĐƯỜNG RIÊNG (1.8.1, 15.11.2026):** `gtag.js` HUỶ mọi sự kiện khi `location.protocol` khác
  http/https — iOS chạy `capacitor://localhost` nên GA ghi 0 người iOS suốt từ khi công khai (Android
  `https://localhost` không sao). `batPhanTich` gặp giao thức lạ thì dùng `lib/ga-truc-tiep.ts`: tự gửi tới
  `/g/collect` (tham số chép từ yêu cầu thật của gtag.js, tự tính phiên + thời gian xem). Giao thức này
  Google không công bố — số iOS tụt về 0 thì soi ở đó trước. ĐỪNG chuyển Android/web sang đường này.
  Kiểm nhanh: trang Debug có dòng `GA <giao thức> <gtag|direct> · call N · net M` (call > 0 mà net = 0 là
  sự kiện không rời máy); `thongke-tai.yml` ra bảng "Sự kiện 30 phút gần nhất" (Realtime API).
- **MÃ NGƯỜI CHƠI ẨN DANH (27.11.2026)**: GA nhận `user_id` + thuộc tính người dùng `ma_nguoi` = `u<id tài khoản>` hoặc
  `k<16 hex đầu guest_hash>` (lib/taikhoan `capNhatMaGa` → phan-tich `datMaNguoi`; đường iOS gửi `uid`). KHÔNG BAO GIỜ gửi
  TÊN (điều khoản GA). Tra mã → tên: node-server `GET /api/thongke/ten?ma=…` (header `x-thongke-key`, tk-ten.ts). Châu Âu
  không gắn mã. Lọc theo `ma_nguoi` cần đăng ký custom dimension phạm vi NGƯỜI DÙNG trong GA Admin (khoá GA chỉ Viewer).
- Cửa DUY NHẤT trong game: `lib/phan-tich.ts` (`batPhanTich`, `suKien`). Cố định: tắt Google
  Signals + cá nhân hoá quảng cáo; múi giờ châu Âu → `analytics_storage: denied` (không
  cookie, thay cho hộp hỏi đồng ý); trong app dùng `store.clientId()` làm client_id.
  KHÔNG chạy khi test / dev / localhost / `navigator.webdriver` (công cụ đo, chụp ảnh store).
  BẪY (01.12.2026): Chrome mở qua CDP (`tools/lib-chrome.mjs`) báo `webdriver=false` nếu thiếu `--enable-automation`
  → CI chụp ảnh store 28 ngôn ngữ trên thebai2 đẩy 108/414 "người" giả vào GA. `moChrome()` nay tự thêm cờ. Số cũ
  không xoá được: admin (`Ga.report`) và `do-kho` / `thong-ke-chuc-nang` tự bỏ hostName `thebai2.hello314.com` +
  `localhost` (`HOST_BOT` ở admin/src/ga.ts). Thêm tên miền bot thì sửa cả ba chỗ.
- KHÔNG gửi dữ liệu cá nhân (tên, email, mã tài khoản). Thêm sự kiện mới = sửa luôn mục
  Google Analytics trong trang quyền riêng tư nếu nó đo thứ chưa kể ở đó.
- Không còn được viết "không theo dõi / no tracking" ở bất cứ đâu (trang, store, studio).
- **SỰ KIỆN ĐỂ TỐI ƯU GAME (13.11.2026, chủ dự án: biết chức năng/menu/loại game nào ÍT được vào)**:
  `mo_chuc_nang` {chuc_nang} — MỌI màn/hộp thoại/lối vào qua MỘT tên, báo cáo xếp nhiều → ít (App.vue
  theo dõi BIẾN trạng thái: screen, showRules…; MenuScreen: chế độ; OnlineScreen: tạo/vào phòng, mời,
  chép mã; emoji/nói nhanh chỉ lần đầu mỗi phiên) · `buoc_menu` {buoc, nhanh} — phễu wizard · `van_bat_dau`
  /`van_ket_thuc` (thêm `so_nguoi`, `theme`, `tuy_chon`; online `che_do: online`) · `van_bo_do` {cach,
  tien_do %, giay} · `van_ket_thuc` thua thêm {ly_do: het_gio|het_tim|het_luot|dau_hang} (01.12.2026; chiều `ly_do` đã đăng ký từ 17.11) · `ket_qua_chon` {hanh_dong} · `doi_cai_dat` {muc, gia_tri}. Tên chức năng CỐ ĐỊNH —
  đổi là đứt số liệu cũ. Tham số mới phải đăng ký custom dimension trong GA mới lọc được — KHÔNG tính
  ngược, số liệu chỉ có từ ngày đăng ký. Đã đăng ký 14.11.2026 (Admin → Định nghĩa tuỳ chỉnh): phạm vi
  sự kiện buoc cach che_do chuc_nang danh_hieu gia_tri hanh_dong hoan_hao ket_qua man muc nhanh sao
  so_nguoi so_the theme tuy_chon; phạm vi người dùng nen_tang ban_web; chỉ số giay_choi (giay, Giây)
  và tien_do. Thêm tham số mới thì đăng ký luôn trong cùng lần sửa.
- **CHIẾN DỊCH NỚI THEO GA NGƯỜI THẬT** (29.11 màn 5·7·9·10·59·60; 01.12 màn 10·12): mô phỏng sinh `DO_MAN` hứa ~90%/lượt
  màn một luật, người thật chỉ 31–40% ở màn Xáo/Mạng bàn 12–16 thẻ. Hàng đã nới SỬA TAY trong `DO_MAN` (cột 5 = số lần
  xáo riêng), có chú thích ngày + số GA — sinh lại bảng thì giữ các hàng này. Đọc số: GA `van_ket_thuc`/`van_bo_do`
  lọc `che_do=chien_dich` theo `man` (+ `ly_do`). Sau mỗi lần nới đọc lại riêng số TỪ NGÀY nới, đừng gộp kỳ cũ.
- **SỰ KIỆN ĐỂ TÌM VÌ SAO NGƯỜI MỚI BỎ ĐI (17.11.2026, chủ dự án duyệt 9 mục)** — số GA 28 ngày: ~1/3 người
  mới không chơi ván nào, ~18% quay lại. `tai_xong` {man_hinh, lan_dau, ms_toi_menu} (App.vue onMounted, hai
  rAF) · `van_bat_dau` ván ĐẦU phiên thêm {van_dau_phien, ms_tu_mo, lan_dau} (`thamSoVanDau`) · `loi_js` {noi:
  window|promise|vue, thong_diep đã lọc URL/email/số dài, nguon, ban_web} — tối đa 5 lỗi khác nhau/phiên, bỏ
  qua lỗi mạng/ResizeObserver (`ganBatLoi` ở main.ts + `app.config.errorHandler`) · `online_roi_phong` {ly_do:
  tu_roi|huy_phong|chu_huy|bi_kick|phong_dong|mat_mang|khac, giai_doan: cho|choi|ket_qua, giay} và
  `online_ket_noi` {ket_qua: noi_lai_ok|noi_lai_hong, ma_dong, giay} — useOnlineRoom theo dõi `phase`, chỗ gây
  rời đặt `lyDoRoi` TRƯỚC khi phase đổi; rớt lúc app ở NỀN không đếm · `online_su_co` {ly_do: mat_nhip|
  mat_nhip_noi_lai|ack_cham|ack_hong|ban_dung|ban_dung_noi_lai|thuc_noi_lai, giai_doan, so_nguoi, ma_phong} —
  lối TỰ CỨU của client (trước im lặng: người chơi thấy treo, GA không thấy), ≤1 lần/loại/20 giây; ghép với log
  server `[ws] vào|ra|resync|lỗi <mã phòng> <cid 6 ký tự> <nền> <bản>` (node-server index.ts, mã đóng + client
  im bao lâu; KHÔNG ghi tên) — `kubectl -n thebai logs deploy/thebai-server | grep '\[ws\]'`. Cần phòng
  để soát log: `node tools/phong-thu.mjs [server] [số người]` — tạo bằng `POST /api/rooms?thu=1`: KHÔNG lên
  danh sách công khai, KHÔNG bắn thông báo; ĐỪNG thử bằng phòng thường (máy thật nhận push); thêm `van` = cảnh
  mất mạng im lặng trong ván. Dòng `[phòng] <mã> <cid> …` (room.ts `ghiLog`) là QUYẾT ĐỊNH của server: im >20s
  socket vẫn mở → mất kết nối (chính là lúc người khác thấy "X mất kết nối — chờ…"), đồng hồ lượt dừng/chạy
  (im >7s), vào lại / sống lại sau Ns, xử thua; `[phòng] … máy: …` = NHẬT KÝ MÁY (28.11.2026, `lib/nhat-ky-may.ts`
  → tin `suCo` → `dongNhatKy` lọc ở engine): app tự gửi khi VÀO LẠI sau khi rớt (`noi_lai · mã · Ns`) và khi BỎ LƯỢT
  Tìm Thẻ (`tim_bo_luot`, kèm `chạm N` = số lần chạm màn trong pha hỏi) — mốc 30s trước sự cố: ẩn/hiện app, đang ở
  nền, mất/có mạng, treo JS >1,5s, lỗi JS gần nhất. Không tên, không dữ liệu cá nhân · `dang_nhap` {cach, ket_qua: ok|huy|loi,
  moi} (taikhoan.ts `baoDangNhap`; `moi` = hồ sơ server còn trắng) · `chia_se` {kenh: luu_anh|anh|chu|copy,
  ket_qua} (anh-ket-qua.ts — mở hộp ≠ chia sẻ thật) · `cai_app_ket_qua` {dong_y|tu_choi|da_cai} · `cap_nhat_ota`
  {ket_qua: ok|loi|cu_qua, tu, den, giay}. Link mời mang `utm_source=moi_ban`, ảnh chia sẻ
  `utm_source=chia_se` — `page_location` lấy địa chỉ LÚC MỞ (`URL_DAU`) vì App.vue viết lại URL trước khi GA
  bật. Custom definitions đăng ký 17.11.2026: sự kiện ly_do giai_doan ma_dong loi kenh noi thong_diep nguon
  lan_dau moi tu den man_hinh van_dau_phien; chỉ số ms_toi_menu ms_tu_mo (ms).

## PHONG CÁCH CHỐT: 3D NỔI KHỐI (chủ dự án 18.10.2026: "chúng ta sẽ làm theo phong cách này")

- Mọi màn/thành phần mới làm theo đúng chất trang chủ Kẹo hiện tại: nút THẠCH nổi khối (đế dày, gradient
  sáng trên/đậm dưới, vệt sáng), icon 3D — ảnh Noto 3D (⭐🚀🌍, mặt thú 🐼🦊🐯🐸) hoặc SVG tự vẽ cùng chất
  (robot `public/img/robot.svg`). KHÔNG icon nét mảnh (lucide) trên ô thạch; gặp chỗ còn sót thì đề xuất thay.
- Icon trên ô phải KHÁC màu ô (bản đồ xanh trên ô xanh, tim hồng trên ô hồng đều bị chê) và đơn giản một khối.
- Vẫn mockup bằng ảnh chụp trang thật trước khi làm.
- **NỔI KHỐI XUYÊN SUỐT (11.11.2026, chủ dự án: "giữ ngôn ngữ giao diện nổi khối xuyên suốt")**: danh sách
  nợ `CHUA_XEP` trong `test/nut-co-vai.test.ts` đã về 0 — ĐỪNG thêm lại. `data-phang` chỉ cho thứ không phải
  nút chữ (chấm phân trang, nút vô hình, lá bài, công cụ debug). Dòng danh sách bấm được = `thach`; dòng
  chứa thông tin = `khay-nho khay-noi`. Mockup mới phải tự soát chỗ phẳng trước khi đưa duyệt.

## SKIN — LỚP ÁO TÁCH KHỎI BỐ CỤC (13.10.2026)

- Ba skin: **Kẹo** (mặc định, mockup B chủ dự án duyệt
  https://claude.ai/artifact/6NDRazvmMWRh5ErbZZmnLo) · **Gỗ** · **Neon** (giao diện cũ).
  Người chơi đổi ở menu → Giao diện; nhớ ở localStorage `mm.skin`; `?skin=go` thử nhanh.
  `lib/skin.ts` + `styles/skins/<id>.css` + tên `tb.skin.<id>` ở 12 từ điển;
  `test/skin.test.ts` canh đủ và canh MỌI selector trong file skin bắt đầu bằng
  `:root[data-skin='<id>']` (lọt ra là đổi giao diện của mọi skin).
- **TƯƠNG PHẢN CHỮ/NỀN LÀ LUẬT, CÓ MÁY ĐO** (14.10.2026, viên "Màn 2" chữ trắng trên
  nền trắng ở Neon + Đêm Sao, viên trắng mất hình trên ô trắng ở Kẹo Bông). Nền và chữ
  đi theo CẶP token (`--nhan-nen/chu`, `--chon-nen/chu`) — ĐỪNG ghép màu CỨNG với token
  (`background: #fff; color: var(--fg)`): token lật theo skin tối, màu cứng thì không.
  Ô gradient chữ trắng (`.g-*`) mọi điểm màu ≥ 3:1. Hai lớp canh: `test/tuong-phan.test.ts`
  (tĩnh: cặp token mọi skin, `.g-*`, chặn ghép cứng+token — đã kiểm ngược) và
  `pnpm do:tuong-phan [url]` (Chrome thật, 5 skin × sáng/tối, đo MỌI chữ đang hiện với
  nền trộn thật; < 2:1 là LỖI, dưới chuẩn WCAG là cảnh báo). Thêm skin / màu / màn mới là
  chạy cả hai, cộng `pnpm do:safari` (bóng/viền bị cắt trên iPhone). Máy đo không thấy nền ẢNH (scene) và chữ gradient — đếm "bỏ qua" riêng.
- Component KHÔNG viết màu/gradient tay: đọc token. Hai lớp tô chung `--nhan-nen/chu`
  (nút, viên nhấn) và `--chon-nen/chu` (ô đang chọn, người đang đi) — 25 chỗ viết tay
  gradient tím từng làm skin Kẹo lòi tím khắp nơi. Hình nền: `--nen-man` (body, neo
  cửa sổ) và `--canh` (vẽ theo khung #app — neo theo cửa sổ thì trên máy tính giữa
  cột trống trơn). Màn tạm dừng dùng `--canh, --nen-man`.
- **KẸO: MỘT MẶT LƯNG DUY NHẤT** (chủ dự án 17.10.2026, thay luật 16.10 "skin chỉ đổi màu nền"):
  lá bài thật — viền giấy trắng mảnh, nền xanh sâu, ngôi sao vàng giữa lá (KHÔNG chỉ vàng, KHÔNG lưới sọc — bỏ 18.10.2026;
  CÙNG một mặt lưng ở lá trong ván, quạt lá trang chủ VÀ huy hiệu danh hiệu `HuyHieu.vue`), mép
  dày 2 tầng + bóng đổ; GIỐNG HỆT quạt lá trang chủ (trừ vệt láng chéo: lặp cả bàn là "đau mắt").
  Hoạ tiết bốc theo ván (`::before` ở card-backs.css) bị TẮT cho Kẹo (`display: none`), không xoá —
  skin khác vẫn bốc 7 hoạ tiết × 4 màu (`HOA_TIET_TAT`/`BANG_MAU_TAT`). Mockup đã cân nhắc:
  https://claude.ai/artifact/EJiSPDoVwZeTS6K91sxtpv
- Font: Đêm Sao + Kẹo Bông dùng CHUNG font Kẹo (Grandstander 900 + Be Vietnam Pro) — Playfair/
  Quicksand bị chê xấu, đã gỡ khỏi `fonts.ts` (15.10.2026). Mặt máy ở bước mức máy nằm thẳng
  trên ô (không đĩa trắng): chống chìm bằng THỨ TỰ MÀU ô ở `BOT_CHOICES`.
- Gờ dày của Kẹo (4–5px) cần `overflow-clip-margin: 8px` ở lưới wizard, không thì ô hàng cuối cụt gờ.
- `cqw` trên CHÍNH `.card` tính theo cả bàn (container cha), không theo lá — gờ từng ra 15,6px.
- **NGƯỜI CHƠI CHỈ CÓ KẸO, SÁNG/TỐI** (chủ dự án 17.10.2026): menu dòng "Giao diện" = **Tự động
  (theo hệ điều hành, MẶC ĐỊNH) · Sáng · Tối** (`prefs.nen`; hiện cho Kẹo + Neon — `coNenToi`). Kẹo tối
  ở CUỐI `keo.css` (`[data-theme='dark']`: trời đêm, khay navy `--khay`, khối màu kẹo giữ nguyên).
  Skin khác (Neon, Gỗ, Đêm Sao, Kẹo Bông) KHÔNG XOÁ — chỉ chọn ở trang Debug; debug tắt là về Kẹo
  (`skinVeMacDinh`), trừ lượt mở có `?skin=` (công cụ đo). `dark` ở App là computed.
- **NGÔN NGỮ "THẠCH" CỦA KẸO** (17.10.2026, chủ dự án chọn mẫu B https://claude.ai/artifact/HqgEzKY4xZerA4VLvfBruX
  rồi đòi "một ngôn ngữ thiết kế chung"): KHÔNG viền mực đen nữa. Ba vai, khối cuối `keo.css`: (1) THẠCH MÀU
  (bấm để làm) — gradient + mép & đế dày CÙNG MÀU, bộ biến `--c1..c4` + `--cc` màu chữ; MÀU SÁNG (vàng,
  chanh) CHỮ ĐẬM, không chữ trắng ("đau mắt"); (2) THẠCH TRẮNG (nút phụ) `--t1..t3`; (3) KHAY (chứa) `--k-*`.
  Thêm thứ mới = xếp vào một vai, đừng tô riêng. **CODE (17.10.2026):** `keo.css` = token + nền + trang
  chủ; `keo-thach.css` = MỌI nút/khung (gắn lớp trong component: `thach` [+ `th-xanh|vang|do|hong|troi|tim|
  ngoc|chanh|cam`] [+ `th-to|th-nho`] [+ `th-chon`, `th-chon-xanh|do`] · `khay` · `khay-nho` [`khay-noi`];
  `.btn/.btn-primary/.option/.seg-btn/.neon.g-*` là bí danh sẵn); `keo-la.css` = lá bài. Biến ở `:where()`
  (đè được), luật vẽ ở `:is()` (thắng `!important` cũ). `test/nut-co-vai.test.ts`: mọi `<button>` phải có
  vai, `data-phang` (cố ý phẳng) hoặc nằm trong danh sách nợ `CHUA_XEP` — nút mới quên vai là đỏ. Bóng VỪA PHẢI (chủ dự án đã bảo giảm), vệt bóng bầu dục CHỈ
  ở ô định danh to, không ở nút thấp (đè chữ). Quạt lá trang chủ là LÁ BÀI THẬT (mỏng, viền giấy trắng
  mảnh, khung chỉ vàng, bóng mềm) — đế dày kiểu nút làm lá "không thật". Icon ô trang chủ: Noto 3D 🗺️🚀🌍
  (danh sách trong `tools/tai-noto3d.mjs`, thiếu là công cụ XOÁ file) + robot TỰ VẼ `public/img/robot.svg`.
- **SAO 3D MẬP — MỘT HÌNH** (chủ dự án duyệt 19.10.2026, mockup https://claude.ai/artifact/QGjbKTYhVnNaK2NZFMVvMR):
  `public/img/sao-3d.svg` là bản gốc; `keo-la.css` giữ bản chép data URL (`--sao-3d`) cho mặt lưng trong ván +
  quạt lá (data URL để khung đầu đã có hình, kể cả không mạng); HuyHieu.vue + lá bài nhỏ ở TopBar dùng file/biến
  đó. Đổi sao = đổi CẢ file lẫn data URL. Viên danh hiệu trên thanh trên: lá bài nhỏ (không 🏅), vệt sáng quét
  mỗi 3,5s, ĐỨNG YÊN trong ván (`dungYen` = `screen !== 'menu'`).
  **SAO ĐÁNH GIÁ CHIẾN DỊCH CŨNG LÀ SAO 3D** (mockup duyệt 21.10.2026 https://claude.ai/artifact/CxyanoNppd8YkUau73Xj7u):
  KHÔNG còn ký tự ★/☆ — mọi chỗ vẽ sao (HUD, bảng kết quả, dòng mốc, bản đồ, dự phòng HuyHieu) qua `Sao3D.vue`
  (`loai`: sang · tat · sao4; `song` = vệt sáng lướt, chỉ ở chỗ ít ngôi, KHÔNG ở bản đồ 60 ô). Ba file cùng khuôn:
  `sao-3d.svg` · `sao-3d-tat.svg` (xám xanh) · `sao-3d-4.svg` (cầu vồng, thay lớp `.sao4` cũ). ⭐🌟 Noto 3D (icon ô,
  danh hiệu) và ⭐ trong bộ hình mặt bài thì GIỮ.
- **MÀN DANH HIỆU = ALBUM THẺ** (mockup A duyệt 19.10.2026 https://claude.ai/artifact/2SBFXNhJQgs9EAk9cyjtMd):
  khối tổng vàng (số lớn + đếm bậc vàng/bạc/đồng bằng đồng xu màu `MAU_BAC`) · ngăn "Đã có" ĐỨNG TRƯỚC và mở sẵn
  (chưa có gì thì mở "Chưa có") · lưới 3 cột: đã có = thẻ ngửa nền kẹo vàng (KHÔNG `khay-nho` — Kẹo tối đè thành
  navy), vệt sáng lệch nhịp; chưa có = thẻ úp + gợi ý + tiến độ + nút (nút xuống 2 dòng được: "Nächstes Ziel").
  Đếm bậc dùng lớp `o-bac`, KHÔNG `.chip` (toàn cục).
- **TÍNH NĂNG ẨN: CHẠM MẶT TRỜI / MẶT TRĂNG = ĐỔI SÁNG ↔ TỐI** (chủ dự án 18.10.2026): nút VÔ HÌNH
  `.nut-troi` (MenuScreen, Teleport ra #app) trùng tâm `87%` / `--tam-troi` của nền Kẹo; CHỈ ở trang chủ
  (bước khác panel phủ lên, nút sẽ cướp chạm). Đổi chỗ mặt trời trong keo.css là đổi theo ở đây.
  `--tam-troi` có cộng `env(safe-area-inset-top)` — trong app khung trải lên dải trạng thái.
- **CÔNG TẮC RUNG TRỞ LẠI** (17.10.2026, bỏ 14.10.2026): `prefs.rung`, ẩn khi máy không rung được.
- Lá đã ghép GIỮ RÕ NÉT (viền xanh trong) — phủ mờ/opacity đã bị chê hai lần.
- Trang chủ (bước `players`): quạt lá có trần 420px + cụm canh giữa dọc (máy tính
  cột cao). Icon bay lơ lửng (`IconBay.vue`) CHỈ ở màn menu, không có trong ván.
- HUD gọn: nút thoát · viên số có icon (chỉ hiện thứ đang có nghĩa) · nút ⏸ · vạch
  tiến độ cặp. TẠM DỪNG (`tamDungVan`/`chayTiepVan` ở engine, chỉ ván offline): dời
  MỌI mốc tuyệt đối khi chạy tiếp, không nhận nước đi, lưu trong snapshot; tự dừng
  khi rời trang (`visibilitychange`). Màn dừng phủ KÍN #app bằng nền đặc — lớp kính mờ
  để lộ bàn nhoè đã bị chê "thiếu chuyên nghiệp".

## Hướng thiết kế đã chốt: C · Arcade neon

- **Màn định danh** (mỗi ô một thứ khác nhau — cách chơi, chế độ, entry
  online): ô gradient MÀU RIÊNG luôn bật, chữ/icon trắng (class
  `.neon .g-*` trong global.css).
- Viền trắng "đang chọn" (`aria-pressed`/`aria-checked`) CHỈ dùng cho ô thật sự
  có trạng thái bật/tắt (theme, cỡ bàn). Bước nào **bấm là đi luôn** (số người,
  mức bot, chế độ) thì KHÔNG gắn: ở đó không có gì để bật/tắt, mà giá trị nhớ từ
  lần trước lại làm một ô sáng viền ngay khi vừa vào bước — người chơi đọc ra
  thành "nút bị dính trạng thái active". Có test chặn.
- **Màn cấu hình** (lưới, theme): ô nền tối; Ô ĐƯỢC CHỌN bùng gradient
  tím + glow (`aria-checked/pressed` + `:not(.neon)`).
- **CẤP CHỈ CÒN LÀ ĐỘ KHÓ TRONG CHIẾN DỊCH.** Ngoài Chiến dịch, bước đầu là
  chọn SỐ THẺ (`SizeGrid.vue`, 12 cỡ trong `BOARD_SIZES`, 4→88 thẻ), không phải bản đồ 50
  cấp: ở đó cấp chỉ quyết định cỡ bàn, còn độ khó nằm ở năm tuỳ chọn. Giá trị
  phát ra vẫn là một số CẤP hợp lệ (cấp đầu tiên của mỗi cỡ) để engine, server
  và khoá lưu kỷ lục không phải đổi — mỗi cỡ bàn một khoá. Thời gian gốc ngoài
  Chiến dịch là `baseTimeLimit = cặp×9`, KHÔNG dùng `levelSpec().timeLimit`
  (con số đó còn trừ 2 giây mỗi cấp, là cách Chiến dịch siết dần).
- **Mặc định năm tuỳ chọn = MỨC 0 cả năm** (bàn trơn, thuần trí nhớ). Người chơi
  tự bật thứ mình muốn và lựa chọn đó được LƯU (`prefs.options`), nên mặc định
  chỉ áp cho người chơi mới. Test nào cần một luật cụ thể phải khai rõ cả năm
  hàng, đừng dựa vào mặc định — nó đã đổi hai lần.
- **CHIẾN DỊCH = 60 MÀN, SỐ MÀN THEO ĐỘ SÂU CỠ BÀN, MỖI MÀN MỘT LUẬT** (14.10.2026 12 cỡ × 5; 27.10.2026
  chủ dự án chê bản "5 màn mỗi cỡ, mỗi màn một luật" là VIỂN VÔNG — bàn 4 thẻ lặp 5 lần, tim nhiều tới mức
  không ai thua; đo lại: người khá thắng 98–100% MỌI màn). Nay `LUAT_THEO_CO` (campaign.ts): 4 thẻ 1 màn ·
  6 thẻ 2 · 12 thẻ 4 · 16, 20 thẻ 5 · 24→72 thẻ 6 · 88 thẻ 7; mỗi cỡ mở đầu bằng màn TRƠN, rồi các luật
  xem trước · xáo thẻ · tim · thẻ đặc biệt · nhanh, kết bằng TRÙM 👑 (≥2 luật). Tim CHỈ ở 16–42 thẻ (≤12
  tim, test canh): bàn nhỏ không ai quên đủ để mất tim, bàn to người khá quên 30–50 lần. Bàn 4–6 thẻ
  KHÔNG có tim/xáo/thẻ đặc biệt (không quên nổi lần nào). Thẻ đặc biệt CHỈ ở màn có luật đó. MỌI CON SỐ
  (giờ, tim, mốc sao) là BẢNG ĐO `DO_MAN`, SINH bằng `DO_CD=1 pnpm --filter @mm/engine exec vitest run
  test/do-chien-dich.test.ts -t "sinh bảng"` rồi dán vào — KHÔNG sửa tay; `-t "kiểm bảng"` in tỉ lệ qua
  màn với đồng hồ + tim thật. Mô hình đã chỉnh theo bảng `gio`/`sao` đo người thật (nghĩ 1,25 giây/lá);
  xem trước chỉ đọng ~8 lá (trí nhớ ngắn hạn); giờ đặt đã trừ +2 giây/cặp (MATCH_TIME_BONUS_MS) trừ bàn
  ≤3 cặp và màn trơn. Đích người khá: trơn ~100% · một luật 85–100% · nhanh/trùm 70–90%. Chặng = 15 màn,
  một cỡ có thể vắt qua hai chặng (hàng lưới không còn = cỡ bàn). Icon + chữ luật ở `lib/luat-man.ts`
  (CÙNG icon năm tuỳ chọn); bản đồ: nhãn góc dưới phải, vương miện màn trùm, chú giải; bước theme: khung
  "Luật màn này". HUD Chiến dịch có sao + tim thì BỎ viên điểm (`hangChat`) — không vừa iPhone.
  SAO = số lần QUÊN (`quen`: lật sai khi lá cùng cặp đã lộ, cùng điều kiện mất mạng),
  KHÔNG đếm mọi lần sai (lật hai lá chưa mở là dò) và KHÔNG theo thời gian. Mốc [2★,3★]
  là bảng đo `sao` trong BOARDS. Ngôi sao THỨ 4 (`summary.hoanHao`, `hh` trong tiến
  độ) = thắng không quên lần nào, vẽ bằng lớp `.sao4` (cầu vồng) ở global.css. Mốc
  hiện TRƯỚC ván (dòng ở bước theme), TRONG ván (viên sao HUD — KHÔNG con số từ 17.10.2026: ngôi sắp mất NHẤP NHÁY; số bị đọc nhầm thành mạng, nguyên tắc "em bé nhìn cũng hiểu") và SAU ván, viết bằng
  dấu "<" (chủ dự án chê "≤" và câu lủng củng). `campaignSpec`
  cho màn Chiến dịch; `levelSpec`/`boardForLevel` là thang KHOÁ CỠ BÀN 1..`LEVEL_KEYS`
  (50) ĐÓNG BĂNG — khoá kỷ lục `mode:L<cấp>`, `level` online, app cũ trong store đều
  dùng số đó. Đừng ghi màn Chiến dịch vào `prefs.level`; `store.unlockedLevel()` chỉ
  đọc Chiến dịch, `unlockedKey()` cho chế độ thường.
- **THẺ ĐẶC BIỆT KHÔNG ĐƯỢC KÍCH HOẠT VÔ NGHĨA** (16.10.2026): Bom/Úp mà chưa cặp nào mở,
  Tráo đổi mà chưa thẻ nào từng lộ → ĐỂ DÀNH (`powerUsed = false`, huy hiệu còn trên mặt thẻ,
  lần lật sau mới chạy). Tráo: ≥2 thẻ đã lộ thì tráo giữa chúng, đúng 1 thì tráo nó với một
  thẻ úp. Bản trước cố ý tráo cả thẻ chưa mở — đã bỏ, đừng dựng lại.
- Chuyển bước wizard chỉ MỜ DẦN, không trượt ngang (chủ dự án chê "kéo ngang như chuyển trang").
  LÙI BẰNG BACK / VUỐT thì KHÔNG mờ (`dangLuiBack` ở useBackGuard → hiệu ứng `tuc-thi`): Safari iPhone vuốt lùi
  hiện ảnh chụp trang trước rồi mới trả trang thật, có hiệu ứng là nháy ảnh chụp → màn cũ → màn đích (28.10.2026).
  Đi về/ra trang chủ thì CẢ KHUNG mờ theo (`khungMo`), không chỉ thân bước — khung trắng bật/tắt đột ngột là nháy.
- **KHÔNG CÒN "CHẾ ĐỘ".** Bốn chế độ cũ là bốn tổ hợp cờ của cùng một engine,
  nay là năm tuỳ chọn bàn chơi (`packages/engine/src/options.ts`): thời gian ·
  số mạng · xem trước · xáo thẻ · thẻ đặc biệt, mỗi cái 4 mức 0..3. Chiến dịch
  KHÔNG đi qua đó — nó là hành trình 50 màn có luật riêng từng màn.
  `mode` chỉ còn là KHOÁ LƯU kỷ lục/tiến độ, không còn luật chơi nào đọc nó.
- Năm màu cũ theo sang năm tuỳ chọn (icon `<OptionIcon>`): thời gian g-amber ·
  mạng g-red · xem trước g-teal · xáo thẻ tím · thẻ đặc biệt g-blue; Chiến dịch
  giữ g-violet. Nhánh người chơi: solo xanh / local hồng / online cyan.
  Gradient của icon khai báo MỘT LẦN ở `IconDefs.vue` — id gradient là toàn cục,
  mount nhiều bản là mọi icon lấy chung một màu.
- Trạng thái chọn đổi màu TỨC THÌ (không transition màu — chỉ hover
  desktop mới transition transform/shadow).

## Kiến trúc

- **TÁCH CODE (29.11.2026, chủ dự án: "file cập nhật lớn quá"):** file JS chính 857 → ~470 KB. (1) Màn/hộp thoại chỉ mở khi bấm
  (Online, Tìm Thẻ, Mưa Thẻ, Chỉ số, Premium, Debug, Danh hiệu, Bảng xếp hạng, Luật chơi, Hồ sơ, Báo lỗi, chọn nền/nhạc/huy hiệu…)
  là `defineAsyncComponent` ở App.vue — THÊM màn mới hiếm dùng thì làm y vậy, đừng `import X from` tĩnh (kéo về file chính).
  (2) TẦNG file (vite.config `manualChunks`): `vendor` = Vue + lucide (gần như không đổi) · `engine` = packages/engine · `chu-vi` =
  locales/vi.ts · `lib` = lib/ + composables/ CHỈ module nạp ngay (dò chuỗi import tĩnh tới entry — module chỉ màn tách dùng thì
  để Rollup xếp, không kéo về) · còn lại = file chính (giao diện, ~190 KB). `lib` KHÔNG được import component .vue (chỉ
  `import type`) — import thật là thành vòng lib ↔ file chính, lỗi thứ tự khởi tạo (trắng màn). Kiểm: lib chỉ import tĩnh
  chu-vi/engine/vendor. (3) Thư viện QR nạp
  lúc vẽ. (4) App.vue chỉ cần `maPhongDangDo` → nằm ở lib/phien-online.ts (đừng import composables/useOnlineRoom từ App: kéo
  95 KB code online). (5) Nạp file tách hỏng → `vite:preloadError` (main.ts) tải lại trang MỘT lần (chặn lặp 30 s). Test App:
  `flush()` chờ `vi.dynamicImportSettled()`. Kiểm: scratchpad khoi-tach.mjs (mọi màn tách, có/không mạng).
- **OTA không hạ cấp + bản thử TestFlight:** gói server cũ hơn `__APP_VERSION__` thì bỏ qua (lib/ota.ts). Bản thử từ nhánh:
  `gh workflow run mobile.yml --ref <nhánh> -f phat_hanh=true -f chi_ios=true -f ban_thu=true` — chỉ iOS/TestFlight, app thử
  TẮT OTA (`VITE_TAT_OTA=1`) nên phiên khác phát hành main cũng không đè.
- `packages/engine`: luật chơi TS thuần, **tất định** — cấm `Date.now()` /
  `Math.random()` (có test grep chặn); mọi thời điểm qua tham số `now`, mọi
  ngẫu nhiên qua `seed`. Server (Durable Object) và client chạy CHUNG engine.
- `apps/web`: Vue 3 + Vite. Engine không nằm trong `reactive()` — UI giữ
  `shallowRef` + số đếm `rev`, computed trả về BẢN SAO (Vue 3.4 không lan
  truyền khi computed trả cùng reference).
- `apps/server`: Cloudflare Worker + RoomDO (WebSocket Hibernation), 1 phòng
  = 1 DO, server-authoritative: client chỉ gửi `{t:'flip'}`, payload không
  bao giờ chứa thẻ úp (NF-04). Wrangler PHẢI v4.
- Trạng thái lên URL: `?playing=1` (ván dở, ruột trong sessionStorage bằng
  `engine.snapshot()`), `?room=CODE`, `?online=1`, `?w=<bước wizard>` —
  F5 không mất chỗ đứng; logo về trang chủ thì lau sạch URL (chủ đích).
  MenuScreen chỉ được đụng param `w`; App giữ phần còn lại.
- **CHẶN TÊN BẬY (28.11.2026, chủ dự án: "chặn những cái tên bất lịch sự… tránh hiển thị lên bảng xếp hạng")** — engine
  `ten-xau.ts` (`laTenXau`, `tenAnToan` → "***"), test `packages/engine/test/ten-xau.test.ts`. Server che LÚC TRẢ RA ở bảng xếp
  hạng (taikhoan `dongCongKhai` — che cả tên cũ trong DB), lúc VÀO PHÒNG / đổi tên (room.ts), ở sảnh (sanh.ts `tenSach`); app
  không cho lưu tên bậy ở HoSoDialog (`hs.tenXau`). Từ dài đặc trưng dò ở bất kỳ đâu; từ ngắn dễ trùng tên thật ("lon" trong
  "Long") chỉ chặn khi đứng riêng và viết KHÔNG dấu; tiếng Việt có dấu so đúng dấu ("các" ≠ "cặc"). Thêm từ = thêm vào danh sách
  + ca test; chặn oan tên người tệ hơn lọt một từ hiếm.
- **KHUNG ONLINE DÙNG CHUNG — MỌI KIỂU CHƠI ONLINE PHẢI DỰNG TRÊN NÓ (28.11.2026, chủ dự án: "tại sao chúng ta cứ có sự
  khác biệt giữa màn chơi này và màn thường… phải làm cơ chế để tái sử dụng, vì sau này có thể làm ra các thể loại chơi
  khác")**. Tìm Thẻ online từng tự dựng khung → thiếu báo mất mạng, bong bóng chat sai chỗ, đếm ngược không lớp phủ.
  · `components/KhungOnline.vue`: dòng "đang vào lại" / nước bấm không tới server, dải báo trên bàn với EmojiBlast + LoiNoi,
    đếm ngược vào ván (DemNguocPhu, `diTruoc` = "X đi trước"), dòng mạng của mình mất hẳn, thanh emoji + chừa chỗ. Kiểu chơi
    cắm `#hud`, `#nguoi`, `#bao`, bàn (mặc định), `#ket`.
  · `components/DaiNguoiChoi.vue`: hàng người chơi (chip 44px, nhãn mất mạng/đã rời, chấm mạng, tỷ số loạt, dải gọn ≥5 người
    + bảng đầy đủ, `data-chip-for`) — tách NGUYÊN VĂN từ OnlineGame, số đo trước/sau khớp từng pixel. Người chơi về dạng
    `NguoiDai`; phần riêng qua khe `#mat`, `#sau`, `lopChip`; `coLuot=false` = không có lượt (mọi chip ngang nhau).
  · `HudBar` có khe `#giua` (viên số của kiểu chơi; `:slotted(.vien)` cho viên cắm vào trông y hệt) — nút thoát, chip người
    xem, vạch tiến độ dùng chung.
  · Kiểu chơi MỚI: viết bàn + phần riêng, cắm vào khe. Thứ gì CHUNG mọi kiểu (báo mạng, chat, đếm ngược, người xem…) thì
    thêm vào khung, KHÔNG chép vào từng màn. Test đọc mã (diem-trong-chip, chip-cao-co-dinh, player-strip…) trỏ vào DaiNguoiChoi.

## Kích thước để TEST và VẼ MOCKUP

- **Dùng VÙNG WEB, không phải kích thước màn hình.** Người chơi mở game trong
  trình duyệt điện thoại, nên phải trừ thanh địa chỉ (trên) và thanh công cụ
  (dưới) của Safari/Chrome. Lấy 932px cho iPhone 15 Pro Max là tự cho mình thừa
  gần 200px không có thật — rồi mọi phép đo "không scroll" đều sai theo.

  | máy | màn hình | **vùng web (dùng cái này)** |
  |---|---|---|
  | iPhone SE (nhỏ nhất còn phải đỡ) | 375 × 667 | **375 × 553** |
  | iPhone 14 / 15 | 390 × 844 | **390 × 664** |
  | iPhone 15 Pro Max | 430 × 932 | **430 × 745** |

  Ba con số vùng web trên là mức thanh địa chỉ ĐANG HIỆN — trạng thái xấu nhất,
  và là trạng thái người chơi thấy khi vừa mở trang. Cuộn xuống thì thanh thu
  lại và cao thêm ~85px, nhưng đừng thiết kế dựa vào đó: màn phòng chờ và màn
  chơi vốn KHÔNG SCROLL nên thanh không bao giờ tự thu.

- **CHỖ TRỐNG CỦA BÀN THẺ — SỐ ĐO TỪ ẢNH VÁN THẬT, ĐỪNG ƯỚC LƯỢNG.**
  Khung bàn khi chơi ONLINE (đã trừ header, HUD, dải người chơi, khung chat,
  đệm, vùng an toàn): **351×308 (SE) · 366×419 (iPhone 14) · 406×500 (Pro Max)**
  — xem `AREAS` trong `apps/web/test/board-fit.test.ts`. Chơi MỘT MÌNH thì cộng
  thêm 44px (không có khung chat). Bộ số cũ (510/618/700) cao hơn thực tế tới
  200px, nên mọi phép canh "lấp đủ bề rộng" từng luôn xanh trong khi bàn thật
  hụt — nó đo một cái máy không tồn tại. Suy ra từ ảnh chụp: bàn 88 thẻ trên
  Pro Max đo được 362×495 CSS px, khớp đúng `availH ≈ 500`.
- **BÀN BỊ CHẶN BỞI CHIỀU CAO, NÊN MẤT CHIỀU CAO LÀ MẤT BỀ RỘNG.** Mỗi px lấy
  của bàn (dải người chơi cao thêm, nút emoji cao thêm) biến thành hai dải
  trống hai bên — người chơi nhìn ra ngay: "có khung chat thì hở hai bên, chơi
  một mình thì không". Vì thế lá bài được nở NGANG QUÁ HÌNH VUÔNG: trần tỉ lệ
  `MAX_ASPECT` = 1,25 cho MỌI cỡ bàn (06.10.2026 — trước đó bàn <42 thẻ giữ
  trần vuông, và chủ dự án gửi ảnh bàn 24 thẻ đấu máy trên Pro Max hở 25px mỗi
  bên: 2×3 / 3×4 / 4×6 đều kẹt ở trần vuông, chỉ lấp 80–90%). Lá 4×6 nay 97×85,
  dáng 5:4 vẫn là lá bài. Nới trần còn CỨU NGƯỠNG CHẠM (42 thẻ trên SE:
  38,8px → 48,6px).
- **CHIP NGƯỜI CHƠI CAO CỐ ĐỊNH 44px** (`.player` ở PlayerStrip, `.pchip` ở
  DaiNguoiChoi — hàng người chơi online dùng chung). Chip đang đi (viên điểm 19px) cao 46px còn chip chờ 40px; lúc
  chuyển lượt chip mới còn hẹp trong 220ms transition nên container query hạ
  viên điểm → dải 48,5→45,5px → ResizeObserver đo lại → bàn 356→358→356px, đúng
  "bàn đổi kích thước xíu khi chuyển lượt" người chơi báo (đo trên Pro Max, bàn
  3 người). Khoá chiều cao thì nội dung chip ra sao cũng không chạm tới bàn.
  `test/chip-cao-co-dinh.test.ts` canh.
- **CHIP KHÔNG VỠ — BA LỚP** (17.10.2026, chủ dự án: điểm hàng nghìn làm chip online vỡ, "có cơ chế
  nào chống vỡ không"): (1) điểm trên chip in bằng `numGon` — TỐI ĐA 4 ký tự (980 · 1,2k · 12k),
  làm tròn XUỐNG, số đầy đủ ở `title` + bảng ☰ + bảng kết quả; (2) điểm không co, tên co trước; chip
  người đang đi `flex-grow: 2`, tên 12px; bàn ≥3 người (lớp `dong`, gắn bằng Vue — KHÔNG `:has()`)
  chip chờ chỉ còn avatar + điểm, bề ngang ĐẶT TAY 70px (không `auto`: `container-type` làm nó co về
  0); chấm mạng là huy hiệu ở góc avatar, không chiếm hàng; (3) `pnpm do:chip` (WebKit, phòng thật 2/3/4
  người × 3 khổ iPhone, tên 16 ký tự, điểm "9,9k"/"99k") — đỏ khi điểm bị cắt / chip lòi / tên người
  đang đi < 12px. Thêm gì vào chip là chạy nó. `test/diem-trong-chip.test.ts` canh phần tĩnh. `pnpm do:chip --tim`
  (28.11.2026) đo phòng Tìm Thẻ: viên giây / "+điểm" ở mọi chip + một người MẤT MẠNG thật (tắt tiến trình người giả).
- **ĐIỂM = ĐỒNG XU, SAO = ĐÁNH GIÁ** (17.10.2026): `DongXu.vue` (xu dày 3D, mẫu D chủ dự án chọn — mẫu B
  trơn bị thay cùng ngày) ở HUD, thanh trên, bảng kết quả. Ngôi sao chỉ còn cho sao Chiến dịch — hai thứ cùng hình sao
  là người chơi đọc lẫn (người thử báo). Viên tổng điểm ở thanh trên nền TRẮNG (panel) — nền vàng
  nuốt mất xu vàng.

## LÀM VIỆC NHANH — đọc trước (rút từ 14.10.2026)

- **Chủ dự án thử trên APP (TestFlight / Play internal), không phải Safari.** Deploy web
  KHÔNG tới tay họ: sửa giao diện họ báo từ điện thoại xong là phải ra bản app
  (skill `phat-hanh-app`). Báo "xong" thì nói rõ web có rồi, app có từ build số mấy.
- **BẢN NATIVE CHỈ RA KHI CẦN** (27.11.2026, thay quy tắc 25.10 "đẩy main là tự ra bản app"): `mobile.yml` CHỈ chạy
  khi đẩy tag `app-v*` hoặc chạy tay — đẩy main/develop KHÔNG dựng app nữa (hàng chục bản/ngày làm Google Play báo
  "Daily save quota exceeded"). Thay đổi web tới người chơi bằng OTA. Ra bản app (khi đổi native, cần nộp store, hoặc chủ dự
  án muốn thử trên TestFlight): skill `phat-hanh-app`, hoặc
  `gh workflow run mobile.yml --ref main -f phat_hanh=true`
  (cùng phiên bản, chỉ thêm build). Build phát hành có nhóm concurrency riêng nên đẩy
  `main` không huỷ nó nữa. Soát log iOS: `Upload succeeded` + dòng `Z Authority=Apple
  Distribution` (grep trần dính cả dòng lệnh trong script). Android tự lên Play
  internal ở trạng thái `completed` (biến repo `PLAY_RELEASE_STATUS`).
- **MỖI BẢN MỘT SỐ MỚI (07.11.2026)**: 1.3.0 đã công khai cả hai store, giờ là 1.4.x và chủ
  dự án muốn số tăng theo từng bản: 1.4.1 → 1.4.2…, KHÔNG giữ mãi một số như 1.3.0. Giao hàng có
  đổi app (web/engine) thì chạy `pnpm ban:tang` TRƯỚC khi commit (bước 2 bên dưới). Android và
  iOS cùng hiện số đó (bỏ đuôi `.<build>` kiểu 1.3.0.362). Nâng số giữa (1.5.0) thì sửa tay.
  Apple không nhận thêm build cho phiên bản đã công khai, nên số chỉ được tăng. `minNative`
  (`apps/web/ota.json`) GIỮ `1.3.0` chừng nào chưa đổi phần native — app cũ vẫn nhận gói OTA.
- **TRANG DANH HIỆU LÀM LẠI (09.11.2026, mockup duyệt: https://claude.ai/artifact/S6iPWAV8MkwtHe22t58qPf)**:
  huy chương tròn `HuyChuong.vue` (biểu tượng riêng + vòng màu bậc MAU_BAC; chưa có = mờ xám, đang dở
  = vòng tiến độ xanh) thay lá bài úp (`DanhHieu.vue` đã xoá; `HuyHieu.vue` vẫn dùng cho cảnh mở khoá
  MoKhoaFx). "Sắp đạt" = 3 danh hiệu gần xong nhất; lọc Tất cả · Đã có · Chưa có (mặc định Tất cả);
  KHÔNG nút trong lưới — chạm huy chương mở tờ chi tiết có MỘT nút "Chinh phục". Màn Tài khoản: nút
  Google/Apple/Danh hiệu đều là `.thach` (Apple = thạch đen qua biến --b1..--b4, giữ màu hãng).
- **BÁO LỖI / GÓP Ý (28.11.2026, mockup duyệt https://claude.ai/artifact/QUH5duZnNP6ZJ7kS8Q78BJ)**: hàng riêng trong menu dưới
  "Luật chơi | Cập nhật" → `BaoLoiDialog.vue` (chạm là xong: loại · ở đâu chọn sẵn theo màn vừa rời `ghiManGanNhat` · ô vấn đề;
  chữ/ảnh/email không bắt buộc). `lib/bao-loi.ts` gửi kèm máy (`@capacitor/device` — app cũ chưa có plugin thì đoán từ UA),
  màn hình, bản app/OTA, lỗi JS gần đây, nhật ký máy; KHÔNG tên. Server `apps/node-server/src/baoloi.ts` (bảng `bug_reports`,
  5 thư/giờ/máy/IP) → admin tab Kỹ thuật + API quản trị `/api/quantri/baoloi*` + MCP `bao_loi`. Class chip trong hộp là
  `bl-chip`/`bl-chips` — `.chip`/`.chips` trùng kiểu toàn cục của app (đã vỡ khuôn thành ô to 2 cột).
- **CHẶNG 5 · HUYỀN THOẠI (28.11.2026, duyệt: https://claude.ai/artifact/NGggJULz2V8nijpGAAta4Q)**: màn 61–75 =
  `HUYEN_THOAI` nối sau `LUAT_THEO_CO` (`MAN_GOC` = 60), chỉ bàn 42–88, 2–4 luật/màn; DO_MAN 61–75 SINH bằng `DO_CD=1`
  (nhánh `ht`: giờ p60, có tim p70). Vương miện = `laManChot` (màn cuối mỗi cỡ bàn: 63/67/71/75), KHÔNG theo `luat === 'trum'`.
  Danh hiệu campaign-65/70/75 tự sinh + `huyen-thoai` (3★ cả 15). Store vẫn ghi 60 màn tới lần nộp mô tả sau.
- **CHẶNG 6 · THẦN THOẠI (03.12.2026, duyệt: https://claude.ai/artifact/41sXkLSkK9AKGFio5bKdoW)**: màn 76–90 = `THAN_THOAI`
  (`MAN_THAN_THOAI` = 76), chỉ bàn 72/88, 3–5 luật/màn, màn 90 đủ 5. TIM TRÊN BÀN LỚN lần đầu — engine chỉ trừ tim khi lật sai
  lá ĐÃ THẤY (`avoidable`), nên đoán mò đầu ván không mất tim; số tim = quên p55 + 1 của người khá (≥ mốc 2★, test canh).
  DO_MAN 76–90 SINH bằng `DO_CD=1 TU_MAN=76` (nhánh `tt`: giờ p25, có tim p30; màn 90 giờ p20 tim p50 — cùng luật màn 89 nên
  phải chặt hơn). BẪY: phân vị KHÔNG phải tỉ lệ qua — đồng hồ cộng giờ mỗi cặp, p45/p55 đo ra khá qua 50–69%; luôn chạy test
  "kiểm bảng" (đo 03.12: khá qua 25–53%, màn 90 = 25%). Vương miện 80/85/90 (`laManChot` nhánh ≥76: mỗi màn thứ 5). Lần đầu
  thắng màn 75 → `ThanThoaiDialog` trên bảng kết quả (xét TRƯỚC `saveLevel`), "Vào chặng 6" → bản đồ (`menuRef.di('chienDich')`);
  GA/OpenPanel `mo_khoa_than_thoai` {chon: vao|de_sau}. Danh hiệu `than-thoai` (3★ cả 15) + campaign-80/85/90; `huyen-thoai`
  nay chỉ đếm 61–75. Trang web + llms.txt ghi 90 màn; store vẫn 75 tới lần nộp mô tả sau.
- **CHIẾN DỊCH TÌM THẺ (đợt 3, 28.11.2026, duyệt: https://claude.ai/artifact/BZWf4m2Ma6Tp6rGvnBWJrV)**: `lib/chien-dich-tim.ts`
  (30 màn `MAN_TIM`, 3 chặng × 10, trùm 10/20/30 luôn có máy). Sao theo lượt đúng ★3 ★★4 ★★★5 (ván 5 lượt); qua = ≥1★ và thắng máy nếu có.
  Tiến độ `Save.timCD` (RIÊNG với `levels` — đừng gộp, `unlockedKey` đếm mọi mode ≠ campaign). Bản đồ `LevelMapTim.vue`, thanh
  Lật cặp | Tìm Thẻ ở bước level của Chiến dịch (nhớ `mm.kieuCD`). TimThe nhận prop `man`: tờ Trước khi chơi, ResultDialog
  `ghiChuSao`, `man-tiep`. Danh hiệu `tim-cd-10/20/30`, `tim-cd-sao` (90 sao). Tiến độ CHƯA đồng bộ tài khoản.
- **DANH HIỆU TÌM THẺ (đợt 2, 28.11.2026, duyệt: https://claude.ai/artifact/UhxJouPLavdDiTTfNGqiFp)**: nhóm `tim-the`
  (+23 → 186 cố định): `earnedTim()` theo ván (gọi ở App `xongTimThe` + OnlineTimThe), bộ đếm `timVan/timDung/timOnline`
  trong `boDem` (`ghiVanBoDem({tim})`), mốc động tim-dung +1000, tim-van +250, tim-online +25. Bàn ≤4 thẻ không tính
  Chớp nhoáng / Mắt máy; Mắt máy chỉ ván offline. Test `danh-hieu-tim-the.test.ts`.
- **DANH HIỆU MỐC DÀY + MỐC ĐỘNG (28.11.2026, duyệt: https://claude.ai/artifact/6tJfDC3maNVgB9DQmpxaa3)**:
  93 → 163 danh hiệu cố định (dãy `DAY_*` trong lib/achievements; id cũ score-10k/100k/1m/10m giữ nguyên qua
  `DIEM_CU`), bậc theo ngưỡng từng dãy `NGUONG`. Mốc ĐỘNG không trần `DAY_DONG` (xu +100k, thắng +100,
  online/máy/hoàn hảo +25, ngày chơi +30, ván +250): id dạng `score-<n>` dựng lại bằng `mocDong(id)` (sai bước
  hoặc trùng mốc cố định → undefined), `chenMocDong` xen ô đã đạt + MỘT ô kế tiếp vào bảng. Bộ đếm mới
  `hoanHao`/`soNgay` trong bản lưu (soNgay mở bù từ chuoiMax). Server giữ tối đa 128 id (`taikhoan.ts`).
- **ĐĂNG NHẬP GOOGLE TRONG APP (bản native 1.5.0, 09.11.2026)**: Google Cloud dự án `lat-the-nkien`
  có 3 client OAuth: web (GOOGLE_CLIENT_ID), iOS `…-lfla0jfjm3kllm8t67uk2u60aqou08l5` (URL scheme đảo
  ngược ở `ios/App/App/Info.plist`), Android (gói `com.cozypi.flipmatch` + SHA-1 khoá ký PLAY — đổi khoá
  ký là phải thêm SHA-1 mới). Server nhận `aud` = web HOẶC iOS (`GOOGLE_IOS_CLIENT_ID`, mặc định trong
  code). Nút Google native chỉ vẽ khi bản app ≥ 1.5.0 (`coGoogleApp`) — bản cũ nhận OTA nhưng KHÔNG có
  SDK Google. BẪY ĐÃ GẶP: màn đồng ý OAuth từng ở "Testing" + 0 người thử → đăng nhập Google trên WEB
  bị chặn với mọi người, không ai báo; đã Publish (In production) 09.11.2026. KHÔNG tải logo lên trang
  Branding — có logo là Google bắt xét duyệt app.
- **TẠO PHÒNG ONLINE GỌN (17.11.2026, mockup duyệt https://claude.ai/artifact/VXsNaR3xGo9fgPBqQAAoy1)**:
  bấm "Tạo phòng" là có phòng NGAY với bàn của phòng mình làm chủ lần trước (`Prefs.banOnline`, ghi mỗi
  khi cấu hình phòng đổi lúc mình là chủ; lần đầu Dễ 12 thẻ + mọi bộ chơi được) — không còn 3 màn
  Số thẻ/Bộ thẻ/Bàn chơi trước khi có mã. Phòng chờ: một dòng `.ban-dong` "Bàn: N thẻ · bộ · luật — Đổi ›"
  mở `wizard = 'ban'`: MỘT màn `BanChon.vue` (dùng chung với màn Chơi nhanh; CSS `.nh-*` ở
  `styles/wizard.css`), bước phụ level/theme/options xong là về 'ban', "Xong" mới `setConfig`.
- **CHƠI NHANH MỘT MÀN (16.11.2026, mockup duyệt https://claude.ai/artifact/VXsNaR3xGo9fgPBqQAAoy1)**:
  GA4 (phễu `buoc_menu`) thấy wizard 4 bước rơi nửa người, mà theme + bàn chơi để mặc định hầu như không
  ai đổi. Nay bước `nhanh` (MenuScreen) gom số người (1–4, chỉ SỐ, không mặt thú — chủ dự án chốt) · số thẻ
  (Dễ 12 · Vừa 24 · Khó 42 · Khác → SizeGrid) · dòng Bộ thẻ · dòng Luật bàn · nút Bắt đầu. `names`/`level`/
  `theme`/`options` thành BƯỚC PHỤ: mở từ màn đó, xong quay về `nhanh` (`laNhanh`, `BUOC_PHU`). Bước
  `count` không còn trên đường Chơi nhanh (giữ code cho ?w=count cũ). **Ô Chơi nhanh ở trang chủ LUÔN mở màn
  `nhanh`** (cấu hình + Bắt đầu), điền sẵn cỡ bàn + số người của ván nhanh trước (`Prefs.nhanh`, lưu ở
  `startLevel` — tách khỏi `level`/`playerCount` vì Chiến dịch/Đấu máy ghi đè). 17.11.2026 chủ dự án BỎ kiểu
  "vào ván ngay" của 1.8.9 ("vẫn cần một màn để cấu hình và nút start") và BỎ dải "Chơi nhanh: … — Đổi"
  dưới ba ô ("rối trang chủ") — đừng dựng lại. GA4: `choi_nhanh_ngay`/`choi_nhanh_doi` thôi gửi; `buoc_menu` bước trang chủ nay `nhanh=trang_chu`
  (trước bị tính vào `choi_nhanh` làm phễu phồng). Tên bỏ trống lưu RỖNG (không lưu "Người 1") — lưu chữ
  mặc định là đổi ngôn ngữ vẫn hiện tiếng cũ. Test bấm theo luồng: `chonSoThe` / `moLuatBan` / `moTen`.
- **ĐẤU MÁY MỘT MÀN (17.11.2026, mockup duyệt https://claude.ai/artifact/3K8cznht31tMNprJ7oZBhV)**: chủ dự án
  thấy đấu máy vẫn đi 4 bước cũ (máy → số thẻ → bộ thẻ → luật bàn). Nay bước `bot` = "Đấu với máy": hàng 5
  mặt máy (`.may-hang`, ô `.nh-o` như số người/số thẻ; máy đang chọn tô vàng) + dòng tên và lời của máy +
  `BanChon` + Bắt đầu. Chọn máy KHÔNG chuyển màn. Bước phụ quay về `veMan` (`bot` hoặc `nhanh`); `laNhanh`
  nay = mọi nhánh không phải Chiến dịch. Máy + cỡ bàn ván trước lưu `Prefs.dauMay` (ở `startLevel`), vào lại
  là chọn sẵn; chưa có thì Gà cứng, bàn Dễ 12 thẻ. Không còn chấm tiến độ.
- **MÁY CHƠI CÙNG VÁN NHIỀU NGƯỜI (14.11.2026, mockup duyệt https://claude.ai/artifact/DY6HdqawWBH9uD7ew2gcEB)**:
  Phase 1 OFFLINE xong: bước "Tên từng người" có công tắc Người/Máy mỗi dòng (dòng 1 luôn người), chạm tên
  máy mở bảng 5 mức (`BOT_CHOICES`). Tổng người + máy ≤ 4. App giữ `mayCung` (chỗ → mức, không lưu prefs),
  `banDoMay()` ra `{ bot, bot2, bot3 }` theo THỨ TỰ CHỖ → `session.setBots()`. Máy đầu luôn mã `bot` (đấu máy
  + snapshot cũ không đổi). Hỏi "có phải máy" qua `laBot()` — ĐỪNG `=== BOT_ID`. Mỗi máy KÝ ỨC RIÊNG.
  Banner "đến lượt" chỉ khi ≥2 người thật và lượt tới là người. `minhKetCuc` chỉ khi đúng 1 người thật.
  Điểm máy không cộng vào tổng. Bảng mức là component chung `ChonMucMay.vue` (offline + online).
  **ONLINE (1.6.0)**: `t:'bot'` op add/set/remove — CHỈ chủ phòng, CHỈ ở lobby; trần `maxPlayers` (4) tính
  cả máy. `RoomPlayer.may` = mức; `connected()` của máy luôn true NHƯNG `conNguoiSong()` bỏ máy ra (phòng
  chỉ còn máy = phòng vắng), hết người thật thì `donMayNeuHetNguoi()` dọn máy (thiếu là máy giữ phòng
  sống mãi), chủ phòng mới = người thật đầu tiên (`chuMoi`). `again` chỉ đòi phiếu người thật. Máy đi
  bằng ALARM: `henMay()` (mốc trong `scheduleNext`, KHÔNG hẹn khi bàn khoá — mốc quá khứ làm alarm
  quay vòng) + `diMay()` trong `alarm()`; ký ức máy chỉ trong bộ nhớ (DO ngủ đông thì máy quên bàn,
  không treo). MySQL server Node có cột `room_players.bot_level` (tên cũ `may`; thiếu là khởi động lại thành người ma). Tên bảng/cột MySQL đều TIẾNG ANH (19.11.2026: `guest_scores`, `push_subscriptions`, `rooms.team_mode`, `room_players.team` — server tự đổi tên cũ lúc khởi động).
  Phòng có máy KHÔNG lên sổ tài khoản / danh hiệu online (chống cày thắng Gà mờ). Smoke:
  `tools/smoke-may-online.mjs` (`pnpm smoke:may`).
- **ĐỘI THEO SỐ ONLINE (1.8.0, 15.11.2026 — thay "chế độ Đồng đội" 1.7; đọc `docs/che-do-dong-doi.md`).**
  KHÔNG còn công tắc Thường/Đồng đội: mỗi người/máy trong phòng có `doi` 1–4 (trên dây RoomInfo là `doiSo` — khác tên với 1.7 để app cũ không vẽ nhầm), mặc định mỗi người một số
  (`doiTrong()`); CÙNG SỐ là cùng đội. Không ai chung đội → ván THƯỜNG y nhánh cũ (không cờ, không
  `nguoiLat`); có đội ≥2 người → engine `teamTurn`: mỗi ĐỘI là một `Player` (`doi-N`, `thanhVien`), MỖI LƯỢT
  một thành viên lật CẢ HAI lá, lượt sau của đội tới người kế (A+B đấu C: A→C→B→C), đồng hồ lượt như ván
  thường, `capTV` = số cặp từng người (màn kết quả). Mở ván cần ≥2 đội (`doi-thieu`); có đội ghép mà ai đó
  không khai `?dd=2` thì không mở ván (`doi-client-cu`). Ai cũng tự đổi đội mình, chủ phòng đổi được người
  khác/máy (gói `doi` playerId+doi; `on` của 1.7 bị bỏ qua). Cờ `teamFlip` ("mỗi người một lá", 1.7) CÒN
  trong engine chỉ để ván đang chạy dở + test cũ sống — server không dựng ván kiểu đó nữa. Phòng lưu từ
  1.7 (đội 'A'/'B', `config.doi`) được `chuanDoi()` đổi sang số lúc nạp. Client: `ChonDoi.vue` (bảng 4 ô),
  `TeamStrip.vue` HIỆN THAY dải chip khi view có `nguoiLat`; "lượt mình" = `view.nguoiLat === myId`. Ván đội
  chỉ ghi thắng/thua; có máy không ghi gì. MySQL: `room_players.doi` CHAR(1) giữ '1'–'4'. Smoke
  `pnpm smoke:doi`. ĐỪNG sửa test cũ cho khớp: test soi mã nguồn (`rung.test.ts`…) đòi giữ nguyên dòng cũ.
- **PHÒNG CHỜ GỌN (1.7.0, mockup https://claude.ai/artifact/5WCU919WRXPLyPVS51VErS)**: tiêu đề "Phòng <mã>" + chip
  Công khai nhỏ + MỘT nút Mời; dòng người 46px; tên mình LÀ nút đổi tên; ping chỉ hiện khi mạng yếu; ✕ nhỏ
  nhạt. BẪY: `li.empty` trùng tên `.empty` của màn danh sách (xếp dọc, đệm 24px) → phải ghi đè về một hàng,
  không thì "Thêm máy" bị đẩy khuất (lỗi 1.6.0).
- **CHUỖI LỚP PHỦ (1.6.1, 14.11.2026 — chủ dự án: "lớp phủ đen chưa bao kín")**: TopBar 15 < đếm ngược
  vào ván / cảnh kết ván 16 < bảng kết quả 17 < TamDung + wizard "Chỉnh bàn" sau ván (`.wiz-phu`) 18 <
  MoKhoaFx 19 < hộp thoại 20. Trước đây cảnh kết ván (9), bảng kết quả (10), đếm ngược (7) nằm DƯỚI thanh
  trên cùng → logo/xu/menu sáng trưng trên lớp tối, cả offline lẫn online. Cảnh kết ván ONLINE phải
  `<Teleport to="#app">` (trong `<main>` đệm 12px là hở hai bên + đáy). Nâng một lớp thì soát CẢ CHUỖI:
  lần này suýt để bảng kết quả che wizard Chỉnh bàn. `test/lop-phu.test.ts` canh.
- **VÀO LẠI APP SAU KHI XEM KẾT VÁN ONLINE → KHÔNG DIỄN LẠI (14.11.2026)**: nối lại socket, server gửi
  lại view có `summary` (object mới) → watch ở OnlineGame chạy lại = cảnh kết ván diễn lần hai VÀ ghi ván
  vào tài khoản lần hai. Nay nhận ra "cùng ván" bằng mã phòng + moves/seconds/điểm từng người, nhớ ở
  localStorage `mm.vanDaXem` (10 ván gần nhất — app bị đóng hẳn ở nền thì mount lại từ đầu): đã xem thì
  hiện thẳng bảng kết quả, không KetCucFx, không ghi sổ.
- **MÁY BIẾT CHAT (01.12.2026, đề xuất "Bot biết chat" — 20 tình huống; CÙNG NGÀY chủ dự án duyệt đề xuất 122 kịch bản,
  artifact GBEh7WXwWH9Wn8CwXWqaUK — bản 1.11.24)**: logic THUẦN ở engine `bot-chat.ts`: bảng `KICH_BAN` (một dòng một tình
  huống, 5 cột theo cấp, ký hiệu như đề xuất: `@ma` = câu nói nhanh, `a→b` = combo, `—` = im) → `BOT_CHAT_EMOJI`; tên tình
  huống `BOT_CHAT_TINH` đi vào GA — 22 tên đầu (1.11.17) GIỮ NGUYÊN, tên mới chỉ thêm. `TheoDoiBotChat` đọc GameEvent → tình
  huống XẾP ƯU TIÊN (ăn may = 2 lá CHƯA TỪNG LỘ, quên, cướp cặp, đổi thế dẫn, thẻ đặc biệt, kết ván sát nút/đậm…);
  `TheoDoiTimThe` cho Tìm Thẻ; `nhoDauVan`/`nhoKetVan` = NHỚ NGƯỜI CHƠI (tái đấu ≤10 phút, thắng cùng máy 3 ván liền, lần đầu
  thắng Rồng thần / cấp cao hơn, ván đầu ngày, ván thứ 10, quay lại sau ≥3 ngày, chuỗi Thử thách ≥7 ngày — ván đầu ngày,
  đọc `lib/thu-thach-ngay` `docChuoi`); `DemSpam` (≥3 emoji/5 s chỉ đáp 1 lần).
  Test `engine/test/bot-chat.test.ts`.
  Luật: ≤1 lời/8 s mỗi máy, 30–45% mỗi tình huống (Gà mờ nhiều nhất, Rồng thần ít nhất), đáp người ~60% sau 1–2 s, không lặp
  emoji liền, trễ 0,6–1,5 s; câu nói nhanh ≤2/ván/máy (hết thì rơi về emoji), combo ≤1/ván/máy (phát hai sau 0,7 s). CHỈ emoji
  thường + mã `QUICK_SAYS` có sẵn (test canh). Máy vẫn mang nhãn/mặt máy — KHÔNG giả người.
  · `chonLoiLo(lô)`: mỗi máy RÚT THĂM MỘT LẦN mỗi lô (rớt ở tình huống trên KHÔNG thử lại ở dưới — giữ tỷ lệ), mỗi tình huống
    một máy, máy thứ hai lệch thêm 1,2 s — không đồng thanh. Đừng gọi `chonLoiBot` từng việc một (thành nói nhiều gấp mấy lần).
  · Đấu máy offline: `useGameSession` → `composables/useBotChat.ts` (`emojiBong` + `loiNoi` cùng dạng online) → `EmojiBlast` +
    `LoiNoi` neo `data-chip-for`; `EmojiDock` đáy màn có NÚT NÓI NHANH (từ 1.11.24 máy đọc được «Chúc may mắn!», «Chờ mình chút
    nhé»…). Nhớ người chơi chỉ khi đúng MỘT người thật (`lib/bot-chat.ts` `mm.botNho`; lần đầu dựng từ bộ đếm + danh hiệu hạ
    máy để người chơi cũ không bị coi là "lần đầu"). Hết ván 10 s còn ngồi: lên bậc trí nhớ (`vuaDoi`) thì mừng, không thì rủ
    ván nữa. Tìm Thẻ với máy: chỉ bong bóng, KHÔNG thêm thanh (màn chỉ có bàn thẻ).
  · Online: máy trong phòng (room.ts `mayChatLo`/`ngheMay`) gửi ĐÚNG tin `emoji` / `say` như người, thêm `tinh` (+ `combo`) —
    app cũ bỏ qua. Nhớ người chơi chỉ trong phạm vi phòng (không biết múi giờ). Server thêm: người vào phòng chờ sau máy, vào
    lại giữa ván, rời phòng (còn người khác ngồi). Ván đồng đội KHÔNG chat (giữ như 1.11.17). `phong-bot.ts` KHÔNG được gắn.
  · Kịch bản BỎ (không có nguồn dữ liệu): mắt thần ×2 (thẻ 'eye' tắt trong deck), 3 kịch bản đồng đội (ván đội tắt chat máy),
    "cặp cuối tự lộ" (trùng khoảnh khắc kết ván).
  · Công tắc Cài đặt "Máy thả emoji" (`lib/bot-chat.ts`, `mm.botChat`) — tắt là máy im mọi nơi (online lọc cả `emoji` lẫn `say`).
  · GA: `bot_chat` {muc, tinh_huong, che_do: dau_may|tim_the|online, kieu: emoji|noi|combo}; `bot_chat_dap` khi người gửi
    emoji/câu nói ≤5 s sau đó (+ giay, kieu). `tinh_huong`, `kieu` CHƯA đăng ký custom dimension.
- **BẢNG EMOJI (nút ＋) LÀ KHUNG NHỎ (14.11.2026, chủ dự án: "đè lên màn chơi")**: neo góc trái trên nút ＋,
  rộng ≤292px, cao ≤30vh, 8 cột; KHÔNG có nhóm "Hay dùng" (trùng hàng ngoài). Đừng trải lại hết bề ngang.
- **HẾT VÁN MÀ CẢ PHÒNG RA NGOÀI APP → PHÒNG CÒN (09.11.2026)**: trước đây ván xong + 0 socket là xoá
  phòng ngay, và ra ngoài >5 phút thì nhánh "im lặng" xoá nốt — hai người cùng sang app chat là mất
  phòng. Nay cả hai đường đưa phòng về PHÒNG CHỜ VẮNG (`emptyAt`, giữ mã 15 phút). Trong
  `webSocketClose`, socket đang đóng VẪN nằm trong `getWebSockets()` — đếm phải trừ nó ra.
  `smoke-online` canh ca này.
- **GÓP Ý GIAO DIỆN 09.11.2026 (mockup duyệt: https://claude.ai/artifact/XLV7MArxK818WLkYLXMMKp)**:
  · Bước chọn dạng thanh (`.options.loose`) cách nhau `clamp(10px, 2.2vh, 16px)`.
  · Đếm ngược vào bàn: lớp phủ tối CHÍNH LÀ nền của `.countdown` (fixed inset 0 → kín màn từ khung
    đầu), không backdrop-filter — lần gỡ 16.10 là vì phủ "nháy chưa kín màn". Ô "đi trước" xanh lá.
  · Thanh emoji: bỏ 💬 (server + LoiNoi vẫn giữ cho app cũ), nút ＋ đứng đầu (☺ cạnh 😂 trông như
    "hai mặt cười"), thứ tự hàng CHỐT THEO PHIÊN (`thuTuPhien`) — không nhảy khi đang bấm.
  · Emoji gửi đi = BONG BÓNG mỗi người một cái (`EmojiBlast.vue`, `emojiBong`): trong ván nằm TRÊN
    chip (không đè bàn); bảng kết quả `[data-kq-for]` và phòng chờ cũng TRÊN mặt người gửi, đuôi chỉ xuống avatar
    (19.11.2026 — trước đặt sau tên, chủ dự án báo "chưa trỏ vào avatar").
    Gửi tiếp khi bong bóng còn → emoji BAY LÊN từ bong bóng (không đếm ×n — chủ dự án chọn).
  · Bảng kết quả online: người đã bấm Chơi lại có ✓ xanh trên MẶT ở bảng tỷ số (17.11.2026, thay viền
    xanh nhấp `li.muon`), nhãn "Chơi tiếp" vẫn ở bảng Chi tiết ván; khoảng cách rộng
    hơn chỉ khi màn ≥701px. KHÔNG ghi "X đang chờ bạn" dưới nút Chơi lại (chủ dự án bỏ).
- **QUẢNG BÁ (11.11.2026, mockup duyệt: https://claude.ai/artifact/MkD66nuGdEmYrYf9wmniWy)**:
  · LINK MỜI có tên người mời: `/?room=CODE&tu=<tên>&l=<ngôn ngữ>` (OnlineScreen `inviteLink`). Worker
    (`apps/server/src/index.ts` `theMoi`, HTMLRewriter) thay title/og/twitter khi `/` có `?room=` hợp lệ —
    vì vậy `"/"` nằm trong `run_worker_first`. Ảnh `og-moi.jpg`/`og-moi-en.jpg` (nguồn `tools/og/og-moi*.html`,
    chụp `node tools/og/render.mjs`) DÙNG CHUNG mọi phòng — Zalo/FB cache ảnh lâu, phần riêng nằm ở chữ.
  · NÚT LƯU / CHIA SẺ ẢNH KẾT QUẢ (`ResultDialog` `.nut-lcs` → `LuuChiaSe.vue`, vẽ ở `lib/anh-ket-qua.ts`,
    canvas 1080×1350 trên máy). iPhone: "Lưu ảnh" mở bảng chia sẻ (có "Lưu hình ảnh" — tải file chỉ vào app
    Tệp); Android/máy tính tải file. App: nút chỉ hiện khi WebView chia sẻ được FILE (`coChiaSeAnh`) — Android
    app cần plugin native (bản 1.6, chưa làm).
  · Bảng kết quả: nhãn "Chơi tiếp" nằm ở DÒNG SỐ CẶP, không cạnh tên (tên dài từng bị ngắt dòng). Tên một
    dòng, dài thì "…". (Khay vàng người nhất BỎ 17.11.2026 — xem mục BẢNG KẾT QUẢ NHIỀU NGƯỜI.)
  · Chữ "X đi trước" lúc đếm ngược: viền chữ 8 hướng (4 hướng cũ → răng cưa ở nét cong).
- **ẢNH GOOGLE THAY MẶT THÚ (11.11.2026, mockup duyệt: https://claude.ai/artifact/8RyNFCMoTUEE2w8SP5Xybj)**:
  chủ dự án chốt ĐƠN GIẢN: đăng nhập Google → ảnh Google, còn lại (ẩn danh, Apple — Apple không cấp ảnh) giữ mặt
  thú; KHÔNG công tắc ẩn ảnh (người lạ ở phòng công khai thấy ảnh — đã báo, chủ dự án vẫn chọn). Client gửi
  `anh` khi vào phòng (useOnlineRoom), server lọc bằng `anhHopLe` (engine: chỉ https lh3–6.googleusercontent.com)
  rồi để ở `RoomPlayer.anh` → `players[].anh` của roomInfo và `PublicRoom.anh`. View ván KHÔNG mang ảnh: OnlineGame
  tra theo id ở danh sách phòng (`anhCua`). Hiện qua `MatNguoi.vue` (lỗi ảnh → mặt thú). Chỉ màn ONLINE; ván
  trên máy (đấu máy/chung máy) chưa dùng ảnh.
- **HẾT VÁN ONLINE (07.11.2026, mockup duyệt: https://claude.ai/artifact/6Yh26Beir4CtZj6ddSbRW9)**:
  Chơi lại · [Về phòng chờ | Chỉnh bàn] · Thoát phòng (đỏ, LUÔN hỏi lại). "Chỉnh bàn" (chỉ chủ
  phòng) mở wizard ba bước của phòng chờ dưới dạng LỚP PHỦ `.wiz-phu` — OnlineGame KHÔNG được gỡ
  ra (gỡ là đóng wizard xong hiệu ứng kết ván diễn lại). Server nhận `config` ở `lobby` VÀ `ended`;
  đổi lúc `ended` thì xoá mọi phiếu "Chơi lại". Người khác thấy MỘT DÒNG nhỏ trên đầu màn
  ("X đổi bàn: …", tự ẩn 6 giây, `doiBan` trong OnlineScreen) — chủ dự án chê ô thông báo chèn vào
  bảng kết quả. Chữ nút trong skin Kẹo do biến `--bc` quyết định (!important): muốn đổi màu chữ
  nút thì đặt `--bc`, đặt `color` trần là không ăn.
- **BẢNG EMOJI (07.11.2026, mockup duyệt: https://claude.ai/artifact/Coo5jHgcY1UxR7ZL8tKoKW)**:
  thanh emoji = 💬 · ☺ (mở bảng ~50 emoji chia nhóm) · 7 emoji HAY DÙNG của chính máy đó
  (`lib/emoji-hay-dung.ts`, localStorage `mm.emojiDung`; máy mới = `EMOJI_PHO_BIEN`). Danh sách
  vẫn ĐÓNG (`EMOJI_NHOM` trong engine, server bỏ emoji ngoài danh sách) — không gõ tự do vì luật
  chat của store. Bỏ một emoji khỏi danh sách: app cũ còn gửi được nó, server lặng lẽ bỏ.
- **BẢNG KẾT QUẢ NHIỀU NGƯỜI = TỶ SỐ LOẠT (17.11.2026, mockup duyệt
  https://claude.ai/artifact/NTXzpWotaUaPTG96MQxNLi)** — chủ dự án chê bảng cũ "rối và chói" (tím, khay vàng,
  ô xanh, nút cam, bản tối giữ màu sáng). `ResultDialog`: mỗi người/đội một CỘT theo chỗ ngồi — mặt, tên, MỘT số
  to = ván thắng cả loạt, điểm ván chữ nhỏ; người thắng ván có viên "+1" vàng (màu nhấn DUY NHẤT, tắt sau 1 nhịp);
  người dẫn số đậm, người kém số mờ (`lui`), KHÔNG ô màu. Không chữ "Tỷ số" ("ai cũng biết"). Số cặp/chuỗi ẩn sau
  nút "Chi tiết ván" (lật CHỖ với bảng tỷ số; không nhớ trạng thái). Hai bảng CHỒNG cùng một ô lưới (`.lat.chong`),
  bảng ẩn dùng `visibility` (class `an`) — KHÔNG `v-show`/display:none: mất chỗ là khung co lại, nhảy (chủ dự án báo). Đội: mặt thành viên xếp
  chồng + chấm màu đội như TeamStrip, ✓ từng người đã bấm Chơi lại (`phieuChoiLai`). "Ván N" (`soVanLoat`, đếm
  cả hoà) + nút Lưu/Chia sẻ biểu tượng trên tiêu đề. CHUNG MÁY (không có "mình"): bỏ sao + Tổng điểm, một nút xanh
  "Chơi lại", "Cấp tiếp theo"/"Đổi bàn" thạch trắng; đấu máy và online giữ nút cũ. BẪY: hàng số phải CAO CỐ ĐỊNH
  (`.so` height) — viên +1 làm cột thắng cao hơn, dòng điểm lệch (chủ dự án: "phải cân đối nhau"). Neo emoji
  `data-kq-for` nằm ở CỘT (đội: ở mặt từng thành viên), không còn ở dòng xếp hạng.
- **🏅 TỶ SỐ LOẠT TỪNG LÀM MẤT ĐIỂM TRONG CHIP (sửa tận gốc 07.11.2026)** — lỗi người chơi báo
  nhiều lần: bàn 2 người, người BÊN PHẢI chờ lượt có 🏅 + điểm cao → điểm bị cắt (Pro Max khuất
  3–10px, SE 28px); bàn ≥3 người thì 🏅 xoá hẳn điểm. Mọi lần đo trước KHÔNG có 🏅 nên luôn
  "xanh". Nay: bàn ≥3 người 🏅 là huy hiệu số ở góc avatar (absolute, 0px bề ngang); bàn 2
  người chip chờ có 🏅 mà hẹp thì bỏ tên (lớp `co-loat`). `pnpm do:chip` (WebKit) đo LUÔN
  có 🏅12. Thêm huy hiệu mới vào chip = thêm nó vào `do:chip` trước, rồi mới tin là xanh.
- **Có phiên Claude KHÁC làm chung thư mục repo** (thường thấy file `tools/`, `docs/`
  chưa commit không phải của mình). Commit đúng file của mình (`git add <đường dẫn>`,
  KHÔNG `-A`); release Cloudflare từ **worktree sạch** ở `origin/main`
  (`git worktree add <scratchpad>/wt origin/main` → merge `origin/develop` → push →
  `pnpm install --frozen-lockfile` → `pnpm release`) — `pnpm release` dựng từ thư mục
  đang đứng, đứng ở thư mục chung là đẩy luôn code dở của người kia lên.
- **Cổng 8080 / 8787 / 8091 thường đã có server CŨ chạy** (của phiên khác) → smoke đỏ
  oan. Server của mình chạy cổng lạ: `PORT=18438 node dist/server.mjs`,
  `npx wrangler dev --port 8797`; kiểm `lsof -iTCP:<cổng> -sTCP:LISTEN` trước.
- **Máy hay quá tải (load 30–60) → test dài hết giờ** (`flows` "Đua thời gian" sát
  ngưỡng 15s, `the-trang` 30s). Đừng nới timeout; chạy lại riêng file đó, và lấy CI
  GitHub (workflow docker.yml chạy `pnpm test` trên máy sạch) làm trọng tài. ĐỪNG nối
  `pnpm test ... ; echo` rồi `&& git commit` — echo nuốt mã lỗi, test đỏ vẫn commit.
- **MỞ TRÌNH DUYỆT CHO CÔNG CỤ ĐO = QUA `tools/lib-playwright.mjs` (`moTrinhDuyet`)** (16.10.2026,
  chủ dự án thấy "Chrome vẫn bật" sau các lần đo). Kể cả script tạm: KHÔNG gọi thẳng
  `webkit.launch()` / `chromium.launch({ channel: 'chrome' })`. Cửa này dùng trình duyệt CHẠY ẨN
  của Playwright (không phải Chrome thật của máy — không icon Dock, không lẫn tab đang dùng), tắt
  khi lỗi / Ctrl+C và cả `kill -9` (tiến trình canh tách rời), và dọn mồ côi lần trước. Công cụ
  CDP thì qua `lib-chrome.mjs`. Server dev/thử chạy bằng `run_in_background`, KHÔNG `( … & )`.
- **SỬA GIAO DIỆN XONG LÀ CHẠY `pnpm do:safari`** (15.10.2026): WebKit của Playwright (engine
  Safari/iPhone), 3 khổ vùng web × 5 skin × 9 màn, dò viền/bóng bị khung cắt, nút lòi khỏi màn,
  trang cuộn; ảnh ở `/tmp/mm-safari`. Mọi công cụ khác chạy Chrome — mà Chrome có thứ Safari
  KHÔNG có (`overflow-clip-margin`), nên lỗi "cạnh nút bị cắt" ở Đêm Sao/Kẹo Bông/Gỗ đo Chrome
  xanh, iPhone hỏng. Lần đầu: `pnpm exec playwright install webkit`. Nó cũng bắt được nút
  "Bắt đầu" LÒI khỏi màn ở bước Bàn chơi trên iPhone SE (lỗi ở MỌI trình duyệt, chưa ai đo).
  ẢNH BÀN CHƠI CỦA NÓ LỘ HẾT MẶT BÀI LÀ GIẢ: WebKit headless trên Mac bỏ qua
  `backface-visibility` (đã thử trang tối giản) — không phải lỗi lộ bài trên iPhone.
  Lưới cắt (`overflow: clip/hidden`) chứa ô có bóng/viền vẽ NGOÀI mép thì phải chừa ĐỆM thật
  (cả ngang lẫn dọc, margin âm bù lại) — đừng trông vào `overflow-clip-margin`.
- **Lỗi hình chỉ có trên iPhone** (tách lớp GPU): Chrome/WebKit headless trên Mac KHÔNG
  tái hiện được. Xin chủ dự án quay màn hình → `swift tools/video/tach-khung.swift` +
  `ghep-bang.swift` → soi từng khung. Đóng băng animation để soi thứ tự hiện:
  `document.getAnimations()` → `pause()` + `currentTime` (bỏ animation vô hạn của
  IconBay trước khi `finish()`). Playwright đã là devDependency ở gốc repo (cho `do:safari`).
- **Luật ghép lớp iOS đã chốt**: `section.panel { will-change: opacity }` (panel wizard
  là MỘT lớp — ô chồng vùng icon bay bị tách lớp riêng và nán lại đè bước mới);
  bước/màn đang rời tắt mọi chuyển động con (`.step-leave-active *`,
  `.screen-leave-active *`); phần đầu wizard đổi theo `buocHien` (sau `@after-leave`),
  không theo `step`. ĐỪNG dùng `will-change: transform` cho panel: nó nhốt
  `position: fixed` (hộp xem trước theme) vào trong panel.
- **Plugin native tự viết**: Android đăng ký `registerPlugin(X.class)` TRƯỚC
  `super.onCreate` trong MainActivity; iOS đặt class trong `SceneDelegate.swift`
  (`GameViewController.capacitorDidLoad` → `registerPluginInstance`) để khỏi sửa tay
  `project.pbxproj`. Thêm plugin npm Capacitor là phải `npx cap sync` và commit 3 file
  `capacitor.build.gradle`, `capacitor.settings.gradle`, `CapApp-SPM/Package.swift`.
  Không build native được ở máy này — đẩy `develop` để CI biên dịch thử TRƯỚC khi phát hành.
- **NHẠC NỀN: 5 BÀI, MỖI BÀI MỘT NHỊP ĐIỆU** (15.10.2026, `lib/nhac.ts`): 🎹 Vui · 🌙 Đêm ·
  🐋 Biển sâu miễn phí; 🌿 Vườn · 🎐 Hộp nhạc premium (ẩn theo `banPremium` như skin). Bài
  là DỮ LIỆU (`BAI`) chạy chung một máy; khác nhau ở nhịp điệu + kết cấu (swing, quạt chả,
  3/4, pad) chứ không chỉ ở tiếng — cùng khuôn là bị chê "na ná". Menu và LÚC VÀO VÁN nghe
  Y HỆT nhau (liền mạch), trong ván chỉ nhịp dồn 62→86 theo `gap`. Âm lượng 0,15. Mã `keo`
  giữ dù tên hiện là "Vui" (bản lưu đọc mã). Dòng chọn trong menu là HAI TẦNG — một hàng
  làm menu lòi khỏi SE. Nghe thử: https://claude.ai/artifact/249CoQUxBMFFA3eeYLpVJp
- **LINK MỜI MỞ THẲNG APP** (15.10.2026, `lib/link-moi.ts`): Universal Links iOS + App Links
  Android cho 3 host (cozypi + 2 hello314), chỉ đường `/` có `?room=`. Xác minh ở
  `public/.well-known/` (AASA: Team ID + bundle iOS; assetlinks: package Android + SHA-256 khoá
  ký Play — đổi/thêm khoá ký là thêm dấu vân tay). Link tới app qua `getLaunchUrl`/`appUrlOpen`
  rồi NẠP LẠI ở `?room=CODE` (một lối vào phòng như web). Thêm capability iOS là chạy
  `gh workflow run ios-profile.yml -f caps=…` rồi nạp lại `IOS_PROFILE_BASE64` (profile cũ
  thành INVALID). Zalo/Messenger mở link bằng trình duyệt riêng — không vào app được.
- **CÀI LÊN MÀN HÌNH CHÍNH (22.10.2026, app chưa lên App Store)**: `lib/cai-app.ts` + `CaiAppDialog` (hộp) +
  `CaiAppBuoc` (lật 3 bước, dùng chung với mục cuối Luật chơi) + `MinhHoaCai` (hình VẼ LẠI Safari/Chrome, chỗ cần
  bấm khoanh sáng + ngón tay; chữ duy nhất trong hình lấy từ bản dịch bước — chủ dự án chọn vẽ thay ảnh chụp).
  Làm TRONG GAME, không trang riêng: iPhone lưu đúng trang đang mở → biểu tượng mở thẳng game. Lối vào: menu ☰,
  Luật chơi, link `/?cai=1` (viên mời trang chủ ĐÃ BỎ 07.11.2026 — thay bằng gợi ý cài app store, mục dưới). Tự nhận iOS/Android/trình duyệt nhúng (Zalo…
  → nhắc mở Safari/Chrome + chép link); Chrome Android có nút "Cài ngay" (`beforeinstallprompt`). Không hiện trong
  app (`laApp`) hay khi đã mở từ biểu tượng. Safari/Chrome đổi giao diện là vẽ lại `MinhHoaCai`.
- **GỢI Ý CÀI APP STORE (07.11.2026, mockup A duyệt https://claude.ai/artifact/F8E7g9e1TnHuqhJGWfTriF)**: app có trên
  Google Play + App Store nên trang chủ web điện thoại có thẻ trắng viền navy dưới dải lối tắt (`lib/goi-y-app.ts`,
  MenuScreen `.goi-y-app`): Android → Play, iPhone không phải Safari → App Store, ✕ ẩn 30 ngày (`mm.anGoiYApp`),
  GA `goi_y_app_cai`/`goi_y_app_an`. **Safari iOS KHÔNG hiện thẻ** — Safari tự vẽ Smart App Banner từ meta
  `apple-itunes-app` (index.html + trang công khai); hiện thêm là hai thanh mời. Màu thẻ CỨNG (một mặt riêng, đọc được
  mọi skin). Chữ ngắn có chủ đích: ở 360px, tiêu đề dài / dòng phụ dài bị cắt (ru, de, id… đã đo) — sửa chữ thì đo lại.
- **VUỐT LÙI iOS PHẢI ĐÃ TAY NHƯ ANDROID** (03.11.2026, chủ dự án: "iPhone kém Android, không rung"):
  `ganVuotLuiIos` (lib/nut-back.ts) co cả `#app` theo ngón (`.vuot-lui-trang`, scale/translate riêng),
  qua ngưỡng 64px rung một chạm `rung.moc()`, vuốt nhanh ≥28px cũng lùi, mép bắt 30px. Thả tay: màn
  đích đổi ngay, chỉ độ co trả về 0,15s. Đừng quay lại kiểu chỉ có mũi tên, trang đứng yên.
- **Nút Back Android cần `@capacitor/app`** (`lib/nut-back.ts`): thiếu plugin là Back
  thoát thẳng app kể cả giữa wizard. Ngôn ngữ app đồng bộ hai chiều với Cài đặt máy
  (`lib/ngon-ngu-app.ts`, plugin `NgonNguApp`, khoá `mm.langMay`, Android `localeConfig`).
- **ĐỪNG LÀM HỎNG CẬP NHẬT NÓNG** (chủ dự án 16.10.2026: hỏng là chỉ còn chờ bản store). Ca
  nguy hiểm nhất KHÔNG phải gói làm app sập (plugin tự quay về gói trước sau 10 giây) mà là
  gói app VẪN MỞ ĐƯỢC nhưng đường cập nhật hỏng → máy KẸT ở bản đó vĩnh viễn. Luật:
  · `main.ts` LUÔN gọi `kiemOta()`; trong đó `notifyAppReady()` đứng TRƯỚC mọi lời gọi mạng;
    không chặn khởi động; mọi lỗi nuốt trong `catch` (nhưng ghi vào `trangThaiOta`).
    Lỗi tạm thì tự thử lại sau 1 phút (tối đa 3 lần) + kiểm lại khi app quay lại từ nền.
    **TỪ 20.11.2026 ẨN TIẾN ĐỘ** (`anTienDo = true` ở lib/ota.ts — chủ dự án: "tải và restart ngầm… tạm ẩn thanh
    progress, sau hiện lại nếu cần"; "cơ chế và tần suất vẫn như hiện tại"): KHÔNG phủ, không %, không màn "Cập nhật
    xong" — tải ngầm, xong ở trang chủ thì khởi động lại thẳng. Bấm tay "Kiểm tra cập nhật" vẫn phủ. Hiện lại = `false`.
    **CẬP NHẬT ÊM (20.11.2026, thay đoạn trên — chủ dự án: "restart ko làm nháy quá nhiều", thanh progress 2 giây
    là "bước làm giả")**: tải ngầm; gói xong KHÔNG khởi động lại trước mặt người chơi. Áp khi: (1) app VÀO NỀN ở
    trang chủ (`khiVaoNen`, visibilitychange hidden + Capacitor `pause`) → set() trong nền; (2) đứng yên ở trang chủ
    `RANH_MS` 30 giây, BẢN GẤP (`ota.json` `gapDuoi`, `laGap`), hoặc bấm tay → màn phủ chạy GIẢ tới 90% (`chayGia`),
    set() DƯỚI màn phủ; (3) tắt hẳn → `next`+`kill`. Gói mới đọc `mm.otaVuaAp` (`baoVuaCapNhat`): cách 'phu' →
    dựng lại màn phủ ở 90% (gắn vào BODY — Vue chưa mount, mount xoá #app) rồi "Cập nhật xong"; còn lại mã gói đổi
    so với `mm.otaDaChay` → dòng nhỏ "✓ Đã cập nhật bản x" (chờ app hiện mới báo). Áp trong nền trên iOS cần thử
    máy thật: WKWebView có thể hoãn tải lại tới lúc quay lại. Bản gấp: đặt `gapDuoi` = số bản sửa lỗi nặng.
    CẬP NHẬT BẮT BUỘC Ở TRANG CHỦ (16.11.2026, thay "áp khi rảnh + đếm 3·2·1"): đang tải gói mới mà
    ở trang chủ → màn phủ kín "Đang cập nhật" + % (chặn chạm); tải xong + trang chủ + app đang hiện +
    không hộp thoại/menu (`[role=dialog][aria-modal]`, `[role=menu]`) → khởi động lại NGAY. Đang
    chơi/online/wizard thì không chen ngang, về trang chủ mới phủ/áp. Tải LỖI hoặc ĐỨNG 20 giây →
    gỡ phủ + báo "Chưa cập nhật được", chơi bình thường, cả lần mở đó không phủ nữa (`boChan`) —
    KHÔNG BAO GIỜ khoá app vì mạng. Mỗi lần mở app áp tối đa MỘT lần; `next` + `kill` vẫn là dự phòng.
    "TRANG CHỦ" = URL sạch **VÀ** panel trang chủ đang hiện (`manTrangChu`: `section.panel.trang-chu` của
    MenuScreen) — KHÔNG chỉ URL: hết ván online `endSession` lau `?room=` khi bảng kết quả còn trên màn,
    app từng tự khởi động lại ngay sau ván (chủ dự án báo 18.10.2026). Đổi lớp đó ở MenuScreen là test ota đỏ. Thêm hộp thoại mới mà
    không có `role="dialog" aria-modal="true"` là nó có thể bị cắt ngang bởi cú tải lại.
  · MÃ GÓI THEO COMMIT (`<version>-<sha10>`, 18.10.2026): MỘT hàm `tools/ma-goi-ota.mjs` cho cả
    `vite.config.ts` (`__OTA_ID__` app nhúng) lẫn `dong-goi-ota.mjs` (manifest) → app CI build và
    `pnpm release` CÙNG commit là CÙNG mã, app mới cài KHÔNG tự tải lại gói y hệt (trước: mã = giờ
    build, không bao giờ trùng). Nguồn chưa commit → thêm đuôi giờ. App chỉ so BẰNG NHAU, không thứ tự.
  · Manifest chỉ được THÊM trường: `id`, `url` (zip), `sha256`, `minNative` là thứ bản app
    cũ ngoài kia đọc — đổi tên/bỏ là chúng không bao giờ cập nhật nữa. Zip PHẢI còn.
  · Luật đuôi `/ota/f/<sha256><đuôi>` (`DUOI_GIU`) PHẢI khớp giữa `tools/dong-goi-ota.mjs` và
    `lib/ota.ts`. HTML KHÔNG mang đuôi: Cloudflare sửa HTML trên đường đi (email…) → lệch
    sha256 → cả lượt tải chênh lệch hỏng, lùi về zip 33MB (đã xảy ra, smoke bắt).
  · Đổi native (plugin, Swift/Java, quyền) → bản store + NÂNG `minNative` (apps/web/ota.json).
  · `/ota/*` do CLOUDFLARE WORKER phục vụ (16.10.2026 — trước ở pod Node, 503 mỗi lần Keel thay
    pod, máy chủ dự án dính thật): manifest, danh sách file, `f/<sha256>` và ZIP đều từ CÙNG
    một bản `pnpm release`. Worker giới hạn 25MiB/FILE (gói miễn phí, không R2) → zip BỎ ảnh
    emoji 512 (~14MB, build đỏ nếu > 24MiB); app cài bằng zip tự dùng 256 (`kiemCo512`). Đường
    tải chênh lệch vẫn đủ 512. `/ota/*` nằm trong `run_worker_first`, thiếu file → 404 thật
    (SPA fallback trả index.html là app đọc nhầm). `SITE_URL` (lib/native.ts) trỏ đúng tên miền.
  · Sửa `lib/ota.ts`, `dong-goi-ota.mjs`, `capacitor.config` (khối CapacitorUpdater) hay tầng
    phục vụ `/ota/` thì: `test/ota.test.ts` xanh → deploy → `pnpm smoke:ota` xanh → thử trên
    MÁY THẬT HAI BƯỚC: máy nhận bản A (bản có thay đổi), RỒI deploy thêm bản B và xem máy đi
    A → B — vì chính mã của A là thứ sẽ tải B. Trang Debug hiện trạng thái + nút Kiểm tra.
- **CẬP NHẬT NÓNG (OTA, từ bản app 1.3.0)**: sửa phần WEB xong + deploy là app tự
  nhận ở lần MỞ LẠI kế tiếp, KHÔNG qua duyệt store (`@capgo/capacitor-updater` chế độ
  thủ công, `lib/ota.ts`). `pnpm --filter @mm/web build` tự chạy `tools/dong-goi-ota.mjs`
  → `dist/ota/manifest.json` + zip (bản dựng kiểu APP, VITE_SERVER_URL công khai), nên
  Docker và `pnpm release` đều mang theo. **Đổi phần NATIVE** (plugin, Swift/Java,
  Info.plist, quyền) thì vẫn phải ra bản store VÀ nâng `minNative` trong
  `apps/web/ota.json` = phiên bản app mới — quên nâng là app cũ tải gói gọi plugin nó
  không có. `statsUrl: ''` là BẮT BUỘC (mặc định plugin gửi crash/lỗi JS về Capgo →
  phải khai App Privacy). Gói hỏng (không `notifyAppReady` trong 10 giây) tự quay về gói
  trước. Luật chơi hiện cả gói web (v + giờ build) lẫn bản app store (`lc.banApp`).
  **TẢI CHÊNH LỆCH (16.10.2026, gói zip đã 33MB vì emoji Noto 3D):** build xuất thêm
  `/ota/<id>.files.json` ([đường dẫn, sha256]) + từng file ở `/ota/f/<sha256><đuôi>` (giữ
  đuôi để đúng MIME → Cloudflare nén). App đưa danh sách cho plugin: file trùng mã băm lấy từ
  bản cài sẵn / kho đệm, chỉ tải file khác — đo thật: 15/3426 file = 1,1MB thay vì 33MB, và
  tải dở thì lần sau tải tiếp (zip thì lại từ đầu). Lỗi gì cũng xoá dấu 'error' rồi quay về
  zip — zip PHẢI giữ (client cũ chỉ biết zip). Trạng thái cập nhật (kiểm / tải x% / chờ mở lại
  / lỗi gì) + nút "Kiểm tra", "Áp dụng ngay" ở trang Debug (`trangThaiOta`).
  **BÁO CẬP NHẬT XONG (17.11.2026, mockup duyệt https://claude.ai/artifact/4WQiH5YiA9SE2cKHVJru1F):** tải xong,
  trước khi `set` (khởi động lại), màn "Đang cập nhật" diễn `baoXong`: thanh xanh → co thành dấu ✓ thạch xanh
  nảy ra + vòng sáng + đốm vàng, chữ "Cập nhật xong!" + "Bản x.y.z" (từ mã gói), `sfx.star(3)`, giữ `XONG_MS`
  1,5 giây. Hiệu ứng do GÓI CŨ (đang chạy) diễn — bản đầu có nó chỉ thấy từ lần cập nhật KẾ TIẾP. BẪY: quy tắc
  thanh là `.mcn-thanh > i` (con trực tiếp) — `.mcn-thanh i` tô hồng luôn các vòng sáng `<i>` bên trong. Test
  đặt `datXongMs(0)` trong beforeEach (đồng hồ giả của test khác không chờ 1,5 giây thật).
- **Mockup cho chủ dự án**: ưu tiên ẢNH CHỤP THẬT (chế độ debug → "Xem thử hiệu ứng",
  hoặc sửa DOM ngay trên trang thật để ra bản đề xuất) ghép vào một artifact, thay vì
  vẽ lại bằng tay. Họ duyệt mockup trước khi làm tính năng giao diện mới.

## Quy trình

- **NHÁNH: làm việc trên `develop`, KHÔNG commit thẳng vào `main`.** `main` là
  nhánh phát hành. Xong việc và test sạch thì merge
  `develop` → `main` (`pnpm test` + `pnpm typecheck` + `pnpm build` phải xanh,
  và các luật giao diện ở phần trên phải được kiểm bằng ảnh/đo DOM thật).
  Nhánh chính tên là `main`, không phải `master`.
- **PHIÊN ONLINE NẰM Ở `localStorage`, KHÔNG PHẢI `sessionStorage`** (`token` +
  `code` + `name` + `luc`, khoá `mm.online`). `token` là thứ DUY NHẤT server
  dùng để nhận ra ai vào lại, nên để trong sessionStorage là nó chết theo cái
  TAB: đóng tab rồi mở lại thành người lạ — id mới, avatar mới, chiếm thêm một
  chỗ. Đo được thật: phòng hiện ra `Kiên🦊 Mai🐼 Kiên🐯`, một người hoá hai.
  Đổi chỗ lưu KHÔNG đụng bảo mật — token vẫn do server sinh và vẫn là bí mật
  riêng. Nhưng PHẢI có hạn (`HAN_PHIEN_MS`, 30 phút): localStorage sống mãi nên
  thiếu hạn là hôm sau bấm "Chơi online" bị kéo vào phòng đã chết. Ván OFFLINE
  thì ngược lại, vẫn ở sessionStorage — nó gắn với `?playing=1` của một tab.
  `clientId` (localStorage, bền) CHỈ để thống kê, KHÔNG dùng nhận diện: client
  tự gửi nên ai cũng gửi được `cid` của người khác để chiếm chỗ họ.
- **Hạn giữ chỗ khi rớt mạng là 5 PHÚT** (`ROOM_LIMITS.reconnectMs`, và
  `IDLE_SILENT_MS` ở room.ts phải khớp). Mốc cũ 30 giây khiến khoá màn hình một
  lúc là mất chỗ, rồi vào lại được cấp chỗ MỚI — một người hoá hai. Nới không
  treo ván: hết lượt thì engine tự `turn-timeout`. Client tự nối lại có backoff,
  `onWake` thử lại cả khi đã báo lỗi, và màn lỗi có nút "Thử lại" (`o.retry()`).
- **THOÁT APP ≠ RỜI PHÒNG** (15.10.2026, chủ dự án báo "tạo bàn, thoát app ra thì bàn
  bị mất" + "phòng nháy khi vào lại"). Bốn luật, có `pnpm smoke:thoat-app` (cả hai server,
  trong CI) và `pnpm do:thoat-app` (WebKit, ghi từng khung hình) canh — đã kiểm ngược:
  · phòng chờ VẮNG HẲN (không ai còn sống, `conNguoiSong`) thì KHÔNG gỡ ai: chủ phòng giữ
  danh tính + quyền, phòng ở lại danh sách, dọn sau `EMPTY_LOBBY_MS` 15 PHÚT. Hạn giữ chỗ
  30 giây (`LOBBY_HOLD_MS`, để người bỏ đi không làm KẸT người đang chờ) chỉ đếm từ lúc
  có người tới (`datLaiHanGiuCho`). `HAN_BAN_GHI_MS` của sổ phải DÀI hơn (25 phút) và
  phòng sống tự khai lại mỗi 5 phút (nhịp trong `chuKySo`).
  · chủ phòng BẤM THOÁT ở phòng chờ = ĐÓNG PHÒNG (`cancel`), kể cả khi một mình.
  · NỐI LẠI LÀ VIỆC NGẦM: `connect()` không đổi phase khi đang ở phòng (bản cũ về
  'connecting' → màn nhập mã nháy lên); mở app = một đợt nối lại mới (bỏ hạn/banner cũ
  của lúc nằm nền), socket OPEN mà nằm nền >3s thì `resync` + 1,5s không tin là nối lại.
  · app bị hệ điều hành tắt (mất `?room=`): App.vue vào thẳng phòng nhờ `maPhongDangDo()`,
  phòng chờ / bàn giữa ván VẼ NGAY từ ảnh lưu trong phiên (`phong`/`id`/`ban`). KHÔNG CÓ màn
  chờ, spinner hay chữ "đang vào lại" nào — thiếu ảnh thì để trống vài trăm ms (`.vao-lai`
  rỗng, có test). Danh sách phòng tự làm mới NGẦM mỗi 5 giây; khung xám chỉ ở lần tải đầu
  tiên trong đời app (`dsDaTai`), hụt lẻ một lần không lật sang báo lỗi. Phòng đã chết → `kiemPhongCon`
  (GET /api/rooms/:code) đưa về danh sách kèm "Phòng … đã đóng", không quay vòng 5 phút.
  Online tạm giới hạn 4 NGƯỜI (`ROOM_LIMITS.maxPlayers`, chủ dự án 15.10.2026); phòng đầy
  rời danh sách; khán giả gặp phòng chờ còn chỗ thì tự vào làm người chơi.
- **SỔ PHÒNG CÔNG KHAI (ON-10)**: màn "Chơi online" mở ra là thấy danh sách
  phòng đang chờ. REALTIME qua WebSocket sảnh từ 1.10.156 (29.11.2026): app khai `{ t: 'xemPhong', bat }`, pod giữ sảnh
  đọc sổ phòng cả cụm mỗi `NHIP_PHONG_MS` (1 s) khi có người xem và đẩy `{ t: 'phong', rooms }` CHỈ khi đổi (`phongDay`
  ở lib/sanh); `GET /api/rooms/public?v=2` mỗi 5 s chỉ còn là dự phòng khi mất sảnh / server cũ. Phòng mặc định CÔNG KHAI; chủ phòng
  tắt công tắc thì phòng ẩn khỏi danh sách nhưng vẫn vào được bằng mã 6 số —
  KHÔNG có mật khẩu riêng (mã phòng vốn đã là bí mật, thêm lớp nữa là bắt người
  chơi truyền tay hai thứ). Tên phòng LÀ tên chủ phòng, không có ô gõ tên.
  Cloudflare KHÔNG liệt kê được Durable Object, nên phòng phải tự KHAI lên một
  DO singleton (`SoPhongDO`); Node chỉ là một Map. Cả hai sau cùng interface
  `SoPhong` (`sophong.ts`), RoomDO không biết mình chạy ở đâu.
  Móc đồng bộ nằm trong `save()` — MỘT chỗ, có chốt `chuKySo()` để không khai
  lại sau mỗi nước lật thẻ; và mọi lối xoá phòng phải gọi `depPhong()` chứ không
  `storage.deleteAll()` trần, không thì phòng chết nằm lại trong danh sách. Có
  `tools/smoke-sophong.mjs` chạy với cả hai server.
- **PHÒNG CHỜ / MÀN CUỐI / XEM TRẬN RÕ RÀNG (19.11.2026, mockup duyệt https://claude.ai/artifact/H3Szxmuu6WZbDVoFozH9aH)**:
  - DẢI BÁO CHUNG `lib/dai-bao.ts` + `DaiBao.vue` (mount MỘT bản ở OnlineScreen): mọi tin về NGƯỜI (vào, sẵn sàng,
    rời, nhắc, chơi lại, mất kết nối, đang xem, chủ đổi bàn, chuông) nổi `fixed` trên cùng, ĐÈ chứ không đẩy
    bàn; màu theo loại tot/can/roi/mang/xem; tin `can`/`mang` chen lên NGAY (xếp hàng thì nhắc tới trễ — đo
    thật). Tin sinh ở `useBaoPhong` từ chênh lệch hai bản `room` — ĐỪNG rải dòng báo riêng ở từng màn nữa.
    Chữ thống nhất "đã rời phòng" (bỏ "Đã thoát"/"đã rời").
  - Phòng chờ: CỘT SẴN SÀNG (ô tròn ✋ nền xanh lá — cùng bàn tay nút "✋ Sẵn sàng!", tick dễ đọc thành "đã xong" / ⏳ cam / 📡) trước ô Đội — KHÔNG chữ dưới tên, KHÔNG "Sẵn sàng
    x/y", KHÔNG dòng "Còn chờ X" dưới nút (chủ dự án: "nhìn rối quá"); máy luôn tick. Nút Bắt đầu LUÔN bấm được
    khi đủ người (xám xanh khi còn chờ → ô ⏳ của người chưa sẵn sàng NHÁY + `NhacSanSang.vue`; KHÔNG có "bắt đầu luôn" — chủ dự án: "chỉ có nhắc"). Tin `{t:'nhac'}` chỉ chủ
    phòng, chỉ tới người chưa sẵn sàng, `NHAC_CACH_MS` 10s. Khách: nút VÀNG "✋ Sẵn sàng!"; đã sẵn sàng = thẻ xanh
    + nút nhỏ "Huỷ sẵn sàng" riêng.
  - Màn cuối online: HÀNG BIỂU TƯỢNG chơi lại ngay dưới tỷ số (mũi tên vòng ↻ nét trắng nền xanh = đã bấm / ba chấm nhảy nền cam = đang chờ / 🚪 — chủ dự án chọn trên canvas 19.11.2026, chê tick và ⏳ "hơi xấu"; chữ chỉ ở aria) — bỏ chip chữ
    và khung "Chơi lại x/y" ("đỡ phải viết nhiều chữ"); máy mặc định đã bấm; nút sáng khi mình là người cuối. Số tỷ số mọi người màu đen (không làm mờ người kém); người thắng ván số CUỘN lên, không còn "+1".
    Hàng mặt CAO CỐ ĐỊNH (mặt SVG báo đen/rồng cao hơn emoji từng làm lệch cả cột); tên 15px (≥3 người 13,5px,
    ≥5 người 12,5px), tên tràn cột thì CHẠY qua lại (`doTenChay`, đo `b.scrollWidth` của ô tên — span inline
    có scrollWidth 0), giảm chuyển động thì "…". `.ten` là khối thường, KHÔNG flex (flex cắt tên cả hai đầu).
  - Xem trận: phòng `playing`/`countdown`, và `ended` (bảng kết quả, còn ≥ 2 người chơi — `hienDangChoi()`, 16.12.2026) công khai vẫn ở sổ với `dangChoi` + `ten` — CHỈ trả cho client khai
    `/api/rooms/public?v=2` (client cũ sẽ vẽ nó như phòng còn chỗ); không bắn push "phòng mới" cho nó. `room.xem`
    = người xem (tên + mặt băm theo tên); chip `ChipXem` ở slot `phai` của HudBar (không thêm hàng), bấm ra
    danh sách. Biểu tượng người xem = xô bỏng ngô `BongNgo.vue` (chủ dự án chê 👁/👀). Không có "giữ chỗ".
  - Smoke: `tools/smoke-xem-nhac.mjs` (chạy trong docker.yml).
  - Bong bóng emoji + câu nói nhanh ở MỌI chỗ (trong ván, phòng chờ, bảng kết quả): ĐUÔI CHỈ VÀO AVATAR (không vào tên) — kẹp bong bóng vào màn rồi
    dời chân đuôi (`vt` của KhungBong) cho đúng tâm avatar. Từ 22.11.2026 (1.9.28) bong bóng CHỮ cũng nằm TRÊN mặt, ĐÚNG CHỖ bong bóng
    emoji (chủ dự án: "vị trí giống hệt với chat icon"; bản 14.10 đặt chữ DƯỚI chip): chỗ neo tính ở MỘT nơi `lib/neo-bong.ts`
    (`timNeoBong`, LoiNoi truyền bề rộng thật để kẹp mép phải) — đừng tính lại trong component. Cùng một người thì emoji và
    câu nói THAY nhau (useOnlineRoom xoá cái cũ), không chồng hai bong bóng. Ảnh chia sẻ ván nhiều người có khung TỶ SỐ LOẠT
    ("Tỷ số · Ván N" + "Kiên 3 – 1 Linh", người dẫn tô vàng) — `NoiDungAnh.tySo`.
- **CHUÔNG "BÁO TÔI KHI CÓ PHÒNG MỚI" (18.11.2026, app ≥ 1.8.17)**: nút chuông cạnh tiêu đề
  "Phòng đang chờ" (`OnlineScreen.vue`), bấm lần nữa là TẮT (chủ dự án: "nhớ có nút tắt"). Client
  `lib/thong-bao.ts`, server `apps/node-server/src/thongbao.ts` — CHỈ bản Node (Map sổ phòng được bọc
  ở `index.ts`, móc vào `khai`), cần MySQL + `APNS_*` và/hoặc `FCM_SERVICE_ACCOUNT` (Secret
  `thebai-push`), thiếu thì `/api/thongbao/*` 404 và chuông ẩn. iOS gửi THẲNG APNs (khoá .p8 RIÊNG
  có bật APNs — khoá Sign in with Apple không gửi được), Android qua FCM (`google-services.json` ở
  secret CI `GOOGLE_SERVICES_JSON`, repo public nên không commit). Luật chống phiền: chờ 3 giây (từng 20 — chủ dự án chê chậm)
  phòng còn chờ người mới gửi · cả game ≤1 đợt/10 phút · mỗi máy ≤1 tin/30 phút · không gửi 22h–7h
  theo GIỜ CỦA MÁY · bỏ máy chủ phòng (`?tb=` lúc tạo phòng) · tắt = XOÁ mã máy, tắt hụt mạng thì
  lần mở sau thử lại. Đang mở app thì không hiện banner (`presentationOptions: []`). Bấm thông báo
  đi CÙNG lối link mời (`?room=`). KHÔNG nâng `minNative`: client dò `isPluginAvailable` nên gói OTA
  chạy được trên app cũ (chuông ẩn). Dựng lại phòng lúc khởi động KHÔNG báo (`batBao` bật sau
  `khoiPhuc()`). Test: `test/thong-bao.test.ts`.
- **CHƠI LẠI ĐỦ PHIẾU LÀ VÀO VÁN LUÔN; NGƯỜI ĐI ĐẦU XOAY VÒNG** (11.10.2026, chủ
  dự án báo). `t:'again'` đủ phiếu thì gọi `batDauDemNguoc()` — CÙNG hàm với nút
  Bắt đầu — chứ không về phòng chờ bắt bấm Sẵn sàng lại (bản cũ: hai người cùng
  bấm mà "không có hiện tượng gì"). Client ghi lại phiên ở tin `countdown` vì
  kết ván đã xoá nó. Người đi đầu: `xoayNguoiDau()` ở ENGINE, dùng chung cho
  room.ts và App (nhiều người cùng máy, đấu máy); chỗ gọi tắt `shufflePlayers`
  — chính cái xáo đó làm lượt đầu ngẫu nhiên mỗi ván. Ván đầu bốc ngẫu nhiên
  (online: crypto; offline: theo seed cho tất định). `nguoiDauTruoc` KHÔNG lưu
  xuống MySQL: server khởi động lại thì ván kế bốc lại, chấp nhận được.
  `tools/smoke-choilai.mjs` chơi thật 3 ván 2×2 bằng `predeal` (đã kiểm ngược:
  luật cũ là đỏ).
- **NÓI NHANH (`t:'say'`, 14.10.2026): chat CHỈ bằng 12 câu có sẵn** (`QUICK_SAYS` ở
  engine, emoji ở `lib/noi-nhanh.ts`, chữ ở `say.<mã>` 12 từ điển). KHÔNG làm ô gõ tự
  do: App Store 1.2 / Google Play bắt lọc từ xấu + báo cáo + chặn người chơi. Trên dây
  chỉ đi MÃ câu, mỗi máy tự dịch. Server bỏ mã lạ và tính CHUNG hạn mức với emoji.
  Nút 💬 là con ĐẦU của thanh emoji (luật ẩn bớt không chạm tới); bong bóng ở
  `LoiNoi.vue` (teleport, neo chung `lib/neo-bong.ts` với EmojiBlast — TRÊN mặt người nói). Smoke:
  `tools/smoke-noi-nhanh.mjs`.
- **Hết ván online phải còn đường VỀ PHÒNG CHỜ** (`t:'tolobby'`, một người bấm
  là đủ). `t:'again'` đòi mọi người còn kết nối cùng bấm nên khi đối phương đã
  đi thì không bao giờ đủ phiếu — thiếu `tolobby` thì người ở lại chỉ còn lối về
  menu và MẤT PHÒNG. Có `tools/smoke-tolobby.mjs` canh.
- `pnpm dev` = web :3001 + wrangler :8787 song song. `pnpm test` (engine +
  web), `pnpm smoke:online` và các script `tools/smoke-*.mjs` là E2E thật
  qua wrangler dev (cần server đang chạy); đặt `MM_SERVER=<url>` để soi chính
  worker đã deploy.
- **Server game CHÍNH là Node trên k8s** (`flipmatch-api.cozypi.com`, từ 29.08.2026 — Cloudflare
  DO chỉ còn DỰ PHÒNG ở `thebai2`; đừng gọi Node là "dự phòng", tên cũ đó đã làm nhầm 14.11.2026).
  `pnpm node:dev` chạy ở cổng 8080, `pnpm docker:build` đóng ảnh. `.github/workflows/docker.yml`
  chạy test + bộ smoke THẲNG vào server Node rồi mới đẩy ảnh lên GHCR (amd64 + arm64) → Keel tự
  thay pod: job đó ĐỎ = server chính KHÔNG cập nhật. Đổi server (room.ts, engine) thì kiểm smoke
  trên CẢ HAI: wrangler và `node dist/server.mjs` (MySQL: thêm cột vào `VA_COT` ở `kho-mysql.ts`).
  Deploy Cloudflare (web + DO dự phòng) do `cloudflare.yml` tự chạy khi `main` đổi.
- **SCHEMA PHÒNG LÀ BỐN BẢNG CHUẨN HOÁ** (`rooms` · `room_players` ·
  `room_themes` · `matches`). Ba luật dễ hiểu sai:
  (1) `rooms.id` là ĐỊNH DANH, `code` chỉ là một giá trị — phòng không bị xoá
  cứng nữa nên nếu `code` làm khoá chính thì mã 6 số không bao giờ tái dùng
  được; (2) `closed_at` và `left_at` là SỐ NGUYÊN, `0` = đang sống, nhờ vậy đặt
  được `UNIQUE (code, closed_at)`: chỉ MỘT phòng sống giữ một mã, còn phòng đã
  đóng thì trùng mã bao nhiêu cũng được; (3) mọi truy vấn tìm phòng đang sống
  PHẢI có `closed_at = 0` — quên là phòng đã đóng sống lại và người chơi vào
  được. Đóng phòng phải xoá `game_state` (4KB snapshot vô dụng) và `token`
  (bí mật vào lại một phòng không còn). Phòng đóng quá 30 ngày bị xoá cứng lúc
  khởi động; `matches` KHÔNG đi theo — lịch sử ván đấu sống lâu hơn phòng.
  `matches` trích thẳng từ `engine.snapshot()` (`summaryCache` + `endedAt`), nên
  không phải sửa room.ts; `INSERT IGNORE` + `UNIQUE (room_id, ended_at)` làm nó
  idempotent. `game_state` giữ nguyên khối JSON vì đó là ruột engine, không phải
  thực thể — tách ra là buộc database đổi theo mỗi lần đổi luật chơi.
- **KHO DÙNG POOL, KHÔNG PHẢI MỘT CONNECTION**: ghi một phòng là một giao dịch
  (rooms + room_players + room_themes cùng đúng hoặc cùng sai), mà hai giao dịch
  chồng nhau trên cùng connection thì `beginTransaction` thứ hai lặng lẽ commit
  cái thứ nhất. Kho giữ bảng tra `mã → id` trong RAM và PHẢI xoá khỏi đó khi
  phòng đóng, không thì phòng mới dùng lại mã cũ sẽ ghi đè phòng đã đóng.
- **PHÒNG LƯU XUỐNG MYSQL** (`apps/node-server/src/kho-mysql.ts`, bật bằng biến
  `MYSQL_URL`): không có nó thì mỗi lần Keel thay ảnh là mọi phòng đang mở biến
  mất. Ghi là GHI TRỄ (gộp 300ms, chạy sau) vì `save()` chạy sau MỖI nước lật
  thẻ — MySQL không được nằm trên đường đi của một nước đi; đo bằng bộ smoke thì
  có và không có MySQL không phân biệt được. Nguồn ĐỌC vẫn là Map trong RAM.
  Không đặt `MYSQL_URL` thì server chạy y như cũ, nên dev và CI không cần
  database. Khôi phục lúc khởi động PHẢI đặt lại alarm (ở Node alarm chỉ là
  `setTimeout`, chết theo tiến trình) — thiếu là phòng nằm chết, ván không tick.
  Và sau `deleteAll()` mọi lệnh lưu phải bị BỎ QUA: `depPhong()` gọi
  `deleteAlarm()` ngay sau đó, mà nó cũng lưu, nên nó ghi đè lệnh xoá bằng một
  bản ghi rỗng và phòng đã huỷ sống lại thành rác. Cả hai lỗi này đã xảy ra
  thật; `tools/smoke-kho.mjs` canh (cần server có `MYSQL_URL`, truyền
  `--restart "<lệnh>"` để kiểm cả phần khởi động lại).
- **TÀI KHOẢN (ĐĂNG NHẬP GOOGLE) CHỈ CÓ Ở SERVER NODE, LÀ LỚP PHỦ.**
  `apps/node-server/src/taikhoan.ts` + `apps/web/src/lib/taikhoan.ts` +
  `TaiKhoanDialog.vue`. Bật khi có CẢ `MYSQL_URL` và `GOOGLE_CLIENT_ID`; thiếu
  một là `/api/auth/config` 404 và client GIẤU nút đăng nhập — bản Cloudflare
  `thebai2` không bao giờ có. Không đăng nhập thì mọi thứ y như cũ: thành tích
  vẫn ghi localStorage; có đăng nhập thì mỗi ván gửi THÊM một bản lên
  (`ghiVan`, gọi ĐÚNG MỘT LẦN từ watcher kết ván — tổng điểm và số ván cộng dồn
  ở server), và lúc đăng nhập đẩy bản cục bộ lên (`dongbo`: hợp theo MAX, gọi
  lại không nhân đôi). Kết cục đọc `loaiKetCuc` (hoà là kết cục thứ ba); nhiều
  người CHUNG MÁY thì KHÔNG lên sổ — không biết ai đang cầm máy. Khoá kỷ lục
  là ĐÚNG khoá của `store.best()` (`mode:L<cấp>`), server lọc theo mẫu đó.
  Google chỉ được hỏi lúc đăng nhập (`tokeninfo`), rồi server cấp phiên HMAC
  30 ngày ở `localStorage` `mm.auth`; khoá ký suy từ `MYSQL_URL` nếu không đặt
  `AUTH_SECRET` nên phiên sống qua lần thay pod. Không chống gian lận (cùng lý
  do PREDEAL), chỉ kiểm biên. `tools/smoke-taikhoan.mjs` chạy thẳng SQL qua
  server thật (cần `MYSQL_URL`, tự tạo và dọn user) — đã bắt được một lần
  `dist/server.mjs` gói trước khi sửa: ĐỔI server Node là phải `node build.mjs`
  lại trước khi smoke. Client ID tạo ở Google Cloud Console (OAuth client Web,
  origin = `https://flipmatch.cozypi.com` + `https://flipmatch.hello314.com` + `https://thebai.hello314.com`), đặt vào Secret `thebai-google`. ĐÃ BẬT
  08.10.2026 (project `lat-the-nkien`, tài khoản Google cá nhân). Đổi env trong
  `thebai.yaml` là phải `kubectl apply` tay — Keel chỉ thay ảnh.
  **APPLE + XOÁ TÀI KHOẢN (12.10.2026, để lên App Store):** luật 4.8 bắt có Sign
  in with Apple khi có Google, 5.1.1(v) bắt xoá tài khoản NGAY TRONG app
  (`DELETE /api/me`, kỷ lục/danh hiệu đi theo CASCADE, bản lưu trên máy giữ
  nguyên). Server tự kiểm chữ ký RS256 bằng JWKS của Apple (`xacMinhApple`), bật
  bằng `APPLE_BUNDLE_ID` (app iOS) và/hoặc `APPLE_SERVICES_ID` (web); có thêm
  `APPLE_TEAM_ID`+`APPLE_KEY_ID`+`APPLE_PRIVATE_KEY` (.p8) thì lúc xoá còn THU HỒI
  token ở Apple như luật đòi. `users.google_sub` nay NULL được, thêm `apple_sub`
  — nâng bảng cũ lúc khởi động qua `information_schema`. NÚT THEO NỀN
  (`coGoogle`/`coApple`): Google Identity Services là thư viện WEB, Google chặn
  nó trong WebView nên app gói KHÔNG vẽ nút Google (bấm là lỗi = App Review loại);
  Apple trong app iOS là hộp thoại native (`@capgo/capacitor-social-login`, nạp
  trễ), trên web là Apple JS. Android chưa có cả hai — muốn có phải làm Google
  native (OAuth client Android ở Google Cloud). Tên Apple chỉ tới ở LẦN ĐẦU, từ
  client; lần sau không được ghi đè bằng rỗng.
- **DEPLOY SERVER KHÔNG LÀM HỎNG ONLINE** (18.10.2026, chủ dự án: "kể cả việc deploy không bị downtime —
  tần suất deploy nhiều như của chúng ta"). Đo được: mỗi lần thay pod đứt ~16–18 giây (tải lại ảnh 143MB
  SAU khi pod cũ tắt), người đang tới lượt mất lượt. Nay:
  · ẢNH: bỏ `ota/` (Worker phục vụ), xếp lớp theo nhịp đổi, GHIM mtime (`touch` trong Dockerfile) để lớp
    không đổi trùng mã băm → thay pod chỉ tải vài MB. Đừng COPY cả `apps/web/dist` một lớp.
  · TẮT: SIGTERM → `dungDeKhoiDongLai` (DỪNG đồng hồ mọi ván, mốc nằm trong snapshot) → đóng mọi socket
    mã 1012 → đẩy MySQL. DỰNG LẠI: `chayTiepSauKhoiDong` dời mọi mốc + hạn giữ chỗ đúng bằng khoảng
    tắt. Chỉ Node gọi; bản Cloudflare không. `pnpm smoke:deploy`-kiểu: `tools/smoke-deploy.mjs` (CI có
    MySQL, tắt 5 giây giữa ván — đỏ nếu lượt bị trừ / mất danh tính / không nhận 1012).
  · ẢNH CHỈ DỰNG khi code server đổi (`paths` ở `docker.yml` KHÔNG có `apps/web`) — web của MỌI tên miền
    chơi do Worker phục vụ: route `flipmatch.hello314.com/*` + `thebai.hello314.com/*` → Worker, `/api/*` `/ws/*`
    route rỗng về k8s (thêm 18.10.2026, y như cozypi). Sửa giao diện = `pnpm release`, KHÔNG khởi động lại server.
  · Client hiện ping/chấm mạng qua `pingHien`/`netHien` (giữ ổn định), không đọc số thô — số thô về
    `null` mỗi lần nối lại nên ping "nháy liên tục" (chủ dự án báo).
- **SERVER NODE KHÔNG ĐƯỢC NÉM KHI ĐỌC URL** (19.10.2026): `new URL()` ném với Host/đường dẫn dị dạng (vd. `//?x`),
  ném trong handler http là SẬP CẢ TIẾN TRÌNH (mọi phòng đứt). Đọc qua `docUrl(req)` (null → 400 / huỷ socket).
- **MYSQL KHÔNG CHO CHẠY NHIỀU POD.** Nó chỉ giải quyết "sống sót qua deploy".
  WebSocket dính vào một pod, engine chạy trong RAM pod đó, alarm cũng ở đó, và
  broadcast không đi qua database — hai pod là hai bản sao cùng một phòng ghi đè
  nhau, hai người cùng mã phòng không thấy nhau. `replicas` vẫn PHẢI là 1 và
  `strategy: Recreate`. Muốn scale thì thứ phải làm trước là ĐỊNH TUYẾN DÍNH
  theo mã phòng (mọi kết nối của một mã luôn về đúng một pod), không phải thêm
  kho dữ liệu.
- **Cụm k8s cá nhân `kien-server-main`** (`deploy/k8s/`; ĐỪNG gọi "Hà Nội" — nhầm với
  `k8s-hanoi` của SenPrints): server Node là bản CHÍNH, chạy trên MicroK8s tại `flipmatch.cozypi.com` (TÊN CHÍNH), `flipmatch.hello314.com` (server của bản app build ≤32), `thebai.hello314.com` (tên chính cũ — vẫn phục vụ nguyên vẹn, KHÔNG redirect: localStorage theo origin, và app phát hành trước 13.10 gọi server qua nó) (`thebai-server.hello314.com` đã GỠ 18.10.2026; server game chính nay là `flipmatch-api.cozypi.com`),
  namespace `thebai`. Cloudflare Worker lùi về `thebai2.hello314.com` làm dự phòng
  (đổi chỗ ngày 29.08.2026 — tên miền của Worker là *Custom Domain* ở tầng account,
  không nằm trong `wrangler.jsonc`; chi tiết ở sổ tay `my-secrets`). Push vào `main` → Action đẩy
  ảnh lên GHCR → **Keel** hỏi registry mỗi 2 phút rồi tự thay ảnh; KHÔNG có kubeconfig
  nào trong GitHub Secret. **`replicas` phải giữ nguyên 1 và `strategy: Recreate`** —
  phòng online nằm trong bộ nhớ tiến trình, hai pod là hai kho phòng riêng, người nhập
  mã vào pod kia sẽ nhận "không có phòng". Chi tiết ở `deploy/k8s/thebai.yaml`; sổ tay
  hạ tầng nằm ở repo `my-secrets` (`docs/services/thebai-server.md`) và phải cập nhật
  cùng lúc khi đổi gì ở đây.
- **XONG VIỆC LÀ DEPLOY CẢ HAI NƠI, KHÔNG HỎI LẠI** (chủ dự án chốt 14.09.2026).
  Một "lần giao hàng" đầy đủ gồm ĐỦ BỐN BƯỚC, thiếu bước nào là người chơi vẫn
  thấy bản cũ ở một trong hai tên miền:
  1. `pnpm typecheck` + `pnpm test` + `pnpm build` xanh;
  2. đổi app (web/engine) thì `pnpm ban:tang` (1.4.1 → 1.4.2); commit trên `develop` → merge `--no-ff` sang `main` → `git push origin main develop`
     (đẩy `main` là Action tự đóng ảnh, Keel thay pod Node ở Hà Nội sau vài phút);
  3. `pnpm release` NGAY SAU ĐÓ cho bản Cloudflare dự phòng — Action KHÔNG đụng
     tới Cloudflare, nên bỏ bước này là `thebai2` đứng lại ở bản cũ vô thời hạn;
  4. kiểm cả hai tên miền bằng NỘI DUNG, không bằng hash.
- **KIỂM DEPLOY BẰNG NỘI DUNG, ĐỪNG SO HASH FILE.** Hash của Vite phụ thuộc môi
  trường build, nên hash CI KHÔNG BAO GIỜ trùng hash build ở máy — so hash là
  thấy "khác" rồi kết luận nhầm "server còn cũ". Đã mất một buổi vì chuyện này:
  chờ deploy, restart k8s tay, nghi oan Keel, trong khi bản mới đã chạy từ đầu.
  Cách đúng là tìm một mẩu NỘI DUNG chỉ có ở bản mới:
  ```bash
  CSS=$(curl -s "https://flipmatch.cozypi.com/?cb=$RANDOM" | grep -o '/assets/index-[^"]*\.css' | head -1)
  curl -s "https://flipmatch.cozypi.com$CSS" | grep -c 'flex: 0 0 40px'   # 1 = đã lên
  ```
  Soi thẳng trong pod khi cần: `node bin/secrets.mjs run k8s -- kubectl -n thebai exec deploy/thebai-server -- grep -l ... /app/web/assets/*`
- **ẢNH TRÊN TRANG WEB KHÔNG TO HƠN KHUNG HIỂN THỊ** (chủ dự án 15.10.2026: ảnh 540/900px trong
  khung ~230/300px, "to oạch, làm nặng"). Mỗi ảnh HAI cỡ: 1x ≈ bề rộng khung, 2x = gấp đôi
  (Retina) — gắn `srcset` + `sizes`, xoá file gốc to. ĐO bề rộng thật của `<img>` trước khi
  chọn cỡ, đừng lấy cỡ ảnh nguồn. `test/anh-trang.test.ts` canh trần (điện thoại 464, iPad
  600), srcset bắt buộc, và đường dẫn trong HTML/JSON-LD phải trỏ tới file có thật. Áp dụng
  cả `cozypi.com` (repo `cozypi-site`, cùng luật, chưa có test). Cách làm: docs/ban-do.md.
- **`flipmatch.cozypi.com`: CHỈ `/api/*` VÀ `/ws/*` ĐI K8S, CÒN LẠI LÀ WORKER** (Workers Routes,
  15.10 → thu gọn 16.10.2026, chủ dự án: "giới hạn router gọi sang k8s"). Route ở zone
  `cozypi.com` (`/zones/:id/workers/routes`): `flipmatch.cozypi.com/*` → Worker
  `memory-card-game-v2` (web, trang công khai, ảnh, `/ota/*` cập nhật nóng, `/health`);
  `/api/*` `/ws/*` → route KHÔNG Worker → tunnel → server Node k8s (phòng online, tài khoản MySQL,
  xếp hạng). DNS wildcard vẫn trỏ tunnel — gỡ route `/*` là về như cũ. Web + `/ota/` lên bản mới
  bằng `pnpm release` (KHÔNG phải Keel); Keel chỉ lo API.
  **BẪY:** Worker CŨNG có `/api` `/ws` riêng (server dự phòng Durable Object của `thebai2`). Lỡ
  xoá route `/api/*` hay `/ws/*` là request rơi LẶNG LẼ vào đó — phòng tách hai nơi, tài khoản
  biến mất, không lỗi nào hiện. `pnpm smoke:ota` canh (`/api/auth/config` phải 200 = Node).
  Thêm đường dẫn động mới ở server Node là phải thêm route không-Worker. File không đuôi cần kiểu
  riêng thì khai `_headers` (vd. apple-app-site-association). Từ 18.10.2026 `flipmatch.hello314.com` + `thebai.hello314.com`
  cũng chia y như vậy (route ở zone `hello314.com`); `flipmatch-api.cozypi.com` không có route, đi thẳng tunnel → k8s.
- **STUDIO "COZY PI", TÊN CHÍNH LÀ `flipmatch.cozypi.com` (13.10.2026)** — `cozypi.com` dùng
  chung cho mọi app của studio (wildcard `*.cozypi.com` → tunnel; app mới chỉ thêm host
  vào ingress), email `support@cozypi.com`. `flipmatch.hello314.com` và
  `thebai.hello314.com` GIỮ NGUYÊN,
  KHÔNG REDIRECT**: localStorage (điểm, kỷ lục của người chưa đăng nhập) gắn theo
  origin — chuyển hướng là họ thấy mất sạch; và app phát hành trước 13.10 gọi server
  qua `thebai`. Trang store cần: `/privacy.html`, `/support.html` (file tĩnh ở
  `public/`, nằm trong `navigateFallbackDenylist` của SW). Đổi dữ liệu thu thập
  (bảng `users`, thứ gửi lên server) là phải sửa `privacy.html` + bảng App Privacy
  ở `docs/store-listing.md`. Ra bản app: skill `phat-hanh-app`.
- **APP ANDROID + iOS BUILD Ở GITHUB ACTIONS, KHÔNG Ở MÁY** (`.github/workflows/mobile.yml`,
  secret và bẫy ở `docs/mobile-ci.md`). Mã định danh app KHÁC
  NHAU giữa hai nền: iOS `com.hello314.flipmatch` (đã đăng ký với Apple trước khi có
  tên studio — cũng là `APPLE_BUNDLE_ID` của server), Android `com.cozypi.flipmatch`
  (đổi 13.10.2026 lúc chưa tạo app trên Play, vì nó HIỆN trong link Google Play).
  Lên store rồi là KHÔNG đổi được, đổi là thành một app khác. Thiếu secret thì bước đó tự bỏ qua chứ không
  đỏ — điền secret là lên mức, không sửa workflow. Phát hành = tag `app-v*`. App gói
  web vào trong nên `location.origin` là `capacitor://localhost` (iOS) hoặc
  `https://localhost` (Android): nhận ra app bằng `laApp` ở `lib/native.ts` (đọc
  `window.Capacitor`), ĐỪNG chỉ xét giao thức — Android là `https:` y trình duyệt.
  Bản trong app có thể CŨ HƠN SERVER HÀNG THÁNG (không phải vài phút như PWA), nên
  luật "đổi dạng trên dây thì client khai" càng phải giữ.
- **CHỈ `main` ĐƯỢC LÊN WORKER CHÍNH** (25.10.2026): `tools/chan-deploy.mjs` đứng trước `wrangler deploy`. Cloudflare
  Workers Builds có trigger deploy MỌI nhánh trừ main — từng đè bản chính bằng develop, OTA lệch bản app. Trigger
  đó vẫn còn (token my-secrets thiếu quyền Workers Builds) nên build develop trên CF sẽ ĐỎ — đó là chủ đích.
- **DEPLOY DO CI (13.11.2026)**: `.github/workflows/cloudflare.yml` tự chạy test → `pnpm release` mỗi lần
  `main` đổi (web/server/packages/tools), rồi soát `/ota/manifest.json` đúng `maGoiOta()` của commit. Token ở
  secret `CLOUDFLARE_API_TOKEN` (chỉ Workers Scripts: Edit + Account Settings: Read) + `CLOUDFLARE_ACCOUNT_ID`.
  Giao hàng = merge `develop` → `main` là xong, KHÔNG chạy `pnpm release` tay nữa (trừ khẩn cấp).
- **Deploy: `pnpm release`** — web và phòng online nằm trong MỘT Worker
  (`apps/server/wrangler.jsonc` có khối `assets`), nên chỉ một lệnh, không còn
  chuyện web mới chạy với server cũ. `pnpm deploy:server` chỉ deploy worker mà
  KHÔNG build lại web — dùng khi biết chắc web không đổi. Không đặt Durable
  Object trong Pages được, nên `RoomDO` buộc ở Worker và gộp theo chiều này.
  `/api/*` và `/ws/*` phải nằm trong `run_worker_first`, bỏ ra là SPA fallback
  trả index.html cho lời gọi API (có test chặn). Đừng bật Workers Cache —
  request file tĩnh sẽ chuyển thành có phí.
- Patch bằng python replace PHẢI có `assert old in s` — đã 2 lần patch fail
  âm thầm gây bug ngoài production (bàn phím số). Cắt khối bằng `s.index()` thì
  mốc kết thúc phải là chuỗi DUY NHẤT.
- **Sửa CSS xong phải ĐO `getComputedStyle`**, đừng tin là đã sửa: đã hai lần
  rule trùng ở cuối file âm thầm ghi đè (cỡ chữ HUD, cỡ nút thoát).
- Đọc kết quả test phải xem cả dòng `Test Files`, không chỉ `Tests` — đã một lần
  tưởng xanh trong khi `Test Files 1 failed`.
- Test đỏ thất thường = đang phụ thuộc ngẫu nhiên (seed bàn thẻ). Sửa bằng cách
  chọn dữ liệu không có yếu tố đó, KHÔNG phải chạy lại cho tới lúc xanh.
- **BÀN XÁO NGẪU NHIÊN HOÀN TOÀN.** Không còn luật chống "hai thẻ cùng cặp nằm
  kề nhau" (trước đây xáo lại tới 200 lần cho tới khi sạch). Đã bỏ theo quyết
  định của chủ dự án — đừng thêm lại; `deck.test.ts` canh phân bố đúng mức ngẫu
  nhiên nên vòng lọc quay lại là test đỏ.
- Số của tuỳ chọn: **làm tròn LÊN**, không bao giờ để số thập phân tới tay người
  chơi (thời gian tròn lên bội số 5 giây). Số mạng neo theo BẢNG ĐO tỉ lệ sống
  sót, không chia số thẻ cho hằng số — số lần lật sai tăng theo bình phương số
  thẻ, nên chia tuyến tính làm ba mức dính vào nhau ở bàn nhỏ và cùng chết ở bàn
  lớn. Đo lại bảng bằng bot khi đổi luật mất mạng.
- **BÀN-BIẾT-TRƯỚC (`t:'predeal'`)**: server gửi nội dung CẢ BÀN cho client để lật
  thẻ hiện ngay, khỏi chờ vòng đi-về (đo được 180ms qua Cloudflare tunnel). Công tắc
  DUY NHẤT là `PREDEAL` ở `apps/server/src/flags.ts` (`PREDEAL=0` tắt gấp không cần
  build lại). Không có cờ nào ở client — tắt ở server là client không có gì trong tay
  và tự về hành vi chờ server.
  Đánh đổi đã chấp nhận: mở DevTools là thấy cả bàn; trò chơi với bạn bè nên KHÔNG
  chống bằng code. Nhưng phải chống LỖI CỦA MÌNH làm lộ bài, bằng ba lớp — **đừng phá
  lớp nào**: (1) dữ liệu đi bằng thông điệp RIÊNG, KHÔNG trộn vào `GameView`, nên
  `view.cards[].symbol` của thẻ úp vẫn rỗng; (2) client chỉ rót symbol vào ô ĐƯỢC PHÉP
  ngửa, qua đúng một cửa `symbolNeuDuocPhep()` — `predeal` KHÔNG được xuất ra khỏi
  composable; (3) `test/predeal.test.ts` canh cả hai (đã kiểm ngược: đọc thẳng
  `predeal` hay bỏ chốt là test đỏ).
  Móc gửi đặt trong `send`/`broadcast` của room.ts, KHÔNG rải ở từng chỗ dựng view —
  rải ra là có ngày thêm đường gửi mà quên. Gửi lại cả bàn kèm MỖI view (không chỉ lúc
  bắt đầu) vì xáo thẻ và thẻ Tráo đổi đổi chỗ thẻ giữa ván, bản đồ theo index sẽ lệch.
- **NƯỚC ĐI PHẢI GỬI LẠI ĐƯỢC — đây là lý do thật khiến game đi lần lượt vẫn
  hỏng vì mạng.** Mỗi `flip` mang `seq` tăng dần của riêng người gửi, server nhớ
  `lastFlipSeq` và BỎ tin trùng (nhưng vẫn trả view, không thì người gửi ngồi
  chờ tới hết lượt). Không có `seq` thì gửi lại một nước cũ trên dây trông y hệt
  lật thêm một thẻ, nên client không dám gửi lại và nước đi rơi là mất luôn.
  Client khởi tạo bộ đếm bằng `Date.now()` chứ không phải 0 — tải lại trang giữa
  ván mà đếm lại từ đầu là mọi nước đi mới bị chốt chống trùng nuốt sạch, im
  lặng, không lỗi nào hiện ra; `welcome.flipSeq` còn kéo nó lên trên số server
  đang giữ. `pending` được GIỮ qua các lần vào lại và gửi lại sau khi nối
  (`guiLaiChoGui`), nên nhánh bỏ cuộc là lối DUY NHẤT dọn nó.
- **Thang xử lý sự cố đi từ RẺ tới ĐẮT**: 1,5s im → gửi lại · 3s → gửi lại ·
  4,5s → `t:'resync'` (xin lại trạng thái trên socket ĐANG MỞ) · 6s → mới mở lại
  socket. Đừng đảo lại: bắt tay TCP+TLS+WS chính là thứ dễ hỏng nhất trên mạng
  yếu, nên lấy nó làm cách chữa đầu tiên là mạng càng yếu càng hỏng thêm.
- **Đồng hồ lượt DỪNG khi người đang đi nghẽn mạng, nhưng CÓ TRẦN**
  (`TURN_PAUSE_CAP_MS` 5 PHÚT, neo đúng `ROOM_LIMITS.reconnectMs`, cộng dồn
  trong một lượt, cấp lại mỗi lượt). Dừng là dừng MỌI đồng hồ: `elapsed()` cũng
  đứng theo, không thì giữ được lượt mà vẫn thua vì hết giờ ván. Trần cũ 30 giây
  vô nghĩa với người chơi — chỗ trong phòng giữ 5 phút mà lượt mất sau 30 giây.
  Trần là bắt buộc: việc dừng dựa vào nhịp `alive` do CLIENT gửi — bản cũ nằm
  trong cache service worker, một bản dựng lỗi, hay ai đó nối bằng công cụ riêng
  đều làm ván TREO HẲN, tệ hơn hẳn cái nó định chữa. Ngưỡng phát hiện nghẽn là
  `LAG_MS` 7 giây ở room.ts, KHÁC `SILENT_MS` 20 giây (hai câu hỏi khác nhau:
  "còn ở đây không" và "đường truyền có kịp đưa nước đi lên không"). Mọi mốc đẩy
  vào `scheduleNext` PHẢI ở tương lai — mốc quá khứ làm alarm nổ vòng và nuốt
  luôn những mốc khác (đo được: bàn Chớp nhoáng nằm hé mở 10,9 giây thay vì 3,6).
- **`turnLimit` = `TURN_LIMIT_SEC` 25 giây, không phải 15.** 15 giây là gốc của
  gần hết chuyện "mạng yếu là hỏng": ngưỡng phát hiện nghẽn phải ngắn hơn nó, mà
  mạng di động nghẽn 5-10 giây là thường, nên 15 không chừa chỗ cho cơ chế cứu
  nào. Neo test vào hằng số, đừng chép tay con số.
- **ĐỔI DẠNG TRÊN DÂY THÌ CLIENT KHAI, SERVER KHÔNG TỰ QUYẾT.** Web là PWA:
  service worker giữ bản JS cũ trong cache, nên ngay sau MỖI lần deploy luôn có
  người đang chạy client cũ hơn server — đó là trạng thái bình thường của vài
  phút đầu, không phải ca hiếm. Đã hỏng thật: server đổi sang gửi view dạng gọn
  cho TẤT CẢ, client cũ đọc `view.cards` ra `undefined`, người chơi trên iPhone
  (và mọi trình duyệt điện thoại) thấy BÀN TRẮNG KHÔNG CÓ THẺ NÀO; máy tính
  không dính vì nó tải bản mới liên tục. Nay client khai `?pv=1` lúc mở socket,
  server lưu vào `Attachment.goi` và `broadcast` dựng HAI bản. Chốt tương tự cho
  `seq`: tin không kèm `seq` vẫn phải chạy. `tools/smoke-client-cu.mjs` canh.
- **VIEW GỬI Ở DẠNG GỌN** (`packView`/`unpackView`): bỏ mảng `cards`, chỉ mang
  `n` và những ô KHÔNG úp trơn. Gói ở đúng hai hàm gửi của room.ts, không rải ra
  từng chỗ dựng view. `unpackView` nhận CẢ HAI dạng nên bên nhận không cần biết
  bên gửi chọn dạng nào. `predeal` chỉ phát cho cả phòng khi bàn THỰC SỰ đổi chỗ
  thẻ (xáo thẻ, thẻ Tráo đổi); đường `send()` tới một socket thì vẫn gửi đủ.
  Bộ smoke mở gói bằng `tools/lib-view.mjs`. Đo thật trên bàn 88 thẻ: 6 nước lật
  từ 8.049 byte xuống 1.423.
- Bot: người chơi đi `flip()` (có chốt chặn lượt), bot đi `applyFlip()`. Nhập
  một đường là bot tự chặn chính nó, ván treo. Bot phải `observe` MỖI KHUNG, nếu
  không nó mù trước mọi nước của đối thủ.
- Bot chỉ có MỘT tham số: nửa đời ký ức (`BOT_HALF_LIFE`), `retain` suy ra bằng
  `0,5 ** (1 / nửa đời)`. `mistake` và `capacity` đã bỏ — ba tham số cùng làm một
  việc (khiến bot quên) mà tương tác nhau, chỉnh một cái là phải đo lại cả ba.
  Đổi bảng thì PHẢI đo bằng TỈ LỆ THẮNG 1v1 (`test/duel.test.ts`), đừng đo số lần
  lật khi bot chơi một mình: bộ số cũ đo solo rất đẹp mà vào trận thật thắng 0%,
  vì solo không có ai làm ký ức bot già đi giữa hai lượt.
- Bàn nhỏ có TRẦN ~57% dù bot nhớ tuyệt đối — ván ngắn nên ai bốc trúng cặp mới
  là chính. Đừng cân bằng bàn nhỏ bằng cách nâng trí nhớ.
- Hai mức cạnh nhau phải cách nhau ĐỦ RỘNG: đường tỉ lệ thắng bão hoà ở quãng
  nửa đời 12→15 rồi mới dựng lại từ 18, nên 12 và 15 ra hai mức gần như bằng
  nhau (bàn nhỏ và vừa bằng hệt nhau). Thang đang dùng: 3 · 6 · 12 · 20.
- **HAI CHỖ CHẠY SERVER, MỘT BỘ LUẬT.** `apps/server` (Cloudflare Worker + Durable
  Object) và `apps/node-server` (Node, dự phòng — đặt được ở Hà Nội khi CF lag).
  Luật phòng dùng CHUNG `apps/server/src/room.ts`: node-server nạp thẳng lớp
  `RoomDO` và chỉ thay tầng dưới bằng `cf-shim.ts`. **Đừng bao giờ tạo bản luật
  thứ hai cho Node** — hai bản sẽ lệch nhau ở đúng những chỗ đã tốn hàng loạt sự
  cố để tìm ra (mất mạng im lặng, bàn treo, chia link, kiểm biên tuỳ chọn).

  Nhưng TẦNG HTTP thì có hai bản, nên **đổi/thêm endpoint là phải sửa CẢ HAI**:
  `apps/server/src/index.ts` và `apps/node-server/src/index.ts` (route
  `/api/rooms`, `/api/rooms/:code`, `/ws/:code`, sinh mã phòng, CORS, thứ tự
  API-trước-SPA-fallback). Có test canh hai bên khớp nhau. Sửa `themes.ts` cũng
  vậy — bản Node dùng chung file của apps/server.

  Đổi bất cứ gì trong room.ts thì chạy bộ smoke với CẢ HAI: `pnpm dev:server` rồi
  `MM_SERVER=http://127.0.0.1:8787 …`, và `pnpm node:dev` rồi
  `MM_SERVER=http://127.0.0.1:8080 …`.
- **Đổi thể thức chơi thì PHẢI cập nhật hướng dẫn.** Luật chơi được kể lại ở
  `RulesDialog.vue` (và tóm tắt ở ô chọn trong `OnlineScreen.vue`, dòng cấu hình
  phòng chờ, thẻ chia sẻ og). Thêm/bỏ/đổi một luật mà quên chỗ này là người chơi
  đọc thấy một thứ không còn tồn tại — mà không có test nào đỏ. Rà bằng cách tìm
  thẳng tên luật trong toàn bộ mã nguồn, đừng đi theo trí nhớ. Icon trong hướng
  dẫn dùng CÙNG bộ với icon của luật đó trong màn chơi, để đọc xong nhận ra ngay.
- **LƯỚI THEME LÀ MỘT BẢN CSS DÙNG CHUNG** (`styles/theme-grid.css`), hai màn
  (MenuScreen và OnlineScreen) dùng `ThemePicker.vue`. **12 THEME, Ô TO CÓ TÊN** (chủ dự án
  04.11.2026, sau khi gộp 72 theme còn 12 — trước đó 17.10.2026 là ô tí hon 6 cột không tên):
  3 cột điện thoại, trần 4 cột máy rộng (12 chia hết cho 3 và 4); hàng `minmax(--o-cao, 1fr)` lấp
  kín khung, sàn `--o-cao` 62px (thấp hơn là tên hai dòng đè icon — SE tiếng Nga), màn thấp thì
  CUỘN TRONG khung (iPhone SE), nút Tiếp đứng yên. **Số icon xem trước TỰ THEO CỠ Ô** (chủ dự án:
  "màn nhỏ thì hiện ít hơn, làm thông minh"): render sẵn 12, container query chọn 4×1 (điện
  thoại) · 3×2/4×2 · 3×3/4×3 · 3×4 (iPad dọc), ảnh lấp ô lưới `minmax(0,1fr)` (đừng tính px tay —
  đã ra icon 7px). Đã đo SE · iPhone 14 · cột 543 · iPad. `test/theme-grid.test.ts` canh.
- **`#app` LẤY CHIỀU CAO TỪ `--app-h` (JS đo), `100dvh` chỉ là dự phòng.**
  `useViewportLock.ts` đo `innerHeight` và kéo document về 0 ở mọi lối trang hiện
  lại, kèm `history.scrollRestoration = 'manual'`. Không có nó thì mở lại Chrome
  trên iPhone là header nằm ngoài màn hình và dưới footer có một khoảng trắng —
  trình duyệt dựng lại trang trước khi chốt chiều cao thanh công cụ (dvh ra số
  cũ) VÀ khôi phục luôn vị trí cuộn, mà `html, body { overflow: hidden }` khoá
  mất đường kéo về. Đừng lấy `visualViewport.height`: nó co khi bàn phím mở.
- **LỚP HIỆU ỨNG NẰM TRONG CỘT GAME, KHÔNG PHẢI CẢ CỬA SỔ.** `.ketcuc-fx` và
  `.mk-fx` là `absolute; inset: 0` trong `#app` (`position: relative`), KHÔNG
  `fixed` — trên máy tính cột hẹp giữa cửa sổ, fixed là băng rôn/tia vàng/pháo
  giấy tràn khắp trình duyệt (chủ dự án báo, có ảnh). Canvas hạt đo CHÍNH NÓ
  (`BoHat.w/h`), đừng dùng `innerWidth`; toạ độ từ `getBoundingClientRect` phải
  qua `BoHat.diem()`. MoKhoaFx không Teleport ra body nữa. Đo: `pnpm do:fx`.
- Gợi ý "Chinh phục" (`goiY`) KHÔNG đưa danh hiệu chuỗi ngày — chơi thêm ván
  hôm nay không nhích được, mà nó từng chiếm chỗ vì đạt 2/3 ("3 ngày liền").
- **Lớp hiệu ứng kết ván ở `z-index: 9`, DƯỚI hộp kết quả (10).** `DefeatFx` cũ
  để 40 nên lớp xám và vết rạn phủ luôn lên bảng tỉ số (đã bị báo lỗi, có ảnh).
  Đặt dưới còn làm `backdrop-filter` chỉ lọc bàn thẻ và HUD, đúng thứ cần lọc.
- **Lưới chọn theme CUỘN TRONG KHUNG, không nén ô dưới sàn** — khác luật chung của wizard
  (`grid-auto-rows: minmax(0,1fr)`). Cỡ ô xem mục "LƯỚI THEME" ở trên (04.11.2026). Chiều cao ô
  phải XÁC ĐỊNH (clamp, không `auto`): `.option` có `container-type: size`, cỡ icon tính theo
  `cqw/cqh` của chính ô.
- **MẶT BÀI VẼ BẰNG NOTO 3D TRÊN MỌI MÁY, KỂ CẢ APPLE** (15.10.2026; ban đầu chỉ máy không-Apple,
  cùng ngày chủ dự án cho Apple theo — ảnh CẢ HAI store đã chụp lại; chủ dự án so 5 bộ — artifact
  https://claude.ai/artifact/M5iMtdV57gUizNRgK7ppj1 — chọn bộ 3D mới của Google): WebP 512px ở
  `public/emoji/3d/`, tải bằng `node tools/tai-noto3d.mjs` (cần `cwebp`). GIỮ 512: quạt lá trang
  chủ / bàn 4 thẻ cần ~390px, 256 là mờ. BA CỠ 128 · 256 · 512 (`3d/128/`, `3d/256/`, `3d/`): BoardGrid
  đo MỘT lá → `chonCoAnh` (cỡ CSS × DPR) — ảnh giải nén ăn RAM theo điểm ảnh, bàn 88 thẻ toàn 512 là
  ~44MB (đúng thứ làm iOS thả lớp GPU). KHÔNG CÒN BỘ DỰ PHÒNG: Twemoji + Noto 2D đã gỡ
  (chủ dự án 15.10.2026: "chỉ còn mặc định của máy hoặc Noto 3D") — emoji Noto 3D chưa có là
  `tai-noto3d` thoát lỗi + test `emoji-vector` đỏ → chọn emoji khác. Menu → nút "🐞 Debug" → trang Debug →
  "Bộ hình emoji" đổi Máy ⇄ Noto 3D (`mm.boEmoji`, chỉ máy đó; TẮT debug là về mặc định —
  `boEmojiVeMacDinh`). Thêm/sửa theme = `node tools/tai-noto3d.mjs`; chỉ emoji Unicode ≤14;
  số theme MỖI TAB chia hết cho 3 và 4 (hiện 12). TẢI TRƯỚC lúc chia bài (`taiTruocAnh` trong BoardGrid,
  web lần đầu lật từng ra ô trắng): offline lấy symbol của thẻ, online lấy `hinhCuaBan` —
  CỬA THỨ HAI của predeal, chỉ TẬP hình Set+sort, KHÔNG vị trí (test/predeal canh). Cỡ ĐOÁN
  trước khi đo = bề ngang ÷ số cột (đoán sai là mỗi hình tải hai lần — đã đo). Mục dưới là lịch sử:
- **(14.10.2026) MẶT BÀI MÁY KHÔNG-APPLE VẼ BẰNG SVG TWEMOJI** (`lib/emoji.ts`, `public/emoji/<mã>.svg`,
  phương án B chủ dự án chốt 14.10.2026): emoji Android là bitmap ~136px → mờ trên
  mặt bài; Windows không có emoji cờ. iPhone/iPad/Mac GIỮ emoji Apple. Chỉ đổi cách
  VẼ — ký hiệu trên dây vẫn là chuỗi emoji nên Android chơi chung với iPhone như cũ.
  (Đã thay bằng Noto 3D và GỠ hẳn 15.10.2026 — chỉ mặt rồng thần còn là Twemoji.) Số theme
  MỖI TAB (miễn phí / premium) phải chia hết cho 3 VÀ 4 (lưới theme 3 hoặc 4 cột).
  Ghi công ở `lc.ghiCong`.
- **THEME PREMIUM (14.10.2026): MỘT gói mở hết, theme KHÔNG còn mở bằng điểm.**
  Cờ `premium` trong themes.json (+ `THEME_PREMIUM` ở server, test canh khớp). **TỪ 21.10.2026
  MỌI THEME MIỄN PHÍ** (chủ dự án: "chế độ premium tính sau") — không theme nào mang cờ,
  `THEME_PREMIUM` rỗng; máy móc premium (cờ, tab, `choiDuoc`, skin/nhạc premium) GIỮ để làm sau.
  Hình kinh dị/thuốc/bài lá ở myth/halloween/games/lab đã thay để giữ 4+. Hỏi quyền CHỈ qua `choiDuoc()` ở `lib/premium.ts` — đợt
  này CHƯA BÁN THẬT (nút mua báo "sắp có", `mm.premium='1'` để thử giao diện đã mua);
  làm IAP thì chỉ thay chỗ đặt `daMuaPremium`. Bước theme là `ThemePicker.vue` dùng
  chung cho MenuScreen + OnlineScreen: hai tab, ô premium chưa mua KHÔNG mờ/disabled
  mà chạm là mở hộp xem trước đủ bộ hình (vẽ qua `anhEmoji` như mặt bài). Online:
  chỉ chủ phòng cần sở hữu, người vào phòng chơi được; phòng tạo nhanh (`themeIds`
  rỗng) chỉ trộn theme miễn phí. Bản lưu chọn theme premium chưa mua bị lọc lúc nạp.
- **APP LÀ 4+ / MỌI LỨA TUỔI (chủ dự án 14.10.2026: "để các em bé có thể dùng").**
  Bộ hình KHÔNG có emoji vũ khí/chất nổ (🔪🗡️⚔️🏹🪓🧨🪤 đã thay) — App Store tính 4+
  chỉ khi câu "Guns or Other Weapons" = None (có vũ khí "Infrequent" là lên 9+). Đã khai:
  Messaging and Chat = Yes (12 câu nói nhanh), Contests = Infrequent. Thêm emoji vũ khí,
  rượu, thuốc lá… là phải làm lại Age Rating (Apple) + IARC (Google). Bộ Premium halloween/
  myth còn đầu lâu/zombie: bật `banPremium` là xét lại câu Horror/Fear ở cả hai store.
  **RÀ SOÁT 16.10.2026 (chủ dự án: "app 4+ phải cẩn thận, tránh mọi thứ nhạy cảm, mọi tranh
  chấp chính trị đều bỏ"):** đã bỏ ♋ (trông như "69" → 🦀), 🏩 love hotel (theme MIỄN PHÍ Toà nhà
  → 🏟️), 🍆 khỏi Trái cây (→ 🍊; chỉ còn ở Rau củ), 🇵🇷 Puerto Rico (không phải quốc gia → 🇧🇧).
  `test/noi-dung-4plus.test.ts` CHẶN: emoji cấm (vũ khí/chất nổ, rượu bia, thuốc lá, kim tiêm, cờ
  bạc, 🔞, 🖕, 💋, 🏩, ♋), 🍆 ngoài Rau củ, CỜ chỉ thành viên LHQ và KHÔNG Đài Loan/Kosovo/
  Palestine/Israel/Tây Sahara/Hồng Kông/Ma Cao/Triều Tiên (cờ VN Cộng hoà không có trong Unicode —
  không bao giờ thêm bằng ảnh tự vẽ), và nhóm chỉ-premium (💀☠️⚰️🪦🧟🧛👹👺💊🃏). Test đỏ thì ĐỔI
  emoji, đừng nới danh sách khi chưa hỏi chủ dự án. CHỮ cũng theo luật này: câu nói nhanh, tên
  máy, lời trêu thắng/thua — không chửi, không mỉa người chơi, không ám chỉ người lớn, không chính
  trị/tôn giáo; ảnh tự làm (mặt máy SVG, ảnh store) cũng vậy.
- **iPAD TRỌN MÀN HÌNH** (global.css, chủ dự án duyệt mockup 14.10.2026
  https://claude.ai/artifact/EJ13pwkGD115NwLWYxiUod): máy cảm ứng ≥700px (`hover: none`
  + `pointer: coarse`) KHÔNG thu về cột như máy tính — cột 600px giữa iPad 13" là thứ App
  Review chê. Bàn thẻ tự lấp màn; thanh trên, menu/wizard (khung 600px đã phóng), phòng
  chờ, HUD, dải người chơi, thanh emoji, hộp thoại PHÓNG `zoom: var(--ui-zoom)` theo bậc
  CẠNH NGẮN: mini 1,1 · 11" 1,2 · 13" 1,3 (game phóng UI theo màn, app thường thì không;
  iPad cầm xa mắt ~1,3 lần). ĐỪNG phóng bàn thẻ. `.online` là flex DỌC nên panel phải có
  `width: 100%` (margin auto làm nó co còn 340px). Đã đo 6 khổ dọc+ngang: không cuộn,
  không nút lòi. Ảnh store iPad: `KHUNG=ipad` (2064×2752, `<lang>-ipad/`, asc-store
  `-f chup_ipad=true`). Chụp khổ iPad phải chờ 5 giây (2 giây còn trắng trơn).
- **72 THEME GỘP CÒN 12 (04.11.2026, chủ dự án: "72 theme cho người dùng chọn là quá nhiều")**:
  mỗi theme mới là hợp các bộ cũ + icon bổ sung (62–250 icon/theme, ~1.360 tổng); bàn bốc ngẫu
  nhiên đủ cặp. `packages/engine/src/theme-gop.ts` (`THEME_GOP`, `themeMoi`, `doiThemeIds`,
  `doiDanhHieu`) đổi id CŨ → mới ở mọi cửa: prefs đã lưu (`storage.prefs`), danh hiệu
  `theme-<cũ>` (`storage.achievements`/`unlockAchievements`, `moKhoa` cho đồng bộ tài khoản —
  chủ dự án chọn GIỮ thành tích), cấu hình phòng app cũ gửi lên + phòng đã lưu (`room.ts`
  setConfig/prepareGame/roomInfo). ĐỪNG xoá dòng nào trong bảng: app chưa cập nhật gửi id cũ
  hàng tháng sau. Ảnh store cảnh bộ hình ghi "12 theme · 1.300+ icon"; mô tả store + trang giới
  thiệu nói "rất nhiều theme, icon 3D đẹp". Dòng "Đã chọn n/12 · N hình" ở ThemePicker đếm hình KHÔNG trùng.
- Theme nằm ở `apps/web/public/data/themes.json` + bản sao server
  `apps/server/src/themes.ts` — sửa một nơi phải sửa nơi kia. Mỗi theme ≥18
  biểu tượng unique (test kiểm file thật).
- **BẢN ĐẦU LÊN STORE ẨN HẲN ĐỒ PREMIUM** (chủ dự án 14.10.2026): công tắc `banPremium`
  ở `lib/premium.ts` (`false`). Tắt thì: không có tab Premium trong ThemePicker, menu chỉ
  bày skin miễn phí (Kẹo · Neon · Gỗ — Gỗ đã về miễn phí; Đêm Sao + Kẹo Bông là premium),
  danh hiệu của theme premium ẩn và KHÔNG được đếm (mọi chỗ đếm đọc `dsHien`, không đọc
  `ACHIEVEMENTS`). Lý do: đồ khoá mà không mua được là App Review hay loại (luật 2.1).
  Có IAP thì bật `true`; đồ premium chưa mua đeo VƯƠNG MIỆN (không dùng ổ khoá).
  **GIAI ĐOẠN TẶNG (27.11.2026, chủ dự án mở Premium cho mọi người, chọn "chỉ tặng 1 tháng")**: `MO_TANG = true` ở
  `lib/premium.ts` — ai CÒN QUÀ (`coQuaMoi`) thì thấy viên Premium trang chủ, đồ Premium, dòng Hình nền và lời mời (để nhận
  quà). Nút mua / chọn gói / khôi phục chỉ khi `coMua` (cửa hàng thật hoặc debug); không thì câu `pm.sapBan`. "Tắt bản thử"
  và dòng "bản thử debug" chỉ trong debug. Hết quà mà chưa bán: đồ Premium lại ẨN (vẫn luật 2.1). Có IAP thật → `banPremium`.
  Thử giao diện đã mua: menu → nút "🐞 Debug" cạnh chữ Cài đặt → trang Debug → "Mở Premium để thử" (`datPremiumThu`, chỉ đổi `mm.premium` của máy đó — trong app không có console nên đây là lối duy nhất). Công tắc Twemoji trong menu đã BỎ: máy Apple
  nay MỌI máy vẽ NOTO 3D (15.10.2026, xem mục MẶT BÀI), bản lưu `kieuEmoji` cũ bị bỏ qua.

## Bảng xếp hạng có khách (19.11.2026)

Mockup duyệt: https://claude.ai/artifact/CYPTEG9edvmDEgEGFuEnzy
- **Viên đồng xu trên TopBar là NÚT** mở `BangXepHang.vue` (cũng mở từ nút 🏆 ở màn Tài khoản —
  TaiKhoanDialog không còn tab xếp hạng riêng).
- **Khách lên bảng chung**: `store.khach()` sinh mã NGẪU NHIÊN riêng (KHÔNG dùng `clientId`), server
  (`/api/khach`) chỉ lưu SHA-256 của mã (`guest_hash`) ở bảng MySQL `guest_scores` (tên cũ `khach` — server tự đổi lúc khởi động, 19.11.2026). Máy gửi TỔNG (điểm, `boDem.wins`,
  `boDem.van`) sau mỗi ván (qua `ghiVan`) và trước khi mở bảng — gửi lại không nhân đôi.
  `locDiemKhach`: không bao giờ giảm, mỗi lần chỉ tăng ≤ số ván chơi được trong khoảng đó × 100k.
- **Tên khách = `store.playerNames()[0]`** — chung ô với tên chơi online. Rỗng → client hiện
  "Khách 4821" (`soKhach` từ mã băm, dịch theo ngôn ngữ người xem). Mặt thú do server chọn ổn định.
- **`POST /api/bxh { khach }`** trả `top` (20, gộp tài khoản + khách còn chơi trong 60 ngày) và `toi`
  (hạng, tổng người, người ngay trên/dưới). Mã khách đi trong THÂN, không lên URL/log. GET cũ vẫn chạy.
- **Đăng nhập** → `dongBo` gửi kèm mã khách, server xoá dòng khách; máy đặt `daGop` nên đăng xuất ra
  không thành dòng thứ hai. **"Ẩn tôi khỏi bảng"** (`anKhach`) từ 20.11.2026 CHỈ ẨN (cột
  `guest_scores.hidden`), KHÔNG xoá — chủ dự án: "ẩn thôi ko xóa, sau họ thích thì cho họ hiện lại". Máy đang ẩn vẫn
  gửi điểm kèm `an: true` (điểm + điểm tuần tích tiếp), "Hiện lại" là về bảng đủ điểm. Mọi truy vấn bảng chung lọc
  `hidden = 0`. `/api/khach/xoa` (tên cũ, app cũ còn gọi) nay chỉ bật cờ ẩn. `pv.s2d` đã sửa theo (15 ngôn ngữ).
- **Bảng GỌN** (mockup duyệt https://claude.ai/artifact/4SQdKfUtpcCdbsGvRZK7sH — chủ dự án: "nhiều chữ giải thích
  quá"): KHÔNG thẻ vàng "Hạng của bạn trong N người…", KHÔNG chữ "x/y thắng" (chỉ còn nhãn ẩn), ngoài top chỉ
  ghim người ngay TRÊN + mình, khách chỉ còn nút "Đăng nhập để giữ hạng" + link "Đổi tên · Ẩn tôi". Đừng thêm
  câu giải thích lại — dòng mình tô vàng là đủ.
- **Viên xu có hạng** (`lib/hang-xu.ts`, mockup https://claude.ai/artifact/11swqn2QDAce9P5GTBxAbz): "🏆 #137"
  cạnh số xu (chưa hạng → chỉ cúp). ÍT GỌI (chủ dự án): hỏi hạng MỘT lần lúc khởi động app (`hoiLanDau`), một
  lần sau khi điểm MÌNH tăng (đợi ra khỏi ván), và khi mở bảng — KHÔNG theo giờ / khi quay lại từ nền. Lên hạng →
  nháy + vòng sáng + lời nhắc "Lên hạng #129 (↑8)" — chỉ diễn khi ngoài ván và bảng xếp hạng đã đóng. Mẹo "bấm vào đây…" một lần đời máy (`mm.meoXu`). Lời nhắc căn GIỮA theo viên xu —
  canh phải là tràn mép trái màn 390px.
- **Mở bảng phải TỨC THÌ** (chủ dự án: "trải nghiệm loading chưa tốt… hiện bảng mờ là được"): `bxhLanTruoc()` — bảng
  lần hỏi trước (localStorage `mm.bxh`, gắn người xem) hiện ngay, MỜ (`.mo`) tới khi số mới về; lỗi mạng lúc đã có bảng cũ thì im.
  Lần đầu chưa có gì: dòng xám nhấp nháy (`.xuong`), KHÔNG chữ "Đang tải…". `guiKhach` bỏ qua khi thân
  y hệt lần vừa gửi — trước đó mở bảng luôn tốn HAI vòng mạng.
- **Server: truy vấn TỪNG BẢNG + cache top 20 trong RAM 30 giây** (`BXH_CACHE_MS`, `ghepTop`). ĐỪNG quay lại
  `users UNION ALL khach` rồi sắp/đếm: EXPLAIN production ra `type ALL` + filesort cả hai bảng (index điểm
  không dùng được qua bảng gộp). Dòng của NGƯỜI HỎI luôn ghép lại theo điểm mới (không thấy mình cũ/hai dòng).
  Câu đếm hạng `total_score > ?` đi range trên `idx_*_score`. SQL tài khoản/bảng KHÔNG được CI chạy (docker.yml có MySQL nhưng
  thiếu GOOGLE_CLIENT_ID → "tài khoản: TẮT"): đổi SQL thì chạy `tools/smoke-taikhoan.mjs` tay với MYSQL_URL, hoặc
  thử trên production bằng mã khách 0 ván (không lên bảng công khai) rồi `/api/khach/xoa`.

## Bảng xếp hạng: bục top 3 + xếp hạng tuần (20.11.2026)

Mockup duyệt: https://claude.ai/artifact/QujXue1p74g1e25fWz8QtP (bục, 1.9.3) và https://claude.ai/artifact/WqxQ9L7SgMRzERfoqkCgxP (tuần).
- **Bục top 3** (thứ tự 2·1·3, mặt thú trần không vòng tròn, 👑 hạng 1) + hạt vàng bốc lên (`HAT` cố định, tắt
  khi giảm chuyển động). Số điểm: Baloo 2 + `tabular-nums`, cột ≥ 7ch canh phải, kèm đồng xu nhỏ. Bảng CHỈ cuộn
  dọc (`.body overflow-x: hidden` — hạt bay từng làm kéo ngang được, 1.9.4).
- **Hai tab "Tuần" (mặc định) / "Mọi lúc"**. Tuần = thứ Hai 00:00 **UTC** (chủ dự án chọn UTC; = 7h sáng thứ Hai
  giờ VN). Bảng MySQL `weekly_scores (week_start, is_guest, player)` — mỗi người mỗi tuần một dòng, KHÔNG BAO GIỜ
  xoá tuần cũ = lịch sử (‹ › xem tuần trước). Không khoá ngoại → xoá tài khoản tự `DELETE` dòng tuần; đăng nhập
  (`dongbo`) chuyển dòng tuần của khách sang tài khoản TỪNG DÒNG (`INSERT … SELECT` chính bảng + ON DUPLICATE thì
  MariaDB báo cột mơ hồ — đã thử).
- **Ghi điểm tuần** (`congTuan`): tài khoản = điểm từng ván (`/api/me/van`); khách = phần CHÊNH tổng so với lần gửi
  trước, lần gửi đầu chỉ tính tối đa 1 ván (không mang kho điểm cũ vào top tuần). Điểm đồng bộ lúc đăng nhập
  (`GREATEST`) KHÔNG tính vào tuần.
- **Hạng trên viên xu vẫn là Mọi lúc** — chỉ tab Mọi lúc gọi `ghiHang`. "Bảng lần trước" lưu riêng `mm.bxh` /
  `mm.bxhTuan` (tuần đã chốt thì bỏ); xem tuần cũ không lưu.
- **3 người chót kèm số thứ tự** (`cuoi`, cả hai tab — chủ dự án: "cho người khác hiểu bao nhiêu người là đủ"),
  sau `···`. **Luôn hiện vị trí của mình**: ngoài top + 3 chót thì ghim; tuần chưa có điểm thì dòng mình hạng "–".
- Dòng nhỏ dưới tên tuần: "còn 3 ngày" / ngày cuối "còn 5 giờ" (chủ dự án: "hiển thị đơn giản hơn"). KHÔNG có
  chữ "Đã chốt", KHÔNG dòng "Bạn về hạng X" ở tuần cũ (chủ dự án bỏ). Đầu tuần trống → 🏁 + "Chơi ngay".
- API: `POST /api/bxh { khach, loai: 'tuan', tuan? }` → `{ top, cuoi, toi, tuan: { batDau, het, nay, coTruoc } }`;
  không `loai` = Mọi lúc (app cũ). Cache tuần đang chạy 30 giây, tuần cũ 10 phút.

## Ảnh chia sẻ kết quả = bảng tỷ số (19.11.2026)

- Có tỷ số loạt → `veBangTySo` (anh-ket-qua.ts) vẽ y màn cuối ván: mỗi người một cột mặt · tên · số ván
  thắng thật to · điểm ván; người dẫn DUY NHẤT nền vàng + 👑. 2 người đối đầu "3 – 2", ≤3 một hàng, ≥4 lưới
  3 cột (hàng cao ≤ 560/số hàng — cao hơn là thẻ đè chân ảnh). Mặt vẽ tay (báo đen, rồng) → emoji gần nhất;
  ảnh Google tải `crossOrigin` (không CORS thì lỗi êm, KHÔNG làm bẩn canvas) → mặt thú.
- **Theo sáng/tối của app** (`data-theme` của <html> lúc vẽ): tối = trời đêm, trăng, sao, thẻ xanh đậm.
  Dòng nền vàng luôn chữ mực tối.
- Nút mở là **"Khoe tỷ số"** vàng có chữ cạnh "Chi tiết ván" — bỏ ô biểu tượng nhỏ ở góc (không ai nhận ra).


## Tên ngẫu nhiên cho người mới (19.11.2026)

- Chưa có tên (`playerNames[0]` rỗng) → lúc khởi động app đặt **LOÀI + MÀU + NÉT** (`lib/ten-ngau-nhien.ts`):
  máy tiếng Việt "Sóc Đỏ Nhỏ", mọi ngôn ngữ khác tiếng Anh "Tiny Red Squirrel" (tính từ trước). ≥5.000 tổ hợp
  mỗi thứ tiếng, mọi tên ≤16 ký tự. Tạo MỘT lần, đổi ngôn ngữ không đổi tên; KHÔNG có nút tạo lại (chủ dự án).
- Chống trùng: `POST /api/ten/trong {ds}` (≤10 tên) trả tên chưa có trên `guest_scores`/`users` (so không phân
  biệt hoa/dấu). Tên vừa đặt trùng mà người chơi CHƯA sửa → đổi sang tên trống. Mất mạng: giữ tên đã tạo.
- Hệ quả: "Chơi online → Tạo phòng" đi thẳng (đã có tên); nhánh ô nhập tên chỉ còn khi người chơi tự xoá tên.
  Test soát chữ chưa dịch phải đặt sẵn tên trung tính, không thì tên tiếng Việt tự tạo bị bắt nhầm.

## Online: điểm khách, hộp "bị mời ra", biểu tượng dùng chung (20.11.2026)

- **Ván online cộng `store.addScore(điểm của tôi)`** như ván offline (OnlineGame, nhánh không đội/không máy).
  Thiếu dòng này thì KHÁCH chơi online không bao giờ lên bảng xếp hạng (`guiKhach` gửi `store.totalScore()`).
  Đã đăng nhập không cộng đôi: `keoVeMay` chỉ bù phần server − máy.
- **Bị mời ra / chủ huỷ phòng → `BaoPhongDong.vue`** (hộp thoại 👋/🚪 + "Đã hiểu", mockup A duyệt
  https://claude.ai/artifact/VviMC13FwDybkzYwXAH5CH) qua `o.phongDong`, KHÔNG đặt `o.error` (ô đỏ đọc như lỗi máy).
- **`ResultDialog` `khongDu` ≠ `rematchBlocked`**: người XEM bị chặn nút chơi lại nhưng không được báo
  "Mọi người đã rời" — dòng 🚪 chỉ theo `khongDu` (= hết người kết nối thật).
- **Biểu tượng dùng chung**: đang chờ = ba chấm nhảy trong vòng cam (phòng chờ `.cot-san.cs-cho` + cuối ván
  `.cl-ic.cho`); dải báo dùng `ic: 'choiLai'` (↻) / `ic: 'sanSang'` (✋) để vẽ đúng vòng xanh như hai màn đó.
  Đừng quay lại emoji 🔁 / ✅ / ⏳.

## Online: chập mạng khi app nằm nền (20.11.2026)

Log `[ws]` 20.11: iPhone khoá màn giữa ván vẫn mở socket mỗi 0,5 giây, iOS cắt sau 0,2 giây (1006 → "closed due to
suspension"), hơn 140 lượt/70 giây; máy kia thấy "mất kết nối / vào lại" nhảy liên tục. KHÔNG phải mạng server
(người khác cùng phòng nối ổn). Sửa:
- `useOnlineRoom` onclose: app NATIVE (`nenApp !== 'web'`) nằm nền → KHÔNG thử lại, chờ `onWake`. Web đổi tab vẫn thử.
- `useBaoPhong`: "mất kết nối" chỉ báo sau `CHO_BAO_MANG_MS` (4 giây); "vào lại" chỉ báo khi đã báo "mất".
- View có `turnPaused` (engine `publicView`, chỉ THÊM) khi server dừng đồng hồ lượt chờ người mất kết nối: client
  giữ nguyên số giây, không coi là "bàn đứng im" (trước đó máy kia đếm về 0 rồi `resync` mỗi 4 giây).

## Số phòng đang chờ trên ô Online (20.11.2026, mockup C https://claude.ai/artifact/C8WqYvu9Fbkz9R16EbkpyA)

`lib/so-phong-cho.ts` `useSoPhongCho()` (gọi trong MenuScreen): hỏi `/api/rooms/public?v=2` lúc trang chủ hiện + mỗi
20 giây, app nằm nền thì thôi; đếm phòng `!dangChoi && nguoi < toiDa`; 0 = ẩn, ≥10 = "9+". Chấm xanh nhịp + số ở
góc trên phải ô Online (`.so-phong`, ô có `.o-co-so` để định vị). Không chạy trong test (`MODE === 'test'`).

## `/api/ping` — tự kiểm sâu cho giám sát (20.11.2026, chỉ bản Node)

`apps/node-server/src/index.ts` `kiemSucKhoe()`: bản build (`ban` = version web, `commit` đọc thẳng `.git` lúc build —
`build.mjs` `__BAN_BUILD__`, CỐ Ý không có giờ build để ảnh Docker vẫn trùng mã băm), MySQL (`SELECT 1` hạn 2 giây),
ổ đĩa (`statfs('/')`, báo lỗi khi trống < 10% hoặc < 500 MB), RAM tiến trình so trần cgroup (≥ 90% là lỗi), heap, CPU
tiến trình giữa hai lần ping, độ trễ vòng sự kiện (`monitorEventLoopDelay`, ĐÃ trừ chu kỳ lấy mẫu 20 ms; p99 > 500 ms là
lỗi), số phòng/người/socket, cờ tài khoản/push. Lỗi → `ok:false` + HTTP 503 + mảng `loi`. Giữ kết quả 5 giây (gọi dồn
không đập DB). Không lộ tên máy/chuỗi kết nối. UptimeRobot canh từ khoá `"ok":true` ở đường này.
`/health` giữ nguyên (chỉ "tiến trình còn sống") — Docker healthcheck + k8s probe dùng nó.
`tools/gia-nguoi.mjs`: thấy ván đang chạy thì cho xin chơi lại ván sau (chơi lại có thể vào thẳng ván mới, không qua
phòng chờ — trước đó bot đứng im từ ván thứ hai).

## Node 26 (20.11.2026, nâng từ 22 — Active LTS từ 28.10.2026, hết hạn 30.04.2029)

Ảnh server `node:26-alpine`, esbuild `target: 'node26'`, mọi workflow `node-version: 26`. Hai bẫy đã gặp:
- **Node ≥ 25 bỏ corepack** khỏi bản phát hành → Dockerfile `npm install -g corepack && corepack enable` (thiếu là
  build ảnh chết mã 127 ở `corepack enable`).
- **Node ≥ 25 có `localStorage` TOÀN CỤC** (Web Storage) trả `undefined` khi không có `--localstorage-file`; tên đã có
  trên globalThis nên vitest KHÔNG đè bằng bản happy-dom → hàng loạt test "Cannot read properties of undefined (reading
  'clear')". `apps/web/test/setup-luu-tru.ts` gắn kho trong RAM khi kho hiện có không dùng được (Node 22/24 không đụng).
- `docker.yml`: `:latest` CHỈ gắn từ main; chạy tay trên nhánh khác ra tag theo tên nhánh — thử ảnh mà không đụng server
  thật (Keel nhà + timer máy Mỹ đều theo `:latest`).
Đo trên máy Mỹ 512 MB, 50 phòng: Node 26 ngang Node 22 (số ván, CPU, RAM), 0 lỗi.

## Bảng xếp hạng gọn + cúp hạng TUẦN (20.11.2026 tối, mockup duyệt https://claude.ai/artifact/4GKeTS7QbeoLB2XV3phdne)

- `BangXepHang.vue`: bục top 3 NHỎ (~1/3), KHÔNG vương miện, nằm NGOÀI `.body` (vùng cuộn) nên đứng yên — cuộn chỉ kéo
  hạng 4 trở đi. Mở/tải xong → `keoToiMinh()` cuộn dòng mình (`.bxh li.toi`) ra giữa + loé (`.nhay`), đang thấy sẵn thì
  thôi. Dòng tuần MỘT dòng ("Tuần này · còn 2 ngày"). Điểm màu `--diem` (#b97800 sáng / #ffcf4d tối), tên màu chữ; bỏ
  viên xu từng dòng. Dark trong CSS scoped: `:global([data-theme='dark'] .panel)` — `:global(x) y` làm mất ` y`.
- Cúp cạnh tổng xu = HẠNG TUẦN NÀY (`lib/hang-xu.ts`, khoá `mm.hangTuan` {tuan, hang}; sang tuần mới bỏ số cũ —
  `dauTuanUtc` cùng mốc server). `ghiHang` chỉ từ bảng Tuần, tuần này. `doiHangCho` 'len' | 'xuong' | 'moi' → TopBar diễn
  (chip nảy/loé + sóng, số chạy 0,6 s, ▲N/▼N bay; xuống thì lắc) + `sfx.lenHang` / `sfx.xuongHang` ("tạch" buồn xíu) /
  `sfx.coHang` (ba nốt). KHÔNG còn bóng chữ "Lên hạng #…"; lần đầu có hạng cũng KHÔNG chữ (chủ dự án).

## Mời người online + trang Cài đặt + màn tối dịu (21.11.2026, mockup duyệt https://claude.ai/artifact/GGvThzwyg8EtsVTE6p7YpU)

- **Sảnh** (`apps/node-server/src/sanh.ts`, CHỈ bản Node, chỉ RAM): app mở + bật "Nhận lời mời" + KHÔNG ở phòng
  online nào (trang chủ hay đang chơi offline đều được — chủ dự án) → giữ một WS `/ws/sanh` (`lib/sanh.ts`); vào
  nền / vào phòng là đóng. Server tự đặt `sid` ngẫu nhiên — danh sách cho chủ phòng không có `cid`/token.
- Chủ phòng (phòng chờ, còn chỗ) bấm "Mời người online" → `POST /api/sanh/ds|moi` kèm mã phòng + TOKEN CHỦ PHÒNG
  trong body (không lên URL). Chống làm phiền ở server: 1 lời mời treo/người, hết hạn 20s, mời lại cùng người
  chờ 2 phút, "Để sau" = khoá với phòng đó 1 giờ, 8 lời mời/phút/phòng, trần 3000 kết nối.
- Người nhận: `LoiMoi.vue` (thẻ ở đầu màn, App.vue). Đang dở ván offline / Mưa Thẻ → `session.pause()` và hỏi
  "Bỏ ván này để vào phòng?". Vào phòng = `joinCode` + `onlineKey++` (dựng lại OnlineScreen theo lối "được mời").
  KHÔNG gửi push khi app đóng (chống spam) — muốn có thì bàn lại với chủ dự án.
- Trang Cài đặt (TopBar `trangCd`): menu chỉ giữ Giao diện · Âm thanh · Nhạc + "Cài đặt ›" + Luật chơi; trang chia
  Âm thanh / Hiển thị / Chơi online (Nhận lời mời, Báo khi có phòng) / Ứng dụng. Bảng ngôn ngữ (z 20) nổi đè trang (z 19).
  **THAY Ở 1.9.45 (24.11.2026, mockup duyệt https://claude.ai/artifact/R2Az6gHMGXHopiK7eNWXfo):** KHÔNG còn trang phủ kín
  — `trangCd` là TRANG CON trong khung menu (Transition trượt ngang `cd-vao`/`cd-ra`), ‹ hoặc Back máy (`useBackCloser(30.5)`)
  về menu chứ không đóng hẳn (chủ dự án: "bấm back lại thì vẫn ở menu cũ"). Trang con KHÔNG lặp Giao diện/Âm thanh/Nhạc;
  dòng kiểu menu (icon nét đơn, không ô màu, không chú thích — chỉ hiện dòng kết quả chuông khi vừa bấm). Hàng cuối trang
  chính chia đôi "Luật chơi | Cập nhật" (Cập nhật chỉ app; chấm đỏ ở nút ☰ và nút Cập nhật khi `trangThaiOta` đang tải/
  chờ áp). BẪY: `.menu` cần `width: max-content` — khung chứa chỉ rộng bằng nút ☰ nên menu co về min-content và cắt mất
  mép phải; trang con giữ đúng bề ngang trang chính (`rongMenu`) cho khỏi co giật.
  1.9.47: nút Cập nhật LUÔN ghi "Cập nhật" (lúc kiểm: "Đang kiểm tra"); KẾT QUẢ là BONG BÓNG nổi trên nút 3 giây
  ("Bạn đang dùng bản mới nhất" / Mất mạng / Cập nhật ở store) — chủ dự án chê chữ "Mới nhất" trên nút khó hiểu, chữ
  dài thì bị cắt "…". `.hang-cuoi { contain: inline-size }`: chữ trên nút KHÔNG được đổi bề ngang menu (đã nhảy thật).
- `/api/ping` có thêm `phong.sanh` = số kết nối sảnh.

## Thách đấu ở bảng xếp hạng + nút Mời chờ + thanh emoji đáy (22.11.2026, mockup duyệt https://claude.ai/artifact/9DrmCWLCmnfSRy3JYnNiiG)

- Sảnh GIỮ KẾT NỐI cả lúc ở phòng online (trạng thái `phong` — không lên danh sách mời, mời bị `banPhong`) để bảng
  xếp hạng hiện "Đang chơi". Sau `chao` app gửi lại `tt` (gửi lúc CONNECTING là rơi — chủ phòng từng thấy chính mình
  trong danh sách mời) và danh tính `{t:'ai', token|khach}` (KHÔNG trên URL); server xác minh qua `taiKhoan.aiTu`.
- `/api/bxh`: mỗi dòng có `ol` gắn SAU cache (`dongCongKhai` → `sanh.trangThai`): `{sid, ban:false}` rảnh / `{ban:true}`.
  Ai tắt "Nhận lời mời" vẫn nối sảnh (từ 1.10.150, để admin "Ai đang online" thấy, nhãn "không nhận mời") nhưng khai `nm=0` → không lên danh sách mời, không bị thách; tab Online của bảng xếp hạng vẫn hiện họ với nhãn "Không nhận lời mời" (`ol.km`, không `sid` → không nút Thách).
- BXH: chữ dòng 12,5px như tên trên bục, chấm online 6px, "Đang chơi" cam BÊN PHẢI tên (trong ô tên), nút "Thách"
  (thạch tím) ở người rảnh, không ở dòng mình, ẩn khi mình đang ở phòng online. Thách → App `thachDau` → OnlineScreen
  tạo phòng (CÔNG KHAI — chủ dự án) rồi `moiNguoi(..., thach=true)`; thẻ người nhận "X thách đấu bạn" + huy hiệu kiếm.
- Nút Mời / Thách trong khoảng chờ 2 phút = `VachCho.vue` (vạch lấp dần, "Đã mời · 14s" rồi "Mời lại 1:32"). Server gửi
  `choMoi`/`daMoi` dạng "còn N ms" → đổi ra mốc tuyệt đối NGAY lúc nhận.
- Thanh emoji: `EmojiDock.vue` teleport vào #app, absolute đáy, z 18 (trên lớp phủ kết quả 17). Màn phía trên chừa
  `<div class="eb-cho" />` (`--eb-dock-h` 48px); ResultDialog online có `.overlay.co-dock`. Không còn khối chat riêng.
- NÚT NÓI NHANH có lại (22.11.2026, mockup duyệt https://claude.ai/artifact/54TeMHuUCQA2pxs7FN7C4Q): bong bóng
  `MessageCircleMore` là con ĐẦU thanh (trước ＋), khung 5 câu `NOI_NHANH` (engine) = gioi · choiTiep · henGap · vuiChoi ·
  dongY. Id mới CHỈ THÊM CUỐI `QUICK_SAYS` (server cũ bỏ qua id lạ); mỗi câu cần `say.<id>` ở 15 ngôn ngữ + emoji
  riêng trong `lib/noi-nhanh.ts` (LoiNoi vẽ). Màu nút qua biến thạch `--b1/--b2/--b3/--bc` — ghi background thẳng bị đè.

## Thi đấu — gọi mọi người, tự chia trận, KHÔNG chủ phòng (22.11.2026, mockup duyệt https://claude.ai/artifact/74bGgXpFDdDXSEXVwEWe6k mục 4)

- **Luồng**: có từ 2 người RẢNH (ở trang chủ `tt:'chu'`, bật "Gợi ý thi đấu", app khai `?td=1`) → server mở MỘT ĐỢT GỌI 15 giây,
  mọi người nhận thẻ "Thi đấu online?". Ai bấm Tham gia vào nhóm; hết giờ `chiaTran(n)` (engine) cắt thành trận 2–3 người
  (4 → 2+2, 5 → 3+2, 6 → 3+3). Mỗi trận: xem mặt 3 giây → mỗi người chọn số thẻ 10 giây (`THI_DAU_SO_THE`: 2 người từ 12,
  3 người từ 24 — chủ dự án) → khác nhau thì BỐC NGẪU NHIÊN trong các số đã chọn → lập phòng thi đấu → `td_vao` kèm mã.
  KHÔNG có nút riêng để gọi (chủ dự án: "làm thông báo là được").
- **AI ĐƯỢC HỎI (23.11.2026, chủ dự án: "giới hạn ở trang chủ thì ít quá")**: cả người đang chơi offline MỘT MÌNH (một mình / đấu
  máy / Mưa Thẻ — App.vue `choiMotMinh`, gửi `mot` trong tin `tt`; server `sanSang()`). Nhiều người cùng máy thì KHÔNG. Bấm
  Tham gia vẫn chơi tiếp; trận THÀNH (`tdTran`) thì App tự `session.pause()`, vào phòng mới dọn ván, trận huỷ thì chơi tiếp.
- **SỐ NGƯỜI ONLINE**: `/api/rooms/public` trả thêm `online` = số kết nối sảnh → `soNguoiOnline` (lib/sanh.ts, đã trừ mình) →
  ô Chơi online ở trang chủ (icon người + số; chấm xanh nhịp chỉ khi có phòng chờ) và dòng đầu màn Chơi online.
  CẬP NHẬT NGAY (28.11.2026, chủ dự án: "có vẻ hơi chậm"): server sảnh đẩy `{ t: 'so', tong }` cho mọi máy nối sảnh mỗi khi
  có người vào/ra (gom 1 giây; lời `chao` cũng mang `tong`); hỏi 20 giây giữ làm dự phòng. Nhịp tim sảnh 15 giây (trước 30)
  để máy khoá màn mà socket không đóng bị gỡ sau 15–30 giây thay vì 30–60.
- **THẺ HỎI MỘT HÀNG + CHIP CHỜ NHỎ (23.11.2026, chủ dự án: "thanh thông báo thi đấu có thể làm nhỏ hơn", "nút chờ hơi cản trở
  nội dung")**: thẻ = icon · chữ · ✕ (Để sau) · "Tham gia" cùng dòng + vạch mảnh, cao ~63px (bản đầu ~130px có hàng nút riêng).
  Chờ = chip góc TRÁI dưới thanh trên cùng: icon kiếm + đồng hồ + ✕, z 14 (dưới mọi hộp thoại). Đừng làm to lại.
- **Admin**: ô "Thi đấu" ở admin.cozypi.com (`admin/src/thidau.ts`, đường `/api/thidau`) đọc `GET /api/thongke/thidau` của server
  game bằng secret `THONGKE_KEY` của Worker — ô DUY NHẤT của admin không qua GA.
- **Chưa đủ người**: người duy nhất tham gia được GIỮ CHỜ 10 phút (viên "Đang chờ người", vẫn chơi một mình được). Người mới
  rảnh nhận thẻ "X đang chờ đấu" — bấm Tham gia là thành trận NGAY. Đồng thời gửi THÔNG BÁO ĐẨY cho máy đã đóng app
  (thongbao.ts `choThiDau` — ĐỔI luật cũ "không push cho lời mời": tối đa 3 tin thi đấu/máy/ngày, cách mọi tin khác 30 phút,
  nghỉ giờ ngủ, bỏ máy tắt gợi ý `td_off`). Bản web iPhone không nhận push.
- **Mức hỏi lại cố ý LỎNG** (đang ít người online, cần tăng tương tác): bỏ qua thẻ → 3 phút, "Để sau" → 10 phút. Sự kiện
  `td_tat` (tắt công tắc) trong thống kê là tín hiệu để siết lại.
- **Server**: `apps/node-server/src/thidau.ts` (máy trạng thái, chỉ RAM, chạy trên kết nối `/ws/sanh`; tin `td_*` + `gy`),
  nối trong `sanh.ts`. Chỉ bản Node — `chao` kèm `td: 1`, client đặt `coThiDau`.
- **Phòng thi đấu** (`room.ts` `openThiDau`, `RoomState.thiDau`, `RoomInfo.thiDau`): `hostId` LUÔN rỗng (`chuMoi()` trả ''),
  phòng kín, người vào là sẵn sàng, đủ `n` người thì tự đếm ngược; hết `ROOM_LIMITS.thiDauChoMs` có ≥ 2 người thì chơi, còn 1
  thì `dongThiDau()` (tin `closed` code `thiDau`). KHÔNG có phòng chờ để về: `tolobby` bị bỏ qua, mọi `veLobby` = giải tán.
  Hết ván: ai cũng bấm "Chơi lại" thì ván mới (luật `again` sẵn có); người không muốn thì rời. Client giấu hàng "Về phòng
  chờ · Chỉnh bàn" (`ResultDialog` prop `thiDau`) và vẽ phòng chờ thành "Đang vào bàn…".
  NỢ: kho MySQL không giữ `thiDau` — server khởi động lại giữa trận thì phòng đó thành phòng thường không chủ.
- **App**: `lib/thidau.ts` (trạng thái) + `ThiDau.vue` (mount ở App.vue: thẻ đầu màn, viên chờ, lớp phủ trận) → emit `vao` →
  `vaoPhongThiDau` (cùng lối "được mời"). Công tắc "Gợi ý thi đấu" ở Cài đặt (`mm.goiYThiDau`, mặc định bật, chỉ hiện khi
  `coThiDau`). Sảnh nay nối khi bật MỘT trong hai công tắc; tắt "Nhận lời mời" thì khai `nm=0` → không lên danh sách mời / BXH.
- **Thống kê** (`tk-thidau.ts`, bảng `td_events`): server ghi từng sự kiện, ẩn danh (`who` = 12 ký tự băm danh tính sảnh),
  kèm nền tảng / ngôn ngữ / nước. Loại: td_dot · td_hoi · td_tra_loi · td_chia · td_cho · td_chon_the · td_van · td_choi_lai ·
  td_tat · td_push. Mỗi sự kiện cũng in một dòng log `[thidau] …`. Xem: `GET /api/thongke/thidau?ngay=30` + header
  `x-thongke-key` = env `THONGKE_KEY` (chưa đặt → 404). `/api/ping` `phong.thiDau` = {cho, tran, dot}.
- **Xếp nhóm theo ĐIỂM TUẦN** (23.11.2026): `lapCacTran` xin `diemTuan(ai)` (taikhoan.ts, quá 400 ms thì coi như 0), xếp giảm
  dần rồi cắt nhóm; hai người vừa đấu nhau thì thử đổi chỗ hai người kề để tách. Không có nguồn điểm → xếp đồng bộ như cũ.
- **Mặt người chơi khớp**: app gửi `?mat=` (mặt sảnh đã cấp, `matVaoPhong`) khi vào phòng thi đấu; room chỉ nhận cho phòng
  thi đấu, mặt phải thuộc `AVATARS` và chưa ai dùng.
- **"Chơi lại" không kẹt**: phòng thi đấu, từ lúc có 2 phiếu thì `thiDau.henLai` = +12 giây; hết hạn (alarm) vào ván với những
  người ĐÃ bấm, người đứng im nhận `closed` code `thiDau` rồi rời trận.

## THÁCH ĐẤU ONLINE + LỊCH SỬ VÁN (10.12.2026, mockup duyệt https://claude.ai/artifact/4RifJp5huH7JDz6kMaUsa6) — DEBUG TRƯỚC

KHÁC "Thách đấu ở bảng xếp hạng" ở trên (mời vào phòng chơi cùng lúc): đây là đấu BẤT ĐỒNG BỘ với bản ghi.
- **Luật** (`packages/engine/src/thach-dau.ts`, hằng `THACH`): 3 lượt thách/ngày (Premium 5, ngày theo giờ máy), mỗi lượt 1–3 người, phí
  **2.000 xu/người**, ai thắng cặp đấu **+5.000**. Hết hạn (24 giờ) hoặc bị từ chối → hoàn 2.000 (lời thách bằng link không phí, không hoàn).
  **NHIỀU XU HƠN THẮNG** (chủ dự án 10.12: "ai ăn đc nhiều xu ng đó thắng"); bằng xu → nhanh hơn (làm tròn 0,1 s) → ít lượt hơn.
  **Bỏ ngang (chưa lật hết bàn) là THUA** kể cả lúc bỏ đang nhiều xu hơn (server `/api/thach/ket`).
- **Chọn ai**: 10 người gần hạng mình trên **bảng Tuần** (5 trên + 5 dưới, mép bảng dồn sang phía kia — `cuaSoHang`). Chưa có hạng tuần này
  hoặc bảng < 11 người → bảng tuần trước. Không hạng cả hai tuần → chỉ nhận. Server TÍNH LẠI cửa sổ lúc tạo (`taikhoan.ts cuaSoTuan`, đếm
  thẳng — không dùng `tong` của `topTuan` vì bộ đệm cũ làm lệch cửa sổ). Máy chỉ thấy `tk` (HMAC danh tính), không thấy mã khách.
- **Người thách chơi trước** bàn 12/20/30 thẻ cổ điển (không thẻ đặc biệt — `cauHinhThachDuoc`), lật hết bàn mới gửi; phí trừ SAU KHI server
  nhận (`tieuXu(phi, 'thach')`). Xu ăn trong ván thách CỘNG VÀO TỔNG như ván thường (chủ dự án 10.12: "cộng vào tổng chứ?"); bỏ ngang thì không. Server PHÁT LẠI mọi ván (`phatLaiThach`) — không tin số máy gửi.
- **Người nhận** đấu cùng seed + luật; dải đua trên bàn (GameScreen prop `dua`) hiện xu + cặp của người thách ở CÙNG giây chơi
  (`xuTaiMoc`/`capTaiMoc`; `session.elapsed` tính bằng GIÂY, bản ghi tính ms — đã nhầm một lần).
- **Thưởng/hoàn** phát một lần ở `/api/thach/thuong` (đánh dấu trong UPDATE), máy nhớ mã `mm.thachDaNhan` rồi `store.addScore` + `ghiThuong(xu, 0)`.
- **SỬA SAU RÀ SOÁT ĐỘC LẬP (11.12.2026) — đừng gỡ:**
  - Thưởng GIAO HAI BƯỚC: cờ 0 → 2 (`giao_den`/`giao_tu` = lúc giao) → máy cộng xong gọi `/api/thach/thuong/xac` → 1; quá 2 phút chưa xác
    nhận thì giao lại (phản hồi rơi không mất xu; máy chống cộng trùng bằng mã).
  - Phí: `thach.phi_da` (dòng mới 0, dòng cũ mặc định 1). Máy trừ qua `thdLib.truPhi` (nhớ `mm.thachDaTru`) rồi `/api/thach/da-tru`;
    `hop` trả `phiNo` cho lời chưa báo → `taiHop` trừ bù. Người thách chỉ được thưởng/hoàn khi `phi_da = 1`.
  - LINK không thưởng người tạo khi người chơi link thua (link không phí → từng là vòi xu bằng danh tính khách giả).
  - Đã nhận bàn ('dang') quá `THACH.DANG_TOI_DA_MS` (1 giờ) → `chotDang` chốt THUA. Hết hạn chỉ áp cho 'cho' (không hoàn phí cho 'dang').
    Ván thách KHÔNG lưu để khôi phục (`persistGame` bỏ qua khi `thDang`) — F5 không dựng lại thành ván thường. `moiCho` chỉ gồm 'cho'.
  - `/ket` gửi lại sau khi đã ghi → trả đúng kết quả cũ (không 409, không lưu thêm ván). `/tao` chạy tuần tự (`tuanTu`), kiểm `SO_THE`.
  - Người nhận chỉ xem ván người thách (`/api/van/xem`) sau khi đã đấu xong / từ chối. `cungBan` so cả `xaoDeu`.
  - Máy từng dính thách (`mm.thachCo`, `daDungThach`) tải hộp lúc mở app dù không bật debug (nhận thưởng link). Lỗi gửi kết quả link → về trang link.
  - `/api/thach/tim` (tìm tên toàn bộ người chơi, ô tìm của ThachMoi khi debug) — máy chủ không chặn debug (vốn đã thách được mọi người).
- **Lịch sử ván**: MỌI NGƯỜI (không chỉ debug) gửi ván một mình / đấu máy / Thử thách ngày khi xong (`luuVanVuaXong`, hàng chờ gửi bù
  `mm.vanChoGui`). Server `van_luu` giữ 200 ván/người, 30 ngày. Xem lại: `XemLaiVan.vue` = chế độ người xem của useGameSession + đầu đọc tua.
- File: server `apps/node-server/src/thachdau.ts` (bảng `van_luu`, `thach`, `thach_nguoi`), client `lib/thach-dau.ts`, `ThachDau.vue`,
  `LichSuVan.vue`, `XemLaiVan.vue`, App.vue (`thDang`, `xongThach`). Smoke MySQL thật: `tools/smoke-thach-dau.mjs` (docker.yml).
- **Debug**: nút Thách đấu + dải lời mời ở màn Online, Lịch sử ván, `taiHop` lúc mở app — chỉ khi bật debug (mang DauDebug).
- **Chưa làm** (mockup có): cài đặt "Không nhận lời thách", trần 3 lời thách còn hạn từ cùng một người, dải lời mời ở trang chủ, ván Online vào lịch sử,
  deep link `?t=` trong app native (web đã chạy).
- **Thách bằng link** (10.12): GỘP vào bước Tạo của màn Thách đấu (chọn "Người gần hạng" / "Bằng link") — chủ dự án: "nhiều nút quá rồi",
  đừng thêm nút ở sảnh Online. Trang link `ThachLink.vue` mở từ `?t=MÃ` (App.vue, ẩn ở bản cổng `laCong`) — KHÔNG cần debug, ai mở cũng
  đấu được (máy mới tự tạo mã khách). Lịch sử ván chuyển thành icon trên đầu màn Thách đấu.
- Thống kê: `thach_tao`, `thach_moi_nhan`, `thach_nhan`, `thach_tu_choi`, `thach_het_han`, `thach_xong`, `thach_thuong`, `lich_su_mo`, `xem_lai`, `tieu_xu{noi:thach}`,
  `thach_tb_bat{kq}`, `thach_tb_tat`, `thach_tb_mo`, `kieu_choi{kieu:'thach'}`.
- **ĐỔI 10.12 chiều (mockup duyệt https://claude.ai/artifact/AuLZiaQMo6Hg6DsokRZ3xk) — GHI ĐÈ các dòng trên nếu khác:**
  - Hạn mức (11.12.2026 ghi đè): **3 LƯỢT/ngày, mỗi lượt ≤ 5 người** (`THACH.LAN_NGAY`, `NGUOI_LAN`; một link = 1 lượt; `daDung` đếm
    dòng `thach`). NGÀY theo giờ MÁY CHỦ + múi giờ máy gửi lên (`tz`, `ngayTheoTz`) — không tin ngày máy (đổi ngày là lách lượt).
  - **Tạm thách được MỌI người** (chủ dự án: "chưa giới hạn 10 người"): `tk` = danh tính MÃ HOÁ AES-GCM (giải được, `giaiTk`),
    server chỉ kiểm có thật + không phải mình. 10 người gần hạng còn là GỢI Ý. Mã chống trùng thưởng vẫn dùng HMAC cũ (`tkCu`) — đừng đổi.
  - **Chỗ đặt (11.12.2026, mockup A duyệt https://claude.ai/artifact/3wYuXCsC7BYFetTGJGFSXi — thay bản "kiểu thứ 3 của Chơi nhanh")**:
    TAB thứ hai của sảnh Online (`ThachTab.vue`; tab nhớ ở lib/thach-dau `tabOnline`, chuông `ThachNutDau` lên tiêu đề khi mở tab).
    Lời mời (Đấu/bỏ ngay trên dòng) · một dòng Đã gửi · một dòng Lịch sử (mở hộp `ThachDau.vue` đúng tab qua prop `tab`) · nút Thách mới.
    Trang **Thách mới** = `ThachMoi.vue` (lớp phủ ở App, `moThachMoi(soThe?, nguoi?)`): ô Đối thủ → bảng chọn riêng (lọc Gần hạng /
    Đang online / Đã đấu + tìm tên, "còn n/5 hôm nay"), 4 cấp bàn, nút gửi ghi tổng phí; link = nút nhỏ dưới ô Đối thủ. Thẻ người
    chơi ở BXH bấm Thách đấu → mở trang này điền sẵn người + bàn. Chơi nhanh trở lại 2 kiểu; ô Online trang chủ có số đỏ lời chờ
    (bấm khi có lời chờ → mở thẳng tab Thách đấu). Người đã chọn = `thach th-tim` + dấu tích trắng.
  - **Thông báo lời thách** (chỉ app): công tắc thứ 3 `mm.thongBao.thach` (lib/thong-bao `batThach`/`tatThach`), gửi kèm danh tính
    (`khach` / `tkToken` — `token` của body là mã push). Server `push_subscriptions.thach_on/player/thach_cho/thach_ten/thach_sent`;
    `thachMoi` cộng tin chờ, `vongThach` (mỗi phút) gửi ngoài 22h–7h giờ máy, cách ≥10 phút/máy, gom thành "N lời thách". Bấm tin →
    `?thach=1` → mở hộp. Ô "Báo khi có người thách bạn · Bật" trong ThachChon (ẩn khi đã bật / web); công tắc "Lời thách" ở Cài đặt (debug).


**10.12.2026 tối (mockup duyệt XTdqTr2nhMXW1oJKDMte8V + TGJ5WN8tKtpGwDodP9Q2y5):**
- Luật: hạn lời thách **7 ngày** (`THACH.HAN_MS`), người nhận tối đa **10 lời chờ** (từ 11.12.2026) (`CHO_TOI_DA`, server `dayHop` — chặn `loi: dayHop`,
  `ung-vien` gắn `day`), **4 cấp 16 · 20 · 30 · 42 thẻ** (`SO_THE`; App map cấp qua `BOARD_SIZES`, đừng viết bảng số tay).
- Chơi nhanh · Thách đấu bản GỌN: lời chờ = số đỏ trên nút đồng hồ, chuông bật thông báo = nút tiêu đề (`ThachNutDau.vue`, gắn ở
  `wizard-head` của MenuScreen); không còn dải tím / ô thông báo / dòng "bảng tuần"; thanh chốt một dòng, phí trong nút.
- Bảng xếp hạng (DEBUG): bấm dòng → `TheNguoiChoi.vue` (popup giữa màn: hạng tuần/mọi lúc, xu, % thắng, đối đầu 30 ngày, 4 cấp,
  Thách đấu, Mời chơi ngay nếu rảnh online); nút "Thách" nhỏ trên dòng ẩn khi debug (`thachNho`). Mỗi dòng `/api/bxh` mang `tk`
  (taikhoan `datTk` ← thachdau `tk`, AES-GCM, IV ngẫu nhiên nên đổi mỗi lần tải). Số liệu thẻ: `POST /api/thach/nguoi {tk}`
  (taikhoan `hoSo`); `doi` tính PHÍA NGƯỜI HỎI (`n.ket` lưu phía người nhận).
## Bảng xếp hạng: tải thêm khi cuộn + lọc người online (23.11.2026, chủ dự án: "lazyload để load thêm những người đang ẩn", "filter đi để mời thách đấu cho dễ")

- **Tải thêm**: giữa top 20 và 3 người chót là vùng xương xám (`li.cho-them`); IntersectionObserver (root = `.body`) thấy nó là
  gọi `trangBxh(loai, tuan, tu)` → `POST /api/bxh {tu}` → 20 dòng kế kèm `hang`, nối vào `them`. Giáp 3 người chót (`het`) thì
  vùng đó mất. KHÔNG có nút bấm. Đổi tab / tuần / tải lại là xoá `them`. Dòng mình: đã tải tới thì dòng ghim ở đáy tự ẩn.
- **Server** (`taikhoan.ts` `trangBxh` + hàm thuần `catTrangBxh`, có test): KHÔNG `UNION` rồi sắp toàn bảng (EXPLAIN xấu) — mỗi
  bảng lấy `tu + 25` dòng đầu theo index điểm, gộp, xếp bằng đúng luật của top, BỎ khoá đã nằm trong top cache + 3 người chót
  rồi mới cắt → các trang không lặp/hụt ai ở chỗ hoà điểm. `tu` tối đa 500. Không cache trang sau. App cũ không gửi `tu` → y cũ.
- **GỌN (23.11.2026, chủ dự án: "giao diện này rối quá")**: nút lọc là CHIP trên hàng tiêu đề (chấm + số + icon lọc, tên đầy
  đủ ở aria-label); đáy bảng chỉ còn dòng của mình — bỏ dấu `···` và dòng người đứng trên. Đừng đưa nút lọc về giữa bảng.
- **Lọc online**: nút "N người đang online" LUÔN hiện (không ai online → "Chưa ai online", mờ, không bấm được). Danh sách lấy từ
  server `POST /api/bxh {online: true}` → `bangOnline`: mọi danh tính đang nối sảnh (`sanh.dsAi()`, tối đa 60) kèm HẠNG THẬT,
  cả người ngoài top 20. Bật lọc: ẩn bục + bảng thường + dòng ghim, chỉ còn người online + nút Thách.
- **Nút "Chơi lại" ở bảng kết quả** KHÔNG đổi chiều cao khi người khác đã bấm (chủ dự án 23.11.2026: "đã có thông báo rồi… đừng
  để nó bị thay đổi chiều cao"): bỏ dòng phụ "X đang chờ bạn" + viền sáng, chỉ thêm icon bàn tay nhỏ trước chữ.

## Cài đặt nổi khối + khung chat gọn + nút mời hiện ngay (22.11.2026, mockup duyệt https://claude.ai/artifact/74bGgXpFDdDXSEXVwEWe6k mục 1–3)

- Trang Cài đặt: mỗi dòng `.item.thach` (khối thạch), icon trong ô màu `.cd-o .cd-<màu>`, công tắc/dải chọn lõm-nổi. Luật
  CHỈ áp trong `.cd-the` — menu ☰ dùng chung `.item/.sw/.nac` giữ dáng cũ. BẪY: `.item > span:not(.nac):not(.tk-chu)
  { flex: 1 }` làm ô icon giãn hết dòng — đã ghi đè bằng `.cd-the .item.thach > span.cd-o`.
- Nói nhanh: `ICON_NOI` (lib/noi-nhanh.ts) + `IconNoi.vue` — CÙNG icon ở dòng trong khung và trong bong bóng (LoiNoi).
  Thêm câu mới vào `QUICK_SAYS` phải thêm icon (test noi-nhanh bắt). `EMOJI_NOI` còn lại chỉ vì test cũ.
- Bảng emoji: 24 cái cố định `BANG` (EmojiBar.vue), 3 hàng × 8, không tiêu đề/nhóm/cuộn. Server vẫn nhận đủ QUICK_EMOJIS.
- Thanh chat (EmojiDock) CHỈ LÀ HÀNG NÚT, KHÔNG dải nền/viền (23.11.2026, chủ dự án: "cao quá, đè vào các nút chức năng… cho
  bằng với trước kia"): đệm 2px, cao 42px = `--eb-dock-h`. Bản 22.11 có dải nền mờ: trên iPhone cộng vùng an toàn đáy thành
  82px, máy nhỏ đè nút "Thoát phòng" ở bảng kết quả. Đừng thêm lại nền cho thanh.
  Thanh LÚN vào vùng an toàn đáy tối đa 18px (`--eb-lun`, global.css — chủ dự án: "hạ xuống đi, để vùng an toàn tối thiểu"):
  iPhone chừa 16px cho vạch Home; `.eb-cho` và đệm đáy của ResultDialog trừ đúng `--eb-lun`. Mockup: https://claude.ai/artifact/TfHKfN2R5nvi7diEVPro7A
- Nút "Mời người online" hiện NGAY lúc tạo phòng: `coSanh` (lib/sanh.ts, nhớ ở `mm.coSanh`) = server này có sảnh →
  `dsMoi` khởi đầu `[]` thay vì `null`. Trước phải chờ lượt `/api/sanh/ds` đầu tiên.

## Trang Tài khoản mới (22.11.2026, mockup duyệt https://claude.ai/artifact/KzuWVG5QwHxQ13Hi7AUN3C)

- Thẻ hồ sơ vàng · hai ô Xếp hạng (hạng tuần `hangXu`) / Danh hiệu (vạch tiến độ) · vòng tỉ lệ thắng + 4 số.
- Kỷ lục KHÓ TRÊN DỄ DƯỚI: theo số thẻ (Chiến dịch đọc `campaignSpec(n).pairs`), cùng số thẻ thì Chiến dịch trên rồi màn
  cao trên. Bàn thường GỘP THEO SỐ THẺ, giữ điểm cao nhất (khoá cũ classic:L3/L4 cùng 12 thẻ từng thành hai dòng trùng).
  Nút "Phá" → emit `pha-ky-luc` → App `phaKyLuc` vào thẳng màn / cỡ bàn (1 người, luật mặc định).
- BẪY: `:global([data-theme='dark'] .panel)` của BXH đặt biến cho MỌI `.panel` (vd `--ban-nen`) và skin có lớp `.nac` —
  biến/lớp ở đây đặt tiền tố `--kl-` / `.kl-` để khỏi đụng.
- **SERVER GAME Ở LẠI NODE, KHÔNG CHUYỂN BUN (đo 22.11.2026, chủ dự án chốt "không làm")** — đừng đề xuất lại nếu chưa có
  số mới. Bài đo `tools/so-runtime.mjs` (cùng `dist/server.mjs`, 250 phòng × 4 người giả lật liên tục 40 s, trung vị 3 lượt),
  chạy trên Linux x64 bằng workflow tay `so-runtime.yml` (kèm 12 smoke + smoke deploy MySQL dưới Bun — đều QUA):
  Node 26.13 ↔ Bun 1.4.5 = RSS rỗi 67 ↔ 48 MB · RSS đỉnh 174 ↔ 120 · RSS sau khi mọi người rời 186 ↔ 100 · khởi động 73 ↔ 53 ms ·
  file tĩnh 7352 ↔ 8091 req/s · CPU cho cùng tải 3,7 ↔ 4,2 s (Bun TỐN HƠN ~12%) · trễ lật p50 0,17 ↔ 0,19 ms, p99 ~1 ms cả hai.
  Tức Bun chỉ hơn RAM (vài chục MB) và khởi động; CPU thua nhẹ, độ trễ như nhau. Trên macOS arm64 với Node 24 thì Bun hơn cả
  CPU (−13%) — ĐỪNG lấy số Mac làm chuẩn. Vì sao không "nhanh như trên mạng": server đi qua lớp giả lập Node của Bun
  (`node:http` + `ws` + `mysql2`), việc chính là JS thuần (luật ván, JSON) nên là V8 đấu JavaScriptCore; số quảng cáo đo
  `Bun.serve`/WebSocket gốc — muốn có phải viết lại tầng mạng và mất khả năng chạy Node. Tải thật quá nhẹ (250 phòng ≈ 10% một
  nhân). Nếu sau này cần RAM cho máy Dallas 768 MB: code KHÔNG phải sửa, chỉ đổi Dockerfile (ảnh nền, CMD, HEALTHCHECK `node -e`)
  + `/api/ping` (Bun tự xưng `node v26.x`; `vongSuKien` ra 0 vì phép trừ chu kỳ lấy mẫu chỉ đúng với Node) — thử máy Dallas
  bằng nhãn ảnh riêng trước. CHƯA thử dưới Bun: ảnh Alpine/musl thật, gửi push thật, đăng nhập Google/Apple, chạy dài ngày.
  Bun 1.1.9 không chạy nổi (thiếu `fs/promises.statfs`) — dùng bản mới. Smoke `smoke-noi-nhanh` + `smoke-chat-limit` đang hỏng SẴN (không
  đọc được `QUICK_SAYS`/`QUICK_EMOJIS` từ nguồn engine) — không liên quan runtime.
- **ĐÃ TẮT 29.11.2026** (chủ dự án: "bỏ luôn đi" — người chơi dần biết phòng bot là giả; cũng KHÔNG làm bot giả người có hồ sơ/BXH).
  Container `bot` đã xoá trên da-2, `cap-nhat.sh` không dựng lại, compose giữ khối sau `profiles: ["bot"]`. Sảnh nay chỉ có phòng người
  thật — số phòng công khai có thể là 0. Code `phong-bot.ts` còn nguyên (thử tải `PHONG_THU=1`). Phần dưới là lịch sử:
- **PHÒNG BOT THƯỜNG TRỰC (22.11.2026, chủ dự án) — `apps/node-server/src/phong-bot.ts`, MODULE RIÊNG, server KHÔNG biết gì về nó.**
  Mỗi bot là một kết nối WebSocket thường (như `tools/gia-nguoi.mjs`): bot đầu `POST /api/rooms` nên làm chủ phòng, bot hai vào
  sau. Vòng lặp: phòng chờ `CHO_MS` (30 s) → bốc mức máy (CHỈ gà mờ · gà cứng · báo đen — chủ dự án: mãnh hổ/rồng thần "khó quá"; biến `MUC`; hai bot lệch ≤ 1 cấp) + số thẻ (`THE_MIN`–`THE_MAX`, 12–59) →
  Bắt đầu → chơi bằng AI của engine (`botPick/observe/botThinkMs`, chỉ nhìn bàn công khai) → bảng kết quả `XEM_KQ_MS` → `tolobby`.
  Người vào lúc chờ thì CHƠI CÙNG (bàn tối thiểu 20 thẻ khi 3 người, 28 khi 4), vào giữa ván là khán giả (luật phòng sẵn có).
  Người chưa bấm Sẵn sàng khi hết giờ: nhắc + chờ thêm 15 s, vẫn im thì mời ra (không thì phòng kẹt). Mọi người thật đã sẵn
  sàng → vào ván sau 5 s. Sau ~`DOI_SAU` ván (10 ± 2) và KHÔNG còn người thật trong phòng: rời, lập phòng MỚI với TÊN MỚI.
  TÊN lấy từ bộ sinh tên người chơi (`apps/web/src/lib/ten-goc.ts` — phần thuần tách từ ten-ngau-nhien.ts, dùng CHUNG: đổi
  danh sách là đổi cho cả hai). Chủ dự án chọn "cơ chế riêng, hạn chế can thiệp server" và "bot lấy tên người chơi" → ĐỪNG thêm
  cờ `may`/cửa riêng ở room.ts cho nó. Hệ quả đã chấp nhận: thắng bot tính như thắng người; bot hiện trong sổ phòng như người;
  phòng công khai mới vẫn đi qua luật thông báo "có phòng mới" (thongbao.ts: mỗi mã phòng một lần, có giãn cách).
  Gói: `build.mjs` ra file THỨ HAI `dist/phong-bot.mjs` trong CÙNG ảnh; chạy ở container riêng `node dist/phong-bot.mjs` với
  `MM_SERVER=http://server:8080` (+ `SO_PHONG` mặc định 2). SIGTERM = bot rời phòng gọn; bị giết ngang thì phòng treo "đang chơi"
  tới hết hạn rớt mạng 5 phút. Thử máy: server `PORT=8795` + `MM_SERVER=… CHO_MS=8000 DOI_SAU=2 THE_MAX=16 node dist/phong-bot.mjs`,
  thả người bằng `gia-nguoi.mjs <mã>` (`--no-ready` để thử nhánh mời ra).
- **GHÉP TRẬN THI ĐẤU TỰ ĐỘNG: TẠM TẮT từ 22.11.2026 (1.9.29)** — chủ dự án: "hơi phiền mà hiệu quả không cao". Công tắc ở
  `apps/node-server/src/index.ts` `THI_DAU_BAT` (= biến môi trường `THI_DAU=1`, MẶC ĐỊNH TẮT): tắt thì sảnh không dựng thi đấu
  → không ai bị hỏi `td_hoi`, không tin đẩy thi đấu, lời chào sảnh không kèm `td:1` nên app tự ẩn công tắc "Gợi ý thi đấu".
  Code thi đấu (thidau.ts, ThiDau.vue, phòng thi đấu, thống kê) GIỮ NGUYÊN — bật lại chỉ cần đặt `THI_DAU=1` cho server,
  không cần bản app. Mọi mục "THI ĐẤU" phía trên mô tả lúc BẬT.
- **TÊN NGẪU NHIÊN 9 NGÔN NGỮ (22.11.2026, 1.9.29)**: `lib/ten-goc.ts` có bộ riêng cho vi · en · id · tr · ja · ko · zh · zh-TW · th
  (bảy tiếng sau "ghép thẳng được", chủ dự án chọn làm trước; người mới VÀ bot phòng cùng dùng). es · pt · fr · it · de · ru
  CHƯA có — vẫn tiếng Anh, vì giống ngữ pháp/đuôi tính từ phải khớp. ja/zh/zh-TW/th viết LIỀN, không dấu cách. Tên do máy
  ghép, CHƯA có người bản xứ duyệt.
- **VIÊN TỶ SỐ LOẠT Ở BÀN ≥3 NGƯỜI NẰM GÓC DƯỚI-PHẢI AVATAR (22.11.2026, 1.9.30)** — `.strip.dong .pchip .wins` (OnlineGame)
  và `.strip.dong .player .wins` (PlayerStrip): `left: 21px; bottom: 3px` (chip đang đi `bottom: 5px`, trên thanh giờ lượt).
  Trước ở góc TRÊN-TRÁI của chip (2px/2px): chip `overflow: hidden` + bo góc cắt lẹm vòng trắng và đè lên mặt (chủ dự án gửi
  ảnh). ĐỪNG đặt huy hiệu absolute sát góc chip; skin bo tròn hơn thì lẹm nhiều hơn. Hai file phải sửa CÙNG nhau.
- **Ô "CHƠI ONLINE" HIỆN CẢ SỐ PHÒNG ĐANG CHƠI (22.11.2026, 1.9.31)** — chủ dự án: "hiện cả số phòng đang chơi có thể vào xem".
  Huy hiệu `.so-phong` (MenuScreen): [chấm xanh nếu có phòng chờ] [👥 số người online | số phòng chờ] │ [xô bỏng ngô + số
  phòng `dangChoi`] (`lib/so-phong-cho.ts` `demPhongXem`/`soPhongXem`, cùng lần hỏi `/api/rooms/public?v=2`; khoá dịch
  `menu.soPhongXem` 15 ngôn ngữ). Ô chỉ rộng ~111px: "99+" người kèm số phòng xem thì BỎ chấm xanh (`.chat`) cho khỏi tràn.
  Có phòng bot thường trực nên số này gần như luôn ≥ 2.
- **Phòng bot — BẪY ĐÃ GẶP trên Dallas (22.11.2026)**: chủ phòng gửi `config` rồi `start` LIỀN NHAU thì server thật (có MySQL)
  có thể xử lý Bắt đầu TRƯỚC khi cấu hình áp → có người vào mà bàn vẫn 12 thẻ (máy không MySQL không tái hiện được). phong-bot.ts
  nay gửi thay đổi (số thẻ, đội) rồi CHỜ `room` mới mới bấm Bắt đầu. Bốc bàn theo SỐ THẺ (mỗi cỡ một mục), không theo cấp —
  36 và 42 thẻ mỗi cỡ chiếm 9 cấp nên bốc theo cấp lệch về bàn to. `BOT_DEBUG=1` in dòng lúc bấm Bắt đầu.
  Chạy thật: service `bot` trong compose máy Dallas (my-secrets `docs/services/latthe-tierhive.md`), ~17 MB RAM.
- **Phòng bot — DEPLOY LẠI KHÔNG ĐỂ PHÒNG MA (22.11.2026)**: chủ dự án báo "deploy lại bot thì các ván đấu cũ bị treo" — server giữ
  phòng qua MySQL còn bot quên sạch, mở phòng mới → sổ phòng còn phòng chờ 1 bot chết (nằm tới `EMPTY_LOBBY_MS` 15 phút) và ván
  "đang chơi" đứng đồng hồ (tới hạn rớt mạng 5 phút). Nay phong-bot.ts GHI mã phòng + token + số ván ra `TEP_TRANG_THAI`
  (mặc định `/data/phong-bot.json`, compose gắn `./bot-data:/data`) và lúc khởi động VÀO LẠI phòng cũ bằng token — ván dở chơi
  tiếp (đã thử: tắt êm, `kill -9`, đều vào lại). Tắt module KHÔNG gửi `leave` nữa (`ROI_KHI_TAT=1` mới rời hẳn). Phòng không
  còn (hỏi `GET /api/rooms/<mã>` → `exists:false`) hoặc server cấp token mới (mất chỗ) thì mở phòng mới. Không có volume thì
  quay về cách cũ (mở phòng mới, để lại phòng ma) — ĐỪNG bỏ volume `bot-data`.
- **TỶ SỐ LOẠT DO SERVER ĐẾM (23.11.2026, 1.9.32)** — chủ dự án: "vào phòng bất kỳ đang chơi đều 0-0-0". Trước chỉ đếm ở client
  (`useOnlineRoom.seriesWins`, trong RAM của từng máy) nên khán giả, người nối lại, người vào giữa loạt đều thấy 0. Nay
  `room.ts` `afterEvents`: hết ván thì `RoomState.soVan`++ và người đứng đầu bảng `RoomPlayer.thang`++ (hoà: không ai — cùng luật
  client cũ); `RoomInfo` mang `soVan` + `players[].thang`. Client: CÓ `soVan` = lấy theo server ở mọi tin `welcome`/`room`
  (`layLoatTuServer`) và thôi tự cộng; server cũ không gửi thì đếm tại chỗ như trước. `thang` lưu MySQL (`room_players.series_wins`,
  tự thêm cột qua `VA_COT`) nên qua lần thay ảnh vẫn còn; `soVan` chỉ trong RAM (về 0 sau khởi động lại — chỉ ảnh hưởng chữ
  "Ván N" trên ảnh chia sẻ). Đếm theo ID người chơi (đổi tên giữa phòng không mất), client vẫn tra theo TÊN.
- **BACK CỦA MÁY GIỮA VÁN ONLINE → MÀN ONLINE (23.11.2026, 1.9.32)** — chủ dự án: "thoát một màn chơi online thì ra trang lobby,
  đừng ra trang chủ". Nút ✕ đã vậy từ 16.11; còn sót đường Back (vuốt cạnh iOS, nút Back Android/trình duyệt): App gọi
  `requestHome` → trang chủ. Nay App gọi `OnlineScreen.requestBack` (đang chơi / bảng kết quả / đang xem → `veManOnline`, vẫn hỏi
  đầu hàng như cũ). Nút LOGO vẫn `requestHome` → trang chủ. `test/thoat-ve-online.test.ts` canh cả hai.
- **SỐ NGƯỜI ONLINE PHẢI KHỚP GIỮA TRANG CHỦ VÀ MÀN ONLINE (23.11.2026, 1.9.33)** — chủ dự án: trang chủ không hiện ai, vào sảnh
  lại ghi "1 người đang online". Cả hai đọc chung `soNguoiOnline` (lib/sanh.ts = số kết nối sảnh TRỪ chính mình), nhưng bản cũ
  trừ MỘT LẦN lúc nhận số: hỏi `/api/rooms/public` đúng lúc sảnh vừa nối (server đã đếm mình, lời chào chưa về) là tự đếm mình
  thành một người. Nay `soNguoiOnline` là `computed` từ số THÔ của server, trừ mình khi đang nối sảnh hoặc đã nối lúc hỏi.
  Số này CHỈ đếm app đang nối sảnh: bot phòng (chỉ nối phòng) KHÔNG được tính.
- **CHỈ VÀO LÀM NGƯỜI CHƠI TRƯỚC KHI CHỦ PHÒNG BẤM BẮT ĐẦU (15.12.2026)** — chủ dự án: bấm thông báo "có phòng mới" là vào
  thẳng ván người ta sắp chơi, họ không kịp kích. Bấm Bắt đầu mở pha chọn số thẻ (`chon`) mà phòng VẪN 'lobby' → người mới vào
  lúc đó (room.ts `daBamBatDau`) là KHÁN GIẢ, không nhường ghế máy. Smoke: `tools/smoke-chon-the.mjs` kịch bản 5.
- **VAI NGƯỜI XEM LÀ LỰA CHỌN ĐƯỢC GIỮ (23.11.2026, 1.9.34)** — chủ dự án: "vào phòng với tư cách người xem thì kết thúc lại là
  người chơi… người trong phòng chờ có thể chọn mình là người xem… đang xem thì sang phòng chờ cũng là người xem, trừ khi bấm
  chuyển sang người chơi". BỎ luật cũ "khán giả gặp phòng chờ còn chỗ thì tự vào làm người chơi" (useOnlineRoom tự nối lại).
  Server (`room.ts` fetch): `?xem=1` → `acceptSpectator` kể cả khi phòng chờ còn chỗ. Client: `muonXem` bật từ lúc server nhận
  mình làm người xem, mọi lần nối lại không token đều khai `xem=1`; tắt khi bấm "Vào chơi" (`vaoChoi`) hoặc vào phòng khác.
  Phòng chờ: người xem thấy thẻ "Bạn đang xem" (`.the-xem`, màu trời, có bản tối) + nút "Vào chơi" khi còn chỗ; người chơi
  KHÔNG phải chủ phòng có nút nhỏ "Chỉ xem" (`chuyenXem`: gửi `leave` trả ghế rồi nối lại `xem=1`). Chủ phòng không có nút này
  (phải có người bấm Bắt đầu). Đổi vai = NỐI LẠI vì nhãn socket (`spectator` / id người chơi) gắn lúc mở, không đổi được.
  App bản cũ vẫn tự vào ghế như trước (code tự nối lại nằm trong gói cũ). Bot phòng: còn người XEM thì chưa đổi phòng.
- **"NGƯỜI ĐANG ONLINE" TÍNH CẢ MÌNH Ở MỌI NƠI (23.11.2026, 1.9.34)** — chủ dự án: số ở phòng chờ và ở bảng xếp hạng không nhất
  quán, "bảng xếp hạng đang bỏ tôi, cho thêm vào đi". `lib/sanh.ts`: `soNguoiOnline` = `soNguoiKhacOnline` + 1 (ô Chơi online,
  đầu màn Chơi online); BangXepHang `dsOnline` nhận cả dòng `toi` (nhãn "Bạn", không chấm xanh, không nút Thách). Hệ quả: ô trang
  chủ LUÔN có số người ≥ 1. Ba nơi vẫn có thể lệch nhau vì định nghĩa khác: sảnh đếm MỌI app đang nối, bảng xếp hạng chỉ đếm
  người đã có dòng trên bảng (đã chơi ít nhất một ván) — chưa gộp.
- **Ô "CHƠI ONLINE": ĐỦ BA CON SỐ (23.11.2026, 1.9.35)** — chủ dự án: "thường chỉ thấy có 2 thông số". Huy hiệu `.so-phong` =
  👥 người online (kể cả mình, luôn ≥ 1) · chấm xanh + SỐ phòng đang chờ · xô bỏng ngô + số phòng đang chơi; số nào 0 thì ẩn ô đó
  (`.sp-o`). Bản 1.9.31 chỉ in số phòng chờ khi không ai online → từ khi tính cả mình nó chỉ còn là cái chấm. Đo 390px: thường
  95/111px; hai số chạm trần ("99+", "9+") thì lớp `.chat` thu chữ 10.5px → 96px. Thêm ô thứ tư là tràn — đừng.
- **BẢNG XẾP HẠNG: KHÔNG LÀM MỜ BẢNG CŨ, DÒNG TRƯỢT VỀ CHỖ MỚI (23.11.2026, 1.9.35)** — chủ dự án: "kết quả cũ đang hiện mờ, cứ
  hiện bình thường đi; khi kết quả mới có thay đổi thì di chuyển vị trí" (đảo quyết định 19.11 "hiện bảng mờ là được"). Bỏ
  `opacity .45` của `.mo`. `BangXepHang.vue` `chupViTri`/`truotDong` = FLIP bằng Web Animations: chụp vị trí theo `data-k`
  (tên + mặt + số khách — bảng công khai không có id; trùng khoá thì bỏ qua) trước khi gán `bang`, vẽ xong cho ô trượt 520ms.
  CHỈ khi số mới thuộc cùng tab + cùng tuần (`cungBang`); bục top 3 và danh sách giữa đều trượt; tôn trọng giảm chuyển động.
- **Phòng bot — NHỊP BÁO SỐNG 8 GIÂY + TỰ VÀO LẠI GHẾ (23.11.2026)**: server coi im quá `SILENT_MS` 20 s là mất kết nối; bot không
  tới lượt chỉ gửi `alive`, mà nhịp cũ đúng 20 s → thỉnh thoảng bị đánh dấu rớt, trúng lúc `tolobby` là bị GỠ khỏi phòng (Dallas
  23.11: phòng còn một bot, bấm Bắt đầu mãi `not-enough`, và phòng "còn chỗ" đó bắn thông báo đẩy tới 46 máy). Nay `alive` 8 s;
  ở phòng chờ bot nào không còn trong `players` thì vào lại như người mới, thiếu bot thì KHÔNG bấm Bắt đầu, 90 s không chữa
  được thì đổi phòng. `BOT_DEBUG_ROI=1` cho bot thứ hai tự rời ghế một lần để thử nhánh này.
- **CHỌN SỐ THẺ TRƯỚC MỖI VÁN (23.11.2026, 1.9.36; mockup duyệt https://claude.ai/artifact/1ZLCzgAHHk6gZYm5eFggFr)** — chủ dự án bỏ bản
  đầu (vẽ lại bảng kết quả): "giao diện hiện tại không phải update gì, chỉ thêm thôi… đừng giải thích nhiều… bỏ chữ thẻ… 3 giây".
  Chủ phòng bấm Bắt đầu (hoặc cả phòng bấm Chơi lại) → server KHÔNG đếm ngược ngay mà mở lượt chọn `CHON_THE_MS` = 3 s
  (`room.ts` `moChonThe` → `chotChon`; `RoomInfo.chon { id, ds, phieu, con }`, tin mới `t:'chon'`). Ba ô = bậc dưới · hiện tại ·
  bậc trên của thang số thẻ thật (engine `luaChonSoThe`; hai đầu thang trượt cửa sổ: 88 → 56·72·88, 4 → 4·6·12). Chốt bằng
  `chotSoThe`: số đông; hoà thì bốc trong các số dẫn đầu; không ai chọn thì giữ nguyên. Mọi NGƯỜI THẬT đang nối đã chọn thì chốt
  sớm. Phòng GIỮ trạng thái `lobby`/`ended` trong lúc chọn → APP CŨ không thấy popup, chỉ thấy "Đang mở ván…" lâu thêm tối đa 3 s
  rồi vào ván với số thẻ đã chốt (đường Chơi lại với client không bỏ phiếu đã thử). Phòng thi đấu bỏ qua bước này. Lượt chọn chỉ
  nằm trong RAM. Popup `ChonSoThe.vue` (mount MỘT chỗ ở OnlineScreen, teleport, z 55): tiêu đề + đồng hồ + ba ô CHỈ CÓ CON SỐ,
  mặt người đã chọn dưới ô, ô mình chọn màu vàng; người xem THẤY nhưng ô bị khoá. Thanh giờ đặt bề rộng bằng JS — đừng đổi sang
  `@keyframes`. Bot phòng cũng bỏ phiếu (phong-bot `nhanPhong`: 0,3–1,7 s, ngẫu nhiên trong ô hợp lệ theo THE_MIN/MAX và số người).
- **NGƯỜI XEM THẢ EMOJI, KHÔNG CHAT CHỮ (23.11.2026, 1.9.36)** — chủ dự án: "người xem cũng có thể chat icon nhưng tần suất thấp hơn,
  và không thể chat chữ". Server `emojiNguoiXem`: khán giả chỉ gửi được `emoji` (danh sách đóng), hạn mức `ROOM_LIMITS.xemEmojiBurst`
  2 cái / `xemEmojiWindowMs` 6 s (người chơi 10 / 4 s), phát `{ from: 'xem:<tên>', ten }` — họ không có chip nên bong bóng hiện
  giữa mép trên kèm tên. Client: EmojiDock/EmojiBar hiện cho người xem, ẩn nút nói nhanh; `sendSay` bỏ qua khi đang xem.
- **TRANG SẬP NGẮT QUÃNG TRONG TRÌNH DUYỆT THỬ (23.11.2026, CHƯA RÕ NGUYÊN NHÂN)**: Playwright WebKit (bản webkit-2370, tải lại sáng
  23.11 vì cache `ms-playwright` bị xoá) báo "Page crashed" ~1/7–1/10 lần khi một người chơi KHÔNG phải chủ phòng ngồi ở phòng chờ
  sau khi bấm Sẵn sàng / lúc ván sắp mở. Đối chứng: bản 1.9.35 đang phát hành cũng sập 2/14 lần; gỡ popup chọn số thẻ vẫn sập 1/10
  → không do popup. Chưa tái hiện trên máy thật, chưa biết là lỗi game hay của bản WebKit thử. Bài thử nào đi qua luồng này mà
  "kẹt" hoặc "crashed" thì chạy lại trước khi kết luận; nếu người chơi báo app trắng màn hình ở phòng chờ thì đây là manh mối.
- **THỜI GIAN CHỌN SỐ THẺ = 10 GIÂY (23.11.2026, 1.9.37)** — chủ dự án đổi từ 3 lên 10 ("cho lên 10 giây"). Một hằng số: engine
  `CHON_THE_MS`. Mọi người thật đã chọn thì vẫn chốt sớm. Hệ quả: phòng có người dùng APP CŨ (không bỏ phiếu được) luôn chờ ĐỦ
  10 giây trước mỗi ván với nút "Đang mở ván…"; phòng chỉ có bot thì bot chọn trong ~2 giây nên không chậm.

## ĐIỂM TRÍ NHỚ + SỔ TRÍ NHỚ (23.11.2026) — THỬ NGHIỆM, CHỈ KHI DEBUG BẬT

- **BẢN 2 = "CHỈ SỐ TRÍ NHỚ" (1.9.46, 24.11.2026, mockup duyệt https://claude.ai/artifact/C4U5gqmAvLeRgv42TkJxZ9) — VẪN
  CHỈ KHI DEBUG.** Chủ dự án chốt, ĐỪNG làm ngược: tên "Chỉ số trí nhớ" (không "Sổ"); biểu tượng BIỂU ĐỒ `ChartColumn`
  ở mọi chỗ, KHÔNG BAO GIỜ `Brain`; người chơi KHÔNG có khái niệm "cặp" — cỡ bàn ghi SỐ THẺ (code đếm cặp, nhân 2 lúc
  hiện: ≤16 · 18–36 · 38–60 · 62+ thẻ, trần 1000 = bàn 88 thẻ). Điểm có thang "/ 1000" + thước; dưới mốc tin cậy 1 thì
  KHÔNG bày điểm mà "Chơi thêm N ván để có điểm" + thanh tiến trình; mức 2 ghi "Tạm tính". Ba chỉ số một khay (Tỉ lệ
  nhớ · Ván cao nhất · Nhớ xa nhất); biểu đồ chỉ ghi số ở hôm nay + ngày cao nhất VÀ chỉ cột đủ số liệu; cỡ bàn chỉ
  nhóm đã chơi. Bảng kết quả: "412/1000" + nhãn "Kỷ lục" (≥ mức cao nhất từng ghi, ≥ 2 ván — nhật ký ghi TRƯỚC khi bảng mở).

- **Công thức (chủ dự án chốt): điểm ván = tỉ lệ nhớ × trần của bàn.** "Cơ hội nhớ" = lật lá đầu mà lá
  đôi ĐÃ từng lộ (`tuoiDoi` ở engine): ghép trúng = nhớ, trật = quên (cùng điều kiện với `quen`); ghép
  trúng hai lá chưa từng lộ là MAY, không chấm. Tỉ lệ có hệ số ĐỘ LÂU (`NANG_NHO`/`NANG_QUEN`, nhóm
  1 · 2–3 · 4–7 · 8–15 · 16+ nước); trần `tranBan()` tăng theo CĂN số cặp, 44 cặp = 1000. Cả hai
  PHẢI vào điểm ("nếu không bàn nhỏ bàn to là như nhau"). Nhân tỉ lệ chứ không cộng dồn: ván 4 người
  mỗi người chỉ có 1/4 số lượt. Dưới 3 cơ hội thì không chấm. Tất cả ở `packages/engine/src/scoring.ts`.
- **Engine chỉ giữ SỐ ĐẾM THÔ theo từng người** (`Player.nhoTheo/quenTheo/tamNho`, mốc lộ lá `seenAt`
  đi cùng `seen` — đổi chỗ lá và snapshot phải mang theo). Nhật ký ngày (`storage.ghiTriNho`, khoá
  `triNho`) cũng giữ số đếm thô theo TỪNG CỠ BÀN, không giữ điểm → đổi hệ số là ngày cũ tự tính lại
  (trừ `cao`, điểm ván cao nhất, đã tính lúc ghi). Gộp để hiện ở `lib/tri-nho.ts`.
- **Chỉ GHI và chỉ HIỆN khi debug bật** (cờ `hienTriNho`, App.vue đặt theo `debug`): dòng "Trí nhớ" ở
  ResultDialog + trang `SoTriNho.vue` mở từ viên XANH NGỌC (biểu tượng biểu đồ) ở dải lối tắt trang chủ và từ trang Debug.
  Ở ResultDialog các chỉ số là MỘT BẢNG HÀNG (`.stats.bang`: cột biểu tượng · nhãn · đường chấm · số canh
  phải, Trí nhớ là hàng đầu, tô xanh ngọc — màu chủ đạo của cả tính năng, chủ dự án chọn thay tím) — bản thêm một dòng rời / hai ô cạnh nhau bị chê "xấu và loạn". Ghi cho ván biết chắc ai cầm máy (một mình,
  đấu máy, online không đội); nhiều người chung máy và ván đội thì không. Online cần server chạy
  engine mới thì dòng xếp hạng mới mang số đếm.
- **ĐỘ TIN CẬY** (`tinCay`, mốc 20 / 60 CƠ HỘI NHỚ của kỳ, không theo số ván): chơi ít thì số liệu
  chưa đáng tham khảo — sổ hiện ba chấm + câu chữ, ngày ít số liệu vẽ cột sọc, và CHỈ so tuần này
  với tuần trước khi cả hai từ mức 2 trở lên. Mockup: https://claude.ai/artifact/RGXnu5k1Pgo6LYxoVGSRxe
- Lá ở bước xem trước đầu ván KHÔNG tính là đã thấy (như `quen` xưa nay) — chưa ai chốt đổi.
- Bẫy công cụ: `lib-playwright.donMoCoi()` tắt mọi tiến trình WebKit có cha = 1, kể cả của PHIÊN KHÁC
  đang chụp → "Page crashed" ngẫu nhiên khi hai phiên cùng chạy. Gặp thì dùng Chrome ẩn qua
  `moTrinhDuyet('chromium', { executablePath })`.
- **XU VÀ THỨ HẠNG CẬP NHẬT NGAY Ở BẢNG KẾT QUẢ (23.11.2026, 1.9.39)** — chủ dự án: "phải sang trang chủ mới cập nhật điểm và thứ
  hạng… làm luôn lúc đó, cho nó đồng bộ luôn". Hai chỗ chậm: (1) ván ONLINE cộng xu trong useOnlineRoom/OnlineGame nhưng số trên
  TopBar do App giữ (`totalScore`) và chỉ đọc lại khi về trang chủ → nay `store.addScore` tăng nhịp `diemVuaCong` (lib/storage.ts),
  App `watch` nó để đọc lại tổng ngay; (2) TopBar hoãn hỏi + diễn THỨ HẠNG tới khi `dungYen` hết (= về trang chủ) → nay hoãn theo
  prop mới `trongVan` = VÁN ĐANG CHẠY (App `vanDangChay`: ván offline chưa có `summary`, online đang `playing`, Mưa Thẻ), tức
  hết ván là hỏi hạng luôn. `dungYen` vẫn dùng cho mẹo viên xu và hoạt ảnh thẻ mini. App.vue đã có `trongVan` khác nghĩa (nhạc
  nền: cả màn chơi lẫn bảng kết quả) — ĐỪNG gộp hai cái. Lưu ý: bảng kết quả (z 17) phủ mờ lên TopBar (z 15), nên số mới và
  hiệu ứng lên hạng hiện DƯỚI lớp mờ. Đã thử thật phần xu (0 → 1.240 ngay ở bảng kết quả); phần hạng cần tài khoản + MySQL nên
  chưa thử ngoài máy thật.
- **CHỐT SỐ THẺ CÓ HIỆU ỨNG (24.11.2026, mockup chạy thử duyệt https://claude.ai/artifact/BxHdozRXetLMa9Wz27c7g7)** — chủ dự án:
  bản cũ "chưa trực quan, số chưa ở giữa, chưa có active". Popup: tiêu đề câu hỏi "Ván sau chơi mấy thẻ?", ô = con số đúng giữa, mặt người chọn DƯỚI ô, ô mình chọn thạch vàng + tick, đồng hồ
  vòng (đỏ 3 giây cuối). KHÔNG vẽ hình bàn thu nhỏ (chủ dự án: "không cần nhiều ô vuông"). Chốt BA BƯỚC, cuối cùng luôn còn MỘT
  ô ở giữa: (1) cả phòng chọn; (2) bỏ mọi ô ít phiếu hơn, kể cả ô không ai chọn (ô co bề ngang về 0 để ô còn lại trượt vào
  giữa); (3) còn nhiều ô bằng phiếu → nháy luân phiên chậm dần, dừng ở số SERVER đã bốc, xoá ô kia. ÍT CHỮ (chủ dự án: "bỏ bớt
  chữ đi vì người dùng hiểu mà"): ô CHỈ CÓ CON SỐ (đã bỏ nhãn Ít hơn/Nhiều hơn), một tiêu đề câu hỏi suốt lúc chọn/rút/bốc,
  dòng cuối "Đã chọn 2/3", lúc chốt KHÔNG CHỮ NÀO, chỉ ô thắng ở giữa ("bỏ cả chữ Chơi 16 thẻ"). Đừng thêm chữ giải thích luật lại.
  BẢN 1.9.44 (mockup v10 duyệt): tiêu đề "Chọn số thẻ" CANH GIỮA, thời gian là VẠCH XANH dưới tiêu đề co đều hai đầu về giữa
  (bỏ đồng hồ vòng); KHÔNG NHẢY CHỖ — ô bị loại mờ TẠI CHỖ (không co bề ngang), tiêu đề/vạch/dòng cuối giữ chỗ bằng
  `visibility` để hộp không đổi cỡ, ô thắng chỉ trượt NGANG về giữa ở bước cuối; bỏ dấu "–" dưới ô chưa ai chọn.
  SỐ ĐÚNG GIỮA: font skin Kẹo (Grandstander) để chữ số nằm cao ~5px trong ô 88px → `.ct-o b { text-box: trim-both cap
  alphabetic }` (máy chưa hỗ trợ: dời 0,1em). Đo bằng ảnh ô thật (hàng điểm ảnh của nét chữ), đừng tin hộp chữ của DOM. Kèm tiếng (`sfx.phieuKhac/
  vut/nhayBoc/chotThe`, tick 3 giây cuối) + pháo giấy. Server: `chotChon` bốc ngay (engine `ketQuaChon`), gửi `chon.ket`
  `{the, dan, ly, con}`, giữ phòng ở phòng chờ đúng `lichChot().tong` (thắng rõ ~2,4 s, hoà ~5 s) rồi `vaoVanSauChot` mới đếm
  ngược; đã chốt thì bỏ phiếu mới, bot không bỏ phiếu. Nhịp ở engine (`CHOT_*_MS`) — đổi số là cả hai bên đổi theo. Client
  vào giữa chừng nhảy tới đúng bước theo `ket.con`. Ô vàng PHẢI dùng lớp `th-vang` của skin (tự đặt nền thì skin Kẹo đè mất).
  `OnlineScreen` thôi canh `HAN_MO_VAN` (6 s) khi server đã mở lượt chọn — trước đó (từ 1.9.37) popup 10 giây kéo theo dòng
  "Chưa mở được ván — mạng vừa chập" dù ván vẫn mở.

## Hồ sơ người chơi (1.9.49, 25.11.2026 — mockup https://claude.ai/artifact/TEoguR6Vy3GDoLpFcyx8go)
- `lib/ho-so.ts` + `components/HoSoDialog.vue`: tên (vẫn ở `names[0]`) + avatar (93 thú, `AVATAR_HO_SO`) + màu (12, `MAU_HO_SO`), lưu `hoSo` trong bản lưu.
- Màn chào BẮT BUỘC (`canMoChao`, không nút bỏ qua, phải gõ tên). Người cũ mang tên tự sinh bị hỏi lại: `laTenTuSinh` (ten-goc.ts) thử mọi bộ loài+màu+nét. Test: `MODE==='test'` coi như đã xong, không thì màn chào phủ mọi test giao diện.
- Lưới avatar: trang 18 con, VUỐT NGANG (scroll-snap, ló trang sau), nút ‹ › nhỏ chỉ hiện với chuột (`hover:hover and pointer:fine`) — chủ dự án chê nút to xấu.
- Sửa lại: mục đầu menu (TopBar `.item.ho-so`). Bẫy: `.item > span:not(.nac):not(.tk-chu) { flex: 1 }` kéo dẹt avatar — đã loại `.hs-av`.
- Ván trên máy: p1 mang tên + avatar hồ sơ (đấu máy KHÔNG còn là "Bạn" khi đã có tên); vòng màu avatar ở PlayerStrip (`mauCua`). Trùng màu trong ván: cứ để trùng.
- ĐỢT 2 (1.9.50): danh sách dùng chung ở `packages/engine/src/ho-so.ts` (`matHoSo`/`mauHoSo` lọc giá trị client gửi).
  Phòng online: client gửi `?mat=&mau=`; room.ts nhận avatar hồ sơ ở phòng THƯỜNG (cho trùng; thi đấu giữ luật mặt sảnh), `mau` như `anh` —
  KHÔNG lưu DB, client gửi lại mỗi lần nối. View ván không mang màu → OnlineGame `mauCua(id)` đọc từ người trong phòng.
  Bảng xếp hạng: cột `mat`/`mau` ở `users` + `guest_scores` (taikhoan.ts tự thêm lúc khởi động); khách gửi kèm `/api/khach`
  (COALESCE: app cũ không gửi thì giữ), đăng nhập qua `POST /api/me/ho-so`. CI: `tools/smoke-ho-so.mjs` chạy trên MySQL thật.
  Vòng màu: class chung `.vong-mau` + `--m` (global.css), box-shadow nên không tốn bề ngang chip.
- 1.9.53: GỘP DANH TÍNH (mockup A https://claude.ai/artifact/X6UfSDYiaQz8ZWGhUfCyt1). Nút menu = avatar hồ sơ (không còn ảnh Google); menu MỘT dòng
  hồ sơ (chấm "G" = đã đăng nhập), dòng tài khoản riêng chỉ còn khi chưa qua màn chào; tài khoản nằm cuối tấm hồ sơ (`@tai-khoan`).
  Tên hiển thị = TÊN HỒ SƠ ở mọi chỗ (chủ dự án: không thích tên Google): trang tài khoản dùng `tenToi`; bảng xếp hạng đọc cột
  `users.ten_hien` (gửi qua `/api/me/ho-so` kèm `ten`, App.vue gửi lại mỗi lần mở app), chưa có thì tên Google rút gọn như cũ.
- OTA từ 1.9.52: ÉP cập nhật trước khi dùng (`anTienDo = false`) — có bản mới ở trang chủ là phủ % thật rồi khởi động lại.

## Chỉ số trí nhớ bản 3 (1.9.57, 25.11.2026 — MỞ CHO MỌI NGƯỜI từ 1.9.66, `hienTriNho = ref(true)` ở lib/tri-nho.ts; trang nghiên cứu https://claude.ai/artifact/D1HPHCCMsVXdgzoFwRjjsu)
- CÔNG THỨC (engine `chiSoTriNho`, scoring.ts): cộng 5 CHẶNG NHỚ theo độ lâu (vừa thấy · 2–3 · 4–7 · 8–15 · 16+ lượt),
  điểm chặng 50·150·200·275·325 = 1000; điểm chặng = tỉ lệ nhớ ĐÃ TRỪ ĂN MAY × điểm chặng; chặng cần 5 lần gặp trong kỳ mới mở (mới CỘNG ĐIỂM); tỉ lệ % thì hiện từ lần gặp đầu (15.12.2026, chủ dự án).
  Thay "tỉ lệ × trần của bàn" (bàn 16 thẻ trần 425, chọn bàn to là lên điểm).
- TRỪ ĂN MAY: engine cộng `mayTheo[chặng] += 1/số lá còn úp` cho mỗi cơ hội (game.ts `ghiTriNho`); tỉ lệ = (nhớ − may)/(lần − may).
  KHÔNG BỎ: mô phỏng (`packages/engine/test/mo-phong-tri-nho.test.ts`) cho thấy không trừ thì người không nhớ gì vẫn ~400
  điểm ở bàn 16 thẻ; trừ rồi thì 24–88 thẻ ra cùng điểm. Số liệu cũ / server cũ không có `mayTheo` → `mayUocLuong` (storage.ts).
- Hai con số 50·150·… và 5 lần là KẾT QUẢ MÔ PHỎNG, đổi thì chạy lại test mô phỏng (canh: đơn điệu theo sức nhớ, không phụ
  thuộc cỡ bàn, đủ 5 bậc). Bàn 12–16 thẻ trần ~675 (ván quá ngắn để có chặng 16+).
- BẬC: Đồng·Bạc·Vàng·Bạch kim·Kim cương, mốc 0·200·400·600·800 CỐ ĐỊNH. Chủ dự án: KHÔNG so với bot (bot có thể đổi độ khó).
- MỖI NGÀY MỘT ĐIỂM (27.11.2026, 1.10.82; trước đó kỳ 7 ngày): `SO_NGAY_KY = 1` (`lib/tri-nho.ts chiSoTai`) — chủ dự án:
  "hôm nào hiện điểm hôm đó… có mục tiêu cố gắng; xem lại thì xem biểu đồ". Ngày chỉ có điểm CHÍNH THỨC khi đủ 3 NHÓM BÀN
  (1.10.86, `NHOM_BAN`; 1.10.90 hạ bàn lớn: "2x, 3x, 5x thôi"): 1 ván nhỏ 12–16 · 1 vừa 20–24 · 1 lớn từ 30 thẻ (1.10.97: "1x, 2x, 3x là đủ") (ván to dư bù nhóm nhỏ hơn; dưới 16 thẻ không tính) và
  ≥ 20 cơ hội nhớ. Đã chơi mà chưa đủ = "SỐ LIỆU YẾU": huy chương + cột + số MỜ theo `diemTho`. Màn chỉ số khi chưa đủ GỌN: một dòng
  chữ + 3 nhãn Nhỏ/Vừa/Lớn CHỈ HIỂN THỊ (✓ khi đủ). Chơi bằng NÚT DƯỚI CÙNG (1.10.87, mockup duyệt
  https://claude.ai/artifact/48nT343yMfAkhQhJ5uYySc): xanh lá bóng (màu nút chính của app), thiếu nhóm thì "Chơi bàn lớn/vừa/nhỏ"
  (to trước), đủ thì "Luyện ngay". Số liệu/biểu đồ GIỮ XANH NGỌC (chủ dự án chọn: xanh lá = hành động + đạt). Huy chương to có
  ruy-băng + tên bậc + quầng sáng; nút trang chủ: xu màu bậc + vòng tiến độ (yếu = vòng 3 đoạn nhóm bàn).
  Áp cho CẢ NGÀY CŨ — điểm mọi ngày tính lại từ nhật ký thô theo cỡ bàn, không lưu điểm. Không còn điểm riêng từng ván — sau ván
  `ghiVanTriNho` ghi nhật ký + đặt `vuaDoi` (trước/sau), bảng kết quả hiện "Chỉ số trí nhớ 514 ▲ 8" / "Lên bậc Vàng!" / nhãn "Mới".
  PHẢI gọi `ghiVanTriNho(undefined, …)` cho ván không chấm (đội online, người xem) để `vuaDoi` về null, không lòi số ván trước.
- Màn `SoTriNho.vue` — BẢN GỌN (1.9.60, mockup B duyệt https://claude.ai/artifact/MPUFzw758MSrAqUN4osP3t; bản 3 bị chê "xấu, quá
  nhiều thứ làm loạn"): CHỈ BA KHỐI — huy chương 60px màu bậc có điểm BÊN TRONG + bậc + thanh tới bậc kế; một hình hai tab
  "5 chặng nhớ" (5 cột, mỗi cột một con số %) / "14 ngày"; nút "Luyện ngay" (`theNenLuyen` theo HÔM NAY → App `luyenTriNho`).
  ĐỪNG THÊM LẠI: vòng điểm + "/ 1000", điểm chặng "116/150", tiêu đề chữ hoa, 14 nhãn ngày, dòng chú thích, "so với tuần trước".
  Xem ngày cũ: tab 14 ngày → bấm cột; nhãn tab thành "14 ngày · 20/11". Ngày CHƯA CÓ ĐIỂM bị khoá (trừ hôm nay) — bấm quá khứ
  ra "Chơi thêm N ván" là vô nghĩa (chủ dự án). Tab đang chọn = thêm `th-ngoc` (tự đặt nền thì kiểu thạch đè mất).
  Màu ngọc hai tông: đậm #0b7468 nền sáng, sáng #4fd6c4 nền tối.
- Nút trang chủ: hiện con số + vành tiến độ (mask conic) + huy chương; chỉ nhấp nháy/bong bóng ▲▼ khi điểm ≠ `prefs.triNhoXem`.
  Chỗ đặt (1.9.59, chủ dự án): NGAY TRÊN nút Chiến dịch, bên trái — bám `.cd-khung`. Hình dạng (1.9.64, mockup 1 https://claude.ai/artifact/BP9qMdSyxbwSW4y664efvs):
  VIÊN THẠCH `.vien-tn` — huy chương bậc · tên nhỏ trên · điểm to dưới · bong bóng ▲▼ TRONG viên. Nút tròn có vành bị chê "không tương hợp" — đừng làm lại.
- Màn chỉ số: đổi tab / đổi ngày CHỈ ĐỔI SỐ — hai tab cùng chiều cao, khối huy chương cùng min-height, "Luyện ngay" luôn hiện.
- `.vong-mau` (màu hồ sơ) = Ô VUÔNG BO GÓC TÔ ĐẶC màu, PHẲNG (không gờ nổi, không vệt sáng — chủ dự án: "không muốn dạng nút nổi"), mặt ở giữa — như ô phòng "Đang chơi" (chủ dự án chọn 25.11, sau khi chê vòng tròn và khung viền mảnh). Avatar của MÌNH ở menu / nút menu / hồ sơ / tài khoản cũng là ô đặc màu.
- CHƯA LÀM: thẻ chia sẻ, tổng kết thứ Hai, danh hiệu theo bậc, bảng xếp hạng trí nhớ, thông báo đẩy.
- CHẠM NỀN ĐÓNG HỘP THOẠI (1.9.62): mọi nền có `@click.self` đều kèm `v-cham-ngoai` (lib/cham-ngoai.ts) — đóng ở touchend + preventDefault.
  Lý do: trên iPhone `click` của <div> nền đến trễ ~1/3 giây (nút ✕ thì không); không chặn click thì "bấm xuyên" xuống nút bên dưới.
  Hộp thoại MỚI đóng được bằng chạm nền: thêm cả hai (`@click.self` cho chuột, `v-cham-ngoai` cho cảm ứng). Chưa đo được trên máy thật.
- Màn chỉ số 1.9.63: dưới huy chương là THANH 5 BẬC (mockup kiểu 1 https://claude.ai/artifact/SkY2LJDiSgiKde8yQLfbRF) — 5 đoạn màu bậc + vạch "mình ở đây" +
  tên 5 bậc (bậc mình in đậm); thay dòng chữ to "Bậc Vàng" và thanh ngắn. Số của mỗi cột nằm NGAY TRÊN ĐỈNH cột (số + cột chung khung xếp từ đáy,
  cao = calc((100% - 21px) × tỉ lệ)) — chủ dự án chê số xếp một hàng trên cùng, cột thấp cách xa số.

## 1.10.0 (25.11.2026)
- Dãy số bản 1.10 bắt đầu từ đây (chủ dự án dặn). Bản native trên store vẫn là 1.9.66 (tag `app-v1.9.66`, build 732) — chạy `asc-store.yml` trên main lúc này sẽ đổi phiên bản ASC thành 1.10.x, phải chạy trên tag/nhánh giữ đúng số native.
- Lá bài `touch-action: none` (CardTile.vue, khối `.card:not(.blank)`): Android bấm nhanh hay không nhận — nghi ngón trượt vài px → `pointercancel`. Chưa tái hiện trên máy thật. ĐÃ LOẠI: `v-cham-ngoai` (1.9.62) — trong ván không có phần tử nào gắn nó (đo: 0), giả lập cảm ứng bấm nhanh 8 cú lật đủ 8. Nếu vẫn bị, nghi tiếp: bàn KHOÁ 1,5 giây sau cặp sai (`FLIP_BACK_MS`, engine bỏ mọi cú bấm trong lúc đó).
- 1.10.1: `apps/web/index.html` có script NỘI DÒNG (một dòng — test share-tags) trong <head> tô nền <html> ngay khung hình đầu theo prefs.nen (sáng #5cc2f2 / tối #1a2456 = `--bg` của Kẹo) — hết loé TRẮNG lúc mở app và lúc tự khởi động lại để áp OTA (CSS nằm trong gói JS nên trước đó trang trắng). Đổi `--bg` của Kẹo thì sửa cả hai mã màu ở đây. Còn một tích tắc màu NATIVE (`capacitor.config.ts backgroundColor: #edeffa`) trước khi HTML được đọc — đổi phải ra bản app.
- 1.10.2: ô màu hồ sơ (`.vong-mau`) thêm ở bảng kết quả (cột loạt + danh sách chi tiết — prop `mauCua`), dòng "Đến lượt…" (turnBanner có thêm `id`), dòng "đi trước", hộp nhắc sẵn sàng. Ván trên máy lấy màu từ MỘT hàm `mauTaiMay(id, dsId)` (lib/ho-so.ts). Bảng kết quả phải thu chữ (`.xep .mat.vong-mau`) — ô 1,7em mặc định che tên.
  1.10.3: SẢNH nhận `?mat=&mau=` (sanh.ts, lọc bằng `matHoSo`/`mauHoSo`; app cũ không gửi → bốc ngẫu nhiên như trước) → danh sách "Đang online" (MoiOnline) và lời mời (LoiMoi, `tu.mau` lấy từ chủ phòng ở index.ts `xemPhong`) hiện đúng con vật + ô màu. Ở hai chỗ này khung mặt TỰ là ô (`.co-mau`), không dùng `.vong-mau`.
  1.10.4: nốt ba chỗ — người xem (`NguoiXem.mau`, room.ts `acceptSpectator` nhận `matHs`/`mau`), Thi đấu (thidau.ts `mat(k)` + `td_hoi.cho` kèm `mau`; phòng thi đấu nhận avatar hồ sơ), dải báo (`Bao.mau`). Các khung này tự là ô (`.co-mau`). Đổi hồ sơ xong phải nối lại sảnh mới có mặt mới (chưa tự nối lại).
  NATIVE (cần bản app): `capacitor.config.ts backgroundColor` #edeffa → #5bc0f0 (màu màn chờ) — hết tích tắc gần-trắng trước khi trang được đọc. Cố ý không tô: chọn số thẻ (mặt nhỏ dưới ô phiếu), thanh đội (đã có màu đội).
- 1.10.5 (chủ dự án gửi 3 ảnh chê): (1) bảng kết quả nhiều người — `.hang-ct ~ .stats.bang` cách 14px (gờ nút thạch đè viền bảng chỉ số); (2) Khoe tỷ số — `LuuChiaSe` Teleport ra body (nằm trong lớp phủ kết quả thì thanh emoji z-18 đè nút Lưu/Chia sẻ), ảnh chia sẻ vẽ ô màu sau mặt (`CotTySo.mat[].mau`, chỉ cột một người); (3) dòng "đi trước" KHÔNG tô ô màu (ô trên nút xanh bị chê "rất xấu"); (4) chip trong ván: ô 1,5em + lề .2em (global.css) — ô 1,7em tràn sát mép chip, đè chấm mạng.
- 1.10.6: (a) Chọn số thẻ — ô mình bấm vàng NGAY (`toiBam`, không chờ server) và GIỮ vàng qua bước `loai`: phiếu của mình là phiếu cuối (chơi với máy) thì server chốt luôn, trước đây ô vàng chỉ vẽ ở bước `chon` nên không bao giờ thấy. (b) Bong bóng chat neo vào HÌNH BAO NGOÀI (`baoNgoai` ở lib/neo-bong.ts đo ::before của `.vong-mau`), không cắm đuôi vào icon bên trong.

## Mặt lưng lá theo hình nền + bảng chọn nhạc (26.11.2026, mockup duyệt https://claude.ai/artifact/DMXKhwABieKhBdT9vV4Gij)

- **Chọn hình nền nào thì lá dùng mặt lưng của hình nền đó, cả TRONG VÁN** (chủ dự án: "ngẫu nhiên nếu có nhiều").
  Thiên hà = Mặt Trời + 8 hành tinh, Hoa anh đào = hoa · cánh hoa · trăng · núi tuyết · đèn lồng. Hình ở
  `styles/skins/keo-lung.css` (`--lg-<mã>`), danh sách mã ở `lib/lung-la.ts` (`LUNG`) — hai chỗ phải khớp, test `lung-la` giữ.
- **MỖI VÁN MỘT MẶT LƯNG CHO CẢ BÀN** (`bocLungVan()` gắn `<html data-lung>`; App gọi khi `session.game` đổi ván hoặc phòng
  online vào ván). ĐỪNG bốc theo từng lá: lưng khác nhau là đánh dấu bài. Trang chủ thì mỗi lá một hình (QuatLa: hai lá quay
  bốc hai thiên thể khác nhau; LaRoi: chia vòng năm hình) — ở đó không có gì để lộ.
- **Luật hình đã chốt qua 10 bản mockup, đừng "làm đẹp" lại**: lưng TRƠN (không chấm sao), một hình NHỎ ở giữa, KHÔNG quầng
  sáng, KHÔNG vành (Sao Thổ, Thiên Vương), Mặt Trời KHÔNG tia và vẽ giống thật, núi tuyết THẲNG cân hai bên. Mọi khối cầu
  r=38 trong khung 100 → `--lung-co: 39.5%` (cầu = 30% bề ngang lá); lệch tỉ lệ là "to nhỏ không đồng đều".
- **BẪY `--ht-anh-dao`** (keo-canh.css) là HAI lớp nền (bông hoa + nền hồng) — dùng thẳng làm hình lưng thì nền phủ kín lá;
  `--lg-ad-hoa` chép riêng lớp bông hoa.
- **BẪY CHỤP ẢNH**: WebKit headless của Playwright vẽ lá ÚP thành mặt ngửa lật gương (cả ở cảnh gốc) — không phải lỗi app.
  Muốn chụp mặt lưng trong ván thì chèn tạm `.card .front{visibility:hidden}`.
- **Lá rơi Hoa anh đào** (LaRoi): KHÔNG trong suốt (bỏ `mo`), rơi chậm `CHAM` = 1,6 lần (chủ dự án: "tại sao lá bài rơi có
  độ trong suốt, cho tốc độ rơi nhẹ hơn").
- **Menu ☰**: dòng "Nhạc nền" là dòng PHẲNG y như "Hình nền" (không phải thanh thạch), mở `ChonNhac.vue`; dòng "Premium" ở
  đầu menu ĐÃ BỎ ("nhìn xấu quá") — bảng Premium mở từ mục khoá và trang Debug. Mục Premium nào cũng đeo vương miện KỂ CẢ khi
  đã có Premium ("để họ hiểu quyền lợi của mình").
- **Mục "Ngẫu nhiên"** ở cả hai bảng (26.11.2026): hình nền (`lib/canh.ts` `canhNgauNhien`, khoá `mm.canh.nn`, cần Premium) và
  nhạc (`prefs.nhacNgauNhien`, đổi trong các bài CHƠI ĐƯỢC). **Khoảng 30 PHÚT MỘT LẦN, KHÔNG đổi trong ván** (chủ dự án; bản
  đầu đổi mỗi lần về trang chủ — bị sửa ngay). Nhịp ở `lib/ngau-nhien.ts` (mốc `mm.nn.luc`, tính xuyên các lần mở app, chung
  cho cả nền lẫn nhạc); App `doiNgauNhienNeuDenGio` hỏi lúc mở app · rời ván · mỗi phút · app hiện lại, và tự thôi khi
  `trongVan`. Bật mục là đổi ngay + đặt mốc. Chọn tay một mục là tắt ngẫu nhiên. Thống kê nhạc chỉ ghi một lần `ngau_nhien`.
- **Đóng bảng Hình nền / Nhạc nền là về lại menu ☰** (`veMenuKhiDong` ở App gọi `TopBar.moMenu()`), trừ khi bảng đóng để mở
  bảng Premium. Tên bài trong bảng bỏ phần trong ngoặc ("Vui", không "Vui (marimba)"); nhãn aria vẫn giữ đủ.
- **CHÍN BÀI NHẠC NỀN, Premium gấp ba** (26.11.2026, chủ dự án: "làm 9 nhạc nền luôn, đảm bảo premium x3 free"): 3 thường
  (`keo` `dem` `sau`) + 6 Premium (`vuon` `chuong` `ngan` `dao` `bossa` `nang`). Thêm/bớt bài phải giữ tỉ lệ 3× (test
  `nhac-chin-bai`), và mỗi bài phải khác KHUÔN nhịp (cùng test). Bảng chọn (ChonNhac) xếp như bảng Hình nền: hai ô Tắt ·
  Ngẫu nhiên ở trên, chín bài lưới 3 cột — danh sách dọc 11 dòng tràn khỏi iPhone SE. Bốn bài mới chủ dự án CHƯA nghe duyệt.
- **"Hình nền" giờ gọi là "CHỦ ĐỀ"** (26.11.2026, chủ dự án duyệt; tiếng Anh "Themes") vì nó đổi cả nền, mặt lưng lá, icon bay.
  Chỉ đổi CHỮ hiển thị (`pm.s.nen`, `pm.l.nen`, `hn.canPremium`, `cn.ngauNhienNen`, `pm.moTa`, 15 ngôn ngữ); tên trong mã vẫn
  là `canh` / `ChonHinhNen` / "hình nền". ĐỪNG lẫn với "Giao diện" (sáng/tối, `data-theme`) và "Bộ thẻ" (`CardTheme`).
- **Bốn skin cũ ĐÃ XOÁ** (26.11.2026, chủ dự án: "đúng, xoá đi"): Neon · Gỗ · Đêm Sao · Kẹo Bông — file CSS, ô chọn ở Debug,
  tên ở 15 ngôn ngữ. Chỉ còn `keo`; khung `SKINS` / `data-skin` GIỮ vì mọi CSS của Kẹo viết dưới `:root[data-skin='keo']`, và
  màu gốc ở tokens.css (vẻ neon xưa) vẫn là lớp nền Kẹo ghi đè. Các đoạn phía trên nhắc tới skin Gỗ/Neon/Sao/Bông là lịch sử.
- **NHẠC: PHỐI KHÍ THEO LƯỢT** (26.11.2026, chủ dự án: "các bản nhạc hơi đơn điệu"): mỗi lần lặp hết vòng 8 ô là một lượt,
  bốn lượt một chu kỳ — giai điệu · giai điệu + tiếng vọng + bộ gõ · đảo câu + bộ gõ · nghỉ (chỉ bass + hợp âm). Hàm thuần
  `phoiKhi(luot)` ở lib/nhac.ts; bộ gõ (`go.tach` / `go.trong`) chỉ có ở bài sôi động. Chưa được chủ dự án nghe duyệt.
- **Thống kê Premium trước đợt tặng dùng thử** (26.11.2026, chủ dự án: "cần đặt thống kê trước, mở tính năng sau"): mỗi lần mở
  app ghi `premium_trang_thai` {co, chu_de, nhac, nhac_premium, nn_chu_de, nn_nhac} (App `ghiTrangThaiPremium`). Đợt tặng
  (thông báo cho mọi người bấm NHẬN, hết hạn theo ngày mở bán) CHƯA làm — khi làm phải gắn sự kiện hiện / nhận / bỏ qua.
- **Ô "chưa có phòng nào đang chờ" ở màn Chơi online là MỘT DẢI GỌN** (26.11.2026, chủ dự án: "tốn diện tích quá, cho nó bé
  lại"): `.empty` giờ là grid (biểu tượng 44px trái, chữ phải), không còn `flex: 1`. `.lobby-list li.empty` TRÙNG TÊN lớp nên
  phải tự ghi `display: flex` — bỏ dòng đó là ô chỗ trống trong phòng chờ vỡ thành lưới hai cột.
- **Ngẫu nhiên là MẶC ĐỊNH** cho chủ đề và nhạc (26.11.2026, chủ dự án). Chủ đề: `mm.canh.nn` = '1' bật · '0' đã tự tắt · chưa
  có = bật, trừ khi máy đang lưu `mm.canh` (đã chọn tay từ trước). Nhạc: `prefs.nhacNgauNhien` chưa có = bật, trừ khi đang lưu
  một bài khác `keo`. Hết Premium KHÔNG ghi '0' (không phải người chơi tự tắt). Người chơi thường (không debug) chỉ thấy hàng
  3 nút nhạc, không có nút "Ngẫu nhiên": bấm một bài là tắt ngẫu nhiên và chưa có lối bật lại — biết trước, chưa xử lý.

## Viên Premium trang chủ + quà tặng 1 tháng (26.11.2026, mockup duyệt https://claude.ai/artifact/5y6jdDcExegghTLJbfWKUc)

- **CHỈ HIỆN KHI DEBUG** — chủ dự án: "vẫn chờ tôi chốt đã, hiện tại vẫn cho chế độ debug thôi". Viên `.vien-pm` (MenuScreen,
  `v-if="dangDebug"`) đối diện viên Chỉ số trí nhớ; bảng `BangPremium` vẫn `v-if="showPremium && debug"`. MỞ CHO MỌI NGƯỜI là
  việc chủ dự án chốt riêng — đừng tự gỡ hai cổng đó.
- **Quà tặng** (`lib/premium.ts`): `nhanQuaTang()` ghi gói `tang: true`, hạn 30 ngày TÍNH TỪ LÚC BẤM NHẬN, nằm hoàn toàn trên máy
  (`mm.premium.goi` + mốc `mm.premium.tang`, mỗi máy một lần). Hết hạn về bản thường (`docGoi` lúc mở app, `kiemHetHanTang` mỗi
  phút khi app đang mở). `apThat(null)` của cửa hàng thật KHÔNG được xoá gói tặng còn hạn. Hai điểm này tôi tự chọn vì chủ dự án
  duyệt mockup mà chưa trả lời: hạn tính theo từng người, và hết hạn mà chưa mở bán thì về bản thường.
- **Bảng Premium là nơi làm MỌI cài đặt Premium** (chủ dự án: "mọi settings premium đều có thể làm thông qua nút premium"): mục
  "Cài đặt Premium" có Chủ đề · Nhạc nền (bấm → `emit('mo')` → App `moTuPremium` mở bảng tương ứng, đóng lại là VỀ bảng Premium
  chứ không về menu ☰) · Huy hiệu (tắt, nhãn "Sắp có" — mockup huy hiệu đã duyệt, chưa code vì cần server). Thêm cài đặt Premium
  mới thì thêm một dòng ở đây.
- **Thống kê đợt tặng**: `premium_tang_hien` · `premium_tang_nhan` · `premium_tang_bo_qua` (BangPremium), cộng `premium_trang_thai`
  mỗi lần mở app.
- **Chữ trên viên phải NGẮN**: hai viên chia nhau bề ngang trang chủ (`max-width: 52%`), máy 375px chữ dài là bị cắt — tiếng Việt
  dùng "Tặng 1 tháng", tiếng Nga "1 месяц даром". Thêm ngôn ngữ / đổi chữ thì đo lại trên máy hẹp.

## Chat trong ván: bong bóng trong suốt, emoji Premium, tách câu (26.11.2026)

- **Bong bóng câu nói + emoji và khung chọn chat/emoji: ĐẶC, KHÔNG MỜ.** Bản mờ (bong bóng `.78` ở 1.10.37, khung chọn ở
  1.10.45) bị chủ dự án bỏ cùng ngày 26.11.2026: "khó nhìn quá", cả bong bóng lẫn tên người chơi. Test `noi-nhanh` canh.
- **Emoji Premium** (`EMOJI_NHOM.premium` / `EMOJI_PREMIUM` ở packages/engine): 8 cái, hàng thứ tư của bảng emoji, đeo vương
  miện. Chưa có Premium → hàng MỜ ("disable mờ với người thường"), bấm mở bảng Premium (`moPremium('chat')`). Hàng chỉ bày khi
  đã có Premium hoặc `moiNangCap` (debug / đã mở bán) — cùng cổng với mọi đồ Premium khác. Server KHÔNG kiểm quyền gửi; nhưng
  server PHẢI lên bản mới mới chuyển emoji mới (danh sách đóng) — sửa engine là CI `docker.yml` tự dựng ảnh server.
- **Câu nói nhanh giờ 6 câu**: câu "bận + hẹn gặp lại" tách làm hai, DÙNG LẠI mã có sẵn `ban` và `henGap` (chỉ đổi chữ ở 15
  ngôn ngữ) nên không cần server mới. Thêm câu MỚI thì cần mã mới ở cuối `QUICK_SAYS` + emoji ở `EMOJI_NOI` + icon ở `ICON_NOI`
  + bản dịch 15 ngôn ngữ, và server phải lên trước.
- **BẪY chạy server cục bộ để chụp màn online**: `wrangler dev` cần `apps/web/dist` (assets) — chưa `pnpm build` web là thoát
  ngay với lỗi "assets.directory does not exist".
- **HUY HIỆU PREMIUM TRÊN AVATAR** (26.11.2026, mockup duyệt https://claude.ai/artifact/UTdgp7a6ngSsiWyv3ZXz7U): dấu nhỏ ở góc
  TRÊN PHẢI avatar (`DauPremium.vue`, đặt làm con trực tiếp của ô avatar — luật `:has()` tự cho ô đó `position: relative`). Ba
  kiểu `HUY_HIEU` (engine ho-so.ts): `vm` · `tim` · `kc`; mặc định `vm`, lưu `mm.huyHieu` ('' = không hiện). Đi trên dây `?hh=`
  y như màu hồ sơ: server nhận qua `huyHieuHoSo`, không lưu DB, KHÔNG kiểm ai có Premium. Hiện ở chip trong ván (OnlineGame ×5),
  danh sách phòng chờ (OnlineScreen ×2), avatar thanh đầu + menu (TopBar ×2). Bảng xếp hạng CHƯA có (cần server lưu kèm điểm).
  Chọn kiểu ở bảng Premium → dòng Huy hiệu → `ChonHuyHieu.vue`.
- **Hai viên trên nút Chiến dịch** cách mép nút 22px (không phải 12px): nhãn "Màn N" dán lệch lên trên 12px — viên Premium từng
  đè lên nó. Đổi vị trí nhãn hay viên thì đo lại khe.

## Bảng Premium bản mới + hiệu ứng trong ván + Chỉ số trí nhớ cả năm (26.11.2026, mockup duyệt https://claude.ai/artifact/ALpRKG88kcozoAgRgw9gCh)

- **Bảng Premium**: khối đầu màu (vàng nền sáng · tím đêm nền tối) có thanh số ngày còn lại / lời mời nhận quà (nút nhận NGAY
  trong khối) / lời mời mua; ba cài đặt GỘP MỘT HÀNG BA Ô (chủ dự án: "gộp lại thành menu cho đỡ tốn diện tích"); quyền lợi là
  LƯỚI 8 THẺ có biểu tượng màu, số lấy từ code. KHÔNG còn nhãn "Sắp có" — thêm quyền lợi chưa làm thì phải ghi rõ. Luồng mua giả
  lập (hai gói + câu tự gia hạn + Khôi phục + hai link pháp lý — Apple bắt buộc) chỉ hiện khi chưa có Premium VÀ hết quà.
- **Cài đặt Premium cũng nằm trong trang Cài đặt của menu ☰** (chủ dự án: "tương tự bấm vào nút premium"): ba ô giống bảng;
  đóng bảng con về lại đúng trang Cài đặt (`moMenu('cd')`). Bảng con mở từ bảng Premium thì về bảng Premium.
- **Hiệu ứng ghép cặp Premium** (`lib/hieu-ung-premium.ts` + `GhepPremiumFx.vue` đặt một lần ở App): ghép 1 cặp đã có (hai lá
  phồng sáng + bung tia theo chủ đề), từ 2 cặp liền có nhãn "Chuỗi N" ĐEO VƯƠNG MIỆN, lần đầu mỗi ngày có dòng "Hiệu ứng Premium"
  ~2 giây (`mm.fxPm.ngay`). Offline: chỉ cặp của người trên máy có Premium (không cho máy). Online: cặp của mình khi có Premium,
  cặp người khác khi server báo `pm` (client gửi `?pm=1`, server không kiểm, không lưu DB). Chuỗi online đếm ở client
  (`chuoiOnline`) vì server chỉ gửi `bestStreak`.
- **Chỉ số trí nhớ tab "Cả năm"**: 12 cột theo tháng (gộp `chiSo` cả tháng), đeo vương miện; chưa có Premium bấm → bảng Premium.
  Thẻ quyền lợi ghi "Xem lại cả năm" chứ KHÔNG "vĩnh viễn": nhật ký chỉ nằm trên máy (400 ngày), xoá app là mất. Ba tab chia đều
  một dòng (`.doi.ba`) — tự co thì "Theo thời gian" xuống hai dòng.
- **Câu nói nhanh giờ 10 câu** (26.11.2026): thêm mã `choChut` `quayLai` `batDau` `mayMan` (cuối `QUICK_SAYS`). Ván online KHÔNG có
  nút tạm dừng — "Chờ mình chút nhé" dựa vào cơ chế có sẵn: người tới lượt mất kết nối thì đồng hồ lượt đứng, giữ chỗ tối đa 5 phút
  (`TURN_PAUSE_CAP_MS`). Khung nói nhanh cuộn trong khung khi máy thấp (`max-height: min(52vh, 420px)`).
- **"Quản lý gói" chỉ khi `cuaHangThat`** (chủ dự án: "chưa có thì nên tắt đi") — gói giả lập / quà tặng không có trang quản lý.
- **Thẻ quyền lợi so sánh bằng CHỮ, KHÔNG con số** (chủ dự án 26.11.2026: "không nên để con số cụ thể, vì chúng ta sẽ cập nhật
  thêm sau"): mỗi thẻ "Thường → Premium" bằng hai chip (xám → vàng), chú thích MỘT lần ở tiêu đề lưới; mọi thẻ đeo vương miện;
  thẻ đầu "Chơi đủ mọi chế độ: Có → Có" (bản thường không bị cắt xén) và thẻ cuối "Ủng hộ tác giả" trải hết bề ngang với câu chủ
  dự án đặt. Khối mời nhận quà KHÔNG ghi "Hết hạn …" dưới nút.
- **XIN ĐÁNH GIÁ APP** (26.11.2026, chủ dự án duyệt; `lib/xin-danh-gia.ts`, plugin `@capacitor-community/in-app-review` 8.0.0 —
  hộp đánh giá CỦA HỆ ĐIỀU HÀNH). Chỉ sau khoảnh khắc vui (thắng, kỷ lục, màn chốt, lên bậc), xin lúc VỀ TRANG CHỦ; luật bản 2 ở
  đầu file lib (≥ 2 ngày + ≥ 5 ván hoặc ≥ 15 ván, cách ≥ 45 ngày, tối đa 3 lần/365 ngày). KHÔNG đổi quà lấy đánh giá.
  02.12 từng thay bằng tấm tự vẽ `HopDanhGia.vue` ("Viết đánh giá" mở store) để đếm được bấm — **14.12.2026 quay lại hộp hệ điều
  hành** (chủ dự án duyệt): Apple 5.6.1 cấm hộp xin đánh giá tự làm, và chấm sao một chạm trong app hơn hẳn rời app viết bài (US 0
  đánh giá). Có plugin → `requestReview()` + GA `xin_danh_gia {cach: he_thong}` (chỉ biết ĐÃ XIN, không biết có hiện/chấm).
  Tấm tự vẽ chỉ còn cho bản app cũ chưa có plugin (dò `isPluginAvailable('InAppReview')`) và hộp thử ở Debug.
- **Danh sách phòng ở màn Chơi online cao VỪA NỘI DUNG** (`.rooms { flex: 0 1 auto }`, chủ dự án 26.11.2026: "bỏ khoảng trống giữa
  phòng đang chờ và phòng đang chơi") — hai danh sách cùng `flex: 1` thì chia đôi chỗ trống, hở một khoảng lớn ở giữa. Chỗ thừa dồn
  lên trên nút "Có mã phòng" (`.panel > .link-row { margin-top: auto }`). Vẫn tự cuộn bên trong khi nhiều phòng.
- **Ô Chơi online: nhãn dán "● N online"** (26.11.2026, mockup B duyệt https://claude.ai/artifact/FbPTdLUCEZMaZhfMcKsKs2 — viên ba con số
  nền xám bị chê "xấu quá"): nhãn trắng nổi khối lệch mép trên, nghiêng 4°, CÙNG KIỂU nhãn "Màn N". Chỉ hiện số người online (khoá
  `menu.nOnline`); chấm xanh nhịp khi có phòng đang chờ. Số phòng chờ / đang chơi chỉ còn trong aria-label và trong màn online.
  "1 online" là từ đồng nguyên ở en/pt/de/it/id (bảng `DONG_NGUYEN` của test i18n-man-hinh).

## THỬ THÁCH HÀNG NGÀY (01.12.2026) — MỞ CHO MỌI NGƯỜI từ 1.11.28 (01.12.2026), kèm TRANG CHỦ GỌN

- **Mở cho mọi người** (chủ dự án 01.12.2026: "phát hành chiến dịch hàng ngày… làm đầy đủ cho các ngôn ngữ"; chỉ OTA). `thuThachO`
  không còn gác `debug`, ThuThachNgay không còn `&& debug` → kéo theo **TRANG CHỦ GỌN** (mockup duyệt WPVw6FMtv11ZmNXbtthEFc):
  có ô thử thách là `.cd-khung.gon` — ô `.o-tt` thay dải lối tắt "Khởi đầu", viên Chỉ số trí nhớ + Premium thành nút tròn
  (Premium vẫn chỉ hiện theo `hienVienPremium`). Nút công cụ ↺ (DauDebug) vẫn chỉ khi debug. Vụ "bản OTA mất thử thách" (01.12)
  = chủ dự án TẮT debug, không phải lỗi (đã soát trạng thái `mm.thuThach` cũ 1.11.21–27: thiếu bac/luotQua, `dang` treo, hỏng
  JSON, hôm qua — đều không vỡ; `doc()` kẹp `bac` 0..4 để không hiện khoá thô "tn.bac.9").
- **Cách chơi MỘT LẦN** cho người lần đầu: trang "Cách chơi" (4 cửa · 4 lượt dễ dần · chờ 30 phút/bỏ chờ · thưởng) đứng
  TRƯỚC hộp luật của ngày trong cùng tấm; khoá riêng `mm.thuThach.daBiet` (không theo ngày, ↺ debug không xoá). Khoá `ttn.cach.*`.
- **Dịch đủ 28 ngôn ngữ** (01.12.2026) mọi khoá `ttn.*` — test `test/i18n-ttn.test.ts`: khác bản en, placeholder khớp vi.
  pl/cs/ru/uk né số nhiều bằng dạng "monety: {n}"; zh dùng 关 cho "cửa" (trùng chữ "màn" của chiến dịch — người bản xứ soát).

- Luật thuần ở `lib/thu-thach-ngay.ts` (test `test/thu-thach-ngay.test.ts`): `SO_CUA` (3|4, mặc định 4), `BANG_BAC` (6/12/16/20 lá,
  giờ gốc theo bậc — nay chỉ là giờ THAM CHIẾU cho bộ dò; giờ/tim/xáo thật theo thang lượt, xem dưới). Ván chạy bằng ENGINE THƯỜNG (`cauHinhCua` → `mode: 'classic'` + `timeLimit` + `shuffleCount`),
  seed theo NGÀY MÁY + số cửa (cả thế giới cùng bàn). 4 lượt/cửa: 1–2 liền, 3 và 4 chờ `CHO_MS` 30 phút sau lượt trượt trước.
- Lưu localStorage `mm.thuThach` theo ngày; `dang` = lượt đang chơi — tắt app / bỏ ngang / ↻ giữa ván đều tính TRƯỢT (`donLuotDo`).
- App rẽ nhánh kết ván khi `ttDang`: xu cửa GIỮ LẠI (không `addScore`, không bảng kết quả, không danh hiệu/kỷ lục), hết cảnh
  kết ván thì về màn lộ trình `ThuThachNgay.vue`. Qua hết → nút nhận tổng ×3 (`store.addScore`, giờ vàng vẫn nhân).
- Ô vào: `.o-tt` NGAY DƯỚI ba ô chơi ở trang chủ (mọi người từ 1.11.28). GA: `thu_thach_ngay` {cua, luot, ket_qua thang|thua|bo, giay},
  `thu_thach_nhan` {xu}, `mo_chuc_nang` thu_thach_ngay, `van_bat_dau` che_do=thu_thach_ngay. Custom dimension cần đăng ký:
  `cua`, `luot`, `luat`, `cach`, `noi`, `lan`, `so_du_truoc` (+ chỉ số tuỳ chỉnh `xu`, kiểu sum).
- **LUẬT CỦA NGÀY** (01.12.2026, mockup duyệt https://claude.ai/artifact/VpBA7GrSyguKMH1WHuqn1c): `LUAT_THEO_THU` theo thứ của ngày
  VN — T2 xemTruoc · T3 bom · T4 trao · T5 thep · T6 mayMan · T7 xao · CN trum (cặp `CAP_TRUM` đổi theo số tuần). Vai cửa: 1 trơn ·
  2 luật · 3 không luật · 4 luật (`luatCua`); tim/giờ/xáo mọi cửa theo bảng thang lượt (xem THANG ĐỘ KHÓ THEO LƯỢT), bậc còn đổi
  `XEM_TRUOC`. Thẻ đặc biệt riêng loại qua `GameConfig.powers` của
  engine (thiếu = như cũ). Chuỗi ngày `mm.thuThach.chuoi` (qua cửa 1 = giữ lửa; `ghiChuoi` cùng ngày không cộng lần 2 → nút ↺
  debug an toàn; mốc `MOC_CHUOI` 3·7·30 cộng `store.addScore`). Khoe = chữ kiểu Wordle (`chuChiaSe`, `chiaSeChu` ở anh-ket-qua.ts).
  GA thêm `luat` ở `thu_thach_ngay`, sự kiện `thu_thach_chuoi` {moc, xu}; bảng `ttn_luat` của tools/thong-ke-chuc-nang.mjs.
- **ĐỘ KHÓ ĐO ĐƯỢC** (01.12.2026, chủ dự án: "Ngày Bom vẫn hơi dễ"; "trước mắt phải xác định được thế nào là dễ, thế nào là khó —
  không xác định được thì khó lòng làm tốt"). Thước ở `test/do-thu-thach.test.ts`: người chơi chuẩn của bậc = máy (Đồng–Vàng Gà
  cứng · Bạch kim Báo đen · Kim cương Rồng thần, 1,25 s/lá, mô hình `choi` của engine/test/do-chien-dich.test.ts); p1 = % qua MỘT
  ván với cấu hình của lượt đó; thang Rất dễ ≥90 · Dễ 70–90 · Vừa 40–70 · Khó 15–40 · Rất khó <15.
- **THANG ĐỘ KHÓ THEO LƯỢT** (01.12.2026, chủ dự án: "mỗi vòng có tối đa 4 lần chơi; các lần sẽ là các mức khó khác nhau, càng về
  sau càng dễ hơn, nhưng người chơi phải chờ 30 phút; lần 1 sẽ khó cực hạn; lấy thời gian / tim làm con số chính, xáo thẻ cũng có
  nhưng đừng nhiều quá gây chán"). Mục tiêu p1 theo LƯỢT, như nhau ở mọi cửa (cửa vẫn to dần 6/12/16/20 lá): `MUC_TIEU_LUOT` =
  10 / 30 / 55 / 80 (cực hạn · khó · vừa · dễ); ngày May mắn +15 (tối đa 95). Bảng SINH TỰ ĐỘNG `lib/thu-thach-do-kho.ts`:
  khoá luật/cặp CN × bậc 0..4 × cửa 0..3 × lượt 0..3 = [tim | 0 không đếm, giây gốc, số lần xáo] — đừng sửa tay:
  `DO_TTN=1 CHINH=o GHI=1 N=150 pnpm --filter web exec vitest run test/do-thu-thach.test.ts -t "từng ô"` (~1 phút), rồi đo kiểm
  `DO_TTN=1 … -t "luật × bậc"` (in p1 bốn lượt + % qua cửa trong 4 lượt + % trọn ngày). `cauHinhCua(cua, ngay, sym, bac, luot)`,
  `gioCua/timCua/xaoCua(…, luot)` nhận lượt 0-based (App truyền `tt.luot − 1`); seed KHÔNG đổi theo lượt (cùng bàn, chỉ nới).
  Xáo ÍT: `tranXao` — lượt 1 ≤ 1, lượt 2 ≤ 1 chỉ từ cửa 3, lượt 3–4 không; ngày Xáo nhẹ 2·2·1·0; cửa 1 (khởi động) không xáo.
  Cách dò: Đồng–Vàng quét tim 1..6/không đếm ở giờ bậc (BANG_BAC), chọn sát mục tiêu; dễ quá 8 điểm → rút giờ; rơi vào khoảng
  trống giữa hai mức tim → lấy mức dễ hơn rồi rút giờ. Bạch kim/Kim cương 1 tim (lượt 3–4 tới 3 tim) + dò giờ, trần giờ = giờ Đồng.
  Sàn giờ = số lá × 1,0 s. **Dò NGƯỢC lượt 4 → 1**: lượt dễ hơn là trần cho lượt trước → đơn điệu ngay từ cách dò (test canh: giờ,
  tim không giảm; xáo không tăng). Thưởng: xu cửa × `HE_SO_LUOT` [2, 1.5, 1.2, 1] theo lượt qua (trong `ghiKetQua`), hệ số bậc
  khi nhận tổng giữ nguyên. Màn lộ trình hiện giờ + tim của LƯỢT KẾ TIẾP; tấm trượt "Lượt 2: +12 giây, +1 tim".
  CHỖ CHƯA ĐẠT (đo 01.12, N=300): cửa 1 (6 lá) lượt 2–3 ~55–58% — bàn 3 cặp đường p1 theo giờ là bậc thang 7%→58%→86%, không
  có điểm giữa; Xem trước cửa 2 luôn 74–100% (mô phỏng nhớ bàn hé quá dễ, chạm sàn giờ); Kim cương nhiều ô chỉ có 10% hoặc 56–96%
  (Rồng thần không quên → chỉ còn vách giờ). Chỉnh bằng GA thật.
  BẪY đã gặp: (1) rút giờ "tới giờ nhỏ nhất còn đạt" luôn dừng ở VÁCH TỐC ĐỘ TAY — máy đi đều 1,25 s/lá nên đường p1 theo giờ là
  BẬC THANG; chỉ lượt 1 được đứng phía dưới vách (gần mục tiêu hơn), lượt 2–4 luôn phía trên; (2) Xem trước: mô phỏng không có
  trục "hé bao lâu"; (3) mỗi cặp ghép đúng engine +2 giây (`MATCH_TIME_BONUS_MS`), giờ trong bảng là giờ GỐC; (4) mô phỏng từng bỏ
  ván khi mắt thần ngửa cả bàn → đã sửa `continue`; (5) dò xuôi rồi ép đơn điệu từng kẹt: Bom cửa 4 lượt 2 = 6 tim/95 s → lượt 3
  phải ≥ 95 s mà 6 tim 24%, không đếm 97% → ra 98% thay vì 55% — nên dò ngược; (6) Bạch kim lượt 4 từng ra 140–190 s khi 1 tim
  không chạm 80% (trần giờ ×2) → trần = giờ Đồng, chọn số tim cho p1 gần nhất.
- **LỐI VÀO + XU TỪNG CỬA + TRẦN GIÁ BỎ CHỜ (03.12.2026, 1.11.84, mockup duyệt https://claude.ai/artifact/RzPi17jSC2rWZ4zTbnicwq)**.
  Số liệu OpenPanel 01–03.12: ~1/9 người mở app có chơi; mở màn lộ trình 11 → vào ván 6. (1) Ô trang chủ ở trạng thái mời chơi
  (`moiChoiTT`: loai 'choi', không chờ) = thạch `th-hong`, "Thử thách hôm nay" + tên luật + viên xu "+N" (`duKien` = `duKienXu`) + nút
  "Chơi"; icon luật `IconLuat dao` (nền trắng, khác màu ô); viên xu/nút Chơi tắt `text-shadow` (viền chữ thạch màu di truyền). Trạng
  thái khác (chờ / nhận / xong / hết) giữ như cũ. (2) Bản đồ: xu TỪNG CỬA (`xuCua` = `xuMotCua(lượt sắp chơi)`, đã qua xanh) — chủ dự
  án chọn 03.12 thay bản 1.11.52 "chỉ cửa cuối", KHÔNG dải tổng ở đầu (đã bỏ từ 1.11.49); hàng 4 lượt `.hang-luot` thay câu "Lượt 1
  khó nhất…"; nút chính kèm "+N". Bớt chữ: bỏ "lượt x/4" ở dòng phụ, bỏ dòng "Lượt 1 và 2 chơi liền…", ghi chú tim ngắn `ttn.timNgan`,
  tấm trượt "Lượt {l} mở sau:" (`ttn.luotMoSau`). (3) **Trần giá bỏ chờ**: `giaBoCho(soXu, lan, tran)` với `tran = tranBoCho(s, now)` =
  xu cửa đang chờ ở lượt sắp mở → qua được cửa là không lỗ; dưới nút ghi "Qua cửa: +N xu". Chủ dự án chọn trần THAY CHO hoàn xu khi qua
  hết — hoàn xu làm mất móc 30 phút kéo người chơi quay lại trong ngày. (4) Bong bóng "Cài đặt Premium ở đây" ẩn khi màn Thử thách mở
  (prop `che`); người thật vốn không chạm xuyên lớp phủ được — chỉ là chốt phòng.
  **1.11.85**: xu cửa chỉ GIỮ (qua đủ 4 cửa mới nhận, trượt hẳn mất) — cửa đã qua ghi "Đang giữ N" (`ttn.dangGiu`, đã nhận thì "+N"),
  ô trang chủ ghi "Qua 4 cửa: +N" (`ttn.qua4`), trượt hẳn thì bản đồ không ghi xu. Chủ dự án chọn giữ luật, chỉ sửa chữ (03.12.2026).
- **LỘ TRÌNH = CON ĐƯỜNG NGOẰN NGOÈO** (01.12.2026, chủ dự án chê bản danh sách, duyệt mockup https://claude.ai/artifact/LkKA9SFuCEvfE7kHDU72WY).
  `.lo` lưới 4 hàng, cửa xen trái/phải (`.cua.phai` = row-reverse + justify-self end, tự đảo ở RTL), đường chấm SVG nối TÂM THẬT
  của từng `.o-cua` (đo bằng offset* + ResizeObserver — không dùng khung 100×100 x=16/84 như bản 1.11.15, lệch tâm khi đổi bề rộng;
  không dùng getBoundingClientRect vì lệch khi tấm đang phóng to). Ô cửa co theo `--oc: clamp(42px, 100cqh/n − 18px, 64px)`
  (`.lo` là container size) để màn thấp không chồng hàng. `.ttc` nền `--panel-solid` để che đường chấm chạy qua chữ. Viên tim
  hồng góc trên (inset-inline-start), huy hiệu luật góc dưới (inset-inline-end). Dòng phụ trả về MẢNG, mỗi mẩu bọc `<bdi>` —
  nối một chuỗi thì RTL đảo số ("cards · 25 s 16"). Gợi ý lượt ("Lượt 1 khó nhất…") nằm TRÊN nút, dưới nút là ghi chú 30 phút.
- **BỎ CHỜ BẰNG XU + BÁO KHI LƯỢT MỞ** (01.12.2026, chủ dự án duyệt). Tấm chờ / đáy lộ trình có nút "Chơi ngay · N xu"
  (hàng riêng dưới đồng hồ đếm ngược; thiếu xu thì nút xám + "Thiếu N xu"). `boCho(s, now)` ghi `boCho = lượt` + tăng
  `lanBoCho` → `tinhTrang` bỏ chờ lượt đó; qua cửa thì xoá `boCho` (đếm lần giữ cả ngày).
  **GIÁ THEO SỐ XU** (chủ dự án: "lần 1 là 1%, lần 2 là 2%, lần 3 là 5%"): `giaBoCho(soXu, lanThu)` — lần thứ n TRONG NGÀY
  (đếm chung mọi cửa, `lanBoCho` của `mm.thuThach` → ngày mới / ↺ debug tự về 0) × `TI_LE_BO_CHO` [1%, 2%, 5% từ lần 3],
  làm tròn LÊN (làm tròn 1e-6 trước: 700×0,01 = 7,000…01), tối thiểu `BO_CHO_TOI_THIEU` 20 xu.
  **TIÊU XU "CÓ TỤT" BXH TỔNG, KHÔNG ĐỤNG BẢNG TUẦN** (chủ dự án chốt 01.12.2026). App gọi `tieuXu(xu, 'bo_cho')` của
  lib/taikhoan.ts: trừ trên máy (`store.tieuXu`); đang đăng nhập thì thêm hàng chờ `xuCho` {ma, xu, noi, uid} và gửi
  `POST /api/me/tieu`. Server ghi sổ `xu_tieu` (UNIQUE user_id+ma → gửi lặp cùng mã chỉ trả lại `daTru` cũ), trừ
  `users.total_score` (không âm, transaction FOR UPDATE), cộng `users.xu_da_tieu`; KHÔNG đụng weekly_scores. Khách chưa đăng
  nhập: chỉ trừ trên máy (server khách giữ GREATEST — bảng khách không tụt).
  **BẪY HOÀN XU**: server nâng total_score bằng GREATEST ở `/api/me/dongbo`. Chặn bằng `ungVienDongBo(soMay, xuDaThay, daTieu)`:
  máy gửi `xuDaThay` = `xu_da_tieu` mà xu máy đã phản ánh (`store.xuThay(uid)`); server trừ phần chênh (máy khác tiêu sau đó).
  App CŨ không gửi → coi như 0 → trừ hết số đã tiêu: ứng viên chỉ THẤP đi, không bao giờ hoàn. `keoVeMay`: hàng chờ trống mà
  `me.xuDaTieu` > mốc đã thấy → HẠ xu máy đúng phần chênh (máy khác vừa tiêu); khi nâng thì trừ tổng hàng chờ chưa được nhận.
  Hàng chờ gửi lại lúc mở app (trước đồng bộ), quay lại app, lần tiêu sau; 400 thì bỏ, mạng/404/5xx thì giữ. Sổ cũ chỉ-trên-máy
  `xuDaTieu` (1.11.26–27) chuyển MỘT lần thành lần tiêu mã `socu-<uid>-<xu>`. Test: test/tieu-xu-tai-khoan.test.ts (server giả
  đúng ngữ nghĩa) + tools/smoke-tieu-xu.mjs trên MySQL thật (CI docker.yml, bước smoke hồ sơ). Game Center / Play Games chưa có
  bảng điểm (chưa code) — khi làm: bảng điểm hệ điều hành chỉ giữ điểm CAO NHẤT, không hạ được khi tiêu.
  GA: `thu_thach_cho` {cach: bo_cho, xu, lan} + sự kiện CHUNG `tieu_xu` {noi, xu, lan, so_du_truoc (bậc 0-1k/1k-10k/10k-100k/
  100k-1tr/>1tr — `bacSoDu`), cua, luot} → bảng `tieu_xu` (noi × lan) của tools/thong-ke-chuc-nang.mjs. Quản trị:
  `/api/quantri/tong` (và MCP `tong_quan`) có `xuTieu` {homNay, bayNgay: xu, nguoi, lan}; trang admin dòng "Xu tiêu hôm nay".
  Thông báo CỤC BỘ `lib/nhac-luot.ts` (plugin `@capacitor/local-notifications`, có từ bản app SAU 1.11.25 — cần ra bản app; gói
  OTA trên app cũ `isPluginAvailable` = false → im lặng, web bỏ qua): `dongBoHen(s)` so với `henCanCo(s, now)` — đang chờ và lượt
  mở trước 0h VN thì hẹn (ID 7301, khoá `mm.thuThach.hen`), còn lại (vào chơi, bỏ chờ, qua ngày) thì huỷ. Xin quyền LẦN ĐẦU phải
  chờ, không xin lúc mở app. Android bỏ `SCHEDULE_EXACT_ALARM` (manifest `tools:node="remove"`) — plugin lùi về báo thức không
  chính xác, nhắc 30 phút không cần đúng giây. GA `thu_thach_cho` {cua, luot, cach: cho | bo_cho | quay_lai} (bảng `ttn_cho`;
  cần đăng ký dimension `cach` nếu chưa có) — % quay lại = quay_lai / cho; chủ dự án rút còn 15 phút hoặc bỏ chờ nếu < ~30%.

## Trang Debug làm lại (01.12.2026, mockup duyệt https://claude.ai/artifact/272QARDH7niwF2ekab2UKg)
Chủ dự án: 5 mục gập cũ "vẫn hơi rối", rồi "mọi nút đều dạng nhỏ, đừng cho to quá". `DebugMenu.vue`, từ trên xuống:
phiên bản + cập nhật nóng (luôn thấy) · khay **Đang bật trên máy này** (mỗi công tắc thử là một viên, × tắt riêng; "Tắt hết" =
Về mặc định cũ, chỉ hiện khi có gì bật) · **Mở nhanh** 4 nút thạch nhỏ (Mưa Thẻ, Chỉ số trí nhớ, Premium, **Hộp đánh giá**) ·
5 mục gập theo VIỆC (Giả lập tài khoản · Xem thử cảnh kết ván · Giao diện thử nghiệm · Đo hiệu năng · Phiên bản chi tiết) ·
nút đỏ Tắt chế độ debug. Mọi nút cỡ nhỏ (30–38px). Chữ `dbg.*` ở các ngôn ngữ khác tiếng Việt để tiếng Anh (trang chỉ chủ dự án dùng).
- **DẤU DEBUG** (01.12.2026, chủ dự án: "các nút của chế độ debug phải cho dấu hiệu vào nhé"): **nút công cụ chỉ có khi debug
  phải mang dấu debug** — `<DauDebug />` (components/DauDebug.vue: vòng cam + FlaskConical góc trên-cuối, title/aria
  `dbg.chiDebug`) làm con cuối của nút, nút thêm lớp `.co-dau-debug`. Không gắn trong trang Debug (mọi thứ ở đó đã là debug),
  không gắn cho cả một tính năng thử nghiệm (màn Thử thách). Đã gắn: ↺ chơi lại thử thách (ThuThachNgay), nút "Debug" trong menu
  (TopBar), Hình nền / Nhạc nền khi chỉ hiện nhờ debug (TopBar), nút Tắt debug (RulesDialog), "Tắt Premium thử" (BangPremium).
- **Hộp đánh giá** = `thuHopDanhGia()` (lib/xin-danh-gia.ts): gọi THẲNG hộp chấm sao của hệ điều hành, bỏ qua điều kiện, KHÔNG
  ghi `mm.danhGia`, KHÔNG gửi GA. iOS/Google vẫn tự quyết có hiện: TestFlight không bao giờ hiện, Android phải cài từ Play.
- **BẪY `:global()` trong `<style scoped>`**: Vue biên dịch `:global(x) .y {…}` thành `x {…}` — NUỐT phần `.y`. Từng có
  `:global(:root[data-theme='dark']) .nhom3 .n.da { color }` (SoTriNho) ra `:root[data-theme=dark]{color:#5fe0a6}` = đổi màu chữ
  gốc cả trang khi tối. Muốn khớp tổ tiên thì viết THẲNG `:root[data-theme='dark'] .y` / `[dir='rtl'] .y` (scoped gắn attr vào
  phần tử cuối nên vẫn đúng), hoặc đặt ở khối `<style>` không scoped như DebugMenu. Soát: `grep -nE "^:global\([^)]*\) " src/components/*.vue`.

## Chạm avatar = thẻ người chơi (16.12.2026)

- `v-xem-nguoi="{ tk, ten, mat, mau, ol, tu }"` (lib/xem-nguoi.ts) gắn lên avatar ở ĐÂU cũng mở `XemNguoiHop` → `TheNguoiChoi` (cùng popup
  bảng xếp hạng). Không có `tk` thì trơ. Chỗ mới có avatar người thật → gắn luôn. CỐ Ý không gắn: bàn đang chơi (chạm nhầm), ô chọn ở ThachMoi.
- Phòng online: app gửi `ntk` lúc vào phòng (`tkToi()`, lấy từ `/api/thach/hop`), máy chủ soát `maNguoiHopLe` rồi phát `tk`. Trong ván / trong
  phòng thẻ ở chế độ `chiXem` (không nút thách).
- BẪY: `.chip-doi::after` nới vùng chạm — nút phải `position: relative`, để `static` là nó phủ cả ô ghế, chạm avatar thành đổi đội.
