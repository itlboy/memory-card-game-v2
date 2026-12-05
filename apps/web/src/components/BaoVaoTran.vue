<script setup lang="ts">
/**
 * BÁO VÀO TRẬN KIỂU MỚI — RUY BĂNG VÀNG (05.12.2026, CHỈ DEBUG chờ duyệt). Chủ dự án: "làm lại giao diện thông báo lúc vào
 * trận… nút xanh hơi xấu"; bản vòng vàng + bảng kính (hướng A mockup HSQpyKJHgZ48PBzvZDxNri) bị yêu cầu làm lại → chọn
 * HƯỚNG C của mockup https://claude.ai/artifact/9pBiCuuLam8K6CgrpA9oF1: số đếm TO trắng ở trên, dưới là RUY BĂNG VÀNG có
 * hai đuôi gấp hai bên, trong có avatar ô vuông + (dòng nhỏ nâu) + tên/lời nhắn to nâu đậm.
 * Chỉ là NỘI DUNG — lớp phủ tối vẫn là khối cha (GameScreen `.countdown`, DemNguocPhu).
 */
defineProps<{ n: number; chu: string; nhan?: string }>();
</script>

<template>
  <div class="bvt">
    <span :key="n" class="so">{{ n }}</span>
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
.bvt { display: flex; flex-direction: column; align-items: center; gap: 10px; }
.so {
  font-family: var(--font-display); font-weight: 800; font-size: clamp(80px, 28vw, 120px); line-height: 1; color: #fff;
  text-shadow: 0 5px 0 #17193a, 0 10px 24px rgba(0, 0, 0, .45);
  animation: pop .9s cubic-bezier(.2, 1.4, .4, 1);
}
@keyframes pop { 0% { transform: scale(1.7); opacity: 0; } 30% { transform: scale(1); opacity: 1; } }
/* Ruy băng: thân vàng bo + hai đuôi gấp (giả bằng ::before/::after nằm SAU thân, lệch xuống 10px) */
.bang {
  position: relative; isolation: isolate; display: flex; align-items: center; gap: 10px;
  max-width: calc(100vw - 72px); padding: 10px 26px 10px 12px; border-radius: 16px;
  background: linear-gradient(#ffe27a, #f5b324);
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .45), 0 8px 20px rgba(0, 0, 0, .35);
  animation: vao .55s cubic-bezier(.2, 1.4, .4, 1) both;
}
.bang::before, .bang::after {
  content: ''; position: absolute; top: 10px; width: 22px; height: 100%; background: #c98a10; z-index: -1; border-radius: 4px;
}
.bang::before { inset-inline-start: -14px; clip-path: polygon(0 0, 100% 0, 100% 100%, 0 100%, 40% 50%); }
.bang::after { inset-inline-end: -14px; clip-path: polygon(0 0, 100% 0, 60% 50%, 100% 100%, 0 100%); }
@keyframes vao { from { transform: scale(.4) rotate(-6deg); opacity: 0; } }
.av {
  flex: none; width: 44px; height: 44px; border-radius: 13px; display: grid; place-items: center; font-size: 26px; line-height: 1;
  background: #7a4cd0; color: #fff; overflow: hidden; box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .4);
}
.chu { display: flex; flex-direction: column; min-width: 0; }
.nhan { font-size: 11px; font-weight: 800; letter-spacing: .06em; text-transform: uppercase; color: #8a5a00; line-height: 1.25; }
.ten {
  font-family: var(--font-display); font-weight: 800; font-size: clamp(17px, 5vw, 20px); line-height: 1.2; color: #5a3500;
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
@media (prefers-reduced-motion: reduce) { .so, .bang { animation: none; } }
</style>
