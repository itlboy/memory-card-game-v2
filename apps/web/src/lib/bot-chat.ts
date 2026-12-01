/**
 * MÁY BIẾT CHAT BẰNG EMOJI — phần của web (01.12.2026, đề xuất chủ dự án duyệt). Logic quyết định nằm ở ENGINE
 * (`packages/engine/src/bot-chat.ts`, dùng chung với server); ở đây chỉ có:
 *  - công tắc "Máy thả emoji" ở trang Cài đặt (tắt là máy im — cả máy offline lẫn máy trong phòng online);
 *  - đo GA: `bot_chat` {muc, tinh_huong, che_do, kieu} mỗi lần máy nói, `bot_chat_dap` {…, giay} khi người gửi emoji /
 *    câu nói trong `DAP_TRONG_MS` sau đó (đo người có đáp lại máy không). `kieu` (01.12.2026, đề xuất 122 kịch bản):
 *    emoji · noi (câu nói nhanh) · combo — đo máy nói câu có được đáp nhiều hơn emoji không;
 *  - NHỚ NGƯỜI CHƠI qua các ván (01.12.2026, chủ dự án duyệt đề xuất 122 kịch bản — artifact GBEh7WXwWH9Wn8CwXWqaUK):
 *    `docNhoMay` / `luuNhoMay`, localStorage `mm.botNho` (logic ở engine `nhoDauVan` / `nhoKetVan`).
 */
import { ref } from 'vue';
import { taoNhoNguoiChoi, type BotChatTinh, type BotLevel, type NhoNguoiChoi } from '@mm/engine';
import { doiCaiDat, suKien } from '@/lib/phan-tich';
import { store } from '@/lib/storage';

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
let cuoi: { luc: number; muc: BotLevel; tinh: BotChatTinh; cheDo: string; kieu: string } | null = null;

/** Kiểu lời máy vừa nói (tham số GA `kieu`). */
export type KieuLoiBot = 'emoji' | 'noi' | 'combo';

/** Máy vừa nói (bong bóng đã hiện). */
export function ghiBotNoi(
  muc: BotLevel, tinh: BotChatTinh, cheDo: 'dau_may' | 'tim_the' | 'online', kieu: KieuLoiBot = 'emoji', luc = Date.now()
): void {
  cuoi = { luc, muc, tinh, cheDo, kieu };
  suKien('bot_chat', { muc, tinh_huong: tinh, che_do: cheDo, kieu });
}

/** Người vừa gửi emoji: trong `DAP_TRONG_MS` sau lời máy thì đếm là đáp lại (mỗi lời máy đếm một lần). */
export function ghiNguoiGui(luc = Date.now()): boolean {
  if (!cuoi || luc - cuoi.luc > DAP_TRONG_MS || luc < cuoi.luc) return false;
  suKien('bot_chat_dap', { muc: cuoi.muc, tinh_huong: cuoi.tinh, che_do: cuoi.cheDo, kieu: cuoi.kieu, giay: Math.round((luc - cuoi.luc) / 100) / 10 });
  cuoi = null;
  return true;
}

/* ---------- nhớ người chơi qua các ván (đấu máy trên máy) ---------- */

const KHOA_NHO = 'mm.botNho';
/** Danh hiệu "hạ máy" (achievements.ts) → thứ tự cấp — người chơi lâu năm không bị máy coi là "lần đầu thắng". */
const DANH_HIEU_CAP: readonly [string, number][] = [['bot-divine', 4], ['bot-insane', 3], ['bot-hard', 2], ['bot-normal', 1]];

/**
 * Trí nhớ của máy về người chơi. Chưa có (lần đầu sau khi lên bản này): dựng từ số liệu sẵn có — đã chơi ván nào thì
 * không phải "ván đầu tiên", đã có danh hiệu hạ cấp nào thì không "lần đầu thắng" cấp đó nữa.
 */
export function docNhoMay(bayGio = Date.now()): NhoNguoiChoi {
  try {
    const raw = localStorage.getItem(KHOA_NHO);
    if (raw) {
      const v = JSON.parse(raw) as Partial<NhoNguoiChoi>;
      if (v && typeof v === 'object') return { ...taoNhoNguoiChoi(), ...v, cap: { ...(v.cap ?? {}) } };
    }
  } catch { /* hỏng thì dựng lại */ }
  const nho = taoNhoNguoiChoi();
  try {
    const dem = store.boDem();
    if ((dem.van ?? 0) + dem.wins > 0) nho.lanCuoi = bayGio;
    const co = new Set(store.achievements());
    nho.capThangCao = DANH_HIEU_CAP.find(([id]) => co.has(id))?.[1] ?? (dem.wins > 0 ? 0 : -1);
  } catch { /* không đọc được thì coi như người mới */ }
  return nho;
}
export function luuNhoMay(nho: NhoNguoiChoi): void {
  try { localStorage.setItem(KHOA_NHO, JSON.stringify(nho)); } catch { /* bỏ qua */ }
}
