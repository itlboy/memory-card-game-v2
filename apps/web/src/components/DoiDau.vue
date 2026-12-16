<script setup lang="ts">
/**
 * SÂN ĐỐI ĐẦU (11.12.2026, mockup duyệt https://claude.ai/artifact/DY76HFmaMwmYT4KLHTWmKc): hai avatar đối diện + VS, người thắng
 * đội vương miện; nền xanh lá thắng · xám thua · xanh dương hoà. Dùng ở màn kết quả thách đấu (ThachDau, có tiêu đề) và popup báo
 * người thách (ThachBao, bản `nho` kèm số xu dưới avatar). `ket` tính theo phía MÌNH.
 */
import { CloudRain, Crown, Trophy } from 'lucide-vue-next';
import { t } from '@/lib/i18n';
import { num } from '@/lib/format';
import { hoSo } from '@/lib/ho-so';
import type { NguoiCong } from '@/lib/thach-dau';
import { vXemNguoi } from '@/lib/xem-nguoi';
import MatNguoi from './MatNguoi.vue';
import CoNuoc from './CoNuoc.vue';
import DongXu from './DongXu.vue';

/** `camXuc` (12.12.2026, mockup duyệt https://claude.ai/artifact/QyHV3vkgFDY52MbZMFwqgb — chủ dự án: "Thắng phải vui, thua phải
 *  buồn chứ"): THẮNG nền cam vàng + tia sáng xoay + pháo giấy + cúp, avatar mình nhún; THUA nền xanh xám + mưa + mây, avatar mình
 *  cúi + giọt nước mắt. Hoạt ảnh chỉ transform/opacity; giảm chuyển động thì đứng yên. */
defineProps<{ ket: 1 | 0 | -1; doi: NguoiCong; tieuDe?: string; nho?: boolean; xuToi?: number; xuDoi?: number; camXuc?: boolean }>();
/** Pháo giấy / hạt mưa: vị trí + trễ cố định (không ngẫu nhiên → ảnh chụp kiểm ổn định). */
const PHAO = [[6, '#fff', 0, 2.4], [18, '#5fd68a', 0.6, 2.8], [30, '#ff5d8f', 0.2, 2.2], [44, '#fff', 1.1, 2.6], [57, '#6fa8ff', 0.4, 2.9],
  [70, '#fff', 0.9, 2.3], [82, '#b98bff', 0.1, 2.7], [92, '#5fd68a', 1.4, 2.5], [38, '#ff5d8f', 1.7, 2.4], [64, '#fff', 2, 2.6]] as const;
const MUA = [[8, 0, 1.2], [17, 0.5, 1.4], [26, 0.2, 1.1], [35, 0.9, 1.3], [46, 0.3, 1.5], [55, 0.7, 1.2], [64, 0.1, 1.4], [73, 1, 1.1], [82, 0.4, 1.3], [91, 0.8, 1.5]] as const;
</script>

<template>
  <div class="san" :class="[ket === 1 ? 'thang' : ket === -1 ? 'thua' : 'hoa', { nho, vui: camXuc && ket === 1, buon: camXuc && ket === -1 }]">
    <i class="vet" aria-hidden="true" />
    <template v-if="camXuc && ket === 1">
      <i class="tia" aria-hidden="true" />
      <span class="phao" aria-hidden="true"><i v-for="(p, i) in PHAO" :key="i" :style="{ left: `${p[0]}%`, background: p[1], animationDelay: `${p[2]}s`, animationDuration: `${p[3]}s` }" /></span>
      <span class="bieu cup" aria-hidden="true"><Trophy :size="32" :stroke-width="2.2" /></span>
    </template>
    <template v-else-if="camXuc && ket === -1">
      <span class="mua" aria-hidden="true"><i v-for="(m, i) in MUA" :key="i" :style="{ left: `${m[0]}%`, animationDelay: `${m[1]}s`, animationDuration: `${m[2]}s` }" /></span>
      <span class="bieu may" aria-hidden="true"><CloudRain :size="32" :stroke-width="2.2" /></span>
    </template>
    <b v-if="tieuDe" class="tieu">{{ tieuDe }}</b>
    <div class="ng" :class="{ mo: ket === -1 && !camXuc, nhun: camXuc && ket === 1, cui: camXuc && ket === -1 }">
      <Crown v-if="ket === 1" class="vm" :size="nho ? 20 : 24" :stroke-width="2.6" aria-hidden="true" />
      <span class="av" :style="{ background: hoSo.mau }"><MatNguoi :mat="hoSo.mat" /><i v-if="camXuc && ket === -1" class="giot" aria-hidden="true" /></span>
      <span class="ten">{{ t('thd.ban') }}</span>
      <span v-if="nho && xuToi != null" class="xu"><DongXu :size="15" />{{ num(xuToi) }}</span>
    </div>
    <span class="vs" :class="{ 'vs-buon': camXuc && ket === -1 }" aria-hidden="true">VS</span>
    <div class="ng" :class="{ mo: ket === 1 }">
      <Crown v-if="ket === -1" class="vm" :size="nho ? 20 : 24" :stroke-width="2.6" aria-hidden="true" />
      <span v-xem-nguoi="{ ...doi, ten: doi.name || t('thd.anDanh'), tu: 'thach_ket' }" class="av" :style="doi.mau ? { background: doi.mau } : undefined"><MatNguoi :mat="doi.mat" /><CoNuoc :qg="doi.qg" goc /></span>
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
/* ---------- CẢM XÚC (camXuc) ---------- */
.san.vui { background: linear-gradient(160deg, #ffcf3f, #ff9f1c 55%, #ff7a2f); padding-top: 16px; }
.san.vui .tieu { font-size: 34px; text-shadow: 0 3px 0 #c25a00; animation: dd-nay 1.1s cubic-bezier(.3, 1.6, .5, 1) both; }
.tia {
  position: absolute; left: 50%; top: 44%; width: 520px; height: 520px; margin: -260px 0 0 -260px; border-radius: 50%; pointer-events: none;
  background: repeating-conic-gradient(rgba(255, 255, 255, .22) 0 10deg, transparent 10deg 24deg); animation: dd-xoay 14s linear infinite;
}
.phao, .mua { position: absolute; inset: 0; overflow: hidden; pointer-events: none; }
.phao i { position: absolute; top: -14px; width: 8px; height: 13px; border-radius: 2px; animation: dd-roi 2.6s linear infinite; }
.bieu { grid-column: 1 / -1; justify-self: center; position: relative; width: 56px; height: 56px; border-radius: 50%; display: grid; place-items: center; margin: -4px 0 4px; }
.cup { background: #fff; color: #f08c00; box-shadow: 0 4px 0 rgba(0, 0, 0, .15); animation: dd-nay 1s .15s cubic-bezier(.3, 1.6, .5, 1) both; }
.ng.nhun .av { animation: dd-nhun 1.2s ease-in-out infinite; }
.san.buon { background: linear-gradient(170deg, #6f7aa3, #47506f); padding-top: 16px; }
.san.buon .tieu { color: #e6eaff; text-shadow: 0 3px 0 rgba(0, 0, 0, .25); animation: dd-rot .9s ease-out both; }
.mua i { position: absolute; top: -20px; width: 2px; height: 14px; border-radius: 2px; background: rgba(220, 230, 255, .45); animation: dd-mua 1.3s linear infinite; }
.may { background: rgba(255, 255, 255, .16); color: #dfe5ff; }
.ng.cui .av { transform: rotate(-8deg) translateY(4px); opacity: .9; }
.giot {
  position: absolute; left: 10px; top: 34px; width: 9px; height: 12px; border-radius: 50% 50% 50% 50% / 60% 60% 40% 40%;
  background: #8fd0ff; opacity: 0; animation: dd-giot 1.8s ease-in infinite;
}
.vs-buon { color: #47506f; }
@keyframes dd-nay { 0% { transform: scale(.3); opacity: 0; } 60% { transform: scale(1.12); opacity: 1; } 100% { transform: scale(1); } }
@keyframes dd-xoay { to { transform: rotate(360deg); } }
@keyframes dd-roi { to { transform: translateY(360px) rotate(540deg); } }
@keyframes dd-nhun { 0%, 100% { transform: translateY(0) rotate(0); } 30% { transform: translateY(-8px) rotate(-6deg); } 60% { transform: translateY(-2px) rotate(5deg); } }
@keyframes dd-rot { from { transform: translateY(-14px); opacity: 0; } }
@keyframes dd-mua { to { transform: translateY(340px); } }
@keyframes dd-giot { 0% { transform: translateY(0); opacity: 0; } 15% { opacity: 1; } 100% { transform: translateY(22px); opacity: 0; } }
@media (prefers-reduced-motion: reduce) {
  .tia, .phao, .mua, .giot { display: none; }
  .san.vui .tieu, .san.buon .tieu, .cup, .ng.nhun .av { animation: none; }
}
</style>
