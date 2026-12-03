<script setup lang="ts">
import { laMay } from '@/lib/giao-dien-may';
import { onMounted, onUnmounted, ref, watch } from 'vue';
import { ICON_CANH, canh } from '@/lib/canh';
import { LUNG } from '@/lib/lung-la';

/*
 * LÁ BÀI BAY sau các màn menu (03.12.2026, mockup duyệt https://claude.ai/artifact/RS2dqbF4wcSUNfLw7LVwjq — thay 9 icon emoji bay
 * cũ của 13.10.2026; chủ dự án: "thay bằng các lá bài, lá bài nhỏ… úp rồi mở ra"). Vòng đời MỘT lá:
 *  hiện ra TỪ TỪ (mờ dần + nở từ 60% + nổi lên, 1,4 giây) ở trạng thái ÚP — mặt lưng của chủ đề đang dùng → hiện hẳn rồi mới LẬT
 *  MỞ (2–4 giây sau, xoay như lá trên bàn) thấy hình của bộ icon chủ đề → lơ lửng 8–16 giây → 1/4 số lá ÚP LẠI ("quên mất") →
 *  tan từ từ → lá mới hiện ở chỗ khác. Mở app: các lá có sẵn đã ngửa (màn đầu không đầy mặt lưng tối).
 * 5 lá, 24–32 px, ĐỤC HẲN (chủ dự án: bỏ trong suốt); ở dải trời + hai bên quạt ba lá, không chồng nhau.
 * Giữ luật cũ: CHỈ ở màn menu/online (App không mount trong lúc chơi), không bấm được, không will-change; giảm chuyển động → đứng
 * yên, không lật, không đổi. Tab ẩn → không sinh lá mới.
 */
const KHO_GOC = ['🐼', '🦊', '🐸', '🍓', '🍩', '🌈', '⭐', '🎈', '🐙', '🦄', '🍉', '🐣', '🍭', '🐳', '🌸', '🎲', '🍀', '🐝'];
const kho = (): string[] => [...new Set(ICON_CANH[canh.value] ?? KHO_GOC)];
const SO_LA = 5;

interface La { id: number; x: number; y: number; w: number; e: string; lung: string | null; ngua: boolean; an: boolean; nhip: number }
const ds = ref<La[]>([]);
const lop = ref<HTMLElement | null>(null);
let idLa = 0;
const henS = new Set<ReturnType<typeof setTimeout>>();
function hen(f: () => void, ms: number): void { const h = setTimeout(() => { henS.delete(h); f(); }, ms); henS.add(h); }
const NGAU = (a: number, b: number): number => a + Math.random() * (b - a);
const giamCD = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const bocLung = (): string | null => { const b = canh.value === 'goc' ? null : LUNG[canh.value]; return b?.length ? b[Math.floor(Math.random() * b.length)]! : null; };
/** Hình chưa có trên lá nào đang hiện — không để hai lá trùng hình cùng lúc. */
const bocHinh = (): string => { const dang = new Set(ds.value.map((l) => l.e)); const k = kho().filter((e) => !dang.has(e)); const tu = k.length ? k : kho(); return tu[Math.floor(Math.random() * tu.length)]!; };

function tha(dauTien: boolean, i = 0): void {
  const W = lop.value?.clientWidth || 390, H = lop.value?.clientHeight || 844;
  // Máy tính (03.12.2026, chủ dự án: "thẻ xuất hiện ngẫu nhiên bị mất giữa… sidebar trái và content", "nên to hơn"): lá to hơn
  // và CHỈ hiện trong vùng giữa hai sidebar — trước đây 3% bề ngang khung là nằm dưới thanh trái, bị cắt mất.
  const w = laMay.value ? NGAU(40, 52) : (24 + Math.random() * 8) * Math.min(1.2, W / 390);
  // NÉ QUẠT BA LÁ ở trang chủ (ảnh soát 03.12.2026: lá nhỏ lú ra sau quạt trông rối) — đo khung thật của từng lá quạt
  const goc = lop.value?.getBoundingClientRect();
  const ne = goc ? [...document.querySelectorAll('.quat .la-quat, .quat > *')].filter((e) => e.getBoundingClientRect().width > 0).map((e) => {
    const r = e.getBoundingClientRect();
    return { x0: r.left - goc.left - 10, y0: r.top - goc.top - 10, x1: r.right - goc.left + 10, y1: r.bottom - goc.top + 10 };
  }) : [];
  const dung = (x: number, y: number): boolean => !ne.some((n) => x + w > n.x0 && x < n.x1 && y + w * 1.3 > n.y0 && y < n.y1);
  let x = 0, y = 0;
  let L = 0, R = W;
  if (laMay.value && goc) {
    const tr = document.querySelector('.thanh-trai')?.getBoundingClientRect();
    const ph = document.querySelector('.sidebar-phai')?.getBoundingClientRect();
    if (tr?.width) L = tr.right - goc.left + 16;
    R = (ph?.width ? ph.left - goc.left : W) - 16;
  }
  for (let thu = 0; thu < 16; thu++) {
    // dải trời + hai bên (giữa màn là quạt bài lớn); cách lá khác ≥ 2,2 lần bề ngang; không đè quạt
    x = laMay.value ? L + (Math.random() < 0.5 ? NGAU(0, 0.26) : NGAU(0.66, 0.92)) * (R - L - w) / 0.92
      : (Math.random() < 0.5 ? NGAU(0.03, 0.3) : NGAU(0.62, 0.9)) * W;
    y = NGAU(0.09, 0.44) * H;
    if (dung(x, y) && ds.value.every((l) => Math.hypot(l.x - x, l.y - y) > w * 2.2)) break;
  }
  const la: La = { id: ++idLa, x, y, w, e: bocHinh(), lung: bocLung(), ngua: dauTien || giamCD, an: !giamCD, nhip: Math.random() * 4 };
  ds.value = [...ds.value, la];
  if (giamCD) return;   // giảm chuyển động: đứng yên, không lật, không đổi
  requestAnimationFrame(() => requestAnimationFrame(() => sua(la.id, { an: false })));   // 2 khung: chắc chắn chuyển cảnh chạy
  if (!dauTien) hen(() => sua(la.id, { ngua: true }), NGAU(2200, 3800));
  hen(() => {
    const quen = Math.random() < 0.25;
    if (quen) sua(la.id, { ngua: false });
    hen(() => {
      sua(la.id, { an: true });
      hen(() => {
        ds.value = ds.value.filter((l) => l.id !== la.id);
        hen(function lai() { if (document.hidden) hen(lai, 3000); else tha(false); }, NGAU(1000, 4000));
      }, 1500);
    }, quen ? 1200 : 0);
  }, NGAU(8000, 16000) + (dauTien ? i * 1500 : 0));
}
function sua(id: number, doi: Partial<La>): void { ds.value = ds.value.map((l) => (l.id === id ? { ...l, ...doi } : l)); }
function batDau(): void {
  for (const h of henS) clearTimeout(h);
  henS.clear();
  ds.value = [];
  for (let i = 0; i < SO_LA; i++) tha(true, i);
}
onMounted(batDau);
onUnmounted(() => { for (const h of henS) clearTimeout(h); henS.clear(); });
// Đổi chủ đề: lá mới theo mặt lưng + bộ hình mới
watch(canh, batDau);
</script>

<template>
  <div ref="lop" class="icon-bay" aria-hidden="true">
    <div
      v-for="l in ds" :key="l.id" class="lb" :class="{ ngua: l.ngua, an: l.an }"
      :style="{ width: `${l.w}px`, height: `${l.w * 1.3}px`, transform: `translate(${l.x}px, ${l.y}px)` }"
    >
      <div class="vao">
        <div class="noi" :style="{ animationDelay: `-${l.nhip.toFixed(1)}s` }">
          <div class="xoay">
            <div class="lung la-nho-lung" :data-lung="l.lung ?? undefined" />
            <div class="mat" :style="{ fontSize: `${l.w * 0.62}px` }">{{ l.e }}</div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* Nằm trong #app (absolute), dưới mọi nội dung: <main>/thanh trên đứng sau trong DOM */
.icon-bay { position: absolute; inset: 0; overflow: hidden; pointer-events: none; z-index: 0; }
.lb { position: absolute; left: 0; top: 0; perspective: 300px; transition: opacity 1.4s ease; }
.lb.an { opacity: 0; }
/* HIỆN / TAN nhẹ nhàng: lớp riêng lo nở + nổi (đừng gộp vào lớp đang chạy nhấp nhô — WebKit đồng bộ lại cả chuyển động, 16.10.2026) */
.vao { position: absolute; inset: 0; transition: transform 1.4s cubic-bezier(.25, .8, .35, 1); }
.lb.an .vao { transform: translateY(8px) scale(.6); }
.noi { position: absolute; inset: 0; animation: nhap 4s ease-in-out infinite alternate; }
@keyframes nhap { from { transform: translateY(-3px) rotate(-6deg); } to { transform: translateY(3px) rotate(6deg); } }
.xoay { position: relative; width: 100%; height: 100%; transform-style: preserve-3d; transition: transform .55s cubic-bezier(.3, 1.3, .5, 1); }
.lb.ngua .xoay { transform: rotateY(180deg); }
.lung, .mat { position: absolute; inset: 0; border-radius: 22%; backface-visibility: hidden; -webkit-backface-visibility: hidden; box-shadow: 0 2px 4px rgba(10, 20, 60, .25); }
/* Mặt lưng: lớp chung .la-nho-lung (global.css) — màu lưng chủ đề + ngôi sao / hình mặt lưng của chủ đề */
.lung { border: 1.5px solid #fff; }
.mat { transform: rotateY(180deg); display: grid; place-items: center; line-height: 1; background: linear-gradient(#fffdf2, #fff1c9); border: 1.5px solid #6d8fdc; }
@media (prefers-reduced-motion: reduce) { .noi { animation: none; } .xoay, .lb, .vao { transition: none; } }
</style>
