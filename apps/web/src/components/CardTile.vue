<script setup lang="ts">
import { t } from '@/lib/i18n';
import type { Card } from '@mm/engine';
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import { DEAL_ANIM_MS, DEAL_SETTLE_MS } from '@/lib/timing';
import OptionIcon from './OptionIcon.vue';
import type { IconName } from './OptionIcon.vue';
import { anhDaSan, anhEmoji, laKyTuChu } from '@/lib/emoji';
import { dungLat3D } from '@/lib/lat-3d-bat';
import { sacLa } from '@/lib/thu-nghiem-la';

const props = defineProps<{
  card: Card;
  faceUp: boolean;
  matched: boolean;
  wrong: boolean;
  /** Đang được thẻ mắt thần / Peek hé mở, không phải do người chơi lật. */
  peeking: boolean;
  disabled: boolean;
  /** Chỗ CŨ của lá bài này so với chỗ mới, khi vừa bị thẻ tráo đổi hoán chỗ.
   *  Animation chạy từ đó về 0 nên mắt thấy nó bay sang chỗ mới. */
  swapFrom?: { dx: number; dy: number; sign: number };
  /** Đã bấm, đang chờ server xác nhận (ván online). */
  pending?: boolean;
  /**
   * Lá này VỪA ĐƯỢC MỞ (bởi bất kỳ ai), kèm số đếm để lặp lại hiệu ứng.
   *
   * Trên bàn lớn (56–88 thẻ) người chơi thường KHÔNG thấy đối thủ vừa mở lá
   * nào — đúng điều đã bị phản ánh. Nên lá vừa mở phát một quầng sáng cho cả
   * phòng thấy, không riêng người bấm.
   */
  vuaMo?: { key: number; cuaToi?: boolean } | null;
  /** Mặt sau của ván này, dạng `<hoạ tiết>.<bảng màu>` (ví dụ `xoay.cham`).
   *  Nhận cả sáu tên CŨ (`stars`…) vì server có thể gửi dạng đó cho client chưa
   *  khai `?bv=2`, và ván offline khôi phục từ sessionStorage của bản cũ cũng
   *  mang tên cũ — xem `lopMatSau`. */
  back: string;
  /** Cả bàn có bao nhiêu thẻ. Dùng để CẮT hiệu ứng trên bàn lớn — xem `banLon`. */
  cardCount?: number;
  /** Cỡ ảnh Noto 3D BoardGrid đo cho cả bàn (`chonCoAnh`) — lá nhỏ ảnh nhỏ. */
  coAnh?: number;
}>();

/** Máy không phải Apple vẽ emoji bằng SVG (nét ở mọi cỡ) — xem lib/emoji.ts. */
const anh = computed(() => anhEmoji(props.card.symbol, undefined, props.coAnh));
/*
 * ẢNH CHƯA VỀ THÌ HIỆN TẠM EMOJI CỦA MÁY, KHÔNG BAO GIỜ Ô TRẮNG (19.10.2026, chủ dự án: "người chơi online
 * trên web vẫn bị trắng khi bấm vào thẻ bài chưa tải"). Tải trước (`taiTruocAnh`) đã lo phần lớn, nhưng mạng
 * chập chờn / Safari giải mã chậm vẫn lọt — không tái hiện được trên máy đo (Chrome + WebKit, 4G giả lập,
 * bàn 24 và 88 thẻ đều tải sẵn), nên chặn ở chỗ VẼ: ký hiệu emoji của máy hiện ngay, ảnh 3D tải xong
 * (`@load`) thì thay vào; ảnh lỗi thì giữ emoji máy. Ảnh đã nằm trong bộ tải trước thì vẽ thẳng, không loé.
 */
const anhXong = ref(false);
watch(anh, (u) => { anhXong.value = anhDaSan(u); }, { immediate: true });
/** Ký hiệu là CHỮ/SỐ (theme Chữ & số) chứ không phải emoji → nét đậm, xem `.front.chu`. */
const laChu = computed(() => laKyTuChu(props.card.symbol));

const emit = defineEmits<{ flip: [index: number] }>();

/*
 * BÀN TO = KHÔNG XIN LỚP GPU RIÊNG NỮA.
 *
 * Người chơi báo ô trắng trơn CHỈ Ở BÀN TO (88 thẻ), và chỉ với lá ĐÃ TỪNG
 * NGỬA lúc nó úp lại — tức mặt sau không được VẼ, chứ trạng thái vẫn đúng.
 * `will-change: transform` là lời xin một lớp ghép riêng cho mỗi lá đang động;
 * ở bàn 88 thẻ, một nước đi của người cộng một nước của bot là hàng chục lá
 * cùng giữ lớp riêng suốt 2,2 giây lắc. iOS thả backing store khi thiếu bộ nhớ,
 * và chỗ bị thả hiện ra TRẮNG — đúng cảnh đã bị báo, đúng chỗ chỉ bàn to mới có.
 *
 * Chú thích ở `will-change` bên dưới đã nói trước điều này: "để thường trú thì
 * 88 lớp GPU nằm đó suốt ván, đổi lag thành tốn bộ nhớ, trên máy yếu còn tệ
 * hơn". Ở bàn to thì cái giá đó tới trước cái lợi, nên bỏ hẳn lời xin; cú lắc
 * vẫn chạy (đó là quyết định của chủ dự án, đừng cắt lại), chỉ là vẽ chung lớp.
 *
 * Ngưỡng 56 thẻ trùng với ngưỡng "bàn lớn" đã dùng ở những chỗ khác.
 */
const banLon = computed(() => (props.cardCount ?? 0) >= 56);

/**
 * Hai class của mặt sau, tách từ một id.
 *
 * Hoạ tiết và bảng màu là hai class riêng (`bk-ht-*` + `bk-mau-*`) nên 10 + 7
 * khối CSS phủ được 70 mặt sau — xem `styles/card-backs.css`.
 *
 * Ba đường vào phải chịu được, thiếu đường nào là mặt sau ra Ô TRẮNG TRƠN:
 *  - id mới `xoay.cham`;
 *  - sáu tên CŨ (`stars`…): server hạ về dạng đó cho client chưa khai `?bv=2`,
 *    và ván offline khôi phục từ sessionStorage của một bản cũ cũng mang tên cũ;
 *  - id LẠ hoặc rỗng (bản dựng lệch, dữ liệu hỏng) — rơi về `sao.tim`.
 */
const CU_SANG_MOI: Record<string, string> = {
  stars: 'sao.tim',
  diamond: 'thoi.cham',
  aurora: 'cuc-quang.cham',
  leaf: 'la.luc',
  ember: 'lua.cam',
  ocean: 'song.lam'
};

const lopMatSau = computed<string[]>(() => {
  const id = CU_SANG_MOI[props.back] ?? props.back ?? '';
  const [ht, mau] = id.split('.');
  return [`bk-ht-${ht || 'sao'}`, `bk-mau-${mau || 'tim'}`];
});

/**
 * Huy hiệu thẻ đặc biệt trên MẶT TRƯỚC lá bài. Dùng CÙNG bộ icon với bảng Luật
 * chơi và màn tuỳ chọn — emoji mỗi hệ điều hành vẽ một kiểu, và người chơi đọc
 * luật xong phải nhận ra ngay đúng cái vừa đọc khi nó hiện trên bàn.
 * Đủ cả năm loại đang phát. Nhánh emoji bên dưới chỉ còn là đường lui cho loại
 * lạ (ván cũ khôi phục từ sessionStorage của một bản khác).
 */
const POWER_ICON: Record<string, IconName> = { bomb: 'bomb', swap: 'swap', x2: 'x2', eye: 'eye', freeze: 'freeze' };

/** Nhịp lấy từ lib/timing để TIẾNG chia bài dứt đúng lúc thẻ cuối bay vào. */
/* Trễ theo HÀNG: cả hàng bay vào cùng lúc, hàng trên trước hàng dưới. */

/**
 * Hướng lật vừa xảy ra, để chạy đúng một lần nhịp lắc — `null` là không lắc.
 *
 * Vì sao phải theo dõi bằng JS chứ không viết thẳng `.card:not(.up) .inner`:
 * quy tắc CSS đó đúng với MỌI lá đang úp, kể cả lá chưa bao giờ được lật. Mà
 * keyframe `flip-down` bắt đầu ở `rotateY(180deg)` — tức mặt TRƯỚC đang hướng
 * ra ngoài — nên mỗi lá úp đều loé nội dung ra rồi mới quay về úp. Lộ bài.
 * (Thấy rõ nhất khi F5 giữa ván: cả bàn loé một nhịp.)
 */
const flipAnim = ref<'up' | 'down' | 'tail' | null>(null);
/** Lá đang lật bằng three.js (lib/lat-3d) — `.inner` ẩn trong lúc đó. */
const an3d = ref(false);
const laEl = ref<HTMLElement | null>(null);

/*
 * ĐÃ THỬ RỒI BỎ: cắt cú lắc 2,2 giây ở bàn ≥56 thẻ.
 *
 * Lý do bỏ: đo bằng Performance của Chrome (hãm CPU 6× cho giống điện thoại)
 * trong ván online 88 thẻ thật, style + layout chỉ ~1ms mỗi giây — phần VẼ bàn
 * thẻ không phải chỗ đắt, nên cắt hiệu ứng là trả giá thẩm mỹ mà không được gì
 * (chủ dự án báo ngay: "hiệu ứng không có, rất thô"). Cái lag nằm ở chỗ khác.
 *
 * Nếu sau này thật sự cần cắt, hãy đo TRƯỚC bằng cùng cách đó và ghi số vào đây.
 */
let flipTimer: ReturnType<typeof setTimeout> | undefined;
const FLIP_WOBBLE_MS = 2200;
/**
 * Mặt trước CHỈ có trong DOM khi lá đang ngửa / đã ghép / đang hé cả bàn (và thêm một nhịp sau khi úp lại để cú
 * lật về không thấy mặt trắng). Trước đây ký hiệu của mọi lá úp nằm sẵn trong HTML — chỉ cần đọc DOM (tiện ích
 * trình duyệt, Playwright) là biết hết bàn: lỗ hổng gian lận ở thách đấu có cược xu (tự chơi thử 11.12.2026).
 */
const coMat = computed(() => props.faceUp || props.matched || props.peeking);
const giuMat = ref(false);
let giuMatTimer: ReturnType<typeof setTimeout> | undefined;
watch(coMat, (c, truoc) => {
  clearTimeout(giuMatTimer);
  if (c) { giuMat.value = false; return; }
  if (truoc) { giuMat.value = true; giuMatTimer = setTimeout(() => { giuMat.value = false; }, FLIP_WOBBLE_MS + 200); }
});
onUnmounted(() => clearTimeout(giuMatTimer));
const hienMat = computed(() => coMat.value || giuMat.value || an3d.value);
/** Đúng bằng transition-duration của .inner — mốc lá bài lật xong. */
const FLIP_MS = 340;
/** Phần lắc tắt dần, tính từ lúc lá đã nằm ở 180 độ (xem @keyframes wob-tail). */
const TAIL_MS = 1700;

/**
 * ĐANG CHỜ SERVER (chỉ có ở phòng online): lá đã lật tới 90 độ và sẽ lật nốt khi
 * câu trả lời về. Phải nhớ việc đó, vì lúc câu trả lời về thì `pending` và
 * `faceUp` đổi TRONG CÙNG MỘT NHỊP — đọc `props.pending` trong watcher thì nó đã
 * là false rồi.
 *
 * Đây là gốc của cảnh "giật giật khi mở lá bài" ở online, đo được với trễ
 * 87ms/chiều (ping 175ms): lá đang ở 80,2° thì nhảy thẳng lên 180° trong MỘT
 * frame. Vì cả `flip-up` (0% = rotateY(0)) và `shake` (mọi keyframe = 180deg)
 * đều là animation với góc TUYỆT ĐỐI, nên khi chúng chiếm quyền giữa lúc
 * transition đang chạy, lá bài nhảy phắt về góc mở đầu của keyframe.
 */
const daCho = ref(false);
/** Thời điểm lá lật xong sau khi chờ server; 0 = không phải đường đó. */
let choXongLuc = 0;
watch(() => props.pending, (p) => { if (p) daCho.value = true; });

watch(() => props.faceUp, (up, was) => {
  if (up === was) return;
  // Hé mở cả bàn (peek/mắt thần) thì không lắc: cả bàn lắc một lượt thành rung
  // màn hình.
  if (props.peeking) return;
  // Vừa chờ server xong: lá đang ở 90 độ, để TRANSITION đi nốt 90→180 cho liền
  // mạch, rồi mới chạy phần lắc (wob-tail bắt đầu ĐÚNG ở 180 nên không nhảy).
  if (up && daCho.value) {
    daCho.value = false;
    choXongLuc = Date.now() + FLIP_MS;
    clearTimeout(flipTimer);
    flipTimer = setTimeout(() => {
      flipAnim.value = 'tail';
      flipTimer = setTimeout(() => { flipAnim.value = null; }, TAIL_MS);
    }, FLIP_MS);
    return;
  }
  if (props.pending) return;
  // LẬT 3D (thử, chỉ debug — lib/lat-3d-bat): ẩn `.inner`, three.js vẽ cú lật đúng chỗ rồi trả lại lá HTML. Không lắc
  // (`flipAnim` để trống) — bật lại animation sau đó sẽ không chạy lại vì class lắc không đổi.
  if (dungLat3D() && laEl.value) {
    const el = laEl.value;
    an3d.value = true;
    flipAnim.value = null;
    clearTimeout(flipTimer);
    void import('@/lib/lat-3d')
      .then(async (m) => { if (m.coTheLat3D()) await m.lat3D(el, up); })
      .catch(() => { /* hỏng: hiện lại lá HTML ngay */ })
      .finally(() => { an3d.value = false; });
    return;
  }
  flipAnim.value = up ? 'up' : 'down';
  clearTimeout(flipTimer);
  flipTimer = setTimeout(() => { flipAnim.value = null; }, FLIP_WOBBLE_MS);
});

/**
 * Lắc "ghép sai" phải đợi lá lật xong.
 *
 * Ở online, tin `miss` về CÙNG LÚC với trạng thái mở, nên gắn `wrong` ngay là
 * `shake` (keyframe nào cũng rotateY(180deg)) chiếm quyền lúc lá còn ở 90 độ —
 * lá nhảy phắt lên 180 và cú lật biến mất. Mà lắc một lá người chơi chưa kịp
 * thấy mặt thì cũng chẳng nói lên điều gì.
 */
const lacSai = ref(false);
let lacTimer: ReturnType<typeof setTimeout> | undefined;
watch(() => props.wrong, (w) => {
  clearTimeout(lacTimer);
  if (!w) { lacSai.value = false; return; }
  const conLai = choXongLuc - Date.now();
  if (conLai > 0) lacTimer = setTimeout(() => { lacSai.value = true; }, conLai);
  else lacSai.value = true;
});

/**
 * Đã đáp xuống bàn xong chưa. Lắc lúc lật chỉ bật SAU khi chia xong: hai
 * animation cùng chạy trên một lá thì cái sau ghi đè cái trước, thành ra lúc
 * chia bài không thấy lắc gì cả (đúng hiện tượng đã gặp).
 */
const dealt = ref(false);
/**
 * Animation `deal` đã chạy XONG hẳn (kể cả phần lắc tắt dần) chưa.
 *
 * Cần một cờ riêng vì `.card` khai báo `animation: deal` cố định: hết nhịp hover
 * là animation-name quay về `deal` và nó CHẠY LẠI TỪ ĐẦU — đo được cú nhảy 29°,
 * quét chuột qua bàn thành nháy loạn. Có cờ này thì đặt `animation: none`, khe
 * animation của .card trống, hover mượn xong trả lại cũng không có gì để chạy.
 */
const settled = ref(false);
let dealTimer: ReturnType<typeof setTimeout> | undefined;
let settleTimer: ReturnType<typeof setTimeout> | undefined;
onMounted(() => {
  dealTimer = setTimeout(() => { dealt.value = true; }, DEAL_SETTLE_MS);
  settleTimer = setTimeout(() => { settled.value = true; }, DEAL_ANIM_MS);
});
onUnmounted(() => {
  clearTimeout(dealTimer); clearTimeout(settleTimer);
  clearTimeout(flipTimer);
});

/**
 * TRỎ CHUỘT VÀO THÌ LÁ PHÓNG TO; RỜI CHUỘT LÀ NHỎ LẠI NGAY.
 *
 * Bản trước là một animation 1,4 giây chạy cho hết (phóng to + lắc tắt dần), bật
 * bằng class rồi hẹn giờ tắt. Hệ quả: rời chuột rồi lá vẫn to thêm hơn một giây
 * — người chơi báo đúng chuyện đó. Nay dùng TRANSITION thay animation:
 *   vào 0,28s · ra 1s, và rời chuột là bắt đầu nhỏ lại NGAY từ cỡ đang có.
 *
 * Vì sao vẫn không dùng selector `:hover`: nó cũng chạy được với transition,
 * nhưng ta phải chặn hover ở lá đã ngửa / đã ghép / đang chờ server, mà những
 * điều kiện đó chỉ JS biết. Giữ một cửa `onEnter`/`onLeave` cho gọn.
 *
 * Nhịp LẮC bị bỏ: nó là animation, mà animation thì không cắt giữa nhịp cho êm
 * được — đúng lý do bản cũ phải chạy hết 1,4 giây.
 */
const hoverWob = ref(false);
/** Chỉ thiết bị có con trỏ thật; máy cảm ứng thì `pointerenter` bắn cả khi chạm. */
const canHover = typeof matchMedia === 'function' && matchMedia('(hover: hover)').matches;

/** Lá này có được phép phóng to không — lá đã ngửa/đã ghép/đang chờ thì không. */
function hoverDuoc(): boolean {
  if (!canHover || !settled.value) return false;
  return !(props.faceUp || props.matched || props.disabled || props.peeking || props.pending);
}

function onEnter(): void {
  if (hoverDuoc()) hoverWob.value = true;
}

/* ---------- ngón tay đặt xuống (điện thoại) ----------
 *
 * Người chơi chủ yếu ở trên điện thoại, mà ở đó KHÔNG CÓ hover: ngón tay còn
 * che mất lá. Nên phản hồi phải nằm ở khoảnh khắc ĐẶT XUỐNG — và ở ván online,
 * đó đúng là quãng chờ server trả lời.
 *
 * Lá PHÓNG TO 1,06 và khẽ rung một nhịp theo trục lật (12.10.2026). Không đổi
 * màu mặt lưng — xem chú thích ở `.card.nhan` trong CSS.
 */
const nhan = ref(false);
/**
 * CHỐT CHỐNG KẸT trạng thái nhấn. Trước đây kẹt là lá thành ô trắng; nay kẹt chỉ
 * còn là lá to hơn một chút, nhưng vẫn không được để nó nằm đó: nhả khi mất quyền
 * giữ con trỏ, khi lá đổi trạng thái, và sau 1,5 giây dù thế nào.
 */
let hetNhan: ReturnType<typeof setTimeout> | undefined;
function nhaNhan(): void { nhan.value = false; clearTimeout(hetNhan); }

function onDown(e: PointerEvent): void {
  if (props.disabled || props.matched || props.faceUp || props.peeking) return;
  const el = e.currentTarget as HTMLElement;
  nhan.value = true;
  clearTimeout(hetNhan);
  hetNhan = setTimeout(nhaNhan, 1500);
  latBangConTro = false;
  // Giữ mọi sự kiện con trỏ về đúng lá này: kéo ngón ra ngoài rồi nhấc lên mà
  // không có capture thì `pointerup` bắn ở phần tử khác và lá dính trạng thái nhấn.
  el.setPointerCapture?.(e.pointerId);
}

/**
 * LẬT NGAY LÚC NHẤC NGÓN, KHÔNG CHỜ EVENT `click`.
 *
 * Trước đây cú lật treo ở `@click`. Trên điện thoại, `click` là event TỔNG HỢP:
 * trình duyệt chỉ bắn nó sau khi đã chắc cú chạm không phải mở đầu của một cử
 * chỉ khác (chạm hai lần, kéo). Cộng thêm `setPointerCapture` (cần cho việc
 * kéo ngón ra ngoài rồi nhấc) thì WebKit còn giữ lâu hơn — đọc ra thành "bấm
 * xong một lúc lá mới mở", đúng cái người chơi báo. `pointerup` thì bắn ngay.
 *
 * Nhấc ngón NGOÀI lá thì không lật — y như mọi cái nút: đó là cách người chơi
 * huỷ một cú bấm nhầm.
 */
let latBangConTro = false;

function onUp(e: PointerEvent): void {
  nhaNhan();
  if (e.type === 'pointercancel') return;
  if (props.disabled || props.matched) return;
  const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
  const trong = e.clientX >= r.left && e.clientX <= r.right
    && e.clientY >= r.top && e.clientY <= r.bottom;
  if (!trong) return;
  latBangConTro = true;
  emit('flip', props.card.index);
}

/**
 * `click` chỉ còn cho BÀN PHÍM (Enter/Space trên nút) và những đường không có
 * con trỏ. Cú click đi kèm sau `pointerup` bị bỏ ở đây, không thì mỗi lần chạm
 * lật HAI lần — lá mở rồi úp lại ngay.
 */
function onClick(): void {
  if (latBangConTro) { latBangConTro = false; return; }
  if (props.disabled || props.matched) return;
  emit('flip', props.card.index);
}

/* ---------- loé viền một nhịp khi lá đổi mặt ----------
 * Đặt riêng khỏi cú lật: cú lật là chuyển động của lá, còn cái này là DẤU
 * "vừa xảy ra" — nó còn dùng lại được cho lá do người khác mở.
 */
const LOE_MS = 520;
/*
 * LÁ NGƯỜI KHÁC MỞ ĐƯỢC HIỆU ỨNG MẠNH HƠN HẲN — và để lại DẤU.
 *
 * Người chơi phản ánh: ở bàn 88 thẻ giữa ván, khi đã có mấy chục lá ngửa thì
 * một vòng loé 520ms lẫn mất; nhìn lại cũng không biết lá nào vừa mở. Nên lá do
 * ĐỐI THỦ (hoặc MÁY) mở nay:
 *  · nở HAI NHỊP trong 1,4 giây — nhịp thứ hai bắt được mắt cả khi lúc nhịp đầu
 *    người chơi đang nhìn chỗ khác (một nhịp thì chớp mắt là lỡ);
 *  · rồi ĐỂ LẠI viền vàng trên lá đó tới khi nó úp lại hoặc được ghép. Đây mới
 *    là phần giải quyết "nhìn lại không biết lá nào": hiệu ứng động chỉ nói
 *    lúc nó đang chạy.
 * Lá của CHÍNH MÌNH giữ nguyên một nhịp 520ms: ngón tay đã biết nó ở đâu, chỉ
 * cần dấu xác nhận. Chọn bằng bài kiểm tra nhận diện có bấm-đúng-lá và đo thời
 * gian, không phải chọn theo cảm tính.
 */
const LOE_DOI_MS = 1400;
const loe = ref(false);
const loeDoi = ref(false);
/** Dấu còn lại trên lá do người khác mở, tới khi lá úp lại hoặc được ghép. */
const giuDau = ref(false);
let loeTimer: ReturnType<typeof setTimeout> | undefined;

function bungLoe(cuaNguoiKhac = false): void {
  loe.value = false;
  loeDoi.value = false;
  clearTimeout(loeTimer);
  // Một nhịp chờ để trình duyệt thấy class biến mất rồi mới gắn lại; không có
  // bước này thì lật hai lá liền nhau, lá thứ hai không loé.
  requestAnimationFrame(() => {
    if (cuaNguoiKhac) {
      loeDoi.value = true;
      giuDau.value = true;
      loeTimer = setTimeout(() => { loeDoi.value = false; }, LOE_DOI_MS);
    } else {
      loe.value = true;
      loeTimer = setTimeout(() => { loe.value = false; }, LOE_MS);
    }
  });
}

// Lá úp lại hoặc được ghép thì dấu hết việc: úp lại là không còn gì để chỉ,
// còn ghép đúng đã có viền xanh của chính nó nói to hơn.
watch(() => [props.faceUp, props.matched], ([up, xong]) => {
  if (!up || xong) giuDau.value = false;
});

// Lá ĐỔI MẶT: loé một nhịp. Ở đây chưa biết ai mở nên coi như của mình —
// tín hiệu `vuaMo` bên dưới mới mang thông tin đó và sẽ nâng cấp hiệu ứng.
watch(() => props.faceUp, (up, truoc) => { if (up && !truoc) bungLoe(); });
// Tín hiệu riêng từ engine/server: lá nào vừa mở, và CỦA AI.
watch(() => props.vuaMo?.key, (k) => { if (k) bungLoe(props.vuaMo?.cuaToi === false); });

function onLeave(): void {
  hoverWob.value = false;
}

// Lá vừa được lật (hoặc vừa bị khoá) thì thu về ngay, đừng đợi chuột rời: con
// trỏ vẫn đang nằm trên nó mà lá thì không còn ở trạng thái được phóng to.
// Lá đổi trạng thái giữa lúc đang nhấn (ngửa, ghép, bị khoá…) thì nhả ngay
watch(() => [props.faceUp, props.matched, props.disabled, props.peeking], nhaNhan);
onUnmounted(() => clearTimeout(hetNhan));

watch(
  () => [props.faceUp, props.matched, props.disabled, props.peeking, props.pending],
  () => { if (hoverWob.value && !hoverDuoc()) hoverWob.value = false; }
);

const label = computed(() => {
  const n = props.card.index + 1;
  if (props.matched) return t('la.daGhep', { n, ky: props.card.symbol ?? '' });
  if (props.faceUp) return t('la.ngua', { n, ky: props.card.symbol ?? '' });
  return t('la.chuaMo', { n });
});
</script>

<template>
  <span v-if="card.blank" class="card blank" aria-hidden="true" />
  <button
    v-else
    ref="laEl"
    class="card"
    :class="{ up: faceUp, done: matched, wrong: lacSai, peek: peeking, swapping: !!swapFrom, pending, dealt,
      'wob-up': dealt && flipAnim === 'up', 'wob-down': dealt && flipAnim === 'down',
      'wob-tail': dealt && flipAnim === 'tail',
      'wob-hover': hoverWob, nhan, loe, settled, 'ban-lon': banLon,
      'loe-doi': loeDoi, 'giu-dau': giuDau, an3d }"
    :style="{
      '--wob': card.index % 2 ? 1 : -1,
      '--sac-la': sacLa(card.symbol),
      ...(swapFrom ? {
        '--sx': `${swapFrom.dx}px`,
        '--sy': `${swapFrom.dy}px`,
        '--sr': `${swapFrom.sign * 7}deg`,
        zIndex: swapFrom.sign > 0 ? 7 : 6
      } : {})
    }"
    :aria-label="label"
    :aria-disabled="disabled || matched ? 'true' : 'false'"
    :data-index="card.index"
    role="gridcell"
    type="button"
    @pointerenter="onEnter"
    @pointerleave="onLeave"
    @pointerdown="onDown"
    @pointerup="onUp"
    @pointercancel="onUp"
    @lostpointercapture="nhaNhan"
    @click="onClick"
  >
    <span class="inner">
      <i class="canh-la c1" aria-hidden="true" /><i class="canh-la c2" aria-hidden="true" /><i class="canh-la c3" aria-hidden="true" /><i class="canh-la c4" aria-hidden="true" />
      <span class="face back" :class="lopMatSau" aria-hidden="true"></span>
      <span class="face front" :class="{ chu: laChu }" aria-hidden="true"><template v-if="hienMat">
        <template v-if="anh">
          <span v-if="!anhXong" class="emoji-tam">{{ card.symbol }}</span>
          <img class="emoji" :class="{ cho: !anhXong }" :src="anh" alt="" draggable="false" decoding="async" @load="anhXong = true">
        </template>
        <template v-else>{{ card.symbol }}</template>
        <span v-if="card.power && !card.powerUsed" class="badge">
          <OptionIcon v-if="POWER_ICON[card.power]" :name="POWER_ICON[card.power]!" :size="14" />
          <template v-else>💥</template>
        </span>
      </template></span>
    </span>
  </button>
</template>

<style scoped>

.card.blank {
  pointer-events: none; animation: none; background: transparent;
}
/* KHÔNG cho trình duyệt coi cú chạm lên lá là mở đầu một cú KÉO/CUỘN (25.11.2026, chủ dự án: "trên android… bấm lật thẻ
   nhiều khi bấm nhanh không nhận, phải bấm lại"). Nút mặc định `touch-action: manipulation` (global.css) vẫn cho kéo:
   bấm nhanh thì ngón tay hay trượt vài px, Chrome Android tưởng là kéo → bắn `pointercancel` thay cho `pointerup` →
   `onUp` bỏ cú lật. Bàn chơi không cuộn (thẻ luôn vừa khung, test board-fit canh) nên chặn hẳn không mất gì.
   Sửa theo CƠ CHẾ — chưa tái hiện được trên máy Android thật.
   (Khối RIÊNG, đặt trước `.card {` chính: test ban-khong-tran đọc 900 ký tự đầu của khối chính.) */
.card:not(.blank) { touch-action: none; }
.card {
  /* Tỉ lệ do bàn quyết định (đo chỗ còn lại): 3:4 khi đủ chỗ, cao dần tới 5:8
     để lấp chiều cao dư trên màn dọc. */
  /* KHÔNG có sàn 44px ở đây: cỡ thẻ do useBoardFit tính ra vừa khít khung, nên
     một sàn cứng chỉ làm hàng thẻ rộng hơn bàn và TRÀN ra ngoài (bàn 72/88 thẻ
     cố ý dưới ngưỡng chạm — xem chú thích BOARDS trong campaign.ts). Ngưỡng
     44px cho mọi cỡ ≤56 thẻ được canh bằng test board-fit. */
  /* `height: 100%` (lấp trọn hàng `1fr` của bàn) là thứ QUYẾT ĐỊNH chiều cao;
     `aspect-ratio` chỉ còn là dự phòng cho lúc bàn chưa có chiều cao xác định.
     Ngược lại — để tỉ lệ quyết định chiều cao — là cả bàn cao theo con số JS đo
     được, lệch một nhịp là tràn ra ngoài khung (xem chú thích trong BoardGrid). */
  position: relative; aspect-ratio: var(--card-ar, 3 / 4); height: 100%;
  min-width: 0; min-height: 0;
  /*
   * ĐỔ BÓNG Ở ĐÂY, KHÔNG Ở HAI MẶT THẺ.
   *
   * `.inner` là phần tử QUAY. Bóng đặt trên mặt thẻ thì mỗi khung hình của cú
   * lật, trình duyệt phải vẽ lại bóng đó ở một góc chiếu 3D mới — máy tính gánh
   * được, iPhone thì không (đúng cảnh "máy tính mượt, điện thoại không" người
   * chơi báo), và bàn 88 thẻ nhân chi phí đó lên. `.card` đứng yên trong lúc
   * lật, mà hai mặt lại lấp kín nó (`inset: 0`) nên hình nhìn ra y như cũ: bóng
   * vẽ MỘT LẦN rồi giữ nguyên suốt cú lật.
   */
  border-radius: 12px; box-shadow: var(--shadow-soft);
  padding: 0; border: 0; background: transparent; perspective: 700px;
  /* Chia bài: đáp xuống rồi lắc TẮT DẦN trong ~2,4 giây. Trước đây chỉ 0,38s
     với cubic-bezier quá đà (1.2) — nảy một cái rồi đứng khựng, nhìn giật cục. */
  /* 520ms, khớp `DEAL_ANIM_MS` — đổi một chỗ thì phải đổi chỗ kia, vì JS dùng
     con số đó để biết lúc nào lá đã nằm yên (`settled`). */
  animation: deal 0.52s linear backwards;
  /* Container query: nội dung thẻ to theo kích thước THẺ, không theo viewport —
     bàn 2×2 thẻ to thì biểu tượng cũng to tương ứng */
  container-type: inline-size;
}
@keyframes deal {
  /*
   * LÚN RỒI NỞ RA — cả bàn cùng lúc.
   *
   * Bản trước là "bay vào": lá xuất phát ở scale 0,72 lệch dưới 16px và xoay
   * -22°, rồi lắc tắt dần suốt 2,4 giây. Ba chuyển động cùng lúc trên hàng chục
   * lá là thứ đọc ra thành GIẬT, và không có hướng nào để mắt đi theo.
   *
   * Nay chỉ còn MỘT chuyển động, một chiều: lá hiện ra ở cỡ lún (0,92 — như vừa
   * bị ấn xuống mặt bàn) rồi nở về đúng cỡ. CẢ BÀN CÙNG MỘT NHỊP (16.10.2026) —
   * bản lệch 100ms mỗi hàng (gợn sóng) bị chê không mượt.
   *
   * Nở QUÁ một chút (1,015) rồi mới về 1: không có bước đó thì cái nở dừng đột
   * ngột, đọc ra như hình bị cắt chứ không phải một vật nảy lên.
   *
   * `perspective()` giữ lại dù không còn xoay: nó là chỗ neo cho những animation
   * khác cũng chạy trên `.card` (hover, lắc lúc lật) để không đứt mạch.
   */
  0% {
    opacity: 0;
    transform: perspective(700px) scale(0.92);
    animation-timing-function: cubic-bezier(.2, .9, .3, 1);
  }
  22%  { opacity: 1; transform: perspective(700px) scale(0.955); }
  62%  { transform: perspective(700px) scale(1.015); }
  100% { transform: none; }
}


.inner {
  position: absolute; inset: 0; border-radius: 12px;
  transform-style: preserve-3d;
  transition: transform .34s cubic-bezier(.3, .8, .4, 1.1);
}
/*
 * Trỏ chuột vào: lá bài khẽ lắc rồi đứng lại — cùng trục với cú lật (rotateY),
 * biên độ nhỏ hơn vì đây chỉ là "nó nhận ra bạn đang nhắm nó".
 *
 * Lắc ở lớp NGOÀI (.card), không phải .inner. Vì sao: .inner đang giữ animation
 * lật; hover ghi đè lên nó thì lúc RỜI chuột, `flip-down` chạy lại TỪ ĐẦU — mà
 * khung đầu của nó là `rotateY(180deg)`, tức mặt trước quay ra ngoài. **Lộ bài**
 * mỗi lần đưa chuột ra khỏi một lá vừa úp (đã đo được: -180°). Hai animation ở
 * hai lớp thì chồng nhau được, không cái nào phải nhường cái nào.
 *
 * Và bật bằng class `.wob-hover` do JS gắn, KHÔNG bằng selector `:hover` — xem
 * `onEnter` trong script: `:hover` thì rời chuột là cắt giữa nhịp, nháy cả bàn.
 *
 * `perspective()` viết trong transform vì thuộc tính `perspective` của .card chỉ
 * áp cho con nó.
 *
 * Chỉ khi `.dealt`: lúc chia bài, chính .card đang chạy animation `deal`.
 */
/* Xong nhịp chia bài thì BỎ khai báo animation: xem `settled` trong script. */
.card.settled { animation: none; }
/*
 * HAI NHỊP KHÁC NHAU, cố ý:
 *  · vào 0,28s — phản hồi phải gần như tức thì, chậm hơn là thấy "nặng";
 *  · ra 1,0s  — thu về từ tốn cho êm mắt, và vì `transition` nội suy từ CỠ ĐANG
 *    CÓ nên rời chuột giữa lúc đang phóng vẫn mượt, không có cú nhảy nào.
 * Đường cong `ease-out` cho cả hai: nhanh ở đầu, chậm dần về cuối.
 */
.card.settled { transition: transform 1s cubic-bezier(.22, .61, .36, 1); }
/*
 * PHÓNG TO, không nhấc lên. Bản trước nhấc `translateY(-3px)`; cùng biên độ thị
 * giác nhưng phóng to đọc ra là "lá này đang được chỉ vào" rõ hơn, và không bị
 * lẫn với cú nhấc của thẻ vừa ghép đúng.
 *
 * `z-index` phải nâng theo: lá to ra 5% là mép nó chờm sang ô bên cạnh, không
 * nâng thì lá kế bên (vẽ sau trong DOM) cắt mất phần chờm đó. Chọn 4 để vẫn
 * nằm DƯỚI hai mốc 6/7 của thẻ Tráo đổi đang bay.
 *
 * 1,05 là mức đã đo trên bàn 88 thẻ (lá 34px): dưới 1,04 thì gần như không thấy,
 * trên 1,07 thì lá chờm hẳn lên hàng trên và nhìn như bàn bị xô lệch.
 */
/*
 * NGÓN TAY ĐẶT XUỐNG: lún 6% trong 90ms.
 *
 * Đây là phản hồi DUY NHẤT người chơi trên điện thoại có được trước khi biết
 * kết quả — cảm ứng không có hover, và ở ván online thì lá còn phải chờ server.
 * 90ms vì nó phải kịp trong một cú chạm; chậm hơn là nhấc ngón rồi mới thấy.
 *
 * Đặt TRƯỚC `.wob-hover` trong file để hover (chuột) thắng khi cả hai cùng có —
 * chuột thì đã phóng to sẵn, lún thêm là giật.
 */
.card.nhan {
  transform: perspective(700px) scale(1.06); transition-duration: 0.09s; z-index: 4;
  animation: nhan-rung .22s ease-out;
}
/*
 * KHÔNG ĐỔI MÀU MẶT LƯNG KHI NHẤN (chủ dự án 12.10.2026). Bản cũ thay hẳn lớp
 * hoạ tiết `.back::before` bằng nền trắng đục 92% + quầng sáng ở điểm chạm —
 * trạng thái nhấn mà KẸT (mất `pointerup`) là lá đứng yên thành Ô TRẮNG, đúng
 * dạng "lá trắng" người chơi báo. Nay chỉ phóng to 1,06 + rung một nhịp theo
 * trục LẬT (`rotate: y`, luật "lắc cùng trục với cú lật"), dùng thuộc tính
 * `rotate` RIÊNG để không đè `transform` của lá.
 */
@keyframes nhan-rung {
  0% { rotate: y 0deg; }
  35% { rotate: y 6deg; }
  70% { rotate: y -4deg; }
  100% { rotate: y 0deg; }
}
@media (prefers-reduced-motion: reduce) { .card.nhan { animation: none; } }

/*
 * LOÉ VIỀN MỘT NHỊP khi lá đổi mặt — và cũng khi lá do NGƯỜI KHÁC mở.
 *
 * Trên bàn 56–88 thẻ, đối thủ mở lá nào thường không ai thấy (đã bị phản ánh):
 * cú lật chỉ chiếm ~34px giữa một rừng thẻ. Vòng sáng chạy ra ngoài mép nên bắt
 * được mắt ở tầm nhìn ngoại vi, mà không đụng gì tới lá.
 *
 * `pointer-events: none` để nó không ăn mất cú chạm kế tiếp.
 */
.card.loe::after {
  content: '';
  position: absolute;
  inset: -2px;
  border-radius: 14px;
  pointer-events: none;
  box-shadow: 0 0 0 2px var(--accent), 0 0 18px 5px color-mix(in srgb, var(--accent) 55%, transparent);
  animation: card-loe 0.52s ease-out forwards;
  /* Cái bóng mờ 18px này bị PHÓNG TO trong lúc chạy. Không khai `will-change`
     thì mỗi khung hình là một lần vẽ lại vùng mờ ở cỡ mới; khai rồi thì nó được
     vẽ một lần rồi chỉ biến hình. Chỉ tốn cho lá vừa mở, và class tự mất sau
     520ms nên không có lớp nào nằm lại. */
  will-change: transform, opacity;
}
@keyframes card-loe {
  0%   { opacity: 1; transform: scale(0.97); }
  100% { opacity: 0; transform: scale(1.07); }
}

/*
 * LÁ NGƯỜI KHÁC MỞ — xem chú thích ở `LOE_DOI_MS`.
 * Vòng TRẮNG chứ không tím: trên bàn tím, trắng là thứ tách khỏi nền mạnh nhất,
 * và nó không đụng vào mã màu nào đang có nghĩa (xanh = ghép đúng, đỏ = nguy).
 */
.card.loe-doi::after {
  content: '';
  position: absolute; inset: -3px;
  border-radius: 14px; pointer-events: none;
  box-shadow: 0 0 0 3px #fff, 0 0 22px 7px color-mix(in srgb, var(--accent) 75%, transparent);
  animation: card-loe-doi 1.4s cubic-bezier(.2, .7, .3, 1) forwards;
  will-change: transform, opacity;
}
.card.ban-lon.loe-doi::after { will-change: auto; }
@keyframes card-loe-doi {
  0%   { opacity: 1;   transform: scale(0.94); }
  22%  { opacity: 1;   transform: scale(1.12); }
  38%  { opacity: .55; transform: scale(1.00); }
  60%  { opacity: 1;   transform: scale(1.14); }
  100% { opacity: 0;   transform: scale(1.02); }
}
/*
 * PHẢI NÂNG CẢ LÁ, KHÔNG CHỈ NÂNG CÁI VIỀN.
 *
 * Vòng loé và viền vàng đều nằm NGOÀI mép lá (`inset` âm), mà lá bên phải vẽ
 * SAU trong DOM nên nó đè lên phần thò ra — người chơi thấy viền vàng bị cắt
 * mất cạnh phải (đã bắt được trên mockup). `z-index` ở pseudo chỉ xếp bên trong
 * lá, không ăn thua với lá khác.
 *
 * 5: trên `wob-hover` (4) vì dấu của đối thủ quan trọng hơn cái lá mình đang rê
 * chuột, nhưng dưới hai mốc 6/7 của thẻ Tráo đổi — lá đang bay chỗ vẫn phải đi
 * trên cùng.
 */
.card.loe, .card.loe-doi, .card.giu-dau { z-index: 5; }

/* Dấu Ở LẠI: viền vàng trên lá người khác vừa mở, tới khi nó úp lại hoặc được
   ghép. `z-index` ở đây là để viền không chui xuống dưới hai mặt thẻ (chúng nằm
   trong `.inner`). */
.card.giu-dau::before {
  content: '';
  position: absolute; inset: -2px; z-index: 3;
  border-radius: 13px; pointer-events: none;
  box-shadow: 0 0 0 2.5px var(--gold), 0 0 12px 2px color-mix(in srgb, var(--gold) 40%, transparent);
}

.card.wob-hover {
  transform: perspective(700px) scale(1.05);
  transition-duration: 0.28s;
  /* Lá to ra 5% là mép chờm sang ô bên cạnh; không nâng thì lá kế bên (vẽ sau
     trong DOM) cắt mất phần chờm. Vẫn dưới hai mốc 6/7 của thẻ Tráo đổi. */
  z-index: 4;
}

.card.up .inner, .card.done .inner { transform: rotateY(180deg); }
/* Lật 3D (thử): lá HTML ẩn, không chuyển tiếp/animation — three.js vẽ cú lật đè đúng chỗ (lib/lat-3d) */
.card.an3d .inner { visibility: hidden; transition: none !important; animation: none !important; }

/**
 * Lắc nhẹ lúc thẻ vừa lật xong: nó đi QUÁ mốc một chút rồi đảo chiều, biên độ
 * giảm dần và tắt hẳn sau ~2,2 giây — như cánh cửa bản lề đóng lại.
 *
 * Lắc trên ĐÚNG TRỤC LẬT (rotateY, trái–phải), không phải rotateZ: thẻ lật quanh
 * trục dọc mà lại lắc xoay tròn trong mặt phẳng thì hai chuyển động không cùng
 * một trục, mắt thấy sai ngay. Vì thế biên độ ở đây tính bằng độ QUÁ mốc 180°
 * (hoặc 0°), và phải lớn hơn kiểu rotateZ mới thấy — quay quanh trục dọc thì
 * mỗi độ chỉ ăn vào bề rộng nhìn thấy.
 *
 * Vì sao animation chứ không phải transition: transition chỉ đi một chiều từ giá
 * trị cũ sang mới, không diễn được chuỗi lắc tắt dần. Khung cuối trùng đúng
 * transform tĩnh của trạng thái nên hết animation không giật. `--wob` đảo dấu
 * theo ô để cả bàn không lắc cùng một phía như đồng ca.
 *
 * Bật bằng class `.wob-up` / `.wob-down` mà JS gắn ĐÚNG LÚC lá đổi mặt (xem
 * `flipAnim` trong script) — chi tiết vì sao không dùng selector trạng thái ở
 * đó. Cũng chỉ chạy khi `.dealt`: lúc chia bài, animation `deal` trên .card đã
 * lo phần lắc, chạy cả hai thì cái trên .inner đè lên.
 */
/*
 * CHỈ LÁ ĐANG ĐỘNG MỚI ĐƯỢC LỚP RIÊNG.
 *
 * Không có `will-change` thì lá lật nằm chung lớp với cả bàn, nên mỗi khung hình
 * của cú lật là 88 lá cùng được vẽ lại. Khai đúng lúc động và CHỈ lúc đó (JS bỏ
 * class khi xong) — để thường trú thì 88 lớp GPU nằm đó suốt ván, đổi lag thành
 * tốn bộ nhớ, trên máy yếu còn tệ hơn.
 */
.card.wob-up .inner, .card.wob-down .inner, .card.wob-tail .inner,
.card.nhan .inner, .card.wrong .inner { will-change: transform; }
/* Bàn to: KHÔNG xin lớp riêng nữa — xem `banLon`. Phải đứng SAU khối trên,
   cùng độ đặc hiệu thì cái sau thắng. */
.card.ban-lon.wob-up .inner, .card.ban-lon.wob-down .inner, .card.ban-lon.wob-tail .inner,
.card.ban-lon.nhan .inner, .card.ban-lon.wrong .inner { will-change: auto; }
.card.ban-lon.loe::after { will-change: auto; }

.card.wob-up .inner { animation: flip-up 2.2s linear; }
.card.wob-tail .inner { animation: wob-tail 1.7s linear; }
.card.wob-down .inner { animation: flip-down 2.2s linear; }

@keyframes flip-up {
  0%    { transform: rotateY(0); animation-timing-function: cubic-bezier(.3, .8, .4, 1); }
  24%   { transform: rotateY(180deg); }
  33.5% { transform: rotateY(calc(180deg + 7deg * var(--wob, 1))); }
  43%   { transform: rotateY(calc(180deg - 4.2deg * var(--wob, 1))); }
  52.5% { transform: rotateY(calc(180deg + 2.5deg * var(--wob, 1))); }
  62%   { transform: rotateY(calc(180deg - 1.5deg * var(--wob, 1))); }
  71.5% { transform: rotateY(calc(180deg + 0.9deg * var(--wob, 1))); }
  81%   { transform: rotateY(calc(180deg - 0.5deg * var(--wob, 1))); }
  90.5% { transform: rotateY(calc(180deg + 0.3deg * var(--wob, 1))); }
  100%  { transform: rotateY(180deg); }
}
/*
 * Chỉ PHẦN LẮC, bắt đầu ĐÚNG ở 180 độ — dùng cho đường online: lá đã lật tới
 * 180 bằng transition rồi mới lắc, nên không có cú nhảy nào. Các mốc lấy từ
 * flip-up, quy về đoạn sau 24% (528ms→2200ms của flip-up = 0→100% ở đây).
 */
@keyframes wob-tail {
  0%    { transform: rotateY(180deg); }
  12.5% { transform: rotateY(calc(180deg + 7deg * var(--wob, 1))); }
  25%   { transform: rotateY(calc(180deg - 4.2deg * var(--wob, 1))); }
  37.5% { transform: rotateY(calc(180deg + 2.5deg * var(--wob, 1))); }
  50%   { transform: rotateY(calc(180deg - 1.5deg * var(--wob, 1))); }
  62.5% { transform: rotateY(calc(180deg + 0.9deg * var(--wob, 1))); }
  75%   { transform: rotateY(calc(180deg - 0.5deg * var(--wob, 1))); }
  87.5% { transform: rotateY(calc(180deg + 0.3deg * var(--wob, 1))); }
  100%  { transform: rotateY(180deg); }
}
@keyframes flip-down {
  0%    { transform: rotateY(180deg); animation-timing-function: cubic-bezier(.3, .8, .4, 1); }
  24%   { transform: rotateY(0); }
  33.5% { transform: rotateY(calc(-7deg * var(--wob, 1))); }
  43%   { transform: rotateY(calc(4.2deg * var(--wob, 1))); }
  52.5% { transform: rotateY(calc(-2.5deg * var(--wob, 1))); }
  62%   { transform: rotateY(calc(1.5deg * var(--wob, 1))); }
  71.5% { transform: rotateY(calc(-0.9deg * var(--wob, 1))); }
  81%   { transform: rotateY(calc(0.5deg * var(--wob, 1))); }
  90.5% { transform: rotateY(calc(-0.3deg * var(--wob, 1))); }
  100%  { transform: rotateY(0); }
}
/* Người chọn "giảm chuyển động" thì bỏ hẳn nhịp lắc, giữ lại cú lật */
@media (prefers-reduced-motion: reduce) {
  .card .inner { animation: none !important; }
  /* Giữ cú LÚN và quầng sáng (chúng là phản hồi, không phải trang trí), bỏ vòng
     sáng chạy ra ngoài. */
  .card.loe::after, .card.loe-doi::after { animation: none; }
  .card { transition-duration: 0.01ms !important; }
}
/**
 * Đã bấm, đang chờ server: lật tới ĐÚNG 90 độ — cạnh thẻ, chưa thấy mặt nào.
 * Vì sao dừng ở 90: server chưa gửi biểu tượng (thẻ úp không bao giờ có symbol
 * trong payload — NF-04), nên lật quá 90 là phải bịa ra một mặt. Dừng ở cạnh
 * thì bấm là thấy thẻ động ngay, và khi view về thì nó lật nốt liền mạch.
 */
.card.pending:not(.up):not(.done) .inner { transform: rotateY(90deg); }
.card.peek .inner { transition-duration: .2s; }

.face {
  position: absolute; inset: 0; display: flex; align-items: center; justify-content: center;
  border-radius: 12px; backface-visibility: hidden;
  /* Không box-shadow ở đây — xem chú thích ở `.card`. */
  /* Biểu tượng ~58% bề rộng thẻ — thẻ to là chữ to theo */
  font-size: max(20px, 55cqw);
}
/*
 * CỠ CHỮ CỦA MẶT TRƯỚC KHÔNG GẮN VỚI TRẠNG THÁI.
 *
 * Biểu tượng to là thứ giúp NHỚ, nên mặt đã ngửa dùng cỡ lớn hơn hẳn. Nhưng
 * phải khai ở `.front` chứ KHÔNG ở `.card.up .front`: mặt trước vốn chỉ thấy
 * được khi lá đã ngửa, mà gắn theo trạng thái thì lúc bỏ class chữ tụt nhỏ
 * NGAY GIỮA CÚ QUAY (thấy rõ trong 340ms lá úp lại sau khi lật sai), và lá vừa
 * ghép đúng đổi sang `.done` cũng bị nhỏ lại đúng lúc người chơi đang nhìn nó.
 * Khai một cỡ duy nhất thì không có lúc nào để nhỏ đi.
 */
.front { font-size: max(22px, 72cqw); }
/* Ảnh Noto 3D cùng cỡ với emoji chữ (1em ≈ ô glyph emoji); không chặn chạm của lá */
.front .emoji { width: .92em; height: .92em; display: block; pointer-events: none; user-select: none; -webkit-user-drag: none; }
/* Ảnh 3D đang tải: nằm ẩn (vẫn tải) — chỗ của nó do emoji máy giữ tạm (`.emoji-tam`, cùng cỡ chữ mặt lá) */
.front .emoji.cho { position: absolute; opacity: 0; }
.front .emoji-tam { line-height: 1; font-size: .8em; }
/*
 * THEME CHỮ & SỐ: ký hiệu là CHỮ chứ không phải emoji, nên nó ăn phông thân bài
 * ở nét thường và trông mảnh lọt thỏm giữa lá (chủ dự án báo 11.10.2026). Dùng
 * phông hiển thị của game ở nét đậm nhất (800, đã tải sẵn) + màu đậm.
 */
.front.chu { font-family: var(--font-display); font-weight: 800; color: var(--fg); line-height: 1; }
.back {
  overflow: hidden; transform: translateZ(var(--day-la));
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, .3),
    inset 0 0 0 2px rgba(255, 255, 255, .12);
}
/* Hoạ tiết và gradient của từng mặt sau nằm ở `styles/card-backs.css` (mặt nạ +
   bảng màu, 10 × 7). Ở đây chỉ còn phần chung của mọi mặt sau.
   Cả bàn dùng CHUNG một mặt sau — khác nhau giữa các lá là "đánh dấu bài". */
/* Vệt sáng lướt ngang khi hover. Dùng `::after` nên hoạ tiết phải ở `::before`. */
.back::after {
  content: ''; position: absolute; inset: 0;
  background: linear-gradient(105deg, transparent 38%, rgba(255, 255, 255, .28) 50%, transparent 62%);
  transform: translateX(-110%);
}
@media (hover: hover) {
.card:not(.up):not(.done):hover .back::after { animation: shine .6s ease; }
}
@keyframes shine { to { transform: translateX(110%); } }
.front {
  /* Mặt ngửa SÁNG NGẢ KEM + viền vàng, không phải trắng nhạt như bản đầu: trên
     bàn 56–88 thẻ lá ngửa cũ lẫn vào cả bàn, người chơi không thấy mình vừa mở
     lá nào. Cách này chỉ đụng tới 1–2 lá đang ngửa nên bàn 88 thẻ không tốn
     thêm gì (khác với việc làm mờ 86 lá còn úp). */
  background:
    radial-gradient(circle at 50% 58%, var(--accent-soft), transparent 62%),
    var(--card-face-up);
  border: 1.5px solid var(--card-face-up-line);
  transform: rotateY(180deg) translateZ(var(--day-la));   /* độ dày lá (global.css .canh-la) */
  box-shadow: var(--inner-light);
}
.card.done { cursor: default; }
.card.done .front {
  border-color: var(--ok);
  box-shadow: inset 0 0 0 2px var(--ok), 0 0 14px color-mix(in srgb, var(--ok) 45%, transparent);
}
/* Vừa ghép đúng: BÓP-NẢY như thạch (29.11.2026, hiệu ứng ăn bài "B + sao của A" — phần sao/viên điểm ở GhepFx.vue) */
.card.done .inner { animation: pop .55s cubic-bezier(.3, 1.6, .5, 1); }
@keyframes pop {
  0% { transform: rotateY(180deg) scale(1); }
  25% { transform: rotateY(180deg) scale(1.2, .82); }
  55% { transform: rotateY(180deg) scale(.9, 1.14); }
  100% { transform: rotateY(180deg) scale(1); }
}

.badge {
  position: absolute; top: 2px; right: 3px; font-size: 11px; line-height: 1;
  animation: twinkle 1.6s ease-in-out infinite;
}
/* Icon gradient thay emoji: bo góc nhỏ hơn ô icon thường (14px mà bo 8px thì
   thành gần tròn), và có viền sáng để nổi trên mọi màu mặt thẻ. */
.badge :deep(.opt-ico) {
  border-radius: 4px;
  box-shadow: 0 0 0 1.5px var(--card-face-up), 0 1px 3px rgba(0, 0, 0, .35);
}
@keyframes twinkle { 50% { transform: scale(1.25); opacity: .8; } }

/* Tráo đổi: lá bài bắt đầu ở CHỖ CŨ rồi bay về chỗ mới, hơi nâng lên và nghiêng
   để hai lá thấy rõ là đang đổi chỗ nhau chứ không phải trôi đi đâu. z-index để
   nó bay TRÊN các thẻ khác thay vì bị che. */
/*
 * CHẬM HƠN, BA NHỊP (04.12.2026, chủ dự án: "hiệu ứng xáo lá bài chậm hơn chút cho người chơi nhìn rõ"; trước 0,58 s bay một
 * mạch, mắt không kịp thấy): NHẤC + sáng viền tại chỗ cũ (chỉ rõ đúng hai lá) → BAY chéo chậm → ĐÁP nảy nhẹ. 1,15 s — khớp
 * `SWAP_MS` (useGameSession / useOnlineRoom, 1200). Quầng bằng drop-shadow (theo dáng lá bo góc), chỉ hai lá nên nhẹ máy.
 */
.card.swapping { animation: swap-move 1.15s ease-in-out; }
@keyframes swap-move {
  0%   { transform: translate(var(--sx, 0), var(--sy, 0)) scale(1); filter: none; }
  18%  { transform: translate(var(--sx, 0), var(--sy, 0)) scale(1.12); filter: drop-shadow(0 0 7px rgba(255, 200, 50, .95)); }
  28%  { transform: translate(var(--sx, 0), var(--sy, 0)) scale(1.12); filter: drop-shadow(0 0 7px rgba(255, 200, 50, .95)); }
  57%  { transform: translate(calc(var(--sx, 0) * .5), calc(var(--sy, 0) * .5)) scale(1.18) rotate(var(--sr, 7deg)); filter: drop-shadow(0 0 7px rgba(255, 200, 50, .95)); }
  86%  { transform: translate(0, 0) scale(1.06) rotate(0); filter: drop-shadow(0 0 5px rgba(255, 200, 50, .8)); }
  94%  { transform: translate(0, 0) scale(.97); filter: none; }
  100% { transform: translate(0, 0) scale(1); filter: none; }
}

/* Lắc lư "ghép sai" MẠNH HƠN (05.12.2026, chủ dự án: "hiệu ứng lắc lư lá bài khi úp xuống (không đúng cặp) mạnh hơn chút"):
   biên độ ~1,6 lần + nghiêng nhẹ, 5 nhịp tắt dần. Mọi keyframe vẫn giữ rotateY(180deg) — xem `lacSai` phía trên. */
.card.wrong .inner { animation: shake .46s cubic-bezier(.36, .07, .19, .97); }
@keyframes shake {
  14% { transform: rotateY(180deg) translateX(-10px) rotate(-4deg); }
  32% { transform: rotateY(180deg) translateX(9px) rotate(3.5deg); }
  50% { transform: rotateY(180deg) translateX(-7px) rotate(-2.5deg); }
  68% { transform: rotateY(180deg) translateX(4px) rotate(1.5deg); }
  84% { transform: rotateY(180deg) translateX(-2px) rotate(-.5deg); }
}
</style>
