import { DurableObject } from 'cloudflare:workers';
import {
  LEVEL_KEYS, DEFAULT_ROOM_CONFIG, isDraw, MemoryGame, NHAC_CACH_MS, QUICK_EMOJIS, QUICK_SAYS, ROOM_LIMITS, configFromOptions, sanitizeOptions,
  anhHopLe, backVeCu, packView, predealSymbols, publicEvents, publicPlayer, publicView, doiThemeIds, seedFrom, themeMoi, xoayNguoiDau
} from '@mm/engine';
import type {
  ClientMsg, GameEvent, NguoiXem, PredealMsg, PublicRoom, QuickEmoji, QuickSay, RoomConfig, RoomInfo, ServerMsg
} from '@mm/engine';
import { CHON_THE_BAT, LOBBY_HOLD_MS, PREDEAL } from './flags.js';
import { THEME_PREMIUM, THEME_SYMBOLS } from './themes.js';
import { BOARD_SIZES, nguoiThangLoat, CHON_THE_MS, TURN_PAUSE_CAP_MS, huyHieuHoSo, ketQuaChon, maNuoc, lichChot, luaChonSoThe, matHoSo, mauHoSo, mauMay, pairsForLevel } from '@mm/engine';
import type { KetChon, TimTheDoKho } from '@mm/engine';
import { PhongTimThe, TIM_THE_DO_KHO, TIM_THE_ONLINE_SO_THE, TIM_THE_SO_THE, chotSoThe, dongNhatKy, tenAnToan } from '@mm/engine';
/** Số thẻ Tìm Thẻ của phòng — chưa chọn, hoặc là mức đã bỏ (8, 9, 12, 16 lưu từ trước), thì về mặc định. */
const timSoTheHopLe = (n: number | undefined): number => ((TIM_THE_SO_THE as readonly number[]).includes(n ?? -1) ? n! : TIM_THE_ONLINE_SO_THE);

/** Các số thẻ có thật, tăng dần (4 … 88) — thang để lượt CHỌN SỐ THẺ lấy bậc trên / bậc dưới. */
const BAC_THE: readonly number[] = [...new Set(BOARD_SIZES.map((b) => b.pairs * 2))].sort((x, y) => x - y);
import {
  BOT_CHAT_VUA_AN_MS, BOT_LEVELS, BOT_SPECS, DOI_IDS, DemSpam, TheoDoiBotChat, botPick, botRng, botThinkMs, chonLoiLo, createBotMemory, gopLoiKetVan,
  loiDapMay, nhoDauVan, nhoKetVan, observe, taoNhoNguoiChoi, tinhCuaCauNguoi, tinhCuaEmojiNguoi, tinhDauVan, vanMoiBotChat
} from '@mm/engine';
import type { BotChatNho, BotChatViec, BotLevel, BotMemory, DoiId, LoiBotChon, PlayerInit } from '@mm/engine';
import { soPhongTuBinding, type SoPhong } from './sophong.js';

export interface Env {
  ROOM: DurableObjectNamespace<RoomDO>;
  /**
   * Sổ phòng công khai (ON-10). Cài sẵn bởi tầng dưới: Cloudflare bọc binding
   * Durable Object, Node đưa thẳng một Map. KHÔNG BẮT BUỘC — thiếu nó thì phòng
   * vẫn chạy y nguyên, chỉ là không ai thấy nó trong danh sách; đó là cách một
   * tính năng phụ nên hỏng, chứ không phải làm chết cả phòng.
   */
  SO_PHONG?: SoPhong;
  /** Thống kê thi đấu (bản Node, tk-thidau.ts): room báo ván bắt đầu / kết thúc / phiếu chơi lại của PHÒNG THI ĐẤU. */
  TD_GHI?: (kind: string, data: Record<string, unknown>) => void;
  /** Binding Durable Object của sổ phòng (chỉ có trên Cloudflare). RoomDO không
   *  đụng thẳng vào nó — `this.so` bọc lại thành `SoPhong`. */
  SO_PHONG_DO?: { getByName(name: string): { fetch(request: Request): Promise<Response> } };
}

/** Dạng của mã người chơi mờ (thachdau.ts `tk`) — chỉ kiểm hình dạng, giải mã ở `/api/thach/nguoi`. */
const maNguoiHopLe = (x: string | null): string | undefined => (x && /^[A-Za-z0-9_-]{38,90}$/.test(x) ? x : undefined);

interface RoomPlayer {
  id: string;
  name: string;
  avatar?: string;
  /** Ảnh Google (đã qua `anhHopLe`), hiện thay mặt thú — 11.11.2026. */
  anh?: string;
  /** Màu hồ sơ (`?mau=`, 25.11.2026) — như `anh`: không lưu DB, client gửi lại mỗi lần nối. */
  mau?: string;
  /** Huy hiệu Premium (`?hh=`, 26.11.2026) — như `mau`: không lưu DB, client gửi lại mỗi lần nối. */
  hh?: string;
  /** Mã người chơi mờ (`?ntk=`, 16.12.2026) — máy khác bấm avatar mở thẻ người chơi. Client khai, chỉ để XEM (ON-09). */
  tk?: string;
  /** Có Premium (`?pm=1`, 26.11.2026) — để máy khác phát hiệu ứng ghép cặp Premium. Như `hh`: không lưu DB, không kiểm. */
  pm?: boolean;
  /** Nước (`maNuoc`, 09.12.2026): server Node gắn `?_qg=` từ header `cf-ipcountry` (xoá giá trị client gửi); `?anco=1` = người chơi ẩn cờ. */
  qg?: string;
  /**
   * Định danh BỀN của trình duyệt (client sinh, lưu localStorage).
   *
   * Khác `id`: `id` chỉ sống trong một phòng, cấp mới mỗi lần vào. Cái này
   * theo người qua mọi phòng, nên sổ ván đấu mới cộng được theo NGƯỜI. Client
   * gửi lên nên KHÔNG đáng tin (ON-09): chỉ dùng để thống kê, tuyệt đối không
   * dùng để cấp quyền — ai cũng sửa tay được.
   */
  clientId?: string;
  /** Bí mật để vào lại sau khi rớt mạng (ON-07). */
  token: string;
  /** Hạn chót vào lại; null = đang kết nối. */
  disconnectedAt: number | null;
  /** Lần cuối server NHẬN được tin từ người này. Dùng để phát hiện mất mạng im
   *  lặng (cắt TCP không sinh close). */
  lastSeen?: number;
  /**
   * `seq` của nước lật gần nhất đã XỬ của người này — chốt chống trùng.
   *
   * Nhờ nó client dám gửi lại một nước đi khi không thấy hồi âm: gửi lại là
   * chuyện bình thường của một game đi lần lượt, cái không bình thường là mất
   * hẳn nước đi vì không dám gửi lại. Nằm trong bản ghi phòng nên sống qua cả
   * lúc DO ngủ đông. Ván mới thì đặt lại.
   */
  lastFlipSeq?: number;
  /** Đã bấm sẵn sàng ở lobby. */
  ready: boolean;
  /**
   * MÁY CHƠI CÙNG (1.6.0): có = đây là máy ở mức này, chạy NGAY TRONG phòng (không socket).
   * Mã `bot`/`bot2`/`bot3`. Máy luôn "kết nối" và "sẵn sàng", nhưng KHÔNG tính là người: phòng
   * chỉ còn máy là phòng vắng (`nguoiThat`), hết người thật thì máy đi theo (`donMayNeuHetNguoi`).
   */
  may?: BotLevel;
  /**
   * SỐ VÁN ĐÃ THẮNG TRONG LOẠT của phòng này (23.11.2026). Trước chỉ đếm ở CLIENT (useOnlineRoom `seriesWins`) nên ai vào
   * sau — khán giả, người nối lại, người vào giữa loạt — đều thấy 0–0–0 (chủ dự án: "vào phòng bất kỳ đang chơi đều 0-0-0").
   * Nay server đếm theo NGƯỜI (id không đổi trong một phòng, kể cả khi đổi tên) và gửi kèm `RoomInfo`; hoà thì không ai được.
   */
  thang?: number;
  /**
   * SỐ ĐỘI (15.11.2026): ai cũng có một số 1–4, mặc định mỗi người một số khác nhau (= ván thường).
   * Hai người CÙNG SỐ là cùng đội — không còn công tắc "chế độ Đồng đội".
   */
  doi?: DoiId;
}


interface RoomState {
  code: string;
  hostId: string;
  config: RoomConfig;
  players: RoomPlayer[];
  status: 'lobby' | 'countdown' | 'playing' | 'ended';
  /**
   * Có hiện trong danh sách phòng công khai không (ON-10).
   *
   * MẶC ĐỊNH BẬT: danh sách chỉ có nghĩa khi nó có phòng, mà mặc định tắt thì
   * gần như không ai bật lên và tính năng coi như không tồn tại. Ai muốn chơi
   * riêng với bạn bè thì tắt công tắc — phòng biến khỏi danh sách và chỉ ai có
   * mã 6 số mới vào được.
   *
   * KHÔNG có mật khẩu riêng: mã phòng vốn đã là bí mật (6 số, chỉ chủ phòng
   * biết và tự gửi đi), thêm một lớp nữa là bắt người chơi truyền tay hai thứ.
   */
  congKhai: boolean;
  /** Số ván đã XONG trong loạt của phòng (chỉ trong RAM — khởi động lại server thì đếm lại từ 0; số ván thắng thì giữ). */
  soVan?: number;
  /** Thời điểm hết đếm ngược 5 giây, khi status = 'countdown'. */
  countdownEnd?: number;
  /** Lúc phòng ở lobby mà KHÔNG còn ai. Xem EMPTY_LOBBY_MS. */
  emptyAt?: number;
  /**
   * Người ĐI ĐẦU ván trước — để ván sau XOAY VÒNG sang người kế tiếp (chủ dự
   * án yêu cầu 11.10.2026; trước đây mỗi ván bốc ngẫu nhiên nên có người đi
   * đầu ba ván liền). Không có (ván đầu, hay phòng vừa khôi phục từ MySQL — kho
   * không giữ cột này) thì bốc ngẫu nhiên một lần.
   */
  nguoiDauTruoc?: string;
  /**
   * PHÒNG THI ĐẤU (22.11.2026): sảnh ghép `n` người rồi lập phòng này qua `openThiDau`. Không chủ phòng, phòng kín;
   * đủ `n` người vào là tự đếm ngược, hết `han` mà mới có ≥ 2 thì chơi với ai đã có mặt, còn 1 thì giải tán.
   * `daChay` = đã từng vào ván (sau đó phòng chỉ sống tiếp bằng phiếu "Chơi lại").
   */
  thiDau?: { n: number; han: number; daChay?: boolean; henLai?: number };
}

/** Socket nào thuộc người chơi nào — sống sót qua hibernation nhờ attachment. */
/**
 * `goi`: client này có hiểu view DẠNG GỌN không (`?pv=1` lúc mở socket).
 * `bv`: client này hiểu dạng mặt sau nào (`?bv=2` = id `hoạ tiết.bảng màu`).
 *   Chưa khai thì server hạ về sáu tên cũ — xem `backVeCu` ở engine. ĐỔI DẠNG
 *   TRÊN DÂY THÌ CLIENT KHAI, SERVER KHÔNG TỰ QUYẾT.
 *
 * KHÔNG ĐƯỢC mặc định là có. Web này là PWA: service worker giữ bản JS cũ
 * trong cache, nên ngay sau mỗi lần deploy luôn có người đang chạy client cũ
 * hơn server — họ nhận `{n, o}`, đọc `view.cards` ra `undefined`, và thấy BÀN
 * TRẮNG KHÔNG CÓ THẺ NÀO. Đã xảy ra thật trên iPhone, ngay lần deploy đầu sau
 * khi đổi cách gói.
 *
 * Nói cách khác: dạng trên dây chỉ được đổi khi CLIENT tự khai là hiểu, không
 * bao giờ do server tự quyết. Đây là luật chung cho mọi thay đổi giao thức sau
 * này, không riêng gì việc gói view.
 */
interface Attachment { playerId: string; goi?: boolean; bv?: number; /** NGƯỜI XEM: tên + mặt (chip người xem) */ xem?: NguoiXem; /** client hiểu đội tới mức nào: `?dd=2` = đội theo số (bản 1.8+); 1 = bản 1.7 (A/B) */ dd?: number | boolean; /** client vẽ được Tìm Thẻ online (`?tim=1`, 27.11.2026) */ tt?: boolean }

// Đủ 10 con — phòng nay chứa tới 10 người, lặp lại là hai người cùng mặt.
const AVATARS = ['🦊', '🐼', '🐯', '🐸', '🐵', '🐨', '🦁', '🐷', '🐧', '🐙'];
/** Thi đấu: từ lúc có 2 phiếu "Chơi lại", chờ người còn lại bấy lâu rồi vào ván với những người đã bấm. */
const THI_DAU_CHO_LAI_MS = 12_000;

/**
 * Một phòng chơi = một Durable Object (ON-01…ON-09).
 *
 * Server-authoritative: engine chạy TẠI ĐÂY, client chỉ gửi {t:'flip', index}.
 * WebSocket Hibernation giữ phòng rẻ khi không ai thao tác; trạng thái phòng
 * và snapshot engine nằm trong storage nên DO bị evict vẫn khôi phục được.
 */
/**
 * Không nhận được tin nào từ một người trong bấy nhiêu ms thì coi là mất kết nối.
 *
 * Client gửi `alive` mỗi 4 giây, nên 20 giây là tha được BỐN nhịp trượt. Mức cũ
 * 9 giây (hai nhịp) cắt oan quá nhiều: chuyển sang app khác một nhịp là trình
 * duyệt bóp `setInterval` của tab nền xuống còn 1 lần/phút, 4G nấc nhẹ một nhịp
 * rưỡi cũng đủ vượt ngưỡng — người chơi bị báo "rớt mạng" trong khi mạng không
 * có vấn đề gì.
 *
 * TRẦN LÀ ROOM_LIMITS.reconnectMs, không tuỳ ý: lúc phát hiện, `disconnectedAt`
 * được LÙI về `lastSeen` chứ không phải `now`, nên hạn xử thua tính từ lần cuối
 * thấy họ. Đặt bằng hoặc quá hạn đó là vừa phát hiện đã xử thua luôn, mất sạch
 * cửa vào lại. (Hạn nay là 5 phút nên 20 giây rất thoải mái.)
 *
 * Không còn cần ngắn hơn đồng hồ lượt (15 giây): hết lượt thì engine tự
 * `turn-timeout` chuyển lượt, bàn KHÔNG treo — muộn ở đây chỉ là cái nhãn "mất
 * kết nối" hiện chậm, không phải ván đứng im.
 *
 * Nới ngưỡng còn RẺ hơn: alarm hẹn tại `lastSeen + SILENT_MS`, nên mỗi người
 * chơi từ ~380 lần đánh thức DO mỗi giờ xuống còn ~170.
 */
const SILENT_MS = 20_000;

/**
 * Ngoài ván (lobby / đã kết thúc), im bấy nhiêu ms thì bị gỡ khỏi phòng.
 *
 * Vì sao KHÔNG dùng luôn SILENT_MS 20 giây: ở lobby người ta ngồi chờ nhau,
 * chuyện thường là mở app khác đi mời bạn — trình duyệt bóp `setInterval` của
 * tab nền xuống còn 1 lần/phút, nên 20 giây là đá họ ra khỏi phòng của chính
 * mình. Ngoài ván không có gì gấp: 2 phút chỉ để dọn phòng CHẾT.
 *
 * Vì sao cần: cắt mạng kiểu không sinh sự kiện `close` (rút Wi-Fi, iOS treo kết
 * nối) thì `webSocketClose` không bao giờ chạy. Trước đây watchdog chỉ soi khi
 * status = 'playing' và `scheduleNext()` không hẹn alarm nào ở lobby, nên phòng
 * đó SỐNG VĨNH VIỄN: giữ mã phòng, đếm là một người "đang chờ".
 */
// 5 phút, khớp với ROOM_LIMITS.reconnectMs: hai con số này là CÙNG một câu hỏi
// ("im bao lâu thì coi như đã đi"), lệch nhau là ngoài ván bị đá sớm hơn trong
// ván — đúng cảnh ngồi chờ ở lobby, khoá màn hình 2 phút, quay lại mất phòng.
const IDLE_SILENT_MS = 300_000;
/** Phòng chờ / đã kết thúc không có mốc nào: tự thức kiểm tra sau chừng này (xem `scheduleNext`). */
const KIEM_TRA_MS = 300_000;

/**
 * Im lặng bấy nhiêu là ĐỦ ĐỂ DỪNG ĐỒNG HỒ LƯỢT — khác hẳn SILENT_MS.
 *
 * Hai câu hỏi khác nhau, trước đây trót dùng chung một ngưỡng:
 *   - SILENT_MS (20s): "người này còn ở đây không?" → chip xám, xử thua.
 *   - LAG_MS (7s):     "đường truyền của người này có kịp đưa nước đi lên
 *                       không?" → dừng đồng hồ lượt.
 *
 * Dùng SILENT_MS cho câu hỏi thứ hai là SAI Ở BẢN CHẤT: một lượt chỉ có 15
 * giây (`turnLimit`), mà mốc phát hiện lại là 20 giây — tức nghẽn mạng đủ để
 * NUỐT TRỌN một lượt vẫn không bao giờ chạm ngưỡng, đồng hồ chạy suốt và
 * người chơi mất lượt y như chưa từng sửa gì. Đây đúng là chuyện người chơi
 * báo lại sau lần sửa trước.
 *
 * 7 giây neo theo nhịp `alive` 3 giây: hụt hai nhịp liền mới dừng, nên nhấp
 * nháy một nhịp không làm đồng hồ giật. Dừng nhầm cũng vô hại — nước đi kế
 * tiếp cho đồng hồ chạy lại ngay.
 */
const LAG_MS = 7_000;

/**
 * Phòng đã lập (POST /api/rooms) mà không ai vào trong bấy nhiêu ms thì xoá.
 *
 * `open()` ghi cờ `created` để mã sai không lặng lẽ thành phòng mới. Cờ đó
 * không tự mất, nên bấm "Tạo phòng" rồi đóng tab để lại một mẩu rác vĩnh viễn.
 */
const UNUSED_ROOM_MS = 600_000;

/**
 * Lobby không còn ai thì phòng còn sống thêm bấy nhiêu ms trước khi bị xoá.
 *
 * Vì sao KHÔNG xoá ngay: luồng chia link là "tạo phòng → thoát ra → gửi link
 * cho bạn → quay lại". Xoá ngay lúc người cuối rời lobby thì cái link vừa gửi
 * đã chết trước khi bạn kịp bấm, và người nhận thấy "Phòng không tồn tại" —
 * chính người tạo phòng cũng không vào lại được phòng của mình.
 *
 * 15 phút (chủ dự án nới từ 10 ngày 15.10.2026), không phải 5: gần như ai cũng
 * chơi trên ĐIỆN THOẠI, mà ở đó "gửi
 * link" là rời app sang Zalo/Messenger, gõ vài câu, chờ bạn tải trang. iOS còn
 * treo hẳn kết nối của tab nền nên người tạo phòng thường bị tính là đã đi.
 * Giữ một phòng rỗng chỉ tốn một mẩu storage và MỘT alarm, nên thà rộng tay.
 */
const EMPTY_LOBBY_MS = 900_000;

/**
 * Ở LOBBY, rớt kết nối thì còn giữ CHỖ VÀ QUYỀN CHỦ PHÒNG bấy nhiêu ms.
 *
 * Trước đây `webSocketClose` ở lobby gỡ người ta khỏi phòng NGAY và chuyển
 * quyền chủ phòng ngay lập tức. Hậu quả thật: chủ phòng chuyển tab, khoá màn
 * hình, hay sóng chập một nhịp là mất quyền — quay lại thành khách trong phòng
 * của chính mình, không bấm Bắt đầu được nữa. Nó còn kéo theo avatar trùng:
 * avatar cấp theo `players.length`, người bị gỡ làm số đó tụt xuống nên người
 * vào sau nhận đúng avatar của người đang còn trong phòng.
 *
 * 30 giây là đủ cho một lần mất sóng / chuyển app rồi quay lại, mà vẫn ngắn để
 * người bỏ đi thật không chiếm chỗ lâu. Khác IDLE_SILENT_MS (5 phút): mốc kia
 * dành cho mất mạng IM LẶNG — không có bằng chứng gì nên phải rộng tay; ở đây
 * socket đã đóng hẳn, ta biết chắc họ đã rớt.
 */
// Con số thật nằm ở flags.ts để bộ smoke hạ xuống được (đừng hạ khi chạy thật).

export class RoomDO extends DurableObject<Env> {
  private room: RoomState | null = null;
  private game: MemoryGame | null = null;
  /**
   * VÁN TÌM THẺ (27.11.2026, `config.kieu === 'tim'`): ô riêng, KHÔNG chung `game` — mọi chỗ của ghép cặp (lật, lượt, máy,
   * snapshot) đọc `game` và không biết gì về Tìm Thẻ. Chỉ trong RAM (ván ~2 phút): server khởi động lại giữa ván thì
   * phòng về phòng chờ (`load`), không treo.
   */
  private tim: PhongTimThe | null = null;
  /** Mốc thời gian các emoji gần nhất của từng người, để chặn spam.
   *  Chỉ trong RAM: mất khi DO ngủ cũng không sao — spam là hành vi liên tục,
   *  còn người ngủ dậy gửi lại một cái thì đáng được cho qua. */
  private emojiLog = new Map<string, number[]>();
  /** Mốc các lần đổi tên gần đây, để chặn spam — xem `choDoiTen`. */
  private doiTenLog = new Map<string, number[]>();
  /**
   * Trả lời ping ngay ở tầng runtime, KHÔNG đánh thức Durable Object.
   *
   * Vì sao quan trọng về tiền: DO tính phí theo thời gian nó thức. Nếu mỗi ping
   * đều gọi vào code thì hai người chơi ping 4 giây một lần là DO thức suốt ván
   * — tài liệu Cloudflare nói rõ tin auto-response "will not incur additional
   * wall-clock time, and so they will not be charged". Tin vào vẫn tính vào số
   * request nhưng theo tỷ lệ 20:1, tức 100 tin = 5 request.
   */
  private armPingAutoResponse(): void {
    this.ctx.setWebSocketAutoResponse(
      new WebSocketRequestResponsePair(JSON.stringify({ t: 'ping' }), JSON.stringify({ t: 'pong' }))
    );
  }

  /** Ai đã bấm "chơi lại" sau ván này. Chỉ trong RAM: DO ngủ giữa lúc chờ thì
   *  coi như mọi người bấm lại — thà hỏi lại còn hơn mở ván mà một bên chưa muốn. */
  private againVotes = new Set<string>();
  /**
   * LƯỢT CHỌN SỐ THẺ đang mở (23.11.2026, engine `luaChonSoThe`). Chỉ trong RAM như `againVotes`: mất (khởi động lại giữa
   * 3 giây) thì phòng đứng nguyên ở phòng chờ / bảng kết quả, bấm Bắt đầu / Chơi lại lần nữa là xong.
   */
  /** `ket` = đã chốt, đang diễn hiệu ứng tới `het` (xem `chotChon`). */
  private chon: { id: number; het: number; ds: number[]; phieu: Map<string, number>; ket?: KetChon; tim?: boolean; kho?: { phieu: Map<string, TimTheDoKho>; ket?: TimTheDoKho } } | null = null;
  /** Số dòng nhật ký máy (`suCo`) đã ghi cho từng người — tối đa 20 mỗi phòng, client lỗi vòng lặp không xả log. */
  private suCoDem = new Map<string, number>();
  /** Lần chủ phòng nhắc gần nhất — chặn nhắc dồn (NHAC_CACH_MS). */
  private nhacLuc = 0;
  /*
   * MÁY: ký ức từng máy + mốc hẹn nước đi kế. Chỉ trong bộ nhớ — DO ngủ đông / server khởi động
   * lại thì máy quên bàn (chơi kém đi một chút ở phần còn lại của ván), KHÔNG làm ván treo: mốc
   * hẹn tự dựng lại ở `henMay`.
   */
  private botMems = new Map<string, BotMemory>();
  private botRandom = botRng(crypto.getRandomValues(new Uint32Array(1))[0]!);
  private botHen = 0;
  private botHenCho = '';
  /*
   * MÁY THẢ EMOJI (01.12.2026, đề xuất "Bot biết chat" chủ dự án duyệt; logic ở engine bot-chat.ts): máy gửi ĐÚNG tin
   * `emoji` như người (from = mã máy) → client cũ lẫn mới vẽ bong bóng ở chip máy, không cần đổi gì. Chỉ trong bộ nhớ:
   * DO ngủ đông thì mất lời đang chờ — không sao. Ván đồng đội không chat (máy cùng đội người, "đối thủ" không rõ ràng).
   */
  /** null = ván không dựng trong tiến trình này (khôi phục sau khởi động lại / ngủ đông): coi mọi lá đã lộ, khỏi báo "ăn may" oan. */
  private botChatDoi: TheoDoiBotChat | null = null;
  private botChatNho: Record<string, BotChatNho> = {};
  /**
   * ĐỀ XUẤT 122 KỊCH BẢN (01.12.2026, chủ dự án duyệt — artifact GBEh7WXwWH9Wn8CwXWqaUK): máy nói cả câu nói nhanh
   * (tin `say`, tối đa 2 câu/ván/máy), combo 2 phát, nhiều máy đáp nhau không đồng thanh, spam chỉ đáp một lần. "Nhớ người
   * chơi" trên server chỉ TRONG PHẠM VI PHÒNG (tái đấu, thắng cùng máy 3 ván liền) — không biết múi giờ / lịch sử người chơi.
   */
  private botChatNguoi = taoNhoNguoiChoi();
  private botChatSpam = new Map<string, DemSpam>();
  private lucMayAn = 0;
  private henSauVan: ReturnType<typeof setTimeout> | null = null;

  /** Máy trong phòng: mã → cấp. */
  private mayTrongPhong(): Record<string, BotLevel> {
    const may: Record<string, BotLevel> = {};
    for (const p of this.room?.players ?? []) if (p.may) may[p.id] = p.may;
    return may;
  }

  private mayChat(viec: BotChatViec): void { this.mayChatLo([viec]); }

  /** Một lô tình huống cùng khoảnh khắc (xếp ưu tiên) → vài máy có thể nói, lệch nhau (engine `chonLoiLo`). */
  private mayChatLo(ds: readonly BotChatViec[]): void {
    if (!this.room || this.game?.vanDoi || !ds.length) return;
    const may = this.mayTrongPhong();
    if (!Object.keys(may).length) return;
    for (const loi of chonLoiLo(ds, may, this.botChatNho, Math.random, Date.now())) this.henLoiMay(loi);
  }

  private henLoiMay(loi: LoiBotChon): void {
    const conMay = (): boolean => !!this.room?.players.some((p) => p.id === loi.bot && p.may);   // máy đã bị bỏ khỏi phòng
    const phat = (p: { emoji?: QuickEmoji; say?: QuickSay }, tinh?: string, combo?: boolean): void => {
      const them = { ...(tinh ? { tinh } : {}), ...(combo ? { combo: true } : {}) };
      if (p.say) this.broadcast({ t: 'say', from: loi.bot, id: p.say, ...them });
      else if (p.emoji) this.broadcast({ t: 'emoji', from: loi.bot, emoji: p.emoji, ...them });
    };
    setTimeout(() => {
      if (!conMay()) return;
      phat(loi, loi.viec.tinh, !!loi.tiep);
      const tiep = loi.tiep;
      if (tiep) setTimeout(() => { if (conMay()) phat(tiep); }, tiep.sauMs);
      const dap = loiDapMay(loi, this.mayTrongPhong());
      if (dap) this.mayChat(dap);
    }, loi.treMs);
  }

  /** Đọc lô sự kiện ván ghép cặp → tình huống máy có thể nói (TRƯỚC khi lượt đổi: flip/miss không mang playerId). */
  private ngheMay(events: GameEvent[]): void {
    const g = this.game;
    if (!g || !this.room?.players.some((p) => p.may) || g.vanDoi) return;
    if (!this.botChatDoi) { this.botChatDoi = new TheoDoiBotChat(); this.botChatDoi.loHet(g.cards.length); }
    if (events.some((e) => e.type === 'power' && e.power === 'eye')) this.botChatDoi.loHet(g.cards.length);
    const capMay = this.mayTrongPhong();
    if (events.some((e) => e.type === 'match' && capMay[e.playerId])) this.lucMayAn = Date.now();
    let viec = this.botChatDoi.xuLy(events, {
      nguoiDi: g.current.id,
      laMay: (id) => !!capMay[id],
      laDoi: (i) => {
        const c = g.cards[i];
        if (!c || c.blank) return null;
        return g.cards.find((x) => x.index !== i && !x.blank && x.pairId === c.pairId)?.index ?? null;
      },
      nguoi: g.players.map((p) => ({ id: p.id, pairs: p.pairs })),
      conCap: g.totalPairs - g.matched.size,
      luc: Date.now(),
      cot: g.config.cols,
      tongCap: g.totalPairs,
      nguoiKe: g.players[(g.turnIndex + 1) % g.players.length]?.id,
      capMay,
      cheDo: g.config.mode
    });
    const het = events.find((e) => e.type === 'end');
    if (het?.type === 'end') {
      viec = gopLoiKetVan(nhoKetVan(this.botChatNguoi, capMay, het.summary.ranking, Date.now()), viec);
      // Người còn ngồi ở màn kết quả ~10 giây (qua 8 giây chống phiền của lời cuối ván) mà chưa ai bấm chơi lại → máy rủ ván nữa
      if (this.henSauVan) clearTimeout(this.henSauVan);
      this.henSauVan = setTimeout(() => {
        this.henSauVan = null;
        if (this.room?.status === 'ended' && this.room.players.some((p) => !p.may && this.connected(p.id))) this.mayChat({ tinh: 'sauVanConNgoi' });
      }, 10_000);
    }
    this.mayChatLo(viec);
  }

  /** Người ĐANG ĐI (người thật) kém máy giỏi nhất — trêu lúc đang thua là kịch bản riêng. */
  private dangThua(id: string): boolean {
    const g = this.game;
    if (!g || this.room?.status !== 'playing') return false;
    const ai = g.players.find((p) => p.id === id);
    const may = g.players.filter((p) => this.room!.players.some((x) => x.id === p.id && x.may));
    return !!ai && !!may.length && ai.pairs < Math.max(...may.map((p) => p.pairs));
  }

  /** Người gửi emoji / câu nói: tràng spam (≥ 3 trong 5 giây) chỉ đáp một lần. */
  private nguoiGuiChat(id: string, tinh: BotChatViec['tinh'] | null): void {
    let d = this.botChatSpam.get(id);
    if (!d) this.botChatSpam.set(id, (d = new DemSpam()));
    const kieu = d.gui(Date.now());
    if (kieu === 'bo') return;
    if (kieu === 'spam') this.mayChat({ tinh: 'nguoiSpam' });
    else if (tinh) this.mayChat({ tinh });
  }

  /* ---------- nạp / lưu ---------- */

  private async load(): Promise<void> {
    if (this.room) return;
    this.room = (await this.ctx.storage.get<RoomState>('room')) ?? null;
    this.chuanDoi();
    const snap = await this.ctx.storage.get<string>('game');
    if (snap) {
      try { this.game = MemoryGame.restore(snap); } catch (e) { console.warn('[phòng] không khôi phục được ván:', (e as Error).message); this.game = null; }
    }
    /*
     * DẬY MÀ VÁN ĐÃ MẤT → VỀ PHÒNG CHỜ, không treo (27.11.2026). Ván Tìm Thẻ không lưu; ván ghép cặp có thể thiếu bản lưu (server
     * khởi động lại giữa chừng). Trước đây phòng 408807 (phòng máy) nằm "đang chơi" 3 giờ không có ván: người xem vào thấy màn
     * trống (đồng hồ 0:00, không bàn, không người), máy chờ mãi.
     */
    const dangChoi = this.room?.status === 'playing' || this.room?.status === 'countdown';
    if (this.room && dangChoi && (this.room.config.kieu === 'tim' || !this.game)) {
      console.warn(`[phòng] ${this.room.code} dậy ở '${this.room.status}' mà không còn ván → về phòng chờ`);
      this.room.status = 'lobby';
      delete this.room.countdownEnd;
      this.game = null;
      for (const p of this.room.players) p.ready = !!p.may;
    }
  }

  /**
   * DEPLOY KHÔNG MẤT LƯỢT (18.10.2026) — CHỈ server Node gọi (index.ts lúc SIGTERM / lúc dựng lại).
   * Thay pod là server tắt vài giây; đồng hồ ván vẫn chạy thì người đang tới lượt mất lượt vì
   * deploy. Lúc tắt: DỪNG cả ván (engine `tamDungVan` — mốc nằm trong snapshot nên sống qua MySQL)
   * rồi lưu. Lúc dựng lại: chạy tiếp, dời MỌI mốc của engine + hạn giữ chỗ người rớt mạng đúng
   * bằng khoảng server tắt. Ván online không dùng tạm dừng vào việc gì khác (⏸ chỉ ở ván offline).
   * Bản Cloudflare KHÔNG gọi hai hàm này.
   */
  async dungDeKhoiDongLai(now = Date.now()): Promise<void> {
    await this.load();
    if (!this.room || !this.game || this.room.status !== 'playing' || this.game.finished) return;
    this.game.tamDungVan(now);
    await this.save();
  }

  /**
   * NHIỀU POD (28.11.2026): nhận phòng của pod CHẾT ĐỘT NGỘT — ván chưa kịp dừng. Dừng lùi về `luc` (lần ghi cuối của pod
   * cũ) rồi chạy tiếp như sau deploy: mọi mốc dời đúng bằng khoảng server chết. Ván đã dừng sẵn (pod cũ tắt êm) thì giữ mốc
   * dừng cũ — dừng lại lần nữa là mất đoạn đã tắt.
   */
  async chayTiepSauSuCo(luc: number, now = Date.now()): Promise<void> {
    await this.load();
    if (this.room && this.game && this.room.status === 'playing' && !this.game.finished && !this.game.dangTamDung) {
      this.game.tamDungVan(Math.min(luc, now));
    }
    await this.chayTiepSauKhoiDong(now);
  }

  async chayTiepSauKhoiDong(now = Date.now()): Promise<void> {
    await this.load();
    if (!this.room || !this.game?.dangTamDung) return;
    const d = Math.max(0, now - this.game.vanDungTu);
    this.game.chayTiepVan(now);
    for (const p of this.room.players) if (p.disconnectedAt !== null) p.disconnectedAt += d;
    await this.save();
    await this.scheduleNext();
  }

  private async save(): Promise<void> {
    if (this.room) await this.ctx.storage.put('room', this.room);
    if (this.game) await this.ctx.storage.put('game', this.game.snapshot());
    await this.dongBoSo();
  }

  /* ---------- sổ phòng công khai (ON-10) ---------- */

  /**
   * Phòng hiện "đang chơi" trên danh sách. Gồm cả lúc Ở BẢNG KẾT QUẢ (16.12.2026, chủ dự án: "cho phòng vẫn hiện đang chơi lúc ở
   * bảng kết quả") — trước đó phòng biến khỏi danh sách giữa hai ván. Chỉ khi còn từ 2 người chơi, có người thật đang ngồi đó và
   * còn bàn để xem (server khởi động lại thì ván Tìm Thẻ mất): một người ngồi lại / phòng bị bỏ thì vẫn ẩn như cũ.
   */
  private hienDangChoi(): boolean {
    const r = this.room;
    if (!r) return false;
    if (r.status === 'countdown' || r.status === 'playing') return true;
    return r.status === 'ended' && r.players.length >= ROOM_LIMITS.minPlayers
      && !!(this.game || this.tim) && this.conNguoiSong(Date.now());
  }

  /**
   * CHỮ KÝ của phòng trên danh sách: đúng những thứ một dòng danh sách hiện ra.
   * Chưa đổi thì không việc gì phải khai lại.
   */
  private chuKySo(): string {
    const r = this.room;
    if (!r || !r.congKhai) return '';
    /* ĐANG CHƠI vẫn ở trong sổ (19.11.2026, chủ dự án: "phòng đã bắt đầu thì vẫn hiện, cho người khác vào
       xem") — đánh dấu `dangChoi`. Phòng chờ ĐẦY thì vẫn rời sổ (vào chỉ làm khán giả ở phòng chờ). */
    const dangChoi = this.hienDangChoi();
    if (!dangChoi && (r.status !== 'lobby' || r.players.length >= ROOM_LIMITS.maxPlayers)) return '';
    const chu = r.players.find((p) => p.id === r.hostId) ?? r.players[0];
    if (!chu) return '';
    /* PHÒNG MA KHÔNG LÊN SỔ (28.11.2026): phòng chờ vắng mà MỌI người đã đi quá EMPTY_LOBBY_MS (thấy lần cuối / lúc rớt) —
       vd phòng nằm im nhiều ngày vừa được alarm đánh thức để dọn — đã hiện lên danh sách suốt 15 phút chờ dọn (18 phòng ma
       trên màn Chơi online). Phòng vừa vắng (chủ đi gửi link) thì người còn mới → vẫn hiện như cũ. */
    /* PHÒNG CHỜ VẮNG RỜI SỔ NGAY (03.12.2026, chủ dự án: "ko xóa ngay cũng được nhưng bỏ trong list công khai — để người khác ko
       vào và ko thấy ai cả"): không còn NGƯỜI THẬT đang ở trong phòng (rớt / im quá lâu / chỉ còn máy) → không hiện trên danh
       sách. Phòng VẪN SỐNG EMPTY_LOBBY_MS cho ai có link (chủ đi gửi link rồi quay lại); có người vào lại → lên sổ lại. Thay luật
       28.11 (phòng vừa vắng vẫn hiện 15 phút). */
    if (r.status === 'lobby' && (r.emptyAt || !this.conNguoiSong(Date.now()))) return '';
    // Nhịp 5 phút: phòng chờ không ai vào/ra vẫn phải khai lại định kỳ, không
    // thì bản ghi quá HAN_BAN_GHI_MS và phòng đang sống rơi khỏi danh sách.
    const nhip = Math.floor(Date.now() / 300_000);
    return [r.code, chu.name, chu.avatar ?? '', chu.anh ?? '', chu.mau ?? '', chu.qg ?? '', chu.tk ?? '', r.players.length, r.config.level, nhip, dangChoi ? 'choi' : ''].join('|');
  }

  /** Chữ ký lần khai gần nhất; `null` = chưa từng đồng bộ trong lần thức này. */
  private kySoCuoi: string | null = null;

  /**
   * Đưa phòng lên/xuống sổ cho khớp trạng thái hiện tại.
   *
   * ĐẶT TRONG `save()`, không rải ở từng chỗ: mọi thay đổi trạng thái phòng đều
   * đi qua save, nên một móc ở đây là đủ — rải ra là có ngày thêm một lối đổi
   * trạng thái mà quên khai, và cái sai đó im lặng (phòng chết nằm lại trong
   * danh sách, hoặc phòng thật không bao giờ hiện ra).
   *
   * Chốt `chuKySo()` là thứ giữ cho nó rẻ: save() chạy sau MỖI nước lật thẻ, mà
   * chữ ký chỉ đổi khi có người vào/ra, đổi cấu hình, hay đổi trạng thái phòng.
   *
   * KHÔNG BAO GIỜ ném ra ngoài: sổ hỏng thì cùng lắm là phòng không hiện trong
   * danh sách — không được phép làm hỏng ván đang chơi.
   */
  /**
   * Sổ phòng, dù đang chạy ở đâu. Node đưa thẳng một `SoPhong` (Map trong RAM);
   * Cloudflare chỉ có binding DO thô, bọc tại chỗ. Không có cái nào thì tính
   * năng danh sách coi như tắt — phòng vẫn chạy đủ.
   */
  private get so(): SoPhong | undefined {
    if (this.env?.SO_PHONG) return this.env.SO_PHONG;
    if (this.env?.SO_PHONG_DO) return soPhongTuBinding(this.env.SO_PHONG_DO);
    return undefined;
  }

  private async dongBoSo(): Promise<void> {
    const so = this.so;
    if (!so || !this.room) return;
    const ky = this.chuKySo();
    if (ky === this.kySoCuoi) return;
    this.kySoCuoi = ky;
    try {
      if (!ky) { await so.xoa(this.room.code); return; }
      const r = this.room;
      const chu = r.players.find((p) => p.id === r.hostId) ?? r.players[0]!;
      const phong: PublicRoom = {
        code: r.code,
        chuPhong: chu.name,
        avatar: chu.avatar ?? AVATARS[0]!,
        ...(chu.anh ? { anh: chu.anh } : {}),
        ...(chu.mau ? { mau: chu.mau } : {}),
        ...(chu.qg ? { qg: chu.qg } : {}),
        ...(chu.tk ? { tk: chu.tk } : {}),
        nguoi: r.players.length,
        toiDa: ROOM_LIMITS.maxPlayers,
        the: pairsForLevel(r.config.level) * 2,
        luc: Date.now(),
        ...(this.hienDangChoi()
          ? { dangChoi: true, ten: r.players.filter((p) => !p.may).map((p) => p.name).slice(0, 4) }
          : {})
      };
      await so.khai(phong);
    } catch (e) {
      // Khai lại ở lần save sau: quên chữ ký đi, đừng để một lần lỗi mạng khoá
      // phòng khỏi danh sách cho tới khi có thay đổi tiếp theo.
      this.kySoCuoi = null;
      console.error('[sổ phòng] không đồng bộ được:', e);
    }
  }

  /**
   * Xoá sạch phòng — storage LẪN sổ công khai.
   *
   * Dùng thay cho `storage.deleteAll()` ở MỌI lối dọn phòng (sáu chỗ). Gọi
   * deleteAll trần thì bản ghi trong sổ sống tiếp tới khi hết hạn 15 phút, và
   * suốt quãng đó ai bấm vào phòng đó cũng nhận "Phòng không tồn tại".
   */
  /**
   * Dẹp phòng. `lyDo` chỉ để GHI LẠI, không đổi hành vi nào.
   *
   * Đi bằng một key trong storage rồi mới `deleteAll()`, chứ không thêm tham số
   * vào `deleteAll` — đó là API của Durable Object, sửa nó là chỉ bản Node có
   * còn Cloudflare thì không. Cách này chạy y nhau ở cả hai chỗ: bản CF ghi
   * thêm một key rồi xoá sạch (vô hại), bản Node đọc nó ra ngay trước khi xoá
   * để biết vì sao phòng đóng.
   */
  private async depPhong(lyDo: 'cancelled' | 'empty' | 'expired' | 'ended' = 'ended'): Promise<void> {
    const code = this.room?.code;
    await this.ctx.storage.put('closeReason', lyDo);
    await this.ctx.storage.deleteAll();
    this.kySoCuoi = null;
    if (!code) return;
    try { await this.so?.xoa(code); }
    catch (e) { console.error('[sổ phòng] không gỡ được phòng đã đóng:', e); }
  }

  /* ---------- kết nối ---------- */

  /**
   * Đánh dấu phòng này ĐÃ ĐƯỢC MỞ. Gọi từ POST /api/rooms.
   *
   * Vì sao cần: Durable Object sinh ra theo tên, nên `getByName(code)` với mã
   * nào cũng tạo ra một phòng. Không có dấu này thì gõ sai một số là lặng lẽ
   * lập phòng mới và ngồi chờ mãi — người chơi tưởng bạn mình chưa vào.
   */
  async open(): Promise<void> {
    await this.ctx.storage.put('created', true);
    await this.ctx.storage.put('openedAt', Date.now());
    // Không ai vào thì alarm này là thứ duy nhất dọn được mẩu rác đó
    await this.ctx.storage.setAlarm(Date.now() + UNUSED_ROOM_MS);
  }

  /**
   * Lập PHÒNG THI ĐẤU: bàn đã chốt sẵn (`level`), `n` người sảnh vừa ghép sẽ vào bằng mã. Chỉ sảnh gọi (bản Node).
   */
  async openThiDau(code: string, level: number, n: number): Promise<void> {
    await this.ctx.storage.put('created', true);
    await this.ctx.storage.put('openedAt', Date.now());
    const han = Date.now() + ROOM_LIMITS.thiDauChoMs;
    this.room = {
      code, hostId: '', config: { ...DEFAULT_ROOM_CONFIG, level }, players: [],
      status: 'lobby', congKhai: false, thiDau: { n, han }
    };
    await this.save();
    await this.ctx.storage.setAlarm(han);
  }

  /** Phòng có thật hay không — dùng cho GET /api/rooms/:code. */
  async exists(): Promise<boolean> {
    if (await this.ctx.storage.get<boolean>('created')) return true;
    // Phòng lập TRƯỚC khi có dấu `created` (bản cũ) vẫn phải chạy được
    return (await this.ctx.storage.get('room')) != null;
  }

  override async fetch(request: Request): Promise<Response> {
    if (request.headers.get('Upgrade') !== 'websocket') {
      return new Response('WebSocket only', { status: 426 });
    }
    await this.load();

    const url = new URL(request.url);
    const code = url.searchParams.get('code') ?? '';
    // Tên bậy → "***" ngay lúc vào phòng (ten-xau, 28.11.2026) — cả phòng, người xem, danh sách phòng công khai đều thấy tên đã che
    const name = tenAnToan((url.searchParams.get('name') ?? '').trim().slice(0, 16));
    // Cắt 64: đây là chuỗi client gửi lên, không tin độ dài của nó
    const clientId = (url.searchParams.get('cid') ?? '').trim().slice(0, 64) || undefined;
    const token = url.searchParams.get('token') ?? '';
    // Client có khai là hiểu view dạng gọn không — xem `Attachment.goi`.
    const goi = url.searchParams.get('pv') === '1';
    // Dạng mặt sau client hiểu được; thiếu = client cũ, chỉ biết sáu tên cũ.
    const bv = Number(url.searchParams.get('bv')) || 1;
    // Ảnh Google của người đã đăng nhập — chỉ nhận máy chủ ảnh Google (client không đáng tin)
    const anh = anhHopLe(url.searchParams.get('anh'));
    // Client hiểu chế độ Đồng đội không (`?dd=1`) — xem `tuChoiClientCu`
    const dd = Number(url.searchParams.get('dd')) || 0;
    // Client vẽ được Tìm Thẻ online không (`?tim=1`) — xem `hieuTim`
    const tt = url.searchParams.get('tim') === '1';
    const matXin = url.searchParams.get('mat') ?? '';
    // HỒ SƠ NGƯỜI CHƠI (25.11.2026): avatar + màu người chơi tự chọn — chỉ nhận trong danh sách chung (engine ho-so.ts)
    const matHs = matHoSo(matXin);
    const mau = mauHoSo(url.searchParams.get('mau'));
    const hh = huyHieuHoSo(url.searchParams.get('hh'));
    const ntk = maNguoiHopLe(url.searchParams.get('ntk'));
    const pm = url.searchParams.get('pm') === '1';
    const qg = url.searchParams.get('anco') === '1' ? undefined : maNuoc(url.searchParams.get('_qg'));
    // CHỦ ĐỘNG LÀM NGƯỜI XEM (`?xem=1`, 23.11.2026): kể cả khi phòng chờ còn chỗ — xem `acceptSpectator`
    const xemChuDong = url.searchParams.get('xem') === '1';

    // Mã không ứng với phòng nào: từ chối thay vì lặng lẽ lập phòng mới.
    // Client đã kiểm trước qua GET /api/rooms/:code, nhưng client không đáng
    // tin (ON-09) nên chặn cả ở đây.
    if (!this.room) {
      if (!(await this.exists())) {
        return new Response('Phòng không tồn tại', { status: 404 });
      }
      this.room = {
        code, hostId: '', config: { ...DEFAULT_ROOM_CONFIG }, players: [],
        status: 'lobby', congKhai: true
      };
    }

    // ĐỒNG ĐỘI: client CŨ không biết luật "mỗi người một lá" → từ chối kèm lời nhắc, không để chơi sai

    // Vào lại bằng token (ON-07) hay người chơi mới?
    let player = token ? this.room.players.find((p) => p.token === token) : undefined;
    // Phòng chờ đang VẮNG mà có người tới: hạn giữ chỗ của những người vắng mới
    // bắt đầu đếm từ lúc này — xem `datLaiHanGiuCho`.
    if (this.room.status === 'lobby' && this.room.emptyAt) this.datLaiHanGiuCho(player?.id);
    /** Máy chào người mới vào phòng chờ / người vào lại giữa ván (đề xuất 122 kịch bản, 01.12.2026). */
    let vaoSau = false;
    let quayLaiGiuaVan = false;
    if (!player) {
      if (!name) return new Response('Thiếu tên', { status: 400 });
      // Ván đã bắt đầu / phòng đầy: vào làm KHÁN GIẢ — chỉ xem, không thao tác.
      // HOẶC người đó TỰ CHỌN xem (chủ dự án 23.11.2026: "người trong phòng chờ có thể chọn mình là người xem… đang xem thì
      // sang phòng chờ cũng là người xem, trừ khi bấm chuyển sang người chơi"). Trước đây khán giả gặp phòng chờ còn chỗ là
      // app tự nối lại thành NGƯỜI CHƠI — vào xem một ván xong bị kéo vào chơi ván sau. Đổi vai = nối lại (có/không `xem=1`).
      /* NHƯỜNG GHẾ MÁY (02.12.2026, chủ dự án: "cho phép mời người chơi online khác nếu phòng đó chỉ có họ và toàn bot; có 2
         người trở lên thì không mời được nữa"): phòng chờ KÍN vì máy mà mới có 1 người thật → người mới thế chỗ máy vào sau
         cùng thay vì thành khán giả. Có 2 người thật trở lên thì giữ nguyên (đầy là xem). */
      /* ĐÃ BẤM BẮT ĐẦU (pha chọn số thẻ `chon`, 15.12.2026 — chủ dự án: "bấm thông báo phòng mới, không cần sẵn sàng gì, tôi
         vào ngay phòng họ chuẩn bị chơi, họ không kịp kích tôi ra"): trạng thái vẫn 'lobby' nhưng ván sắp dựng từ `players` —
         người MỚI vào lúc này là KHÁN GIẢ như ván đã chạy, không được kéo vào ván khi chưa ai thấy họ. Ván sau vẫn đổi vai được. */
      const daBamBatDau = this.room.status === 'lobby' && !!this.chon;
      if (!xemChuDong && !daBamBatDau && this.room.status === 'lobby' && !this.room.thiDau && this.room.players.length >= ROOM_LIMITS.maxPlayers
        && this.room.players.filter((p) => !p.may).length <= 1) {
        const may = [...this.room.players].reverse().find((p) => p.may);
        if (may) this.room.players = this.room.players.filter((p) => p !== may);
      }
      if (xemChuDong || daBamBatDau || this.room.status !== 'lobby' || this.room.players.length >= ROOM_LIMITS.maxPlayers) {
        return this.acceptSpectator(goi, bv, name, anh, matHs, mau, ntk);
      }
      player = {
        id: crypto.randomUUID().slice(0, 8),
        name,
        clientId,
        // Avatar CHƯA AI TRONG PHÒNG DÙNG. Lấy theo `players.length` thì chỉ
        // đúng khi không ai từng rời đi: một người rời là số đó tụt xuống và
        // người vào sau đội trùng avatar của người đang ngồi đó.
        // Thi đấu: giữ MẶT người chơi đã thấy ở màn "Trận của bạn" (sảnh cấp, app gửi `?mat=`) — chỉ nhận mặt trong
        // danh sách của phòng và chưa ai dùng; còn lại bốc như thường
        // Hồ sơ (25.11.2026): phòng thường dùng ĐÚNG avatar người chơi chọn, kể cả trùng người khác (danh tính của họ).
        avatar: this.room.thiDau
          ? (matHs ?? (AVATARS.includes(matXin) && !this.room.players.some((p) => p.avatar === matXin) ? matXin : this.avatarConTrong()))
          : (matHs ?? this.avatarConTrong()),
        ...(anh ? { anh } : {}),
        ...(mau ? { mau } : {}),
        ...(hh ? { hh } : {}),
        ...(ntk ? { tk: ntk } : {}),
        ...(pm ? { pm } : {}),
        ...(qg ? { qg } : {}),
        token: crypto.randomUUID(),
        disconnectedAt: null,
        ready: false
      };
      player.doi = this.doiTrong();   // mặc định MỘT MÌNH MỘT ĐỘI (= ván thường)
      this.room.players.push(player);
      vaoSau = this.room.players.some((p) => p.may);
      if (!this.room.hostId && !this.room.thiDau) this.room.hostId = player.id;
      if (this.room.thiDau) player.ready = true;   // thi đấu: bấm Tham gia là đã sẵn sàng
      delete this.room.emptyAt;   // phòng có người trở lại, không còn hẹn xoá
    } else {
      if (player.disconnectedAt !== null) {
        this.ghiLog(player, `vào lại sau ${Math.round((Date.now() - player.disconnectedAt) / 1000)}s mất kết nối`);
        if (this.room.status === 'playing' && !player.may) quayLaiGiuaVan = true;
      }
      player.disconnectedAt = null;
      delete this.room.emptyAt;   // người giữ chỗ đã về, không còn hẹn xoá
      if (name) player.name = name;
      if (clientId) player.clientId = clientId;
      // Vào lại: ảnh theo lần vào MỚI NHẤT (đăng xuất giữa chừng thì về mặt thú)
      if (anh) player.anh = anh; else delete player.anh;
      // Hồ sơ: vào lại mang avatar/màu MỚI NHẤT (đổi hồ sơ giữa hai lần vào). Ván đang chơi giữ mặt cũ (engine).
      if (mau) player.mau = mau; else delete player.mau;
      if (hh) player.hh = hh; else delete player.hh;
      if (ntk) player.tk = ntk; else delete player.tk;
      if (pm) player.pm = true; else delete player.pm;
      if (qg) player.qg = qg; else delete player.qg;
      if (matHs && !this.room.thiDau) player.avatar = matHs;
      this.nhipDongHoLuot();      // họ về rồi, đồng hồ chạy tiếp
    }

    // Đóng socket cũ của cùng người chơi (mở tab mới / reconnect nhanh)
    for (const ws of this.ctx.getWebSockets(player.id)) ws.close(4000, 'replaced');

    const pair = new WebSocketPair();
    this.armPingAutoResponse();
    this.ctx.acceptWebSocket(pair[1], [player.id]);
    pair[1].serializeAttachment({ playerId: player.id, goi, bv, ...(dd ? { dd } : {}), ...(tt ? { tt } : {}) } satisfies Attachment);

    // Lưới an toàn khi đang chạy: phòng "đang chơi" mà không có ván nào (ghép cặp lẫn Tìm Thẻ) → về phòng chờ trước khi chào
    if (this.room.status === 'playing' && !this.game && !this.tim) {
      console.warn(`[phòng] ${this.room.code} 'playing' mà không có ván → về phòng chờ`);
      this.room.status = 'lobby';
      for (const p of this.room.players) p.ready = !!p.may;
    }
    await this.save();
    this.send(pair[1], {
      t: 'welcome', playerId: player.id, token: player.token, room: this.roomInfo(),
      flipSeq: player.lastFlipSeq ?? 0
    });
    this.broadcast({ t: 'room', room: this.roomInfo() }, player.id);
    if (this.game) this.send(pair[1], { t: 'state', view: this.view() });
    if (this.tim) this.send(pair[1], { t: 'tim', view: this.tim.view(Date.now()) });
    if (vaoSau) this.mayChat({ tinh: 'nguoiVaoSau' });
    else if (quayLaiGiuaVan && this.game) this.mayChat({ tinh: 'nguoiQuayLai' });
    await this.scheduleNext();
    // Thi đấu: đủ người sảnh đã ghép → vào ván luôn, không ai phải bấm gì
    if (this.room.thiDau && !this.room.thiDau.daChay && this.room.status === 'lobby'
        && this.room.players.length >= this.room.thiDau.n) await this.batDauThiDau();

    return new Response(null, { status: 101, webSocket: pair[0] });
  }

  /**
   * Đưa phòng từ 'ended' về 'lobby': giữ mã phòng và cấu hình, bỏ ván cũ, mọi
   * người bấm sẵn sàng lại. `giuLai` là danh sách người được ở lại (người đã
   * rớt hẳn thì không giữ chỗ nữa — họ vẫn vào lại bằng mã phòng được).
   */
  private async veLobby(giuLai: RoomPlayer[]): Promise<void> {
    if (!this.room) return;
    // Phòng thi đấu không có phòng chờ để về (không chủ phòng, không ai bấm Bắt đầu được): thiếu người là giải tán
    if (this.room.thiDau) { await this.dongThiDau(); return; }
    this.againVotes.clear();
    this.room.players = giuLai;
    if (!this.room.players.some((p) => p.id === this.room!.hostId)) {
      this.room.hostId = this.chuMoi();
    }
    this.room.status = 'lobby';
    this.game = null;
    this.tim = null;
    await this.ctx.storage.delete('game');
    // MÁY LUÔN SẴN SÀNG: nó không bấm lại được — đặt false là phòng kẹt "Chờ sẵn sàng" mãi
    // (lỗi chủ dự án báo 15.11.2026: về phòng chờ / chỉnh bàn xong máy không sẵn sàng).
    for (const p of this.room.players) p.ready = !!p.may;
    await this.save();
    this.broadcast({ t: 'room', room: this.roomInfo() });
    await this.scheduleNext();
  }

  /**
   * Gỡ một người khỏi phòng (đầu hàng / bị xử thua vì rớt mạng quá hạn).
   * Chủ phòng rời thì chuyển quyền cho người kế tiếp — nếu không thì
   * không ai còn bấm được "Chơi lại" hay huỷ phòng.
   */
  private removePlayer(id: string): void {
    if (!this.room) return;
    this.room.players = this.room.players.filter((p) => p.id !== id);
    this.donMayNeuHetNguoi();
    if (this.room.hostId === id) this.room.hostId = this.chuMoi();
  }

  /**
   * Khán giả: nhận mọi broadcast nhưng không có mặt trong danh sách người chơi.
   * Có TÊN (19.11.2026): `roomInfo().xem` liệt kê người xem — chip mặt + tên ở hàng trên cùng,
   * và người trong phòng nhận dải báo "X đang vào xem trận" (client so danh sách cũ/mới).
   * Mặt thú theo TÊN (băm) để cùng một người vào lại vẫn cùng mặt.
   */
  private acceptSpectator(goi: boolean, bv: number, ten: string, anh?: string, matHs?: string, mau?: string, tk?: string): Response {
    const pair = new WebSocketPair();
    this.armPingAutoResponse();
    this.ctx.acceptWebSocket(pair[1], ['spectator']);
    let bam = 0;
    for (const c of ten) bam = (bam * 31 + c.charCodeAt(0)) >>> 0;
    // Hồ sơ người chơi: người xem cũng mang con vật + màu mình chọn; app cũ không gửi → băm theo tên như trước
    const xem: NguoiXem = { ten: ten.slice(0, 16), mat: matHs ?? AVATARS[bam % AVATARS.length]!, ...(anh ? { anh } : {}), ...(mau ? { mau } : {}), ...(tk ? { tk } : {}) };
    pair[1].serializeAttachment({ playerId: '', goi, bv, xem } satisfies Attachment);
    this.send(pair[1], {
      t: 'welcome', playerId: '', token: '', spectator: true, room: this.roomInfo()
    });
    if (this.game) this.send(pair[1], { t: 'state', view: this.view() });
    if (this.tim) this.send(pair[1], { t: 'tim', view: this.tim.view(Date.now()) });
    this.broadcast({ t: 'room', room: this.roomInfo() });
    return new Response(null, { status: 101, webSocket: pair[0] });
  }

  /** Người xem đang mở phòng. `boQua` = socket đang đóng (trong webSocketClose nó vẫn còn trong danh sách). */
  private dsXem(boQua?: WebSocket): NguoiXem[] {
    return this.ctx.getWebSockets('spectator')
      .filter((s) => s !== boQua)
      .map((s) => (s.deserializeAttachment() as Attachment | null)?.xem)
      .filter((x): x is NguoiXem => !!x);
  }

  override async webSocketMessage(ws: WebSocket, raw: string | ArrayBuffer): Promise<void> {
    await this.load();
    if (!this.room) return;
    const att = ws.deserializeAttachment() as Attachment | null;
    const player = this.room.players.find((p) => p.id === att?.playerId);
    if (!player) {
      // KHÁN GIẢ không được gửi hành động — trừ EMOJI (23.11.2026), thưa hơn người chơi và KHÔNG có câu nói nhanh
      if (att?.xem) this.emojiNguoiXem(att.xem.ten, raw);
      return;
    }

    // Mọi tin nhắn đều là bằng chứng "còn sống" — ghi mốc trước khi xử lý.
    player.lastSeen = Date.now();
    if (player.disconnectedAt !== null) {
      this.ghiLog(player, `sống lại trên socket cũ sau ${Math.round((player.lastSeen - player.disconnectedAt) / 1000)}s mất kết nối`);
      player.disconnectedAt = null;
    }
    /*
     * Socket "đông cứng" của iOS (app nằm nền, TCP không đóng) sống lại: phòng
     * hết vắng. Thiếu dòng này thì hẹn xoá phòng rỗng vẫn chạy trong khi chủ
     * phòng đang ngồi đó, và tới hạn là phòng bị dẹp ngay trước mặt họ.
     */
    if (this.room.emptyAt && this.room.status === 'lobby') {
      this.datLaiHanGiuCho(player.id);
      delete this.room.emptyAt;
      await this.save();
      await this.scheduleNext();
    }
    // Họ lên tiếng thì đồng hồ chạy lại NGAY, không đợi alarm: đây là lối duy
    // nhất gỡ tạm dừng, vì `scheduleNext` cố ý không hẹn alarm khi đang dừng.
    if (this.nhipDongHoLuot()) this.broadcast({ t: 'state', view: this.view() });

    let msg: ClientMsg;
    try {
      msg = JSON.parse(typeof raw === 'string' ? raw : new TextDecoder().decode(raw)) as ClientMsg;
    } catch { return; }

    switch (msg.t) {
      case 'ping':
        this.send(ws, { t: 'pong' });
        return;

      /*
       * Xin lại trạng thái trên chính socket đang mở — vài chục byte, không
       * bắt tay lại. Thay cho thói quen cũ là mở lại socket mỗi khi nghi ngờ,
       * mà bắt tay TCP+TLS+WS lại đúng là thứ dễ hỏng nhất trên mạng yếu.
       */
      case 'resync':
        this.send(ws, { t: 'room', room: this.roomInfo() });
        if (this.game) this.send(ws, { t: 'state', view: this.view() });
        if (this.tim) this.send(ws, { t: 'tim', view: this.tim.view(Date.now()) });
        return;

      /* NHẬT KÝ MÁY (28.11.2026): chỉ ghi log — `dongNhatKy` lọc mọi trường, tin sai dạng thì bỏ. */
      case 'suCo': {
        const n = this.suCoDem.get(player.id) ?? 0;
        if (n >= 20) return;
        const dong = dongNhatKy(msg.loai, msg.ma, msg.giay, msg.may);
        if (!dong) return;
        this.suCoDem.set(player.id, n + 1);
        this.ghiLog(player, `máy: ${dong}`);
        return;
      }

      case 'config': {
        // ON-03: chỉ chủ phòng chỉnh cấu hình — ở lobby, hoặc ở màn kết quả (07.11.2026,
        // nút "Chỉnh bàn" sau ván: chủ dự án duyệt mockup). Đang đếm ngược / đang chơi thì không.
        if (player.id !== this.room.hostId || (this.room.status !== 'lobby' && this.room.status !== 'ended') || this.chon) return;
        const c = msg.config;
        // Số màn từ client: phải là số nguyên trong khoảng, không thì presetConfig
        // ném lỗi ngay lúc bắt đầu ván và cả phòng bị treo (ON-09)
        if (Number.isInteger(c.level) && c.level! >= 1 && c.level! <= LEVEL_KEYS) {
          this.room.config.level = c.level!;
        }
        // Mọi chế độ trừ Chiến dịch — chiến dịch là chuỗi cấp của riêng một
        // người. Chỉ sửa ở client thì server âm thầm bỏ qua cấu hình và phòng
        // vẫn chạy chế độ cũ.
        /*
         * Tuỳ chọn bàn chơi: LỌC TỪNG CỜ, không tin cái client gửi lên (ON-09).
         * `sanitizeOptions` kéo mọi mức về khoảng 0..3, nên một client sửa tay
         * gửi `lives: 999` hay `peek: 99` cũng chỉ ra bàn hợp lệ. Đây là chỗ
         * DUY NHẤT cấu hình phòng đi vào server.
         */
        if (c.options) this.room.config.options = sanitizeOptions(c.options);
        // Kiểu chơi: chỉ `'tim'` hoặc bỏ (= ghép cặp). Không tin client: giá trị lạ coi như ghép cặp.
        if ('kieu' in c) { if (c.kieu === 'tim') this.room.config.kieu = 'tim'; else delete this.room.config.kieu; }
        // Tìm Thẻ: số thẻ + độ khó do CHỦ PHÒNG đặt (27.11.2026 — độ khó không biểu quyết; số thẻ biểu quyết ±1 bậc quanh số này)
        if ((TIM_THE_SO_THE as readonly number[]).includes(Number(c.timSoThe))) this.room.config.timSoThe = Number(c.timSoThe);
        if (TIM_THE_DO_KHO.includes(c.timDoKho as TimTheDoKho)) this.room.config.timDoKho = c.timDoKho;
        if (Array.isArray(c.themeIds)) {
          // App bản cũ còn gửi id của 72 theme trước 04.11.2026 → đổi sang nhóm mới rồi mới lọc
          const valid = [...new Set(c.themeIds.filter((id): id is string => typeof id === 'string').map(themeMoi))]
            .filter((id) => Object.hasOwn(THEME_SYMBOLS, id));
          if (valid.length) this.room.config.themeIds = valid;
        }
        // Đổi luật sau ván thì mọi lượt "Chơi lại" trước đó KHÔNG còn tính: không ai bị kéo
        // vào ván luật mới khi chưa kịp thấy thông báo đổi bàn.
        if (this.room.status === 'ended') this.againVotes.clear();
        await this.save();
        this.broadcast({ t: 'room', room: this.roomInfo() });
        return;
      }

      case 'ready': {
        if (this.room.status !== 'lobby') return;
        player.ready = !!msg.ready;
        await this.save();
        this.broadcast({ t: 'room', room: this.roomInfo() });
        return;
      }

      case 'again': {
        if (this.room.status !== 'ended' || this.chon) return;   // đang chọn số thẻ: ván sắp mở rồi
        // MỌI người bấm được, không riêng chủ phòng. Trước đây server lặng lẽ
        // bỏ qua lượt bấm của khách: họ bấm mà không thấy gì xảy ra, còn chủ
        // phòng thì không biết đối phương có muốn chơi nữa hay không.
        this.againVotes.add(player.id);
        const here = this.room.players.filter((p) => this.connected(p.id));
        // Máy không bấm gì: chỉ đòi phiếu của NGƯỜI THẬT (và phải còn ít nhất một người)
        const allWant = here.length >= ROOM_LIMITS.minPlayers && here.some((p) => !p.may)
          && here.every((p) => p.may || this.againVotes.has(p.id));
        if (!allWant) {
          /*
           * THI ĐẤU: không chủ phòng nên không ai gỡ được thế kẹt khi một người đứng im ở bảng kết quả. Từ lúc có
           * 2 phiếu, chờ thêm `THI_DAU_CHO_LAI_MS` rồi vào ván với những người ĐÃ bấm (alarm) — người chưa bấm rời trận.
           */
          if (this.room.thiDau && !this.room.thiDau.henLai && here.filter((p) => this.againVotes.has(p.id)).length >= ROOM_LIMITS.minPlayers) {
            this.room.thiDau.henLai = Date.now() + THI_DAU_CHO_LAI_MS;
          }
          // Chưa đủ: phát cho cả phòng biết ai đã bấm
          await this.save();
          this.broadcast({ t: 'room', room: this.roomInfo() });
          return;
        }
        // Đủ phiếu: VÀO VÁN LUÔN (đếm ngược rồi chơi), không bắt về phòng chờ bấm
        // Sẵn sàng lần nữa — ai cũng đã bấm Chơi lại, thế là đủ ý rồi.
        this.againVotes.clear();
        if (this.room.thiDau) { delete this.room.thiDau.henLai; this.tdBatDau = Date.now(); this.ghiTd('td_choi_lai', { nguoi: here.length }); }
        // Người còn lại CÙNG MỘT ĐỘI hết thì không có đối thủ — về phòng chờ để xếp lại
        if (!this.duDoi(here)) { await this.veLobby(here); return; }
        this.room.players = here;
        if (!here.some((p) => p.id === this.room!.hostId)) this.room.hostId = this.chuMoi();
        for (const p of here) p.ready = true;
        await this.moChonThe();
        return;
      }

      /*
       * VỀ PHÒNG CHỜ — một người bấm là đủ, KHÔNG cần phiếu như 'again'.
       *
       * 'again' đòi mọi người còn kết nối cùng bấm, nên khi đối phương thoát
       * giữa chừng thì nó không bao giờ đủ phiếu: người còn lại kẹt ở màn kết
       * quả, chỉ còn lối "Về menu" — và thế là MẤT PHÒNG, phải tạo mã mới rồi
       * mời lại từ đầu. Ván đã xong rồi thì đưa phòng về lobby chẳng cắt ngang
       * của ai; ai chưa muốn chơi tiếp cứ ngồi ở lobby hoặc tự thoát.
       */
      /*
       * Bật/tắt hiện trong danh sách công khai (ON-10). Chỉ CHỦ PHÒNG, và chỉ ở
       * lobby: vào ván rồi thì phòng tự rời danh sách (chữ ký rỗng), có bật lên
       * cũng không hiện, mà nút đổi được lại làm người ta tưởng ngược lại.
       */
      /*
       * BỎ PHIẾU SỐ THẺ (23.11.2026). Mọi người chơi trong phòng, kể cả máy ngoài (phong-bot). Ai cũng đổi ý được trong lúc
       * còn giờ. MỌI người thật đang nối đã chọn thì chốt luôn — không bắt cả phòng ngồi nhìn hết giờ.
       */
      case 'chon': {
        const c = this.chon;
        if (!c || c.ket || typeof msg.the !== 'number' || !c.ds.includes(msg.the)) return;   // đã chốt: không nhận phiếu
        c.phieu.set(player.id, msg.the);
        if (this.duPhieu()) { await this.chotChon(); return; }
        this.broadcast({ t: 'room', room: this.roomInfo() });
        return;
      }

      // TÌM THẺ: phiếu ĐỘ KHÓ — cùng lượt biểu quyết với số thẻ, đủ cả hai phiếu của mọi người thật thì chốt sớm
      case 'chonKho': {
        const c = this.chon;
        if (!c?.kho || c.ket || !TIM_THE_DO_KHO.includes(msg.kho)) return;
        c.kho.phieu.set(player.id, msg.kho);
        if (this.duPhieu()) { await this.chotChon(); return; }
        this.broadcast({ t: 'room', room: this.roomInfo() });
        return;
      }

      // TÌM THẺ: chọn một ô. Server phán (ON-09): đúng pha, đúng giờ, mỗi lượt một lần — `PhongTimThe.chon`
      case 'timChon': {
        const v = this.tim;
        if (!v || this.room.status !== 'playing' || typeof msg.viTri !== 'number') return;
        const now = Date.now();
        if (!v.chon(player.id, msg.viTri, typeof msg.ms === 'number' ? msg.ms : undefined, now)) return;
        v.tick(now);
        await this.phatTim(now);
        return;
      }

      case 'public': {
        if (player.id !== this.room.hostId || this.room.status !== 'lobby') return;
        this.room.congKhai = msg.on === true;
        await this.save();
        this.broadcast({ t: 'room', room: this.roomInfo() });
        return;
      }

      case 'tolobby': {
        if (this.room.status !== 'ended' || this.chon) return;
        if (this.room.thiDau) return;   // thi đấu không có phòng chờ — một người bấm không được giải tán cả trận
        await this.veLobby(this.room.players.filter((p) => this.connected(p.id)));
        return;
      }

      case 'nhac': {
        // Chỉ chủ phòng, chỉ ở phòng chờ, mỗi NHAC_CACH_MS một lần. Gửi RIÊNG tới người chưa sẵn sàng.
        if (player.id !== this.room.hostId || this.room.status !== 'lobby') return;
        const now = Date.now();
        if (now - this.nhacLuc < NHAC_CACH_MS) return;
        this.nhacLuc = now;
        for (const p of this.room.players) {
          if (p.id === player.id || p.ready || p.may) continue;
          for (const s of this.ctx.getWebSockets(p.id)) this.send(s, { t: 'nhac', from: player.name });
        }
        return;
      }

      case 'start': {
        if (this.chon) return;   // đang chọn số thẻ — bấm thêm lần nữa (bot gửi lại, chạm hai lần) không mở lượt mới
        /*
         * MỌI LỜI TỪ CHỐI ĐỀU PHẢI NÓI RA.
         *
         * Hai nhánh này trước đây `return` im lặng, nên trên máy chủ phòng cái
         * nút chỉ nhá "Đang mở ván…" rồi quay về "Bắt đầu" mà không một chữ nào
         * — đúng cảnh đã bị báo, và không cách nào tự đoán ra. Hay gặp nhất là
         * sau khi server được thay ảnh: socket đứt, client vào lại, và nếu nó
         * không còn là chủ phòng (hoặc phòng đã sang đếm ngược) thì bấm mãi
         * không có gì xảy ra.
         */
        if (player.id !== this.room.hostId) {
          this.send(ws, { t: 'error', code: 'not-host', message: 'Chỉ chủ phòng mở được ván.' });
          return;
        }
        if (this.room.status !== 'lobby') {
          this.send(ws, {
            t: 'error', code: 'not-lobby',
            message: this.room.status === 'countdown'
              ? 'Ván đang đếm ngược rồi.'
              : 'Ván đang chạy — không mở lại được từ đây.'
          });
          return;
        }
        this.againVotes.clear();
        // Chỉ những người còn kết nối mới vào ván mới — không chờ người đã đi hẳn
        this.room.players = this.room.players.filter(
          (p) => this.connected(p.id) || p.disconnectedAt !== null
        );
        if (this.room.hostId && !this.room.players.some((p) => p.id === this.room!.hostId)) {
          this.room.hostId = this.chuMoi();
        }
        if (this.room.players.length < ROOM_LIMITS.minPlayers) {
          this.send(ws, { t: 'error', code: 'not-enough', message: 'Cần ít nhất 2 người chơi đang kết nối' });
          return;
        }
        // Chủ phòng mặc nhiên sẵn sàng; những người khác phải bấm đủ
        // Chỉ đòi người CÒN KẾT NỐI bấm sẵn sàng: người đang trong hạn giữ chỗ
        // (LOBBY_HOLD_MS) không bấm được gì, tính họ vào là phòng kẹt tới 30 giây.
        const notReady = this.room.players.filter(
          (p) => p.id !== this.room!.hostId && !p.ready && this.connected(p.id));
        if (!this.duDoi(this.room.players)) {
          this.send(ws, { t: 'error', code: 'doi-thieu', message: 'Cần ít nhất 2 đội — mọi người đang cùng một đội.' });
          return;
        }
        // Có người CHUNG ĐỘI mà ai đó dùng app cũ (không hiểu đội theo số) → họ sẽ thấy ván sai
        if (this.coDoiGhep(this.room.players)) {
          const cu = this.room.players.filter((p) => !p.may && this.connected(p.id) && !this.hieuDoi(p.id));
          if (cu.length) {
            this.send(ws, { t: 'error', code: 'doi-client-cu', message: `Cần cập nhật app: ${cu.map((p) => p.name).join(', ')}`, ten: cu.map((p) => p.name) });
            /*
             * BÁO CẢ MÁY CŨ (16.11.2026, chủ dự án: "có khi Linh bị báo lỗi") — trước chỉ chủ phòng thấy,
             * người cần cập nhật không hay biết gì. App cũ in thẳng `message`; app mới (code
             * `can-cap-nhat`) hiện kèm nút Cập nhật.
             */
            for (const p of cu) for (const w of this.ctx.getWebSockets(p.id)) {
              this.send(w, { t: 'error', code: 'can-cap-nhat', message: 'Bạn cần cập nhật app để chơi đội. Về trang chủ, app sẽ tự cập nhật.' });
            }
            return;
          }
        }
        // TÌM THẺ: ai dùng app chưa vẽ được Tìm Thẻ online (thiếu `?tim=1`) thì chặn, như app cũ ở chế độ đội
        if (this.room.config.kieu === 'tim') {
          const cu = this.room.players.filter((p) => !p.may && this.connected(p.id) && !this.hieuTim(p.id));
          if (cu.length) {
            this.send(ws, { t: 'error', code: 'tim-client-cu', message: `Cần cập nhật app: ${cu.map((p) => p.name).join(', ')}`, ten: cu.map((p) => p.name) });
            for (const p of cu) for (const w of this.ctx.getWebSockets(p.id)) {
              this.send(w, { t: 'error', code: 'can-cap-nhat', message: 'Bạn cần cập nhật app để chơi Tìm Thẻ. Về trang chủ, app sẽ tự cập nhật.' });
            }
            return;
          }
        }
        if (notReady.length) {
          this.send(ws, {
            t: 'error', code: 'not-ready',
            message: `Chưa sẵn sàng: ${notReady.map((p) => p.name).join(', ')}`
          });
          return;
        }
        await this.moChonThe();
        return;
      }

      case 'flip': {
        if (!this.game || this.room.status !== 'playing') return;
        // TỰ CHỮA chuỗi alarm: bất kể nước này có hợp lệ hay không, hẹn lại giờ.
        // Nếu vì lý do nào đó alarm bị mất (DO ngủ đông, alarm bị ghi đè, một
        // nhánh nào đó xoá alarm khi chưa nạp đủ trạng thái) thì bàn đứng im
        // VĨNH VIỄN: hai thẻ mở, đồng hồ lượt 0, không ai làm gì được — đúng lỗi
        // đã gặp trên production mà tôi chưa tái hiện được ở local. Hẹn lại ở đây
        // rất rẻ và biến "treo vĩnh viễn" thành "chậm một nước".
        await this.scheduleNext();
        // ON-09: server phán quyết — sai lượt thì bỏ qua, không tin client.
        // typeof check trước: Number(null) = 0 sẽ thành lật thẻ 0 thật!
        if (typeof msg.index !== 'number') return;
        /*
         * CHỐNG TRÙNG. Client gửi lại nước đi khi im lặng quá lâu — không có
         * chốt này thì lần gửi lại thành lật THÊM một thẻ, đúng nỗi sợ khiến
         * bản trước không dám gửi lại và để nước đi rơi mất luôn.
         *
         * Trùng thì vẫn phải TRẢ VỀ VIEW: người gửi đang chờ hồi âm, im lặng ở
         * đây là họ ngồi đợi tới hết hạn rồi lại gửi lại lần nữa.
         */
        if (typeof msg.seq === 'number') {
          if (msg.seq <= (player.lastFlipSeq ?? 0)) {
            this.send(ws, { t: 'state', view: this.view() });
            return;
          }
          player.lastFlipSeq = msg.seq;
        }
        const saiLuot = this.game.vanDoi ? !this.duocLat(player.id) : this.game.current.id !== player.id;
        if (saiLuot) {
          // Sai lượt: cũng phải trả view. Hay gặp nhất là gửi lại một nước đã
          // được xử xong và lượt đã sang người khác — im lặng là client treo.
          this.send(ws, { t: 'state', view: this.view() });
          return;
        }
        const events = this.game.flip(msg.index, Date.now());
        if (!events.length) return;
        await this.afterEvents(events);
        return;
      }

      case 'leave': {
        // Đầu hàng giữa ván: xử thua ngay, không chờ hạn vào lại
        if (this.room.status === 'playing' && this.game && !this.game.finished) {
          player.disconnectedAt = null;
          const events = this.xuThua(player.id, Date.now());
          await this.afterEvents(events);
        }
        this.removePlayer(player.id);   // ván sau không còn chờ người đã đi
        // Còn người thật khác ngồi lại thì máy chào người vừa đi (một mình người đó rời thì chẳng ai thấy)
        if (!player.may && this.room.players.some((p) => !p.may && this.connected(p.id))) this.mayChat({ tinh: 'nguoiRoiPhong' });
        if (this.chon && this.room.players.length < ROOM_LIMITS.minPlayers) this.chon = null;   // đang chọn số thẻ mà thiếu người: thôi
        for (const sock of this.ctx.getWebSockets(player.id)) sock.close(4001, 'left');
        if (this.room.status === 'countdown' && this.room.players.length) {
          await this.demNguocThieuNguoi();
          return;
        }
        if (!this.room.players.length) {
          // Ở lobby thì giữ mã phòng thêm EMPTY_LOBBY_MS cho cái link đã gửi;
          // ván đã chạy rồi thì không còn gì để quay lại, xoá luôn.
          if (this.room.status === 'lobby') {
            this.room.emptyAt = Date.now();
            this.room.hostId = '';
            await this.save();
            await this.scheduleNext();
            return;
          }
          await this.depPhong('empty');
          this.room = null;
          this.game = null; this.tim = null;
          return;
        }
        await this.save();
        this.broadcast({ t: 'room', room: this.roomInfo() });
        await this.scheduleNext();
        return;
      }

      case 'cancel': {
        // Huỷ phòng: chỉ chủ phòng; mọi người bị đưa ra ngoài
        if (player.id !== this.room.hostId) return;
        this.broadcast({ t: 'closed', code: 'cancelled', message: 'Chủ phòng đã huỷ phòng.' });
        for (const sock of this.ctx.getWebSockets()) sock.close(4002, 'room-cancelled');
        await this.depPhong('cancelled');
        await this.ctx.storage.deleteAlarm();
        this.room = null;
        this.game = null; this.tim = null;
        return;
      }

      case 'alive':
        // Chỉ ghi mốc; mốc đã được cập nhật ở đầu hàm cho MỌI tin nhắn. Kèm khai
        // lại sổ phòng khi tới nhịp (rẻ: chữ ký chưa đổi thì không làm gì).
        await this.dongBoSo();
        return;

      /*
       * ĐỔI TÊN — ai cũng đổi được, cả ở phòng chờ lẫn giữa ván.
       *
       * Phải sửa ở HAI CHỖ: `room.players` (danh sách phòng chờ) và người chơi
       * trong engine (bảng điểm, chip lượt). Sửa một chỗ là tên hiện một đằng
       * một nẻo tuỳ người đang nhìn màn nào.
       *
       * Tên rỗng thì bỏ qua: client chặn rồi, nhưng client KHÔNG ĐÁNG TIN
       * (ON-09) — để lọt một tên rỗng là chip người chơi thành khoảng trắng.
       */
      case 'rename': {
        const ten = tenAnToan(String(msg.name ?? '').trim().slice(0, 16));
        if (!ten || ten === player.name) return;
        /*
         * HẠN MỨC, y như emoji. Mỗi lần đổi tên là một `save()` cộng hai lần
         * broadcast cho CẢ PHÒNG — không chặn thì một người gửi 50 lệnh là 50
         * lần cả phòng nhấp nháy và 50 lần ghi xuống database. Đo được thật:
         * 50 lệnh ra đúng 50 bản cập nhật, trong khi emoji chỉ lọt 10.
         *
         * Đổi tên là việc làm một lần rồi thôi, nên hạn có thể chặt hơn emoji
         * nhiều mà không ai thấy vướng.
         */
        if (!this.choDoiTen(player.id)) return;
        player.name = ten;
        const trongVan = this.game?.players.find((p) => p.id === player.id);
        if (trongVan) trongVan.name = ten;
        await this.save();
        this.broadcast({ t: 'room', room: this.roomInfo() });
        if (this.game) this.broadcast({ t: 'state', view: this.view() });
        return;
      }

      /*
       * MỜI MỘT NGƯỜI RA KHỎI PHÒNG — chỉ chủ phòng.
       *
       * Ba chốt, thiếu cái nào cũng thành lỗ hổng hoặc lỗi thật:
       *  - chỉ CHỦ PHÒNG, và không tự mời chính mình ra (muốn đi thì có nút rời
       *    phòng, đi đường đó mới chuyển quyền chủ phòng cho người khác);
       *  - báo LÝ DO cho người bị mời trước khi đóng, không thì họ chỉ thấy mất
       *    kết nối và ngồi đợi mãi;
       *  - đóng bằng mã RIÊNG (4003) để client biết ĐỪNG NỐI LẠI. Client tự vào
       *    lại mỗi 500ms, nên đóng suông là họ quay vào ngay lập tức.
       *
       * Giữa ván thì tính là xử thua, y như đầu hàng — bỏ một người ra khỏi bàn
       * mà không kết sổ thì engine còn chờ lượt của họ.
       */
      case 'kick': {
        if (player.id !== this.room.hostId) return;
        const ai = String(msg.playerId ?? '');
        if (!ai || ai === player.id) return;
        const nan = this.room.players.find((p) => p.id === ai);
        if (!nan) return;

        // `xem: true` ở PHÒNG CHỜ: trả ghế nhưng app tự nối lại làm người xem (bot phòng dùng khi người chơi đứng im quá lâu)
        const sangXem = msg.xem === true && this.room.status === 'lobby';
        for (const sock of this.ctx.getWebSockets(ai)) {
          this.send(sock, sangXem
            ? { t: 'closed', code: 'sang-xem', message: 'Bạn chưa sẵn sàng nên được chuyển sang xem.' }
            : { t: 'closed', code: 'kicked', message: 'Chủ phòng đã mời bạn ra khỏi phòng.' });
          sock.close(4003, sangXem ? 'sang-xem' : 'kicked');
        }
        if (this.room.status === 'playing' && this.game) {
          const events = this.xuThua(ai, Date.now());
          this.removePlayer(ai);
          await this.afterEvents(events, false);
        } else {
          this.removePlayer(ai);
          if (this.room.status === 'countdown') { await this.demNguocThieuNguoi(); return; }
        }
        await this.save();
        this.broadcast({ t: 'room', room: this.roomInfo() });
        if (this.game) this.broadcast({ t: 'state', view: this.view() });
        return;
      }

      /*
       * MÁY CHƠI CÙNG (1.6.0, mockup https://claude.ai/artifact/DY6HdqawWBH9uD7ew2gcEB): chỉ chủ
       * phòng, chỉ ở phòng chờ. Máy chiếm chỗ trong `maxPlayers` (4) như người.
       */
      case 'bot': {
        if (player.id !== this.room.hostId || this.room.status !== 'lobby') return;
        const level = BOT_LEVELS.includes(msg.level as BotLevel) ? msg.level as BotLevel : null;
        if (msg.op === 'add') {
          if (this.room.players.length >= ROOM_LIMITS.maxPlayers) return;
          const l = level ?? 'normal';
          this.room.players.push({
            id: this.maMayMoi(), name: BOT_SPECS[l].name, avatar: BOT_SPECS[l].avatar,
            token: crypto.randomUUID(), disconnectedAt: null, ready: true, may: l,
            // Máy cũng có ô màu quanh avatar như người (28.11.2026) — ưu tiên màu chưa ai trong phòng dùng
            mau: mauMay(`${l}${this.room.players.length}`, this.room.players.map((p) => p.mau)),
            doi: this.doiTrong()
          });
        } else {
          const may = this.room.players.find((p) => p.id === msg.id && p.may);
          if (!may) return;
          if (msg.op === 'remove') this.room.players = this.room.players.filter((p) => p !== may);
          else if (msg.op === 'set' && level) {
            may.may = level; may.name = BOT_SPECS[level].name; may.avatar = BOT_SPECS[level].avatar;
          } else return;
        }
        await this.save();
        this.broadcast({ t: 'room', room: this.roomInfo() });
        return;
      }

      /*
       * CHẾ ĐỘ ĐỒNG ĐỘI (docs/che-do-dong-doi.md) — hai gói tin MỚI, phòng thường không dùng tới.
       * Emoji vẫn CHAT CHUNG cả phòng (chủ dự án 14.11.2026: không cần kênh riêng cho đội).
       */
      case 'doi': {
        // ĐỔI SỐ ĐỘI: ai cũng tự đổi CỦA MÌNH; chủ phòng đổi được cả người khác và máy.
        // (`on` của bản 1.7 — bật/tắt "chế độ Đồng đội" — bỏ qua: không còn chế độ riêng.)
        if (this.room.status !== 'lobby') return;
        if (!msg.playerId || !DOI_IDS.includes(msg.doi as DoiId)) return;
        if (player.id !== this.room.hostId && msg.playerId !== player.id) return;
        const ai = this.room.players.find((p) => p.id === msg.playerId);
        if (!ai) return;
        ai.doi = msg.doi as DoiId;
        await this.save();
        this.broadcast({ t: 'room', room: this.roomInfo() });
        return;
      }

      case 'chi': {
        if (!this.game?.vanDoi || this.room.status !== 'playing') return;
        if (!Number.isInteger(msg.index) || msg.index < 0 || msg.index >= this.game.cards.length) return;
        if (!this.allowEmoji(player.id)) return;
        this.guiDongDoi(player.id, { t: 'chi', from: player.id, index: msg.index });
        return;
      }

      case 'emoji': {
        if (!(QUICK_EMOJIS as readonly string[]).includes(msg.emoji)) return;   // ON-08: danh sách đóng
        if (!this.allowEmoji(player.id)) return;   // vượt hạn mức thì nuốt êm
        this.broadcast({ t: 'emoji', from: player.id, emoji: msg.emoji as QuickEmoji });
        // máy trong phòng có thể đáp lại
        if (!player.may) this.nguoiGuiChat(player.id, tinhCuaEmojiNguoi(msg.emoji, { dangThua: this.dangThua(player.id) }));
        return;
      }

      case 'say': {
        // Câu nói nhanh: danh sách đóng + CHUNG hạn mức với emoji (một người không
        // spam được bằng cách xen kẽ hai kênh)
        if (!(QUICK_SAYS as readonly string[]).includes(msg.id)) return;
        if (!this.allowEmoji(player.id)) return;
        this.broadcast({ t: 'say', from: player.id, id: msg.id as QuickSay });
        // Máy đọc được vài câu (01.12.2026): «Chúc may mắn!», «GG!», «Ăn may» ngay sau khi máy ăn, «Làm ván nữa không?»…
        if (!player.may) this.nguoiGuiChat(player.id, tinhCuaCauNguoi(msg.id, { mayVuaAn: Date.now() - this.lucMayAn < BOT_CHAT_VUA_AN_MS }));
        return;
      }
    }
  }

  override async webSocketClose(ws: WebSocket): Promise<void> {
    await this.load();
    if (!this.room) return;
    const att = ws.deserializeAttachment() as Attachment | null;
    // Người xem đi: cập nhật chip người xem của cả phòng
    if (att?.xem) { this.broadcast({ t: 'room', room: this.roomInfo(ws) }); return; }
    const player = this.room.players.find((p) => p.id === att?.playerId);
    if (!player) return;
    // Socket khác của cùng người còn sống thì không tính là rớt mạng
    if (this.ctx.getWebSockets(player.id).some((s) => s !== ws)) return;

    if (this.room.status === 'lobby') {
      // GIỮ CHỖ, không gỡ ngay: LOBBY_HOLD_MS để họ nối lại, và quyền chủ phòng
      // ở nguyên chỗ cũ trong lúc đó.
      player.disconnectedAt = Date.now();
      // Máy (`may`) không tính là người còn ngồi — giống `conNguoiSong`; tính vào là phòng "chỉ còn máy" không bao giờ vắng (28.11.2026)
      if (!this.room.players.some((p) => !p.may && this.connected(p.id))) {
        // Không còn ai ĐANG kết nối: mã phòng vẫn phải sống để cái link vừa gửi
        // đi dùng được (xem EMPTY_LOBBY_MS). Alarm sẽ dọn nếu hết giờ vẫn vắng.
        // KHÔNG xoá players và KHÔNG bỏ hostId — người rớt còn hạn quay lại.
        this.room.emptyAt = Date.now();
        await this.save();
        await this.scheduleNext();
        return;
      }
    } else {
      player.disconnectedAt = Date.now();   // ON-07: có ROOM_LIMITS.reconnectMs để vào lại
      this.ghiLog(player, `socket đóng giữa ${this.room.status === 'playing' ? 'ván' : 'màn kết quả'} → mất kết nối, chờ vào lại`);
      this.nhipDongHoLuot();
    }
    /*
     * HẾT VÁN MÀ CẢ PHÒNG RA NGOÀI APP: GIỮ PHÒNG, không xoá (09.11.2026, chủ dự án: "thoát ra
     * app chat mà vào thấy phòng đã mất — hơi hụt hẫng"). Trước đây ván xong + 0 socket là dọn
     * phòng ngay — mà vừa xong ván thì cả hai hay cùng sang Zalo/Messenger nhắn nhau, iOS/Android
     * cắt socket khi app vào nền → mất phòng, phải tạo mã mới mời lại.
     * Nay: đưa phòng về PHÒNG CHỜ với đủ người (đang rớt), đánh dấu `emptyAt` — y luật phòng chờ
     * vắng: giữ mã EMPTY_LOBBY_MS (15 phút) cho người quay lại, alarm dọn nếu hết hạn vẫn vắng.
     */
    // Đếm TRỪ socket đang đóng: trong webSocketClose nó vẫn nằm trong getWebSockets()
    if (this.room.status === 'ended' && !this.ctx.getWebSockets().some((s) => s !== ws)) {
      await this.veLobby(this.room.players);
      if (!this.room) return;   // phòng thi đấu: `veLobby` GIẢI TÁN chứ không về phòng chờ — không còn gì để giữ hay hẹn
      this.room.emptyAt = Date.now();
      await this.save();
      await this.scheduleNext();
      return;
    }
    await this.save();
    this.broadcast({ t: 'room', room: this.roomInfo() });
    await this.scheduleNext();
  }

  /* ---------- đồng hồ của phòng ---------- */

  override async alarm(): Promise<void> {
    await this.load();
    const now = Date.now();

    // Phòng lập mà không ai vào: chưa từng có `room` thì đây là mẩu rác, xoá luôn
    if (!this.room) {
      const openedAt = (await this.ctx.storage.get<number>('openedAt')) ?? 0;
      if (openedAt && now - openedAt >= UNUSED_ROOM_MS) {
        await this.depPhong('expired');
        await this.ctx.storage.deleteAlarm();
      }
      return;
    }

    // Hết giờ chọn số thẻ → chốt (diễn hiệu ứng); diễn xong → đếm ngược vào ván
    if (this.chon && now >= this.chon.het) await (this.chon.ket ? this.vaoVanSauChot() : this.chotChon());

    // Thi đấu: hết hạn chờ mà chưa đủ người — có ≥ 2 thì chơi, còn 1 thì báo rồi giải tán
    if (this.room.thiDau && !this.room.thiDau.daChay && this.room.status === 'lobby' && now >= this.room.thiDau.han) {
      await this.batDauThiDau();
      if (this.room.status === 'lobby') {
        await this.dongThiDau();
        return;
      }
    }

    // Thi đấu, hết ván: đã quá hạn chờ người chưa bấm "Chơi lại" → vào ván với những người đã bấm
    if (this.room.thiDau?.henLai && this.room.status === 'ended' && now >= this.room.thiDau.henLai) {
      delete this.room.thiDau.henLai;
      const bam = this.room.players.filter((p) => this.connected(p.id) && this.againVotes.has(p.id));
      if (bam.length >= ROOM_LIMITS.minPlayers) {
        for (const p of this.room.players) {
          if (bam.includes(p)) continue;
          for (const sock of this.ctx.getWebSockets(p.id)) {
            this.send(sock, { t: 'closed', code: 'thiDau', message: 'Trận mới đã bắt đầu mà không có bạn.' });
            sock.close(4003, 'kicked');
          }
        }
        this.room.players = bam;
        this.againVotes.clear();
        for (const p of bam) p.ready = true;
        this.tdBatDau = now;
        this.ghiTd('td_choi_lai', { nguoi: bam.length, boNguoiIm: true });
        await this.batDauDemNguoc();
        return;
      }
    }

    // Tìm Thẻ: hết đếm ngược → lượt đầu; đang chơi → cho nhịp ván chạy tới bây giờ
    if (this.room.status === 'countdown' && this.tim && now >= (this.room.countdownEnd ?? 0)) {
      this.tim.batDau(now);
      this.room.status = 'playing';
      delete this.room.countdownEnd;
      await this.save();
      this.broadcast({ t: 'room', room: this.roomInfo() });
      this.broadcast({ t: 'tim', view: this.tim.view(now) });
    } else if (this.room.status === 'playing' && this.tim && this.tim.tick(now)) {
      await this.phatTim(now);
    }

    // Hết đếm ngược 5 giây → ván thực sự bắt đầu, đồng hồ lượt chạy
    if (this.room.status === 'countdown' && this.game && now >= (this.room.countdownEnd ?? 0)) {
      this.game.start(now);
      this.room.status = 'playing';
      delete this.room.countdownEnd;
      await this.save();
      this.broadcast({ t: 'room', room: this.roomInfo() });
      this.broadcast({ t: 'state', view: this.view() });
    }

    /*
     * MẤT MẠNG IM LẶNG NGOÀI VÁN (lobby / đã kết thúc): không có khối này thì
     * phòng có người "mất mạng im lặng" sống vĩnh viễn — xem IDLE_SILENT_MS.
     * Ngưỡng dài hơn hẳn trong ván vì ngoài ván không có gì gấp, mà đá oan một
     * người đang ngồi chờ ở phòng của chính họ thì tệ hơn là để phòng rác thêm
     * một phút.
     */
    // Lobby rỗng quá hạn: cái link đã hết cửa dùng, giờ mới xoá thật
    if (this.room.emptyAt && now - this.room.emptyAt >= EMPTY_LOBBY_MS) {
      await this.depPhong('empty');
      await this.ctx.storage.deleteAlarm();
      this.room = null;
      this.game = null; this.tim = null;
      return;
    }

    /*
     * PHÒNG CHỜ VẮNG HẲN: KHÔNG GỠ AI, chỉ hẹn giờ dọn — xem `datLaiHanGiuCho`.
     */
    if (this.room.status === 'lobby' && !this.conNguoiSong(now)) {
      if (!this.room.emptyAt) {
        this.room.emptyAt = now;
        await this.save();
      }
      await this.scheduleNext();
      return;
    }
    if (this.room.status === 'lobby' && this.room.emptyAt) {
      delete this.room.emptyAt;    // có người đang ngồi chờ: phòng không còn vắng
      await this.save();
    }

    /*
     * HẾT HẠN GIỮ CHỖ Ở LOBBY (LOBBY_HOLD_MS): giờ mới gỡ thật, và giờ mới
     * chuyển quyền chủ phòng. Trước khối này chạy, người rớt vẫn là chủ phòng.
     */
    if (this.room.status === 'lobby') {
      const truoc = this.room.players.length;
      this.room.players = this.room.players.filter(
        (p) => p.disconnectedAt === null || now - p.disconnectedAt < LOBBY_HOLD_MS
      );
      this.donMayNeuHetNguoi();
      if (this.room.players.length !== truoc) {
        if (!this.room.players.some((p) => p.id === this.room!.hostId)) {
          this.room.hostId = this.chuMoi();
        }
        if (!this.room.players.length) this.room.emptyAt = now;
        await this.save();
        this.broadcast({ t: 'room', room: this.roomInfo() });
      }
    }

    // Hết ván mà không còn ai kết nối (cả phòng sang app khác): về phòng chờ VẮNG, giữ mã
    // EMPTY_LOBBY_MS — KHÔNG để nhánh "im lặng quá IDLE_SILENT_MS" dưới đây xoá phòng
    // (xem chú thích ở webSocketClose, 09.11.2026).
    if (this.room.status === 'ended' && this.ctx.getWebSockets().length === 0) {
      await this.veLobby(this.room.players);
      if (!this.room) return;   // phòng thi đấu đã giải tán (xem `dongThiDau`)
      this.room.emptyAt = now;
      await this.save();
      await this.scheduleNext();
      return;
    }

    if (this.room.status === 'lobby' || this.room.status === 'ended') {
      const truoc = this.room.players.length;
      // `lastSeen` chưa có (vừa vào, chưa gửi tin nào) thì GIỮ: chưa có bằng
      // chứng gì để đá người ta ra.
      this.room.players = this.room.players.filter(
        (p) => !p.lastSeen || now - p.lastSeen <= IDLE_SILENT_MS
      );
      this.donMayNeuHetNguoi();
      if (this.room.players.length !== truoc) {
        if (!this.room.players.length) {
          if (this.room.status === 'lobby') {
            this.room.emptyAt = now;   // vẫn cho link sống thêm EMPTY_LOBBY_MS
            this.room.hostId = '';
            await this.save();
            await this.scheduleNext();
            return;
          }
          await this.depPhong('empty');
          await this.ctx.storage.deleteAlarm();
          this.room = null;
          this.game = null; this.tim = null;
          return;
        }
        // Chủ phòng im tiếng thì phải chuyển quyền, không thì không ai bấm được gì
        if (!this.room.players.some((p) => p.id === this.room!.hostId)) {
          this.room.hostId = this.chuMoi();
        }
        await this.save();
        this.broadcast({ t: 'room', room: this.roomInfo() });
      }
    }

    /*
     * MẤT MẠNG IM LẶNG: cắt TCP không sinh sự kiện close, nên chỉ dựa vào close
     * là server tưởng người đó vẫn đang chơi — đối thủ ngồi nhìn bàn im không
     * hiểu gì, và hạn xử thua không bao giờ chạy. Đã đo được đúng cảnh
     * này bằng hai trình duyệt và cắt mạng một bên.
     *
     * Client gửi `alive` mỗi 4 giây, nên quá SILENT_MS không thấy tin nào là
     * coi như mất kết nối. Mốc tính từ lần cuối thấy họ, không phải từ bây giờ.
     */
    if (this.room.status === 'playing') {
      let doi = false;
      for (const p of this.room.players) {
        if (p.disconnectedAt !== null) continue;
        const seen = p.lastSeen ?? 0;
        if (seen && now - seen > SILENT_MS) {
          p.disconnectedAt = seen; doi = true;
          this.ghiLog(p, `im ${Math.round((now - seen) / 1000)}s, socket vẫn mở → coi là MẤT KẾT NỐI (người khác thấy "mất kết nối — chờ…")`);
        }
      }
      if (doi) {
        this.nhipDongHoLuot();
        await this.save();
        this.broadcast({ t: 'room', room: this.roomInfo() });
        if (this.game) this.broadcast({ t: 'state', view: this.view() });
      }
    }

    /*
     * TÌM THẺ: người mất kết nối quá `reconnectMs` thì GỠ khỏi phòng (như xử thua ở ghép cặp) — ván vẫn chạy cho người còn
     * lại; hết NGƯỜI THẬT (chỉ còn máy) thì đóng phòng, không để một mình máy chơi tiếp mãi trên danh sách phòng
     * (27.11.2026, chủ dự án thoát giữa ván vào lại thấy phòng vẫn "đang chơi").
     */
    if (this.tim && this.room.status === 'playing') {
      let doi = false;
      for (const p of [...this.room.players]) {
        if (p.disconnectedAt !== null && now - p.disconnectedAt >= ROOM_LIMITS.reconnectMs) {
          this.ghiLog(p, `Tìm Thẻ: gỡ — mất kết nối quá ${Math.round(ROOM_LIMITS.reconnectMs / 1000)}s`);
          this.removePlayer(p.id); doi = true;
        }
      }
      if (doi && !this.room.players.length) {
        await this.depPhong('empty');
        await this.ctx.storage.deleteAlarm();
        this.room = null; this.game = null; this.tim = null;
        return;
      }
      if (doi) { await this.save(); this.broadcast({ t: 'room', room: this.roomInfo() }); }
    }

    // Xử thua người rớt mạng quá hạn (ON-07)
    if (this.game && this.room.status === 'playing') {
      for (const p of this.room.players) {
        if (p.disconnectedAt !== null && now - p.disconnectedAt >= ROOM_LIMITS.reconnectMs) {
          this.ghiLog(p, `XỬ THUA — mất kết nối quá ${Math.round(ROOM_LIMITS.reconnectMs / 1000)}s`);
          p.disconnectedAt = null;
          const events = this.xuThua(p.id, now);
          this.removePlayer(p.id);
          await this.afterEvents(events, false);
          this.broadcast({ t: 'room', room: this.roomInfo() });
        }
      }
      // Đồng hồ lượt theo kịp trạng thái kết nối TRƯỚC khi tick xử hết giờ.
      // Đổi trạng thái thì BÁO NGAY: không có tin này, máy đối phương vẫn đếm
      // lùi theo mốc cũ rồi giật ngược lên khi view sau tới.
      if (this.nhipDongHoLuot()) this.broadcast({ t: 'state', view: this.view() });
      // Úp lại thẻ sai / hết giờ
      const events = this.game.tick(now);
      if (events.length) await this.afterEvents(events, false);
      await this.diMay(now);
    }

    await this.save();
    await this.scheduleNext();
  }

  /** Một alarm duy nhất = mốc gần nhất trong: úp thẻ, hạn vào lại, hết giờ. */
  private async scheduleNext(): Promise<void> {
    const marks: number[] = [];
    const now = Date.now();
    if (this.room?.thiDau?.henLai && this.room.status === 'ended') marks.push(this.room.thiDau.henLai);
    if (this.room?.status === 'countdown' && this.room.countdownEnd) marks.push(this.room.countdownEnd);
    if (this.room?.status === 'playing' && this.game && !this.game.finished) {
      if (this.game.locked) marks.push(now + (this.game.config.flipBackMs ?? 1000));
      /*
       * HẾT HÉ MỞ CẢ BÀN (Chớp nhoáng, và thẻ Mắt thần ở mọi chế độ).
       *
       * Thiếu mốc này là bàn nằm mở tới khi một alarm KHÁC tình cờ nổ: lúc hé
       * mở, `flip()` bị chặn (status = 'peeking') nên không nước đi nào làm
       * engine nhích, và không có gì khác đánh thức DO. Đo được trên wrangler:
       * bàn 6 thẻ đáng hé 3,6 giây thì nằm mở 15,5 giây — hơn bốn lần.
       */
      if (this.game.revealUntil > 0) marks.push(this.game.revealUntil + 50);
      // Đồng hồ 30 giây mỗi lượt: hết hạn thì alarm đánh thức để chuyển lượt.
      // Đang TẠM DỪNG (người đi mất kết nối) thì đừng hẹn: mốc cũ đã trôi qua,
      // hẹn nó chỉ làm alarm nổ liên tục mà chẳng có gì để xử.
      if (this.game.turnDeadline && !this.game.turnPausedAt) {
        marks.push(this.game.turnDeadline + 50);
      } else if (this.game.turnPausedAt) {
        // ĐANG DỪNG: vẫn phải hẹn, ở mốc HẾT TRẦN (TURN_PAUSE_CAP_MS). Việc
        // dừng dựa vào nhịp sống của client, mà client có thể câm hẳn — không
        // có mốc này thì không gì đánh thức DO nữa và ván treo thật.
        const conDuoc = Math.max(0, TURN_PAUSE_CAP_MS - this.game.turnPausedMs);
        // Hết trần thì đồng hồ chạy tiếp, nên hạn thật lùi đúng bằng quota còn lại.
        marks.push(this.game.turnDeadline + conDuoc + 50);
      }
      const left = this.game.timeLeft(now);
      if (left !== null) marks.push(now + left * 1000 + 50);
      const hen = this.henMay(now);
      if (hen) marks.push(hen);
      for (const p of this.room.players) {
        if (p.disconnectedAt !== null) marks.push(p.disconnectedAt + ROOM_LIMITS.reconnectMs);
        /*
         * Mốc dừng đồng hồ lượt của NGƯỜI ĐANG ĐI: không có nó thì chẳng gì
         * đánh thức DO trong lúc họ nghẽn mạng, và đồng hồ chạy tới hết lượt.
         *
         * HAI ĐIỀU KIỆN, thiếu cái nào cũng thành lỗi thật:
         *  - `> now`: mốc trong QUÁ KHỨ làm alarm nổ lại ngay lập tức, mà điều
         *    kiện sinh ra nó thì không tự hết — alarm quay vòng và nuốt luôn
         *    những mốc khác. Đo được: bàn Chớp nhoáng nằm hé mở 10,9 giây thay
         *    vì 3,6 vì mốc hé mở không bao giờ tới lượt.
         *  - đã dừng rồi thì thôi: dừng xong không còn gì để làm cho tới khi
         *    người đó lên tiếng, mà lúc họ lên tiếng thì `webSocketMessage` cho
         *    đồng hồ chạy lại ngay, không cần alarm nào.
         */
        const dangLat = this.game?.vanDoi ? this.nguoiDangPhaiLat() : this.game?.current?.id;
        if (p.id === dangLat) {
          const moc = (p.lastSeen ?? 0) + LAG_MS + 200;
          if (p.lastSeen && moc > now && !this.game?.turnPausedAt) marks.push(moc);
        }
        // Cả mốc phát hiện mất mạng im lặng: không có nó thì alarm không bao
        // giờ thức đúng lúc để nhận ra người kia đã đi. Cùng lý do trên, mốc
        // quá khứ làm alarm quay vòng nên phải lọc.
        if (p.lastSeen && p.lastSeen + SILENT_MS + 500 > now) {
          marks.push(p.lastSeen + SILENT_MS + 500);
        }
      }
    }
    // Ngoài ván cũng phải có alarm: đây là thứ duy nhất phát hiện được người
    // "mất mạng im lặng" ở lobby. Trước đây chỗ này rơi vào nhánh deleteAlarm()
    // nên phòng chết không ai dọn.
    // Phòng chờ vắng hẳn thì không gỡ ai (xem `datLaiHanGiuCho`), nên mốc gỡ người
    // không được hẹn: chúng nằm trong QUÁ KHỨ, hẹn vào là alarm nổ quay vòng.
    const vang = this.room?.status === 'lobby' && !this.conNguoiSong(now);
    if ((this.room?.status === 'lobby' && !vang) || this.room?.status === 'ended') {
      for (const p of this.room.players) {
        if (p.lastSeen) marks.push(p.lastSeen + IDLE_SILENT_MS + 500);
        // Hết hạn giữ chỗ ở lobby: thiếu mốc này thì người rớt nằm lại phòng tới
        // khi một alarm KHÁC tình cờ nổ, và quyền chủ phòng treo theo.
        if (this.room.status === 'lobby' && p.disconnectedAt !== null) {
          marks.push(p.disconnectedAt + LOBBY_HOLD_MS + 500);
        }
      }
    }
    // Phòng rỗng: không có mốc này thì nó không bao giờ bị dọn
    if (this.room?.status === 'lobby' && this.room.emptyAt) {
      marks.push(this.room.emptyAt + EMPTY_LOBBY_MS + 500);
    }
    if (this.chon) marks.push(this.chon.het);
    if (this.room?.status === 'playing' && this.tim) {
      const h = this.tim.henKe(now); if (h) marks.push(h);
      for (const p of this.room.players) if (p.disconnectedAt !== null) marks.push(p.disconnectedAt + ROOM_LIMITS.reconnectMs);
    }
    /*
     * LƯỚI AN TOÀN (28.11.2026): phòng chờ / đã kết thúc KHÔNG BAO GIỜ được nằm không có alarm. Server Mỹ gom ~28 phòng ma
     * sống tới 45 ngày — tất cả `alarm_at` rỗng: phòng chờ chỉ còn máy (`connected()` tính máy là có mặt nên không đặt
     * `emptyAt`, còn `vang` lại bỏ qua máy nên không hẹn mốc nào), người chưa từng gửi `alive` (không `lastSeen`), phòng
     * `ended` đã hết người. Thiếu mốc nào thì cứ KIEM_TRA_MS thức một lần — các nhánh trong `alarm()` tự dọn đúng luật.
     * Mốc luôn ở TƯƠNG LAI nên không thể quay vòng như vụ thi đấu 22.11.
     */
    if (!marks.length && (this.room?.status === 'lobby' || this.room?.status === 'ended')) marks.push(now + KIEM_TRA_MS);
    if (marks.length) await this.ctx.storage.setAlarm(Math.min(...marks));
    else await this.ctx.storage.deleteAlarm();
  }

  /* ---------- trợ giúp ---------- */

  /**
   * Dựng ván và bắt đầu đếm ngược. MỘT chỗ cho cả "Bắt đầu" ở phòng chờ lẫn
   * "Chơi lại" khi mọi người đã bấm — bản cũ của "Chơi lại" chỉ đưa cả phòng
   * về phòng chờ rồi bắt bấm Sẵn sàng thêm lần nữa, nên hai người cùng bấm mà
   * không thấy ván nào bắt đầu (chủ dự án báo 11.10.2026).
   */
  private tdBatDau = 0;
  private ghiTd(kind: string, data: Record<string, unknown>): void {
    try { this.env?.TD_GHI?.(kind, { ...data, phong: this.room?.code }); } catch { /* thống kê hỏng không được làm hỏng ván */ }
  }

  /** Giải tán phòng thi đấu: báo từng máy (client đưa về trang chủ kèm một dòng), đóng socket, dọn phòng. */
  private async dongThiDau(): Promise<void> {
    this.broadcast({ t: 'closed', code: 'thiDau', message: 'Trận đã kết thúc vì không đủ người.' });
    for (const sock of this.ctx.getWebSockets()) sock.close(4002, 'room-cancelled');
    await this.depPhong('cancelled');
    await this.ctx.storage.deleteAlarm();
    /*
     * PHÒNG ĐÃ CHẾT thì bỏ luôn khỏi bộ nhớ (22.11.2026). Thiếu hai dòng này, nơi gọi `veLobby()` chạy tiếp như thể phòng
     * vừa về phòng chờ: đặt `emptyAt`, rồi `scheduleNext()` hẹn mốc "im lặng" cho một phòng `ended` không còn ai. Tới mốc,
     * alarm lại thấy "hết ván, 0 socket" → giải tán lần nữa → hẹn lại đúng mốc ĐÃ QUA → alarm nổ mỗi ~1 ms, mãi mãi.
     * Đo trên server Mỹ: một trận thi đấu có người bỏ rồi người kia thoát app làm Node ăn ~26% CPU suốt 7 giờ, tới khi
     * khởi động lại (phòng ma không nằm trong MySQL nên không dựng lại).
     */
    this.room = null;
    this.game = null; this.tim = null;
  }

  /** Phòng thi đấu tự mở ván với những người ĐANG kết nối (≥ 2); thiếu thì để nguyên phòng chờ. */
  private async batDauThiDau(): Promise<void> {
    if (!this.room?.thiDau || this.room.status !== 'lobby') return;
    const coMat = this.room.players.filter((p) => this.connected(p.id));
    if (coMat.length < ROOM_LIMITS.minPlayers) return;
    this.room.players = coMat;
    for (const p of coMat) p.ready = true;
    this.room.thiDau.daChay = true;
    this.againVotes.clear();
    await this.batDauDemNguoc();
    this.tdBatDau = Date.now();
    this.ghiTd('td_van', { viec: 'batDau', nguoi: coMat.length, the: this.game ? this.game.cards.length : 0, lan: 1 });
  }

/**
   * MỞ LƯỢT CHỌN SỐ THẺ thay cho việc đếm ngược ngay (chủ phòng bấm Bắt đầu / cả phòng bấm Chơi lại). Phòng GIỮ NGUYÊN trạng
   * thái (`lobby` / `ended`) trong `CHON_THE_MS` — app cũ không biết `RoomInfo.chon` chỉ thấy nút "Đang mở ván…" lâu thêm tối đa 10 giây
   * rồi vào đếm ngược như mọi khi, với số thẻ cả phòng đã chốt. Phòng thi đấu bỏ qua bước này (bàn do sảnh chốt).
   */
  private async moChonThe(): Promise<void> {
    if (!this.room) return;
    if (this.room.thiDau || !CHON_THE_BAT) { await this.batDauDemNguoc(); return; }
    const now = Date.now();
    this.chon = this.room.config.kieu === 'tim'
      // Tìm Thẻ: số thẻ ±1 bậc quanh số chủ phòng đặt (chủ dự án 27.11.2026 — như ghép cặp); độ khó KHÔNG biểu quyết
      ? { id: now, het: now + CHON_THE_MS, ds: luaChonSoThe(timSoTheHopLe(this.room.config.timSoThe), TIM_THE_SO_THE), phieu: new Map(), tim: true }
      : { id: now, het: now + CHON_THE_MS, ds: luaChonSoThe(pairsForLevel(this.room.config.level) * 2, BAC_THE), phieu: new Map() };
    await this.save();
    this.broadcast({ t: 'room', room: this.roomInfo() });
    await this.scheduleNext();
  }

  /**
   * CHỐT số thẻ theo phiếu (engine `ketQuaChon`) rồi DIỄN HIỆU ỨNG (24.11.2026, mockup duyệt
   * https://claude.ai/artifact/BxHdozRXetLMa9Wz27c7g7): bỏ ô ít phiếu, hoà thì nháy bốc thăm, còn một ô ở giữa. Server bốc số
   * NGAY lúc chốt, gửi `chon.ket` để mọi máy diễn cùng một kết quả, rồi chờ đúng `lichChot().tong` mới đếm ngược
   * (`vaoVanSauChot`). App cũ không biết `ket` → chỉ thấy "Đang mở ván…" lâu thêm vài giây.
   */
  private async chotChon(): Promise<void> {
    const c = this.chon;
    if (!c || c.ket || !this.room) return;
    if (!this.duNguoiVaoVan()) { this.chon = null; this.broadcast({ t: 'room', room: this.roomInfo() }); await this.scheduleNext(); return; }
    const tim = !!c.tim;
    const hienTai = tim ? timSoTheHopLe(this.room.config.timSoThe) : pairsForLevel(this.room.config.level) * 2;
    const conO = (id: string) => this.room!.players.some((p) => p.id === id);
    const phieu = [...c.phieu].filter(([id]) => conO(id)).map(([, the]) => the);
    c.ket = ketQuaChon(phieu, c.ds, hienTai, Math.random);
    if (c.kho) {
      // Độ khó: cùng luật số thẻ — đông phiếu thắng, hoà thì bốc, không ai chọn thì giữ lần trước (dùng chỉ số 0..2)
      const ds = TIM_THE_DO_KHO.map((_, i) => i);
      const pk = [...c.kho.phieu].filter(([id]) => conO(id)).map(([, k]) => TIM_THE_DO_KHO.indexOf(k));
      const cu = Math.max(0, TIM_THE_DO_KHO.indexOf(this.room.config.timDoKho ?? 'vua'));
      c.kho.ket = TIM_THE_DO_KHO[chotSoThe(pk, ds, cu, Math.random)] ?? 'vua';
    }
    c.het = Date.now() + lichChot(c.ds, c.ket).tong;
    this.broadcast({ t: 'room', room: this.roomInfo() });
    await this.scheduleNext();
  }

  /** Diễn xong hiệu ứng chốt → đặt số thẻ đã chốt rồi đếm ngược vào ván. Trong lúc diễn mà thiếu người / thiếu đội thì thôi. */
  private async vaoVanSauChot(): Promise<void> {
    const c = this.chon;
    if (!c?.ket || !this.room) return;
    this.chon = null;
    if (!this.duNguoiVaoVan()) { this.broadcast({ t: 'room', room: this.roomInfo() }); await this.scheduleNext(); return; }
    if (c.tim) {
      this.room.config.timSoThe = c.ket.the;
      if (c.kho?.ket) this.room.config.timDoKho = c.kho.ket;
    } else {
      const ban = c.ket.the !== pairsForLevel(this.room.config.level) * 2 ? BOARD_SIZES.find((b) => b.pairs * 2 === c.ket!.the) : undefined;
      if (ban) this.room.config.level = ban.level;
    }
    await this.batDauDemNguoc();
  }

  private duNguoiVaoVan(): boolean {
    if (!this.room) return false;
    const coMat = this.room.players.filter((p) => this.connected(p.id));
    return (this.room.status === 'lobby' || this.room.status === 'ended')
      && coMat.length >= ROOM_LIMITS.minPlayers && this.duDoi(this.room.players);
  }

    private async batDauDemNguoc(): Promise<void> {
    if (!this.room) return;
    // TÌM THẺ: không có "người đi đầu" — dựng ván rồi đếm ngược y như ghép cặp
    if (this.room.config.kieu === 'tim') {
      this.prepareTim();
      this.room.status = 'countdown';
      this.room.countdownEnd = Date.now() + ROOM_LIMITS.countdownMs;
      await this.save();
      this.broadcast({ t: 'room', room: this.roomInfo() });
      this.broadcast({ t: 'countdown', endsInMs: this.room.countdownEnd - Date.now(), firstId: '', firstName: '' });
      await this.ctx.storage.setAlarm(this.room.countdownEnd);
      return;
    }
    // Dựng ván (thứ tự đi XOAY VÒNG, xem prepareGame) nhưng CHƯA chạy — đếm ngược
    // (ROOM_LIMITS.countdownMs) để người đi đầu không bị động
    this.tim = null;
    this.prepareGame();
    // Đầu ván: tái đấu (trong phòng), luật khó, bàn to/nhỏ, chào hoặc hô đếm ngược — mỗi máy rút một lần (engine `chonLoiLo`)
    vanMoiBotChat(this.botChatNho);
    if (this.henSauVan) { clearTimeout(this.henSauVan); this.henSauVan = null; }
    this.lucMayAn = 0;
    {
      const g = this.game!;
      this.mayChatLo([...nhoDauVan(this.botChatNguoi, this.mayTrongPhong(), Date.now()), ...tinhDauVan({
        soLa: g.cards.filter((c) => !c.blank).length,
        luatKho: (g.config.specialRate ?? 0) > 0 || ((g.config.peekMs ?? 0) > 0 && g.config.mode !== 'peek'),
        khuya: false   // server không biết múi giờ người chơi
      }, Math.random)]);
    }
    this.room.status = 'countdown';
    this.room.countdownEnd = Date.now() + ROOM_LIMITS.countdownMs;
    await this.save();
    const first = this.game!.current;
    this.broadcast({ t: 'room', room: this.roomInfo() });
    this.broadcast({ t: 'state', view: this.view() });
    this.broadcast({
      // PHẢI suy từ countdownEnd, đừng viết số: viết cứng 5000 trong khi hạn
      // thật là 3 giây làm client hiện "5" rồi nhảy thẳng xuống "3" — đúng
      // lỗi đã bị phản ánh, và không test nào bắt được vì hai chỗ đọc hai số.
      t: 'countdown',
      endsInMs: this.room.countdownEnd - Date.now(),
      firstId: first.id, firstName: first.name
    });
    await this.ctx.storage.setAlarm(this.room.countdownEnd);
  }

  /**
   * Có người rời / bị mời ra TRONG LÚC ĐẾM NGƯỢC. Ván đã dựng sẵn với người đó,
   * mà `forfeit` chỉ chạy khi status 'playing' — bản cũ để lại một người "ma"
   * trong ván: tới lượt họ thì đồng hồ dừng (không thấy họ trong phòng) tới 5
   * phút, mỗi lượt một lần; bàn 2 người thì không bao giờ kết thúc. Dựng lại ván
   * với những người còn lại (đếm lại từ đầu), không đủ người thì về phòng chờ.
   */
  private async demNguocThieuNguoi(): Promise<void> {
    if (!this.room) return;
    if (this.room.players.length >= ROOM_LIMITS.minPlayers
        && this.duDoi(this.room.players)) {
      await this.batDauDemNguoc();
      return;
    }
    delete this.room.countdownEnd;
    await this.veLobby(this.room.players);
  }

  /** Biểu tượng của phòng: mọi theme đã chọn (loại trùng); không chọn gì thì mọi theme MIỄN PHÍ server có. */
  private bieuTuongPhong(): string[] {
    const room = this.room!;
    const symbols = [...new Set(room.config.themeIds.flatMap((id) => THEME_SYMBOLS[themeMoi(id)] ?? []))];
    if (!symbols.length) {
      symbols.push(...new Set(Object.entries(THEME_SYMBOLS).filter(([id]) => !THEME_PREMIUM.has(id)).flatMap(([, s]) => s)));
    }
    return symbols;
  }

  /** Dựng ván Tìm Thẻ với mọi người trong phòng (máy chạy ở server qua `PhongTimThe`). Bỏ ván ghép cặp cũ khỏi kho. */
  private prepareTim(): void {
    const room = this.room!;
    let hinh = this.bieuTuongPhong();
    const soThe = timSoTheHopLe(room.config.timSoThe);
    // Bộ thẻ ít hơn số thẻ cần (khác nhau) thì trộn mọi theme miễn phí
    if (hinh.length < soThe) hinh = [...new Set([...hinh, ...Object.entries(THEME_SYMBOLS).filter(([id]) => !THEME_PREMIUM.has(id)).flatMap(([, s]) => s)])];
    this.tim = new PhongTimThe(
      { soThe, doKho: room.config.timDoKho ?? 'vua' },
      room.players.map((p) => ({ id: p.id, ten: p.name, ...(p.may ? { may: p.may } : {}) })),
      hinh,
      crypto.getRandomValues(new Uint32Array(1))[0]!,
      (room.soVan ?? 0) + 1
    );
    this.game = null;
    void this.ctx.storage.delete('game');
  }

  /** Mọi người thật đang nối đã bỏ đủ phiếu (Tìm Thẻ: cả số thẻ lẫn độ khó). */
  private duPhieu(): boolean {
    const c = this.chon;
    if (!c || !this.room) return false;
    const can = this.room.players.filter((p) => !p.may && this.connected(p.id));
    return can.length > 0 && can.every((p) => c.phieu.has(p.id) && (!c.kho || c.kho.phieu.has(p.id)));
  }

  /** Phát trạng thái Tìm Thẻ; ván vừa xong thì chốt phòng (tỷ số loạt) rồi phát cả phòng. */
  private async phatTim(now: number): Promise<void> {
    const v = this.tim;
    if (!v || !this.room) return;
    if (v.xong && this.room.status === 'playing') {
      this.room.status = 'ended';
      this.room.soVan = (this.room.soVan ?? 0) + 1;
      const hang = v.xepHang();
      // Tỷ số loạt: người nhất ĐỘC NHẤT được +1, đồng hạng nhất thì không ai
      if (hang[0] && hang.filter((h) => h.hang === 1).length === 1) {
        const p = this.room.players.find((x) => x.id === hang[0]!.id);
        if (p) p.thang = (p.thang ?? 0) + 1;
      }
      await this.save();
      this.broadcast({ t: 'tim', view: v.view(now) });
      this.broadcast({ t: 'room', room: this.roomInfo() });
    } else {
      this.broadcast({ t: 'tim', view: v.view(now) });
    }
    await this.scheduleNext();
  }

  private prepareGame(): void {
    const room = this.room!;
    // Trộn biểu tượng của mọi theme đã chọn (loại trùng)
    const symbols = [...new Set(
      // themeMoi: phòng lưu từ trước 04.11.2026 còn giữ id theme cũ
      room.config.themeIds.flatMap((id) => THEME_SYMBOLS[themeMoi(id)] ?? [])
    )];
    // themeIds rỗng (phòng tạo nhanh, chưa qua wizard) → dùng mọi theme MIỄN PHÍ
    // server có, thay vì tụt về một bộ duy nhất (premium thì chủ phòng phải tự chọn)
    if (!symbols.length) {
      symbols.push(...new Set(Object.entries(THEME_SYMBOLS).filter(([id]) => !THEME_PREMIUM.has(id)).flatMap(([, s]) => s)));
    }
    // Seed sinh tại server — client không bao giờ biết trước bàn thẻ (NF-04)
    const seed = seedFrom(crypto.getRandomValues(new Uint32Array(1))[0]!);
    // Lọc lại lần nữa ngay trước khi dựng ván: bản lưu trong storage có thể là
    // của bản cũ (chưa có `options`) hoặc đã bị sửa ở đâu đó.
    /*
     * XOAY VÒNG NGƯỜI ĐI ĐẦU: giữ thứ tự VÀO PHÒNG, ván sau bắt đầu từ người
     * ngay sau người đi đầu ván trước. Ván đầu (chưa có ai) thì bốc ngẫu nhiên
     * — chủ phòng không mặc nhiên đi trước. Tắt `shufflePlayers` của engine:
     * nó xáo lại mỗi ván và chính là thứ khiến lượt đầu "ngẫu nhiên mãi".
     */
    // ĐỒNG ĐỘI: "người chơi" của engine là ĐỘI (thành viên theo thứ tự vào phòng)
    // Không ai chung đội → ván THƯỜNG y như trước (mỗi người một `Player`, không cờ nào bật).
    const ghep = this.coDoiGhep(room.players);
    const nguoiChoi: PlayerInit[] = ghep
      ? DOI_IDS.filter((d) => room.players.some((p) => p.doi === d)).map((d) => {
        const tv = room.players.filter((p) => p.doi === d);
        return { id: `doi-${d}`, name: tv.map((p) => p.name).join(' & '), avatar: tv[0]?.avatar, thanhVien: tv.map((p) => p.id) };
      })
      : room.players.map((p) => ({ id: p.id, name: p.name, avatar: p.avatar }));
    const xoay = xoayNguoiDau(
      nguoiChoi,
      room.nguoiDauTruoc,
      crypto.getRandomValues(new Uint32Array(1))[0]! / 2 ** 32
    );
    room.nguoiDauTruoc = xoay[0]?.id;
    const cfg = configFromOptions({
      options: sanitizeOptions(room.config.options),
      level: room.config.level,
      symbols,
      seed,
      players: xoay
    });
    cfg.shufflePlayers = false;
    if (ghep) cfg.teamTurn = true;   // đội theo lượt: một người lật cả hai lá, đồng hồ y ván thường
    this.game = new MemoryGame(cfg);
    this.botMems.clear();
    this.botHen = 0;
    this.botChatDoi = new TheoDoiBotChat();
    if ((cfg.peekMs ?? 0) > 0) this.botChatDoi.loHet(this.game.cards.length);
  }

  /** Phát sự kiện + view mới cho cả phòng, cập nhật trạng thái phòng nếu ván xong. */
  private async afterEvents(events: GameEvent[], save = true): Promise<void> {
    if (!events.length || !this.game || !this.room) return;
    const het = events.find((e) => e.type === 'end');
    if (het && het.type === 'end') {
      this.room.status = 'ended';
      // TỶ SỐ LOẠT: cùng luật với client cũ — người đứng đầu bảng được +1, hoà thì không ai
      this.room.soVan = (this.room.soVan ?? 0) + 1;
      // Ván ĐỒNG ĐỘI: người đứng đầu là ĐỘI (`doi-1`) — cộng cho từng thành viên (01.12.2026: trước tra `doi-1` trong
      // room.players hụt → đội thắng giữ 0, bảng kết quả cuộn "-1 → 0"). Xem engine `nguoiThangLoat`.
      for (const id of nguoiThangLoat(het.summary.ranking, isDraw(het.summary.ranking))) {
        const p = this.room.players.find((x) => x.id === id);
        if (p) p.thang = (p.thang ?? 0) + 1;
      }
      if (this.room.thiDau) this.ghiTd('td_van', { viec: 'xong', nguoi: this.room.players.length, giay: Math.round((Date.now() - (this.tdBatDau || Date.now())) / 1000), roi: this.game.players.filter((p) => p.forfeited).length });
    }
    this.quanSatMay();   // máy NHÌN mọi lá vừa mở (của cả người lẫn máy) — như người ngồi cùng bàn
    this.ngheMay(events);
    if (save) await this.save();
    this.broadcast({ t: 'events', events: publicEvents(this.game, events), view: this.view() });
    if (this.room.status === 'ended') this.broadcast({ t: 'room', room: this.roomInfo() });
    if (save) await this.scheduleNext();
  }

  /**
   * Đồng hồ lượt phải ĐỨNG khi người đang đi mất kết nối.
   *
   * Mất mạng không phải lỗi của người chơi — trước đây `turnDeadline` là mốc
   * tuyệt đối nên rớt sóng vài giây là mất trắng lượt, quay lại đã sang lượt
   * người khác. Gọi ở MỘT chỗ (`nhipDongHoLuot`) và gọi từ mọi lối có thể đổi
   * trạng thái kết nối, chứ đừng rải logic ra từng chỗ — rải ra là có ngày
   * thêm một lối mà quên.
   *
   * KHÔNG sợ dừng vô hạn: hạn giữ chỗ `ROOM_LIMITS.reconnectMs` vẫn chạy độc
   * lập, quá hạn thì người đó bị xử thua và lượt sang người khác — và
   * `TURN_PAUSE_CAP_MS` nay neo đúng vào con số đó, nên ván ĐÓNG BĂNG suốt thời
   * gian người kia còn giữ chỗ, không mất lượt oan ở giây thứ 30 nữa.
   */
  /**
   * LOG SỰ CỐ KẾT NỐI (18.11.2026) — chung cho Node (kubectl logs) và Cloudflare (wrangler tail).
   * Người chơi ghi bằng 6 ký tự đầu `clientId` — CÙNG nhãn `cid` của dòng `[ws]` ở bản Node, để
   * ghép. KHÔNG ghi tên. Dòng `[phòng]` nói chuyện server QUYẾT ĐỊNH (coi là mất kết nối, dừng đồng
   * hồ, xử thua); dòng `[ws]` nói chuyện socket (vào/ra/mã đóng).
   */
  private ghiLog(p: RoomPlayer | undefined, viec: string): void {
    console.log(`[phòng] ${this.room?.code ?? '?'} ${(p?.clientId ?? p?.id ?? '?').slice(0, 6)} ${viec}`);
  }

  private nhipDongHoLuot(): boolean {
    if (!this.game || !this.room || this.room.status !== 'playing') return false;
    // ĐỒNG ĐỘI: đồng hồ theo NGƯỜI PHẢI LẬT LÁ NÀY; họ rớt mà đồng đội còn đó thì đồng đội lật thay
    // (`duocLat`) nên đồng hồ KHÔNG dừng — lấy người còn kết nối trong đội làm mốc.
    const dangDi = this.game.vanDoi ? this.nguoiDangPhaiLat() : this.game.current?.id;
    if (!dangDi) return false;
    const truoc = this.game.turnDangDung();
    const now = Date.now();
    const p = this.room.players.find((x) => x.id === dangDi);
    // KHÔNG dùng `connected()`: nó chỉ đổi khi socket đóng hẳn hoặc im 20 giây,
    // mà lượt chỉ dài 15 giây — xem LAG_MS.
    const nghen = !p || p.disconnectedAt !== null
      || (p.lastSeen ? now - p.lastSeen > LAG_MS : false);
    if (nghen) this.game.tamDungLuot(now);
    else this.game.chayTiepLuot(now);
    const doi = this.game.turnDangDung() !== truoc;
    if (doi) {
      this.ghiLog(p, nghen
        ? `đồng hồ lượt DỪNG — ${p?.disconnectedAt !== null ? 'mất kết nối' : `im ${((now - (p?.lastSeen ?? now)) / 1000).toFixed(1)}s`}`
        : 'đồng hồ lượt chạy lại');
    }
    return doi;
  }

  /* ---------- máy chơi cùng ---------- */

  private nguoiThat(): RoomPlayer[] {
    return this.room?.players.filter((p) => !p.may) ?? [];
  }

  /** Chủ phòng mới khi chủ cũ đi: NGƯỜI THẬT đầu tiên — máy không bấm được gì. */
  private chuMoi(): string {
    if (this.room?.thiDau) return '';   // phòng thi đấu không bao giờ có chủ
    return this.nguoiThat()[0]?.id ?? '';
  }

  /** Hết người thật thì máy cũng đi: phòng chỉ còn máy là phòng rỗng (để luật dọn phòng chạy). */
  private donMayNeuHetNguoi(): void {
    if (this.room && this.room.players.length && !this.nguoiThat().length) this.room.players = [];
  }

  /** `bot`, `bot2`, `bot3` — client nhận ra máy qua dạng mã này (`laBotId`). */
  private maMayMoi(): string {
    for (let k = 0; ; k++) {
      const id = k === 0 ? 'bot' : `bot${k + 1}`;
      if (!this.room!.players.some((p) => p.id === id)) return id;
    }
  }

  /** Mọi máy ghi bàn hiện tại vào ký ức riêng (view công khai — không thấy lá úp, NF-04). */
  private quanSatMay(): void {
    if (!this.game || !this.room?.players.some((p) => p.may)) return;
    const v = publicView(this.game, Date.now(), () => true);
    for (const p of this.room.players) {
      if (!p.may) continue;
      let m = this.botMems.get(p.id);
      if (!m) this.botMems.set(p.id, m = createBotMemory());
      observe(m, v, p.may);
    }
  }

  /** Mốc máy đang tới lượt sẽ lật; null = không phải lượt máy / bàn đang khoá chờ úp. */
  private henMay(now: number): number | null {
    const g = this.game;
    const p = g && this.room?.status === 'playing' && !g.finished
      ? this.room.players.find((x) => x.id === (g.vanDoi ? g.nguoiLat() : g.current.id)) : undefined;
    if (!g || !p?.may || g.locked) { if (!p?.may) this.botHen = 0; return null; }
    if (!this.botHen || this.botHenCho !== p.id) {
      const conLai = g.cards.filter((c) => !c.blank && !g.isMatched(c.index)).length;
      this.botHen = now + botThinkMs(p.may, this.botRandom, { cardsLeft: conLai, closing: g.selection.length === 1 });
      this.botHenCho = p.id;
    }
    return this.botHen;
  }

  /** Tới mốc thì máy lật một lá (gọi từ alarm). Kết quả phát như nước đi của người. */
  private async diMay(now: number): Promise<void> {
    const g = this.game;
    if (!g || this.room?.status !== 'playing' || g.finished || g.locked) return;
    const p = this.room.players.find((x) => x.id === (g.vanDoi ? g.nguoiLat() : g.current.id));
    if (!p?.may || !this.botHen || this.botHenCho !== p.id || now < this.botHen) return;
    this.botHen = 0;
    this.quanSatMay();
    let m = this.botMems.get(p.id);
    if (!m) this.botMems.set(p.id, m = createBotMemory());
    const pick = botPick(publicView(g, now, () => true), m, this.botRandom, p.may);
    if (pick === null) return;
    const events = g.flip(pick, now);
    if (events.length) await this.afterEvents(events, false);
  }

  private view() {
    return publicView(this.game!, Date.now(), (id) => this.connected(id) || this.doiConNguoi(id));
  }

  /* ---------- CHẾ ĐỘ ĐỒNG ĐỘI (docs/che-do-dong-doi.md) ---------- */

  /**
   * Phòng lưu từ bản cũ (1.7: `config.doi` + đội 'A'/'B', hoặc trước nữa: chưa có đội) → đội theo số.
   * Chạy mỗi lần nạp phòng; phòng đã đúng dạng thì không đổi gì.
   */
  private chuanDoi(): void {
    if (!this.room) return;
    delete this.room.config.doi;
    for (const p of this.room.players) {
      const cu = p.doi as unknown;
      if (cu === 'A') p.doi = 1; else if (cu === 'B') p.doi = 2;
      else if (!DOI_IDS.includes(p.doi as DoiId)) delete p.doi;
    }
    for (const p of this.room.players) if (!p.doi) p.doi = this.doiTrong();
    for (const p of this.room.players) if (p.may) p.ready = true;   // phòng đã kẹt từ bản cũ tự gỡ
  }

  /** Client của người này hiểu ĐỘI THEO SỐ (`?dd=2`, bản 1.8+) trên mọi socket. */
  private hieuDoi(id: string): boolean {
    const ss = this.ctx.getWebSockets(id);
    return ss.length > 0 && ss.every((ws) => Number((ws.deserializeAttachment() as Attachment | null)?.dd) >= 2);
  }

  /** Client của người này vẽ được Tìm Thẻ online (`?tim=1`) trên mọi socket. */
  private hieuTim(id: string): boolean {
    const ss = this.ctx.getWebSockets(id);
    return ss.length > 0 && ss.every((ws) => (ws.deserializeAttachment() as Attachment | null)?.tt === true);
  }

  /** Số đội nhỏ nhất CHƯA AI dùng — người/máy mới vào mặc định đứng một mình một đội. */
  private doiTrong(): DoiId {
    return DOI_IDS.find((d) => !this.room!.players.some((p) => p.doi === d)) ?? 1;
  }

  /** Mở ván được: có ít nhất HAI đội khác nhau. */
  private duDoi(ds: RoomPlayer[]): boolean {
    return new Set(ds.map((p) => p.doi)).size >= 2;
  }

  /** Có đội từ 2 thành viên trở lên → ván chạy luật đội; không thì là ván thường. */
  private coDoiGhep(ds: RoomPlayer[]): boolean {
    return new Set(ds.map((p) => p.doi)).size < ds.length;
  }

  /** `id` là mã ĐỘI (`doi-A`) có thành viên còn kết nối — view ván coi đội là "người chơi". */
  private doiConNguoi(id: string): boolean {
    const d = this.game?.players.find((p) => p.id === id);
    return !!d?.thanhVien?.some((m) => !d.vang?.includes(m) && this.connected(m));
  }

  /** Người phải lật lá kế: người được engine chỉ định, hoặc đồng đội nếu người đó đang rớt mạng. */
  private nguoiDangPhaiLat(): string | null {
    const g = this.game!;
    const ai = g.nguoiLat();
    if (!ai || this.connected(ai)) return ai;
    const thay = g.current.thanhVien?.find((m) => m !== ai && !g.current.vang?.includes(m) && this.connected(m));
    return thay ?? ai;
  }

  /** Người này có được lật lá kế không (ván Đồng đội). */
  private duocLat(id: string): boolean {
    const g = this.game!;
    if (g.nguoiLat() === id) return true;
    // Người được chỉ định đang rớt mạng → đồng đội lật thay (docs: không xử thua cả đội)
    return this.nguoiDangPhaiLat() === id;
  }

  /** Xử thua một người: ván Đồng đội thì chỉ người đó rời đội (`roiDoi`), đội chơi tiếp. */
  private xuThua(id: string, now: number): GameEvent[] {
    return this.game!.vanDoi ? this.game!.roiDoi(id, now) : this.game!.forfeit(id, now);
  }

  /** Gửi CHỈ cho đồng đội của `from` (lọc ở server — đội kia không nhận được gói tin). */
  private guiDongDoi(from: string, msg: ServerMsg): void {
    const toi = this.room?.players.find((p) => p.id === from);
    if (!toi?.doi) return;
    for (const p of this.room!.players) {
      if (p.id === from || p.doi !== toi.doi) continue;
      for (const ws of this.ctx.getWebSockets(p.id)) this.send(ws, msg);
    }
  }

  /**
   * Avatar chưa ai trong phòng đang đội. AVATARS có 10 con, đúng bằng
   * ROOM_LIMITS.maxPlayers, nên luôn còn ít nhất một con trống; hết sạch (không
   * xảy ra được, nhưng đừng để trả về undefined) thì quay vòng như cũ.
   *
   * BỐC NGẪU NHIÊN trong số con còn trống (15.11.2026): bản cũ lấy con trống ĐẦU TIÊN theo
   * thứ tự, nên chủ phòng nào cũng là 🦊, người thứ hai luôn 🐼 — chủ dự án thấy "cáo lặp lại
   * khá nhiều".
   */
  private avatarConTrong(): string {
    const dangDung = new Set(this.room!.players.map((p) => p.avatar));
    const trong = AVATARS.filter((a) => !dangDung.has(a));
    return trong[Math.floor(Math.random() * trong.length)]
      ?? AVATARS[this.room!.players.length % AVATARS.length]!;
  }

  /**
   * Có ai THẬT SỰ đang ở trong phòng không: còn socket VÀ còn lên tiếng trong
   * IDLE_SILENT_MS. Socket còn mà im quá lâu là socket "đông cứng" của iOS (app
   * nằm nền, TCP không đóng) — không tính là có người.
   */
  private conNguoiSong(now: number): boolean {
    return !!this.room?.players.some((p) => !p.may &&
      this.connected(p.id) && (!p.lastSeen || now - p.lastSeen <= IDLE_SILENT_MS));
  }

  /**
   * BẢN GIỮ CHỖ Ở PHÒNG CHỜ (sửa 15.10.2026, chủ dự án báo "tạo bàn, thoát app
   * ra thì đôi khi bàn bị mất").
   *
   * LOBBY_HOLD_MS (30 giây) tồn tại để người bỏ đi thật không làm KẸT những
   * người đang chờ. Phòng không còn ai chờ thì chẳng có ai bị kẹt — vậy mà bản
   * cũ vẫn gỡ chủ phòng sau 30 giây: danh sách phòng trống trơn nên phòng BIẾN
   * khỏi sổ công khai (chữ ký rỗng), và chủ phòng quay lại thì token không còn
   * khớp ai, thành người lạ trong chính phòng mình. Đúng luồng "tạo phòng →
   * thoát app gửi link qua Zalo → quay lại" mà phòng được thiết kế để chịu.
   *
   * Nay: phòng chờ VẮNG HẲN (`!conNguoiSong`) thì giữ nguyên mọi người và quyền
   * chủ phòng, chỉ chạy đồng hồ EMPTY_LOBBY_MS (15 phút) để dọn. Có người tới
   * thì hạn giữ chỗ của người vắng đếm TỪ LÚC ĐÓ (`datLaiHanGiuCho`), không phải
   * từ lúc họ rời đi — không thì khách vừa vào là chủ phòng bị gỡ tức thì.
   */
  private datLaiHanGiuCho(tru?: string): void {
    if (!this.room) return;
    const now = Date.now();
    for (const p of this.room.players) {
      if (p.id === tru) continue;
      if (p.disconnectedAt !== null) p.disconnectedAt = now;
      if (p.lastSeen) p.lastSeen = now;
    }
  }

  private connected(id: string): boolean {
    const p = this.room?.players.find((x) => x.id === id);
    if (p?.may) return true;   // máy không có socket, nhưng luôn có mặt
    return !!p && p.disconnectedAt === null && this.ctx.getWebSockets(id).length > 0;
  }

  private roomInfo(dangDong?: WebSocket): RoomInfo {
    const room = this.room!;
    return {
      xem: this.dsXem(dangDong),
      code: room.code,
      hostId: room.hostId,
      // Phòng lưu trước 04.11.2026 có thể còn id theme cũ: client mới chỉ biết 12 id mới
      config: { ...room.config, themeIds: doiThemeIds(room.config.themeIds) },
      status: room.status,
      againVotes: [...this.againVotes],
      // Phòng cũ lưu trước ON-10 không có trường này — coi như công khai, đúng
      // với mặc định của phòng mới.
      congKhai: room.congKhai !== false,
      soVan: room.soVan ?? 0,
      ...(this.chon ? { chon: {
        id: this.chon.id, ds: this.chon.ds, phieu: Object.fromEntries(this.chon.phieu),
        con: this.chon.ket ? 0 : Math.max(0, this.chon.het - Date.now()),
        ...(this.chon.ket ? { ket: { ...this.chon.ket, con: Math.max(0, this.chon.het - Date.now()) } } : {}),
        ...(this.chon.kho ? { kho: { phieu: Object.fromEntries(this.chon.kho.phieu), ...(this.chon.kho.ket ? { ket: this.chon.kho.ket } : {}) } } : {})
      } } : {}),
      ...(room.thiDau ? { thiDau: true as const } : {}),
      players: room.players.map((p) => {
        const gp = this.game?.players.find((x) => x.id === p.id);
        const may = { ...(p.may ? { may: p.may } : {}), ...(p.doi ? { doiSo: p.doi } : {}), ...(p.thang ? { thang: p.thang } : {}) };
        if (gp) return { ...publicPlayer(gp, this.connected(p.id)), ready: p.ready, ...(p.anh ? { anh: p.anh } : {}), ...(p.mau ? { mau: p.mau } : {}), ...(p.hh ? { hh: p.hh } : {}), ...(p.tk ? { tk: p.tk } : {}), ...(p.qg ? { qg: p.qg } : {}), ...(p.pm ? { pm: true } : {}), ...may };
        return {
              id: p.id, name: p.name, avatar: p.avatar,
              score: 0, pairs: 0, bestStreak: 0, frozenTurns: 0,
              doubleNext: false, forfeited: false, connected: this.connected(p.id),
              lives: null, ready: p.ready, ...(p.anh ? { anh: p.anh } : {}), ...(p.mau ? { mau: p.mau } : {}), ...(p.hh ? { hh: p.hh } : {}), ...(p.tk ? { tk: p.tk } : {}), ...(p.qg ? { qg: p.qg } : {}), ...(p.pm ? { pm: true } : {}), ...may
            };
      })
    };
  }

  private send(ws: WebSocket, msg: ServerMsg): void {
    try {
      const kem = this.predealKem(msg);
      if (kem) ws.send(kem);
      ws.send(this.gay(msg, this.hieuGoi(ws), this.hieuBack(ws)));
    } catch { /* socket đã đóng */ }
  }

  /** Socket này có hiểu view dạng gọn không — xem `Attachment.goi`. */
  private hieuGoi(ws: WebSocket): boolean {
    try {
      return (ws.deserializeAttachment() as Attachment | null)?.goi === true;
    } catch { return false; }
  }

  /** Socket này có hiểu id mặt sau dạng `hoạ tiết.bảng màu` không (`?bv=2`). */
  private hieuBack(ws: WebSocket): boolean {
    try {
      return ((ws.deserializeAttachment() as Attachment | null)?.bv ?? 1) >= 2;
    } catch { return false; }
  }

  /**
   * Chuỗi hoá một thông điệp, có GÓI LẠI view trước khi gửi.
   *
   * Gói ở đây — trong đúng hai hàm gửi — chứ không ở từng chỗ dựng view, cùng
   * lý do với `predealKem`: rải ra là có ngày thêm một đường gửi mà quên, rồi
   * client nhận một cái view nửa nọ nửa kia. `unpackView` nhận cả hai dạng nên
   * bên nhận không cần biết bên gửi chọn dạng nào.
   */
  private gay(msg: ServerMsg, hieuGoi: boolean, hieuBack: boolean): string {
    let m = msg;
    // Client chưa khai `?bv=2` chỉ biết sáu tên mặt sau cũ; gửi id mới cho nó là
    // không class nào khớp và mặt sau ra Ô TRẮNG TRƠN giữa ván.
    if (!hieuBack && (m.t === 'state' || m.t === 'events' || m.t === 'welcome')
        && 'view' in m && m.view) {
      m = { ...m, view: { ...m.view, back: backVeCu(m.view.back) } } as ServerMsg;
    }
    if (hieuGoi && (m.t === 'state' || m.t === 'events') && 'cards' in m.view) {
      return JSON.stringify({ ...m, view: packView(m.view) });
    }
    return JSON.stringify(m);
  }

  /**
   * Nếu đang gửi một cái view và cờ PREDEAL bật thì trả về thông điệp `predeal`
   * để gửi KÈM ngay trước đó.
   *
   * Đặt móc ở đây — trong đúng hai hàm gửi — chứ không rải ở 6 chỗ dựng
   * `t:'state'`/`t:'events'`: rải ra là chắc chắn có ngày thêm chỗ gửi thứ 7 mà
   * quên, rồi bàn lệch sau một lần xáo mà không ai hiểu tại sao.
   *
   * Gửi TRƯỚC view, không phải sau: client xử lý view xong là đã có thể vẽ, nên
   * dữ liệu phải có sẵn trước đó.
   */
  private predealKem(msg: ServerMsg, chiKhiDoi = false): string | null {
    if (!PREDEAL) return null;
    if (msg.t !== 'state' && msg.t !== 'events') return null;
    if (!this.game) return null;
    const symbols = predealSymbols(this.game);
    const dau = JSON.stringify(symbols);
    // ĐƯỜNG BROADCAST CHỈ GỬI KHI BÀN THỰC SỰ ĐỔI CHỖ THẺ. Cả bàn đi kèm MỖI
    // view là để xáo thẻ và thẻ Tráo đổi không làm bản đồ theo index lệch —
    // nhưng bàn chỉ đổi ở đúng những lúc đó, còn lại là gửi lại y nguyên thứ
    // client đang cầm. Trên bàn 88 thẻ đó là ~1KB thừa sau mỗi nước lật.
    // Đường `send()` tới MỘT socket thì vẫn gửi đủ: người vừa vào chưa có gì.
    if (chiKhiDoi && dau === this.predealDau) return null;
    this.predealDau = dau;
    return JSON.stringify({ t: 'predeal', symbols } satisfies PredealMsg);
  }

  /** Dấu của thứ tự thẻ lần gần nhất đã phát cho cả phòng — xem `predealKem`. */
  private predealDau = '';

  /**
   * Người này còn được đổi tên không? Ghi nhận luôn lần đổi nếu được.
   *
   * Ba lần trong mười giây: đủ để sửa một cái tên gõ nhầm vài lượt, mà không đủ
   * để làm phiền ai. Vượt hạn thì NUỐT ÊM như emoji — báo lỗi cho người spam
   * chỉ tổ cho họ biết chốt nằm ở đâu.
   */
  private choDoiTen(playerId: string): boolean {
    const now = Date.now();
    const cutoff = now - 10_000;
    const gan = (this.doiTenLog.get(playerId) ?? []).filter((t) => t > cutoff);
    if (gan.length >= 3) {
      this.doiTenLog.set(playerId, gan);
      return false;
    }
    gan.push(now);
    this.doiTenLog.set(playerId, gan);
    return true;
  }

  /** Người này còn được gửi emoji không? Ghi nhận luôn lần gửi nếu được. */
  /** Emoji của người xem: danh sách đóng như người chơi, hạn mức riêng (`xemEmojiBurst`), phát kèm TÊN vì họ không có chip. */
  private emojiNguoiXem(ten: string, raw: string | ArrayBuffer): void {
    let msg: ClientMsg;
    try { msg = JSON.parse(typeof raw === 'string' ? raw : new TextDecoder().decode(raw)) as ClientMsg; } catch { return; }
    if (msg.t !== 'emoji' || !(QUICK_EMOJIS as readonly string[]).includes(msg.emoji)) return;
    if (!this.allowEmoji(`xem:${ten}`, ROOM_LIMITS.xemEmojiBurst, ROOM_LIMITS.xemEmojiWindowMs)) return;
    this.broadcast({ t: 'emoji', from: `xem:${ten}`, emoji: msg.emoji as QuickEmoji, ten });
  }

  private allowEmoji(playerId: string, burst: number = ROOM_LIMITS.emojiBurst, cuaSo: number = ROOM_LIMITS.emojiWindowMs): boolean {
    const now = Date.now();
    const cutoff = now - cuaSo;
    const recent = (this.emojiLog.get(playerId) ?? []).filter((t) => t > cutoff);
    if (recent.length >= burst) {
      this.emojiLog.set(playerId, recent);
      return false;
    }
    recent.push(now);
    this.emojiLog.set(playerId, recent);
    return true;
  }

  private broadcast(msg: ServerMsg, exceptWelcomeFor?: string): void {
    // BỐN bản: phòng có thể vừa có client mới vừa có client cũ trong cache
    // service worker, và có HAI thứ khai riêng — dạng view gọn (`?pv=1`) và dạng
    // id mặt sau (`?bv=2`). Dựng LƯỜI theo từng tổ hợp thực sự có trong phòng;
    // phòng thường chỉ dùng một bản.
    const ban = new Map<string, string>();
    const layBan = (goi: boolean, back: boolean): string => {
      const khoa = `${goi ? 'g' : '-'}${back ? 'b' : '-'}`;
      let v = ban.get(khoa);
      if (v === undefined) ban.set(khoa, v = this.gay(msg, goi, back));
      return v;
    };
    const kem = this.predealKem(msg, true);
    for (const ws of this.ctx.getWebSockets()) {
      try {
        if (kem) ws.send(kem);
        ws.send(layBan(this.hieuGoi(ws), this.hieuBack(ws)));
      } catch { /* bỏ qua socket chết */ }
    }
    void exceptWelcomeFor;
  }
}
