<script setup lang="ts">
/**
 * THANH ĐIỀU HƯỚNG TRÁI — chỉ có ở GIAO DIỆN MÁY TÍNH (lib/giao-dien-may.ts; mockup duyệt 03.12.2026
 * https://claude.ai/artifact/FdJnCjf5nyntasvApHJjdE). Thay cho việc phải về trang chủ rồi bấm ô: các kiểu chơi, Thử thách,
 * Danh hiệu ở trên; Cài đặt, Luật chơi, Báo lỗi dồn xuống đáy. Cửa sổ hẹp (`data-may-gon`) chỉ còn icon, tên ở `title`.
 * Mỗi mục là thạch trắng, mục đang mở là thạch vàng (ngôn ngữ nổi khối). Không có trong lúc chơi (App.vue chỉ dựng ở trang chủ).
 */
import { ChartColumn, CircleHelp, House, MessageSquareWarning, Settings2, Trophy } from 'lucide-vue-next';
import { t } from '@/lib/i18n';
import { anhEmoji } from '@/lib/emoji';

/** (03.12.2026, góp ý độc lập: thanh trái từng lặp 5/7 nút giữa) — nay chỉ giữ ĐÍCH ĐẾN; kiểu chơi chỉ ở cột giữa như điện thoại. */
export type MucTrai = 'nha' | 'danhHieu' | 'xepHang' | 'triNho' | 'caiDat' | 'luat' | 'baoLoi';

const props = defineProps<{ muc: MucTrai | null; daCo?: ReadonlySet<string>; tk?: ThongKe }>();
const emit = defineEmits<{ di: [MucTrai] }>();
const ANH_DH = anhEmoji('🏆', true, 128) ?? '';
import TriNhoMini from './TriNhoMini.vue';
import DanhHieuMini from './DanhHieuMini.vue';
import type { ThongKe } from '@/lib/achievements';
</script>

<template>
  <nav class="thanh-trai" :aria-label="t('tb.menu')">
    <button class="tt-muc thach" :class="{ 'th-vang': props.muc === 'nha' }" type="button" :title="t('tb.trangChu')" :aria-current="props.muc === 'nha' ? 'page' : undefined" @click="emit('di', 'nha')">
      <span class="tt-vong v-troi" aria-hidden="true"><House :size="18" :stroke-width="2.6" /></span><span class="tt-ten">{{ t('tb.trangChu') }}</span>
    </button>
    <!-- Danh hiệu: cửa sổ rộng là KHAY (số đạt + 3 sắp đạt — 04.12.2026 lấp chỗ trống), thanh gọn vẫn là nút icon -->
    <DanhHieuMini v-if="props.daCo && props.tk" class="tt-dh" :da-co="props.daCo" :tk="props.tk" :chon="props.muc === 'danhHieu'" @mo="emit('di', 'danhHieu')" />
    <button class="tt-muc tt-chi-gon thach" :class="{ 'th-vang': props.muc === 'danhHieu' }" type="button" :title="t('dhd.danhHieu')" @click="emit('di', 'danhHieu')">
      <img class="tt-anh" :src="ANH_DH" alt="" aria-hidden="true"><span class="tt-ten">{{ t('dhd.danhHieu') }}</span>
    </button>
    <!-- Xếp hạng + Chỉ số: CHỈ ở thanh gọn (04.12.2026 bỏ trùng — cửa sổ rộng đã có bảng xếp hạng ở sidebar phải và khay Chỉ
         số giữa thanh; cửa sổ hẹp ẩn cả hai thứ đó nên nút phải còn) — styles/may-tinh.css `.tt-chi-gon` -->
    <button class="tt-muc tt-chi-gon thach" :class="{ 'th-vang': props.muc === 'xepHang' }" type="button" :title="t('tk.xepHang')" @click="emit('di', 'xepHang')">
      <span class="tt-vong v-vang" aria-hidden="true"><Trophy :size="17" :stroke-width="2.6" /></span><span class="tt-ten">{{ t('tk.xepHang') }}</span>
    </button>
    <button class="tt-muc tt-chi-gon thach" :class="{ 'th-vang': props.muc === 'triNho' }" type="button" :title="t('tn.ten')" @click="emit('di', 'triNho')">
      <span class="tt-vong v-ngoc" aria-hidden="true"><ChartColumn :size="17" :stroke-width="2.6" /></span><span class="tt-ten">{{ t('tn.ten') }}</span>
    </button>

    <!-- Khoảng trống giữa: Chỉ số trí nhớ của chính người chơi (chủ dự án 04.12.2026) — ẩn ở thanh gọn (chỉ icon) -->
    <TriNhoMini class="tt-tn" @mo="emit('di', 'triNho')" />
    <span class="tt-gian" aria-hidden="true" />

    <button class="tt-muc thach" type="button" :title="t('tb.caiDat')" @click="emit('di', 'caiDat')">
      <span class="tt-vong v-xam" aria-hidden="true"><Settings2 :size="18" :stroke-width="2.6" /></span><span class="tt-ten">{{ t('tb.caiDat') }}</span>
    </button>
    <button class="tt-muc tt-phu thach th-nho" type="button" :title="t('tb.luatChoi')" @click="emit('di', 'luat')">
      <CircleHelp :size="18" :stroke-width="2.4" aria-hidden="true" /><span class="tt-ten">{{ t('tb.luatChoi') }}</span>
    </button>
    <button class="tt-muc tt-phu thach th-nho" type="button" :title="t('tb.baoLoi')" @click="emit('di', 'baoLoi')">
      <MessageSquareWarning :size="18" :stroke-width="2.4" aria-hidden="true" /><span class="tt-ten">{{ t('tb.baoLoi') }}</span>
    </button>
  </nav>
</template>

<style scoped>
.thanh-trai {
  position: absolute; z-index: 5; inset-inline-start: 20px; top: 84px; bottom: 22px; width: 216px;
  display: flex; flex-direction: column; gap: 10px;
}
.tt-muc {
  position: relative; flex: none; height: 52px; display: flex; align-items: center; gap: 10px;
  padding: 0 12px; border-radius: 16px; font-family: var(--font-display); font-weight: 800; font-size: 16px;
  text-align: start; cursor: pointer;
}
.tt-phu { height: 42px; font-size: 14px; }
.tt-ten { flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.tt-anh { width: 30px; height: 30px; flex: none; object-fit: contain; }
.tt-vong {
  flex: none; width: 30px; height: 30px; border-radius: 50%; display: grid; place-items: center; color: #fff;
}
.v-troi { background: linear-gradient(#5fbfff, #2a8ee0); box-shadow: 0 2px 0 #1f6fb3; }
.v-hong { background: linear-gradient(#ff8fb4, #e8457c); box-shadow: 0 2px 0 #b52f5f; }
.v-vang { background: linear-gradient(#ffd35a, #f0a816); box-shadow: 0 2px 0 #c0820b; color: #5a3d00; }
.v-ngoc { background: linear-gradient(#4fd1c5, #1fa59a); box-shadow: 0 2px 0 #157a72; }
.v-xam { background: linear-gradient(#aab3cc, #7d88a8); box-shadow: 0 2px 0 #646f8f; }
.tt-cham { position: absolute; right: -3px; top: -3px; width: 12px; height: 12px; border-radius: 50%; background: #ee3a5e; border: 2px solid #fff; }
.tt-gian { flex: 1 1 0; }
/* Khay Danh hiệu: danh sách Sắp đạt tối đa 6 dòng, màn thấp thì co lại (10.12.2026) */
.tt-dh { flex: 0 1 auto; min-height: 0; overflow: hidden; }
/* Cửa sổ hẹp (chỉ còn icon): styles/may-tinh.css */
</style>
