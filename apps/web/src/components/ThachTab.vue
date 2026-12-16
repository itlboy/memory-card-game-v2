<script setup lang="ts">
import ChuTen from '@/components/ChuTen.vue';
/**
 * TAB THÁCH ĐẤU TRONG MÀN ONLINE (11.12.2026, mockup A duyệt https://claude.ai/artifact/3wYuXCsC7BYFetTGJGFSXi — chủ dự án: "nên suy
 * nghĩ lại chỗ đặt tính năng này"; Thách đấu rời Chơi nhanh, về cạnh Phòng chơi vì cùng là chơi với người). Chỉ khi DEBUG.
 * Lời mời nhận được (Đấu ngay trên dòng) · Đã gửi · Lịch sử · Thách mới.
 * ĐÃ GỬI + LỊCH SỬ HIỆN THẲNG (11.12.2026, mockup duyệt https://claude.ai/artifact/CnYtBUqYzg7BrUvegze1bA — chủ dự án: "ít thì hiện hết,
 * nhiều thì có nút view all"): ≤ HIEN_TOI_DA dòng hiện hết; nhiều hơn → HIEN_TOI_DA dòng mới nhất + "Xem tất cả (N)" mở hộp ThachDau
 * đúng tab. Mục rỗng thì ẩn. Bấm dòng đã đấu xong → xem ván của người kia.
 */
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { ChevronRight, Play, Plus, Swords, X } from 'lucide-vue-next';
import { num } from '@/lib/format';
import { t, tTen } from '@/lib/i18n';
import { sfx } from '@/lib/audio';
import { suKien } from '@/lib/phan-tich';
import { boThach, DAU_THACH, chuXu, hop, moiCho, taiHop, xuVanDen, xuVanDi, type NguoiCong, type ThachDen } from '@/lib/thach-dau';
import { vXemNguoi } from '@/lib/xem-nguoi';
import MatNguoi from './MatNguoi.vue';
import DauDebug from './DauDebug.vue';
import DauPremium from './DauPremium.vue';
import CoNuoc from './CoNuoc.vue';
import HoiThongBao from './HoiThongBao.vue';
import { nenHoi } from '@/lib/thong-bao';

const emit = defineEmits<{ dau: [ma: string]; hop: [tab: 'gui' | 'ls']; moi: []; xem: [vanId: number, nhan: string, moc?: number] }>();
const HIEN_TOI_DA = 3;
onMounted(() => { void taiHop(); });

/*
 * LỊCH SỬ TỰ GIÃN (12.12.2026, mockup duyệt https://claude.ai/artifact/QyHV3vkgFDY52MbZMFwqgb — chủ dự án: "màn còn trống thì nên tự
 * tính số dòng theo chỗ trống, giống bảng xếp hạng"): đo chỗ còn lại dưới tiêu đề Lịch sử trong khung cuộn, chia theo cao một dòng;
 * thừa dòng thì chừa chỗ cho nút "Xem tất cả". Ít nhất HIEN_TOI_DA dòng (màn quá thấp thì khung tự cuộn như cũ).
 */
/** Dải "Đừng lỡ lời thách" (lib/thong-bao `nenHoi('tab')`): có lời chờ + app có push + chưa nhận tin thách. */
const daXongHoi = ref(false);
const hoiTab = computed(() => !daXongHoi.value && moiCho.value.length > 0 && nenHoi('tab'));
const dsEl = ref<HTMLElement | null>(null);
const lsMuc = ref<HTMLElement | null>(null);
const soLs = ref(HIEN_TOI_DA);
const KHOANG = 8, CAO_NUT_HET = 46, DONG_MAC_DINH = 52;
function doLs(): void {
  const ds = dsEl.value, muc = lsMuc.value;
  if (!ds || !muc) return;
  const dong = ds.querySelector<HTMLElement>('.dong.ls');
  const cao = dong?.offsetHeight || DONG_MAC_DINH;
  const con = ds.clientHeight - (muc.offsetTop + muc.offsetHeight) - KHOANG - 8;   // 8 = đệm dưới khung cuộn
  const vua = (h: number) => Math.floor((h + KHOANG) / (cao + KHOANG));
  let n = vua(con);
  if (n < lsDs.value.length) n = vua(con - CAO_NUT_HET);
  soLs.value = Math.max(HIEN_TOI_DA, n);
}
let ro: ResizeObserver | null = null;
onMounted(() => {
  if (typeof ResizeObserver !== 'undefined' && dsEl.value) { ro = new ResizeObserver(() => doLs()); ro.observe(dsEl.value); }
});
onBeforeUnmount(() => ro?.disconnect());

const ten = (n: NguoiCong): string => n.name || t('thd.anDanh');
const conHan = (han: number): string => {
  const p = Math.max(0, han - Date.now()) / 60_000;
  if (p >= 24 * 60) return t('thl.conNgay', { n: Math.floor(p / 1440) });
  return p >= 60 ? t('thd.conGio', { n: Math.floor(p / 60) }) : t('thd.conPhut', { n: Math.max(1, Math.floor(p)) });
};
const ganHet = (han: number): boolean => han - Date.now() < 3 * 3_600_000;

type Kq = 'th' | 'tu' | 'ho' | 'ch' | 'het';
interface Dong { k: string; ai: NguoiCong; ten: string; phu: string; kq: Kq; nhan: string; van: number | null; luc: number; moc?: number }
const kqCua = (trang: string, ket: number | null | undefined): Kq =>
  trang === 'cho' || trang === 'dang' ? 'ch' : trang === 'het' || trang === 'bo' ? 'het' : ket === 1 ? 'th' : ket === 0 ? 'ho' : 'tu';

/** Đã gửi: CHỈ lời đang chờ (11.12.2026, chủ dự án: "lịch sử đang lặp lại kìa" — ván đã có kết quả chỉ nằm ở Lịch sử). */
const guiDs = computed<Dong[]>(() => {
  const ra: Dong[] = [];
  for (const g of hop.value?.di ?? []) {
    for (const n of g.nguoi) {
      const kq = kqCua(n.trang, n.ket);
      if (kq !== 'ch') continue;
      ra.push({
        k: `g-${g.ma}-${n.vanId ?? n.name}`, ai: n, ten: ten(n), luc: g.luc, van: n.vanId, kq, moc: g.diem,
        phu: n.diem !== null ? t('thd.soVs', { n: g.soThe, a: num(g.diem), b: num(n.diem) }) : `${t('thd.nThe', { n: g.soThe })} · ${t('thd.pp.moc', { x: num(g.diem) })}`,
        nhan: `${t('thd.tt.cho')} · ${conHan(g.han)}`
      });
    }
  }
  return ra.sort((x, y) => Number(y.kq === 'ch') - Number(x.kq === 'ch') || y.luc - x.luc);
});
/** Nhãn kết quả + xu theo mức cược của từng lời thách (11.12.2026). */
function nhanKq(kq: Kq, x: { xu: number; hoan: boolean }, trang: string): string {
  const xu = chuXu(x, num, (n) => t('thd.hoan', { n }));
  const chu = kq === 'th' ? t('thd.kp.thang') : kq === 'tu' ? t('thd.kp.thua') : kq === 'ho' ? t('thd.hoa') : trang === 'bo' ? t('thd.tt.boQua') : t('thd.tt.het');
  return xu ? `${chu} ${kq === 'het' || kq === 'ho' ? '· ' : ''}${xu}` : chu;
}
/** Lịch sử 30 ngày: ván đã có kết quả, cả hai chiều (mình thách / người ta thách mình), mới nhất trước. */
const lsDs = computed<Dong[]>(() => {
  const h = hop.value;
  const ra: Dong[] = [];
  for (const d of h?.den ?? []) {
    if (d.trang === 'cho' || d.trang === 'dang') continue;
    const kq = kqCua(d.trang, d.toi?.ket);
    ra.push({
      k: `n-${d.ma}`, ai: d.tu, ten: tTen('thd.xThachBan', { ten: ten(d.tu) }), luc: d.luc, van: d.trang === 'xong' ? d.vanId : null, kq, moc: d.toi?.diem,
      phu: d.toi ? t('thd.soVs', { n: d.soThe, a: num(d.toi.diem), b: num(d.diem) }) : t('thd.nThe', { n: d.soThe }),
      nhan: nhanKq(kq, xuVanDen(d), d.trang)
    });
  }
  for (const g of h?.di ?? []) {
    for (const n of g.nguoi) {
      if (n.trang === 'cho' || n.trang === 'dang') continue;
      const kq = kqCua(n.trang, n.ket);
      ra.push({
        k: `d-${g.ma}-${n.vanId ?? n.name}`, ai: n, ten: tTen('thd.banThachX', { ten: ten(n) }), luc: g.luc, van: n.vanId, kq, moc: g.diem,
        phu: n.diem !== null ? t('thd.soVs', { n: g.soThe, a: num(g.diem), b: num(n.diem) }) : t('thd.nThe', { n: g.soThe }),
        nhan: nhanKq(kq, xuVanDi(g, n.ket, n.trang), n.trang)
      });
    }
  }
  return ra.sort((x, y) => y.luc - x.luc);
});
const soCho = computed(() => guiDs.value.filter((x) => x.kq === 'ch').length);
watch(() => [lsDs.value.length, guiDs.value.length, moiCho.value.length, !!hop.value], () => { void nextTick(doLs); }, { immediate: true });
const soThang = computed(() => lsDs.value.filter((x) => x.kq === 'th').length);
function bamDong(x: Dong): void {
  if (!x.van) return;
  sfx.select();
  emit('xem', x.van, x.ai.name || t('thd.anDanh'), x.moc);
}

async function bo(d: ThachDen): Promise<void> {
  sfx.select();
  if (await boThach(d.ma)) { suKien('thach_tu_choi', { so_the: d.soThe }); void taiHop(); }
}
</script>

<template>
  <div class="tht">
    <!-- 11.12.2026 (chủ dự án, ảnh máy thật): nút XANH LÁ như Tạo phòng, đặt TRÊN CÙNG như khối Tạo phòng ở tab Phòng chơi -->
    <button class="btn-primary moi" :class="{ 'co-dau-debug': DAU_THACH }" type="button" @click="sfx.select(); emit('moi')">
      <Plus :size="20" /> {{ t('thd.thachMoi') }}<DauDebug v-if="DAU_THACH" />
    </button>
    <HoiThongBao v-if="hoiTab" cho="tab" kieu="dai" @xong="daXongHoi = true" />
    <div class="muc"><b>{{ t('thd.loiChoBan') }}</b><span>{{ t('thd.luatThangNgan') }}</span></div>
    <div ref="dsEl" class="ds">
      <p v-if="!hop" class="trong">{{ t('thd.dangTai') }}</p>
      <template v-else>
        <div v-for="d in moiCho" :key="d.ma" class="loi">
          <span v-xem-nguoi="{ ...d.tu, ten: ten(d.tu), tu: 'thach' }" class="av" :class="{ 'vong-mau': !!d.tu.mau }" :style="d.tu.mau ? { '--m': d.tu.mau } : undefined"><MatNguoi :mat="d.tu.mat" /><DauPremium :loai="d.tu.hh" /><CoNuoc :qg="d.tu.qg" goc /></span>
          <span class="n"><b>{{ ten(d.tu) }}</b><small>{{ t('thd.nThe', { n: d.soThe }) }} <template v-if="(d.cuoc ?? 0) > 0"> · {{ t('thd.cuoc.cuocX', { n: num(d.cuoc ?? 0) }) }}</template> · <span :class="{ gap: ganHet(d.han) }">{{ conHan(d.han) }}</span></small></span>
          <button v-if="d.trang === 'cho'" class="bo thach th-nho" type="button" :aria-label="t('thd.boQua')" :title="t('thd.boQua')" @click="bo(d)"><X :size="18" /></button>
          <button class="thach th-tim th-nho dau" type="button" @click="sfx.select(); emit('dau', d.ma)"><Swords :size="16" />{{ t('thd.dau') }}</button>
        </div>
        <p v-if="!moiCho.length" class="trong">{{ t('thd.chuaCoMoi') }}</p>

        <template v-if="guiDs.length">
          <div class="muc"><b>{{ t('thd.tab.gui') }}</b><span>{{ t('thd.choTraLoi', { n: soCho }) }}</span></div>
          <div v-for="x in guiDs.slice(0, HIEN_TOI_DA)" :key="x.k" class="dong" :class="{ 'bam-duoc': !!x.van }" @click="bamDong(x)">
            <span v-xem-nguoi="{ ...x.ai, ten: x.ai.name || t('thd.anDanh'), tu: 'thach' }" class="av" :class="{ 'vong-mau': !!x.ai.mau }" :style="x.ai.mau ? { '--m': x.ai.mau } : undefined"><MatNguoi :mat="x.ai.mat" /></span>
            <span class="n"><b><ChuTen :chu="x.ten" /><CoNuoc :qg="x.ai.qg" /></b><small>{{ x.phu }}</small></span>
            <span class="kq" :class="x.kq">{{ x.nhan }}</span>
            <button v-if="x.van" class="xem-lai thach th-tim th-nho" type="button" :aria-label="t('thd.xemLai')" :title="t('thd.xemLai')" @click.stop="bamDong(x)"><Play :size="16" fill="currentColor" /></button>
          </div>
          <button v-if="guiDs.length > HIEN_TOI_DA" class="xem-het thach th-nho" type="button" @click="sfx.select(); emit('hop', 'gui')">{{ t('thd.xemTatCa', { n: guiDs.length }) }}<ChevronRight :size="16" /></button>
        </template>
        <template v-if="lsDs.length">
          <div ref="lsMuc" class="muc"><b>{{ t('thd.tab.ls') }}</b><span>{{ t('thd.lsTom', { n: lsDs.length, w: soThang }) }}</span></div>
          <div v-for="x in lsDs.slice(0, soLs)" :key="x.k" class="dong ls" :class="{ 'bam-duoc': !!x.van }" @click="bamDong(x)">
            <span v-xem-nguoi="{ ...x.ai, ten: x.ai.name || t('thd.anDanh'), tu: 'thach' }" class="av" :class="{ 'vong-mau': !!x.ai.mau }" :style="x.ai.mau ? { '--m': x.ai.mau } : undefined"><MatNguoi :mat="x.ai.mat" /></span>
            <span class="n"><b><ChuTen :chu="x.ten" /><CoNuoc :qg="x.ai.qg" /></b><small>{{ x.phu }}</small></span>
            <span class="kq" :class="x.kq">{{ x.nhan }}</span>
            <button v-if="x.van" class="xem-lai thach th-tim th-nho" type="button" :aria-label="t('thd.xemLai')" :title="t('thd.xemLai')" @click.stop="bamDong(x)"><Play :size="16" fill="currentColor" /></button>
          </div>
          <button v-if="lsDs.length > soLs" class="xem-het thach th-nho" type="button" @click="sfx.select(); emit('hop', 'ls')">{{ t('thd.xemTatCa', { n: lsDs.length }) }}<ChevronRight :size="16" /></button>
        </template>
      </template>
    </div>
  </div>
</template>

<style scoped>
.tht { flex: 1; min-height: 0; display: flex; flex-direction: column; gap: 8px; }
.ds { position: relative; flex: 1; min-height: 0; overflow-y: auto; display: flex; flex-direction: column; gap: 8px; padding: 3px 2px 8px; }
.muc { display: flex; align-items: baseline; gap: 8px; margin: 4px 2px 0; }
.muc b { font-family: var(--font-display); font-weight: 900; font-size: 15px; }
.muc span { margin-inline-start: auto; color: var(--muted); font-size: 12px; font-weight: 700; }
.trong { margin: 0; padding: 14px 10px; text-align: center; color: var(--muted); font-size: 13.5px; }
.loi { display: flex; align-items: center; gap: 9px; padding: 8px 8px 8px 10px; border-radius: 17px; background: var(--panel-soft); box-shadow: inset 0 0 0 1.5px var(--line, rgba(128, 128, 170, .3)); }
.av { position: relative; width: 38px; height: 38px; flex: none; display: grid; place-items: center; border-radius: 12px; background: var(--panel-soft); font-size: 22px; }
.av.nho { width: 26px; height: 26px; border-radius: 9px; font-size: 15px; margin-inline-end: -8px; box-shadow: 0 0 0 2px var(--panel-solid, #fff); }
.av.vong-mau { background: var(--m); }
.n { flex: 1; min-width: 0; display: flex; flex-direction: column; line-height: 1.3; text-align: start; }
.n b { font-family: var(--font-display); font-weight: 900; font-size: 15px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.n small { font-size: 12px; color: var(--muted); font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.gap { color: #e2475c; font-weight: 800; }
.bo { width: 38px; height: 38px; min-height: 38px; padding: 0; flex: none; display: grid; place-items: center; color: var(--muted); }
.dau { min-height: 40px; padding: 0 14px; display: inline-flex; align-items: center; gap: 5px; font-family: var(--font-display); font-weight: 900; font-size: 15px; flex: none; }
.dong { display: flex; align-items: center; gap: 9px; padding: 7px 10px; border-radius: 15px; background: var(--panel-soft); box-shadow: inset 0 0 0 1.5px var(--line, rgba(128, 128, 170, .3)); }
.dong.bam-duoc { cursor: pointer; }
.dong.ls { min-height: 52px; padding-inline-end: 6px; }
/* Nút ▶ Xem lại trên từng dòng (12.12.2026 — trước đây cả dòng bấm được mà không có gì gợi ý) */
.xem-lai { flex: none; width: 38px; height: 38px; min-height: 38px; padding: 0; display: grid; place-items: center; border-radius: 12px; }
.dong .av { width: 34px; height: 34px; border-radius: 11px; font-size: 19px; }
.dong .n b { display: flex; align-items: center; font-family: var(--font-display); font-weight: 800; font-size: 15px; }   /* cùng phông tên như BXH / Chọn đối thủ */
.kq { flex: none; padding: 3px 10px; border-radius: 99px; font-family: var(--font-display); font-size: 13px; font-weight: 800; white-space: nowrap; }
.kq.th { background: #2f9e5a; color: #fff; } .kq.tu { background: #e5485c; color: #fff; } .kq.ho { background: #3b82f6; color: #fff; }
.kq.ch, .kq.het { background: color-mix(in srgb, var(--fg) 8%, transparent); color: var(--muted); }
.xem-het { min-height: 38px; display: inline-flex; align-items: center; justify-content: center; gap: 4px; font-weight: 800; font-size: 13.5px; }
.tom { display: flex; align-items: center; gap: 10px; width: 100%; padding: 10px 12px; border-radius: 16px; font: inherit; color: inherit; }
.tom .n b { font-size: 15px; }
.chong { display: flex; padding-inline-end: 8px; }
/* Cùng cỡ nút "Tạo phòng & mời" ở tab Phòng chơi (.sanh-trong .tao-phong: 46px, chữ 17px) — 11.12.2026, chủ dự án: "nút thách đang to hơn… cho nó bằng nhau" */
.moi { flex: none; margin: 6px 0 2px; min-height: 46px; font-size: 17px; display: inline-flex; align-items: center; justify-content: center; gap: 7px; position: relative; }
</style>
