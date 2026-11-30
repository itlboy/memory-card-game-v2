import { describe, expect, it } from 'vitest';
import {
  BOT_CHAT_CACH_MS, BOT_CHAT_EMOJI, BOT_CHAT_TI_LE, BOT_CHAT_TRE, BOT_CHAT_TRE_DAP, TheoDoiBotChat, botChat, chonLoiBot, taoBotChatNho,
  tinhCuaEmojiNguoi, type BotChatBan, type BotChatTinh
} from '../src/bot-chat.js';
import type { BotLevel } from '../src/bot.js';
import { EMOJI_NHOM, EMOJI_PREMIUM } from '../src/online.js';
import { Rng } from '../src/rng.js';
import type { GameEvent, Player } from '../src/types.js';

const MUC: BotLevel[] = ['easy', 'normal', 'hard', 'insane', 'divine'];
const THUONG = new Set<string>([...EMOJI_NHOM.camXuc, ...EMOJI_NHOM.tay, ...EMOJI_NHOM.vui, ...EMOJI_NHOM.treu]);
/** rng luôn trả cùng một số. */
const co = (x: number) => (): number => x;

describe('bộ emoji từng cấp', () => {
  it('chỉ emoji THƯỜNG — không premium, không ngoài danh sách server nhận', () => {
    for (const m of MUC) for (const [tinh, ds] of Object.entries(BOT_CHAT_EMOJI[m])) for (const e of ds) {
      expect(THUONG.has(e), `${m}.${tinh}: ${e}`).toBe(true);
      expect(EMOJI_PREMIUM.includes(e)).toBe(false);
    }
  });
  it('đủ mọi tình huống ở mọi cấp; Rồng thần im khi chào trước, Gà mờ cấp nào cũng có lời', () => {
    const tinh = Object.keys(BOT_CHAT_EMOJI.easy) as BotChatTinh[];
    for (const m of MUC) expect(Object.keys(BOT_CHAT_EMOJI[m]).sort()).toEqual([...tinh].sort());
    expect(BOT_CHAT_EMOJI.divine.chao).toEqual([]);
    expect(BOT_CHAT_EMOJI.divine.nguoiChao).toEqual(['🙏']);
    for (const t of tinh) expect(BOT_CHAT_EMOJI.easy[t].length).toBeGreaterThan(0);
  });
  it('Gà mờ nói nhiều nhất, Rồng thần ít nhất, tất cả trong 30–45%', () => {
    for (const m of MUC) { expect(BOT_CHAT_TI_LE[m]).toBeGreaterThanOrEqual(0.3); expect(BOT_CHAT_TI_LE[m]).toBeLessThanOrEqual(0.45); }
    expect(Math.max(...MUC.map((m) => BOT_CHAT_TI_LE[m]))).toBe(BOT_CHAT_TI_LE.easy);
    expect(Math.min(...MUC.map((m) => BOT_CHAT_TI_LE[m]))).toBe(BOT_CHAT_TI_LE.divine);
  });
  it('cấp thấp bị trêu thì 🙈, cấp cao trêu lại', () => {
    expect(BOT_CHAT_EMOJI.easy.nguoiTreu).toContain('🙈');
    expect(BOT_CHAT_EMOJI.hard.nguoiTreu).toContain('😈');
  });
});

describe('botChat — luật cho khỏi phiền', () => {
  it('trễ 0,6–1,5 giây; đáp lời 1–2 giây', () => {
    const r = new Rng(7);
    for (let i = 0; i < 300; i++) {
      const a = botChat('mayGhep', 'easy', () => r.next(), taoBotChatNho(), 0);
      if (a) { expect(a.treMs).toBeGreaterThanOrEqual(BOT_CHAT_TRE[0]); expect(a.treMs).toBeLessThanOrEqual(BOT_CHAT_TRE[1]); }
      const b = botChat('nguoiEmoji', 'easy', () => r.next(), taoBotChatNho(), 0);
      if (b) { expect(b.treMs).toBeGreaterThanOrEqual(BOT_CHAT_TRE_DAP[0]); expect(b.treMs).toBeLessThanOrEqual(BOT_CHAT_TRE_DAP[1]); }
    }
  });
  it('tối đa một emoji mỗi 8 giây mỗi máy (tính từ lúc bong bóng hiện)', () => {
    const nho = taoBotChatNho();
    const a = botChat('mayThang', 'easy', co(0), nho, 1_000)!;
    expect(a).not.toBeNull();
    const hien = 1_000 + a.treMs;
    expect(botChat('mayThua', 'easy', co(0), nho, hien + BOT_CHAT_CACH_MS - 1)).toBeNull();
    expect(botChat('mayThua', 'easy', co(0), nho, hien + BOT_CHAT_CACH_MS)).not.toBeNull();
  });
  it('không lặp một emoji hai lần liền; bộ chỉ còn emoji vừa nói thì im', () => {
    const nho = taoBotChatNho();
    let t = 0;
    let truoc: string | null = null;
    const r = new Rng(3);
    for (let i = 0; i < 200; i++) {
      t += BOT_CHAT_CACH_MS + 2_000;
      const a = botChat('mayGhep', 'hard', () => r.next(), nho, t);
      if (a) { expect(a.emoji).not.toBe(truoc); truoc = a.emoji; }
    }
    const n2 = taoBotChatNho();
    expect(botChat('mayGhep', 'divine', co(0), n2, 0)?.emoji).toBe('😴');
    expect(botChat('mayGhep', 'divine', co(0), n2, 60_000)).toBeNull();
  });
  it('tỷ lệ theo cấp; chào 50%; đáp lời 60%', () => {
    expect(botChat('mayGhep', 'easy', co(0.44), taoBotChatNho(), 0)).not.toBeNull();
    expect(botChat('mayGhep', 'easy', co(0.46), taoBotChatNho(), 0)).toBeNull();
    expect(botChat('mayGhep', 'divine', co(0.31), taoBotChatNho(), 0)).toBeNull();
    expect(botChat('chao', 'easy', co(0.49), taoBotChatNho(), 0)).not.toBeNull();
    expect(botChat('chao', 'easy', co(0.51), taoBotChatNho(), 0)).toBeNull();
    expect(botChat('nguoiKhen', 'hard', co(0.59), taoBotChatNho(), 0)).not.toBeNull();
    expect(botChat('nguoiKhen', 'hard', co(0.61), taoBotChatNho(), 0)).toBeNull();
  });
  it('tỷ lệ thật xấp xỉ khi rút nhiều lần', () => {
    const r = new Rng(11);
    let n = 0;
    for (let i = 0; i < 4000; i++) if (botChat('nguoiChuoi', 'normal', () => r.next(), taoBotChatNho(), 0)) n++;
    expect(n / 4000).toBeGreaterThan(0.36);
    expect(n / 4000).toBeLessThan(0.44);
  });
  it('phân loại emoji của người: trêu / khen / chào / khác', () => {
    for (const e of ['🐢', '🐌', '🤡', '💩', '🐔']) expect(tinhCuaEmojiNguoi(e)).toBe('nguoiTreu');
    for (const e of ['👍', '👏', '❤️']) expect(tinhCuaEmojiNguoi(e)).toBe('nguoiKhen');
    expect(tinhCuaEmojiNguoi('👋')).toBe('nguoiChao');
    expect(tinhCuaEmojiNguoi('🔥')).toBe('nguoiEmoji');
  });
  it('chonLoiBot: chỉ máy được chỉ định nói chuyện của nó; nhiều máy thì chỉ MỘT máy nói', () => {
    const may = { bot: 'easy', bot2: 'normal' } as const;
    const nho = {};
    const a = chonLoiBot({ tinh: 'mayQuen', bot: 'bot2' }, may, nho, co(0), 0);
    expect(a?.bot).toBe('bot2');
    expect(chonLoiBot({ tinh: 'mayQuen', bot: 'bot9' }, may, nho, co(0), 0)).toBeNull();
    const b = chonLoiBot({ tinh: 'satNut' }, may, {}, co(0), 0);
    expect(b).not.toBeNull();
  });
});

/* ---------- đọc ván ---------- */

/** Bàn 3 cặp: lá i và i^1 là một cặp (0-1, 2-3, 4-5). */
function ban(nguoiDi: string, pairs: Record<string, number> = {}, conCap = 3): BotChatBan {
  return {
    nguoiDi, laMay: (id) => id.startsWith('bot'), laDoi: (i) => i ^ 1,
    nguoi: [{ id: 'p1', pairs: pairs.p1 ?? 0 }, { id: 'bot', pairs: pairs.bot ?? 0 }], conCap
  };
}
const lat = (i: number): GameEvent => ({ type: 'flip', index: i });
const ghep = (a: number, b: number, ai: string): GameEvent => ({ type: 'match', indices: [a, b], gained: 100, playerId: ai });
const truot = (a: number, b: number): GameEvent => ({ type: 'miss', indices: [a, b], penalty: 0, hideAfterMs: 900 });
const luot = (ai: string): GameEvent => ({ type: 'turn', playerId: ai, skipped: false });
const tinh = (v: { tinh: BotChatTinh }[]): BotChatTinh[] => v.map((x) => x.tinh);

describe('TheoDoiBotChat — ăn may (2 lá chưa từng lộ)', () => {
  it('người lật 2 lá chưa ai thấy mà trúng → nguoiMay; lần 2 → nguoiMay2', () => {
    const d = new TheoDoiBotChat();
    d.xuLy([lat(0)], ban('p1'));
    expect(tinh(d.xuLy([lat(1), ghep(0, 1, 'p1')], ban('p1', { p1: 1 }, 8)))).toEqual(['nguoiMay']);
    d.xuLy([lat(2)], ban('p1', { p1: 1 }, 8));
    expect(tinh(d.xuLy([lat(3), ghep(2, 3, 'p1')], ban('p1', { p1: 2 }, 8)))).toContain('nguoiMay2');
  });
  it('lá đã từng lộ thì KHÔNG phải ăn may', () => {
    const d = new TheoDoiBotChat();
    d.xuLy([lat(0)], ban('bot'));
    d.xuLy([lat(2), truot(0, 2), luot('p1')], ban('bot'));
    d.xuLy([lat(1)], ban('p1'));
    expect(tinh(d.xuLy([lat(0), ghep(1, 0, 'p1')], ban('p1', { p1: 1 }, 8)))).not.toContain('nguoiMay');
  });
  it('máy ăn may → mayMay (chỉ máy đó nói)', () => {
    const d = new TheoDoiBotChat();
    d.xuLy([lat(4)], ban('bot'));
    expect(d.xuLy([lat(5), ghep(4, 5, 'bot')], ban('bot', { bot: 1 }, 8))).toEqual([{ tinh: 'mayMay', bot: 'bot' }]);
  });
  it('hé mở cả bàn (loHet) thì không còn lá "chưa từng lộ"', () => {
    const d = new TheoDoiBotChat();
    d.loHet(6);
    d.xuLy([lat(0)], ban('p1'));
    expect(tinh(d.xuLy([lat(1), ghep(0, 1, 'p1')], ban('p1', { p1: 1 }, 8)))).toEqual([]);
  });
  it('xáo thẻ: trạng thái "đã lộ" đi theo lá', () => {
    const d = new TheoDoiBotChat();
    d.xuLy([lat(0)], ban('p1'));
    d.xuLy([lat(2), truot(0, 2)], ban('p1'));
    d.xuLy([{ type: 'shuffle', affected: [0, 1] }], ban('p1'));   // lá đã lộ ở ô 0 chạy sang ô 1
    d.xuLy([lat(0)], ban('p1'));
    expect(tinh(d.xuLy([lat(1), ghep(0, 1, 'p1')], ban('p1', { p1: 1 }, 8)))).not.toContain('nguoiMay');
  });
});

describe('TheoDoiBotChat — tình huống khác', () => {
  it('máy quên: lá đôi của lá lật đầu đã từng lộ mà vẫn trượt', () => {
    const d = new TheoDoiBotChat();
    d.xuLy([lat(1)], ban('p1'));
    d.xuLy([lat(2), truot(1, 2), luot('bot')], ban('p1'));
    d.xuLy([lat(0)], ban('bot'));
    expect(d.xuLy([lat(4), truot(0, 4)], ban('bot'))).toEqual([{ tinh: 'mayQuen', bot: 'bot' }]);
  });
  it('máy trượt khi đang dò (lá đôi chưa lộ) thì không phải quên', () => {
    const d = new TheoDoiBotChat();
    d.xuLy([lat(0)], ban('bot'));
    expect(d.xuLy([lat(2), truot(0, 2)], ban('bot'))).toEqual([]);
  });
  it('người ăn cặp có lá máy vừa lật → nguoiCuop (máy đó nói)', () => {
    const d = new TheoDoiBotChat();
    d.xuLy([lat(0)], ban('bot'));
    d.xuLy([lat(2), truot(0, 2), luot('p1')], ban('bot'));
    d.xuLy([lat(1)], ban('p1'));
    expect(d.xuLy([lat(0), ghep(1, 0, 'p1')], ban('p1', { p1: 1 }, 8))).toEqual([{ tinh: 'nguoiCuop', bot: 'bot' }]);
  });
  it('máy chuỗi ≥ 2 → mayGhep; người chuỗi ≥ 4 → nguoiChuoi; người trượt ≥ 3 → nguoiTruot', () => {
    const d = new TheoDoiBotChat();
    // Cho mọi lá lộ trước để không thành "ăn may"
    d.loHet(12);
    const b8 = (ai: string): BotChatBan => ({ ...ban(ai), conCap: 6 });
    d.xuLy([lat(0), lat(1), ghep(0, 1, 'bot')], b8('bot'));
    expect(tinh(d.xuLy([lat(2), lat(3), ghep(2, 3, 'bot')], b8('bot')))).toEqual(['mayGhep']);
    const kq: BotChatTinh[] = [];
    for (let k = 0; k < 4; k++) kq.push(...tinh(d.xuLy([lat(4 + 2 * k), lat(5 + 2 * k), ghep(4 + 2 * k, 5 + 2 * k, 'p1')], b8('p1'))));
    expect(kq).toEqual(['nguoiChuoi']);
    const t2: BotChatTinh[] = [];
    for (let k = 0; k < 3; k++) t2.push(...tinh(d.xuLy([lat(0), lat(2), truot(0, 2)], b8('p1'))));
    expect(t2).toEqual(['nguoiTruot']);
  });
  it('sát nút, bị dẫn xa, cặp cuối — mỗi loại một lần', () => {
    const d = new TheoDoiBotChat();
    const b = (p1: number, bot: number, conCap: number): BotChatBan => ({ ...ban('p1', { p1, bot }), conCap });
    expect(tinh(d.xuLy([], b(5, 1, 8)))).toEqual(['biDanXa']);
    expect(tinh(d.xuLy([], b(6, 1, 7)))).toEqual([]);
    expect(tinh(d.xuLy([], b(6, 5, 2)))).toEqual(['satNut']);
    expect(tinh(d.xuLy([], b(6, 5, 2)))).toEqual([]);
    expect(tinh(d.xuLy([], b(7, 5, 1)))).toEqual(['capCuoi']);
    expect(tinh(d.xuLy([], b(7, 5, 1)))).toEqual([]);
  });
  it('hết ván: máy thắng / thua / hoà', () => {
    const p = (id: string, pairs: number): Player => ({ id, name: id, score: pairs * 100, pairs, streak: 0, bestStreak: 1, misses: 0, lives: Infinity, frozenTurns: 0, doubleNext: false });
    const ket = (ranking: Player[]): GameEvent => ({ type: 'end', summary: { status: 'won', reason: 'cleared', score: 0, moves: 0, seconds: 0, timeBonus: 0, bestStreak: 0, stars: 0, ranking } });
    expect(new TheoDoiBotChat().xuLy([ket([p('bot', 3), p('p1', 1)])], ban('bot'))).toEqual([{ tinh: 'mayThang', bot: 'bot' }]);
    expect(new TheoDoiBotChat().xuLy([ket([p('p1', 3), p('bot', 1)])], ban('p1'))).toEqual([{ tinh: 'mayThua', bot: 'bot' }]);
    expect(new TheoDoiBotChat().xuLy([ket([p('p1', 2), p('bot', 2)])], ban('p1'))).toEqual([{ tinh: 'hoa', bot: 'bot' }]);
  });
});
