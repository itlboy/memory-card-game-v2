<script setup lang="ts">
/**
 * XIN THÔNG BÁO ĐÚNG LÚC (11.12.2026, mockup duyệt https://claude.ai/artifact/6whT21EBcbxGn8SVXcNeUF).
 *  - `o`: ô cam + hai nút Để sau / Bật thông báo — trong popup "Đã gửi lời thách" (ThachGui).
 *  - `dai`: dải cam gọn + nút Bật + × — đầu tab Thách đấu khi có lời thách chờ (ThachTab).
 * Máy đã chặn thông báo → ô đỏ + "Mở Cài đặt" (iOS mở thẳng; Android hiện đường đi). Luật hỏi ở lib/thong-bao (`nenHoi`).
 */
import { ref } from 'vue';
import { Bell, BellOff, Settings, X } from 'lucide-vue-next';
import { t } from '@/lib/i18n';
import { sfx } from '@/lib/audio';
import { batTuChoHoi, biChan, boQuaHoi, moCaiDatMay, type ChoHoi } from '@/lib/thong-bao';

const props = defineProps<{ cho: ChoHoi; kieu: 'o' | 'dai' }>();
const emit = defineEmits<{ xong: [bat: boolean] }>();
const dang = ref(false);
const chiDuong = ref(false);
const daBat = ref(false);

async function bat(): Promise<void> {
  sfx.select();
  if (biChan.value) { if (!moCaiDatMay(props.cho)) chiDuong.value = true; return; }
  if (dang.value) return;
  dang.value = true;
  const kq = await batTuChoHoi(props.cho).finally(() => { dang.value = false; });
  if (kq === 'bat') { daBat.value = true; setTimeout(() => emit('xong', true), 1400); }
}
function deSau(): void { sfx.select(); boQuaHoi(props.cho); emit('xong', false); }
</script>

<template>
  <div v-if="daBat" class="htb da-bat" :class="kieu" role="status"><span class="ic xanh"><Bell :size="18" /></span><span class="hc"><b>{{ t('thd.tbDaBat') }}</b></span></div>
  <template v-else-if="kieu === 'o'">
    <div class="htb o" :class="{ chan: biChan }">
      <span class="ic" :class="biChan ? 'do' : 'cam'"><component :is="biChan ? BellOff : Bell" :size="20" /></span>
      <span class="hc">
        <b>{{ biChan ? t('tbh.chanTd') : t('tbh.guiTd') }}</b>
        <small>{{ chiDuong ? t('thd.tbChanPhu') : biChan ? t('tbh.chanPhu') : t('tbh.guiPhu') }}</small>
      </span>
    </div>
    <div class="htb-nut">
      <button class="btn thach" type="button" @click="deSau">{{ t('thd.pp.deSau') }}</button>
      <button class="btn-primary thach" :class="biChan ? 'th-cam' : 'th-xanh'" type="button" :disabled="dang" @click="bat">
        <component :is="biChan ? Settings : Bell" :size="18" :stroke-width="2.6" />{{ biChan ? t('tbh.moCaiDat') : t('tbh.batTb') }}
      </button>
    </div>
  </template>
  <div v-else class="htb dai" :class="{ chan: biChan }">
    <span class="ic" :class="biChan ? 'do' : 'cam'"><component :is="biChan ? BellOff : Bell" :size="18" /></span>
    <span class="hc">
      <b>{{ biChan ? t('tbh.chanTd') : t('tbh.tabTd') }}</b>
      <small>{{ chiDuong || biChan ? t('thd.tbChanPhu') : t('tbh.tabPhu') }}</small>
    </span>
    <button class="btn-primary thach th-nho bat" :class="biChan ? 'th-cam' : 'th-xanh'" type="button" :disabled="dang" @click="bat">{{ biChan ? t('tbh.moCaiDat') : t('thd.tbNut') }}</button>
    <button class="an thach th-nho" type="button" :aria-label="t('thd.pp.deSau')" @click="deSau"><X :size="16" :stroke-width="3" /></button>
  </div>
</template>

<style scoped>
.htb { display: flex; align-items: center; gap: 10px; text-align: start; border-radius: 18px; padding: 12px;
  background: color-mix(in srgb, #f59e0b 13%, var(--panel-soft)); box-shadow: inset 0 0 0 1.5px color-mix(in srgb, #f59e0b 45%, transparent); animation: htb-len .35s both; }
.htb.chan { background: color-mix(in srgb, #ef4b5f 11%, var(--panel-soft)); box-shadow: inset 0 0 0 1.5px color-mix(in srgb, #ef4b5f 40%, transparent); }
.htb.da-bat { background: color-mix(in srgb, #22b35e 13%, var(--panel-soft)); box-shadow: inset 0 0 0 1.5px color-mix(in srgb, #22b35e 45%, transparent); }
.htb.o { margin-bottom: 12px; }
.htb.dai { flex: none; padding: 9px 8px 9px 10px; }
@keyframes htb-len { from { opacity: 0; transform: translateY(6px); } }
.ic { flex: none; width: 40px; height: 40px; border-radius: 13px; display: grid; place-items: center; color: #fff; }
.dai .ic, .da-bat .ic { width: 36px; height: 36px; border-radius: 12px; }
.ic.cam { background: linear-gradient(#ffb547, #f08c12); box-shadow: 0 3px 0 #b8650a; }
.ic.do { background: linear-gradient(#ff7a8a, #e5485c); box-shadow: 0 3px 0 #a92c3c; }
.ic.xanh { background: linear-gradient(#5be08f, #22b35e); box-shadow: 0 3px 0 #168a45; }
.hc { flex: 1; min-width: 0; display: grid; line-height: 1.3; }
.hc b { font-family: var(--font-display); font-weight: 900; font-size: 16px; }
.dai .hc b, .da-bat .hc b { font-size: 15px; }
.hc small { color: var(--muted); font-size: 12.5px; font-weight: 600; }
.htb-nut { display: grid; grid-template-columns: 1fr 1.5fr; gap: 10px; }
.htb-nut button { min-height: 50px; margin: 0; display: inline-flex; align-items: center; justify-content: center; gap: 7px; }
.htb .bat { flex: none; width: auto; min-width: 0; min-height: 36px; margin: 0; padding: 0 16px; font-size: 15px; }
.htb .an { flex: none; width: 28px; min-width: 0; height: 28px; min-height: 28px; padding: 0; border-radius: 9px; color: var(--muted); display: grid; place-items: center; cursor: pointer; }
@media (prefers-reduced-motion: reduce) { .htb { animation: none; } }
</style>
