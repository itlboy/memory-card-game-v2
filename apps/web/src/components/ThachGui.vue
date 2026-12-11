<script setup lang="ts">
/**
 * POPUP GỬI LỜI THÁCH (11.12.2026, mockup duyệt https://claude.ai/artifact/QqdsGumK4trnHENKRoiZ1a — chủ dự án: "trang loading xấu quá,
 * hãy làm lại cho đẹp và nó chính là popup báo thành công luôn"). Chơi xong ván tạo thách → MỘT popup đi suốt:
 *  - `gui`: máy bay giấy trong vòng quay vàng, mốc vừa chơi hiện ngay, mỗi người nhận có dấu chờ;
 *  - `xong`: huy hiệu thành tích xanh, từng người lần lượt được tích, dòng phí, Xong / Xem đã gửi;
 *  - `loi`: mất mạng, huy hiệu đỏ, Để sau / Gửi lại (ván vẫn giữ ở App, không trừ xu).
 */
import { onBeforeUnmount, ref, watch } from 'vue';
import { Check, List, LoaderCircle, RotateCw, Send, WifiOff, X } from 'lucide-vue-next';
import { bcp, t } from '@/lib/i18n';
import { num } from '@/lib/format';
import { sfx } from '@/lib/audio';
import type { NguoiCong } from '@/lib/thach-dau';
import MatNguoi from './MatNguoi.vue';
import DongXu from './DongXu.vue';
import HoiThongBao from './HoiThongBao.vue';
import { nenHoi } from '@/lib/thong-bao';

const props = defineProps<{ trang: 'gui' | 'xong' | 'loi'; nguoi: NguoiCong[]; diem: number | null; ms: number | null; phi: number }>();
const emit = defineEmits<{ xong: []; xem: []; 'gui-lai': [] }>();

const ten = (n: NguoiCong): string => n.name || t('thd.anDanh');
const giay = (ms: number): string => `${(ms / 1000).toLocaleString(bcp(), { minimumFractionDigits: 1, maximumFractionDigits: 1 })}s`;
/** Số người đã hiện dấu tích — tăng dần sau khi xong cho cảm giác "tới từng người". */
const soOk = ref(0);
let hen: ReturnType<typeof setTimeout>[] = [];
const huyHen = (): void => { hen.forEach(clearTimeout); hen = []; };
/** Hỏi bật thông báo ngay khi gửi xong (lib/thong-bao `nenHoi`) — chốt một lần lúc sang `xong`. */
const hoi = ref(false);
watch(() => props.trang, (tr) => {
  huyHen();
  if (tr === 'xong') hoi.value = nenHoi('gui');
  if (tr === 'gui') { soOk.value = 0; return; }
  if (tr === 'loi') { soOk.value = 0; sfx.miss(); return; }
  sfx.win();
  props.nguoi.forEach((_, i) => hen.push(setTimeout(() => { soOk.value = i + 1; sfx.match(i + 1); }, 220 + i * 200)));
}, { immediate: true });
onBeforeUnmount(huyHen);
</script>

<template>
  <Teleport to="body">
    <div class="gp-phu" role="status" aria-live="polite">
      <div class="gp khay" :class="trang" role="dialog" aria-modal="true" :aria-label="trang === 'xong' ? t('thd.daGui') : trang === 'loi' ? t('thd.gp.chuaGui') : t('thd.gp.dangGui')">
        <div class="huy" aria-hidden="true">
          <Check v-if="trang === 'xong'" class="tich" :size="36" :stroke-width="3.4" />
          <WifiOff v-else-if="trang === 'loi'" :size="34" :stroke-width="2.6" />
          <template v-else><Send class="bay" :size="34" :stroke-width="2.4" /><i class="vong" /></template>
        </div>
        <p class="td">{{ trang === 'xong' ? t('thd.daGui') : trang === 'loi' ? t('thd.gp.chuaGui') : t('thd.gp.dangGui') }}</p>
        <p class="mut">{{ trang === 'xong' ? t('thd.gp.xongPhu') : trang === 'loi' ? t('thd.gp.loiPhu') : t('thd.gp.dangGuiPhu', { n: nguoi.length }) }}</p>
        <div v-if="diem !== null" class="moc">
          <div><b class="xu"><DongXu :size="22" />{{ num(diem) }}</b><small>{{ t('thd.gp.mocBan') }}</small></div>
          <template v-if="ms !== null"><i class="gach" /><div><b>{{ giay(ms) }}</b><small>{{ t('thd.gp.thoiGian') }}</small></div></template>
        </div>
        <div class="ds">
          <div v-for="(n, i) in nguoi" :key="n.tk ?? i" class="ng">
            <span class="av" :class="{ 'vong-mau': !!n.mau }" :style="n.mau ? { '--m': n.mau } : undefined">
              <MatNguoi :mat="n.mat" />
              <i v-if="i < soOk" class="dau ok"><Check :size="13" :stroke-width="4" /></i>
              <i v-else-if="trang === 'loi'" class="dau loi"><X :size="12" :stroke-width="4" /></i>
              <i v-else class="dau cho"><LoaderCircle :size="13" :stroke-width="3" /></i>
            </span>
            <span class="tn">{{ ten(n) }}</span>
          </div>
        </div>
        <template v-if="phi > 0 || trang === 'loi'"><div v-if="trang === 'xong'" class="phi hien"><DongXu :size="15" />{{ t('thd.gp.daTru', { n: num(phi) }) }}</div>
        <div v-else-if="trang === 'loi'" class="phi">{{ t('thd.gp.chuaTru') }}</div>
        <div v-else class="phi mo"><DongXu :size="15" />{{ t('thd.gp.phi', { n: num(phi) }) }}</div></template>
        <HoiThongBao v-if="trang === 'xong' && hoi" cho="gui" kieu="o" @xong="hoi = false" />
        <div v-else class="nut">
          <template v-if="trang === 'loi'">
            <button class="btn thach" type="button" @click="sfx.select(); emit('xong')">{{ t('thd.pp.deSau') }}</button>
            <button class="btn-primary thach th-tim" type="button" @click="sfx.select(); emit('gui-lai')"><RotateCw :size="18" :stroke-width="2.6" />{{ t('thd.guiLai') }}</button>
          </template>
          <template v-else>
            <button class="btn thach" type="button" :disabled="trang !== 'xong'" @click="sfx.select(); emit('xong')">{{ t('thd.xong') }}</button>
            <button class="btn-primary thach th-tim" type="button" :disabled="trang !== 'xong'" @click="sfx.select(); emit('xem')"><List :size="18" :stroke-width="2.6" />{{ t('thd.gp.xemDaGui') }}</button>
          </template>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.gp-phu { position: fixed; inset: 0; z-index: 90; display: grid; place-items: center; padding: max(20px, env(safe-area-inset-top, 0px)) 16px max(20px, env(safe-area-inset-bottom, 0px)); background: rgba(10, 14, 30, .55); animation: gp-mo .25s both; }
@keyframes gp-mo { from { opacity: 0; } }
.gp { position: relative; width: min(360px, 100%); margin-top: 40px; border-radius: 28px; padding: 22px 16px 16px; text-align: center; display: grid; gap: 0; animation: gp-bat .4s cubic-bezier(.2, 1.5, .4, 1) both; }
@keyframes gp-bat { from { transform: scale(.85); opacity: 0; } }
.huy { position: relative; width: 76px; height: 76px; margin: -60px auto 8px; border-radius: 50%; display: grid; place-items: center; color: #fff;
  background: linear-gradient(#8f7dff, #6a55f0); box-shadow: 0 5px 0 #4532c4, 0 0 0 6px var(--vien-huy, #fff); transition: background .35s, box-shadow .35s; }
.xong .huy { background: linear-gradient(#5be08f, #22b35e); box-shadow: 0 5px 0 #168a45, 0 0 0 6px var(--vien-huy, #fff); }
.loi .huy { background: linear-gradient(#ff8a8a, #e5484d); box-shadow: 0 5px 0 #b3262b, 0 0 0 6px var(--vien-huy, #fff); }
.vong { position: absolute; inset: -6px; border-radius: 50%; border: 4px solid transparent; border-top-color: #ffd54a; animation: gp-quay 1s linear infinite; }
.bay { animation: gp-bay 1.1s ease-in-out infinite; }
.tich { animation: gp-no .45s cubic-bezier(.2, 1.6, .4, 1) both; }
@keyframes gp-bay { 0%, 100% { transform: translate(-3px, 3px); } 50% { transform: translate(3px, -3px); } }
@keyframes gp-no { from { transform: scale(0) rotate(-30deg); } }
@keyframes gp-quay { to { transform: rotate(360deg); } }
/* Viền quanh huy hiệu: nền tối không có đúng màu khay → quầng mờ thay vì đĩa đặc lệch màu */
:global([data-theme='dark'] .gp .huy) { --vien-huy: rgba(255, 255, 255, .12); }
.td { margin: 0 0 4px; font-family: var(--font-display); font-weight: 900; font-size: 24px; line-height: 1.15; }
.mut { margin: 0; color: var(--muted); font-size: 13.5px; font-weight: 600; }
.moc { display: flex; align-items: center; justify-content: center; gap: 18px; margin: 14px 0; padding: 12px; border-radius: 18px; background: color-mix(in srgb, var(--fg) 6%, transparent); }
.moc div { display: grid; }
.moc b { display: flex; align-items: center; justify-content: center; gap: 6px; font-family: var(--font-display); font-weight: 900; font-size: 26px; line-height: 1; }
.moc b.xu { color: #b97800; }
:global([data-theme='dark'] .gp .moc b.xu) { color: #ffcf4d; }
.moc small { color: var(--muted); font-size: 11.5px; font-weight: 700; text-transform: uppercase; letter-spacing: .04em; }
.gach { width: 1.5px; align-self: stretch; background: color-mix(in srgb, var(--fg) 14%, transparent); }
.ds { display: flex; justify-content: center; flex-wrap: wrap; gap: 10px; margin: 4px 0 12px; }
.ng { display: grid; justify-items: center; gap: 3px; width: 58px; }
.av { position: relative; width: 48px; height: 48px; border-radius: 15px; display: grid; place-items: center; font-size: 28px; background: var(--panel-soft); box-shadow: 0 3px 0 rgba(0, 0, 0, .18); }
.av.vong-mau { background: var(--m); }
.dau { position: absolute; bottom: -5px; inset-inline-end: -5px; width: 22px; height: 22px; border-radius: 50%; display: grid; place-items: center; box-shadow: 0 0 0 2px var(--panel-solid, #fff); }
.dau.cho { background: var(--panel-soft); color: var(--muted); }
.dau.cho svg { animation: gp-quay 1s linear infinite; }
.dau.ok { background: #22b35e; color: #fff; animation: gp-no .4s cubic-bezier(.2, 1.6, .4, 1) both; }
.dau.loi { background: #e5484d; color: #fff; }
.tn { max-width: 100%; font-size: 12px; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.phi { justify-self: center; display: inline-flex; align-items: center; gap: 6px; margin-bottom: 14px; padding: 5px 12px; border-radius: 99px; font-size: 13px; font-weight: 700; color: var(--muted); background: color-mix(in srgb, var(--fg) 6%, transparent); }
.phi.mo { opacity: .55; }
.hien { animation: gp-hien .35s both; }
@keyframes gp-hien { from { opacity: 0; transform: translateY(6px); } }
.nut { display: grid; grid-template-columns: 1fr 1.4fr; gap: 10px; }
.nut button { min-height: 50px; margin: 0; display: inline-flex; align-items: center; justify-content: center; gap: 7px; }
.nut button:disabled { opacity: .45; }
@media (prefers-reduced-motion: reduce) { .vong, .bay, .tich, .dau.cho svg, .dau.ok, .gp, .gp-phu, .hien { animation: none; } }
</style>
