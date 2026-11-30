/**
 * MÁY THẢ EMOJI TRONG VÁN TRÊN MÁY (đấu máy, Tìm Thẻ với máy) — 01.12.2026, đề xuất "Bot biết chat" chủ dự án duyệt.
 *
 * DÙNG LẠI đúng đồ của chat online: `emojiBong` cùng dạng với useOnlineRoom nên `EmojiBlast` vẽ bong bóng neo theo
 * `data-chip-for` của hàng người chơi; `thanh` cùng dạng `o` mà `EmojiBar`/`EmojiDock` nhận (không có nút nói nhanh —
 * máy chỉ đáp emoji). Quyết định nói gì ở engine (`chonLoiBot`, luật thưa/không lặp/trễ như người). Công tắc "Máy thả
 * emoji" tắt (`botChatBat`) thì máy im và thanh emoji cũng ẩn (không còn ai để chat).
 */
import { chonLoiBot, tinhCuaEmojiNguoi, type BotChatNho, type BotChatViec, type BotLevel, type QuickEmoji } from '@mm/engine';
import { onScopeDispose, ref } from 'vue';
import { sfx } from '@/lib/audio';
import { botChatBat, ghiBotNoi, ghiNguoiGui } from '@/lib/bot-chat';
import { moChucNang } from '@/lib/phan-tich';

/** Bong bóng đứng bao lâu kể từ lần gửi cuối — cùng số với online (useOnlineRoom `BONG_MS`). */
const BONG_MS = 2600;

export interface BotChatNguon {
  /** Các máy đang ngồi bàn: mã → cấp. Rỗng = không có máy, không làm gì. */
  may: () => Readonly<Record<string, BotLevel>>;
  /** Mã người ngồi trước máy (bong bóng emoji của chính mình). */
  toi: () => string;
  /** Tên hiện khi không tìm được chỗ neo. */
  tenCua: (id: string) => string;
  cheDo: 'dau_may' | 'tim_the';
}

export function useBotChat(n: BotChatNguon) {
  const emojiBong = ref<{ from: string; name: string; emoji: QuickEmoji; key: number }[]>([]);
  let key = 0;
  const henNoi = new Set<ReturnType<typeof setTimeout>>();
  const henBong = new Map<string, ReturnType<typeof setTimeout>>();
  let nho: Record<string, BotChatNho> = {};

  function hien(from: string, emoji: QuickEmoji): void {
    emojiBong.value = [...emojiBong.value.filter((b) => b.from !== from), { from, name: n.tenCua(from), emoji, key: ++key }];
    clearTimeout(henBong.get(from));
    henBong.set(from, setTimeout(() => {
      emojiBong.value = emojiBong.value.filter((b) => b.from !== from);
      henBong.delete(from);
    }, BONG_MS));
  }

  /** Một tình huống trong ván → có thể một máy thả emoji sau 0,6–2 giây. */
  function noi(viec: BotChatViec): void {
    if (!botChatBat.value) return;
    const may = n.may();
    if (!Object.keys(may).length) return;
    const loi = chonLoiBot(viec, may, nho, Math.random, Date.now());
    if (!loi) return;
    const h = setTimeout(() => {
      henNoi.delete(h);
      if (!botChatBat.value || !n.may()[loi.bot]) return;
      hien(loi.bot, loi.emoji);
      sfx.select();
      ghiBotNoi(loi.level, viec.tinh, n.cheDo);
    }, loi.treMs);
    henNoi.add(h);
  }

  /** Người gửi emoji từ thanh: hiện bong bóng của mình, máy có thể đáp. */
  function guiEmoji(e: string): void {
    hien(n.toi(), e as QuickEmoji);
    sfx.select();
    ghiNguoiGui();
    moChucNang(`${n.cheDo}_emoji`, {}, true);
    noi({ tinh: tinhCuaEmojiNguoi(e) });
  }

  /** Ván mới / thoát ván: huỷ lời đang chờ, xoá bong bóng, quên lịch sử chat. */
  function datLai(): void {
    for (const h of henNoi) clearTimeout(h);
    henNoi.clear();
    for (const h of henBong.values()) clearTimeout(h);
    henBong.clear();
    emojiBong.value = [];
    nho = {};
  }
  onScopeDispose(datLai);

  /**
   * Cùng dạng `o` của EmojiBar: luôn gửi được. `spectator: true` CHỈ để EmojiBar ẩn nút nói nhanh (cờ đó ở EmojiBar không làm
   * gì khác) — máy chỉ đáp emoji, không đọc câu nói.
   */
  const thanh = {
    spectator: ref(true), emojiReady: ref(true), emojiCooldown: ref(0),
    sendEmoji: guiEmoji, sendSay: (): void => { /* máy không đọc câu nói nhanh */ }
  };

  return { emojiBong, noi, guiEmoji, datLai, thanh };
}
