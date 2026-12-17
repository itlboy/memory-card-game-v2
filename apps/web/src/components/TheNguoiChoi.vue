<script setup lang="ts">
/**
 * THẺ NGƯỜI CHƠI (10.12.2026, mockup duyệt https://claude.ai/artifact/TGJ5WN8tKtpGwDodP9Q2y5 — chủ dự án: "bấm vào user sẽ hiện các
 * thông tin lên và có nút thách đấu", popup GIỮA màn, 4 cấp thẻ). Mở khi bấm một dòng bảng xếp hạng (chỉ khi DEBUG):
 * hạng tuần · hạng mọi lúc · tổng xu · tỉ lệ thắng, đối đầu thách đấu 30 ngày, 4 cấp THACH.SO_THE, nút Thách đấu (chơi ván
 * mình trước, họ có 7 ngày), và "Mời chơi ngay" nếu họ đang rảnh online (lời mời vào phòng như nút Thách cũ).
 */
import { computed, nextTick, onMounted, ref } from 'vue';
import { useBackCloser } from '@/composables/useBackGuard';
import { Map as BanDo, Star, Swords, UserPlus, X } from 'lucide-vue-next';
import { CAMPAIGN_LEVELS, CHAPTERS, THACH } from '@mm/engine';
import { SAO_CD_TOI_DA, store } from '@/lib/storage';
import { daCo, dsHien } from '@/lib/achievements';
import { t, td } from '@/lib/i18n';
import { num } from '@/lib/format';
import { sfx } from '@/lib/audio';
import { dangDebug } from '@/lib/debug';
import { conLuot, DAU_THACH, taiHop, theNguoi, theNguoiCo, type TheNguoi } from '@/lib/thach-dau';
import type { DongBxh } from '@/lib/taikhoan';
import MatBot from './MatBot.vue';
import CoNuoc from './CoNuoc.vue';
import DauDebug from './DauDebug.vue';

const props = defineProps<{ d: DongBxh; ten: string; xu: number; moiDuoc: boolean; daMoi: boolean; hangBiet?: { hang: number; loai: 'tat' | 'tuan' } | null;
  /** Mở từ avatar ngoài bảng xếp hạng (16.12.2026): dòng không có sẵn số → chờ máy chủ, không bày "0" / "Offline" sai. */
  thieuSo?: boolean;
  /** Đang ở phòng / trong ván: chỉ xem, không nút Thách đấu (bấm là bỏ phòng). */
  chiXem?: boolean }>();
const emit = defineEmits<{ close: []; thach: [soThe: number]; moi: [] }>();
/** Back (Android / vuốt lùi / nút lùi trình duyệt) đóng THẺ, không đóng cả bảng xếp hạng về trang chủ (13.12.2026, chủ dự án). */
useBackCloser(props.thieuSo ? 99 : 36, () => true, () => emit('close'));

// Có sẵn trong bộ nhớ (vừa mở / vừa nạp trước) → hiện ngay, không qua trạng thái tải
const the = ref<TheNguoi | null | 'tai'>(props.d.tk ? theNguoiCo(props.d.tk) ?? 'tai' : null);
const soThe = ref<number>(THACH.SO_THE[0]);
const dongBtn = ref<HTMLButtonElement | null>(null);
onMounted(async () => {
  void nextTick(() => dongBtn.value?.focus({ preventScroll: true }));
  void taiHop();
  if (props.d.tk) { const r = await theNguoi(props.d.tk); if (r || the.value === 'tai') the.value = r; }
});

const hs = computed(() => (the.value && the.value !== 'tai' ? the.value.hoSo : null));
const doi = computed(() => (the.value && the.value !== 'tai' ? the.value.doi : null));
const day = computed(() => !!(the.value && the.value !== 'tai' && the.value.day));
const toi = computed(() => !!props.d.toi);
const ty = computed(() => {
  if (props.thieuSo && !hs.value) return null;
  const w = hs.value?.wins ?? props.d.wins, m = hs.value?.matches ?? props.d.matches;
  return m > 0 ? Math.round((w / m) * 100) : null;
});
const ra = (h: number | null | undefined): string => (h ? `#${num(h)}` : '–');
const dangTai = computed(() => the.value === 'tai');
const choSo = computed(() => !!props.thieuSo && dangTai.value);
/** Hạng tuần / mọi lúc: số máy chủ, chưa về thì lấy hạng của dòng vừa bấm ở bảng đang xem (nếu đúng bảng đó). */
const hangTuan = computed(() => hs.value?.hangTuan ?? (props.hangBiet?.loai === 'tuan' ? props.hangBiet.hang : undefined));
const hangTat = computed(() => hs.value?.hangTat ?? (props.hangBiet?.loai === 'tat' ? props.hangBiet.hang : undefined));

/**
 * DẢI CHIẾN DỊCH (14.12.2026, mockup B duyệt https://claude.ai/artifact/YHUERk5DuNGwcvbvR2sVKx): màn cao nhất đã qua do máy
 * tự báo. Ghi số màn ĐÃ QUA ("Đã qua 89/90"), không phải màn đang chơi — "Màn 90/90" từng bị hiểu nhầm là xong hết (17.12.2026). Thẻ của mình đọc thẳng máy này; người khác chờ máy chủ (app cũ / chưa báo = "–"). Dải luôn giữ chỗ (không giật cao).
 */
const manCd = computed<number | null | undefined>(() => (toi.value ? store.manCdDaQua() : dangTai.value ? undefined : hs.value?.manCd ?? null));
const phaDao = computed(() => (manCd.value ?? 0) >= CAMPAIGN_LEVELS);
const chang = computed(() => {
  const m = manCd.value;
  if (!m || m >= CAMPAIGN_LEVELS) return null;   // phá đảo: chữ "Phá đảo 90/90" dài, bỏ tên chặng cho khỏi cắt
  const id = Math.min(CAMPAIGN_LEVELS, m + 1);
  return CHAPTERS.find((c) => id >= c.from && id <= c.to)?.id ?? null;
});
/** Tổng sao chiến dịch (15.12.2026, chủ dự án: "trong popup cũng cho thêm số sao để người dùng hiểu"): dòng bảng có sẵn → hiện ngay. */
const saoCd = computed<number>(() => (toi.value ? store.saoCd() : hs.value?.saoCd ?? props.d.sao ?? 0));
/** Số danh hiệu (15.12.2026) — cạnh tổng sao. Thẻ của mình: đúng con số ô danh hiệu trên thanh trên. */
const soDh = computed<number>(() => (toi.value ? dsHien.value.filter((x) => daCo.value.includes(x.id)).length : hs.value?.dhCd ?? props.d.dh ?? 0));
const phanTram = computed(() => Math.round(((manCd.value ?? 0) / CAMPAIGN_LEVELS) * 100));

/** Lý do không thách được (null = được). */
const chan = computed<string | null>(() => {
  if (!props.d.tk) return t('tnc.chuaCoMa');
  if (day.value) return t('thd.dayHop', { n: THACH.CHO_TOI_DA });
  if (conLuot.value <= 0 && !dangDebug.value) return t('thd.hetLuotMoi');   // debug: không hạn lượt
  if (props.xu < THACH.CUOC[0]!) return t('thd.khongDuXu');
  return null;
});
function thach(): void {
  if (chan.value || the.value === 'tai') return;
  sfx.select();
  emit('thach', soThe.value);
}
</script>

<template>
  <!-- Chạm ra ngoài là ĐÓNG NGAY lúc chạm, không chờ nhấc tay (15.12.2026, chủ dự án) — bảng chặn cú nhả tay mở nhầm dòng dưới -->
  <div class="tnc-nen" @pointerdown.self="emit('close')" @keydown.esc.stop="emit('close')">
    <div class="tnc" role="dialog" aria-modal="true" :aria-label="ten">
      <div class="dau">
        <span class="av" :class="{ 'vong-mau': !!d.mau }" :style="d.mau ? { '--m': d.mau } : undefined"><MatBot :mat="d.mat ?? '🙂'" /></span>
        <span class="tt">
          <b><span class="chu-ten">{{ ten }}</span><CoNuoc :qg="d.qg" /></b>
          <small v-if="toi || d.ol || !thieuSo"><i class="dot" :class="{ on: !!d.ol, ban: d.ol?.ban }" />{{ toi ? t('tnc.ban') : d.ol ? (d.ol.ban ? t('tnc.dangChoi') : t('tnc.dangOnline')) : t('tnc.offline') }}</small>
        </span>
        <button ref="dongBtn" class="btn thach th-nho dong" type="button" :aria-label="t('dhd.dong')" @click="emit('close')"><X :size="20" /></button>
      </div>

      <!-- Đang tải (12.12.2026, chủ dự án: "nên hiện biểu hiện gì đó thể hiện đang load"): ô chưa có số → vạch sáng chạy -->
      <div class="so4" :aria-busy="dangTai">
        <span class="o thach th-nho"><b v-if="hangTuan || !dangTai">{{ ra(hangTuan) }}</b><i v-else class="vach" aria-hidden="true" /><small>{{ t('tnc.hangTuan') }}</small></span>
        <span class="o thach th-nho"><b v-if="hangTat || !dangTai">{{ ra(hangTat) }}</b><i v-else class="vach" aria-hidden="true" /><small>{{ t('tnc.moiLuc') }}</small></span>
        <span class="o thach th-nho"><i v-if="choSo" class="vach" aria-hidden="true" /><b v-else :class="{ dai: (hs?.totalScore ?? d.totalScore) >= 1e6 }">{{ thieuSo && !hs ? '–' : num(hs?.totalScore ?? d.totalScore) }}</b><small>{{ t('tnc.tongXu') }}</small></span>
        <span class="o thach th-nho"><i v-if="choSo" class="vach" aria-hidden="true" /><b v-else>{{ ty === null ? '–' : `${ty}%` }}</b><small>{{ t('tnc.thang', { w: hs?.wins ?? d.wins, m: hs?.matches ?? d.matches }) }}</small></span>
      </div>

      <div class="cdh thach th-nho" :aria-busy="manCd === undefined">
        <span class="vg" aria-hidden="true"><BanDo :size="17" :stroke-width="2.4" /></span>
        <span class="nd">
          <span class="tr">
            <span class="cl">{{ t('tnc.chienDich') }}<template v-if="chang"> · {{ td(`cd.chang.${chang}`) }}</template></span>
            <i v-if="manCd === undefined" class="vach" aria-hidden="true" />
            <b v-else-if="phaDao">{{ t('tnc.phaDao') }} {{ CAMPAIGN_LEVELS }}/{{ CAMPAIGN_LEVELS }}</b>
            <b v-else-if="manCd !== null">{{ t('tnc.manCd', { n: manCd, t: CAMPAIGN_LEVELS }) }}</b>
            <b v-else>–</b>
          </span>
          <span class="bar"><i :style="{ width: `${phanTram}%` }" /></span>
          <span class="sao-l"><span class="o-l"><Star :size="12" :stroke-width="2.2" aria-hidden="true" />{{ t('tnc.saoCd', { n: num(saoCd), t: SAO_CD_TOI_DA }) }}</span><span v-if="soDh" class="o-l"><i class="la-mini" aria-hidden="true"><i /></i>{{ t('tnc.soDh', { n: num(soDh) }) }}</span></span>
        </span>
      </div>

      <template v-if="!toi">
        <div v-if="dangTai" class="doi cho" aria-hidden="true"><i class="vach dai" /></div>
        <!-- Dòng đối đầu LUÔN giữ chỗ (12.12.2026, chủ dự án: "popup bị thay đổi chiều cao sau khi load xong") -->
        <div v-else-if="doi && doi.thang + doi.thua > 0" class="doi">
          <Swords :size="16" /><span>{{ t('tnc.doiDau') }}</span>
          <span class="ty">{{ t('tnc.ban') }} <b class="xanh">{{ doi.thang }}</b> – <b class="do">{{ doi.thua }}</b></span>
        </div>
        <div v-else class="doi trong"><Swords :size="16" /><span>{{ t('tnc.chuaDau') }}</span></div>

        <template v-if="!chiXem">
        <div class="cap" role="radiogroup" :aria-label="t('menu.soThe')">
          <button v-for="n in THACH.SO_THE" :key="n" class="thach th-nho th-chon" type="button" role="radio" :aria-checked="soThe === n" @click="sfx.select(); soThe = n">
            <b>{{ td(`thd.cap.${n}`) }}</b><span>{{ t('thd.nThe', { n }) }}</span>
          </button>
        </div>

        <button class="btn-primary thach th-tim nut" :class="{ 'co-dau-debug': DAU_THACH }" type="button" :disabled="!!chan || the === 'tai'" @click="thach">
          <Swords :size="20" />
          <template v-if="chan">{{ chan }}</template>
          <template v-else>{{ t('tnc.thachDau') }}</template>
          <DauDebug v-if="DAU_THACH" />
        </button>
        <button v-if="moiDuoc" class="thach th-vang nut phu" type="button" :disabled="daMoi" @click="sfx.select(); emit('moi')">
          <UserPlus :size="18" /> {{ t('tnc.moiNgay') }}
        </button>
        <p class="ghi">{{ t('tnc.ghiChu', { n: soThe, c: conLuot, m: THACH.LAN_NGAY }) }}</p>
        </template>
      </template>
    </div>
  </div>
</template>

<style scoped>
.tnc-nen {
  position: fixed; inset: 0; z-index: 60; display: grid; place-items: center; background: rgba(8, 12, 30, .45);
  padding: calc(18px + env(safe-area-inset-top, 0px)) calc(18px + env(safe-area-inset-right, 0px)) calc(18px + env(safe-area-inset-bottom, 0px)) calc(18px + env(safe-area-inset-left, 0px));
}
.tnc {
  width: min(360px, 100%); max-height: 100%; overflow-y: auto; display: flex; flex-direction: column; gap: 10px; padding: 14px;
  border-radius: 24px; background: var(--panel-solid, #fff); color: var(--text); box-shadow: 0 16px 40px rgba(0, 0, 0, .35);
}
.dau { display: flex; align-items: center; gap: 12px; }
.av { width: 60px; height: 60px; flex: none; display: grid; place-items: center; border-radius: 18px; background: var(--panel-soft); font-size: 34px; }
.av.vong-mau { background: var(--m); }
.tt { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
.tt b { font-family: var(--font-display); font-weight: 900; font-size: 20px; display: flex; align-items: center; gap: 6px; white-space: nowrap; }
/* "…" phải nằm ở thẻ CHỮ, không ở hộp flex: tên Nhật 16 chữ từng đẩy mất cờ (16.12.2026) */
.chu-ten { min-width: 0; overflow: hidden; text-overflow: ellipsis; }
.tt small { display: inline-flex; align-items: center; gap: 6px; color: var(--muted); font-size: 13px; font-weight: 700; }
.dot { width: 9px; height: 9px; border-radius: 50%; background: #9aa3c7; }
.dot.on { background: #3ad27a; }
.dot.ban { background: #f5a623; }
.dong { width: 44px; min-width: 44px; height: 44px; padding: 0; display: grid; place-items: center; align-self: flex-start; }
.so4 { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; }
/* Vạch đang tải: chỉ transform (luật hiệu năng) — dải sáng lướt qua nền xám */
.vach { position: relative; display: block; width: 46px; height: 17px; margin: 1px 0 2px; border-radius: 6px; overflow: hidden; background: color-mix(in srgb, var(--muted) 22%, transparent); }
.vach::after { content: ''; position: absolute; inset: 0; transform: translateX(-100%); background: linear-gradient(90deg, transparent, rgba(255, 255, 255, .55), transparent); animation: vach-chay 1.1s ease-in-out infinite; }
.vach.dai { width: 70%; height: 14px; }
.doi { min-height: 38px; box-sizing: border-box; }
.doi.trong { color: var(--muted); }
@keyframes vach-chay { to { transform: translateX(100%); } }
@media (prefers-reduced-motion: reduce) { .vach::after { animation: none; } }
/* Hiện tức thì + nảy nhẹ — bấm là thấy thẻ, không có khoảng lặng */
/* 13.12.2026 ("delay khi bấm và popup hiện lên"): hiện ĐỦ ngay khung đầu — không mờ dần (opacity .4 → 1 trông như trễ), chỉ nảy nhẹ 80ms */
.tnc { animation: tnc-vao .08s ease-out both; }
@keyframes tnc-vao { from { transform: scale(.97); } }
.o { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 1px; min-height: 58px; padding: 6px 2px; text-align: center; line-height: 1.15; }
.o b { font-family: var(--font-display); font-weight: 900; font-size: 17px; font-variant-numeric: tabular-nums; white-space: nowrap; }
.o b.dai { font-size: 13px; line-height: 20px; }
.o small { font-size: 11px; font-weight: 700; color: #fff; }
/* MÀU TỪNG Ô (16.12.2026, mockup C duyệt https://claude.ai/artifact/WTvkUZccHD5LQB5YcV3Csh): đặc màu, chữ trắng, sáng + tối như nhau. Đổi
   qua biến của keo-thach.css (nền/viền .thach là !important) — đừng đặt `background`. */
.so4 .o.thach { --b1: color-mix(in srgb, var(--d) 80%, #fff); --b2: var(--d); --b3: color-mix(in srgb, var(--d) 78%, #000); --bc: #fff; color: #fff; }
.so4 .o:nth-child(1) { --d: #2b7fe0; }
.so4 .o:nth-child(2) { --d: #8550e6; }
.so4 .o:nth-child(3) { --d: #c27c00; }
.so4 .o:nth-child(4) { --d: #2a9153; }
.so4 .vach { background: rgba(255, 255, 255, .32); }
.cdh { --c: #d9552f; }
:root[data-theme='dark'] .cdh { --c: #ff9c7a; }
.doi { display: flex; align-items: center; gap: 8px; padding: 8px 12px; border-radius: 14px; background: var(--panel-soft); font-size: 13px; font-weight: 700; }
.doi .ty { margin-inline-start: auto; white-space: nowrap; }
.doi b { font-family: var(--font-display); font-size: 16px; }
.xanh { color: #2f9e5a; }
.do { color: #e2475c; }
.cap { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; }
.cap button { min-height: 50px; padding: 4px 2px; display: grid; align-content: center; line-height: 1.15; }
.cap b { font-family: var(--font-display); font-weight: 900; font-size: 14px; white-space: nowrap; }
.cap span { font-size: 11px; font-weight: 700; opacity: .8; }
.nut { position: relative; min-height: 52px; display: inline-flex; align-items: center; justify-content: center; gap: 7px; margin: 0; }
.nut.phu { min-height: 46px; font-weight: 800; }
.cdh { display: flex; align-items: center; gap: 8px; padding: 9px 12px; min-height: 52px; box-sizing: border-box; }
.cdh .vg { width: 28px; height: 28px; flex: none; display: grid; place-items: center; border-radius: 50%; background: color-mix(in srgb, var(--c) 18%, transparent); color: var(--c); }
.cdh .nd { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 5px; }
.cdh .tr { display: flex; align-items: center; justify-content: space-between; gap: 8px; font-size: 13px; font-weight: 800; }
.cdh .cl { color: var(--muted); min-width: 0; line-height: 1.25; }
.cdh .tr b { color: var(--c); font-family: var(--font-display); font-size: 15px; white-space: nowrap; font-variant-numeric: tabular-nums; }
.cdh .vach { width: 54px; height: 15px; margin: 0; }
.cdh .bar { height: 7px; border-radius: 9px; overflow: hidden; background: color-mix(in srgb, var(--muted) 25%, transparent); }
.cdh .bar i { display: block; height: 100%; border-radius: 9px; background: linear-gradient(90deg, color-mix(in srgb, var(--c) 75%, #fff), var(--c)); }
.cdh .o-l { display: inline-flex; align-items: center; gap: 4px; white-space: nowrap; }
.la-mini { position: relative; flex: none; width: 9px; height: 12px; border-radius: 2px; background: linear-gradient(#3d63c9, #1a3172); border: 1px solid #fdfdfb; box-shadow: 0 1px 0 rgba(0, 0, 0, .28); overflow: hidden; }
.la-mini i { position: absolute; inset: 1.5px .5px; background: url('/img/sao-3d.svg') center / contain no-repeat; }
.cdh .sao-l { display: flex; flex-wrap: wrap; align-items: center; gap: 2px 12px; font-size: 12px; font-weight: 800; color: var(--muted); font-variant-numeric: tabular-nums; }
.cdh .sao-l svg { fill: #ffc83d; color: #d99a00; flex: none; }
/* Máy hẹp (320–375px): bỏ vòng icon (chỉ trang trí) lấy chỗ cho chữ; tiếng nào vẫn dài thì xuống dòng, không cắt "…" */
@media (max-width: 379px) { .cdh .vg { display: none; } }
@media (max-width: 359px) {
  .cdh { padding: 9px 8px; }
  .cdh .tr { gap: 5px; font-size: 11.5px; }
  .cdh .tr b { font-size: 13.5px; }
  .cdh .sao-l { column-gap: 10px; }
}
.ghi { margin: 0; text-align: center; color: var(--muted); font-size: 12.5px; font-weight: 600; line-height: 1.4; }
</style>
