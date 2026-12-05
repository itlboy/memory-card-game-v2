<script setup lang="ts">
/**
 * BÁO "GHI NHỚ!" LÚC CẢ BÀN ĐANG NGỬA (chế độ xem trước) — 05.12.2026, chủ dự án chọn HƯỚNG 2a của mockup
 * https://claude.ai/artifact/9pBiCuuLam8K6CgrpA9oF1 (cùng họ với báo vào trận BaoVaoTran): ô vàng nhỏ (icon con mắt nền tím +
 * "Ghi nhớ!") và THANH GIỜ vàng rút dần ngay dưới — thay số giây nhảy "5s" (luật màn chơi: không số giây nhảy, thanh giờ sát bàn).
 * Đặt trong `.notice-bar` (global.css: tự canh giữa, nằm TRÊN bàn, không che thẻ) — gốc giữ transform của dải, hiệu ứng ở phần tử con.
 * Thanh chạy bằng CSS theo số giây CÒN LẠI lúc hiện (`con`), không bám từng nhịp cập nhật → mượt, không giật.
 */
import OptionIcon from './OptionIcon.vue';
import { t } from '@/lib/i18n';

const props = defineProps<{ con: number | null }>();
const dau = Math.max(0.2, props.con ?? 0);
</script>

<template>
  <div class="bgn" role="status">
    <div class="o">
      <span class="av"><OptionIcon name="peek" :size="18" /></span>
      <b>{{ t('game.ghiNho') }}</b>
    </div>
    <i v-if="con !== null" class="thanh" aria-hidden="true"><b :style="{ animationDuration: `${dau}s` }" /></i>
  </div>
</template>

<style scoped>
.bgn { display: flex; flex-direction: column; align-items: stretch; gap: 5px; pointer-events: none; }
.o {
  display: flex; align-items: center; gap: 9px; padding: 6px 18px 6px 7px; border-radius: 16px;
  background: linear-gradient(#ffe27a, #f5b324);
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .45), 0 6px 16px rgba(0, 0, 0, .25);
  animation: vao .45s cubic-bezier(.2, 1.4, .4, 1) both;
}
@keyframes vao { from { transform: scale(.5); opacity: 0; } }
.av {
  width: 30px; height: 30px; border-radius: 10px; display: grid; place-items: center; flex: none;
  background: #7a4cd0; color: #fff; box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .4);
}
.av :deep(svg) { color: #fff; }
.o b { font-family: var(--font-display); font-weight: 800; font-size: 17px; line-height: 1; color: #5a3500; }
.thanh { display: block; height: 6px; margin: 0 6px; border-radius: 99px; overflow: hidden; background: rgba(255, 255, 255, .4); box-shadow: 0 1px 3px rgba(0, 0, 0, .2); }
.thanh b { display: block; height: 100%; border-radius: 99px; background: linear-gradient(#ffe27a, #f5b324); transform-origin: left; animation: rut linear both; }
:dir(rtl) .thanh b { transform-origin: right; }
@keyframes rut { from { transform: scaleX(1); } to { transform: scaleX(0); } }
@media (prefers-reduced-motion: reduce) { .o { animation: none; } }
</style>
