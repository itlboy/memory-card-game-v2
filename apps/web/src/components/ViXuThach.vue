<script setup lang="ts">
/**
 * VÍ XU CHẠY Ở KẾT QUẢ THÁCH ĐẤU (23.12.2026, chủ dự án: "làm hiệu ứng cộng xu lúc Thắng và Thua… cho nó thực tế, hiện tại cộng ngầm
 * trừ ngầm khó thấy"). Hàng "Ví: N xu" đặt dưới thẻ thưởng/mất cược: số trong ví chạy từ `truoc` tới `sau`.
 *  - Được xu (thắng / hoàn): đồng xu bay TỪ thẻ thưởng (`tuEl`) VÀO ví, mỗi đồng "keng", số đếm lên, chip "+N" vàng.
 *  - Mất xu (thua cược): đồng xu bay TỪ ví RA thẻ mất cược, số đếm xuống đỏ, chip "−N".
 * Cược đã trừ lúc đặt (gửi lời thách / vào bàn) nên khi thua ví KHÔNG đổi nữa — hàng này cho thấy ván này đã lấy đi bao nhiêu:
 * `truoc` = số dư trước khi đặt cược, `sau` = số dư bây giờ. Dùng lib/xu-bay (cùng hiệu ứng tiêu xu); giảm chuyển động → chỉ đổi số.
 * Đang hiện thì App không báo dòng "Thắng thách +N xu" (`viThachHien`) — khỏi báo hai lần.
 */
import { computed, onMounted, onUnmounted, ref } from 'vue';
import DongXu from './DongXu.vue';
import { t } from '@/lib/i18n';
import { num } from '@/lib/format';
import { sfx } from '@/lib/audio';
import { rung } from '@/lib/rung';
import { bayXu, chaySo, soDongXu } from '@/lib/xu-bay';
import { viThachHien } from '@/lib/thach-dau';

/** `tre` = ms chờ trước khi chạy (khớp lúc thẻ thưởng nảy xong). */
const props = withDefaults(defineProps<{ truoc: number; sau: number; tuEl?: HTMLElement | null; tre?: number }>(), { tuEl: null, tre: 1150 });

const hien = ref(props.truoc);
const chay = ref(false);
const xong = ref(false);
const dap = ref(0);
const xuEl = ref<HTMLElement | null>(null);
const chenh = computed(() => props.sau - props.truoc);
const cong = computed(() => chenh.value > 0);

let hen = 0;
let huy: () => void = () => undefined;
onMounted(() => {
  viThachHien.value++;
  hen = window.setTimeout(() => {
    const vi = xuEl.value?.getBoundingClientRect();
    const the = props.tuEl?.getBoundingClientRect() ?? vi;
    if (!vi || !the) { hien.value = props.sau; xong.value = true; return; }
    chay.value = true;
    const n = soDongXu(Math.abs(chenh.value));
    const khiCham = (i: number): void => {
      dap.value++;
      if (cong.value) sfx.xuRoi(i); else sfx.xuRoi(n + i);
    };
    // Được xu: thẻ thưởng → ví. Mất xu: ví → thẻ mất cược.
    const ms = cong.value ? bayXu(the, vi, n, khiCham) : bayXu(vi, the, n, khiCham);
    huy = chaySo(props.truoc, props.sau, (v) => { hien.value = v; }, Math.max(700, ms - 150), cong.value ? 350 : 60);
    hen = window.setTimeout(() => {
      xong.value = true;
      if (cong.value) rung.ghep(2); else rung.sai();
    }, Math.max(760, ms));
  }, props.tre);
});
onUnmounted(() => { clearTimeout(hen); huy(); viThachHien.value = Math.max(0, viThachHien.value - 1); });
</script>

<template>
  <div v-if="chenh !== 0" class="vi-thach" :class="{ cong, tru: !cong, chay, xong }" role="status">
    <span ref="xuEl" :key="dap" class="vt-xu" :class="{ nay: dap > 0 }"><DongXu :size="24" /></span>
    <span class="vt-so">{{ t('thd.cuoc.vi', { n: num(hien) }) }}</span>
    <span class="vt-chip" aria-hidden="true">{{ cong ? '+' : '−' }}{{ num(Math.abs(chenh)) }}</span>
  </div>
</template>

<style scoped>
.vi-thach {
  display: flex; align-items: center; gap: 9px; padding: 8px 12px 8px 9px; border-radius: 16px;
  background: color-mix(in srgb, var(--fg) 6%, transparent); box-shadow: inset 0 0 0 1.5px color-mix(in srgb, var(--fg) 10%, transparent);
  animation: vt-vao .35s .5s cubic-bezier(.2, 1.4, .4, 1) both;
}
@keyframes vt-vao { from { transform: translateY(8px); opacity: 0; } }
.vt-xu { flex: none; width: 34px; height: 34px; border-radius: 11px; display: grid; place-items: center; background: color-mix(in srgb, #ffc531 22%, transparent); }
.vt-xu.nay { animation: vt-nay .28s cubic-bezier(.3, 1.8, .5, 1); }
@keyframes vt-nay { 40% { transform: scale(1.28); } }
.vt-so { flex: 1; min-width: 0; font-family: var(--font-display); font-weight: 900; font-size: 18px; line-height: 1.1; font-variant-numeric: tabular-nums; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; transition: color .3s; }
.vt-chip { flex: none; padding: 4px 10px; border-radius: 99px; font-family: var(--font-display); font-weight: 900; font-size: 15px; line-height: 1.15; font-variant-numeric: tabular-nums; opacity: 0; transform: scale(.6); }
.chay .vt-chip { animation: vt-chip .45s cubic-bezier(.3, 1.7, .5, 1) both; }
@keyframes vt-chip { to { opacity: 1; transform: scale(1); } }
.cong .vt-chip { background: linear-gradient(#ffe066, #fbbf24); color: #5a3a00; box-shadow: 0 3px 0 #c98f0a; }
.tru .vt-chip { background: #e5485c; color: #fff; box-shadow: 0 3px 0 #b02a3d; }
.cong.chay:not(.xong) .vt-so { color: #b97800; }
.tru.chay:not(.xong) .vt-so { color: #e2475c; }
:global([data-theme='dark'] .vi-thach.cong.chay:not(.xong) .vt-so) { color: #ffcf4d; }
:global([data-theme='dark'] .vi-thach.tru.chay:not(.xong) .vt-so) { color: #ff8593; }
.tru.chay:not(.xong) .vt-xu { animation: vt-lac .3s ease-in-out 2; }
@keyframes vt-lac { 25% { transform: translateX(-3px) rotate(-6deg); } 75% { transform: translateX(3px) rotate(6deg); } }
@media (prefers-reduced-motion: reduce) { .vi-thach, .vt-xu.nay, .chay .vt-chip, .tru.chay:not(.xong) .vt-xu { animation: none; } .vt-chip { opacity: 1; transform: none; } }
</style>
