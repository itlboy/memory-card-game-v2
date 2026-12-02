<script setup lang="ts">
/**
 * CÀI ĐẶT ONLINE (02.12.2026, chủ dự án: "cài đặt trong phần online, có nút cài đặt ở đấy cho mọi người cài đặt"). Nút bánh
 * răng ở đầu sảnh. Gom các công tắc "người khác thấy mình": nhận lời mời, cho xem ván (lib/xem-van.ts), cho người xem tương tác.
 * "Cho người xem tương tác" chỉ hiện khi đang bật cho xem — tắt cho xem thì dòng đó ẩn hẳn (không để mờ).
 */
import { Eye, Hand, MailPlus, X } from 'lucide-vue-next';
import { t } from '@/lib/i18n';
import { sfx } from '@/lib/audio';
import { moChucNang } from '@/lib/phan-tich';
import { useBackCloser } from '@/composables/useBackGuard';
import { datNhanLoiMoi, nhanLoiMoi } from '@/lib/sanh';
import { choTuongTac, choXemVan, coXemVan, datChoTuongTac, datChoXemVan } from '@/lib/xem-van';

const emit = defineEmits<{ dong: [] }>();
useBackCloser(45, () => true, () => emit('dong'));
function doi(ten: string, bat: boolean, f: (v: boolean) => void): void { sfx.select(); f(bat); moChucNang(ten, { bat, tu: 'online' }); }
</script>

<template>
  <Teleport to="body">
    <div class="cdo-phu" @click.self="emit('dong')">
      <div class="cdo khay" role="dialog" :aria-label="t('xv.caiDatOnline')">
        <div class="cdo-dau">
          <b>{{ t('xv.caiDatOnline') }}</b>
          <button class="cdo-x thach th-nho" type="button" :aria-label="t('cs.dong')" @click="emit('dong')"><X :size="18" /></button>
        </div>
        <button data-phang class="cdo-dong" type="button" role="switch" :aria-checked="nhanLoiMoi" @click="doi('cd_nhan_moi', !nhanLoiMoi, datNhanLoiMoi)">
          <MailPlus :size="20" aria-hidden="true" /><span>{{ t('cd.nhanMoi') }}</span><i class="ct-cdo" :class="{ bat: nhanLoiMoi }" aria-hidden="true" />
        </button>
        <template v-if="coXemVan">
          <button data-phang class="cdo-dong" type="button" role="switch" :aria-checked="choXemVan" @click="doi('xv_cho', !choXemVan, datChoXemVan)">
            <Eye :size="20" aria-hidden="true" />
            <span><b>{{ t('xv.choXem') }}</b><small>{{ t('xv.choXemMoTa') }}</small></span>
            <i class="ct-cdo" :class="{ bat: choXemVan }" aria-hidden="true" />
          </button>
          <button v-if="choXemVan" data-phang class="cdo-dong" type="button" role="switch" :aria-checked="choTuongTac" @click="doi('xv_tt', !choTuongTac, datChoTuongTac)">
            <Hand :size="20" aria-hidden="true" />
            <span><b>{{ t('xv.choTt') }}</b><small>{{ t('xv.choTtMoTa') }}</small></span>
            <i class="ct-cdo" :class="{ bat: choTuongTac }" aria-hidden="true" />
          </button>
        </template>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.cdo-phu { position: fixed; inset: 0; z-index: 40; background: rgba(10, 14, 40, .45); display: flex; align-items: center; justify-content: center;
  padding: max(16px, env(safe-area-inset-top, 0px)) 16px max(16px, env(safe-area-inset-bottom, 0px)); }
.cdo { width: min(360px, 100%); border-radius: 22px; padding: 14px; display: flex; flex-direction: column; gap: 8px; animation: cdo-vao .2s ease-out; }
@keyframes cdo-vao { from { transform: scale(.94); opacity: 0; } }
.cdo-dau { display: flex; align-items: center; gap: 8px; padding: 2px 2px 4px; }
.cdo-dau b { flex: 1; font-family: var(--font-display); font-weight: 900; font-size: 18px; }
.cdo-x { width: 34px; height: 34px; display: grid; place-items: center; padding: 0; border-radius: 10px; }
.cdo-dong {
  display: flex; align-items: center; gap: 10px; width: 100%; text-align: start; border: 0; cursor: pointer; color: inherit;
  background: var(--panel-soft); border-radius: 14px; padding: 11px 12px; font: 800 14px/1.25 var(--font-body);
}
.cdo-dong > svg { flex: none; color: var(--accent); }
.cdo-dong > span { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
.cdo-dong small { font-weight: 600; font-size: 12px; color: var(--muted); }
/* Công tắc RIÊNG — không dùng tên `.sw` (skin Kẹo có `.sw` toàn cục, xem chú thích `.ct-chuong` ở OnlineScreen) */
.ct-cdo { position: relative; flex: none; width: 38px; height: 22px; border-radius: 999px; background: var(--line); transition: background .15s; }
.ct-cdo::after { content: ''; position: absolute; top: 3px; left: 3px; width: 16px; height: 16px; border-radius: 50%; background: #fff; box-shadow: 0 1px 3px rgba(0, 0, 0, .3); transition: left .15s; }
.ct-cdo.bat { background: linear-gradient(#a3ec72 -40%, #46ad22 70%); }
.ct-cdo.bat::after { left: 19px; }
@media (prefers-reduced-motion: reduce) { .ct-cdo, .ct-cdo::after, .cdo { transition: none; animation: none; } }
</style>
