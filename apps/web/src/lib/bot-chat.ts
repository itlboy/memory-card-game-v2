/**
 * MÁY BIẾT CHAT BẰNG EMOJI — phần của web (01.12.2026, đề xuất chủ dự án duyệt). Logic quyết định nằm ở ENGINE
 * (`packages/engine/src/bot-chat.ts`, dùng chung với server); ở đây chỉ có:
 *  - công tắc "Máy thả emoji" ở trang Cài đặt (tắt là máy im — cả máy offline lẫn máy trong phòng online);
 *  - đo GA: `bot_chat` {muc, tinh_huong, che_do} mỗi lần máy nói, `bot_chat_dap` {…, giay} khi người gửi emoji trong
 *    `DAP_TRONG_MS` sau đó (đo người có đáp lại máy không).
 */
import { ref } from 'vue';
import type { BotChatTinh, BotLevel } from '@mm/engine';
import { doiCaiDat, suKien } from '@/lib/phan-tich';

const KHOA = 'mm.botChat';
function doc(): boolean { try { return localStorage.getItem(KHOA) !== '0'; } catch { return true; } }
/** Công tắc "Máy thả emoji" — mặc định BẬT. */
export const botChatBat = ref(doc());
export function datBotChat(v: boolean): void {
  botChatBat.value = v;
  try { localStorage.setItem(KHOA, v ? '1' : '0'); } catch { /* bỏ qua */ }
  doiCaiDat('bot_chat', v);
}

/** Người gửi emoji trong ngần này sau emoji của máy = "đáp lại". */
export const DAP_TRONG_MS = 5_000;
let cuoi: { luc: number; muc: BotLevel; tinh: BotChatTinh; cheDo: string } | null = null;

/** Máy vừa nói (bong bóng đã hiện). */
export function ghiBotNoi(muc: BotLevel, tinh: BotChatTinh, cheDo: 'dau_may' | 'tim_the' | 'online', luc = Date.now()): void {
  cuoi = { luc, muc, tinh, cheDo };
  suKien('bot_chat', { muc, tinh_huong: tinh, che_do: cheDo });
}

/** Người vừa gửi emoji: trong `DAP_TRONG_MS` sau lời máy thì đếm là đáp lại (mỗi lời máy đếm một lần). */
export function ghiNguoiGui(luc = Date.now()): boolean {
  if (!cuoi || luc - cuoi.luc > DAP_TRONG_MS || luc < cuoi.luc) return false;
  suKien('bot_chat_dap', { muc: cuoi.muc, tinh_huong: cuoi.tinh, che_do: cuoi.cheDo, giay: Math.round((luc - cuoi.luc) / 100) / 10 });
  cuoi = null;
  return true;
}
