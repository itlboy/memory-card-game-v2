import { BOT_CHAT_VUA_AN_MS, CARD_BACKS_DUNG, GhiVan, MemoryGame, NUOC, ROOM_LIMITS, apNuoc, dungVan, isDraw } from '@mm/engine';
import type { Card, GameConfig, GameEvent, KhoiDauVan, LoaiNuoc, NuocVan, Player, Summary } from '@mm/engine';
import { computed, onScopeDispose, ref, shallowRef } from 'vue';
import { TheoDoiBotChat, botPick, botRng, botThinkMs, createBotMemory, gopLoiKetVan, nhoDauVan, nhoKetVan, observe, publicView, tinhDauVan } from '@mm/engine';
import type { BotChatViec } from '@mm/engine';
import type { BotLevel, BotMemory } from '@mm/engine';
import { sfx } from '@/lib/audio';
import { suKien } from '@/lib/phan-tich';
import { tenNguoi } from '@/lib/ten';
import { rung } from '@/lib/rung';
import { daMuaPremium } from '@/lib/premium';
import { bungGhep } from '@/lib/hieu-ung-premium';
import type { LoaiKetCuc } from '@/lib/ketcuc-fx';
import { useBotChat } from './useBotChat';
import { docNhoMay, luuNhoMay } from '@/lib/bot-chat';
import { ngayMay } from '@/lib/storage';
import { vuaDoi } from '@/lib/tri-nho';
import { chuoiHienTai, docChuoi, ngayDiaPhuong } from '@/lib/thu-thach-ngay';

/** Mã người chơi của máy trong ván đấu máy — nhận ra ván đấu máy bằng mã này trong danh sách người chơi. */
export const BOT_ID = 'bot';
/**
 * MÁY CHƠI CÙNG (14.11.2026, mockup duyệt https://claude.ai/artifact/DY6HdqawWBH9uD7ew2gcEB):
 * ván nhiều người chung máy có thể có tới 3 máy — mã `bot`, `bot2`, `bot3`. Máy ĐẦU luôn là
 * `bot` để ván đấu máy cũ (và snapshot F5 cũ) không đổi gì. Mọi chỗ hỏi "người này có phải
 * máy" đi qua `laBot`, ĐỪNG so `=== BOT_ID` (bỏ sót bot2/bot3).
 */
export const laBot = (id: string | null | undefined): boolean => !!id && /^bot\d?$/.test(id);
export const maBot = (thuTu: number): string => (thuTu === 0 ? BOT_ID : `${BOT_ID}${thuTu + 1}`);

/**
 * Cầu nối engine ↔ Vue.
 *
 * Engine là nguồn sự thật duy nhất; Vue chỉ giữ một `shallowRef` tới instance và
 * một số đếm `rev` để kích hoạt re-render. Cố tình KHÔNG bọc engine trong
 * `reactive()`: engine phải sạch framework để server (Durable Object) dùng chung.
 */
/**
 * PHIÊN NGƯỜI XEM (04.12.2026, xem ván bằng sự kiện — lib/xem-van.ts): chính composable này chạy ở máy NGƯỜI XEM, nhưng
 * engine KHÔNG tự chạy (không tick, không máy, không đếm ngược) — chỉ phát lại nước người chơi đã đi (`apNuocXem`) theo
 * đồng hồ `dongHo()` (đồng hồ người chơi trừ khoảng đệm). Mọi hiệu ứng (lật, ăn, sai, tráo, điểm bay, mất mạng) ra y như
 * người chơi vì cùng `handle()`. Không rung, không hiệu ứng Premium của người xem, không máy chat.
 */
export interface CheDoXem {
  /** Giờ engine "bây giờ" phía người xem (đồng hồ người chơi, đã lùi khoảng đệm chống giật). */
  dongHo(): number;
  /** Mỗi khung hình: lib/xem-van đưa các nước đã tới giờ vào (`apNuocXem`). */
  moiKhung(): void;
}

export function useGameSession(o: { xem?: CheDoXem } = {}) {
  const xem = o.xem ?? null;
  const game = shallowRef<MemoryGame | null>(null);
  /**
   * NHẬT KÝ NƯỚC ĐI của ván đang chơi (packages/engine phat-lai.ts) — mọi lời gọi làm đổi engine đi qua `ghi.chay()`.
   * lib/xem-van.ts đọc để phát cho người xem: `dau` (seed + luật / ảnh chụp) + từng nước có seq. Ván mới = đối tượng mới.
   */
  const vanGhi = shallowRef<{ ghi: GhiVan; dau: KhoiDauVan } | null>(null);
  let ghi: GhiVan | null = null;
  const maVan = (): string => Math.random().toString(36).slice(2, 10).padEnd(8, '0');
  /** Gọi engine qua bộ ghi (người chơi) — người xem không ghi. */
  const chay = (g: MemoryGame, loai: LoaiNuoc, t: number, i?: number): GameEvent[] =>
    ghi ? ghi.chay(g, loai, t, i) : apNuoc(g, (i === undefined ? [0, loai, t] : [0, loai, t, i]) as NuocVan, 0);
  const rev = ref(0);
  const summary = shallowRef<Summary | null>(null);
  /** Thẻ đang lắc vì ghép sai, để UI vẽ hiệu ứng. */
  const wrongPair = ref<number[]>([]);
  /** Lá vừa được mở (bởi người hay bởi máy) — bàn dùng để loé một vòng sáng. */
  const vuaMo = ref<{ index: number; key: number; cuaToi: boolean } | null>(null);
  const lastPower = ref<GameEvent & { type: 'power' } | null>(null);
  /** Hai ô vừa bị thẻ tráo đổi hoán chỗ, kèm key để lặp lại animation. */
  const swapPair = ref<{ a: number; b: number; key: number } | null>(null);
  /** Thời gian hai thẻ bay — phải khớp keyframes `swap-move` trong CardTile. */
  const SWAP_MS = 1200;   // 04.12.2026: 620 → 1200, xáo chậm ba nhịp cho nhìn rõ
  /** Vừa hồi mạng (Sinh tồn) — phải báo rõ, không thì tim trên HUD tự nhiều
   *  thêm một cái và người chơi không hiểu vì sao. */
  const lifeGain = ref<{ key: number } | null>(null);
  /** Vừa MẤT một mạng, kèm số mạng còn lại — để HUD giật và nói ra. */
  const lifeLost = ref<{ left: number; key: number; moLai?: boolean } | null>(null);
  /** Nhắc "mở lại lá này lần nữa mà vẫn sai sẽ mất tim" (config.phatMoLai, 12.12.2026) — chỉ vài lần đầu mỗi máy. */
  const nhacMoLai = ref<{ key: number } | null>(null);
  /** Vừa XÁO BÀI (tuỳ chọn Xáo thẻ) — Thử thách ngày Xáo nhẹ báo "Xáo bài!" (01.12.2026). */
  const xaoBai = ref<{ key: number } | null>(null);
  /** Điểm vừa ghi + vị trí thẻ, cho hiệu ứng "+120" bay lên. `key` để ép re-render. */
  /** Cặp vừa ghép: điểm + HAI lá (index2 = lá lật trước) + chuỗi cặp liền — GhepFx.vue vẽ hiệu ứng ăn bài. */
  const lastGain = ref<{ amount: number; index: number; index2?: number; chuoi?: number; key: number } | null>(null);
  /** Banner "Đến lượt X" khi chuyển người chơi (multiplayer). */
  const turnBanner = ref<{ name: string; avatar: string; id?: string; frozen: string | null; key: number } | null>(null);
  let bannerTimer: ReturnType<typeof setTimeout> | undefined;
  const now = ref(0);
  let lastTickSecond = -1;
  let lastTurnTickAt = 0;
  /** Đếm ngược trước ván multiplayer (ROOM_LIMITS.countdownMs); 0 = không dùng. */
  let countdownUntil = 0;
  let lastCdSec = -1;
  const countdownLeft = ref<number | null>(null);
  /** Mặt sau của ván này — bốc ngẫu nhiên mỗi ván cho đa dạng. */
  const BACKS = CARD_BACKS_DUNG;
  const backStyle = ref<string>('stars');
  const pickBack = (): void => { backStyle.value = BACKS[Math.floor(Math.random() * BACKS.length)]!; };
  /** Hiệu ứng "+10s" trên chip người vừa ghép đúng. */
  const timeBonusFor = ref<{ playerId: string; key: number } | null>(null);

  let raf = 0;
  // Date.now thay vì performance.now: mốc thời gian phải sống qua F5
  // để khôi phục ván dở từ snapshot không làm sai đồng hồ
  const clockNow = (): number => (xem ? xem.dongHo() : Date.now());
  const bump = (): void => { rev.value++; };

  function handle(events: GameEvent[], im = false): void {
    if (im) {
      // TUA NHANH (người xem vào giữa ván): chỉ giữ kết cục, không tiếng, không hiệu ứng
      for (const e of events) if (e.type === 'end') summary.value = e.summary;
      if (events.length) bump();
      return;
    }
    nghePhanUngMay(events);
    let frozenId: string | null = null;
    let turnId: string | null = null;
    for (const e of events) {
      switch (e.type) {
        case 'flip':
          sfx.flip();
          /*
           * BÁO RA LÁ VỪA MỞ — kể cả lá do MÁY mở.
           *
           * Trên bàn lớn, nước đi của bot lọt giữa một rừng thẻ và người chơi
           * không thấy nó vừa mở lá nào; quay lại thì bàn đã khác. Cùng một tín
           * hiệu dùng cho ván online (đối thủ mở lá nào).
           */
          vuaMo.value = {
            index: e.index,
            key: (vuaMo.value?.key ?? 0) + 1,
            /*
             * Lá do MÁY mở mới cần hiệu ứng mạnh. Sự kiện `flip` không mang
             * `playerId`, nhưng lá chỉ có thể do NGƯỜI ĐANG ĐI mở — và lượt
             * chưa đổi vào lúc sự kiện này chạy.
             */
            cuaToi: !laBot(game.value?.current?.id)
          };
          break;
        case 'match': {
          const streak = game.value?.players.find((p) => p.id === e.playerId)?.streak ?? 1;
          sfx.match(streak);
          // Rung theo nước CỦA NGƯỜI — rung theo nước máy thì điện thoại rung suốt
          // Người xem (phát lại ván người khác) không rung, không hiệu ứng Premium của mình
          if (!xem) {
            if (!laBot(e.playerId)) rung.ghep(streak);
          }
          lastGain.value = { amount: e.gained, index: e.indices[1], index2: e.indices[0], chuoi: streak, key: (lastGain.value?.key ?? 0) + 1 };
          // Hiệu ứng Premium (lib/hieu-ung-premium.ts): chỉ cặp của NGƯỜI trên máy có Premium, không cho cặp của máy
          if (!xem) {
            if (daMuaPremium.value && !laBot(e.playerId)) bungGhep(e.indices, streak);
          }
          break;
        }
        case 'miss':
          sfx.miss();
          // `miss` không mang playerId; lượt chưa đổi lúc này nên người đang đi là người lật
          if (!xem) { if (!laBot(game.value?.current?.id)) rung.sai(); }
          wrongPair.value = e.indices;
          setTimeout(() => { wrongPair.value = []; }, e.hideAfterMs);
          break;
        /*
         * XÁO THẺ (tuỳ chọn "Xáo thẻ"): dùng lại đúng hiệu ứng bay chéo của thẻ
         * Tráo đổi. BẮT BUỘC phải chỉ ra hai ô nào — mặt sau mọi lá giống hệt
         * nhau nên không có hiệu ứng thì người chơi không thể biết vừa có gì xảy
         * ra, và họ sẽ nghĩ là mình nhớ sai chứ không phải bàn vừa động.
         */
        case 'shuffle':
          sfx.swap();
          swapPair.value = { a: e.affected[0], b: e.affected[1], key: (swapPair.value?.key ?? 0) + 1 };
          setTimeout(() => { swapPair.value = null; }, SWAP_MS);
          {
            const k = (xaoBai.value?.key ?? 0) + 1;
            xaoBai.value = { key: k };
            setTimeout(() => { if (xaoBai.value?.key === k) xaoBai.value = null; }, 1800);
          }
          break;
        case 'power':
          if (e.power === 'bomb') sfx.bomb();
          else if (e.power === 'freeze') sfx.freeze();
          else if (e.power === 'swap') sfx.swap();
          else sfx.power();
          // Hai ô bị tráo: UI cho chúng bay chéo qua nhau. Mặt sau mọi lá bài
          // giống hệt nhau (NF), nên KHÔNG có hiệu ứng thì người chơi không thể
          // biết vừa có gì xảy ra.
          if (e.power === 'swap' && e.affected.length === 2) {
            swapPair.value = { a: e.affected[0]!, b: e.affected[1]!, key: (swapPair.value?.key ?? 0) + 1 };
            setTimeout(() => { swapPair.value = null; }, SWAP_MS);
            // Thông báo nằm GIỮA bàn, mà hai thẻ cũng bay qua giữa bàn — hiện
            // ngay thì chữ che đúng thứ cần cho người chơi xem. Đợi thẻ đáp
            // xuống rồi mới nói vừa xảy ra chuyện gì.
            setTimeout(() => {
              lastPower.value = e;
              setTimeout(() => { lastPower.value = null; }, 3200);
            }, SWAP_MS);
            break;
          }
          lastPower.value = e;
          // 1,6 giây không đủ đọc một câu tiếng Việt có dấu — nhất là khi thẻ
          // đang lật và mắt người chơi còn ở chỗ khác
          setTimeout(() => { lastPower.value = null; }, 3200);
          break;
        case 'turn':
          if (e.skipped) { frozenId = e.playerId; }
          else { turnId = e.playerId; sfx.turn(); }
          break;
        case 'turn-timeout':
          sfx.miss();
          break;
        case 'life-gain':
          sfx.lifeGain();
          lifeGain.value = { key: (lifeGain.value?.key ?? 0) + 1 };
          setTimeout(() => { lifeGain.value = null; }, 3200);
          break;
        /*
         * MẤT MẠNG phải NÓI RA. Người chơi đang nhìn bàn thẻ, không nhìn HUD —
         * số tim bớt đi một là thứ gần như không ai để ý (đúng điều đã bị phản
         * ánh). Ba lớp báo cùng lúc: tiếng trầm rơi, chỉ số mạng trên HUD giật
         * đỏ, và một dòng nổi giữa bàn nói còn mấy mạng.
         */
        case 'mo-lai': {
          if (laBot(e.playerId)) break; // lượt của máy thì không nhắc người chơi
          // Nhắc trước khi phạt (chủ dự án: "có thông báo cho người dùng hiểu kẻo họ lại phàn nàn") — 3 lần đầu mỗi máy
          let da = 0;
          try { da = Number(localStorage.getItem('mm.meo.moLai')) || 0; if (da < 3) localStorage.setItem('mm.meo.moLai', String(da + 1)); } catch { /* bộ nhớ khoá */ }
          if (da < 3) {
            nhacMoLai.value = { key: (nhacMoLai.value?.key ?? 0) + 1 };
            setTimeout(() => { nhacMoLai.value = null; }, 3600);
          }
          break;
        }
        case 'life-lost':
          sfx.lifeLost();
          lifeLost.value = { left: e.livesLeft, key: (lifeLost.value?.key ?? 0) + 1, ...(e.lyDo === 'moLai' ? { moLai: true } : {}) };
          nhacMoLai.value = null; // dòng mất tim thay chỗ dòng nhắc (nhắc đứng trước trong chuỗi v-else-if)
          if (e.lyDo === 'moLai') suKien('tim_mo_lai', { con: e.livesLeft });
          setTimeout(() => { lifeLost.value = null; }, 2600);
          break;
        case 'time-bonus':
          timeBonusFor.value = { playerId: e.playerId, key: (timeBonusFor.value?.key ?? 0) + 1 };
          setTimeout(() => { timeBonusFor.value = null; }, 1400);
          break;
        case 'end':
          summary.value = e.summary;
          /*
           * `status: 'won'` chỉ có nghĩa BÀN ĐÃ SẠCH — không phải "tôi thắng".
           * Đấu máy mà máy dọn nhiều cặp hơn thì vẫn là 'won', nên trước đây
           * thua bot vẫn được pháo hoa và nhạc chiến thắng. Người chơi báo đúng
           * chuyện này. Phải hỏi `nguoiChoiThang()`, đừng đọc `status` trần.
           */
          // Hoà: mừng NHẸ (`win()`), không fanfare + vỗ tay + pháo hoa — khớp
          // với nhánh online, chứ không phải hai kiểu ăn mừng cho cùng kết cục.
          if (isDraw(e.summary.ranking)) sfx.win();
          else if (nguoiChoiThang(e.summary)) sfx.victory();
          // Thua (cả thua MÁY, 14.10.2026 — đấu máy hiện y như đấu người, không còn tiếng
          // máy cười): KHÔNG phát ở đây — ba biến thể thua nghe khác hẳn nhau, KetCucFx
          // phát đúng tiếng của biến thể (TIENG_BIEN_THE).
          break;
      }
    }
    /*
     * BANNER "ĐẾN LƯỢT …" CHỈ CÒN Ở BÀN NHIỀU NGƯỜI THẬT, CHUNG MỘT MÁY.
     *
     * Ở đó nó là lời gọi ĐƯA MÁY cho người kế tiếp — không có nó thì người vừa
     * đi xong không biết đến ai. Nhưng ĐẤU VỚI BOT đi chung đường này mà lại
     * không có ai để gọi: chỉ một người ngồi trước máy, nên mỗi lượt lại một
     * tấm banner đập vào giữa màn hình (người chơi báo). Ván online cũng đã tắt
     * hẳn, xem BAO_DEN_LUOT ở useOnlineRoom.ts.
     *
     * Nhận ra ván đấu bot bằng BOT_ID TRONG DANH SÁCH NGƯỜI CHƠI, không bằng cờ
     * `botLevel` — cờ đó tắt được giữa ván (cùng lý do vì sao chỗ xét thắng/thua
     * đọc bảng xếp hạng chứ không đọc cờ).
     */
    // Có máy chơi cùng: banner chỉ khi còn ≥2 NGƯỜI THẬT (phải đưa máy) và lượt tới là người
    const soNguoiThat = game.value?.players.filter((p) => !laBot(p.id)).length ?? 0;
    if (turnId && (game.value?.players.length ?? 0) > 1 && soNguoiThat > 1 && !laBot(turnId)) {
      const find = (id: string | null) => game.value?.players.find((p) => p.id === id);
      const p = find(turnId);
      if (p) {
        turnBanner.value = {
          // Tên qua `tenNguoi`: bot bị đóng băng mà in `.name` là chữ gốc tiếng Việt, không dịch
          name: tenNguoi(p),
          avatar: p.avatar ?? '', id: p.id,
          frozen: find(frozenId) ? tenNguoi(find(frozenId)) : null,
          key: (turnBanner.value?.key ?? 0) + 1
        };
        clearTimeout(bannerTimer);
        bannerTimer = setTimeout(() => { turnBanner.value = null; }, 1500);
      }
    }
    if (events.length) bump();
  }

  /* ---------- máy chat (01.12.2026 — composables/useBotChat, engine bot-chat.ts; đề xuất 122 kịch bản cùng ngày) ---------- */

  /** Người chơi (không phải máy) giỏi nhất đang kém máy giỏi nhất. */
  function nguoiDangThua(): boolean {
    const ps = game.value?.players ?? [];
    const nguoi = ps.filter((p) => !laBot(p.id)), may = ps.filter((p) => laBot(p.id));
    return !!nguoi.length && !!may.length && Math.max(...nguoi.map((p) => p.pairs)) < Math.max(...may.map((p) => p.pairs));
  }
  /** Đúng MỘT người thật ngồi bàn — chỉ khi đó máy mới "nhớ người chơi" (nhiều người chung máy: không biết ai đang cầm). */
  const motNguoi = (g: MemoryGame): boolean => g.players.filter((p) => !laBot(p.id)).length === 1;
  /** Lúc máy ăn cặp gần nhất — người nói «Ăn may» ngay sau đó là nói máy. */
  let lucMayAn = 0;
  const chat = useBotChat({
    may: () => bots.value,
    toi: () => game.value?.players.find((p) => !laBot(p.id))?.id ?? 'p1',
    tenCua: (id) => tenNguoi(game.value?.players.find((p) => p.id === id) ?? null),
    cheDo: 'dau_may',
    choNoi: true,
    dangThua: nguoiDangThua,
    mayVuaAn: () => Date.now() - lucMayAn < BOT_CHAT_VUA_AN_MS
  });
  let theoDoi = new TheoDoiBotChat();
  /** Người (không phải máy) đang tới lượt mà không chạm gì: mốc chạm cuối + đã nhắc mấy lần trong lượt này. */
  let lucCham = 0;
  let nhacIm = 0;
  /** Đã giục "đồng hồ lượt sắp hết" trong lượt này chưa. */
  let daGiucGio = false;
  const NGUOI_IM_MS = 10_000;
  const NGUOI_IM_LAU_MS = 25_000;
  const DONG_HO_SAP_GIAY = 3;
  /** Người còn ngồi ở bảng kết quả ngần này thì máy rủ ván nữa (đề xuất: > 5 giây; đợi qua 8 giây chống phiền của lời cuối ván). */
  const SAU_VAN_MS = 10_000;

  /**
   * Đọc lô sự kiện TRƯỚC khi lượt đổi: `flip`/`miss` không mang playerId, người đang đi là người lật (lượt chỉ đổi ở
   * lô sau — resolvePending). Chỉ chạy khi có máy ngồi bàn.
   */
  function nghePhanUngMay(events: GameEvent[]): void {
    const g = game.value;
    if (!g || !coMay() || !events.length) return;
    if (events.some((e) => e.type === 'flip' || e.type === 'turn')) { lucCham = clockNow(); nhacIm = 0; }
    if (events.some((e) => e.type === 'turn')) daGiucGio = false;
    if (events.some((e) => e.type === 'match' && laBot(e.playerId))) lucMayAn = Date.now();
    if (events.some((e) => e.type === 'power' && e.power === 'eye')) theoDoi.loHet(g.cards.length);
    let viec = theoDoi.xuLy(events, {
      nguoiDi: g.current.id,
      laMay: (id) => !!bots.value[id],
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
      capMay: bots.value,
      cheDo: g.config.mode
    });
    const het = events.find((e) => e.type === 'end');
    if (het?.type === 'end' && motNguoi(g)) {
      // NHỚ NGƯỜI CHƠI: lần đầu thắng Rồng thần / cấp cao hơn / thắng cùng máy 3 ván liền — thay lời thua thường của máy đó
      const nho = docNhoMay();
      viec = gopLoiKetVan(nhoKetVan(nho, bots.value, het.summary.ranking, Date.now()), viec);
      luuNhoMay(nho);
      // Còn ngồi ở bảng kết quả: vừa lên bậc trí nhớ (App.vue ghi ngay khi ván xong) thì máy mừng, không thì rủ ván nữa
      chat.henNoi(SAU_VAN_MS, (): BotChatViec[] => {
        const d = vuaDoi.value;
        const lenBac = !!d && d.bacSau !== null && (d.bacTruoc === null || d.bacSau > d.bacTruoc);
        return [...(lenBac ? [{ tinh: 'lenBacTriNho' as const }] : []), { tinh: 'sauVanConNgoi' }];
      });
    }
    chat.noiLo(viec);
  }

  /** Người im quá `NGUOI_IM_MS` / `NGUOI_IM_LAU_MS` trong lượt của mình; đồng hồ lượt còn < 3 giây — mỗi thứ một lần mỗi lượt. */
  function xemNguoiIm(g: MemoryGame): void {
    if (g.status !== 'playing' || bots.value[g.current.id] || g.dangTamDung) return;
    const conGio = g.turnTimeLeft(now.value);
    if (!daGiucGio && conGio !== null && conGio > 0 && conGio < DONG_HO_SAP_GIAY) { daGiucGio = true; chat.noi({ tinh: 'dongHoSap' }); }
    const im = now.value - lucCham;
    if (nhacIm === 0 && im >= NGUOI_IM_MS) { nhacIm = 1; chat.noi({ tinh: 'nguoiIm' }); }
    else if (nhacIm === 1 && im >= NGUOI_IM_LAU_MS) { nhacIm = 2; chat.noi({ tinh: 'nguoiIm25' }); }
  }

  /** Ván mới có máy: quên chuyện ván cũ; `chao` (ván mới thật, không phải F5) thì máy có thể nói câu đầu ván. */
  function batDauChat(g: MemoryGame, chao: boolean): void {
    chat.datLai();
    theoDoi = new TheoDoiBotChat();
    lucCham = clockNow();
    nhacIm = 0;
    daGiucGio = false;
    lucMayAn = 0;
    if ((g.config.peekMs ?? 0) > 0) theoDoi.loHet(g.cards.length);
    if (!chao || !coMay()) return;
    let dau: BotChatViec[] = [];
    if (motNguoi(g)) {
      const nho = docNhoMay();
      dau = nhoDauVan(nho, bots.value, Date.now(), ngayMay(), chuoiHienTai(docChuoi(), ngayDiaPhuong(new Date())));
      luuNhoMay(nho);
    }
    const gio = new Date().getHours();
    chat.noiLo([...dau, ...tinhDauVan({
      soLa: g.cards.filter((c) => !c.blank).length,
      luatKho: (g.config.specialRate ?? 0) > 0 || ((g.config.peekMs ?? 0) > 0 && g.config.mode !== 'peek'),
      khuya: gio >= 23 || gio < 4
    }, Math.random)]);
  }

  /* ---------- đối thủ máy ---------- */

  /**
   * Bot chỉ được nhìn `publicView` — đúng thứ client online nhận, và view đó
   * không bao giờ chứa biểu tượng của thẻ đang úp (NF-04). Nên bot KHÔNG THỂ
   * gian lận: không phải vì nó tự nguyện không xem bàn thẻ, mà vì nó không có
   * tham chiếu nào tới bàn thẻ.
   */
  /** Mức của từng máy theo mã người chơi (`bot`, `bot2`, `bot3`). Rỗng = không có máy. */
  const bots = ref<Record<string, BotLevel>>({});
  /** Máy đầu — giữ cho chỗ cũ chỉ biết một máy (đấu máy). */
  const botLevel = computed<BotLevel | null>(() => bots.value[BOT_ID] ?? Object.values(bots.value)[0] ?? null);
  /** Mỗi máy một ký ức riêng: máy không đọc được đầu máy khác. */
  let botMems: Record<string, BotMemory> = {};
  let botRandom = botRng(1);
  const coMay = (): boolean => Object.keys(bots.value).length > 0;
  function memCua(id: string): BotMemory {
    return (botMems[id] ??= createBotMemory());
  }
  let botTimer: ReturnType<typeof setTimeout> | undefined;

  /** Bot đang nghĩ — UI khoá bàn để người chơi không lật hộ nó. */
  const botThinking = ref(false);

  function stopBot(): void {
    if (botTimer) clearTimeout(botTimer);
    botTimer = undefined;
    botThinking.value = false;
  }

  /** Số lá chưa ghép được trên bàn (bỏ ô trống). */
  function unmatchedLeft(g: MemoryGame): number {
    return g.cards.filter((c) => !c.blank && !g.isMatched(c.index)).length;
  }

  /** Nhìn bàn qua view công khai và ghi vào ký ức của bot. */
  function botWatch(): void {
    const g = game.value;
    if (!g || !coMay()) return;
    const view = publicView(g, now.value, () => true);
    for (const [id, level] of Object.entries(bots.value)) observe(memCua(id), view, level);
  }

  /**
   * Tới lượt bot thì hẹn giờ rồi lật. Hẹn giờ để người chơi THẤY nó đang nghĩ;
   * lật tức thì thì cảm giác như bị máy tính bắn nhanh, không ra đối thủ.
   */
  function botTurn(): void {
    const g = game.value;
    const id = g?.current.id ?? '';
    const level = bots.value[id];
    if (!g || !coMay() || g.finished) { stopBot(); return; }
    if (!level || countdownUntil) { stopBot(); return; }
    // Bàn đang khoá (hai thẻ chờ úp lại) thì đợi, không hỏi nước nào — engine
    // bỏ qua nước thứ ba và bot mất lượt oan
    if (botTimer) return;
    botThinking.value = true;
    botTimer = setTimeout(() => {
      botTimer = undefined;
      const g2 = game.value;
      if (!g2 || g2.finished || g2.current.id !== id) { stopBot(); return; }
      if (locked.value) { botThinking.value = false; return; }   // thử lại ở tick sau
      botWatch();
      const pick = botPick(publicView(g2, now.value, () => true), memCua(id), botRandom, level);
      botThinking.value = false;
      if (pick !== null) applyFlip(pick);
      // `closing`: đang mở dở một lá, nước này chỉ là lật nốt
    }, botThinkMs(level, botRandom, {
      cardsLeft: unmatchedLeft(g),
      closing: g.selection.length === 1
    }));
  }

  /**
   * TẠM DỪNG (nút ⏸, chỉ ván offline). Engine đóng băng mọi đồng hồ và không
   * nhận nước đi; ở đây chỉ phải dừng thêm thứ engine không biết: BOT (hẹn giờ
   * riêng) và tiếng tích tắc. Vòng rAF vẫn chạy để màn hình cập nhật.
   */
  const paused = ref(false);
  function pause(): void {
    const g = game.value;
    if (xem || !g || g.finished || countdownUntil || g.status === 'idle') return;
    chay(g, NUOC.dung, clockNow());
    stopBot();
    paused.value = g.dangTamDung;
    bump();
  }
  function resume(): void {
    const g = game.value;
    if (!g || xem) return;
    chay(g, NUOC.chay, clockNow());
    paused.value = false;
    now.value = clockNow();
    bump();
    if (!raf && !g.finished) raf = requestAnimationFrame(loop);
  }

  /** Vòng khung hình của NGƯỜI XEM: không tick engine — chỉ cập nhật đồng hồ, đưa nước tới giờ vào, vẽ đếm ngược. */
  function loopXem(): void {
    now.value = clockNow();
    xem!.moiKhung();
    const g = game.value;
    if (g && countdownUntil && g.status === 'idle') {
      const left = (countdownUntil - now.value) / 1000;
      const sec = left > 0 ? Math.ceil(left) : null;
      if (sec !== countdownLeft.value) { countdownLeft.value = sec; if (sec !== null && sec !== lastCdSec) { lastCdSec = sec; sfx.countdown(sec); } }
    } else if (countdownLeft.value !== null) countdownLeft.value = null;
    raf = requestAnimationFrame(loopXem);
  }

  function loop(): void {
    const g = game.value;
    if (g && !g.finished) {
      now.value = clockNow();
      if (g.dangTamDung) { raf = requestAnimationFrame(loop); return; }
      // Đang đếm ngược: chưa cho engine chạy, tick mỗi giây
      if (countdownUntil) {
        const left = (countdownUntil - now.value) / 1000;
        if (left > 0) {
          const sec = Math.ceil(left);
          countdownLeft.value = sec;
          if (sec !== lastCdSec) { lastCdSec = sec; sfx.countdown(sec); }
          raf = requestAnimationFrame(loop);
          return;
        }
        countdownUntil = 0;
        countdownLeft.value = null;
        chay(g, NUOC.batDau, now.value);
        sfx.go();
        bump();
      }
      handle(chay(g, NUOC.nhip, now.value));
      // Nhìn bàn MỖI KHUNG, không phải chỉ lúc tới lượt mình: thẻ người chơi
      // lật rồi úp lại sẽ không bao giờ vào ký ức bot nếu chỉ nhìn theo lượt —
      // bot hoá ra mù trước mọi nước của đối thủ, chơi như đánh một mình.
      if (coMay()) { botWatch(); botTurn(); xemNguoiIm(g); }
      // Tick cảnh báo mỗi giây trong 10 giây cuối
      const left = g.timeLeft(now.value);
      if (left !== null && left > 0 && left <= 10) {
        const sec = Math.ceil(left);
        if (sec !== lastTickSecond) { lastTickSecond = sec; sfx.tick(); }
      }
      // Đồng hồ lượt: dưới 10 giây tick dồn dập gấp đôi để giục người chơi
      const turnLeft = g.turnTimeLeft(now.value);
      if (turnLeft !== null && turnLeft > 0 && turnLeft <= 10) {
        if (now.value - lastTurnTickAt >= 500) { lastTurnTickAt = now.value; sfx.tick(); }
      }
      raf = requestAnimationFrame(loop);
    } else {
      raf = 0;
    }
  }

  /** Bắt đầu ván mới. `seed` do lớp gọi truyền vào để engine giữ tính tất định. */
  function start(config: GameConfig): MemoryGame {
    stop();
    const g = new MemoryGame(config);
    game.value = g;
    const t0 = clockNow();
    ghi = new GhiVan(t0);
    const dauVan: KhoiDauVan = { id: maVan(), t0, cfg: g.config };
    paused.value = false;
    summary.value = null;
    wrongPair.value = [];
    lastPower.value = null;
    swapPair.value = null;
    lastGain.value = null;
    turnBanner.value = null;
    clearTimeout(bannerTimer);
    lastTickSecond = -1;
    now.value = clockNow();
    stopBot();
    botMems = {};
    botRandom = botRng(config.seed);
    batDauChat(g, true);
    pickBack();
    // Đếm ngược trước khi ván chạy. Multiplayer cần để người đi đầu không bị
    // động; Chớp nhoáng cần vì cả bàn bật lên rồi úp lại chỉ trong 4 giây —
    // không báo trước thì người chơi chưa kịp nhìn đã hết.
    if (g.isMultiplayer || (g.config.peekMs ?? 0) > 0) {
      countdownUntil = now.value + ROOM_LIMITS.countdownLocalMs;
      lastCdSec = -1;
      countdownLeft.value = Math.ceil(ROOM_LIMITS.countdownLocalMs / 1000);
      dauVan.cd = countdownUntil - t0;
    } else {
      countdownUntil = 0;
      countdownLeft.value = null;
      chay(g, NUOC.batDau, now.value);
    }
    vanGhi.value = { ghi, dau: dauVan };
    bump();
    raf = requestAnimationFrame(loop);
    return g;
  }

  /** Đang là lượt của máy — người chơi không được lật hộ nó. */
  const botTurnNow = computed(() => {
    touch();
    return !!game.value && !!bots.value[game.value.current.id] && !game.value.finished;
  });

  /** Đưa nước lật vào engine. Chỉ dùng nội bộ — bot đi qua đây, người chơi đi
   *  qua `flip()` (có chốt chặn lượt). */
  function applyFlip(index: number): void {
    const g = game.value;
    if (!g || countdownUntil) return;
    now.value = clockNow();
    handle(chay(g, NUOC.lat, now.value, index));
    if (!raf && !g.finished) raf = requestAnimationFrame(loop);
  }

  /** Người chơi bấm. Chặn ở GỐC chứ không chỉ khoá giao diện: bấm trong lượt
   *  máy thì nước đó ghi vào tài khoản MÁY — tự tay mở thẻ cho đối thủ ăn. */
  function flip(index: number): void {
    if (xem) return;
    if (game.value && bots.value[game.value.current.id]) return;
    applyFlip(index);
  }

  /** Bật/tắt đối thủ máy. Gọi TRƯỚC start() để ván mới gieo đúng rng cho bot. */
  function setBot(level: BotLevel | null): void {
    setBots(level ? { [BOT_ID]: level } : {});
  }
  /** Nhiều máy chơi cùng: `{ bot: 'normal', bot2: 'divine' }`. Gọi TRƯỚC start(). */
  function setBots(map: Record<string, BotLevel>): void {
    stopBot();
    bots.value = { ...map };
    botMems = {};
  }

  function stop(): void {
    stopBot();
    // Thoát ván: huỷ emoji máy đang chờ gửi. Hết ván thì KHÔNG gọi stop — lời thắng/thua của máy vẫn hiện trên bảng kết quả.
    if (!game.value?.finished) chat.datLai();
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  }

  /** Nhận một ván đã khôi phục từ snapshot (F5 giữa ván) và chạy tiếp. */
  function adopt(g: MemoryGame): void {
    stop();
    countdownUntil = 0;
    countdownLeft.value = null;
    game.value = g;
    // Ván khôi phục: không còn seed nào dựng lại phần đã chơi → người xem nhận ẢNH CHỤP lúc bắt đầu ghi
    const t0 = clockNow();
    ghi = new GhiVan(t0);
    vanGhi.value = { ghi, dau: { id: maVan(), t0, snap: g.snapshot() } };
    paused.value = g.dangTamDung;   // F5 giữa lúc dừng: vẫn dừng
    summary.value = g.summary();
    wrongPair.value = [];
    lastPower.value = null;
    swapPair.value = null;
    lastGain.value = null;
    turnBanner.value = null;
    lastTickSecond = -1;
    now.value = clockNow();
    batDauChat(g, false);
    bump();
    if (!g.finished) raf = requestAnimationFrame(loop);
  }

  /* ---------- NGƯỜI XEM: dựng ván từ khởi đầu, phát lại từng nước ---------- */

  let t0Xem = 0;
  /** Ván mới (hoặc dựng lại để bắt kịp): engine từ seed + luật / ảnh chụp, chưa nước nào. */
  function napVan(d: KhoiDauVan, back?: string): void {
    stop();
    const g = dungVan(d);
    t0Xem = d.t0;
    game.value = g;
    paused.value = g.dangTamDung;
    summary.value = g.summary();
    wrongPair.value = []; lastPower.value = null; swapPair.value = null; lastGain.value = null; turnBanner.value = null;
    lifeLost.value = null; nhacMoLai.value = null; lifeGain.value = null; xaoBai.value = null; timeBonusFor.value = null; vuaMo.value = null;
    countdownUntil = d.cd && g.status === 'idle' ? d.t0 + d.cd : 0;
    lastCdSec = -1;
    countdownLeft.value = null;
    if (back) backStyle.value = back;
    now.value = clockNow();
    bump();
    if (xem) raf = requestAnimationFrame(loopXem);
  }
  /** Một nước của người chơi. `im` = tua nhanh (nước đã cũ): không tiếng, không hiệu ứng. */
  function apNuocXem(n: NuocVan, im = false): void {
    const g = game.value;
    if (!g) return;
    handle(apNuoc(g, n, t0Xem), im);
    if (g.status !== 'idle') countdownUntil = 0;
    paused.value = g.dangTamDung;
    bump();
  }

  onScopeDispose(stop);

  /* ---------- dữ liệu cho template (đọc qua rev để bám re-render) ---------- */

  /** `touch()` khai báo phụ thuộc để computed chạy lại khi engine thay đổi. */
  const touch = (): void => { void rev.value; };
  const touchClock = (): void => { void rev.value; void now.value; };

  // Trả về BẢN SAO, không phải mảng gốc của engine: từ Vue 3.4, computed nào trả
  // về cùng reference sẽ không lan truyền thay đổi xuống computed/render phía sau —
  // engine mutate tại chỗ nên nếu trả nguyên mảng thì HUD sẽ đứng yên.
  const cards = computed<Card[]>(() => { touch(); return [...(game.value?.cards ?? [])]; });
  const players = computed<Player[]>(() => {
    touch();
    return (game.value?.players ?? []).map((p) => ({ ...p }));
  });
  const current = computed<Player | null>(() => {
    touch();
    const p = game.value?.current;
    return p ? { ...p } : null;
  });
  const matchedCount = computed(() => { touch(); return game.value?.matched.size ?? 0; });
  const totalPairs = computed(() => { touch(); return game.value?.totalPairs ?? 0; });
  const combo = computed(() => { touch(); return game.value?.combo() ?? 1; });
  const revealingAll = computed(() => { touchClock(); return game.value?.revealingAll ?? false; });
  /** Giây còn lại của lúc hé mở cả bàn. Không có đồng hồ thì bài úp xuống đột
   *  ngột, người chơi không biết còn bao lâu để nhìn. */
  const peekLeft = computed(() => {
    touchClock();
    const g = game.value;
    if (!g?.revealUntil) return null;
    return Math.max(0, (g.revealUntil - now.value) / 1000);
  });
  const status = computed(() => { touch(); return game.value?.status ?? 'idle'; });
  /** Bàn đang khoá vì chờ úp lại 2 thẻ sai — phải đi qua `rev` vì `game.locked`
   *  là getter của class, Vue không theo dõi được trực tiếp. */
  const locked = computed(() => { touchClock(); return game.value?.locked ?? false; });

  const elapsed = computed(() => { touchClock(); return game.value?.elapsed(now.value) ?? 0; });
  const timeLeft = computed(() => { touchClock(); return game.value?.timeLeft(now.value) ?? null; });
  const movesLeft = computed(() => { touch(); return game.value?.movesLeft() ?? null; });
  const turnTimeLeft = computed(() => { touchClock(); return game.value?.turnTimeLeft(now.value) ?? null; });
  const moves = computed(() => { touch(); return game.value?.moves ?? 0; });

  /** Thẻ nào đang ngửa mặt — tính lại theo cả rev và now (vì hé mở có hạn giờ). */
  const faceUp = computed<Set<number>>(() => {
    touchClock();
    const g = game.value;
    const set = new Set<number>();
    if (!g) return set;
    for (const c of g.cards) if (g.isFaceUp(c.index)) set.add(c.index);
    return set;
  });

  const matchedSet = computed<Set<number>>(() => {
    touch();
    const g = game.value;
    const set = new Set<number>();
    if (!g) return set;
    for (const c of g.cards) if (g.isMatched(c.index)) set.add(c.index);
    return set;
  });

  /**
   * NGƯỜI ĐANG NGỒI TRƯỚC MÁY có thắng không — thứ quyết định pháo hoa hay tro rơi.
   *
   * Ba trường hợp khác nhau, đừng gộp:
   *  - một mình: bàn sạch là thắng;
   *  - đấu máy: chỉ thắng khi NGƯỜI dẫn đầu (hoặc hoà) — bàn sạch mà bot dẫn
   *    thì là THUA, dù `status` vẫn là 'won';
   *  - nhiều người cùng máy: luôn có người thắng và người đó đang ở đây, nên
   *    mừng bình thường.
   */
  function nguoiChoiThang(s: Summary | null): boolean {
    if (!s || s.status !== 'won') return false;
    // Nhận ra ván đấu máy qua BẢNG XẾP HẠNG, không qua cờ `botLevel`: cờ đó tắt
    // được giữa ván (tắt bot để xem lại bàn, và test cũng làm thế), lúc ấy ván
    // vẫn có một người chơi tên 'bot' đang dẫn đầu.
    const champ = s.ranking[0];
    if (!champ || !s.ranking.some((p) => laBot(p.id))) return true;
    return !laBot(champ.id) || isDraw(s.ranking);
  }

  /** Cho UI chọn hiệu ứng: xem `lib/ketcuc-fx.ts`. */
  const thang = computed(() => nguoiChoiThang(summary.value));
  /** Kết cục dưới góc nhìn của người đang ngồi trước máy — hoà KHÔNG phải thua. */
  const loaiKetCuc = computed<LoaiKetCuc>(() => {
    const s = summary.value;
    if (s && isDraw(s.ranking)) return 'hoa';
    return thang.value ? 'thang' : 'thua';
  });
  /** Kết cục của "mình" — CHỈ khi đấu máy (nhận qua BẢNG XẾP HẠNG, không qua cờ
   *  `botLevel`: cờ tắt được giữa ván). Nhiều người chung máy không có "mình". */
  const minhKetCuc = computed<LoaiKetCuc | undefined>(() =>
    // Có máy VÀ chỉ một người thật thì mới có "mình"; 2 người + máy thì không biết ai cầm máy.
    summary.value?.ranking.some((p) => laBot(p.id))
      && summary.value.ranking.filter((p) => !laBot(p.id)).length === 1 ? loaiKetCuc.value : undefined);

  return {
    game, start, flip, stop, chat, adopt, vanGhi, napVan, apNuocXem, paused, pause, resume, setBot, setBots, bots, botLevel, botThinking, botTurnNow, thang, loaiKetCuc, minhKetCuc,
    cards, players, current, faceUp, matchedSet, wrongPair, vuaMo, lastPower, swapPair, lastGain, lifeGain, lifeLost, nhacMoLai, xaoBai, turnBanner, timeBonusFor,
    matchedCount, totalPairs, combo, revealingAll, peekLeft, status, locked,
    elapsed, timeLeft, movesLeft, moves, summary, turnTimeLeft, countdownLeft, backStyle
  };
}
