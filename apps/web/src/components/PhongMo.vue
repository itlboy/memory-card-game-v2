<script setup lang="ts">
/**
 * PHÒNG ĐANG MỞ — khay ở cột phải trang chủ, CHỈ giao diện máy tính (lib/giao-dien-may.ts; mockup duyệt 03.12.2026
 * https://claude.ai/artifact/FdJnCjf5nyntasvApHJjdE). Cân với thanh trái (chủ dự án: "bên phải hơi trống", "hơi mất cân đối").
 * Dữ liệu: cùng lần hỏi `/api/rooms/public` 20 giây một lần của ô Online (lib/so-phong-cho.ts `dsPhong`) — không thêm truy vấn.
 * Phòng chờ còn chỗ trước (mới nhất lên đầu), rồi phòng đang chơi (Xem). Bấm = vào phòng như lời mời (App.vue).
 */
import { computed } from 'vue';
import { ChevronRight, Eye, Users } from 'lucide-vue-next';
import { t } from '@/lib/i18n';
import { dsPhong } from '@/lib/so-phong-cho';
import { soNguoiOnline } from '@/lib/sanh';
import MatNguoi from './MatNguoi.vue';

const emit = defineEmits<{ vao: [string]; online: [] }>();
const TOI_DA = 5;
const ds = computed(() => {
  const cho = dsPhong.value.filter((r) => !r.dangChoi && r.nguoi < r.toiDa).sort((a, b) => b.luc - a.luc);
  const xem = dsPhong.value.filter((r) => r.dangChoi).sort((a, b) => b.luc - a.luc);
  return [...cho, ...xem].slice(0, TOI_DA);
});
</script>

<template>
  <section class="phong-mo khay" :class="{ 'pm-rong': !ds.length }">
    <header class="pm-dau">
      <b>{{ t('on.phongDangCho') }}</b>
      <span class="pm-on"><i aria-hidden="true" />{{ t('menu.nOnline', { n: soNguoiOnline > 99 ? '99+' : soNguoiOnline }) }}</span>
    </header>
    <ul v-if="ds.length" class="pm-ds">
      <li v-for="r in ds" :key="r.code">
        <button class="pm-dong thach" type="button" @click="emit('vao', r.code)">
          <span class="pm-av" :style="r.mau ? { background: r.mau } : undefined"><MatNguoi :mat="r.avatar" :anh="r.anh" /></span>
          <span class="pm-chu"><b>{{ r.dangChoi && r.ten?.length ? r.ten.join(', ') : r.chuPhong }}</b><small>{{ t('on.soThe', { n: r.the }) }} · {{ t('on.sanh.nguoi', { n: r.nguoi, max: r.toiDa }) }}</small></span>
          <span class="pm-nut" :class="{ xem: r.dangChoi }"><component :is="r.dangChoi ? Eye : ChevronRight" :size="16" :stroke-width="2.8" aria-hidden="true" />{{ r.dangChoi ? t('on.xem') : t('on.sanh.vao') }}</span>
        </button>
      </li>
    </ul>
    <p v-else class="pm-trong"><Users :size="28" :stroke-width="2.2" aria-hidden="true" />{{ t('on.sanh.chuaCo') }}</p>
    <button class="pm-tao thach th-xanh" type="button" @click="emit('online')">{{ t('on.sanh.taoVaMoi') }}</button>
  </section>
</template>

<style scoped>
.phong-mo { display: flex; flex-direction: column; gap: 10px; padding: 14px; min-height: 0; overflow: hidden; }
.pm-dau { display: flex; align-items: center; gap: 8px; }
.pm-dau b { flex: 1; font-family: var(--font-display); font-size: 17px; font-weight: 800; }
.pm-on { display: inline-flex; align-items: center; gap: 5px; font-family: var(--font-display); font-weight: 800; font-size: 13px; color: var(--muted); }
.pm-on i { width: 8px; height: 8px; border-radius: 50%; background: #36b24a; }
.pm-ds { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px; min-height: 0; overflow: hidden; }
.pm-dong { width: 100%; display: flex; align-items: center; gap: 10px; padding: 7px 10px; border-radius: 14px; text-align: start; cursor: pointer; }
.pm-av { flex: none; width: 34px; height: 34px; border-radius: 10px; display: grid; place-items: center; background: var(--panel-soft); font-size: 22px; overflow: hidden; }
.pm-chu { flex: 1; min-width: 0; display: flex; flex-direction: column; line-height: 1.2; }
.pm-chu b, .pm-chu small { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.pm-chu b { font-size: 14.5px; font-weight: 800; }
.pm-chu small { font-size: 12.5px; font-weight: 600; color: var(--muted); }
.pm-nut { flex: none; display: inline-flex; align-items: center; gap: 3px; font-family: var(--font-display); font-weight: 800; font-size: 14px; color: #2f8f2a; }
.pm-nut.xem { color: #7a5cf0; }
.pm-trong { flex: 1; margin: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; text-align: center; color: var(--muted); font-weight: 700; font-size: 14px; }
.pm-tao { flex: none; min-height: 44px; border-radius: 14px; font-family: var(--font-display); font-weight: 800; font-size: 15px; margin-top: auto; }
</style>
