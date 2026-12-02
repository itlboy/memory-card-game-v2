<script setup lang="ts">
/**
 * NGƯỜI ĐANG XEM VÁN CỦA MÌNH (02.12.2026, mockup duyệt https://claude.ai/artifact/LFxgEJ3vLzAfZuDUQSk2cC màn 3; lib/xem-van.ts).
 * Không mất tập trung (luật bàn chơi): CHỈ hiện khi có người xem — một viên con mắt + số ở cuối hàng HUD, không thêm hàng.
 * Bấm viên → hộp nhỏ hai công tắc (lối tắt của Cài đặt): "Cho người khác xem" / "Cho người xem tương tác".
 * Emoji người xem thả: hiện NHỎ ở mép phải bàn, bay lên rồi tắt (tắt tương tác thì không có).
 */
import { ref } from 'vue';
import { Eye } from 'lucide-vue-next';
import { t } from '@/lib/i18n';
import { sfx } from '@/lib/audio';
import { useBackCloser } from '@/composables/useBackGuard';
import { vChamNgoai } from '@/lib/cham-ngoai';
import { moChucNang } from '@/lib/phan-tich';
import { choTuongTac, choXemVan, datChoTuongTac, datChoXemVan, emojiDen, soNguoiXem } from '@/lib/xem-van';

const mo = ref(false);
useBackCloser(40, () => mo.value, () => { mo.value = false; });
const coApp = typeof document !== 'undefined' && !!document.getElementById('app');
function bam(): void { sfx.select(); mo.value = !mo.value; if (mo.value) moChucNang('xv_hop', { n: soNguoiXem.value }); }
function doiXem(): void { sfx.select(); datChoXemVan(!choXemVan.value); moChucNang('xv_cho', { bat: choXemVan.value, tu: 'ban' }); if (!choXemVan.value) mo.value = false; }
function doiTt(): void { sfx.select(); datChoTuongTac(!choTuongTac.value); moChucNang('xv_tt', { bat: choTuongTac.value, tu: 'ban' }); }
</script>

<template>
  <button v-if="soNguoiXem > 0" data-phang class="vien xv-vien" type="button" :aria-label="t('xv.dangXemMinh', { n: soNguoiXem })" @click="bam">
    <Eye :size="16" aria-hidden="true" /><b>{{ soNguoiXem }}</b>
  </button>
  <Teleport to="#app" :disabled="!coApp">
    <div v-if="mo" class="xv-hop khay" role="dialog" :aria-label="t('xv.tieuDeHop')" v-cham-ngoai="() => { mo = false; }">
      <p class="xv-tieu"><Eye :size="18" aria-hidden="true" /> {{ t('xv.dangXemMinh', { n: soNguoiXem }) }}</p>
      <button data-phang class="xv-ct" type="button" role="switch" :aria-checked="choXemVan" @click="doiXem">
        <span>{{ t('xv.choXem') }}</span><i class="ct-xv" :class="{ bat: choXemVan }" aria-hidden="true" />
      </button>
      <button v-if="choXemVan" data-phang class="xv-ct" type="button" role="switch" :aria-checked="choTuongTac" @click="doiTt">
        <span>{{ t('xv.choTt') }}</span><i class="ct-xv" :class="{ bat: choTuongTac }" aria-hidden="true" />
      </button>
    </div>
    <div class="xv-mep" aria-hidden="true">
      <span v-for="(x, i) in emojiDen" :key="x.id" class="xv-em" :style="{ top: `${28 + ((x.id * 37) % 40)}%`, '--tre': `${i * 0}ms` }">{{ x.e }}</span>
    </div>
  </Teleport>
</template>

<style scoped>
/* Y HỆT viên HUD (HudBar `.vien`) — tự mang kiểu vì `:slotted` của HudBar không với tới gốc component con */
.xv-vien {
  flex: none; display: inline-flex; align-items: center; gap: 5px; cursor: pointer;
  height: 34px; padding: 0 11px; border-radius: 999px; white-space: nowrap; font: inherit;
  background: var(--panel-solid); color: var(--fg);
  border: var(--vien-vien, 1px solid var(--line)); box-shadow: var(--elev-1);
}
.xv-vien b { font-family: var(--font-display); font-weight: 800; font-size: 16px; line-height: 1; font-variant-numeric: tabular-nums; }
.xv-vien svg { flex: none; color: var(--accent); }
.xv-hop {
  position: absolute; z-index: 30; right: 12px; top: calc(env(safe-area-inset-top, 0px) + 64px); width: min(280px, calc(100% - 24px));
  padding: 12px; border-radius: 18px; display: flex; flex-direction: column; gap: 8px;
  animation: xv-vao .18s ease-out;
}
@keyframes xv-vao { from { transform: translateY(-6px) scale(.97); opacity: 0; } }
.xv-tieu { margin: 0; display: flex; align-items: center; gap: 6px; font-family: var(--font-display); font-weight: 800; font-size: 15px; }
.xv-ct {
  display: flex; align-items: center; gap: 10px; width: 100%; text-align: start; border: 0; background: var(--bg-soft, rgba(0, 0, 0, .04));
  color: inherit; font: 700 14px/1.25 var(--font-body, inherit); border-radius: 12px; padding: 10px 12px; cursor: pointer;
}
.xv-ct > span { flex: 1; min-width: 0; }
.ct-xv { position: relative; flex: none; width: 38px; height: 22px; border-radius: 999px; background: var(--line); }
.ct-xv::after { content: ''; position: absolute; top: 3px; left: 3px; width: 16px; height: 16px; border-radius: 50%; background: #fff; box-shadow: 0 1px 3px rgba(0, 0, 0, .3); transition: left .15s; }
.ct-xv.bat { background: linear-gradient(#a3ec72 -40%, #46ad22 70%); }
.ct-xv.bat::after { left: 19px; }
/* Mép phải bàn: nhỏ, không đè giữa bàn, không bắt chạm */
.xv-mep { position: absolute; right: 2px; top: 0; bottom: 0; width: 36px; pointer-events: none; z-index: 16; overflow: hidden; }
.xv-em { position: absolute; right: 4px; font-size: 22px; line-height: 1; animation: xv-em 2.1s ease-out forwards; }
@keyframes xv-em {
  0% { transform: translateX(26px); opacity: 0; }
  14% { transform: translateX(0); opacity: 1; }
  70% { opacity: 1; }
  100% { transform: translateY(-48px); opacity: 0; }
}
@media (prefers-reduced-motion: reduce) { .xv-em { animation-duration: 1.2s; } }
</style>
