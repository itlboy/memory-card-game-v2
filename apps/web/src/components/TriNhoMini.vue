<script setup lang="ts">
/**
 * CHỈ SỐ TRÍ NHỚ THU GỌN — khoảng trống giữa thanh trái (ThanhTrai.vue), giao diện máy tính (chủ dự án 04.12.2026: "bên trái đang
 * có khoảng trống, hay chúng ta để chỉ số trí nhớ…"). Cùng số liệu với viên Chỉ số ở trang chủ điện thoại (MenuScreen `tnNut`):
 * có điểm → điểm hôm nay + bậc + thanh tới bậc kế; chưa đủ số liệu → "Còn N ván" + thanh gom số liệu. Bấm → hộp Chỉ số đầy đủ.
 */
import { computed } from 'vue';
import { ChartColumn } from 'lucide-vue-next';
import { t, td } from '@/lib/i18n';
import { chiSoHomNay, hienTriNho, phienTriNho, tienDoCoDiem, vanConThieu } from '@/lib/tri-nho';

const emit = defineEmits<{ mo: [] }>();
const k = computed(() => {
  void phienTriNho.value;   // nhật ký nằm ở localStorage — ghi ván là tăng số này để tính lại
  if (!hienTriNho.value) return null;
  const c = chiSoHomNay();
  return { diem: c.diem, bac: c.bac, conVan: vanConThieu(c), pt: Math.round((c.diem === null ? tienDoCoDiem(c) : c.tienBac) * 100) };
});
</script>

<template>
  <button v-if="k" class="tn-mini thach" type="button" @click="emit('mo')">
    <span class="tm-dau"><span class="tm-vong" aria-hidden="true"><ChartColumn :size="15" :stroke-width="2.8" /></span>{{ t('tn.ten') }}</span>
    <span v-if="k.diem !== null" class="tm-so"><b>{{ k.diem }}</b><small>{{ k.bac !== null ? td(`tn.bac.${k.bac}`) : '' }}</small></span>
    <span v-else class="tm-con">{{ t('tn.conVan', { n: k.conVan }) }}</span>
    <span class="tm-thanh" aria-hidden="true"><i :style="{ width: `${k.pt}%` }" /></span>
  </button>
</template>

<style scoped>
.tn-mini { display: flex; flex-direction: column; align-items: stretch; gap: 8px; padding: 12px 14px; border-radius: 18px; text-align: start; cursor: pointer; width: 100%; }
.tm-dau { display: flex; align-items: center; gap: 8px; font-family: var(--font-display); font-weight: 800; font-size: 14px; color: var(--muted); }
.tm-vong { width: 26px; height: 26px; border-radius: 50%; display: grid; place-items: center; color: #fff; background: #2fb59a; flex: none; }
.tm-so { display: flex; align-items: baseline; gap: 8px; }
.tm-so b { font: 900 30px/1 var(--font-display); }
.tm-so small { font-weight: 800; font-size: 14px; color: #d99a00; }
.tm-con { font: 800 17px/1.2 var(--font-display); }
.tm-thanh { height: 8px; border-radius: 99px; background: rgba(40, 60, 120, .14); overflow: hidden; }
.tm-thanh i { display: block; height: 100%; border-radius: inherit; background: linear-gradient(90deg, #2fb59a, #ffd23f); }
</style>
