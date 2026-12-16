/**
 * Giao thức online + view công khai — dùng chung giữa server (Durable Object)
 * và client. Nguyên tắc NF-04: client KHÔNG BAO GIỜ nhận biểu tượng của thẻ
 * đang úp; server chỉ gửi những gì đã lộ trên bàn.
 */
import { DEFAULT_OPTIONS } from './options.js';
import type { BoardOptions } from './options.js';
import type { GameEvent, Player, Summary } from './types.js';
import type { MemoryGame } from './game.js';
import type { BotLevel } from './bot.js';
import type { TimTheDoKho } from './tim-the.js';
import type { TimView } from './tim-the-phong.js';
import type { LoaiSuCo, NhatKyMay } from './nhat-ky-may.js';

/* ---------- cấu hình phòng (ON-03) ---------- */

export interface RoomConfig {
  /** Cấp độ (1..CAMPAIGN_LEVELS) — quyết định cỡ bàn, giống hệt chơi đơn. */
  level: number;
  /** Các theme đang chọn — bàn thẻ trộn biểu tượng của tất cả. */
  themeIds: string[];
  /**
   * Tuỳ chọn bàn chơi (năm công tắc 0..3) — thay cho `mode` cũ.
   *
   * Client KHÔNG đáng tin (ON-09): server phải cho cả bộ này qua
   * `sanitizeOptions` trước khi dùng, không thì một client sửa tay gửi lên
   * `lives: 999` hay `peek: 99` là dựng ra ván không ai chơi nổi.
   */
  options: BoardOptions;
  /**
   * CHẾ ĐỘ ĐỒNG ĐỘI 2 đấu 2 (docs/che-do-dong-doi.md). Chỉ bật/tắt qua gói `t:'doi'`; thiếu = tắt.
   * Bật thì client phải khai `?dd=1` lúc mở socket — client cũ bị từ chối, không chơi sai luật.
   */
  doi?: boolean;
  /**
   * KIỂU CHƠI của phòng (27.11.2026): thiếu = ghép cặp như mọi khi; `'tim'` = Tìm Thẻ (engine `PhongTimThe`). Bật Tìm Thẻ
   * thì mọi người thật phải khai `?tim=1` lúc mở socket — app cũ bị chặn ở Bắt đầu (như `dd`), không ai vào ván không vẽ được.
   */
  kieu?: 'tim' | 'thuong';
  /** Số thẻ / độ khó Tìm Thẻ của ván trước — ô chọn sẵn ở lượt biểu quyết sau. */
  timSoThe?: number;
  timDoKho?: TimTheDoKho;
}

/** ĐỒNG ĐỘI: giới hạn giờ cho MỖI LÁ, giây (docs/che-do-dong-doi.md). Server đặt, client vẽ vạch. */
export const GIAY_MOI_LA = 8;

/** Hai đội của chế độ Đồng đội. */
export type DoiId = 1 | 2 | 3 | 4;
export const DOI_IDS: readonly DoiId[] = [1, 2, 3, 4];

/** Chiến dịch KHÔNG mở được trong phòng: nó là chuỗi màn của riêng một người,
 *  mở khoá dần theo tiến độ cá nhân. Phòng luôn là một ván lẻ. */

/** themeIds rỗng = server tự dùng TẤT CẢ theme nó có. Ghi cứng một theme thì
 *  phòng tạo nhanh (chưa qua wizard) chỉ có một bộ biểu tượng. */
// Cấp 6 = 8 cặp = bàn 4×4, cỡ bàn quen thuộc cho phòng tạo nhanh. Số này phải
// là cấp ĐẠI DIỆN của cỡ bàn (`BOARD_SIZES`), không phải một cấp bất kỳ có cùng
// cỡ: lobby tô ô đang chọn bằng cách so đúng số này.
export const DEFAULT_ROOM_CONFIG: RoomConfig = {
  level: 6, themeIds: [], options: DEFAULT_OPTIONS
};

export const ROOM_LIMITS = {
  maxPlayers: 4,   // tạm hạ từ 10 (chủ dự án 15.10.2026) — đổi lại thì đổi cả docs/ban-do.md
  minPlayers: 2,
  /**
   * Rớt mạng quá hạn này thì bị xử thua (ON-07).
   *
   * 5 PHÚT, không phải 30 giây. Ai cũng chơi trên điện thoại: khoá màn hình một
   * lúc, nhận cuộc gọi, chuyển sang Zalo trả lời một câu — iOS treo hẳn kết nối
   * của tab nền, và với hạn 30 giây thì quay lại là đã bị xoá khỏi phòng. Tệ
   * hơn: token cũ không còn ứng với ai nên vào lại được cấp CHỖ MỚI, thành ra
   * một người hoá hai (đúng lỗi đã bị phản ánh).
   *
   * Nới không làm treo ván: hết lượt thì engine tự `turn-timeout` chuyển lượt,
   * người rớt mạng chỉ bị bỏ lượt liên tục chứ bàn vẫn chạy. Ai muốn dứt điểm
   * sớm thì bấm đầu hàng — chỗ đó xử thua NGAY, không chờ hạn này.
   */
  reconnectMs: 300_000,
  codeLength: 6,
  /** Chống spam emoji: tối đa `emojiBurst` lần trong `emojiWindowMs`.
   *  Client dùng để làm mờ nút, server dùng để thực sự chặn (client không
   *  đáng tin — ON-09), nên hai bên phải đọc cùng một con số.
   *  10 lần / 4 giây (2,5 lần/giây): đủ nhanh để đối đáp qua lại như nói
   *  chuyện — mức cũ 3 lần / 5 giây khiến gửi ba cái là ngồi chờ, mà chat
   *  emoji là chuyện của những nhịp liên tiếp. Vẫn còn trần để một người
   *  không nhấn giữ mà lấp kín màn hình người khác. */
  emojiBurst: 10,
  emojiWindowMs: 4_000,
  /**
   * NGƯỜI XEM cũng thả emoji được (23.11.2026, chủ dự án: "người xem cũng có thể chat icon được nhưng với tần suất thấp hơn,
   * và không thể chat chữ") — 2 cái mỗi 6 giây, đủ để cổ vũ mà không át tiếng người đang chơi. Server chặn, client làm mờ nút.
   */
  xemEmojiBurst: 2,
  xemEmojiWindowMs: 6_000,
  /** Đếm ngược trước khi ván chạy. Client và server PHẢI đọc cùng con số này,
   *  lệch nhau là một bên đã cho lật khi bên kia còn đang đếm. */
  countdownMs: 5_000,   // ONLINE (máy chủ phát endsInMs). 12.12.2026 chủ dự án: 3 → 5 giây
  /** Đếm ngược ván trên máy (đấu máy, chơi chung máy, Chớp nhoáng) — giữ 3 giây, chủ dự án chỉ đổi online. */
  countdownLocalMs: 3_000,
  /** Phòng thi đấu: chờ đủ người vào tối đa bấy lâu rồi bắt đầu với ai đã có mặt (≥ 2), không thì giải tán. */
  thiDauChoMs: 12_000
} as const;

/**
 * THI ĐẤU — số thẻ chọn được theo số người (chủ dự án 22.11.2026: 2 người tối thiểu 12 thẻ, 3 người tối thiểu 24).
 * Server chỉ nhận số có trong danh sách của trận đó; không ai chọn thì lấy số ĐẦU (nhỏ nhất).
 */
export const THI_DAU_SO_THE: Record<2 | 3, readonly number[]> = {
  2: [12, 16, 20, 24, 30, 36],
  3: [24, 30, 36, 42, 56, 72]
};
/**
 * CHỌN SỐ THẺ TRƯỚC MỖI VÁN (23.11.2026, mockup duyệt https://claude.ai/artifact/1ZLCzgAHHk6gZYm5eFggFr): chủ phòng bấm Bắt đầu
 * (hoặc cả phòng bấm Chơi lại) → mọi người có `CHON_THE_MS` để chọn một trong BA cỡ bàn quanh cỡ đang đặt — thấp hơn một bậc,
 * giữ nguyên, cao hơn một bậc. Ở hai đầu thang thì trượt cửa sổ cho đủ ba ô: 88 → 56·72·88, 4 → 4·6·12.
 * `bac` = các số thẻ có thật, tăng dần (client/server lấy từ `BOARD_SIZES`).
 */
/** 10 giây (chủ dự án 23.11.2026 chiều: "cho lên 10 giây"; bản đầu 3 giây). Mọi người chọn xong thì server chốt sớm, không chờ hết. */
export const CHON_THE_MS = 10_000;
export function luaChonSoThe(hienTai: number, bac: readonly number[]): number[] {
  const i = bac.indexOf(hienTai);
  if (i < 0 || bac.length <= 3) return bac.length <= 3 ? [...bac] : [hienTai];
  const dau = Math.min(Math.max(i - 1, 0), bac.length - 3);
  return bac.slice(dau, dau + 3);
}
/**
 * Chốt số thẻ từ các phiếu: số ĐÔNG phiếu nhất thắng; nhiều số cùng dẫn đầu thì bốc ngẫu nhiên trong các số đó; không ai
 * bỏ phiếu (hoặc toàn phiếu ngoài danh sách) thì giữ `hienTai`. `rnd` ∈ [0,1) do NGƯỜI GỌI đưa vào (engine không tự gọi
 * Math.random — test/determinism canh).
 */
export function chotSoThe(phieu: readonly number[], lua: readonly number[], hienTai: number, rnd: () => number): number {
  const dem = new Map<number, number>();
  for (const p of phieu) if (lua.includes(p)) dem.set(p, (dem.get(p) ?? 0) + 1);
  if (!dem.size) return hienTai;
  const cao = Math.max(...dem.values());
  const dan = [...dem.entries()].filter(([, n]) => n === cao).map(([t]) => t).sort((x, y) => x - y);
  return dan[Math.min(dan.length - 1, Math.floor(rnd() * dan.length))]!;
}

/**
 * KẾT QUẢ CHỐT để diễn hiệu ứng (24.11.2026, mockup duyệt https://claude.ai/artifact/BxHdozRXetLMa9Wz27c7g7). Ba bước:
 * (1) cả phòng chọn; (2) bỏ mọi ô ÍT phiếu hơn, kể cả ô không ai chọn; (3) còn nhiều ô BẰNG phiếu thì nháy luân phiên rồi
 * dừng ở số được bốc, xoá ô kia — cuối cùng luôn còn MỘT ô ở giữa. `dan` = các số nhiều phiếu nhất (tăng dần; không ai chọn
 * thì `[hienTai]`), `ly` = vì sao thắng. Số thắng vẫn do `chotSoThe` quyết (cùng `rnd`), hàm này chỉ thêm phần để diễn.
 */
export interface KetChon { the: number; dan: number[]; ly: 'thang' | 'boc' | 'trong' }
export function ketQuaChon(phieu: readonly number[], lua: readonly number[], hienTai: number, rnd: () => number): KetChon {
  const the = chotSoThe(phieu, lua, hienTai, rnd);
  const dem = new Map<number, number>();
  for (const p of phieu) if (lua.includes(p)) dem.set(p, (dem.get(p) ?? 0) + 1);
  if (!dem.size) return { the, dan: [the], ly: 'trong' };
  const cao = Math.max(...dem.values());
  const dan = [...dem.entries()].filter(([, n]) => n === cao).map(([t]) => t).sort((x, y) => x - y);
  return { the, dan, ly: dan.length > 1 ? 'boc' : 'thang' };
}

/** Nhịp các bước hiệu ứng chốt (ms). Server chờ ĐÚNG `lichChot().tong` rồi mới đếm ngược — đổi số ở đây là cả hai bên đổi theo. */
export const CHOT_RUT_MS = 480;        // ô bị bỏ co lại và biến mất
export const CHOT_NGHI_MS = 350;       // nghỉ sau khi rút, các ô còn lại đã trượt vào giữa
export const CHOT_NHAY_MS: readonly number[] = [80, 80, 85, 90, 100, 110, 125, 145, 170, 205, 250, 320, 420];   // nháy chậm dần
export const CHOT_DUNG_MS = 250;       // dừng ở số được bốc trước khi xoá ô kia
export const CHOT_GIU_MS = 1600;       // ô thắng ở giữa + "Chơi N thẻ" trước khi vào đếm ngược
/**
 * Lịch diễn: `nhay` = mốc bắt đầu từng nhịp nháy và số đang sáng ở nhịp đó (nhịp cuối rơi đúng vào `ket.the`),
 * `xoaMs` = lúc xoá các ô thua bốc thăm, `chotMs` = lúc chỉ còn ô thắng, `tong` = hết hiệu ứng.
 */
export function lichChot(ds: readonly number[], ket: KetChon): {
  rut: number[]; nhay: { ms: number; so: number }[]; xoaMs: number; chotMs: number; tong: number;
} {
  const rut = ds.filter((n) => !ket.dan.includes(n));
  let t = (rut.length ? CHOT_RUT_MS : 0) + CHOT_NGHI_MS;
  const nhay: { ms: number; so: number }[] = [];
  let xoaMs = t;
  if (ket.dan.length > 1) {
    const n = ket.dan.length, L = CHOT_NHAY_MS.length;
    const w = Math.max(0, ket.dan.indexOf(ket.the));
    const dau = ((w - (L - 1)) % n + n) % n;
    CHOT_NHAY_MS.forEach((d, j) => { nhay.push({ ms: t, so: ket.dan[(dau + j) % n]! }); t += d; });
    t += CHOT_DUNG_MS;
    xoaMs = t;
    t += CHOT_RUT_MS;
  }
  return { rut, nhay, xoaMs, chotMs: t, tong: t + CHOT_GIU_MS };
}

/**
 * Chia người tham gia thành các trận 2–3 người: số trận = ⌈n/3⌉, rải đều (4 → 2+2, 5 → 3+2, 6 → 3+3, 7 → 3+2+2).
 * n < 2 → không có trận. Trả cỡ từng trận, trận to trước.
 */
export function chiaTran(n: number): number[] {
  if (n < 2) return [];
  const so = Math.ceil(n / 3);
  const ra: number[] = [];
  for (let i = 0; i < so; i++) ra.push(Math.floor(n / so) + (i < n % so ? 1 : 0));
  return ra;
}

/**
 * EMOJI CHAT — DANH SÁCH ĐÓNG (ON-08), server chỉ nhận emoji có ở đây.
 *
 * 07.11.2026 (chủ dự án duyệt mockup): bộ cũ 9 emoji thiên về trêu (🐔 🐌 🐢 💩)
 * "không phổ biến lắm" → mở thành ~50 emoji chia nhóm, chọn trong bảng ☺ của thanh
 * emoji. Vẫn là danh sách CÓ SẴN, không gõ tự do (luật chat của App Store / Play).
 * 🐢 rùa = chúc may mắn, khác 🐌 chậm — đừng gộp.
 *
 * Thêm emoji: thêm vào một nhóm. Bỏ emoji: client cũ (bản app chưa cập nhật nóng)
 * vẫn có thể gửi nó, server sẽ lặng lẽ bỏ — không hỏng gì.
 */
export const EMOJI_NHOM = {
  camXuc: ['😂', '🤣', '😊', '😍', '🥰', '😘', '😎', '🤩', '😮', '😱', '🤔', '😅', '😢', '😭', '😡', '🤯', '🥳', '😴', '🙄', '😏', '🤭'],
  tay: ['👍', '👎', '👏', '🙏', '💪', '👋', '✌️', '🤞'],
  vui: ['❤️', '💔', '🔥', '🎉', '⭐', '💯', '✨', '🏆'],
  treu: ['🐔', '🐌', '🐢', '💩', '🤡', '👀', '🙈', '😈'],
  // EMOJI PREMIUM (26.11.2026, chủ dự án: "làm thêm một số icon premium"): chỉ người có Premium GỬI được (client chặn — server
  // không kiểm quyền, y như mọi thứ Premium khác); AI CŨNG THẤY khi người khác gửi. Thêm ở đây thì thêm vào hàng Premium của
  // EmojiBar. Server chưa lên bản mới thì lặng lẽ bỏ emoji lạ — không hỏng gì.
  // 24 cái (26.11.2026, chủ dự án: "icon premium làm cho nhiều vào") — ô Premium riêng trong khung chat, 3 hàng × 8
  premium: ['👑', '💎', '🚀', '🦄', '🌈', '🍀', '🥇', '🎯', '🌟', '💫', '🪐', '🌙', '☄️', '🐉', '🦋', '🌸', '🍭', '🧁', '🎁', '🎆', '🪄', '🧸', '🐳', '🦚']
} as const;
/** Emoji chỉ người có Premium gửi được. */
export const EMOJI_PREMIUM: readonly string[] = EMOJI_NHOM.premium;
export type EmojiNhom = keyof typeof EMOJI_NHOM;
export const QUICK_EMOJIS = [...new Set(Object.values(EMOJI_NHOM).flat())] as readonly string[];
export type QuickEmoji = (typeof EMOJI_NHOM)[EmojiNhom][number];
/**
 * HÀNG NGOÀI MẶC ĐỊNH (máy chưa bấm emoji nào): phản ứng phổ biến nhất. Dùng
 * nhiều thì hàng tự xếp theo emoji người đó hay bấm (web: lib/emoji-hay-dung.ts).
 * THỨ TỰ = ƯU TIÊN: máy hẹp ẩn bớt từ CUỐI.
 */
export const EMOJI_PHO_BIEN: readonly QuickEmoji[] = ['😂', '❤️', '👍', '😍', '😭', '😮', '😡', '🔥', '🎉'];

/**
 * CÂU NÓI NHANH (14.10.2026) — chat trong ván chỉ bằng câu CÓ SẴN, không gõ tự do:
 * chữ tự do thì App Store (luật 1.2) và Google Play bắt có lọc từ xấu, báo cáo,
 * chặn người chơi. Trên dây chỉ đi MÃ câu; mỗi máy tự dịch theo ngôn ngữ của mình,
 * nên người Việt chơi với người Nhật vẫn hiểu nhau. Danh sách ĐÓNG như emoji
 * (server bỏ mã lạ) và chung hạn mức chống spam với emoji.
 */
export const QUICK_SAYS = [
  'chao', 'hay', 'wow', 'tiec', 'den', 'anMay', 'gg', 'camOn', 'dongY', 'vanNua', 'ban', 'tamBiet',
  // Nút nói nhanh trở lại (22.11.2026, mockup duyệt https://claude.ai/artifact/54TeMHuUCQA2pxs7FN7C4Q) — CHỈ THÊM VÀO CUỐI:
  // app bản cũ / server cũ không biết id mới thì bỏ qua, không đổi nghĩa id cũ
  'gioi', 'choiTiep', 'henGap', 'vuiChoi',
  // 26.11.2026 (chủ dự án duyệt): câu người chơi thật hay cần — chờ / quay lại / giục bắt đầu / chúc đầu ván
  'choChut', 'quayLai', 'batDau', 'mayMan'
] as const;
export type QuickSay = (typeof QUICK_SAYS)[number];
/**
 * Câu trên nút nói nhanh (thứ tự hiện) — chủ dự án chọn 22.11.2026. 26.11.2026: câu "Tôi bận rồi, hẹn gặp lại sau nhé" TÁCH
 * LÀM HAI ("tách ra làm hai câu nhé") — `ban` = "Rất tiếc, tôi bận mất rồi", `henGap` = "Hẹn gặp lại bạn sau nhé". Dùng lại
 * hai mã CÓ SẴN (không thêm mã) nên server/app cũ vẫn nhận; máy bản cũ chỉ hiện chữ cũ của đúng mã đó.
 */
export const NOI_NHANH: readonly QuickSay[] = ['gioi', 'choiTiep', 'mayMan', 'batDau', 'choChut', 'quayLai', 'ban', 'henGap', 'vuiChoi', 'dongY'];
/*
 * 26.11.2026: thêm 4 câu (chủ dự án duyệt) — "Chờ mình chút nhé", "Mình quay lại rồi", "Bắt đầu đi!", "Chúc may mắn!".
 * Ván online KHÔNG có nút tạm dừng: "chờ mình" dựa vào cơ chế có sẵn — người tới lượt mất kết nối thì đồng hồ lượt đứng,
 * giữ chỗ tối đa `TURN_PAUSE_CAP_MS` (5 phút). Server phải lên trước: mã lạ server lặng lẽ bỏ.
 */

/* ---------- view công khai ---------- */

export interface PublicCard {
  index: number;
  /** 'down' = úp (không kèm symbol), 'up' = đang mở, 'matched' = đã ghép. */
  state: 'down' | 'up' | 'matched';
  symbol?: string;
  power?: string;
  blank?: boolean;
}

export interface PublicPlayer {
  id: string;
  name: string;
  avatar?: string;
  /** Ảnh Google của người đã đăng nhập (11.11.2026) — chỉ địa chỉ qua `anhHopLe`. Không có = mặt thú. */
  anh?: string;
  /** Màu hồ sơ (25.11.2026, `MAU_HO_SO`) — vòng quanh avatar. Client cũ / người chưa chọn: không có. */
  mau?: string;
  /** Huy hiệu Premium (26.11.2026, `HUY_HIEU`: vm · tim · kc) — dấu nhỏ ở góc avatar. Không có = không hiện. */
  hh?: string;
  /** Mã người chơi mờ (16.12.2026) — bấm avatar mở thẻ người chơi. Máy / client cũ: không có. */
  tk?: string;
  /** Có Premium (26.11.2026) — máy người khác phát hiệu ứng ghép cặp Premium cho người này. Trang trí, server không kiểm. */
  pm?: boolean;
  /** Nước (09.12.2026, `maNuoc`): server đọc từ header Cloudflare, người chơi tắt được. Không có = không hiện cờ. */
  qg?: string;
  score: number;
  pairs: number;
  bestStreak: number;
  frozenTurns: number;
  doubleNext: boolean;
  forfeited: boolean;
  connected: boolean;
  /** Mạng còn lại (Sinh tồn); null = chế độ không dùng mạng. */
  lives: number | null;
  /** Đã bấm sẵn sàng ở lobby (chủ phòng mặc nhiên sẵn sàng). */
  ready?: boolean;
  /** MÁY CHƠI CÙNG (1.6.0): có = người này là máy, chạy trên server, ở mức này. Client cũ bỏ qua. */
may?: BotLevel;
  /** Số ván đã thắng trong LOẠT của phòng (server đếm, 23.11.2026) — thiếu = 0. Chỉ có trong `RoomInfo.players`. */
  thang?: number;
  /**
   * SỐ ĐỘI ở PHÒNG CHỜ (RoomInfo, 1.8.0): cùng số là cùng đội. Tên trường KHÁC `doi` của bản 1.7
   * ('A'/'B') để app 1.7 chưa cập nhật không vẽ nhầm ô đội — với nó đây là phòng thường.
   */
  doiSo?: DoiId;
  /** ĐỒNG ĐỘI, trong VIEW VÁN: "người chơi" này là một đội — mã hai thành viên [A, B]. */
  thanhVien?: string[];
  /** ĐỒNG ĐỘI, trong view ván: thành viên đã rời hẳn. */
  vang?: string[];
  /** ĐỘI THEO LƯỢT, trong view ván: số cặp từng thành viên tự ghép. */
  capTV?: Record<string, number>;
}

/**
 * Mã người chơi của MÁY — `bot`, `bot2`, `bot3` (cả offline lẫn online). Client nhận ra máy qua
 * mã này ở những chỗ chỉ có view ván (không có `may`). Người thật online mang mã 8 ký tự hex,
 * không bao giờ trùng dạng này.
 */
export const laBotId = (id: string | null | undefined): boolean => !!id && /^bot\d?$/.test(id);
export const BOT_LEVELS: readonly BotLevel[] = ['easy', 'normal', 'hard', 'insane', 'divine'];

/**
 * MẶT SAU LÁ BÀI = HOẠ TIẾT × BẢNG MÀU, sinh bằng mã.
 *
 * Nằm ở engine để CLIENT VÀ SERVER dùng cùng một danh sách — trước đây mỗi
 * client tự bốc bằng `Math.random()` nên hai người chơi cùng một bàn lại thấy
 * hai kiểu mặt sau khác nhau.
 *
 * Trước đây mỗi mặt sau là một khối CSS viết tay kèm data-URI SVG dài, nên 6
 * kiểu đã chiếm gần hết file và kiểu thứ 7 lại là một khối nữa. Nay hoạ tiết là
 * MẶT NẠ (`mask`), màu là một bảng gradient — một file hoạ tiết chạy được với
 * mọi bảng màu, nên 10 × 7 cho 70 mặt sau từ 17 mục.
 *
 * Id trên dây là `<hoạ tiết>.<bảng màu>` (ví dụ `xoay.cham`); client tự dựng
 * style từ id, xem `apps/web/src/styles/card-backs.css`.
 */
export const HOA_TIET_BACK = [
  // Trung tính — hình học, không mang nghĩa nên đi được với cả bảy bảng màu
  'sao', 'thoi', 'xoay', 'cuc-quang', 'hoa', 'khung',
  // Có nghĩa — hình gợi một thứ cụ thể. Chủ dự án đã xem cả 70 tổ hợp và chốt
  // GIỮ HẾT, kể cả cặp lệch tông (lửa xanh, biển lửa): coi là màu tưởng tượng.
  'la', 'lua', 'song', 'tuyet'
] as const;

/** Bảy sắc cầu vồng. Không lấy màu nguyên bản: mỗi bảng phải phân biệt được khi
 *  thẻ chỉ còn 34px (bàn 88 thẻ). Cả bảy dùng mực TRẮNG, không có ngoại lệ. */
export const BANG_MAU_BACK = ['do', 'cam', 'vang', 'luc', 'lam', 'cham', 'tim'] as const;

export type HoaTietBack = (typeof HOA_TIET_BACK)[number];
export type BangMauBack = (typeof BANG_MAU_BACK)[number];

/**
 * 70 mặt sau, sinh từ hai danh sách trên.
 *
 * Thêm một hoạ tiết hay một bảng màu thì PHẢI thêm khối CSS cùng tên ở
 * `apps/web/src/styles/card-backs.css` — thiếu là lá bài ra Ô TRẮNG TRƠN. Có
 * test canh hai bên khớp nhau.
 */
export const CARD_BACKS = HOA_TIET_BACK.flatMap(
  (ht) => BANG_MAU_BACK.map((mau) => `${ht}.${mau}` as const)
);
export type CardBack = (typeof CARD_BACKS)[number];

/**
 * HOẠ TIẾT ĐANG TẮT — vẫn nằm trong `CARD_BACKS` và vẫn có khối CSS (ván cũ, bản
 * lưu hay server chưa cập nhật gửi tới thì vẫn vẽ được), chỉ KHÔNG còn được bốc
 * cho ván mới. Bật lại = xoá tên khỏi đây. Chủ dự án tuyển lại 16.10.2026: tắt Khung cổ, Xoáy ốc, Sóng
 * và ba màu Cam, Vàng, Lục.
 */
export const HOA_TIET_TAT: readonly HoaTietBack[] = ['khung', 'xoay', 'song'];
export const HOA_TIET_DUNG = HOA_TIET_BACK.filter((ht) => !HOA_TIET_TAT.includes(ht));
/** Bảng màu đang tắt — cùng luật với `HOA_TIET_TAT` (chỉ đổi màu ở skin Neon;
 *  các skin khác khoá màu theo skin). */
export const BANG_MAU_TAT: readonly BangMauBack[] = ['cam', 'vang', 'luc'];
export const BANG_MAU_DUNG = BANG_MAU_BACK.filter((m) => !BANG_MAU_TAT.includes(m));
/** Mặt sau được bốc cho ván mới (offline lẫn online). */
export const CARD_BACKS_DUNG = HOA_TIET_DUNG.flatMap(
  (ht) => BANG_MAU_DUNG.map((mau) => `${ht}.${mau}` as CardBack)
);

/**
 * SÁU TÊN CŨ — chỉ để nói chuyện với CLIENT CŨ.
 *
 * Web là PWA: service worker giữ bản JS cũ trong cache, nên ngay sau MỖI lần
 * deploy luôn có người đang chạy client cũ hơn server — đó là trạng thái bình
 * thường của vài phút đầu, không phải ca hiếm. Client cũ chỉ biết class
 * `.bk-stars`… nên server gửi `xoay.cham` là mặt sau ra Ô TRẮNG TRƠN giữa ván,
 * đúng kiểu sự cố "bàn trắng không có thẻ" đã xảy ra một lần. Vì vậy client mới
 * KHAI `?bv=2` lúc mở socket, và server hạ id về một trong sáu tên này cho ai
 * chưa khai.
 */
export const CARD_BACKS_CU = ['stars', 'diamond', 'aurora', 'leaf', 'ember', 'ocean'] as const;
export type CardBackCu = (typeof CARD_BACKS_CU)[number];

/** Hoạ tiết nào hạ về tên cũ nào. Bốn hoạ tiết mới không có tên cũ tương ứng
 *  nên gán theo cái gần nhất về hình — client cũ chỉ cần thấy MỘT mặt sau hợp
 *  lệ, không cần đúng hình. */
const HA_VE_CU: Record<HoaTietBack, CardBackCu> = {
  sao: 'stars',
  thoi: 'diamond',
  'cuc-quang': 'aurora',
  la: 'leaf',
  lua: 'ember',
  song: 'ocean',
  xoay: 'aurora',
  hoa: 'stars',
  khung: 'diamond',
  tuyet: 'stars'
};

/** Hạ một id mới về tên cũ. Nhận cả tên cũ (trả nguyên) nên gọi bao nhiêu lần
 *  cũng an toàn, và id lạ cũng ra một tên hợp lệ chứ không ra rỗng. */
export function backVeCu(back: string): CardBackCu {
  if ((CARD_BACKS_CU as readonly string[]).includes(back)) return back as CardBackCu;
  const ht = back.split('.')[0] as HoaTietBack;
  return HA_VE_CU[ht] ?? 'stars';
}

/**
 * Mặt sau của một ván, suy từ seed nên mọi người trong phòng thấy giống nhau.
 *
 * Băm seed thay vì lấy `seed % n` để không hé ra quan hệ trực tiếp với seed. Băm
 * RIÊNG hoạ tiết và bảng màu (hai muối khác nhau) chứ không băm một lần rồi lấy
 * `h % 70`: băm một lần thì hai chiều dính nhau — cùng một hoạ tiết sẽ luôn kéo
 * theo đúng một bảng màu ở những seed cách nhau bội số của 10.
 */
export function backForSeed(seed: number): CardBack {
  const bam = (muoi: number): number => Math.imul((seed >>> 0) + muoi, 2654435761) >>> 0;
  const ht = HOA_TIET_DUNG[bam(0) % HOA_TIET_DUNG.length]!;
  const mau = BANG_MAU_DUNG[bam(0x9e3779b9) % BANG_MAU_DUNG.length]!;
  return `${ht}.${mau}` as CardBack;
}

export interface GameView {
  cols: number;
  rows: number;
  cards: PublicCard[];
  players: PublicPlayer[];
  currentId: string;
  moves: number;
  matchedPairs: number;
  totalPairs: number;
  status: string;
  timeLeft: number | null;
  /** Giây còn lại của lượt hiện tại (đồng hồ lượt). */
  turnTimeLeft: number | null;
  /** Đồng hồ lượt đang ĐỨNG (người tới lượt mất kết nối) — client đóng băng số, không coi là "bàn đứng im".
   *  Chỉ THÊM (20.11.2026): client cũ bỏ qua. */
  turnPaused?: boolean;
  /**
   * Giây còn lại của giai đoạn HÉ MỞ CẢ BÀN; null = không đang hé mở.
   *
   * Không có nó thì phòng online chơi Chớp nhoáng phải TỰ ĐOÁN còn bao lâu —
   * đúng cái chế độ mà từng giây đều đáng giá. Dùng cho cả thẻ Mắt thần (hé cả
   * bàn 5 giây), vì cùng một `revealUntil`.
   */
  peekLeft: number | null;
  /** Giây đã trôi của ván — client tự đếm tiếp giữa hai lần cập nhật. */
  elapsed: number;
  summary: Summary | null;
  /** Mặt sau lá bài của ván này — server quyết để cả phòng thấy giống nhau. */
  /** Id mặt sau. Hai dạng: id mới `hoạ tiết.bảng màu`, hoặc một trong sáu tên
   *  CŨ khi người nhận là client chưa khai `?bv=2` — xem `backVeCu`. */
  back: CardBack | CardBackCu;
  /** ĐỒNG ĐỘI: mã THÀNH VIÊN được lật lá kế (`currentId` khi đó là mã ĐỘI). Chỉ có ở ván Đồng đội. */
  nguoiLat?: string;
}

/**
 * View ở DẠNG GỬI TRÊN DÂY — bỏ mảng `cards`, chỉ mang những ô KHÔNG phải
 * "úp trơn".
 *
 * Vì sao đáng làm: bàn lớn nhất 88 thẻ thì gần hết một cái view là 88 lần lặp
 * `{"index":n,"state":"down"}` — 27 byte mỗi ô, không mang tin gì mà client
 * chưa biết. Đo thật: view của bàn 88 thẻ là 2.998 byte, trong khi thông tin
 * thực sự mới ("người A vừa lật ô 17") chỉ khoảng 20 byte. Mà cái view ấy đi
 * lại sau MỖI nước lật, kèm cả `predeal` nữa.
 *
 * Ô úp trơn suy ra được từ `n` nên không cần gửi: cái gì không có trong `o` thì
 * là ô úp. Ô trống (`blank`) và ô đang ngửa/đã ghép thì có mặt đầy đủ.
 */
export interface WireView extends Omit<GameView, 'cards'> {
  /** Tổng số ô của bàn. */
  n: number;
  /** Chỉ những ô không phải "úp trơn" — ngửa, đã ghép, hoặc ô trống. */
  o: PublicCard[];
}

/** Gói view lại để gửi. Xem `WireView`. */
export function packView(v: GameView): WireView {
  const { cards, ...con } = v;
  return {
    ...con,
    n: cards.length,
    o: cards.filter((c) => c.state !== 'down' || c.blank)
  };
}

/**
 * Mở gói view nhận được.
 *
 * CHẤP NHẬN CẢ HAI DẠNG một cách có chủ đích: đã có `cards` thì trả nguyên si.
 * Nhờ vậy đổi cách gói không bắt mọi thứ đọc view (client, bộ smoke, công cụ
 * soi) phải đổi cùng một lúc, và server cũ với client mới vẫn nói chuyện được.
 */
export function unpackView(v: GameView | WireView): GameView {
  if ('cards' in v) return v;
  const { n, o, ...con } = v;
  const tra = new Map(o.map((c) => [c.index, c]));
  const cards: PublicCard[] = Array.from({ length: n }, (_, i) =>
    tra.get(i) ?? { index: i, state: 'down' as const });
  return { ...con, cards };
}

/** Chuyển trạng thái engine thành view an toàn để gửi client. */
export function publicView(
  game: MemoryGame,
  now: number,
  connected: (id: string) => boolean
): GameView {
  return {
    cols: game.config.cols,
    rows: game.config.rows,
    cards: game.cards.map((c) => {
      if (c.blank) return { index: c.index, state: 'down' as const, blank: true };
      const matched = game.isMatched(c.index);
      // Chớp nhoáng / thẻ mắt thần hé mở TOÀN BÀN trong vài giây — thiếu điều
      // kiện này thì chế độ đó ở phòng online chỉ hiện một bàn úp im lìm.
      // Vẫn an toàn theo NF-04: engine trên server mới quyết định lúc nào hé.
      const up = matched || game.revealingAll || game.selection.includes(c.index);
      if (!up) return { index: c.index, state: 'down' as const };
      return {
        index: c.index,
        state: matched ? ('matched' as const) : ('up' as const),
        symbol: c.symbol,
        ...(c.power && !c.powerUsed ? { power: c.power } : {})
      };
    }),
    players: game.players.map((p) => publicPlayer(p, connected(p.id))),
    currentId: game.current.id,
    moves: game.moves,
    matchedPairs: game.matched.size,
    totalPairs: game.totalPairs,
    status: game.status,
    timeLeft: game.timeLeft(now),
    turnTimeLeft: game.turnTimeLeft(now),
    ...(game.turnDangDung() ? { turnPaused: true } : {}),
    peekLeft: game.revealUntil > 0 ? Math.max(0, (game.revealUntil - now) / 1000) : null,
    elapsed: Math.floor(game.elapsed(now)),
    summary: game.summary(),
    back: backForSeed(game.config.seed),
    // ĐỒNG ĐỘI: thành viên được lật lá kế — chỉ có ở ván Đồng đội, ván thường không thêm byte nào
    ...(game.vanDoi ? { nguoiLat: game.nguoiLat() ?? '' } : {})
  };
}

export function publicPlayer(p: Player, connected: boolean): PublicPlayer {
  return {
    id: p.id, name: p.name, avatar: p.avatar,
    score: p.score, pairs: p.pairs, bestStreak: p.bestStreak,
    frozenTurns: p.frozenTurns, doubleNext: p.doubleNext,
    forfeited: !!p.forfeited, connected,
    lives: Number.isFinite(p.lives) ? p.lives : null,
    ...(p.thanhVien ? { thanhVien: [...p.thanhVien] } : {}),
    ...(p.vang?.length ? { vang: [...p.vang] } : {}),
    ...(p.capTV ? { capTV: { ...p.capTV } } : {})
  };
}

/**
 * Lọc sự kiện engine trước khi phát cho client: sự kiện 'flip' được gắn thêm
 * symbol (thẻ VỪA lật là thông tin công khai), các sự kiện khác giữ nguyên —
 * chúng không chứa nội dung thẻ úp.
 */
export type PublicEvent = GameEvent | { type: 'flip'; index: number; symbol: string; power?: string };

export function publicEvents(game: MemoryGame, events: GameEvent[]): PublicEvent[] {
  return events.map((e) => {
    if (e.type !== 'flip') return e;
    const card = game.cards[e.index]!;
    return {
      type: 'flip' as const, index: e.index, symbol: card.symbol,
      ...(card.power && !card.powerUsed ? { power: card.power } : {})
    };
  });
}

/* ---------- thông điệp WebSocket ---------- */

/** Client → server. */
export type ClientMsg =
  | { t: 'config'; config: Partial<RoomConfig> }   // chỉ chủ phòng
  | { t: 'start' }                                  // chỉ chủ phòng
  /** NHẮC (19.11.2026): chủ phòng ở phòng chờ nhắc những ai CHƯA sẵn sàng. Server giới hạn
   *  NHAC_CACH_MS một lần; không có "bắt đầu luôn" — ván chỉ mở khi mọi người sẵn sàng. */
  | { t: 'nhac' }
  /**
   * Lật một ô. `seq` là SỐ THỨ TỰ TĂNG DẦN của riêng người gửi.
   *
   * Không có nó thì một nước đi rơi giữa đường là mất luôn: client KHÔNG DÁM
   * gửi lại, vì server không phân biệt được "gửi lại nước cũ" với "lật thêm
   * một thẻ nữa" — hai thứ đó trên dây y hệt nhau. Đó là lý do thật của cảm
   * giác "bấm mà không ăn" trên mạng yếu, và là lỗi kiến trúc chứ không phải
   * lỗi đường truyền: một game đi lần lượt đáng lẽ chỉ cần gửi lại tới khi
   * nhận được là xong.
   *
   * Có `seq`, server nhớ số cuối đã xử của từng người và BỎ QUA tin trùng
   * (vẫn trả về view để client thôi chờ). Nhờ vậy client gửi lại thoải mái.
   * Thiếu `seq` (client cũ) thì server xử như trước, không ai vỡ.
   */
  | { t: 'flip'; index: number; seq?: number }
  /** TÌM THẺ: chọn ô `viTri`; `ms` = giờ chọn máy người chơi tự đo từ lúc thấy câu hỏi (server kẹp — `PhongTimThe.chon`). */
  | { t: 'timChon'; viTri: number; ms?: number }
  /** TÌM THẺ: phiếu độ khó trong lượt biểu quyết (cùng lượt với phiếu số thẻ `chon`). */
  | { t: 'chonKho'; kho: TimTheDoKho }
  /**
   * Xin lại trạng thái hiện tại trên CHÍNH socket đang mở.
   *
   * Trước đây mọi sự cố nhỏ — rơi một tin, bàn có vẻ đứng — đều được "chữa"
   * bằng cách mở lại socket. Mà bắt tay TCP+TLS+WS chính là thứ dễ hỏng nhất
   * trên mạng yếu, nên cách chữa lại làm hỏng thêm đúng lúc đang yếu nhất.
   * Một tin vài chục byte trên đường đã thông thì rẻ hơn nhiều lần.
   */
  | { t: 'resync' }
  /** Nhật ký máy khi có sự cố (`nhat-ky-may.ts`) — server chỉ GHI LOG, không đổi gì. Gói tin MỚI, app cũ không gửi. */
  | { t: 'suCo'; loai: LoaiSuCo; ma?: number; giay?: number; may: NhatKyMay }
  | { t: 'again' }                                  // chủ phòng mở ván mới sau khi kết thúc
  | { t: 'tolobby' }                                // về phòng chờ (một người bấm là đủ)
  /** Bỏ phiếu số thẻ cho ván sắp mở (chỉ lúc `RoomInfo.chon` đang có; `the` phải nằm trong `chon.ds`). Gói tin MỚI — app cũ không gửi. */
  | { t: 'chon'; the: number }
  | { t: 'public'; on: boolean }                    // chủ phòng bật/tắt hiện trong danh sách
  | { t: 'ready'; ready: boolean }                  // sẵn sàng ở lobby
  | { t: 'leave' }                                  // đầu hàng (đang chơi) / rời phòng (lobby)
  | { t: 'cancel' }                                 // chủ phòng huỷ phòng
  | { t: 'emoji'; emoji: string }
  | { t: 'say'; id: string }                       // câu nói nhanh (QUICK_SAYS)
  /**
   * Đổi tên. AI CŨNG đổi được, và đổi được cả trong ván.
   *
   * Tên là thứ duy nhất người khác nhận ra mình, mà nó được nhớ từ lần chơi
   * trước — nên phải sửa được tại chỗ, không bắt thoát phòng ra rồi vào lại.
   */
  | { t: 'rename'; name: string }
  /**
   * Chủ phòng mời một người ra khỏi phòng.
   *
   * Dùng khi ai đó vào nhầm, hoặc khi một người rớt mạng và cả phòng phải chờ
   * hết hạn giữ chỗ mới đi tiếp được.
   *
   * `xem: true` (25.11.2026, chủ dự án: "bot đợi lâu quá đừng kick người chơi mà chuyển họ về vai trò người xem"): chỉ ở
   * PHÒNG CHỜ — người đó trả ghế nhưng được báo mã `sang-xem`, app tự nối lại làm NGƯỜI XEM thay vì bị đưa ra sảnh.
   * Server cũ bỏ qua cờ này (mời ra như thường); app cũ nhận mã lạ thì coi như bị mời ra.
   */
  | { t: 'kick'; playerId: string; xem?: boolean }
  /**
   * MÁY CHƠI CÙNG (1.6.0) — chỉ chủ phòng, chỉ ở phòng chờ. `add` thêm một máy (còn chỗ trong
   * `maxPlayers`), `set` đổi mức, `remove` bỏ máy. Máy luôn sẵn sàng, chạy trên server.
   */
  | { t: 'bot'; op: 'add' | 'set' | 'remove'; id?: string; level?: string }
  /**
   * ĐỒNG ĐỘI (chủ phòng, ở phòng chờ): `on` bật/tắt chế độ; `playerId` + `doi` chuyển một người
   * sang đội kia. Gói tin MỚI — không đổi `config` đang có.
   */
  | { t: 'doi'; on?: boolean; playerId?: string; doi?: DoiId }
  /** ĐỒNG ĐỘI: chỉ một lá úp cho đồng đội (đang trong ván). */
  | { t: 'chi'; index: number }

  | { t: 'ping' }
  /**
   * Báo còn sống. KHÁC `ping`: `ping` do server tự trả lời (setWebSocketAutoResponse)
   * nên KHÔNG đánh thức Durable Object — nghĩa là DO không biết ai còn kết nối.
   * Mất mạng kiểu cắt TCP không sinh sự kiện close, nên nếu chỉ dựa vào close thì
   * server tưởng người đó vẫn đang chơi: đối thủ ngồi nhìn bàn im mà không được
   * báo gì, và hạn 30 giây xử thua cũng không bao giờ chạy. Tin này đi thẳng vào
   * DO để nó ghi mốc "lần cuối thấy còn sống".
   */
  | { t: 'alive' };

export interface RoomInfo {
  code: string;
  hostId: string;
  config: RoomConfig;
  players: PublicPlayer[];
  status: 'lobby' | 'countdown' | 'playing' | 'ended';
  /**
   * ĐANG CHỌN SỐ THẺ (xem `luaChonSoThe`): `ds` ba lựa chọn, `phieu` id người chơi → số đã chọn, `con` ms còn lại LÚC GỬI
   * (không gửi mốc tuyệt đối — đồng hồ máy khách lệch), `id` đổi mỗi lượt chọn. Chỉ THÊM: app cũ bỏ qua, không thấy popup,
   * coi như không bỏ phiếu rồi vào ván như thường.
   */
  chon?: {
    id: number; ds: number[]; phieu: Record<string, number>; con: number;
    /** ĐÃ CHỐT, đang diễn hiệu ứng (24.11.2026): hết `con` ms thì server đếm ngược vào ván. Không nhận phiếu nữa. */
    ket?: KetChon & { con: number };
    /** TÌM THẺ: biểu quyết thêm ĐỘ KHÓ cùng lượt. `ket` có khi đã chốt. */
    kho?: { phieu: Record<string, TimTheDoKho>; ket?: TimTheDoKho };
  };
  /**
   * Số ván đã XONG trong loạt của phòng (23.11.2026). CÓ trường này = server tự đếm tỷ số loạt (`players[].thang`) →
   * client lấy theo server, không tự cộng nữa. Server cũ không gửi → client đếm tại chỗ như trước.
   */
  soVan?: number;
  /** Id những người đã bấm "chơi lại" sau khi ván kết thúc. Cần gửi cho client
   *  vì trước đây bấm xong không ai biết ai đã bấm — kể cả chính mình. */
  againVotes?: string[];
  /** Có hiện trong danh sách phòng công khai không (ON-10). Chủ phòng bật/tắt
   *  được ngay ở phòng chờ, nên client phải thấy trạng thái hiện tại. */
  congKhai: boolean;
  /**
   * PHÒNG THI ĐẤU (22.11.2026, mockup duyệt https://claude.ai/artifact/74bGgXpFDdDXSEXVwEWe6k mục 4): máy chủ ghép người
   * và tự dẫn — KHÔNG có chủ phòng (`hostId` rỗng), phòng kín, đủ người là tự đếm ngược. Client giấu mọi nút của chủ phòng.
   */
  thiDau?: true;
  /** NGƯỜI XEM đang mở phòng (19.11.2026) — chip mặt + tên trong hàng trên cùng. Server cũ thiếu = []. */
  xem?: NguoiXem[];
}

/** Một người xem: tên tự đặt, mặt thú server gán theo tên (ổn định giữa các lần vào), ảnh Google nếu có. */
/** `mat`: avatar hồ sơ nếu app gửi, không thì băm theo tên. `mau`: màu hồ sơ (25.11.2026), có thì kèm. */
export interface NguoiXem { ten: string; mat: string; anh?: string; mau?: string; tk?: string }

/** Chủ phòng nhắc được bao lâu một lần (ms). */
export const NHAC_CACH_MS = 10_000;

/**
 * MỘT DÒNG trong danh sách phòng công khai (ON-10).
 *
 * Cố tình MỎNG: chỉ đủ để người chơi quyết định có vào hay không. Không mang
 * danh sách người chơi, không mang cấu hình đầy đủ — danh sách này ai cũng đọc
 * được mà không cần vào phòng, nên càng ít thứ rò ra càng tốt, và mỗi byte đều
 * nhân với số phòng đang mở.
 *
 * `chuPhong` là TÊN CHỦ PHÒNG: phòng không có tên riêng, người chơi nhận ra nó
 * qua "Phòng của Kiên". Không bắt gõ thêm một cái tên nữa.
 */
export interface PublicRoom {
  code: string;
  chuPhong: string;
  avatar: string;
  /** Ảnh Google của chủ phòng, nếu có. */
  anh?: string;
  /** Màu hồ sơ của chủ phòng (25.11.2026), nếu có. */
  mau?: string;
  /** Mã nước (cờ) của chủ phòng (11.12.2026), nếu có. */
  qg?: string;
  /** Mã người chơi mờ của chủ phòng (16.12.2026), nếu có. */
  tk?: string;
  /** Số người đang ở trong phòng, và trần của phòng. */
  nguoi: number;
  toiDa: number;
  /** Số THẺ (không phải số cặp) — người chơi đọc bằng số thẻ ở mọi màn khác. */
  the: number;
  /** Mốc tạo phòng, để client sắp phòng mới lên trước. */
  luc: number;
  /**
   * ĐANG CHƠI (19.11.2026): phòng đã vào ván vẫn nằm trong sổ để người khác vào XEM. Chỉ trả cho
   * client khai `?v=2` ở /api/rooms/public — client cũ không biết cờ này sẽ vẽ nó như phòng còn chỗ.
   */
  dangChoi?: boolean;
  /** Tên những người đang chơi (chỉ phòng `dangChoi`) — dòng danh sách ghi "Kiên, Linh". */
  ten?: string[];
}

/**
 * Toàn bộ nội dung bàn, để client lật thẻ hiện ngay không phải chờ vòng đi-về.
 * Bật/tắt bằng `PREDEAL` ở `apps/server/src/flags.ts`.
 *
 * Vì sao là thông điệp RIÊNG chứ không thêm field vào `GameView`: trộn vào view
 * là mọi chỗ đang vẽ từ view đều có thể vô tình vẽ ra thẻ úp. Tách ra thì
 * `view.cards[].symbol` của thẻ úp vẫn rỗng đúng như trước, và client phải cố ý
 * đi lấy chỗ khác mới có — không lấy được do nhầm.
 *
 * Gửi kèm MỖI lần gửi view, không phải chỉ lúc bắt đầu ván: xáo thẻ và thẻ đặc
 * biệt Tráo đổi đều đổi chỗ thẻ giữa ván, nên bản đồ theo index sẽ lệch. Gửi lại
 * cả bàn thì không bao giờ lệch — bàn to nhất cũng chỉ vài trăm byte, rẻ hơn
 * nhiều so với một lớp logic đồng bộ hoá sai lúc nào không biết.
 */
export interface PredealMsg {
  t: 'predeal';
  /** index thẻ → symbol. Thẻ trống (`blank`) không có mặt. */
  symbols: Record<number, string>;
}

/** Dựng bản đồ index → symbol cho cả bàn. */
export function predealSymbols(game: MemoryGame): Record<number, string> {
  const out: Record<number, string> = {};
  for (const c of game.cards) if (!c.blank) out[c.index] = c.symbol;
  return out;
}

/** Server → client. */
export type ServerMsg =
  | PredealMsg
  /**
   * `flipSeq` = số thứ tự nước lật cuối server đã xử của người này.
   *
   * Client nhảy bộ đếm của mình lên trên con số đó. Không có nó thì một người
   * tải lại trang giữa ván sẽ bắt đầu đếm lại từ đầu, và mọi nước đi của họ bị
   * chốt chống trùng nuốt sạch — im lặng, không lỗi, không cách nào đoán ra.
   */
  | { t: 'welcome'; playerId: string; token: string; room: RoomInfo; spectator?: boolean; flipSeq?: number }
  | { t: 'room'; room: RoomInfo }
  | { t: 'state'; view: GameView | WireView }
  /** TÌM THẺ: trạng thái ván (mỗi lần đổi pha / có người chọn). App cũ không bao giờ nhận — bị chặn ở Bắt đầu. */
  | { t: 'tim'; view: TimView }
  | { t: 'countdown'; endsInMs: number; firstId: string; firstName: string }
  | { t: 'events'; events: PublicEvent[]; view: GameView | WireView }
  /** `ten`: chỉ có khi NGƯỜI XEM gửi (`from` = `xem:<tên>`, không ứng với người chơi nào) — client hiện tên này. App cũ bỏ qua.
   *  `tinh`: chỉ có khi MÁY gửi (bot-chat.ts, 01.12.2026) — tình huống máy phản ứng, client chỉ dùng để đo GA. App cũ bỏ qua.
   *  `combo`: phát ĐẦU của combo hai phát (đề xuất 122 kịch bản, 01.12.2026) — chỉ để GA đếm kiểu lời; phát sau không mang `tinh`. */
  | { t: 'emoji'; from: string; emoji: QuickEmoji; ten?: string; tinh?: string; combo?: boolean }
  /** `tinh` / `combo`: như `emoji` — máy nói câu nói nhanh từ 01.12.2026 (app cũ vẫn vẽ bong bóng câu như của người). */
  | { t: 'say'; from: string; id: QuickSay; tinh?: string; combo?: boolean }
  /** ĐỒNG ĐỘI: đồng đội chỉ một lá úp — server CHỈ gửi cho đồng đội của `from` (đội kia không nhận). */
  | { t: 'chi'; from: string; index: number }

  /** `code` để client DỊCH (message là tiếng Việt, chỉ để dự phòng cho client cũ). */
  | { t: 'closed'; message: string; code?: 'cancelled' | 'kicked' | 'thiDau' | 'sang-xem' }
  | { t: 'error'; code: string; message: string; /** tên người liên quan (vd. `doi-client-cu`) — client tự dịch câu */ ten?: string[] }
  | { t: 'pong' }
  /** Chủ phòng nhắc BẠN bấm Sẵn sàng (chỉ gửi tới người chưa sẵn sàng). Client cũ bỏ qua. */
  | { t: 'nhac'; from: string };

/**
 * ẢNH ĐẠI DIỆN GOOGLE (11.11.2026, mockup duyệt https://claude.ai/artifact/8RyNFCMoTUEE2w8SP5Xybj).
 * Client gửi lên nên KHÔNG tin: chỉ nhận ảnh trên máy chủ ảnh của Google, https, không ký tự lạ —
 * không ai chèn được ảnh/địa chỉ theo dõi của nơi khác vào phòng của người khác.
 */
export function anhHopLe(s: string | null | undefined): string | undefined {
  if (!s || s.length > 512) return undefined;
  return /^https:\/\/lh[3-6]\.googleusercontent\.com\/[A-Za-z0-9_\-/=.~%]+$/.test(s) ? s : undefined;
}

/*
 * TỶ SỐ LOẠT VỚI ĐỒNG ĐỘI (01.12.2026, chủ dự án: "có lần tôi chơi với bot online thấy tỷ số bot thắng từ -1 rồi tăng lên 0 —
 * bug này có vẻ chưa được giải quyết"). Từ 23.11.2026 server tự đếm `thang` theo NGƯỜI trong phòng, nhưng ván ĐỒNG ĐỘI thì
 * người đứng đầu bảng là ĐỘI (`doi-1`…) — server tra `room.players` theo mã đội, hụt → không ai được +1. Client tra tỷ số
 * theo TÊN ĐỘI ("Kiên & Máy") → cũng hụt → đội thắng có số 0, bảng kết quả cuộn số cũ `n - 1` = "-1 → 0".
 * (Lần sửa 28.11.2026 ở Tìm Thẻ — tra theo "Bạn" thay tên thật — là cùng triệu chứng, khác chỗ.)
 */
/** Ai được +1 tỷ số loạt khi ván xong: người đứng đầu, hay MỌI thành viên của đội đứng đầu. Hoà thì không ai. */
export function nguoiThangLoat(ranking: readonly { id: string; thanhVien?: readonly string[] }[], hoa: boolean): string[] {
  const nhat = ranking[0];
  if (!nhat || hoa) return [];
  return nhat.thanhVien?.length ? [...nhat.thanhVien] : [nhat.id];
}
/**
 * Tỷ số loạt theo TÊN từ `RoomInfo.players` (server đếm). Phòng có đội ghép (hai người cùng số đội) thì thêm khoá TÊN ĐỘI —
 * ghép tên thành viên theo thứ tự vào phòng bằng " & " như server dựng ván — giá trị = số ván ÍT NHẤT của thành viên (đội
 * giữ nguyên suốt loạt thì mọi thành viên bằng nhau; đổi đội giữa loạt thì chỉ tính ván cả đội cùng thắng).
 */
export function thangLoatTheoTen(players: readonly { name: string; thang?: number; doiSo?: DoiId }[]): Record<string, number> {
  const ra: Record<string, number> = Object.fromEntries(players.map((p) => [p.name, Math.max(0, p.thang ?? 0)]));
  const doi = new Map<DoiId, { name: string; thang?: number }[]>();
  for (const p of players) if (p.doiSo) doi.set(p.doiSo, [...(doi.get(p.doiSo) ?? []), p]);
  if (![...doi.values()].some((tv) => tv.length > 1)) return ra;
  for (const tv of doi.values()) {
    if (tv.length < 2) continue;
    ra[tv.map((p) => p.name).join(' & ')] = Math.min(...tv.map((p) => Math.max(0, p.thang ?? 0)));
  }
  return ra;
}
