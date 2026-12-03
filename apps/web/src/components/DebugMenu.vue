<script setup lang="ts">
import { coMay, datCoMay } from '@/lib/giao-dien-may';
import { MOC_BAC_TRI_NHO, bacTriNho } from '@mm/engine';
import { datDiemGia, diemGia } from '@/lib/tri-nho';
import { lat3dBat } from '@/lib/lat-3d-bat';
import { nhomLa, doiNhomLa } from '@/lib/thu-nghiem-la';
import { Brain, ChevronLeft, ChevronRight, CloudRain, Crown, FlaskConical, Gauge, Info, Palette, Power, RefreshCw, RotateCcw, Sparkles, Star, X } from 'lucide-vue-next';
/**
 * CÔNG CỤ CHẾ ĐỘ DEBUG — nội dung trang Debug (DebugDialog). Bật debug: chạm 7 lần vào chữ "Cài đặt" trong menu (TopBar),
 * hoặc 7 lần vào dòng phiên bản trong Luật chơi, hoặc `?debug=1`.
 *
 * LÀM LẠI 01.12.2026 (mockup duyệt https://claude.ai/artifact/272QARDH7niwF2ekab2UKg — chủ dự án: menu 5 mục "vẫn hơi rối",
 * rồi "mọi nút đều dạng nhỏ, đừng cho to quá"):
 *  1. Phiên bản + cập nhật nóng ở ĐẦU, luôn thấy.
 *  2. Khay "Đang bật trên máy này": mỗi thứ thử đang bật là một viên, bấm × tắt riêng; "Tắt hết" (= Về mặc định cũ:
 *     tắt Premium thử, ping, fps, emoji thử, skin, chủ đề, điểm giả, lật 3D) chỉ hiện khi có gì đang bật.
 *  3. "Mở nhanh": 4 nút thạch màu cỡ nhỏ — Mưa Thẻ, Chỉ số trí nhớ, Premium, Hộp đánh giá (gọi THẲNG hộp chấm sao của hệ
 *     điều hành, bỏ qua điều kiện, không ghi GA — lib/xin-danh-gia.ts `thuHopDanhGia`).
 *  4. Mục gập đặt tên theo VIỆC, icon Lucide trong vòng màu + dòng tóm tắt; mở mục này tự đóng mục kia (`name` chung).
 *  5. Nút đỏ "Tắt chế độ debug" ở cuối — App tự đưa các công tắc về mặc định (App.vue, watch debug).
 * Mọi công tắc chỉ đổi MÁY NÀY. Mọi nút cỡ NHỎ (th-nho, cao ~30–38px) — đây là trang công cụ, không phải màn chơi.
 */
import { computed, onMounted, onUnmounted, ref } from 'vue';
import { buildAgeText } from '@/lib/format';
import { apOtaNgay, banNative, kiemOta, nguonGoi, trangThaiOta } from '@/lib/ota';
import { bcp, t, td } from '@/lib/i18n';
import { skinVeMacDinh } from '@/lib/skin';
import { daMuaPremium, datPremiumThu } from '@/lib/premium';
import { CANH_TAT_CA as CANH, canh, datCanh } from '@/lib/canh';
import { datPingSo, pingSo } from '@/lib/ping-so';
import { chanDoanGa } from '@/lib/phan-tich';
import { BO_EMOJI, boEmojiHien, boEmojiThu, boEmojiVeMacDinh, datBoEmojiThu, type BoEmoji } from '@/lib/emoji';
import { BIEN_THE, TEN_BIEN_THE, type BienThe, type LoaiKetCuc } from '@/lib/ketcuc-fx';
import { moHopDanhGiaThu, thuHopDanhGia } from '@/lib/xin-danh-gia';

/** Khu "Xem thử cảnh kết ván": duyệt từng cảnh mà không phải chơi tới cuối. */
export interface XemFx { loai: LoaiKetCuc; bienThe?: BienThe; kyLuc?: boolean }

const props = defineProps<{ doNhip: boolean }>();
const emit = defineEmits<{ 'update:doNhip': [boolean]; 'xem-fx': [XemFx]; tat: []; 'mua-the': []; 'so-tri-nho': []; premium: []; 'lai-thu-thach': [] }>();

/** Cảnh kết ván theo HÀNG Thắng / Thua / Hoà (tên biến thể là tên riêng của cảnh, như trước). */
const HANG_FX = computed((): { nhan: string; loai: LoaiKetCuc; ds: { ten: string; fx: XemFx }[] }[] => [
  { nhan: t('dbg.hangThang'), loai: 'thang', ds: [
    ...BIEN_THE.thang.map((b) => ({ ten: TEN_BIEN_THE[b], fx: { loai: 'thang' as const, bienThe: b } })),
    { ten: t('fx.canh.ky-luc'), fx: { loai: 'thang', bienThe: 'phao-giay', kyLuc: true } }
  ] },
  { nhan: t('dbg.hangThua'), loai: 'thua', ds: BIEN_THE.thua.map((b) => ({ ten: TEN_BIEN_THE[b], fx: { loai: 'thua' as const, bienThe: b } })) },
  { nhan: t('fx.canh.hoa'), loai: 'hoa', ds: [{ ten: t('fx.canh.hoa'), fx: { loai: 'hoa' } }] }
]);
const soCanh = computed(() => HANG_FX.value.reduce((n, h) => n + h.ds.length, 0));

/* Gói web (`__OTA_ID__`) có thể mới hơn bản app store nhờ cập nhật nóng — hai dòng khác nhau là thường. */
const version = __APP_VERSION__;
const builtAt = __BUILD_AT__;
const otaId = __OTA_ID__;
const ago = ref(buildAgeText(Date.now() - Date.parse(__BUILD_ISO__)));
let tick: ReturnType<typeof setInterval> | undefined;
onMounted(() => { tick = setInterval(() => { ago.value = buildAgeText(Date.now() - Date.parse(__BUILD_ISO__)); }, 1000); });
onUnmounted(() => clearInterval(tick));
const native = ref<string | null>(null);
void banNative().then((v) => { native.value = v; });
/** Lần cập nhật gần nhất là bản APP (store) hay CẬP NHẬT NÓNG (kèm lúc tải). */
const nguon = ref<string | null>(null);
void nguonGoi().then((n) => {
  if (!n) return;
  if (n.loai === 'app') { nguon.value = t('ota.nguonApp'); return; }
  const d = n.luc ? new Date(n.luc) : null;
  const luc = d && !Number.isNaN(d.getTime()) ? d.toLocaleString(bcp(), { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' }) : '?';
  nguon.value = t('ota.nguonOta', { luc });
});

/** Dòng trạng thái cập nhật nóng (lib/ota.ts): kiểm / tải x% / chờ mở lại / lỗi gì. */
const chuOta = computed(() => {
  const o = trangThaiOta.value;
  return o.buoc === 'tai' ? t('ota.tai', { pct: o.pct ?? 0 })
    : o.buoc === 'loi' ? t('ota.loi', { loi: o.loi ?? '?' })
    : o.buoc === 'cuQua' ? t('ota.cuQua', { ban: o.ban ?? '?' })
    : t(`ota.${o.buoc}` as 'ota.kiem');
});
const kiemDuoc = computed(() => !['web', 'kiem', 'tai'].includes(trangThaiOta.value.buoc));

const tenBo = (b: BoEmoji): string => (b === 'may' ? t('lc.boEmojiMay') : 'Noto 3D');

/** Khay "Đang bật trên máy này" — mỗi thứ thử đang bật kèm cách tắt riêng nó. */
const dangBat = computed((): { ten: string; tat: () => void }[] => {
  const ds: { ten: string; tat: () => void }[] = [];
  if (daMuaPremium.value) ds.push({ ten: t('dbg.premiumThu'), tat: () => datPremiumThu(false) });
  if (diemGia.value !== null) ds.push({ ten: t('dbg.chiSo', { n: diemGia.value }), tat: () => datDiemGia(null) });
  if (lat3dBat.value) ds.push({ ten: t('dbg.lat3dBat'), tat: () => { lat3dBat.value = false; } });
  if (coMay.value) ds.push({ ten: t('dbg.giaoDienMay'), tat: () => datCoMay(false) });
  if (boEmojiThu.value !== null) ds.push({ ten: tenBo(boEmojiThu.value), tat: boEmojiVeMacDinh });
  if (props.doNhip) ds.push({ ten: t('dbg.nhip'), tat: () => emit('update:doNhip', false) });
  if (pingSo.value) ds.push({ ten: t('dbg.ping'), tat: () => datPingSo(false) });
  return ds;
});

const tomGiaLap = computed(() => [daMuaPremium.value ? t('dbg.premiumThu') : '', diemGia.value !== null ? t('dbg.chiSo', { n: diemGia.value }) : ''].filter(Boolean).join(' · ') || t('dbg.tat'));
const tomGiaoDien = computed(() => [lat3dBat.value ? t('dbg.lat3dBat') : '', boEmojiThu.value !== null ? tenBo(boEmojiThu.value) : ''].filter(Boolean).join(' · ') || td(`pm.nen.${canh.value}`));
const tomDo = computed(() => [props.doNhip ? t('dbg.nhip') : '', pingSo.value ? t('dbg.ping') : ''].filter(Boolean).join(' · ') || t('dbg.tat'));

/** Nút "Hộp đánh giá": báo lại một dòng — app không biết hộp có thật sự hiện hay không. */
/** Menu con đang mở (null = trang Debug chính). */
const trang = ref<'giaLap' | 'fx' | 'gd' | 'do' | 'ct' | null>(null);
const hopTB = ref('');
async function thuHop(): Promise<void> {
  hopTB.value = (await thuHopDanhGia()) === 'da-goi' ? t('dbg.hopDaGoi') : t('dbg.hopKhongCo');
}

function veMacDinh(): void {
  datPremiumThu(false);
  datPingSo(false);
  boEmojiVeMacDinh();
  skinVeMacDinh();
  datCanh('goc');
  datDiemGia(null);
  lat3dBat.value = false;
  datCoMay(false);
  emit('update:doNhip', false);
}
</script>

<template>
  <div class="dbg" role="group" :aria-label="t('tb.debug')">
    <!-- 1. PHIÊN BẢN + CẬP NHẬT NÓNG -->
    <template v-if="!trang">
    <div class="dbg-ota" :class="trangThaiOta.buoc" role="status">
      <i aria-hidden="true" />
      <span class="dbg-ota-chu">
        <span><b>v{{ version }}</b> · {{ t('ota.tieuDe') }}: {{ chuOta }}</span>
        <small v-if="native || nguon">{{ [native ? t('lc.banApp', { ban: native }) : '', nguon ?? ''].filter(Boolean).join(' · ') }}</small>
      </span>
      <button v-if="trangThaiOta.buoc === 'choMoLai'" class="thach th-nho th-xanh" type="button" @click="apOtaNgay()">{{ t('ota.apNgay') }}</button>
      <button v-else-if="kiemDuoc" class="thach th-nho dbg-ic-nut" type="button" @click="kiemOta()"><RefreshCw :size="14" :stroke-width="2.6" aria-hidden="true" />{{ t('ota.kiemLai') }}</button>
    </div>

    <!-- 2. ĐANG BẬT TRÊN MÁY NÀY -->
    <div class="dbg-bat" :class="{ co: dangBat.length > 0 }">
      <div class="dbg-bat-dau">
        <span>{{ t('dbg.dangBat') }}</span>
        <button v-if="dangBat.length" class="thach th-nho dbg-tat-het" type="button" @click="veMacDinh">{{ t('dbg.tatHet') }}</button>
      </div>
      <div v-if="dangBat.length" class="dbg-vien">
        <button v-for="v in dangBat" :key="v.ten" data-phang class="dbg-chip" type="button" :aria-label="t('dbg.tatMuc', { ten: v.ten })" @click="v.tat()">
          {{ v.ten }}<span aria-hidden="true"><X :size="12" :stroke-width="3" /></span>
        </button>
      </div>
      <p v-else class="dbg-trong">{{ t('dbg.khongBat') }}</p>
    </div>

    <!-- 3. MỞ NHANH -->
    <p class="dbg-nho">{{ t('dbg.moNhanh') }}</p>
    <div class="dbg-mo">
      <button class="thach th-nho th-troi" type="button" @click="emit('mua-the')"><CloudRain :size="18" :stroke-width="2.4" aria-hidden="true" /><span>{{ t('mt.ten') }}</span></button>
      <button class="thach th-nho th-tim" type="button" @click="emit('so-tri-nho')"><Brain :size="18" :stroke-width="2.4" aria-hidden="true" /><span>{{ t('tn.ten') }}</span></button>
      <!-- BẢNG PREMIUM (25.11.2026) — chỉ có cửa vào ở đây cho tới khi bán thật -->
      <button class="thach th-nho th-cam" type="button" @click="emit('premium')"><Crown :size="18" :stroke-width="2.4" aria-hidden="true" /><span>{{ t('tp.premium') }}</span></button>
      <!-- Hộp lời nhắn mới (02.12.2026) — mở ngay, không điều kiện, không ăn lượt, không gửi thống kê -->
      <button class="thach th-nho th-do dbg-hop" type="button" @click="moHopDanhGiaThu()"><Star :size="18" :stroke-width="2.4" aria-hidden="true" /><span>{{ t('dbg.hopDanhGia') }}</span></button>
      <button class="thach th-nho dbg-hop-ht" type="button" @click="thuHop"><Star :size="18" :stroke-width="2.4" aria-hidden="true" /><span>{{ t('dbg.hopHeThong') }}</span></button>
      <!-- Xoá lượt thử thách hôm nay để chơi lại từ cửa 1 (bậc chốt lại theo Chỉ số / điểm giả hiện tại) -->
      <button class="thach th-nho th-xanh" type="button" @click="emit('lai-thu-thach')"><RotateCcw :size="18" :stroke-width="2.4" aria-hidden="true" /><span>{{ t('dbg.laiThuThach') }}</span></button>
    </div>
    <p v-if="hopTB" class="dbg-tb" role="status">{{ hopTB }}</p>
    </template>

    <!-- 4. MENU CON (03.12.2026, chủ dự án: "bấm vào là vào menu con chứ ko phải mở ra như hiện tại"): bấm một nhóm là
         cả trang chỉ còn nhóm đó, dòng tiêu đề thành nút quay lại (‹). Trước đây là <details> mở xổ tại chỗ. -->
    <section v-if="!trang || trang === 'giaLap'" class="dbg-nhom" :class="{ mo: trang === 'giaLap' }">
      <button data-phang class="dbg-dau" type="button" :aria-expanded="trang === 'giaLap'" @click="trang = trang === 'giaLap' ? null : 'giaLap'"><span class="vong hong" aria-hidden="true"><FlaskConical :size="15" :stroke-width="2.4" /></span><span class="ten"><b>{{ t('dbg.nhomGiaLap') }}</b><small>{{ tomGiaLap }}</small></span><component :is="trang === 'giaLap' ? ChevronLeft : ChevronRight" class="mui" :size="18" :stroke-width="2.8" aria-hidden="true" /></button>
      <div v-if="trang === 'giaLap'" class="dbg-than">
        <button data-phang class="dbg-cong" type="button" role="menuitemcheckbox" :aria-checked="daMuaPremium" @click="datPremiumThu(!daMuaPremium)">
          <span>{{ t('lc.premiumThu') }}</span><i class="sw" :class="{ bat: daMuaPremium }" aria-hidden="true" />
        </button>
        <!-- ĐIỂM CHỈ SỐ TRÍ NHỚ GIẢ (29.11.2026) — soi huy hiệu / thang bậc / nút trang chủ từng bậc mà không phải chơi -->
        <p class="dbg-dong-ten">{{ t('tn.ten') }}<b class="dbg-gia">{{ diemGia ?? '—' }}</b></p>
        <div class="dbg-luoi nam">
          <button v-for="(m, b) in MOC_BAC_TRI_NHO" :key="b" class="thach th-nho th-chon" type="button" :aria-pressed="diemGia !== null && bacTriNho(diemGia) === b" @click="datDiemGia(m + 100)">{{ td(`tn.bac.${b}`) }}</button>
        </div>
        <div class="dbg-keo">
          <input type="range" min="0" max="1000" step="1" :value="diemGia ?? 500" :aria-label="t('tn.ten')" @input="datDiemGia(Number(($event.target as HTMLInputElement).value))">
          <button class="thach th-nho" type="button" :disabled="diemGia === null" @click="datDiemGia(null)">{{ t('dbg.dungDiemThat') }}</button>
        </div>
      </div>
    </section>

    <section v-if="!trang || trang === 'fx'" class="dbg-nhom" :class="{ mo: trang === 'fx' }">
      <button data-phang class="dbg-dau" type="button" :aria-expanded="trang === 'fx'" @click="trang = trang === 'fx' ? null : 'fx'"><span class="vong ngoc" aria-hidden="true"><Sparkles :size="15" :stroke-width="2.4" /></span><span class="ten"><b>{{ t('dbg.nhomFx') }}</b><small>{{ t('dbg.fxTom', { n: soCanh }) }}</small></span><component :is="trang === 'fx' ? ChevronLeft : ChevronRight" class="mui" :size="18" :stroke-width="2.8" aria-hidden="true" /></button>
      <div v-if="trang === 'fx'" class="dbg-than">
        <div v-for="h in HANG_FX" :key="h.loai" class="dbg-hang">
          <span class="dbg-hang-nhan" :class="h.loai">{{ h.nhan }}</span>
          <div class="dbg-hang-nut">
            <button v-for="x in h.ds" :key="x.ten" class="thach th-nho" type="button" @click="emit('xem-fx', x.fx)">{{ x.ten }}</button>
          </div>
        </div>
      </div>
    </section>

    <section v-if="!trang || trang === 'gd'" class="dbg-nhom" :class="{ mo: trang === 'gd' }">
      <button data-phang class="dbg-dau" type="button" :aria-expanded="trang === 'gd'" @click="trang = trang === 'gd' ? null : 'gd'"><span class="vong tim" aria-hidden="true"><Palette :size="15" :stroke-width="2.4" /></span><span class="ten"><b>{{ t('dbg.nhomGd') }}</b><small>{{ tomGiaoDien }}</small></span><component :is="trang === 'gd' ? ChevronLeft : ChevronRight" class="mui" :size="18" :stroke-width="2.8" aria-hidden="true" /></button>
      <div v-if="trang === 'gd'" class="dbg-than">
        <!-- LẬT 3D (THỬ, 30.11.2026): lá đang lật vẽ bằng three.js (lib/lat-3d) — chỉ trong debug -->
        <button data-phang class="dbg-cong" type="button" role="menuitemcheckbox" :aria-checked="lat3dBat" @click="lat3dBat = !lat3dBat">
          <span>{{ t('dbg.lat3d') }}</span><i class="sw" :class="{ bat: lat3dBat }" aria-hidden="true" />
        </button>
        <!-- THỬ NGHIỆM A/B KIỂU LÁ (02.12.2026, lib/thu-nghiem-la): bật = nhóm A "thạch nhạt", tắt = lá cũ — ghi đè phép chia của máy này -->
        <button data-phang class="dbg-cong dbg-la" type="button" role="menuitemcheckbox" :aria-checked="nhomLa === 'thach'" @click="doiNhomLa">
          <span>{{ t('dbg.laThach') }}</span><i class="sw" :class="{ bat: nhomLa === 'thach' }" aria-hidden="true" />
        </button>
        <!-- GIAO DIỆN MÁY TÍNH (03.12.2026, lib/giao-dien-may): khung bao quanh + thanh trái, chỉ có tác dụng khi cửa sổ ≥ 1100px và dùng chuột -->
        <button data-phang class="dbg-cong" type="button" role="menuitemcheckbox" :aria-checked="coMay" @click="datCoMay(!coMay)">
          <span>{{ t('dbg.giaoDienMay') }}</span><i class="sw" :class="{ bat: coMay }" aria-hidden="true" />
        </button>
        <p class="dbg-dong-ten">{{ t('dbg.boEmoji') }}</p>
        <div class="dbg-luoi">
          <button v-for="b in BO_EMOJI" :key="b" class="thach th-nho th-chon" type="button" :aria-pressed="boEmojiHien() === b" @click="datBoEmojiThu(b)">{{ tenBo(b) }}</button>
        </div>
        <!-- HÌNH NỀN PREMIUM (lib/canh.ts) — chỉ có tác dụng với skin Kẹo -->
        <p class="dbg-dong-ten">{{ t('pm.l.nen') }}</p>
        <div class="dbg-luoi ba">
          <button v-for="c in CANH" :key="c" class="thach th-nho th-chon" type="button" :aria-pressed="canh === c" @click="datCanh(c)">{{ td(`pm.nen.${c}`) }}</button>
        </div>
      </div>
    </section>

    <section v-if="!trang || trang === 'do'" class="dbg-nhom" :class="{ mo: trang === 'do' }">
      <button data-phang class="dbg-dau" type="button" :aria-expanded="trang === 'do'" @click="trang = trang === 'do' ? null : 'do'"><span class="vong cam" aria-hidden="true"><Gauge :size="15" :stroke-width="2.4" /></span><span class="ten"><b>{{ t('dbg.nhomHieuNang') }}</b><small>{{ tomDo }}</small></span><component :is="trang === 'do' ? ChevronLeft : ChevronRight" class="mui" :size="18" :stroke-width="2.8" aria-hidden="true" /></button>
      <div v-if="trang === 'do'" class="dbg-than">
        <button data-phang class="dbg-cong" type="button" role="menuitemcheckbox" :aria-checked="props.doNhip" @click="emit('update:doNhip', !props.doNhip)">
          <span>{{ t('lc.doNhip') }}</span><i class="sw" :class="{ bat: props.doNhip }" aria-hidden="true" />
        </button>
        <button data-phang class="dbg-cong" type="button" role="menuitemcheckbox" :aria-checked="pingSo" @click="datPingSo(!pingSo)">
          <span>{{ t('lc.pingSo') }}</span><i class="sw" :class="{ bat: pingSo }" aria-hidden="true" />
        </button>
      </div>
    </section>

    <section v-if="!trang || trang === 'ct'" class="dbg-nhom" :class="{ mo: trang === 'ct' }">
      <button data-phang class="dbg-dau" type="button" :aria-expanded="trang === 'ct'" @click="trang = trang === 'ct' ? null : 'ct'"><span class="vong troi" aria-hidden="true"><Info :size="15" :stroke-width="2.4" /></span><span class="ten"><b>{{ t('dbg.chiTiet') }}</b><small>{{ builtAt }} ({{ ago }})</small></span><component :is="trang === 'ct' ? ChevronLeft : ChevronRight" class="mui" :size="18" :stroke-width="2.8" aria-hidden="true" /></button>
      <div v-if="trang === 'ct'" class="dbg-than">
        <p class="dbg-ban">
          <b>v{{ version }}</b> · {{ builtAt }} <span>({{ ago }})</span>
          <template v-if="native"><br>{{ t('lc.banApp', { ban: native }) }}</template>
          <template v-if="nguon"><br><b>{{ nguon }}</b></template>
          <br><span class="ota">{{ otaId }}</span>
          <template v-if="trangThaiOta.id && trangThaiOta.buoc !== 'moiNhat'"><br><span class="ota">{{ trangThaiOta.id }}</span></template>
          <!-- Chẩn đoán GA (15.11.2026): `call` > 0 mà `net` = 0 là sự kiện không rời máy -->
          <br><span class="ota">{{ chanDoanGa() }}</span>
        </p>
      </div>
    </section>

    <!-- 5. TẮT DEBUG -->
    <template v-if="!trang">
    <button class="thach th-nho th-do dbg-tat" type="button" @click="emit('tat')"><Power :size="16" :stroke-width="2.6" aria-hidden="true" />{{ t('dbg.tatDebug') }}</button>
    <p class="dbg-ghi">{{ t('dbg.tatDebugGhi') }}</p>
    </template>
  </div>
</template>

<style scoped>
/* Trang công cụ theo ngôn ngữ THẠCH của Kẹo, MỌI NÚT CỠ NHỎ (chủ dự án 01.12.2026: "đừng cho to quá"). */
.dbg { display: flex; flex-direction: column; gap: 8px; padding: 2px 2px 6px; }
.dbg .thach { min-height: 30px; padding: 2px 10px; border-radius: 10px; font-size: 12.5px; font-weight: 800; line-height: 1.15; white-space: normal; }

/* 1. phiên bản + cập nhật nóng */
.dbg-ota { display: flex; align-items: center; gap: 8px; padding: 8px 8px 8px 12px; border-radius: 14px; background: var(--panel-soft); border: 1px solid var(--line); font-size: 13px; font-weight: 700; color: var(--fg); }
.dbg-ota > i { flex: none; width: 9px; height: 9px; border-radius: 50%; background: var(--muted); }
.dbg-ota.tai > i, .dbg-ota.choMoLai > i { background: var(--accent); }
.dbg-ota.loi > i, .dbg-ota.cuQua > i { background: var(--bad); }
.dbg-ota.moiNhat > i { background: var(--ok); }
.dbg-ota-chu { flex: 1; min-width: 0; display: flex; flex-direction: column; line-height: 1.3; }
.dbg-ota-chu b { font-variant-numeric: tabular-nums; }
.dbg-ota-chu small { font-size: 11.5px; font-weight: 600; color: var(--muted); }
.dbg-ota .thach { flex: none; }
.dbg-ic-nut { display: inline-flex; align-items: center; gap: 5px; }

/* 2. đang bật */
.dbg-bat { display: flex; flex-direction: column; gap: 8px; padding: 10px 12px; border-radius: 14px; border: 2px dashed var(--line); }
.dbg-bat.co { border-color: color-mix(in srgb, var(--bad) 45%, transparent); background: color-mix(in srgb, var(--bad) 7%, transparent); }
.dbg-bat-dau { display: flex; align-items: center; gap: 8px; min-height: 28px; }
.dbg-bat-dau > span { flex: 1; font-size: 11.5px; font-weight: 900; letter-spacing: .06em; text-transform: uppercase; color: var(--muted); }
.dbg-tat-het.thach { min-height: 28px; }
.dbg-vien { display: flex; flex-wrap: wrap; gap: 6px; }
.dbg-chip { display: inline-flex; align-items: center; gap: 6px; height: 28px; padding: 0 4px 0 10px; border: 0; border-radius: 999px; background: #e8456a; color: #fff; font: inherit; font-size: 12.5px; font-weight: 800; cursor: pointer; }
.dbg-chip > span { width: 20px; height: 20px; display: grid; place-items: center; border-radius: 50%; background: rgba(255, 255, 255, .28); }
.dbg-trong { margin: 0; font-size: 13px; font-weight: 600; line-height: 1.4; color: var(--muted); }

/* 3. mở nhanh */
.dbg-nho { margin: 4px 2px 0; font-size: 11.5px; font-weight: 900; letter-spacing: .06em; text-transform: uppercase; color: var(--muted); }
.dbg-mo { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
.dbg-mo .thach { min-height: 38px; display: flex; align-items: center; gap: 8px; padding: 2px 10px; border-radius: 12px; text-align: start; font-size: 13px; }
.dbg-mo .thach > span { flex: 1; min-width: 0; }
.dbg-mo .thach > svg { flex: none; }
.dbg-tb { margin: 0; padding: 8px 10px; border-radius: 12px; background: var(--panel-soft); font-size: 12.5px; font-weight: 700; line-height: 1.4; color: var(--fg); }

/* 4. mục gập */
.dbg-nhom { border-radius: 14px; background: var(--panel-soft); border: 1px solid var(--line); overflow: hidden; }
.dbg-nhom > .dbg-dau { width: 100%; border: 0; background: none; color: inherit; font: inherit; text-align: start; display: flex; align-items: center; gap: 10px; min-height: 44px; padding: 0 10px; cursor: pointer; }
.dbg-nhom.mo { border: 0; background: none; }
.dbg-nhom.mo > .dbg-dau { padding-inline: 2px; }
.dbg-nhom.mo > .dbg-dau .mui { order: -1; }
.dbg-nhom.mo > .dbg-than { padding-inline: 0; }
.vong { flex: none; width: 26px; height: 26px; display: grid; place-items: center; border-radius: 50%; }
.vong.hong { background: color-mix(in srgb, #f7577f 18%, transparent); color: #cf3560; }
.vong.ngoc { background: color-mix(in srgb, #1aa697 18%, transparent); color: #0f7a6e; }
.vong.tim { background: color-mix(in srgb, #8f55ec 18%, transparent); color: #6c38c6; }
.vong.cam { background: color-mix(in srgb, #f7800e 18%, transparent); color: #b35400; }
.vong.troi { background: color-mix(in srgb, #2aa3ea 18%, transparent); color: #1068a8; }
.dbg-nhom .ten { flex: 1; min-width: 0; display: flex; flex-direction: column; line-height: 1.2; }
.dbg-nhom .ten b { font-size: 14px; font-weight: 800; }
.dbg-nhom .ten small { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 11.5px; font-weight: 700; color: var(--muted); }
.dbg-nhom .mui { flex: none; color: var(--muted); transition: transform .15s; }
.dbg-than { display: flex; flex-direction: column; gap: 6px; padding: 0 12px 12px; }

.dbg-cong {
  display: flex; align-items: center; justify-content: space-between; gap: 10px; min-height: 38px;
  padding: 0 2px; border: 0; border-top: 1px solid var(--line); background: none; color: var(--fg);
  font: inherit; font-size: 13.5px; font-weight: 700; text-align: start; white-space: normal; cursor: pointer;
}
.dbg-than > .dbg-cong:first-child { border-top: 0; }
.sw { position: relative; flex: 0 0 auto; width: 36px; height: 20px; border-radius: 999px; background: var(--line); }
.sw::after { content: ''; position: absolute; top: 3px; left: 3px; width: 14px; height: 14px; border-radius: 50%; background: #fff; box-shadow: 0 1px 3px rgba(0, 0, 0, .3); }
.sw.bat { background: var(--nhan-nen); }
.sw.bat::after { left: 19px; }

.dbg-dong-ten { display: flex; align-items: baseline; gap: 8px; margin: 6px 0 0; font-size: 13.5px; font-weight: 700; color: var(--fg); }
.dbg-gia { margin-inline-start: auto; font: 900 16px var(--font-display); color: var(--accent); }
.dbg-luoi { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px; }
.dbg-luoi.ba { grid-template-columns: repeat(3, minmax(0, 1fr)); }
.dbg-luoi.nam { grid-template-columns: repeat(5, minmax(0, 1fr)); }
.dbg-luoi.nam .thach { padding-inline: 2px; font-size: 11px; line-height: 1.1; }
.dbg-keo { display: flex; align-items: center; gap: 8px; margin-top: 4px; }
.dbg-keo input { flex: 1; min-width: 0; accent-color: var(--accent); }
.dbg-keo .thach { flex: none; }

.dbg-hang { display: flex; flex-direction: column; gap: 6px; margin-top: 2px; }
.dbg-hang-nhan { font-size: 11.5px; font-weight: 900; letter-spacing: .06em; text-transform: uppercase; }
.dbg-hang-nhan.thang { color: var(--ok); }
.dbg-hang-nhan.thua { color: var(--bad); }
.dbg-hang-nhan.hoa { color: var(--muted); }
.dbg-hang-nut { display: flex; flex-wrap: wrap; gap: 6px; }

.dbg-ban { margin: 0; font-size: 12.5px; line-height: 1.5; color: var(--muted); user-select: text; -webkit-user-select: text; }
.dbg-ban b { color: var(--fg); font-variant-numeric: tabular-nums; }
.ota { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 10.5px; word-break: break-all; }

/* 5. tắt debug */
.dbg .dbg-tat { min-height: 38px; margin-top: 4px; display: flex; align-items: center; justify-content: center; gap: 8px; border-radius: 12px; font-size: 14px; }
.dbg-ghi { margin: 0; text-align: center; font-size: 11.5px; font-weight: 600; color: var(--muted); }

</style>

<style>
/* KHÔNG scoped: `:global(x) .y` trong khối scoped của Vue NUỐT phần `.y` (ra luật trần `x {…}` — màu vòng tối từng thành
   màu chữ của cả trang). Luật theo màn tối / RTL đặt ở đây, luôn bắt đầu bằng `.dbg`. */
:root[data-theme='dark'] .dbg .vong.hong { color: #ff9cb2; }
:root[data-theme='dark'] .dbg .vong.ngoc { color: #86eedf; }
:root[data-theme='dark'] .dbg .vong.tim { color: #d9b8ff; }
:root[data-theme='dark'] .dbg .vong.cam { color: #ffc78a; }
:root[data-theme='dark'] .dbg .vong.troi { color: #9fe3ff; }
[dir='rtl'] .dbg .sw::after { left: auto; right: 3px; }
[dir='rtl'] .dbg .sw.bat::after { left: auto; right: 19px; }
[dir='rtl'] .dbg .dbg-nhom .mui { transform: scaleX(-1); }
</style>
