<script setup lang="ts">
import ChuTen from '@/components/ChuTen.vue';
/**
 * HAI POPUP THÁCH ĐẤU giữa màn (11.12.2026, mockup duyệt https://claude.ai/artifact/8BeYzi3VtuM5CWzPtYgyJQ — chủ dự án: "popup cho ở giữa"):
 *  1. LỜI THÁCH MỚI khi mở app (chỉ ở trang chủ): một lời → tên + cờ, bàn, mốc xu, còn bao lâu, Đấu ngay / Để sau; nhiều lời → gộp,
 *     liệt kê ≤ 3, Xem lời mời (tab Thách đấu). Mỗi lời báo MỘT lần (`mm.thachPopup`), lần sau chỉ còn số đỏ ở ô Online.
 *  3. KẾT QUẢ CHO NGƯỜI THÁCH (11.12.2026, mockup duyệt https://claude.ai/artifact/DY76HFmaMwmYT4KLHTWmKc — chủ dự án: "người thách
 *     đấu ko hiện bảng kết quả"): đối thủ đấu xong lời mình gửi → một người: sân đối đầu nhỏ + thưởng, Xem ván họ; nhiều người: danh
 *     sách Thắng/Thua/Hoà + tổng thưởng, Xem chi tiết (hộp Đã gửi). Mỗi kết quả báo MỘT lần (`mm.thachKetBao`). Thứ tự: lời mới → kết quả → giới thiệu.
 *  2. GIỚI THIỆU TÍNH NĂNG cho người chơi cũ, mỗi máy một lần (`mm.thachGioiThieu`): khi tính năng mở được (`THACH_CONG_KHAI` hoặc
 *     debug), người đã có xu (đã chơi trước đó), không cùng lúc với popup 1. Thử ngay → tab Thách đấu.
 * `rảnh` do App quyết (đang ở trang chủ, không lớp phủ khác). Đo: `thach_popup {loai, hanh}`.
 */
import { computed, ref, watch } from 'vue';
import { Clock, Eye, LayoutGrid, Link2, Lock, Play, Swords, Trophy, Users } from 'lucide-vue-next';
import { THACH, phiMoiNguoi, xuThang } from '@mm/engine';
import { bcp, t, tTen } from '@/lib/i18n';
import { num } from '@/lib/format';
import { sfx } from '@/lib/audio';
import { rung } from '@/lib/rung';
import { suKien } from '@/lib/phan-tich';
import { dangDebug } from '@/lib/debug';
import { store } from '@/lib/storage';
import { hoSo } from '@/lib/ho-so';
import { hop, hopDangTai, moiCho, THACH_CONG_KHAI, type NguoiCong, type ThachDen } from '@/lib/thach-dau';
import ViXuThach from './ViXuThach.vue';
import DoiDau from './DoiDau.vue';
import DongXu from './DongXu.vue';
import { vXemNguoi } from '@/lib/xem-nguoi';
import MatNguoi from './MatNguoi.vue';
import DauPremium from './DauPremium.vue';
import CoNuoc from './CoNuoc.vue';

const props = defineProps<{ ranh: boolean }>();
const emit = defineEmits<{ dau: [ma: string]; mo: []; xem: [vanId: number, nhan: string, moc?: number]; 'da-gui': []; hien: [loai: 'moi' | 'ket' | 'gt'] }>();

const KHOA_BAO = 'mm.thachPopup';
const KHOA_GT = 'mm.thachGioiThieu';
const doc = (): string[] => { try { const v = JSON.parse(localStorage.getItem(KHOA_BAO) ?? '[]') as unknown; return Array.isArray(v) ? v.map(String) : []; } catch { return []; } };
const ghi = (ds: string[]): void => { try { localStorage.setItem(KHOA_BAO, JSON.stringify(ds.slice(-100))); } catch { /* bỏ qua */ } };
const daGt = ref((() => { try { return localStorage.getItem(KHOA_GT) === '1'; } catch { return true; } })());
const daBao = ref(new Set(doc()));

const KHOA_KET = 'mm.thachKetBao';
const docKet = (): string[] => { try { const v = JSON.parse(localStorage.getItem(KHOA_KET) ?? '[]') as unknown; return Array.isArray(v) ? v.map(String) : []; } catch { return []; } };
const daKet = ref(new Set(docKet()));
interface KetDi { k: string; n: NguoiCong; cuoc: number; ket: 1 | 0 | -1; xuToi: number; xuDoi: number; ms: number; vanId: number | null; soThe: number }
/** Người đã đấu xong lời mình gửi (không tính link — link không có thưởng cho người tạo), chưa báo. `ket` đã theo phía mình. */
const ketMoi = computed<KetDi[]>(() => {
  const ra: KetDi[] = [];
  for (const g of hop.value?.di ?? []) {
    if (g.link) continue;
    for (const n of g.nguoi) {
      if (n.trang !== 'xong' || n.ket === null || n.diem === null) continue;
      // Khoá theo VÁN (vanId không đổi), không theo `tk` — máy chủ cũ trả `tk` khác nhau mỗi lần tải (11.12.2026: báo lại mãi)
      const k = `${g.ma}:${n.vanId ?? n.name}`;
      if (daKet.value.has(k)) continue;
      ra.push({ k, n, cuoc: g.cuoc ?? 0, ket: (Math.sign(n.ket) as 1 | 0 | -1), xuToi: g.diem, xuDoi: n.diem, ms: n.ms ?? 0, vanId: n.vanId, soThe: g.soThe });
    }
  }
  return ra;
});
const motKet = computed(() => (ketMoi.value.length === 1 ? ketMoi.value[0]! : null));
const tongThuong = computed(() => ketMoi.value.filter((x) => x.ket === 1).reduce((a, x) => a + xuThang(x.cuoc), 0));

const moDuoc = computed(() => THACH_CONG_KHAI || dangDebug.value);
/** Popup kết quả ĐÃ bật thì giữ tới khi đóng — chỉ lần bật đầu mới chờ tải hộp xong (23.12.2026, lỗi 1.15.17: popup chuyển sang tab
 *  Thách đấu → tab tải lại hộp → popup ẩn trong lúc tải → bật lại, nhạc + xu bay chạy lại; mọi lần tải hộp khác cũng làm nó nháy). */
const giuKet = ref(false);
const moi = computed<ThachDen[]>(() => moiCho.value.filter((d) => !d.link && !daBao.value.has(d.ma)));
const hien = computed<'moi' | 'ket' | 'gt' | null>(() => {
  if (!props.ranh || !moDuoc.value) return null;
  if (moi.value.length) return 'moi';
  if (ketMoi.value.length && (giuKet.value || !hopDangTai.value)) return 'ket';   // chờ nhận thưởng xong → ví (ViXuThach) chạy đúng số
  if (!daGt.value && store.totalScore() > 0) return 'gt';
  return null;
});
/** VÍ XU CHẠY (23.12.2026): số dư lúc popup bật (thưởng đã về — chờ `hopDangTai`). Thắng/hoà có cược = ví vừa nhận thêm; thua =
 *  cược đã trừ lúc gửi lời thách → chạy từ số dư trước khi trừ xuống bây giờ. Nhiều người: cộng gộp. */
const quaEl = ref<HTMLElement | null>(null);
const viKet = ref<{ truoc: number; sau: number } | null>(null);
function tinhVi(): void {
  let duoc = 0, mat = 0;
  for (const x of ketMoi.value) {
    if (x.ket === 1) duoc += xuThang(x.cuoc);
    else if (x.cuoc > 0) { if (x.ket === 0) duoc += phiMoiNguoi(x.cuoc); else mat += phiMoiNguoi(x.cuoc); }
  }
  const b = store.totalScore();
  viKet.value = duoc || mat ? { truoc: b - duoc + mat, sau: b } : null;
}
watch(hien, (h) => {
  if (h === 'ket') { if (!giuKet.value) { giuKet.value = true; tinhVi(); } } else { giuKet.value = false; viKet.value = null; }
}, { immediate: true });
watch(hien, (h, cu) => {
  if (h === cu) return;
  // Nhạc kết quả cho NGƯỜI THÁCH (12.12.2026: "cho cả nhạc nữa nhé") — cùng nhạc màn kết quả người nhận (mockup QyHV3vkgFDY52MbZMFwqgb)
  if (h === 'ket') {
    const k = ketMoi.value;
    if (k.some((x) => x.ket === 1)) { sfx.thachThang(); rung.ghep(4); } else if (k.every((x) => x.ket === -1)) { sfx.thachThua(); rung.sai(); } else sfx.win();
  }
  if (h) emit('hien', h);   // App chuyển sang tab Thách đấu để popup nằm trên nền thách (11.12.2026)
  if (h) suKien('thach_popup', { loai: h === 'moi' ? 'moi' : h === 'ket' ? 'ket' : 'gioi_thieu', hanh: 'hien', so: (h === 'ket' ? ketMoi.value.length : moi.value.length) || undefined });
});

const ten = (n: NguoiCong): string => n.name || t('thd.anDanh');
const conHan = (han: number): string => {
  const p = Math.max(0, han - Date.now()) / 60_000;
  if (p >= 24 * 60) return t('thl.conNgay', { n: Math.floor(p / 1440) });
  return p >= 60 ? t('thd.conGio', { n: Math.floor(p / 60) }) : t('thd.conPhut', { n: Math.max(1, Math.floor(p)) });
};
const giay = (ms: number): string => `${(ms / 1000).toLocaleString(bcp(), { minimumFractionDigits: 1, maximumFractionDigits: 1 })}s`;
const ganHet = (han: number): boolean => han - Date.now() < 3 * 3_600_000;
const dauMoi = computed(() => moi.value[0] ?? null);
const duCuoc = computed(() => !dauMoi.value?.cuoc || store.totalScore() >= dauMoi.value.cuoc);

function dongMoi(hanh: 'sau' | 'dau' | 'xem'): void {
  const ds = moi.value.map((d) => d.ma);
  suKien('thach_popup', { loai: 'moi', hanh, so: ds.length });
  daBao.value = new Set([...daBao.value, ...ds]);
  ghi([...daBao.value]);
}
function dongKet(hanh: 'sau' | 'xem' | 'chi_tiet'): void {
  const ds = ketMoi.value.map((x) => x.k);
  suKien('thach_popup', { loai: 'ket', hanh, so: ds.length });
  daKet.value = new Set([...daKet.value, ...ds]);
  try { localStorage.setItem(KHOA_KET, JSON.stringify([...daKet.value].slice(-200))); } catch { /* bỏ qua */ }
}
function sau(): void {
  sfx.select();
  if (hien.value === 'moi') dongMoi('sau');
  else if (hien.value === 'ket') dongKet('sau');
  else xongGt('sau');
}
function xemKet(): void {
  const x = motKet.value;
  sfx.select();
  if (x?.vanId) { const nhan = ten(x.n); dongKet('xem'); emit('xem', x.vanId, nhan, x.xuToi); return; }
  dongKet('chi_tiet'); emit('da-gui');
}
function chiTiet(): void { sfx.select(); dongKet('chi_tiet'); emit('da-gui'); }
function dau(): void {
  const d = dauMoi.value;
  if (!d) return;
  sfx.select();
  dongMoi('dau');
  emit('dau', d.ma);
}
function xongGt(hanh: 'sau' | 'thu'): void {
  suKien('thach_popup', { loai: 'gioi_thieu', hanh });
  daGt.value = true;
  try { localStorage.setItem(KHOA_GT, '1'); } catch { /* bỏ qua */ }
}
function thu(): void { sfx.select(); xongGt('thu'); emit('mo'); }
</script>

<template>
  <Teleport to="body">
    <div v-if="hien" class="tb-phu" @click.self="sau">
      <!-- 1 · LỜI THÁCH MỚI (11.12.2026 làm lại, mockup duyệt https://claude.ai/artifact/BBsLRudBGQJLn8QK3g4Anx — chủ dự án: "popup này hãy
           cho đẹp hơn"): dải tím đối đầu hai avatar + VS, mốc cần vượt to + ô Thắng vàng, phụ một dòng; nhiều lời → hiện lời đầu + "1/N". -->
      <div v-if="hien === 'moi' && dauMoi" class="tb khay lm" role="dialog" aria-modal="true" :aria-label="t('thd.pp.thachBan', { ten: ten(dauMoi.tu) })">
        <div class="lm-dai tren-mau">
          <span v-if="moi.length > 1" class="lm-so">1/{{ moi.length }}</span>
          <div class="lm-vs">
            <div class="lm-ng lac">
              <span v-xem-nguoi="{ ...dauMoi.tu, ten: ten(dauMoi.tu), tu: 'thach_moi' }" class="av lm-av" :class="{ 'vong-mau': !!dauMoi.tu.mau }" :style="dauMoi.tu.mau ? { '--m': dauMoi.tu.mau } : undefined"><MatNguoi :mat="dauMoi.tu.mat" /><DauPremium :loai="dauMoi.tu.hh" /><CoNuoc :qg="dauMoi.tu.qg" goc /></span>
              <b>{{ ten(dauMoi.tu) }}</b><small>{{ t('thd.pp.nguoiThach') }}</small>
            </div>
            <span class="lm-chu-vs" aria-hidden="true">VS</span>
            <div class="lm-ng">
              <span class="av lm-av" :style="{ background: hoSo.mau }"><MatNguoi :mat="hoSo.mat" /></span>
              <b>{{ t('thd.ban') }}</b><small>&nbsp;</small>
            </div>
          </div>
        </div>
        <div class="lm-than">
          <p class="lm-td"><ChuTen :chu="tTen('thd.pp.thachBan', { ten: ten(dauMoi.tu) })" /></p>
          <div class="lm-moc">
            <!-- 12.12.2026: không lộ xu của người thách trước khi chơi -->
            <div class="lm-an"><Lock :size="18" :stroke-width="2.6" aria-hidden="true" /><span>{{ t('thd.pp.anXu') }}</span></div>
            <div v-if="(dauMoi.cuoc ?? 0) >= 0" class="lm-thuong"><small>{{ t('thd.kp.thang') }}</small><span>+{{ num(xuThang(dauMoi.cuoc ?? 0)) }}</span></div>
          </div>
          <div class="lm-phu">
            <span><LayoutGrid :size="15" />{{ t('thd.nThe', { n: dauMoi.soThe }) }}</span>
            <span :class="{ gap: ganHet(dauMoi.han) }"><Clock :size="15" />{{ conHan(dauMoi.han) }}</span>
          </div>
          <!-- Cược (11.12.2026): người nhận đặt đúng mức này khi bấm Đấu -->
          <p v-if="(dauMoi.cuoc ?? 0) > 0" class="lm-cuoc" :class="{ thieu: !duCuoc }"><DongXu :size="16" />{{ duCuoc ? t('thd.cuoc.datKhiDau', { n: num(dauMoi.cuoc ?? 0) }) : t('thd.cuoc.canXu', { n: num(dauMoi.cuoc ?? 0) }) }}</p>
          <div class="nut">
            <button class="btn sau-nut" type="button" @click="sau">{{ t('thd.pp.deSau') }}</button>
            <button class="btn-primary thach th-tim chinh lm-dau" type="button" @click="dau"><Swords :size="19" :stroke-width="2.6" />{{ t('thd.pp.dauNgay') }}</button>
          </div>
        </div>
      </div>

      <!-- 3 · KẾT QUẢ CHO NGƯỜI THÁCH -->
      <div v-else-if="hien === 'ket'" class="tb khay" role="dialog" aria-modal="true" :aria-label="motKet ? t('thd.kp.mot', { ten: ten(motKet.n) }) : t('thd.kp.nhieu')">
        <b class="gt-tieu"><ChuTen :chu="motKet ? tTen('thd.kp.mot', { ten: ten(motKet.n) }) : t('thd.kp.nhieu')" /></b>
        <p class="gt-phu">{{ motKet ? t('thd.nThe', { n: motKet.soThe }) : t('thd.kp.nhieuPhu', { n: ketMoi.length }) }}</p>
        <DoiDau v-if="motKet" :ket="motKet.ket" :doi="motKet.n" nho cam-xuc :xu-toi="motKet.xuToi" :xu-doi="motKet.xuDoi" />
        <!-- Bằng xu thì phân thắng thua bằng thời gian — nói ra, kẻo thấy 1.370 vs 1.370 mà "Bạn thắng" (11.12.2026, tự chơi thử) -->
        <p v-if="motKet && motKet.xuToi === motKet.xuDoi" class="gt-phu"><ChuTen :chu="tTen('thd.bangXu', { ten: ten(motKet.n) })" /></p>
        <div v-else class="dk">
          <div v-for="x in ketMoi.slice(0, 4)" :key="x.k">
            <span v-xem-nguoi="{ ...x.n, ten: ten(x.n), tu: 'thach_ket' }" class="av nho" :class="{ 'vong-mau': !!x.n.mau }" :style="x.n.mau ? { '--m': x.n.mau } : undefined"><MatNguoi :mat="x.n.mat" /></span>
            <span class="tt"><b><span class="chu-ten">{{ ten(x.n) }}</span><CoNuoc :qg="x.n.qg" /></b><small>{{ t('thd.kp.xuGiay', { x: num(x.xuDoi), s: giay(x.ms) }) }}</small></span>
            <span class="nhan-kq" :class="x.ket === 1 ? 'th' : x.ket === -1 ? 'tu' : 'ho'">{{ x.ket === 1 ? (x.cuoc < 0 ? t('thd.kp.thang') : `${t('thd.kp.thang')} +${num(xuThang(x.cuoc))}`) : x.ket === -1 ? (x.cuoc > 0 ? `${t('thd.kp.thua')} −${num(x.cuoc)}` : t('thd.kp.thua')) : x.cuoc > 0 ? `${t('thd.hoa')} · ${t('thd.hoan', { n: num(x.cuoc) })}` : t('thd.hoa') }}</span>
          </div>
          <small v-if="ketMoi.length > 4" class="con">+{{ ketMoi.length - 4 }}</small>
        </div>
        <div v-if="tongThuong" ref="quaEl" class="the-qua"><DongXu :size="28" /><span><b>+{{ num(tongThuong) }}</b><small>{{ motKet ? t('thd.kp.daCong') : t('thd.kp.tong') }}</small></span></div>
        <div v-else-if="motKet" ref="quaEl" class="the-qua xam"><span><b><ChuTen :chu="motKet.ket === -1 ? tTen('thd.kp.thuaPhu', { ten: ten(motKet.n) }) : motKet.ket === 1 ? t('thd.banThangKq') : motKet.cuoc > 0 ? t('thd.cuoc.hoaHoan', { n: num(motKet.cuoc) }) : t('thd.hoaKhongAi')" /></b></span></div>
        <ViXuThach v-if="viKet" :truoc="viKet.truoc" :sau="viKet.sau" :tu-el="quaEl" />
        <div class="nut">
          <button class="btn sau-nut" type="button" @click="sau">{{ t('dhd.dong') }}</button>
          <button v-if="motKet && motKet.vanId" class="btn-primary thach th-tim chinh" type="button" @click="xemKet"><Eye :size="18" :stroke-width="2.6" />{{ t('thd.xemVanHoNgan') }}</button>
          <button v-else class="btn-primary thach th-tim chinh" type="button" @click="chiTiet">{{ t('thd.kp.chiTiet') }}</button>
        </div>
      </div>

      <!-- 2 · GIỚI THIỆU TÍNH NĂNG -->
      <div v-else class="tb gt khay" role="dialog" aria-modal="true" :aria-label="t('thd.ten')">
        <div class="minh" aria-hidden="true">
          <i class="v1" /><i class="v2" />
          <span class="tag">{{ t('thd.pp.moi') }}</span>
          <span class="la t">🦊</span><span class="la p">🐼</span>
          <span class="kiem"><Swords :size="32" :stroke-width="2.6" /></span>
        </div>
        <b class="gt-tieu">{{ t('thd.ten') }}</b>
        <p class="gt-phu">{{ t('thd.pp.gtPhu') }}</p>
        <div class="luat">
          <div><span class="ic tim"><Users :size="16" /></span><span>{{ t('thd.pp.gt1') }}</span></div>
          <div><span class="ic xanh"><Play :size="16" /></span><span>{{ t('thd.pp.gt2', { n: 7 }) }}</span></div>
          <div><span class="ic vang"><Trophy :size="16" /></span><span>{{ t('thd.pp.gt3', { x: num(xuThang(THACH.CUOC[0]!)) }) }}</span></div>
          <div><span class="ic lam"><Link2 :size="16" /></span><span>{{ t('thd.pp.gt4') }}</span></div>
        </div>
        <div class="nut">
          <button class="btn sau-nut" type="button" @click="sau">{{ t('thd.pp.deSau') }}</button>
          <button class="btn-primary chinh" type="button" @click="thu"><Swords :size="18" :stroke-width="2.6" />{{ t('thd.pp.thu') }}</button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.tb-phu {
  position: fixed; inset: 0; z-index: 58; display: grid; place-items: center; background: rgba(8, 10, 28, .5);
  padding: max(20px, env(safe-area-inset-top, 0px)) 16px max(20px, env(safe-area-inset-bottom, 0px));
}
.tb { width: min(360px, 100%); border-radius: 24px; padding: 14px 14px 14px; display: grid; gap: 11px; animation: tb-vao .3s cubic-bezier(.2, 1.4, .4, 1); }
@keyframes tb-vao { from { transform: scale(.85); opacity: 0; } }
@media (prefers-reduced-motion: reduce) { .tb { animation: none; } }
.dau-tb { display: flex; align-items: center; gap: 10px; }
.av { position: relative; width: 48px; height: 48px; flex: none; display: grid; place-items: center; border-radius: 14px; background: var(--panel-soft); font-size: 26px; }
.av.vong-mau { background: var(--m); }
.av.nho { width: 36px; height: 36px; border-radius: 11px; font-size: 20px; box-shadow: 0 0 0 2.5px var(--panel-solid, #fff); }
.chong { display: flex; flex: none; }
.chong .av + .av { margin-inline-start: -10px; }
.chu { flex: 1; min-width: 0; display: grid; line-height: 1.3; }
.chu b { font-family: var(--font-display); font-weight: 900; font-size: 19px; overflow-wrap: anywhere; }
.chu small { color: var(--muted); font-size: 12.5px; font-weight: 600; }
.x { flex: none; align-self: start; width: 34px; height: 34px; min-height: 34px; padding: 0; display: grid; place-items: center; border-radius: 11px; }
.tb-chip { display: flex; flex-wrap: wrap; gap: 6px; }
.tb-chip span { display: inline-flex; align-items: center; gap: 5px; padding: 4px 9px; border-radius: 99px; font-size: 12px; font-weight: 800; background: color-mix(in srgb, var(--fg) 7%, transparent); }
.tb-chip .vang { color: #b97800; }
:global([data-theme='dark'] .tb .tb-chip .vang) { color: #ffcf4d; }
.gap { color: #e2475c; }
.ds { display: grid; gap: 5px; }
.ds div { display: flex; align-items: center; gap: 8px; padding: 5px 9px; border-radius: 10px; background: color-mix(in srgb, var(--fg) 6%, transparent); font-size: 13px; font-weight: 800; }
.ds .tt { flex: 1; min-width: 0; display: flex; align-items: center; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.ds small { flex: none; color: var(--muted); font-weight: 700; font-size: 12px; }
.nut { display: grid; grid-template-columns: 1fr 1.4fr; gap: 8px; }
.nut button { min-height: 48px; margin: 0; display: inline-flex; align-items: center; justify-content: center; gap: 7px; }
/* giới thiệu */
.gt { padding-top: 0; overflow: hidden; }
.minh { position: relative; margin: 0 -14px; height: 140px; display: grid; place-items: center; overflow: hidden; background: linear-gradient(150deg, #8b63ef, #5a37c9); }
.minh i { position: absolute; border-radius: 50%; background: rgba(255, 255, 255, .12); }
.minh .v1 { width: 160px; height: 160px; top: -60px; right: -50px; }
.minh .v2 { width: 110px; height: 110px; bottom: -50px; left: -30px; }
.minh .tag { position: absolute; top: 12px; inset-inline-start: 12px; padding: 2px 9px; border-radius: 99px; background: #ffd54a; color: #5a3a00; font-family: var(--font-display); font-weight: 900; font-size: 12px; transform: rotate(-4deg); box-shadow: 0 2px 0 #c98f0a; }
.minh .la { position: absolute; width: 60px; height: 80px; border-radius: 14px; background: #fff; display: grid; place-items: center; font-size: 32px; box-shadow: 0 6px 0 rgba(0, 0, 0, .18); }
.minh .la.t { transform: translate(-54px, 8px) rotate(-14deg); }
.minh .la.p { transform: translate(54px, 8px) rotate(14deg); }
.minh .kiem { position: relative; z-index: 1; width: 60px; height: 60px; border-radius: 50%; display: grid; place-items: center; background: #ffd54a; color: #5a3a00; box-shadow: 0 5px 0 #c98f0a; }
.gt-tieu { text-align: center; font-family: var(--font-display); font-weight: 900; font-size: 24px; line-height: 1.15; margin-top: 2px; }
.gt-phu { margin: -6px 0 0; text-align: center; color: var(--muted); font-size: 13px; font-weight: 600; }
.luat { display: grid; gap: 7px; }
.luat div { display: flex; align-items: center; gap: 10px; font-size: 13px; font-weight: 600; line-height: 1.35; }
.luat .ic { flex: none; width: 32px; height: 32px; border-radius: 10px; display: grid; place-items: center; color: #fff; }
.dk { display: grid; gap: 7px; }
.dk > div { display: flex; align-items: center; gap: 10px; padding: 7px 10px; border-radius: 16px; background: color-mix(in srgb, var(--fg) 6%, transparent); }
.dk .av.nho { box-shadow: none; }
.dk .tt { flex: 1; min-width: 0; display: grid; line-height: 1.25; }
.dk .tt b { display: flex; align-items: center; font-weight: 800; font-size: 14px; white-space: nowrap; }
.dk .chu-ten { min-width: 0; overflow: hidden; text-overflow: ellipsis; }
.dk .tt small { color: var(--muted); font-weight: 700; font-size: 12px; }
.dk .con { text-align: center; color: var(--muted); font-weight: 800; }
.nhan-kq { flex: none; padding: 5px 10px; border-radius: 99px; color: #fff; font-weight: 900; font-size: 12.5px; white-space: nowrap; }
.nhan-kq.th { background: #2f9e5a; } .nhan-kq.tu { background: #e5485c; } .nhan-kq.ho { background: #3b82f6; }
.the-qua {
  display: flex; align-items: center; justify-content: center; gap: 10px; padding: 9px 14px; border-radius: 18px;
  background: linear-gradient(#fff4c8, #ffe48a); color: #7a5200; box-shadow: 0 4px 0 #d9a92a, inset 0 0 0 1.5px #f2c94c;
}
:global([data-theme='dark'] .tb .the-qua:not(.xam)) { background: linear-gradient(#5a4512, #3e2f0b); color: #ffd96a; box-shadow: 0 4px 0 #2a1f06, inset 0 0 0 1.5px #8a6a1c; }
.the-qua > span { display: grid; line-height: 1.2; }
.the-qua b { font-family: var(--font-display); font-weight: 900; font-size: 24px; }
.the-qua small { font-size: 12px; font-weight: 700; opacity: .85; }
.the-qua.xam { background: color-mix(in srgb, var(--fg) 6%, transparent); color: var(--fg); box-shadow: none; text-align: center; }
.the-qua.xam b { font-size: 16px; }
.ic.tim { background: #7a52e0; } .ic.xanh { background: #2f9e5a; } .ic.vang { background: #f0a500; } .ic.lam { background: #3b82f6; }

/* Popup lời mời làm lại (11.12.2026) */
.tb.lm { padding: 0; gap: 0; overflow: hidden; }
.lm-dai { position: relative; margin-bottom: 14px; padding: 18px 14px 22px; border-radius: 0 0 50% 50% / 0 0 24px 24px; color: #fff; text-align: center; overflow: hidden;
  background: radial-gradient(120% 90% at 50% 0%, #9d8cff 0%, #6a55f0 55%, #4b37c9 100%); }
.lm-dai::before { content: ""; position: absolute; inset: 0; background: repeating-linear-gradient(115deg, rgba(255, 255, 255, .07) 0 14px, transparent 14px 34px); }
.lm-so { position: absolute; top: 10px; inset-inline-end: 12px; z-index: 2; font-size: 11.5px; font-weight: 800; background: rgba(0, 0, 0, .25); border-radius: 99px; padding: 2px 9px; }
.lm-vs { position: relative; z-index: 1; display: flex; align-items: center; justify-content: center; gap: 14px; }
.lm-ng { display: grid; justify-items: center; gap: 5px; width: 100px; }
.lm-ng b { font-family: var(--font-display); font-weight: 900; font-size: 15px; line-height: 1.1; max-width: 100%; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.lm-ng small { font-size: 11px; font-weight: 700; opacity: .85; margin-top: -4px; }
.av.lm-av { width: 72px; height: 72px; border-radius: 22px; font-size: 40px; box-shadow: 0 5px 0 rgba(0, 0, 0, .25), 0 0 0 3px rgba(255, 255, 255, .9); }
.lac .lm-av { animation: lm-lac 2.4s ease-in-out infinite; }
@keyframes lm-lac { 0%, 100% { transform: rotate(-4deg); } 50% { transform: rotate(4deg); } }
.lm-chu-vs { flex: none; width: 48px; height: 48px; border-radius: 50%; display: grid; place-items: center; background: linear-gradient(#ffe066, #fbbf24); color: #6b3f00;
  font-family: var(--font-display); font-weight: 900; font-size: 19px; box-shadow: 0 4px 0 #c98f0a, 0 0 0 4px rgba(255, 255, 255, .35); animation: lm-dap 1.6s ease-in-out infinite; }
@keyframes lm-dap { 0%, 100% { transform: scale(1); } 50% { transform: scale(1.1); } }
.lm-than { padding: 0 14px 14px; text-align: center; display: grid; gap: 12px; }
.lm-td { margin: 0; font-family: var(--font-display); font-weight: 900; font-size: 23px; line-height: 1.15; overflow-wrap: anywhere; }
.lm-moc { display: grid; grid-template-columns: 1fr auto; align-items: center; gap: 10px; padding: 12px 14px; border-radius: 18px; text-align: start;
  background: color-mix(in srgb, var(--fg) 6%, transparent); box-shadow: inset 0 0 0 1.5px color-mix(in srgb, var(--fg) 10%, transparent); }
.lm-moc small { display: block; color: var(--muted); font-size: 12px; font-weight: 700; }
.lm-moc b { display: flex; align-items: center; gap: 7px; font-family: var(--font-display); font-weight: 900; font-size: 28px; line-height: 1; color: #b97800; }
:global([data-theme='dark'] .tb .lm-moc b) { color: #ffcf4d; }
.lm-an { display: flex; align-items: center; gap: 8px; color: var(--muted); font-size: 13.5px; font-weight: 700; line-height: 1.35; }
.lm-an svg { flex: none; color: #8a5cf6; }
.lm-thuong { display: grid; justify-items: center; padding: 6px 12px; border-radius: 14px; background: linear-gradient(#ffd54a, #fbbf24); color: #5a3a00; box-shadow: 0 4px 0 #c98f0a; }
.lm-thuong small { color: #7a5200; font-size: 10.5px; font-weight: 800; text-transform: uppercase; letter-spacing: .04em; }
.lm-thuong span { font-family: var(--font-display); font-weight: 900; font-size: 19px; line-height: 1.1; }
.lm-phu { display: flex; justify-content: center; gap: 14px; margin-top: -2px; color: var(--muted); font-size: 13px; font-weight: 700; }
.lm-phu span { display: inline-flex; align-items: center; gap: 5px; }
.lm-dau { position: relative; overflow: hidden; }
.lm-dau::after { content: ""; position: absolute; top: 0; bottom: 0; width: 40%; left: -60%; background: linear-gradient(100deg, transparent, rgba(255, 255, 255, .35), transparent); animation: lm-loe 2.8s ease-in-out infinite; }
@keyframes lm-loe { 0%, 55% { transform: translateX(0); } 100% { transform: translateX(475%); } }
@media (prefers-reduced-motion: reduce) { .lac .lm-av, .lm-chu-vs, .lm-dau::after { animation: none; } }
.lm-cuoc { margin: -4px 0 0; display: inline-flex; justify-self: center; align-items: center; gap: 6px; padding: 5px 12px; border-radius: 99px; font-size: 13px; font-weight: 800;
  background: linear-gradient(#ffe58a, #fbd04a); color: #5a3a00; }
.lm-cuoc.thieu { background: color-mix(in srgb, #e2475c 14%, transparent); color: #e2475c; }
</style>
