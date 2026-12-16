<script setup lang="ts">
import ChuTen from '@/components/ChuTen.vue';
/**
 * THÁCH BẰNG LINK (10.12.2026, mockup duyệt https://claude.ai/artifact/7MvcYN1vie1QrWoMfbcWJn — lib/thach-dau.ts, server
 * `/api/thach/link`). Hai việc:
 *  - `tao`: chọn 12/20/30 thẻ → App chơi ván của mình → server giữ bản ghi, trả mã → quay lại đây ở chế độ xem (`moi`) để chia sẻ.
 *  - xem `ma` (mở từ `?t=MÃ`, hoặc ván vừa tạo): người thách, mốc xu, hạn, BẢNG RIÊNG của link (≤ 50 người), nút Đấu.
 * Luật như thách online: nhiều xu hơn thắng, bỏ ngang là thua; link 7 ngày, không phí, KHÔNG thưởng xu (12.12.2026 — chặn cày xu bằng link).
 */
import { computed, onMounted, ref } from 'vue';
import { ChevronLeft, Eye, Share2, Swords, Check, Copy } from 'lucide-vue-next';
import { THACH } from '@mm/engine';
import { t, bcp, tTen } from '@/lib/i18n';
import { num } from '@/lib/format';
import { sfx } from '@/lib/audio';
import { suKien } from '@/lib/phan-tich';
import { chiaSeChu } from '@/lib/anh-ket-qua';
import { urlThach, xemLink, type TrangLink } from '@/lib/thach-dau';
import { vXemNguoi } from '@/lib/xem-nguoi';
import MatNguoi from './MatNguoi.vue';
import DongXu from './DongXu.vue';

const props = defineProps<{ ma: string; moi?: boolean; ket?: 1 | 0 | -1 }>();
const emit = defineEmits<{ close: []; dau: [ma: string, vanDoi: number]; xem: [vanId: number, nhan: string] }>();

const tr = ref<TrangLink | null>(null);
const loi = ref<string | null>(null);
const daChep = ref(false);
async function tai(): Promise<void> {
  const r = await xemLink(props.ma);
  if ('loi' in r) { loi.value = r.loi; return; }
  tr.value = r;
}
onMounted(() => { void tai(); suKien('thach_link_mo', { moi: props.moi || undefined }); });

const giay = (ms: number): string => `${(ms / 1000).toLocaleString(bcp(), { minimumFractionDigits: 1, maximumFractionDigits: 1 })}s`;
const con = computed(() => {
  const x = tr.value;
  if (!x || x.het) return t('thd.kq.het');
  const gio = Math.max(0, x.han - Date.now()) / 3_600_000;
  return gio >= 24 ? t('thl.conNgay', { n: Math.floor(gio / 24) }) : t('thd.conGio', { n: Math.max(1, Math.floor(gio)) });
});
const ten = (n: { name: string }): string => n.name || t('thd.anDanh');
const dauDuoc = computed(() => !!tr.value && !tr.value.cuaMinh && !tr.value.toi && !tr.value.het && !tr.value.day);
/** HIỆN SẴN link + nội dung mời, mỗi thứ một nút Chép (11.12.2026, chủ dự án: "phải hiện cả link và nội dung ra cho người dùng
 *  copy") — không phải ai cũng muốn bảng chia sẻ của máy. */
const linkMoi = computed(() => (tr.value ? urlThach(tr.value.ma) : ''));
const noiDung = computed(() => (tr.value ? t('thl.loiMoi', { x: num(tr.value.diem), n: tr.value.soThe, url: linkMoi.value }) : ''));
const daChepO = ref<'link' | 'nd' | null>(null);
let henChep: ReturnType<typeof setTimeout> | undefined;
async function chep(loai: 'link' | 'nd'): Promise<void> {
  sfx.select();
  try { await navigator.clipboard.writeText(loai === 'link' ? linkMoi.value : noiDung.value); } catch { return; }
  daChepO.value = loai;
  clearTimeout(henChep); henChep = setTimeout(() => { daChepO.value = null; }, 2000);
  suKien('thach_link_chep', { loai });
}
async function chiaSe(): Promise<void> {
  const x = tr.value;
  if (!x) return;
  sfx.select();
  const kq = await chiaSeChu(t('thl.loiMoi', { x: num(x.diem), n: x.soThe, url: urlThach(x.ma) }));
  daChep.value = kq === 'copy';
  suKien('thach_link_chia_se', { ket_qua: kq });
}
</script>

<template>
  <div class="overlay" role="dialog" aria-modal="true" aria-labelledby="thlTitle" @keydown.esc="emit('close')">
    <div class="thl">
      <header class="thl-dau">
        <button class="btn thl-lui" type="button" :aria-label="t('menu.quayLai')" @click="emit('close')"><ChevronLeft :size="22" /></button>
        <h2 id="thlTitle">{{ t('thl.ten') }}</h2>
      </header>

      <!-- ===== TRANG LINK ===== -->
      <template v-if="ma">
        <p v-if="loi" class="trong mut">{{ loi === 'khongCo' ? t('thd.loi.khongCo') : t('thd.loiMang') }}</p>
        <p v-else-if="!tr" class="trong mut">{{ t('thd.dangTai') }}</p>
        <template v-else>
          <p v-if="moi" class="moi-tao">{{ t('thl.daTao') }}</p>
          <p v-else-if="ket !== undefined" class="moi-tao" :class="{ thua: ket === -1 }">{{ ket === 1 ? t('thd.banThangKq') : ket === 0 ? t('thd.hoa') : t('thd.suytNua') }}</p>
          <div class="tam dau-link">
            <span v-xem-nguoi="{ ...tr.tu, ten: ten(tr.tu), tu: 'thach_link' }" class="av" :style="tr.tu.mau ? { background: tr.tu.mau } : undefined"><MatNguoi :mat="tr.tu.mat" /></span>
            <span class="n">
              <b><ChuTen :chu="tr.cuaMinh ? t('thl.cuaBan') : tTen('thd.xThachBan', { ten: ten(tr.tu) })" /></b>
              <span class="mut">{{ t('thd.nThe', { n: tr.soThe }) }} · {{ con }}</span>
            </span>
            <span class="moc"><small>{{ t('thl.moc') }}</small><b><DongXu :size="18" />{{ num(tr.diem) }}</b><small>{{ giay(tr.ms) }}</small></span>
          </div>

          <div v-if="tr.cuaMinh" class="o-chep">
            <div class="dong-chep">
              <span class="cc"><small>{{ t('thl.link') }}</small><span class="gt link-gt">{{ linkMoi }}</span></span>
              <button class="thach th-nho nut-chep" :class="{ 'th-xanh': daChepO === 'link' }" type="button" @click="chep('link')"><Check v-if="daChepO === 'link'" :size="15" :stroke-width="3" /><Copy v-else :size="15" />{{ daChepO === 'link' ? t('cai.daChep') : t('thl.chep') }}</button>
            </div>
            <div class="dong-chep">
              <span class="cc"><small>{{ t('thl.noiDung') }}</small><span class="gt nd-gt">{{ noiDung }}</span></span>
              <button class="thach th-nho nut-chep" :class="{ 'th-xanh': daChepO === 'nd' }" type="button" @click="chep('nd')"><Check v-if="daChepO === 'nd'" :size="15" :stroke-width="3" /><Copy v-else :size="15" />{{ daChepO === 'nd' ? t('cai.daChep') : t('thl.chep') }}</button>
            </div>
          </div>
          <div class="bang-dau"><b>{{ t('thl.bang') }}</b><span class="mut">{{ t('thl.soNguoi', { n: tr.bang.length, m: THACH.LINK_TOI_DA }) }}</span></div>
          <div class="danh">
            <div v-for="(r, i) in tr.bang" :key="i" class="dong" :class="{ toi: r.toi, thang: r.diem > tr.diem || (r.diem === tr.diem && r.ms < tr.ms) }">
              <span class="hg">{{ i + 1 }}</span>
              <span v-xem-nguoi="{ ...r, ten: ten(r), tu: 'thach_link' }" class="av nho" :style="r.mau ? { background: r.mau } : undefined"><MatNguoi :mat="r.mat" /></span>
              <span class="n"><b>{{ r.toi ? t('thd.ban') : ten(r) }}</b><span class="mut">{{ giay(r.ms) }} · {{ t('thd.nLuot', { n: r.luot }) }}</span></span>
              <b class="xu"><DongXu :size="15" />{{ num(r.diem) }}</b>
            </div>
            <p v-if="!tr.bang.length" class="trong mut">{{ tr.cuaMinh ? t('thl.chuaAiChia') : t('thl.chuaAi') }}</p>
          </div>

          <div class="day">
            <button v-if="tr.cuaMinh" class="btn-primary thach th-tim" type="button" @click="chiaSe"><Share2 :size="20" /> {{ daChep ? t('thl.daChep') : t('thl.chiaSe') }}</button>
            <button v-else-if="dauDuoc" class="btn-primary thach th-tim" type="button" @click="sfx.select(); emit('dau', tr.ma, tr.vanId)"><Swords :size="20" /> {{ t('thl.nhanThach') }}</button>
            <p v-else class="mut ghi">{{ tr.toi ? t('thl.daDau') : tr.het ? t('thd.loi.het') : t('thl.day') }}</p>
            <button v-if="tr.toi || tr.cuaMinh" class="btn" type="button" @click="emit('xem', tr.vanId, ten(tr.tu))"><Eye :size="16" /> {{ tr.cuaMinh ? t('lsv.vanCuaBan') : t('thd.xemVanHo', { ten: ten(tr.tu) }) }}</button>
          </div>
        </template>
      </template>
    </div>
  </div>
</template>

<style scoped>
.overlay {
  position: fixed; inset: 0; z-index: 20; display: flex; align-items: center; justify-content: center;
  padding: calc(12px + env(safe-area-inset-top, 0px)) 12px calc(12px + env(safe-area-inset-bottom, 0px));
  background: rgba(10, 12, 32, .55); backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px);
}
.thl {
  --tim: #8a5cf6; --o: #f1f4fb; --ov: #d5def3; --xanh: #2fae4a;
  width: min(410px, 100%); height: min(720px, 100%); display: flex; flex-direction: column; gap: 10px;
  padding: 14px 14px 16px; background: var(--panel-solid, #fff); border-radius: 28px; overflow: hidden; color: var(--fg);
}
:global([data-theme='dark'] .thl) { --o: #262d5e; --ov: #3a4384; --xanh: #4cc964; }
.thl-dau { display: flex; align-items: center; gap: 8px; }
.thl-dau h2 { flex: 1; min-width: 0; margin: 0; font-family: var(--font-display); font-weight: 900; font-size: 19px; }
.thl-lui { width: 38px; height: 38px; min-height: 38px; padding: 0; display: grid; place-items: center; flex: none; }
.mut { color: var(--muted); font-size: 12.5px; }
.trong { text-align: center; padding: 24px 12px; margin: 0; font-size: 14px; }
.tam { padding: 12px; border-radius: 18px; background: var(--o); box-shadow: 0 3px 0 var(--ov); }
.o-chep { display: grid; gap: 6px; padding: 10px 12px; border-radius: 16px; background: var(--o, var(--panel-soft)); }
.dong-chep { display: flex; align-items: center; gap: 10px; }
.dong-chep + .dong-chep { padding-top: 6px; border-top: 1px solid var(--line, rgba(128, 128, 170, .25)); }
.cc { flex: 1; min-width: 0; display: grid; gap: 1px; }
.cc small { font-size: 11.5px; font-weight: 800; color: var(--muted); text-transform: uppercase; letter-spacing: .03em; }
.gt { font-size: 13.5px; font-weight: 700; user-select: text; -webkit-user-select: text; }
.link-gt { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: #7a52e0; }
:global([data-theme='dark']) .link-gt { color: #b9a2ff; }
.nd-gt { font-weight: 600; line-height: 1.35; overflow-wrap: anywhere; }
.nut-chep { flex: none; min-height: 34px; padding: 0 11px; display: inline-flex; align-items: center; gap: 5px; font-size: 13px; font-weight: 800; }
.day { margin-top: auto; display: grid; gap: 8px; }
.day .btn-primary { margin-top: 0; min-height: 50px; display: inline-flex; align-items: center; justify-content: center; gap: 6px; }
.day .btn { min-height: 42px; display: inline-flex; align-items: center; justify-content: center; gap: 6px; }
.ghi { text-align: center; margin: 0; }
.moi-tao.thua { color: #e5485c; }
.moi-tao { margin: 0; text-align: center; font-family: var(--font-display); font-weight: 900; font-size: 22px; color: var(--xanh); }
.dau-link { display: flex; align-items: center; gap: 10px; }
.av { width: 46px; height: 46px; flex: none; display: grid; place-items: center; border-radius: 13px; background: var(--panel-solid, #fff); font-size: 26px; }
.av.nho { width: 32px; height: 32px; font-size: 18px; border-radius: 10px; }
.n { flex: 1; min-width: 0; display: flex; flex-direction: column; line-height: 1.3; }
.n b { font-size: 15px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.moc { display: flex; flex-direction: column; align-items: flex-end; line-height: 1.2; }
.moc small { font-size: 11.5px; color: var(--muted); font-weight: 700; }
.moc b { display: inline-flex; align-items: center; gap: 4px; font-family: var(--font-display); font-size: 20px; font-variant-numeric: tabular-nums; }
.bang-dau { display: flex; align-items: baseline; justify-content: space-between; padding: 0 4px; font-size: 14px; }
.danh { flex: 1; min-height: 0; overflow-y: auto; display: flex; flex-direction: column; gap: 6px; padding: 2px; }
.dong { display: flex; align-items: center; gap: 10px; padding: 6px 10px; border-radius: 14px; background: var(--o); border: 2px solid transparent; }
.dong.toi { border-color: var(--tim); }
.dong.thang .xu { color: var(--xanh); }
.hg { width: 22px; flex: none; text-align: center; font-family: var(--font-display); font-weight: 900; color: var(--muted); }
.xu { display: inline-flex; align-items: center; gap: 3px; font-family: var(--font-display); font-variant-numeric: tabular-nums; }
</style>
