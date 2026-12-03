<script setup lang="ts">
/**
 * Popup MỞ KHOÁ CHẶNG 6 · THẦN THOẠI (03.12.2026, mockup duyệt https://claude.ai/artifact/41sXkLSkK9AKGFio5bKdoW):
 * hiện MỘT lần, lần đầu thắng màn 75, nằm trên bảng kết quả. "Vào chặng 6" → bản đồ Chiến dịch (tự cuộn tới 76);
 * "Để sau" → đóng, bảng kết quả vẫn đó.
 */
import { t } from '@/lib/i18n';
import { Crown, Heart, Layers, Timer } from 'lucide-vue-next';
import { onMounted, ref } from 'vue';

const emit = defineEmits<{ vao: []; dong: [] }>();
const btn = ref<HTMLButtonElement | null>(null);
onMounted(() => btn.value?.focus());
</script>

<template>
  <div class="overlay" role="dialog" aria-modal="true" :aria-label="t('cd.tt.tieuDe')" @keydown.esc="emit('dong')">
    <div class="panel hop">
      <div class="huy" aria-hidden="true"><Crown :size="46" :stroke-width="2.2" /></div>
      <h2>{{ t('cd.tt.tieuDe') }}</h2>
      <p class="mo-ta">{{ t('cd.tt.moTa') }}</p>
      <ul class="dong">
        <li><span class="ic tim"><Heart :size="14" /></span>{{ t('cd.tt.tim') }}</li>
        <li><span class="ic luat"><Layers :size="14" /></span>{{ t('cd.tt.luat') }}</li>
        <li><span class="ic gio"><Timer :size="14" /></span>{{ t('cd.tt.gio') }}</li>
      </ul>
      <button ref="btn" class="btn thach th-tim th-to vao" type="button" @click="emit('vao')">{{ t('cd.tt.vao') }}</button>
      <button class="btn thach sau" type="button" @click="emit('dong')">{{ t('cd.tt.sau') }}</button>
    </div>
  </div>
</template>

<style scoped>
.overlay {
  position: fixed; inset: 0; z-index: 30; display: flex; align-items: center; justify-content: center;
  padding: 20px; background: rgba(6, 9, 18, .62);
  padding-top: calc(20px + env(safe-area-inset-top, 0px));
  padding-bottom: calc(20px + env(safe-area-inset-bottom, 0px));
}
.hop {
  --tt: #9b3dd6; --tt2: #e0435f;
  width: 100%; max-width: 340px; text-align: center;
  /* .panel của skin tự vẽ viền/bóng — vòng tím dùng outline để không giành với nó */
  outline: 3px solid var(--tt); outline-offset: -3px;
}
:root[data-theme='dark'] .hop { --tt: #b468ec; --tt2: #ff6b86; }
.huy {
  width: 84px; height: 84px; margin: 0 auto 10px; border-radius: 24px; color: #fff;
  display: grid; place-items: center;
  background: linear-gradient(150deg, var(--tt), var(--tt2));
  box-shadow: 0 4px 0 color-mix(in srgb, var(--tt) 60%, #000);
}
h2 { margin: 0; font-size: var(--text-xl); }
.mo-ta { margin: 6px 0 0; color: var(--muted); font-size: var(--text-md); }
.dong { list-style: none; margin: 14px 0; padding: 0; display: flex; flex-direction: column; gap: 6px; text-align: start; }
.dong li {
  display: flex; align-items: center; gap: 8px; padding: 7px 10px; border-radius: 12px;
  background: var(--panel-soft); font-weight: 700; font-size: var(--text-sm);
}
.ic { flex: none; width: 22px; height: 22px; border-radius: 7px; display: grid; place-items: center; color: #fff; }
.ic.tim { background: #e0435f; }
.ic.luat { background: #64748b; }
.ic.gio { background: #f08a24; }
.vao { width: 100%; min-height: 52px; }
.sau { margin-top: 10px; width: 100%; min-height: 44px; }
</style>
