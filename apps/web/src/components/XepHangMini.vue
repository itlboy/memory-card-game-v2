<script setup lang="ts">
/**
 * XẾP HẠNG THU GỌN — sidebar phải giao diện máy tính (SidebarPhai.vue; chủ dự án 03.12.2026: "bên phải hơi trống có lẽ nên hiện
 * bảng xếp hạng"). Bảng TUẦN: 5 người đầu + dòng của mình. Hiện ngay bảng lần trước (bxhLanTruoc) rồi tải mới, không có vòng
 * xoay. Bấm "Xem cả bảng" → BangXepHang đầy đủ (App.vue). Lỗi mạng: giữ bảng cũ, im lặng.
 */
import { computed, onMounted, ref } from 'vue';
import { Trophy } from 'lucide-vue-next';
import { t } from '@/lib/i18n';
import { numShort } from '@/lib/format';
import { bangXepHang, bxhLanTruoc, type BangXh, type DongBxh } from '@/lib/taikhoan';
import { ghiHang } from '@/lib/hang-xu';
import MatNguoi from './MatNguoi.vue';

const emit = defineEmits<{ mo: [] }>();
const bang = ref<BangXh | null>(bxhLanTruoc('tuan'));
const TOP = 5;

onMounted(async () => {
  // Ghi luôn hạng cho viên 🏆 trên thanh trên (04.12.2026: viên chỉ hỏi lúc mở app / khi điểm mình tăng → bị người khác vượt thì
  // viên còn 45 trong khi bảng này đã 51). Cùng cách BangXepHang.vue làm với bảng Tuần.
  try { const b = await bangXepHang('tuan'); bang.value = b; ghiHang(b); } catch { /* giữ bảng cũ */ }
});

const ten = (d: DongBxh): string => (d.toi ? t('bxh.ban') : d.khach ? t('bxh.khach', { so: d.khach }) : d.name);
const dong = computed(() => (bang.value?.top ?? []).slice(0, TOP).map((d, i) => ({ ...d, hang: i + 1 })));
/** Dòng của mình khi ngoài top 5 (trong top thì đã tô ở trên). */
const toi = computed(() => {
  const m = bang.value?.toi;
  if (!m || dong.value.some((d) => d.toi)) return null;
  return m;
});
</script>

<template>
  <section class="xh-mini khay">
    <header class="xh-dau">
      <Trophy :size="18" :stroke-width="2.6" aria-hidden="true" />
      <b>{{ t('tk.xepHang') }}</b>
      <span class="xh-tuan">{{ t('bxh.tuanNay') }}</span>
    </header>
    <ol v-if="dong.length" class="xh-ds">
      <li v-for="d in dong" :key="d.hang" :class="{ toi: d.toi, [`h${d.hang}`]: d.hang <= 3 }">
        <span class="xh-so">{{ d.hang }}</span>
        <span class="xh-mat" :style="d.mau ? { background: d.mau } : undefined"><MatNguoi :mat="d.mat ?? d.avatar ?? ''" /></span>
        <span class="xh-ten">{{ ten(d) }}</span>
        <span class="xh-diem">{{ numShort(d.totalScore) }}</span>
      </li>
      <li v-if="toi" class="toi tach">
        <span class="xh-so">{{ toi.hang ?? '–' }}</span>
        <span class="xh-mat" :style="toi.mau ? { background: toi.mau } : undefined"><MatNguoi :mat="toi.mat ?? toi.avatar ?? ''" /></span>
        <span class="xh-ten">{{ t('bxh.ban') }}</span>
        <span class="xh-diem">{{ numShort(toi.totalScore) }}</span>
      </li>
    </ol>
    <p v-else class="xh-trong">{{ t('bxh.tuanMoiMo') }}</p>
    <button class="xh-mo thach" type="button" @click="emit('mo')">{{ t('tk.xepHang') }} ›</button>
  </section>
</template>

<style scoped>
.xh-mini { display: flex; flex-direction: column; gap: 8px; padding: 14px; min-height: 0; overflow: hidden; }
.xh-dau { display: flex; align-items: center; gap: 7px; color: #d99a00; }
.xh-dau b { flex: 1; font-family: var(--font-display); font-size: 17px; font-weight: 800; color: var(--text); }
.xh-tuan { font-family: var(--font-display); font-weight: 800; font-size: 13px; color: var(--muted); }
.xh-ds { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 4px; }
.xh-ds li { display: flex; align-items: center; gap: 8px; padding: 5px 8px; border-radius: 12px; font-size: 14px; font-weight: 700; }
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
