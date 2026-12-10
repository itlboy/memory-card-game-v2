<script setup lang="ts">
/**
 * THÁCH ĐẤU TRONG CHƠI NHANH (10.12.2026, mockup duyệt https://claude.ai/artifact/AuLZiaQMo6Hg6DsokRZ3xk). Kiểu chơi thứ ba của
 * màn Chơi nhanh (MenuScreen, chỉ khi DEBUG). Bản GỌN (mockup duyệt https://claude.ai/artifact/XTdqTr2nhMXW1oJKDMte8V): lời thách chờ +
 * chuông thông báo lên tiêu đề (ThachNutDau), 4 cấp số thẻ (THACH.SO_THE), "Thách ai?" + lọc Online / Link, danh sách, một dòng chốt
 * (ô người đã chọn + còn mời n/5) và nút có phí.
 * Người đã chọn = ô tím + dấu tích trắng (chủ dự án: chọn "chưa rõ ràng"). Mỗi ngày mời tối đa THACH.NGUOI_NGAY người.
 */
import { computed, onMounted, ref } from 'vue';
import { Check, Link2, Play } from 'lucide-vue-next';
import { THACH } from '@mm/engine';
import { t, td } from '@/lib/i18n';
import { num } from '@/lib/format';
import { sfx } from '@/lib/audio';
import { conMoi, taiHop, ungVien, type CuaSo, type UngVien } from '@/lib/thach-dau';
import MatNguoi from './MatNguoi.vue';
import DongXu from './DongXu.vue';
import DauDebug from './DauDebug.vue';

const props = defineProps<{ xu: number }>();
const emit = defineEmits<{ tao: [soThe: number, nguoi: UngVien[]]; 'tao-link': [soThe: number] }>();

const soThe = ref<number>(THACH.SO_THE[0]);
const cua = ref<CuaSo | null | 'loi' | 'tai'>('tai');
const chiOnline = ref(false);
const cach = ref<'gan' | 'link'>('gan');
const chon = ref<string[]>([]);
onMounted(async () => { void taiHop(); cua.value = await ungVien(); });

const ten = (n: { name: string }): string => n.name || t('thd.anDanh');
const dsHien = computed(() => {
  const c = cua.value;
  return c && typeof c === 'object' ? c.ds.filter((n) => !chiOnline.value || n.ol) : [];
});
const daChon = computed(() => {
  const c = cua.value;
  return c && typeof c === 'object' ? chon.value.map((k) => c.ds.find((n) => n.tk === k)).filter((n): n is UngVien => !!n) : [];
});
/** Chọn tới đâu: số người còn mời được hôm nay. */
const tran = computed(() => conMoi.value);
const du = computed(() => chon.value.length >= tran.value);
const phi = computed(() => daChon.value.length * THACH.PHI);
const duXu = computed(() => props.xu >= phi.value);

function doiChon(n: UngVien): void {
  if (chon.value.includes(n.tk)) { sfx.select(); chon.value = chon.value.filter((k) => k !== n.tk); return; }
  if (du.value || n.day) return;
  sfx.select();
  chon.value = [...chon.value, n.tk];
}
function doiCach(): void { sfx.select(); cach.value = cach.value === 'link' ? 'gan' : 'link'; }
function choi(): void {
  if (!tran.value) return;
  if (cach.value === 'link') { sfx.select(); emit('tao-link', soThe.value); return; }
  if (!daChon.value.length || !duXu.value) return;
  sfx.select();
  emit('tao', soThe.value, daChon.value);
}

</script>

<template>
  <div class="thc">
    <div class="cap" role="radiogroup" :aria-label="t('menu.soThe')">
      <button v-for="n in THACH.SO_THE" :key="n" class="thach th-nho th-chon" type="button" role="radio" :aria-checked="soThe === n" :aria-label="t('thd.nThe', { n })" @click="sfx.select(); soThe = n">
        <b>{{ n }}</b><span>{{ td(`thd.cap.${n}`) }}</span>
      </button>
    </div>

    <div class="dong">
      <p class="nhan">{{ t('thd.thachAi') }}</p>
      <button v-if="cach === 'gan'" class="thach th-nho loc" :class="{ 'th-xanh': chiOnline }" type="button" :aria-pressed="chiOnline" @click="sfx.select(); chiOnline = !chiOnline"><i class="dot" />{{ t('thd.dangOnline') }}</button>
      <button class="thach th-nho loc" :class="{ 'th-tim': cach === 'link' }" type="button" :aria-pressed="cach === 'link'" @click="doiCach"><Link2 :size="14" />{{ t('thd.link') }}</button>
    </div>

    <div class="danh">
      <div v-if="!tran" class="het">
        <b>{{ t('thd.hetMoi', { n: THACH.NGUOI_NGAY }) }}</b>
        <span>{{ t('thd.hetMoiPhu') }}</span>
      </div>
      <template v-else-if="cach === 'link'">
        <p class="gt-link">{{ t('thl.gioiThieu', { n: THACH.LINK_TOI_DA }) }}</p>
        <ul class="luat-link">
          <li>{{ t('thl.luat1') }}</li>
          <li>{{ t('thl.luat2', { n: num(THACH.THUONG) }) }}</li>
          <li>{{ t('thl.luat3') }}</li>
        </ul>
      </template>
      <p v-else-if="cua === 'tai'" class="trong">{{ t('thd.dangTai') }}</p>
      <p v-else-if="cua === 'loi'" class="trong">{{ t('thd.loiMang') }}</p>
      <p v-else-if="!cua || !cua.ds.length" class="trong">{{ t('thd.chuaCoHang') }}</p>
      <template v-else>
        <button
          v-for="n in dsHien" :key="n.tk" class="ng thach" :class="{ 'th-tim': chon.includes(n.tk), khoa: !chon.includes(n.tk) && (du || n.day), day: n.day }" type="button"
          :aria-pressed="chon.includes(n.tk)" :aria-disabled="!chon.includes(n.tk) && du" @click="doiChon(n)"
        >
          <span class="hg">#{{ n.hang }}</span>
          <span class="av" :class="{ 'vong-mau': !!n.mau }" :style="n.mau ? { '--m': n.mau } : undefined"><MatNguoi :mat="n.mat" /><i v-if="n.ol" class="dot" :class="{ ban: n.ol.ban }" /></span>
          <span class="n"><b>{{ ten(n) }}</b><small>{{ n.day ? t('thd.dayHop', { n: THACH.CHO_TOI_DA }) : `${n.ol ? (n.ol.ban ? t('thd.dangChoi') : t('thd.dangOnline')) : t('thd.offline')} · ${num(n.totalScore)}` }}</small></span>
          <span class="vong"><Check :size="16" :stroke-width="3.2" /></span>
        </button>
        <p v-if="!dsHien.length" class="trong">{{ t('thd.khongAiOnline') }}</p>
      </template>
    </div>
    <div class="chot">
      <span v-for="n in (cach === 'gan' ? daChon : [])" :key="n.tk" class="av nho" :class="{ 'vong-mau': !!n.mau }" :style="n.mau ? { '--m': n.mau } : undefined"><MatNguoi :mat="n.mat" /></span>
      <span v-for="i in (cach === 'gan' ? Math.max(0, tran - daChon.length) : 0)" :key="`o${i}`" class="o-trong" />
      <span class="con">{{ !tran ? t('thd.hetLuotMoi') : cach === 'gan' && du ? t('thd.duBo') : t('thd.conMoiNay', { n: tran, m: THACH.NGUOI_NGAY }) }}</span>
    </div>
    <button
      class="btn-primary thach th-tim co-dau-debug choi" type="button"
      :disabled="!tran || (cach === 'gan' && (!daChon.length || !duXu))" @click="choi"
    >
      <Play :size="20" />
      {{ cach === 'gan' && !daChon.length ? t('thd.chonNguoi') : !duXu && cach === 'gan' ? t('thd.khongDuXu') : t('thd.choiVan') }}
      <small v-if="cach === 'gan' && daChon.length" class="phi"><DongXu :size="15" />{{ num(phi) }}</small>
      <DauDebug />
    </button>
  </div>
</template>

<style scoped>
.thc { flex: 1; min-height: 0; display: flex; flex-direction: column; gap: 10px; }
.cap { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; }
.cap button { min-height: 54px; padding: 4px 2px; display: grid; align-content: center; line-height: 1.1; }
.cap b { font-family: var(--font-display); font-weight: 900; font-size: 19px; }
.cap span { font-size: 11px; font-weight: 700; opacity: .8; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.dong { display: flex; align-items: center; gap: 6px; margin-top: 2px; }
.nhan { flex: 1; min-width: 0; margin: 0; font-family: var(--font-display); font-weight: 900; font-size: 15px; }
.loc { min-height: 34px; padding: 0 11px; display: inline-flex; align-items: center; gap: 5px; font-size: 12.5px; font-weight: 800; white-space: nowrap; }
.dot { width: 9px; height: 9px; border-radius: 50%; background: #3ad27a; display: inline-block; }
.danh { flex: 1; min-height: 0; overflow-y: auto; display: flex; flex-direction: column; gap: 10px; padding: 3px 2px 8px; }
.trong { margin: 0; padding: 20px 10px; text-align: center; color: var(--muted); font-size: 14px; }
.het { display: flex; flex-direction: column; gap: 4px; padding: 20px 12px; text-align: center; border-radius: 16px; background: var(--panel-soft); }
.het b { font-family: var(--font-display); font-size: 17px; }
.het span { color: var(--muted); font-size: 13px; }
.gt-link { margin: 0; font-size: 13px; color: var(--muted); line-height: 1.4; }
.luat-link { margin: 0; padding: 12px 12px 12px 28px; border-radius: 16px; background: var(--panel-soft); display: grid; gap: 6px; font-size: 13.5px; line-height: 1.4; }
.ng { display: flex; align-items: center; gap: 9px; width: 100%; min-height: 58px; padding: 8px 10px; border-radius: 16px; text-align: start; font: inherit; color: inherit; }
.hg { width: 30px; flex: none; text-align: center; font-family: var(--font-display); font-weight: 900; font-size: 13px; color: var(--muted); }
.av { position: relative; width: 38px; height: 38px; flex: none; display: grid; place-items: center; border-radius: 12px; background: var(--panel-soft); font-size: 22px; }
.av.nho { width: 28px; height: 28px; border-radius: 9px; font-size: 16px; }
.av.vong-mau { background: var(--m); }
.av .dot { position: absolute; right: -3px; bottom: -3px; width: 11px; height: 11px; border: 2px solid var(--panel-solid, #fff); }
.dot.ban { background: #f5a623; }
.n { flex: 1; min-width: 0; display: flex; flex-direction: column; line-height: 1.3; }
.n b { font-family: var(--font-display); font-weight: 900; font-size: 15px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.n small { font-size: 12px; color: var(--muted); }
.ng.day .n small { color: #e2475c; font-weight: 800; }
.vong { width: 30px; height: 30px; flex: none; display: grid; place-items: center; border-radius: 50%; box-shadow: inset 0 0 0 2.5px var(--line, rgba(128, 128, 170, .35)); color: transparent; }
.ng.th-tim { color: #fff; }
.ng.th-tim .hg, .ng.th-tim .n small { color: rgba(255, 255, 255, .85); }
.ng.th-tim .vong { background: #fff; color: #6d45d8; box-shadow: none; }
.ng.th-tim .av .dot { border-color: #7a52e0; }
.ng.khoa { opacity: .42; }
.chot { display: flex; align-items: center; gap: 6px; min-height: 30px; padding: 0 2px; }
.o-trong { width: 28px; height: 28px; border-radius: 9px; box-shadow: inset 0 0 0 2px var(--line, rgba(128, 128, 170, .35)); }
.con { margin-inline-start: auto; color: var(--muted); font-size: 12.5px; font-weight: 800; white-space: nowrap; }
.choi { margin-top: 0; min-height: 52px; display: inline-flex; align-items: center; justify-content: center; gap: 7px; position: relative; }
.phi { display: inline-flex; align-items: center; gap: 4px; font-size: 14px; font-weight: 800; opacity: .92; font-variant-numeric: tabular-nums; }
</style>
