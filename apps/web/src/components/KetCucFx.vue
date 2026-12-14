<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted } from 'vue';
import { sfx } from '@/lib/audio';
import { HIEN_BANG_MS, chayCanh, chonCanh, dongAnUi } from '@/lib/ketcuc-fx';
import type { LoaiKetCuc } from '@/lib/ketcuc-fx';
import { chonThu, dungCanh } from '@/lib/ketcuc-hinh';
import { rung } from '@/lib/rung';
import { t, td } from '@/lib/i18n';

/**
 * HIỆU ỨNG KẾT VÁN — component DUY NHẤT cho mọi kết cục (14.12.2026, mockup duyệt
 * https://claude.ai/artifact/3qy53JXDCxWS1yUDx9L4ZJ).
 *
 * Hình (nền màu, con vật, chữ, pháo hoa, sấm chớp, nước mắt) dựng sẵn thành HTML ở `lib/ketcuc-hinh.ts`
 * và chạy bằng CSS (`styles/ketcuc-fx.css`); phần JS (`chayCanh`) chỉ còn gợn lá bài, rung màn, rung máy.
 * Nằm DƯỚI bảng kết quả (z 16 < 17), không chặn chạm.
 */
const props = defineProps<{
  loai: LoaiKetCuc;
  /** Seed của ván — bốc CON VẬT tất định (F5 hay view online dựng lại không đổi con). */
  seed?: number;
  /** Ván vừa phá kỷ lục → cảnh thắng + băng vàng KỶ LỤC MỚI. */
  kyLuc?: boolean;
  /** Ván MỘT MÌNH → thua thì viên chữ là dòng an ủi "còn N cặp". Đấu máy / online / nhiều
   *  người thì viên chữ động viên chung (chủ dự án 14.10.2026: đấu máy hiện y như đấu người). */
  motMinh?: boolean;
  /** Xem thử (khu debug): không có chỗ gọi nào phát tiếng gốc (thắng/hoà) nên tự phát. */
  xemThu?: boolean;
}>();

const canh = computed(() => chonCanh(props.loai, { kyLuc: props.kyLuc }));
/** Số cặp còn úp lúc thua — đếm từ DOM bàn thẻ, đúng cho cả offline lẫn online. */
const capConLai = typeof document === 'undefined' ? 0 : Math.floor(document.querySelectorAll('.board button.card:not(.done)').length / 2);

/** Tiêu đề ba cảnh — cỡ chữ CHUNG theo câu dài nhất của ngôn ngữ đang dùng (chủ dự án: "một màu, một size chữ chung"). */
const TIEU_DE = computed(() => ({ thang: t('fx.chienThang'), thua: t('fx.thuaRoi'), hoa: t('fx.hoa') }));
const coChu = computed(() => {
  const dai = Math.max(...Object.values(TIEU_DE.value).map((s) => [...s.replace(/\|/g, ' ')].length));
  return `min(40px, 11.5cqw, ${(270 / (dai * 0.62)).toFixed(1)}px)`;
});
const hinh = computed(() => {
  const c = canh.value, td0 = TIEU_DE.value;
  const thu = chonThu(props.seed ?? 7);
  if (c === 'thua') return dungCanh(c, thu, { tieuDe: td0.thua, vien: props.motMinh ? dongAnUi(capConLai) : t('fx.vanSau'), anUi: props.motMinh });
  if (c === 'hoa') return dungCanh(c, thu, { tieuDe: td0.hoa, vien: t('fx.ngangTai') });
  return dungCanh(c, thu, { tieuDe: td0.thang });
});

let don: (() => void) | undefined;
onMounted(() => {
  if (props.xemThu) {
    if (canh.value === 'thang' || canh.value === 'ky-luc') sfx.victory();
    else if (canh.value === 'hoa') sfx.win();
  }
  if (canh.value === 'thua') { sfx.suTuKhoc(); sfx.sam(); }
  else {
    sfx.phaoHoaDem();
    if (canh.value === 'hoa') sfx.chuotHoa(); else sfx.gauCuoi();
  }
  if (canh.value === 'ky-luc') sfx.kyLuc();
  const giam = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  don = chayCanh(canh.value, {
    la: () => [...document.querySelectorAll<HTMLElement>('.board button.card')],
    ban: () => document.querySelector<HTMLElement>('.board'),
    man: () => document.getElementById('app'),
    rung: (n) => (n <= 1 ? rung.sai() : rung.ghep(n)),
    giamChuyenDong: giam
  });
});
onBeforeUnmount(() => don?.());
</script>

<template>
  <div
    class="ketcuc-fx" :style="{ '--hien-bang': `${HIEN_BANG_MS[canh]}ms`, '--kc-co': coChu }"
    :data-loai="loai" :data-canh="canh" :aria-label="td(`fx.canh.${canh}`)" aria-hidden="true"
  >
    <!-- Hình dựng từ lib/ketcuc-hinh.ts: SVG tự vẽ + chữ đã thoát ký tự (không có dữ liệu người dùng) -->
    <div class="fx-hinh" v-html="hinh" />
    <div v-if="canh === 'ky-luc'" class="fx-bang">{{ t('fx.kyLucMoi') }}</div>
  </div>
</template>
