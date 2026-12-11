<script setup lang="ts">
/**
 * SÂN ĐỐI ĐẦU (11.12.2026, mockup duyệt https://claude.ai/artifact/DY76HFmaMwmYT4KLHTWmKc): hai avatar đối diện + VS, người thắng
 * đội vương miện; nền xanh lá thắng · xám thua · xanh dương hoà. Dùng ở màn kết quả thách đấu (ThachDau, có tiêu đề) và popup báo
 * người thách (ThachBao, bản `nho` kèm số xu dưới avatar). `ket` tính theo phía MÌNH.
 */
import { Crown } from 'lucide-vue-next';
import { t } from '@/lib/i18n';
import { num } from '@/lib/format';
import { hoSo } from '@/lib/ho-so';
import type { NguoiCong } from '@/lib/thach-dau';
import MatNguoi from './MatNguoi.vue';
import CoNuoc from './CoNuoc.vue';
import DongXu from './DongXu.vue';

defineProps<{ ket: 1 | 0 | -1; doi: NguoiCong; tieuDe?: string; nho?: boolean; xuToi?: number; xuDoi?: number }>();
</script>

<template>
  <div class="san" :class="[ket === 1 ? 'thang' : ket === -1 ? 'thua' : 'hoa', { nho }]">
    <i class="vet" aria-hidden="true" />
    <b v-if="tieuDe" class="tieu">{{ tieuDe }}</b>
    <div class="ng" :class="{ mo: ket === -1 }">
      <Crown v-if="ket === 1" class="vm" :size="nho ? 20 : 24" :stroke-width="2.6" aria-hidden="true" />
      <span class="av" :style="{ background: hoSo.mau }"><MatNguoi :mat="hoSo.mat" /></span>
      <span class="ten">{{ t('thd.ban') }}</span>
      <span v-if="nho && xuToi != null" class="xu"><DongXu :size="15" />{{ num(xuToi) }}</span>
    </div>
    <span class="vs" aria-hidden="true">VS</span>
    <div class="ng" :class="{ mo: ket === 1 }">
      <Crown v-if="ket === -1" class="vm" :size="nho ? 20 : 24" :stroke-width="2.6" aria-hidden="true" />
      <span class="av" :style="doi.mau ? { background: doi.mau } : undefined"><MatNguoi :mat="doi.mat" /><CoNuoc :qg="doi.qg" goc /></span>
      <span class="ten">{{ doi.name || t('thd.anDanh') }}</span>
      <span v-if="nho && xuDoi != null" class="xu"><DongXu :size="15" />{{ num(xuDoi) }}</span>
    </div>
  </div>
</template>

<style scoped>
.san {
  position: relative; overflow: hidden; border-radius: 24px; padding: 14px 10px 12px; color: #fff;
  display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; gap: 4px;
  box-shadow: 0 4px 0 rgba(0, 0, 0, .14), inset 0 0 0 1.5px rgba(255, 255, 255, .18);
}
.san.thang { background: linear-gradient(160deg, #5fc06a, #2f9e5a); }
.san.thua { background: linear-gradient(160deg, #8d97b8, #5d6585); }
.san.hoa { background: linear-gradient(160deg, #6fa8ff, #3b6fd6); }
.vet { position: absolute; width: 220px; height: 220px; border-radius: 50%; background: rgba(255, 255, 255, .10); top: -120px; left: -60px; pointer-events: none; }
.tieu {
  grid-column: 1 / -1; position: relative; margin-bottom: 10px; text-align: center;
  font-family: var(--font-display); font-weight: 900; font-size: 30px; line-height: 1.05; text-shadow: 0 3px 0 rgba(0, 0, 0, .18);
}
.ng { position: relative; display: grid; justify-items: center; gap: 4px; min-width: 0; padding-top: 14px; }
.ng.mo { opacity: .8; }
.vm { position: absolute; top: -4px; color: #ffd54a; filter: drop-shadow(0 2px 0 rgba(0, 0, 0, .25)); fill: #ffd54a; }
.av {
  position: relative; width: 64px; height: 64px; border-radius: 20px; display: grid; place-items: center; font-size: 36px;
  background: rgba(255, 255, 255, .9); box-shadow: 0 0 0 3px rgba(255, 255, 255, .85), 0 5px 0 rgba(0, 0, 0, .18);
}
.ten { max-width: 100%; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; font-weight: 800; font-size: 14px; }
.xu { display: inline-flex; align-items: center; gap: 4px; font-family: var(--font-display); font-weight: 900; font-size: 16px; font-variant-numeric: tabular-nums; }
.vs {
  position: relative; width: 38px; height: 38px; border-radius: 50%; display: grid; place-items: center;
  background: #fff; color: #5a37c9; font-family: var(--font-display); font-weight: 900; font-size: 15px; box-shadow: 0 4px 0 rgba(0, 0, 0, .2);
}
.nho { padding: 10px 8px; border-radius: 20px; }
.nho .av { width: 52px; height: 52px; font-size: 30px; border-radius: 16px; }
.nho .ng { padding-top: 12px; }
</style>
