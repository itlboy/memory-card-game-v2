/**
 * MÁY BIẾT CHAT (01.12.2026, chủ dự án duyệt đề xuất "Bot biết chat" — 20 tình huống, tính cách theo cấp; CÙNG NGÀY
 * chủ dự án duyệt đề xuất 122 kịch bản (artifact GBEh7WXwWH9Wn8CwXWqaUK) — bảng `KICH_BAN` dưới đây).
 *
 * Máy thả emoji / câu nói nhanh theo diễn biến ván bằng ĐÚNG bong bóng chat người chơi đang dùng (EmojiBlast, LoiNoi).
 * Máy vẫn mang nhãn máy + mặt/tên con vật của cấp — KHÔNG giả làm người (chủ dự án bỏ bot giả người 29.11.2026).
 *
 * Module THUẦN (không DOM, không đồng hồ thật — mốc giờ do bên gọi đưa vào): web (đấu máy offline, Tìm Thẻ) và server
 * (máy trong phòng online, room.ts) dùng chung. Các phần:
 *  - `botChat()` — một tình huống + cấp máy + rng + trí nhớ chat của máy đó → có nói không, nói gì, trễ bao lâu.
 *  - `chonLoiLo()` — một LÔ tình huống (cùng một khoảnh khắc) → máy nào nói gì; mỗi máy rút thăm MỘT lần mỗi lô, nhiều
 *    máy cùng bàn thì nói lệch nhau, không đồng thanh.
 *  - `TheoDoiBotChat` — đọc dòng GameEvent của ván ghép cặp, sinh TÌNH HUỐNG (ăn may, máy quên lá, người cướp cặp…).
 *    "Đã từng lộ" theo dõi TỪ CHÍNH các sự kiện lật/xáo của ván (cùng nghĩa với `seen` của engine).
 *  - `TheoDoiTimThe` — như trên cho Tìm Thẻ.
 *  - `nhoDauVan` / `nhoKetVan` — NHỚ NGƯỜI CHƠI qua các ván (tái đấu, thua 3 ván liền, lần đầu thắng Rồng thần…). Web lưu
 *    localStorage theo cấp máy; server giữ trong phạm vi phòng.
 *  - `DemSpam` — người gửi ≥ 3 emoji trong 5 giây thì máy chỉ đáp MỘT lần.
 *
 * LUẬT CHO KHỎI PHIỀN (đề xuất đã duyệt): ≤ 1 lần nói mỗi `BOT_CHAT_CACH_MS` mỗi máy; mỗi tình huống chỉ ~30–45% có phản
 * ứng (Gà mờ nói nhiều nhất, Rồng thần ít nhất); người gửi emoji thì ~60% máy đáp sau 1–2 giây; không lặp một emoji hai
 * lần liền; trễ 0,6–1,5 giây như người bấm. Câu nói nhanh tối đa `BOT_CHAT_NOI_TOI_DA` câu/ván/máy (hết thì rơi về
 * emoji), combo 2 emoji tối đa `BOT_CHAT_COMBO_TOI_DA` lần/ván/máy. CHỈ emoji thường (`EMOJI_NHOM` trừ premium), câu nói
 * chỉ mã có sẵn trong `QUICK_SAYS` (đã dịch đủ 28 thứ tiếng) — test canh.
 */
import type { BotLevel } from './bot.js';
import { EMOJI_PREMIUM, type QuickEmoji, type QuickSay } from './online.js';
import { isDraw } from './scoring.js';
import { timTheDiem, timTheThuongNhanh, type TimTheKetQua, type VanTimThe } from './tim-the.js';
import type { GameEvent, Mode, Summary } from './types.js';

/* ---------- kịch bản ---------- */

/**
 * Các tình huống máy có thể nói. Tên CỐ ĐỊNH — đi vào GA (`bot_chat` · `tinh_huong`), đổi là đứt số liệu.
 * 22 tên đầu có từ bản 1.11.17 — GIỮ NGUYÊN.
 */
export const BOT_CHAT_TINH = [
  // — có từ 1.11.17 —
  'chao', 'mayGhep', 'mayQuen', 'nguoiCuop', 'nguoiChuoi', 'nguoiTruot', 'nguoiTreu', 'nguoiKhen', 'satNut', 'biDanXa',
  'mayThang', 'mayThua', 'hoa', 'nguoiIm', 'timNhanh', 'timSai', 'nguoiMay', 'mayMay', 'nguoiMay2', 'capCuoi', 'nguoiChao',
  'nguoiEmoji',
  // — 01.12.2026, đề xuất 122 kịch bản —
  // Đầu ván
  'nguoiVaoSau', 'vanDauTien', 'banTo', 'banNho', 'taiDauMayThang', 'taiDauMayThua', 'luatKho', 'choiKhuya', 'demNguoc',
  // Máy chơi
  'mayGhepDau', 'mayGhep4', 'mayQuen2', 'mayAnNhoNguoi', 'mayTruot3', 'mayDanLen', 'mayGoHoa', 'mayLatNguoc', 'mayAnCapNguoiBo',
  'mayBiDongBang', 'mayDinhBom', 'mayDuocX2',
  // Người chơi
  'nguoiGhepDau', 'nguoiChuoi6', 'nguoiTruot5', 'nguoiQuenLaMinh', 'nguoiLatLai', 'nguoiIm25', 'nguoiNhanh', 'nguoiDanLen',
  'nguoiGoHoa', 'nguoiQuayLai', 'nguoiLoiNguoc',
  // May & xui
  'nguoiMay3', 'mayMay2', 'nguoiTruotKeBen', 'nguoiDinhBom', 'nguoiX2An', 'nguoiBiDongBang', 'xaoPhaMay',
  // Tỉ số & căng thẳng
  'mayDanXa', 'nuaBanHoa', 'capQuyetDinh', 'mayChiConHoa', 'nguoiHetCua', 'dongHoSap', 'haiNguoiNgang', 'mayLenDau', 'vanKeoDai',
  // Cuối ván
  'mayThangSatNut', 'mayThangDam', 'mayThuaSatNut', 'mayThuaDam', 'nguoiThangKhongQuen', 'thangRongThan', 'sauVanConNgoi',
  'nguoiRoiPhong', 'thang3VanLien',
  // Đối đáp khi người chat
  'nguoiCuoi', 'nguoiKhoc', 'nguoiGian', 'nguoiYeu', 'nguoiLua', 'nguoiTreuKhiThua', 'nguoiChe', 'nguoiChapTay', 'nguoiPremium',
  'noiMayMan', 'noiGG', 'noiAnMay', 'noiVanNua', 'noiChoChut', 'nguoiSpam',
  // Luật đặc biệt & chế độ
  'banVuaXao', 'nguoiX2HaiLan', 'doiChoPhaNguoi', 'hetXemTruoc', 'chopNhoangMayNho',
  // Tìm Thẻ
  'timNguoiNhanh', 'timNguoiSai', 'timMay3', 'timCaHaiSai', 'timCauCuoi', 'timKhongSai',
  // Nhiều máy cùng bàn
  'mayBiMayCuop', 'mayChaoNhau', 'mayYeuTreu', 'mayYeuThan', 'gaMoCoVu', 'haiMayAnMay',
  // Nhịp dài, ngoài một ván
  'vanDauNgay', 'quayLai3Ngay', 'lenBacTriNho', 'thangCapCaoHon', 'van10Ngay', 'chuoiThuThach7'
] as const;
export type BotChatTinh = (typeof BOT_CHAT_TINH)[number];

/** Một lời: emoji, câu nói nhanh `{ s }`, hoặc combo hai phát cách nhau `BOT_CHAT_COMBO_MS` `{ c }`. */
export interface BotChatNoi { s: QuickSay }
export interface BotChatCombo { c: readonly [QuickEmoji, QuickEmoji | BotChatNoi] }
export type BotChatMau = QuickEmoji | BotChatNoi | BotChatCombo;

const laNoi = (m: unknown): m is BotChatNoi => typeof m === 'object' && m !== null && 's' in m;
const laCombo = (m: unknown): m is BotChatCombo => typeof m === 'object' && m !== null && 'c' in m;

/**
 * Đọc một ô của bảng: các lời cách nhau dấu cách (rút ngẫu nhiên), `@ma` = câu nói nhanh, `a→b` = combo, `—` = im.
 * Cùng ký hiệu với bảng đề xuất để đối chiếu từng dòng.
 */
function doc(o: string): readonly BotChatMau[] {
  if (o === '—') return [];
  const mot = (x: string): QuickEmoji | BotChatNoi => (x.startsWith('@') ? { s: x.slice(1) as QuickSay } : (x as QuickEmoji));
  return o.split(' ').filter(Boolean).map((x): BotChatMau => {
    const [a, b] = x.split('→');
    return b === undefined ? mot(a!) : { c: [a as QuickEmoji, mot(b)] };
  });
}

/** Thứ tự cột: Gà mờ · Gà cứng · Báo đen · Mãnh hổ · Rồng thần. */
const THU_CAP: Record<BotLevel, number> = { easy: 0, normal: 1, hard: 2, insane: 3, divine: 4 };
const CAP_THEO_THU: readonly BotLevel[] = ['easy', 'normal', 'hard', 'insane', 'divine'];
type Dong = readonly [string, string, string, string, string];

/**
 * BẢNG KỊCH BẢN — chép từ đề xuất 122 kịch bản (01.12.2026), mỗi dòng 5 cột theo cấp. 🐣 ngây ngô cổ vũ · 🐥 thân thiện
 * hơi lém · 🐆 tự tin trêu nhẹ · 🐯 hùng hổ · 🐉 điềm tĩnh ít nói.
 */
const KICH_BAN: Record<BotChatTinh, Dong> = {
  // Đầu ván
  chao: ['👋 🥰', '👋 😊', '😏', '💪 🔥', '—'],
  nguoiVaoSau: ['👋', '@chao', '👀', '💪', '🙏'],
  vanDauTien: ['@mayMan', '@mayMan', '😏', '💪', '🙏'],
  banTo: ['😱', '🤯', '😎', '🔥', '✨'],
  banNho: ['😊', '✌️', '😴', '💪', '😴'],
  taiDauMayThang: ['🥰', '😊', '😏', '😈', '🙏'],
  taiDauMayThua: ['💪', '💪', '👀', '🔥', '🙏'],
  luatKho: ['😮', '🤩', '😎', '🔥', '✨'],
  choiKhuya: ['😴', '😴', '👀', '💪', '🙏'],
  demNguoc: ['🤞', '@batDau', '😏', '🔥', '—'],
  // Máy chơi
  mayGhepDau: ['😊', '✌️', '😏', '💪', '—'],
  mayGhep: ['🥳 😊', '😊 ✌️', '😏 😎', '🔥 💪', '😴'],
  mayGhep4: ['🤩', '😎', '😈', '🔥→🔥', '✨'],
  mayQuen: ['😅 🙈', '🤔 😅', '🙄 😅', '🤯 😡', '🤔'],
  mayQuen2: ['😭', '🤭', '🙄', '😡', '🤔'],
  mayAnNhoNguoi: ['🙈 @camOn', '@camOn', '😏', '😈', '🙏'],
  mayTruot3: ['😢', '😅', '🙄', '😡', '—'],
  mayDanLen: ['🥳', '😊', '😎', '💪', '—'],
  mayGoHoa: ['😮', '✌️', '😏', '🔥', '—'],
  mayLatNguoc: ['😱→🥳', '🤩', '😎', '🏆', '✨'],
  mayAnCapNguoiBo: ['🤭', '🤭', '😏', '😈', '🤔'],
  mayBiDongBang: ['😢', '😅', '🙄', '😡', '😴'],
  mayDinhBom: ['😱', '🤯', '🙄', '😡', '🤔'],
  mayDuocX2: ['🤩', '😎', '😏', '🔥', '✨'],
  // Người chơi
  nguoiGhepDau: ['👏', '👍', '—', '—', '—'],
  nguoiChuoi: ['👏 😍', '🤩 👍 😮', '🤔 👀', '😱 👀', '💯 😮'],
  nguoiChuoi6: ['@gioi', '@hay', '😮', '🤯', '💯'],
  nguoiTruot: ['🤞', '🤞 🤭', '🐢', '😏', '—'],
  nguoiTruot5: ['@mayMan', '🤞', '🐌', '🐔', '🙏'],
  nguoiCuop: ['😮 👏', '😮 👍', '👀', '😡', '😮'],
  nguoiQuenLaMinh: ['🙈', '🤭', '🤡', '😏', '🤔'],
  nguoiLatLai: ['🤔', '🤭', '🙄', '🐢', '—'],
  nguoiIm: ['😴', '👀 😴', '👀', '🐢', '—'],
  nguoiIm25: ['😴', '😴', '🐌', '🐢', '😴'],
  nguoiNhanh: ['😮', '🤩', '👀', '🔥', '✨'],
  nguoiDanLen: ['👏', '😮', '👀', '😡', '—'],
  nguoiGoHoa: ['😮', '😮', '🤔', '💪', '—'],
  nguoiQuayLai: ['👋', '👋', '👀', '💪', '🙏'],
  nguoiLoiNguoc: ['😱', '😱', '😮', '🤯', '💯'],
  // May & xui
  nguoiMay: ['😮 🎉', '🤭', '🙄', '😡', '🤔'],
  nguoiMay2: ['⭐ 😍', '😮 🤭', '👀 🤔', '🤯', '🤔'],
  nguoiMay3: ['@anMay', '@anMay', '🤡', '😡', '👀'],
  mayMay: ['😱 🥳', '🤭 😊', '😎', '💪', '✨'],
  mayMay2: ['@anMay', '@anMay', '😏', '😈', '🙏'],
  nguoiTruotKeBen: ['😅', '🤭', '😏', '😈', '—'],
  nguoiDinhBom: ['😱', '@tiec', '🤭', '😈', '—'],
  nguoiX2An: ['🎉', '👏', '👀', '😡', '💯'],
  nguoiBiDongBang: ['🙈', '🤭', '😏', '😈', '—'],
  xaoPhaMay: ['😭', '@den', '🙄', '😡', '🤔'],
  // Tỉ số & căng thẳng
  satNut: ['😱', '😱', '👀', '🔥', '—'],
  capCuoi: ['🥳', '🥳 😊', '😏', '🔥', '—'],
  biDanXa: ['😭', '😅 😭', '😅', '😡', '🤔'],
  mayDanXa: ['🙈', '😎', '😏', '🏆', '😴'],
  nuaBanHoa: ['🤞', '😮', '👀', '💪', '—'],
  capQuyetDinh: ['🤞', '😱', '👀', '🔥', '✨'],
  mayChiConHoa: ['🤞', '🤞', '🤔', '💪', '—'],
  nguoiHetCua: ['🥰', '@choiTiep', '😏', '😈', '🙏'],
  dongHoSap: ['😱', '👀', '🐢', '🐢', '—'],
  haiNguoiNgang: ['👀', '👀', '😏', '🔥', '—'],
  mayLenDau: ['🤩', '😎', '😎', '💪', '✨'],
  vanKeoDai: ['😴', '😅', '🙄', '😡', '😴'],
  // Cuối ván
  mayThang: ['🎉 😊 😮', '😎 🎉', '😎 🏆', '🏆 💪', '✨'],
  mayThangSatNut: ['😅', '😅 @gg', '😏', '🔥', '🙏'],
  mayThangDam: ['🙈', '😎', '😈', '🏆', '😴'],
  mayThua: ['👏 🥰', '👏 👋', '😮 👏', '😭 🙏', '🙏 💯'],
  mayThuaSatNut: ['@tiec', '@tiec', '🤔', '😡', '🙏'],
  mayThuaDam: ['@gioi', '@gioi', '😮', '🤯', '💯'],
  hoa: ['🤭', '🤭 ✌️', '✌️', '💪', '🙏'],
  nguoiThangKhongQuen: ['🤩', '💯', '😮', '🤯', '💯'],
  thangRongThan: ['—', '—', '—', '—', '🙏→@gg'],
  sauVanConNgoi: ['@vanNua', '@vanNua', '😏', '💪', '—'],
  nguoiRoiPhong: ['👋', '@tamBiet', '👋', '💪', '🙏'],
  thang3VanLien: ['😭', '@gioi', '😮', '😡', '💯'],
  // Đối đáp khi người chat
  nguoiChao: ['👋 🥰', '👋', '😏', '💪', '🙏'],
  nguoiTreu: ['🙈', '🙈 🤭', '😈 😏', '😈 😡', '😴'],
  nguoiKhen: ['🥰', '😊 👍', '😎 ✌️', '💪', '🙏'],
  nguoiEmoji: ['😊 🥰', '😊 👍', '😏 😎', '💪 🔥', '🙏'],
  nguoiCuoi: ['🤣', '😂', '😏', '😡', '—'],
  nguoiKhoc: ['🥰', '🤞', '😏', '😈', '🙏'],
  nguoiGian: ['🙈', '🤭', '😈', '😡', '😴'],
  nguoiYeu: ['❤️', '😊', '😎', '💪', '🙏'],
  nguoiLua: ['🔥', '🔥', '😎', '🔥', '✨'],
  nguoiTreuKhiThua: ['🤭', '🤭', '😏', '😈', '😴'],
  nguoiChe: ['😢', '😅', '🙄', '😡', '🤔'],
  nguoiChapTay: ['🙏', '🙏', '✌️', '💪', '🙏'],
  nguoiPremium: ['😍', '🤩', '👀', '😮', '✨'],
  noiMayMan: ['@mayMan', '🤞', '😏', '💪', '🙏'],
  noiGG: ['@gg', '@gg', '✌️', '💪', '🙏'],
  noiAnMay: ['🙈', '🤭', '😎', '😡', '🤔'],
  noiVanNua: ['@dongY', '@dongY', '😏', '💪', '🙏'],
  noiChoChut: ['@dongY', '👍', '👀', '💪', '🙏'],
  nguoiSpam: ['🙈', '🤭', '🙄', '😡', '😴'],
  // Luật đặc biệt & chế độ
  banVuaXao: ['😱', '🤯', '👀', '🔥', '😴'],
  nguoiX2HaiLan: ['🎉', '🤩', '👀', '😡', '💯'],
  doiChoPhaNguoi: ['🙈', '🤭', '😈', '😈', '—'],
  hetXemTruoc: ['🤞', '🤔', '😏', '💪', '✨'],
  chopNhoangMayNho: ['😮', '😎', '😎', '💪', '✨'],
  // Tìm Thẻ
  timNhanh: ['🥳 😊', '✌️ 😊', '😎', '💪 🔥', '✨'],
  timSai: ['😅 🙈', '😅', '🙄', '😡', '🤔'],
  timNguoiNhanh: ['👏', '😮', '👀', '😡', '💯'],
  timNguoiSai: ['🤞', '🤭', '🐢', '😏', '—'],
  timMay3: ['🥳', '😎', '😈', '🔥', '✨'],
  timCaHaiSai: ['🤭', '😅', '🤔', '🤯', '🤔'],
  timCauCuoi: ['🤞', '😱', '👀', '🔥', '—'],
  timKhongSai: ['😍', '🤩', '😮', '🤯', '💯'],
  // Nhiều máy cùng bàn
  mayBiMayCuop: ['😭', '😅', '🙄', '😡', '🤔'],
  mayChaoNhau: ['👋', '👋', '😏', '💪', '🙏'],
  mayYeuTreu: ['🤭', '🤭', '😏', '😈', '—'],
  mayYeuThan: ['😭', '😅', '—', '—', '—'],
  gaMoCoVu: ['🤞', '🤞', '—', '—', '—'],
  haiMayAnMay: ['😮', '🤭', '👀', '🤯', '🤔'],
  // Nhịp dài, ngoài một ván
  vanDauNgay: ['👋', '😊', '😏', '💪', '🙏'],
  quayLai3Ngay: ['🥰', '👋', '👀', '💪', '🙏'],
  lenBacTriNho: ['🎉', '🤩', '😮', '💪', '💯'],
  thangCapCaoHon: ['🥳', '🤩', '😮', '🤯', '💯'],
  van10Ngay: ['🥰', '💪', '😏', '🔥', '🙏'],
  chuoiThuThach7: ['🎉', '🔥', '😎', '🔥', '✨']
};

/** Bộ lời từng cấp (dựng từ `KICH_BAN`). Mảng rỗng = cấp đó IM ở tình huống ấy. */
export const BOT_CHAT_EMOJI: Record<BotLevel, Record<BotChatTinh, readonly BotChatMau[]>> = Object.fromEntries(
  CAP_THEO_THU.map((cap) => [cap, Object.fromEntries(BOT_CHAT_TINH.map((t) => [t, doc(KICH_BAN[t][THU_CAP[cap]]!)]))])
) as Record<BotLevel, Record<BotChatTinh, readonly BotChatMau[]>>;

/** Tỷ lệ phản ứng mỗi tình huống thường (đề xuất: ~30–45%; Gà mờ nói nhiều nhất, Rồng thần ít nhất). */
export const BOT_CHAT_TI_LE: Record<BotLevel, number> = { easy: 0.45, normal: 0.4, hard: 0.36, insane: 0.36, divine: 0.3 };
/** Chào đầu ván: 50% (đề xuất mục 1). */
export const BOT_CHAT_TI_LE_CHAO = 0.5;
/** Đáp lại emoji / câu nói của người: ~60% (đề xuất "Biết đáp lời"). */
export const BOT_CHAT_TI_LE_DAP = 0.6;
/** Một máy nói tối đa một lần mỗi ngần này. */
export const BOT_CHAT_CACH_MS = 8_000;
/** Trễ như người bấm: 0,6–1,5 giây; đáp lời: 1–2 giây. */
export const BOT_CHAT_TRE: readonly [number, number] = [600, 1_500];
export const BOT_CHAT_TRE_DAP: readonly [number, number] = [1_000, 2_000];
/** Mỗi máy mỗi ván: tối đa ngần này câu nói nhanh (còn lại rơi về emoji) và ngần này combo. */
export const BOT_CHAT_NOI_TOI_DA = 2;
export const BOT_CHAT_COMBO_TOI_DA = 1;
/** Combo: phát thứ hai sau phát đầu ngần này. */
export const BOT_CHAT_COMBO_MS = 700;
/** Hai máy nói trong cùng một khoảnh khắc thì máy sau lệch thêm ngần này — không đồng thanh. */
export const BOT_CHAT_LECH_MS = 1_200;

/** Câu nói hết lượt mà dòng đó không có emoji nào thì dùng emoji này thay. */
const NOI_THAY: Partial<Record<QuickSay, QuickEmoji>> = {
  chao: '👋', mayMan: '🤞', batDau: '💪', camOn: '🙏', gioi: '👏', hay: '👏', anMay: '🤭', tiec: '😢', den: '😭',
  choiTiep: '💪', gg: '👏', vanNua: '💪', tamBiet: '👋', dongY: '👍'
};

/** Emoji TRÊU (đề xuất mục 7) và KHEN (mục 8) của người chơi. */
export const EMOJI_TREU: readonly string[] = ['🐢', '🐌', '🤡', '💩', '🐔'];
export const EMOJI_KHEN: readonly string[] = ['👍', '👏', '❤️'];
const EMOJI_LOAI: readonly [readonly string[], BotChatTinh][] = [
  [['😂', '🤣'], 'nguoiCuoi'], [['😭', '😢'], 'nguoiKhoc'], [['😡'], 'nguoiGian'], [['😍', '🥰', '😘'], 'nguoiYeu'],
  [['🔥'], 'nguoiLua'], [['👎'], 'nguoiChe'], [['🙏'], 'nguoiChapTay'], [EMOJI_PREMIUM, 'nguoiPremium']
];

/** Đáp lời người (emoji / câu nói): tỷ lệ 60%, trễ 1–2 giây. */
const DAP_LOI = new Set<BotChatTinh>([
  'nguoiTreu', 'nguoiKhen', 'nguoiChao', 'nguoiEmoji', 'nguoiCuoi', 'nguoiKhoc', 'nguoiGian', 'nguoiYeu', 'nguoiLua',
  'nguoiTreuKhiThua', 'nguoiChe', 'nguoiChapTay', 'nguoiPremium', 'noiMayMan', 'noiGG', 'noiAnMay', 'noiVanNua', 'noiChoChut',
  'nguoiSpam'
]);
/** Chào đầu ván: tỷ lệ 50%. */
const CHAO = new Set<BotChatTinh>(['chao', 'demNguoc']);
/** Lời cuối ván — trí nhớ dài (`nhoKetVan`) có lời riêng cho máy nào thì thay lời này của máy đó. */
export const BOT_CHAT_KET_VAN: ReadonlySet<BotChatTinh> = new Set<BotChatTinh>([
  'mayThang', 'mayThangSatNut', 'mayThangDam', 'mayLatNguoc', 'mayThua', 'mayThuaSatNut', 'mayThuaDam', 'nguoiThangKhongQuen', 'hoa'
]);

/** Người chơi gửi emoji `e` → tình huống máy đáp lại. `dangThua`: người đang kém máy (trêu lúc thua → kịch bản riêng). */
export function tinhCuaEmojiNguoi(e: string, ngu?: { dangThua?: boolean }): BotChatTinh {
  if (EMOJI_TREU.includes(e)) return ngu?.dangThua ? 'nguoiTreuKhiThua' : 'nguoiTreu';
  if (EMOJI_KHEN.includes(e)) return 'nguoiKhen';
  if (e === '👋') return 'nguoiChao';
  for (const [ds, t] of EMOJI_LOAI) if (ds.includes(e)) return t;
  return 'nguoiEmoji';
}

/** Máy vừa ăn cặp trong ngần này thì câu «Ăn may» của người là nói máy. */
export const BOT_CHAT_VUA_AN_MS = 6_000;
/** Người nói câu nhanh `id` → tình huống máy đáp; null = câu đó máy không đáp. */
export function tinhCuaCauNguoi(id: string, ngu?: { mayVuaAn?: boolean }): BotChatTinh | null {
  switch (id) {
    case 'mayMan': return 'noiMayMan';
    case 'gg': return 'noiGG';
    case 'anMay': return ngu?.mayVuaAn ? 'noiAnMay' : null;
    case 'vanNua': return 'noiVanNua';
    case 'choChut': return 'noiChoChut';
    default: return null;
  }
}

/* ---------- nói ---------- */

/**
 * Trí nhớ chat của MỘT máy trong MỘT ván: lần nói cuối (mốc ms của bên gọi), emoji cuối (không lặp liền), số câu nói và
 * combo đã dùng. Ván mới: `vanMoiBotChat` (giữ mốc giờ — máy vừa nói cuối ván trước vẫn phải chờ đủ 8 giây).
 */
export interface BotChatNho { luc: number; emoji: string | null; noi: number; combo: number }
export const taoBotChatNho = (): BotChatNho => ({ luc: Number.NEGATIVE_INFINITY, emoji: null, noi: 0, combo: 0 });
export function vanMoiBotChat(nho: Record<string, BotChatNho>): void {
  for (const n of Object.values(nho)) { n.noi = 0; n.combo = 0; }
}

/** Một lời của máy: emoji HOẶC câu nói; combo thì có phát thứ hai `tiep` sau `sauMs`. */
export interface LoiBot {
  treMs: number;
  emoji?: QuickEmoji;
  say?: QuickSay;
  tiep?: { emoji?: QuickEmoji; say?: QuickSay; sauMs: number };
}

const dauEmoji = (m: BotChatMau): string | null => (laCombo(m) ? m.c[0] : laNoi(m) ? null : m);

/** Bộ lời còn dùng được: hết lượt câu nói → bỏ câu (dòng chỉ có câu thì emoji thay), hết combo → chỉ phát đầu, không lặp. */
function boDung(goc: readonly BotChatMau[], nho: BotChatNho): BotChatMau[] {
  const conNoi = nho.noi < BOT_CHAT_NOI_TOI_DA;
  const conCombo = nho.combo < BOT_CHAT_COMBO_TOI_DA;
  let ra: BotChatMau[] = [];
  for (const m of goc) {
    let x: BotChatMau = m;
    if (laCombo(x) && (!conCombo || (laNoi(x.c[1]) && !conNoi))) x = x.c[0];
    if (laNoi(x) && !conNoi) continue;
    ra.push(x);
  }
  if (!ra.length) for (const m of goc) if (laNoi(m) && NOI_THAY[m.s]) ra.push(NOI_THAY[m.s]!);
  ra = ra.filter((m) => dauEmoji(m) === null || dauEmoji(m) !== nho.emoji);
  return ra;
}

/**
 * Máy có nói ở tình huống này không. Nói thì GHI vào `nho` ngay (mốc = lúc bong bóng cuối hiện, tức `bayGio + treMs`
 * [+ combo]) — hai tình huống tới cùng lúc không thành hai lời.
 * `rng()` trả [0, 1). Thứ tự rút cố định (tỷ lệ → lời → trễ) để test tất định.
 */
export function botChat(tinh: BotChatTinh, level: BotLevel, rng: () => number, nho: BotChatNho, bayGio: number): LoiBot | null {
  if (bayGio - nho.luc < BOT_CHAT_CACH_MS) return null;
  const bo = boDung(BOT_CHAT_EMOJI[level][tinh], nho);
  if (!bo.length) return null;
  const tiLe = DAP_LOI.has(tinh) ? BOT_CHAT_TI_LE_DAP : CHAO.has(tinh) ? BOT_CHAT_TI_LE_CHAO : BOT_CHAT_TI_LE[level];
  if (rng() >= tiLe) return null;
  const m = bo[Math.min(bo.length - 1, Math.floor(rng() * bo.length))]!;
  const [a, b] = DAP_LOI.has(tinh) || tinh === 'mayChaoNhau' ? BOT_CHAT_TRE_DAP : BOT_CHAT_TRE;
  const treMs = Math.round(a + rng() * (b - a));
  const loi: LoiBot = { treMs };
  const dau = laCombo(m) ? m.c[0] : m;
  if (laNoi(dau)) loi.say = dau.s; else loi.emoji = dau;
  if (laCombo(m)) {
    const sau = m.c[1];
    loi.tiep = laNoi(sau) ? { say: sau.s, sauMs: BOT_CHAT_COMBO_MS } : { emoji: sau, sauMs: BOT_CHAT_COMBO_MS };
    nho.combo++;
  }
  nho.noi += (loi.say ? 1 : 0) + (loi.tiep?.say ? 1 : 0);
  nho.luc = bayGio + treMs + (loi.tiep?.sauMs ?? 0);
  nho.emoji = loi.tiep?.emoji ?? loi.emoji ?? nho.emoji;
  return loi;
}

/**
 * Một tình huống sinh từ ván. `bot` có = chỉ máy đó được nói (chuyện của chính nó); trống = máy nào cũng được.
 * `tru`: máy này KHÔNG nói (máy khác đáp nó). `yeuHon`: chỉ máy cấp THẤP hơn máy này được nói (máy yếu trêu máy mạnh).
 */
export interface BotChatViec { tinh: BotChatTinh; bot?: string; tru?: string; yeuHon?: string }
export type LoiBotChon = LoiBot & { bot: string; level: BotLevel; viec: BotChatViec };

/** Các máy được nói tình huống này, đã xáo ngẫu nhiên. */
function ungVien(viec: BotChatViec, may: Readonly<Record<string, BotLevel>>, rng: () => number): string[] {
  let ds = viec.bot ? (may[viec.bot] ? [viec.bot] : []) : Object.keys(may);
  if (viec.tru) ds = ds.filter((id) => id !== viec.tru);
  if (viec.yeuHon) {
    const tren = may[viec.yeuHon];
    ds = tren ? ds.filter((id) => id !== viec.yeuHon && THU_CAP[may[id]!] < THU_CAP[tren]) : [];
  }
  for (let i = ds.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [ds[i], ds[j]] = [ds[j]!, ds[i]!]; }
  return ds;
}

/**
 * Chọn MỘT máy nói cho một tình huống (nhiều máy cùng bàn không đồng thanh): máy được chỉ định, hoặc lần lượt từng máy
 * theo thứ tự ngẫu nhiên tới khi có máy chịu nói.
 */
export function chonLoiBot(
  viec: BotChatViec, may: Readonly<Record<string, BotLevel>>, nho: Record<string, BotChatNho>, rng: () => number, bayGio: number
): LoiBotChon | null {
  for (const id of ungVien(viec, may, rng)) {
    const level = may[id]!;
    const loi = botChat(viec.tinh, level, rng, (nho[id] ??= taoBotChatNho()), bayGio);
    if (loi) return { ...loi, bot: id, level, viec };
  }
  return null;
}

/**
 * MỘT LÔ tình huống của cùng một khoảnh khắc, xếp ưu tiên (cụ thể trước, chung sau) → các lời được nói. Mỗi máy rút
 * thăm MỘT lần mỗi lô (rớt ở tình huống trên thì không được thử lại ở tình huống dưới — giữ đúng tỷ lệ phản ứng theo
 * cấp); mỗi tình huống chỉ một máy nói; máy thứ hai trở đi nói lệch thêm `BOT_CHAT_LECH_MS` — không đồng thanh.
 */
export function chonLoiLo(
  ds: readonly BotChatViec[], may: Readonly<Record<string, BotLevel>>, nho: Record<string, BotChatNho>, rng: () => number, bayGio: number
): LoiBotChon[] {
  const daXet = new Set<string>();
  const ra: LoiBotChon[] = [];
  for (const viec of ds) {
    for (const id of ungVien(viec, may, rng)) {
      if (daXet.has(id)) continue;
      const level = may[id]!;
      const n = (nho[id] ??= taoBotChatNho());
      // Chỉ tính là "đã rút" khi máy thật sự có lời để nói ở tình huống này (cấp im / chưa đủ 8 giây thì để tình huống sau)
      if (bayGio - n.luc < BOT_CHAT_CACH_MS || !boDung(BOT_CHAT_EMOJI[level][viec.tinh], n).length) continue;
      daXet.add(id);
      const loi = botChat(viec.tinh, level, rng, n, bayGio);
      if (!loi) continue;
      const lech = ra.length * BOT_CHAT_LECH_MS;
      loi.treMs += lech;
      n.luc += lech;
      ra.push({ ...loi, bot: id, level, viec });
      break;
    }
  }
  return ra;
}

/** Sau khi một máy nói xong: máy khác cùng bàn có thể đáp lại nó (hai máy chào nhau đầu ván). */
export function loiDapMay(loi: { bot: string; viec: BotChatViec }, may: Readonly<Record<string, BotLevel>>): BotChatViec | null {
  if (loi.viec.tinh === 'chao' && Object.keys(may).length >= 2) return { tinh: 'mayChaoNhau', tru: loi.bot };
  return null;
}

/* ---------- chống spam ---------- */

export const SPAM_SO = 3;
export const SPAM_MS = 5_000;
/**
 * Một người gửi ≥ `SPAM_SO` emoji trong `SPAM_MS` → máy chỉ đáp MỘT lần cho cả tràng (`'spam'`), các phát sau `'bo'`.
 * Tràng tan (trong cửa sổ còn < `SPAM_SO`) thì đáp lại bình thường.
 */
export class DemSpam {
  private moc: number[] = [];
  private daDap = false;
  gui(luc: number): 'thuong' | 'spam' | 'bo' {
    this.moc = this.moc.filter((t) => luc - t < SPAM_MS);
    this.moc.push(luc);
    if (this.moc.length < SPAM_SO) { this.daDap = false; return 'thuong'; }
    if (this.daDap) return 'bo';
    this.daDap = true;
    return 'spam';
  }
}

/* ---------- đầu ván ---------- */

/** Bàn to / nhỏ (đề xuất: ≥ 30 thẻ / ≤ 8 thẻ). */
export const BAN_TO = 30;
export const BAN_NHO = 8;
/**
 * Tình huống đầu ván (xếp ưu tiên) từ bàn + luật + giờ. `khuya`: bên gọi tự xét giờ máy người chơi (server không biết múi
 * giờ — truyền false). Cuối danh sách là lời chào chung: chào hoặc hô đếm ngược, mỗi thứ một nửa.
 */
export function tinhDauVan(o: { soLa: number; luatKho: boolean; khuya: boolean }, rng: () => number): BotChatViec[] {
  const ra: BotChatViec[] = [];
  if (o.khuya) ra.push({ tinh: 'choiKhuya' });
  if (o.luatKho) ra.push({ tinh: 'luatKho' });
  if (o.soLa >= BAN_TO) ra.push({ tinh: 'banTo' });
  else if (o.soLa <= BAN_NHO) ra.push({ tinh: 'banNho' });
  ra.push({ tinh: rng() < 0.5 ? 'chao' : 'demNguoc' });
  return ra;
}

/* ---------- nhớ người chơi qua các ván ---------- */

/** Trí nhớ về MỘT cấp máy: kết ván gần nhất (của MÁY), lúc nào, máy thua liền mấy ván. */
export interface NhoMotCap { ket: 'thang' | 'thua' | 'hoa'; luc: number; thuaLien: number }
/**
 * NHỚ NGƯỜI CHƠI. Web: localStorage (một người một máy). Server: trong phạm vi phòng, không có `ngay`.
 * `capThangCao`: thứ tự cấp cao nhất người từng thắng (-1 = chưa).
 */
export interface NhoNguoiChoi {
  cap: Partial<Record<BotLevel, NhoMotCap>>;
  lanCuoi: number;
  ngay?: string;
  soVanNgay: number;
  capThangCao: number;
}
export const taoNhoNguoiChoi = (): NhoNguoiChoi => ({ cap: {}, lanCuoi: 0, soVanNgay: 0, capThangCao: -1 });
/** Ván kế trong ngần này với cùng cấp máy = tái đấu. */
export const TAI_DAU_MS = 10 * 60_000;
export const QUAY_LAI_MS = 3 * 24 * 3_600_000;
export const VAN_THU_TRONG_NGAY = 10;

/** Chuỗi Thử thách hàng ngày từ ngần này ngày thì máy mừng (ván đấu máy đầu tiên trong ngày). */
export const CHUOI_THU_THACH_MUNG = 7;
/**
 * Đầu ván: đọc + GHI trí nhớ (số ván trong ngày, lần chơi cuối) → tình huống (xếp ưu tiên). `ngay` (YYYY-MM-DD giờ máy
 * người chơi) không có = server: chỉ xét tái đấu. `chuoiThuThach`: số ngày chuỗi Thử thách đang sống (web).
 */
export function nhoDauVan(
  nho: NhoNguoiChoi, may: Readonly<Record<string, BotLevel>>, bayGio: number, ngay?: string, chuoiThuThach = 0
): BotChatViec[] {
  const ra: BotChatViec[] = [];
  let lauRoi = false;
  if (ngay !== undefined) {
    if (nho.lanCuoi === 0) ra.push({ tinh: 'vanDauTien' });
    else if (bayGio - nho.lanCuoi >= QUAY_LAI_MS) { ra.push({ tinh: 'quayLai3Ngay' }); lauRoi = true; }
  }
  for (const [id, cap] of Object.entries(may)) {
    const c = nho.cap[cap];
    if (!c || bayGio - c.luc > TAI_DAU_MS || c.ket === 'hoa') continue;
    ra.push({ tinh: c.ket === 'thang' ? 'taiDauMayThang' : 'taiDauMayThua', bot: id });
  }
  if (ngay !== undefined) {
    const ngayMoi = nho.ngay !== ngay;
    nho.soVanNgay = ngayMoi ? 1 : nho.soVanNgay + 1;
    if (nho.soVanNgay === VAN_THU_TRONG_NGAY) ra.push({ tinh: 'van10Ngay' });
    else if (ngayMoi && chuoiThuThach >= CHUOI_THU_THACH_MUNG) ra.push({ tinh: 'chuoiThuThach7' });
    else if (ngayMoi && nho.lanCuoi !== 0 && !lauRoi) ra.push({ tinh: 'vanDauNgay' });
    nho.ngay = ngay;
    nho.lanCuoi = bayGio;
  }
  return ra;
}

type NguoiXep = Pick<Summary['ranking'][number], 'id' | 'score' | 'pairs' | 'bestStreak' | 'forfeited'>;
const ngang = (a: NguoiXep, b: NguoiXep): boolean =>
  !a.forfeited && !b.forfeited && a.score === b.score && a.bestStreak === b.bestStreak && a.pairs === b.pairs;

/**
 * Hết ván: GHI kết từng cấp máy so với NGƯỜI giỏi nhất → lời riêng cho máy bị thắng (lần đầu thắng Rồng thần, lần đầu
 * thắng cấp cao hơn, thua 3 ván liền). Lời này THAY lời thắng/thua thường của máy đó (`BOT_CHAT_KET_VAN`).
 */
export function nhoKetVan(nho: NhoNguoiChoi, may: Readonly<Record<string, BotLevel>>, ranking: readonly NguoiXep[], bayGio: number): BotChatViec[] {
  const iNguoi = ranking.findIndex((p) => !may[p.id]);
  const nguoi = ranking[iNguoi];
  if (!nguoi) return [];
  const ra: BotChatViec[] = [];
  let capCao = nho.capThangCao;
  ranking.forEach((p, i) => {
    const cap = may[p.id];
    if (!cap) return;
    const ket: NhoMotCap['ket'] = ngang(p, nguoi) ? 'hoa' : i < iNguoi ? 'thang' : 'thua';
    const thuaLien = ket === 'thua' ? (nho.cap[cap]?.thuaLien ?? 0) + 1 : 0;
    if (ket === 'thua') {
      if (cap === 'divine' && nho.capThangCao < THU_CAP.divine) ra.push({ tinh: 'thangRongThan', bot: p.id });
      else if (THU_CAP[cap] > nho.capThangCao) ra.push({ tinh: 'thangCapCaoHon', bot: p.id });
      else if (thuaLien === 3) ra.push({ tinh: 'thang3VanLien', bot: p.id });
      capCao = Math.max(capCao, THU_CAP[cap]);
    }
    nho.cap[cap] = { ket, luc: bayGio, thuaLien };
  });
  nho.capThangCao = capCao;
  return ra;
}

/** Ghép lời trí nhớ cuối ván vào lô của ván: máy có lời riêng thì bỏ lời thắng/thua thường của nó. */
export function gopLoiKetVan(rieng: readonly BotChatViec[], ds: readonly BotChatViec[]): BotChatViec[] {
  const co = new Set(rieng.map((v) => v.bot));
  return [...rieng, ...ds.filter((v) => !(v.bot && co.has(v.bot) && BOT_CHAT_KET_VAN.has(v.tinh)))];
}

/* ---------- đọc ván ghép cặp ---------- */

/** Bàn lúc xử lý một lô sự kiện. */
export interface BotChatBan {
  /** Người đang đi lúc lô sự kiện xảy ra (TRƯỚC khi lượt đổi) — `flip`/`miss` không mang playerId. */
  nguoiDi: string;
  laMay: (id: string) => boolean;
  /** Lá cùng cặp với lá `i` (null: không có / ô trống). */
  laDoi: (i: number) => number | null;
  /** Số cặp từng người SAU lô sự kiện. */
  nguoi: readonly { id: string; pairs: number }[];
  /** Số cặp còn úp trên bàn SAU lô sự kiện. */
  conCap: number;
  /** Mốc giờ của lô (ms của bên gọi) — có thì nhận ra người lật 2 lá < 1 giây. */
  luc?: number;
  /** Số cột của bàn — có thì nhận ra "lá đúng nằm ngay cạnh". */
  cot?: number;
  /** Tổng số cặp của bàn — có thì xét nửa bàn, ván kéo dài. */
  tongCap?: number;
  /** Người đi SAU người đang đi — có thì biết ai bị đóng băng. */
  nguoiKe?: string;
  /** Cấp từng máy — có thì xét máy yếu / máy mạnh cùng bàn. */
  capMay?: Readonly<Record<string, BotLevel>>;
  /** Chế độ ván — 'peek' (Chớp nhoáng) khác tuỳ chọn Xem trước lúc hết hé bàn. */
  cheDo?: Mode;
}

/** Lật 2 lá nhanh hơn ngần này mà trúng = "lật cực nhanh". */
export const BOT_CHAT_NHANH_MS = 1_000;
/** Ván dài hơn ngần này lượt × số cặp = "kéo dài" (ván thường ~2 lượt mỗi cặp). */
export const VAN_KEO_DAI_HE_SO = 4;

/**
 * ĐỌC VÁN GHÉP CẶP → TÌNH HUỐNG. Một instance cho một ván (tạo mới khi ván mới).
 * Không giữ tham chiếu tới bàn — chỉ chỉ số lá, nên dùng được cả trên server.
 * Mỗi lô trả tình huống xếp ƯU TIÊN (đưa thẳng vào `chonLoiLo`).
 */
export class TheoDoiBotChat {
  /** Lá đã từng ngửa (lật, hé mở…) — cùng nghĩa `seen` của engine; xáo/tráo thì đổi theo. */
  private daLo = new Set<number>();
  /** Lá → số lượt lúc nó lộ lần đầu (xét "người thấy đủ hai lá mà bỏ lỡ"). */
  private loLuot = new Map<number, number>();
  /** Lá đang mở dở trong lượt: index → TRƯỚC lần lật này đã từng lộ chưa. */
  private truocLat = new Map<number, boolean>();
  /** Lá đang mở dở → lúc lật. */
  private latLuc = new Map<number, number>();
  /** Lá máy lật ở lượt GẦN NHẤT của nó (index → mã máy) — người ăn đúng cặp có lá này = "cướp trước mũi". */
  private mayVuaLat = new Map<number, string>();
  /** Lá người lật ở lượt gần nhất của họ — máy ăn cặp có lá này = "ăn nhờ". */
  private nguoiVuaLat = new Map<number, string>();
  /** Hai lá trượt ở lượt trước của từng người (lật lại đúng hai lá đó / quên lá chính mình vừa lật). */
  private luotTruoc: Record<string, readonly number[]> = {};
  private chuoi: Record<string, number> = {};
  private truot: Record<string, number> = {};
  private anMay: Record<string, number> = {};
  private quenLien: Record<string, number> = {};
  private soQuen: Record<string, number> = {};
  private soGhep: Record<string, number> = {};
  private x2Cho = new Set<string>();
  private x2An: Record<string, number> = {};
  private mayDaAnMay = new Set<string>();
  private soLuot = 0;
  private luotNguoiCuoi = -1;
  private daGhep = 0;
  /** Máy dẫn người giỏi nhất bao nhiêu cặp ở lô trước (null: chưa có lô nào có điểm). */
  private dan: Record<string, number> | null = null;
  private danMax: Record<string, number> = {};
  private danKhiCon2: Record<string, number> | null = null;
  private tungCuoi = new Set<string>();
  private aiAnCuoi: string[] = [];
  private daBao = new Set<string>();

  /** Hé mở cả bàn (Chớp nhoáng / Xem trước): mọi lá coi như đã lộ (không tính là "người thấy rồi bỏ lỡ"). */
  loHet(soLa: number): void { for (let i = 0; i < soLa; i++) this.daLo.add(i); }

  private motLan(k: string): boolean { if (this.daBao.has(k)) return false; this.daBao.add(k); return true; }

  xuLy(events: readonly GameEvent[], ban: BotChatBan): BotChatViec[] {
    const ra: BotChatViec[] = [];
    let ket: Summary | null = null;
    let coGhep = false;
    for (const e of events) {
      switch (e.type) {
        case 'flip':
          this.truocLat.set(e.index, this.daLo.has(e.index));
          if (!this.daLo.has(e.index)) this.loLuot.set(e.index, this.soLuot);
          this.daLo.add(e.index);
          if (ban.luc !== undefined) this.latLuc.set(e.index, ban.luc);
          // Không ghi đè: máy A lật lại lá máy B vừa lật thì lá đó vẫn là "của B vừa lật" (A ăn = cướp của B)
          if (ban.laMay(ban.nguoiDi)) { if (!this.mayVuaLat.has(e.index)) this.mayVuaLat.set(e.index, ban.nguoiDi); }
          else if (!this.nguoiVuaLat.has(e.index)) this.nguoiVuaLat.set(e.index, ban.nguoiDi);
          break;
        case 'match':
          coGhep = true;
          ra.push(...this.ghep(e.indices, e.playerId, ban));
          for (const i of e.indices) { this.truocLat.delete(i); this.latLuc.delete(i); this.mayVuaLat.delete(i); this.nguoiVuaLat.delete(i); }
          break;
        case 'miss':
          ra.push(...this.truotLa(e.indices, ban));
          for (const i of e.indices) { this.truocLat.delete(i); this.latLuc.delete(i); }
          break;
        case 'shuffle':
          ra.push({ tinh: this.phaCap(e.affected, ban) ? 'xaoPhaMay' : 'banVuaXao' });
          this.doiCho(e.affected[0], e.affected[1]);
          break;
        case 'power':
          ra.push(...this.theDacBiet(e.power, e.affected, ban));
          break;
        case 'peek-end':
          if (this.motLan('heBan')) ra.push({ tinh: ban.cheDo === 'peek' ? 'chopNhoangMayNho' : 'hetXemTruoc' });
          break;
        case 'turn':
          this.soLuot++;
          // Bắt đầu lượt mới: lá người đó lật ở lượt trước thôi là "vừa lật"
          if (ban.laMay(e.playerId)) { for (const [i, id] of [...this.mayVuaLat]) if (id === e.playerId) this.mayVuaLat.delete(i); }
          else {
            this.luotNguoiCuoi = this.soLuot;
            for (const [i, id] of [...this.nguoiVuaLat]) if (id === e.playerId) this.nguoiVuaLat.delete(i);
          }
          if (ban.tongCap && this.soLuot > VAN_KEO_DAI_HE_SO * ban.tongCap && this.motLan('keoDai')) ra.push({ tinh: 'vanKeoDai' });
          break;
        case 'end':
          ket = e.summary;
          break;
      }
    }
    // Hết ván: lời thắng/thua TRƯỚC (quan trọng nhất), chuyện của nước cuối sau
    if (ket) return [...this.ketVan(ket, ban), ...ra];
    this.theoDiem(ban, ra, coGhep);
    return ra;
  }

  private ghep([a, b]: readonly [number, number], pid: string, ban: BotChatBan): BotChatViec[] {
    const may = this.truocLat.has(a) && this.truocLat.has(b) && !this.truocLat.get(a) && !this.truocLat.get(b);
    const la = this.latLuc.get(a), lb = this.latLuc.get(b);
    const nhanh = la !== undefined && lb !== undefined && Math.abs(la - lb) < BOT_CHAT_NHANH_MS;
    this.chuoi[pid] = (this.chuoi[pid] ?? 0) + 1;
    this.truot[pid] = 0;
    this.quenLien[pid] = 0;
    this.soGhep[pid] = (this.soGhep[pid] ?? 0) + 1;
    this.luotTruoc[pid] = [];
    this.daGhep++;
    this.aiAnCuoi = [...this.aiAnCuoi.slice(-1), pid];
    const chuoi = this.chuoi[pid]!;
    // Máy KHÁC vừa lật một trong hai lá (máy tự lật rồi tự ăn thì không phải bị cướp)
    const cuop = [this.mayVuaLat.get(a), this.mayVuaLat.get(b)].find((x) => x !== undefined && x !== pid);
    const ra: BotChatViec[] = [];
    if (ban.laMay(pid)) {
      const dau = this.motLan(`mgd:${pid}`);
      const nhoNguoi = this.nguoiVuaLat.has(a) || this.nguoiVuaLat.has(b);
      const lo = [this.loLuot.get(a), this.loLuot.get(b)];
      const nguoiBo = !!this.truocLat.get(a) && !!this.truocLat.get(b) && lo.every((x) => x !== undefined)
        && Math.max(...(lo as number[])) < this.luotNguoiCuoi;
      this.x2Cho.delete(pid);
      if (may) {
        this.anMay[pid] = (this.anMay[pid] ?? 0) + 1;
        this.mayDaAnMay.add(pid);
        ra.push({ tinh: this.anMay[pid] === 2 ? 'mayMay2' : 'mayMay', bot: pid });
        if (this.mayDaAnMay.size === 2 && this.motLan('haiMayMay')) ra.push({ tinh: 'haiMayAnMay' });
      } else if (nhoNguoi) ra.push({ tinh: 'mayAnNhoNguoi', bot: pid });
      else if (nguoiBo) ra.push({ tinh: 'mayAnCapNguoiBo', bot: pid });
      else if (chuoi === 4) ra.push({ tinh: 'mayGhep4', bot: pid });
      else if (chuoi >= 2) ra.push({ tinh: 'mayGhep', bot: pid });
      else if (dau) ra.push({ tinh: 'mayGhepDau', bot: pid });
      if (cuop) ra.push({ tinh: 'mayBiMayCuop', bot: cuop });
    } else {
      const dau = this.motLan('ngd');
      const x2 = this.x2Cho.delete(pid);
      if (x2) this.x2An[pid] = (this.x2An[pid] ?? 0) + 1;
      if (may) {
        const n = (this.anMay[pid] = (this.anMay[pid] ?? 0) + 1);
        ra.push({ tinh: n >= 3 ? 'nguoiMay3' : n === 2 ? 'nguoiMay2' : 'nguoiMay' });
      } else if (x2) ra.push({ tinh: this.x2An[pid] === 2 ? 'nguoiX2HaiLan' : 'nguoiX2An' });
      else if (nhanh) ra.push({ tinh: 'nguoiNhanh' });
      else if (cuop) ra.push({ tinh: 'nguoiCuop', bot: cuop });
      else if (chuoi === 6) ra.push({ tinh: 'nguoiChuoi6' });
      else if (chuoi >= 4) ra.push({ tinh: 'nguoiChuoi' });
      else if (dau) ra.push({ tinh: 'nguoiGhepDau' });
    }
    return ra;
  }

  private truotLa(idx: readonly [number, number], ban: BotChatBan): BotChatViec[] {
    const pid = ban.nguoiDi;
    const [a, b] = idx;
    this.chuoi[pid] = 0;
    const truot = (this.truot[pid] = (this.truot[pid] ?? 0) + 1);
    // QUÊN = lá cùng cặp với lá lật ĐẦU đã từng lộ (cùng điều kiện `quen` của engine) mà vẫn lật trượt
    const doi = ban.laDoi(a);
    const quen = doi !== null && !idx.includes(doi) && this.daLo.has(doi);
    const truoc = this.luotTruoc[pid] ?? [];
    this.luotTruoc[pid] = [a, b];
    const ra: BotChatViec[] = [];
    if (ban.laMay(pid)) {
      const lien = (this.quenLien[pid] = quen ? (this.quenLien[pid] ?? 0) + 1 : 0);
      if (quen) {
        ra.push({ tinh: lien === 2 ? 'mayQuen2' : 'mayQuen', bot: pid });
        if (ban.nguoi.filter((p) => ban.laMay(p.id)).length >= 2) ra.push({ tinh: 'mayYeuTreu', yeuHon: pid });
      } else if (truot === 3) ra.push({ tinh: 'mayTruot3', bot: pid });
      return ra;
    }
    if (quen) this.soQuen[pid] = (this.soQuen[pid] ?? 0) + 1;
    const latLai = truoc.length === 2 && truoc.includes(a) && truoc.includes(b);
    const quenMinh = doi !== null && !idx.includes(doi) && truoc.includes(doi);
    const keBen = !!ban.cot && doi !== null && !idx.includes(doi) && canhNhau(b, doi, ban.cot);
    if (truot === 5) ra.push({ tinh: 'nguoiTruot5' });
    else if (truot >= 3) ra.push({ tinh: 'nguoiTruot' });
    else if (latLai) ra.push({ tinh: 'nguoiLatLai' });
    else if (quenMinh) ra.push({ tinh: 'nguoiQuenLaMinh' });
    else if (keBen) ra.push({ tinh: 'nguoiTruotKeBen' });
    return ra;
  }

  /** Lá đã lộ mà lá đôi cũng đã lộ (một cặp ai đó đang nhớ) bị dời chỗ. */
  private phaCap(idx: readonly number[], ban: BotChatBan): boolean {
    return idx.some((i) => {
      const d = ban.laDoi(i);
      return this.daLo.has(i) && d !== null && !idx.includes(d) && this.daLo.has(d);
    });
  }

  private theDacBiet(power: string, affected: readonly number[], ban: BotChatBan): BotChatViec[] {
    const pid = ban.nguoiDi;
    const may = ban.laMay(pid);
    switch (power) {
      case 'bomb':
        if (!affected.length) return [];
        return [may ? { tinh: 'mayDinhBom', bot: pid } : { tinh: 'nguoiDinhBom' }];
      case 'x2':
        this.x2Cho.add(pid);
        return may ? [{ tinh: 'mayDuocX2', bot: pid }] : [];
      case 'freeze': {
        const ke = ban.nguoiKe;
        if (!ke || ke === pid) return [];
        if (ban.laMay(ke)) return [{ tinh: 'mayBiDongBang', bot: ke }];
        return may ? [{ tinh: 'nguoiBiDongBang', bot: pid }] : [];
      }
      case 'swap': {
        if (affected.length !== 2) return [];
        const ra: BotChatViec[] = this.phaCap(affected, ban) ? [{ tinh: 'doiChoPhaNguoi' }] : [];
        this.doiCho(affected[0]!, affected[1]!);
        return ra;
      }
      default:
        return [];
    }
  }

  private doiCho(a: number, b: number): void {
    const la = this.daLo.has(a), lb = this.daLo.has(b);
    if (la !== lb) { if (la) { this.daLo.delete(a); this.daLo.add(b); } else { this.daLo.delete(b); this.daLo.add(a); } }
    const ta = this.loLuot.get(a), tb = this.loLuot.get(b);
    if (tb === undefined) this.loLuot.delete(a); else this.loLuot.set(a, tb);
    if (ta === undefined) this.loLuot.delete(b); else this.loLuot.set(b, ta);
  }

  /** Tình huống theo ĐIỂM (số cặp) — phần lớn mỗi loại một lần mỗi ván; đổi thế dẫn chỉ xét ở lô có ghép cặp. */
  private theoDiem(ban: BotChatBan, ra: BotChatViec[], coGhep: boolean): void {
    const nguoi = ban.nguoi.filter((p) => !ban.laMay(p.id));
    const may = ban.nguoi.filter((p) => ban.laMay(p.id));
    if (!nguoi.length || !may.length) return;
    const nhat = Math.max(...nguoi.map((p) => p.pairs));
    const motLan = (k: string, v: BotChatViec): void => { if (this.motLan(k)) ra.push(v); };
    const dan = (m: { pairs: number }): number => m.pairs - nhat;
    const { conCap } = ban;

    // Đổi thế dẫn (sau cặp thứ hai trở đi — cặp đầu ván ai ăn cũng "dẫn", nói thì nhảm)
    if (coGhep && this.dan && this.daGhep >= 2) {
      for (const m of may) {
        const t = this.dan[m.id] ?? 0, s = dan(m);
        if (t <= 0 && s > 0) ra.push({ tinh: 'mayDanLen', bot: m.id });
        else if (t < 0 && s === 0) ra.push({ tinh: 'mayGoHoa', bot: m.id });
        else if (t >= 0 && s < 0) {
          if ((this.danMax[m.id] ?? 0) >= 3) motLan(`loiNguoc:${m.id}`, { tinh: 'nguoiLoiNguoc', bot: m.id });
          else ra.push({ tinh: 'nguoiDanLen', bot: m.id });
        } else if (t > 0 && s === 0) ra.push({ tinh: 'nguoiGoHoa', bot: m.id });
      }
    }

    if (conCap === 1) {
      if (may.some((m) => dan(m) === 0)) motLan('capCuoi', { tinh: 'capQuyetDinh' });
      else motLan('capCuoi', { tinh: 'capCuoi' });
    } else if (conCap > 0 && conCap <= 2 && may.some((m) => Math.abs(m.pairs - nhat) <= 1)) motLan('satNut', { tinh: 'satNut' });
    for (const m of may) {
      const s = dan(m);
      if (-s >= 4) motLan(`xa:${m.id}`, { tinh: 'biDanXa', bot: m.id });
      if (s >= 4) motLan(`dx:${m.id}`, { tinh: 'mayDanXa', bot: m.id });
      if (conCap > 0 && -s === conCap && conCap <= 3) motLan(`chiHoa:${m.id}`, { tinh: 'mayChiConHoa', bot: m.id });
      if (conCap > 0 && s > conCap) motLan('hetCua', { tinh: 'nguoiHetCua', bot: m.id });
    }
    if (ban.tongCap && conCap > 0 && conCap <= ban.tongCap / 2 && nhat > 0 && may.some((m) => dan(m) === 0)) motLan('nuaBan', { tinh: 'nuaBanHoa' });

    // Phòng ≥ 3 người
    if (ban.nguoi.length >= 3 && this.daGhep >= 2) {
      const xep = [...nguoi].sort((x, y) => y.pairs - x.pairs);
      const mayNhat = Math.max(...may.map((m) => m.pairs));
      if (coGhep && xep.length >= 2 && xep[0]!.pairs > 0 && xep[0]!.pairs === xep[1]!.pairs && xep[0]!.pairs >= mayNhat) {
        motLan('haiNguoi', { tinh: 'haiNguoiNgang' });
      }
      const thap = Math.min(...ban.nguoi.map((p) => p.pairs)), cao = Math.max(...ban.nguoi.map((p) => p.pairs));
      for (const m of may) {
        const mot = (v: number): boolean => ban.nguoi.filter((p) => p.pairs === v).length === 1;
        if (m.pairs === thap && mot(thap)) this.tungCuoi.add(m.id);
        if (this.tungCuoi.has(m.id) && m.pairs === cao && mot(cao)) motLan(`lenDau:${m.id}`, { tinh: 'mayLenDau', bot: m.id });
      }
    }

    // Nhiều máy cùng bàn: máy mạnh dẫn xa máy yếu → máy yếu than; Rồng thần dẫn người xa → máy yếu cổ vũ người
    if (ban.capMay && may.length >= 2) {
      const cap = ban.capMay;
      for (const x of may) for (const y of may) {
        if (x === y || !cap[x.id] || !cap[y.id] || THU_CAP[cap[y.id]!] >= THU_CAP[cap[x.id]!]) continue;
        if (x.pairs - y.pairs >= 4) motLan(`than:${y.id}`, { tinh: 'mayYeuThan', bot: y.id });
      }
      for (const d of may) if (cap[d.id] === 'divine' && dan(d) >= 3) motLan('coVu', { tinh: 'gaMoCoVu', yeuHon: d.id });
    }

    const moi: Record<string, number> = {};
    for (const m of may) { moi[m.id] = dan(m); this.danMax[m.id] = Math.max(this.danMax[m.id] ?? 0, moi[m.id]!); }
    if (conCap === 2) this.danKhiCon2 = moi;
    if (coGhep || !this.dan) this.dan = moi;
  }

  /** Hết ván: mỗi máy một câu thắng / thua / hoà (cụ thể nhất có thể). */
  private ketVan(s: Summary, ban: BotChatBan): BotChatViec[] {
    const hoa = isDraw(s.ranking);
    const dau = s.ranking[0];
    // Cùng tiêu chí với `isDraw`: điểm + chuỗi dài nhất + số cặp
    const dinh = dau ? s.ranking.filter((p) => !p.forfeited && p.score === dau.score && p.bestStreak === dau.bestStreak && p.pairs === dau.pairs).map((p) => p.id) : [];
    return s.ranking.filter((p) => ban.laMay(p.id)).map((p): BotChatViec => {
      if (hoa && dinh.includes(p.id)) return { tinh: 'hoa', bot: p.id };
      if (p.id === dau?.id && !hoa) {
        const nhi = s.ranking[1]?.pairs ?? 0;
        const latNguoc = this.aiAnCuoi.length === 2 && this.aiAnCuoi.every((x) => x === p.id) && (this.danKhiCon2?.[p.id] ?? 0) < 0;
        const lech = p.pairs - nhi;
        return { tinh: latNguoc ? 'mayLatNguoc' : lech <= 1 ? 'mayThangSatNut' : lech >= 4 ? 'mayThangDam' : 'mayThang', bot: p.id };
      }
      if (dau && !ban.laMay(dau.id) && (this.soGhep[dau.id] ?? 0) > 0 && !this.soQuen[dau.id] && s.reason === 'cleared') {
        return { tinh: 'nguoiThangKhongQuen', bot: p.id };
      }
      const lech = (dau?.pairs ?? 0) - p.pairs;
      return { tinh: lech <= 1 ? 'mayThuaSatNut' : lech >= 4 ? 'mayThuaDam' : 'mayThua', bot: p.id };
    });
  }
}

/** Hai ô kề nhau (trên/dưới/trái/phải) trên bàn `cot` cột. */
function canhNhau(a: number, b: number, cot: number): boolean {
  const ra = Math.floor(a / cot), ca = a % cot, rb = Math.floor(b / cot), cb = b % cot;
  return Math.abs(ra - rb) + Math.abs(ca - cb) === 1;
}

/* ---------- Tìm Thẻ ---------- */

/** ĐỌC VÁN TÌM THẺ (một người + một máy) → tình huống. Một instance cho một ván. */
export class TheoDoiTimThe {
  private mayThangLien = 0;
  private nguoiTruot = 0;

  /** Chấm xong một câu (`VanTimThe.chot()`): ai đúng, ai nhanh. */
  chot(ketQua: readonly TimTheKetQua[], toi: string): BotChatViec[] {
    const may = ketQua.find((k) => k.id !== toi);
    const ban = ketQua.find((k) => k.id === toi);
    if (ban && ban.ketCuc !== 'dung') this.nguoiTruot++;
    if (!may) return [];
    const mayDung = may.ketCuc === 'dung', toiDung = ban?.ketCuc === 'dung';
    const mayHon = mayDung && (may.nhanhNhat || !toiDung);
    this.mayThangLien = mayHon ? this.mayThangLien + 1 : 0;
    const bot = may.id;
    if (this.mayThangLien === 3) return [{ tinh: 'timMay3', bot }];
    if (mayHon) return [{ tinh: 'timNhanh', bot }];
    if (may.ketCuc === 'sai' && ban?.ketCuc === 'sai') return [{ tinh: 'timCaHaiSai', bot }];
    if (may.ketCuc === 'sai') return [{ tinh: 'timSai', bot }];
    if (toiDung) return [{ tinh: 'timNguoiNhanh', bot }];
    if (ban?.ketCuc === 'sai') return [{ tinh: 'timNguoiSai', bot }];
    return [];
  }

  /** Vừa hiện câu hỏi: câu CUỐI mà một câu còn lật được thắng thua → máy hồi hộp. */
  cauHoi(v: VanTimThe, toi: string): BotChatViec[] {
    const may = v.nguoi.find((p) => p.id !== toi && p.may);
    const ban = v.nguoi.find((p) => p.id === toi);
    if (!may || !ban || v.cfg.soLuot < 2 || v.luot !== v.cfg.soLuot - 1) return [];
    const toiDa = timTheDiem(v.cfg, Math.max(may.chuoi, ban.chuoi) + 1, 0) + timTheThuongNhanh(v.cfg.soThe);
    return Math.abs(may.diem - ban.diem) < toiDa ? [{ tinh: 'timCauCuoi', bot: may.id }] : [];
  }

  /** Hết ván: người không trượt câu nào thì máy nể (thay lời thắng/thua thường). */
  ketVan(ket: 'thang' | 'thua' | 'hoa', bot: string): BotChatViec[] {
    if (this.nguoiTruot === 0) return [{ tinh: 'timKhongSai', bot }];
    return [{ tinh: ket === 'thang' ? 'mayThua' : ket === 'thua' ? 'mayThang' : 'hoa', bot }];
  }
}
