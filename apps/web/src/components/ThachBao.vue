<script setup lang="ts">
/**
 * HAI POPUP THÁCH ĐẤU giữa màn (11.12.2026, mockup duyệt https://claude.ai/artifact/8BeYzi3VtuM5CWzPtYgyJQ — chủ dự án: "popup cho ở giữa"):
 *  1. LỜI THÁCH MỚI khi mở app (chỉ ở trang chủ): một lời → tên + cờ, bàn, mốc xu, còn bao lâu, Đấu ngay / Để sau; nhiều lời → gộp,
 *     liệt kê ≤ 3, Xem lời mời (tab Thách đấu). Mỗi lời báo MỘT lần (`mm.thachPopup`), lần sau chỉ còn số đỏ ở ô Online.
 *  2. GIỚI THIỆU TÍNH NĂNG cho người chơi cũ, mỗi máy một lần (`mm.thachGioiThieu`): khi tính năng mở được (`THACH_CONG_KHAI` hoặc
 *     debug), người đã có xu (đã chơi trước đó), không cùng lúc với popup 1. Thử ngay → tab Thách đấu.
 * `rảnh` do App quyết (đang ở trang chủ, không lớp phủ khác). Đo: `thach_popup {loai, hanh}`.
 */
import { computed, ref, watch } from 'vue';
import { Clock, LayoutGrid, Link2, Play, Swords, Trophy, Users, X } from 'lucide-vue-next';
import { THACH } from '@mm/engine';
import { t } from '@/lib/i18n';
import { num } from '@/lib/format';
import { sfx } from '@/lib/audio';
import { suKien } from '@/lib/phan-tich';
import { dangDebug } from '@/lib/debug';
import { store } from '@/lib/storage';
import { moiCho, THACH_CONG_KHAI, type NguoiCong, type ThachDen } from '@/lib/thach-dau';
import MatNguoi from './MatNguoi.vue';
import DauPremium from './DauPremium.vue';
import CoNuoc from './CoNuoc.vue';

const props = defineProps<{ ranh: boolean }>();
const emit = defineEmits<{ dau: [ma: string]; mo: [] }>();

const KHOA_BAO = 'mm.thachPopup';
const KHOA_GT = 'mm.thachGioiThieu';
const doc = (): string[] => { try { const v = JSON.parse(localStorage.getItem(KHOA_BAO) ?? '[]') as unknown; return Array.isArray(v) ? v.map(String) : []; } catch { return []; } };
const ghi = (ds: string[]): void => { try { localStorage.setItem(KHOA_BAO, JSON.stringify(ds.slice(-100))); } catch { /* bỏ qua */ } };
const daGt = ref((() => { try { return localStorage.getItem(KHOA_GT) === '1'; } catch { return true; } })());
const daBao = ref(new Set(doc()));

const moDuoc = computed(() => THACH_CONG_KHAI || dangDebug.value);
const moi = computed<ThachDen[]>(() => moiCho.value.filter((d) => !d.link && !daBao.value.has(d.ma)));
const hien = computed<'moi' | 'gt' | null>(() => {
  if (!props.ranh || !moDuoc.value) return null;
  if (moi.value.length) return 'moi';
  if (!daGt.value && store.totalScore() > 0) return 'gt';
  return null;
});
watch(hien, (h) => { if (h) suKien('thach_popup', { loai: h === 'moi' ? 'moi' : 'gioi_thieu', hanh: 'hien', so: moi.value.length || undefined }); });

const ten = (n: NguoiCong): string => n.name || t('thd.anDanh');
const conHan = (han: number): string => {
  const p = Math.max(0, han - Date.now()) / 60_000;
  if (p >= 24 * 60) return t('thl.conNgay', { n: Math.floor(p / 1440) });
  return p >= 60 ? t('thd.conGio', { n: Math.floor(p / 60) }) : t('thd.conPhut', { n: Math.max(1, Math.floor(p)) });
};
const ganHet = (han: number): boolean => han - Date.now() < 3 * 3_600_000;
const mot = computed(() => (moi.value.length === 1 ? moi.value[0]! : null));

function dongMoi(hanh: 'sau' | 'dau' | 'xem'): void {
  const ds = moi.value.map((d) => d.ma);
  suKien('thach_popup', { loai: 'moi', hanh, so: ds.length });
  daBao.value = new Set([...daBao.value, ...ds]);
  ghi([...daBao.value]);
}
function sau(): void {
  sfx.select();
  if (hien.value === 'moi') dongMoi('sau');
  else xongGt('sau');
}
function dau(): void {
  const d = mot.value;
  if (!d) return;
  sfx.select();
  dongMoi('dau');
  emit('dau', d.ma);
}
function xem(): void { sfx.select(); dongMoi('xem'); emit('mo'); }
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
      <!-- 1 · LỜI THÁCH MỚI -->
      <div v-if="hien === 'moi'" class="tb khay" role="dialog" aria-modal="true" :aria-label="mot ? t('thd.pp.thachBan', { ten: ten(mot.tu) }) : t('thd.pp.nMoi', { n: moi.length })">
        <div class="dau-tb">
          <span v-if="mot" class="av" :class="{ 'vong-mau': !!mot.tu.mau }" :style="mot.tu.mau ? { '--m': mot.tu.mau } : undefined"><MatNguoi :mat="mot.tu.mat" /><DauPremium :loai="mot.tu.hh" /><CoNuoc :qg="mot.tu.qg" goc /></span>
          <span v-else class="chong" aria-hidden="true"><span v-for="d in moi.slice(0, 3)" :key="d.ma" class="av nho" :class="{ 'vong-mau': !!d.tu.mau }" :style="d.tu.mau ? { '--m': d.tu.mau } : undefined"><MatNguoi :mat="d.tu.mat" /></span></span>
          <span class="chu">
            <b>{{ mot ? t('thd.pp.thachBan', { ten: ten(mot.tu) }) : t('thd.pp.nMoi', { n: moi.length }) }}</b>
            <small>{{ mot ? t('thd.pp.anHon', { ten: ten(mot.tu) }) : t('thd.pp.nMoiPhu', { x: num(THACH.THUONG) }) }}</small>
          </span>
          <button class="x thach th-nho" type="button" :aria-label="t('dhd.dong')" @click="sau"><X :size="16" :stroke-width="2.8" /></button>
        </div>
        <div v-if="mot" class="tb-chip">
          <span><LayoutGrid :size="14" />{{ t('thd.nThe', { n: mot.soThe }) }}</span>
          <span class="vang">{{ t('thd.pp.moc', { x: num(mot.diem) }) }}</span>
          <span :class="{ gap: ganHet(mot.han) }"><Clock :size="14" />{{ conHan(mot.han) }}</span>
          <span class="vang"><Trophy :size="14" />+{{ num(THACH.THUONG) }}</span>
        </div>
        <div v-else class="ds">
          <div v-for="d in moi.slice(0, 3)" :key="d.ma">
            <span class="tt">{{ ten(d.tu) }}<CoNuoc :qg="d.tu.qg" /></span>
            <small>{{ t('thd.nThe', { n: d.soThe }) }} · <span :class="{ gap: ganHet(d.han) }">{{ conHan(d.han) }}</span></small>
          </div>
        </div>
        <div class="nut">
          <button class="btn sau-nut" type="button" @click="sau">{{ t('thd.pp.deSau') }}</button>
          <button v-if="mot" class="btn-primary thach th-tim chinh" type="button" @click="dau"><Swords :size="18" :stroke-width="2.6" />{{ t('thd.pp.dauNgay') }}</button>
          <button v-else class="btn-primary thach th-tim chinh" type="button" @click="xem"><Swords :size="18" :stroke-width="2.6" />{{ t('thd.pp.xem') }}</button>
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
          <div><span class="ic vang"><Trophy :size="16" /></span><span>{{ t('thd.pp.gt3', { x: num(THACH.THUONG) }) }}</span></div>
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
.ic.tim { background: #7a52e0; } .ic.xanh { background: #2f9e5a; } .ic.vang { background: #f0a500; } .ic.lam { background: #3b82f6; }
</style>
