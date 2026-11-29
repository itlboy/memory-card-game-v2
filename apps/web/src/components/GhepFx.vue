<script setup lang="ts">
import { onBeforeUnmount, ref, watch, nextTick } from 'vue';
/*
 * HIỆU ỨNG ĂN BÀI (29.11.2026, chủ dự án duyệt mockup https://claude.ai/artifact/8tVwbXBhgMWwNoqtSpUV8f — "B + sao của A").
 * Ghép đúng: hai lá bóp-nảy như thạch (keyframe `pop` ở CardTile), mỗi lá một sóng xanh + vòng sáng vàng + CHÙM SAO nổ ra;
 * điểm nằm trong VIÊN THẠCH VÀNG (đồng xu + số, KHÔNG chữ) nảy lò xo giữa hai lá rồi BAY VỀ ô điểm (`dich()`); không có ô
 * đích thì viên thạch nổi lên rồi tan. Chuỗi ≥ 2 cặp liền: thêm sao, sao bay xa hơn, nhãn lửa ×N gắn vào viên thạch.
 *
 * Vẽ bằng DOM tạm (tạo rồi gỡ) chứ không v-for: mỗi lần ghép chỉ ~15–30 phần tử sống < 1,4 s, không đụng tới reactivity của
 * bàn 88 thẻ. Chỉ transform/opacity (GPU). Máy bật giảm chuyển động: chỉ viên thạch hiện rồi tan, không sao, không bay.
 */
export interface GhepMoi { key: number; amount: number; index: number; index2?: number; chuoi?: number }
const props = defineProps<{ gain: GhepMoi | null; dich?: () => Element | null }>();
const emit = defineEmits<{ capBen: [] }>();
const lop = ref<HTMLElement | null>(null);
const hen: ReturnType<typeof setTimeout>[] = [];
const XU = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10.5" fill="#f6b91c" stroke="#8a5200" stroke-width="1.6"/><circle cx="12" cy="12" r="7" fill="#ffd84a" stroke="#c78400" stroke-width="1.2"/><path d="M12 7.6l1.3 2.7 3 .4-2.2 2.1.5 3-2.6-1.4-2.6 1.4.5-3-2.2-2.1 3-.4z" fill="#fff6c4"/></svg>';
const LUA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2c1 3.5 5 5.5 5 10.5A5 5 0 0 1 7 12.5c0-2 1-3.3 2-4.3.2 1.6 1 2.6 2 3C10.6 8 11 4.6 12 2z" fill="#fff"/></svg>';
const SAO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.5l3 6.6 7.2.8-5.4 4.9 1.5 7.1L12 17.3l-6.3 3.6 1.5-7.1L1.8 8.9 9 8.1z" fill="currentColor"/></svg>';
const MAU_SAO = ['#ffd24a', '#ffb02e', '#fff2a6', '#ff8fb6'];
const giamChuyenDong = (): boolean => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

function them(cls: string, x: number, y: number, html = '', st: Record<string, string> = {}, song = 1500): HTMLElement | null {
  const goc = lop.value;
  if (!goc) return null;
  const e = document.createElement('span');
  e.className = cls; e.style.left = `${x}px`; e.style.top = `${y}px`; e.innerHTML = html;
  for (const [k, v] of Object.entries(st)) e.style.setProperty(k, v);
  goc.appendChild(e);
  hen.push(setTimeout(() => e.remove(), song));
  return e;
}
/** Tâm lá thứ `i` (theo `data-index`) so với lớp hiệu ứng. */
function tamLa(i: number | undefined): { x: number; y: number; co: number } | null {
  const goc = lop.value;
  if (i === undefined || !goc) return null;
  const la = goc.parentElement?.querySelector(`.card[data-index="${i}"]`);
  if (!la) return null;
  const a = la.getBoundingClientRect(), b = goc.getBoundingClientRect();
  return { x: a.left - b.left + a.width / 2, y: a.top - b.top + a.height / 2, co: Math.min(a.width, a.height) };
}

watch(() => props.gain?.key, async () => {
  const g = props.gain;
  if (!g || !lop.value) return;
  await nextTick();
  const p1 = tamLa(g.index), p2 = tamLa(g.index2) ?? p1;
  if (!p1 || !p2) return;
  const giua = { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 };
  const chuoi = Math.max(1, g.chuoi ?? 1), them1 = Math.min(chuoi - 1, 3);
  const nhe = giamChuyenDong();
  if (!nhe) {
    // Bàn nhiều thẻ thì lá nhỏ: tầm bay của sao tính theo cỡ lá, không theo px cố định
    const tam = Math.max(26, Math.min(56, p1.co * .75));
    for (const p of [p1, p2]) {
      them('gf-song', p.x, p.y, '', { '--co': `${p.co * 1.1}px` });
      them('gf-vong', p.x, p.y, '', { '--co': `${p.co * .9}px` });
      const n = 6 + them1 * 3;
      for (let k = 0; k < n; k++) {
        const goc = (k / n) * Math.PI * 2 + Math.random() * .4, r = tam + Math.random() * tam * .6 + them1 * 8;
        const c = 9 + Math.random() * 7;
        them('gf-sao', p.x, p.y, SAO, {
          '--tx': `${Math.cos(goc) * r}px`, '--ty': `${Math.sin(goc) * r}px`, '--r': `${Math.random() * 300 - 150}deg`,
          color: MAU_SAO[k % MAU_SAO.length]!, width: `${c}px`, height: `${c}px`
        }, 900);
      }
    }
  }
  // Viên thạch: bay về ô điểm nếu có đích, không thì nổi lên rồi tan
  const vien = them('gf-vien', giua.x, giua.y, `${XU}<b>+${g.amount}</b>${chuoi > 1 ? `<i class="gf-x">${LUA}×${chuoi}</i>` : ''}`, {}, 1500);
  const dich = nhe ? null : props.dich?.();
  if (vien && dich && lop.value) {
    const d = dich.getBoundingClientRect(), b = lop.value.getBoundingClientRect();
    vien.style.setProperty('--dx', `${d.left - b.left + d.width / 2 - giua.x}px`);
    vien.style.setProperty('--dy', `${d.top - b.top + d.height / 2 - giua.y}px`);
    vien.classList.add('bay');
  } else vien?.classList.add('noi');
  hen.push(setTimeout(() => emit('capBen'), nhe ? 300 : 1150));   // đúng lúc viên thạch cập ô điểm
});
onBeforeUnmount(() => hen.forEach(clearTimeout));
</script>

<template>
  <div ref="lop" class="ghep-fx" aria-hidden="true" />
</template>

<style scoped>
.ghep-fx { position: absolute; inset: 0; pointer-events: none; overflow: visible; z-index: 6; }
.ghep-fx :deep(> span) { position: absolute; pointer-events: none; }
.ghep-fx :deep(.gf-song) {
  width: var(--co); height: var(--co); margin: calc(var(--co) / -2) 0 0 calc(var(--co) / -2); border-radius: 50%;
  background: radial-gradient(circle, transparent 48%, rgba(120, 255, 180, .55) 52%, rgba(120, 255, 180, 0) 70%);
  animation: gf-song .6s ease-out forwards;
}
@keyframes gf-song { from { transform: scale(.4); opacity: 1; } to { transform: scale(2.4); opacity: 0; } }
.ghep-fx :deep(.gf-vong) {
  width: var(--co); height: var(--co); margin: calc(var(--co) / -2) 0 0 calc(var(--co) / -2); border-radius: 50%;
  border: 3px solid #ffd24a; box-shadow: 0 0 14px #ffcf3a; animation: gf-vong .55s ease-out forwards;
}
@keyframes gf-vong { from { transform: scale(.3); opacity: 1; } to { transform: scale(2.2); opacity: 0; } }
.ghep-fx :deep(.gf-sao) { margin: -7px 0 0 -7px; animation: gf-sao .75s cubic-bezier(.2, .7, .3, 1) forwards; }
.ghep-fx :deep(.gf-sao svg) { width: 100%; height: 100%; display: block; }
@keyframes gf-sao {
  0% { transform: translate(0, 0) scale(.2) rotate(0); opacity: 1; }
  70% { opacity: 1; }
  100% { transform: translate(var(--tx), var(--ty)) scale(1) rotate(var(--r)); opacity: 0; }
}
/* VIÊN THẠCH VÀNG: đồng xu + số (font Kẹo), bóng khối như nút thạch, vệt sáng trên đỉnh */
.ghep-fx :deep(.gf-vien) {
  display: inline-flex; align-items: center; gap: 5px; white-space: nowrap; z-index: 2;
  padding: 6px 12px 6px 7px; border-radius: 999px; transform: translate(-50%, -50%);
  font: 900 clamp(17px, 4.6vw, 22px)/1 var(--font-display); color: #5a3300;
  background: linear-gradient(#ffe066, #f6b91c); border: 2.5px solid #fff3b0;
  box-shadow: 0 4px 0 #c78400, 0 8px 16px rgba(120, 70, 0, .35);
}
.ghep-fx :deep(.gf-vien)::before {
  content: ''; position: absolute; left: 14%; right: 14%; top: 3px; height: 30%; border-radius: 50%;
  background: linear-gradient(rgba(255, 255, 255, .7), rgba(255, 255, 255, 0));
}
.ghep-fx :deep(.gf-vien > svg) { width: 1.1em; height: 1.1em; flex: none; }
.ghep-fx :deep(.gf-x) {
  display: inline-flex; align-items: center; gap: 1px; font-style: normal; font-size: .68em; color: #fff;
  padding: 2px 6px 2px 4px; border-radius: 999px; background: linear-gradient(#ff9a3c, #ff4f2a); box-shadow: 0 2px 0 #b83514;
}
.ghep-fx :deep(.gf-x svg) { width: 1em; height: 1em; }
.ghep-fx :deep(.gf-vien.bay) { animation: gf-bay 1.3s cubic-bezier(.3, .1, .25, 1) forwards; }
.ghep-fx :deep(.gf-vien.noi) { animation: gf-noi 1.3s cubic-bezier(.3, .1, .25, 1) forwards; }
@keyframes gf-bay {
  0% { opacity: 0; transform: translate(-50%, -50%) scale(.2); }
  14% { opacity: 1; transform: translate(-50%, -70%) scale(1.25, .85); }
  24% { transform: translate(-50%, -62%) scale(.92, 1.1); }
  34% { transform: translate(-50%, -64%) scale(1); }
  58% { opacity: 1; transform: translate(-50%, -66%) scale(1); }
  100% { opacity: 0; transform: translate(calc(-50% + var(--dx)), calc(-50% + var(--dy))) scale(.35); }
}
@keyframes gf-noi {
  0% { opacity: 0; transform: translate(-50%, -50%) scale(.2); }
  14% { opacity: 1; transform: translate(-50%, -70%) scale(1.25, .85); }
  24% { transform: translate(-50%, -62%) scale(.92, 1.1); }
  34% { transform: translate(-50%, -64%) scale(1); }
  70% { opacity: 1; transform: translate(-50%, -80%) scale(1); }
  100% { opacity: 0; transform: translate(-50%, -150%) scale(.9); }
}
@media (prefers-reduced-motion: reduce) {
  .ghep-fx :deep(.gf-vien) { animation: gf-tan .9s linear forwards !important; }
  @keyframes gf-tan { 0%, 70% { opacity: 1; } 100% { opacity: 0; } }
}
</style>
