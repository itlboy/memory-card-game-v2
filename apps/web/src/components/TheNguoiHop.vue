<script setup lang="ts">
/**
 * LỚP THẺ NGƯỜI CHƠI tách khỏi BangXepHang (13.12.2026, chủ dự án: "vẫn còn delay khi bấm tên"). Trạng thái "đang mở thẻ"
 * nằm trong `kho` (ref ổn định truyền một lần) và CHỈ được đọc ở đây — bấm tên không làm BangXepHang vẽ lại 100–200 dòng
 * (trước đây mỗi lần mở/đóng thẻ là cả bảng dựng lại vnode rồi thẻ mới hiện, chậm rõ trên điện thoại).
 */
import type { ShallowRef } from 'vue';
import type { DongBxh, LoaiBxh } from '@/lib/taikhoan';
import TheNguoiChoi from './TheNguoiChoi.vue';

defineProps<{
  kho: { the: ShallowRef<DongBxh | null>; hang: ShallowRef<{ hang: number; loai: LoaiBxh } | null> };
  ten: (d: DongBxh) => string;
  xu: number;
  moiDuoc: (d: DongBxh) => boolean;
  daMoi: (d: DongBxh) => boolean;
}>();
const emit = defineEmits<{ thach: [soThe: number]; moi: [] }>();
</script>

<template>
  <TheNguoiChoi
    v-if="kho.the.value" :key="kho.the.value.tk ?? kho.the.value.name" :d="kho.the.value" :ten="ten(kho.the.value)" :xu="xu"
    :moi-duoc="moiDuoc(kho.the.value)" :da-moi="daMoi(kho.the.value)" :hang-biet="kho.hang.value"
    @close="kho.the.value = null" @thach="(n: number) => emit('thach', n)" @moi="emit('moi')"
  />
</template>
