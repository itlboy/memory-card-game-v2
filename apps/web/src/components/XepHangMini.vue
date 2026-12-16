<script setup lang="ts">
/**
 * XẾP HẠNG THU GỌN — sidebar phải giao diện máy tính (SidebarPhai.vue; chủ dự án 03.12.2026: "bên phải hơi trống có lẽ nên hiện
 * bảng xếp hạng"). Bảng TUẦN: 5 người đầu + dòng của mình. Hiện ngay bảng lần trước (bxhLanTruoc) rồi tải mới, không có vòng
 * xoay. Bấm "Xem cả bảng" → BangXepHang đầy đủ (App.vue). Lỗi mạng: giữ bảng cũ, im lặng.
 */
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { Trophy } from 'lucide-vue-next';
import { t } from '@/lib/i18n';
import { numShort } from '@/lib/format';
import { bangXepHang, bxhLanTruoc, type BangXh, type DongBxh } from '@/lib/taikhoan';
import { ghiHang } from '@/lib/hang-xu';
import { vXemNguoi } from '@/lib/xem-nguoi';
import MatNguoi from './MatNguoi.vue';

const emit = defineEmits<{ mo: [] }>();
const bang = ref<BangXh | null>(bxhLanTruoc('tuan'));
/** Số dòng giãn theo chiều cao khay (10.12.2026: "khi zoom to bên phải hơi trống… cho bảng xếp hạng dài ra"): tối thiểu 5 như
 *  trước, tối đa 20 (máy chủ chỉ trả top 20). Dòng của mình ngoài phần đang hiện ghim ở cuối nên trừ ra một chỗ. */
const soDong = ref(5);
const vung = ref<HTMLElement | null>(null);
const CAO_DONG = 42;   // li 38px + gap 4px
let ro: ResizeObserver | null = null;
onBeforeUnmount(() => ro?.disconnect());

onMounted(async () => {
  if (vung.value && typeof ResizeObserver !== 'undefined') {
    ro = new ResizeObserver(([e]) => { if (e) soDong.value = Math.max(5, Math.min(20, Math.floor((e.contentRect.height + 4) / CAO_DONG))); });
    ro.observe(vung.value);
  }
  // Ghi luôn hạng cho viên 🏆 trên thanh trên (04.12.2026: viên chỉ hỏi lúc mở app / khi điểm mình tăng → bị người khác vượt thì
  // viên còn 45 trong khi bảng này đã 51). Cùng cách BangXepHang.vue làm với bảng Tuần.
  try { const b = await bangXepHang('tuan'); bang.value = b; ghiHang(b); } catch { /* giữ bảng cũ */ }
});

const ten = (d: DongBxh): string => (d.toi ? t('bxh.ban') : d.khach ? t('bxh.khach', { so: d.khach }) : d.name);
const tatCa = computed(() => (bang.value?.top ?? []).map((d, i) => ({ ...d, hang: i + 1 })));
/** Dòng của mình khi ngoài phần đang hiện (trong đó thì đã tô ở trên). */
const toi = computed(() => {
  const m = bang.value?.toi;
  if (!m || tatCa.value.slice(0, soDong.value).some((d) => d.toi)) return null;
  return m;
});
const dong = computed(() => tatCa.value.slice(0, toi.value ? soDong.value - 1 : soDong.value));
</script>

<template>
  <section class="xh-mini khay">
    <header class="xh-dau">
      <Trophy :size="18" :stroke-width="2.6" aria-hidden="true" />
      <b>{{ t('tk.xepHang') }}</b>
      <span class="xh-tuan">{{ t('bxh.tuanNay') }}</span>
    </header>
    <div ref="vung" class="xh-vung">
    <ol v-if="dong.length" class="xh-ds">
      <li v-for="d in dong" :key="d.hang" :class="{ toi: d.toi, [`h${d.hang}`]: d.hang <= 3 }">
        <span class="xh-so">{{ d.hang }}</span>
        <span v-xem-nguoi="{ ...d, ten: ten(d), tu: 'bxh_mini' }" class="xh-mat" :style="d.mau ? { background: d.mau } : undefined"><MatNguoi :mat="d.mat ?? d.avatar ?? ''" /></span>
        <span class="xh-ten">{{ ten(d) }}</span>
        <span class="xh-diem">{{ numShort(d.totalScore) }}</span>
      </li>
      <li v-if="toi" class="toi tach">
        <span class="xh-so">{{ toi.hang ?? '–' }}</span>
        <span v-xem-nguoi="{ ...toi, ten: ten(toi), tu: 'bxh_mini' }" class="xh-mat" :style="toi.mau ? { background: toi.mau } : undefined"><MatNguoi :mat="toi.mat ?? toi.avatar ?? ''" /></span>
        <span class="xh-ten">{{ t('bxh.ban') }}</span>
        <span class="xh-diem">{{ numShort(toi.totalScore) }}</span>
      </li>
    </ol>
    <p v-else class="xh-trong">{{ t('bxh.tuanMoiMo') }}</p>
    </div>
    <button class="xh-mo thach" type="button" @click="emit('mo')">{{ t('tk.xepHang') }} ›</button>
  </section>
</template>

<style scoped>
.xh-mini { display: flex; flex-direction: column; gap: 8px; padding: 14px; min-height: 0; overflow: hidden; }
.xh-dau { display: flex; align-items: center; gap: 7px; color: #d99a00; }
.xh-dau b { flex: 1; font-family: var(--font-display); font-size: 17px; font-weight: 800; color: var(--text); }
.xh-tuan { font-family: var(--font-display); font-weight: 800; font-size: 13px; color: var(--muted); }
.xh-vung { flex: 1 1 auto; min-height: 0; overflow: hidden; }
.xh-ds { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 4px; }
.xh-ds li { height: 38px; box-sizing: border-box; display: flex; align-items: center; gap: 8px; padding: 5px 8px; border-radius: 12px; font-size: 14px; font-weight: 700; }
.xh-ds li.toi { background: color-mix(in srgb, #ffd23f 30%, transparent); }
.xh-ds li.tach { margin-top: 4px; }
.xh-so { flex: none; width: 22px; text-align: center; font-family: var(--font-display); font-weight: 800; color: var(--muted); }
.h1 .xh-so { color: #d99a00; } .h2 .xh-so { color: #8a97b5; } .h3 .xh-so { color: #c27a3a; }
.xh-mat { flex: none; width: 28px; height: 28px; border-radius: 9px; display: grid; place-items: center; background: var(--panel-soft); font-size: 18px; overflow: hidden; }
.xh-ten { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.xh-diem { flex: none; font-family: var(--font-display); font-weight: 800; }
.xh-trong { margin: 0; padding: 8px 4px; font-size: 13.5px; font-weight: 700; color: var(--muted); text-align: center; }
.xh-mo { flex: none; min-height: 40px; border-radius: 12px; font-family: var(--font-display); font-weight: 800; font-size: 14px; }
</style>
