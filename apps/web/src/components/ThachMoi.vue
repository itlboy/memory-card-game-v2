<script setup lang="ts">
/**
 * THÁCH MỚI (11.12.2026, mockup A duyệt https://claude.ai/artifact/3wYuXCsC7BYFetTGJGFSXi — thay ThachChon trong Chơi nhanh, chủ dự án:
 * "trang cấu hình gọn gàng hơn"). Chỉ ba việc: Đối thủ (ô to → BẢNG CHỌN riêng: lọc Gần hạng · Đang online · Đã đấu + ô tìm tên, số lượt
 * còn hôm nay ở đầu bảng), Bàn chơi (4 cấp THACH.SO_THE), Gửi thách (nút ghi tổng phí). Link là dòng chữ dưới ô Đối thủ.
 * Mở từ tab Thách đấu (màn Online), hộp ThachDau, hoặc thẻ người chơi trên bảng xếp hạng (`dauTien` điền sẵn người + bàn).
 */
import { computed, onMounted, ref } from 'vue';
import { Check, ChevronLeft, Clock, Link2, Plus, Search, Send, Trophy, X } from 'lucide-vue-next';
import { THACH } from '@mm/engine';
import { t, td } from '@/lib/i18n';
import { num } from '@/lib/format';
import { sfx } from '@/lib/audio';
import { conMoi, hop, taiHop, ungVien, type CuaSo, type UngVien } from '@/lib/thach-dau';
import MatNguoi from './MatNguoi.vue';
import DongXu from './DongXu.vue';
import DauDebug from './DauDebug.vue';

const props = defineProps<{ xu: number; soThe?: number; dauTien?: UngVien | null }>();
const emit = defineEmits<{ close: []; tao: [soThe: number, nguoi: UngVien[]]; 'tao-link': [soThe: number] }>();

const soThe = ref<number>(props.soThe && (THACH.SO_THE as readonly number[]).includes(props.soThe) ? props.soThe : THACH.SO_THE[0]);
const chon = ref<UngVien[]>(props.dauTien ? [props.dauTien] : []);
const moBang = ref(false);
const cua = ref<CuaSo | null | 'loi' | 'tai'>('tai');
const loc = ref<'gan' | 'on' | 'da'>('gan');
const tim = ref('');
onMounted(async () => { void taiHop(); cua.value = await ungVien(); });

const ten = (n: { name: string }): string => n.name || t('thd.anDanh');
const tran = computed(() => conMoi.value);
const du = computed(() => chon.value.length >= tran.value);
const phi = computed(() => chon.value.length * THACH.PHI);
const duXu = computed(() => props.xu >= phi.value);
const daChon = (n: UngVien): boolean => chon.value.some((c) => c.tk === n.tk);

/** Tên những người đã từng thách / bị thách (hộp 30 ngày) — lọc "Đã đấu". */
const daDau = computed(() => {
  const s = new Set<string>();
  for (const d of hop.value?.den ?? []) s.add(d.tu.name);
  for (const g of hop.value?.di ?? []) for (const n of g.nguoi) s.add(n.name);
  return s;
});
const dsHien = computed(() => {
  const c = cua.value;
  if (!c || typeof c !== 'object') return [];
  const q = tim.value.trim().toLocaleLowerCase();
  return c.ds.filter((n) => (loc.value !== 'on' || !!n.ol) && (loc.value !== 'da' || daDau.value.has(n.name))
    && (!q || ten(n).toLocaleLowerCase().includes(q)));
});
/** Dòng "Bạn" chen đúng hạng mình (chỉ ở Gần hạng, không tìm): trước người đầu tiên đứng sau mình. */
const viTriToi = computed(() => {
  const c = cua.value;
  if (loc.value !== 'gan' || tim.value.trim() || !c || typeof c !== 'object' || !c.hang) return -1;
  const i = dsHien.value.findIndex((n) => n.hang > c.hang);
  return i < 0 ? dsHien.value.length : i;
});
const hangToi = computed(() => (cua.value && typeof cua.value === 'object' ? cua.value.hang : 0));

function doiChon(n: UngVien): void {
  if (daChon(n)) { sfx.select(); chon.value = chon.value.filter((c) => c.tk !== n.tk); return; }
  if (du.value || n.day) return;
  sfx.select();
  chon.value = [...chon.value, n];
}
function bo(n: UngVien): void { sfx.select(); chon.value = chon.value.filter((c) => c.tk !== n.tk); }
function guiLink(): void { if (!tran.value) return; sfx.select(); emit('tao-link', soThe.value); }
function gui(): void {
  if (!chon.value.length || !duXu.value || !tran.value) return;
  sfx.select();
  emit('tao', soThe.value, chon.value);
}
function lui(): void { if (moBang.value) moBang.value = false; else emit('close'); }
</script>

<template>
  <div class="overlay" role="dialog" aria-modal="true" aria-labelledby="thmTitle" @keydown.esc="lui">
    <div class="thm">
      <header class="dau">
        <button class="btn lui" type="button" :aria-label="t('menu.quayLai')" @click="lui"><ChevronLeft :size="22" /></button>
        <h2 id="thmTitle">{{ t('thd.thachMoi') }}</h2>
      </header>

      <p class="nhan">{{ t('thd.doiThu') }}</p>
      <button v-if="!chon.length" class="doithu rong thach" type="button" :disabled="!tran" @click="sfx.select(); moBang = true">
        <span class="cong"><Plus :size="24" /></span>{{ tran ? t('thd.chonDoiThu') : t('thd.hetLuotMoi') }}
      </button>
      <div v-else class="doithu">
        <span v-for="n in chon" :key="n.tk" class="pc">
          <span class="av" :class="{ 'vong-mau': !!n.mau }" :style="n.mau ? { '--m': n.mau } : undefined"><MatNguoi :mat="n.mat" /></span>
          <span class="pt">{{ ten(n) }}</span>
          <button class="xo thach th-nho" type="button" :aria-label="t('thd.boChon', { ten: ten(n) })" @click="bo(n)"><X :size="12" :stroke-width="3" /></button>
        </span>
        <button v-if="!du" class="pc them thach" type="button" @click="sfx.select(); moBang = true">
          <span class="av"><Plus :size="22" /></span><span class="pt">{{ t('thd.them') }}</span>
        </button>
      </div>
      <button class="lk thach th-nho" type="button" :disabled="!tran" @click="guiLink"><Link2 :size="16" />{{ t('thd.hoacLink') }}</button>

      <p class="nhan">{{ t('thd.banChoi') }}</p>
      <div class="cap" role="radiogroup" :aria-label="t('thd.banChoi')">
        <button v-for="n in THACH.SO_THE" :key="n" class="thach th-nho th-chon" type="button" role="radio" :aria-checked="soThe === n" :aria-label="t('thd.nThe', { n })" @click="sfx.select(); soThe = n">
          <b>{{ n }}</b><span>{{ td(`thd.cap.${n}`) }}</span>
        </button>
      </div>

      <div class="luat">
        <span><Trophy :size="15" /><span>{{ t('thd.luatThang') }}</span></span>
        <span><Clock :size="15" /><span>{{ t('thd.luatHan') }}</span></span>
      </div>

      <div class="cuoi">
        <p class="phi1">{{ t('thd.phiDong', { p: num(THACH.PHI), n: num(THACH.THUONG) }) }}</p>
        <button class="btn-primary thach th-tim co-dau-debug gui" type="button" :disabled="!chon.length || !duXu || !tran" @click="gui">
          <Send :size="20" />
          {{ !chon.length ? t('thd.chonTruoc') : !duXu ? t('thd.khongDuXu') : t('thd.guiThach') }}
          <small v-if="chon.length" class="phi"><DongXu :size="15" />{{ num(phi) }}</small>
          <DauDebug />
        </button>
      </div>

      <!-- BẢNG CHỌN ĐỐI THỦ -->
      <div v-if="moBang" class="sheet-nen" @click.self="moBang = false">
        <div class="sheet" role="dialog" :aria-label="t('thd.chonDoiThu')">
          <span class="keo" aria-hidden="true" />
          <div class="sh-dau">
            <h3>{{ t('thd.chonDoiThu') }}</h3>
            <span class="cn">{{ t('thd.conHomNay', { n: Math.max(0, tran - chon.length), m: THACH.NGUOI_NGAY }) }}</span>
          </div>
          <label class="tim"><Search :size="16" /><input v-model="tim" type="search" :placeholder="t('thd.timTen')" :aria-label="t('thd.timTen')"></label>
          <div class="loc" role="radiogroup">
            <button v-for="k in (['gan', 'on', 'da'] as const)" :key="k" class="thach th-nho" :class="{ 'th-xanh': loc === k }" type="button" role="radio" :aria-checked="loc === k" @click="sfx.select(); loc = k">
              <i v-if="k === 'on'" class="dot" />{{ td(`thd.loc.${k}`) }}
            </button>
          </div>
          <div class="danh">
            <p v-if="cua === 'tai'" class="trong">{{ t('thd.dangTai') }}</p>
            <p v-else-if="cua === 'loi'" class="trong">{{ t('thd.loiMang') }}</p>
            <p v-else-if="!dsHien.length" class="trong">{{ loc === 'on' ? t('thd.khongAiOnline') : t('thd.chuaCoHang') }}</p>
            <template v-for="(n, i) in dsHien" :key="n.tk">
              <div v-if="i === viTriToi" class="ng toi"><span class="hg">#{{ hangToi }}</span><span class="n"><b>{{ t('thd.ban') }}</b></span></div>
              <button
                class="ng thach" :class="{ 'th-tim': daChon(n), khoa: !daChon(n) && (du || n.day), day: n.day }" type="button"
                :aria-pressed="daChon(n)" :aria-disabled="!daChon(n) && (du || n.day)" @click="doiChon(n)"
              >
                <span class="hg">#{{ n.hang }}</span>
                <span class="av" :class="{ 'vong-mau': !!n.mau }" :style="n.mau ? { '--m': n.mau } : undefined"><MatNguoi :mat="n.mat" /><i v-if="n.ol" class="dot" :class="{ ban: n.ol.ban }" /></span>
                <span class="n"><b>{{ ten(n) }}</b><small>{{ n.day ? t('thd.dayHop', { n: THACH.CHO_TOI_DA }) : `${n.ol ? (n.ol.ban ? t('thd.dangChoi') : t('thd.dangOnline')) + ' · ' : ''}${num(n.totalScore)}` }}</small></span>
                <span class="vong"><Check :size="16" :stroke-width="3.2" /></span>
              </button>
            </template>
            <div v-if="viTriToi === dsHien.length && dsHien.length" class="ng toi"><span class="hg">#{{ hangToi }}</span><span class="n"><b>{{ t('thd.ban') }}</b></span></div>
          </div>
          <button class="btn-primary xong" type="button" @click="sfx.select(); moBang = false">{{ chon.length ? t('thd.xongN', { n: chon.length }) : t('thd.xong') }}</button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.overlay {
  position: fixed; inset: 0; z-index: 21; display: flex; align-items: center; justify-content: center;
  padding: calc(12px + env(safe-area-inset-top, 0px)) 12px calc(12px + env(safe-area-inset-bottom, 0px));
  background: rgba(10, 12, 32, .55); backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px);
}
.thm {
  position: relative; width: min(410px, 100%); height: min(720px, 100%); display: flex; flex-direction: column; gap: 8px;
  padding: 14px 14px 16px; background: var(--panel-solid, #fff); border-radius: 28px; overflow: hidden; color: var(--fg);
}
.dau { display: flex; align-items: center; gap: 8px; margin-bottom: 4px; }
.dau h2 { flex: 1; min-width: 0; margin: 0; font-family: var(--font-display); font-weight: 900; font-size: 19px; }
.lui { width: 38px; height: 38px; min-height: 38px; padding: 0; display: grid; place-items: center; flex: none; }
.nhan { margin: 4px 2px 0; font-family: var(--font-display); font-weight: 900; font-size: 15px; }
.doithu {
  width: 100%; min-height: 96px; border: 0; border-radius: 20px; background: var(--panel-soft); color: inherit; padding: 12px;
  display: flex; align-items: center; justify-content: center; gap: 10px; flex-wrap: wrap; box-shadow: inset 0 0 0 2px var(--line, rgba(128, 128, 170, .3));
  font-family: var(--font-display); font-weight: 900; font-size: 17px;
}
.doithu.rong { color: var(--muted); cursor: pointer; }
.doithu.rong:disabled { cursor: default; opacity: .7; }
.cong { width: 44px; height: 44px; border-radius: 14px; display: grid; place-items: center; background: linear-gradient(#a98bff, #7a52e0); color: #fff; box-shadow: 0 3px 0 #4f2fa8; }
.pc { position: relative; width: 60px; display: grid; justify-items: center; gap: 3px; font: 800 11.5px var(--font-body, inherit); border: 0; background: none; color: inherit; padding: 0; }
.pc .av { width: 48px; height: 48px; border-radius: 15px; font-size: 26px; }
.pc .pt { max-width: 60px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.pc.them { cursor: pointer; color: var(--muted); width: 60px; min-height: 0; padding: 4px 0; border-radius: 15px; }
.pc.them .av { background: transparent; }
.xo { position: absolute; top: -8px; right: -2px; width: 24px; height: 24px; min-height: 24px; border-radius: 50%; display: grid; place-items: center; padding: 0; }
.lk { align-self: center; min-height: 36px; padding: 0 14px; display: inline-flex; align-items: center; gap: 6px; font-weight: 800; font-size: 13px; }
.lk:disabled { opacity: .5; cursor: default; }
.cap { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; }
.cap button { min-height: 54px; padding: 4px 2px; display: grid; align-content: center; line-height: 1.1; }
.cap b { font-family: var(--font-display); font-weight: 900; font-size: 19px; }
.cap span { font-size: 11px; font-weight: 700; opacity: .8; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.luat { display: grid; gap: 5px; padding: 10px 12px; border-radius: 16px; background: var(--panel-soft); color: var(--muted); font-size: 12.5px; font-weight: 600; line-height: 1.4; margin-top: 4px; }
.luat > span { display: flex; gap: 8px; align-items: center; }
.luat svg { flex: none; }
.cuoi { margin-top: auto; display: grid; gap: 8px; }
.phi1 { margin: 0; text-align: center; color: var(--muted); font-size: 12.5px; font-weight: 700; }
.gui { margin-top: 0; min-height: 52px; display: inline-flex; align-items: center; justify-content: center; gap: 7px; position: relative; }
.phi { display: inline-flex; align-items: center; gap: 4px; font-size: 14px; font-weight: 800; padding: 2px 8px; border-radius: 99px; background: rgba(0, 0, 0, .18); font-variant-numeric: tabular-nums; }
/* bảng chọn */
.sheet-nen { position: absolute; inset: 0; z-index: 3; display: flex; align-items: flex-end; background: rgba(10, 14, 30, .5); }
.sheet { width: 100%; height: 90%; display: flex; flex-direction: column; gap: 8px; padding: 8px 12px 14px; border-radius: 26px 26px 0 0; background: var(--panel-solid, #fff); }
.keo { width: 40px; height: 5px; border-radius: 9px; background: var(--line, rgba(128, 128, 170, .4)); align-self: center; margin-bottom: 2px; }
.sh-dau { display: flex; align-items: center; gap: 8px; }
.sh-dau h3 { flex: 1; min-width: 0; margin: 0; font-family: var(--font-display); font-weight: 900; font-size: 19px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.cn { color: var(--muted); font-size: 12px; font-weight: 800; white-space: nowrap; }
.tim { display: flex; align-items: center; gap: 8px; min-height: 42px; padding: 0 12px; border-radius: 14px; background: var(--panel-soft); color: var(--muted); box-shadow: inset 0 0 0 1.5px var(--line, rgba(128, 128, 170, .3)); }
.tim input { flex: 1; min-width: 0; border: 0; background: none; color: var(--fg); font: inherit; font-size: 15px; outline: none; }
.loc { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; }
.loc button { min-height: 36px; padding: 0 6px; display: inline-flex; align-items: center; justify-content: center; gap: 5px; font-size: 12.5px; font-weight: 800; white-space: nowrap; }
.dot { width: 9px; height: 9px; border-radius: 50%; background: #3ad27a; display: inline-block; }
.danh { flex: 1; min-height: 0; overflow-y: auto; display: flex; flex-direction: column; gap: 8px; padding: 3px 2px 6px; }
.trong { margin: 0; padding: 20px 10px; text-align: center; color: var(--muted); font-size: 14px; }
.ng { display: flex; align-items: center; gap: 9px; width: 100%; min-height: 56px; padding: 7px 10px; border-radius: 16px; text-align: start; font: inherit; color: inherit; flex: none; }
.ng.toi { min-height: 44px; box-shadow: inset 0 0 0 2px #7a8cff; }
.hg { width: 30px; flex: none; text-align: center; font-family: var(--font-display); font-weight: 900; font-size: 13px; color: var(--muted); }
.av { position: relative; width: 38px; height: 38px; flex: none; display: grid; place-items: center; border-radius: 12px; background: var(--panel-soft); font-size: 22px; }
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
.xong { margin-top: 0; min-height: 50px; }
</style>
