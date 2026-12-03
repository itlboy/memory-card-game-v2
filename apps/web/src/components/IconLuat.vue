<script setup lang="ts">
/**
 * ICON LUẬT CỦA NGÀY (01.12.2026, chủ dự án duyệt mockup luật của ngày — artifact VpBA7GrSyguKMH1WHuqn1c): icon Lucide
 * trong vòng màu theo nghĩa, nổi khối. `luat` = 'lua' vẽ ngọn lửa chuỗi ngày. Không emoji hệ thống làm icon.
 * `dao` (03.12.2026): nền trắng, icon màu luật — đặt trên ô thạch màu (ô Thử thách trang chủ) để icon khác màu ô.
 */
import { computed } from 'vue';
import { ArrowLeftRight, Bomb, Clover, Crown, Eye, Flame, Heart, Shuffle } from 'lucide-vue-next';
import type { LuatNgay } from '@/lib/thu-thach-ngay';

const props = withDefaults(defineProps<{ luat: LuatNgay | 'lua'; co?: number; vuong?: boolean; dao?: boolean }>(), { co: 22, vuong: false, dao: false });
const BANG = {
  xemTruoc: { ic: Eye, m: '#7c5cf0', d: '#5537c0' },
  bom: { ic: Bomb, m: '#ef4b5f', d: '#b72c3e' },
  trao: { ic: ArrowLeftRight, m: '#18a8b8', d: '#0e7884' },
  thep: { ic: Heart, m: '#f2557d', d: '#b83256' },
  mayMan: { ic: Clover, m: '#f2a51a', d: '#b97700' },
  xao: { ic: Shuffle, m: '#2f7bf6', d: '#1d55b8' },
  trum: { ic: Crown, m: '#9b4dd6', d: '#6c2aa3' },
  lua: { ic: Flame, m: '#ff7a2e', d: '#c4500e' }
} as const;
const b = computed(() => BANG[props.luat]);
const de = computed(() => Math.max(2, Math.round(props.co / 14)));
</script>

<template>
  <span
    class="ic-luat" aria-hidden="true"
    :style="{
      width: `${co}px`, height: `${co}px`, borderRadius: vuong ? `${Math.round(co / 3)}px` : '50%',
      background: dao ? '#fff' : b.m, color: dao ? b.m : undefined,
      boxShadow: dao ? `0 ${de}px 0 rgba(0,0,0,.18)` : `0 ${de}px 0 ${b.d}, inset 0 ${Math.max(1, de - 1)}px 0 rgba(255,255,255,.3)`
    }"
  >
    <component :is="b.ic" :size="Math.round(co * 0.58)" :stroke-width="2.6" :fill="luat === 'thep' ? 'currentColor' : 'none'" />
  </span>
</template>

<style scoped>
.ic-luat { display: inline-grid; place-items: center; flex: none; color: #fff; }
</style>
