<script setup lang="ts">
/**
 * ĐỔI BÀN CỦA THÁCH MỚI (11.12.2026, mockup duyệt https://claude.ai/artifact/JxNXPFtTahNRpw6wSjLXnL): cùng các bước + cùng mức với
 * bảng "Đổi bàn" của phòng online (OnlineScreen wizard): màn Bàn chơi (BanChon) → lưới số thẻ (SizeGrid) / bộ thẻ (ThemePicker) / luật bàn.
 * Khác phòng đúng hai chỗ: Thẻ đặc biệt khoá "Không" (thách chơi một mình, hai bên phải cùng bàn); không có giờ mỗi lượt.
 * Bấm Xong mới đưa cấu hình ra (`xong`); lùi ở màn Bàn chơi = bỏ, không lưu.
 */
import { computed, ref } from 'vue';
import { ChevronLeft, Lock } from 'lucide-vue-next';
import { levelSpec, OPTION_LABELS, optionSummary, type OptionKey, type OptLevel } from '@mm/engine';
import { t, td } from '@/lib/i18n';
import { sfx } from '@/lib/audio';
import { dichGoiYTuyChon } from '@/lib/goi-y-tuy-chon';
import { useBackCloser } from '@/composables/useBackGuard';
import type { CardTheme } from '@/lib/themes';
import type { CauBanThach } from '@/lib/thach-dau';
import BanChon from './BanChon.vue';
import SizeGrid from './SizeGrid.vue';
import ThemePicker from './ThemePicker.vue';
import OptionIcon from './OptionIcon.vue';
import type { IconName } from './OptionIcon.vue';

const props = defineProps<{ cau: CauBanThach; themes: CardTheme[] }>();
const emit = defineEmits<{ xong: [CauBanThach]; dong: [] }>();

/** Rỗng = mọi bộ miễn phí: bảng Bộ thẻ hiện đủ các bộ đó (như phòng online). */
const mienPhi = (): string[] => props.themes.filter((x) => !x.premium).map((x) => x.id);
const cfg = ref<CauBanThach>({ level: props.cau.level, themeIds: props.cau.themeIds.length ? [...props.cau.themeIds] : mienPhi(), options: { ...props.cau.options, special: 0 } });
const buoc = ref<'ban' | 'level' | 'theme' | 'options'>('ban');
const TIEU_DE = computed(() => ({ ban: t('menu.buoc.options'), level: t('menu.chonSoThe'), theme: t('menu.buoc.theme'), options: t('menu.nhanh.luat') }));
const HANG: readonly { key: Exclude<OptionKey, 'special'>; icon: IconName }[] = [
  { key: 'time', icon: 'time' }, { key: 'lives', icon: 'lives' }, { key: 'peek', icon: 'peek' }, { key: 'shuffle', icon: 'shuffle' }
];

const tatCa = computed(() => new Set(props.themes.flatMap((x) => x.symbols)).size);
const kho = computed(() => new Set(props.themes.filter((x) => cfg.value.themeIds.includes(x.id)).flatMap((x) => x.symbols)).size);
const thieu = computed(() => kho.value > 0 && kho.value < levelSpec(cfg.value.level).pairs);
const canhTheme = ref(false);
let henCanh: ReturnType<typeof setTimeout> | undefined;

function chonCo(level: number, cach: 'cuon' | 'bam' = 'bam'): void {
  if (level === cfg.value.level) return;
  if (cach !== 'cuon') sfx.select();
  cfg.value = { ...cfg.value, level };
}
function moBuoc(b: 'level' | 'theme' | 'options'): void { sfx.select(); buoc.value = b; }
function chonLuoi(level: number): void { sfx.select(); cfg.value = { ...cfg.value, level }; buoc.value = 'ban'; }
function doiTheme(id: string): void {
  const cur = cfg.value.themeIds;
  const next = cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id];
  if (!next.length) {
    canhTheme.value = true; sfx.miss(); clearTimeout(henCanh);
    henCanh = setTimeout(() => { canhTheme.value = false; }, 2000);
    return;
  }
  cfg.value = { ...cfg.value, themeIds: next };
}
function datMuc(k: OptionKey, m: OptLevel): void {
  if (k === 'special' || cfg.value.options[k] === m) return;
  sfx.select();
  cfg.value = { ...cfg.value, options: { ...cfg.value.options, [k]: m } };
}
function lui(): void {
  if (buoc.value !== 'ban') { if (buoc.value === 'theme' && thieu.value) return; sfx.select(); buoc.value = 'ban'; return; }
  emit('dong');
}
function xong(): void {
  if (thieu.value) { buoc.value = 'theme'; return; }
  sfx.select();
  // Chọn đủ mọi bộ miễn phí = lưu rỗng (bộ miễn phí mới thêm sau này tự vào)
  const mp = mienPhi();
  const ids = cfg.value.themeIds.length === mp.length && mp.every((x) => cfg.value.themeIds.includes(x)) ? [] : cfg.value.themeIds;
  emit('xong', { level: cfg.value.level, themeIds: ids, options: { ...cfg.value.options, special: 0 } });
}
useBackCloser(36, () => true, lui);
</script>

<template>
  <div class="cbt-nen" role="dialog" aria-modal="true" aria-labelledby="cbtTitle" @keydown.esc="lui">
    <section class="cbt panel">
      <div class="head">
        <button class="btn back" :aria-label="t('menu.quayLai')" type="button" @click="lui"><ChevronLeft :size="22" /></button>
        <h2 id="cbtTitle">{{ TIEU_DE[buoc] }}</h2>
      </div>

      <div v-if="buoc === 'ban'" class="step-body nhanh">
        <BanChon
          :level="cfg.level" :symbol-count="tatCa" :themes="themes" :theme-ids="cfg.themeIds" :options="cfg.options"
          @chon-co="chonCo" @mo="moBuoc"
        />
        <p class="khoa"><Lock :size="14" :stroke-width="2.6" aria-hidden="true" />{{ t('thd.phong.boDacBiet') }}</p>
        <p v-if="thieu" class="warn" role="alert">{{ t('on.thieuBieuTuong', { n: levelSpec(cfg.level).pairs * 2 }) }}</p>
        <button class="btn-primary nh-bat-dau" type="button" @click="xong">{{ t('menu.nhanh.xong') }}</button>
      </div>

      <div v-else-if="buoc === 'level'" class="step-body">
        <SizeGrid :level="cfg.level" :symbol-count="tatCa" @play="chonLuoi" />
      </div>

      <div v-else-if="buoc === 'theme'" class="step-body">
        <ThemePicker :themes="themes" :selected="cfg.themeIds" :nhan="t('on.themeAria')" @toggle="doiTheme" @dat="(ids: string[]) => { cfg = { ...cfg, themeIds: ids }; }" />
        <p v-if="canhTheme" class="warn" role="alert">{{ t('menu.itNhatMotTheme') }}</p>
        <p v-if="thieu" class="warn" role="alert">{{ t('on.thieuBieuTuong', { n: levelSpec(cfg.level).pairs * 2 }) }}</p>
        <button class="btn-primary" type="button" :disabled="thieu" @click="sfx.select(); buoc = 'ban'">{{ t('menu.nhanh.xong') }}</button>
      </div>

      <div v-else class="step-body opt-list">
        <div class="opt-rows">
          <div v-for="row in HANG" :key="row.key" class="opt-row">
            <div class="opt-head">
              <OptionIcon :name="row.icon" :size="24" />
              <span class="opt-name">{{ td(`opt.${row.key}`) }}</span>
              <span class="opt-hint">{{ dichGoiYTuyChon(optionSummary(row.key, cfg.options[row.key], cfg.level)) ?? t('menu.tat') }}</span>
            </div>
            <div class="seg" role="group" :aria-label="td(`opt.${row.key}`)">
              <button
                v-for="(nhan, muc) in OPTION_LABELS[row.key]" :key="nhan" class="seg-btn" type="button"
                :aria-pressed="cfg.options[row.key] === muc" @click="datMuc(row.key, muc as OptLevel)"
              >{{ td(`opt.${row.key}.${muc}`) }}</button>
            </div>
          </div>
          <!-- Thẻ đặc biệt: khoá "Không" trong thách đấu -->
          <div class="opt-row tat">
            <div class="opt-head">
              <OptionIcon name="special" :size="24" />
              <span class="opt-name">{{ td('opt.special') }}</span>
              <span class="opt-hint"><Lock :size="12" :stroke-width="2.8" aria-hidden="true" /> {{ td('opt.special.0') }}</span>
            </div>
            <p class="khoa nho">{{ t('thd.phong.boDacBiet') }}</p>
          </div>
        </div>
        <button class="btn-primary" type="button" @click="sfx.select(); buoc = 'ban'">{{ t('menu.nhanh.xong') }}</button>
      </div>
    </section>
  </div>
</template>

<style scoped>
.cbt-nen {
  position: fixed; inset: 0; z-index: 24; display: flex; align-items: center; justify-content: center;
  padding: calc(12px + env(safe-area-inset-top, 0px)) 12px calc(12px + env(safe-area-inset-bottom, 0px));
  background: rgba(10, 12, 32, .55);
}
.cbt { width: 100%; max-width: 480px; height: min(100%, 760px); display: flex; flex-direction: column; background: var(--panel-solid); overflow: hidden; }
.head { display: flex; align-items: center; gap: 10px; margin-bottom: 12px; }
.head h2 { flex: 1; margin: 0; font-size: 19px; }
.khoa { display: flex; align-items: center; gap: 6px; margin: 4px 2px 0; color: var(--muted); font-size: 12.5px; font-weight: 700; }
.khoa.nho { margin: 0; font-size: 12px; }
.warn { margin: 10px 0 0; padding: 10px 12px; border-radius: var(--r-sm); font-size: var(--text-sm); background: color-mix(in srgb, var(--bad) 14%, transparent); }
/* Bảng tuỳ chọn: cùng số đo với phòng online / Chơi nhanh */
.opt-list { display: flex; flex-direction: column; gap: 7px; min-height: 0; }
.opt-rows { flex: 1 1 auto; min-height: 0; overflow-y: auto; overscroll-behavior: contain; display: flex; flex-direction: column; gap: 7px; scrollbar-width: none; padding-bottom: 10px; margin-bottom: -10px; }
.opt-rows::-webkit-scrollbar { display: none; }
.opt-list > .btn-primary { flex: none; }
.opt-row { flex: 0 0 auto; border: 1px solid var(--line); border-radius: var(--r-md); background: var(--panel-soft); padding: 6px 9px 7px; }
.opt-row.tat { opacity: .7; }
.opt-head { display: flex; align-items: center; gap: 8px; margin-bottom: 5px; }
.opt-name { font-family: var(--font-display); font-weight: 800; font-size: var(--text-md); }
.opt-hint { margin-inline-start: auto; display: inline-flex; align-items: center; gap: 3px; font-size: var(--text-xs); color: var(--muted); white-space: nowrap; max-width: 45%; overflow: hidden; text-overflow: ellipsis; }
.seg { display: flex; gap: 4px; }
.seg-btn {
  flex: 1 1 0; min-width: 0; min-height: 30px; height: 30px; padding: 0 3px; position: relative;
  border: 1px solid var(--line); border-radius: var(--r-full); background: var(--panel-solid); color: var(--muted);
  font-family: var(--font-body); font-weight: 700; font-size: 11px; letter-spacing: -.01em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.seg-btn::after { content: ''; position: absolute; inset: -8px; }
.seg-btn[aria-pressed="true"] { background: var(--chon-nen); border-color: transparent; color: var(--chon-chu); box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .5), 0 4px 14px var(--card-back-glow); }
@media (hover: hover) { .seg-btn:not([aria-pressed="true"]):hover { border-color: var(--line-strong); color: var(--fg); } }
</style>
