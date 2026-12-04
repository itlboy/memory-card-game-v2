<script setup lang="ts">
/**
 * BÁO VÀO TRẬN KIỂU MỚI (05.12.2026, CHỈ DEBUG — chủ dự án: "làm lại giao diện thông báo lúc vào trận… nút xanh hơi xấu";
 * chọn hướng A của mockup https://claude.ai/artifact/HSQpyKJHgZ48PBzvZDxNri, "làm cho chế độ debug thôi, tôi sẽ duyệt sau").
 * Số đếm nằm trong VÒNG VÀNG tự rút theo từng giây; dưới là BẢNG KÍNH tối bo tròn: avatar viền vàng phát sáng + (dòng nhỏ
 * vàng) + tên/lời nhắn to trắng. Chỉ là NỘI DUNG — lớp phủ tối vẫn là khối cha (GameScreen `.countdown`, DemNguocPhu).
 * Vòng: SVG stroke-dashoffset chạy 1 s từ n/tong về (n-1)/tong, `tong` = số lớn nhất đã thấy (đếm từ 3 thì tong = 3).
 */
import { ref, watch } from 'vue';

const props = defineProps<{ n: number; chu: string; nhan?: string }>();
const tong = ref(Math.max(1, props.n));
watch(() => props.n, (v) => { if (v > tong.value) tong.value = v; });
const CHU_VI = 2 * Math.PI * 54;
</script>

<template>
  <div class="bvt">
    <span class="vong-wrap">
      <svg class="vong" viewBox="0 0 120 120" aria-hidden="true">
        <circle class="ray" cx="60" cy="60" r="54" />
        <circle
          :key="n" class="chay" cx="60" cy="60" r="54"
          :style="{ '--tu': CHU_VI * (1 - n / tong), '--den': CHU_VI * (1 - (n - 1) / tong), strokeDasharray: CHU_VI }"
        />
      </svg>
      <span :key="'s' + n" class="so">{{ n }}</span>
    </span>
    <div class="bang">
      <span class="av"><slot name="mat" /></span>
      <span class="chu">
        <span v-if="nhan" class="nhan">{{ nhan }}</span>
        <b class="ten">{{ chu }}</b>
      </span>
    </div>
  </div>
</template>

<style scoped>
.bvt { display: flex; flex-direction: column; align-items: center; gap: 16px; }
.vong-wrap { position: relative; width: clamp(108px, 32vw, 132px); aspect-ratio: 1; display: grid; place-items: center; }
.vong { position: absolute; inset: 0; width: 100%; height: 100%; transform: rotate(-90deg); }
.vong circle { fill: none; stroke-width: 7; }
.ray { stroke: rgba(255, 255, 255, .18); }
.chay {
  stroke: #ffd45c; stroke-linecap: round;
  filter: drop-shadow(0 0 4px rgba(255, 212, 92, .7));
  stroke-dashoffset: calc(var(--den) * 1px);
  animation: rut 1s linear both;
}
@keyframes rut { from { stroke-dashoffset: calc(var(--tu) * 1px); } }
.so {
  position: relative;
  font-family: var(--font-display); font-weight: 800; font-size: clamp(60px, 19vw, 80px); line-height: 1; color: #fff;
  text-shadow: 0 4px 0 rgba(0, 0, 0, .25), 0 0 24px rgba(255, 212, 92, .55);
  animation: pop .9s cubic-bezier(.2, 1.4, .4, 1);
}
@keyframes pop { 0% { transform: scale(1.7); opacity: 0; } 30% { transform: scale(1); opacity: 1; } }
.bang {
  display: flex; align-items: center; gap: 12px; max-width: calc(100vw - 32px);
  padding: 9px 22px 9px 9px; border-radius: 999px;
  background: linear-gradient(rgba(30, 24, 70, .8), rgba(18, 14, 48, .88));
  border: 1px solid rgba(255, 255, 255, .18);
  box-shadow: 0 10px 30px rgba(0, 0, 0, .35), inset 0 1px 0 rgba(255, 255, 255, .2);
  animation: truot .5s cubic-bezier(.2, 1.3, .4, 1) both;
}
@keyframes truot { from { transform: translateY(30px) scale(.9); opacity: 0; } }
.av {
  flex: none; width: 46px; height: 46px; border-radius: 50%; display: grid; place-items: center; font-size: 28px; line-height: 1;
  background: #4b2fc2; color: #fff; overflow: hidden;
  box-shadow: 0 0 0 3px #ffd45c, 0 0 18px rgba(255, 212, 92, .6);
}
.chu { display: flex; flex-direction: column; min-width: 0; }
.nhan { font-size: 11px; font-weight: 800; letter-spacing: .14em; text-transform: uppercase; color: #ffd45c; line-height: 1.2; }
.ten {
  font-family: var(--font-display); font-weight: 800; font-size: clamp(18px, 5.4vw, 22px); line-height: 1.15; color: #fff;
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
@media (prefers-reduced-motion: reduce) { .so, .bang, .chay { animation: none; } }
</style>
