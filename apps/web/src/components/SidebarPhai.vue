<script setup lang="ts">
/**
 * SIDEBAR PHẢI — giao diện máy tính (lib/giao-dien-may.ts), đối xứng với thanh trái (ThanhTrai.vue). Mockup bản 7
 * https://claude.ai/artifact/PbbfxB24bmVrV9N34fWZNh (chủ dự án 03.12.2026: "bên phải hơi trống có lẽ nên hiện bảng xếp hạng",
 * "tôi vẫn muốn giữ 2 sidebar kể cả khi vào bàn").
 *  · Trang chủ / trang con (`phong`): Phòng đang chờ + Xếp hạng tuần.
 *  · Trong ván, Tìm Thẻ, sảnh online: CHỈ Xếp hạng — trong ván danh sách phòng kéo mắt khỏi bàn; sảnh online đã có danh sách ở giữa.
 *  · `ban`: đang có bàn → bám mép bàn thật thay vì mép cột giữa.
 * Vị trí: styles/may-tinh.css (.sidebar-phai) — bám sát mép phải cột giữa / mép bàn thật.
 */
import PhongMo from './PhongMo.vue';
import XepHangMini from './XepHangMini.vue';

defineProps<{ ban?: boolean; phong?: boolean }>();
const emit = defineEmits<{ vao: [string]; online: []; bxh: [] }>();
</script>

<template>
  <aside class="sidebar-phai" :class="{ 'trong-ban': ban }">
    <PhongMo v-if="phong" @vao="(ma: string) => emit('vao', ma)" @online="emit('online')" />
    <XepHangMini @mo="emit('bxh')" />
  </aside>
</template>

<style scoped>
.sidebar-phai { position: absolute; z-index: 5; top: 84px; bottom: 22px; display: flex; flex-direction: column; gap: 14px; min-height: 0; }
.sidebar-phai > * { flex: none; }
.sidebar-phai > :last-child { flex: 0 1 auto; min-height: 0; }
</style>
