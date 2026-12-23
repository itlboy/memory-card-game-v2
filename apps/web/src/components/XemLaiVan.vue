<script setup lang="ts">
import ChuTen from '@/components/ChuTen.vue';
/**
 * XEM LẠI VÁN (10.12.2026, mockup duyệt https://claude.ai/artifact/4RifJp5huH7JDz6kMaUsa6 màn 8 — lib/thach-dau.ts `xemVan`).
 * Dùng CHẾ ĐỘ NGƯỜI XEM của useGameSession: engine dựng từ seed + luật rồi phát lại từng nước theo "đầu đọc" `p` (ms tính từ t0)
 * — lật, ăn, sai, điểm ra y như lúc chơi. Phát / dừng, tua (lùi = dựng lại ván rồi áp im lặng tới mốc), tốc độ 1× 2× 4×.
 */
import { computed, onUnmounted, ref } from 'vue';
import { ChevronLeft, Clock, CloudOff, LayoutGrid, Pause, Play, RotateCcw, Swords, Trophy } from 'lucide-vue-next';
import { apNuoc, dungVan, type KhoiDauVan, type NuocVan } from '@mm/engine';
import MatNguoi from './MatNguoi.vue';
import CoNuoc from './CoNuoc.vue';
import { hoSo } from '@/lib/ho-so';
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

/** `moc` = số xu CỦA BẠN ở ván thách này (12.12.2026) — có thì hiện thanh so với mốc + thẻ kết quả khi xem hết. */
const props = defineProps<{ id: number; nhan?: string; moc?: number }>();
const emit = defineEmits<{ dong: [] }>();
useBackCloser(36, () => true, () => emit('dong'));

const van = ref<VanDayDu | null>(null);
const loi = ref(false);
/** Đầu đọc: ms tính từ t0 của ván. */
const p = ref(0);
const chay = ref(false);
const tocDo = ref(2);   // 13.12.2026 chủ dự án: "phần xem lại mặc định cho lên 2x"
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
/** Lúc ăn cặp (ms) — chấm vàng trên thanh tua; xu cuối ván (dựng thử một lượt lúc tải). */
const moc0 = ref<number[]>([]);
const xuCuoi = ref(0);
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

async function tai(): Promise<void> {
  loi.value = false;
  const v = await xemVan(props.id);
  if (!v?.dau?.cfg) { loi.value = true; return; }
  van.value = v;
  dau = v.dau; nuoc = v.nuoc;
  // Dựng thử một lượt (im lặng) để biết LÚC ĂN CẶP (chấm vàng trên thanh tua) + số xu cuối ván
  try {
    const g0 = dungVan(v.dau);
    for (const n of v.nuoc) if (apNuoc(g0, n, v.dau.t0).some((e) => e.type === 'match')) moc0.value.push(n[2]);
    xuCuoi.value = g0.players[0]?.score ?? v.diem;
  } catch { xuCuoi.value = v.diem; }
  dungLai();
  truoc = performance.now();
  chay.value = true;
  suKien('xem_lai', { kieu: v.kieu, so_the: v.soThe, cua_toi: v.cuaToi });
}
void tai();
function thuLai(): void { sfx.select(); void tai(); }
/** Khung chờ (23.12.2026, chủ dự án: "làm lại lúc loading phần xem lại thách đấu"): đúng bố cục màn thật — dải tím, khay 16 lá úp
 *  gợn sóng, thanh điều khiển — thay dòng chữ "Đang tải…" trơ trọi. Chỉ transform/opacity (hieu-nang-css). */
const laCho = Array.from({ length: 16 }, (_, i) => ({ '--d': `${((i % 4) + Math.floor(i / 4)) * 90}ms` }));
onUnmounted(() => { chay.value = false; phien.stop(); });

const g = computed(() => phien.game.value);
const { wrap, fitStyle, xoay } = useBoardFit(() => (g.value ? { cols: g.value.config.cols, rows: g.value.config.rows } : null));
const xu = computed(() => phien.players.value[0]?.score ?? 0);
const giay = (ms: number): string => `${(ms / 1000).toLocaleString(bcp(), { minimumFractionDigits: 1, maximumFractionDigits: 1 })}s`;
const het = computed(() => !!van.value && p.value >= cuoi.value);
const ai = computed(() => (van.value?.cuaToi || !van.value?.nguoi ? { name: props.nhan || t('thd.ban'), mat: hoSo.value.mat, mau: hoSo.value.mau, qg: undefined as string | undefined } : van.value.nguoi));
const laThach = computed(() => van.value?.kieu === 'thach' || props.moc != null);
const coMoc = computed(() => props.moc != null && props.moc > 0 && !van.value?.cuaToi);
const phanMoc = computed(() => (coMoc.value ? Math.min(100, (xu.value / props.moc!) * 100) : 0));
const phanTua = computed(() => (cuoi.value ? Math.min(100, (p.value / cuoi.value) * 100) : 0));
function nhayToi(ms: number): void { sfx.select(); tua(Math.max(0, ms - 600)); }
const tieuDe = computed(() => props.nhan ? tTen('lsv.vanCua', { ten: props.nhan }) : t('lsv.vanCuaBan'));
const phu = computed(() => {
  const v = van.value;
  if (!v) return '';
  return `${t('thd.nThe', { n: v.soThe })} · ${new Date(v.luc).toLocaleString(bcp(), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}`;
});
</script>

<template>
  <div class="overlay" role="dialog" aria-modal="true" aria-labelledby="xlvTitle">
    <!-- 12.12.2026 làm lại (mockup duyệt https://claude.ai/artifact/7XoY6afXYAACe47fumTscC — chủ dự án: "trang đó hiện hơi sơ xài") -->
    <section class="xlv" :style="fitStyle">
      <header class="xlv-dau">
        <button class="btn thach xlv-lui" type="button" :aria-label="t('menu.quayLai')" @click="emit('dong')"><ChevronLeft :size="22" :stroke-width="2.8" /></button>
        <h2 id="xlvTitle">{{ t('lsv.xemLai') }}</h2>
        <span v-if="laThach" class="nhan-thach"><Swords :size="14" :stroke-width="2.6" aria-hidden="true" />{{ t('tv.thach') }}</span>
      </header>
      <div v-if="loi" class="trong">
        <span class="trong-ic" aria-hidden="true"><CloudOff :size="30" :stroke-width="2.4" /></span>
        <p>{{ t('lsv.khongTai') }}</p>
        <button class="btn-primary thach th-tim trong-nut" type="button" @click="thuLai"><RotateCcw :size="18" :stroke-width="2.8" />{{ t('bxh.thuLai') }}</button>
      </div>
      <div v-else-if="!van" class="cho" role="status" :aria-label="t('thd.dangTai')">
        <div class="hero cho-hero" aria-hidden="true">
          <i class="vong v1" /><i class="vong v2" />
          <div class="ai"><span class="av cho-o" /><span class="tn cho-dong"><i class="o1" /><i class="o2" /></span></div>
          <div class="so3"><div v-for="k in 3" :key="k"><i class="cho-so" /><i class="cho-nho" /></div></div>
          <i class="loe" />
        </div>
        <div class="khay cho-khay" aria-hidden="true">
          <div class="cho-luoi"><i v-for="(s, i) in laCho" :key="i" class="la-cho" :style="s" /></div>
        </div>
        <div class="dk cho-dk" aria-hidden="true">
          <div class="ray"><i class="ray-loe" /></div>
          <div class="hang"><span class="cho-tron" /><i class="cho-gio" /><i class="cho-toc" /></div>
        </div>
      </div>
      <template v-else>
        <div class="hero tren-mau">
          <i class="vong v1" aria-hidden="true" /><i class="vong v2" aria-hidden="true" />
          <div class="ai">
            <span class="av" :class="{ 'vong-mau': !!ai.mau }" :style="ai.mau ? { background: ai.mau } : undefined"><MatNguoi :mat="ai.mat" /><CoNuoc :qg="ai.qg" goc /></span>
            <span class="tn"><b><ChuTen :chu="tieuDe" /></b><small><LayoutGrid :size="13" :stroke-width="2.6" aria-hidden="true" />{{ phu }}</small></span>
          </div>
          <div class="so3">
            <div><DongXu :size="20" /><b>{{ num(xu) }}</b><small>{{ t('lsv.xu') }}</small></div>
            <div><span class="ic cap"><Trophy :size="13" :stroke-width="2.6" /></span><b>{{ phien.matchedCount.value }}/{{ phien.totalPairs.value }}</b><small>{{ t('lsv.cap') }}</small></div>
            <div><span class="ic gio"><Clock :size="13" :stroke-width="2.6" /></span><b>{{ giay(p) }}</b><small>{{ t('lsv.tg') }}</small></div>
          </div>
        </div>
        <div v-if="coMoc" class="dua">
          <div class="dua-n"><span>{{ ai.name }}</span><span class="mut">{{ t('lsv.mocBan') }} <b>{{ num(moc!) }}</b></span></div>
          <div class="thanh" role="progressbar" :aria-valuenow="Math.round(phanMoc)" aria-valuemin="0" aria-valuemax="100"><i class="chay" :style="{ width: `${phanMoc}%` }" /><i class="moc" /></div>
        </div>
        <div class="khay">
        <div ref="wrap" class="board-wrap">
          <BoardGrid
            v-if="g"
            :cards="phien.cards.value" :cols="g.config.cols" :xoay="xoay"
            :face-up="phien.faceUp.value" :matched="phien.matchedSet.value" :wrong-pair="phien.wrongPair.value"
            :swap="phien.swapPair.value" :vua-mo="phien.vuaMo.value"
            :revealing-all="phien.revealingAll.value" :locked="true" :back="phien.backStyle.value"
          />
          <Transition name="toast">
            <div v-if="het && coMoc" class="ket-xong">
              <b>{{ moc! > xuCuoi ? t('lsv.honXu', { n: num(moc! - xuCuoi) }) : moc! < xuCuoi ? t('lsv.kemXu', { n: num(xuCuoi - moc!) }) : t('lsv.bangXu') }}</b>
              <small>{{ t('lsv.dungO', { ten: ai.name, a: num(xuCuoi), b: num(moc!) }) }}</small>
            </div>
          </Transition>
        </div>
        </div>
        <div class="dk">
          <div class="ray">
            <i class="da" :style="{ width: `${phanTua}%` }" />
            <button v-for="(m, i) in moc0" :key="i" class="cham" data-phang type="button" :style="{ left: `${(m / cuoi) * 100}%` }" :aria-label="t('lsv.tua')" @click="nhayToi(m)" />
            <i class="num" :style="{ left: `${phanTua}%` }" />
            <input type="range" min="0" :max="cuoi" step="50" :value="p" :aria-label="t('lsv.tua')" @input="tua(Number(($event.target as HTMLInputElement).value))">
          </div>
          <div class="hang">
            <button class="btn-primary thach th-tim choi" type="button" :aria-label="het ? t('lsv.xemLaiDau') : chay ? t('lsv.dung') : t('lsv.phat')" @click="batTat">
              <RotateCcw v-if="het" :size="22" :stroke-width="2.8" /><Pause v-else-if="chay" :size="22" fill="currentColor" /><Play v-else :size="22" fill="currentColor" />
            </button>
            <span class="gio"><b>{{ giay(p) }}</b> / {{ giay(cuoi) }}</span>
            <span class="toc" role="radiogroup">
              <button v-for="v in [1, 2, 4]" :key="v" class="thach th-nho" :class="{ 'th-tim': tocDo === v }" type="button" role="radio" :aria-checked="tocDo === v" @click="tocDo = v">{{ v }}×</button>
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
  --o: #eef2fb; --ov: #c9d3ea; --khay: #e6ecf8; --vien: #d5dbec; --diem: #b97800;
  width: min(440px, 100%); height: min(800px, 100%); display: flex; flex-direction: column; gap: 10px;
  padding: 12px 14px 14px; background: var(--panel-solid, #fff); border-radius: 28px; overflow: hidden; color: var(--fg);
}
:global([data-theme='dark'] .xlv) { --o: #262d5e; --ov: #161c44; --khay: #141a3c; --vien: rgba(255, 255, 255, .12); --diem: #ffcf4d; }
.xlv-dau { display: flex; align-items: center; gap: 8px; }
.xlv-dau h2 { flex: 1; margin: 0; font-family: var(--font-display); font-weight: 900; font-size: 19px; }
.xlv-lui { width: 38px; height: 38px; min-height: 38px; padding: 0; display: grid; place-items: center; flex: none; }
.nhan-thach { display: inline-flex; align-items: center; gap: 5px; padding: 4px 10px; border-radius: 99px; background: color-mix(in srgb, #8a5cf6 16%, transparent); color: #7a52e0; font-size: 12px; font-weight: 800; }
:global([data-theme='dark'] .xlv .nhan-thach) { color: #c4adff; }
.trong { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 12px; text-align: center; color: var(--muted); padding: 30px 10px; font-weight: 700; }
.trong p { margin: 0; }
.trong-ic { width: 64px; height: 64px; border-radius: 50%; display: grid; place-items: center; color: #fff; background: #e5734a; box-shadow: 0 4px 0 #b4502c; }
.trong-nut { width: auto; min-width: 160px; min-height: 46px; padding: 0 22px; display: inline-flex; align-items: center; justify-content: center; gap: 7px; }
/* KHUNG CHỜ */
.cho { flex: 1; min-height: 0; display: flex; flex-direction: column; gap: 10px; }
.cho-hero { animation: cho-tho 1.6s ease-in-out infinite; }
.cho-hero .loe, .ray-loe { position: absolute; inset: 0; pointer-events: none; overflow: hidden; }
.cho-hero .loe::after, .ray-loe::after { content: ""; position: absolute; top: 0; bottom: 0; left: 0; width: 45%; background: linear-gradient(100deg, transparent, rgba(255, 255, 255, .28), transparent); transform: translateX(-110%); animation: cho-loe 1.5s ease-in-out infinite; }
@keyframes cho-loe { to { transform: translateX(260%); } }
@keyframes cho-tho { 50% { opacity: .9; } }
.cho-o { background: rgba(255, 255, 255, .22); }
.cho-dong { gap: 7px; }
.cho-dong i, .cho-so, .cho-nho { display: block; border-radius: 99px; background: rgba(255, 255, 255, .28); }
.cho-dong .o1 { width: 62%; height: 15px; } .cho-dong .o2 { width: 44%; height: 10px; opacity: .7; }
.cho-so { width: 46px; height: 16px; margin: 2px 0 3px; } .cho-nho { width: 30px; height: 8px; opacity: .7; }
.cho-khay { align-items: center; justify-content: center; }
.cho-luoi { width: min(100%, 320px); display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; }
.la-cho { aspect-ratio: 3 / 4; border-radius: 12px; background: linear-gradient(150deg, #a98bff, #6a43dc); box-shadow: 0 4px 0 #4f2fa8, inset 0 0 0 3px rgba(255, 255, 255, .28);
  animation: cho-song 1.5s var(--d) ease-in-out infinite; }
@keyframes cho-song { 0%, 60%, 100% { transform: none; opacity: .55; } 25% { transform: translateY(-6px) scale(1.04); opacity: 1; } }
.cho-dk .ray { overflow: hidden; }
.cho-tron { flex: none; width: 48px; height: 48px; border-radius: 50%; background: linear-gradient(#a98bff, #7a52e0); opacity: .45; }
.cho-gio, .cho-toc { display: block; height: 14px; border-radius: 99px; background: color-mix(in srgb, var(--fg) 12%, transparent); }
.cho-gio { width: 90px; } .cho-toc { margin-inline-start: auto; width: 112px; height: 32px; border-radius: 13px; }
@media (prefers-reduced-motion: reduce) { .cho-hero, .la-cho, .cho-hero .loe::after, .ray-loe::after { animation: none; } .la-cho { opacity: .8; } }
.hero { position: relative; overflow: hidden; flex: none; display: grid; gap: 10px; padding: 12px; border-radius: 22px; background: linear-gradient(150deg, #9b78ff, #6a43dc); color: #fff; box-shadow: 0 4px 0 #4f2fa8; }
.vong { position: absolute; border-radius: 50%; background: rgba(255, 255, 255, .1); pointer-events: none; }
.v1 { width: 150px; height: 150px; top: -70px; right: -40px; } .v2 { width: 90px; height: 90px; bottom: -50px; left: -20px; }
.ai { position: relative; display: flex; align-items: center; gap: 10px; min-width: 0; }
.av { position: relative; flex: none; width: 46px; height: 46px; border-radius: 14px; display: grid; place-items: center; font-size: 27px; background: rgba(255, 255, 255, .2); box-shadow: 0 0 0 2.5px rgba(255, 255, 255, .9), 0 4px 0 rgba(0, 0, 0, .18); }
.tn { flex: 1; min-width: 0; display: flex; flex-direction: column; line-height: 1.25; }
.tn b { font-family: var(--font-display); font-weight: 900; font-size: 18px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.tn small { display: flex; align-items: center; gap: 4px; font-size: 12px; font-weight: 700; opacity: .88; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.so3 { position: relative; display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; }
.so3 > div { display: grid; justify-items: center; gap: 1px; padding: 7px 4px 6px; border-radius: 14px; background: rgba(255, 255, 255, .16); box-shadow: inset 0 0 0 1.5px rgba(255, 255, 255, .18); }
.so3 b { font-family: var(--font-display); font-weight: 900; font-size: 18px; line-height: 1.1; font-variant-numeric: tabular-nums; }
.so3 small { font-size: 10.5px; font-weight: 700; opacity: .85; }
.ic { width: 20px; height: 20px; border-radius: 50%; display: grid; place-items: center; }
.ic.cap { background: #ffd54a; color: #7a5200; } .ic.gio { background: #7fd0ff; color: #0e3c66; }
.dua { flex: none; display: grid; gap: 4px; padding: 0 2px; }
.dua-n { display: flex; justify-content: space-between; gap: 8px; font-size: 12px; font-weight: 800; }
.dua-n .mut { color: var(--muted); font-weight: 700; } .dua-n b { color: var(--diem); }
.thanh { position: relative; height: 10px; border-radius: 99px; background: var(--o); box-shadow: inset 0 0 0 1.5px var(--vien); }
.thanh .chay { position: absolute; inset-block: 0; left: 0; border-radius: 99px; background: linear-gradient(90deg, #a98bff, #7a52e0); transition: width .25s ease; }
.thanh .moc { position: absolute; right: 0; top: -4px; width: 4px; height: 18px; border-radius: 2px; background: var(--diem); }
.board-wrap { position: relative; flex: 1; min-height: 0; display: flex; align-items: center; justify-content: center; }
.khay { position: relative; flex: 1; min-height: 0; display: flex; border-radius: 22px; background: var(--khay); box-shadow: inset 0 0 0 1.5px var(--vien); padding: 10px; }
.khay .board-wrap { position: static; }
.board-wrap :deep(.board) { width: var(--fit, 100%); }
.ket-xong { position: absolute; inset-inline: 16px; bottom: 14px; z-index: 3; border-radius: 16px; padding: 9px 12px; text-align: center; line-height: 1.3; background: linear-gradient(#fff4c8, #ffe48a); color: #7a5200; box-shadow: 0 4px 0 #d9a92a; }
:global([data-theme='dark'] .xlv .ket-xong) { background: linear-gradient(#5a4512, #3e2f0b); color: #ffd96a; box-shadow: 0 4px 0 #2a1f06; }
.ket-xong b { display: block; font-family: var(--font-display); font-weight: 900; font-size: 18px; }
.ket-xong small { font-size: 12px; font-weight: 700; opacity: .85; }
.dk { flex: none; display: grid; gap: 10px; padding: 12px 12px 12px; border-radius: 20px; background: var(--o); box-shadow: 0 4px 0 var(--ov), inset 0 0 0 1.5px var(--vien); }
.ray { position: relative; height: 8px; margin: 6px 4px 2px; border-radius: 99px; background: color-mix(in srgb, var(--fg) 12%, transparent); }
.ray .da { position: absolute; inset-block: 0; left: 0; border-radius: 99px; background: linear-gradient(90deg, #a98bff, #7a52e0); pointer-events: none; }
.ray .num { position: absolute; top: 50%; width: 20px; height: 20px; margin: -10px 0 0 -10px; border-radius: 50%; background: #fff; box-shadow: 0 2px 0 rgba(0, 0, 0, .2), inset 0 0 0 3px #7a52e0; pointer-events: none; z-index: 2; }
.ray input { position: absolute; inset: -10px 0; width: 100%; height: 28px; margin: 0; opacity: 0; cursor: pointer; z-index: 1; }
.ray .cham { position: absolute; top: 50%; z-index: 3; width: 14px; height: 14px; margin: -7px 0 0 -7px; padding: 0; border: 4px solid transparent; border-radius: 50%; background: #ffcf3f padding-box; box-shadow: 0 0 0 1.5px var(--o); cursor: pointer; }
.hang { display: flex; align-items: center; gap: 10px; }
.choi { flex: none; width: 48px; height: 48px; min-height: 48px; padding: 0; border-radius: 50%; display: grid; place-items: center; }
.gio { flex: 1; color: var(--muted); font-size: 13px; font-weight: 700; font-variant-numeric: tabular-nums; white-space: nowrap; }
.gio b { font-family: var(--font-display); font-weight: 900; font-size: 17px; color: var(--fg); }
.toc { display: inline-flex; gap: 3px; padding: 3px; border-radius: 13px; background: color-mix(in srgb, var(--fg) 8%, transparent); }
.toc .thach { min-width: 38px; height: 32px; min-height: 32px; padding: 0 6px; font-size: 14px; font-weight: 900; }
</style>
