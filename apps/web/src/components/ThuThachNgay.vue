<script setup lang="ts">
/**
 * THỬ THÁCH HÀNG NGÀY — màn lộ trình cửa + tấm trượt (đếm ngược 30 phút) + tấm qua cửa + tấm hoàn thành ×3.
 * CHỈ KHI DEBUG (App mở). Luật ở lib/thu-thach-ngay.ts. Mockup duyệt: thu-thach-ngay.html (01.12.2026).
 */
import { computed, onMounted, onUnmounted, ref } from 'vue';
import { CalendarCheck, Check, Lock, Play, Shuffle, Timer, Trophy, X } from 'lucide-vue-next';
import { t } from '@/lib/i18n';
import { bayGio } from '@/lib/gio-may-chu';
import { num } from '@/lib/format';
import DongXu from './DongXu.vue';
import {
  heSoThuong, LUOT_LIEN, LUOT_TOI_DA, SO_CUA, cacCua, conToiMai, dinhDangCho, nhanDuoc, thuongCuoi, tinhTrang, tongXu,
  type TrangThaiTT
} from '@/lib/thu-thach-ngay';

const props = defineProps<{
  trangThai: TrangThaiTT;
  /** Kết quả lượt vừa chơi — mở tấm tương ứng. */
  vuaXong?: 'thang' | 'thua' | null;
  /** Xu vừa ăn ở cửa vừa qua (giữ lại). */
  xuVua?: number;
}>();
const emit = defineEmits<{ close: []; vao: []; nhan: [] }>();

const bay = ref(bayGio());
let hen: ReturnType<typeof setInterval> | undefined;
onMounted(() => { hen = setInterval(() => { bay.value = bayGio(); }, 1000); });
onUnmounted(() => clearInterval(hen));

const s = computed(() => props.trangThai);
const ds = computed(() => cacCua(SO_CUA, s.value.bac));
const tt = computed(() => tinhTrang(s.value, bay.value));
const conNgay = computed(() => dinhDangCho(conToiMai(new Date(bay.value))));
const xongHet = computed(() => tt.value.loai === 'xong');
const thuong = computed(() => thuongCuoi(s.value));

type Loai = 'xong' | 'dang' | 'cho' | 'truot' | 'khoa';
function loaiCua(i: number): Loai {
  if (i < s.value.cua) return 'xong';
  if (i > s.value.cua) return 'khoa';
  if (s.value.het) return 'truot';
  return tt.value.loai === 'cho' ? 'cho' : 'dang';
}
/** Bốn ô lượt dưới tên cửa: đỏ = trượt · xanh = qua · vòng đồng hồ = lượt phải chờ · trống = còn. */
function oLuot(i: number): string[] {
  const l = loaiCua(i);
  if (l === 'khoa') return [];
  const thua = l === 'xong' ? (s.value.luotQua[i] ?? 1) - 1 : s.value.thua.length;
  return Array.from({ length: LUOT_TOI_DA }, (_, k) => {
    if (k < thua) return 'da';
    if (l === 'xong' && k === thua) return 'thang';
    if (l === 'xong') return '';
    return k >= LUOT_LIEN ? 'gio' : '';
  });
}
function tenCua(i: number): string {
  const l = loaiCua(i);
  if (l === 'xong') return t('ttn.cuaQua', { n: i + 1 });
  if (l === 'dang' || l === 'cho') return t('ttn.cuaDang', { n: i + 1 });
  if (l === 'truot') return t('ttn.cuaTruot', { n: i + 1 });
  return t('ttn.cua', { n: i + 1 });
}

/** Đường chấm nối các cửa — zigzag trái/phải, vẽ trên khung 100×100 co giãn. */
const duong = computed(() => {
  const n = ds.value.length;
  const y = (i: number): number => ((i + 0.5) / n) * 100;
  const x = (i: number): number => (i % 2 === 0 ? 16 : 84);
  let d = `M${x(0)} ${y(0)}`;
  for (let i = 1; i < n; i++) {
    const ym = (y(i - 1) + y(i)) / 2;
    d += ` C ${x(i - 1)} ${ym}, ${x(i)} ${ym}, ${x(i)} ${y(i)}`;
  }
  return d;
});

/* ---------- tấm ---------- */
const anTam = ref(false);
type Tam = 'truot' | 'het' | 'qua' | 'hoan-thanh' | null;
const tam = computed<Tam>(() => {
  if (xongHet.value && nhanDuoc(s.value)) return 'hoan-thanh';
  if (anTam.value) return null;
  if (props.vuaXong === 'thua') return s.value.het ? 'het' : 'truot';
  if (props.vuaXong === 'thang' && !xongHet.value) return 'qua';
  return null;
});
const choCon = computed(() => (tt.value.loai === 'cho' ? dinhDangCho(tt.value.moLuc - bay.value) : null));
const conLuot = computed(() => LUOT_TOI_DA - s.value.thua.length);

const nutChinh = computed(() => {
  const x = tt.value;
  if (x.loai === 'choi') return { chu: t('ttn.vao', { c: x.cua + 1, l: x.luot }), bat: true };
  if (x.loai === 'cho') return { chu: t('ttn.moSau', { l: x.luot, t: dinhDangCho(x.moLuc - bay.value) }), bat: false };
  if (x.loai === 'het') return { chu: t('ttn.oHet'), bat: false };
  return { chu: s.value.daNhan ? t('ttn.daNhan', { n: num(thuong.value) }) : t('ttn.nhan', { n: num(thuong.value) }), bat: !s.value.daNhan };
});
function bamChinh(): void {
  if (tt.value.loai === 'choi') emit('vao');
  else if (xongHet.value && nhanDuoc(s.value)) emit('nhan');
}
</script>

<template>
  <div class="overlay" role="dialog" aria-modal="true" aria-labelledby="ttnTitle" @keydown.esc="emit('close')">
    <div class="ttn">
      <header class="ttn-dau">
        <span class="ttn-ic" aria-hidden="true"><CalendarCheck :size="22" :stroke-width="2.5" /></span>
        <div class="ttn-tde">
          <h2 id="ttnTitle">{{ t('ttn.ten') }}</h2>
          <span>{{ t(`tn.bac.${(s.bac ?? 2) as 0 | 1 | 2 | 3 | 4}`) }} · {{ xongHet ? t('ttn.hoanThanh') : t('ttn.con', { t: conNgay }) }}</span>
        </div>
        <button class="btn ttn-dong" type="button" :aria-label="t('dhd.dong')" @click="emit('close')"><X :size="20" /></button>
      </header>

      <div class="ttn-thuong khay-nho khay-noi">
        <span class="x3">×{{ heSoThuong(s) }}</span>
        <p>{{ t('ttn.thuong', { n: SO_CUA, h: heSoThuong(s) }) }}<br><b>{{ t('ttn.thuong2') }}</b></p>
        <span v-if="tongXu(s) > 0" class="giu"><DongXu :size="16" />{{ num(tongXu(s)) }}</span>
      </div>

      <div class="lo" :style="{ '--n': ds.length }">
        <svg class="duong" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <path :d="duong" fill="none" stroke-width="7" stroke-linecap="round" stroke-dasharray="1 13" vector-effect="non-scaling-stroke" />
        </svg>
        <div v-for="(c, i) in ds" :key="i" class="cua" :class="[loaiCua(i), { phai: i % 2 === 1 }]">
          <div class="o-cua" aria-hidden="true">
            <Check v-if="loaiCua(i) === 'xong'" :size="26" :stroke-width="3.2" />
            <Lock v-else-if="loaiCua(i) === 'khoa'" :size="24" :stroke-width="2.6" />
            <X v-else-if="loaiCua(i) === 'truot'" :size="26" :stroke-width="3.2" />
            <template v-else>{{ i + 1 }}</template>
            <span class="xao"><Shuffle :size="10" :stroke-width="3" />{{ c.xao }}</span>
          </div>
          <div class="ttc">
            <b>{{ tenCua(i) }}</b>
            <div class="so">
              <i>{{ t('ttn.la', { n: c.the }) }}</i><i>{{ t('ttn.giay', { n: c.giay }) }}</i>
              <i v-if="loaiCua(i) === 'xong'"><DongXu :size="13" />+{{ num(s.xu[i] ?? 0) }}</i>
              <i v-else>{{ t('ttn.xao', { n: c.xao }) }}</i>
            </div>
            <div v-if="oLuot(i).length" class="luot" aria-hidden="true"><span v-for="(o, k) in oLuot(i)" :key="k" :class="o" /></div>
          </div>
        </div>
      </div>

      <div class="day">
        <button class="nut-to thach th-to" :class="nutChinh.bat ? (xongHet ? 'th-vang' : 'th-xanh') : 'tat'" type="button" :disabled="!nutChinh.bat" @click="bamChinh">
          <Play v-if="tt.loai === 'choi'" :size="20" fill="currentColor" aria-hidden="true" />
          <Timer v-else-if="tt.loai === 'cho'" :size="20" aria-hidden="true" />
          {{ nutChinh.chu }}
        </button>
        <p class="ghi">{{ xongHet || tt.loai === 'het' ? t('ttn.mai') : t('ttn.ghiLien') }}</p>
      </div>

      <!-- TẤM: trượt · hết lượt · qua cửa · hoàn thành ×3 -->
      <div v-if="tam" class="phu">
        <div class="hop">
          <template v-if="tam === 'truot'">
            <div class="bieu do" aria-hidden="true"><Timer :size="30" :stroke-width="2.6" /></div>
            <h3>{{ t('ttn.truotTieuDe', { n: s.cua + 1 }) }}</h3>
            <template v-if="choCon">
              <p>{{ t('ttn.conLuotCho', { n: conLuot, l: s.thua.length + 1 }) }}</p>
              <div class="dem">{{ choCon }}</div>
            </template>
            <p v-else>{{ t('ttn.conLuotNgay', { n: conLuot }) }}</p>
            <div class="luot giua" aria-hidden="true"><span v-for="(o, k) in oLuot(s.cua)" :key="k" :class="o" /></div>
            <div class="hai">
              <button class="nut-to thach th-troi" type="button" @click="anTam = true">{{ t('ttn.veLoTrinh') }}</button>
              <button v-if="!choCon" class="nut-to thach th-xanh" type="button" @click="emit('vao')">{{ t('ttn.choiLai') }}</button>
            </div>
          </template>
          <template v-else-if="tam === 'het'">
            <div class="bieu do" aria-hidden="true"><X :size="30" :stroke-width="3" /></div>
            <h3>{{ t('ttn.hetTieuDe', { n: s.cua + 1 }) }}</h3>
            <p>{{ t('ttn.hetThan') }}</p>
            <button class="nut-to thach th-troi" type="button" @click="anTam = true">{{ t('ttn.veLoTrinh') }}</button>
          </template>
          <template v-else-if="tam === 'qua'">
            <div class="bieu xanh" aria-hidden="true"><Check :size="30" :stroke-width="3.2" /></div>
            <h3>{{ t('ttn.quaTieuDe', { n: s.cua }) }}</h3>
            <p>{{ t('ttn.quaThan', { x: num(xuVua ?? 0), h: heSoThuong(s) }) }}</p>
            <div class="hai">
              <button class="nut-to thach th-troi" type="button" @click="anTam = true">{{ t('ttn.veLoTrinh') }}</button>
              <button class="nut-to thach th-xanh" type="button" @click="emit('vao')">{{ t('ttn.vaoTiep', { n: s.cua + 1 }) }}</button>
            </div>
          </template>
          <template v-else>
            <div class="bieu vang" aria-hidden="true"><Trophy :size="30" :stroke-width="2.4" /></div>
            <h3>{{ t('ttn.xongTieuDe', { n: ds.length }) }}</h3>
            <div class="chuoi">
              <span v-for="(l, i) in s.luotQua" :key="i"><b>{{ i + 1 }}</b>{{ t('ttn.luot', { n: l }) }}</span>
            </div>
            <div class="tong">
              <span class="cu">{{ t('ttn.xu', { n: num(tongXu(s)) }) }}</span>
              <span class="x3 nho">×{{ heSoThuong(s) }}</span>
              <span class="moi"><DongXu :size="24" />{{ num(thuong) }}</span>
            </div>
            <button class="nut-to thach th-to th-xanh" type="button" @click="emit('nhan')">{{ t('ttn.nhan', { n: num(thuong) }) }}</button>
            <p class="ghi">{{ t('ttn.mai') }}</p>
          </template>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.overlay {
  position: fixed; inset: 0; z-index: 20; display: flex; align-items: center; justify-content: center;
  padding: calc(12px + env(safe-area-inset-top, 0px)) 12px calc(12px + env(safe-area-inset-bottom, 0px));
  background: rgba(10, 12, 32, .55); backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px);
}
.ttn {
  --xanh: #2f7bf6; --xanhd: #1d55b8; --vang: #ffc93c; --vangd: #d99a00; --do: #ef4b5f; --dod: #b72c3e;
  --luc: #3fbf4a; --lucd: #278a31; --duong: #c6d4f2; --khoa: #e6ebf6; --khoac: #8d99bb; --o: #f1f4fb; --ov: #d5def3;
  position: relative; width: min(410px, 100%); height: min(720px, 100%); display: flex; flex-direction: column; gap: 10px;
  padding: 14px 14px 16px; background: var(--panel-solid, #fff); border-radius: 28px; overflow: hidden; color: var(--fg);
}
:global([data-theme='dark'] .ttn) {
  --xanh: #3f82ff; --xanhd: #2152b8; --vang: #f2bf3a; --vangd: #a87a06; --do: #e5485c; --dod: #9c2333;
  --luc: #3cb446; --lucd: #22782a; --duong: #3a4384; --khoa: #2b3263; --khoac: #8a95c8; --o: #262d5e; --ov: #3a4384;
}
.ttn > * { flex-shrink: 0; }
.ttn-dau { display: flex; align-items: center; gap: 10px; }
.ttn-ic {
  width: 40px; height: 40px; border-radius: 14px; display: grid; place-items: center; flex: none; color: #5a3a00;
  background: var(--vang); box-shadow: 0 4px 0 var(--vangd), inset 0 2px 0 rgba(255, 255, 255, .45);
}
.ttn-tde { flex: 1; min-width: 0; }
.ttn-tde h2 { margin: 0; font-family: var(--font-display); font-weight: 900; font-size: 20px; line-height: 1.1; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ttn-tde span { font-size: 12px; font-weight: 600; color: var(--muted); font-variant-numeric: tabular-nums; }
.ttn-dong { width: 38px; height: 38px; min-height: 38px; padding: 0; display: grid; place-items: center; flex: none; }

.ttn-thuong { display: flex; align-items: center; gap: 10px; padding: 9px 12px; border-radius: 18px; }
.ttn-thuong p { margin: 0; flex: 1; min-width: 0; font-size: 12px; line-height: 1.35; color: var(--muted); font-weight: 600; }
.ttn-thuong p b { color: var(--fg); font-weight: 800; }
.giu { display: inline-flex; align-items: center; gap: 4px; font-weight: 800; font-size: 13px; }
.x3 {
  font-family: var(--font-display); font-weight: 900; font-size: 24px; color: #fff; line-height: 1.2; padding: 2px 10px;
  background: var(--vang); box-shadow: 0 4px 0 var(--vangd), inset 0 2px 0 rgba(255, 255, 255, .45); border-radius: 14px;
  text-shadow: 0 1.5px 0 rgba(120, 70, 0, .45); flex: none;
}
.x3.nho { font-size: 18px; padding: 1px 8px; }

/* lộ trình */
.lo { flex: 1 1 auto; min-height: 0; position: relative; display: grid; grid-template-rows: repeat(var(--n), minmax(0, 1fr)); padding: 0 4px; }
.duong { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }
.duong path { stroke: var(--duong); }
.cua { display: flex; align-items: center; gap: 10px; width: 74%; min-height: 0; position: relative; }
.cua.phai { flex-direction: row-reverse; text-align: end; justify-self: end; }
.o-cua {
  position: relative; width: 60px; height: 68px; border-radius: 18px 18px 12px 12px; display: grid; place-items: center; flex: none;
  font-family: var(--font-display); font-weight: 900; font-size: 26px; color: #fff;
}
.xong .o-cua { background: var(--luc); box-shadow: 0 5px 0 var(--lucd), inset 0 2px 0 rgba(255, 255, 255, .3); }
.dang .o-cua { background: var(--xanh); box-shadow: 0 5px 0 var(--xanhd), inset 0 2px 0 rgba(255, 255, 255, .35), 0 0 0 4px color-mix(in srgb, var(--xanh) 30%, transparent); }
.cho .o-cua, .truot .o-cua { background: var(--do); box-shadow: 0 5px 0 var(--dod), inset 0 2px 0 rgba(255, 255, 255, .3); }
.khoa .o-cua { background: var(--khoa); color: var(--khoac); box-shadow: 0 5px 0 var(--ov); }
.xao {
  position: absolute; top: -6px; inset-inline-end: -6px; min-width: 20px; height: 20px; border-radius: 99px; padding: 0 5px;
  display: flex; align-items: center; justify-content: center; gap: 1px; font: 800 11px var(--font-body); color: #5a3a00;
  background: var(--vang); box-shadow: 0 2px 0 var(--vangd);
}
.ttc { min-width: 0; position: relative; padding: 2px 6px; border-radius: 12px; background: var(--panel-solid, #fff); }
.ttc b { display: block; font-size: 13.5px; font-weight: 800; }
.so { font-size: 11px; color: var(--muted); font-weight: 600; display: flex; gap: 6px; align-items: center; flex-wrap: wrap; }
.phai .so { justify-content: flex-end; }
.so i { font-style: normal; display: inline-flex; align-items: center; gap: 2px; }
.luot { display: flex; gap: 4px; margin-top: 4px; }
.phai .luot { justify-content: flex-end; }
.luot.giua { justify-content: center; margin: 6px 0 14px; }
.luot span { width: 12px; height: 12px; border-radius: 4px; background: var(--o); box-shadow: inset 0 0 0 1.5px var(--ov); position: relative; }
.luot span.da { background: var(--do); box-shadow: none; }
.luot span.thang { background: var(--luc); box-shadow: none; }
.luot span.gio { background: none; box-shadow: inset 0 0 0 1.5px var(--khoac); }
.luot span.gio::after { content: ''; position: absolute; inset: 3px; border-radius: 50%; border: 1.5px solid var(--khoac); border-top-color: transparent; }

.day { display: flex; flex-direction: column; gap: 8px; }
.nut-to {
  width: 100%; display: flex; align-items: center; justify-content: center; gap: 8px;
  font-family: var(--font-display); font-weight: 900; font-size: 18px; padding: 12px; border-radius: 18px;
}
.nut-to.tat { background: var(--khoa) !important; color: var(--khoac) !important; box-shadow: 0 5px 0 var(--ov) !important; font-size: 16px; text-shadow: none !important; }
.ghi { margin: 0; text-align: center; font-size: 11.5px; color: var(--muted); font-weight: 600; }

/* tấm */
.phu { position: absolute; inset: 0; background: rgba(10, 14, 40, .45); display: flex; align-items: flex-end; padding: 12px; z-index: 2; }
.hop { position: relative; width: 100%; box-shadow: 0 6px 0 var(--ov); border-radius: 24px; padding: 18px 16px 16px; text-align: center; background: var(--panel-solid, #fff); }
.hop h3 { font-family: var(--font-display); font-weight: 900; font-size: 22px; margin: 8px 0 4px; }
.hop p { margin: 0 0 10px; font-size: 13px; color: var(--muted); font-weight: 600; line-height: 1.45; }
.bieu { width: 58px; height: 58px; border-radius: 20px; margin: 0 auto; display: grid; place-items: center; color: #fff; }
.bieu.do { background: var(--do); box-shadow: 0 5px 0 var(--dod); }
.bieu.xanh { background: var(--luc); box-shadow: 0 5px 0 var(--lucd); }
.bieu.vang { background: var(--vang); box-shadow: 0 5px 0 var(--vangd); color: #5a3a00; }
.dem { font-family: var(--font-display); font-weight: 900; font-size: 28px; color: var(--do); font-variant-numeric: tabular-nums; }
.hai { display: flex; gap: 8px; }
.hai .nut-to { font-size: 15px; padding: 11px 8px; }
.chuoi { display: flex; justify-content: center; gap: 8px; margin: 4px 0 12px; }
.chuoi span { display: flex; flex-direction: column; align-items: center; gap: 3px; font-size: 10.5px; font-weight: 700; color: var(--muted); }
.chuoi b { width: 30px; height: 30px; border-radius: 10px; display: grid; place-items: center; font: 900 14px var(--font-display); color: #fff; background: var(--luc); box-shadow: 0 3px 0 var(--lucd); }
.tong {
  display: flex; align-items: center; justify-content: center; gap: 10px; border-radius: 16px; padding: 10px; margin-bottom: 12px;
  font-weight: 800; background: color-mix(in srgb, var(--vang) 18%, transparent);
}
.tong .cu { color: var(--muted); font-size: 14px; }
.tong .moi { font-family: var(--font-display); font-weight: 900; font-size: 28px; display: flex; align-items: center; gap: 6px; }
.hop .ghi { margin-top: 8px; }
</style>
