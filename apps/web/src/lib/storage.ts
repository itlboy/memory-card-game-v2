import { CAMPAIGN_LEVELS, DEFAULT_OPTIONS, LEVEL_KEYS, coHoiNho, doiDanhHieu, doiThemeIds, rongNhomTuoi, sanitizeOptions } from '@mm/engine';
import type { BoardOptions, Mode, RoomConfig } from '@mm/engine';
import { ref } from 'vue';
import { heSoXu } from './gio-vang-gio';
import { SO_MAN_TIM } from './chien-dich-tim';

/** Tổng sao chiến dịch tối đa: Lật cặp + Tìm Thẻ, mỗi màn 3 sao (thẻ người chơi "★ N/360"). */
export const SAO_CD_TOI_DA = 3 * (CAMPAIGN_LEVELS + SO_MAN_TIM);

/**
 * Nhịp "tổng xu vừa được CỘNG" (23.11.2026, chủ dự án: "phải sang trang chủ mới cập nhật điểm và thứ hạng… làm luôn lúc đó,
 * cho nó đồng bộ luôn"). Ván ONLINE cộng xu ở useOnlineRoom / OnlineGame, còn con số trên thanh trên cùng do App giữ và trước
 * chỉ đọc lại khi về trang chủ. App `watch` nhịp này để đọc lại tổng NGAY lúc hết ván — ai cộng xu ở đâu cũng không phải báo riêng.
 */
export const diemVuaCong = ref(0);

/** Ba mức âm lượng: tắt / nhỏ / to — một nút bấm xoay vòng. */
export type SoundLevel = 'off' | 'low' | 'high';

/**
 * Người chơi cũ mở game lên phải thấy đúng kiểu bàn mình quen, dù bốn chế độ đã
 * tan thành tuỳ chọn. Chỉ chạy MỘT LẦN: sau đó `options` có trong bản lưu và
 * nhánh này không đụng tới nữa.
 */
function optionsFromOldMode(mode: Mode | undefined): Partial<BoardOptions> {
  switch (mode) {
    case 'time':     return { time: 2 };
    case 'survival': return { time: 0, lives: 2, special: 2 };
    case 'peek':     return { time: 2, peek: 2 };
    default:         return {};
  }
}

export interface Prefs {
  /** Nền thật đang dùng — giữ để đọc bản lưu cũ; lựa chọn của người chơi nằm ở `nen`. */
  dark: boolean;
  /** Nền của skin Neon: 'tu' = theo hệ điều hành (mặc định), 'sang', 'toi'. */
  nen?: 'tu' | 'sang' | 'toi';
  /** Hình mặt bài: 'vector' = ảnh Noto 3D, 'may' = emoji của máy. Chưa chọn thì
   *  theo máy (lib/emoji.ts): không-Apple → vector, Apple → emoji của máy. */
  kieuEmoji?: 'vector' | 'may';
  /** Giữ lại để đọc bản lưu cũ; mức thật nằm ở `soundLevel`. */
  sound: boolean;
  soundLevel: SoundLevel;
  mode: Mode;
  /** Khoá cỡ bàn đang chọn (1..LEVEL_KEYS) ở chế độ thường. Màn Chiến dịch
   *  KHÔNG ghi vào đây — hai thang khác nhau. */
  level: number;
  /** Các theme đang chọn — bàn thẻ trộn biểu tượng của tất cả. */
  themes: string[];
  playerCount: number;
  /** Tuỳ chọn bàn chơi (năm công tắc 0..3) — nhớ giữa các ván để người chơi
   *  không phải đặt lại luật mỗi lần vào. */
  options: BoardOptions;
  /** Chế độ debug (đèn nháy cạnh logo + công cụ trong Luật chơi). Lưu lại vì
   *  lỗi cần soi thường chỉ hiện trên MỘT máy cụ thể: bật một lần rồi chơi qua
   *  nhiều ván, khỏi phải nhớ thêm `?debug=1` vào mọi đường vào. */
  debug: boolean;
  /** Bảng đo nhịp (fps, trễ gói tin) ở góc màn — công tắc RIÊNG trong chế độ debug,
   *  mặc định TẮT (chủ dự án 14.10.2026: bật kèm debug thì "trông xấu quá"). */
  doNhip?: boolean;
  /** Rung khi ghép thẻ (lib/rung.ts). Mặc định bật. */
  rung: boolean;
  /** Nhạc nền (lib/nhac.ts). Mặc định bật — tắt âm thanh là tắt luôn nhạc. */
  nhac: boolean;
  /** Bài nhạc nền đang chọn (lib/nhac.ts `BAI_NHAC`). Thiếu = bài mặc định. */
  baiNhac?: string;
  /** Nhạc nền đổi ngẫu nhiên mỗi lần mở app / về trang chủ (App.vue `doiNhacNgauNhien`). */
  nhacNgauNhien?: boolean;
  /** VÁN CHƠI NHANH GẦN NHẤT (16.11.2026, mockup duyệt https://claude.ai/artifact/VXsNaR3xGo9fgPBqQAAoy1):
   *  có thì bấm ô Chơi nhanh ở trang chủ là vào ván ngay với đúng cỡ bàn + số người này.
   *  Lưu RIÊNG vì `level`/`playerCount` bị Chiến dịch và Đấu máy ghi đè. Thiếu = chưa chơi nhanh lần nào. */
  nhanh?: { level: number; playerCount: number };
  /** Ván ĐẤU MÁY gần nhất: máy + cỡ bàn, điền sẵn màn Đấu máy (17.11.2026). */
  dauMay?: { bot: string; level: number };
  /** Bàn của phòng online gần nhất mình làm chủ (17.11.2026): bấm "Tạo phòng" là có phòng
   *  ngay với bàn này, không qua bước chọn nào. Thiếu = chưa tạo phòng lần nào. */
  banOnline?: RoomConfig;
  /** Chỉ số trí nhớ người chơi đã XEM lần cuối (lib/tri-nho.ts `daXemTriNho`) — nút trang chủ nhấp nháy khi điểm khác số này. */
  triNhoXem?: number;
}

export interface BestRecord { score: number; moves: number; seconds: number }
/** Một lần tiêu xu chờ server nhận (`/api/me/tieu`). */
export interface XuCho { ma: string; xu: number; noi: 'bo_cho' | 'thach'; uid: number }

/** `hh`: ngôi sao thứ 4 — đã từng thắng màn này mà không quên lần nào. */
export interface LevelProgress { stars: number; score: number; hh?: boolean }

interface Save {
  prefs?: Partial<Prefs> & { theme?: string };   // `theme` là khoá cũ (1 theme)
  best?: Record<string, BestRecord>;
  /** Tiến độ màn của TỪNG chế độ, khoá `${mode}:${id}`. */
  levels?: Record<string, LevelProgress>;
  /** Khoá cũ: chỉ có tiến độ Chiến dịch. Đọc để chuyển sang `levels`. */
  campaign?: Record<string, LevelProgress>;
  /** Chiến dịch TÌM THẺ (lib/chien-dich-tim.ts, 28.11.2026): tiến độ theo số màn — riêng với `levels` để không lẫn thang Lật cặp. */
  timCD?: Record<string, LevelProgress>;
  totalScore?: number;
  /** Tổng xu đã TIÊU trên máy này (bỏ chờ Thử thách…) — chỉ còn là số thống kê. Từ 1.11.28 việc chống hoàn xu khi đồng
   *  bộ đi qua sổ tiêu của TÀI KHOẢN (server `xu_tieu`, hàng chờ `xuCho`, mốc `xuThay`) — xem taikhoan.ts `keoVeMay`. */
  xuDaTieu?: number;
  /** Lần tiêu CHƯA được server xác nhận (đăng nhập lúc tiêu): mã riêng chống trừ hai lần, gửi lại tới khi được nhận. */
  xuCho?: XuCho[];
  /** Theo tài khoản: `xu_da_tieu` của server mà số xu trên máy này đã phản ánh — server cao hơn = máy khác vừa tiêu. */
  xuThay?: Record<string, number>;
  /** Đã chuyển sổ tiêu cũ (`xuDaTieu` của 1.11.26–27, chỉ trên máy) thành một lần tiêu gửi server. */
  xuCuDaChuyen?: boolean;
  achievements?: string[];
  names?: string[];
  /** Định danh BỀN của trình duyệt này — xem `clientId()`. */
  clientId?: string;
  /** Bộ đếm cho danh hiệu đếm (lib/achievements.ts). */
  boDem?: BoDem;
  /** Bảng xếp hạng cho khách (19.11.2026) — xem `khach()`. */
  khach?: { id: string; an?: boolean; daGop?: boolean };
  /** Nhật ký trí nhớ theo ngày (`YYYY-MM-DD` giờ máy) — xem `NgayTriNho`. */
  triNho?: Record<string, NgayTriNho>;
  /** Hồ sơ người chơi: avatar + màu, `xong` = đã qua màn chào (lib/ho-so.ts). Tên vẫn ở `names[0]`. */
  hoSo?: { mat: string; mau: string; xong?: boolean };
}

/** Số đếm nhớ/quên theo nhóm độ lâu (engine `nhomTuoi`) của các ván CÙNG một cỡ bàn. */
export interface DemTriNho {
  van: number; nho: number[]; quen: number[];
  /** PHẦN ĂN MAY cộng dồn (engine `mayTheo`, số thập phân) — từ 1.9.57. Thiếu = ngày ghi bằng bản cũ, `lib/tri-nho.ts` ước lượng. */
  may?: number[];
}
/**
 * Ước lượng phần ăn may cho số liệu KHÔNG có `mayTheo` (ngày ghi trước 1.9.57, ván online trên server cũ): mỗi cơ hội
 * coi như đoán bừa trúng 1/(số cặp + 1) — giữa ván còn khoảng một nửa số lá. Chỉ để số liệu cũ không được lợi so với
 * số liệu mới; ván mới engine đếm chính xác.
 */
export const mayUocLuong = (nho: readonly number[] | undefined, quen: readonly number[] | undefined, soCap: number): number[] =>
  rongNhomTuoi().map((_, i) => ((nho?.[i] ?? 0) + (quen?.[i] ?? 0)) / (Math.max(1, soCap) + 1));
/**
 * NHẬT KÝ TRÍ NHỚ MỘT NGÀY (23.11.2026). Giữ SỐ ĐẾM THÔ cộng dồn theo TỪNG CỠ BÀN (khoá `ban` =
 * số cặp), KHÔNG giữ điểm: điểm = tỉ lệ nhớ × trần của bàn, tính lúc hiện (`lib/tri-nho.ts`), nên
 * chỉnh hệ số là mọi ngày cũ tự đổi theo. Riêng `cao` (điểm ván cao nhất trong ngày) là số đã
 * tính lúc ghi — muốn tính lại thì phải giữ từng ván, bản lưu phình gấp chục lần.
 */
export interface NgayTriNho {
  ban: Record<string, DemTriNho>;
  /** Lần nhớ đúng xa nhất trong ngày (số nước). */
  tam: number;
  /** Bản ≤ 1.9.56: điểm ván cao nhất theo công thức cũ. Không còn dùng — giữ kiểu để đọc bản lưu cũ. */
  cao?: number;
}
/** Giữ ngần này ngày gần nhất (hơn một năm) — bản lưu không phình mãi. */
export const TRI_NHO_GIU_NGAY = 400;

const congMang = (a: readonly number[] | undefined, b: readonly number[] | undefined): number[] =>
  rongNhomTuoi().map((_, i) => (a?.[i] ?? 0) + (b?.[i] ?? 0));

/**
 * Bộ đếm cục bộ. Đăng nhập thì `wins` lấy MAX với số của tài khoản (xem
 * `thongKeHienTai`); các bộ khác chỉ có ở máy.
 */
export interface BoDem {
  wins: number; botWins: number; onlineWins: number;
  /** Số ván đã xong trên máy (đếm từ 19.11.2026 — máy cũ bắt đầu từ 0, nên có thể < wins). */
  van?: number;
  /** Ván THẮNG không lật sai, mọi cỡ bàn (từ 28.11.2026 — danh hiệu "N ván hoàn hảo"). */
  hoanHao?: number;
  /** Số NGÀY khác nhau có chơi (từ 28.11.2026; lần đầu lấy bằng `chuoiMax` — ít nhất từng ấy ngày). */
  soNgay?: number;
  /** TÌM THẺ (từ 29.11.2026 — danh hiệu nhóm Tìm Thẻ): số ván đã chơi xong, tổng lượt chọn đúng, số ván online thắng. */
  timVan?: number; timDung?: number; timOnline?: number;
  /** Ngày chơi gần nhất, `YYYY-MM-DD` giờ máy. */
  ngayCuoi: string;
  chuoi: number; chuoiMax: number;
}
const BO_DEM_RONG: BoDem = { wins: 0, botWins: 0, onlineWins: 0, ngayCuoi: '', chuoi: 0, chuoiMax: 0 };

/** `YYYY-MM-DD` theo giờ MÁY (người chơi nghĩ "hôm nay" theo giờ của họ). */
export function ngayMay(d = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

const KEY = 'mm.v2';

/** Số cấp đã qua (≥1 sao) trong `levels` (khoá `mode:cấp`), lọc theo chế độ. */
function daQua(s: { levels?: Record<string, { stars: number }> }, lay: (mode: string) => boolean): number[] {
  return Object.entries(s.levels ?? {})
    .filter(([k, v]) => v.stars > 0 && lay(k.split(':')[0]!))
    .map(([k]) => Number(k.split(':')[1]));
}

/** Cỡ bàn cũ ('4x4') → số màn có đúng số cặp đó. Bản cũ chỉ lưu cỡ bàn. */
function levelFromOldGrid(grid: string | undefined): number {
  const m = /^(\d+)x(\d+)$/.exec(grid ?? '');
  if (!m) return 1;
  const pairs = Math.floor((Number(m[1]) * Number(m[2])) / 2);
  // Cấp n có đúng n cặp
  return Math.min(LEVEL_KEYS, Math.max(1, pairs));
}

const DEFAULT_PREFS: Prefs = {
  // themes rỗng = chưa từng chọn; App sẽ điền TẤT CẢ theme đang mở khoá.
  // Đặt sẵn ['animals'] thì người mới chỉ có một theme và không nhận ra là
  // chọn được nhiều.
  dark: false, sound: true, soundLevel: 'high',
  mode: 'classic', level: 1, themes: [], playerCount: 1,
  options: DEFAULT_OPTIONS, debug: false, rung: true, nhac: true
};

const dsNgheTen: ((names: string[]) => void)[] = [];

function read(): Save {
  try { return (JSON.parse(localStorage.getItem(KEY) ?? '{}') ?? {}) as Save; } catch { return {}; }
}

function write(save: Save): void {
  try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* chế độ riêng tư */ }
}

/** Tiến trình chơi đơn lưu cục bộ — không cần đăng nhập (mục 3.7). */
export const store = {
  prefs(): Prefs {
    const saved = read().prefs ?? {};
    const merged = { ...DEFAULT_PREFS, ...saved };
    // Migration từ bản cũ chỉ lưu một theme
    if (!saved.themes?.length && saved.theme) merged.themes = [saved.theme];
    // 72 theme gộp thành 12 (04.11.2026): id cũ đã lưu đổi sang nhóm chứa nó
    merged.themes = doiThemeIds(merged.themes);
    // KHÔNG ép về ['animals'] khi rỗng: rỗng là tín hiệu "chưa từng chọn", để
    // App điền tất cả theme đang mở khoá.
    // Bản cũ chỉ có bật/tắt: người đang tắt tiếng thì giữ tắt, còn lại về "to"
    if (!saved.soundLevel) merged.soundLevel = saved.sound === false ? 'off' : 'high';
    // Bản cũ lưu cỡ bàn ('4x4'); đổi sang số màn có cùng số cặp để người chơi
    // quay lại không bị đẩy về bàn 2×2
    if (!saved.level) merged.level = levelFromOldGrid((saved as { grid?: string }).grid);
    // Bản lưu cũ không có `options`, và bản lưu tay có thể hỏng: lọc về khoảng
    // hợp lệ thay vì tin. Bản cũ từng chơi Sinh tồn/Chớp nhoáng thì tuỳ chọn
    // tương ứng bật sẵn, để họ mở game lên vẫn thấy đúng kiểu mình quen.
    merged.options = sanitizeOptions(saved.options ?? optionsFromOldMode(saved.mode));
    // Chơi chung một máy tối đa 4 người (11.10.2026); bản lưu cũ có thể còn 5–10
    merged.playerCount = Math.min(4, Math.max(1, Number(merged.playerCount) || 1));
    // Bản lưu tay/hỏng: cỡ bàn phải là một khoá hợp lệ, số người 1..4 — sai thì coi như chưa chơi
    const nh = saved.nhanh;
    merged.nhanh = nh && Number.isInteger(nh.level) && nh.level >= 1 && nh.level <= LEVEL_KEYS
      && Number.isInteger(nh.playerCount) && nh.playerCount >= 1 && nh.playerCount <= 4
      ? { level: nh.level, playerCount: nh.playerCount } : undefined;
    const bo = saved.banOnline;
    merged.banOnline = bo && Number.isInteger(bo.level) && bo.level >= 1 && bo.level <= LEVEL_KEYS
      && Array.isArray(bo.themeIds) && bo.themeIds.every((x) => typeof x === 'string')
      ? { level: bo.level, themeIds: doiThemeIds(bo.themeIds), options: sanitizeOptions(bo.options ?? {}) } : undefined;
    return merged;
  },

  savePrefs(patch: Partial<Prefs>): void {
    const s = read();
    s.prefs = { ...this.prefs(), ...patch };
    write(s);
  },

  best(mode: Mode, level: number): BestRecord | null {
    return read().best?.[`${mode}:L${level}`] ?? null;
  },

  /** Mọi kỷ lục đang có, khoá `mode:L<cấp>` — để đồng bộ lên tài khoản. */
  allBest(): Record<string, BestRecord> { return { ...(read().best ?? {}) }; },

  /** Hợp kỷ lục kéo từ tài khoản về: chỉ ghi khi điểm CAO HƠN bản máy. */
  mergeBest(records: Record<string, BestRecord>): void {
    const s = read();
    s.best ??= {};
    let doi = false;
    for (const [k, r] of Object.entries(records)) {
      if (!s.best[k] || r.score > s.best[k]!.score) { s.best[k] = r; doi = true; }
    }
    if (doi) write(s);
  },

  /** Ghi kết quả ván; trả về true nếu là kỷ lục mới. */
  saveResult(mode: Mode, level: number, r: BestRecord): boolean {
    const s = read();
    s.best ??= {};
    const key = `${mode}:L${level}`;
    const better = !s.best[key] || r.score > s.best[key]!.score;
    if (better) s.best[key] = r;
    s.totalScore = (s.totalScore ?? 0) + r.score * heSoXu(new Date(), true);   // giờ vàng ×2 — kỷ lục (best) giữ điểm gốc
    write(s);
    return better;
  },

  /** Tiến độ các màn của MỘT chế độ. Mỗi chế độ một chuỗi màn riêng, nên qua
   *  màn 10 của Cổ điển không mở sẵn màn 10 của Sinh tồn. */
  progress(mode: Mode): Record<string, LevelProgress> {
    const s = read();
    const out: Record<string, LevelProgress> = {};
    // Bản cũ chỉ có tiến độ Chiến dịch, nằm ở khoá `campaign` không mang chế độ
    if (mode === 'campaign') Object.assign(out, s.campaign ?? {});
    for (const [k, v] of Object.entries(s.levels ?? {})) {
      const [m, id] = k.split(':');
      if (m === mode && id) out[id] = v;
    }
    return out;
  },

  /** Lưu tiến độ một cấp; chỉ ghi khi tốt hơn lần trước. KHÔNG cộng điểm vào
   *  tổng — việc đó là của saveResult(), gọi cả hai thì điểm bị tính hai lần.
   *  Chế độ không xếp sao thì truyền stars = 1 để đánh dấu "đã qua". */
  saveLevel(mode: Mode, id: number, stars: number, score: number, hh = false): void {
    const s = read();
    s.levels ??= {};
    const key = `${mode}:${id}`;
    const prev = s.levels[key] ?? (mode === 'campaign' ? s.campaign?.[String(id)] : undefined);
    if (!prev || stars > prev.stars || score > prev.score || (hh && !prev.hh)) {
      s.levels[key] = {
        stars: Math.max(stars, prev?.stars ?? 0),
        score: Math.max(score, prev?.score ?? 0),
        ...(hh || prev?.hh ? { hh: true } : {})
      };
    }
    write(s);
  },

  /**
   * Màn Chiến dịch cao nhất được phép chơi: qua màn n thì mở màn n+1. CHỈ đọc
   * tiến độ Chiến dịch — chế độ thường dùng thang khoá cỡ bàn (1..LEVEL_KEYS),
   * số cấp hai bên không còn cùng nghĩa (Chiến dịch 60 màn theo LUAT_THEO_CO, 27.10.2026).
   */
  unlockedLevel(): number {
    const s = read();
    const ids = [
      // bản lưu cũ: `campaign` không mang chế độ trong khoá
      ...Object.entries(s.campaign ?? {}).filter(([, v]) => v.stars > 0).map(([k]) => Number(k)),
      ...daQua(s, (mode) => mode === 'campaign')
    ].filter((n) => Number.isFinite(n));
    return ids.length ? Math.min(CAMPAIGN_LEVELS, Math.max(...ids) + 1) : 1;
  },
  /** TỔNG SAO chiến dịch (15.12.2026): Lật cặp (≤ 3 mỗi màn) + Tìm Thẻ — bảng xếp hạng hiện dưới tên. */
  saoCd(): number {
    const s = read();
    const cd = this.progress('campaign');
    const lat = Object.entries(cd).reduce((n, [k, v]) => n + (Number(k) >= 1 && Number(k) <= CAMPAIGN_LEVELS ? Math.min(3, v.stars) : 0), 0);
    const tim = Object.entries(s.timCD ?? {}).reduce((n, [k, v]) => n + (Number(k) >= 1 && Number(k) <= SO_MAN_TIM ? Math.min(3, v.stars) : 0), 0);
    return lat + tim;
  },
  /** Màn Chiến dịch CAO NHẤT đã qua (0 = chưa qua màn nào, CAMPAIGN_LEVELS = phá đảo) — thẻ người chơi trên bảng xếp hạng. */
  manCdDaQua(): number {
    const s = read();
    const ids = [
      ...Object.entries(s.campaign ?? {}).filter(([, v]) => v.stars > 0).map(([k]) => Number(k)),
      ...daQua(s, (mode) => mode === 'campaign')
    ].filter((n) => Number.isFinite(n) && n >= 1 && n <= CAMPAIGN_LEVELS);
    return ids.length ? Math.max(...ids) : 0;
  },

  /** Tiến độ Chiến dịch Tìm Thẻ (số màn → sao, điểm). */
  timCD(): Record<string, LevelProgress> { return { ...(read().timCD ?? {}) }; },
  /** Ghi một màn Chiến dịch Tìm Thẻ — chỉ khi tốt hơn lần trước (như `saveLevel`). */
  ghiTimCD(id: number, stars: number, score: number): void {
    const s = read();
    s.timCD ??= {};
    const cu = s.timCD[String(id)];
    if (!cu || stars > cu.stars || score > cu.score) s.timCD[String(id)] = { stars: Math.max(stars, cu?.stars ?? 0), score: Math.max(score, cu?.score ?? 0) };
    write(s);
  },

  /** Khoá cỡ bàn cao nhất đã mở ở chế độ thường — chỉ để biết có "cấp sau". */
  unlockedKey(): number {
    const ids = daQua(read(), (mode) => mode !== 'campaign').filter((n) => Number.isFinite(n));
    return ids.length ? Math.min(LEVEL_KEYS, Math.max(...ids) + 1) : 1;
  },

  totalScore(): number { return read().totalScore ?? 0; },

  /** Cộng điểm vào tổng tích luỹ mà không ghi kỷ lục — dùng cho ván thi đấu
   *  (nhiều người / online), nơi kỷ lục theo lưới không có nghĩa. */
  addScore(score: number, gioVang = true): void {
    if (score <= 0) return;
    const s = read();
    // Giờ vàng (lib/gio-vang-gio.ts): ×2 mọi ván; `gioVang = false` cho đường đồng bộ xu từ server (taikhoan.ts)
    s.totalScore = (s.totalScore ?? 0) + score * (gioVang ? heSoXu(new Date(), true) : 1);
    write(s);
    diemVuaCong.value++;
  },

  /** Tiêu xu (01.12.2026, bỏ chờ Thử thách) — đủ thì trừ và trả true, thiếu thì không đổi gì và trả false. */
  tieuXu(n: number): boolean {
    const x = Math.max(0, Math.round(n));
    const s = read();
    if (x <= 0 || (s.totalScore ?? 0) < x) return false;
    s.totalScore = (s.totalScore ?? 0) - x;
    s.xuDaTieu = (s.xuDaTieu ?? 0) + x;
    write(s);
    diemVuaCong.value++;
    return true;
  },
  xuDaTieu(): number { return read().xuDaTieu ?? 0; },
  /** Hạ xu trên máy (máy KHÁC của tài khoản vừa tiêu) — không ghi sổ, không xuống dưới 0. */
  giamXu(n: number): void {
    const x = Math.max(0, Math.round(n));
    if (!x) return;
    const s = read();
    s.totalScore = Math.max(0, (s.totalScore ?? 0) - x);
    write(s);
    diemVuaCong.value++;
  },
  xuCho(): XuCho[] { return read().xuCho ?? []; },
  ghiXuCho(ds: XuCho[]): void { const s = read(); s.xuCho = ds; write(s); },
  /** null = máy chưa từng thấy số tiêu của tài khoản này. */
  xuThay(uid: number): number | null { const v = read().xuThay?.[String(uid)]; return typeof v === 'number' ? v : null; },
  ghiXuThay(uid: number, n: number): void { const s = read(); s.xuThay = { ...(s.xuThay ?? {}), [String(uid)]: Math.max(0, Math.round(n)) }; write(s); },
  xuCuDaChuyen(): boolean { return !!read().xuCuDaChuyen; },
  ghiXuCuDaChuyen(): void { const s = read(); s.xuCuDaChuyen = true; write(s); },

  /** Danh hiệu theme cũ (`theme-cats`…) đọc ra thành danh hiệu của nhóm mới (`theme-animals`). */
  achievements(): string[] { return [...new Set((read().achievements ?? []).map(doiDanhHieu))]; },

  boDem(): BoDem { return { ...BO_DEM_RONG, ...(read().boDem ?? {}) }; },

  /**
   * Cộng MỘT ván đã xong vào bộ đếm. Gọi đúng một lần mỗi ván, ở watcher kết
   * ván. Chuỗi ngày: cùng ngày thì giữ, hôm qua thì +1, cách xa thì về 1.
   */
  ghiVanBoDem(v: { thang: boolean; may?: boolean; online?: boolean; hoanHao?: boolean; tim?: { dung: number } }, homNay = ngayMay()): BoDem {
    const s = read();
    const b: BoDem = { ...BO_DEM_RONG, ...(s.boDem ?? {}) };
    // SÀN = SỐ THẮNG (14.12.2026, chủ dự án: khách "Sneha" thua máy nhiều mà vẫn 52/52 = 100%): bộ đếm ván mới có từ 19.11,
    // máy cũ bắt đầu từ 0 trong khi số thắng đã tích từ trước → máy gửi max(ván, thắng) = thắng, ván thua cứ thế mất hút tới
    // khi số ván vượt số thắng. Nâng sàn trước khi cộng: số ván không bao giờ dưới số thắng, mỗi ván thua từ nay đều hiện ra.
    b.van = Math.max(b.van ?? 0, b.wins) + 1;
    // Ván TÌM THẺ: thêm bộ đếm riêng (vẫn tính chung số ván / ván thắng / chuỗi ngày như ván ghép cặp)
    if (v.tim) {
      b.timVan = (b.timVan ?? 0) + 1;
      b.timDung = (b.timDung ?? 0) + Math.max(0, Math.min(30, Math.trunc(v.tim.dung) || 0));
      if (v.thang && v.online) b.timOnline = (b.timOnline ?? 0) + 1;
    }
    if (v.thang) {
      b.wins++;
      if (v.may) b.botWins++;
      if (v.online) b.onlineWins++;
      if (v.hoanHao) b.hoanHao = (b.hoanHao ?? 0) + 1;
    }
    if (b.ngayCuoi !== homNay) {
      b.soNgay = Math.max(b.soNgay ?? 0, b.chuoiMax) + 1;
      const homQua = new Date(`${homNay}T12:00:00`);
      homQua.setDate(homQua.getDate() - 1);
      b.chuoi = b.ngayCuoi === ngayMay(homQua) ? b.chuoi + 1 : 1;
      b.ngayCuoi = homNay;
      b.chuoiMax = Math.max(b.chuoiMax, b.chuoi);
    }
    s.boDem = b;
    write(s);
    return b;
  },

  /** Nhật ký trí nhớ, khoá là ngày. Bản sao — sửa không ảnh hưởng bản lưu. */
  nhatKyTriNho(): Record<string, NgayTriNho> { return structuredClone(read().triNho ?? {}); },

  /**
   * Cộng số đếm trí nhớ của MỘT người ở MỘT ván vào ngày hôm nay. Chỉ gọi cho ván biết chắc
   * ai cầm máy (một mình, đấu máy, online) — nhiều người chung máy thì không ghi. Ván không có
   * cơ hội nhớ nào (hoặc server cũ chưa gửi số đếm) thì bỏ qua, không tính là một ván.
   */
  ghiTriNho(
    p: { nhoTheo?: readonly number[]; quenTheo?: readonly number[]; mayTheo?: readonly number[]; tamNho?: number } | undefined,
    soCap: number, homNay = ngayMay()
  ): void {
    if (!p || soCap < 1 || coHoiNho(p.nhoTheo, p.quenTheo) === 0) return;
    const s = read();
    const tatCa = s.triNho ?? {};
    const cu = tatCa[homNay];
    const khoa = String(Math.round(soCap));
    const banCu = cu?.ban?.[khoa];
    // Phần ăn may: ván không mang `mayTheo` (server cũ) và phần đã ghi bằng bản cũ trong CÙNG ngày → ước lượng, để
    // `may` của ô này luôn phủ đủ mọi cơ hội đã cộng vào `nho`/`quen`.
    const mayVan = p.mayTheo ?? mayUocLuong(p.nhoTheo, p.quenTheo, soCap);
    const mayCu = banCu ? (banCu.may ?? mayUocLuong(banCu.nho, banCu.quen, soCap)) : undefined;
    tatCa[homNay] = {
      ban: {
        ...(cu?.ban ?? {}),
        [khoa]: { van: (banCu?.van ?? 0) + 1, nho: congMang(banCu?.nho, p.nhoTheo), quen: congMang(banCu?.quen, p.quenTheo), may: congMang(mayCu, mayVan) }
      },
      tam: Math.max(cu?.tam ?? 0, p.tamNho ?? 0)
    };
    // Khoá `YYYY-MM-DD` xếp theo chữ cũng là xếp theo ngày
    const ngay = Object.keys(tatCa).sort();
    for (const k of ngay.slice(0, Math.max(0, ngay.length - TRI_NHO_GIU_NGAY))) delete tatCa[k];
    s.triNho = tatCa;
    write(s);
  },

  /** Trả về danh sách thành tích vừa mở khoá lần này. */
  unlockAchievements(ids: string[]): string[] {
    const s = read();
    const have = new Set((s.achievements ?? []).map(doiDanhHieu));
    const fresh = [...new Set(ids.map(doiDanhHieu))].filter((id) => !have.has(id));
    if (fresh.length) {
      s.achievements = [...have, ...fresh];
      write(s);
    }
    return fresh;
  },

  /**
   * Định danh bền của TRÌNH DUYỆT này, sinh một lần rồi giữ mãi.
   *
   * Vì sao cần: `playerId` do server cấp lại mỗi lần vào phòng, còn `token` chỉ
   * sống trong một phiên — nên hai ván của cùng một người trông như hai người
   * xa lạ, và hai người trùng tên thì trông như một. Có cái này thì sổ ván đấu
   * mới cộng lại theo NGƯỜI được, mà không cần đăng nhập gì cả.
   *
   * Nó định danh TRÌNH DUYỆT chứ không phải con người: đổi máy hay xoá dữ liệu
   * web là thành người mới, còn hai người dùng chung một máy thì bị tính là
   * một. Chấp nhận được cho một trò chơi với bạn bè — đừng dùng nó cho thứ gì
   * cần biết chắc ai là ai.
   */
  clientId(): string {
    const s = read();
    if (s.clientId) return s.clientId;
    const id = (globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`).slice(0, 36);
    s.clientId = id;
    write(s);
    return id;
  },

  /**
   * KHÁCH TRÊN BẢNG XẾP HẠNG: mã NGẪU NHIÊN riêng (không dùng `clientId` — mã này là thứ chứng minh
   * "dòng này là của tôi" với server, nên không đi đâu khác). `an` = người chơi bấm "Ẩn tôi khỏi
   * bảng"; `daGop` = điểm đã gộp vào một tài khoản (đăng xuất ra cũng không lên bảng lại thành dòng
   * thứ hai). `tao: false` → chỉ đọc, chưa có thì trả null.
   */
  khach(tao = true): { id: string; an?: boolean; daGop?: boolean } | null {
    const s = read();
    if (s.khach?.id) return { ...s.khach };
    if (!tao) return null;
    const b = new Uint8Array(18);
    globalThis.crypto.getRandomValues(b);
    const id = btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    s.khach = { id };
    write(s);
    return { id };
  },

  ganKhach(doi: { an?: boolean; daGop?: boolean }): void {
    const s = read();
    if (!s.khach) return;
    s.khach = { ...s.khach, ...doi };
    write(s);
  },

  playerNames(): string[] { return read().names ?? []; },
  hoSo(): { mat: string; mau: string; xong?: boolean } | undefined { return read().hoSo; },
  saveHoSo(h: { mat: string; mau: string; xong?: boolean }): void {
    const s = read();
    s.hoSo = h;
    write(s);
  },

  savePlayerNames(names: string[]): void {
    const s = read();
    s.names = names;
    write(s);
    for (const f of dsNgheTen) f(names);
  },
  /** Báo khi ô tên đổi (online, nhiều người, đăng nhập…) — lib/ho-so.ts giữ `tenToi` khớp. */
  ngheDoiTen(f: (names: string[]) => void): void { dsNgheTen.push(f); }
};
