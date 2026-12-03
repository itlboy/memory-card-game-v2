import { nhomLa } from '@/lib/thu-nghiem-la';
import { laMay } from '@/lib/giao-dien-may';
import { computed, onBeforeUnmount, onMounted, ref, watch, type Ref } from 'vue';

/**
 * Đo chỗ trống THẬT của bàn thẻ rồi tính cỡ lá bài — dùng chung cho màn chơi
 * đơn và màn chơi online.
 *
 * Vì sao phải chung: màn online từng tự tính bằng hằng số ước lượng
 * `100dvh - 300px`, đoán chiều cao của thanh HUD và bảng người chơi. Con số đó
 * sai ngay khi bố cục đổi, và nó KHÔNG biết gì về khoảng tỷ lệ lá bài — nên sau
 * khi cỡ bàn và trần tỷ lệ đổi, bàn online lệch hẳn so với bàn chơi đơn dù cùng
 * một cấp.
 */

/** Thẻ không được gầy hơn mức này. 0,58 là tỉ lệ lá tarot — vẫn ra dáng lá bài,
 *  mà lấp được phần chiều cao dư của lưới vuông trên màn dọc. */
export const MIN_ASPECT = 0.58;
/**
 * TRẦN TỈ LỆ: thẻ được phép nở ngang tới 1,25 (dáng 5:4) — cho MỌI cỡ bàn.
 *
 * Lịch sử, vì con số này đã đổi ba lần và lần nào cũng do người chơi báo:
 *  · 3:4 (dáng lá bài chuẩn): bàn hẹp-cao bị chặn chiều cao trước, bề rộng
 *    thừa thành hai dải trống — iPhone SE bàn 2×4 hở 160px, gần nửa bề rộng.
 *  · 1,0 (vuông) cho bàn nhỏ, 1,25 cho bàn ≥42 thẻ: bàn lớn lá chỉ 28–48px,
 *    dáng thẻ không đọc được mà mỗi px bề rộng đều quý, và nới trần ở đó còn
 *    cứu ngưỡng chạm (42 thẻ trên SE: 38,8px → 48,6px).
 *  · 1,25 cho tất cả (06.10.2026): chủ dự án gửi ảnh bàn 24 thẻ ĐẤU MÁY trên
 *    iPhone 15 Pro Max — lá vuông 81px, hở 25px mỗi bên. Tính trên khung đấu
 *    máy 406×490: 2×3 lấp 80%, 3×4 90%, 4×6 80%, cả ba KẸT Ở TRẦN VUÔNG (tỉ lệ
 *    cần: 1,26 / 1,11 / 1,27). Chơi một mình không hở vì không có dải người
 *    chơi (+55px chiều cao) — đúng nhận xét của người chơi. Lá 4×6 sau sửa đo
 *    được 97×85, vẫn là lá bài chứ không phải thanh ngang.
 *
 * Cái "bàn 2×3 trên SE cần 1,75 mới lấp hết" vẫn đúng: lưới quá "béo" so với
 * khung thì không lấp được, không phải lỗi — test chỉ đòi lấp hết KHI tỉ lệ
 * chưa chạm trần.
 */
export const MAX_ASPECT = 1.25;
/* Hai trần nay BẰNG NHAU; giữ hàm `tranTyLe` để chỗ gọi và test không đổi, và
   lúc nào muốn tách lại hai bậc thì chỉ sửa đúng một dòng. */
export const MAX_ASPECT_BAN_LON = 1.25;
export const NGUONG_BAN_LON = 42;
export const tranTyLe = (cols: number, rows: number): number =>
  cols * rows >= NGUONG_BAN_LON ? MAX_ASPECT_BAN_LON : MAX_ASPECT;

/**
 * Phần tính thuần, tách ra để test được mà không cần dựng component.
 * @returns tỷ lệ lá bài và bề rộng bàn (px)
 */
export function gapFor(availW: number): number {
  return availW < 420 ? 6 : 8;
}

/**
 * Lá "thạch" (thử nghiệm A/B, lib/thu-nghiem-la): khe THEO CỠ LÁ, ~14% bề rộng lá, kẹp 5–16px. Bản 1.11.41–43 cố
 * định 12px → bàn 4×4 thoáng nhưng bàn 88 lá (lá ~40px) thưa hẳn (chủ dự án 02.12.2026: "88 thẻ lá bài lại thưa quá").
 */
export function khe(availW: number, cols: number): number {
  const goc = gapFor(availW);
  if (nhomLa.value !== 'thach') return goc;
  const laW = (availW - goc * (cols - 1)) / cols;
  return Math.round(Math.min(16, Math.max(5, laW * 0.14)));
}

/**
 * GIAO DIỆN MÁY TÍNH (03.12.2026, chủ dự án: "tại sao có màn chơi ở giữa có cái lại ngang?"): màn máy tính rộng nên lá hay
 * chạm trần 1,25 → thẻ NẰM NGANG ở cửa sổ này, đứng ở cửa sổ khác. Máy tính không thiếu chỗ chạm như điện thoại → giữ dáng
 * lá bài ĐỨNG (trần 0,8); bàn tự xoay hàng ↔ cột (nenXoay) để lá to nhất. Điện thoại không truyền `tran` → y như cũ.
 */
export const TRAN_MAY_TINH = 0.8;

export function computeFit(
  availW: number, availH: number, cols: number, rows: number, tran?: number
): { aspect: number; width: number; height: number; gap: number; rowGap: number } {
  const gap = khe(availW, cols);
  const cellW = (availW - gap * (cols - 1)) / cols;
  const cellH = (availH - gap * (rows - 1)) / rows;
  // Ưu tiên lấp cả hai chiều; kẹp trong khoảng dáng thẻ chấp nhận được
  const aspect = Math.min(tran ?? tranTyLe(cols, rows), Math.max(MIN_ASPECT, cellW / cellH));
  const cardH = Math.min(cellH, cellW / aspect);
  /* KHE HÀNG GIÃN THEO CHỖ DƯ (01.12.2026, chủ dự án: "bàn 2 hàng hai hàng sát nhau, trên dưới thừa nhiều chỗ").
     Lá bị bề NGANG giới hạn (dáng đã kẹp MAX_ASPECT) thì chiều dọc còn dư: chia đều dư đó cho các khe giữa hàng
     và hai mép (rows + 1 phần), trần 30% chiều cao lá để bàn không loãng. Lá giữ nguyên cỡ. */
  const du = rows > 1 ? Math.max(0, availH - (cardH * rows + gap * (rows - 1))) : 0;
  const rowGap = Math.floor(gap + Math.min(du / (rows + 1), cardH * 0.3));
  return {
    aspect, gap, rowGap,
    width: Math.floor(cardH * aspect * cols + gap * (cols - 1)),
    /* Chiều cao ĐI THEO bề rộng, cùng một phép tính. Có nó thì bàn cao đúng cỡ
       thẻ đã chọn: còn dư chỗ thì để dư, chứ không kéo lá dài ra cho kín khung
       (đã xảy ra — máy tính bàn 16 thẻ ra lá cao ngoằng, khe 6px trông bé xíu). */
    height: Math.floor(cardH * rows + rowGap * (rows - 1))
  };
}

/**
 * XOAY BÀN KHI KHUNG NẰM NGANG (17.11.2026, iPhone Duo): màn trong của máy gập KHÔNG theo khoá xoay dọc
 * của app, nên bàn dọc (hàng > cột, vd 6×7, 8×11) hiện thành một cột hẹp giữa màn ngang, hai bên trống.
 * Thử hoán hàng ↔ cột; xoay khi lá to hơn RÕ RỆT (diện tích lá ≥ NGUONG_XOAY lần). Chỉ đổi CÁCH HIỂN
 * THỊ: thứ tự lá, ô trống, luật chơi giữ nguyên — BoardGrid đặt lá vào ô hoán vị (`grid-row/column`).
 * Màn dọc (điện thoại thường) không bao giờ thoả nên giữ y như cũ.
 */
export const NGUONG_XOAY = 1.15;
export function nenXoay(availW: number, availH: number, cols: number, rows: number, tran?: number): boolean {
  if (rows <= cols || availW <= availH) return false;
  const dienTich = (f: ReturnType<typeof computeFit>, c: number): number => {
    const w = (f.width - f.gap * (c - 1)) / c;
    return w * (w / f.aspect);
  };
  return dienTich(computeFit(availW, availH, rows, cols, tran), rows) >= dienTich(computeFit(availW, availH, cols, rows, tran), cols) * NGUONG_XOAY;
}

export interface BoardFit {
  /** Gắn vào phần tử bao bàn thẻ; đây là thứ được đo. */
  wrap: Ref<HTMLElement | null>;
  /** Biến CSS cho `.board`: `--card-ar`, `--fit` và `--card-gap`. */
  fitStyle: Ref<Record<string, string>>;
  /** Bàn đang hiển thị XOAY (hàng ↔ cột) — truyền cho BoardGrid. */
  xoay: Ref<boolean>;
}

/**
 * @param size Số cột và hàng hiện tại. Nhận hàm vì màn online lấy từ view của
 *   server và view đó thay đổi theo từng gói tin.
 */
export function useBoardFit(size: () => { cols: number; rows: number } | null): BoardFit {
  const wrap = ref<HTMLElement | null>(null);
  const cardAspect = ref(0.75);
  const boardWidth = ref<number | null>(null);
  const boardHeight = ref<number | null>(null);
  const boardGap = ref(8);
  const boardRowGap = ref(8);
  const xoay = ref(false);

  function measure(): void {
    const el = wrap.value;
    const s = size();
    if (!el || !s) return;
    const availW = el.clientWidth;
    const availH = el.clientHeight;
    if (!availW || !availH) return;
    // bàn lớn (≥ 42 lá) được vuông — lá đứng 0,8 ở bàn 88 chỉ còn ~47px
    const tran = laMay.value ? (s.cols * s.rows >= NGUONG_BAN_LON ? 1 : TRAN_MAY_TINH) : undefined;
    const x = nenXoay(availW, availH, s.cols, s.rows, tran);
    xoay.value = x;
    const fit = x ? computeFit(availW, availH, s.rows, s.cols, tran) : computeFit(availW, availH, s.cols, s.rows, tran);
    cardAspect.value = fit.aspect;
    boardWidth.value = fit.width;
    boardHeight.value = fit.height;
    boardGap.value = fit.gap;
    boardRowGap.value = fit.rowGap;
    // Máy tính: bề rộng bàn thật cho CSS ngoài .game (thanh emoji ở #app bám mép bàn — styles/may-tinh.css `--fit-ban`)
    if (laMay.value) document.documentElement.style.setProperty('--fit-ban', `${fit.width}px`);
  }

  let ro: ResizeObserver | undefined;
  onMounted(() => {
    measure();
    ro = new ResizeObserver(measure);
    if (wrap.value) ro.observe(wrap.value);
  });
  onBeforeUnmount(() => { ro?.disconnect(); document.documentElement.style.removeProperty('--fit-ban'); });
  // Đổi cấp là đổi cỡ bàn: phải đo lại, ResizeObserver không nổ nếu khung bao
  // giữ nguyên kích thước
  watch(() => { const s = size(); return s ? [s.cols, s.rows] : null; }, measure);
  watch(laMay, measure);

  const fitStyle = computed(() => ({
    '--card-ar': String(cardAspect.value),
    '--fit': boardWidth.value ? `${boardWidth.value}px` : '100%',
    /* Cặp với `--fit`: bàn cao đúng cỡ thẻ đã tính, và `.board` kẹp thêm
       `max-height: 100%` nên số đo có lệch cũng không tràn ra ngoài khung. */
    '--fit-h': boardHeight.value ? `${boardHeight.value}px` : '100%',
    /* Khe hở PHẢI do JS quyết định, không phải media query theo viewport: trên
       iPhone 15 Pro Max viewport 430px (CSS lấy 8px) mà khung bàn chỉ 406px
       (JS lấy 6px) — bàn 88 thẻ tính theo 6px rồi vẽ bằng 8px là tràn ra ngoài. */
    '--card-gap': `${boardGap.value}px`,
    '--card-row-gap': `${boardRowGap.value}px`
  }));

  return { wrap, fitStyle, xoay };
}
