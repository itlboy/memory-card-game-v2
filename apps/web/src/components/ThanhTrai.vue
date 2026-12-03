<script setup lang="ts">
/**
 * THANH ĐIỀU HƯỚNG TRÁI — chỉ có ở GIAO DIỆN MÁY TÍNH (lib/giao-dien-may.ts; mockup duyệt 03.12.2026
 * https://claude.ai/artifact/FdJnCjf5nyntasvApHJjdE). Thay cho việc phải về trang chủ rồi bấm ô: các kiểu chơi, Thử thách,
 * Danh hiệu ở trên; Cài đặt, Luật chơi, Báo lỗi dồn xuống đáy. Cửa sổ hẹp (`data-may-gon`) chỉ còn icon, tên ở `title`.
 * Mỗi mục là thạch trắng, mục đang mở là thạch vàng (ngôn ngữ nổi khối). Không có trong lúc chơi (App.vue chỉ dựng ở trang chủ).
 */
import { computed } from 'vue';
import { CircleHelp, Heart, House, MessageSquareWarning, Settings2 } from 'lucide-vue-next';
import { t } from '@/lib/i18n';
import { anhEmoji } from '@/lib/emoji';
import { tn } from '@/lib/nen-fb';

export type MucTrai = 'nha' | 'chienDich' | 'dauMay' | 'nhanh' | 'online' | 'thuThach' | 'danhHieu' | 'caiDat' | 'luat' | 'baoLoi';

const props = defineProps<{ muc: MucTrai | null; coThuThach?: boolean; thuThachMoi?: boolean }>();
const emit = defineEmits<{ di: [MucTrai] }>();

const ANH = {
  chienDich: anhEmoji('⭐', true, 128) ?? '', nhanh: anhEmoji('🚀', true, 128) ?? '',
  dauMay: tn('/img/robot.svg'), online: anhEmoji('🌍', true, 128) ?? '', danhHieu: anhEmoji('🏆', true, 128) ?? ''
};
const tren = computed(() => [
  { k: 'chienDich' as const, ten: t('menu.chienDich'), anh: ANH.chienDich },
  { k: 'dauMay' as const, ten: t('menu.dauMay'), anh: ANH.dauMay },
  { k: 'nhanh' as const, ten: t('menu.choiNhanh'), anh: ANH.nhanh },
  { k: 'online' as const, ten: t('menu.online'), anh: ANH.online }
]);
</script>

<template>
  <nav class="thanh-trai" :aria-label="t('tb.menu')">
    <button class="tt-muc thach" :class="{ 'th-vang': props.muc === 'nha' }" type="button" :title="t('tb.trangChu')" :aria-current="props.muc === 'nha' ? 'page' : undefined" @click="emit('di', 'nha')">
      <span class="tt-vong v-troi" aria-hidden="true"><House :size="18" :stroke-width="2.6" /></span><span class="tt-ten">{{ t('tb.trangChu') }}</span>
    </button>
    <button
      v-for="m in tren" :key="m.k" class="tt-muc thach" :class="{ 'th-vang': props.muc === m.k }" type="button"
      :title="m.ten" :aria-current="props.muc === m.k ? 'page' : undefined" @click="emit('di', m.k)"
    >
      <img class="tt-anh" :src="m.anh" alt="" aria-hidden="true"><span class="tt-ten">{{ m.ten }}</span>
    </button>
    <button v-if="props.coThuThach" class="tt-muc thach" type="button" :title="t('ttn.ten')" @click="emit('di', 'thuThach')">
      <span class="tt-vong v-hong" aria-hidden="true"><Heart :size="17" :stroke-width="2.6" fill="currentColor" /></span><span class="tt-ten">{{ t('ttn.ten') }}</span>
      <i v-if="props.thuThachMoi" class="tt-cham" aria-hidden="true" />
    </button>
    <button class="tt-muc thach" type="button" :title="t('dhd.danhHieu')" @click="emit('di', 'danhHieu')">
      <img class="tt-anh" :src="ANH.danhHieu" alt="" aria-hidden="true"><span class="tt-ten">{{ t('dhd.danhHieu') }}</span>
    </button>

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
.v-xam { background: linear-gradient(#aab3cc, #7d88a8); box-shadow: 0 2px 0 #646f8f; }
.tt-cham { position: absolute; right: -3px; top: -3px; width: 12px; height: 12px; border-radius: 50%; background: #ee3a5e; border: 2px solid #fff; }
.tt-gian { flex: 1; }
/* Cửa sổ hẹp (chỉ còn icon): styles/may-tinh.css */
</style>
