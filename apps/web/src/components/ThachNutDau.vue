<script setup lang="ts">
/**
 * NÚT TIÊU ĐỀ của Chơi nhanh · Thách đấu (10.12.2026, mockup duyệt https://claude.ai/artifact/XTdqTr2nhMXW1oJKDMte8V — chủ dự án chê
 * màn cũ "chật chội"): thay dải tím "N lời thách đang chờ" bằng SỐ ĐỎ trên nút đồng hồ (mở hộp Lời mời / Đã gửi / Lịch sử), và ô
 * "Báo khi có người thách bạn" bằng NÚT CHUÔNG cam (chỉ app có push, chưa bật). Bị chặn trong Cài đặt máy → chuông đỏ, bấm hiện chỉ dẫn.
 */
import { ref } from 'vue';
import { Bell, BellOff, History } from 'lucide-vue-next';
import { t } from '@/lib/i18n';
import { sfx } from '@/lib/audio';
import { moiCho } from '@/lib/thach-dau';
import { batThach, biChan, coChuong, thachBat } from '@/lib/thong-bao';
import DauDebug from './DauDebug.vue';

const emit = defineEmits<{ hop: [] }>();

const dang = ref(false);
const bong = ref('');
let hen: ReturnType<typeof setTimeout> | undefined;
function noi(s: string): void {
  bong.value = s;
  clearTimeout(hen);
  hen = setTimeout(() => { bong.value = ''; }, 3200);
}
async function bamChuong(): Promise<void> {
  sfx.select();
  if (biChan.value) { noi(`${t('thd.tbChan')} · ${t('thd.tbChanPhu')}`); return; }
  if (dang.value) return;
  dang.value = true;
  const kq = await batThach().finally(() => { dang.value = false; });
  if (kq === 'bat') noi(t('thd.tbDaBat'));
  else if (kq === 'chan') noi(`${t('thd.tbChan')} · ${t('thd.tbChanPhu')}`);
}
</script>

<template>
  <span class="tnd">
    <button
      v-if="coChuong && !thachBat" class="btn nut thach chuong" :class="biChan ? 'th-do' : 'th-vang'" type="button"
      :aria-label="t('thd.tbBat')" :title="t('thd.tbBat')" :disabled="dang" @click="bamChuong"
    >
      <component :is="biChan ? BellOff : Bell" :size="20" />
    </button>
    <button class="btn nut thach co-dau-debug" type="button" :aria-label="t('thd.hop')" :title="t('thd.hop')" @click="sfx.select(); emit('hop')">
      <History :size="20" />
      <span v-if="moiCho.length" class="so">{{ moiCho.length }}</span>
      <DauDebug />
    </button>
    <span v-if="bong" class="bong" role="status">{{ bong }}</span>
  </span>
</template>

<style scoped>
.tnd { position: relative; display: inline-flex; gap: 8px; flex: none; }
.nut { position: relative; width: 44px; min-width: 44px; height: 44px; padding: 0; display: grid; place-items: center; }
.chuong { color: #fff; }
.so {
  position: absolute; top: -6px; inset-inline-start: -6px; min-width: 20px; height: 20px; padding: 0 5px; display: grid; place-items: center;
  border-radius: 99px; background: #ef4b5f; color: #fff; font: 900 11.5px var(--font-display); box-shadow: 0 0 0 2px var(--panel-solid, #fff);
}
.bong {
  position: absolute; top: calc(100% + 8px); inset-inline-end: 0; z-index: 5; width: max-content; max-width: 240px; padding: 8px 12px;
  border-radius: 14px; background: #1d2340; color: #fff; font-size: 12.5px; font-weight: 700; line-height: 1.35; box-shadow: 0 6px 18px rgba(0, 0, 0, .25);
}
</style>
