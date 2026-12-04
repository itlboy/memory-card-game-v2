<script setup lang="ts">
/*
 * MÂY TRÔI (03.12.2026, mockup duyệt https://claude.ai/artifact/RS2dqbF4wcSUNfLw7LVwjq). Mây tách khỏi hình nền thành lớp riêng:
 *  · 2–4 đám, mỗi đám một HẠT GIỐNG (lib/may-troi.ts ghép theo luật) → không bao giờ lặp dáng; mở app đã có 2–3 đám giữa trời;
 *  · trôi TRÁI → PHẢI; THỊ SAI rõ (04.12.2026): đám gần to ~35s qua màn, đám xa nhỏ ~150s, nhạt hơn (đục 65–95%, ngày và đêm như nhau);
 *  · độ cao ngẫu nhiên trong dải trời 8,5–19% (dưới thanh trên, không lấn xuống danh thắng); đám mới sau 8–25 giây;
 *  · TRONG VÁN (`dung`) mây đứng yên — không kéo mắt khỏi bàn; máy bật giảm chuyển động: đứng yên; tab ẩn: dừng;
 *  · chỉ chủ đề có trời: Mặc định + cảnh quốc gia (trừ Thổ Nhĩ Kỳ — khinh khí cầu); Thiên hà / Hoa anh đào không có mây.
 * NHẸ MÁY: mỗi đám là MỘT <img> SVG (blur tính một lần lúc tạo), trôi bằng Web Animations transform — không will-change.
 * Nằm trong #app (absolute, z 0) như IconBay, trước nó trong DOM → mây sau lá bài bay, sau mọi nội dung.
 */
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import { canh } from '@/lib/canh';
import { anhMay, svgMay } from '@/lib/may-troi';

const props = defineProps<{ dung: boolean }>();
const coMay = computed(() => canh.value === 'goc' || (canh.value.startsWith('qg-') && canh.value !== 'qg-tr'));

const lop = ref<HTMLElement | null>(null);
const dem = ref(false);
const NGAU = (a: number, b: number): number => a + Math.random() * (b - a);
let dsAnim: Animation[] = [];
let henSau: ReturnType<typeof setTimeout> | undefined;
let quan: MutationObserver | undefined;
const giamCD = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const dungHan = (): boolean => props.dung || giamCD || (typeof document !== 'undefined' && document.hidden);

function tha(tienDo: number): void {
  const el0 = lop.value;
  if (!el0 || typeof Element === 'undefined' || !('animate' in Element.prototype)) return;
  const W = el0.clientWidth, H = el0.clientHeight;
  if (!W || !H) return;
  const xa = Math.random();
  const rong = Math.min(W, 520) * (0.52 - xa * 0.3) * NGAU(0.85, 1.15);
  const y = H * NGAU(0.085, 0.19);
  // THỊ SAI (04.12.2026, chủ dự án: "tốc độ mây có vẻ bằng nhau"): đám gần to + nhanh (~35s qua màn), đám xa nhỏ + rất chậm
  // (~150s); khổ rộng thì quãng đường dài hơn nên giây tính theo bề ngang để tốc độ thấy được vẫn giữ tỉ lệ
  const giay = (32 + Math.pow(xa, 1.3) * 120) * NGAU(0.9, 1.12) * Math.max(1, W / 600) ** 0.5;
  const { svg } = svgMay(Math.floor(Math.random() * 1e9), dem.value);
  const img = document.createElement('img');
  img.src = anhMay(svg); img.alt = ''; img.draggable = false; img.className = 'mt';
  img.style.width = `${rong}px`;
  img.style.opacity = (0.95 - xa * 0.3).toFixed(2);
  el0.appendChild(img);
  const a = img.animate([{ transform: `translate(${-rong}px, ${y}px)` }, { transform: `translate(${W}px, ${y}px)` }], { duration: giay * 1000, easing: 'linear' });
  a.currentTime = tienDo * giay * 1000;
  if (dungHan()) a.pause();
  a.onfinish = () => { img.remove(); dsAnim = dsAnim.filter((x) => x !== a); };
  dsAnim.push(a);
}
function hen(): void {
  clearTimeout(henSau);
  henSau = setTimeout(() => { if (!dungHan() && dsAnim.length < 4) tha(0); hen(); }, NGAU(8000, 25000));
}
function batDau(): void {
  for (const a of dsAnim) a.cancel();
  dsAnim = [];
  if (lop.value) lop.value.textContent = '';
  if (!coMay.value) return;
  const n = Math.round(NGAU(2, 3.4));
  for (let i = 0; i < n; i++) tha(NGAU(0.15, 0.85));
  hen();
}
function capNhatChay(): void { for (const a of dsAnim) dungHan() ? a.pause() : a.play(); }
const docDem = (): boolean => document.documentElement.dataset.theme === 'dark';

onMounted(() => {
  dem.value = docDem();
  batDau();
  quan = new MutationObserver(() => { const d = docDem(); if (d !== dem.value) { dem.value = d; batDau(); } });
  quan.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  document.addEventListener('visibilitychange', capNhatChay);
});
onUnmounted(() => {
  clearTimeout(henSau); quan?.disconnect();
  document.removeEventListener('visibilitychange', capNhatChay);
  for (const a of dsAnim) a.cancel();
});
watch(coMay, batDau);
watch(() => props.dung, capNhatChay);
</script>

<template>
  <div ref="lop" class="may-troi" aria-hidden="true" />
</template>

<style scoped>
.may-troi { position: absolute; inset: 0; overflow: hidden; pointer-events: none; z-index: 0; }
.may-troi :deep(.mt) { position: absolute; left: 0; top: 0; height: auto; user-select: none; }
</style>
