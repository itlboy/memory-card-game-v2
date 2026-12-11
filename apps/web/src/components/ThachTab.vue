<script setup lang="ts">
/**
 * TAB THÁCH ĐẤU TRONG MÀN ONLINE (11.12.2026, mockup A duyệt https://claude.ai/artifact/3wYuXCsC7BYFetTGJGFSXi — chủ dự án: "nên suy
 * nghĩ lại chỗ đặt tính năng này"; Thách đấu rời Chơi nhanh, về cạnh Phòng chơi vì cùng là chơi với người). Chỉ khi DEBUG.
 * Lời mời nhận được (Đấu ngay trên dòng) · một dòng gộp Đã gửi · một dòng Lịch sử (hai dòng này mở hộp ThachDau đúng tab) · Thách mới.
 */
import { computed, onMounted } from 'vue';
import { ChevronRight, History, Plus, Send, Swords, X } from 'lucide-vue-next';
import { t } from '@/lib/i18n';
import { sfx } from '@/lib/audio';
import { suKien } from '@/lib/phan-tich';
import { boThach, hop, moiCho, taiHop, type NguoiCong, type ThachDen } from '@/lib/thach-dau';
import MatNguoi from './MatNguoi.vue';
import DauDebug from './DauDebug.vue';
import DauPremium from './DauPremium.vue';
import CoNuoc from './CoNuoc.vue';

const emit = defineEmits<{ dau: [ma: string]; hop: [tab: 'gui' | 'ls']; moi: [] }>();
onMounted(() => { void taiHop(); });

const ten = (n: NguoiCong): string => n.name || t('thd.anDanh');
const conHan = (han: number): string => {
  const p = Math.max(0, han - Date.now()) / 60_000;
  if (p >= 24 * 60) return t('thl.conNgay', { n: Math.floor(p / 1440) });
  return p >= 60 ? t('thd.conGio', { n: Math.floor(p / 60) }) : t('thd.conPhut', { n: Math.max(1, Math.floor(p)) });
};
const ganHet = (han: number): boolean => han - Date.now() < 3 * 3_600_000;

/** Người mình đã thách còn chờ trả lời (gộp mọi lời đã gửi). */
const choTraLoi = computed(() => (hop.value?.di ?? []).flatMap((g) => g.nguoi.filter((n) => n.trang === 'cho' || n.trang === 'dang')));
/** Ván thách đã xong 30 ngày (cả hai chiều) + số ván thắng. */
const lsTom = computed(() => {
  const h = hop.value;
  let van = 0, thang = 0;
  for (const d of h?.den ?? []) if (d.trang === 'xong' && d.toi) { van++; if (d.toi.ket === 1) thang++; }
  for (const g of h?.di ?? []) for (const n of g.nguoi) if (n.trang === 'xong') { van++; if (n.ket === 1) thang++; }
  return { van, thang };
});

async function bo(d: ThachDen): Promise<void> {
  sfx.select();
  if (await boThach(d.ma)) { suKien('thach_tu_choi', { so_the: d.soThe }); void taiHop(); }
}
</script>

<template>
  <div class="tht">
    <!-- 11.12.2026 (chủ dự án, ảnh máy thật): nút XANH LÁ như Tạo phòng, đặt TRÊN CÙNG như khối Tạo phòng ở tab Phòng chơi -->
    <button class="btn-primary co-dau-debug moi" type="button" @click="sfx.select(); emit('moi')">
      <Plus :size="22" /> {{ t('thd.thachMoi') }}<DauDebug />
    </button>
    <div class="muc"><b>{{ t('thd.loiChoBan') }}</b><span>{{ t('thd.luatThangNgan') }}</span></div>
    <div class="ds">
      <p v-if="!hop" class="trong">{{ t('thd.dangTai') }}</p>
      <template v-else>
        <div v-for="d in moiCho" :key="d.ma" class="loi">
          <span class="av" :class="{ 'vong-mau': !!d.tu.mau }" :style="d.tu.mau ? { '--m': d.tu.mau } : undefined"><MatNguoi :mat="d.tu.mat" /><DauPremium :loai="d.tu.hh" /><CoNuoc :qg="d.tu.qg" goc /></span>
          <span class="n"><b>{{ ten(d.tu) }}</b><small>{{ t('thd.nThe', { n: d.soThe }) }} · <span :class="{ gap: ganHet(d.han) }">{{ conHan(d.han) }}</span></small></span>
          <button v-if="d.trang === 'cho'" class="bo thach th-nho" type="button" :aria-label="t('thd.boQua')" :title="t('thd.boQua')" @click="bo(d)"><X :size="18" /></button>
          <button class="thach th-tim th-nho dau" type="button" @click="sfx.select(); emit('dau', d.ma)"><Swords :size="16" />{{ t('thd.dau') }}</button>
        </div>
        <p v-if="!moiCho.length" class="trong">{{ t('thd.chuaCoMoi') }}</p>

        <div class="muc"><b>{{ t('thd.cuaBan') }}</b></div>
        <button class="tom thach" type="button" @click="sfx.select(); emit('hop', 'gui')">
          <Send :size="20" />
          <span class="n"><b>{{ t('thd.tab.gui') }}</b><small>{{ t('thd.choTraLoi', { n: choTraLoi.length }) }}</small></span>
          <span class="chong" aria-hidden="true"><span v-for="(n, i) in choTraLoi.slice(0, 4)" :key="i" class="av nho" :class="{ 'vong-mau': !!n.mau }" :style="n.mau ? { '--m': n.mau } : undefined"><MatNguoi :mat="n.mat" /></span></span>
          <ChevronRight :size="18" />
        </button>
        <button class="tom thach" type="button" @click="sfx.select(); emit('hop', 'ls')">
          <History :size="20" />
          <span class="n"><b>{{ t('thd.tab.ls') }}</b><small>{{ t('thd.lsTom', { n: lsTom.van, w: lsTom.thang }) }}</small></span>
          <ChevronRight :size="18" />
        </button>
      </template>
    </div>
  </div>
</template>

<style scoped>
.tht { flex: 1; min-height: 0; display: flex; flex-direction: column; gap: 8px; }
.ds { flex: 1; min-height: 0; overflow-y: auto; display: flex; flex-direction: column; gap: 8px; padding: 3px 2px 8px; }
.muc { display: flex; align-items: baseline; gap: 8px; margin: 4px 2px 0; }
.muc b { font-family: var(--font-display); font-weight: 900; font-size: 15px; }
.muc span { margin-inline-start: auto; color: var(--muted); font-size: 12px; font-weight: 700; }
.trong { margin: 0; padding: 14px 10px; text-align: center; color: var(--muted); font-size: 13.5px; }
.loi { display: flex; align-items: center; gap: 9px; padding: 8px 8px 8px 10px; border-radius: 17px; background: var(--panel-soft); box-shadow: inset 0 0 0 1.5px var(--line, rgba(128, 128, 170, .3)); }
.av { position: relative; width: 38px; height: 38px; flex: none; display: grid; place-items: center; border-radius: 12px; background: var(--panel-soft); font-size: 22px; }
.av.nho { width: 26px; height: 26px; border-radius: 9px; font-size: 15px; margin-inline-end: -8px; box-shadow: 0 0 0 2px var(--panel-solid, #fff); }
.av.vong-mau { background: var(--m); }
.n { flex: 1; min-width: 0; display: flex; flex-direction: column; line-height: 1.3; text-align: start; }
.n b { font-family: var(--font-display); font-weight: 900; font-size: 15px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.n small { font-size: 12px; color: var(--muted); font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.gap { color: #e2475c; font-weight: 800; }
.bo { width: 38px; height: 38px; min-height: 38px; padding: 0; flex: none; display: grid; place-items: center; color: var(--muted); }
.dau { min-height: 40px; padding: 0 14px; display: inline-flex; align-items: center; gap: 5px; font-family: var(--font-display); font-weight: 900; font-size: 15px; flex: none; }
.tom { display: flex; align-items: center; gap: 10px; width: 100%; padding: 10px 12px; border-radius: 16px; font: inherit; color: inherit; }
.tom .n b { font-size: 15px; }
.chong { display: flex; padding-inline-end: 8px; }
.moi { flex: none; margin: 6px 0 2px; min-height: 52px; display: inline-flex; align-items: center; justify-content: center; gap: 7px; position: relative; }
</style>
