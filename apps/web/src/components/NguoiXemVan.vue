<script setup lang="ts">
/**
 * NGƯỜI ĐANG XEM VÁN CỦA MÌNH (02.12.2026, lib/xem-van.ts) — Y NHƯ khi có người xem phòng online (chủ dự án: "cho nút xem
 * lên chỗ thanh HUD giống như xem online, bong bóng chat cũng ở đó"):
 *  - ChipXem (xô bỏng ngô + mặt + tên, bấm → bảng "Đang xem trận") trên hàng HUD, chỉ khi có người xem;
 *  - emoji người xem thả: bong bóng EmojiBlast như phòng online (tắt "Cho người xem tương tác" thì không có).
 * Công tắc cho xem / cho tương tác ở "Cài đặt online" (nút bánh răng ở sảnh).
 */
import { computed } from 'vue';
import type { QuickEmoji } from '@mm/engine';
import ChipXem from './ChipXem.vue';
import EmojiBlast from './EmojiBlast.vue';
import { dsNguoiXem, emojiDen, soNguoiXem } from '@/lib/xem-van';

/* Mỗi người xem một bong bóng (thả tiếp thì thay) — cùng dạng `emojiBong` của phòng online */
const bong = { emojiBong: computed(() => {
  const theoAi = new Map<string, { from: string; name: string; emoji: QuickEmoji; key: number }>();
  for (const x of emojiDen.value) {
    const ten = x.ten ?? '';
    theoAi.set(ten, { from: `xem:${ten}`, name: ten, emoji: x.e as QuickEmoji, key: x.id });
  }
  return [...theoAi.values()];
}) };
</script>

<template>
  <ChipXem v-if="soNguoiXem > 0 && dsNguoiXem.length" :xem="dsNguoiXem" />
  <EmojiBlast :o="bong" />
</template>
