<script setup lang="ts">
import ChuTen from '@/components/ChuTen.vue';
/**
 * THÁCH ĐẤU ONLINE (10.12.2026, mockup duyệt https://claude.ai/artifact/4RifJp5huH7JDz6kMaUsa6 — lib/thach-dau.ts). Chỉ mở khi
 * bật debug (nút ở màn Online). Ba bước trong một tấm: HỘP (Lời mời · Đã gửi · Lịch sử) → TẠO (chọn 1–3 người trong 10 người gần
 * hạng mình trên bảng Tuần, chơi ván của mình trước) → KẾT QUẢ (App đưa vào qua prop `ket` sau ván). Ván chạy ở App.vue (thDang).
 * Luật thắng: NHIỀU XU HƠN thắng (hoà xu → nhanh hơn → ít lượt hơn).
 */
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import { Check, ChevronLeft, Clock, Copy, Eye, History, Link2, Minus, Play, Send, Swords, X } from 'lucide-vue-next';
import { THACH, xuThang } from '@mm/engine';
import { t, td, bcp, tTen } from '@/lib/i18n';
import { num } from '@/lib/format';
import { sfx } from '@/lib/audio';
import { rung } from '@/lib/rung';
import {
  chuXu, DAU_THACH, hop, taiHop, urlThach, xuVanDen, xuVanDi,
  type NguoiCong, type ThachDi, type UngVien
} from '@/lib/thach-dau';
import { vXemNguoi } from '@/lib/xem-nguoi';
import MatNguoi from './MatNguoi.vue';
import CoNuoc from './CoNuoc.vue';
import DauPremium from './DauPremium.vue';
import { suKien } from '@/lib/phan-tich';
import DongXu from './DongXu.vue';
import DauDebug from './DauDebug.vue';
import DoiDau from './DoiDau.vue';
import ViXuThach from './ViXuThach.vue';

export type KetThachHien =
  | { loai: 'dau'; soDu?: number; ten: NguoiCong; cuoc?: number; ket: 1 | 0 | -1; toi: { diem: number; ms: number; luot: number }; doi: { diem: number; ms: number; luot: number }; vanDoi: number; vanToi: number; soThe: number }
  | { loai: 'gui'; nguoi: NguoiCong[]; diem: number; ms: number; phi: number }
  | { loai: 'loi'; loi: string; ben?: 'nhan'; lai?: { soThe: number; nguoi: UngVien[] }; guiLai?: boolean };

const props = defineProps<{ xu: number; ket: KetThachHien | null; tab?: 'moi' | 'gui' | 'ls' }>();
const emit = defineEmits<{
  close: []; 'tao-moi': []; 'mo-link': [ma: string]; dau: [ma: string]; xem: [vanId: number, nhan: string, moc?: number]; 'lich-su': []; 'xong-ket': []; 'thach-lai': [nguoi: NguoiCong, soThe: number]; 'gui-lai': []; 'choi-lai': [soThe: number, nguoi: UngVien[]]
}>();

/** Bước TẠO là trang Thách mới (ThachMoi.vue, 11.12.2026) — "Tạo thách đấu" ở đây mở trang đó (`tao-moi`). */
type Buoc = 'hop' | 'ket';
const buoc = ref<Buoc>(props.ket ? 'ket' : 'hop');
/** Hộp chỉ còn Đã gửi + Lịch sử (11.12.2026): lời mời nhận được xem ở tab Thách đấu của sảnh Online (ThachTab.vue). */
/** Đã gửi: lời thách nhiều người (debug mời 20+) chỉ hiện 2 hàng lưới (`toiDa`), "+N" mở hết (11.12.2026: "lịch sử cũng quá to"). */
/** 13.12.2026 (chủ dự án: "nhiều người chơi tối đa 2 dòng nhưng vẫn có khoảng trống"): số ô theo SỐ CỘT thật của lưới, để 2 hàng
 *  luôn kín — 2×cột − 1 avatar + ô "+N". Cột = bề rộng .danh chia ô 48px + khe 2px (khớp `.luoi`). */
const soCot = ref(7);
const danhEl = ref<HTMLElement | null>(null);
let roDanh: ResizeObserver | null = null;
watch(danhEl, (el) => {
  roDanh?.disconnect();
  if (!el || typeof ResizeObserver === 'undefined') return;
  roDanh = new ResizeObserver(() => { const w = el.clientWidth - 24; if (w > 0) soCot.value = Math.max(3, Math.floor((w - 4 + 2) / 50)); });
  roDanh.observe(el);
});
onUnmounted(() => roDanh?.disconnect());
const toiDa = (g: { nguoi: unknown[] }): number => g.nguoi.length <= 2 * soCot.value ? g.nguoi.length : 2 * soCot.value - 1;
const moRong = ref<Record<string, boolean>>({});
const tab = ref<'gui' | 'ls'>(props.tab === 'ls' ? 'ls' : 'gui');
onMounted(() => { void taiHop(); });
/** NHẠC KẾT QUẢ (12.12.2026, chủ dự án duyệt mockup: "có cả nhạc nhé"): thắng = kèn + mưa xu + rung vui; thua = kèn buồn + mưa; hoà
 *  = tiếng hoà nhẹ. Hộp giữ khoá theo loại kết quả (App `:key`) nên mỗi kết quả phát đúng một lần. */
onMounted(() => {
  const k = props.ket;
  if (k?.loai !== 'dau') return;
  if (k.ket === 1) { sfx.thachThang(); rung.ghep(4); } else if (k.ket === -1) { sfx.thachThua(); rung.sai(); } else sfx.win();
});


/** VÍ XU CHẠY (23.12.2026): `soDu` = ví lúc có kết quả — cược đã trừ lúc vào bàn, thưởng/hoàn chưa về (về ở lần tải hộp ngay sau).
 *  Thắng: ví → ví + thưởng. Thua: ví trước khi đặt cược → ví. Hoà có cược: hoàn cược. Không đổi gì thì không hiện. */
const quaEl = ref<HTMLElement | null>(null);
const viKet = computed<{ truoc: number; sau: number } | null>(() => {
  const k = props.ket;
  if (k?.loai !== 'dau' || k.soDu == null) return null;
  const c = k.cuoc ?? 0, b = k.soDu;
  if (k.ket === 1) return c >= 0 && xuThang(c) > 0 ? { truoc: b, sau: b + xuThang(c) } : null;
  if (c <= 0) return null;
  return k.ket === -1 ? { truoc: b + c, sau: b } : { truoc: b, sau: b + c };
});

const giay = (ms: number): string => `${(ms / 1000).toLocaleString(bcp(), { minimumFractionDigits: 1, maximumFractionDigits: 1 })}s`;
const conGio = (han: number): string => {
  const p = Math.max(0, han - Date.now()) / 60_000;
  if (p >= 24 * 60) return t('thl.conNgay', { n: Math.floor(p / 1440) });
  return p >= 60 ? t('thd.conGio', { n: Math.floor(p / 60) }) : t('thd.conPhut', { n: Math.max(1, Math.floor(p)) });
};
const ngayChu = (luc: number): string => {
  const d = new Date(luc), h = new Date();
  const cung = (a: Date, b: Date): boolean => a.toDateString() === b.toDateString();
  if (cung(d, h)) return t('thd.homNay');
  if (cung(d, new Date(h.getTime() - 86_400_000))) return t('thd.homQua');
  return d.toLocaleDateString(bcp(), { day: 'numeric', month: 'long' });
};
const ten = (n: NguoiCong): string => n.name || t('thd.anDanh');
/** "3 phút trước" / "2 giờ trước" — một đơn vị, Intl dịch sẵn cho mọi ngôn ngữ. */
const lucTruoc = (luc: number): string => {
  const p = Math.round((luc - Date.now()) / 60_000);
  const f = new Intl.RelativeTimeFormat(bcp(), { numeric: 'auto' });
  return p > -60 ? f.format(Math.min(0, p), 'minute') : p > -1440 ? f.format(Math.round(p / 60), 'hour') : f.format(Math.round(p / 1440), 'day');
};
type NguoiDi = ThachDi['nguoi'][number];
/** Dấu góc dưới phải avatar: th = bạn thắng, tu = bạn thua, hoa, cho (chờ / đang đấu / hết hạn / bỏ). */
const dauTrang = (n: NguoiDi): 'th' | 'tu' | 'hoa' | 'cho' => n.trang === 'xong' ? (n.ket === 1 ? 'th' : n.ket === -1 ? 'tu' : 'hoa') : 'cho';
const dem = (g: ThachDi): { thang: number; thua: number; cho: number } => ({
  thang: g.nguoi.filter((n) => n.trang === 'xong' && n.ket === 1).length,
  thua: g.nguoi.filter((n) => n.trang === 'xong' && n.ket === -1).length,
  cho: g.nguoi.filter((n) => n.trang === 'cho' || n.trang === 'dang').length
});
/** Thẻ link: số người đấu hơn mốc của mình. */
const vuot = (g: ThachDi): number => g.nguoi.filter((n) => n.trang === 'xong' && n.ket === -1).length;
const daChep = ref<string | null>(null);
let henChep: ReturnType<typeof setTimeout> | undefined;
async function chepLink(ma: string): Promise<void> {
  sfx.select();
  try { await navigator.clipboard.writeText(urlThach(ma)); } catch { return; }
  daChep.value = ma;
  clearTimeout(henChep); henChep = setTimeout(() => { daChep.value = null; }, 2000);
  suKien('thach_link_chep', { loai: 'link', cho: 'da_gui' });
}

/* ---------- HỘP ---------- */

/** Lịch sử thách: lời mời đã xong / bỏ / hết hạn + từng người mình đã thách — mới nhất trước, nhóm theo ngày. */
interface DongLs { k: string; luc: number; ai: NguoiCong; tieuDe: string; phu: string; kq: 'thang' | 'thua' | 'hoa' | 'het' | 'bo' | 'cho'; xu: string; van: number | null; nhanXem: string; moc?: number }
const lichSu = computed<DongLs[]>(() => {
  const h = hop.value;
  if (!h) return [];
  const ra: DongLs[] = [];
  for (const d of h.den) {
    if (d.trang === 'cho' || d.trang === 'dang') continue;
    const k = d.toi?.ket;
    ra.push({
      k: `n-${d.ma}`, luc: d.luc, ai: d.tu, tieuDe: tTen('thd.xThachBan', { ten: ten(d.tu) }),
      phu: d.toi ? t('thd.soVs', { n: d.soThe, a: num(d.toi.diem), b: num(d.diem) }) : t('thd.nThe', { n: d.soThe }),
      kq: d.trang === 'het' ? 'het' : d.trang === 'bo' ? 'bo' : k === 1 ? 'thang' : k === 0 ? 'hoa' : 'thua',
      xu: chuXu(xuVanDen(d), num, (n) => t('thd.hoan', { n })) || '0', van: d.trang === 'xong' ? d.vanId : null, nhanXem: ten(d.tu), moc: d.toi?.diem
    });
  }
  for (const g of h.di) {
    for (const n of g.nguoi) {
      if (n.trang === 'cho' || n.trang === 'dang') continue;
      ra.push({
        k: `d-${g.ma}-${n.name}-${n.vanId ?? ''}`, luc: g.luc, ai: n, tieuDe: tTen('thd.banThachX', { ten: ten(n) }),
        phu: n.diem !== null ? t('thd.soVs', { n: g.soThe, a: num(g.diem), b: num(n.diem) }) : t('thd.nThe', { n: g.soThe }),
        kq: n.trang === 'het' ? 'het' : n.trang === 'bo' ? 'bo' : n.ket === 1 ? 'thang' : n.ket === 0 ? 'hoa' : 'thua',
        xu: chuXu(xuVanDi(g, n.ket, n.trang), num, (n2) => t('thd.hoan', { n: n2 })) || '0',
        van: n.vanId, nhanXem: ten(n), moc: g.diem
      });
    }
  }
  return ra.sort((a, b) => b.luc - a.luc);
});
const coNgay = (ds: { luc: number }[], i: number): string | null => {
  const n = ngayChu(ds[i]!.luc);
  return i === 0 || ngayChu(ds[i - 1]!.luc) !== n ? n : null;
};
const kqMot = (n: NguoiDi): string => (n.trang === 'xong' ? (n.ket === 1 ? 'thang' : n.ket === -1 ? 'thua' : 'het') : 'het');
const trangNguoi = (g: ThachDi, n: NguoiDi): string => {
  if (n.trang === 'xong') return n.ket === 1 ? t('thd.banThang') : n.ket === 0 ? t('thd.hoa') : t('thd.banThua');
  return td(`thd.trang.${n.trang}`) + (n.trang === 'cho' ? ` · ${conGio(g.han)}` : '');
};


/* ---------- KẾT QUẢ ---------- */
/** Xong màn KẾT QUẢ → về tab Thách đấu ở sảnh Online (11.12.2026, chủ dự án không biết "trang xem lời mời ở đâu": hộp này không còn
 *  là chỗ thứ hai xem lời mời — App nhận `xong-ket` rồi mở Online · Thách đấu). */
function veHop(): void {
  void taiHop();
  if (props.ket) { emit('xong-ket'); return; }
  buoc.value = 'hop';
}
function lui(): void {
  if (buoc.value === 'hop') emit('close');
  else veHop();
}
const tieuDe = computed(() => buoc.value === 'ket' ? t('thd.ketQua') : t('thd.ten'));
</script>

<template>
  <div class="overlay" role="dialog" aria-modal="true" aria-labelledby="thdTitle" @keydown.esc="lui">
    <div class="thd">
      <header class="thd-dau">
        <button class="btn thd-lui" type="button" :aria-label="t('menu.quayLai')" @click="lui"><ChevronLeft :size="22" /></button>
        <h2 id="thdTitle">{{ tieuDe }}</h2>
        <button v-if="buoc === 'hop'" class="btn thd-lui" :class="{ 'co-dau-debug': DAU_THACH }" type="button" :aria-label="t('lsv.ten')" :title="t('lsv.ten')" @click="emit('lich-su')"><History :size="20" /><DauDebug v-if="DAU_THACH" /></button>
        <span class="vi-xu"><DongXu :size="18" /><b>{{ num(xu) }}</b></span>
      </header>

      <!-- ===== HỘP ===== -->
      <template v-if="buoc === 'hop'">
        <div class="tabs hai-tab" role="tablist">
          <button class="thach th-nho" :class="{ 'th-tim': tab === 'gui' }" role="tab" type="button" :aria-selected="tab === 'gui'" @click="tab = 'gui'">{{ t('thd.tab.gui') }}</button>
          <button class="thach th-nho" :class="{ 'th-tim': tab === 'ls' }" role="tab" type="button" :aria-selected="tab === 'ls'" @click="tab = 'ls'">{{ t('thd.tab.ls') }}</button>
        </div>

        <div ref="danhEl" class="danh">
          <p v-if="!hop" class="trong mut">{{ t('thd.dangTai') }}</p>
          <template v-else-if="tab === 'gui'">
            <!-- Đã gửi gọn (11.12.2026, mockup duyệt https://claude.ai/artifact/KTZ7ZYWYZBdh8r324suM62): nhãn ngày, thẻ không icon gửi,
                 chip ✓/✗/đồng hồ bên phải, người nhận là lưới avatar màu + vương miện + cờ + dấu trạng thái; thẻ link có Chép. -->
            <template v-for="(g, gi) in hop.di" :key="g.ma">
              <div v-if="coNgay(hop.di, gi)" class="ngay">{{ coNgay(hop.di, gi) }}</div>
              <!-- MỘT người nhận → một dòng như Lịch sử (13.12.2026, chủ dự án: "nếu chỉ có 1 người chơi thì cho thành 1 dòng như bên ngoài… cho gọn") -->
              <div v-if="!g.link && g.nguoi.length === 1" class="tam moi gon mot">
                <div class="tr">
                  <component :is="g.nguoi[0]!.vanId ? 'button' : 'span'" class="ngn mot-av" :class="{ 'co-xem': !!g.nguoi[0]!.vanId }" :type="g.nguoi[0]!.vanId ? 'button' : undefined" :aria-label="ten(g.nguoi[0]!)" @click="g.nguoi[0]!.vanId && emit('xem', g.nguoi[0]!.vanId, ten(g.nguoi[0]!), g.diem)">
                    <span v-xem-nguoi="{ ...g.nguoi[0]!, ten: ten(g.nguoi[0]!), tu: 'thach' }" class="av" :class="{ 'vong-mau': !!g.nguoi[0]!.mau }" :style="g.nguoi[0]!.mau ? { '--m': g.nguoi[0]!.mau } : undefined"><MatNguoi :mat="g.nguoi[0]!.mat" /><DauPremium :loai="g.nguoi[0]!.hh" /><CoNuoc :qg="g.nguoi[0]!.qg" goc /><i class="ttd" :class="dauTrang(g.nguoi[0]!)"><Check v-if="dauTrang(g.nguoi[0]!) === 'th'" :stroke-width="4" /><X v-else-if="dauTrang(g.nguoi[0]!) === 'tu'" :stroke-width="4" /><Minus v-else-if="dauTrang(g.nguoi[0]!) === 'hoa'" :stroke-width="4" /><Clock v-else :stroke-width="3.2" /></i></span>
                  </component>
                  <span class="n"><b>{{ ten(g.nguoi[0]!) }}</b><span class="mut">{{ t('thd.nThe', { n: g.soThe }) }}<template v-if="(g.cuoc ?? 0) > 0"> · {{ t('thd.cuoc.cuocX', { n: num(g.cuoc ?? 0) }) }}</template> · {{ lucTruoc(g.luc) }}</span><span class="mut">{{ t('thd.mocCuaBan', { x: num(g.diem), t: giay(g.ms) }) }}</span></span>
                  <span class="kqn" :class="kqMot(g.nguoi[0]!)">{{ g.nguoi[0]!.trang === 'xong' ? trangNguoi(g, g.nguoi[0]!) : td(`thd.trang.${g.nguoi[0]!.trang}`) }}<small v-if="g.nguoi[0]!.trang === 'cho'">{{ conGio(g.han) }}</small></span>
                  <button v-if="g.nguoi[0]!.vanId" class="btn mxem" type="button" :aria-label="t('thd.xemLai')" @click="emit('xem', g.nguoi[0]!.vanId!, ten(g.nguoi[0]!), g.diem)"><Play :size="16" /></button>
                </div>
              </div>
              <div v-else class="tam moi gon">
                <div class="tr">
                  <span v-if="g.link" class="ic lk-ic"><Link2 :size="18" :stroke-width="2.5" /></span>
                  <span class="n"><b>{{ t('thd.nThe', { n: g.soThe }) }}<template v-if="g.link"> · {{ t('thd.cachLink') }}</template><template v-else-if="(g.cuoc ?? 0) > 0"> · {{ t('thd.cuoc.cuocX', { n: num(g.cuoc ?? 0) }) }}</template></b><span class="mut">{{ t('thd.mocCuaBan', { x: num(g.diem), t: giay(g.ms) }) }} · {{ lucTruoc(g.luc) }}</span></span>
                  <span v-if="!g.link" class="tom">
                    <span v-if="dem(g).thang" class="p th"><Check :size="11" :stroke-width="4" />{{ dem(g).thang }}</span>
                    <span v-if="dem(g).thua" class="p tu"><X :size="11" :stroke-width="4" />{{ dem(g).thua }}</span>
                    <span v-if="dem(g).cho" class="p cho"><Clock :size="11" :stroke-width="3.2" />{{ dem(g).cho }}</span>
                  </span>
                  <button v-else class="btn mxem" type="button" :aria-label="t('thd.moLink')" :title="t('thd.moLink')" @click="emit('mo-link', g.ma)"><Link2 :size="16" /></button>
                </div>
                <template v-if="g.link">
                  <div class="lk-o"><span class="url">{{ urlThach(g.ma) }}</span><button class="btn thach th-nho chep" type="button" @click="chepLink(g.ma)"><Check v-if="daChep === g.ma" :size="15" :stroke-width="3" /><Copy v-else :size="15" :stroke-width="2.6" />{{ t('thl.chep') }}</button></div>
                  <div class="lk-so">{{ t('thd.daDauLink', { n: g.nguoi.length, m: THACH.LINK_TOI_DA }) }}<template v-if="vuot(g)"> · <span class="xanh">{{ t('thd.vuotMoc', { n: vuot(g) }) }}</span></template></div>
                </template>
                <div v-else class="luoi">
                  <component :is="n.vanId ? 'button' : 'div'" v-for="(n, i) in (moRong[g.ma] ? g.nguoi : g.nguoi.slice(0, toiDa(g)))" :key="i" class="ngn" :class="{ 'co-xem': !!n.vanId }" :type="n.vanId ? 'button' : undefined" :title="`${ten(n)} · ${trangNguoi(g, n)}`" @click="n.vanId && emit('xem', n.vanId, ten(n), g.diem)">
                    <span v-xem-nguoi="{ ...n, ten: ten(n), tu: 'thach' }" class="av" :class="{ 'vong-mau': !!n.mau }" :style="n.mau ? { '--m': n.mau } : undefined"><MatNguoi :mat="n.mat" /><DauPremium :loai="n.hh" /><CoNuoc :qg="n.qg" goc /><i class="ttd" :class="dauTrang(n)"><Check v-if="dauTrang(n) === 'th'" :stroke-width="4" /><X v-else-if="dauTrang(n) === 'tu'" :stroke-width="4" /><Minus v-else-if="dauTrang(n) === 'hoa'" :stroke-width="4" /><Clock v-else :stroke-width="3.2" /></i></span>
                    <span class="tn">{{ ten(n) }}</span>
                  </component>
                  <div v-if="!moRong[g.ma] && g.nguoi.length > toiDa(g)" class="ngn"><button class="them-o thach th-nho" type="button" :aria-label="`+${g.nguoi.length - toiDa(g)}`" @click="sfx.select(); moRong[g.ma] = true">+{{ g.nguoi.length - toiDa(g) }}</button></div>
                </div>
              </div>
            </template>
            <p v-if="!hop.di.length" class="trong mut">{{ t('thd.chuaGui') }}</p>
          </template>
          <template v-else>
            <template v-for="(r, i) in lichSu" :key="r.k">
              <div v-if="coNgay(lichSu, i)" class="ngay">{{ coNgay(lichSu, i) }}</div>
              <div class="ls">
                <span v-xem-nguoi="{ ...r.ai, ten: ten(r.ai), tu: 'thach' }" class="av nho" :class="{ 'vong-mau': !!r.ai.mau }" :style="r.ai.mau ? { '--m': r.ai.mau } : undefined"><MatNguoi :mat="r.ai.mat" /></span>
                <span class="n"><b><ChuTen :chu="r.tieuDe" /><CoNuoc :qg="r.ai.qg" /></b><span class="mut">{{ r.phu }}</span></span>
                <span class="kqn" :class="r.kq">{{ td(`thd.kq.${r.kq}`) }}<small>{{ r.xu }}</small></span>
                <button v-if="r.van" class="btn mxem" type="button" :aria-label="t('thd.xemLai')" @click="emit('xem', r.van, r.nhanXem, r.moc)"><Play :size="16" /></button>
              </div>
            </template>
            <p v-if="!lichSu.length" class="trong mut">{{ t('thd.chuaCoLs') }}</p>
          </template>
        </div>

      </template>

      <!-- ===== KẾT QUẢ ===== -->
      <template v-else-if="ket">
        <div class="ket">
          <template v-if="ket.loai === 'dau'">
            <!-- Màn kết quả mới (11.12.2026, mockup duyệt https://claude.ai/artifact/DY76HFmaMwmYT4KLHTWmKc) -->
            <!-- 12.12.2026 (mockup duyệt https://claude.ai/artifact/QyHV3vkgFDY52MbZMFwqgb): thắng vui, thua buồn + nhạc (`amKet`) -->
            <DoiDau cam-xuc :ket="ket.ket" :doi="ket.ten" :tieu-de="ket.ket === 1 ? t('thd.banThangKq') : ket.ket === 0 ? t('thd.hoa') : t('thd.thuaMatRoi')" />
            <div class="so-sanh">
              <div><span :class="{ hon: ket.toi.diem > ket.doi.diem }"><DongXu :size="17" />{{ num(ket.toi.diem) }}</span><small>{{ t('thd.cs.xu') }}</small><span :class="{ hon: ket.doi.diem > ket.toi.diem }"><DongXu :size="17" />{{ num(ket.doi.diem) }}</span></div>
              <div><span :class="{ hon: ket.toi.ms < ket.doi.ms }">{{ giay(ket.toi.ms) }}</span><small>{{ t('thd.cs.tg') }}</small><span :class="{ hon: ket.doi.ms < ket.toi.ms }">{{ giay(ket.doi.ms) }}</span></div>
              <div><span :class="{ hon: ket.toi.luot < ket.doi.luot }">{{ ket.toi.luot }}</span><small>{{ t('thd.cs.luot') }}</small><span :class="{ hon: ket.doi.luot < ket.toi.luot }">{{ ket.doi.luot }}</span></div>
            </div>
            <div v-if="ket.ket === 1 && (ket.cuoc ?? 0) >= 0" ref="quaEl" class="the-qua lap"><DongXu :size="30" /><span><b>+{{ num(xuThang(ket.cuoc ?? 0)) }}</b><small>{{ (ket.cuoc ?? 0) > 0 ? (ket.toi.diem === ket.doi.diem ? t('thd.anTronCuocBang') : t('thd.anTronCuoc', { n: num(Math.abs(ket.toi.diem - ket.doi.diem)) })) : t('thd.thuongThang') }}</small></span></div>
            <div v-else-if="ket.ket === -1 && (ket.cuoc ?? 0) > 0" ref="quaEl" class="the-qua mat-cuoc"><DongXu :size="30" class="xu-xam" /><span><b>−{{ num(ket.cuoc ?? 0) }}</b><small>{{ ket.toi.diem === ket.doi.diem ? t('thd.matCuocBang') : t('thd.matCuoc', { n: num(Math.abs(ket.toi.diem - ket.doi.diem)) }) }}</small></span></div>
            <div v-else ref="quaEl" class="the-qua xam"><span><b><ChuTen :chu="ket.ket === 1 ? t('thd.banThangKq') : ket.ket === -1 ? ((ket.cuoc ?? 0) < 0 ? tTen('thd.kp.thuaPhu', { ten: ten(ket.ten) }) : tTen('thd.hoNhanXu', { ten: ten(ket.ten), n: num(xuThang(ket.cuoc ?? 0)) })) : ((ket.cuoc ?? 0) > 0 ? t('thd.cuoc.hoaHoan', { n: num(ket.cuoc ?? 0) }) : t('thd.hoaKhongAi'))" /></b><small><ChuTen :chu="ket.toi.diem === ket.doi.diem ? tTen('thd.bangXu', { ten: ten(ket.ten) }) : tTen(ket.toi.diem > ket.doi.diem ? 'thd.honXu' : 'thd.kemXu', { ten: ten(ket.ten), n: num(Math.abs(ket.toi.diem - ket.doi.diem)) })" /></small></span></div>
            <ViXuThach v-if="viKet" :truoc="viKet.truoc" :sau="viKet.sau" :tu-el="quaEl" />
            <div class="day">
              <button v-if="ket.ten.tk" class="btn-primary thach" :class="ket.ket === 1 ? 'th-cam' : 'th-tim'" type="button" @click="emit('thach-lai', ket.ten, ket.soThe)"><Swords :size="18" :stroke-width="2.6" /> {{ tTen(ket.ket === 1 ? 'thd.thachTiep' : ket.ket === -1 ? 'thd.goLai' : 'thd.thachLai', { ten: ten(ket.ten) }) }}</button>
              <div class="hai">
                <button v-if="ket.vanDoi" class="btn thach" type="button" @click="emit('xem', ket.vanDoi, ten(ket.ten), ket.toi.diem)"><Eye :size="16" /> {{ t('thd.xemVanHoNgan') }}</button>
                <button class="btn thach" type="button" @click="veHop">{{ t('thd.loiMoiKhac') }}</button>
              </div>
            </div>
          </template>
          <template v-else-if="ket.loai === 'gui'">
            <p class="kq thang">{{ t('thd.daGui') }}</p>
            <p class="mut ghi">{{ t('thd.daGuiPhu', { x: num(ket.diem), t: giay(ket.ms) }) }}</p>
            <div class="cs giua"><span v-for="(n, i) in ket.nguoi" :key="i"><span class="mat-nho"><MatNguoi :mat="n.mat" /></span> {{ ten(n) }}</span></div>
            <p class="mut ghi">{{ t('thd.daTruPhi', { n: num(ket.phi) }) }}</p>
            <div class="day"><button class="btn-primary thach th-tim" type="button" @click="veHop">{{ t('thd.xong') }}</button></div>
          </template>
          <template v-else>
            <!-- Màn lỗi theo từng bên (11.12.2026 rà soát): người nhận không thấy "Bạn chưa gửi lời thách nào"; có Gửi lại / Chơi lại -->
            <p class="kq" :class="ket.loi === 'mangKet' ? '' : 'thua'">{{ ket.loi === 'mangKet' ? t('thd.daLuuKet') : ket.ben === 'nhan' ? t('thd.khongDauDuoc') : t('thd.chuaGui') }}</p>
            <p class="mut ghi">{{ td(`thd.loi.${['hetLuot', 'ngoaiCuaSo', 'dayHop', 'chuaXong', 'mang', 'mangKet', 'het', 'daDau', 'khongCo'].includes(ket.loi) ? ket.loi : 'khac'}`) }}</p>
            <div class="day">
              <button v-if="ket.guiLai" class="btn-primary thach th-tim" type="button" @click="emit('gui-lai')"><Send :size="18" /> {{ t('thd.guiLai') }}</button>
              <button v-else-if="ket.lai && ket.loi === 'chuaXong'" class="btn-primary thach th-tim" type="button" @click="emit('choi-lai', ket.lai.soThe, ket.lai.nguoi)"><Play :size="18" /> {{ t('thd.choiLai') }}</button>
              <button v-if="ket.guiLai || (ket.lai && ket.loi === 'chuaXong')" class="btn thach" type="button" @click="veHop">{{ t('thd.xong') }}</button>
              <button v-else class="btn-primary thach th-tim" type="button" @click="veHop">{{ t('thd.xong') }}</button>
            </div>
          </template>
        </div>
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
.thd {
  --tim: #8a5cf6; --timd: #5b34c2; --o: #f1f4fb; --ov: #d5def3; --xanh: #2fae4a; --do: #e5485c; --vang: #d99a00;
  width: min(410px, 100%); height: min(720px, 100%); display: flex; flex-direction: column; gap: 10px;
  padding: 14px 14px 16px; background: var(--panel-solid, #fff); border-radius: 28px; overflow: hidden; color: var(--fg);
}
:global([data-theme='dark'] .thd) { --o: #262d5e; --ov: #3a4384; --xanh: #4cc964; --do: #ff6b7d; --vang: #f2bf3a; }
.thd-dau { display: flex; align-items: center; gap: 8px; }
.thd-dau h2 { flex: 1; min-width: 0; margin: 0; font-family: var(--font-display); font-weight: 900; font-size: 19px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.thd-lui { width: 38px; height: 38px; min-height: 38px; padding: 0; display: grid; place-items: center; flex: none; }
.vi-xu { display: inline-flex; align-items: center; gap: 4px; flex: none; padding: 3px 10px 3px 4px; border-radius: 99px; background: var(--o);
  box-shadow: 0 3px 0 var(--ov); font-family: var(--font-display); font-weight: 800; font-size: 14px; font-variant-numeric: tabular-nums; }
.mut { color: var(--muted); font-size: 12.5px; }
.luot { display: flex; align-items: center; gap: 8px; padding: 8px 12px; border-radius: 14px; background: var(--o); }
.luot-n { font-weight: 800; font-size: 13px; }
.luot .mut { margin-inline-start: auto; white-space: nowrap; }
.pips { display: inline-flex; gap: 4px; }
.pips i { width: 14px; height: 8px; border-radius: 4px; background: var(--ov); }
.pips i.on { background: var(--tim); }
.tabs { display: grid; grid-template-columns: repeat(3, 1fr); gap: 4px; padding: 4px; border-radius: 14px; background: var(--o); }
.tabs button { position: relative; min-height: 36px; border: 0; border-radius: 10px; background: none; color: var(--muted); font-family: var(--font-display); font-weight: 800; font-size: 14px; }
.tabs button[aria-selected='true'] { background: var(--tim); color: #fff; }
.tabs button[aria-selected='true'] .so { background: #fff; color: var(--tim); }
.so { display: inline-grid; place-items: center; min-width: 18px; height: 18px; margin-inline-start: 5px; padding: 0 5px; border-radius: 9px; background: var(--do); color: #fff; font-size: 11px; }
.danh { flex: 1; min-height: 0; overflow-y: auto; display: flex; flex-direction: column; gap: 8px; padding: 2px 2px 6px; }
.trong { text-align: center; padding: 24px 12px; margin: 0; font-size: 14px; }
.tam { padding: 12px; border-radius: 18px; background: var(--o); box-shadow: 0 3px 0 var(--ov); display: grid; gap: 8px; }
.tr { display: flex; align-items: center; gap: 10px; }
.n { flex: 1; min-width: 0; display: flex; flex-direction: column; line-height: 1.3; }
.n b { font-size: 15px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.av { position: relative; width: 42px; height: 42px; flex: none; display: grid; place-items: center; border-radius: 12px; background: var(--panel-solid, #fff); font-size: 24px; }
.av.nho { width: 34px; height: 34px; font-size: 19px; border-radius: 10px; }
.av.vong-mau { background: var(--m); }
.ic { width: 42px; height: 42px; flex: none; display: grid; place-items: center; border-radius: 12px; background: var(--tim); color: #fff; }
.cs { display: flex; flex-wrap: wrap; gap: 6px; font-size: 12.5px; font-weight: 700; }
.cs span { display: inline-flex; align-items: center; gap: 4px; padding: 3px 9px; border-radius: 99px; background: var(--panel-solid, #fff); }
.cs .het { color: var(--do); }
.cs .xanh { color: var(--xanh); }
.cs .do { color: var(--do); }
.cs.giua { justify-content: center; }
.mat-nho { font-size: 15px; }
.them-cs { min-height: 26px; padding: 0 10px; font-size: 12.5px; font-weight: 800; border-radius: 99px; }
.n b :deep(.co-nuoc), .cs :deep(.co-nuoc) { margin-inline-start: 4px; }
.hai { display: grid; grid-template-columns: 1fr 1.4fr; gap: 8px; }
.hai .btn-primary, .day .btn-primary { margin-top: 0; min-height: 46px; display: inline-flex; align-items: center; justify-content: center; gap: 6px; }
.hai .btn { display: inline-flex; align-items: center; justify-content: center; gap: 4px; }
.ngay { margin: 6px 4px 0; font-size: 12px; font-weight: 800; color: var(--muted); text-transform: uppercase; letter-spacing: .04em; }
.ls { display: flex; align-items: center; gap: 10px; padding: 8px 10px; border-radius: 14px; background: var(--o); }
.kqn { display: flex; flex-direction: column; align-items: flex-end; font-family: var(--font-display); font-weight: 900; font-size: 14px; white-space: nowrap; }
.kqn small { font-family: inherit; font-weight: 700; font-size: 11.5px; color: var(--muted); }
.kqn.thang { color: var(--xanh); }
.kqn.thua { color: var(--do); }
.kqn.het, .kqn.bo { color: var(--muted); }
.mxem { width: 34px; height: 34px; min-height: 34px; padding: 0; display: grid; place-items: center; flex: none; border-radius: 11px; }
.day { display: grid; gap: 8px; }
.day .btn-primary { min-height: 50px; }
.thd-lui.co-dau-debug { position: relative; }
.tabs.cach, .tabs.hai-tab { grid-template-columns: 1fr 1fr; }
.tabs.cach button { display: inline-flex; align-items: center; justify-content: center; gap: 6px; }
.link-gt p { margin: 0; font-size: 14px; line-height: 1.4; }
.link-gt ul { margin: 0; padding-inline-start: 20px; display: grid; gap: 4px; font-size: 13px; }
.link-day { margin-top: auto; }
.seg { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; }
.seg .btn { min-height: 40px; font-weight: 800; }
.seg .btn[aria-checked='true'] { background: var(--tim); color: #fff; border-color: var(--timd); }
.pham { display: flex; align-items: center; gap: 8px; font-size: 12.5px; color: var(--muted); }
.pham > span { flex: 1; }
.loc-ol { min-height: 32px; padding: 0 10px; display: inline-flex; align-items: center; gap: 5px; font-size: 13px; font-weight: 800; }
.loc-ol[aria-pressed='true'] { border-color: var(--xanh); color: var(--xanh); }
.dot { width: 9px; height: 9px; border-radius: 50%; background: var(--xanh); display: inline-block; }
.av .dot { position: absolute; right: -2px; bottom: -2px; border: 2px solid var(--panel-solid, #fff); }
.dot.ban { background: var(--vang); }
.ng { display: flex; align-items: center; gap: 10px; padding: 8px 10px; border: 2px solid transparent; border-radius: 16px; background: var(--o); color: inherit; text-align: start; font: inherit; box-shadow: 0 3px 0 var(--ov); }
.ng[aria-pressed='true'] { border-color: var(--tim); }
.ng:disabled { opacity: .5; }
.hg { width: 34px; flex: none; font-family: var(--font-display); font-weight: 900; font-size: 13px; color: var(--muted); }
.tick { width: 26px; height: 26px; flex: none; display: grid; place-items: center; border-radius: 50%; background: var(--ov); color: transparent; }
.ng[aria-pressed='true'] .tick { background: var(--tim); color: #fff; }
.chot { gap: 8px; }
.chon-dong { display: flex; align-items: center; gap: 6px; }
.chon-dong .mut { flex: 1; font-weight: 700; }
.phi { display: flex; align-items: center; gap: 5px; font-size: 14px; }
.phi span { flex: 1; }
.chot .btn-primary { margin-top: 0; display: inline-flex; align-items: center; justify-content: center; gap: 6px; }
.ghi { text-align: center; margin: 0; }
.ket { flex: 1; display: flex; flex-direction: column; gap: 12px; padding-top: 8px; }
.kq { margin: 0; text-align: center; font-family: var(--font-display); font-weight: 900; font-size: 30px; }
.kq.thang { color: var(--xanh); }
.kq.thua { color: var(--do); }
.vs { display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; gap: 8px; }
.nguoi { display: flex; flex-direction: column; align-items: center; gap: 4px; padding: 12px 8px; border-radius: 18px; background: var(--o); border: 2px solid transparent; font-size: 12.5px; color: var(--muted); }
.nguoi.thang { border-color: var(--xanh); }
.nguoi b { display: inline-flex; align-items: center; gap: 4px; font-family: var(--font-display); font-size: 22px; color: var(--fg); font-variant-numeric: tabular-nums; }
.ten-vs { font-weight: 800; color: var(--fg); font-size: 14px; }
.x { font-family: var(--font-display); font-weight: 900; color: var(--muted); }
.thuong { align-self: center; display: inline-flex; align-items: center; gap: 8px; padding: 8px 18px; border-radius: 99px; background: var(--o); box-shadow: 0 3px 0 var(--ov);
  font-family: var(--font-display); font-weight: 900; font-size: 24px; color: var(--vang); }
.ket .day { margin-top: auto; }
.so-sanh { display: grid; border-radius: 18px; background: var(--o); box-shadow: inset 0 0 0 1.5px var(--ov); overflow: hidden; }
.so-sanh div { display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; gap: 8px; padding: 9px 12px; }
.so-sanh div + div { border-top: 1.5px solid var(--ov); }
.so-sanh span { display: inline-flex; align-items: center; gap: 5px; font-family: var(--font-display); font-weight: 900; font-size: 18px; font-variant-numeric: tabular-nums; }
.so-sanh span:last-child { justify-content: flex-end; }
.so-sanh small { min-width: 64px; text-align: center; color: var(--muted); font-size: 12px; font-weight: 700; }
.so-sanh .hon { color: #2f9e5a; }
.so-sanh .hon::after { content: '▲'; font-size: 10px; }
:global([data-theme='dark'] .so-sanh .hon) { color: #5fd68a; }
.the-qua {
  display: flex; align-items: center; justify-content: center; gap: 10px; padding: 10px 14px; border-radius: 18px; text-align: start;
  background: linear-gradient(#fff4c8, #ffe48a); color: #7a5200; box-shadow: 0 4px 0 #d9a92a, inset 0 0 0 1.5px #f2c94c;
}
:global([data-theme='dark'] .the-qua:not(.xam):not(.mat-cuoc)) { background: linear-gradient(#5a4512, #3e2f0b); color: #ffd96a; box-shadow: 0 4px 0 #2a1f06, inset 0 0 0 1.5px #8a6a1c; }
.the-qua > span { display: grid; line-height: 1.2; }
.the-qua b { font-family: var(--font-display); font-weight: 900; font-size: 26px; }
.the-qua small { font-size: 12px; font-weight: 700; opacity: .85; }
.the-qua.xam { background: var(--o); color: var(--muted); box-shadow: inset 0 0 0 1.5px var(--ov); text-align: center; }
.the-qua.xam b { font-size: 17px; color: var(--fg); }
/* Thắng: thẻ thưởng nảy + vệt sáng lướt; thua: thẻ mất cược đỏ nhạt, đồng xu xám (mockup https://claude.ai/artifact/QyHV3vkgFDY52MbZMFwqgb) */
.the-qua.lap { position: relative; overflow: hidden; animation: tq-nay .9s .35s cubic-bezier(.3, 1.6, .5, 1) both; }
.the-qua.lap::after {
  content: ''; position: absolute; inset: 0; pointer-events: none; transform: translateX(-100%);
  background: linear-gradient(105deg, transparent 35%, rgba(255, 255, 255, .55) 50%, transparent 65%); animation: tq-lap 2.4s 1s ease-in-out infinite;
}
.the-qua.mat-cuoc { background: var(--o); color: var(--muted); box-shadow: inset 0 0 0 1.5px var(--ov); }
.the-qua.mat-cuoc b { color: #e2475c; font-size: 24px; }
:global([data-theme='dark'] .the-qua.mat-cuoc b) { color: #ff8593; }
.xu-xam { filter: grayscale(1); opacity: .7; }
@keyframes tq-nay { 0% { transform: scale(.3); opacity: 0; } 60% { transform: scale(1.08); opacity: 1; } 100% { transform: scale(1); } }
@keyframes tq-lap { 60%, 100% { transform: translateX(100%); } }
@media (prefers-reduced-motion: reduce) { .the-qua.lap, .the-qua.lap::after { animation: none; } .the-qua.lap::after { display: none; } }
.ket .day .hai { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.ket .day .btn-primary { display: inline-flex; align-items: center; justify-content: center; gap: 7px; }
.ket .day .btn { min-height: 44px; display: inline-flex; align-items: center; justify-content: center; gap: 6px; }
/* Đã gửi gọn (mockup https://claude.ai/artifact/KTZ7ZYWYZBdh8r324suM62) */
.tam.gon { grid-template-columns: minmax(0, 1fr); padding: 10px; gap: 9px; border-radius: 16px; }
.tam.gon .tr { gap: 9px; }
.tam.gon .n b { font-family: var(--font-display); font-weight: 900; }
.tam.gon .n .mut { font-size: 11.5px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ic.lk-ic { width: 34px; height: 34px; border-radius: 11px; background: linear-gradient(#6fb6ff, #3f7fe0); box-shadow: 0 2px 0 #2a5bb0; }
.tom { display: flex; gap: 3px; flex: none; }
.tam.mot .n { display: grid; min-width: 0; flex: 1; }
.tam.mot .n b { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.mot-av { flex: none; }
.tam.mot .tr { gap: 13px; }
.p { display: inline-flex; align-items: center; gap: 3px; padding: 2px 7px 2px 5px; border-radius: 99px; font-size: 11px; font-weight: 800; white-space: nowrap; font-variant-numeric: tabular-nums; }
.p.th { background: #22b35e; color: #fff; }
.p.tu { background: #e5484d; color: #fff; }
.p.cho { background: color-mix(in srgb, var(--fg) 10%, transparent); color: var(--muted); }
.luoi { display: grid; grid-template-columns: repeat(auto-fill, minmax(48px, 1fr)); gap: 8px 2px; padding: 2px 2px 0; }
.ngn { display: grid; justify-items: center; gap: 3px; min-width: 0; padding: 0; border: 0; background: none; color: inherit; font: inherit; }
.ngn.co-xem { cursor: pointer; }
.ngn .av { width: 40px; height: 40px; border-radius: 12px; font-size: 22px; box-shadow: 0 2px 0 rgba(0, 0, 0, .18); }
.ngn .tn { max-width: 56px; font-size: 10.5px; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.them-o { width: 40px; height: 40px; min-height: 40px; padding: 0; border-radius: 13px; display: grid; place-items: center; font: 900 15px var(--font-display); }
.ttd { position: absolute; right: -4px; bottom: -4px; z-index: 1; width: 17px; height: 17px; border-radius: 50%; display: grid; place-items: center; font-style: normal; color: #fff; background: #8890b5; box-shadow: 0 0 0 2px var(--o); }
.ttd svg { width: 10px; height: 10px; }
.ttd.th { background: #22b35e; }
.ttd.tu { background: #e5484d; }
.lk-o { display: flex; align-items: center; gap: 8px; padding: 5px 5px 5px 10px; border-radius: 12px; background: color-mix(in srgb, var(--fg) 6%, transparent); }
.url { flex: 1; min-width: 0; font-size: 12px; font-weight: 700; color: #6a4fd6; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
:global([data-theme='dark'] .thd .url) { color: #a993ff; }
.chep { flex: none; min-height: 32px; padding: 0 10px; display: inline-flex; align-items: center; gap: 5px; font-size: 13px; font-weight: 800; }
.lk-so { padding: 0 4px; font-size: 12px; font-weight: 700; color: var(--muted); }
.lk-so b { color: var(--fg); }
.lk-so .xanh { color: var(--xanh); }
</style>
