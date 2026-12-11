<script setup lang="ts">
/**
 * LỊCH SỬ VÁN (10.12.2026, mockup duyệt https://claude.ai/artifact/4RifJp5huH7JDz6kMaUsa6 màn 7 — lib/thach-dau.ts). Máy chủ giữ
 * 200 ván gần nhất trong 30 ngày; lọc theo loại, nhóm theo ngày, bấm ▶ là xem lại. Chỉ mở khi bật debug (đợt đầu).
 */
import { computed, onMounted, ref } from 'vue';
import { Bot, CalendarCheck, ChevronLeft, Map, Play, Swords, Zap } from 'lucide-vue-next';
import { t, td, bcp } from '@/lib/i18n';
import { num } from '@/lib/format';
import { sfx } from '@/lib/audio';
import { moChucNang } from '@/lib/phan-tich';
import { useBackCloser } from '@/composables/useBackGuard';
import { DAU_THACH, dsVan, type DongVan } from '@/lib/thach-dau';
import DauDebug from './DauDebug.vue';

const emit = defineEmits<{ dong: []; xem: [id: number] }>();
useBackCloser(35, () => true, () => emit('dong'));

const ds = ref<DongVan[] | null>(null);
const loi = ref(false);
const het = ref(false);
const loc = ref<'all' | 'thach' | 'nhanh' | 'cd' | 'may' | 'ttn'>('all');
const LOC = ['all', 'thach', 'nhanh', 'cd', 'may', 'ttn'] as const;

async function tai(truoc?: number): Promise<void> {
  const r = await dsVan(truoc);
  if (!r) { loi.value = true; return; }
  ds.value = [...(truoc ? ds.value ?? [] : []), ...r];
  het.value = r.length < 50;
}
onMounted(() => { moChucNang('lich_su_mo'); void tai(); });

const hien = computed(() => (ds.value ?? []).filter((v) => loc.value === 'all' || v.kieu === loc.value));
const IC = { thach: Swords, nhanh: Zap, cd: Map, may: Bot, ttn: CalendarCheck } as const;
const MAU = { thach: '#8a5cf6', nhanh: '#ff8a1f', cd: '#2f7bf6', may: '#6f4fd8', ttn: '#d99a00' } as Record<string, string>;
const ngayChu = (luc: number): string => {
  const d = new Date(luc), h = new Date();
  if (d.toDateString() === h.toDateString()) return t('thd.homNay');
  if (d.toDateString() === new Date(h.getTime() - 86_400_000).toDateString()) return t('thd.homQua');
  return d.toLocaleDateString(bcp(), { day: 'numeric', month: 'long' });
};
const nhomNgay = (i: number): string | null => {
  const n = ngayChu(hien.value[i]!.luc);
  return i === 0 || ngayChu(hien.value[i - 1]!.luc) !== n ? n : null;
};
const giay = (ms: number): string => `${(ms / 1000).toLocaleString(bcp(), { minimumFractionDigits: 1, maximumFractionDigits: 1 })}s`;
const ketChu = (v: DongVan): { chu: string; lop: string } => {
  if (v.ket === 'thang' || (v.ket === '' && v.xong)) return { chu: t('lsv.ket.thang'), lop: 'xanh' };
  if (v.ket === 'hoa') return { chu: t('thd.hoa'), lop: '' };
  if (v.ket === 'bo') return { chu: t('lsv.ket.bo'), lop: 'xam' };
  return { chu: t('lsv.ket.thua'), lop: 'do' };
};
</script>

<template>
  <div class="overlay" role="dialog" aria-modal="true" aria-labelledby="lsvTitle">
    <div class="lsv">
      <header class="lsv-dau">
        <button class="btn lsv-lui" type="button" :aria-label="t('menu.quayLai')" @click="emit('dong')"><ChevronLeft :size="22" /></button>
        <h2 id="lsvTitle">{{ t('lsv.ten') }}</h2>
        <span class="mut nhan-30" :class="{ 'co-dau-debug': DAU_THACH }">{{ t('lsv.ngay30') }}<DauDebug v-if="DAU_THACH" /></span>
      </header>
      <div class="locs">
        <button v-for="k in LOC" :key="k" class="btn" :class="{ 'thach th-tim': loc === k }" type="button" :aria-pressed="loc === k" @click="sfx.select(); loc = k">{{ td(`lsv.loc.${k}`) }}</button>
      </div>
      <div class="danh">
        <p v-if="loi" class="trong mut">{{ t('thd.loiMang') }}</p>
        <p v-else-if="!ds" class="trong mut">{{ t('thd.dangTai') }}</p>
        <template v-else>
          <template v-for="(v, i) in hien" :key="v.id">
            <div v-if="nhomNgay(i)" class="ngay">{{ nhomNgay(i) }}</div>
            <div class="ls">
              <span class="ic" :style="{ background: MAU[v.kieu] ?? '#8d99bb' }"><component :is="IC[v.kieu as keyof typeof IC] ?? Zap" :size="18" /></span>
              <span class="n"><b>{{ v.kieu === 'cd' && /^\d+$/.test(v.nhan) ? t('menu.man', { n: v.nhan }) : td(`lsv.loc.${v.kieu}`) }}</b><span class="mut">{{ t('thd.nThe', { n: v.soThe }) }} · {{ t('thd.nLuot', { n: v.luot }) }}</span></span>
              <span class="kqn" :class="ketChu(v).lop">{{ ketChu(v).chu }}<small>{{ t('lsv.xuGiay', { x: num(v.diem), t: giay(v.ms) }) }}</small></span>
              <button class="btn mxem" type="button" :aria-label="t('lsv.xemLai')" @click="sfx.select(); emit('xem', v.id)"><Play :size="16" /></button>
            </div>
          </template>
          <p v-if="!hien.length" class="trong mut">{{ t('lsv.trong') }}</p>
          <button v-else-if="!het && loc === 'all'" class="btn them" type="button" @click="tai(ds[ds.length - 1]?.id)">{{ t('lsv.xemThem') }}</button>
        </template>
      </div>
      <p class="mut chan">{{ t('lsv.giu') }}</p>
    </div>
  </div>
</template>

<style scoped>
.overlay {
  position: fixed; inset: 0; z-index: 21; display: flex; align-items: center; justify-content: center;
  padding: calc(12px + env(safe-area-inset-top, 0px)) 12px calc(12px + env(safe-area-inset-bottom, 0px));
  background: rgba(10, 12, 32, .55); backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px);
}
.lsv {
  --o: #f1f4fb; --ov: #d5def3; --tim: #8a5cf6; --xanh: #2fae4a; --do: #e5485c;
  width: min(410px, 100%); height: min(720px, 100%); display: flex; flex-direction: column; gap: 10px;
  padding: 14px 14px 16px; background: var(--panel-solid, #fff); border-radius: 28px; overflow: hidden; color: var(--fg);
}
:global([data-theme='dark'] .lsv) { --o: #262d5e; --ov: #3a4384; --xanh: #4cc964; --do: #ff6b7d; }
.lsv-dau { display: flex; align-items: center; gap: 8px; }
.lsv-dau h2 { flex: 1; margin: 0; font-family: var(--font-display); font-weight: 900; font-size: 19px; }
.lsv-lui { width: 38px; height: 38px; min-height: 38px; padding: 0; display: grid; place-items: center; flex: none; }
.nhan-30 { position: relative; padding: 4px 8px; }
.mut { color: var(--muted); font-size: 12.5px; }
.locs { display: flex; gap: 6px; overflow-x: auto; padding-bottom: 4px; }
.locs .btn { flex: none; min-height: 32px; padding: 0 12px; font-size: 13px; font-weight: 800; white-space: nowrap; }
.locs .btn[aria-pressed='true'] { background: var(--tim); color: #fff; border-color: var(--tim); }
.danh { flex: 1; min-height: 0; overflow-y: auto; display: flex; flex-direction: column; gap: 8px; padding: 2px; }
.trong { text-align: center; padding: 24px 12px; margin: 0; font-size: 14px; }
.ngay { margin: 6px 4px 0; font-size: 12px; font-weight: 800; color: var(--muted); text-transform: uppercase; letter-spacing: .04em; }
.ls { display: flex; align-items: center; gap: 10px; padding: 8px 10px; border-radius: 14px; background: var(--o); }
.ic { width: 36px; height: 36px; flex: none; display: grid; place-items: center; border-radius: 11px; color: #fff; }
.n { flex: 1; min-width: 0; display: flex; flex-direction: column; line-height: 1.3; }
.n b { font-size: 14.5px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.kqn { display: flex; flex-direction: column; align-items: flex-end; font-family: var(--font-display); font-weight: 900; font-size: 14px; white-space: nowrap; }
.kqn small { font-weight: 700; font-size: 11.5px; color: var(--muted); }
.kqn.xanh { color: var(--xanh); }
.kqn.do { color: var(--do); }
.kqn.xam { color: var(--muted); }
.mxem { width: 34px; height: 34px; min-height: 34px; padding: 0; display: grid; place-items: center; flex: none; border-radius: 11px; }
.them { min-height: 38px; }
.chan { text-align: center; margin: 0; }
</style>
