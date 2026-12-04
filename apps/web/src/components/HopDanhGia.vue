<script setup lang="ts">
/**
 * HỘP LỜI NHẮN XIN ĐÁNH GIÁ (02.12.2026, mockup duyệt https://claude.ai/artifact/SrA1W3FyqwodRP3mhSFhCN) — lib/xin-danh-gia.ts.
 * Tấm trượt lên từ đáy trang chủ: tim, lời nhắn, 5 sao, "Viết đánh giá" (mở trang viết đánh giá của store) + "Để sau".
 * Thống kê: hiện · bấm · để sau (cách: nút / chạm ngoài / tự đóng sau 20 giây). Hộp THỬ ở Debug không gửi thống kê.
 */
import { onMounted, onUnmounted } from 'vue';
import { Heart, Star } from 'lucide-vue-next';
import { t } from '@/lib/i18n';
import { sfx } from '@/lib/audio';
import { suKien } from '@/lib/phan-tich';
import { doSauKhiBamDanhGia, ghiDaBamDanhGia, LINK_VIET_DANH_GIA } from '@/lib/xin-danh-gia';

const props = defineProps<{ ly: string; lan: number; thu: boolean }>();
const emit = defineEmits<{ dong: [] }>();

const TU_DONG_MS = 20_000;
let hen: ReturnType<typeof setTimeout> | undefined;
let daBao = false;
function bao(ten: string, them: Record<string, string | number> = {}): void {
  if (props.thu || daBao) return;
  if (ten !== 'xin_danh_gia') daBao = true;
  suKien(ten, { lan: props.lan, ly_do: props.ly, ...them });
}
onMounted(() => {
  bao('xin_danh_gia');
  sfx.select();
  hen = setTimeout(() => dong('tu_dong'), TU_DONG_MS);
});
onUnmounted(() => clearTimeout(hen));

function dong(cach: 'nut' | 'ngoai' | 'tu_dong'): void {
  bao('xin_danh_gia_sau', { cach });
  emit('dong');
}
/** Link thật (`<a target=_blank>`, như nút "Đánh giá app" trong menu) — ghi sổ + thống kê rồi đóng tấm. */
function bam(): void {
  if (!props.thu) ghiDaBamDanhGia();
  bao('xin_danh_gia_bam');
  doSauKhiBamDanhGia('hop', props.thu);
  setTimeout(() => emit('dong'), 300);
}
</script>

<template>
  <div class="hdg-nen" @click.self="dong('ngoai')">
    <div class="hdg" role="dialog" aria-modal="true" aria-labelledby="hdgTd">
      <span class="hdg-tim" aria-hidden="true"><Heart :size="30" :stroke-width="0" fill="currentColor" /></span>
      <b id="hdgTd" class="hdg-td">{{ t('dg.td') }}</b>
      <p class="hdg-chu">{{ t('dg.chu') }}</p>
      <span class="hdg-sao" aria-hidden="true"><Star v-for="i in 5" :key="i" :size="24" :stroke-width="0" fill="currentColor" /></span>
      <a class="hdg-viet thach th-vang" :href="LINK_VIET_DANH_GIA" target="_blank" rel="noopener" @click="bam">
        <Star :size="18" :stroke-width="0" fill="currentColor" aria-hidden="true" />{{ t('dg.viet') }}
      </a>
      <button class="hdg-sau" type="button" data-phang @click="dong('nut')">{{ t('dg.sau') }}</button>
    </div>
  </div>
</template>

<style scoped>
.hdg-nen {
  /* GIỮA MÀN HÌNH (02.12.2026, chủ dự án: "hộp xin review hiện ở chính giữa màn hình được không") — trước trượt lên từ đáy */
  position: fixed; inset: 0; z-index: 40; display: flex; align-items: center; justify-content: center;
  padding: calc(40px + env(safe-area-inset-top, 0px)) 16px calc(16px + env(safe-area-inset-bottom, 0px)); background: rgba(10, 14, 32, .5);
  animation: hdg-mo .3s ease both;
}
.hdg {
  position: relative; width: 100%; max-width: 420px; text-align: center; border-radius: 24px; padding: 18px 16px 12px;
  background: var(--panel-solid); color: var(--fg); box-shadow: 0 16px 36px rgba(0, 0, 0, .35);
  animation: hdg-len .45s cubic-bezier(.3, 1.3, .5, 1) both;
}
.hdg-tim {
  width: 56px; height: 56px; margin: -46px auto 8px; border-radius: 18px; display: grid; place-items: center; color: #fff;
  background: #ff6f93; box-shadow: 0 5px 0 #c84466, inset 0 2px 0 rgba(255, 255, 255, .35);
}
.hdg-td { display: block; font: 900 19px/1.2 var(--font-display); margin-bottom: 6px; }
.hdg-chu { margin: 0 4px 12px; font-size: 13.5px; line-height: 1.45; font-weight: 600; color: var(--muted); }
.hdg-sao { display: flex; justify-content: center; gap: 4px; margin-bottom: 12px; color: #ffc93c; }
.hdg-sao :deep(svg) { filter: drop-shadow(0 2px 0 #d99a00); animation: hdg-sao .5s cubic-bezier(.3, 1.8, .5, 1) both; }
.hdg-sao :deep(svg:nth-child(2)) { animation-delay: .08s; }
.hdg-sao :deep(svg:nth-child(3)) { animation-delay: .16s; }
.hdg-sao :deep(svg:nth-child(4)) { animation-delay: .24s; }
.hdg-sao :deep(svg:nth-child(5)) { animation-delay: .32s; }
.hdg-viet {
  display: flex; align-items: center; justify-content: center; gap: 7px; width: 100%; padding: 12px; border-radius: 16px;
  font: 900 17px var(--font-display); text-decoration: none;
}
.hdg-sau { margin-top: 6px; border: 0; background: none; color: var(--muted); font-weight: 700; font-size: 14px; padding: 8px 12px; cursor: pointer; }
@keyframes hdg-mo { from { opacity: 0; } }
@keyframes hdg-len { from { transform: scale(.7); opacity: 0; } }
@keyframes hdg-sao { from { transform: scale(0) rotate(-40deg); } }
@media (prefers-reduced-motion: reduce) { .hdg, .hdg-nen, .hdg-sao :deep(svg) { animation: none; } }
</style>
