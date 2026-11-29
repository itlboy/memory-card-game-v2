<script setup lang="ts">
/**
 * Huy hiệu bậc Chỉ số trí nhớ (hình ở lib/huy-hieu-bac.ts, mockup duyệt 29.11.2026). `diem` = số đè giữa thân; bỏ trống = chỉ hình
 * (nút trang chủ). Cỡ theo bề rộng phần tử cha đặt (`width` qua class/style ngoài), chữ số co theo `--co-so`.
 */
import { computed } from 'vue';
import { svgHuyHieu } from '@/lib/huy-hieu-bac';

const props = defineProps<{ bac: number; diem?: number | null }>();
const hinh = computed(() => svgHuyHieu(props.bac));
</script>

<template>
  <span class="hhb" :class="`b${bac}`">
    <!-- eslint-disable-next-line vue/no-v-html -- SVG do lib tự dựng, không có dữ liệu người dùng -->
    <span class="hinh" v-html="hinh" />
    <b v-if="diem != null" class="so" :class="{ dai: diem >= 1000 }">{{ diem }}</b>
  </span>
</template>

<style scoped>
.hhb { position: relative; display: inline-block; aspect-ratio: 1; width: 100%; }
.hinh, .hinh :deep(svg) { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }
.so {
  position: absolute; left: 0; right: 0; top: var(--top, 45%); transform: translateY(-50%); z-index: 1;
  text-align: center; font: 900 var(--co-so, 22px)/1 var(--font-display); letter-spacing: -.01em; font-variant-numeric: tabular-nums;
  color: var(--so); text-shadow: var(--bong);
}
.so.dai { font-size: calc(var(--co-so, 22px) * .8); }
.b0 { --so: #4a2208; --bong: 0 1px 0 rgba(255, 220, 180, .7); --top: 44%; }
.b1 { --so: #2b3346; --bong: 0 1px 0 rgba(255, 255, 255, .8); --top: 44%; }
.b2 { --so: #5a3a00; --bong: 0 1px 0 rgba(255, 250, 215, .85); --top: 45%; }
.b3 { --so: #12385a; --bong: 0 1px 0 rgba(255, 255, 255, .85); --top: 46%; }
.b4 { --so: #ffffff; --bong: 0 1px 0 #1c3a8a, 0 0 8px rgba(40, 110, 255, .8); --top: 46%; }
/* Lớp động trong SVG — chỉ transform/opacity */
.hinh :deep(.lap) { animation: hhb-lap 2.4s ease-in-out infinite; transform-origin: center; transform-box: fill-box; }
.hinh :deep(.lap.d2) { animation-delay: .8s; }
.hinh :deep(.lap.d3) { animation-delay: 1.6s; }
.hinh :deep(.quet) { animation: hhb-quet 3.4s ease-in-out infinite; }
.hinh :deep(.toa) { animation: hhb-toa 3s ease-in-out infinite; transform-origin: center; transform-box: fill-box; }
.hinh :deep(.xoay) { animation: hhb-xoay 14s linear infinite; }
.hinh :deep(.xoay.cham) { animation-duration: 30s; }
@keyframes hhb-lap { 0%, 100% { opacity: 0; transform: scale(.3); } 50% { opacity: 1; transform: scale(1); } }
@keyframes hhb-quet { 0% { transform: translateX(-70px); } 55%, 100% { transform: translateX(90px); } }
@keyframes hhb-toa { 50% { opacity: .55; transform: scale(1.06); } }
@keyframes hhb-xoay { to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) { .hinh :deep(.lap), .hinh :deep(.quet), .hinh :deep(.toa), .hinh :deep(.xoay) { animation: none; } }
</style>
