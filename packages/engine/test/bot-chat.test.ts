import { describe, expect, it } from 'vitest';
import {
  BOT_CHAT_CACH_MS, BOT_CHAT_COMBO_MS, BOT_CHAT_EMOJI, BOT_CHAT_LECH_MS, BOT_CHAT_TI_LE, BOT_CHAT_TINH, BOT_CHAT_TRE, BOT_CHAT_TRE_DAP, DemSpam,
  TheoDoiBotChat, TheoDoiTimThe, botChat, chonLoiBot, chonLoiLo, gopLoiKetVan, loiDapMay, nhoDauVan, nhoKetVan, taoBotChatNho, taoNhoNguoiChoi,
  tinhCuaCauNguoi, tinhCuaEmojiNguoi, tinhDauVan, vanMoiBotChat, type BotChatBan, type BotChatMau, type BotChatTinh
} from '../src/bot-chat.js';
import type { BotLevel } from '../src/bot.js';
import { EMOJI_NHOM, EMOJI_PREMIUM, QUICK_SAYS } from '../src/online.js';
import { Rng } from '../src/rng.js';
import type { GameEvent, Player } from '../src/types.js';

const MUC: BotLevel[] = ['easy', 'normal', 'hard', 'insane', 'divine'];
const THUONG = new Set<string>([...EMOJI_NHOM.camXuc, ...EMOJI_NHOM.tay, ...EMOJI_NHOM.vui, ...EMOJI_NHOM.treu]);
/** rng luôn trả cùng một số. */
const co = (x: number) => (): number => x;

describe('bộ emoji từng cấp', () => {
  /** Mọi emoji + mã câu nói trong một lời (cả hai phát của combo). */
  const phan = (m: BotChatMau): { e: string[]; s: string[] } => {
    if (typeof m === 'string') return { e: [m], s: [] };
    if ('s' in m) return { e: [], s: [m.s] };
    const [a, b] = m.c;
    return typeof b === 'string' ? { e: [a, b], s: [] } : { e: [a], s: [b.s] };
  };
  it('chỉ emoji THƯỜNG — không premium, không ngoài danh sách server nhận; câu nói chỉ mã QUICK_SAYS', () => {
    for (const m of MUC) for (const [tinh, ds] of Object.entries(BOT_CHAT_EMOJI[m])) for (const x of ds) {
      const { e, s } = phan(x);
      for (const y of e) { expect(THUONG.has(y), `${m}.${tinh}: ${y}`).toBe(true); expect(EMOJI_PREMIUM.includes(y)).toBe(false); }
      for (const y of s) expect((QUICK_SAYS as readonly string[]).includes(y), `${m}.${tinh}: @${y}`).toBe(true);
    }
  });
  it('đủ mọi tình huống ở mọi cấp; tên 22 tình huống cũ giữ nguyên (GA)', () => {
    for (const m of MUC) expect(Object.keys(BOT_CHAT_EMOJI[m]).sort()).toEqual([...BOT_CHAT_TINH].sort());
    expect(BOT_CHAT_TINH.slice(0, 22)).toEqual([
      'chao', 'mayGhep', 'mayQuen', 'nguoiCuop', 'nguoiChuoi', 'nguoiTruot', 'nguoiTreu', 'nguoiKhen', 'satNut', 'biDanXa',
      'mayThang', 'mayThua', 'hoa', 'nguoiIm', 'timNhanh', 'timSai', 'nguoiMay', 'mayMay', 'nguoiMay2', 'capCuoi', 'nguoiChao', 'nguoiEmoji'
    ]);
    expect(new Set(BOT_CHAT_TINH).size).toBe(BOT_CHAT_TINH.length);
    for (const t of BOT_CHAT_TINH) expect(t, t).toMatch(/^[a-z][a-zA-Z0-9]*$/);
  });
  it('Rồng thần im khi chào trước; Gà mờ có lời ở mọi tình huống trừ vài dòng dành riêng cấp khác', () => {
    expect(BOT_CHAT_EMOJI.divine.chao).toEqual([]);
    expect(BOT_CHAT_EMOJI.divine.nguoiChao).toEqual(['🙏']);
    const rieng = new Set<BotChatTinh>(['thangRongThan']);
    for (const t of BOT_CHAT_TINH) if (!rieng.has(t)) expect(BOT_CHAT_EMOJI.easy[t].length, t).toBeGreaterThan(0);
    // Lần đầu thắng Rồng thần: chỉ Rồng thần nói, combo 🙏 → «GG!»
    expect(BOT_CHAT_EMOJI.divine.thangRongThan).toEqual([{ c: ['🙏', { s: 'gg' }] }]);
    expect(BOT_CHAT_EMOJI.easy.mayAnNhoNguoi).toEqual(['🙈', { s: 'camOn' }]);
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
      if (a) { expect(a.emoji).not.toBe(truoc); truoc = a.emoji ?? null; }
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
    expect(tinhCuaEmojiNguoi('🔥')).toBe('nguoiLua');
    expect(tinhCuaEmojiNguoi('🤣')).toBe('nguoiCuoi');
    expect(tinhCuaEmojiNguoi('😢')).toBe('nguoiKhoc');
    expect(tinhCuaEmojiNguoi('👑')).toBe('nguoiPremium');
    expect(tinhCuaEmojiNguoi('🎉')).toBe('nguoiEmoji');
    expect(tinhCuaEmojiNguoi('🐢', { dangThua: true })).toBe('nguoiTreuKhiThua');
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
    expect(tinh(d.xuLy([lat(1), ghep(0, 1, 'p1')], ban('p1', { p1: 1 }, 8)))).toEqual(['nguoiGhepDau']);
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
    expect(kq).toEqual(['nguoiGhepDau', 'nguoiChuoi']);
    const t2: BotChatTinh[] = [];
    // Lật lại đúng hai lá vừa trượt → nguoiLatLai; trượt thứ 3 → nguoiTruot (ưu tiên hơn)
    for (let k = 0; k < 3; k++) t2.push(...tinh(d.xuLy([lat(0), lat(2), truot(0, 2)], b8('p1'))));
    expect(t2).toEqual(['nguoiLatLai', 'nguoiTruot']);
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

/* ---------- 01.12.2026: đề xuất 122 kịch bản ---------- */

describe('câu nói nhanh + combo — giới hạn mỗi ván', () => {
  it('tối đa 2 câu nói mỗi máy mỗi ván, hết thì rơi về emoji (dòng chỉ có câu → emoji thay)', () => {
    const nho = taoBotChatNho();
    let t = 0;
    const loi = [];
    for (let i = 0; i < 4; i++) { t += BOT_CHAT_CACH_MS + 5_000; loi.push(botChat('vanDauTien', 'easy', co(0), nho, t)); }
    expect(loi.map((l) => l?.say ?? l?.emoji ?? null)).toEqual(['mayMan', 'mayMan', '🤞', null]);   // 🤞 vừa nói → lần 4 im (không lặp)
    expect(nho.noi).toBe(2);
    vanMoiBotChat({ bot: nho });
    t += BOT_CHAT_CACH_MS + 5_000;
    expect(botChat('vanDauTien', 'easy', co(0), nho, t)?.say).toBe('mayMan');
  });
  it('dòng trộn emoji + câu: hết câu thì chỉ còn emoji', () => {
    const nho = { ...taoBotChatNho(), noi: 2 };
    for (let i = 0; i < 20; i++) expect(botChat('mayAnNhoNguoi', 'easy', co(i / 20 * 0.44), { ...nho }, 0)?.emoji).toBe('🙈');
  });
  it('combo: phát hai sau 0,7 giây, tối đa 1 combo mỗi ván (sau đó chỉ phát đầu)', () => {
    const nho = taoBotChatNho();
    const a = botChat('mayGhep4', 'insane', co(0), nho, 0)!;
    expect(a).toMatchObject({ emoji: '🔥', tiep: { emoji: '🔥', sauMs: BOT_CHAT_COMBO_MS } });
    expect(nho.combo).toBe(1);
    expect(nho.luc).toBe(a.treMs + BOT_CHAT_COMBO_MS);
    const n2 = taoBotChatNho();
    const b = botChat('mayLatNguoc', 'easy', co(0), n2, 0)!;
    expect(b).toMatchObject({ emoji: '😱', tiep: { emoji: '🥳' } });
    const c = botChat('mayLatNguoc', 'easy', co(0), n2, 60_000)!;
    expect(c.emoji).toBe('😱');
    expect(c.tiep).toBeUndefined();
  });
  it('combo emoji → câu nói: tính cả câu nói; hết câu nói thì chỉ phát emoji', () => {
    const nho = taoBotChatNho();
    expect(botChat('thangRongThan', 'divine', co(0), nho, 0)).toMatchObject({ emoji: '🙏', tiep: { say: 'gg' } });
    expect(nho).toMatchObject({ noi: 1, combo: 1 });
    const het = { ...taoBotChatNho(), noi: 2 };
    const l = botChat('thangRongThan', 'divine', co(0), het, 0)!;
    expect(l.emoji).toBe('🙏');
    expect(l.tiep).toBeUndefined();
  });
});

describe('nhiều máy cùng bàn — không đồng thanh', () => {
  const may = { bot: 'easy', bot2: 'normal', bot3: 'divine' } as const;
  it('chonLoiLo: mỗi máy rút một lần mỗi lô, máy sau lệch thêm', () => {
    const r = chonLoiLo([{ tinh: 'mayQuen', bot: 'bot2' }, { tinh: 'mayYeuTreu', yeuHon: 'bot2' }, { tinh: 'satNut' }], may, {}, co(0), 0);
    expect(r.map((x) => [x.bot, x.viec.tinh])).toEqual([['bot2', 'mayQuen'], ['bot', 'mayYeuTreu']]);
    expect(r[1]!.treMs).toBeGreaterThanOrEqual(BOT_CHAT_TRE[0] + BOT_CHAT_LECH_MS);
  });
  it('máy rớt thăm ở tình huống trên không được thử lại ở tình huống dưới (giữ tỷ lệ)', () => {
    expect(chonLoiLo([{ tinh: 'banTo', bot: 'bot' }, { tinh: 'chao', bot: 'bot' }], { bot: 'easy' }, {}, co(0.47), 0)).toEqual([]);
  });
  it('cấp im ở tình huống trên thì xét tình huống dưới', () => {
    const r = chonLoiLo([{ tinh: 'thangRongThan', bot: 'bot' }, { tinh: 'mayThua', bot: 'bot' }], { bot: 'easy' }, {}, co(0), 0);
    expect(r.map((x) => x.viec.tinh)).toEqual(['mayThua']);
  });
  it('yeuHon: chỉ máy cấp thấp hơn; tru: bỏ máy đó', () => {
    expect(chonLoiBot({ tinh: 'mayYeuTreu', yeuHon: 'bot' }, may, {}, co(0), 0)).toBeNull();   // Gà mờ là thấp nhất
    expect(chonLoiBot({ tinh: 'mayChaoNhau', tru: 'bot' }, { bot: 'easy' }, {}, co(0), 0)).toBeNull();
    expect(loiDapMay({ bot: 'bot', viec: { tinh: 'chao' } }, may)).toEqual({ tinh: 'mayChaoNhau', tru: 'bot' });
    expect(loiDapMay({ bot: 'bot', viec: { tinh: 'chao' } }, { bot: 'easy' })).toBeNull();
  });
});

describe('chống spam', () => {
  it('≥ 3 emoji trong 5 giây: đáp một lần cho cả tràng, tan tràng thì bình thường', () => {
    const d = new DemSpam();
    expect([0, 1_000, 2_000, 3_000, 4_000].map((t) => d.gui(t))).toEqual(['thuong', 'thuong', 'spam', 'bo', 'bo']);
    expect(d.gui(20_000)).toBe('thuong');
  });
  it('câu nói của người → tình huống', () => {
    expect(tinhCuaCauNguoi('mayMan')).toBe('noiMayMan');
    expect(tinhCuaCauNguoi('anMay')).toBeNull();
    expect(tinhCuaCauNguoi('anMay', { mayVuaAn: true })).toBe('noiAnMay');
    expect(tinhCuaCauNguoi('henGap')).toBeNull();
  });
});

describe('đầu ván + nhớ người chơi', () => {
  it('tinhDauVan: khuya, luật khó, bàn to/nhỏ rồi mới chào', () => {
    expect(tinhDauVan({ soLa: 36, luatKho: true, khuya: true }, co(0)).map((v) => v.tinh)).toEqual(['choiKhuya', 'luatKho', 'banTo', 'chao']);
    expect(tinhDauVan({ soLa: 8, luatKho: false, khuya: false }, co(0.9)).map((v) => v.tinh)).toEqual(['banNho', 'demNguoc']);
  });
  it('ván đầu tiên, tái đấu, ván đầu ngày, ván thứ 10, quay lại sau 3 ngày', () => {
    const nho = taoNhoNguoiChoi();
    const may = { bot: 'hard' } as const;
    const ngay = 86_400_000;
    expect(nhoDauVan(nho, may, 1_000, '2026-12-01')).toEqual([{ tinh: 'vanDauTien' }]);
    nhoKetVan(nho, may, [xep('bot', 3), xep('p1', 1)], 60_000);
    expect(nhoDauVan(nho, may, 120_000, '2026-12-01')).toEqual([{ tinh: 'taiDauMayThang', bot: 'bot' }]);
    expect(nhoDauVan(nho, may, 2 * ngay, '2026-12-02')).toEqual([{ tinh: 'vanDauNgay' }]);
    for (let i = 0; i < 8; i++) nhoDauVan(nho, {}, 2 * ngay, '2026-12-02');
    expect(nho.soVanNgay).toBe(9);
    expect(nhoDauVan(nho, {}, 2 * ngay, '2026-12-02')).toEqual([{ tinh: 'van10Ngay' }]);
    expect(nhoDauVan(nho, {}, 6 * ngay, '2026-12-06')).toEqual([{ tinh: 'quayLai3Ngay' }]);
    // Chuỗi Thử thách ≥ 7 ngày: mừng ở ván đầu ngày (thay lời "ván đầu ngày")
    expect(nhoDauVan(nho, {}, 7 * ngay, '2026-12-07', 7)).toEqual([{ tinh: 'chuoiThuThach7' }]);
    expect(nhoDauVan(nho, {}, 7 * ngay, '2026-12-07', 7)).toEqual([]);
    // Server: không có ngày → chỉ tái đấu
    expect(nhoDauVan(taoNhoNguoiChoi(), may, 0)).toEqual([]);
  });
  it('lần đầu thắng Rồng thần, lần đầu thắng cấp cao hơn, thắng cùng máy 3 ván liền', () => {
    const nho = taoNhoNguoiChoi();
    const thang = (cap: BotLevel) => nhoKetVan(nho, { bot: cap }, [xep('p1', 3), xep('bot', 1)], 0).map((v) => v.tinh);
    expect(thang('normal')).toEqual(['thangCapCaoHon']);
    expect(thang('easy')).toEqual([]);
    expect(thang('easy')).toEqual([]);
    expect(thang('easy')).toEqual(['thang3VanLien']);
    expect(thang('divine')).toEqual(['thangRongThan']);
    expect(thang('divine')).toEqual([]);
    expect(nhoKetVan(nho, { bot: 'easy' }, [xep('bot', 3), xep('p1', 1)], 0)).toEqual([]);
    expect(nho.cap.easy?.thuaLien).toBe(0);
  });
  it('gopLoiKetVan: lời trí nhớ thay lời thắng/thua thường của đúng máy đó', () => {
    expect(gopLoiKetVan([{ tinh: 'thangRongThan', bot: 'bot' }], [{ tinh: 'mayThua', bot: 'bot' }, { tinh: 'mayThua', bot: 'bot2' }, { tinh: 'nguoiMay' }]))
      .toEqual([{ tinh: 'thangRongThan', bot: 'bot' }, { tinh: 'mayThua', bot: 'bot2' }, { tinh: 'nguoiMay' }]);
  });
});

function xep(id: string, pairs: number): Player {
  return { id, name: id, score: pairs * 100, pairs, streak: 0, bestStreak: 1, misses: 0, lives: Infinity, frozenTurns: 0, doubleNext: false };
}

describe('TheoDoiBotChat — kịch bản mới', () => {
  const b = (ai: string, extra: Partial<BotChatBan> = {}): BotChatBan => ({ ...ban(ai), conCap: 6, ...extra });
  it('người lật 2 lá < 1 giây mà trúng (lá đã lộ) → nguoiNhanh', () => {
    const d = new TheoDoiBotChat();
    d.loHet(12);
    d.xuLy([lat(0)], b('p1', { luc: 1_000 }));
    expect(tinh(d.xuLy([lat(1), ghep(0, 1, 'p1')], b('p1', { luc: 1_600 })))).toEqual(['nguoiNhanh']);
  });
  it('máy quên 2 lần liền → mayQuen2; máy trượt 3 lượt (không quên) → mayTruot3', () => {
    const d = new TheoDoiBotChat();
    d.loHet(12);
    expect(tinh(d.xuLy([lat(0), lat(2), truot(0, 2)], b('bot')))).toEqual(['mayQuen']);
    expect(tinh(d.xuLy([lat(2), lat(4), truot(2, 4)], b('bot')))).toEqual(['mayQuen2']);
    const e = new TheoDoiBotChat();
    const kq: BotChatTinh[] = [];
    for (const [x, y] of [[0, 2], [4, 6], [8, 10]] as const) kq.push(...tinh(e.xuLy([lat(x), lat(y), truot(x, y)], b('bot'))));
    expect(kq).toEqual(['mayTruot3']);
  });
  it('máy ăn cặp nhờ lá người vừa lật → mayAnNhoNguoi', () => {
    const d = new TheoDoiBotChat();
    d.xuLy([lat(0), lat(2), truot(0, 2), luot('bot')], b('p1'));
    expect(d.xuLy([lat(1), lat(0), ghep(1, 0, 'bot')], b('bot'))).toEqual([{ tinh: 'mayAnNhoNguoi', bot: 'bot' }]);
  });
  it('máy ăn cặp người đã thấy đủ hai lá mà bỏ lỡ → mayAnCapNguoiBo', () => {
    const d = new TheoDoiBotChat();
    d.xuLy([lat(0), lat(2), truot(0, 2), luot('p1')], b('bot'));
    d.xuLy([lat(1), lat(4), truot(1, 4), luot('bot')], b('p1'));       // lá 1 lộ, đôi của lá 0
    d.xuLy([lat(6), lat(8), truot(6, 8), luot('p1')], b('bot'));
    d.xuLy([lat(10), lat(3), truot(10, 3), luot('bot')], b('p1'));     // người tới lượt mà không ăn 0-1
    expect(d.xuLy([lat(0), lat(1), ghep(0, 1, 'bot')], b('bot'))).toEqual([{ tinh: 'mayAnCapNguoiBo', bot: 'bot' }]);
  });
  it('đổi thế dẫn: máy vượt lên, người gỡ hoà, người lội ngược dòng', () => {
    const d = new TheoDoiBotChat();
    d.loHet(40);
    const g = (ai: string, i: number, p1: number, bot: number, conCap = 15): BotChatTinh[] =>
      tinh(d.xuLy([lat(2 * i), lat(2 * i + 1), ghep(2 * i, 2 * i + 1, ai)], { ...ban(ai, { p1, bot }), conCap }));
    g('p1', 0, 1, 0);
    expect(g('bot', 1, 1, 1)).toContain('mayGoHoa');
    expect(g('bot', 2, 1, 2)).toContain('mayDanLen');
    g('bot', 3, 1, 3); g('bot', 4, 1, 4);
    expect(g('p1', 5, 2, 4)).toEqual([]);
    g('p1', 6, 3, 4);
    expect(g('p1', 7, 4, 4)).toContain('nguoiGoHoa');
    expect(g('p1', 8, 5, 4)).toContain('nguoiLoiNguoc');   // từng bị máy dẫn 3 cặp
  });
  it('cặp quyết định: còn 1 cặp mà đang hoà → capQuyetDinh thay capCuoi; máy chỉ còn cửa hoà', () => {
    const d = new TheoDoiBotChat();
    expect(tinh(d.xuLy([], { ...ban('p1', { p1: 3, bot: 3 }), conCap: 1 }))).toEqual(['capQuyetDinh']);
    const e = new TheoDoiBotChat();
    expect(tinh(e.xuLy([], { ...ban('p1', { p1: 5, bot: 3 }), conCap: 2 }))).toContain('mayChiConHoa');
  });
  it('thẻ đặc biệt: bom, ×2 rồi ăn, đóng băng (ai bị), xáo phá cặp đang nhớ', () => {
    const d = new TheoDoiBotChat();
    d.loHet(12);
    const pw = (power: 'bomb' | 'x2' | 'freeze' | 'swap', affected: number[]): GameEvent => ({ type: 'power', power, index: 0, affected });
    expect(d.xuLy([pw('bomb', [4, 5])], b('bot'))).toEqual([{ tinh: 'mayDinhBom', bot: 'bot' }]);
    expect(tinh(d.xuLy([pw('bomb', [4, 5])], b('p1')))).toEqual(['nguoiDinhBom']);
    d.xuLy([pw('x2', [])], b('p1'));
    expect(tinh(d.xuLy([lat(0), lat(1), ghep(0, 1, 'p1')], b('p1')))).toEqual(['nguoiX2An']);
    expect(d.xuLy([pw('freeze', [])], b('p1', { nguoiKe: 'bot' }))).toEqual([{ tinh: 'mayBiDongBang', bot: 'bot' }]);
    expect(d.xuLy([pw('freeze', [])], b('bot', { nguoiKe: 'p1' }))).toEqual([{ tinh: 'nguoiBiDongBang', bot: 'bot' }]);
    expect(tinh(d.xuLy([{ type: 'shuffle', affected: [2, 6] }], b('p1')))).toEqual(['xaoPhaMay']);
    const e = new TheoDoiBotChat();
    expect(tinh(e.xuLy([{ type: 'shuffle', affected: [2, 6] }], b('p1')))).toEqual(['banVuaXao']);
  });
  it('hết hé bàn: Chớp nhoáng khác Xem trước, mỗi ván một lần', () => {
    expect(tinh(new TheoDoiBotChat().xuLy([{ type: 'peek-end' }], b('p1', { cheDo: 'peek' })))).toEqual(['chopNhoangMayNho']);
    const d = new TheoDoiBotChat();
    expect(tinh(d.xuLy([{ type: 'peek-end' }], b('p1', { cheDo: 'classic' })))).toEqual(['hetXemTruoc']);
    expect(tinh(d.xuLy([{ type: 'peek-end' }], b('p1')))).toEqual([]);
  });
  it('trượt mà lá đúng nằm ngay cạnh; quên lá chính mình vừa lật', () => {
    const d = new TheoDoiBotChat();
    // bàn 4 cột: lá 0 đôi là 1 (kề lá 0, lá 5 ở hàng dưới cột 1 cũng kề lá 1)
    expect(tinh(d.xuLy([lat(0), lat(5), truot(0, 5)], b('p1', { cot: 4 })))).toEqual(['nguoiTruotKeBen']);
    const e = new TheoDoiBotChat();
    e.xuLy([lat(2), lat(1), truot(2, 1)], b('p1'));
    expect(tinh(e.xuLy([lat(0), lat(4), truot(0, 4)], b('p1')))).toEqual(['nguoiQuenLaMinh']);
  });
  it('nhiều máy: máy A ăn cặp máy B vừa lật → B phản ứng; máy quên → máy yếu hơn trêu', () => {
    const d = new TheoDoiBotChat();
    const b2 = (ai: string): BotChatBan => ({ ...ban(ai), nguoi: [{ id: 'p1', pairs: 0 }, { id: 'bot', pairs: 0 }, { id: 'bot2', pairs: 0 }], conCap: 6 });
    d.xuLy([lat(0), lat(2), truot(0, 2), luot('bot')], b2('bot2'));
    expect(d.xuLy([lat(1), lat(0), ghep(1, 0, 'bot')], b2('bot'))).toContainEqual({ tinh: 'mayBiMayCuop', bot: 'bot2' });
    d.loHet(12);
    expect(d.xuLy([lat(4), lat(6), truot(4, 6)], b2('bot2'))).toEqual([{ tinh: 'mayQuen', bot: 'bot2' }, { tinh: 'mayYeuTreu', yeuHon: 'bot2' }]);
  });
  it('hết ván: thắng sát nút / đậm, thua sát nút, người thắng mà không quên lần nào', () => {
    const ket = (ranking: Player[]): GameEvent => ({ type: 'end', summary: { status: 'won', reason: 'cleared', score: 0, moves: 0, seconds: 0, timeBonus: 0, bestStreak: 0, stars: 0, ranking } });
    expect(tinh(new TheoDoiBotChat().xuLy([ket([xep('bot', 4), xep('p1', 3)])], ban('bot')))).toEqual(['mayThangSatNut']);
    expect(tinh(new TheoDoiBotChat().xuLy([ket([xep('bot', 8), xep('p1', 2)])], ban('bot')))).toEqual(['mayThangDam']);
    expect(tinh(new TheoDoiBotChat().xuLy([ket([xep('p1', 4), xep('bot', 3)])], ban('p1')))).toEqual(['mayThuaSatNut']);
    const d = new TheoDoiBotChat();
    d.loHet(12);
    d.xuLy([lat(0), lat(1), ghep(0, 1, 'p1')], { ...ban('p1'), conCap: 5 });
    expect(tinh(d.xuLy([ket([xep('p1', 4), xep('bot', 2)])], ban('p1')))).toEqual(['nguoiThangKhongQuen']);
  });
});

describe('TheoDoiTimThe', () => {
  const kq = (id: string, ketCuc: 'dung' | 'sai' | 'het-gio', nhanhNhat = false) =>
    ({ id, ketCuc, viTri: null, ms: null, diem: 0, nhanhNhat, chuoi: 0, heSo: 1 });
  it('máy thắng 3 câu liền, cả hai sai, người nhanh hơn, người sai', () => {
    const d = new TheoDoiTimThe();
    const c = (a: ReturnType<typeof kq>, m: ReturnType<typeof kq>): BotChatTinh[] => tinh(d.chot([a, m], 'p1'));
    expect(c(kq('p1', 'sai'), kq('bot', 'dung'))).toEqual(['timNhanh']);
    expect(c(kq('p1', 'dung'), kq('bot', 'dung', true))).toEqual(['timNhanh']);
    expect(c(kq('p1', 'het-gio'), kq('bot', 'dung'))).toEqual(['timMay3']);
    expect(c(kq('p1', 'sai'), kq('bot', 'sai'))).toEqual(['timCaHaiSai']);
    expect(c(kq('p1', 'dung', true), kq('bot', 'dung'))).toEqual(['timNguoiNhanh']);
    expect(c(kq('p1', 'sai'), kq('bot', 'het-gio'))).toEqual(['timNguoiSai']);
    expect(d.ketVan('thua', 'bot')).toEqual([{ tinh: 'mayThang', bot: 'bot' }]);
    const e = new TheoDoiTimThe();
    e.chot([kq('p1', 'dung', true), kq('bot', 'dung')], 'p1');
    expect(e.ketVan('thang', 'bot')).toEqual([{ tinh: 'timKhongSai', bot: 'bot' }]);
  });
});
