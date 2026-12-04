<script setup lang="ts">
/**
 * KHAY DANH HIỆU — thay nút "Danh hiệu" ở thanh trái, giao diện máy tính (chủ dự án 04.12.2026: "bên trái vẫn trống nhỉ").
 * Số đạt / tổng + thanh, rồi 3 danh hiệu SẮP ĐẠT (cùng cách chọn với khối "Sắp đạt" của DanhHieuDialog). Cả khay là MỘT nút →
 * mở màn Danh hiệu đầy đủ. Thanh gọn (`data-may-gon`, chỉ icon) không dùng khay này — ThanhTrai hiện lại nút icon.
 */
import { computed } from 'vue';
import { t } from '@/lib/i18n';
import { dsHien, type Achievement, type ThongKe } from '@/lib/achievements';
import { anhEmoji } from '@/lib/emoji';
import HuyChuong from './HuyChuong.vue';

const props = defineProps<{ daCo: ReadonlySet<string>; tk: ThongKe; chon?: boolean }>();
const emit = defineEmits<{ mo: [] }>();
const ANH_DH = anhEmoji('🏆', true, 128) ?? '';
const so = computed(() => dsHien.value.filter((a) => props.daCo.has(a.id)).length);
const sapDat = computed(() => dsHien.value
  .filter((a) => !props.daCo.has(a.id) && !a.biMat && a.tienDo)
  .map((a) => { const [x, y] = a.tienDo!(props.tk); return { a, r: y > 0 ? Math.min(x, y) / y : 0 }; })
  .filter((x): x is { a: Achievement; r: number } => x.r > 0 && x.r < 1)
  .sort((x, y) => y.r - x.r)
  .slice(0, 3));
</script>

<template>
  <button class="dh-mini thach" :class="{ 'th-vang': props.chon }" type="button" :title="t('dhd.danhHieu')" @click="emit('mo')">
    <span class="dm-dau">
      <img class="dm-anh" :src="ANH_DH" alt="" aria-hidden="true">
      <b>{{ t('dhd.danhHieu') }}</b>
      <span class="dm-so">{{ so }}/{{ dsHien.length }}</span>
    </span>
    <span class="dm-thanh" aria-hidden="true"><i :style="{ width: `${Math.max(2, (so / Math.max(1, dsHien.length)) * 100)}%` }" /></span>
    <template v-if="sapDat.length">
      <span class="dm-muc">{{ t('dhd.sapDat') }}</span>
      <span v-for="{ a, r } in sapDat" :key="a.id" class="dm-dong">
        <HuyChuong class="dm-hc" :a="a" :co="false" :tien="r" />
        <span class="dm-chu"><span class="dm-ten">{{ a.name }}</span><span class="dm-vach"><i :style="{ width: `${r * 100}%` }" /></span></span>
      </span>
    </template>
  </button>
</template>

<style scoped>
.dh-mini { display: flex; flex-direction: column; align-items: stretch; gap: 8px; padding: 12px 14px; border-radius: 18px; text-align: start; cursor: pointer; width: 100%; }
.dm-dau { display: flex; align-items: center; gap: 8px; font-family: var(--font-display); font-weight: 800; font-size: 16px; }
.dm-dau b { flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.dm-anh { width: 28px; height: 28px; flex: none; object-fit: contain; }
.dm-so { font-size: 14px; color: #d99a00; }
.dm-thanh, .dm-vach { display: block; height: 8px; border-radius: 99px; background: rgba(40, 60, 120, .14); overflow: hidden; }
.dm-thanh i, .dm-vach i { display: block; height: 100%; border-radius: inherit; background: linear-gradient(90deg, #ffd23f, #ff8a00); }
.dm-vach { height: 5px; }
.dm-vach i { background: linear-gradient(90deg, #7ad04a, #3fa320); }
.dm-muc { margin-top: 2px; font: 800 12px/1 var(--font-display); color: var(--muted); text-transform: uppercase; letter-spacing: .04em; }
.dm-dong { display: flex; align-items: center; gap: 10px; }
.dm-hc { transform: scale(.62); margin: -11px; }
.dm-chu { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 4px; }
.dm-ten { font: 800 13.5px/1.2 var(--font-display); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
</style>
