<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { anhEmoji } from '@/lib/emoji';
import { HINH_TRANG_CHU } from '@/lib/hinh-trang-chu';
import { LUNG } from '@/lib/lung-la';
/*
 * LÁ BÀI RƠI — riêng hình nền Hoa anh đào (26.11.2026, chủ dự án: "hoa anh đào có hiệu ứng lá bài khác… làm các lá
 * bài rơi"; cảnh này KHÔNG còn ba lá to). Lá rơi chậm từ trên xuống như cánh hoa: vừa rơi vừa đưa ngang và LẬT.
 * LÁ BÀI THẬT HAI MẶT (chủ dự án: "các lá rơi xuống có nội dung thật"): mặt ngửa là hình bốc từ bộ tuyển chọn của
 * trang chủ (`HINH_TRANG_CHU`, cùng ảnh với lá trong ván), mặt lưng hồng in bông hoa; lá xoay quanh trục dọc nên lúc
 * thấy hình, lúc thấy lưng. Hình bốc MỘT LẦN lúc mở màn (không đổi giữa chừng — đổi là phải tải + giải mã ảnh trong lúc
 * đang chạy animation, đúng thứ làm iOS khựng).
 * Luật giống IconBay: chỉ ở màn menu (App không mount lúc đang chơi), chỉ `transform` thuần, HAI LỚP mỗi lớp một
 * chuyển động (lớp ngoài RƠI, lớp trong ĐƯA + LẬT) để WebKit chạy trọn trên GPU, không `will-change`.
 * Máy bật giảm chuyển động thì không hiện (lá đứng im giữa trời trông như lỗi).
 */
const tron = <T,>(a: readonly T[]): T[] => a.map((v) => [Math.random(), v] as const).sort((p, q) => p[0] - q[0]).map(([, v]) => v);
const HINH = tron(HINH_TRANG_CHU);
/** Mặt lưng của từng lá rơi: xáo bộ Hoa anh đào rồi chia vòng — đủ cả năm hình, không lá kề nào trùng nhau liên tục. */
const LUNG_LA = tron(LUNG['anh-dao']);
/*
 * 26.11.2026, chủ dự án: "tại sao lá bài rơi có độ trong suốt, cho tốc độ rơi nhẹ hơn". Bỏ hẳn độ mờ theo lớp xa/gần
 * (`mo` cũ .7/.9 — nhìn xuyên qua lá thấy núi, trông như lỗi); xa gần giờ chỉ còn thể hiện bằng CỠ lá. Rơi chậm lại
 * `CHAM` lần: nhân vào thời gian rơi `rs` (và độ trễ, để các lá vẫn rải đều chứ không dồn một đợt lúc mở màn).
 */
const CHAM = 1.6;
/** Cỡ lá nhân hệ số này (27.11.2026, chủ dự án: "thẻ rơi ở theme hoa anh đào hãy bé hơn 30%"). */
const CO = 0.7;
const LA = [
  // xa
  { x: 5, co: 22, rs: 21, ds: 5.2, tre: -3, mat: false }, { x: 31, co: 20, rs: 24, ds: 5.8, tre: -15, mat: true },
  { x: 58, co: 24, rs: 22, ds: 5.4, tre: -9, mat: false }, { x: 86, co: 20, rs: 25, ds: 6, tre: -19, mat: false },
  // giữa
  { x: 14, co: 40, rs: 16, ds: 4.6, tre: -6, mat: true }, { x: 44, co: 36, rs: 18, ds: 4.9, tre: -13, mat: false },
  { x: 70, co: 42, rs: 15, ds: 4.4, tre: -2, mat: false }, { x: 92, co: 34, rs: 17, ds: 4.7, tre: -10, mat: true },
  // gần
  { x: 22, co: 78, rs: 12, ds: 3.9, tre: -1.5, mat: false }, { x: 52, co: 92, rs: 11, ds: 3.6, tre: -6.5, mat: true },
  { x: 76, co: 70, rs: 13, ds: 4.1, tre: -10, mat: false }, { x: 2, co: 64, rs: 12.5, ds: 4, tre: -8, mat: true }
];

/*
 * DỪNG ÊM (29.11.2026, chủ dự án: "lá ngừng rơi thì cho nó rơi hết rồi tạm dừng chứ đừng dừng đột ngột"). Trước đây App
 * gỡ hẳn component khi vào ván → lá biến mất giữa trời. Nay App giữ component, chỉ bật `dung` (vào ván, Mưa/Tìm Thẻ, bàn
 * online): KHÔNG thả lá mới, lá đang rơi RƠI NHANH DẦN (`playbackRate`, không nhảy vị trí) tới hết màn rồi NGHỈ ở mép trên
 * (đầu vòng lặp, khuất màn) — tạm dừng animation, không tốn gì. Thôi `dung` → các lá đi tiếp từ mép trên, so le nhau.
 * Lúc mở mà đã `dung` (vd mở app thẳng vào ván) → nghỉ luôn, không rơi đợt nào.
 */
const props = defineProps<{ dung?: boolean }>();
const goc = ref<HTMLElement | null>(null);
const nghi = ref<boolean[]>(LA.map(() => !!props.dung));
const TANG_TOC = 3;
let henDi: ReturnType<typeof setTimeout>[] = [];
const hoatHoa = (i: number): Animation[] => {
  const el = goc.value?.children[i] as HTMLElement | undefined;
  return el && typeof el.getAnimations === 'function' ? el.getAnimations({ subtree: true }) : [];
};
function khiHetVong(i: number, e: AnimationEvent): void {
  // Chỉ vòng RƠI của chính lá (lớp ngoài); vòng đưa/lật của lớp trong cũng nổi bọt lên đây (tên keyframe bị scoped đổi)
  if (!props.dung || (e.target as HTMLElement) !== goc.value?.children[i]) return;
  for (const a of hoatHoa(i)) { a.pause(); a.updatePlaybackRate?.(1); }
  nghi.value[i] = true;
}
function dungLai(): void {
  henDi.forEach(clearTimeout); henDi = [];
  LA.forEach((_, i) => { if (!nghi.value[i]) for (const a of hoatHoa(i)) a.updatePlaybackRate ? a.updatePlaybackRate(TANG_TOC) : (a.playbackRate = TANG_TOC); });
}
function diTiep(): void {
  henDi.forEach(clearTimeout); henDi = [];
  LA.forEach((l, i) => {
    for (const a of hoatHoa(i)) a.updatePlaybackRate ? a.updatePlaybackRate(1) : (a.playbackRate = 1);
    if (!nghi.value[i]) return;
    // So le: mỗi lá chờ một quãng ngẫu nhiên (≤ nửa vòng rơi của nó) rồi mới rơi, không ào xuống cùng lúc
    henDi.push(setTimeout(() => { nghi.value[i] = false; for (const a of hoatHoa(i)) a.play(); }, Math.random() * l.rs * CHAM * 500));
  });
}
watch(() => props.dung, (d) => { if (d) dungLai(); else diTiep(); });
onMounted(() => {
  if (!props.dung) return;
  // Mở lúc đang dừng: đưa vòng RƠI về đầu (mép trên) rồi nghỉ — đi tiếp sau này lá vào từ trên, không hiện giữa trời
  LA.forEach((_, i) => {
    const el = goc.value?.children[i] as HTMLElement | undefined;
    for (const a of hoatHoa(i)) {
      if ((a as CSSAnimation & { effect: KeyframeEffect | null }).effect?.target === el) {
        const tg = a.effect!.getTiming();
        a.currentTime = Number(tg.delay ?? 0) + Number(tg.duration ?? 0);
      }
      a.pause();
    }
  });
});
onBeforeUnmount(() => henDi.forEach(clearTimeout));
</script>

<template>
  <div ref="goc" class="la-roi" aria-hidden="true">
    <span v-for="(l, i) in LA" :key="i" class="lr" :class="{ nghi: nghi[i] }" :data-lung="LUNG_LA[i % LUNG_LA.length]" :style="{ left: `${l.x}%`, width: `${l.co * CO}px`, marginLeft: `${(-l.co * CO) / 2}px`, animationDuration: `${l.rs * CHAM}s`, animationDelay: `${l.tre * CHAM}s` }" @animationiteration="khiHetVong(i, $event)">
      <span class="lat" :class="{ nguoc: l.mat }" :style="{ animationDuration: `${l.ds * 2}s`, animationDelay: `${l.tre}s` }">
        <i class="mat"><img v-if="anhEmoji(HINH[i % HINH.length]!)" :src="anhEmoji(HINH[i % HINH.length]!)!" alt="" draggable="false"><template v-else>{{ HINH[i % HINH.length] }}</template></i>
        <i class="lung" />
        <i class="canh-la lr-canh c1" aria-hidden="true" /><i class="canh-la lr-canh c2" aria-hidden="true" /><i class="canh-la lr-canh c3" aria-hidden="true" /><i class="canh-la lr-canh c4" aria-hidden="true" />
      </span>
    </span>
  </div>
</template>

<style scoped>
.la-roi { position: absolute; inset: 0; overflow: hidden; pointer-events: none; z-index: 0; }
.lr { container-type: inline-size; position: absolute; top: -130px; aspect-ratio: 3 / 4; animation: lr-roi linear infinite; }
.lat { position: absolute; inset: 0; transform-style: preserve-3d; animation: lr-dua ease-in-out infinite alternate; }
.lat i:not(.canh-la) {
  position: absolute; inset: 0; display: grid; place-items: center; border-radius: 16%; box-shadow: 0 3px 8px rgba(110, 10, 50, .4);
  backface-visibility: hidden; -webkit-backface-visibility: hidden; font-style: normal; font-size: 55cqw; line-height: 1;
}
/* Mặt NGỬA: nền kem + viền như lá ngửa trong ván, hình chiếm ~60% bề ngang */
.lat .mat { transform: translateZ(var(--day-la)); border: max(2px, 5cqw) solid #d93f7c; background: radial-gradient(110% 80% at 50% 35%, #fffdf2, #fff1c9 90%); }
.lat .mat img { width: 62cqw; height: 62cqw; }
/* Mặt LƯNG: hồng trơn + một hình nhỏ của bộ Hoa anh đào, mỗi lá một hình (`data-lung`, hình ở keo-lung.css) */
.lat .lung {
  border: max(2px, 5cqw) solid #fff; transform: rotateY(180deg) translateZ(var(--day-la));
  /* Bản sáng ĐẬM hơn (29.11.2026, chủ dự án: "lá bài ở hoa anh đào màn sáng cũng đậm hơn chút, giờ khá trùng màu nền") */
  background: var(--lung-hinh, none) center / var(--lung-co, 39.5%) auto no-repeat, linear-gradient(155deg, #ec5f97, #b81f66);
}
/* Lá đang nghỉ (đứng ở mép trên, khuất màn): ẩn hẳn cho chắc — lúc mở app đã `dung` lá đứng giữa trời */
.lr.nghi { visibility: hidden; }
/* Mép lá rơi: bo theo góc lá (16%), màu mép giấy hồng nhạt hợp nền Hoa anh đào */
.lat .lr-canh { border-radius: 16%; --canh-la: #f6dbe6; }
:root[data-theme='dark'] .lat .lr-canh { --canh-la: #c9a3b6; }
/* BẢN TỐI dịu hơn (29.11.2026, chủ dự án: "chọn tối hơi chói mắt"): mặt ngửa kem tối, lưng mận — không dùng filter
   (làm tối cả hình, vệt trên iOS) */
:root[data-theme='dark'] .lat .mat { border-color: #b4507f; background: radial-gradient(110% 80% at 50% 35%, #e6d9c4, #c9b28f 90%); }
:root[data-theme='dark'] .lat .lung { border-color: #d9a0ba; background: var(--lung-hinh, none) center / var(--lung-co, 39.5%) auto no-repeat, linear-gradient(155deg, #b8487c, #6a1d4c); }
:root[data-theme='dark'] .lat i { box-shadow: 0 3px 6px rgba(0, 0, 0, .35); }
@keyframes lr-roi { from { transform: translateY(0); } to { transform: translateY(calc(100vh + 260px)); } }
/* Đưa ngang + nghiêng + LẬT quanh trục dọc: đi từ gần ngửa hẳn tới gần úp hẳn rồi quay lại (alternate) */
@keyframes lr-dua {
  from { transform: translateX(-16px) rotate(-22deg) rotateY(-35deg); }
  to   { transform: translateX(16px) rotate(20deg) rotateY(215deg); }
}
/* Nửa số lá bắt đầu từ mặt lưng cho đỡ đều */
.lat.nguoc { animation-direction: alternate-reverse; }
@media (prefers-reduced-motion: reduce) { .la-roi { display: none; } }
</style>
