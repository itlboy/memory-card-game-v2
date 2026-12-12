import { buildDeck } from './deck.js';
import { Rng } from './rng.js';
import {
  FLIP_BACK_MS, MATCH_TIME_BONUS_MS, TURN_BONUS_MS,
  comboMultiplier, nhomTuoi, pairScore, rankPlayers, rongNhomTuoi, starsByMisses, starsFor, timeBonus
} from './scoring.js';
import type {
  Card, GameConfig, GameEvent, GameStatus, Player, PlayerInit, Power, Summary
} from './types.js';

/**
 * Trần tổng thời gian đồng hồ được phép ĐỨNG trong một lượt.
 *
 * 5 PHÚT, khớp `ROOM_LIMITS.reconnectMs` — người mất mạng được ĐÓNG BĂNG ván
 * cho tới đúng lúc họ mất chỗ trong phòng. Trần 30 giây cũ vô nghĩa với người
 * chơi: nghẽn quá nửa phút là vẫn mất lượt trong khi chỗ vẫn còn giữ 5 phút,
 * nên "được giữ chỗ" mà quay lại thì ván đã đi tiếp không có mình.
 *
 * VẪN PHẢI CÓ TRẦN: việc dừng dựa vào nhịp `alive` do CLIENT gửi, nên một
 * client câm (bản cũ trong cache service worker, công cụ tự viết) sẽ treo ván.
 * Neo vào cùng con số với hạn giữ chỗ là hết trần thì người đó cũng vừa bị xử
 * thua và lượt sang người khác — hai cơ chế không còn cãi nhau.
 */
export const TURN_PAUSE_CAP_MS = 300_000;

/** Chơi đơn không có 'freeze' (không có đối thủ để đóng băng). */
/** Chơi đơn có đủ mọi thứ TRỪ Đóng băng — không có đối thủ nào để đóng băng. */
const SOLO_POWERS: readonly Power[] = ['bomb', 'swap', 'x2'];

/** Avatar mặc định cho ván nhiều người cùng máy. Gán theo SEED (không phải theo
 *  thứ tự) nên mỗi ván mới là một bộ khác — nhưng F5 giữa ván hay khôi phục từ
 *  snapshot vẫn ra đúng bộ cũ, vì cùng seed. */
const AVATARS: readonly string[] = ['🦊', '🐼', '🐯', '🐸', '🐵', '🐧', '🦁', '🐨', '🐮', '🐷'];

function makePlayer(init: PlayerInit, lives: number | null): Player {
  return {
    ...init,
    score: 0, pairs: 0, streak: 0, bestStreak: 0, misses: 0, quen: 0,
    lives: lives ?? Infinity, frozenTurns: 0, doubleNext: false
  };
}

/**
 * Engine luật chơi — thuần logic, không phụ thuộc DOM/framework.
 *
 * Mọi hàm nhận thời điểm `now` (ms) từ bên ngoài và mọi ngẫu nhiên đi qua `seed`,
 * nên cùng input luôn cho cùng output: client và server (Durable Object) chạy
 * cùng engine này và không bao giờ lệch trạng thái.
 */
export class MemoryGame {
  readonly config: Required<Pick<GameConfig, 'mode' | 'cols' | 'rows' | 'seed'>> & GameConfig;
  readonly cards: Card[];
  readonly players: Player[];

  status: GameStatus = 'idle';
  /** Chỉ số các thẻ đang mở trong lượt hiện tại (tối đa 2). */
  selection: number[] = [];
  /** pairId đã ghép xong. */
  matched = new Set<number>();
  turnIndex = 0;
  moves = 0;
  startedAt: number | null = null;
  endedAt: number | null = null;
  /** Thời điểm hết hé mở toàn bàn (Peek / thẻ mắt thần). */
  revealUntil = 0;
  /** Chờ úp lại 2 thẻ khác nhau đến thời điểm này. */
  private pendingUntil = 0;
  /** Hạn chót của lượt hiện tại (ms). 0 = không dùng đồng hồ lượt. */
  turnDeadline = 0;
  /**
   * Lúc đồng hồ lượt bị TẠM DỪNG vì người đang đi mất kết nối; 0 = đang chạy.
   *
   * Mất mạng không phải lỗi của người chơi, nên không được tính vào thời gian
   * suy nghĩ của họ: trước đây `turnDeadline` là mốc tuyệt đối nên rớt sóng vài
   * giây là mất trắng lượt, quay lại thấy đã sang lượt người khác.
   *
   * Engine KHÔNG tự biết ai đang kết nối — đó là chuyện của tầng phòng. Nó chỉ
   * cung cấp `tamDungLuot`/`chayTiepLuot` và giữ đúng luật tất định: không đọc
   * đồng hồ hệ thống, mọi thời điểm đi qua tham số `now`.
   */
  turnPausedAt = 0;
  /**
   * Đã dừng tổng cộng bao nhiêu ms trong LƯỢT NÀY (không tính lần đang dừng).
   *
   * Có để chặn trần: dừng đồng hồ dựa vào việc người chơi còn gửi nhịp sống
   * hay không, mà đó là thứ ta không kiểm soát nổi — client cũ nằm trong cache
   * của service worker, một bản dựng lỗi, hay đơn giản là ai đó nối bằng công
   * cụ riêng. Dừng KHÔNG CÓ TRẦN thì những ca đó làm ván TREO HẲN, tệ hơn hẳn
   * cái nó định chữa (mất một lượt). Quá trần thì đồng hồ chạy tiếp, hết giờ
   * chuyển lượt như thường — người mất mạng thật vẫn còn hạn giữ chỗ 5 phút.
   */
  turnPausedMs = 0;
  /**
   * TẠM DỪNG CẢ VÁN do người chơi bấm (nút ⏸, chỉ ván offline): lúc bắt đầu
   * dừng, 0 = đang chạy. KHÁC hẳn `turnPausedAt` (đồng hồ LƯỢT đứng vì rớt
   * mạng, có trần 5 phút): ở đây MỌI đồng hồ đứng — thời gian ván, hé thẻ, úp
   * lại, đồng hồ lượt — không trần, và không nhận nước đi nào. Chạy tiếp thì
   * dời mọi mốc tuyệt đối đúng bằng khoảng đã dừng, nên `elapsed()` (và điểm
   * thưởng thời gian tính từ nó) không bị tính phần ngồi chờ.
   */
  vanDungLuc = 0;
  /** Thời gian được cộng thêm nhờ ghép đúng (Đua thời gian). Tách khỏi
   *  `startedAt` để `elapsed()` vẫn là thời gian thực đã chơi. */
  private extraTimeMs = 0;
  /** Số lần đã xáo thẻ trong ván này (tuỳ chọn "Xáo thẻ"). */
  private shuffled = 0;
  /** Nước đi lúc xáo lần cuối — mốc tính khoảng cách tới lần sau. */
  private lastShuffleAt = 0;
  private rng: Rng;
  private summaryCache: Summary | null = null;
  /** Các ô người chơi ĐÃ TỪNG thấy mặt trước. Dùng để phán xử lỗi trong Sinh tồn:
   *  lật hai thẻ mới toanh là phỏng đoán hợp lý, không phải sai sót. */
  private seen = new Set<number>();
  /** Nước đi (`moves`) lúc mỗi ô lộ mặt LẦN CUỐI — tính "độ lâu" của một lần nhớ/quên
   *  cho điểm trí nhớ (`scoring.chiSoTriNho`). Luôn đi cùng `seen`: ghi qua `daThay()`. */
  private seenAt: Record<number, number> = {};
  /** Số lần lá ở ô này (theo LÁ, đi theo khi xáo) đã được mở lại làm lá đầu mà sai — `config.phatMoLai`. */
  private moLai: Record<number, number> = {};

  constructor(config: GameConfig) {
    this.config = { flipBackMs: FLIP_BACK_MS, ...config };
    this.rng = new Rng(config.seed);
    this.cards = buildDeck({
      cols: config.cols,
      rows: config.rows,
      pairs: config.pairs,
      symbols: config.symbols,
      rng: this.rng,
      specialRate: config.specialRate ?? 0,
      // 'freeze' chỉ có nghĩa khi có đối thủ. `powers` (luật của ngày) chọn riêng loại thẻ.
      allowedPowers: config.powers?.length ? config.powers : (config.players?.length ?? 1) > 1 ? undefined : SOLO_POWERS
    });
    const inits = config.players?.length
      ? config.players
      : [{ id: 'p1', name: 'Bạn' }];
    let players = inits.map((p) => makePlayer(p, config.lives ?? null));
    // Avatar: chỉ gán cho người chưa có (online do server tự đặt). Rút từ danh
    // sách đã xáo theo seed để mỗi ván một bộ khác nhau.
    if (players.some((p) => !p.avatar)) {
      const picked = this.rng.sample(AVATARS, players.length);
      players = players.map((p, i) => (p.avatar ? p : { ...p, avatar: picked[i] }));
    }
    // Thứ tự đi ngẫu nhiên theo seed — chủ phòng không mặc nhiên đi trước.
    // Tất định theo seed nên server/client và snapshot/restore vẫn khớp nhau.
    if (players.length > 1 && config.shufflePlayers !== false) {
      players = this.rng.shuffle(players);
    }
    this.players = players;
  }

  /* ---------- truy vấn ---------- */

  /** Đếm thẻ THẬT: bàn có thể chừa ô trống nên cards.length/2 không còn đúng. */
  get totalPairs(): number { return this.cards.filter((c) => !c.blank).length / 2; }
  get current(): Player { return this.players[this.turnIndex]!; }
  get isMultiplayer(): boolean { return this.players.length > 1; }
  get finished(): boolean { return this.status === 'won' || this.status === 'lost'; }
  get locked(): boolean { return this.pendingUntil > 0; }
  get revealingAll(): boolean { return this.status === 'peeking' || this.revealUntil > 0; }

  /**
   * Giây đã chơi. Lúc đồng hồ đang ĐỨNG (người đi mất kết nối) thì con số này
   * đứng theo: đóng băng là đóng băng MỌI đồng hồ, không riêng đồng hồ lượt —
   * nếu không, người rớt mạng giữ được lượt nhưng ván vẫn thua vì hết giờ.
   * Phần đã dừng của những lần trước được `chayTiepLuot` cộng vào
   * `extraTimeMs`, nên tổng thời gian liền mạch qua lúc chạy tiếp.
   */
  elapsed(now: number): number {
    if (this.startedAt === null) return 0;
    if (this.vanDungLuc) now = this.vanDungLuc;
    return ((this.endedAt ?? this.mocLuot(now)) - this.startedAt) / 1000;
  }

  timeLeft(now: number): number | null {
    const limit = this.config.timeLimit ?? null;
    return limit === null ? null : Math.max(0, limit + this.extraTimeMs / 1000 - this.elapsed(now));
  }

  /** Giây còn lại của lượt hiện tại; null nếu không dùng đồng hồ lượt. */
  turnTimeLeft(now: number): number | null {
    if (!this.turnDeadline || this.finished) return null;
    if (this.vanDungLuc) now = this.vanDungLuc;
    // Đang tạm dừng: đóng băng ở con số lúc dừng, đừng để nó tiếp tục tụt.
    return Math.max(0, (this.turnDeadline - this.mocLuot(now)) / 1000);
  }

  /**
   * Tạm dừng đồng hồ lượt — người đang đi vừa mất kết nối.
   *
   * Gọi nhiều lần liên tiếp là vô hại (giữ mốc dừng đầu tiên), vì tầng phòng
   * phát hiện mất mạng bằng hai đường: socket đóng, và watchdog nhịp tim.
   */
  /** Đồng hồ lượt có đang đứng không — để tầng phòng biết khi nào cần báo. */
  turnDangDung(): boolean {
    return this.turnPausedAt !== 0;
  }

  /** Ván đang tạm dừng (người chơi bấm ⏸). */
  get dangTamDung(): boolean { return this.vanDungLuc !== 0; }
  /** Mốc bắt đầu tạm dừng (0 = không dừng) — server Node dùng để biết đã tắt bao lâu khi deploy. */
  get vanDungTu(): number { return this.vanDungLuc; }

  /** Tạm dừng cả ván. Gọi lại khi đang dừng là vô hại (giữ mốc đầu). */
  tamDungVan(now: number): void {
    if (this.vanDungLuc || this.finished || this.status === 'idle') return;
    this.vanDungLuc = now;
  }

  /** Chạy tiếp: dời MỌI mốc tuyệt đối đúng bằng khoảng đã dừng. */
  chayTiepVan(now: number): void {
    if (!this.vanDungLuc) return;
    const d = Math.max(0, now - this.vanDungLuc);
    this.vanDungLuc = 0;
    if (this.startedAt !== null) this.startedAt += d;
    if (this.revealUntil > 0) this.revealUntil += d;
    if (this.pendingUntil > 0) this.pendingUntil += d;
    if (this.turnDeadline > 0) this.turnDeadline += d;
    if (this.turnPausedAt > 0) this.turnPausedAt += d;
  }

  tamDungLuot(now: number): void {
    if (!this.turnDeadline || this.turnPausedAt || this.finished) return;
    if (this.turnPausedMs >= TURN_PAUSE_CAP_MS) return;   // hết quota dừng của lượt này
    this.turnPausedAt = now;
  }

  /**
   * Mốc thời gian mà đồng hồ lượt "đang thấy".
   *
   * Đang dừng thì đồng hồ đứng ở lúc bắt đầu dừng — nhưng CHỈ TỚI HẾT TRẦN.
   * Quá trần rồi thì thời gian chạy tiếp như không có gì, kể cả khi chưa ai gỡ
   * tạm dừng. Nhờ vậy quên gỡ (hoặc không bao giờ gỡ được) không làm ván treo.
   */
  private mocLuot(now: number): number {
    return now - this.buDuoc(now);
  }

  /**
   * Lần dừng ĐANG diễn ra được bù bao nhiêu ms — tối đa là quota còn lại.
   *
   * Trong trần thì bằng đúng thời gian đã dừng (đồng hồ đứng yên); vượt trần
   * thì dừng ở quota còn lại, và từ đó thời gian chạy tiếp như thường.
   */
  private buDuoc(now: number): number {
    if (!this.turnPausedAt) return 0;
    const conDuoc = Math.max(0, TURN_PAUSE_CAP_MS - this.turnPausedMs);
    return Math.min(Math.max(0, now - this.turnPausedAt), conDuoc);
  }

  /**
   * Chạy tiếp — dời hạn đúng bằng khoảng đã dừng, nên người chơi nhận lại đúng
   * số giây còn lại lúc rớt, không hơn không kém.
   */
  chayTiepLuot(now: number): void {
    if (!this.turnPausedAt) return;
    // Chỉ cộng bù phần NẰM TRONG TRẦN — phần vượt trần đồng hồ đã chạy rồi.
    const bu = this.buDuoc(now);
    this.turnDeadline += bu;
    this.turnPausedMs += bu;
    // Trả lại cho ĐỒNG HỒ VÁN đúng khoảng vừa đứng — `elapsed()` đọc mốc thật
    // trở lại ngay khi hết dừng, không có chỗ này là tổng thời gian nhảy vọt.
    this.extraTimeMs += bu;
    this.turnPausedAt = 0;
  }

  private get turnLimitMs(): number {
    return this.isMultiplayer && this.config.turnLimit ? this.config.turnLimit * 1000 : 0;
  }

  private armTurnClock(now: number): void {
    // Lượt mới thì bỏ luôn trạng thái tạm dừng của lượt cũ — không thì người
    // sau nhận một đồng hồ đang đứng im.
    this.turnPausedAt = 0;
    this.turnPausedMs = 0;
    if (this.turnLimitMs) this.turnDeadline = now + this.turnLimitMs;
  }

  movesLeft(): number | null {
    const limit = this.config.moveLimit ?? null;
    return limit === null ? null : Math.max(0, limit - this.moves);
  }

  isMatched(index: number): boolean { return this.matched.has(this.cards[index]!.pairId); }
  isFaceUp(index: number): boolean {
    if (this.cards[index]!.blank) return false;
    return this.revealingAll || this.selection.includes(index) || this.isMatched(index);
  }

  /** Bắt đầu ván (khởi động timer, mở màn hé thẻ nếu là Peek). */
  start(now: number): GameEvent[] {
    if (this.status !== 'idle') return [];
    this.startedAt = now;
    // ĐỒNG ĐỘI: đội đi đầu bắt đầu lượt số 0 (thành viên [0] lật lá đầu)
    if (this.vanDoi && this.current.luotDoi === undefined) this.current.luotDoi = 0;
    const peek = this.config.peekMs ?? 0;
    if (peek > 0) {
      this.status = 'peeking';
      this.revealUntil = now + peek;
    } else {
      this.status = 'playing';
      this.armTurnClock(now);
    }
    return [];
  }

  /**
   * Nhịp đồng hồ: kết thúc hé mở, úp lại thẻ đang chờ, kiểm tra hết thời gian.
   * UI gọi mỗi frame/200ms; server gọi khi có alarm.
   */
  tick(now: number): GameEvent[] {
    const out: GameEvent[] = [];
    if (this.finished || this.vanDungLuc) return out;

    if (this.revealUntil > 0 && now >= this.revealUntil) {
      this.revealUntil = 0;
      // Peek chỉ tính thời gian từ lúc thẻ úp lại xuống
      if (this.status === 'peeking') { this.status = 'playing'; this.startedAt = now; this.armTurnClock(now); }
      out.push({ type: 'peek-end' });
    }

    if (this.pendingUntil > 0 && now >= this.pendingUntil) {
      out.push(...this.resolvePending(now));
    }

    // Hết giờ lượt (multiplayer): huỷ thẻ đang mở dở, mất combo, chuyển lượt.
    // Không xử khi đang khoá — lượt đằng nào cũng sắp chuyển ở resolvePending.
    // `turnPausedAt`: người đang đi mất kết nối thì đồng hồ đứng, không xử hết
    // giờ — nếu không, họ mất lượt vì cái không phải lỗi của mình.
    if (this.status === 'playing' && !this.locked
        && this.turnDeadline && this.mocLuot(now) >= this.turnDeadline) {
      const player = this.current;
      player.streak = 0;
      this.selection = [];
      out.push({ type: 'turn-timeout', playerId: player.id });
      out.push(...this.nextTurn(now));
    }

    const left = this.timeLeft(now);
    if (left !== null && left <= 0 && this.status === 'playing') {
      out.push(...this.end('lost', 'timeout', now));
    }
    return out;
  }

  /**
   * Lật thẻ tại `index`. Trả về danh sách sự kiện cho UI; rỗng nếu hành động không hợp lệ.
   * Đây là hàm duy nhất client được phép gọi ở chế độ online — server phán quyết kết quả.
   */
  flip(index: number, now: number): GameEvent[] {
    if (this.vanDungLuc) return [];
    if (this.status === 'idle') this.start(now);
    if (this.status !== 'playing' || this.locked) return [];
    // NaN/số thực/chuỗi vượt qua được cả hai phép so sánh biên — phải chặn tường minh
    if (!Number.isInteger(index) || index < 0 || index >= this.cards.length) return [];
    if (this.cards[index]!.blank) return [];
    if (this.isMatched(index) || this.selection.includes(index)) return [];
    if (this.selection.length >= 2) return [];

    const out: GameEvent[] = [{ type: 'flip', index }];
    this.selection.push(index);
    // ĐỒNG ĐỘI: giới hạn giờ tính THEO TỪNG LÁ — lá 1 xong thì người lật lá 2 có trọn `turnLimit`
    if (this.config.teamFlip && this.selection.length === 1) this.armTurnClock(now);

    const card = this.cards[index]!;
    if (card.power && !card.powerUsed) out.push(...this.trigger(card, now));

    if (this.selection.length < 2) return out;

    const [a, b] = this.selection as [number, number];
    this.moves++;
    const player = this.current;

    if (this.cards[a]!.pairId === this.cards[b]!.pairId) {
      player.streak++;
      player.bestStreak = Math.max(player.bestStreak, player.streak);
      const gained = pairScore(player.streak, player.doubleNext);
      player.doubleNext = false;
      player.score += gained;
      player.pairs++;
      this.matched.add(this.cards[a]!.pairId);
      // Ghép đúng mà lá đôi ĐÃ từng lộ = nhớ. Lá đôi chưa từng lộ thì là may, không chấm.
      const tuoiNho = this.tuoiDoi(a);
      // `soUp + 1`: cặp vừa ghép đã vào `matched`, mà lúc CHỌN lá thứ hai thì lá đó còn úp
      if (tuoiNho !== null) this.ghiTriNho(player, tuoiNho, true, this.soLaUp() + 1);
      this.daThay(a);
      this.daThay(b);
      this.selection = [];
      out.push({ type: 'match', indices: [a, b], gained, playerId: player.id });
      // ĐỘI THEO LƯỢT: ghi cặp này cho đúng THÀNH VIÊN vừa lật (thống kê cuối ván)
      const tv = this.config.teamTurn ? this.nguoiLat() : null;
      if (tv) player.capTV = { ...(player.capTV ?? {}), [tv]: (player.capTV?.[tv] ?? 0) + 1 };

      // Sinh tồn: đang nguy (dưới 2 mạng) mà ghép đúng hai lần liên tiếp thì
      // được hồi 1 mạng. Chỉ hồi khi đang nguy — nếu không thì người chơi giỏi
      // cứ thế tích mạng và chế độ mất hết sức ép.
      if (this.config.lives != null && player.lives < 2 && player.streak >= 2 && player.streak % 2 === 0) {
        player.lives++;
        out.push({ type: 'life-gain', playerId: player.id, livesLeft: player.lives });
      }
      if (this.config.teamFlip) {
        // ĐỒNG ĐỘI: ghép đúng → đội đi tiếp, lá đầu của cặp sau có trọn giờ của MỘT lá
        this.armTurnClock(now);
      } else if (this.turnDeadline) {
        // +5 giây nhưng không vượt trần 15 giây tính từ bây giờ
        this.turnDeadline = Math.min(this.turnDeadline + TURN_BONUS_MS, now + this.turnLimitMs);
        out.push({ type: 'time-bonus', playerId: player.id, ms: TURN_BONUS_MS });
      }
      // Đua thời gian: ghép đúng được thêm giây vào đồng hồ chung. Giữ RIÊNG
      // trong extraTimeMs, không cộng vào startedAt — làm thế thì `elapsed()`
      // ngắn đi và thời gian hoàn thành ghi vào kỷ lục sẽ sai.
      if (this.config.timeLimit != null) {
        this.extraTimeMs += MATCH_TIME_BONUS_MS;
        out.push({ type: 'time-bonus', playerId: player.id, ms: MATCH_TIME_BONUS_MS });
      }

      if (this.matched.size === this.totalPairs) {
        out.push(...this.end('won', 'cleared', now));
      } else if (this.movesLeft() === 0) {
        out.push(...this.end('lost', 'no-moves', now));
      }
      // Xáo thẻ cũng phải xét ở đây, không chỉ sau khi lật sai: ghép đúng vẫn là
      // một nước đi. Trước đây chỉ xét trong resolvePending() — vốn chỉ chạy khi
      // lật sai — nên mọi mốc rơi vào một nước ghép đúng là mất luôn.
      out.push(...this.maybeShuffle());
      return out;
    }

    // Lật sai
    player.streak = 0;
    player.misses++;
    // Không còn phạt điểm khi lật sai. Trước đây chỉ chế độ Cổ điển trừ 10
    // điểm, và đó là chỗ DUY NHẤT CÒN LẠI trong engine đọc `config.mode` — bỏ
    // nó đi thì `mode` chỉ còn là khoá lưu kỷ lục, không còn là luật chơi.
    const penalty = 0;

    // Chỉ mất mạng khi ĐÁNG mất, và điều đó chỉ xét trên thẻ LẬT ĐẦU (`a`):
    // lật a xong người chơi mới biết mình cần tìm gì, nếu đôi của a ĐÃ lộ ra
    // trước đó thì họ biết nó nằm đâu mà vẫn bấm chỗ khác — đó mới là lỗi.
    //
    // KHÔNG xét thẻ thứ hai (`b`). Lúc chọn b, thứ duy nhất người chơi biết là
    // a; nếu đôi của a chưa từng lộ thì mọi ô đều như nhau, họ đang dò. Bốc
    // trúng một lá đã từng lộ ra (thuộc đôi khác) là chuyện may rủi, không phải
    // sai lầm — điều kiện cũ `hasKnownTwin(a) || hasKnownTwin(b)` trừ mạng cả
    // ở đây, đúng ca người chơi phản ánh: mở thẻ cờ mới toanh rồi bốc trúng
    // thẻ bánh đã lộ, và bị trừ mạng dù không có cách nào chọn khác.
    const tuoiQuen = this.tuoiDoi(a);
    const avoidable = tuoiQuen !== null;
    if (avoidable) {
      player.quen = (player.quen ?? 0) + 1;
      // `soUp - 1`: hai lá đang mở chưa ghép vẫn bị đếm, bỏ lá ĐẦU (lá thứ hai lúc chọn còn úp)
      this.ghiTriNho(player, tuoiQuen, false, this.soLaUp() - 1);
    }
    // PHẠT MỞ LẠI (config.phatMoLai): lá đầu đã từng lộ mà đôi CHƯA lộ — mở lại để dò. Mỗi 2 lần của cùng một lá = 1 tim.
    let matTimMoLai = false;
    if (this.config.phatMoLai && this.config.lives != null && !avoidable && this.seen.has(a)) {
      const lan = (this.moLai[a] ?? 0) + 1;
      this.moLai[a] = lan;
      if (lan % 2 === 0) matTimMoLai = true;
      else out.push({ type: 'mo-lai', playerId: player.id, index: a, lan });
    }
    if (this.config.lives != null && (avoidable || matTimMoLai)) {
      player.lives--;
      out.push({ type: 'life-lost', playerId: player.id, livesLeft: player.lives, lyDo: avoidable ? 'quen' : 'moLai' });
    }
    this.daThay(a);
    this.daThay(b);

    this.pendingUntil = now + (this.config.flipBackMs ?? FLIP_BACK_MS);
    out.push({ type: 'miss', indices: [a, b], penalty, hideAfterMs: this.config.flipBackMs ?? FLIP_BACK_MS });

    if (this.config.lives != null && (avoidable || matTimMoLai) && player.lives <= 0) {
      out.push(...this.end('lost', 'no-lives', now));
    } else if (this.movesLeft() === 0) {
      out.push(...this.end('lost', 'no-moves', now));
    }
    return out;
  }

  /**
   * Lá đôi của thẻ ở `index` lộ ra LẦN CUỐI cách đây bao nhiêu nước (≥ 1)? `null` = chưa
   * từng lộ trước lượt này — người chơi đang dò, không có gì để nhớ.
   */
  private tuoiDoi(index: number): number | null {
    const pairId = this.cards[index]!.pairId;
    let gan: number | null = null;
    for (const c of this.cards) {
      if (c.index === index || c.pairId !== pairId || !this.seen.has(c.index)) continue;
      // Snapshot cũ (trước khi có `seenAt`) không có mốc: coi như lộ từ đầu ván
      const tuoi = Math.max(1, this.moves - (this.seenAt[c.index] ?? 0));
      gan = gan === null ? tuoi : Math.min(gan, tuoi);
    }
    return gan;
  }

  private daThay(index: number): void {
    this.seen.add(index);
    this.seenAt[index] = this.moves;
  }

  /** Số lá CHƯA GHÉP (không tính ô trống) — mẫu số của xác suất đoán bừa. */
  private soLaUp(): number {
    let n = 0;
    for (const c of this.cards) if (!c.blank && !this.matched.has(c.pairId)) n++;
    return n;
  }

  /**
   * Cộng một lần nhớ đúng / quên vào nhóm độ lâu của người chơi (điểm trí nhớ). `soLua` = số lá người chơi có thể
   * chọn làm lá thứ hai: đoán bừa trúng với xác suất 1/soLua — cộng vào `mayTheo` để `chiSoTriNho` trừ phần ăn may
   * (bàn ít thẻ đoán bừa cũng hay trúng; mô phỏng 25.11.2026: không trừ thì người không nhớ gì vẫn ~400 điểm ở bàn 16 thẻ).
   */
  private ghiTriNho(player: Player, tuoi: number, nho: boolean, soLua: number): void {
    const o = nho ? (player.nhoTheo ??= rongNhomTuoi()) : (player.quenTheo ??= rongNhomTuoi());
    const i = nhomTuoi(tuoi);
    o[i] = (o[i] ?? 0) + 1;
    const m = (player.mayTheo ??= rongNhomTuoi());
    m[i] = (m[i] ?? 0) + 1 / Math.max(1, soLua);
    if (nho) player.tamNho = Math.max(player.tamNho ?? 0, tuoi);
  }

  /** Úp lại 2 thẻ khác nhau và chuyển lượt. Gọi khi hết `flipBackMs`. */
  resolvePending(now: number): GameEvent[] {
    if (this.pendingUntil === 0) return [];
    this.pendingUntil = 0;
    this.selection = [];
    const out: GameEvent[] = [];

    out.push(...this.maybeShuffle());
    if (!this.finished && this.isMultiplayer) out.push(...this.nextTurn(now));
    return out;
  }

  /**
   * Cách nhau bao nhiêu NƯỚC ĐI thì xáo một lần.
   *
   * Một ván dọn sạch bàn tốn cỡ 2 nước mỗi cặp, nên chia quãng đó cho số lần
   * xáa muốn có. Sàn 2 nước: dày hơn nữa thì bàn đổi chỗ gần như mỗi lượt, trí
   * nhớ thành vô dụng và ván biến thành đỏ đen — đúng thứ trò chơi này không
   * nên trở thành.
   */
  private get shuffleEvery(): number {
    const lan = this.config.shuffleCount ?? 0;
    if (lan <= 0) return 0;
    /*
     * Chia theo SỐ LƯỢT một ván thật sự tốn, không theo số thẻ. Đo bằng bot mức
     * "thường": bàn 12 thẻ hết ~12 lượt, 24 thẻ ~32, 42 thẻ ~71 — tức xấp xỉ
     * 1,7 lượt mỗi cặp, không phải 2 lượt mỗi cặp như công thức cũ giả định.
     * Lấy hụt số lượt thì nhịp dài hơn ván, và lần xáo cuối không bao giờ tới.
     */
    return Math.max(2, Math.floor((this.totalPairs * 1.7) / lan));
  }

  /**
   * Xáo thẻ nếu tới nhịp: hai thẻ CHƯA GHÉP đổi chỗ cho nhau.
   *
   * Khác thẻ đặc biệt Tráo đổi ở chỗ KHÔNG đòi thẻ phải "đã từng lộ ra": đây là
   * luật của cả bàn, người chơi biết trước là bàn sẽ động, nên xáo cả thẻ chưa ai
   * mở vẫn công bằng. Vẫn không đụng thẻ đang mở dở (thấy nội dung nhảy chỗ
   * trước mắt là vô lý) và thẻ đã ghép.
   */
  private maybeShuffle(): GameEvent[] {
    const nhip = this.shuffleEvery;
    if (!nhip || this.finished) return [];
    const lan = this.config.shuffleCount ?? 0;
    if (this.shuffled >= lan) return [];
    if (this.config.xaoDeu) return this.xaoTheoTienDo(lan);
    /*
     * Đo KHOẢNG CÁCH từ lần xáo trước, không dùng `moves % nhip`. Phép chia lấy
     * dư đòi mốc rơi CHÍNH XÁC vào một nước có xét xáo; trượt một nước là mất
     * luôn mốc đó. Đo được hậu quả: bàn 12 thẻ hứa 3 lần mà thật chỉ 1,6, bàn 4–6
     * thẻ hứa 1 lần mà thật 0,1 — người chơi bật tuỳ chọn lên và thấy nó KHÔNG
     * HOẠT ĐỘNG. Kiểu ">= nhịp" thì mốc trượt được bù ở nước kế tiếp.
     */
    if (this.moves === 0 || this.moves - this.lastShuffleAt < nhip) return [];

    const duoc = this.cards
      .filter((c) => !c.blank && !this.isMatched(c.index) && !this.selection.includes(c.index))
      .map((c) => c.index);
    if (duoc.length < 2) return [];

    const [a, b] = this.rng.sample(duoc, 2) as [number, number];
    this.swapCards(a, b);
    this.shuffled++;
    this.lastShuffleAt = this.moves;
    return [{ type: 'shuffle', affected: [a, b] }];
  }

  /**
   * XÁO ĐỀU THEO TIẾN ĐỘ BÀN (11.12.2026, chủ dự án: "thẻ được xáo nên chia đều theo số lượng thẻ được mở để đều ván chứ không phải
   * trước nhiều sau không xáo nữa"; "xáo cả các lá chưa từng lật!!! làm như vậy để làm gì?"). Cách cũ (`shuffleEvery`) chia theo
   * NƯỚC ĐI: đầu ván toàn lật thăm dò nên nước đi tăng vọt → các lần xáo dồn hết vào đầu, nửa sau bàn đứng yên; và đổi chỗ hai lá
   * chưa ai thấy thì chẳng phá trí nhớ của ai.
   *  - Mốc lần thứ k (1..lan): đã ghép đủ ⌊cặp × k / (lan + 1)⌋ cặp → các lần xáo rải đều từ đầu tới gần cuối bàn.
   *    Nhiều lần xáo hơn số cặp thì vài mốc trùng nhau: mỗi nước đi tối đa MỘT lần, mốc dồn được bù ở nước kế.
   *  - `xaoDeu: 2` (12.12.2026): một lá đã lộ đổi với một lá chưa ghép bất kỳ — chỉ cần MỘT trong hai lá từng mở là đủ phá trí nhớ.
   *  - `xaoDeu: true` (luật 11.12): hai lá đã lộ đổi chỗ; chỉ còn một lá đã lộ thì đổi với một lá chưa lộ; chưa lá nào lộ thì CHỜ.
   * Chỉ khi `config.xaoDeu` — cấu hình cũ (ván đã lưu, xem lại, phát lại thách đấu) vẫn chạy cách cũ để phát lại không lệch.
   */
  private xaoTheoTienDo(lan: number): GameEvent[] {
    if (this.moves === 0 || (this.shuffled > 0 && this.moves === this.lastShuffleAt)) return [];
    const moc = Math.max(1, Math.floor((this.totalPairs * (this.shuffled + 1)) / (lan + 1)));
    if (this.matched.size < moc) return [];
    const con = this.cards
      .filter((c) => !c.blank && !this.isMatched(c.index) && !this.selection.includes(c.index))
      .map((c) => c.index);
    const daLo = con.filter((i) => this.seen.has(i));
    const chuaLo = con.filter((i) => !this.seen.has(i));
    let cap: [number, number];
    if (this.config.xaoDeu === 2) {
      if (!daLo.length || con.length < 2) return [];
      const a = this.rng.sample(daLo, 1)[0]!;
      cap = [a, this.rng.sample(con.filter((i) => i !== a), 1)[0]!];
    } else if (daLo.length >= 2) cap = this.rng.sample(daLo, 2) as [number, number];
    else if (daLo.length === 1 && chuaLo.length) cap = [daLo[0]!, this.rng.sample(chuaLo, 1)[0]!];
    else return [];
    this.swapCards(cap[0], cap[1]);
    this.shuffled++;
    this.lastShuffleAt = this.moves;
    return [{ type: 'shuffle', affected: cap }];
  }

  /** Chuyển lượt, bỏ qua người đang bị đóng băng (MP-02, thẻ freeze). */
  private nextTurn(now: number): GameEvent[] {
    const out: GameEvent[] = [];
    for (let guard = 0; guard < this.players.length + 1; guard++) {
      this.turnIndex = (this.turnIndex + 1) % this.players.length;
      const p = this.current;
      if (p.forfeited) continue;
      if (p.frozenTurns > 0) {
        p.frozenTurns--;
        out.push({ type: 'turn', playerId: p.id, skipped: true });
        continue;
      }
      out.push({ type: 'turn', playerId: p.id, skipped: false });
      // ĐỒNG ĐỘI: mỗi lượt MỚI của đội đổi người lật lá đầu (lượt bị ❄️ bỏ qua không tính)
      if (this.vanDoi) p.luotDoi = p.luotDoi === undefined ? 0 : p.luotDoi + 1;
      this.armTurnClock(now);
      return out;
    }
    return out;
  }

  /**
   * Đổi chỗ hai thẻ trên bàn. Phải sửa cả `index` của chúng (index LÀ vị trí,
   * UI và mọi luật đều tra theo nó) và cả tập `seen` — "đã từng lộ ra" thuộc về
   * LÁ BÀI chứ không thuộc về ô, nếu không thì Sinh tồn trừ mạng oan.
   */
  private swapCards(a: number, b: number): void {
    const ca = this.cards[a]!, cb = this.cards[b]!;
    // index là readonly nên dựng bản sao thay vì gán — spread giữ nguyên
    // powerUsed và mọi trường khác
    this.cards[a] = { ...cb, index: a };
    this.cards[b] = { ...ca, index: b };
    const sa = this.seen.has(a), sb = this.seen.has(b);
    if (sa !== sb) {
      // Chỉ một trong hai từng lộ: chuyển dấu đó sang ô mới của lá bài đó
      this.seen.delete(sa ? a : b);
      this.seen.add(sa ? b : a);
    }
    // Mốc "lộ lúc nào" cũng theo LÁ BÀI
    const ta = this.seenAt[a], tb = this.seenAt[b];
    delete this.seenAt[a]; delete this.seenAt[b];
    if (tb !== undefined) this.seenAt[a] = tb;
    if (ta !== undefined) this.seenAt[b] = ta;
    // Đếm mở lại cũng theo LÁ BÀI
    const ma = this.moLai[a], mb = this.moLai[b];
    delete this.moLai[a]; delete this.moLai[b];
    if (mb !== undefined) this.moLai[a] = mb;
    if (ma !== undefined) this.moLai[b] = ma;
  }

  /** Kích hoạt thẻ đặc biệt (mục 3.4). */
  private trigger(card: Card, now: number): GameEvent[] {
    card.powerUsed = true;
    const power = card.power!;
    const player = this.current;
    let affected: number[] = [];

    switch (power) {
      case 'bomb': {
        // Úp lại 2 cặp đã mở, chọn tất định theo seed
        const open = [...this.matched];
        // Chưa cặp nào mở thì không có gì để úp: ĐỂ DÀNH thẻ (huy hiệu còn trên
        // mặt thẻ) thay vì tiêu nó vào khoảng không — chủ dự án 16.10.2026.
        if (!open.length) {
          card.powerUsed = false;
          return [];
        }
        const victims = this.rng.sample(open, Math.min(2, open.length));
        for (const pairId of victims) this.matched.delete(pairId);
        affected = this.cards.filter((c) => victims.includes(c.pairId)).map((c) => c.index);
        player.pairs = Math.max(0, player.pairs - victims.length);
        break;
      }
      case 'swap': {
        /*
         * TRÁO THỨ NGƯỜI CHƠI ĐANG NHỚ — đó là toàn bộ ý nghĩa của thẻ này. Tráo
         * hai thẻ chưa ai thấy thì không phá ký ức nào, chủ dự án 16.10.2026:
         * "thật vô nghĩa" (bản trước cố ý tráo cả thẻ chưa mở để "bấm phải thấy
         * có gì xảy ra"). Nay:
         *   - từ hai thẻ đã lộ trở lên: tráo giữa chúng;
         *   - đúng MỘT thẻ đã lộ: tráo nó với một thẻ còn úp — ký ức về thẻ đó
         *     vẫn bị phá;
         *   - chưa lộ thẻ nào: ĐỂ DÀNH (huy hiệu còn trên mặt thẻ, lần lật sau
         *     mới kích hoạt), như khi cuối ván không còn gì để tráo.
         *
         * Cả hai nhánh đều tránh thẻ đang mở dở (thấy nội dung nhảy chỗ trước
         * mắt là vô lý) và thẻ đã ghép xong.
         */
        const conTrenBan = this.cards
          .filter((c) => !c.blank
            && !this.isMatched(c.index)
            && !this.selection.includes(c.index))
          .map((c) => c.index);
        const daLo = conTrenBan.filter((i) => this.seen.has(i));
        const chuaLo = conTrenBan.filter((i) => !this.seen.has(i));
        let cap: [number, number] | null = null;
        if (daLo.length >= 2) cap = this.rng.sample(daLo, 2) as [number, number];
        else if (daLo.length === 1 && chuaLo.length) cap = [daLo[0]!, this.rng.sample(chuaLo, 1)[0]!];
        if (!cap) {
          // Chưa lộ thẻ nào, hoặc cuối ván không còn nổi hai thẻ: ĐỂ DÀNH thẻ
          // này cho lần sau thay vì tiêu nó vào một cú tráo vô nghĩa.
          card.powerUsed = false;
          return [];
        }
        const [a, b] = cap;
        this.swapCards(a, b);
        affected = [a, b];
        break;
      }
      case 'x2':
        player.doubleNext = true;
        break;
      case 'eye':
        // 5 giây, không phải 2: bàn 40 thẻ thì 2 giây chỉ đủ đưa mắt qua một
        // góc, thẻ đắt nhất bàn mà gần như không dùng được.
        this.revealUntil = now + 5000;
        affected = this.cards.map((c) => c.index);
        break;
      case 'freeze': {
        const next = this.players[(this.turnIndex + 1) % this.players.length]!;
        if (next !== player) next.frozenTurns++;
        break;
      }
    }
    return [{ type: 'power', power, index: card.index, affected }];
  }

  private end(status: 'won' | 'lost', reason: Summary['reason'], now: number): GameEvent[] {
    if (this.finished) return [];
    this.status = status;
    this.endedAt = now;
    this.pendingUntil = 0;
    this.turnDeadline = 0;
    this.turnPausedAt = 0;
    this.turnPausedMs = 0;
    this.selection = [];

    const seconds = Math.round(this.elapsed(now));
    let bonus = 0;
    // Thưởng thời gian chỉ áp dụng cho chơi đơn (multiplayer tính điểm theo cặp)
    if (status === 'won' && this.config.timeLimit != null && !this.isMultiplayer) {
      bonus = timeBonus(this.config.timeLimit - seconds);
      this.players[0]!.score += bonus;
    }

    const ranking = rankPlayers(this.players);
    const leader = ranking[0]!;

    this.summaryCache = {
      status, reason, seconds, timeBonus: bonus,
      score: leader.score,
      moves: this.moves,
      bestStreak: leader.bestStreak,
      stars: status !== 'won' ? 0
        : this.config.starMisses ? starsByMisses(leader.quen ?? 0, this.config.starMisses)
        : starsFor(leader.score, this.config.starThresholds),
      hoanHao: status === 'won' && !!this.config.starMisses && (leader.quen ?? 0) === 0,
      ranking
    };
    return [{ type: 'end', summary: this.summaryCache }];
  }

  /**
   * Xử thua một người chơi (online: rớt mạng quá hạn — ON-07).
   * Còn lại 1 người thì ván kết thúc và người đó thắng.
   */
  forfeit(playerId: string, now: number): GameEvent[] {
    const player = this.players.find((p) => p.id === playerId);
    if (!player || player.forfeited || this.finished) return [];
    player.forfeited = true;

    const active = this.players.filter((p) => !p.forfeited);
    if (this.isMultiplayer && active.length <= 1) {
      return this.end('won', 'forfeit', now);
    }
    // Đang tới lượt người bỏ cuộc thì huỷ lựa chọn dở và chuyển lượt
    if (this.current.id === playerId) {
      this.selection = [];
      this.pendingUntil = 0;
      return this.nextTurn(now);
    }
    return [];
  }

  /* ---------- CHẾ ĐỘ ĐỒNG ĐỘI (docs/che-do-dong-doi.md) — chỉ có nghĩa khi `teamFlip`/`teamTurn` ---------- */

  /** Ván có ĐỘI: kiểu cũ "mỗi người một lá" (`teamFlip`) hoặc đội theo lượt (`teamTurn`). */
  get vanDoi(): boolean { return !!(this.config.teamFlip || this.config.teamTurn); }

  /**
   * Mã THÀNH VIÊN được lật lá kế tiếp; null = không phải ván Đồng đội (hoặc đội không còn ai).
   * Lá 1 → người lật trước của lượt này (`luotDoi` chẵn → [0], lẻ → [1]), lá 2 → người kia.
   * Trong một lượt, ghép đúng đi tiếp thì GIỮ NGUYÊN người lật lá đầu (chủ dự án 14.11.2026).
   * Một người đã rời (`vang`) thì người còn lại lật cả hai lá.
   *
   * Engine không biết ai đang kết nối: tầng phòng tự cho đồng đội lật thay khi người được chỉ
   * định đang rớt mạng tạm thời.
   */
  nguoiLat(): string | null {
    if (!this.vanDoi) return null;
    const doi = this.current;
    const tv = doi.thanhVien ?? [];
    const con = tv.filter((id) => !doi.vang?.includes(id));
    if (!con.length) return null;
    if (con.length === 1) return con[0]!;
    // ĐỘI THEO LƯỢT: một thành viên lật CẢ HAI lá của lượt; lượt sau của đội tới người kế
    if (this.config.teamTurn) return con[(doi.luotDoi ?? 0) % con.length]!;
    const k = (doi.luotDoi ?? 0) % 2;
    return this.selection.length === 0 ? tv[k]! : tv[1 - k]!;
  }

  /** Đội có thành viên này (ván Đồng đội); undefined nếu không có. */
  doiCua(memberId: string): Player | undefined {
    if (!this.vanDoi) return undefined;
    return this.players.find((p) => p.thanhVien?.includes(memberId));
  }

  /**
   * Một THÀNH VIÊN rời hẳn (đầu hàng / quá hạn giữ chỗ): đội chơi tiếp với người còn lại; cả đội
   * rời thì xử thua cả đội như `forfeit`.
   */
  roiDoi(memberId: string, now: number): GameEvent[] {
    const doi = this.doiCua(memberId);
    if (!doi || this.finished || doi.vang?.includes(memberId)) return [];
    doi.vang = [...(doi.vang ?? []), memberId];
    if ((doi.thanhVien ?? []).every((id) => doi.vang!.includes(id))) return this.forfeit(doi.id, now);
    return [];
  }

  /**
   * Ảnh chụp toàn bộ trạng thái để lưu trữ (Durable Object hibernation).
   * `restore()` dựng lại đúng ván này, kể cả trạng thái sinh ngẫu nhiên.
   */
  snapshot(): string {
    return JSON.stringify({
      config: this.config,
      cards: this.cards,
      players: this.players.map((p) => ({ ...p, lives: p.lives === Infinity ? null : p.lives })),
      status: this.status,
      selection: this.selection,
      matched: [...this.matched],
      turnIndex: this.turnIndex,
      moves: this.moves,
      startedAt: this.startedAt,
      endedAt: this.endedAt,
      revealUntil: this.revealUntil,
      pendingUntil: this.pendingUntil,
      turnDeadline: this.turnDeadline,
      turnPausedAt: this.turnPausedAt,
      turnPausedMs: this.turnPausedMs,
      vanDungLuc: this.vanDungLuc,
      extraTimeMs: this.extraTimeMs,
      seenAt: this.seenAt,
      moLai: this.moLai,
      seen: [...this.seen],        // thiếu cái này thì sau F5 hoặc hibernation
      rngState: this.rng.state,    // engine "quên" thẻ nào đã lộ và phán xử sai
      summaryCache: this.summaryCache && {
        ...this.summaryCache,
        // Infinity không đi qua JSON — chuẩn hoá như players
        ranking: this.summaryCache.ranking.map((p) => ({ ...p, lives: p.lives === Infinity ? null : p.lives }))
      }
    });
  }

  static restore(snapshot: string): MemoryGame {
    /* eslint-disable @typescript-eslint/no-explicit-any */
    const s = JSON.parse(snapshot) as any;
    const g = Object.create(MemoryGame.prototype) as MemoryGame;
    Object.assign(g, {
      config: s.config,
      cards: s.cards,
      players: (s.players as (Omit<Player, 'lives'> & { lives: number | null })[]).map((p) => ({
        ...p, lives: p.lives === null ? Infinity : p.lives
      })),
      status: s.status,
      selection: s.selection,
      matched: new Set(s.matched as number[]),
      turnIndex: s.turnIndex,
      moves: s.moves,
      startedAt: s.startedAt,
      endedAt: s.endedAt,
      revealUntil: s.revealUntil,
      pendingUntil: s.pendingUntil,
      turnDeadline: s.turnDeadline ?? 0,
      turnPausedAt: s.turnPausedAt ?? 0,
      turnPausedMs: s.turnPausedMs ?? 0,
      vanDungLuc: s.vanDungLuc ?? 0,
      extraTimeMs: (s.extraTimeMs as number | undefined) ?? 0,
      seen: new Set((s.seen as number[] | undefined) ?? []),
      seenAt: (s.seenAt as Record<number, number> | undefined) ?? {},
      moLai: (s.moLai as Record<number, number> | undefined) ?? {},
      rng: Rng.fromState(s.rngState as number),
      summaryCache: s.summaryCache
        ? {
            ...s.summaryCache,
            ranking: (s.summaryCache.ranking as (Omit<Player, 'lives'> & { lives: number | null })[])
              .map((p) => ({ ...p, lives: p.lives === null ? Infinity : p.lives }))
          }
        : null
    });
    /* eslint-enable @typescript-eslint/no-explicit-any */
    return g;
  }

  summary(): Summary | null { return this.summaryCache; }

  /** Hệ số combo hiện tại của người đang tới lượt (cho HUD). */
  combo(): number { return comboMultiplier(this.current.streak + 1); }

  /**
   * DẤU VẾT RẺ của mọi thứ `tick()` / `tamDungVan()` / `chayTiepVan()` có thể đổi (phat-lai.ts — xem ván bằng sự kiện,
   * 04.12.2026). Nhịp nào làm dấu vết đổi (hoặc nhả sự kiện) thì mới ghi vào nhật ký nước đi; nhịp "không làm gì" (gần như
   * mọi khung hình) bỏ qua. Thêm trạng thái mới mà `tick()` đụng tới thì PHẢI thêm vào đây — test phat-lai.test.ts bắt.
   */
  dauVet(): string {
    return `${this.status}|${this.revealUntil}|${this.pendingUntil}|${this.selection.length}|${this.startedAt}|${this.endedAt}|`
      + `${this.turnIndex}|${this.turnDeadline}|${this.turnPausedAt}|${this.turnPausedMs}|${this.vanDungLuc}|${this.moves}|`
      + `${this.matched.size}|${this.shuffled}|${this.extraTimeMs}|${this.rng.state}`;
  }
}
