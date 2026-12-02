<script setup lang="ts">
/**
 * POPUP NHẬN QUÀ (lib/qua.ts, 02.12.2026): lời nhắn của Lật Thẻ + số xu tặng, một nút Nhận. Hộp thoại giữa màn như hộp xin đánh giá.
 */
import { computed } from 'vue';
import { Gift } from 'lucide-vue-next';
import DongXu from './DongXu.vue';
import { t } from '@/lib/i18n';
import { num } from '@/lib/format';
import { sfx } from '@/lib/audio';
import { nhanQua, quaCho } from '@/lib/qua';

const q = computed(() => quaCho.value[0] ?? null);
function nhan(): void {
  if (!q.value) return;
  const xu = nhanQua(q.value.id);
  if (xu > 0) sfx.muaXu(4);
}
</script>

<template>
  <Teleport to="body">
    <div v-if="q" class="qua-phu">
      <div class="qua khay" role="dialog" aria-modal="true" :aria-label="t('qua.tieuDe')">
        <span class="qua-ic" aria-hidden="true"><Gift :size="30" :stroke-width="2.4" /></span>
        <b class="qua-tieu">{{ t('qua.tieuDe') }}</b>
        <p class="qua-loi">{{ q.loi }}</p>
        <span class="qua-xu"><DongXu :size="26" />+{{ num(q.xu) }}</span>
        <button class="btn-primary qua-nut" type="button" @click="nhan">{{ t('qua.nhan') }}</button>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.qua-phu {
  position: fixed; inset: 0; z-index: 60; display: grid; place-items: center; background: rgba(8, 10, 28, .5);
  padding: max(20px, env(safe-area-inset-top, 0px)) 20px max(20px, env(safe-area-inset-bottom, 0px));
}
.qua { width: min(340px, 100%); border-radius: 24px; padding: 22px 20px 18px; display: flex; flex-direction: column; align-items: center; gap: 10px; text-align: center; animation: qua-vao .28s cubic-bezier(.2, 1.4, .4, 1); }
@keyframes qua-vao { from { transform: scale(.85); opacity: 0; } }
.qua-ic { width: 60px; height: 60px; border-radius: 50%; display: grid; place-items: center; color: #fff; background: linear-gradient(#ff8fb6, #e9437a); box-shadow: 0 4px 0 #b52a5a; }
.qua-tieu { font-family: var(--font-display); font-weight: 900; font-size: 20px; }
.qua-loi { margin: 0; font-size: 15px; font-weight: 600; line-height: 1.45; white-space: pre-line; overflow-wrap: anywhere; }
.qua-xu { display: inline-flex; align-items: center; gap: 6px; font-family: var(--font-display); font-weight: 900; font-size: 26px; color: #c78400; font-variant-numeric: tabular-nums; }
.qua-nut { width: 100%; min-height: 48px; margin-top: 4px; }
@media (prefers-reduced-motion: reduce) { .qua { animation: none; } }
</style>
