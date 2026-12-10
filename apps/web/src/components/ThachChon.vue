<script setup lang="ts">
/**
 * THÁCH ĐẤU TRONG CHƠI NHANH (10.12.2026, mockup duyệt https://claude.ai/artifact/AuLZiaQMo6Hg6DsokRZ3xk). Kiểu chơi thứ ba của
 * màn Chơi nhanh (MenuScreen, chỉ khi DEBUG): dải lời thách đang chờ (mở hộp), ô bật thông báo lời thách (app, chưa bật),
 * số thẻ, danh sách người gợi ý (10 người gần hạng bảng Tuần — server tạm cho thách MỌI người) hoặc link, thanh chốt 5 vạch.
 * Người đã chọn = ô tím + dấu tích trắng (chủ dự án: chọn "chưa rõ ràng"). Mỗi ngày mời tối đa THACH.NGUOI_NGAY người.
 */
import { computed, onMounted, ref } from 'vue';
import { Bell, BellOff, Check, ChevronRight, Link2, Play, Swords } from 'lucide-vue-next';
import { THACH } from '@mm/engine';
import { t } from '@/lib/i18n';
import { num } from '@/lib/format';
import { sfx } from '@/lib/audio';
import { conMoi, hop, moiCho, taiHop, ungVien, type CuaSo, type UngVien } from '@/lib/thach-dau';
import { batThach, biChan, coChuong, thachBat } from '@/lib/thong-bao';
import MatNguoi from './MatNguoi.vue';
import DongXu from './DongXu.vue';
import DauDebug from './DauDebug.vue';

const props = defineProps<{ xu: number }>();
const emit = defineEmits<{ tao: [soThe: number, nguoi: UngVien[]]; 'tao-link': [soThe: number]; hop: [] }>();

const soThe = ref<number>(THACH.SO_THE[0]);
const cua = ref<CuaSo | null | 'loi' | 'tai'>('tai');
const chiOnline = ref(false);
const cach = ref<'gan' | 'link'>('gan');
const chon = ref<string[]>([]);
onMounted(async () => { void taiHop(); cua.value = await ungVien(); });

const ten = (n: { name: string }): string => n.name || t('thd.anDanh');
const tenMoi = computed(() => moiCho.value.slice(0, 2).map((d) => ten(d.tu)).join(', '));
const dsHien = computed(() => {
  const c = cua.value;
  return c && typeof c === 'object' ? c.ds.filter((n) => !chiOnline.value || n.ol) : [];
});
const daChon = computed(() => {
  const c = cua.value;
  return c && typeof c === 'object' ? chon.value.map((k) => c.ds.find((n) => n.tk === k)).filter((n): n is UngVien => !!n) : [];
});
const daDung = computed(() => hop.value?.daDung ?? 0);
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

/* Thông báo lời thách: chỉ app có push (coChuong). */
const tbDang = ref(false);
const tbVua = ref(false);
async function batTb(): Promise<void> {
  if (tbDang.value) return;
  sfx.select();
  tbDang.value = true;
  const kq = await batThach().finally(() => { tbDang.value = false; });
  if (kq === 'bat') { tbVua.value = true; setTimeout(() => { tbVua.value = false; }, 2500); }
}
</script>

<template>
  <div class="thc">
    <button v-if="moiCho.length" class="dai thach th-tim co-dau-debug" type="button" @click="sfx.select(); emit('hop')">
      <span class="dai-ic"><Swords :size="19" /></span>
      <span class="dai-chu"><b>{{ t('thd.moiDangCho', { n: moiCho.length }) }}</b><small>{{ tenMoi }} · {{ t('thd.hetHan7') }}</small></span>
      <ChevronRight :size="20" class="dai-mui" /><DauDebug />
    </button>

    <div v-if="coChuong && (!thachBat || tbVua)" class="tb" :class="{ chan: biChan && !thachBat }" role="status">
      <span class="tb-ic"><component :is="biChan && !thachBat ? BellOff : Bell" :size="17" /></span>
      <span class="tb-chu">
        <b>{{ tbVua ? t('thd.tbDaBat') : biChan ? t('thd.tbChan') : t('thd.tbBat') }}</b>
        <small v-if="biChan && !thachBat">{{ t('thd.tbChanPhu') }}</small>
      </span>
      <button v-if="!thachBat && !biChan" class="thach th-xanh th-nho tb-nut" type="button" :disabled="tbDang" @click="batTb">{{ t('thd.tbNut') }}</button>
    </div>

    <div class="so3" role="radiogroup" :aria-label="t('menu.soThe')">
      <button v-for="n in THACH.SO_THE" :key="n" class="thach th-nho th-chon" type="button" role="radio" :aria-checked="soThe === n" @click="sfx.select(); soThe = n">{{ t('thd.nThe', { n }) }}</button>
    </div>

    <div class="pham">
      <span v-if="cach === 'link'">{{ t('thl.gioiThieu', { n: THACH.LINK_TOI_DA }) }}</span>
      <span v-else-if="cua && typeof cua === 'object'">{{ t(cua.nay ? 'thd.bangTuanNay' : 'thd.bangTuanTruoc', { h: cua.hang }) }} · {{ t('thd.goiYGan') }}</span>
      <span v-else />
      <button v-if="cach === 'gan'" class="thach th-nho loc" :class="{ 'th-xanh': chiOnline }" type="button" :aria-pressed="chiOnline" @click="sfx.select(); chiOnline = !chiOnline"><i class="dot" />{{ t('thd.online') }}</button>
      <button class="thach th-nho loc" :class="{ 'th-tim': cach === 'link' }" type="button" :aria-pressed="cach === 'link'" @click="doiCach"><Link2 :size="14" />{{ t('thd.link') }}</button>
    </div>

    <div class="danh">
      <div v-if="!tran" class="het">
        <b>{{ t('thd.hetMoi', { n: THACH.NGUOI_NGAY }) }}</b>
        <span>{{ t('thd.hetMoiPhu') }}</span>
      </div>
      <template v-else-if="cach === 'link'">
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
          v-for="n in dsHien" :key="n.tk" class="ng thach" :class="{ 'th-tim': chon.includes(n.tk), khoa: !chon.includes(n.tk) && (du || n.day) }" type="button"
          :aria-pressed="chon.includes(n.tk)" :aria-disabled="!chon.includes(n.tk) && du" @click="doiChon(n)"
        >
          <span class="hg">#{{ n.hang }}</span>
          <span class="av" :class="{ 'vong-mau': !!n.mau }" :style="n.mau ? { '--m': n.mau } : undefined"><MatNguoi :mat="n.mat" /><i v-if="n.ol" class="dot" :class="{ ban: n.ol.ban }" /></span>
          <span class="n"><b>{{ ten(n) }}</b><small>{{ n.day ? t('thd.dayHop', { n: THACH.CHO_TOI_DA }) : n.ol ? (n.ol.ban ? t('thd.dangChoi') : t('thd.dangOnline')) : t('thd.offline') }} · {{ num(n.totalScore) }}</small></span>
          <span class="vong"><Check :size="16" :stroke-width="3.2" /></span>
        </button>
        <p v-if="!dsHien.length" class="trong">{{ t('thd.khongAiOnline') }}</p>
      </template>
    </div>
    <p v-if="cach === 'gan' && du && tran" class="ghichu">{{ t('thd.duNguoi', { n: tran }) }}</p>

    <div class="chot">
      <div class="han">
        <span>{{ t('thd.homNay') }}</span>
        <span class="pips" aria-hidden="true"><i v-for="i in THACH.NGUOI_NGAY" :key="i" :class="i <= daDung ? 'da' : i <= daDung + (cach === 'link' ? 1 : daChon.length) ? 'dang' : ''" /></span>
        <span class="con">{{ tran ? t('thd.conMoi', { n: tran, m: THACH.NGUOI_NGAY }) : t('thd.hetLuotMoi') }}</span>
      </div>
      <div v-if="cach === 'gan'" class="chon">
        <span v-for="n in daChon" :key="n.tk" class="av nho" :class="{ 'vong-mau': !!n.mau }" :style="n.mau ? { '--m': n.mau } : undefined"><MatNguoi :mat="n.mat" /></span>
        <span v-for="i in Math.max(0, tran - daChon.length)" :key="`o${i}`" class="o-trong" />
        <span class="phi"><small>{{ daChon.length }} × {{ num(THACH.PHI) }}</small><DongXu :size="16" /><b>{{ num(phi) }}</b></span>
      </div>
      <button
        class="btn-primary thach th-tim co-dau-debug choi" type="button"
        :disabled="!tran || (cach === 'gan' && (!daChon.length || !duXu))" @click="choi"
      >
        <Play :size="20" /> {{ cach === 'gan' && !daChon.length ? t('thd.chonNguoi') : !duXu && cach === 'gan' ? t('thd.khongDuXu') : t('thd.choiVan') }}<DauDebug />
      </button>
    </div>
  </div>
</template>

<style scoped>
.thc { flex: 1; min-height: 0; display: flex; flex-direction: column; gap: 8px; }
.dai { position: relative; display: flex; align-items: center; gap: 10px; width: 100%; padding: 8px 12px; border: 0; border-radius: 16px; color: #fff; text-align: start; font: inherit; }
.dai-ic { width: 32px; height: 32px; flex: none; display: grid; place-items: center; border-radius: 10px; background: rgba(255, 255, 255, .2); }
.dai-chu { flex: 1; min-width: 0; display: flex; flex-direction: column; line-height: 1.3; }
.dai-chu b { font-family: var(--font-display); font-size: 15px; }
.dai-chu small { font-size: 12px; opacity: .92; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
:global([dir='rtl']) .dai-mui { transform: scaleX(-1); }
.tb { display: flex; align-items: center; gap: 10px; padding: 6px 8px; border-radius: 16px; background: var(--panel-soft); }
.tb-ic { width: 30px; height: 30px; flex: none; display: grid; place-items: center; border-radius: 10px; background: #f5a623; color: #fff; }
.tb.chan .tb-ic { background: #e5485c; }
.tb-chu { flex: 1; min-width: 0; display: flex; flex-direction: column; line-height: 1.3; }
.tb-chu b { font-size: 13.5px; }
.tb-chu small { font-size: 12px; color: var(--muted); }
.tb-nut { min-height: 36px; padding: 0 14px; font-family: var(--font-display); font-weight: 900; font-size: 15px; }
.so3 { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; }
.so3 button { min-height: 40px; font-family: var(--font-display); font-weight: 900; font-size: 15px; }
.pham { display: flex; align-items: center; gap: 6px; font-size: 12px; color: var(--muted); font-weight: 600; line-height: 1.35; }
.pham > span { flex: 1; min-width: 0; }
.loc { min-height: 32px; padding: 0 10px; display: inline-flex; align-items: center; gap: 5px; font-size: 12.5px; font-weight: 800; white-space: nowrap; }
.dot { width: 9px; height: 9px; border-radius: 50%; background: #3ad27a; display: inline-block; }
.danh { flex: 1; min-height: 0; overflow-y: auto; display: flex; flex-direction: column; gap: 8px; padding: 3px 2px 6px; }
.trong { margin: 0; padding: 20px 10px; text-align: center; color: var(--muted); font-size: 14px; }
.het { display: flex; flex-direction: column; gap: 4px; padding: 20px 12px; text-align: center; border-radius: 16px; background: var(--panel-soft); }
.het b { font-family: var(--font-display); font-size: 17px; }
.het span { color: var(--muted); font-size: 13px; }
.luat-link { margin: 0; padding: 12px 12px 12px 28px; border-radius: 16px; background: var(--panel-soft); display: grid; gap: 6px; font-size: 13.5px; line-height: 1.4; }
.ng { display: flex; align-items: center; gap: 9px; width: 100%; padding: 6px 9px; border-radius: 16px; text-align: start; font: inherit; color: inherit; }
.hg { width: 30px; flex: none; text-align: center; font-family: var(--font-display); font-weight: 900; font-size: 13px; color: var(--muted); }
.av { position: relative; width: 38px; height: 38px; flex: none; display: grid; place-items: center; border-radius: 12px; background: var(--panel-soft); font-size: 22px; }
.av.nho { width: 28px; height: 28px; border-radius: 9px; font-size: 16px; }
.av.vong-mau { background: var(--m); }
.av .dot { position: absolute; right: -3px; bottom: -3px; width: 11px; height: 11px; border: 2px solid var(--panel-solid, #fff); }
.dot.ban { background: #f5a623; }
.n { flex: 1; min-width: 0; display: flex; flex-direction: column; line-height: 1.3; }
.n b { font-family: var(--font-display); font-weight: 900; font-size: 15px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.n small { font-size: 12px; color: var(--muted); }
.vong { width: 30px; height: 30px; flex: none; display: grid; place-items: center; border-radius: 50%; box-shadow: inset 0 0 0 2.5px var(--line, rgba(128, 128, 170, .35)); color: transparent; }
.ng.th-tim { color: #fff; }
.ng.th-tim .hg, .ng.th-tim .n small { color: rgba(255, 255, 255, .85); }
.ng.th-tim .vong { background: #fff; color: #6d45d8; box-shadow: none; }
.ng.th-tim .av .dot { border-color: #7a52e0; }
.ng.khoa { opacity: .42; }
.ghichu { margin: -2px 0 0; text-align: center; font-size: 12px; font-weight: 700; color: var(--muted); }
.chot { display: grid; gap: 6px; padding: 8px 10px 10px; border-radius: 20px; background: var(--panel-soft); }
.han { display: flex; align-items: center; gap: 8px; font-size: 12.5px; font-weight: 800; }
.pips { display: inline-flex; gap: 4px; }
.pips i { width: 22px; height: 9px; border-radius: 5px; background: var(--panel-solid, #fff); box-shadow: inset 0 0 0 1.5px var(--line, rgba(128, 128, 170, .35)); }
.pips i.da { background: #9aa3c7; box-shadow: none; }
.pips i.dang { background: #8b63ef; box-shadow: none; }
.con { flex: 1; text-align: end; color: var(--muted); font-weight: 700; white-space: nowrap; }
.chon { display: flex; align-items: center; gap: 5px; min-height: 30px; }
.o-trong { width: 28px; height: 28px; border-radius: 9px; box-shadow: inset 0 0 0 2px var(--line, rgba(128, 128, 170, .35)); }
.phi { margin-inline-start: auto; display: inline-flex; align-items: center; gap: 6px; white-space: nowrap; }
.phi small { color: var(--muted); font-size: 12.5px; font-weight: 700; }
.phi b { font-family: var(--font-display); font-size: 16px; font-variant-numeric: tabular-nums; }
.choi { margin-top: 0; min-height: 50px; display: inline-flex; align-items: center; justify-content: center; gap: 6px; position: relative; }
</style>
