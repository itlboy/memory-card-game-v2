<script setup lang="ts">
/**
 * BÁO CHUỖI GHÉP LIỀN — MỘT chỗ duy nhất (04.12.2026, chủ dự án: "đang hiện hai cái báo streak… cái tôi muốn thay chính là
 * hiệu ứng [Premium] đó"; "cái mới hiện ở HUD không hợp lý, tôi muốn nó cũng nổi bật như hiệu ứng cũ, chỉ thay thiết kế").
 * Thay viên "🔥 Chuỗi N" nổi đầu màn của GhepPremiumFx: HUY HIỆU quạt lá + số (lib/huy-chuoi.ts, mockup K1) CỠ TO, "đập" xuống
 * đầu bàn rồi tan sau ~1,3 s. Hiện cho MỌI người chơi (chỗ báo chuỗi duy nhất — HUD và viên điểm không còn nhãn chuỗi);
 * người có Premium thêm dấu vương miện. Chuỗi ≥ 4 to hơn; ≥ 10 quầng kim cương (CSS huy-chuoi).
 * Dùng ở GameScreen (ván của mình) và XemVanSolo (người xem — cùng `gain` gương).
 */
import { ref, watch } from 'vue';
import { Crown } from 'lucide-vue-next';
import { htmlHuyChuoi } from '@/lib/huy-chuoi';
import { daMuaPremium } from '@/lib/premium';

const props = defineProps<{ gain: { key: number; chuoi?: number } | null }>();
const hien = ref<{ key: number; n: number } | null>(null);
let hen: ReturnType<typeof setTimeout> | undefined;
watch(() => props.gain?.key, () => {
  const n = props.gain?.chuoi ?? 0;
  if (!props.gain || n < 2) return;
  hien.value = { key: props.gain.key, n };
  clearTimeout(hen); hen = setTimeout(() => { hien.value = null; }, 1300);
});
</script>

<template>
  <div class="chuoi-fx" aria-hidden="true">
    <Transition name="cfx">
      <div v-if="hien" :key="hien.key" class="cfx" :class="{ to: hien.n >= 4 }">
        <span class="cfx-huy" v-html="htmlHuyChuoi(hien.n)" />
        <span v-if="daMuaPremium" class="cfx-pm"><Crown :size="11" :stroke-width="3" /></span>
      </div>
    </Transition>
  </div>
</template>

<style scoped>
.chuoi-fx { position: absolute; left: 0; right: 0; top: 2px; height: 0; z-index: 9; pointer-events: none; display: flex; justify-content: center; }
.cfx { position: relative; font-size: 30px; filter: drop-shadow(0 4px 6px rgba(20, 20, 60, .35)); animation: cfx-dap .55s cubic-bezier(.2, 1.6, .4, 1); }
.cfx.to { font-size: 35px; }
/* Quầng sáng sau huy hiệu cho nổi trên mặt lá (như viên cam cũ) — màu theo nấc qua --n1 của .cn */
.cfx-huy::before { content: ''; position: absolute; inset: -18% -12%; z-index: -1; border-radius: 50%; background: radial-gradient(closest-side, rgba(255, 255, 255, .9), rgba(255, 255, 255, 0)); }
.cfx-huy { position: relative; display: block; isolation: isolate; }
@keyframes cfx-dap {
  0% { transform: scale(2.1) rotate(-10deg); opacity: 0; }
  35% { transform: scale(.88) rotate(3deg); opacity: 1; }
  60% { transform: scale(1.07) rotate(-1deg); }
  100% { transform: none; }
}
.cfx-pm {
  position: absolute; right: -4px; top: 0; width: 20px; height: 20px; border-radius: 50%; display: grid; place-items: center;
  background: linear-gradient(180deg, #ffe08a, #f5b324); color: #5b3d00; box-shadow: 0 2px 0 #b07800;
}
.cfx-leave-active { transition: opacity .3s ease, transform .3s ease; }
.cfx-leave-to { opacity: 0; transform: translateY(-14px) scale(.9); }
@media (prefers-reduced-motion: reduce) { .cfx { animation: none; } .cfx-leave-active { transition: opacity .2s; } .cfx-leave-to { transform: none; } }
</style>
