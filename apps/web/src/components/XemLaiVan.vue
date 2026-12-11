<script setup lang="ts">
import ChuTen from '@/components/ChuTen.vue';
/**
 * XEM LẠI VÁN (10.12.2026, mockup duyệt https://claude.ai/artifact/4RifJp5huH7JDz6kMaUsa6 màn 8 — lib/thach-dau.ts `xemVan`).
 * Dùng CHẾ ĐỘ NGƯỜI XEM của useGameSession: engine dựng từ seed + luật rồi phát lại từng nước theo "đầu đọc" `p` (ms tính từ t0)
 * — lật, ăn, sai, điểm ra y như lúc chơi. Phát / dừng, tua (lùi = dựng lại ván rồi áp im lặng tới mốc), tốc độ 1× 2× 4×.
 */
import { computed, onUnmounted, ref } from 'vue';
import { ChevronLeft, Pause, Play } from 'lucide-vue-next';
import type { KhoiDauVan, NuocVan } from '@mm/engine';
import BoardGrid from './BoardGrid.vue';
import DongXu from './DongXu.vue';
import { useGameSession } from '@/composables/useGameSession';
import { useBoardFit } from '@/composables/useBoardFit';
import { useBackCloser } from '@/composables/useBackGuard';
import { t, bcp, tTen } from '@/lib/i18n';
import { num } from '@/lib/format';
import { sfx } from '@/lib/audio';
import { suKien } from '@/lib/phan-tich';
import { xemVan, type VanDayDu } from '@/lib/thach-dau';

const props = defineProps<{ id: number; nhan?: string }>();
const emit = defineEmits<{ dong: [] }>();
useBackCloser(36, () => true, () => emit('dong'));

const van = ref<VanDayDu | null>(null);
const loi = ref(false);
/** Đầu đọc: ms tính từ t0 của ván. */
const p = ref(0);
const chay = ref(false);
const tocDo = ref(1);
let dau: KhoiDauVan | null = null;
let nuoc: NuocVan[] = [];
let ke = 0;          // nước kế tiếp chưa áp
let truoc = 0;       // performance.now() khung trước

const phien = useGameSession({
  xem: {
    dongHo: () => (dau?.t0 ?? 0) + p.value,
    moiKhung() {
      const bay = performance.now();
      if (chay.value) {
        p.value = Math.min(cuoi.value, p.value + (bay - truoc) * tocDo.value);
        apToi(false);
        if (p.value >= cuoi.value) chay.value = false;
      }
      truoc = bay;
    }
  }
});
const cuoi = computed(() => (van.value ? Math.max(0, ...van.value.nuoc.map((n) => n[2])) + 400 : 0));

function apToi(im: boolean): void {
  while (ke < nuoc.length && nuoc[ke]![2] <= p.value) phien.apNuocXem(nuoc[ke++]!, im);
}
function dungLai(): void {
  if (!dau) return;
  phien.napVan(dau);
  ke = 0;
}
function tua(ms: number): void {
  if (ms < p.value) dungLai();
  p.value = Math.max(0, Math.min(cuoi.value, ms));
  apToi(true);
}
function batTat(): void {
  sfx.select();
  if (!chay.value && p.value >= cuoi.value) { dungLai(); p.value = 0; }
  truoc = performance.now();
  chay.value = !chay.value;
}

void (async () => {
  const v = await xemVan(props.id);
  if (!v?.dau?.cfg) { loi.value = true; return; }
  van.value = v;
  dau = v.dau; nuoc = v.nuoc;
  dungLai();
  truoc = performance.now();
  chay.value = true;
  suKien('xem_lai', { kieu: v.kieu, so_the: v.soThe, cua_toi: v.cuaToi });
})();
onUnmounted(() => { chay.value = false; phien.stop(); });

const g = computed(() => phien.game.value);
const { wrap, fitStyle, xoay } = useBoardFit(() => (g.value ? { cols: g.value.config.cols, rows: g.value.config.rows } : null));
const xu = computed(() => phien.players.value[0]?.score ?? 0);
const giay = (ms: number): string => `${(ms / 1000).toLocaleString(bcp(), { minimumFractionDigits: 1, maximumFractionDigits: 1 })}s`;
const tieuDe = computed(() => props.nhan ? tTen('lsv.vanCua', { ten: props.nhan }) : t('lsv.vanCuaBan'));
const phu = computed(() => {
  const v = van.value;
  if (!v) return '';
  return `${t('thd.nThe', { n: v.soThe })} · ${new Date(v.luc).toLocaleString(bcp(), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}`;
});
</script>

<template>
  <div class="overlay" role="dialog" aria-modal="true" aria-labelledby="xlvTitle">
    <section class="xlv" :style="fitStyle">
      <header class="xlv-dau">
        <button class="btn xlv-lui" type="button" :aria-label="t('menu.quayLai')" @click="emit('dong')"><ChevronLeft :size="22" /></button>
        <h2 id="xlvTitle">{{ t('lsv.xemLai') }}</h2>
      </header>
      <p v-if="loi" class="trong">{{ t('lsv.khongTai') }}</p>
      <p v-else-if="!van" class="trong">{{ t('thd.dangTai') }}</p>
      <template v-else>
        <div class="tam info">
          <span class="n"><b><ChuTen :chu="tieuDe" /></b><span class="mut">{{ phu }}</span></span>
          <span class="tg"><DongXu :size="16" />{{ num(xu) }}</span>
          <span class="tg">{{ phien.matchedCount.value }}/{{ phien.totalPairs.value }}</span>
        </div>
        <div ref="wrap" class="board-wrap">
          <BoardGrid
            v-if="g"
            :cards="phien.cards.value" :cols="g.config.cols" :xoay="xoay"
            :face-up="phien.faceUp.value" :matched="phien.matchedSet.value" :wrong-pair="phien.wrongPair.value"
            :swap="phien.swapPair.value" :vua-mo="phien.vuaMo.value"
            :revealing-all="phien.revealingAll.value" :locked="true" :back="phien.backStyle.value"
          />
        </div>
        <div class="tam dk">
          <div class="dong">
            <button class="btn choi" type="button" :aria-label="chay ? t('lsv.dung') : t('lsv.phat')" @click="batTat">
              <Pause v-if="chay" :size="20" /><Play v-else :size="20" />
            </button>
            <input type="range" min="0" :max="cuoi" step="50" :value="p" :aria-label="t('lsv.tua')" @input="tua(Number(($event.target as HTMLInputElement).value))">
            <span class="tg">{{ giay(p) }}</span>
          </div>
          <div class="dong">
            <span class="mut">{{ t('thd.nLuot', { n: phien.moves.value }) }}</span>
            <span class="toc" role="radiogroup">
              <button v-for="v in [1, 2, 4]" :key="v" class="btn" :class="{ 'thach th-tim': tocDo === v }" type="button" role="radio" :aria-checked="tocDo === v" @click="tocDo = v">{{ v }}×</button>
            </span>
          </div>
        </div>
      </template>
    </section>
  </div>
</template>

<style scoped>
.overlay {
  position: fixed; inset: 0; z-index: 22; display: flex; align-items: center; justify-content: center;
  padding: calc(12px + env(safe-area-inset-top, 0px)) 12px calc(12px + env(safe-area-inset-bottom, 0px));
  background: rgba(10, 12, 32, .55); backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px);
}
.xlv {
  --o: #f1f4fb; --ov: #d5def3; --tim: #8a5cf6;
  width: min(440px, 100%); height: min(780px, 100%); display: flex; flex-direction: column; gap: 10px;
  padding: 14px 14px 16px; background: var(--panel-solid, #fff); border-radius: 28px; overflow: hidden; color: var(--fg);
}
:global([data-theme='dark'] .xlv) { --o: #262d5e; --ov: #3a4384; }
.xlv-dau { display: flex; align-items: center; gap: 8px; }
.xlv-dau h2 { margin: 0; font-family: var(--font-display); font-weight: 900; font-size: 19px; }
.xlv-lui { width: 38px; height: 38px; min-height: 38px; padding: 0; display: grid; place-items: center; flex: none; }
.trong { text-align: center; color: var(--muted); padding: 30px 10px; }
.tam { padding: 10px 12px; border-radius: 18px; background: var(--o); box-shadow: 0 3px 0 var(--ov); }
.info { display: flex; align-items: center; gap: 8px; }
.n { flex: 1; min-width: 0; display: flex; flex-direction: column; line-height: 1.3; }
.n b { font-size: 15px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.mut { color: var(--muted); font-size: 12.5px; }
.tg { display: inline-flex; align-items: center; gap: 4px; padding: 3px 9px; border-radius: 99px; background: var(--panel-solid, #fff);
  font-family: var(--font-display); font-weight: 800; font-size: 13.5px; font-variant-numeric: tabular-nums; white-space: nowrap; }
.board-wrap { position: relative; flex: 1; min-height: 0; display: flex; align-items: center; justify-content: center; }
.board-wrap :deep(.board) { width: var(--fit, 100%); }
.dk { display: grid; gap: 8px; }
.dong { display: flex; align-items: center; gap: 10px; }
.dong .mut { flex: 1; }
.choi { width: 42px; height: 42px; min-height: 42px; padding: 0; display: grid; place-items: center; flex: none; border-radius: 13px; }
input[type='range'] { flex: 1; accent-color: var(--tim); }
.toc { display: inline-flex; gap: 4px; }
.toc .btn { min-height: 30px; min-width: 38px; padding: 0 8px; font-size: 13px; font-weight: 800; }
.toc .btn[aria-checked='true'] { background: var(--tim); color: #fff; border-color: var(--tim); }
</style>
