import { tongSaoTim } from './chien-dich-tim';
import { BOARD_SIZES, CAMPAIGN_LEVELS, MAN_GOC, MAN_THAN_THOAI, doiDanhHieu } from '@mm/engine';
import type { BoardOptions, BotLevel, Summary, TimTheDoKho } from '@mm/engine';
import { computed, ref } from 'vue';
import { store } from './storage';
import { ngonNgu, td } from './i18n';
import type { BacDanhHieu } from './ketcuc-fx';

/**
 * SỔ DANH HIỆU — 103 mục, 12 nhóm (mở rộng 11.10.2026).
 *
 * Mỗi danh hiệu có thể mang:
 *  - `chinhPhuc`: cách MỞ NGAY một bàn đúng điều kiện (bấm "Chinh phục");
 *  - `tienDo`: [đang có, cần] cho danh hiệu ĐẾM — vẽ thanh tiến độ, và là thứ
 *    chọn gợi ý "sắp đạt" ở bảng kết quả;
 *  - `biMat`: ẩn tên và cách đạt tới khi đạt.
 *
 * Xét ở `earned()` SAU MỖI VÁN. Phần đếm (`xetThongKe`) chạy cả khi thua, vì
 * tổng điểm và chuỗi ngày chơi vẫn tăng khi thua.
 *
 * Danh hiệu theme chép tay danh sách theme (cần tên lúc build); test
 * `achievements.test.ts` canh khớp với `public/data/themes.json`.
 */

export interface ChinhPhuc {
  /** Số thẻ của bàn (một trong BOARD_SIZES). */
  cells?: number;
  /** Tuỳ chọn bàn cần bật (phần còn lại về 0). */
  options?: Partial<BoardOptions>;
  /** Đấu máy ở mức này. */
  bot?: BotLevel;
  /** Chỉ dùng đúng một theme. */
  theme?: string;
  /** Chiến dịch: mở màn đang được mở (không nhảy cóc). */
  campaign?: true;
  /** Mở màn Chơi online. */
  online?: true;
  /** Mở màn Tìm Thẻ với cấu hình này (cỡ bàn / tốc độ / đối thủ). */
  timThe?: { soThe?: number; doKho?: TimTheDoKho; doiThu?: 'mot' | BotLevel };
  /** Chiến dịch Tìm Thẻ: mở màn đang được mở. */
  timCD?: true;
}

/** Số liệu tích luỹ — để xét danh hiệu đếm và vẽ tiến độ. */
export interface ThongKe {
  wins: number;
  botWins: number;
  onlineWins: number;
  totalScore: number;
  /** Chuỗi ngày chơi liên tiếp DÀI NHẤT từng đạt. */
  chuoiNgay: number;
  /** Màn Chiến dịch cao nhất đã qua. */
  campaignMax: number;
  /** Số màn Chiến dịch đạt 3 sao. */
  stars3: number;
  /** Số màn HUYỀN THOẠI (61–75) đạt 3 sao — danh hiệu "Huyền thoại" (28.11.2026). Thiếu = 0. */
  htSao3?: number;
  /** Số màn THẦN THOẠI (76–90) đạt 3 sao — danh hiệu "Thần thoại" (03.12.2026). Thiếu = 0. */
  ttSao3?: number;
  /** Tổng số ván THẮNG không lật sai (mọi cỡ bàn) — đếm từ 28.11.2026. */
  hoanHao: number;
  /** Tổng số NGÀY khác nhau có chơi — đếm từ 28.11.2026, khởi đầu bằng chuỗi dài nhất đã có. */
  soNgay: number;
  /** Tổng số ván đã chơi xong trên máy (đếm từ 19.11.2026). */
  soVan: number;
  /** TÌM THẺ (đếm từ 29.11.2026): số ván xong, tổng lượt chọn đúng, số ván online thắng. */
  timVan: number;
  timDung: number;
  timOnline: number;
  /** CHIẾN DỊCH TÌM THẺ (28.11.2026): màn cao nhất đã qua, tổng sao. Bản lưu cũ / test thiếu = 0. */
  timCDMax?: number;
  timCDSao?: number;
}

export type NhomId =
  | 'nhap-mon' | 'thang' | 'diem' | 'ban' | 'hoan-hao' | 'luat'
  | 'may' | 'online' | 'tim-the' | 'chien-dich' | 'theme' | 'chuyen-can' | 'bi-mat';

const NHOM_ID: readonly NhomId[] = ['nhap-mon', 'ban', 'may', 'luat', 'thang', 'diem', 'hoan-hao', 'chien-dich', 'online', 'tim-the', 'theme', 'chuyen-can', 'bi-mat'];
/** Nhóm theo thứ tự hiển thị; `ten` đọc từ từ điển theo ngôn ngữ đang chọn. */
export const NHOM: readonly { id: NhomId; readonly ten: string }[] = NHOM_ID.map((id) => ({ id, get ten() { return td(`dh.nhom.${id}`); } }));

export interface Achievement {
  id: string;
  /** Tên và mô tả đọc từ TỪ ĐIỂN theo ngôn ngữ đang chọn (getter) — xem `dh()`. */
  readonly name: string;
  readonly hint: string;
  nhom: NhomId;
  chinhPhuc?: ChinhPhuc;
  tienDo?: (tk: ThongKe) => [number, number];
  biMat?: true;
  /** Bậc huy hiệu — gán ở `bacCua()` theo độ khó, không khai tay từng mục. */
  bac?: BacDanhHieu;
}

/** Mọi theme — PHẢI khớp themes.json (test canh). Tên theme ở từ điển (`theme.<id>`). */
export const THEME_DH: readonly string[] = [
  'animals', 'ocean', 'nature', 'seasons', 'food', 'letters', 'smileys', 'games', 'objects', 'travel', 'festive', 'flags'
];
/** Tên theme theo ngôn ngữ đang chọn. */
/** Tên theme theo ngôn ngữ đang chọn; theme chưa có trong từ điển thì lùi về tên gốc
 *  (không bao giờ hiện khoá thô). Test canh mọi theme của themes.json đều có khoá. */
export const tenTheme = (id: string, tenGoc = id): string => {
  const r = td(`theme.${id}`);
  return r === `theme.${id}` ? tenGoc : r;
};

const CO_BAN = BOARD_SIZES.map((b) => b.cols * b.rows);

/** Bàn vừa sức cho một ván chinh phục luật bàn / mức máy. */
const BAN_VUA = 16;

type ThamSoDh = Record<string, string | number>;
/**
 * Dựng một danh hiệu: `k` là gốc khoá dịch (`dh.<k>.ten` / `dh.<k>.goiY`), `p`
 * là tham số TÍNH LÚC ĐỌC (tên theme phải đổi theo ngôn ngữ đang chọn).
 * Tên/mô tả là GETTER nên template đọc lại đúng ngôn ngữ mỗi lần vẽ.
 */
function dh(o: Omit<Achievement, 'name' | 'hint'> & { k?: string; p?: () => ThamSoDh }): Achievement {
  const { k = o.id, p, ...con } = o;
  return Object.defineProperties({ ...con } as Achievement, {
    name: { get: () => td(`dh.${k}.ten`, p?.()), enumerable: true },
    hint: { get: () => td(`dh.${k}.goiY`, p?.()), enumerable: true }
  });
}

/*
 * MỐC DÀY CHO NGƯỜI CHƠI LÂU NĂM (28.11.2026, chủ dự án: "nhiều người chơi gần 1 triệu điểm rồi, họ sẽ không có danh hiệu mới… dày hơn").
 * Mỗi dãy là các mốc của một bộ đếm; mốc ĐÃ CÓ từ trước giữ nguyên id + khoá dịch (người chơi đã mở), mốc MỚI dùng khoá dịch có
 * tham số `{n}`. Bậc huy hiệu mốc mới theo NGƯỠNG từng dãy (`NGUONG`).
 * Thêm mốc = thêm số vào dãy (id `<tiền tố>-<số>` phải khớp /^[a-z0-9-]{1,32}$/ — server lọc như vậy).
 */
const DAY_THANG = [10, 25, 50, 100, 200, 300, 500, 750, 1000, 1500, 2000, 3000, 5000, 10000] as const;
const DAY_DIEM = [10_000, 25_000, 50_000, 100_000, 250_000, 500_000, 750_000, 1_000_000, 1_250_000, 1_500_000, 2_000_000,
  2_500_000, 3_000_000, 4_000_000, 5_000_000, 7_500_000, 10_000_000, 15_000_000, 20_000_000, 50_000_000] as const;
const DIEM_CU: Record<number, string> = { 10_000: '10k', 100_000: '100k', 1_000_000: '1m', 10_000_000: '10m' };
const DAY_ONLINE = [10, 25, 50, 100, 200, 300, 500, 1000] as const;
const DAY_MAY = [10, 25, 50, 100, 200, 500, 1000] as const;
const DAY_HOAN_HAO = [5, 10, 25, 50, 100, 250, 500] as const;
const DAY_CHUOI = [3, 7, 14, 30, 50, 60, 100, 150, 200, 365] as const;
const DAY_SO_NGAY = [7, 14, 30, 60, 100, 150, 200, 300, 365, 500] as const;
const DAY_SO_VAN = [50, 100, 250, 500, 1000, 2500, 5000, 10000] as const;
/** TÌM THẺ (đợt 2, 29.11.2026): tổng lượt chọn đúng · số ván · số ván online thắng. */
const DAY_TIM_DUNG = [50, 100, 250, 500, 1000, 2500, 5000, 10000] as const;
const DAY_TIM_VAN = [10, 25, 50, 100, 250, 500, 1000] as const;
const DAY_TIM_ONLINE = [1, 10, 25, 50, 100, 250] as const;
/** Cỡ bàn Tìm Thẻ có danh hiệu "đúng 10/10". */
const TIM_CO_BAN = [3, 4, 5, 6, 7] as const;
/**
 * Bậc theo NGƯỠNG GIÁ TRỊ của từng dãy (không theo vị trí — chia theo vị trí thì 250k ra Đồng trong khi 100k cũ là Bạc).
 * Ngưỡng chọn để mốc CŨ giữ đúng bậc đã có: điểm 100k/1tr Bạc, 10tr Vàng; thắng 50/100 Bạc, 500 Vàng; online 10 Bạc, 50 Vàng;
 * chuỗi ngày 7 Bạc, 30 Vàng.
 */
const NGUONG: Record<string, readonly [bac: number, vang: number]> = {
  wins: [50, 500], score: [100_000, 7_500_000], online: [10, 50], 'bot-wins': [10, 200],
  'hoan-hao': [25, 250], days: [7, 30], 'so-ngay': [30, 200], 'so-van': [250, 5000],
  'tim-dung': [500, 5000], 'tim-van': [100, 1000], 'tim-online': [10, 100]
};
const BAC_DAY = new Map<string, BacDanhHieu>();
function bacTheoMoc(id: string, day: keyof typeof NGUONG, n: number): string {
  const [bac, vang] = NGUONG[day]!;
  BAC_DAY.set(id, n >= vang ? 'vang' : n >= bac ? 'bac' : 'dong');
  return id;
}
/** Số gọn theo ngôn ngữ đang chọn: "1,5 triệu" · "1.5 million" · "150万". */
const soGon = (n: number): string => {
  try { return new Intl.NumberFormat(ngonNgu.value, { notation: 'compact', compactDisplay: 'long', maximumFractionDigits: 2 }).format(n); } catch { return String(n); }
};
/** Số đầy đủ có dấu phân cách theo ngôn ngữ: "1.500.000" · "1,500,000". */
const soDu = (n: number): string => { try { return new Intl.NumberFormat(ngonNgu.value).format(n); } catch { return String(n); } };

export const ACHIEVEMENTS: Achievement[] = [
  // --- nhập môn ---
  dh({ id: 'first-win', nhom: 'nhap-mon', chinhPhuc: { cells: 6 } }),
  dh({ id: 'flawless', nhom: 'nhap-mon', chinhPhuc: { cells: 12 } }),
  dh({ id: 'lightspeed', nhom: 'nhap-mon', chinhPhuc: { cells: 16 } }),
  dh({ id: 'combo-master', nhom: 'nhap-mon', chinhPhuc: { cells: 24 } }),
  dh({ id: 'combo-8', nhom: 'nhap-mon', chinhPhuc: { cells: 30 } }),
  dh({ id: 'combo-10', nhom: 'nhap-mon', chinhPhuc: { cells: 36 } }),
  dh({ id: 'combo-12', nhom: 'nhap-mon', chinhPhuc: { cells: 42 } }),

  // --- cỡ bàn: thắng + thắng không sai ---
  ...CO_BAN.map((c) => dh({ id: `board-${c}`, k: 'board', p: () => ({ n: c }), nhom: 'ban', chinhPhuc: { cells: c } })),
  ...CO_BAN.map((c) => dh({ id: `perfect-${c}`, k: 'perfect', p: () => ({ n: c }), nhom: 'hoan-hao', chinhPhuc: { cells: c } })),
  // Tổng số ván hoàn hảo (mọi cỡ bàn) — bộ đếm có từ 28.11.2026
  ...DAY_HOAN_HAO.map((n) => dh({
    id: bacTheoMoc(`hoan-hao-${n}`, 'hoan-hao', n), k: 'hoan-hao-n', p: () => ({ n: soDu(n) }), nhom: 'hoan-hao',
    chinhPhuc: { cells: 12 }, tienDo: (t) => [t.hoanHao, n]
  })),

  // --- luật bàn ---
  dh({ id: 'survivor', nhom: 'luat', chinhPhuc: { cells: BAN_VUA, options: { lives: 2 } } }),
  dh({ id: 'blind-seer', nhom: 'luat', chinhPhuc: { cells: BAN_VUA, options: { peek: 2 } } }),
  dh({ id: 'time-rush', nhom: 'luat', chinhPhuc: { cells: BAN_VUA, options: { time: 3 } } }),
  dh({ id: 'shuffle-master', nhom: 'luat', chinhPhuc: { cells: BAN_VUA, options: { shuffle: 3 } } }),
  dh({ id: 'special-win', nhom: 'luat', chinhPhuc: { cells: 24, options: { special: 2 } } }),
  dh({ id: 'iron-man', nhom: 'luat', chinhPhuc: { cells: 24, options: { time: 2, lives: 2, peek: 2, shuffle: 2, special: 2 } } }),
  dh({ id: 'hell-mode', nhom: 'luat', chinhPhuc: { cells: 24, options: { time: 3, lives: 3, peek: 3, shuffle: 3, special: 3 } } }),

  // --- đấu máy ---
  dh({ id: 'bot-normal', nhom: 'may', chinhPhuc: { cells: BAN_VUA, bot: 'normal' } }),
  dh({ id: 'bot-hard', nhom: 'may', chinhPhuc: { cells: 24, bot: 'hard' } }),
  dh({ id: 'bot-insane', nhom: 'may', chinhPhuc: { cells: 24, bot: 'insane' } }),
  dh({ id: 'bot-divine', nhom: 'may', chinhPhuc: { cells: 36, bot: 'divine' } }),
  dh({ id: 'divine-56', nhom: 'may', chinhPhuc: { cells: 56, bot: 'divine' } }),
  dh({ id: 'divine-88', nhom: 'may', chinhPhuc: { cells: 88, bot: 'divine' } }),
  ...DAY_MAY.map((n) => (n === 10
    ? dh({ id: 'bot-wins-10', nhom: 'may', chinhPhuc: { cells: BAN_VUA, bot: 'normal' }, tienDo: (t) => [t.botWins, 10] })
    : dh({ id: bacTheoMoc(`bot-wins-${n}`, 'bot-wins', n), k: 'bot-wins-n', p: () => ({ n: soDu(n) }), nhom: 'may', chinhPhuc: { cells: BAN_VUA, bot: 'normal' }, tienDo: (t) => [t.botWins, n] }))),

  // --- số ván thắng ---
  ...DAY_THANG.map((n) => dh({
    id: bacTheoMoc(`wins-${n}`, 'wins', n), k: 'wins', p: () => ({ n: soDu(n) }), nhom: 'thang', chinhPhuc: { cells: BAN_VUA }, tienDo: (t) => [t.wins, n]
  })),

  // --- tổng điểm ---
  ...DAY_DIEM.map((n) => DIEM_CU[n]
    ? dh({ id: `score-${DIEM_CU[n]}`, nhom: 'diem', chinhPhuc: { cells: 36 }, tienDo: (t) => [t.totalScore, n] })
    : dh({
      id: bacTheoMoc(`score-${n}`, 'score', n), k: 'score', p: () => ({ n: soGon(n), so: soDu(n) }), nhom: 'diem',
      chinhPhuc: { cells: 36 }, tienDo: (t) => [t.totalScore, n]
    })),

  // --- chiến dịch ---
  // Mốc 5 màn một, mốc cuối là HẾT chiến dịch. Khoá chữ 'campaign-50' giữ tên cũ
  // (từ thời chiến dịch 50 màn); số màn đi qua {n}.
  ...Array.from({ length: CAMPAIGN_LEVELS / 5 }, (_, i) => (i + 1) * 5).map((n) => dh({
    id: `campaign-${n}`, k: n === CAMPAIGN_LEVELS ? 'campaign-50' : 'campaign', p: () => ({ n }), nhom: 'chien-dich',
    chinhPhuc: { campaign: true }, tienDo: (t) => [t.campaignMax, n]
  })),
  dh({ id: 'three-star', nhom: 'chien-dich', chinhPhuc: { campaign: true } }),
  // Chặng 5 · Huyền thoại (28.11.2026): 3★ cả 15 màn 61–75
  dh({ id: 'huyen-thoai', nhom: 'chien-dich', chinhPhuc: { campaign: true }, tienDo: (t) => [t.htSao3 ?? 0, MAN_THAN_THOAI - 1 - MAN_GOC] }),
  // Chặng 6 · Thần thoại (03.12.2026): 3★ cả 15 màn 76–90
  dh({ id: 'than-thoai', nhom: 'chien-dich', chinhPhuc: { campaign: true }, tienDo: (t) => [t.ttSao3 ?? 0, CAMPAIGN_LEVELS - MAN_THAN_THOAI + 1] }),
  ...([10, 25, 50] as const).map((n) => dh({
    id: `stars3-${n}`, k: 'stars3', p: () => ({ n }), nhom: 'chien-dich', chinhPhuc: { campaign: true }, tienDo: (t) => [t.stars3, n]
  })),

  // --- online ---
  dh({ id: 'online-win', nhom: 'online', chinhPhuc: { online: true } }),
  ...DAY_ONLINE.map((n) => (n === 10 || n === 50
    ? dh({ id: `online-${n}`, nhom: 'online', chinhPhuc: { online: true }, tienDo: (t) => [t.onlineWins, n] })
    : dh({ id: bacTheoMoc(`online-${n}`, 'online', n), k: 'online-n', p: () => ({ n: soDu(n) }), nhom: 'online', chinhPhuc: { online: true }, tienDo: (t) => [t.onlineWins, n] }))),
  dh({ id: 'online-big', nhom: 'online', chinhPhuc: { online: true } }),

  // --- Tìm Thẻ (đợt 2, 29.11.2026) — theo ván rồi đếm dồn; Chinh phục mở thẳng màn Tìm Thẻ đúng cấu hình ---
  dh({ id: 'tim-dau', nhom: 'tim-the', chinhPhuc: { timThe: { doiThu: 'mot' } } }),
  ...TIM_CO_BAN.map((n) => dh({ id: `tim-10-${n}`, k: 'tim-10', p: () => ({ n }), nhom: 'tim-the', chinhPhuc: { timThe: { soThe: n, doiThu: 'mot' } } })),
  dh({ id: 'tim-nhanh', nhom: 'tim-the', chinhPhuc: { timThe: { soThe: 5, doKho: 'kho', doiThu: 'mot' } } }),
  dh({ id: 'tim-phan-xa', nhom: 'tim-the', chinhPhuc: { timThe: { doiThu: 'mot' } } }),
  ...(['hard', 'insane', 'divine'] as const).map((m) => dh({ id: `tim-may-${m}`, nhom: 'tim-the', chinhPhuc: { timThe: { soThe: 5, doiThu: m } } })),
  ...DAY_TIM_DUNG.map((n) => dh({
    id: bacTheoMoc(`tim-dung-${n}`, 'tim-dung', n), k: 'tim-dung', p: () => ({ n: soDu(n) }), nhom: 'tim-the',
    chinhPhuc: { timThe: { doiThu: 'mot' } }, tienDo: (t) => [t.timDung, n]
  })),
  ...DAY_TIM_VAN.map((n) => dh({
    id: bacTheoMoc(`tim-van-${n}`, 'tim-van', n), k: 'tim-van', p: () => ({ n: soDu(n) }), nhom: 'tim-the',
    chinhPhuc: { timThe: { doiThu: 'mot' } }, tienDo: (t) => [t.timVan, n]
  })),
  ...DAY_TIM_ONLINE.map((n) => dh({
    id: bacTheoMoc(`tim-online-${n}`, 'tim-online', n), k: n === 1 ? 'tim-online-1' : 'tim-online', p: () => ({ n: soDu(n) }), nhom: 'tim-the',
    chinhPhuc: { online: true }, tienDo: (t) => [t.timOnline, n]
  })),
  // Chiến dịch Tìm Thẻ (đợt 3, 28.11.2026): qua hết mỗi chặng + đủ 90 sao
  ...([10, 20, 30] as const).map((n) => dh({ id: `tim-cd-${n}`, k: 'tim-cd', p: () => ({ n }), nhom: 'tim-the', chinhPhuc: { timCD: true }, tienDo: (t) => [t.timCDMax ?? 0, n] })),
  dh({ id: 'tim-cd-sao', nhom: 'tim-the', chinhPhuc: { timCD: true }, tienDo: (t) => [t.timCDSao ?? 0, 90] }),

  // --- theme ---
  ...THEME_DH.map((id) => dh({
    id: `theme-${id}`, k: 'theme', p: () => ({ theme: tenTheme(id) }), nhom: 'theme', chinhPhuc: { cells: 16, theme: id }
  })),

  // --- chuyên cần ---
  ...DAY_CHUOI.map((n) => dh({
    id: n === 3 || n === 7 || n === 30 ? `days-${n}` : bacTheoMoc(`days-${n}`, 'days', n), k: 'days', p: () => ({ n }),
    nhom: 'chuyen-can', chinhPhuc: { cells: BAN_VUA }, tienDo: (t) => [t.chuoiNgay, n]
  })),
  // Tổng số NGÀY có chơi (không cần liền) + tổng số ván đã chơi — người chơi lâu năm luôn còn mốc kế tiếp
  ...DAY_SO_NGAY.map((n) => dh({
    id: bacTheoMoc(`so-ngay-${n}`, 'so-ngay', n), k: 'so-ngay', p: () => ({ n: soDu(n) }), nhom: 'chuyen-can',
    chinhPhuc: { cells: BAN_VUA }, tienDo: (t) => [t.soNgay, n]
  })),
  ...DAY_SO_VAN.map((n) => dh({
    id: bacTheoMoc(`so-van-${n}`, 'so-van', n), k: 'so-van', p: () => ({ n: soDu(n) }), nhom: 'chuyen-can',
    chinhPhuc: { cells: BAN_VUA }, tienDo: (t) => [t.soVan, n]
  })),

  // --- bí mật: không có nút chinh phục, tên ẩn tới khi đạt ---
  dh({ id: 'giay-cuoi', nhom: 'bi-mat', biMat: true }),
  dh({ id: 'cu-dem', nhom: 'bi-mat', biMat: true }),
  dh({ id: 'binh-minh', nhom: 'bi-mat', biMat: true }),
  dh({ id: 'kien-tri', nhom: 'bi-mat', biMat: true }),
  dh({ id: 'ngang-tai', nhom: 'bi-mat', biMat: true })
];

/**
 * Danh hiệu ĐANG ẨN — của theme premium khi chưa bật bán (`banPremium`). App đặt
 * sau khi nạp theme. Mọi chỗ ĐẾM/BÀY danh hiệu đọc `dsHien`, không đọc thẳng
 * ACHIEVEMENTS: không thì "x/127" đếm cả thứ người chơi không bao giờ thấy.
 */
export const dhAn = ref<ReadonlySet<string>>(new Set());
export const dsHien = computed(() => chenMocDong(ACHIEVEMENTS.filter((a) => !dhAn.value.has(a.id)), daCo.value));

/**
 * BẬC HUY HIỆU theo độ khó: Đồng · Bạc · Vàng · Bí mật. Một chỗ quyết định,
 * suy từ id, để thêm danh hiệu mới không phải nhớ khai bậc.
 */
const VANG = new Set(['board-72', 'board-88', 'combo-12', 'hell-mode', 'bot-divine', 'divine-56', 'divine-88',
  'wins-500', 'score-10m', `campaign-${CAMPAIGN_LEVELS}`, `campaign-${MAN_GOC}`, 'campaign-70', 'campaign-75', 'campaign-80', 'campaign-85', 'huyen-thoai', 'than-thoai', 'stars3-50', 'online-50', 'days-30',
  'perfect-42', 'perfect-56', 'perfect-72', 'perfect-88', 'tim-10-7', 'tim-may-insane', 'tim-may-divine', 'tim-cd-30', 'tim-cd-sao']);
const BAC = new Set(['board-36', 'board-42', 'board-56', 'combo-8', 'combo-10', 'iron-man', 'time-rush', 'shuffle-master',
  'bot-hard', 'bot-insane', 'bot-wins-10', 'wins-50', 'wins-100', 'score-100k', 'score-1m',
  'campaign-25', 'campaign-30', 'campaign-35', 'campaign-40', 'campaign-45', 'campaign-50', 'campaign-55', 'stars3-10', 'stars3-25',
  'online-10', 'online-big', 'days-7', 'perfect-20', 'perfect-24', 'perfect-30', 'perfect-36', 'lightspeed',
  'tim-10-6', 'tim-nhanh', 'tim-phan-xa', 'tim-may-hard', 'tim-cd-20']);
export function bacCua(a: Achievement): BacDanhHieu {
  if (a.biMat) return 'bi-mat';
  if (VANG.has(a.id)) return 'vang';
  if (BAC.has(a.id)) return 'bac';
  return BAC_DAY.get(a.id) ?? 'dong';
}
for (const a of ACHIEVEMENTS) a.bac = bacCua(a);

/*
 * MỐC ĐỘNG (28.11.2026, chủ dự án: "mốc động… cứ thêm 100.000 điểm, 100.000 xu là có thêm danh hiệu" — mỗi bước MỘT Ô RIÊNG).
 * Mỗi dãy có bước; mọi bội số của bước là một danh hiệu, KHÔNG có trần. Id `<tiền tố>-<giá trị>` (cùng kiểu mốc cố định mới →
 * server, đồng bộ tài khoản không phải đổi). Giá trị trùng mốc cố định (100k, 500k, 1tr…) thì dùng mốc cố định.
 * Bảng danh hiệu bày: mọi ô động ĐÃ CÓ + MỘT ô kế tiếp (đang chạy tiến độ), xếp xen theo giá trị với mốc cố định cùng dãy.
 */
interface DayDong {
  tienTo: string; buoc: number; lay: (t: ThongKe) => number; nhom: NhomId; k: string; nguong: keyof typeof NGUONG;
  chinhPhuc: ChinhPhuc; p: (n: number) => ThamSoDh;
}
const DAY_DONG: readonly DayDong[] = [
  { tienTo: 'score', buoc: 100_000, lay: (t) => t.totalScore, nhom: 'diem', k: 'score', nguong: 'score', chinhPhuc: { cells: 36 }, p: (n) => ({ n: soGon(n), so: soDu(n) }) },
  { tienTo: 'wins', buoc: 100, lay: (t) => t.wins, nhom: 'thang', k: 'wins', nguong: 'wins', chinhPhuc: { cells: BAN_VUA }, p: (n) => ({ n: soDu(n) }) },
  { tienTo: 'online', buoc: 25, lay: (t) => t.onlineWins, nhom: 'online', k: 'online-n', nguong: 'online', chinhPhuc: { online: true }, p: (n) => ({ n: soDu(n) }) },
  { tienTo: 'bot-wins', buoc: 25, lay: (t) => t.botWins, nhom: 'may', k: 'bot-wins-n', nguong: 'bot-wins', chinhPhuc: { cells: BAN_VUA, bot: 'normal' }, p: (n) => ({ n: soDu(n) }) },
  { tienTo: 'hoan-hao', buoc: 25, lay: (t) => t.hoanHao, nhom: 'hoan-hao', k: 'hoan-hao-n', nguong: 'hoan-hao', chinhPhuc: { cells: 12 }, p: (n) => ({ n: soDu(n) }) },
  { tienTo: 'so-ngay', buoc: 30, lay: (t) => t.soNgay, nhom: 'chuyen-can', k: 'so-ngay', nguong: 'so-ngay', chinhPhuc: { cells: BAN_VUA }, p: (n) => ({ n: soDu(n) }) },
  { tienTo: 'so-van', buoc: 250, lay: (t) => t.soVan, nhom: 'chuyen-can', k: 'so-van', nguong: 'so-van', chinhPhuc: { cells: BAN_VUA }, p: (n) => ({ n: soDu(n) }) },
  { tienTo: 'tim-dung', buoc: 1000, lay: (t) => t.timDung, nhom: 'tim-the', k: 'tim-dung', nguong: 'tim-dung', chinhPhuc: { timThe: { doiThu: 'mot' } }, p: (n) => ({ n: soDu(n) }) },
  { tienTo: 'tim-van', buoc: 250, lay: (t) => t.timVan, nhom: 'tim-the', k: 'tim-van', nguong: 'tim-van', chinhPhuc: { timThe: { doiThu: 'mot' } }, p: (n) => ({ n: soDu(n) }) },
  { tienTo: 'tim-online', buoc: 25, lay: (t) => t.timOnline, nhom: 'tim-the', k: 'tim-online', nguong: 'tim-online', chinhPhuc: { online: true }, p: (n) => ({ n: soDu(n) }) }
];
/** Giá trị của một mốc CỐ ĐỊNH thuộc dãy động (để biết trùng và xếp xen). */
const CO_DINH = new Map<string, { day: DayDong; n: number }>();
for (const a of ACHIEVEMENTS) {
  for (const d of DAY_DONG) {
    const m = a.id.match(new RegExp(`^${d.tienTo}-(\\d+|10k|100k|1m|10m)$`));
    if (!m) continue;
    const ma: Record<string, number> = { '10k': 10_000, '100k': 100_000, '1m': 1_000_000, '10m': 10_000_000 };
    const n = d.tienTo === 'score' && ma[m[1]!] ? ma[m[1]!]! : Number(m[1]);
    CO_DINH.set(a.id, { day: d, n });
  }
}
const giaCoDinh = (d: DayDong): Set<number> => new Set([...CO_DINH.values()].filter((v) => v.day === d).map((v) => v.n));
const GIA_CO_DINH = new Map(DAY_DONG.map((d) => [d.tienTo, giaCoDinh(d)]));
const BO_DEM_DONG = new Map<string, Achievement>();
/** Danh hiệu động theo id (`score-1100000`), hoặc undefined nếu id không thuộc dãy động hợp lệ. */
export function mocDong(id: string): Achievement | undefined {
  const co = BO_DEM_DONG.get(id);
  if (co) return co;
  for (const d of DAY_DONG) {
    const m = id.match(new RegExp(`^${d.tienTo}-(\\d+)$`));
    if (!m) continue;
    const n = Number(m[1]);
    if (!(n > 0) || n % d.buoc !== 0 || GIA_CO_DINH.get(d.tienTo)!.has(n)) return undefined;
    const a = dh({ id: bacTheoMoc(id, d.nguong, n), k: d.k, p: () => d.p(n), nhom: d.nhom, chinhPhuc: d.chinhPhuc, tienDo: (t) => [d.lay(t), n] });
    a.bac = bacCua(a);
    BO_DEM_DONG.set(id, a);
    return a;
  }
  return undefined;
}
/** Mọi mốc động đã đạt theo số liệu (quét bội số của bước tới con số hiện tại). */
function mocDongDat(tk: ThongKe): string[] {
  const out: string[] = [];
  for (const d of DAY_DONG) {
    const toi = Math.min(d.lay(tk), d.buoc * 5000);   // chặn vòng lặp nếu số liệu hỏng
    for (let n = d.buoc; n <= toi; n += d.buoc) if (!GIA_CO_DINH.get(d.tienTo)!.has(n)) out.push(`${d.tienTo}-${n}`);
  }
  return out;
}
/** Danh sách bày: mốc cố định + mốc động đã có + MỘT mốc động kế tiếp mỗi dãy, xếp xen theo giá trị trong khối của dãy. */
function chenMocDong(ds: Achievement[], co: readonly string[]): Achievement[] {
  const out = [...ds];
  for (const d of DAY_DONG) {
    // `mocDong` chỉ trả mốc động hợp lệ (đúng bước, không trùng mốc cố định); `bot-wins-…` không lọt vào dãy `wins` vì khớp từ đầu id
    const coDong = co.map(mocDong).filter((a): a is Achievement => !!a && a.id.startsWith(`${d.tienTo}-`));
    const gia = (a: Achievement): number => Number(a.id.slice(d.tienTo.length + 1));
    const max = coDong.reduce((m, a) => Math.max(m, gia(a)), 0);
    let ke = max + d.buoc;
    while (GIA_CO_DINH.get(d.tienTo)!.has(ke)) ke += d.buoc;
    const keTiep = mocDong(`${d.tienTo}-${ke}`);
    const dong = [...coDong, ...(keTiep && !co.includes(keTiep.id) ? [keTiep] : [])];
    if (!dong.length) continue;
    // Khối mốc cố định của dãy (liền nhau trong ACHIEVEMENTS) → trộn rồi đặt lại đúng chỗ
    const viTri = out.map((a, i) => (CO_DINH.get(a.id)?.day === d ? i : -1)).filter((i) => i >= 0);
    if (!viTri.length) { out.push(...dong); continue; }
    const giaCua = (a: Achievement): number => CO_DINH.get(a.id)?.n ?? gia(a);
    const khoi = [...viTri.map((i) => out[i]!), ...dong].sort((a, b) => giaCua(a) - giaCua(b));
    out.splice(viTri[0]!, viTri.length, ...khoi);
  }
  return out;
}

export interface AchievementContext {
  summary: Summary;
  mode: string;
  cells: number;
  /** Số lần lật sai của người chơi; online không biết → bỏ qua phần cần nó. */
  misses?: number;
  livesLeft?: number;
  levelId?: number;
  /** Luật thật của bàn vừa chơi, đọc từ config chứ không từ tên chế độ. */
  lives: number | null;
  peekMs: number;
  /** Năm tuỳ chọn của bàn (ngoài Chiến dịch); null nếu không có. */
  options?: BoardOptions | null;
  /** Đấu máy: mức máy. */
  botLevel?: BotLevel | null;
  /** Ván online, kèm số người. */
  online?: boolean;
  soNguoi?: number;
  /**
   * KẾT CỤC CỦA TÔI. `summary.status === 'won'` chỉ là "bàn đã sạch" — thua
   * máy vẫn 'won' (xem CLAUDE.md). Có `ketQua` thì xét theo nó.
   */
  ketQua?: 'thang' | 'thua' | 'hoa';
  /** Theme của bàn — chỉ tính danh hiệu theme khi bàn dùng ĐÚNG MỘT theme. */
  themeIds?: readonly string[];
  /** Giới hạn thời gian ván (giây), null là không có đồng hồ. */
  timeLimit?: number | null;
  /** Giờ địa phương lúc kết thúc (0..23). */
  gio?: number;
  /** Số liệu tích luỹ SAU khi đã cộng ván này. */
  thongKe?: ThongKe;
}

/** Danh hiệu đếm đạt được từ số liệu tích luỹ — chạy được cả ngoài ván. */
export function xetThongKe(tk: ThongKe): string[] {
  return [
    ...ACHIEVEMENTS.filter((a) => a.tienDo && (() => { const [c, n] = a.tienDo!(tk); return c >= n; })()).map((a) => a.id),
    ...mocDongDat(tk)
  ];
}

/** Xét thành tích đạt được sau một ván. */
export function earned(ctx: AchievementContext): string[] {
  const { summary: s, mode, cells } = ctx;
  const out: string[] = ctx.thongKe ? xetThongKe(ctx.thongKe) : [];
  const ketQua = ctx.ketQua ?? (s.status === 'won' ? 'thang' : 'thua');
  if (ketQua === 'hoa') out.push('ngang-tai');
  if (ketQua !== 'thang') return out;

  out.push('first-win');
  if (ctx.misses === 0) out.push('flawless');
  if (cells === 16 && s.seconds < 30) out.push('lightspeed');
  if (s.bestStreak >= 6) out.push('combo-master');
  if (s.bestStreak >= 8) out.push('combo-8');
  if (s.bestStreak >= 10) out.push('combo-10');
  if (s.bestStreak >= 12) out.push('combo-12');
  // Thắng bàn lớn hơn KHÔNG tự mở danh hiệu bàn nhỏ: mỗi cỡ là một lần chinh phục
  if (CO_BAN.includes(cells)) {
    out.push(`board-${cells}`);
    if (ctx.misses === 0) out.push(`perfect-${cells}`);
  }
  // So với `lives` ban đầu chứ không so với hằng số: số mạng tuỳ cỡ bàn.
  if (ctx.lives != null && ctx.lives > 0 && ctx.livesLeft != null && ctx.livesLeft >= ctx.lives) out.push('survivor');
  if (ctx.peekMs > 0) out.push('blind-seer');
  const o = ctx.options;
  if (o) {
    if (o.time >= 3) out.push('time-rush');
    if (o.shuffle >= 3) out.push('shuffle-master');
    if (o.special >= 2) out.push('special-win');
    if (o.time >= 2 && o.lives >= 2 && o.peek >= 2 && o.shuffle >= 2 && o.special >= 2) out.push('iron-man');
    if (o.time >= 3 && o.lives >= 3 && o.peek >= 3 && o.shuffle >= 3 && o.special >= 3) out.push('hell-mode');
  }
  const bot = ctx.botLevel;
  if (bot) {
    const thu = ['easy', 'normal', 'hard', 'insane', 'divine'].indexOf(bot);
    if (thu >= 1) out.push('bot-normal');
    if (thu >= 2) out.push('bot-hard');
    if (thu >= 3) out.push('bot-insane');
    if (thu >= 4) {
      out.push('bot-divine');
      if (cells >= 56) out.push('divine-56');
      if (cells >= 88) out.push('divine-88');
    }
  }
  if (ctx.online) {
    out.push('online-win');
    if ((ctx.soNguoi ?? 0) >= 5) out.push('online-big');
  }
  if (ctx.themeIds?.length === 1 && cells >= 16) out.push(`theme-${ctx.themeIds[0]}`);
  if (mode === 'campaign' && s.stars === 3) out.push('three-star');
  // Bí mật
  if (ctx.timeLimit && ctx.timeLimit - s.seconds <= 3) out.push('giay-cuoi');
  if (ctx.gio != null && ctx.gio >= 0 && ctx.gio < 4) out.push('cu-dem');
  if (ctx.gio === 5 || ctx.gio === 6) out.push('binh-minh');
  if ((ctx.misses ?? 0) >= 20) out.push('kien-tri');
  return [...new Set(out)];
}

/** Kết quả một ván Tìm Thẻ — đủ để xét danh hiệu nhóm Tìm Thẻ. */
export interface VanTim {
  soThe: number; doKho: TimTheDoKho; dung: number; soLuot: number;
  /** 'mot' = chơi một mình; mức máy = đấu máy. Online: không có. */
  doiThu?: 'mot' | BotLevel;
  ketQua: 'xong' | 'thang' | 'thua' | 'hoa';
  online?: boolean;
  /** Lượt chọn đúng nhanh nhất (ms), null nếu không có. Online chưa có số này. */
  nhanhNhatMs?: number | null;
  /** Số liệu tích luỹ SAU khi đã cộng ván này. */
  thongKe: ThongKe;
}
/** Danh hiệu đạt sau một ván Tìm Thẻ (theo ván + đếm dồn). Phải chọn đúng ít nhất 1 lượt mới tính là đã chơi. */
export function earnedTim(v: VanTim): string[] {
  const out = xetThongKe(v.thongKe);
  if (v.dung < 1) return [...new Set(out)];
  out.push('tim-dau');
  const het = v.dung >= v.soLuot && v.soLuot >= 5;
  if (het && (TIM_CO_BAN as readonly number[]).includes(v.soThe)) out.push(`tim-10-${v.soThe}`);
  if (het && v.doKho === 'kho' && v.soThe >= 5) out.push('tim-nhanh');
  if (v.nhanhNhatMs != null && v.nhanhNhatMs > 0 && v.nhanhNhatMs < 1000) out.push('tim-phan-xa');
  if (v.ketQua === 'thang' && !v.online && v.soThe >= 5) {
    const thu = ['easy', 'normal', 'hard', 'insane', 'divine'].indexOf(v.doiThu ?? '');
    if (thu >= 2) out.push('tim-may-hard');
    if (thu >= 3) out.push('tim-may-insane');
    if (thu >= 4) out.push('tim-may-divine');
  }
  return [...new Set(out)];
}

export const byId = (id: string): Achievement | undefined => ACHIEVEMENTS.find((a) => a.id === id) ?? mocDong(id);

/** Cấp (level) đầu tiên của cỡ bàn có `cells` thẻ — để mở bàn đúng cỡ. */
export function levelChoCells(cells: number): number {
  return BOARD_SIZES.find((b) => b.cols * b.rows === cells)?.level ?? 1;
}

/* ---------- trạng thái dùng chung: đã có gì, vừa mở gì ---------- */

const ID_SO = new Set(ACHIEVEMENTS.map((a) => a.id));
const docDaCo = (): string[] => store.achievements().filter((id) => ID_SO.has(id) || !!mocDong(id));

/** Danh hiệu đã có (chỉ id có trong sổ) — reactive, cho viên 🏅 và các màn. */
export const daCo = ref<string[]>(docDaCo());
/** Hàng đợi danh hiệu vừa mở, để `MoKhoaFx` khoe từng cái. `luc`: không khoe
 *  trước mốc này (performance.now) — để cảnh kết ván chạy xong đã. */
export const vuaMo = ref<{ id: string; key: number; luc: number }[]>([]);
let khoa = 0;
/** Số huy hiệu ĐANG bay (0/1). Viên 🏅 trừ cả hàng đợi lẫn cái đang bay, nên
 *  số trên viên chỉ nhích lên ĐÚNG LÚC huy hiệu chạm vào nó. */
export const dangKhoe = ref(0);

/**
 * CỬA DUY NHẤT để mở danh hiệu (thay vì gọi thẳng store). Trả về id MỚI.
 * `im`: đồng bộ từ tài khoản thì không khoe — người chơi không vừa làm gì.
 */
export function moKhoa(ids: string[], { im = false, treMs = 0 } = {}): string[] {
  // Tài khoản trên server có thể còn danh hiệu theme cũ (trước 04.11.2026): đổi trước rồi mới lọc
  const moi = store.unlockAchievements(ids.map(doiDanhHieu).filter((id) => ID_SO.has(id)));
  daCo.value = docDaCo();
  if (!im) {
    const luc = (typeof performance === 'undefined' ? 0 : performance.now()) + treMs;
    // Bậc cao khoe TRƯỚC: một ván mở năm danh hiệu thì cái đáng giá nhất không bị chôn cuối hàng
    const thu = { 'bi-mat': 0, vang: 1, bac: 2, dong: 3 } as const;
    const xep = [...moi].sort((a, b) => thu[byId(a)?.bac ?? 'dong'] - thu[byId(b)?.bac ?? 'dong']);
    vuaMo.value = [...vuaMo.value, ...xep.map((id) => ({ id, key: ++khoa, luc }))];
  }
  return moi;
}

/** Đọc lại sau khi thứ khác ghi thẳng vào store (đồng bộ tài khoản). */
export function napLaiDaCo(): void { daCo.value = docDaCo(); }

/**
 * Số liệu tích luỹ hiện tại. `serverWins`: số ván thắng của tài khoản — lấy MAX
 * với bộ đếm máy để đăng nhập hai máy không thấy hai con số khác nhau.
 */
export function thongKeHienTai(serverWins = 0): ThongKe {
  const b = store.boDem();
  const cd = Object.entries(store.progress('campaign'));
  const timCD = store.timCD();
  return {
    wins: Math.max(b.wins, serverWins),
    botWins: b.botWins,
    onlineWins: b.onlineWins,
    totalScore: store.totalScore(),
    chuoiNgay: b.chuoiMax,
    campaignMax: cd.filter(([, v]) => v.stars > 0).reduce((m, [k]) => Math.max(m, Number(k) || 0), 0),
    stars3: cd.filter(([, v]) => v.stars >= 3).length,
    htSao3: cd.filter(([k, v]) => Number(k) > MAN_GOC && Number(k) < MAN_THAN_THOAI && v.stars >= 3).length,
    ttSao3: cd.filter(([k, v]) => Number(k) >= MAN_THAN_THOAI && v.stars >= 3).length,
    hoanHao: b.hoanHao ?? 0,
    soNgay: Math.max(b.soNgay ?? 0, b.chuoiMax),
    soVan: b.van ?? 0,
    timVan: b.timVan ?? 0,
    timDung: b.timDung ?? 0,
    timOnline: b.timOnline ?? 0,
    timCDMax: Object.entries(timCD).filter(([, v]) => v.stars > 0).reduce((m, [k]) => Math.max(m, Number(k) || 0), 0),
    timCDSao: tongSaoTim(timCD)
  };
}

/**
 * GỢI Ý danh hiệu kế tiếp cho bảng kết quả: danh hiệu ĐẾM nào đã đi được ≥ nửa
 * đường thì ưu tiên (gần đích kéo mạnh nhất), không có thì cái đầu tiên chưa có
 * theo thứ tự nhóm (nhóm dễ đứng trước). Bỏ bí mật, bỏ theme còn khoá.
 */
export function goiY(co: ReadonlySet<string>, tk: ThongKe, themeKhoa: ReadonlySet<string> = new Set()): Achievement | null {
  const ung = ACHIEVEMENTS.filter((a) => !co.has(a.id) && !a.biMat && a.chinhPhuc
    && !(a.chinhPhuc.theme && themeKhoa.has(a.chinhPhuc.theme))
    // Online rời khỏi bàn đang chơi — không đưa vào lời mời "chơi tiếp"
    && !a.chinhPhuc.online
    // Chuỗi ngày không chinh phục được NGAY — chơi thêm ván hôm nay không nhích
    // tiến độ, mà "3 ngày liền" từng chiếm chỗ gợi ý vì đã đạt 2/3 (bị báo).
    && a.nhom !== 'chuyen-can');
  const gan = ung
    .filter((a) => a.tienDo)
    .map((a) => { const [c, n] = a.tienDo!(tk); return { a, r: c / n }; })
    .filter((x) => x.r >= 0.5 && x.r < 1)
    .sort((x, y) => y.r - x.r)[0];
  if (gan) return gan.a;
  const thuTu = NHOM.map((n) => n.id);
  return [...ung].sort((x, y) => thuTu.indexOf(x.nhom) - thuTu.indexOf(y.nhom))[0] ?? null;
}

/**
 * ICON TRÊN HUY HIỆU (lá bài danh hiệu, mockup B+ đã duyệt 13.10.2026). Một chỗ,
 * suy từ id như `bacCua()`, để thêm danh hiệu không phải nhớ khai icon.
 * `so` = icon là CON SỐ (cỡ bàn) — vẽ bằng chữ đậm thay cho emoji; `goc` = dấu
 * nhỏ ở góc để phân biệt hai danh hiệu cùng số (Bàn 12 thẻ vs Hoàn hảo 12 thẻ).
 */
export interface IconHuyHieu { chu: string; so?: boolean; goc?: string }
const ICON_THEME: Record<string, string> = {
  animals: '🐶', ocean: '🐳', nature: '🌸', seasons: '⛄', food: '🍔', letters: '🔤',
  smileys: '😀', games: '⚽', objects: '💡', travel: '🚗', festive: '🎉', flags: '🇻🇳'
};
const ICON_ID: Record<string, string> = {
  'first-win': '🥇', flawless: '💎', lightspeed: '⚡',
  survivor: '❤️', 'blind-seer': '👁️', 'time-rush': '⏱️', 'shuffle-master': '🔀', 'special-win': '🃏',
  'iron-man': '🛡️', 'hell-mode': '😈',
  'bot-normal': '🐥', 'bot-hard': '🐆', 'bot-insane': '🐯', 'bot-divine': '🐉', 'divine-56': '🐉', 'divine-88': '🐉',
  'bot-wins-10': '🤖', [`campaign-${CAMPAIGN_LEVELS}`]: '👑', 'huyen-thoai': '🐲', 'than-thoai': '🔱', 'three-star': '🌟', 'online-win': '🌐', 'online-big': '👥',
  'giay-cuoi': '⏳', 'cu-dem': '🦉', 'binh-minh': '🌅', 'kien-tri': '🐢', 'ngang-tai': '🤝'
};
export function iconCua(a: Achievement): IconHuyHieu {
  const so = a.id.match(/^(board|perfect)-(\d+)$/);
  if (so) return { chu: so[2]!, so: true, goc: so[1] === 'perfect' ? '💎' : undefined };
  if (ICON_ID[a.id]) return { chu: ICON_ID[a.id]!, goc: a.id === 'divine-56' ? '56' : a.id === 'divine-88' ? '88' : undefined };
  if (a.id.startsWith('theme-')) return { chu: ICON_THEME[a.id.slice(6)] ?? '🎨' };
  if (a.id.startsWith('combo')) return { chu: '🃏' };   // lá bài thay lửa — chuỗi ghép báo bằng lá bài (04.12.2026)
  if (a.id.startsWith('wins-')) return { chu: '🏆' };
  if (a.id.startsWith('score-')) return { chu: '⭐' };
  if (a.id.startsWith('campaign-')) return { chu: '🗺️' };
  if (a.id.startsWith('stars3-')) return { chu: '🌟' };
  if (a.id.startsWith('online-')) return { chu: '🌐' };
  if (a.id.startsWith('days-')) return { chu: '📅' };
  // Mốc dày 28.11.2026 — mỗi dãy một hình, không dùng chung huy chương mặc định
  if (a.id.startsWith('bot-wins-')) return { chu: '🤖' };
  if (a.id.startsWith('hoan-hao-')) return { chu: '✨' };
  if (a.id.startsWith('so-ngay-')) return { chu: '🗓️' };
  if (a.id.startsWith('so-van-')) return { chu: '🎴' };
  // Tìm Thẻ (đợt 2)
  const tim10 = a.id.match(/^tim-10-(\d)$/);
  if (tim10) return { chu: tim10[1]!, so: true, goc: '🎯' };
  if (a.id === 'tim-dau') return { chu: '👀' };
  if (a.id === 'tim-nhanh') return { chu: '💨' };
  if (a.id === 'tim-phan-xa') return { chu: '🐇' };
  if (a.id === 'tim-may-hard') return { chu: '🐆', goc: '🔍' };
  if (a.id === 'tim-may-insane') return { chu: '🐯', goc: '🔍' };
  if (a.id === 'tim-may-divine') return { chu: '🐉', goc: '🔍' };
  if (a.id.startsWith('tim-dung-')) return { chu: '🔍' };
  if (a.id.startsWith('tim-van-')) return { chu: '🃏' };
  if (a.id.startsWith('tim-online-')) return { chu: '🎖️' };
  if (a.id === 'tim-cd-sao') return { chu: '🌟' };
  if (a.id.startsWith('tim-cd-')) return { chu: a.id.slice(7), so: true, goc: '🗺️' };
  return { chu: '🏅' };
}
