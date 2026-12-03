/**
 * MÁY CHAT TRONG VÁN TRÊN MÁY (đấu máy, Tìm Thẻ với máy) — 01.12.2026, đề xuất "Bot biết chat" chủ dự án duyệt; cùng ngày
 * chủ dự án duyệt đề xuất 122 kịch bản (artifact GBEh7WXwWH9Wn8CwXWqaUK): máy nói cả CÂU NÓI NHANH (tối đa 2 câu/ván/máy),
 * combo 2 emoji, đáp câu nói của người, nhiều máy cùng bàn đáp nhau (không đồng thanh), spam chỉ đáp một lần.
 *
 * DÙNG LẠI đúng đồ của chat online: `emojiBong` / `loiNoi` cùng dạng với useOnlineRoom nên `EmojiBlast` / `LoiNoi` vẽ
 * bong bóng neo theo `data-chip-for` của hàng người chơi; `thanh` cùng dạng `o` mà `EmojiBar`/`EmojiDock` nhận. Emoji và
 * câu nói của cùng một người THAY nhau ở cùng một chỗ (như online). Quyết định nói gì ở engine (`chonLoiLo`, luật thưa /
 * không lặp / trễ như người). Công tắc "Máy thả emoji" tắt (`botChatBat`) thì máy im và thanh emoji cũng ẩn.
 */
import {
  DemSpam, chonLoiLo, loiDapMay, tinhCuaCauNguoi, tinhCuaEmojiNguoi, type BotChatNho, type BotChatViec, type BotLevel, type LoiBotChon,
  type QuickEmoji, type QuickSay
} from '@mm/engine';
import { onScopeDispose, ref } from 'vue';
import { sfx } from '@/lib/audio';
import { botChatBat, ghiBotNoi, ghiNguoiGui } from '@/lib/bot-chat';
import { moChucNang } from '@/lib/phan-tich';

/** Bong bóng đứng bao lâu kể từ lần gửi cuối — cùng số với online (useOnlineRoom `BONG_MS`, câu nói 3,2 giây). */
const BONG_MS = 2600;
const NOI_MS = 3200;

export interface BotChatNguon {
  /** Các máy đang ngồi bàn: mã → cấp. Rỗng = không có máy, không làm gì. */
  may: () => Readonly<Record<string, BotLevel>>;
  /** Mã người ngồi trước máy (bong bóng của chính mình). */
  toi: () => string;
  /** Tên hiện khi không tìm được chỗ neo. */
  tenCua: (id: string) => string;
  cheDo: 'dau_may' | 'tim_the';
  /** Người được bấm câu nói nhanh (máy đọc được câu). Tìm Thẻ: không có thanh chat. */
  choNoi?: boolean;
  /** Người đang kém máy (trêu lúc đang thua → kịch bản riêng). */
  dangThua?: () => boolean;
  /** Máy vừa ăn cặp (người nói «Ăn may» là nói máy). */
  mayVuaAn?: () => boolean;
}

export function useBotChat(n: BotChatNguon) {
  const emojiBong = ref<{ from: string; name: string; emoji: QuickEmoji; key: number }[]>([]);
  const loiNoi = ref<{ from: string; id: QuickSay; name: string; key: number }[]>([]);
  let key = 0;
  const hen = new Set<ReturnType<typeof setTimeout>>();
  const henBong = new Map<string, ReturnType<typeof setTimeout>>();
  let nho: Record<string, BotChatNho> = {};
  let spam = new DemSpam();

  function sau(ms: number, f: () => void): void {
    const h = setTimeout(() => { hen.delete(h); f(); }, ms);
    hen.add(h);
  }

  function hetBong(from: string, ms: number): void {
    clearTimeout(henBong.get(from));
    henBong.set(from, setTimeout(() => {
      emojiBong.value = emojiBong.value.filter((b) => b.from !== from);
      loiNoi.value = loiNoi.value.filter((b) => b.from !== from);
      henBong.delete(from);
    }, ms));
  }
  function hien(from: string, emoji: QuickEmoji): void {
    loiNoi.value = loiNoi.value.filter((b) => b.from !== from);
    emojiBong.value = [...emojiBong.value.filter((b) => b.from !== from), { from, name: n.tenCua(from), emoji, key: ++key }];
    hetBong(from, BONG_MS);
  }
  function hienNoi(from: string, id: QuickSay): void {
    emojiBong.value = emojiBong.value.filter((b) => b.from !== from);
    loiNoi.value = [...loiNoi.value.filter((b) => b.from !== from), { from, id, name: n.tenCua(from), key: ++key }];
    hetBong(from, NOI_MS);
  }
  function phat(from: string, p: { emoji?: QuickEmoji; say?: QuickSay }): void {
    if (p.say) hienNoi(from, p.say); else if (p.emoji) hien(from, p.emoji);
    sfx.select();
  }

  /** Một lời đã chọn → hẹn bong bóng (combo: phát hai sau 0,7 giây), đo GA, máy khác có thể đáp. */
  function henLoi(loi: LoiBotChon): void {
    sau(loi.treMs, () => {
      if (!botChatBat.value || !n.may()[loi.bot]) return;
      phat(loi.bot, loi);
      ghiBotNoi(loi.level, loi.viec.tinh, n.cheDo, loi.tiep ? 'combo' : loi.say ? 'noi' : 'emoji');
      const tiep = loi.tiep;
      if (tiep) sau(tiep.sauMs, () => { if (botChatBat.value && n.may()[loi.bot]) phat(loi.bot, tiep); });
      const dap = loiDapMay(loi, n.may());
      if (dap) noi(dap);
    });
  }

  /** Một lô tình huống cùng khoảnh khắc (xếp ưu tiên) → có thể vài máy nói, lệch nhau. */
  function noiLo(ds: readonly BotChatViec[]): void {
    if (!botChatBat.value || !ds.length) return;
    const may = n.may();
    if (!Object.keys(may).length) return;
    for (const loi of chonLoiLo(ds, may, nho, Math.random, Date.now())) henLoi(loi);
  }
  const noi = (viec: BotChatViec): void => noiLo([viec]);

  /** Người gửi emoji từ thanh: hiện bong bóng của mình, máy có thể đáp (tràng spam chỉ đáp một lần). */
  function guiEmoji(e: string): void {
    hien(n.toi(), e as QuickEmoji);
    sfx.select();
    ghiNguoiGui();
    moChucNang(`${n.cheDo}_emoji`, {}, true);
    const kieu = spam.gui(Date.now());
    if (kieu === 'bo') return;
    noi({ tinh: kieu === 'spam' ? 'nguoiSpam' : tinhCuaEmojiNguoi(e, { dangThua: n.dangThua?.() }) });
  }

  /** Người bấm câu nói nhanh: bong bóng câu của mình, máy đáp những câu nó hiểu. */
  function guiNoi(id: QuickSay): void {
    hienNoi(n.toi(), id);
    sfx.select();
    ghiNguoiGui();
    moChucNang(`${n.cheDo}_noi`, {}, true);
    if (spam.gui(Date.now()) === 'bo') return;
    const tinh = tinhCuaCauNguoi(id, { mayVuaAn: n.mayVuaAn?.() });
    if (tinh) noi({ tinh });
  }

  /** Hẹn một lô tình huống sau `ms` (vd người còn ngồi ở bảng kết quả) — ván mới / thoát ván thì huỷ. */
  function henNoi(ms: number, lay: () => BotChatViec[]): void {
    sau(ms, () => noiLo(lay()));
  }

  /** Ván mới / thoát ván: huỷ lời đang chờ, xoá bong bóng, quên chuyện chat của ván (trí nhớ dài ở lib/bot-chat). */
  function datLai(): void {
    for (const h of hen) clearTimeout(h);
    hen.clear();
    for (const h of henBong.values()) clearTimeout(h);
    henBong.clear();
    emojiBong.value = [];
    loiNoi.value = [];
    nho = {};
    spam = new DemSpam();
  }
  onScopeDispose(datLai);

  /**
   * Cùng dạng `o` của EmojiBar: luôn gửi được. `spectator: true` CHỈ để EmojiBar ẩn nút nói nhanh (cờ đó ở EmojiBar không làm
   * gì khác) — từ 01.12.2026 máy đọc được câu nói nên đấu máy mở nút nói nhanh (`choNoi`).
   */
  const thanh = {
    spectator: ref(!n.choNoi), emojiReady: ref(true), emojiCooldown: ref(0),
    sendEmoji: guiEmoji, sendSay: guiNoi
  };

  return { emojiBong, loiNoi, noi, noiLo, henNoi, guiEmoji, guiNoi, datLai, thanh };
}
