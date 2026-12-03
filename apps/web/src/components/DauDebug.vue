<script setup lang="ts">
/**
 * DẤU DEBUG (01.12.2026, chủ dự án: "các nút của chế độ debug phải cho dấu hiệu vào nhé") — huy hiệu nhỏ ở góc trên-cuối
 * của nút/điều khiển CHỈ có khi debug bật (vd ↺ chơi lại thử thách). Trong trang Debug thì mọi thứ đã là debug — không gắn.
 * Cách dùng: nút cha có `position: relative` (lớp `.co-dau-debug` lo việc đó), đặt `<DauDebug />` làm con cuối.
 * Vòng cam + bình thí nghiệm FlaskConical (icon của trang Debug), viền trắng/tối để rõ trên mọi nền.
 */
import { FlaskConical } from 'lucide-vue-next';
import { t } from '@/lib/i18n';
</script>

<template>
  <span class="dau-debug" role="img" :aria-label="t('dbg.chiDebug')" :title="t('dbg.chiDebug')"><FlaskConical :size="9" :stroke-width="3" aria-hidden="true" /></span>
</template>

<style>
/* không scoped: lớp cha `.co-dau-debug` dùng ở nhiều component */
.co-dau-debug { position: relative; overflow: visible; }
.dau-debug {
  position: absolute; top: -5px; inset-inline-end: -5px; z-index: 1; width: 15px; height: 15px; border-radius: 50%;
  display: grid; place-items: center; pointer-events: none; color: #fff;
  background: #f59e0b; box-shadow: 0 0 0 2px #fff, 0 1px 2px rgba(0, 0, 0, .25);
}
:root[data-theme='dark'] .dau-debug { background: #f6a823; box-shadow: 0 0 0 2px #1b2048, 0 1px 2px rgba(0, 0, 0, .4); }
</style>
