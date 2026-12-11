<script setup lang="ts">
import { vChamNgoai } from '@/lib/cham-ngoai';
import { computed, defineAsyncComponent, ref, watch } from 'vue';
import { moChucNang } from '@/lib/phan-tich';
import { LoaderCircle, X } from 'lucide-vue-next';
import { CACH_MOI_LAI_MS, dsAn, dsTong, moiNguoi, sidToi, tenKhach, type NguoiOnline } from '@/lib/sanh';
import { t } from '@/lib/i18n';
import { sfx } from '@/lib/audio';
import { useBackCloser } from '@/composables/useBackGuard';
import MatNguoi from './MatNguoi.vue';
import CoNuoc from './CoNuoc.vue';
import VachCho from './VachCho.vue';
import DauDebug from './DauDebug.vue';
import type { BanPhongThach, UngVien } from '@/lib/thach-dau';
const ThachMoi = defineAsyncComponent(() => import('./ThachMoi.vue'));

/**
 * DANH SÁCH NGƯỜI ĐANG ONLINE để chủ phòng mời (21.11.2026, mockup duyệt
 * https://claude.ai/artifact/GGvThzwyg8EtsVTE6p7YpU mục 3B). OnlineScreen tải danh sách (`ds`) và làm mới
 * khi bảng mở; bảng này chỉ lo bấm Mời + đếm ngược. Luật chống làm phiền nằm ở server.
 *
 * ĐẾM NGƯỢC TỚI LÚC MỜI LẠI (21.11.2026, mockup duyệt https://claude.ai/artifact/9DrmCWLCmnfSRy3JYnNiiG mục 3): trước đây
 * hết 20 giây treo là nút "Mời" sáng lại, mà server còn chặn thêm tới hết 2 phút → bấm chỉ ra lỗi "vừa mời". Nay nút
 * thành `VachCho` suốt khoảng chờ. Mốc là thời điểm TUYỆT ĐỐI đổi từ số "còn bao lâu" của server ngay lúc nhận
 * (bản đầu cộng `bayGio + daMoi` mỗi nhịp nên số đứng yên tới lượt tải sau).
 */
/** `taoPhong` (bảng mở từ SẢNH, chưa có phòng — 02.12.2026): bấm Mời không gọi server mà báo `moi-tao` để màn online tạo phòng rồi mời. */
/** `dangTai`: CHƯA có lượt tải danh sách nào về (02.12.2026, chủ dự án: "chưa loading xong mà báo chưa có người chơi nào") →
 *  hiện vòng tải thay câu "chưa có ai". */
/**
 * `thach` (11.12.2026, debug — mockup duyệt https://claude.ai/artifact/JiR5qs4oowKEV7Wp5SGFkX): bảng có HAI TAB Chơi ngay (danh sách
 * online như cũ) / Chơi sau (ThachMoi nhúng: CHỈ chọn người — họ vào ghế trống của phòng, chủ phòng bấm Bắt đầu ở ngoài; không cược).
 * Không ai mời được ngay → mở sẵn Chơi sau.
 */
const p = defineProps<{ ds: NguoiOnline[]; ma: string; token: string; taoPhong?: boolean; dangTai?: boolean; thach?: BanPhongThach | null; xu?: number; coMay?: boolean; sau?: UngVien[]; sauLink?: boolean; toiDa?: number }>();
const emit = defineEmits<{ dong: []; 'tai-lai': []; 'moi-tao': [NguoiOnline]; 'thach-chon': [nguoi: UngVien[], link: boolean] }>();
const tab = ref<'ngay' | 'sau'>('ngay');
let daChonTab = false;
function doiTab(k: 'ngay' | 'sau'): void {
  if (tab.value === k) return;
  sfx.select(); daChonTab = true; tab.value = k;
  if (k === 'sau') moChucNang('thach_moi', { tu: 'phong' });
}

interface Cho { moiDen: number; het: number }
/** sid → mốc hết lời mời đang treo (`moiDen`) và mốc mời lại được (`het`). */
const cho = ref<Record<string, Cho>>({});
const tong = ref(CACH_MOI_LAI_MS);
const loi = ref<Record<string, string>>({});
const dangGui = ref<string | null>(null);
useBackCloser(26, () => true, () => emit('dong'));

function ghiCho(sid: string, moiDen: number, het: number): void {
  const c = cho.value[sid];
  cho.value = { ...cho.value, [sid]: { moiDen: Math.max(c?.moiDen ?? 0, moiDen), het: Math.max(c?.het ?? 0, het) } };
}
// Số của server ("còn N ms") → mốc tuyệt đối ngay lúc danh sách về
watch(() => p.ds, (ds) => {
  const bay = Date.now();
  for (const n of ds) if (n.choMoi || n.daMoi) ghiCho(n.sid, n.daMoi ? bay + n.daMoi : 0, bay + (n.choMoi ?? n.daMoi ?? 0));
}, { immediate: true });
const nhip = ref(0);
const dong = computed(() => {
  void nhip.value;
  const bay = Date.now();
  return p.ds.map((n) => {
    const c = cho.value[n.sid];
    return { ...n, cho: c && c.het > bay ? c : null, toi: !!sidToi.value && n.sid === sidToi.value };
  });
});
/** Số trên đầu bảng = TẤT CẢ người đang online, kể cả mình và người không mời được — cùng số với ô Chơi online. */
const soTong = computed(() => Math.max(dsTong.value, p.ds.length + dsAn.value));
/** Còn ai MỜI ĐƯỢC không (không tính mình và người đang chơi online). */
const coAiMoi = computed(() => dong.value.some((n) => !n.toi && n.tt !== 'phong'));
// Không ai online để mời ngay (đã tải xong) → mở sẵn tab Chơi sau, trừ khi người dùng đã tự chọn tab
watch(() => [p.dangTai, coAiMoi.value] as const, ([tai, co]) => {
  if (!p.thach || daChonTab || tai) return;
  tab.value = co ? 'ngay' : 'sau';
}, { immediate: true });

const LOI: Record<string, string> = { day: 'moi.loi.day', duNguoi: 'moi.loi.day', vuaMoi: 'moi.loi.vuaMoi', banMoi: 'moi.loi.banMoi', nhieuQua: 'moi.loi.nhieuQua', tuChoi: 'moi.tuChoi' };
async function moi(n: NguoiOnline): Promise<void> {
  if (dangGui.value) return;
  if (p.taoPhong) { sfx.select(); moChucNang('online_moi_nguoi'); emit('moi-tao', n); return; }
  dangGui.value = n.sid;
  moChucNang('online_moi_nguoi');
  sfx.select();
  const kq = await moiNguoi(p.ma, p.token, n.sid);
  dangGui.value = null;
  if ('ok' in kq) {
    if (kq.cach) tong.value = kq.cach;
    ghiCho(n.sid, Date.now() + kq.han, Date.now() + (kq.cach ?? CACH_MOI_LAI_MS));
    loi.value = { ...loi.value, [n.sid]: '' };
  } else {
    if (kq.loi === 'vuaMoi' && kq.con) { ghiCho(n.sid, 0, Date.now() + kq.con); return; }
    loi.value = { ...loi.value, [n.sid]: t((LOI[kq.loi] ?? 'moi.loi.chung') as 'moi.loi.chung') };
    emit('tai-lai');
  }
}
</script>

<template>
  <Teleport to="#app">
    <div class="mo-phu" @click.self="emit('dong')" v-cham-ngoai="() => { emit('dong'); }">
      <section class="mo-bang khay" :class="{ 'co-tab': !!thach }" role="dialog" aria-modal="true" :aria-label="thach ? t('moi.bangTieuDe') : t('moi.dsTieuDe', { n: soTong })">
        <header class="mo-dau">
          <h3>{{ thach ? t('moi.bangTieuDe') : t('moi.dsTieuDe', { n: soTong }) }}</h3>
          <button class="btn mo-x" type="button" :aria-label="t('dhd.dong')" @click="emit('dong')"><X :size="20" /></button>
        </header>
        <div v-if="thach" class="mo-tab" role="tablist">
          <button class="thach th-nho" :class="{ 'th-xanh': tab === 'ngay' }" type="button" role="tab" :aria-selected="tab === 'ngay'" @click="doiTab('ngay')">
            <b>{{ t('moi.tab.ngay') }}</b><small>{{ t('moi.tab.ngayPhu', { n: soTong }) }}</small>
          </button>
          <button class="thach th-nho co-dau-debug" :class="{ 'th-tim': tab === 'sau' }" type="button" role="tab" :aria-selected="tab === 'sau'" @click="doiTab('sau')">
            <b>{{ t('moi.tab.sau') }}</b><small>{{ t('moi.tab.sauPhu') }}</small><DauDebug />
          </button>
        </div>
        <ThachMoi
          v-if="thach && tab === 'sau'" nhung :xu="xu ?? 0" :ban="thach" :co-may="coMay"
          :dau-tien="sau ?? []" :dau-link="sauLink" :toi-da="toiDa"
          @chon="(ds: UngVien[], link: boolean) => emit('thach-chon', ds, link)"
        />
        <template v-else>
        <p v-if="dangTai && !ds.length" class="mo-trong mo-tai" role="status"><LoaderCircle :size="18" :stroke-width="2.6" class="quay" aria-hidden="true" />{{ t('tk.dangTai') }}</p>
        <p v-else-if="!coAiMoi" class="mo-trong">{{ t('moi.trong') }}</p>
        <ul v-if="ds.length" class="mo-ds">
          <li v-for="n in dong" :key="n.sid" :class="{ 'khong-moi': n.toi || n.tt === 'phong' }">
            <span class="mo-mat" :class="{ 'co-mau': !!n.mau }" :style="n.mau ? { '--m': n.mau } : undefined"><MatNguoi :mat="n.mat" /><i class="song" aria-hidden="true" /></span>
            <span class="mo-ten">
              <b>{{ n.ten || t('moi.khach', { so: tenKhach(n.sid) }) }}<CoNuoc :qg="n.qg" /><span v-if="n.toi" class="mo-ban"> · {{ t('moi.ban') }}</span></b>
              <small :class="{ loi: !!loi[n.sid] }">{{ loi[n.sid] || (n.tuChoi ? t('moi.tuChoi') : n.tt === 'phong' ? t('moi.ttPhong') : n.tt === 'choi' ? t(n.may ? 'moi.ttMay' : 'moi.ttChoi') : t('moi.ttChu')) }}</small>
            </span>
            <!-- Chính mình / người đang chơi online: KHÔNG mời được — nhãn thay cho nút -->
            <span v-if="n.toi || n.tt === 'phong'" class="mo-tc">{{ n.toi ? '' : t('moi.khongMoi') }}</span>
            <!-- Đã bấm "Để sau": phòng này không mời lại được nữa — không còn nút -->
            <span v-else-if="n.tuChoi" class="mo-tc">{{ t('moi.deSau') }}</span>
            <VachCho v-else-if="n.cho" :het="n.cho.het" :moi-den="n.cho.moiDen" :tong="tong" @xong="nhip++" />
            <button
              v-else class="thach th-xanh th-nho mo-nut" type="button"
              :disabled="dangGui === n.sid" :aria-label="t('moi.moiAria', { ten: n.ten || t('moi.khach', { so: tenKhach(n.sid) }) })"
              @click="moi(n)"
            >{{ t('moi.moi') }}</button>
          </li>
        </ul>
        <p v-if="dsAn > 0" class="mo-chu">{{ t('moi.an', { n: dsAn }) }}</p>
        <p class="mo-chu">{{ t('moi.ghiChu') }}</p>
        </template>
      </section>
    </div>
  </Teleport>
</template>

<style scoped>
/* Hộp NỔI GIỮA màn (08.12.2026, chủ dự án: "di chuyển popup cho lên chính giữa… cả bản desktop hay mobile") — trước là tấm trượt
   đáy, trên máy tính dính mép dưới cửa sổ trông như bị thụt xuống. */
.mo-phu {
  position: absolute; inset: 0; z-index: 60; background: rgba(8, 10, 24, .45); display: flex; align-items: center; justify-content: center;
  padding: calc(16px + env(safe-area-inset-top, 0px)) 12px calc(16px + env(safe-area-inset-bottom, 0px)); box-sizing: border-box;
}
.mo-bang {
  width: 100%; max-width: 520px; max-height: min(100%, 640px); display: flex; flex-direction: column; gap: 8px; box-sizing: border-box;
  padding: 12px 12px 14px; border-radius: 22px;
  background: var(--panel-solid); color: var(--fg); box-shadow: 0 12px 36px rgba(0, 0, 0, .28);
}
/* Bảng 2 tab (Mời chơi) TO RA (11.12.2026, chủ dự án gửi ảnh iPhone: "cho to ra đi, trang này bé quá") — trước chốt 640px nên màn
   điện thoại cao thừa cả khoảng trống dưới, danh sách đối thủ chỉ thấy ~4 người. Điện thoại: phủ hết chiều cao còn lại; máy to: trần 780px.
   Danh sách `.danh` trong ThachMoi là flex:1 nên tự dài theo. Phải nới cả max-height (dòng .mo-bang chốt 640px). */
.mo-bang.co-tab { height: min(100%, 780px); max-height: 100%; }
@media (max-width: 600px) { .mo-bang.co-tab { height: 100%; } }
.mo-tab { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
.mo-tab button { position: relative; min-height: 46px; padding: 3px 6px; display: grid; align-content: center; justify-items: center; line-height: 1.1; }
.mo-tab b { font: 800 14.5px var(--font-display); }
.mo-tab small { font-size: 10.5px; font-weight: 700; opacity: .75; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 100%; }
.mo-dau { display: flex; align-items: center; gap: 8px; }
.mo-dau h3 { flex: 1; margin: 0; font: 800 18px var(--font-display); }
.mo-x { width: 38px; height: 38px; display: grid; place-items: center; padding: 0; }
.mo-ds { list-style: none; margin: 0; padding: 0; display: grid; gap: 6px; overflow-y: auto; min-height: 0; }
.mo-ds li { display: flex; align-items: center; gap: 10px; padding: 7px 9px; border-radius: 14px; background: var(--panel-soft); }
.mo-mat { position: relative; flex: none; width: 34px; height: 34px; border-radius: 50%; background: var(--panel-solid); display: grid; place-items: center; font-size: 20px; line-height: 1; }
.song { position: absolute; right: -1px; bottom: -1px; width: 10px; height: 10px; border-radius: 50%; background: #3ddc6e; box-shadow: 0 0 0 2px var(--panel-soft); }
.mo-ten { flex: 1; min-width: 0; display: grid; }
.mo-ten b { font-weight: 800; font-size: 15px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.mo-ten small { font-weight: 700; font-size: 12px; color: var(--muted); }
.mo-ten small.loi { color: var(--bad); }
/* Font Kẹo như mọi nút thạch (29.11.2026, chủ dự án: nút "invite" font chữ không đúng — trước rơi về font chữ thường) */
.mo-nut { min-width: 104px; min-height: 34px; font: 800 var(--text-sm) var(--font-display); }
.khong-moi { opacity: .72; }
.khong-moi .song { background: #f0a816; }
.mo-ban { color: var(--muted); font-weight: 700; }
.mo-tc { min-width: 104px; text-align: center; font: 800 12.5px var(--font-body); color: var(--muted); white-space: nowrap; }
.mo-trong { margin: 10px 4px; color: var(--muted); font-size: var(--text-sm); line-height: 1.5; }
.mo-tai { display: flex; align-items: center; justify-content: center; gap: 8px; min-height: 64px; }
.quay { animation: mo-quay .9s linear infinite; }
@keyframes mo-quay { to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) { .quay { animation-duration: 2.5s; } }
.mo-chu { margin: 2px 4px 0; font-size: 12px; color: var(--muted); line-height: 1.45; }
/* Ô màu hồ sơ: vuông bo góc, tô đặc, phẳng — cùng kiểu mọi avatar khác (xem `.vong-mau` ở global.css) */
.mo-mat.co-mau { border-radius: 10px; background: var(--m); }
</style>
