<script setup lang="ts">
/**
 * KHAY DANH HIỆU — thay nút "Danh hiệu" ở thanh trái, giao diện máy tính (chủ dự án 04.12.2026: "bên trái vẫn trống nhỉ").
 * Số đạt / tổng + thanh, rồi 3 danh hiệu SẮP ĐẠT (cùng cách chọn với khối "Sắp đạt" của DanhHieuDialog). Cả khay là MỘT nút →
 * mở màn Danh hiệu đầy đủ. Thanh gọn (`data-may-gon`, chỉ icon) không dùng khay này — ThanhTrai hiện lại nút icon.
 */
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { t } from '@/lib/i18n';
import { dsHien, type Achievement, type ThongKe } from '@/lib/achievements';
import { anhEmoji } from '@/lib/emoji';
import HuyChuong from './HuyChuong.vue';

const props = defineProps<{ daCo: ReadonlySet<string>; tk: ThongKe; chon?: boolean }>();
const emit = defineEmits<{ mo: [] }>();
const ANH_DH = anhEmoji('🏆', true, 128) ?? '';
const so = computed(() => dsHien.value.filter((a) => props.daCo.has(a.id)).length);
/** Số dòng "Sắp đạt" vừa với chiều cao khay (10.12.2026: "khi zoom to thì bên trái hơi trống" → khay giãn hết chỗ trống của
 *  thanh trái, vừa bao nhiêu dòng thì hiện bấy nhiêu). Tối thiểu 3 như trước, tối đa 6 (10.12: 12 dòng "hơi dài" ở màn cao). Đo bằng ResizeObserver trên vùng danh sách. */
const soDong = ref(3);
const vung = ref<HTMLElement | null>(null);
const CAO_DONG = 38;   // .dm-dong 32px + gap 6px — khớp CSS bên dưới
let ro: ResizeObserver | null = null;
onMounted(() => {
  if (!vung.value || typeof ResizeObserver === 'undefined') return;
  ro = new ResizeObserver(([e]) => { if (e) soDong.value = Math.max(3, Math.min(6, Math.floor((e.contentRect.height + 6) / CAO_DONG))); });
  ro.observe(vung.value);
});
onBeforeUnmount(() => ro?.disconnect());
/** Đang dở dang (0 < r < 1) xếp trước, gần xong nhất lên đầu; sau đó — để người mới (chưa dở cái nào) vẫn có gợi ý — là danh
 *  hiệu CHƯA BẮT ĐẦU có mốc nhỏ nhất (dễ đạt nhất). */
const sapDat = computed(() => dsHien.value
  .filter((a) => !props.daCo.has(a.id) && !a.biMat && a.tienDo)
  .map((a) => { const [x, y] = a.tienDo!(props.tk); return { a, x: Math.min(x, y), y, r: y > 0 ? Math.min(x, y) / y : 0 }; })
  .filter((v): v is { a: Achievement; x: number; y: number; r: number } => v.r < 1)
  .sort((p, q) => (q.r > 0 ? 1 : 0) - (p.r > 0 ? 1 : 0) || q.r - p.r || p.y - q.y)
  .slice(0, soDong.value));
</script>

<template>
  <button class="dh-mini thach" :class="{ 'th-vang': props.chon }" type="button" :title="t('dhd.danhHieu')" @click="emit('mo')">
    <span class="dm-dau">
      <img class="dm-anh" :src="ANH_DH" alt="" aria-hidden="true">
      <b>{{ t('dhd.danhHieu') }}</b>
      <span class="dm-so">{{ so }}/{{ dsHien.length }}</span>
    </span>
    <span class="dm-thanh" aria-hidden="true"><i :style="{ width: `${Math.max(2, (so / Math.max(1, dsHien.length)) * 100)}%` }" /></span>
    <span v-if="sapDat.length" class="dm-muc">{{ t('dhd.sapDat') }}</span>
    <span ref="vung" class="dm-ds">
      <span v-for="{ a, x, y, r } in sapDat" :key="a.id" class="dm-dong">
        <HuyChuong class="dm-hc" :a="a" :co="false" :tien="r" />
        <span class="dm-chu">
          <span class="dm-ten">{{ a.name }}</span>
          <span class="dm-hang"><span class="dm-vach"><i :style="{ width: `${r * 100}%` }" /></span><span class="dm-x">{{ x }}/{{ y }}</span></span>
        </span>
      </span>
    </span>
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
.dm-ds { flex: 0 1 226px;   /* 6 dòng × 38 − 6 + đệm 4 */ min-height: 0; display: flex; flex-direction: column; gap: 6px; overflow: hidden; padding-block: 2px; }
.dm-dong { flex: none; height: 32px; display: flex; align-items: center; gap: 10px; }
.dm-hang { display: flex; align-items: center; gap: 6px; }
.dm-hang .dm-vach { flex: 1; }
.dm-x { flex: none; font: 800 11px/1 var(--font-display); color: var(--muted); }
.dm-hc { transform: scale(.62); margin: -11px; }
.dm-chu { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 4px; }
.dm-ten { font: 800 13.5px/1.2 var(--font-display); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
</style>
