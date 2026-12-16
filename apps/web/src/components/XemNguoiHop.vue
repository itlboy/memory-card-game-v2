<script setup lang="ts">
/** Thẻ người chơi mở từ AVATAR ở bất kỳ màn nào (16.12.2026, lib/xem-nguoi.ts) — cùng TheNguoiChoi của bảng xếp hạng. */
import { computed } from 'vue';
import type { NguoiXemThe } from '@/lib/xem-nguoi';
import type { DongBxh } from '@/lib/taikhoan';
import type { UngVien } from '@/lib/thach-dau';
import TheNguoiChoi from './TheNguoiChoi.vue';

const p = defineProps<{ n: NguoiXemThe & { tk: string; toi: boolean }; xu: number; chiXem: boolean }>();
const emit = defineEmits<{ close: []; thach: [soThe: number, n: UngVien] }>();
const d = computed<DongBxh>(() => ({
  name: p.n.ten, avatar: null, mat: p.n.mat, mau: p.n.mau, hh: p.n.hh, qg: p.n.qg, tk: p.n.tk, ol: p.n.ol, toi: p.n.toi,
  totalScore: 0, wins: 0, matches: 0
}));
const thach = (so: number): void => emit('thach', so, { name: p.n.ten, mat: p.n.mat ?? '🙂', mau: p.n.mau, hh: p.n.hh, qg: p.n.qg, tk: p.n.tk, hang: 0, totalScore: 0 });
</script>

<template>
  <Teleport to="body">
    <div class="xem-nguoi-hop">
      <TheNguoiChoi :d="d" :ten="n.ten" :xu="xu" thieu-so :chi-xem="chiXem" :moi-duoc="false" :da-moi="false" @close="emit('close')" @thach="thach" />
    </div>
  </Teleport>
</template>

<style scoped>
/* Trên mọi hộp thoại có avatar (người xem 60, lời mời 95) */
.xem-nguoi-hop { position: relative; z-index: 99; }
</style>
<style>
.xem-nguoi { cursor: pointer; touch-action: manipulation; }
.xem-nguoi:active { transform: scale(.93); }
</style>
