<script setup lang="ts">
/**
 * POPUP "HOÀN THÀNH NHIỆM VỤ" 3 ván online/ngày (14.12.2026, mockup duyệt https://claude.ai/artifact/24bcV3xXFscpm6hrmYF9RZ).
 * Xu ĐÃ cộng trước khi popup bật (lib/nhiem-vu-online.ts `tuNhanNv`) — nút chỉ để đóng. Đồng xu bay từ số thưởng lên viên xu
 * trên thanh trên cùng (nếu có), không thì lên góc phải.
 */
import { nextTick, ref, watch } from 'vue';
import { Check } from 'lucide-vue-next';
import DongXu from './DongXu.vue';
import { t } from '@/lib/i18n';
import { num } from '@/lib/format';
import { sfx } from '@/lib/audio';
import { nvBao, SO_VAN_NV } from '@/lib/nhiem-vu-online';
import { bayXu } from '@/lib/xu-bay';

const xuEl = ref<HTMLElement | null>(null);
const MAU = ['#ffd23f', '#ff5fa8', '#7ad7ff', '#3ddc97', '#b48bff'];
const giay = Array.from({ length: 30 }, (_, k) => {
  const a = (k / 30) * Math.PI * 2, r = 90 + ((k * 37) % 90);
  return { '--m': MAU[k % 5], '--x': `${Math.round(Math.cos(a) * r)}px`, '--y': `${Math.round(Math.sin(a) * r + 60)}px`, '--r': `${(k * 97) % 540}deg`, '--d': `${(k % 6) * 30}ms` };
});

watch(nvBao, async (xu) => {
  if (!xu) return;
  sfx.muaXu(4);
  await nextTick();
  setTimeout(() => {
    const tu = xuEl.value?.getBoundingClientRect();
    if (!tu) return;
    const vi = document.querySelector('.xu-wrap .total')?.getBoundingClientRect()
      ?? { left: window.innerWidth - 60, top: 20, width: 40, height: 30 };
    bayXu(tu, vi, 8);
  }, 1300);
});
const dong = (): void => { nvBao.value = null; };
</script>

<template>
  <Teleport to="body">
    <div v-if="nvBao" class="nvx-phu" @click.self="dong">
      <div class="giay" aria-hidden="true"><i v-for="(g, k) in giay" :key="k" :style="g" /></div>
      <div class="nvx khay" role="dialog" aria-modal="true" :aria-label="t('nv.xong.tieuDe')">
        <span class="tia" aria-hidden="true" />
        <span class="huy" aria-hidden="true"><Check :size="50" :stroke-width="3.6" /></span>
        <b class="tieu">{{ t('nv.xong.tieuDe') }}</b>
        <p class="phu">{{ t('nv.xong.phu', { n: SO_VAN_NV }) }}</p>
        <div class="pip" aria-hidden="true"><span v-for="k in SO_VAN_NV" :key="k" :style="{ '--k': k }"><Check :size="18" :stroke-width="3.4" /></span></div>
        <span ref="xuEl" class="xu"><DongXu :size="34" />+{{ num(nvBao) }}</span>
        <span class="da"><Check :size="15" :stroke-width="3.4" />{{ t('nv.xong.daCong') }}</span>
        <button class="btn-primary nut" type="button" @click="dong">{{ t('nv.xong.nut') }}</button>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.nvx-phu {
  position: fixed; inset: 0; z-index: 62; display: grid; place-items: center; background: rgba(8, 10, 28, .55); animation: nvx-hien .25s both;
  padding: max(20px, env(safe-area-inset-top, 0px)) 20px max(20px, env(safe-area-inset-bottom, 0px));
}
@keyframes nvx-hien { from { opacity: 0; } }
.nvx { position: relative; width: min(340px, 100%); border-radius: 26px; padding: 62px 18px 18px; margin-top: 44px; display: flex; flex-direction: column; align-items: center; gap: 6px; text-align: center;
  animation: nvx-vao .5s .1s cubic-bezier(.2, 1.5, .4, 1) both; }
@keyframes nvx-vao { from { transform: translateY(40px) scale(.8); opacity: 0; } }
.huy { position: absolute; left: calc(50% - 48px); top: -44px; width: 96px; height: 96px; border-radius: 50%; display: grid; place-items: center; color: #fff;
  background: radial-gradient(circle at 50% 35%, #7bf0a6, #22b866 70%); box-shadow: 0 5px 0 #138a49, 0 0 0 6px var(--panel-solid); animation: nvx-nay .55s .35s cubic-bezier(.3, 1.8, .5, 1) both; }
@keyframes nvx-nay { from { transform: scale(0) rotate(-30deg); } }
.tia { position: absolute; left: calc(50% - 130px); top: -126px; width: 260px; height: 260px; border-radius: 50%; pointer-events: none; z-index: -1;
  background: repeating-conic-gradient(rgba(255, 214, 90, .35) 0 9deg, transparent 9deg 22deg);
  -webkit-mask: radial-gradient(circle, #000 25%, transparent 68%); mask: radial-gradient(circle, #000 25%, transparent 68%);
  animation: nvx-xoay 9s linear infinite, nvx-hien .4s .3s both; }
@keyframes nvx-xoay { to { transform: rotate(1turn); } }
.tieu { font-family: var(--font-display); font-weight: 900; font-size: 23px; line-height: 1.15; margin-top: 4px; }
.phu { margin: 0; font-size: 14px; font-weight: 600; color: var(--muted); }
.pip { display: flex; gap: 10px; margin: 8px 0 2px; }
.pip span { width: 34px; height: 34px; border-radius: 50%; display: grid; place-items: center; color: #fff; background: #22b866; box-shadow: 0 3px 0 #138a49;
  animation: nvx-nay .4s calc(.45s + var(--k) * .15s) cubic-bezier(.3, 1.8, .5, 1) both; }
.xu { display: inline-flex; align-items: center; gap: 8px; margin-top: 6px; font-family: var(--font-display); font-weight: 900; font-size: 38px; line-height: 1; color: #d68f00;
  font-variant-numeric: tabular-nums; animation: nvx-dap .5s 1.05s cubic-bezier(.3, 1.7, .5, 1) both; }
:global([data-theme='dark']) .xu { color: #ffc93b; }
@keyframes nvx-dap { from { transform: scale(0); } 60% { transform: scale(1.18); } }
.da { display: inline-flex; align-items: center; gap: 5px; font-size: 13px; font-weight: 700; color: #1f9c56; animation: nvx-hien .3s 1.5s both; }
:global([data-theme='dark']) .da { color: #4fd88a; }
.nut { margin-top: 12px; }
.giay { position: absolute; left: 50%; top: 32%; width: 0; height: 0; pointer-events: none; }
.giay i { position: absolute; width: 7px; height: 11px; border-radius: 2px; background: var(--m); opacity: 0; animation: nvx-no 1.4s calc(.4s + var(--d)) cubic-bezier(.2, .7, .4, 1) both; }
@keyframes nvx-no { 0% { opacity: 1; transform: translate(0, 0) rotate(0); } 100% { opacity: 0; transform: translate(var(--x), var(--y)) rotate(var(--r)); } }
@media (prefers-reduced-motion: reduce) { .nvx, .huy, .pip span, .xu, .da, .tia { animation: none; } .giay { display: none; } }
</style>
