/**
 * MÁY BIẾT CHAT BẰNG EMOJI (01.12.2026, chủ dự án duyệt đề xuất "Bot biết chat" — 20 tình huống, tính cách theo cấp).
 *
 * Máy thả emoji theo diễn biến ván bằng ĐÚNG bong bóng chat người chơi đang dùng (EmojiBlast). Máy vẫn mang nhãn máy +
 * mặt/tên con vật của cấp — KHÔNG giả làm người (chủ dự án bỏ bot giả người 29.11.2026).
 *
 * Module THUẦN (không DOM, không đồng hồ thật): web (đấu máy offline, Tìm Thẻ) và server (máy trong phòng online, room.ts)
 * dùng chung. Hai phần:
 *  - `botChat()` — một tình huống + cấp máy + rng + trí nhớ chat của máy đó → có nói không, nói gì, trễ bao lâu.
 *  - `TheoDoiBotChat` — đọc dòng GameEvent của ván ghép cặp, sinh ra các TÌNH HUỐNG (ăn may, máy quên lá, người cướp
 *    cặp…). "Đã từng lộ" theo dõi TỪ CHÍNH các sự kiện lật/xáo của ván (cùng nghĩa với `seen` của engine).
 *
 * LUẬT CHO KHỎI PHIỀN (đề xuất đã duyệt): ≤ 1 emoji mỗi `BOT_CHAT_CACH_MS` mỗi máy; mỗi tình huống chỉ ~30–45% có phản ứng
 * (Gà mờ nói nhiều nhất, Rồng thần ít nhất); người gửi emoji thì ~60% máy đáp sau 1–2 giây; không lặp một emoji hai lần
 * liền; trễ 0,6–1,5 giây như người bấm. CHỈ emoji thường (`EMOJI_NHOM` trừ premium) — test canh.
 */
import type { BotLevel } from './bot.js';
import type { QuickEmoji } from './online.js';
import { isDraw } from './scoring.js';
import type { GameEvent, Summary } from './types.js';

/** Các tình huống máy có thể nói. Tên CỐ ĐỊNH — đi vào GA (`bot_chat` · `tinh_huong`), đổi là đứt số liệu. */
export type BotChatTinh =
  | 'chao'        // 1. chào đầu ván (lúc đếm ngược)
  | 'mayGhep'     // 2. máy ghép đúng liền ≥ 2 cặp
  | 'mayQuen'     // 3. máy lật trượt lá đã từng thấy (quên)
  | 'nguoiCuop'   // 4. người ăn đúng cặp máy vừa lật một lá
  | 'nguoiChuoi'  // 5. người có chuỗi ≥ 4 cặp
  | 'nguoiTruot'  // 6. người trượt ≥ 3 lượt liền
  | 'nguoiTreu'   // 7. người gửi 🐢 🐌 🤡 💩 🐔
  | 'nguoiKhen'   // 8. người gửi 👍 👏 ❤️
  | 'satNut'      // 9. còn ≤ 2 cặp, chênh ≤ 1 cặp
  | 'biDanXa'     // 10. người hơn máy ≥ 4 cặp
  | 'mayThang'    // 11.
  | 'mayThua'     // 12.
  | 'hoa'         // 13.
  | 'nguoiIm'     // 14. người không chạm > 10 giây trong lượt của mình
  | 'timNhanh'    // 15. Tìm Thẻ: máy chọn đúng (và nhanh hơn)
  | 'timSai'      // 16. Tìm Thẻ: máy chọn sai
  | 'nguoiMay'    // 17. người lật 2 lá CHƯA TỪNG LỘ mà trúng
  | 'mayMay'      // 18. máy lật 2 lá chưa từng lộ mà trúng
  | 'nguoiMay2'   // 19. người ăn may lần thứ 2 trong ván
  | 'capCuoi'     // 20. còn đúng 1 cặp
  | 'nguoiChao'   // người gửi 👋 → máy chào lại (Rồng thần chỉ 🙏 khi được chào trước)
  | 'nguoiEmoji'; // người gửi emoji khác → máy đáp theo tính cách

type Bo = Record<BotChatTinh, readonly QuickEmoji[]>;

/**
 * BỘ EMOJI TỪNG CẤP — theo bảng "Tính cách từng cấp" + 20 kịch bản của đề xuất. Mảng rỗng = cấp đó IM ở tình huống ấy
 * (Rồng thần: không chào trước, không khen ván dễ…).
 */
export const BOT_CHAT_EMOJI: Record<BotLevel, Bo> = {
  // Gà mờ — ngây ngô, cổ vũ bạn
  easy: {
    chao: ['👋', '🥰'], mayGhep: ['🥳', '😊'], mayQuen: ['😅', '🙈'], nguoiCuop: ['😮', '👏'], nguoiChuoi: ['👏', '😍'],
    nguoiTruot: ['🤞'], nguoiTreu: ['🙈'], nguoiKhen: ['🥰'], satNut: ['😱'], biDanXa: ['😭'],
    mayThang: ['🎉', '😊', '😮'], mayThua: ['👏', '🥰'], hoa: ['🤭'], nguoiIm: ['😴'],
    timNhanh: ['🥳', '😊'], timSai: ['😅', '🙈'], nguoiMay: ['😮', '🎉'], mayMay: ['😱', '🥳'], nguoiMay2: ['⭐', '😍'],
    capCuoi: ['🥳'], nguoiChao: ['👋', '🥰'], nguoiEmoji: ['😊', '🥰']
  },
  // Gà cứng — thân thiện, hơi lém
  normal: {
    chao: ['👋', '😊'], mayGhep: ['😊', '✌️'], mayQuen: ['🤔', '😅'], nguoiCuop: ['😮', '👍'], nguoiChuoi: ['🤩', '👍', '😮'],
    nguoiTruot: ['🤞', '🤭'], nguoiTreu: ['🙈', '🤭'], nguoiKhen: ['😊', '👍'], satNut: ['😱'], biDanXa: ['😅', '😭'],
    mayThang: ['😎', '🎉'], mayThua: ['👏', '👋'], hoa: ['🤭', '✌️'], nguoiIm: ['👀', '😴'],
    timNhanh: ['✌️', '😊'], timSai: ['😅'], nguoiMay: ['🤭'], mayMay: ['🤭', '😊'], nguoiMay2: ['😮', '🤭'],
    capCuoi: ['🥳', '😊'], nguoiChao: ['👋'], nguoiEmoji: ['😊', '👍']
  },
  // Báo đen — tự tin, trêu nhẹ
  hard: {
    chao: ['😏'], mayGhep: ['😏', '😎'], mayQuen: ['🙄', '😅'], nguoiCuop: ['👀'], nguoiChuoi: ['🤔', '👀'],
    nguoiTruot: ['🐢'], nguoiTreu: ['😈', '😏'], nguoiKhen: ['😎', '✌️'], satNut: ['👀'], biDanXa: ['😅'],
    mayThang: ['😎', '🏆'], mayThua: ['😮', '👏'], hoa: ['✌️'], nguoiIm: ['👀'],
    timNhanh: ['😎'], timSai: ['🙄'], nguoiMay: ['🙄'], mayMay: ['😎'], nguoiMay2: ['👀', '🤔'],
    capCuoi: ['😏'], nguoiChao: ['😏'], nguoiEmoji: ['😏', '😎']
  },
  // Mãnh hổ — hùng hổ
  insane: {
    chao: ['💪', '🔥'], mayGhep: ['🔥', '💪'], mayQuen: ['🤯', '😡'], nguoiCuop: ['😡'], nguoiChuoi: ['😱', '👀'],
    nguoiTruot: ['😏'], nguoiTreu: ['😈', '😡'], nguoiKhen: ['💪'], satNut: ['🔥'], biDanXa: ['😡'],
    mayThang: ['🏆', '💪'], mayThua: ['😭', '🙏'], hoa: ['💪'], nguoiIm: ['🐢'],
    timNhanh: ['💪', '🔥'], timSai: ['😡'], nguoiMay: ['😡'], mayMay: ['💪'], nguoiMay2: ['🤯'],
    capCuoi: ['🔥'], nguoiChao: ['💪'], nguoiEmoji: ['💪', '🔥']
  },
  // Rồng thần — điềm tĩnh, ít nói
  divine: {
    chao: [], mayGhep: ['😴'], mayQuen: ['🤔'], nguoiCuop: ['😮'], nguoiChuoi: ['💯', '😮'],
    nguoiTruot: [], nguoiTreu: ['😴'], nguoiKhen: ['🙏'], satNut: [], biDanXa: ['🤔'],
    mayThang: ['✨'], mayThua: ['🙏', '💯'], hoa: ['🙏'], nguoiIm: [],
    timNhanh: ['✨'], timSai: ['🤔'], nguoiMay: ['🤔'], mayMay: ['✨'], nguoiMay2: ['🤔'],
    capCuoi: [], nguoiChao: ['🙏'], nguoiEmoji: ['🙏']
  }
};

/** Tỷ lệ phản ứng mỗi tình huống thường (đề xuất: ~30–45%; Gà mờ nói nhiều nhất, Rồng thần ít nhất). */
export const BOT_CHAT_TI_LE: Record<BotLevel, number> = { easy: 0.45, normal: 0.4, hard: 0.36, insane: 0.36, divine: 0.3 };
/** Chào đầu ván: 50% (đề xuất mục 1). */
export const BOT_CHAT_TI_LE_CHAO = 0.5;
/** Đáp lại emoji của người: ~60% (đề xuất "Biết đáp lời"). */
export const BOT_CHAT_TI_LE_DAP = 0.6;
/** Một máy nói tối đa một emoji mỗi ngần này. */
export const BOT_CHAT_CACH_MS = 8_000;
/** Trễ như người bấm: 0,6–1,5 giây; đáp lời: 1–2 giây. */
export const BOT_CHAT_TRE: readonly [number, number] = [600, 1_500];
export const BOT_CHAT_TRE_DAP: readonly [number, number] = [1_000, 2_000];

/** Emoji TRÊU (đề xuất mục 7) và KHEN (mục 8) của người chơi. */
export const EMOJI_TREU: readonly string[] = ['🐢', '🐌', '🤡', '💩', '🐔'];
export const EMOJI_KHEN: readonly string[] = ['👍', '👏', '❤️'];

const DAP_LOI = new Set<BotChatTinh>(['nguoiTreu', 'nguoiKhen', 'nguoiChao', 'nguoiEmoji']);

/** Người chơi gửi emoji `e` → tình huống máy đáp lại. */
export function tinhCuaEmojiNguoi(e: string): BotChatTinh {
  if (EMOJI_TREU.includes(e)) return 'nguoiTreu';
  if (EMOJI_KHEN.includes(e)) return 'nguoiKhen';
  if (e === '👋') return 'nguoiChao';
  return 'nguoiEmoji';
}

/** Trí nhớ chat của MỘT máy: lần nói cuối (mốc ms của bên gọi) + emoji cuối (không lặp liền). */
export interface BotChatNho { luc: number; emoji: string | null }
export const taoBotChatNho = (): BotChatNho => ({ luc: Number.NEGATIVE_INFINITY, emoji: null });

export interface LoiBot { emoji: QuickEmoji; treMs: number }

/**
 * Máy có nói ở tình huống này không. Nói thì GHI vào `nho` ngay (mốc = lúc bong bóng hiện, tức `bayGio + treMs`) — hai
 * tình huống tới cùng lúc không thành hai emoji.
 * `rng()` trả [0, 1). Thứ tự rút cố định (tỷ lệ → emoji → trễ) để test tất định.
 */
export function botChat(tinh: BotChatTinh, level: BotLevel, rng: () => number, nho: BotChatNho, bayGio: number): LoiBot | null {
  if (bayGio - nho.luc < BOT_CHAT_CACH_MS) return null;
  const bo = BOT_CHAT_EMOJI[level][tinh].filter((e) => e !== nho.emoji);
  if (!bo.length) return null;
  const tiLe = DAP_LOI.has(tinh) ? BOT_CHAT_TI_LE_DAP : tinh === 'chao' ? BOT_CHAT_TI_LE_CHAO : BOT_CHAT_TI_LE[level];
  if (rng() >= tiLe) return null;
  const emoji = bo[Math.min(bo.length - 1, Math.floor(rng() * bo.length))]!;
  const [a, b] = DAP_LOI.has(tinh) ? BOT_CHAT_TRE_DAP : BOT_CHAT_TRE;
  const treMs = Math.round(a + rng() * (b - a));
  nho.luc = bayGio + treMs;
  nho.emoji = emoji;
  return { emoji, treMs };
}

/** Một tình huống sinh từ ván. `bot` có = chỉ máy đó được nói (chuyện của chính nó); trống = máy nào cũng được. */
export interface BotChatViec { tinh: BotChatTinh; bot?: string }

/**
 * Chọn MỘT máy nói cho một tình huống (nhiều máy cùng bàn không đồng thanh): máy được chỉ định, hoặc lần lượt từng máy
 * theo thứ tự ngẫu nhiên tới khi có máy chịu nói.
 */
export function chonLoiBot(
  viec: BotChatViec, may: Readonly<Record<string, BotLevel>>, nho: Record<string, BotChatNho>, rng: () => number, bayGio: number
): (LoiBot & { bot: string; level: BotLevel }) | null {
  const ds = viec.bot ? (may[viec.bot] ? [viec.bot] : []) : Object.keys(may);
  for (let i = ds.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [ds[i], ds[j]] = [ds[j]!, ds[i]!]; }
  for (const id of ds) {
    const level = may[id]!;
    const loi = botChat(viec.tinh, level, rng, (nho[id] ??= taoBotChatNho()), bayGio);
    if (loi) return { ...loi, bot: id, level };
  }
  return null;
}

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
}

/**
 * ĐỌC VÁN GHÉP CẶP → TÌNH HUỐNG. Một instance cho một ván (tạo mới khi ván mới).
 * Không giữ tham chiếu tới bàn — chỉ chỉ số lá, nên dùng được cả trên server.
 */
export class TheoDoiBotChat {
  /** Lá đã từng ngửa (lật, hé mở…) — cùng nghĩa `seen` của engine; xáo/tráo thì đổi theo. */
  private daLo = new Set<number>();
  /** Lá đang mở dở trong lượt: index → TRƯỚC lần lật này đã từng lộ chưa. */
  private truocLat = new Map<number, boolean>();
  /** Lá máy lật ở lượt GẦN NHẤT của nó (index → mã máy) — người ăn đúng cặp có lá này = "cướp trước mũi". */
  private mayVuaLat = new Map<number, string>();
  private chuoi: Record<string, number> = {};
  private truot: Record<string, number> = {};
  private anMay: Record<string, number> = {};
  private daBao = new Set<string>();

  /** Hé mở cả bàn (Chớp nhoáng): mọi lá coi như đã lộ. */
  loHet(soLa: number): void { for (let i = 0; i < soLa; i++) this.daLo.add(i); }

  xuLy(events: readonly GameEvent[], ban: BotChatBan): BotChatViec[] {
    const ra: BotChatViec[] = [];
    let ket: Summary | null = null;
    for (const e of events) {
      switch (e.type) {
        case 'flip':
          this.truocLat.set(e.index, this.daLo.has(e.index));
          this.daLo.add(e.index);
          if (ban.laMay(ban.nguoiDi)) this.mayVuaLat.set(e.index, ban.nguoiDi);
          break;
        case 'match': {
          const [a, b] = e.indices;
          const may = !this.truocLat.get(a) && !this.truocLat.get(b) && this.truocLat.has(a) && this.truocLat.has(b);
          const pid = e.playerId;
          this.chuoi[pid] = (this.chuoi[pid] ?? 0) + 1;
          this.truot[pid] = 0;
          const cuop = this.mayVuaLat.get(a) ?? this.mayVuaLat.get(b);
          if (ban.laMay(pid)) {
            if (may) ra.push({ tinh: 'mayMay', bot: pid });
            else if (this.chuoi[pid]! >= 2) ra.push({ tinh: 'mayGhep', bot: pid });
          } else if (may) {
            this.anMay[pid] = (this.anMay[pid] ?? 0) + 1;
            ra.push({ tinh: this.anMay[pid] === 2 ? 'nguoiMay2' : 'nguoiMay' });
          } else if (cuop) ra.push({ tinh: 'nguoiCuop', bot: cuop });
          else if (this.chuoi[pid]! >= 4) ra.push({ tinh: 'nguoiChuoi' });
          for (const i of e.indices) { this.truocLat.delete(i); this.mayVuaLat.delete(i); }
          break;
        }
        case 'miss': {
          const pid = ban.nguoiDi;
          this.chuoi[pid] = 0;
          this.truot[pid] = (this.truot[pid] ?? 0) + 1;
          if (ban.laMay(pid)) {
            // QUÊN = lá cùng cặp với lá lật ĐẦU đã từng lộ (cùng điều kiện `quen` của engine) mà vẫn lật trượt
            const doi = ban.laDoi(e.indices[0]);
            if (doi !== null && !e.indices.includes(doi) && this.daLo.has(doi)) ra.push({ tinh: 'mayQuen', bot: pid });
          } else if (this.truot[pid]! >= 3) ra.push({ tinh: 'nguoiTruot' });
          for (const i of e.indices) this.truocLat.delete(i);
          break;
        }
        case 'shuffle':
          this.doiCho(e.affected[0], e.affected[1]);
          break;
        case 'power':
          if (e.power === 'swap' && e.affected.length === 2) this.doiCho(e.affected[0]!, e.affected[1]!);
          break;
        case 'turn':
          // Máy bắt đầu lượt mới: lá nó lật ở lượt trước thôi là "vừa lật"
          if (ban.laMay(e.playerId)) for (const [i, id] of [...this.mayVuaLat]) if (id === e.playerId) this.mayVuaLat.delete(i);
          break;
        case 'end':
          ket = e.summary;
          break;
      }
    }
    if (ket) return [...ra, ...this.ketVan(ket, ban)];
    this.theoDiem(ban, ra);
    return ra;
  }

  private doiCho(a: number, b: number): void {
    const la = this.daLo.has(a), lb = this.daLo.has(b);
    if (la !== lb) { if (la) { this.daLo.delete(a); this.daLo.add(b); } else { this.daLo.delete(b); this.daLo.add(a); } }
  }

  /** Tình huống theo ĐIỂM — mỗi loại một lần mỗi ván. */
  private theoDiem(ban: BotChatBan, ra: BotChatViec[]): void {
    const nguoi = ban.nguoi.filter((p) => !ban.laMay(p.id));
    const may = ban.nguoi.filter((p) => ban.laMay(p.id));
    if (!nguoi.length || !may.length) return;
    const nhat = Math.max(...nguoi.map((p) => p.pairs));
    const motLan = (k: string, v: BotChatViec): void => { if (!this.daBao.has(k)) { this.daBao.add(k); ra.push(v); } };
    if (ban.conCap === 1) motLan('capCuoi', { tinh: 'capCuoi' });
    else if (ban.conCap > 0 && ban.conCap <= 2 && may.some((m) => Math.abs(m.pairs - nhat) <= 1)) motLan('satNut', { tinh: 'satNut' });
    for (const m of may) if (nhat - m.pairs >= 4) motLan(`xa:${m.id}`, { tinh: 'biDanXa', bot: m.id });
  }

  /** Hết ván: mỗi máy một câu thắng / thua / hoà. */
  private ketVan(s: Summary, ban: BotChatBan): BotChatViec[] {
    const hoa = isDraw(s.ranking);
    const dau = s.ranking[0];
    // Cùng tiêu chí với `isDraw`: điểm + chuỗi dài nhất + số cặp
    const dinh = dau ? s.ranking.filter((p) => !p.forfeited && p.score === dau.score && p.bestStreak === dau.bestStreak && p.pairs === dau.pairs).map((p) => p.id) : [];
    return s.ranking.filter((p) => ban.laMay(p.id)).map((p) => ({
      tinh: hoa && dinh.includes(p.id) ? 'hoa' : p.id === dau?.id && !hoa ? 'mayThang' : 'mayThua',
      bot: p.id
    }));
  }
}
