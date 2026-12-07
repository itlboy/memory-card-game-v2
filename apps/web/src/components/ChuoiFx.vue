<script setup lang="ts">
/**
 * BÁO CHUỖI GHÉP LIỀN — MỘT chỗ duy nhất (04.12.2026, mockup duyệt https://claude.ai/artifact/AVoYX71SVQnntFXDMAxWDx bản 8).
 * HAI LÁ VÀNG XẾP QUẠT + SỐ chuỗi ở giữa, ngay bên dưới (chủ dự án: "chỉ cần hiện 2 lá bài thôi và có số bên dưới cho đơn
 * giản", "2 lá bài xếp quạt", "hiệu ứng đậm hơn"). Một màu cho mọi chuỗi — chỉ số đổi. KHÔNG lửa, KHÔNG ở HUD/viên điểm.
 * Mỗi lần ghép liền (chuỗi ≥ 2): cụm đập mạnh xuống đầu bàn · chớp trắng + vầng tia vàng xoay sau quạt · quạt bung (hai lá
 * chồng khít rồi xoè ±16°) · vệt sáng lướt qua lá · số đập vào có quầng · hai vòng sáng + chùm sao (chuỗi dài → nhiều sao,
 * bay xa) · bàn rung từ chuỗi 3. Tan sau ~1,6 s. Mọi người chơi; người có Premium thêm vương miện nhỏ.
 * Vẽ hạt bằng DOM tạm (như GhepFx) — không reactivity cho từng ngôi sao. Chỉ transform/opacity (+ một drop-shadow tĩnh).
 * Dùng ở GameScreen, OnlineGame, XemVanSolo (đặt trong khung bàn, cạnh GhepFx).
 */
import { onBeforeUnmount, ref, watch, nextTick } from 'vue';
import { Crown } from 'lucide-vue-next';
import { daMuaPremium } from '@/lib/premium';

const props = defineProps<{ gain: { key: number; chuoi?: number } | null }>();
const goc = ref<HTMLElement | null>(null);
const cum = ref<HTMLElement | null>(null);
const hien = ref<{ key: number; n: number } | null>(null);
const hen: ReturnType<typeof setTimeout>[] = [];
let henAn: ReturnType<typeof setTimeout> | undefined;
const giam = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const SAO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.5l3 6.6 7.2.8-5.4 4.9 1.5 7.1L12 17.3l-6.3 3.6 1.5-7.1L1.8 8.9 9 8.1z" fill="currentColor"/></svg>';
const MAU = ['#ffd84a', '#ffc21a', '#ffb02e', '#fff2a6'];

function them(cls: string, html = '', st = '', song = 1200): void {
  const c = cum.value;
  if (!c) return;
  const e = document.createElement('i');
  e.className = cls; e.innerHTML = html; if (st) e.style.cssText = st;
  c.appendChild(e);
  hen.push(setTimeout(() => e.remove(), song));
}

watch(() => props.gain?.key, async () => {
  const n = props.gain?.chuoi ?? 0;
  if (!props.gain || n < 2) return;
  hien.value = { key: props.gain.key, n };   // key đổi → Transition dựng lại khối → mọi keyframe chạy lại từ đầu
  clearTimeout(henAn); henAn = setTimeout(() => { hien.value = null; }, 1600);
  await nextTick();
  if (giam) return;
  for (const cls of ['cfx-vong', 'cfx-vong hai', 'cfx-chop', 'cfx-tia']) them(cls);
  const soSao = Math.min(22, 10 + n * 2);
  for (let k = 0; k < soSao; k++) {
    const g = (k / soSao) * Math.PI * 2 + Math.random() * 0.3, r = 48 + Math.random() * 26 + Math.min(n, 8) * 5;
    them('cfx-sao', SAO, `--tx:${(Math.cos(g) * r).toFixed(1)}px;--ty:${(Math.sin(g) * r).toFixed(1)}px;--r:${Math.round(Math.random() * 280 - 140)}deg;color:${MAU[k % MAU.length]}`, 800);
  }
  // bàn rung từ chuỗi 3 — lưới bàn là anh em trong cùng khung
  const ban = n >= 3 ? goc.value?.parentElement?.querySelector<HTMLElement>('[role="grid"]') : null;
  if (ban) { ban.classList.remove('cfx-rung'); void ban.offsetWidth; ban.classList.add('cfx-rung'); hen.push(setTimeout(() => ban.classList.remove('cfx-rung'), 350)); }
});
onBeforeUnmount(() => { hen.forEach(clearTimeout); clearTimeout(henAn); });
</script>

<template>
  <div ref="goc" class="chuoi-fx" aria-hidden="true">
    <Transition name="cfx">
      <div v-if="hien" :key="hien.key" ref="cum" class="cfx" :class="{ manh: hien.n >= 4 }">
        <span class="cfx-quat"><i class="cfx-la l1" /><i class="cfx-la l2"><b class="cfx-vet" /></i></span>
        <span class="cfx-so">{{ hien.n }}</span>
        <span v-if="daMuaPremium" class="cfx-pm"><Crown :size="11" :stroke-width="3" /></span>
      </div>
    </Transition>
  </div>
</template>

<style scoped>
.chuoi-fx { position: absolute; left: 0; right: 0; top: 0; height: 0; z-index: 9; pointer-events: none; display: grid; justify-content: center; }
/* MỌI cụm chung MỘT ô lưới (08.12.2026, lỗi "cuối ván huy hiệu lệch sang phải rồi mới về giữa"): ghép liền sát nhau thì cụm
   cũ còn đang tan (.cfx-leave-active) khi cụm mới vào — trước đây khung là flex hàng ngang nên hai cụm đứng CẠNH nhau, cụm
   mới bị đẩy sang phải tới lúc cụm cũ biến mất. Chồng cùng ô thì cụm mới luôn ở giữa, cụm cũ tan ngay sau nó. */
.cfx {
  grid-area: 1 / 1; position: relative; display: grid; justify-items: center; isolation: isolate;
  filter: drop-shadow(0 4px 6px rgba(20, 10, 50, .4)); animation: cfx-dap .55s cubic-bezier(.2, 1.4, .4, 1);
}
@keyframes cfx-dap {
  0% { transform: scale(2.8) rotate(-12deg); opacity: 0; }
  40% { transform: scale(.85) rotate(3deg); opacity: 1; }
  62% { transform: scale(1.1) rotate(-1deg); }
  82% { transform: scale(.97); }
  100% { transform: none; }
}
/* QUẠT: hai lá vàng chung một trục ở đáy, bung từ chồng khít ra ±16° */
.cfx-quat { position: relative; width: 86px; height: 66px; }
.cfx-la {
  position: absolute; bottom: 2px; left: 25px; width: 36px; height: 52px; border-radius: 6px;
  background: linear-gradient(#fff1a8, #ffc928); border: 2px solid #8a5200; box-shadow: 0 3px 0 #8a5200, 0 0 0 2px rgba(255, 255, 255, .5);
  transform-origin: 50% 115%;
}
.cfx-la::after { content: ''; position: absolute; inset: 3px; border-radius: 3px; border: 1.5px solid rgba(255, 255, 255, .65); }
.cfx-la.l1 { transform: rotate(-16deg); background: linear-gradient(#ffd24a, #e09a00); animation: cfx-xoe1 .55s cubic-bezier(.2, 1.6, .4, 1); }
.cfx-la.l2 { transform: rotate(16deg); overflow: hidden; animation: cfx-xoe2 .55s cubic-bezier(.2, 1.6, .4, 1); }
@keyframes cfx-xoe1 { 0%, 20% { transform: rotate(0); } 100% { transform: rotate(-16deg); } }
@keyframes cfx-xoe2 { 0%, 20% { transform: rotate(0); } 100% { transform: rotate(16deg); } }
.cfx-vet {
  position: absolute; top: -20%; left: -60%; width: 40%; height: 140%; opacity: 0;
  background: linear-gradient(90deg, transparent, rgba(255, 255, 255, .95), transparent); transform: rotate(20deg);
  animation: cfx-vet .5s .3s ease-out;
}
@keyframes cfx-vet { 0% { left: -60%; opacity: 1; } 100% { left: 130%; opacity: 1; } }
/* SỐ: giữa, ngay dưới quạt — đập vào sau quạt một nhịp, luôn có quầng vàng; chuỗi ≥ 4 quầng mạnh hơn */
.cfx-so {
  position: relative; z-index: 2; margin-top: 2px;
  font: 900 40px/1 var(--font-display); color: #fff; -webkit-text-stroke: 4px #6b3a00; paint-order: stroke fill;
  text-shadow: 0 3px 0 #6b3a00, 0 0 12px rgba(255, 200, 40, .8);
  animation: cfx-so .5s .12s cubic-bezier(.2, 1.6, .4, 1) both;
}
.cfx.manh .cfx-so { text-shadow: 0 3px 0 #6b3a00, 0 0 18px rgba(255, 190, 30, 1), 0 0 30px rgba(255, 170, 20, .7); }
@keyframes cfx-so { 0% { transform: scale(2.2) skewX(-12deg); opacity: 0; } 40% { transform: scale(.85) skewX(4deg); opacity: 1; } 70% { transform: scale(1.08); } 100% { transform: none; } }
.cfx-pm {
  position: absolute; right: 2px; top: 4px; width: 20px; height: 20px; border-radius: 50%; display: grid; place-items: center; z-index: 3;
  background: linear-gradient(180deg, #ffe08a, #f5b324); color: #5b3d00; box-shadow: 0 2px 0 #b07800;
}
/* Hạt (DOM tạm): vòng sáng ×2, chớp trắng, vầng tia vàng xoay, chùm sao — tất cả SAU quạt */
.cfx :deep(.cfx-vong) { position: absolute; left: 50%; top: 32px; width: 70px; height: 70px; margin: -35px; border-radius: 50%; border: 4px solid #ffcf2e; box-shadow: 0 0 12px rgba(255, 200, 40, .8); z-index: -1; animation: cfx-vong .55s ease-out forwards; }
.cfx :deep(.cfx-vong.hai) { border-width: 3px; animation-delay: .12s; animation-fill-mode: both; }
@keyframes cfx-vong { from { transform: scale(.3); opacity: 1; } to { transform: scale(2.6); opacity: 0; } }
.cfx :deep(.cfx-chop) { position: absolute; left: 50%; top: 32px; width: 120px; height: 120px; margin: -60px; border-radius: 50%; z-index: -1; background: radial-gradient(circle, #fff 0, rgba(255, 240, 160, .9) 25%, rgba(255, 210, 60, 0) 70%); animation: cfx-chop .4s ease-out forwards; }
@keyframes cfx-chop { from { transform: scale(.2); opacity: 1; } to { transform: scale(1.5); opacity: 0; } }
.cfx :deep(.cfx-tia) {
  position: absolute; left: 50%; top: 32px; width: 150px; height: 150px; margin: -75px; border-radius: 50%; z-index: -2;
  background: repeating-conic-gradient(rgba(255, 214, 74, .75) 0 10deg, rgba(255, 214, 74, 0) 10deg 30deg);
  -webkit-mask: radial-gradient(circle, #000 20%, transparent 68%); mask: radial-gradient(circle, #000 20%, transparent 68%);
  animation: cfx-tia 1.1s ease-out forwards;
}
@keyframes cfx-tia { 0% { transform: scale(.3) rotate(0); opacity: 0; } 25% { opacity: 1; } 100% { transform: scale(1.15) rotate(60deg); opacity: 0; } }
.cfx :deep(.cfx-sao) { position: absolute; left: 50%; top: 32px; width: 20px; height: 20px; margin: -10px; z-index: -1; filter: drop-shadow(0 0 1.5px #b06a00); animation: cfx-sao .75s cubic-bezier(.2, .7, .3, 1) forwards; }
.cfx :deep(.cfx-sao svg) { width: 100%; height: 100%; display: block; }
@keyframes cfx-sao { 0% { transform: translate(0, 0) scale(.3); opacity: 1; } 70% { opacity: 1; } 100% { transform: translate(var(--tx), var(--ty)) scale(1.1) rotate(var(--r)); opacity: 0; } }
.cfx-leave-active { transition: opacity .35s ease, transform .35s ease; }
.cfx-leave-to { opacity: 0; transform: translateY(-12px) scale(.92); }
@media (prefers-reduced-motion: reduce) {
  .cfx, .cfx-la.l1, .cfx-la.l2, .cfx-so, .cfx-vet { animation: none; }
  .cfx-leave-active { transition: opacity .2s; } .cfx-leave-to { transform: none; }
}
</style>

<style>
/* Bàn rung một nhịp khi chuỗi ≥ 3 (gắn lên lưới bàn — toàn cục) */
.cfx-rung { animation: cfx-rung .3s; }
@keyframes cfx-rung { 20% { translate: -4px 2px; } 40% { translate: 4px -2px; } 60% { translate: -3px 1px; } 80% { translate: 2px 0; } }
@media (prefers-reduced-motion: reduce) { .cfx-rung { animation: none; } }
</style>
