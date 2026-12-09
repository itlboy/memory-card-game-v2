<script setup lang="ts">
/*
 * VẬT ĐỘNG TRÊN HÌNH NỀN QUỐC GIA (03.12.2026, mockup duyệt https://claude.ai/artifact/HZfWWxrwvdzggTxELn1LhP): thuyền Hạ Long +
 * chim, cáp treo + thuyền buồm Brazil, khinh khí cầu Cappadocia, thuyền chợ nổi Thái Lan, xe trên cầu Cổng Vàng, chim trên Vạn Lý
 * Trường Thành, cờ papel picado + bóng bay (ngày) / đèn trời (đêm) Mexico. Dữ liệu: lib/vat-dong-data.ts (SINH bởi tools/canh-quoc-gia.mjs); chuyển động: lib/vat-dong.ts.
 * SVG phủ #app với ĐÚNG viewBox + preserveAspectRatio của hình nền (`center top / cover` của khung 0 70 300 600) → khớp chỗ.
 * TRONG VÁN (`dung`) / giảm chuyển động / tab ẩn: đứng yên (vẽ một lần). Nằm trước MayTroi trong DOM → mây bay trước vật.
 */
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import { canh } from '@/lib/canh';
import { viTri, type Vat } from '@/lib/vat-dong';
import { VAT_DONG } from '@/lib/vat-dong-data';
import { laMay } from '@/lib/giao-dien-may';

const props = defineProps<{ dung: boolean }>();
const dem = ref(false);
/* Giao diện máy tính + cảnh có KHỔ NGANG (tools/canh-quoc-gia.mjs ghép lớp): vật đã dời theo lớp, khung nhìn rộng `W` — khớp ảnh nền ngang */
const ngang = computed(() => (laMay.value ? VAT_DONG[canh.value]?.ngang ?? null : null));
const ds = computed<Vat[]>(() => { const d = ngang.value ?? VAT_DONG[canh.value]; return d ? (dem.value ? d.dem : d.ngay) : []; });
const viewBox = computed(() => `0 70 ${ngang.value?.W ?? 300} 600`);
// Khổ ngang (máy tính): ảnh nền `center center / cover` (09.12.2026) → vật canh giữa dọc (xMidYMid) cho khớp; khổ dọc vẫn neo trên
/** Mỗi vật một nhịp lệch ngẫu nhiên (đổi cảnh thì bốc lại) — vật không cùng lúc xuất hiện. */
const pha = ref<number[]>([]);
watch(ds, (d) => { pha.value = d.map(() => Math.random() * 10); }, { immediate: true });
const nhom = ref<SVGGElement[]>([]);

const giamCD = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
let raf = 0, t = 0, truoc = 0, luocVe = 0;
/** 30 khung/giây là đủ (08.12.2026, chủ dự án: "chơi một lúc thấy hơi nóng máy"): vật trôi rất chậm, 60 khung chỉ gấp đôi việc
 *  tính kiểu + vẽ lại lớp SVG ở trang chủ / sảnh / phòng chờ online — nơi người chơi ngồi lâu. `t` vẫn theo đồng hồ thật. */
const KHUNG_MS = 1000 / 30;
function ve(): void {
  ds.value.forEach((v, i) => {
    const g = nhom.value[i];
    if (!g) return;
    const k = viTri(v, t, pha.value[i] ?? 0);
    g.setAttribute('transform', k.tf);
    g.setAttribute('opacity', String(k.mo));
  });
}
function khung(now: number): void {
  raf = requestAnimationFrame(khung);
  if (truoc && now - luocVe < KHUNG_MS - 2) return;   // -2: rAF 60 Hz lệch vài phần ms vẫn vẽ đúng nhịp 2 khung một lần
  const dt = truoc ? Math.min(0.1, (now - truoc) / 1000) : 0;
  truoc = now; luocVe = now; t += dt;
  ve();
}
const nenChay = (): boolean => !props.dung && !giamCD && !document.hidden && ds.value.length > 0;
function xet(): void {
  if (nenChay()) { if (!raf) { truoc = 0; raf = requestAnimationFrame(khung); } }
  else { cancelAnimationFrame(raf); raf = 0; requestAnimationFrame(ve); }
}
let quan: MutationObserver | undefined;
onMounted(() => {
  dem.value = document.documentElement.dataset.theme === 'dark';
  quan = new MutationObserver(() => { dem.value = document.documentElement.dataset.theme === 'dark'; });
  quan.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  document.addEventListener('visibilitychange', xet);
  xet();
});
onUnmounted(() => { cancelAnimationFrame(raf); quan?.disconnect(); document.removeEventListener('visibilitychange', xet); });
watch(() => props.dung, xet);
watch(ds, () => requestAnimationFrame(() => { ve(); xet(); }), { flush: 'post' });
</script>

<template>
  <svg v-if="ds.length" class="vat-dong" :viewBox="viewBox" :preserveAspectRatio="ngang ? 'xMidYMid slice' : 'xMidYMin slice'" aria-hidden="true">
    <!-- eslint-disable-next-line vue/no-v-html — SVG sinh từ tools/canh-quoc-gia.mjs, không có dữ liệu người dùng -->
    <g v-for="(v, i) in ds" :key="`${canh}-${dem}-${v.id}`" :ref="(el) => { if (el) nhom[i] = el as SVGGElement; }" v-html="v.svg" />
  </svg>
</template>

<style scoped>
.vat-dong { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; z-index: 0; }
</style>
