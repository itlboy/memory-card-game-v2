<p align="center">
  <img src="apps/web/public/icon-512.png" width="112" alt="Flip Match">
</p>

<h1 align="center">Lật Thẻ · Flip Match</h1>

<p align="center">Game thẻ bài trí nhớ — chơi một mình, đấu máy hoặc online cùng bạn bè.</p>

<table align="center">
  <tr>
    <td align="center" width="220">
      <a href="https://flipmatch.cozypi.com"><img src="docs/huy-hieu/web.svg" height="50" alt="Chơi trên web"></a><br>
      <a href="https://flipmatch.cozypi.com">flipmatch.cozypi.com</a>
    </td>
    <td align="center" width="220">
      <a href="https://apps.apple.com/app/id6822105774"><img src="docs/huy-hieu/app-store.svg" height="50" alt="Tải trên App Store"></a><br>
      <b>iPhone · iPad · Mac</b>
    </td>
    <td align="center" width="220">
      <a href="https://play.google.com/store/apps/details?id=com.cozypi.flipmatch"><img src="docs/huy-hieu/google-play.png" height="50" alt="Tải trên Google Play"></a><br>
      <b>Android</b>
    </td>
  </tr>
</table>

<p align="center">
  <img src="docs/anh-readme/dien-thoai-trang-chu.jpg" width="260" alt="Trang chủ trên điện thoại">
  &nbsp;
  <img src="docs/anh-readme/dien-thoai-van-choi.jpg" width="260" alt="Ván chơi trên điện thoại">
</p>
<p align="center">
  <img src="docs/anh-readme/may-tinh-van-choi.jpg" width="800" alt="Ván chơi trên máy tính">
</p>

---

Game rèn luyện trí nhớ chạy trên trình duyệt và trong app iOS + Android (Capacitor).
Chơi một mình, nhiều người chung máy, đấu máy 5 mức, hoặc phòng online bằng mã 6 số — ván
nhiều người (chung máy lẫn online) cho máy vào chơi cùng, tổng tối đa 4
(có nói nhanh bằng 12 câu có sẵn); 12 theme lớn (~1.360 icon, tất cả miễn phí), 45 ngôn ngữ (từ 09.12.2026; 3 viết phải-sang-trái),
tài khoản Google/Apple, 93 danh hiệu, hiệu ứng thắng/thua/hoà có thú tự vẽ (gấu trúc · sư tử · chuột) + tiếng + rung.
Giao diện Kẹo 3D nổi khối, chế độ sáng / tối (tự theo máy).
Trang công khai (giới thiệu, có gì mới, hỗ trợ, quyền riêng tư) 45 ngôn ngữ, dựng sẵn cho SEO.

**Bản đồ tài liệu: [`docs/ban-do.md`](docs/ban-do.md)** — mọi con số/địa chỉ công khai, nguồn
gốc trong code và mọi chỗ nhắc lại; đổi một thứ thì theo bản đồ đổi cho đồng nhất.

**Người/Claude mới vào làm: đọc mục "LÀM VIỆC NHANH" trong `CLAUDE.md` trước** —
cách ra bản app, deploy khi có phiên khác làm chung thư mục, soi lỗi chỉ có trên iPhone.

- Bản chính: https://flipmatch.cozypi.com (tên cũ https://thebai.hello314.com vẫn chạy) (server Node trên cụm k8s cá nhân
  `kien-server-main`, có MySQL + đăng nhập Google)
- Bản dự phòng / chụp ảnh store: https://flipmatch-test.cozypi.com (Cloudflare Worker, chơi ẩn danh; tên cũ thebai2.hello314.com)

Xem mục **Nhật ký thay đổi** ở cuối file cho những gì mới làm, và `CLAUDE.md` cho
luật thiết kế/kiến trúc bắt buộc.

## Chạy nhanh

```bash
pnpm install

pnpm dev        # phát triển — Vite + HMR, http://localhost:3001
pnpm test       # ~840 test (engine 257 + web ~580) — đọc cả dòng `Test Files`
pnpm typecheck  # tsc + vue-tsc
pnpm build      # ra apps/web/dist
pnpm serve      # web server Node thuần phục vụ bản build, http://127.0.0.1:3001
```

`pnpm serve` không cần dependency nào; đổi port bằng `node server.js 4000`, đổi thư mục
gốc bằng `MM_ROOT=... node server.js`.

## Ràng buộc UI quan trọng

**Không scroll trên mobile**: mọi màn (wizard, lobby, màn chơi) phải trọn
trong viewport — nút hành động chính không bao giờ bị đẩy khỏi màn hình.
Lưới lựa chọn dùng `grid-auto-rows: minmax(0, 1fr)` để tự nén theo chỗ còn
lại; thêm lựa chọn = ô nhỏ đi, không dài trang ra. Chi tiết xem CLAUDE.md.

`#app` có `overflow: hidden` ở khối CHUNG, không chỉ khối desktop. Thiếu nó thì
bất kỳ thứ gì tràn ra đều làm cả trang cuộn được, lộ một khoảng trắng sâu bên
dưới — lỗi rất khó tái hiện vì phụ thuộc nội dung đang hiện.

**Bàn thẻ đo chỗ trống thật** (`useBoardFit`), dùng chung cho chơi đơn và online.
Đừng tính bằng hằng số kiểu `100dvh - 300px`: hằng số đoán sai ngay khi bố cục
đổi, và nó không biết gì về khoảng tỷ lệ lá bài. Tỷ lệ thẻ được phép tới VUÔNG
(1,0) — khoá ở 3:4 thì bàn cao bị chặn chiều cao trước, bề rộng thừa thành hai
dải trống (đo trên iPhone SE: bàn 2×4 hở 160px).

**Thanh emoji luôn MỘT hàng**: nút 💬 (nói nhanh) đứng đầu + 9 emoji, mỗi nút CỐ ĐỊNH
40px; máy hẹp thì ẩn bớt emoji từ CUỐI (mốc `@container` suy từ cỡ nút, có test) chứ
không bóp nhỏ nút. Chi tiết ở CLAUDE.md ("ĐỔI CỠ NÚT EMOJI").

**Điểm tích luỹ hiện gọn** (`numShort`: 90.000 → "90k"). Số đầy đủ làm huy hiệu
phình ra và cắt mất chữ trong tên game.

**Hai thông báo cùng lúc thì XẾP TẦNG, cái tới sau ở trên** (`.raised`, xem
`newest` trong GameScreen/OnlineGame). Cùng neo một chỗ thì cái sau đè cái trước
và mất một thông tin; mà cố định "emoji luôn ở trên" thì lúc nó hiện một mình lại
treo lơ lửng. Chỉ nâng khi CẢ HAI đang hiện.

**Emoji chat**: biểu tượng lớn (60–88px), TÊN người gửi ngay dưới, cả cụm trôi
lên và mờ dần trong 1,9s — đúng bằng lúc composable xoá `emojiBlast` nên nó tan
hết rồi mới rời DOM. Không còn dấu nhỏ trên chip người chơi (tên đã nằm ngay
dưới emoji), nên state `bubbles` cũng bỏ luôn.

**Thông báo trong ván nổi trên mép bàn** (`.notice-bar` trong global.css), cao
`0px` và đè lên HUD. Hai điều nó cố tình không làm: không hiện giữa bàn (che
đúng chỗ đang bấm, mà lúc mắt thần hé cả bàn thì che nghĩa là mất luôn thứ vừa
trả giá để xem), và không chiếm chỗ (chiếm chỗ thì bàn thẻ co giãn mỗi lần
thông báo hiện/tan, thẻ nhảy dưới ngón tay).

**Vùng chạm và HÌNH của nút là hai chuyện khác nhau.** Nút thoát trên HUD:
hình 28px cho vừa chiều cao dòng, vùng chạm vẫn 44px (NF-07) nhờ
`::after { inset: -8px }`. Để nút nhìn thấy đúng 44px thì nó cao hơn cả HUD;
thu vùng chạm xuống 28px thì ngón tay không bấm được.

**Cỡ chữ trong wizard dùng chung `.option strong` / `.option small`** ở
wizard.css. Đừng ghi đè cỡ chữ theo dáng ô — đã có hai rule làm thế
(`.options.loose > .option:not(.wide)` và `.option.big`) khiến bước 1 ra 18px
trong khi các bước sau ra 22,7px, cùng một wizard hai cỡ chữ. Ghi đè ICON thì
được, icon ô lớn thật sự cần nở theo ô.

### Hiệu ứng lá bài (CardTile)

- **Lắc phải cùng TRỤC với cú lật.** Thẻ lật quanh trục dọc (`rotateY`) nên nhịp
  lắc cũng phải là `rotateY` đi quá mốc rồi đảo chiều — như cánh cửa bản lề.
  Dùng `rotateZ` (xoay tròn trong mặt phẳng) thì hai chuyển động khác trục, mắt
  thấy sai ngay.
- **Nhịp lắc do JS bật (`.wob-up` / `.wob-down`), KHÔNG do selector trạng thái.**
  `.card:not(.up) .inner { animation: flip-down }` áp cho MỌI lá đang úp, kể cả
  lá chưa bao giờ bị lật; mà keyframe đó mở ở `rotateY(180deg)` — mặt TRƯỚC
  hướng ra ngoài — nên mỗi lá úp đều loé nội dung rồi mới quay về úp. **Lộ bài**,
  thấy rõ nhất khi F5 giữa ván (cả bàn loé một nhịp). Có test chặn.
- **Đừng gắn animation làm đổi hình thẻ vào `:hover`.** Rời chuột là animation bị
  cắt GIỮA NHỊP, transform nhảy về giá trị nền — quét chuột qua bàn thành nháy
  loạn. Bật bằng class do JS gắn rồi để nó chạy hết (`onEnter` → `.wob-hover`),
  và bỏ qua lần vào lại khi còn đang lắc. Hiệu ứng trang trí trên `::after` thì
  gắn `:hover` được: nó chạy ra ngoài mép thẻ nên cắt giữa nhịp là biến mất.
- **Khai báo animation cố định trên `.card` là bẫy kép.** Hết nhịp hover thì
  animation-name quay về `deal` và nó CHẠY LẠI TỪ ĐẦU (đo được cú nhảy 29°). Vì
  thế có cờ `settled` → `.card.settled { animation: none }`: chia bài xong thì
  khe animation của `.card` phải TRỐNG, hover mượn xong trả lại cũng không có gì
  để chạy. Có test chặn.
- **Hover và cú lật phải ở HAI LỚP khác nhau**: nhịp lắc lúc hover gắn vào
  `.card`, animation lật gắn vào `.inner`. Để chung một lớp thì hover ghi đè
  animation lật, và lúc RỜI chuột `flip-down` chạy lại từ khung đầu —
  `rotateY(180deg)`, mặt trước quay ra ngoài. **Lộ bài mỗi lần đưa chuột ra khỏi
  một lá vừa úp** (đo được -180°). Có test chặn.
- **Một lá chỉ nên có một animation chạy cùng lúc**: cái sau ghi đè cái trước.
  Vì thế nhịp lắc lúc lật chỉ bật sau khi chia bài xong (cờ `.dealt`) — trước đó
  animation `deal` lo phần lắc; chạy cả hai thì hoá ra chia bài không lắc gì.
- **`perspective` là thuộc tính áp cho CON, không áp cho chính nó.** `.card` có
  `perspective: 700px` nên `.inner` quay có chiều sâu, còn chính `.card` quay thì
  phải viết `transform: perspective(700px) rotateY(...)`, không thì trông như bị
  bóp bề ngang.
- Mọi nhịp lắc tắt hẳn khi người dùng bật "giảm chuyển động".

## Cấu trúc

```
packages/engine/     Luật chơi — TypeScript thuần, không phụ thuộc DOM/framework
apps/web/            Giao diện — Vue 3 + Vite
legacy/v1/           Bản vanilla JS đầu tiên, giữ để tham chiếu (node legacy/v1/server.js 3002)
server.js            Web server tĩnh cho bản build production
```

### Nguyên tắc kiến trúc

**Engine là nguồn sự thật duy nhất, và nó tất định.**

- Engine không bao giờ gọi `Date.now()` hay `Math.random()`. Mọi hàm nhận `now` từ
  bên ngoài, mọi ngẫu nhiên đi qua `seed`. Có test canh việc này
  (`packages/engine/test/determinism.test.ts`).
- Nhờ vậy cùng `(seed, chuỗi hành động, mốc thời gian)` luôn cho cùng kết quả — điều
  kiện để **server và client chạy chung một engine** mà không lệch trạng thái. Đây là
  nền cho v2.0 (server-authoritative, ON-09) và chế độ Race (ON-06, mọi người nhận
  bàn giống hệt nhau).
- Vue **không** bọc engine trong `reactive()`. Lớp UI giữ một `shallowRef` tới instance
  cùng số đếm `rev`, và đọc ra bản sao (xem `apps/web/src/composables/useGameSession.ts`).
  Nếu để trạng thái bàn thẻ sống trong hệ reactive của Vue thì engine sẽ không còn dùng
  chung được với server.

## Đã có

| Nhóm | Nội dung |
|---|---|
| Chơi đơn | Cổ điển (SP-01), Đua thời gian (SP-02), Chiến dịch (SP-03), Sinh tồn (SP-04), Chớp nhoáng (SP-05). **Mọi chế độ** đều đi qua cùng một thang 50 cấp |
| Nhiều người | 2–4 người cùng thiết bị, luân phiên, xếp hạng cuối ván (MP-01…MP-04). Dùng được mọi chế độ trừ Chiến dịch |
| Thang cấp | 50 cấp, 9 cỡ bàn từ 4 tới 42 thẻ, chia 4 chặng. **CHỈ chơi một mình mới bị khoá** — nhiều người cùng máy, đấu bot và online mở sẵn hết (thang cấp là để dẫn người mới, chuyện đó chỉ có nghĩa khi chơi một mình; hai người trong phòng mà mỗi máy mở tới một cấp khác nhau thì thành tranh cãi chọn bàn nào). Ô cấp LUÔN ghi số thẻ (mọi trạng thái: đã qua, đang tới, khoá) — sao và ổ khoá là dấu ở góc, không giành chỗ của nó. Sao và kỷ lục riêng từng chế độ, mở khoá dùng chung. Bản đồ cấp là ngoại lệ DUY NHẤT được cuộn — cuộn TRONG khung app, không phải cả trang |
| Đấu với máy | Cấp sau mở khi NGƯỜI thắng bot (hoà cũng tính). Không lấy "bàn sạch" làm mốc: phần lớn bàn do bot dọn, chọn Rồng thần rồi ngồi xem là mở hết cấp mà không chơi gì. Nút "Cấp tiếp theo" hỏi `store.unlockedLevel()`, thua thì thành "Chơi lại". 1v1 với bot ngay trên trình duyệt, không cần mạng. 5 mức (Gà mờ · Gà cứng · Báo đen · Mãnh hổ · Rồng thần) khác nhau ở TRÍ NHỚ, xem `packages/engine/src/bot.ts`. Mức Gà mờ **không** cộng điểm tích luỹ |
| Máy chơi cùng (1.6.0) | Ván nhiều người cho máy vào thay chỗ, mỗi máy chọn mức riêng; tổng người + máy ≤ 4. **Chung máy**: bước "Tên từng người" có công tắc Người/Máy (dòng 1 luôn người). **Online**: chủ phòng bấm "＋ Thêm máy" ở phòng chờ, chạm tên máy đổi mức, ✕ bỏ máy; máy chạy TRÊN SERVER (alarm của phòng), luôn sẵn sàng, không bỏ phiếu Chơi lại; người thật cuối cùng rời thì máy đi theo. Mã máy `bot`/`bot2`/`bot3` (`laBotId`). Điểm máy không cộng vào tổng; phòng online có máy không lên sổ tài khoản / danh hiệu online |
| Thẻ đặc biệt | Tráo đổi, x2, mắt thần (hé cả bàn **5 giây**), đóng băng — có từ cấp 1, thưa ở cấp dễ rồi dày dần tới 30% (3.4). Thẻ tráo có trọng số gấp đôi nhưng **trần 2 lá mỗi bàn** (`POWER_MAX`), nhiều hơn thì ván thành may rủi. **Bom đang tắt**: xem `PLAYABLE_POWERS` trong `deck.ts`, luật xử lý vẫn còn nguyên để bật lại |
| Điểm | 100/cặp, combo x1.2/x1.5/x2, −10 lượt sai (Cổ điển), +5/giây còn lại, xếp 1–3 sao (3.5). Ván thi đấu cũng cộng vào tổng tích luỹ |
| Nội dung | 12 theme nạp từ `apps/web/public/data/themes.json` (gộp từ 72 ngày 04.11.2026, bảng đổi id cũ `packages/engine/src/theme-gop.ts`), tất cả miễn phí (máy móc premium giữ để làm sau). Bước chọn theme là `ThemePicker.vue` (tab Miễn phí / Premium, xem trước bộ hình, Chọn tất cả / Bỏ chọn), dùng chung chơi đơn + online. Không còn mở theme bằng điểm |
| Lưu trữ | Kỷ lục, sao, tuỳ chọn, bộ đếm danh hiệu — localStorage (3.7). Đăng nhập thì đồng bộ lên tài khoản (xem dưới) |
| Tài khoản | Đăng nhập Google (chỉ server Node, cần `MYSQL_URL` + `GOOGLE_CLIENT_ID`). Điểm, kỷ lục, danh hiệu đi theo người sang máy khác; mở app / quay lại tab / xong ván là đồng bộ, hợp theo MAX. Bảng xếp hạng top 20. Không đăng nhập vẫn chơi như cũ |
| Danh hiệu | 127 mục, 12 nhóm, bậc Đồng/Bạc/Vàng/Bí mật (`lib/achievements.ts`). Viên 🏅 n/115 trên thanh trên mở màn Danh hiệu; mỗi danh hiệu chưa có có nút **Chinh phục** dựng ngay bàn đúng điều kiện; danh hiệu đếm có thanh tiến độ; bảng kết quả gợi ý danh hiệu kế tiếp |
| Hiệu ứng kết ván | Bốn cảnh: thắng · kỷ lục · thua · hoà (`lib/ketcuc-fx.ts`), mỗi cảnh có THÚ TỰ VẼ (SVG) trên chữ giữa màn (gấu trúc cười + nốt nhạc · sư tử khóc to · hai chú chuột cụng đầu); thắng có 3 biến thể bốc theo seed (pháo giấy · pháo hoa đêm · vương miện). Đấu máy hiện y như đấu người (đã bỏ cảnh "máy trêu"); dòng an ủi "còn N cặp" chỉ ở ván một mình. Mở danh hiệu: huy hiệu bay vào viên 🏅 (`MoKhoaFx.vue`) |
| Nói nhanh (online) | 12 câu có sẵn (`QUICK_SAYS`), bong bóng dưới chip người nói, tự dịch theo máy người xem; KHÔNG có chat gõ tự do (App Store 1.2) |
| App mobile | Công khai trên App Store (07.11.2026) + Google Play (03.11.2026), build ở GitHub Actions. Back Android lùi từng bước (trang chủ Back hai lần mới thoát); ngôn ngữ đồng bộ hai chiều với Cài đặt máy |
| Rung | Theo số nhịp, tăng theo chuỗi ghép đúng (`lib/rung.ts`). Android web + app iOS (Haptics); web trên iPhone không rung được nên công tắc tự ẩn |
| Thông báo trong ván | Thông báo (thẻ đặc biệt, chuyển lượt, emoji đối thủ) nổi ở **dải trên mép bàn** (`.notice-bar`), cao 0px và ĐÈ lên HUD — không hiện giữa bàn (che chỗ đang bấm) và không chiếm chỗ (bàn thẻ co giãn mỗi lần thông báo hiện/tan) |
| Phi chức năng | Responsive 320px+, dark mode, ba mức âm lượng, điều hướng bàn phím, chạm ≥44px, PWA chạy offline |

### Luật riêng của từng chế độ

Người chơi xem được ngay trong game: nút **?** trên thanh trên cùng mở bảng
"Luật chơi" (`RulesDialog.vue`) — sửa luật thì phải sửa cả chỗ đó.

| Chế độ | Luật |
|---|---|
| Cổ điển | Không giới hạn thời gian; lật sai −10 điểm |
| Đua thời gian | Đồng hồ đếm ngược; mỗi cặp đúng **+2 giây** (`MATCH_TIME_BONUS_MS`), xong sớm thưởng thêm điểm |
| Sinh tồn | 5 mạng. Chỉ mất mạng khi thẻ vừa mở **đã từng lộ ra** — lật hai thẻ chưa ai thấy là dò bài, không bị trừ. Dưới 2 mạng mà ghép đúng **hai lần liền** thì hồi 1 mạng |
| Chớp nhoáng | Đếm ngược 3 giây báo trước, rồi hé mở cả bàn — thời gian nhìn giãn theo số thẻ (`peekMsFor`: 2 giây + 0,26 giây mỗi thẻ, nên bàn 42 thẻ được 13 giây) |
| Chiến dịch | Riêng chế độ này xếp 1–3 sao; nửa sau siết mốc sao. Cấp cần nhiều biểu tượng hơn bộ theme khả dụng sẽ bị khoá kèm nhắc |

### Đối thủ máy (bot)

- Bot **chỉ đọc `publicView`** — đúng payload mà client online nhận. Thẻ úp không
  có `symbol` trong đó (NF-04), nên bot không thể gian lận về mặt kiến trúc, chứ
  không phải vì nó "tự nguyện không xem". ĐỪNG BAO GIỜ truyền `MemoryGame` hay
  `Card[]` vào `bot.ts`.
- Độ khó đến từ **giới hạn ký ức**, không phải từ việc cho bot cố tình lật sai:
  mỗi nước đi qua, khả năng nhớ một lá nhân thêm `retain`, nên bot quên dần tự
  nhiên. Bot biết hết rồi giả vờ sai thì người chơi nhận ra ngay là giả.

  **MỖI MỨC CHỈ MỘT CON SỐ**: nửa đời ký ức trong `BOT_HALF_LIFE` — chỗ duy nhất
  cần sửa khi muốn bot mạnh/yếu đi. `retain` suy ra từ nó: `0.5 ** (1/nửa đời)`.

  | Mức | nửa đời | `retain` | quên mỗi nước |
  |---|---|---|---|
  | Gà mờ | **1** nước | 0,5 | 50% |
  | Gà cứng | **3** | 0,794 | 20,6% |
  | Báo đen | **12** | 0,944 | 5,6% |
  | Mãnh hổ | **20** | 0,966 | 3,4% |
  | Rồng thần | **999** (nhớ gần như tuyệt đối) | ≈1 | ≈0% |

  Các số đo bên dưới mang TÊN CŨ (Bot dễ / bình thường / Pro / siêu đẳng, trước khi đổi tên
  thành thú và hạ mức thấp nhất xuống nửa đời 1) — giữ làm lịch sử đo, không phải bảng hiện hành.

  Nửa đời = số nước để khả năng nhớ một lá còn một nửa. Đơn vị là NƯỚC ĐI, không
  phải giây: người chơi ngồi nghĩ lâu không làm bot quên thêm. Xúc xắc tung lại
  MỖI LƯỢT nên "quên" không vĩnh viễn — chỉ khi bản ghi quá `FORGET_HALF_LIVES`
  (3) lần nửa đời thì mới bị xoá hẳn khỏi ký ức. Trong cùng một lượt thì tuổi ký
  ức = 0 nên bot luôn nhớ: nó không bao giờ lật một lá rồi quên mình vừa lật gì.

  **ĐÃ BỎ `mistake` VÀ `capacity`.** Trước đây có ba tham số: `retain` (phai theo
  thời gian), `mistake` (nhớ lẫn chỗ ngay lúc vừa thấy) và `capacity` + `CROWD`
  (nhiễu do quá tải). Cả ba cùng làm một việc — khiến bot quên — nhưng tương tác
  nhau nên chỉnh một cái là phải đo lại cả ba. Cái phải trả giá, ghi lại để đừng
  ai tưởng là lỗi:

  - **Độ khó không còn tự giãn theo cỡ bàn.** `capacity` từng làm bot yếu tệ hẳn
    trên bàn lớn (phải nhớ nhiều lá cùng lúc). Giờ chỉ tuổi ký ức mới ảnh hưởng.
  - Bot siêu đẳng từng nhẹ đi khi mới bỏ hai tham số (88% → 75%); nới nửa đời lên
    20 thì trở lại 88%.

  Tỉ lệ thắng trước đối thủ KHÁ (ghi 80% những gì thấy, nửa đời ~9,5 nước), 60 ván
  mỗi ô, đổi lượt đi trước để bỏ lợi thế người đi đầu:

  | bàn | Bot dễ | bình thường | Pro | siêu đẳng |
  |---|---|---|---|---|
  | 12 thẻ | 42% | 43% | 55% | 57% |
  | 24 thẻ | 22% | 35% | 53% | 63% |
  | 42 thẻ | 3% | 25% | 70% | 88% |

  **KHOẢNG CÁCH GIỮA HAI MỨC CAO PHẢI ĐỦ RỘNG.** Đường tỉ lệ thắng bão hoà ở
  quãng nửa đời 12→15 rồi mới dựng lại từ 18: đặt siêu đẳng là 15 thì nó ra
  55/53/75 trong khi Pro (12) ra 55/53/70 — bằng nhau ở bàn nhỏ và vừa, người
  chơi không phân biệt được hai mức cao nhất. Nên siêu đẳng là **20**.

  **BÀN NHỎ CÓ TRẦN, KHÔNG PHẢI DO BOT YẾU**: cho bot nhớ TUYỆT ĐỐI (nửa đời
  100.000, quên 0%) thì bàn 42 thẻ nó thắng 100% — nhưng bàn 12 thẻ vẫn chỉ 57%.
  Bàn nhỏ thì ai cũng nhớ được, ván ngắn, nên ai bốc trúng cặp mới là chính. Đừng
  cố cân bằng bàn nhỏ bằng cách nâng trí nhớ.

  **CÂN BẰNG BOT PHẢI ĐO BẰNG TỈ LỆ THẮNG 1v1** (`test/duel.test.ts`), không đo
  bằng số lần lật khi bot chơi một mình. Đây là lỗi phương pháp đã mắc thật: bộ
  số cũ cho phép đo solo rất đẹp — mức đỉnh 77 lần lật trên bàn 42 thẻ, tức 1,8
  lần lối chơi hoàn hảo — nhưng vào trận thật nó thắng **0%**. Vì solo không có ai
  làm ký ức nó già đi giữa hai lượt. Người dùng phát hiện trước cả test: "cháu
  tôi thắng suốt". Và trong 1v1, nước của ĐỐI THỦ cũng làm ký ức bot già đi, nên
  nửa đời hiệu dụng tính theo lượt của riêng bot chỉ còn một nửa.

  Nhịp nghĩ: 400–3000ms, **giống nhau ở mọi mức** — cho bot giỏi nghĩ nhanh hơn
  thì ngồi đếm thời gian là đoán ra mức, mà độ khó vốn nằm ở trí nhớ. Rút bằng
  rng của bot nên vẫn tất định (`botThinkMs`). Hai ngoại lệ cắt thời gian chờ:
  lá THỨ HAI của lượt chỉ 250–800ms (đã cân nhắc ở lá đầu, nghĩ lâu cả hai lá
  làm một lượt dài tới 6 giây), và còn đúng một cặp thì 300ms.

- Bộ điều khiển ở `useGameSession`: `botWatch()` chạy **mỗi khung**, không chỉ lúc
  tới lượt bot — nhìn theo lượt thì thẻ người chơi lật rồi úp lại không bao giờ
  vào ký ức bot, bot hoá ra mù trước mọi nước của đối thủ.
- Lượt của bot thì `flip()` của người chơi bị **chặn ở gốc** (không chỉ khoá giao
  diện): bấm được trong lượt bot nghĩa là người chơi tự tay mở thẻ cho bot ăn.
- Bot đi qua `applyFlip()`, người chơi đi qua `flip()`. Nhập hai đường lại là bot
  tự chặn chính nó.

### Luật chung cần biết khi sửa engine

- Tỉ lệ thẻ đặc biệt LÀM TRÒN LÊN, sàn 1 cặp khi tỉ lệ > 0 và bàn từ 3 cặp. Làm
  tròn xuống thì bàn nhỏ ra 0 (6 cặp × 7% = 0,42) nên người chơi phải tới cấp 25
  mới gặp thẻ tráo lần đầu — coi như tính năng không tồn tại.
- Bàn thẻ **không xếp hai thẻ cùng cặp cạnh nhau** (`deck.ts`) — trừ lưới dưới
  3 cặp, vì 2×2 chỉ có một cách xếp không kề nên ván nào cũng sẽ giống nhau.
- Cỡ bàn lấy từ bảng `BOARDS` trong `campaign.ts`, KHÔNG tính ra từ số cặp. Bảng
  đó là tập bàn duy nhất thoả cùng lúc bốn điều kiện: kín hết ô (không ô trống),
  tỷ lệ ≤ 2, lá bài ≥ 44px trên máy nhỏ nhất, và lấp được chỗ trống không hở hai
  bên. Thêm cỡ bàn mới thì phải kiểm lại cả bốn — lý do từng cỡ bị loại nằm ở
  chú thích của `BOARDS`.
- Nhiều người: mỗi lượt **15 giây**, ghép đúng +5 giây (trần 15). Bằng điểm là
  **hoà** (`isDraw`), không lấy người đầu danh sách làm người thắng.
- Chơi nhiều ván với nhau có **tỷ số cả loạt** (số ván thắng), giữ ở client theo
  tên người chơi.
- Avatar rút theo **seed** nên mỗi ván một bộ khác, còn F5 giữa ván vẫn giữ nguyên.
- **Thẻ bom đang TẮT**, không xoá: xem `PLAYABLE_POWERS` trong `deck.ts`. Bật lại
  chỉ là thêm `'bomb'` vào danh sách, luật xử lý còn nguyên và bản lưu cũ vẫn đọc
  được. Thay bằng thẻ **tráo đổi** (`'swap'`) — hoán chỗ hai thẻ ĐÃ TỪNG LỘ RA
  mà chưa ghép được. Tráo thẻ chưa ai mở là vô nghĩa: người chơi không có ký ức
  nào về chúng để bị phá, chỉ còn cái animation cho vui. Chưa đủ hai thẻ như vậy
  (đầu ván) thì KHÔNG tráo và để dành thẻ cho lần sau (`powerUsed = false`).
- Thẻ tráo đổi phải chuyển cả tập `seen` theo LÁ BÀI, không theo ô: "đã từng lộ
  ra" là thuộc tính của lá bài, không chuyển thì Sinh tồn trừ mạng oan.
- Hiệu ứng tráo làm ở UI theo kiểu ngược: engine đã đổi chỗ xong, UI đặt mỗi lá
  về chỗ CŨ rồi kéo về 0. Mặt sau mọi lá giống hệt nhau nên KHÔNG có animation
  thì người chơi không thể biết vừa xảy ra gì.
- Chớp nhoáng: thời gian nhìn giãn theo số thẻ (`peekMsFor` = 2 giây + 0,26 giây
  mỗi thẻ), kèm đếm ngược 5 giây báo trước. Cố định 4 giây thì bàn nhỏ thừa thãi
  mà bàn lớn không ai nhớ nổi.

### Thêm theme mới (không sửa code)

Thêm một mục vào `apps/web/public/data/themes.json`:

```json
{ "id": "space", "name": "Không gian", "unlockAt": 8000, "symbols": ["🚀", "🛸", "…"] }
```

Cần tối thiểu 18 biểu tượng cho lưới 6×6. `unlockAt` là điểm tích lũy cần có; `0` = mở sẵn.

Thêm/sửa emoji là phải tải hình mặt bài cho nó (test `emoji-vector` đỏ nếu thiếu):

```bash
node tools/tai-noto3d.mjs   # Noto 3D, ba cỡ WebP (cần cwebp: brew install webp)
```

Không còn bộ dự phòng: emoji Noto 3D chưa có thì chọn emoji khác. Chỉ dùng emoji
Unicode ≤14, không vũ khí/rượu/thuốc lá (hạng tuổi 4+); số theme mỗi tab chia hết cho 3 và 4 (hiện 12).

## Chơi online (v2.0)

Backend: **Cloudflare Durable Objects** (`apps/server`) — mỗi phòng là một DO chạy
chính `packages/engine`, WebSocket Hibernation, trạng thái snapshot vào storage.

- Tạo phòng mã 6 chữ số + link mời `?room=CODE` (ON-01), 2–4 người, chủ phòng chọn
  chế độ/cấp độ/theme (ON-03), turn-based realtime (ON-04/05). Chế độ dùng được
  trong phòng: `ROOM_MODES` — mọi thứ trừ Chiến dịch
- **Mã phòng phải tồn tại thật.** `POST /api/rooms` gọi `RoomDO.open()` đánh dấu
  phòng đã mở; `GET /api/rooms/:code` cho client kiểm trước khi mở WebSocket.
  Thiếu bước này thì MỌI mã 6 số đều "vào được" (Durable Object sinh theo tên),
  nên gõ sai là lập phòng mới trong im lặng
- **Chơi lại là bỏ phiếu**, không phải quyền của chủ phòng: ai cũng bấm được,
  `RoomInfo.againVotes` cho cả phòng thấy ai đã bấm, đủ phiếu thì **vào ván mới
  luôn** (đếm ngược), không bắt về phòng chờ bấm Sẵn sàng lại. Đối phương rời hẳn
  thì dùng "Về phòng chờ" (`t:'tolobby'`), giữ nguyên mã phòng
- **Người đi đầu xoay vòng** giữa các ván (`xoayNguoiDau` ở engine, dùng chung cho
  online, nhiều người chung máy và đấu máy); ván đầu bốc ngẫu nhiên
- **Bấm thẻ phản hồi ngay**, không chờ hết vòng đi-về: ô vừa bấm lật tới đúng 90
  độ (cạnh thẻ, chưa thấy mặt nên không phạm NF-04), view về mới lật nốt
- **Ping đo bằng auto-response**: `setWebSocketAutoResponse` trả lời `{t:'ping'}`
  ngay ở tầng runtime nên KHÔNG đánh thức Durable Object — đây là chỗ tốn tiền
  nhất nếu làm sai (DO tính phí theo thời gian thức). Chỉ hiện ping của MÌNH;
  không đo được ping của người kia, với họ chỉ hiện trạng thái kết nối
- Emoji chat giới hạn 10 lần / 4 giây, chặn ở server (`ROOM_LIMITS.emojiBurst` và `emojiWindowMs`);
  gửi được cả ở phòng chờ và trong bảng kết quả
- Server-authoritative: client chỉ gửi `{t:'flip'}`; payload không bao giờ chứa
  thẻ úp (ON-09, NF-04); emoji chat danh sách đóng (ON-08)
- Rớt mạng có **5 phút** vào lại bằng token (phiên ở localStorage, hạn 30 phút), quá hạn bị xử thua (ON-07)

```bash
pnpm dev:server     # wrangler dev tại http://localhost:8787
pnpm dev            # web :3001 + wrangler :8787 song song
pnpm smoke:online   # E2E: 2 client chơi trọn ván qua WebSocket (cần dev:server đang chạy)
                    # MM_SERVER=<url> để soi chính worker đã deploy
node tools/smoke-choilai.mjs   # chơi thật 3 ván: Chơi lại vào ván luôn + xoay vòng người đi đầu
pnpm smoke:taikhoan            # SQL tài khoản qua server Node thật (cần MYSQL_URL)
pnpm do:menu                   # Chrome thật, 3 cỡ iPhone: menu, màn Danh hiệu, 1 ván thắng
                               # + 1 ván thua hết giờ (cần localhost:8080 chạy dist mới)
pnpm do:tuong-phan [url]       # Chrome thật, 5 skin × sáng/tối: tương phản mọi chữ đang hiện
pnpm do:safari [url]           # WebKit (engine Safari/iPhone), 3 cỡ iPhone × 5 skin × 9 màn:
                               # viền/bóng bị cắt, nút lòi khỏi màn, trang cuộn — ảnh ở /tmp/mm-safari
                               # (lần đầu: pnpm exec playwright install webkit)
pnpm release        # build web + deploy CẢ web và server trong một Worker
```

### Giả nhiều người vào phòng (`tools/gia-nguoi.mjs`)

Test phòng đông người mà không phải mở 10 tab và tự bấm cho từng người:

```bash
node tools/gia-nguoi.mjs "https://flipmatch.cozypi.com/?room=525473" --so 5
node tools/gia-nguoi.mjs 525473 --so 3          # chỉ mã 6 số thì lấy MM_SERVER (mặc định :8787)
```

Mỗi người giả nối WebSocket như client thật: vào phòng → tự bấm sẵn sàng → tới
lượt thì tự lật, có TRÍ NHỚ (nhớ mọi thẻ từng ngửa, kể cả do người khác lật) nên
chơi ra dáng người thật. Hết ván tự bấm "Chơi lại". Ctrl+C là tất cả gửi `leave`
rồi đóng, không để lại chỗ ma.

| Cờ | Ý nghĩa |
|---|---|
| `--so <n>` | số người giả (mặc định 4; phòng tối đa 10 kể cả bạn) |
| `--ten A,B,C` | đặt tên tay — chạy nhiều nhóm cùng lúc thì tên khỏi trùng |
| `--tre <ms>` | nghĩ bao lâu trước khi lật (mặc định 900) |
| `--no-nho` | lật bừa, không nhớ gì |
| `--no-choi` | chỉ đứng cho đông, không chơi |
| `--no-choi-lai` | hết ván thì thôi, không xin chơi lại |
| `--tu-bat` | người giả đầu tiên nếu là CHỦ phòng thì tự bấm Bắt đầu — xem ván tự chạy mà không cần người thật |
| `--emoji <ms>` | thỉnh thoảng thả emoji |
| `GN_DEBUG=1` | in từng nước lật |

Hai chỗ dễ sập khi sửa tool này: bàn cập nhật tới bằng `t:'events'` (có kèm
`view`) chứ không chỉ `t:'state'` — chỉ nghe `state` là bot đứng im sau nước đầu;
và emoji phải nằm trong `QUICK_EMOJIS` của engine, cái lạ bị server nuốt êm.
Ván mới phải QUÊN SẠCH ký ức: bàn xáo lại nhưng chỉ số ô vẫn 0..n.

"Chơi lại" đòi MỌI người còn kết nối cùng bấm, nên khi có người thật trong phòng
thì bạn cũng phải bấm — bot chỉ lo phần của mình.

### Thẻ chia sẻ (og / twitter)

`og:image` và `og:url` **buộc phải là URL tuyệt đối** — con bọ đọc thẻ (Facebook,
Zalo, Telegram, X) không phải trình duyệt, nó không có ngữ cảnh trang để ghép
đường dẫn tương đối. Icon và manifest thì tương đối được, vì trình duyệt đọc.

HAI biến trong `apps/web/.env`, Vite thay `%VITE_...%` lúc build:

| Biến | Dùng cho | Đổi tên miền thì |
|---|---|---|
| `VITE_SITE_URL` | `og:url` — URL CHUẨN TẮC, chỗ người bấm link sẽ tới | phải sửa |
| `VITE_ASSET_URL` | `og:image`, `twitter:image` — chỉ để tải ảnh | đặt địa chỉ ổn định (`*.workers.dev`) thì không phải sửa |

**Đừng trỏ `og:url` sang địa chỉ khác** dù nó ổn định hơn: link chia sẻ sẽ đưa
người chơi sang origin khác, mà điểm/sao/kỷ lục nằm trong `localStorage` theo
origin — sang origin mới là mất sạch, không cách nào chuyển.

Đã dính lỗi thật: đổi sang `thebai.hello314.com` mà quên sửa ba dòng og viết cứng,
nên mọi link chia sẻ trỏ về tên miền cũ đã chết (530 / error 1033) — mất ảnh, sai
URL chuẩn tắc, **không có gì báo vì trang vẫn chạy tốt**.

Ảnh og dựng từ **HTML** (`tools/og/og.html`) rồi chụp bằng `node tools/og/render.mjs`
— sửa nội dung là sửa chữ, và xem được lịch sử thay đổi trong git (ảnh nhị phân
thì không). **Không ghi con số nào** trong ảnh (50 cấp, 4 mức bot…): số đổi liên
tục mà thẻ chia sẻ bị Facebook/Zalo cache rất lâu, ảnh sẽ nói sai hàng tháng mà
không ai biết. Đổi ảnh thì nâng `?v=` trong `og:image` để chúng lấy bản mới.

Hai lớp chặn:
- `test/share-tags.test.ts` — không được viết cứng tên miền, hai biến phải là
  https tuyệt đối, `og.jpg` phải có thật.
- `pnpm check:share` (tự chạy cuối `pnpm release`) — GỌI THẬT lên bản đã deploy:
  trang chính 200, thẻ không còn placeholder, `og:url` trỏ về đúng trang đang
  kiểm, và ảnh og tải được đúng `content-type: image/*`. Unit test không biết giá
  trị của biến có còn sống hay không; chỉ gọi thật mới biết.

### Deploy: MỘT Worker duy nhất

Web và phòng online nằm trong cùng một Worker (`apps/server/wrangler.jsonc`), nên
`pnpm release` là lệnh deploy duy nhất. Trước đây web ở Cloudflare Pages còn
worker deploy riêng: hai lần deploy, hai host, và đã hai lần xảy ra chuyện web
mới chạy với server cũ vì quên deploy worker.

Không gộp theo chiều ngược lại được: Cloudflare không cho đặt Durable Object
trong Pages project (*"You cannot create and deploy a Durable Object within a
Pages project"*), nên `RoomDO` buộc phải ở Worker.

| Đường dẫn | Ai xử lý | Tính phí |
|---|---|---|
| `/api/*`, `/ws/*` | code Worker (`run_worker_first`) | có — WebSocket chỉ tính lúc bắt tay, tin nhắn sau đó miễn phí |
| còn lại | tầng static assets, KHÔNG gọi Worker | không — *"static assets are free and unlimited"* |

Ba điều dễ làm hỏng:

- Bỏ `run_worker_first` thì SPA fallback trả `index.html` cho `/api/rooms` —
  client nhận HTML, lỗi lúc chạy, không có gì báo đỏ. Có test chặn
  (`apps/web/test/deploy-config.test.ts`).
- **Đừng bật Workers Cache**: bật là request file tĩnh chuyển thành có phí.
- Client tự lấy `location.origin` ở bản build, nên KHÔNG cần `VITE_SERVER_URL`
  nữa. Biến đó vẫn được tôn trọng nếu muốn trỏ tay.

## Chưa làm

Quick match (ON-02), chế độ Race (ON-06), E2E Playwright chạy trong CI. Mưa Thẻ đang ẩn
(`MUA_THE_MO = false`). (i18n 15 ngôn ngữ và đăng nhập Google/Apple trong app đã có.)

## Phiên bản đang chạy

Cuối bảng **Luật chơi** (nút `?`) hiện `v<phiên bản> · build <ngày giờ VN>` kèm
tuổi bản build đếm từng giây. Hai biến do Vite nhúng lúc build (`define` trong
vite.config.ts): `__BUILD_AT__` đã định dạng sẵn theo giờ Việt Nam — KHÔNG gửi mốc
ISO cho client tự định dạng, vì máy người chơi có thể lệch múi giờ và lúc đó con
số không còn là "ngày tôi build"; `__BUILD_ISO__` chỉ dùng để tính tuổi. Nhớ khai
cùng hai biến đó trong vitest.config.ts, thiếu là test chạm vào chúng thành
ReferenceError.

## Bẫy đã sập — đọc trước khi sửa

Mỗi dòng ở đây là một lỗi ĐÃ xảy ra thật, không phải lo xa. Kèm cách phát hiện,
vì thứ khó nhất không phải sửa mà là biết mình đang sai.

### CSS

- **Hiệu ứng kết ván tràn ra cả cửa sổ máy tính.** `.ketcuc-fx`/`.mk-fx` từng
  `position: fixed` + canvas đo `innerWidth`, nên trên máy tính băng "KỶ LỤC
  MỚI!", tia vàng vương miện, pháo giấy trải khắp trình duyệt ngoài cột game.
  Nay `absolute` trong `#app` (position: relative), canvas đo chính nó, toạ độ
  màn hình đổi qua `BoHat.diem()`. **Cách phát hiện:** `pnpm do:fx` (cửa sổ
  1280×900, chạy cả 9 cảnh, kiểm khung + điểm ngoài cột).
- **Cạnh nút bị cắt trên iPhone, Chrome đo vẫn xanh.** Lưới wizard `overflow: clip`
  + `overflow-clip-margin: 4px` — Safari KHÔNG hỗ trợ thuộc tính sau, nên viền/bóng vẽ
  ngoài mép ô (Đêm Sao, Kẹo Bông, Gỗ) bị cắt phẳng hai cạnh bên chỉ trên iPhone. Nay
  lưới chừa đệm thật (ngang + dọc, margin âm bù). **Cách phát hiện:** `pnpm do:safari`.
- **Nút "Bắt đầu" lòi khỏi màn trên iPhone SE** (bước Bàn chơi): năm hàng tuỳ chọn + nút
  cần 455px, chỉ có 363px, mà nút nằm chung khung `overflow: hidden` với hàng. Nay nút ở
  ngoài khung hàng, hàng cuộn trong khung nếu thiếu chỗ, màn thấp thu gọn.
  **Cách phát hiện:** `pnpm do:safari` (lỗi có ở mọi trình duyệt, chưa ai đo màn này).
- **Rule trùng ở cuối file vẫn đang ghi đè.** Sửa cỡ chữ trong HudBar không có
  tác dụng vì cuối file còn `.stat span`/`.stat b` khai báo lại; sửa cỡ chữ
  wizard cũng vậy. **Cách phát hiện:** ĐO `getComputedStyle`, đừng tin là đã
  sửa. Một lần đo bằng Playwright chỉ mất 30 giây và cho con số thật.
- **`.btn` toàn cục đặt `min-width`/`min-height: 44px`.** Khai báo `width`/
  `height` nhỏ hơn thì nút vẫn nở lại — phải ghi đè cả hai cặp. Cùng loại bẫy
  với trên: đo, đừng đoán.
- **`animation` trên cùng một phần tử thì cái sau đè cái trước**, không cộng
  gộp. Hai hiệu ứng cùng lúc = mất một cái, im lặng.
- **Transition không diễn được nhịp tắt dần.** `transition` chỉ đi một chiều từ
  giá trị cũ sang mới; muốn quá đà rồi trả về, hay lắc giảm biên độ, phải dùng
  `@keyframes`.
- **Selector trạng thái ≠ "vừa mới đổi trạng thái".** `:not(.up)` đúng với cả lá
  chưa bao giờ lật. Cần "vừa đổi" thì phải để JS gắn class một lần (xem
  `flipAnim` trong CardTile) — đây chính là cái gây lộ bài.

### Test

- **Đọc cả dòng `Test Files`, không chỉ `Tests`.** Đã một lần grep mỗi dòng
  `Tests ` rồi tưởng xanh, trong khi `Test Files 1 failed`.
- **Test bấm "hai lá bất kỳ" để nhường lượt là bẫy**: khoảng 1/15 bàn thì đúng
  hai lá đó khớp nhau, ghép đúng thì người chơi GIỮ lượt và bot không bao giờ
  được đi. Ba test đấu bot đã đỏ vì chuyện này. Phải chọn lá có `pairId` khác.
- **Mốc chờ mặc định 5 giây của vitest quá chặt cho test web ở đây** (đã nâng lên
  30s): test đẩy đồng hồ ảo qua vài giây ván đấu, mỗi 16ms ảo là một khung
  `requestAnimationFrame` chạy cả vòng lặp session — 5 giây ván là hơn 300 khung.
  Máy đang tải (ví dụ `pnpm dev` đang bật) là vượt mốc 5 giây THẬT. Dấu hiệu nhận
  ra: test đỏ ở đúng mốc 5044/15030ms và không có dòng `AssertionError`.
- **Test đỏ thất thường = test đang phụ thuộc thứ ngẫu nhiên.** Seed lấy từ
  `Math.random()`, nên test Sinh tồn bấm phải lá "mắt thần" là cả bàn lật lên và
  lượt dò không còn tính là sai. Sửa bằng cách CHỌN dữ liệu không có yếu tố đó
  (chỉ lấy cặp không mang thẻ đặc biệt), không phải bằng cách thử lại.
- **Test xanh vì lý do sai.** Test "mức dễ không cộng điểm" từng xanh khi ván
  chưa kết thúc (điểm hai đầu đều 0). Luôn kèm một mệnh đề chốt rằng tình huống
  đã thật sự xảy ra (`expect(...).toContain('Chơi lại')`), và một test đối chứng
  chiều ngược lại.
- **Bot chen vào giữa hai cú bấm của một cặp** làm bàn khoá và nước sau bị bỏ →
  ghép hết bàn mà được 0 cặp. Test nào kiểm chuyện khác thì tắt bot đi
  (`session.setBot(null)`) và chờ hết khoá trước.
- **MẤT MẠNG IM LẶNG là nguyên nhân của cảnh "bàn treo".** Cắt TCP (mất wifi,
  đổi mạng, iOS treo kết nối) KHÔNG sinh sự kiện `close`, nên server tưởng người
  đó vẫn đang chơi. Đo bằng hai trình duyệt thật (`pnpm smoke:offline`):
  - Bên mất mạng thấy bàn ĐÓNG BĂNG — thẻ vẫn mở, đồng hồ lượt đếm về 0 rồi
    đứng, vì client tính mọi thứ tại chỗ từ view cuối cùng. Đây chính là cảnh
    trong ảnh báo lỗi. Dấu hiệu nhận ra: đồng hồ lượt = 0 mà không có gì xảy ra.
  - Bên còn mạng KHÔNG được báo gì và hạn 30 giây xử thua không bao giờ chạy, vì
    `disconnectedAt` chỉ được đặt trong `webSocketClose`.
  Vá: client gửi `alive` mỗi 4 giây (KHÁC `ping` — `ping` do
  `setWebSocketAutoResponse` tự trả lời nên DO không thức, không biết ai còn
  sống); server coi im quá `SILENT_MS` = 20 giây là mất kết nối. Trần là 25 giây:
  lúc phát hiện, `disconnectedAt` được LÙI về `lastSeen`, nên hạn xử thua vẫn là
  30 giây kể từ lần cuối thấy họ — đặt bằng 30 là vừa phát hiện đã xử thua luôn.
  (Mức cũ 9 giây cắt oan: tab nền bị trình duyệt bóp `setInterval`.) Client còn
  đập nhịp NGAY khi tab hiện lại (`visibilitychange`), và nối lại luôn nếu socket
  đã chết trong lúc ở nền — iOS treo kết nối mà `readyState` vẫn báo OPEN.
- **HÉ MỞ CẢ BÀN trong phòng online** (Chớp nhoáng đầu ván, thẻ Mắt thần): lúc
  đó `flip()` bị chặn (`status = 'peeking'`) nên KHÔNG nước đi nào làm engine
  nhích — thứ duy nhất kết thúc được nó là alarm. `scheduleNext()` từng không
  hẹn mốc `revealUntil`: đo trên wrangler, bàn 6 thẻ đáng hé 3,6 giây thì nằm mở
  **15,5 giây**, tới khi một alarm khác tình cờ nổ. `GameView.peekLeft` chở số
  giây còn lại (client không giữ engine, không tự tính được), client đổi thành
  mốc rồi tự đếm cho mượt. `pnpm smoke:peek` canh cả hai.
- **KHÔNG CÒN "CHẾ ĐỘ"** — bốn chế độ cũ là bốn tổ hợp cờ của cùng một engine
  (`presetConfig` mỗi cái đúng một dòng), nay là năm tuỳ chọn bàn chơi trong
  `packages/engine/src/options.ts`. `mode` chỉ còn là khoá lưu kỷ lục. Hai chỗ
  từng âm thầm hỏng khi đổi: thành tích `survivor`/`blind-seer` xét theo tên chế
  độ nên thành BẤT KHẢ THI (giờ xét theo `config.lives`/`config.peekMs`), và bảng
  Luật chơi vẫn kể năm chế độ không còn tồn tại. Đổi thể thức chơi thì phải rà
  lại cả hai — không có test nào tự đỏ.
- **SỐ MẠNG NEO THEO BẢNG ĐO, không chia số thẻ cho hằng số.** Cho bot mức
  "thường" chơi 120 ván mỗi cỡ bàn: số lần lật sai đáng trách tăng theo BÌNH
  PHƯƠNG số thẻ (12 thẻ trượt 2 lần, 42 thẻ trượt 40). Chia `thẻ/2·/4·/8` thì
  bàn nhỏ mức nào cũng không chết nổi còn bàn lớn mức nào cũng chết chắc. Bảng
  neo cho 90%·60%·30% số ván sống sót; đo lại khi đổi luật mất mạng hoặc đổi bot.
- **LẬT THẺ ONLINE GIẬT** — animation với góc TUYỆT ĐỐI chiếm quyền giữa lúc
  transition đang chạy. Ở online lá dừng ở 90° chờ server; khi câu trả lời về thì
  `pending` tắt và `faceUp` bật TRONG CÙNG MỘT NHỊP, `flip-up` (0% = rotateY(0))
  hoặc `shake` (mọi keyframe = 180deg) vào cuộc và lá nhảy phắt về góc mở đầu của
  keyframe. Đo với trễ 87ms/chiều (ping 175ms): **96,2° trong một frame** → sau
  khi vá còn 15° (chính là nhịp úp lại bình thường). Cách vá: nhớ trạng thái
  vừa-chờ-server (`daCho`) vì `props.pending` trong watcher đã là false, để
  transition đi nốt 90→180, rồi mới chạy `wob-tail` (bắt đầu ĐÚNG ở 180°); lắc
  "ghép sai" hoãn đúng `FLIP_MS`. Chơi đơn không có đường này nên không bao giờ
  thấy — đừng thử tái hiện ở chế độ chơi đơn.
- **VÒNG ĐỜI MỘT PHÒNG** (không có TTL chung, phòng sống theo người trong nó):

  | Trạng thái | Sống bao lâu |
  |---|---|
  | Lập rồi không ai vào | 10 phút (`UNUSED_ROOM_MS`) |
  | Lobby còn người | vô hạn; im quá 2 phút thì bị gỡ khỏi phòng (`IDLE_SILENT_MS`) |
  | Lobby rỗng | 10 phút (`EMPTY_LOBBY_MS`) |
  | Trong ván, rớt mạng | 20 giây → báo mất kết nối; 30 giây → xử thua |
  | Ván xong, hết socket | xoá ngay |

  `EMPTY_LOBBY_MS` sinh ra từ luồng chia link trên điện thoại: tạo phòng → rời
  app sang Zalo dán link → quay lại. Trước đây người cuối rời lobby là
  `deleteAll()` NGAY, nên cái link vừa gửi đã chết trước khi bạn kịp bấm.
  `pnpm smoke:leave` có bước kiểm đúng luồng này.
- **BÀN TREO — nghi vấn còn lại.** Đã gặp trên production: hai thẻ mở,
  đồng hồ lượt về 0, cả hai người chơi không làm gì được, mấy chục giây sau mới
  tự chạy tiếp. Local KHÔNG tái hiện được (`pnpm smoke:freeze` cho thấy server
  úp lại + chuyển lượt sau đúng 1 giây). Nghi ngờ: chuỗi alarm của Durable Object
  bị mất — `scheduleNext()` gọi `deleteAlarm()` khi không có mốc nào, nên chỉ cần
  một nhánh chạy vào đó lúc trạng thái chưa nạp đủ là đứt.
  Hai lớp phòng: server hẹn lại giờ ở MỌI tin `flip` (rẻ, biến "treo vĩnh viễn"
  thành "chậm một nước"), và client có watchdog — đồng hồ lượt về 0 mà server im
  4 giây thì NÓI RA rồi tự đồng bộ lại. Soi production: `MM_SERVER=... pnpm
  smoke:freeze`.
- **`pending` (ô đã bấm, chờ server) được vẽ XOAY 90° — ô mắc lại trong đó trông
  như THẺ BỊ MẤT trên bàn.** Đã gặp thật khi bấm spam: hẹn giờ dọn dùng CHUNG một
  biến nên mỗi cú bấm mới `clearTimeout` cái của ô trước, chỉ ô cuối được giải
  phóng. Giờ mỗi ô một hẹn giờ riêng (`ackTimers`), cộng thêm chặn ngay ở client
  những cú bấm server chắc chắn bỏ qua (không phải lượt mình, đã có 2 ô đang mở).
- **Phân biệt "server im" với "server bỏ qua nước bấm".** Im hẳn thì phải vào lại;
  bỏ qua thì chỉ cần thả ô ra, vào lại là vô ích và còn làm giật màn hình. Đếm số
  view đã nhận (`viewCount`), ĐỪNG so mốc `Date.now()`: dưới đồng hồ giả của test
  nó đứng yên nên phép so sai — đã đỏ đúng vì chuyện đó.
- **`send()` của WebSocket phải TRẢ VỀ có gửi được hay không.** Bỏ tin âm thầm
  khi socket không mở là lỗi đã gặp: người chơi bấm thẻ, tin rơi, và nhịp tim
  phải 3 nhịp × 4 giây = 12 giây mới kết luận socket chết — trong khi một lượt
  chỉ 15 giây, nên họ CHÁY TRỌN LƯỢT mà không hiểu vì sao. Giờ gửi thất bại là
  vào lại NGAY (`reconnectNow`) và nói ra trên UI; ngoài ra có canh xác nhận
  1,5s cho trường hợp socket báo OPEN mà server im (iOS treo kết nối đúng kiểu
  này). KHÔNG gửi lại nước cũ — nước đầu có thể đã tới, gửi lại thành lật thêm
  một thẻ; vào lại rồi lấy trạng thái thật từ server.
- **Nhịp nghĩ của bot là một KHOẢNG** nên `advanceTimersByTime` phải chờ dư,
  không thì test đỏ đúng lúc bot rút phải nhịp chậm.
- **Đừng "chơi cho tới lượt bot" trong test** — ĐẶT `turnIndex` thẳng. Nhờ vào
  nhịp đi của bot là test phụ thuộc thời gian: đổi tham số trí nhớ của bot làm nó
  hay giữ lượt hơn, thế là đỏ oan.
- **Đặt state thẳng vào engine thì computed của Vue KHÔNG cập nhật** (nó bám số
  đếm `rev`, mà chỉ engine tự bump). Test nào can thiệp engine thì đọc lại thẳng
  engine, đừng đọc qua computed — đã đỏ oan vì đúng chuyện này.

### Probe bằng Playwright

- **`NFD` không tách được `Đ`/`đ`.** Bỏ dấu để so chữ thì "Đấu với máy" thành
  "Đau voi may", không phải "Dau voi may" — locator trượt và im lặng trả về
  false. So bằng đoạn không có `đ`, hoặc bấm theo `.option` thứ n.
- **Đo góc quay 3D phải dùng ma trận**, `asin` không phân biệt 0° với 180°.
  Lấy `atan2(-m.m13, m.m11)` từ `DOMMatrix`.
- Trước khi kết luận "không thấy phần tử", dump `textContent` của mọi `button` —
  đã nhiều lần tưởng lỗi code trong khi chỉ là chuỗi tìm sai.

### Engine và bot

- **Bot phải nhìn bàn mỗi khung, không phải mỗi lượt.** Nhìn theo lượt thì thẻ
  người chơi lật rồi úp lại không bao giờ vào ký ức — bot mù trước mọi nước của
  đối thủ, chơi như đánh một mình.
- **Đường lật của bot và của người phải TÁCH.** Thêm chốt chặn lượt vào `flip()`
  mà bot cũng gọi `flip()` thì bot tự chặn chính nó, ván treo vĩnh viễn. Bot đi
  `applyFlip()`, người đi `flip()`.
- **Chặn nước đi ở GỐC, không chỉ khoá giao diện.** Bấm được trong lượt bot thì
  nước đó ghi vào tài khoản bot — người chơi tự tay mở thẻ cho đối thủ ăn điểm.
- **ĐO ĐÚNG THỨ.** Cân bằng bot đo bằng tỉ lệ thắng 1v1, không phải số lần lật
  khi chơi một mình — bot chỉ tồn tại trong 1v1, mà ở đó nước của đối thủ cũng
  làm ký ức nó già đi, nửa đời thực tế chỉ còn một nửa. Đã đo cẩn thận suốt mấy
  lượt, báo cáo đầy số, mà đo sai thứ: mức đỉnh "gần như hoàn hảo" theo phép đo
  solo thực ra thắng 0% trong trận thật.
- **`retain` và nửa đời ký ức là quan hệ hàm số mũ.** Đổi nửa đời thì phải tính
  `0,5 ** (1 / nửa đời)`; nhích `retain` "một chút" không bằng nhớ dai thêm "một
  chút". Và luôn ĐO lại độ khó sau khi đổi: bộ 2/4/5/6 nhìn có vẻ giãn đều nhưng
  đo ra Pro và Siêu đẳng chỉ chênh 6%, người chơi không phân biệt được.
- **Mốc mở cấp phải là thành tích CỦA NGƯỜI, không phải trạng thái bàn.** Trong
  ván đấu bot thì bàn sạch không chứng minh gì — bot dọn phần lớn. Và mọi nút
  dẫn tới cấp sau phải hỏi lại `store.unlockedLevel()`, đừng chỉ so `id + 1`:
  nút không biết cấp đó có mở hay không.
- **Computed đọc localStorage phải có mốc phản ứng riêng** (`progressRev`), không
  thì nó nhớ mãi giá trị cũ. Đừng lấy `totalScore` làm mốc: ván Bot dễ không
  cộng điểm, gán lại cùng một số thì Vue không coi là thay đổi.
- **Trần cho thẻ đặc biệt mạnh.** Không chặn thì bàn 21 cặp ra tới 6 lá tráo,
  ván thành may rủi (`POWER_MAX`).

### Âm thanh

- **Sóng VUÔNG ở ~1kHz nghe như báo lỗi lò vi sóng**: hoạ âm bậc lẻ dồn đúng dải
  tai người nhạy nhất (2–4kHz). Tiếng đếm ngược cũ dùng nó. Giờ đếm ngược là một
  câu nhạc ngũ cung đi lên (C5 D5 E5 G5 A5, tam giác + quãng tám rất nhẹ) và vào
  ván là hợp âm C trưởng rải nhanh đọng ở C6 — câu nhạc dựng lên rồi được giải
  quyết, nghe ra "bắt đầu!" chứ không phải một tiếng bíp nữa.
- **Nhiễu lọc highpass ở 2–3kHz nghe "rẹt rẹt" xót tai.** Tiếng giấy/bìa nên
  dùng bandpass quanh 700–1000Hz với Q hẹp, cộng một nốt trầm rất nhẹ để có
  thân. Ít tiếng mà đúng dải còn hơn nhiều tiếng.
- iOS treo `AudioContext` khi app xuống nền: mọi đường vào phải kiểm lại context
  còn sống (`verifyAlive`), `suspended` coi như chết và dựng lại.

### Sửa file bằng script

- **`main` có `overflow: auto`** (bản đồ cấp cần cuộn), nên mọi thứ nhô lên trên
  mép `main` đều BỊ CẮT — nhìn ra thành "nằm dưới header", và người ta sẽ đi sửa
  z-index vô ích. Muốn nổi trên header thì phải `<Teleport to="body">` + `fixed`
  (xem emoji chat trong OnlineGame.vue).
- **Sửa chú thích HTML thì đếm lại `<!--` và `-->`.** Chèn chú thích mới chồng lên
  chú thích cũ tạo ra comment LỒNG NHAU: `-->` đóng sớm, phần còn lại hiện thành
  chữ giữa trang — mà trang vẫn chạy nên không ai nghi. Đã xảy ra thật ở
  `index.html`. Có test chặn (số `<!--` phải bằng số `-->`, và trong `<head>`
  không dòng nào ngoài chú thích mà không bắt đầu bằng `<`).
- **Xoá một rule CSS thì đếm lại dấu `}`.** Xoá rule cuối trong khối
  `@media` để lại dấu đóng thừa → cả file style 500, trang trắng. Kiểm nhanh:
  `curl -s "http://localhost:3001/src/components/X.vue?vue&type=style&index=0&scoped=true&lang.css" | head -2`
  — ra HTML thay vì JS là đang lỗi.
- **Patch bằng python PHẢI `assert old in s`.** Đã hai lần patch fail âm thầm gây
  bug ngoài production.
- Cắt một khối bằng `s.index("...")` thì mốc kết thúc phải là chuỗi DUY NHẤT —
  một lần cắt trúng `</div>` sai chỗ làm hỏng template, phải `git checkout` lại.

## Sai lệch có chủ ý so với SRS

- **Thẻ đặc biệt gắn trên một thẻ đơn, không phải cả cặp.** SRS nói "lật trúng thẻ bom →
  úp lại 2 cặp", nhưng lưới phải luôn chẵn ô. Giải pháp: hiệu ứng gắn lên đúng *một*
  trong hai thẻ của một cặp và kích hoạt ngay khi thẻ đó được lật, dùng một lần.
  Giữ được đúng luật chẵn ô và đúng tinh thần "lật trúng thì lãnh hậu quả".
- **Thưởng thời gian chỉ áp dụng cho chơi đơn.** Ở chế độ luân phiên nhiều người, cộng
  điểm thời gian cho một người là vô nghĩa vì đồng hồ dùng chung.

## Nhật ký thay đổi

Ghi chú theo đợt giao hàng; chi tiết luật và lý do nằm ở `CLAUDE.md`.

**16.11.2026 — 1.8.8: bảng tỷ số loạt ở màn kết quả**
- Thay dòng chữ nhạt "🏅 Kiên 2 - 1 An" bằng bảng TỶ SỐ nổi khối (tím nhạt, ô số trắng, người dẫn
  ô xanh lá, hoà loạt không ai xanh), hiện NGAY TỪ VÁN ĐẦU (1 – 0) như viên số trong bàn chơi.
  Xếp theo chỗ ngồi (`nguoiChoi`), không theo hạng ván. Mockup duyệt: claude.ai/artifact/CXGRc9YiHD6JM7oygnUfpm.

**16.11.2026 — 1.8.7: nút "Kiểm tra cập nhật", báo cả máy cần cập nhật**
- Menu (chỉ app): "Kiểm tra cập nhật" kèm số bản; bấm thì hỏi server ngay — "Mới nhất" / "Mất mạng",
  có bản mới thì phủ "Đang cập nhật" + tự khởi động lại ở MỌI màn (`kiemTraThuCong`, lib/ota.ts).
- Phòng chơi đội có người dùng app cũ: chủ phòng thấy "Linh cần cập nhật app" (dịch theo ngôn ngữ),
  và CHÍNH máy cũ cũng được báo (`can-cap-nhat`, trước chỉ chủ phòng thấy); app mới kèm nút Cập nhật.

**16.11.2026 — 1.8.6: bản OTA thử lần 2** — chỉ nâng số bản.

**16.11.2026 — 1.8.5: bản OTA thử** — chỉ nâng số bản để chủ dự án xem màn "Đang cập nhật" của 1.8.4.

**16.11.2026 — 1.8.4: cập nhật bắt buộc ở trang chủ**
- Có gói OTA mới mà đang ở trang chủ: màn phủ "Đang cập nhật" + % (không dùng được gì khác), xong là
  tự khởi động lại; bỏ đếm 3·2·1. Đang chơi thì không chen ngang. Tải lỗi/đứng 20 giây → gỡ phủ,
  báo "Chưa cập nhật được", vẫn chơi bình thường (mockup duyệt 16.11.2026).

**16.11.2026 — 1.8.3: tỷ số loạt luôn hiện, thoát ván về màn tạo phòng**
- Tỷ số cả loạt hiện cho MỌI người từ ván đầu (0–0), chỉ con số (bỏ 🏅); người đang dẫn viên xanh lá,
  còn lại viên tối, hoà loạt không ai xanh (`lib/ty-so-loat.ts`, mockup duyệt 16.11.2026).
- Thoát ván online (✕, "Thoát phòng" ở màn kết quả) về màn tạo/vào phòng; logo vẫn về trang chủ.

**15.11.2026 — 1.8.2: tên/mặt bot ở câu báo, mặt thú ngẫu nhiên, tỷ số loạt dễ nhìn**
- Đếm ngược online in thẳng mặt bot (":rong-vang:") và tên bot không dịch; ván đội báo tên cả đội
  thay vì người lật đầu. Mọi câu báo tên (đếm ngược, emoji, câu nói nhanh, mất/hồi mạng, đóng băng,
  chơi lại…) nay qua `tenHien`/`tenNguoi`; `test/dem-nguoc-bot.test.ts` canh cả hành vi lẫn mã nguồn.
- Mặt thú: server bốc NGẪU NHIÊN trong số con còn trống (trước luôn 🦊 cho chủ phòng); ván chung máy
  giữ nguyên mặt suốt loạt (App.vue `matLoat`), bàn mới mới bốc lại.
- Tỷ số loạt 🏅: viên nền tối chữ trắng (cả huy hiệu góc bàn ≥3 người) — nền vàng trên chip vàng chìm.

**15.11.2026 — 1.8.1: GA4 trên app iOS**
- App iOS chưa từng gửi được sự kiện GA4: `gtag.js` huỷ mọi sự kiện khi trang không chạy trên
  http/https, mà iOS chạy `capacitor://localhost` (Android `https://localhost` nên không sao). Nay
  trang không phải http/https tự gửi thẳng tới địa chỉ thu thập của GA (`lib/ga-truc-tiep.ts`);
  Android và web vẫn dùng gtag.js. Trang Debug có dòng chẩn đoán GA; `tools/thong-ke-chuc-nang.mjs`
  thêm bảng "Sự kiện 30 phút gần nhất".

**15.11.2026 — 1.8.0: đội theo số (thay chế độ Đồng đội 1.7)**
- Phòng online bỏ nút Thường/Đồng đội. Mỗi người (và máy) có ô **Đội 1–4**, mặc định mỗi người một
  đội = ván thường; chọn **cùng số là cùng đội**. Luật đội mới: mỗi lượt **một người lật cả hai lá**,
  lượt sau của đội tới đồng đội (A+B đấu C: A → C → B → C). Cuối ván: điểm cả đội + số cặp từng người.
- Sửa nút "Đang mở ván…" kẹt khi server từ chối mở ván; nhãn "Đã thoát" sai ở dòng đội màn kết quả.

**14.11.2026 — 1.7.0: chế độ Đồng đội online + phòng chờ gọn**
- **Đồng đội "mỗi người một lá"** (phòng online): 2 đấu 2, hoặc **2 người cùng đội đấu một máy**. Người A lật
  lá 1, người B lật lá 2; điểm/chuỗi/mạng theo đội; 8 giây mỗi lá; chạm giữ một lá để **chỉ cho đồng đội**
  (đội kia không thấy). Chi tiết: `docs/che-do-dong-doi.md`. Smoke `pnpm smoke:doi`.
- Phòng chờ gọn lại (tiêu đề "Phòng <mã>", dòng người thấp hơn, nút "Thêm máy" hết bị khuất).
- **1.6.1**: lớp phủ kết ván / đếm ngược kín màn (trên thanh trên cùng).

**14.11.2026 — 1.5.11 · 1.5.12 · 1.6.0: máy chơi cùng**
- **1.6.0**: phòng online cho máy vào chơi cùng — chủ phòng "＋ Thêm máy" ở phòng chờ, đổi mức,
  bỏ máy; máy chạy trên server (server Node CHÍNH trên k8s — MySQL thêm cột `room_players.may` —
  và Cloudflare DO dự phòng).
  Smoke `tools/smoke-may-online.mjs`.
- **1.5.12**: ván nhiều người chung máy cho máy vào (công tắc Người/Máy, bảng 5 mức `ChonMucMay.vue`).
- **1.5.11**: xem kết ván online rồi ra app khác quay lại không còn diễn lại cảnh kết ván (và không
  ghi ván vào tài khoản hai lần); bảng emoji ＋ thành khung nhỏ góc trái; số trên huy hiệu dùng font Kẹo.
- CI: `main` đổi là tự phát hành Cloudflare (`cloudflare.yml`) + TestFlight/Play (`mobile.yml`).

**19.10 – 13.11.2026 (1.3 → 1.5.10)**
- App lên **Google Play (03.11)** và **App Store (07.11)**; link cài một-cho-tất-cả `/app`; gợi ý cài
  app trên web điện thoại + Smart App Banner. Mỗi bản một số mới (`pnpm ban:tang`).
- Gộp 72 theme còn **12 theme lớn**, tất cả miễn phí; ảnh store v2 15 ngôn ngữ.
- **Chiến dịch** mỗi màn một luật (trơn · xáo · mạng · thẻ đặc biệt · trùm), sao 3D.
- **Mưa Thẻ** (chế độ thẻ rơi) — đang ẩn, vào qua trang Debug.
- Online: bảng emoji ~50 cái chia nhóm, emoji thành bong bóng từng người, "Chỉnh bàn" sau ván,
  hết ván cả phòng ra ngoài app thì phòng về phòng chờ giữ 15 phút; link mời có tên người mời.
- **Tài khoản**: đăng nhập Google native trong app (1.5.0), ảnh Google thay mặt thú ở online,
  nhớ hồ sơ trên máy; trang Danh hiệu làm lại (huy chương theo bậc, Sắp đạt, lọc).
- Lưu / chia sẻ ảnh kết quả; ngôn ngữ nổi khối xuyên suốt (không nút phẳng mới).
- iOS vuốt mép trái để lùi như Android; GA4 đo chức năng được dùng (`phan-tich.ts`).

**17–18.10.2026 — BẢN LỚN: giao diện Kẹo 3D nổi khối, sáng/tối**
- Giao diện mới **Kẹo "Thạch"**: nút 3D nổi khối (đế dày, gradient, vệt sáng), icon 3D (Noto 3D
  ⭐🚀🌍 + robot tự vẽ), lá bài như thật (viền giấy, chỉ vàng, ngôi sao giữa lá). Một ngôn ngữ
  thiết kế chung ba vai: thạch màu · thạch trắng · khay (`styles/skins/keo-thach.css`).
- Người chơi chỉ còn Kẹo, chọn **Tự động (theo máy) · Sáng · Tối** trong menu; Kẹo tối là trời
  đêm có trăng. Skin cũ (Neon, Gỗ, Đêm Sao, Kẹo Bông) chỉ còn ở trang Debug.
- Cảnh kết ván có **thú tự vẽ** (SVG 3D bóng): thắng gấu trúc cười + nốt nhạc ♪♫, thua sư tử khóc to
  "oa oa" (thay đập vỡ màn + tan thành tro), hoà hai chú chuột cụng đầu; thú trên chữ, cả cụm giữa màn.
- Sửa tiếng bấm kêu hai lần khi giữ tay lâu (mọi nút); nút trắng dùng font Kẹo như nút màu.
- Điểm vẽ bằng **đồng xu** 3D; ngôi sao chỉ còn chấm màn Chiến dịch (HUD bỏ con số, sao sắp
  mất nhấp nháy). Chip người chơi không vỡ với điểm hàng nghìn (`numGon`, `pnpm do:chip`).
- Chọn theme: 6 cột ô nhỏ 4 icon, không tên — iPhone 14 thấy 36 theme một lần.
- Cập nhật nóng áp lúc người chơi rảnh ở trang chủ (đếm 3·2·1), mỗi lần mở app tối đa một lần.
- Ô trống danh sách phòng online: quả địa cầu Noto 3D trên ô thạch.
- TestFlight công khai: `gh workflow run asc-testflight.yml` (nhóm Public Testers + link mời).
- Trang công khai: ảnh chụp lại theo giao diện mới (tên ảnh `*-k3d-*`), mục "Có gì mới" 15 ngôn ngữ.

**15.10.2026**
- Mặt bài vẽ bằng **Noto 3D** (bộ emoji 3D mới của Google, OFL 1.1) trên MỌI máy — iPhone,
  Android, web — thay emoji của máy (Apple) và Twemoji (Android/Windows; đã gỡ hẳn). WebP ba cỡ
  128 · 256 · 512 đóng gói sẵn; bàn thẻ đo một lá rồi chọn cỡ nhỏ nhất đủ nét (bàn 88 thẻ
  dùng 128, quạt lá trang chủ dùng 512) để giữ RAM thấp. Gói zip cập nhật nóng thành ~33MB
  (16.10 chuyển sang tải chênh lệch, xem dưới). Trang Debug → "Bộ hình emoji" để đổi Máy ⇄
  Noto 3D (tắt debug là về mặc định).
- 24 theme mới (12 miễn phí + 12 premium): cờ châu Á/Âu/Mỹ/Phi, côn trùng, văn phòng,
  trong nhà, hình & màu, thú cưng, mọi người, sở thích, phong cảnh · premium: biểu cảm,
  rừng xanh, tiệc trà, vận động viên, đi chợ, biển báo, phòng thí nghiệm, cổ tích, cơ thể,
  mùa thu, cờ dễ nhầm, cờ đảo quốc. Tổng 72 theme (48 + 24), 153 danh hiệu. (04.11.2026: gộp còn 12 theme, 93 danh hiệu.)
  Ảnh cả hai store chụp lại theo bộ mới.
- Chiến dịch 60 màn: bàn nhỏ ít màn, bàn to nhiều màn (`LUAT_THEO_CO`), mỗi màn một luật — trơn · xem trước · xáo thẻ · tim · thẻ đặc biệt · nhanh · trùm 👑. Giờ, tim, mốc sao là bảng đo `DO_MAN` sinh bằng mô phỏng (`DO_CD=1` + `packages/engine/test/do-chien-dich.test.ts -t "sinh bảng"`).
  Sao tính theo số lần QUÊN (lật sai khi lá cùng cặp đã lộ), không theo giờ; sao thứ 4
  cầu vồng lấp lánh khi không quên lần nào; mốc sao hiện trước, trong và sau ván.
- 15 ngôn ngữ (thêm Ý, Thổ Nhĩ Kỳ, Trung phồn thể) cho web + app; tiếng Anh đứng đầu danh sách.
- Trang công khai about / changes / support / privacy dựng sẵn theo 15 ngôn ngữ (SEO,
  sitemap, Google Search Console qua API); studio `cozypi.com` sang repo riêng.
- Google Analytics 4 cho game (web + app qua cập nhật nóng) và trang công khai, không hộp
  hỏi cookie (châu Âu chạy không cookie).
- Cập nhật nóng: thông báo một dòng + đếm 3-2-1; gói zip tên riêng từng bản, cache Cloudflare.
- HUD iPhone hết tràn chữ (viên sao sống + combo gắn vào viên điểm).
- Skin: Đêm Sao + Kẹo Bông dùng font Kẹo; Kẹo Bông ô màu đậm, viền + mép cùng tông; mặt
  máy không còn đĩa trắng (đổi thứ tự màu ô để mặt không chìm).
- `pnpm do:safari` (WebKit): bắt và sửa cạnh nút bị cắt trên iPhone, nút "Bắt đầu" lòi
  khỏi màn ở bước Bàn chơi trên iPhone SE.
- Online bền vững: thoát app không mất phòng, nối lại ngầm không nháy, vào lại phòng không
  qua màn chờ; online tối đa 4 người.
- Link mời phòng mở thẳng app: Universal Links (iOS) + App Links (Android).
- Nhạc nền 5 bài khác nhịp (3 miễn phí + 2 premium), nhỏ và chậm hơn, chọn bài trong menu.
- `flipmatch.cozypi.com` chia theo đường dẫn: file tĩnh do Cloudflare Worker phục vụ, API +
  phòng online về server Node trên k8s — trang không còn 503 lúc deploy.
- Bảng xếp hạng công khai chỉ hiện tên tắt (bỏ ảnh, id); trang công khai ảnh hai cỡ + srcset.
- Google Play: build Android mới tự lên cả kênh thử nghiệm khép kín (`play-track.yml` để đưa
  tay một build sang kênh khác). Tên nhà phát triển đổi 314 Labs → Cozy Pi.

**16.10.2026**
- Cập nhật nóng NHẸ: tải chênh lệch theo danh sách file + sha256 (`/ota/<id>.files.json`,
  `/ota/f/<sha256><đuôi>`) — chỉ tải file đổi, đo thật 15/3426 file = 1,1MB thay vì zip 33MB;
  tải dở thì lần sau tải tiếp; lỗi gì cũng quay về zip.
- Trang Debug riêng: chạm 7 lần vào chữ "Cài đặt" trong menu để bật, nút "🐞 Debug" cạnh đó
  mở trang. Trong trang: phiên bản + giờ build + mã gói cập nhật nóng, trạng thái cập nhật
  (kiểm / tải x% / chờ mở lại / lỗi gì) + nút Kiểm tra, Áp dụng ngay; Premium thử, đo khung
  hình, ping số, bộ emoji, xem thử hiệu ứng kết ván; Về mặc định.
- Online: mạng chỉ còn chấm xanh/vàng/đỏ cạnh tên mình (số ms bật trong Debug).
- Đổi màn tức thì (bỏ hiệu ứng trượt/mờ); thoát ván về đúng bước trước khi vào ván (logo vẫn
  về trang chủ); nút ↻ chơi lại trên HUD cho ván một mình / đấu máy, luôn hỏi xác nhận.
- Chia bài cả bàn hiện cùng lúc (bỏ lệch theo hàng). Đếm ngược vào ván: bỏ lớp phủ, số trắng
  viền mực đọc rõ trên mọi lưng lá, avatar người đi đầu thay 🎲.
- Chọn theme hiện "Đã chọn n/tổng". Mặt lưng gọn lại (7 hoạ tiết × 4 màu; skin chỉ đổi màu nền).
- Trang chủ iOS: tách lớp chuyển động khỏi đổi ảnh/đổi icon (quạt lá + icon bay) cho mượt.
- App build 266 (TestFlight + Play nội bộ/khép kín) mang sẵn emoji + cập nhật chênh lệch.
- `/ota/*` + `/health` của `flipmatch.cozypi.com` chuyển sang Cloudflare Worker (chỉ `/api/*`
  `/ws/*` còn đi k8s) — hết 503 khi deploy; zip dự phòng bỏ ảnh 512 (~14MB < 25MiB); app tự thử
  lại khi cập nhật lỗi. `pnpm smoke:ota` + luật "ĐỪNG LÀM HỎNG CẬP NHẬT NÓNG".
- Rà soát app 4+: ♋ → 🦀, bỏ 🏩 love hotel, 🍆 khỏi Trái cây, cờ 🇵🇷; test chặn emoji cấm, cờ
  ngoài LHQ / tranh chấp chính trị. Trang Debug riêng (7 chạm "Cài đặt" hoặc "Giao diện").
- Vào ván: nhạc nền nhỏ dần rồi tắt hẳn (tập trung); về menu thì bật lại.
- Công cụ đo mở trình duyệt qua `tools/lib-playwright.mjs` (chạy ẩn, không sót tiến trình).

**14.10.2026**
- Theme premium: 36 miễn phí + 12 premium, tab Miễn phí / Premium, xem trước bộ hình,
  nút Chọn tất cả / Bỏ chọn. Trang xem toàn bộ theme:
  https://claude.ai/artifact/WqcRAQvDbEhb2JSBLFhget
- Online: nói nhanh bằng 12 câu có sẵn (bong bóng dưới chip); bỏ vòng đếm ngược làm
  mới danh sách phòng; phòng tạo nhanh đếm đúng số theme miễn phí.
- Kết ván đấu máy như đấu người: bỏ cảnh máy trêu; dòng an ủi chỉ ở ván một mình.
- iOS: chuyển bước wizard không còn vỡ (phần đầu đổi cùng thân bước, panel một lớp
  ghép, bước đang rời đứng yên) — soi bằng video TestFlight.
- Android: nút Back lùi từng bước (`@capacitor/app`); ngôn ngữ đồng bộ Cài đặt máy
  (iOS `AppleLanguages`, Android 13+ `localeConfig`); 12 thư mục `lproj` cho App Store.
- Ẩn nút bật debug (chạm 7 lần vào dòng phiên bản ở cuối Luật chơi). Skin Kẹo: mặt máy
  trên đĩa trắng. Copyright App Store → Cozy Pi. CI tự đẩy Google Play (service
  account `play-ci@lat-the-nkien`).

**12.10.2026 (12 ngôn ngữ)**
- Tiếng Việt, English, Español, Português (Brasil), Français, Deutsch, 日本語, 한국어,
  简体中文, Русский, Bahasa Indonesia, ไทย — chọn trong menu Cài đặt; app iOS tự chọn
  theo ngôn ngữ máy. Số định dạng theo ngôn ngữ. `pnpm do:ngon-ngu` đo chữ tràn.
- Bước số người: bốn thanh ngang.

**12.10.2026 (đa ngôn ngữ, vá đợt 1)**
- Tên app bản English: **Flip Match** (logo, tiêu đề tab, tên app iOS theo ngôn ngữ máy).
- Sửa chữ tiếng Việt lọt vào bản English (tên danh hiệu, theme, máy, "Bạn", nhãn bàn
  thẻ, tên bậc). Thêm lớp kiểm trên màn hình thật so chữ hai ngôn ngữ. App iOS tự
  chọn ngôn ngữ theo máy.

**12.10.2026 (đa ngôn ngữ, đợt 1)**
- Tiếng Việt / English: đổi ở menu Cài đặt hoặc `?lang=en`. Đã dịch thanh trên, trang
  chủ và wizard, màn chơi, bảng kết quả, cảnh kết ván. Test chống sót bản dịch.

**12.10.2026**
- Hiệu ứng: 3 biến thể thắng (pháo giấy, pháo hoa đêm, vương miện) và 3 biến thể thua
  (đập vỡ màn có mây mưa, tan thành tro, game over kiểu TV cũ), bốc theo seed ván; mỗi
  biến thể có tiếng riêng. Chế độ debug có khu "Xem thử hiệu ứng".
- Sửa: hạt (pháo giấy, pháo hoa, tro) từng nằm dưới lớp nền tối nên bị mờ.
- Chơi nhanh: 1–4 người (lưới 2×2). Dải lối tắt: chip chia đều, icon nằm ngang với chữ.

**11.10.2026 (tối)**
- Trang chủ: 4 ô chế độ ("Chơi nhanh" gộp một mình + nhiều người, chọn 1–10 người ở
  bước sau) và dải lối tắt: 🔥 chuỗi ngày, tiếp tục chiến dịch, danh hiệu gợi ý.
- Menu thanh trên: khối tài khoản (tên + ảnh) và khối Cài đặt với công tắc Nền tối,
  Rung, ba nấc âm thanh Tắt/Nhỏ/To.
- Màn đăng nhập ghi lợi ích bằng số danh hiệu và điểm thật của máy.
- Bảng kết quả ván offline: "Đổi bàn" về thẳng bước chọn số thẻ.
- Theme Chữ & số: nét đậm (Baloo 2, 800).

**11.10.2026**
- Cảnh kết ván mới thay hẳn bộ cũ (thắng, kỷ lục, thua, thua máy, hoà), âm thanh viết lại.
- Huy hiệu danh hiệu theo bậc bay vào viên 🏅; màn Danh hiệu mang màu bậc.
- 103 danh hiệu, bộ đếm (thắng, thắng máy, thắng online, chuỗi ngày), gợi ý chinh phục.
- Online: cả phòng bấm Chơi lại là vào ván luôn; người đi đầu xoay vòng (cả offline).
- Nút mời người chơi ra khỏi phòng thành dấu X.
- Sửa: chữ CHIẾN THẮNG mất dấu ("CHIỄN"); bảng kết quả lòi nút trên iPhone SE; dòng
  Tổng điểm dính sát bảng xếp hạng.
- Luật chơi: "Bật chế độ debug"; ghi công Noto 3D (+ Twemoji cho mặt rồng) chỉ trong chế độ debug và `/credits.txt`.

**10.10.2026**
- Rung khi ghép thẻ theo số nhịp; công tắc trong menu.

**08–09.10.2026**
- Tài khoản Google (project GCP `lat-the-nkien`, Secret `thebai-google`), đồng bộ nhiều máy.
- Thanh trên gom thành logo · điểm · 🏅 · một nút menu (menu từng bị `<main>` vẽ đè —
  header nay có `z-index`).

