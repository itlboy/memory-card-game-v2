<script setup lang="ts">
/**
 * THÁCH ĐẤU ONLINE (10.12.2026, mockup duyệt https://claude.ai/artifact/4RifJp5huH7JDz6kMaUsa6 — lib/thach-dau.ts). Chỉ mở khi
 * bật debug (nút ở màn Online). Ba bước trong một tấm: HỘP (Lời mời · Đã gửi · Lịch sử) → TẠO (chọn 1–3 người trong 10 người gần
 * hạng mình trên bảng Tuần, chơi ván của mình trước) → KẾT QUẢ (App đưa vào qua prop `ket` sau ván). Ván chạy ở App.vue (thDang).
 * Luật thắng: NHIỀU XU HƠN thắng (hoà xu → nhanh hơn → ít lượt hơn).
 */
import { computed, onMounted, ref } from 'vue';
import { Check, ChevronLeft, Clock, Eye, History, Link2, Play, Plus, Send, Swords, Users, X } from 'lucide-vue-next';
import { THACH } from '@mm/engine';
import { t, td, bcp } from '@/lib/i18n';
import { num } from '@/lib/format';
import { sfx } from '@/lib/audio';
import { suKien } from '@/lib/phan-tich';
import {
  boThach, hop, luotToiDa, moiCho, taiHop, ungVien,
  type CuaSo, type NguoiCong, type ThachDen, type ThachDi, type UngVien
} from '@/lib/thach-dau';
import MatNguoi from './MatNguoi.vue';
import DongXu from './DongXu.vue';
import DauDebug from './DauDebug.vue';

export type KetThachHien =
  | { loai: 'dau'; ten: NguoiCong; ket: 1 | 0 | -1; toi: { diem: number; ms: number; luot: number }; doi: { diem: number; ms: number; luot: number }; vanDoi: number; vanToi: number }
  | { loai: 'gui'; nguoi: NguoiCong[]; diem: number; ms: number; phi: number }
  | { loai: 'loi'; loi: string };

const props = defineProps<{ xu: number; premium: boolean; ket: KetThachHien | null }>();
const emit = defineEmits<{
  close: []; tao: [soThe: number, nguoi: UngVien[]]; 'tao-link': [soThe: number]; 'mo-link': [ma: string]; dau: [ma: string]; xem: [vanId: number, nhan: string]; 'lich-su': []; 'xong-ket': []
}>();

type Buoc = 'hop' | 'tao' | 'ket';
const buoc = ref<Buoc>(props.ket ? 'ket' : 'hop');
const tab = ref<'moi' | 'gui' | 'ls'>('moi');
onMounted(() => { void taiHop(); });

const toiDa = computed(() => luotToiDa(props.premium));
const daDung = computed(() => hop.value?.daDung ?? 0);
const conLuot = computed(() => Math.max(0, toiDa.value - daDung.value));

const giay = (ms: number): string => `${(ms / 1000).toLocaleString(bcp(), { minimumFractionDigits: 1, maximumFractionDigits: 1 })}s`;
const conGio = (han: number): string => {
  const p = Math.max(0, han - Date.now()) / 60_000;
  return p >= 60 ? t('thd.conGio', { n: Math.floor(p / 60) }) : t('thd.conPhut', { n: Math.max(1, Math.floor(p)) });
};
const ganHet = (han: number): boolean => han - Date.now() < 3 * 3_600_000;
const ngayChu = (luc: number): string => {
  const d = new Date(luc), h = new Date();
  const cung = (a: Date, b: Date): boolean => a.toDateString() === b.toDateString();
  if (cung(d, h)) return t('thd.homNay');
  if (cung(d, new Date(h.getTime() - 86_400_000))) return t('thd.homQua');
  return d.toLocaleDateString(bcp(), { day: 'numeric', month: 'long' });
};
const ten = (n: NguoiCong): string => n.name || t('thd.anDanh');

/* ---------- HỘP ---------- */
async function bo(d: ThachDen): Promise<void> {
  sfx.select();
  if (await boThach(d.ma)) { suKien('thach_tu_choi', { so_the: d.soThe }); void taiHop(); }
}
function dau(d: ThachDen): void { sfx.select(); emit('dau', d.ma); }

/** Lịch sử thách: lời mời đã xong / bỏ / hết hạn + từng người mình đã thách — mới nhất trước, nhóm theo ngày. */
interface DongLs { k: string; luc: number; ai: NguoiCong; tieuDe: string; phu: string; kq: 'thang' | 'thua' | 'hoa' | 'het' | 'bo' | 'cho'; xu: string; van: number | null; nhanXem: string }
const lichSu = computed<DongLs[]>(() => {
  const h = hop.value;
  if (!h) return [];
  const ra: DongLs[] = [];
  for (const d of h.den) {
    if (d.trang === 'cho' || d.trang === 'dang') continue;
    const k = d.toi?.ket;
    ra.push({
      k: `n-${d.ma}`, luc: d.luc, ai: d.tu, tieuDe: t('thd.xThachBan', { ten: ten(d.tu) }),
      phu: d.toi ? t('thd.soVs', { n: d.soThe, a: num(d.toi.diem), b: num(d.diem) }) : t('thd.nThe', { n: d.soThe }),
      kq: d.trang === 'het' ? 'het' : d.trang === 'bo' ? 'bo' : k === 1 ? 'thang' : k === 0 ? 'hoa' : 'thua',
      xu: k === 1 ? `+${num(THACH.THUONG)}` : '0', van: d.trang === 'xong' ? d.vanId : null, nhanXem: ten(d.tu)
    });
  }
  for (const g of h.di) {
    for (const n of g.nguoi) {
      if (n.trang === 'cho' || n.trang === 'dang') continue;
      ra.push({
        k: `d-${g.ma}-${n.name}-${n.vanId ?? ''}`, luc: g.luc, ai: n, tieuDe: t('thd.banThachX', { ten: ten(n) }),
        phu: n.diem !== null ? t('thd.soVs', { n: g.soThe, a: num(g.diem), b: num(n.diem) }) : t('thd.nThe', { n: g.soThe }),
        kq: n.trang === 'het' ? 'het' : n.trang === 'bo' ? 'bo' : n.ket === 1 ? 'thang' : n.ket === 0 ? 'hoa' : 'thua',
        xu: n.trang === 'het' || n.trang === 'bo' ? (g.link ? '0' : t('thd.hoan', { n: num(THACH.PHI) })) : n.ket === 1 ? `+${num(THACH.THUONG)}` : `−${num(THACH.PHI)}`,
        van: n.vanId, nhanXem: ten(n)
      });
    }
  }
  return ra.sort((a, b) => b.luc - a.luc);
});
const coNgay = (ds: { luc: number }[], i: number): string | null => {
  const n = ngayChu(ds[i]!.luc);
  return i === 0 || ngayChu(ds[i - 1]!.luc) !== n ? n : null;
};
const trangNguoi = (g: ThachDi, n: ThachDi['nguoi'][number]): string => {
  if (n.trang === 'xong') return n.ket === 1 ? t('thd.banThang') : n.ket === 0 ? t('thd.hoa') : t('thd.banThua');
  return td(`thd.trang.${n.trang}`) + (n.trang === 'cho' ? ` · ${conGio(g.han)}` : '');
};

/* ---------- TẠO ---------- */
const soThe = ref<number>(THACH.SO_THE[0]);
const cua = ref<CuaSo | null | 'loi' | 'tai'>('tai');
const chiOnline = ref(false);
/** Thách ai: người gần hạng trên bảng Tuần, hay một LINK gửi cho bất kỳ ai (gộp một lối — chủ dự án 10.12: "nhiều nút quá rồi"). */
const cach = ref<'gan' | 'link'>('gan');
const chon = ref<string[]>([]);
async function moTao(): Promise<void> {
  if (!conLuot.value) return;
  sfx.select();
  buoc.value = 'tao';
  chon.value = [];
  cua.value = 'tai';
  cua.value = await ungVien();
}
const dsHien = computed(() => {
  const c = cua.value;
  if (!c || typeof c !== 'object') return [];
  return c.ds.filter((n) => !chiOnline.value || n.ol);
});
const daChon = computed(() => {
  const c = cua.value;
  return c && typeof c === 'object' ? chon.value.map((k) => c.ds.find((n) => n.tk === k)).filter((n): n is UngVien => !!n) : [];
});
const phi = computed(() => daChon.value.length * THACH.PHI);
const duXu = computed(() => props.xu >= phi.value);
const tamHang = computed(() => {
  const c = cua.value;
  if (!c || typeof c !== 'object' || !c.ds.length) return null;
  const hs = c.ds.map((n) => n.hang);
  return { a: Math.min(...hs, c.hang), b: Math.max(...hs, c.hang) };
});
function doiChon(n: UngVien): void {
  sfx.select();
  chon.value = chon.value.includes(n.tk) ? chon.value.filter((k) => k !== n.tk)
    : chon.value.length < THACH.SO_NGUOI_TOI_DA ? [...chon.value, n.tk] : chon.value;
}
function choi(): void {
  if (cach.value === 'link') { sfx.select(); emit('tao-link', soThe.value); return; }
  if (!daChon.value.length || !duXu.value) return;
  sfx.select();
  emit('tao', soThe.value, daChon.value);
}

/* ---------- KẾT QUẢ ---------- */
function veHop(): void {
  buoc.value = 'hop';
  if (props.ket) emit('xong-ket');
  void taiHop();
}
function lui(): void {
  if (buoc.value === 'hop') emit('close');
  else veHop();
}
const tieuDe = computed(() => buoc.value === 'tao' ? t('thd.taoTieuDe') : buoc.value === 'ket' ? t('thd.ketQua') : t('thd.ten'));
</script>

<template>
  <div class="overlay" role="dialog" aria-modal="true" aria-labelledby="thdTitle" @keydown.esc="lui">
    <div class="thd">
      <header class="thd-dau">
        <button class="btn thd-lui" type="button" :aria-label="t('menu.quayLai')" @click="lui"><ChevronLeft :size="22" /></button>
        <h2 id="thdTitle">{{ tieuDe }}</h2>
        <button v-if="buoc === 'hop'" class="btn thd-lui co-dau-debug" type="button" :aria-label="t('lsv.ten')" :title="t('lsv.ten')" @click="emit('lich-su')"><History :size="20" /><DauDebug /></button>
        <span class="vi-xu"><DongXu :size="18" /><b>{{ num(xu) }}</b></span>
      </header>

      <!-- ===== HỘP ===== -->
      <template v-if="buoc === 'hop'">
        <div class="luot">
          <span class="luot-n">{{ t('thd.homNay') }}</span>
          <span class="pips" aria-hidden="true"><i v-for="i in toiDa" :key="i" :class="{ on: i <= conLuot }" /></span>
          <span class="mut">{{ t('thd.luotCon', { n: conLuot, m: toiDa }) }}</span>
        </div>
        <div class="tabs" role="tablist">
          <button class="thach th-nho" :class="{ 'th-tim': tab === 'moi' }" role="tab" type="button" :aria-selected="tab === 'moi'" @click="tab = 'moi'">{{ t('thd.tab.moi') }}<span v-if="moiCho.length" class="so">{{ moiCho.length }}</span></button>
          <button class="thach th-nho" :class="{ 'th-tim': tab === 'gui' }" role="tab" type="button" :aria-selected="tab === 'gui'" @click="tab = 'gui'">{{ t('thd.tab.gui') }}</button>
          <button class="thach th-nho" :class="{ 'th-tim': tab === 'ls' }" role="tab" type="button" :aria-selected="tab === 'ls'" @click="tab = 'ls'">{{ t('thd.tab.ls') }}</button>
        </div>

        <div class="danh">
          <p v-if="!hop" class="trong mut">{{ t('thd.dangTai') }}</p>
          <template v-else-if="tab === 'moi'">
            <div v-for="d in moiCho" :key="d.ma" class="tam moi">
              <div class="tr">
                <span class="av" :class="{ 'vong-mau': !!d.tu.mau }" :style="d.tu.mau ? { '--m': d.tu.mau } : undefined"><MatNguoi :mat="d.tu.mat" /></span>
                <span class="n"><b>{{ t('thd.xThachBan', { ten: ten(d.tu) }) }}</b><span class="mut">{{ t('thd.mocMoi', { n: d.soThe, x: num(d.diem) }) }}</span></span>
              </div>
              <div class="cs">
                <span :class="{ het: ganHet(d.han) }"><Clock :size="14" /> {{ conGio(d.han) }}</span>
                <span><DongXu :size="14" /> {{ t('thd.thangDuoc', { n: num(THACH.THUONG) }) }}</span>
              </div>
              <div class="hai">
                <button v-if="d.trang === 'cho'" class="btn" type="button" @click="bo(d)"><X :size="16" /> {{ t('thd.boQua') }}</button>
                <button class="btn-primary thach th-tim" type="button" @click="dau(d)"><Swords :size="18" /> {{ t('thd.dau') }}</button>
              </div>
            </div>
            <p v-if="!moiCho.length" class="trong mut">{{ t('thd.chuaCoMoi') }}</p>
          </template>
          <template v-else-if="tab === 'gui'">
            <div v-for="g in hop.di" :key="g.ma" class="tam moi">
              <div class="tr">
                <span class="ic"><Send :size="18" /></span>
                <span class="n"><b>{{ ngayChu(g.luc) }} · {{ t('thd.nThe', { n: g.soThe }) }}<template v-if="g.link"> · {{ t('thd.cachLink') }}</template></b><span class="mut">{{ t('thd.mocCuaBan', { x: num(g.diem), t: giay(g.ms) }) }}</span></span>
                <button v-if="g.link" class="btn mxem" type="button" :aria-label="t('thd.moLink')" :title="t('thd.moLink')" @click="emit('mo-link', g.ma)"><Link2 :size="16" /></button>
              </div>
              <div class="cs">
                <span v-for="(n, i) in g.nguoi" :key="i" :class="{ xanh: n.trang === 'xong' && n.ket === 1, do: n.trang === 'xong' && n.ket === -1 }">
                  <span class="mat-nho"><MatNguoi :mat="n.mat" /></span> {{ ten(n) }} · {{ trangNguoi(g, n) }}
                </span>
              </div>
            </div>
            <p v-if="!hop.di.length" class="trong mut">{{ t('thd.chuaGui') }}</p>
          </template>
          <template v-else>
            <template v-for="(r, i) in lichSu" :key="r.k">
              <div v-if="coNgay(lichSu, i)" class="ngay">{{ coNgay(lichSu, i) }}</div>
              <div class="ls">
                <span class="av nho" :class="{ 'vong-mau': !!r.ai.mau }" :style="r.ai.mau ? { '--m': r.ai.mau } : undefined"><MatNguoi :mat="r.ai.mat" /></span>
                <span class="n"><b>{{ r.tieuDe }}</b><span class="mut">{{ r.phu }}</span></span>
                <span class="kqn" :class="r.kq">{{ td(`thd.kq.${r.kq}`) }}<small>{{ r.xu }}</small></span>
                <button v-if="r.van" class="btn mxem" type="button" :aria-label="t('thd.xemLai')" @click="emit('xem', r.van, r.nhanXem)"><Play :size="16" /></button>
              </div>
            </template>
            <p v-if="!lichSu.length" class="trong mut">{{ t('thd.chuaCoLs') }}</p>
          </template>
        </div>

        <div class="day">
          <button class="btn-primary thach th-tim co-dau-debug" type="button" :disabled="!conLuot" @click="moTao">
            <Plus :size="20" /> {{ conLuot ? t('thd.tao') : t('thd.hetLuot') }}<DauDebug />
          </button>
        </div>
      </template>

      <!-- ===== TẠO ===== -->
      <template v-else-if="buoc === 'tao'">
        <div class="tabs cach" role="tablist">
          <button class="thach th-nho" :class="{ 'th-tim': cach === 'gan' }" role="tab" type="button" :aria-selected="cach === 'gan'" @click="cach = 'gan'"><Users :size="16" /> {{ t('thd.cachGan') }}</button>
          <button class="thach th-nho" :class="{ 'th-tim': cach === 'link' }" role="tab" type="button" :aria-selected="cach === 'link'" @click="cach = 'link'"><Link2 :size="16" /> {{ t('thd.cachLink') }}</button>
        </div>
        <div class="seg" role="radiogroup">
          <button v-for="n in THACH.SO_THE" :key="n" class="btn" :class="{ 'thach th-tim': soThe === n }" type="button" role="radio" :aria-checked="soThe === n" @click="soThe = n">{{ t('thd.nThe', { n }) }}</button>
        </div>
        <template v-if="cach === 'link'">
          <div class="tam link-gt">
            <p>{{ t('thl.gioiThieu', { n: THACH.LINK_TOI_DA }) }}</p>
            <ul class="mut">
              <li>{{ t('thl.luat1') }}</li>
              <li>{{ t('thl.luat2', { n: num(THACH.THUONG) }) }}</li>
              <li>{{ t('thl.luat3') }}</li>
            </ul>
          </div>
          <div class="day link-day">
            <button class="btn-primary thach th-tim co-dau-debug" type="button" @click="choi"><Play :size="20" /> {{ t('thd.choiVan') }}<DauDebug /></button>
          </div>
        </template>
        <p v-else-if="cua === 'tai'" class="trong mut">{{ t('thd.dangTai') }}</p>
        <p v-else-if="cua === 'loi'" class="trong mut">{{ t('thd.loiMang') }}</p>
        <p v-else-if="!cua || !cua.ds.length" class="trong mut">{{ t('thd.chuaCoHang') }}</p>
        <template v-else>
          <div class="pham">
            <span>{{ t(cua.nay ? 'thd.bangTuanNay' : 'thd.bangTuanTruoc', { h: cua.hang }) }}<template v-if="tamHang"> · {{ t('thd.thachDuoc', { a: tamHang.a, b: tamHang.b }) }}</template></span>
            <button class="btn loc-ol" :class="{ 'thach th-xanh': chiOnline }" type="button" :aria-pressed="chiOnline" @click="chiOnline = !chiOnline"><i class="dot" />{{ t('thd.online') }}</button>
          </div>
          <div class="danh">
            <button
              v-for="n in dsHien" :key="n.tk" class="ng thach" type="button" :aria-pressed="chon.includes(n.tk)"
              :disabled="!chon.includes(n.tk) && chon.length >= THACH.SO_NGUOI_TOI_DA" @click="doiChon(n)"
            >
              <span class="hg">#{{ n.hang }}</span>
              <span class="av" :class="{ 'vong-mau': !!n.mau }" :style="n.mau ? { '--m': n.mau } : undefined"><MatNguoi :mat="n.mat" /><i v-if="n.ol" class="dot" :class="{ ban: n.ol.ban }" /></span>
              <span class="n"><b>{{ ten(n) }}</b><span class="mut">{{ n.ol ? (n.ol.ban ? t('thd.dangChoi') : t('thd.dangOnline')) : t('thd.offline') }} · {{ num(n.totalScore) }}</span></span>
              <span class="tick"><Check :size="16" :stroke-width="3" /></span>
            </button>
            <p v-if="!dsHien.length" class="trong mut">{{ t('thd.khongAiOnline') }}</p>
          </div>
          <div class="tam chot">
            <div class="chon-dong">
              <span class="mut">{{ t('thd.daChon', { n: daChon.length, m: THACH.SO_NGUOI_TOI_DA }) }}</span>
              <span v-for="n in daChon" :key="n.tk" class="av nho"><MatNguoi :mat="n.mat" /></span>
            </div>
            <div class="phi"><span>{{ t('thd.phiN', { n: daChon.length, x: num(THACH.PHI) }) }}</span><DongXu :size="16" /><b>{{ num(phi) }}</b></div>
            <button class="btn-primary thach th-tim co-dau-debug" type="button" :disabled="!daChon.length || !duXu" @click="choi">
              <Play :size="20" /> {{ duXu ? t('thd.choiVan') : t('thd.khongDuXu') }}<DauDebug />
            </button>
            <p class="mut ghi">{{ t('thd.choiTruoc') }}</p>
          </div>
        </template>
      </template>

      <!-- ===== KẾT QUẢ ===== -->
      <template v-else-if="ket">
        <div class="ket">
          <template v-if="ket.loai === 'dau'">
            <p class="kq" :class="ket.ket === 1 ? 'thang' : ket.ket === -1 ? 'thua' : ''">{{ ket.ket === 1 ? t('thd.banThangKq') : ket.ket === 0 ? t('thd.hoa') : t('thd.suytNua') }}</p>
            <p class="mut ghi">{{ ket.toi.diem === ket.doi.diem ? t('thd.bangXu', { ten: ten(ket.ten) }) : t(ket.toi.diem > ket.doi.diem ? 'thd.honXu' : 'thd.kemXu', { ten: ten(ket.ten), n: num(Math.abs(ket.toi.diem - ket.doi.diem)) }) }}</p>
            <div class="vs">
              <div class="nguoi" :class="{ thang: ket.ket === 1 }"><span class="ten-vs">{{ t('thd.ban') }}</span><b><DongXu :size="18" />{{ num(ket.toi.diem) }}</b><span>{{ giay(ket.toi.ms) }} · {{ t('thd.nLuot', { n: ket.toi.luot }) }}</span></div>
              <span class="x">VS</span>
              <div class="nguoi" :class="{ thang: ket.ket === -1 }"><span class="av"><MatNguoi :mat="ket.ten.mat" /></span><span class="ten-vs">{{ ten(ket.ten) }}</span><b><DongXu :size="18" />{{ num(ket.doi.diem) }}</b><span>{{ giay(ket.doi.ms) }} · {{ t('thd.nLuot', { n: ket.doi.luot }) }}</span></div>
            </div>
            <div v-if="ket.ket === 1" class="thuong"><DongXu :size="26" />+{{ num(THACH.THUONG) }}</div>
            <p v-else class="mut ghi">{{ ket.ket === -1 ? t('thd.hoNhan', { ten: ten(ket.ten), n: num(THACH.THUONG) }) : t('thd.hoaKhongAi') }}</p>
            <div class="day">
              <button class="btn" type="button" @click="emit('xem', ket.vanDoi, ten(ket.ten))"><Eye :size="16" /> {{ t('thd.xemVanHo', { ten: ten(ket.ten) }) }}</button>
              <button class="btn-primary thach th-tim" type="button" @click="veHop">{{ t('thd.loiMoiKhac') }}</button>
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
            <p class="kq thua">{{ t('thd.chuaGui') }}</p>
            <p class="mut ghi">{{ td(`thd.loi.${['hetLuot', 'ngoaiCuaSo', 'chuaXong', 'mang', 'het', 'daDau', 'khongCo'].includes(ket.loi) ? ket.loi : 'khac'}`) }}</p>
            <div class="day"><button class="btn-primary thach th-tim" type="button" @click="veHop">{{ t('thd.xong') }}</button></div>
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
.tabs.cach { grid-template-columns: 1fr 1fr; }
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
.ket .day .btn { min-height: 44px; display: inline-flex; align-items: center; justify-content: center; gap: 6px; }
</style>
