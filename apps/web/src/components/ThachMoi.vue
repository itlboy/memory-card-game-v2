<script setup lang="ts">
/**
 * THÁCH MỚI (11.12.2026, mockup A duyệt https://claude.ai/artifact/3wYuXCsC7BYFetTGJGFSXi — thay ThachChon trong Chơi nhanh, chủ dự án:
 * "trang cấu hình gọn gàng hơn"). Chỉ ba việc: Đối thủ (ô to → BẢNG CHỌN riêng: lọc Gần hạng · Đã đấu (online hiện ngay trên dòng) + ô tìm tên, số lượt
 * còn hôm nay ở đầu bảng), Bàn chơi, Gửi thách (nút ghi tổng phí). Link là dòng chữ dưới ô Đối thủ.
 * BÀN CHƠI NHƯ PHÒNG ONLINE (11.12.2026, mockup duyệt https://claude.ai/artifact/JxNXPFtTahNRpw6wSjLXnL; thay hàng 4 cỡ THACH.SO_THE):
 * hàng Kiểu chơi (Thường · Tìm Thẻ "sắp có" — chưa có bản ghi phát lại) + dòng "Bàn … Đổi ›" mở ChonBanThach (cỡ, bộ thẻ, luật).
 * Mở từ tab Thách đấu (màn Online), hộp ThachDau, hoặc thẻ người chơi trên bảng xếp hạng (`dauTien` điền sẵn người + bàn).
 */
import { computed, defineAsyncComponent, onMounted, onUnmounted, ref, watch } from 'vue';
import { Check, ChevronLeft, Clock, Link2, LoaderCircle, Play, Plus, Search, Send, Trophy, X } from 'lucide-vue-next';
import { BOARD_SIZES, levelSpec, OPTION_KEYS, THACH, xuThang } from '@mm/engine';
import { bcp, t, td, tTen } from '@/lib/i18n';
import { num } from '@/lib/format';
import { sfx } from '@/lib/audio';
import { banChon, conLuot, DAU_THACH, cuocChon, datBan, datCuoc, DEBUG_NGUOI, hop, kiemThach, taiHop, timNguoi, ungVien, type BanPhongThach, type CauBanThach, type CuaSo, type UngVien } from '@/lib/thach-dau';
import { loadThemes, type CardTheme } from '@/lib/themes';
import { anhEmoji } from '@/lib/emoji';
import { choiDuoc } from '@/lib/premium';
import { moChucNang } from '@/lib/phan-tich';
const ChonBanThach = defineAsyncComponent(() => import('./ChonBanThach.vue'));
import MatNguoi from './MatNguoi.vue';
import MatBot from './MatBot.vue';
import DauPremium from './DauPremium.vue';
import CoNuoc from './CoNuoc.vue';
import DongXu from './DongXu.vue';
import DauDebug from './DauDebug.vue';
import { dangDebug } from '@/lib/debug';
import { baoNoi } from '@/lib/dai-bao';
import { hoSo, tenToi } from '@/lib/ho-so';
import { huyHieuDangDeo } from '@/lib/premium';
import { bxhLanTruoc } from '@/lib/taikhoan';

/** `ban`: mở lại sau khi bỏ ngang ván tạo thách (đúng bàn cũ). `soThe`: thách lại cùng cỡ (bàn còn lại theo lần chọn trước). */
const props = defineProps<{ xu: number; soThe?: number; dauTien?: UngVien | UngVien[] | null; ban?: BanPhongThach | null }>();
const emit = defineEmits<{ close: []; tao: [ban: BanPhongThach, nguoi: UngVien[], cuoc: number]; 'tao-link': [ban: BanPhongThach] }>();

const cauDau = (): CauBanThach => {
  if (props.ban) return { level: props.ban.level, themeIds: props.ban.themeIds ?? [], options: { ...props.ban.options, special: 0 } };
  const co = props.soThe ? BOARD_SIZES.find((b) => b.pairs * 2 === props.soThe) : undefined;
  return co ? { ...banChon.value, level: co.level } : banChon.value;
};
const cau = ref<CauBanThach>(cauDau());
const moBan = ref(false);
const themes = ref<CardTheme[]>([]);
void loadThemes().then((ds) => { themes.value = ds; });
const soThe = computed(() => levelSpec(cau.value.level).pairs * 2);
/** Bộ đang dùng: rỗng = mọi bộ miễn phí (như phòng online). */
const boDung = computed(() => (cau.value.themeIds.length ? themes.value.filter((x) => cau.value.themeIds.includes(x.id)) : themes.value.filter((x) => !x.premium)));
const boTom = computed(() => {
  const ids = cau.value.themeIds;
  if (!ids.length) return t('menu.nhanh.tatCaBo', { n: themes.value.filter((x) => !x.premium).length });
  return ids.length >= themes.value.filter(choiDuoc).length ? t('menu.nhanh.tatCaBo', { n: ids.length }) : t('menu.nhanh.soBo', { n: ids.length });
});
const luatTom = computed(() => {
  const bat = OPTION_KEYS.filter((k) => k !== 'special' && cau.value.options[k] > 0).map((k) => td(`opt.${k}`));
  return bat.length ? bat.join(', ') : t('on.luatThuong');
});
const hinh = computed(() => boDung.value.slice(0, 3).map((x) => anhEmoji(x.symbols[0], true, 128)).filter((x): x is string => !!x));
/** Bàn đưa ra App: đủ biểu tượng của các bộ đang dùng; thẻ đặc biệt luôn tắt. */
function banRa(): BanPhongThach {
  const symbols = [...new Set(boDung.value.flatMap((x) => x.symbols))];
  return { level: cau.value.level, options: { ...cau.value.options, special: 0 }, symbols, soThe: soThe.value, tom: `${boTom.value} · ${luatTom.value}`, hinh: hinh.value, boDacBiet: false, themeIds: [...cau.value.themeIds] };
}
function xongBan(c: CauBanThach): void {
  cau.value = c; datBan(c); moBan.value = false;
  moChucNang('thach_doi_ban', { so_the: levelSpec(c.level).pairs * 2, luat: OPTION_KEYS.filter((k) => c.options[k] > 0).join(',') || 'thuong' });
}
function bamTimThe(): void { sfx.select(); baoNoi({ loai: 'tot', ic: 'canhBao', chu: `${t('tt.ten')}: ${t('pm.sapCo')}` }); moChucNang('thach_tim_the_sap_co'); }
// Mảng = quay lại sau khi bỏ ngang ván tạo thách (giữ đúng những người đã chọn)
const chon = ref<UngVien[]>(Array.isArray(props.dauTien) ? [...props.dauTien] : props.dauTien ? [props.dauTien] : []);
const moBang = ref(false);
/** GỬI BẰNG LINK (11.12.2026, chủ dự án: "bấm vào gửi link cho bạn bè là start vào ván luôn là sao? ko hiểu"): bấm chỉ đổi ô Đối thủ
 *  sang "Bạn bè qua link" + giải thích "bạn chơi trước, xong ván mới có link"; vào ván bằng nút chính. */
const cheLink = ref(false);
const cua = ref<CuaSo | null | 'loi' | 'tai'>('tai');
const loc = ref<'gan' | 'da'>('gan');
const tim = ref('');
onMounted(async () => { void taiHop(); cua.value = await ungVien(); });

const ten = (n: { name: string }): string => n.name || t('thd.anDanh');
/** Tối đa người chọn được lượt này: còn lượt thì THACH.NGUOI_LAN, hết lượt thì 0. */
const tran = computed(() => (dangDebug.value ? DEBUG_NGUOI : conLuot.value > 0 ? THACH.NGUOI_LAN : 0));
const du = computed(() => chon.value.length >= tran.value);
/** CHỌN MỨC CƯỢC (11.12.2026, mockup https://claude.ai/artifact/ToUxdJVhEDT1LL8NM531L1): mỗi người đặt `cuoc`, người thách trả
 *  cuoc × số người lúc gửi; thắng mỗi người nhận xuThang(cuoc). Mức không đủ xu cho số người đã chọn thì mờ; mức đang chọn vượt ví
 *  (thêm người) → tự lùi về mức cao nhất còn đủ. */
const cuoc = cuocChon;
const phi = computed(() => chon.value.length * cuoc.value);
const mucDu = (m: number): boolean => props.xu >= m * Math.max(1, chon.value.length);
watch(() => chon.value.length, () => {
  if (mucDu(cuoc.value)) return;
  const du = THACH.CUOC.filter(mucDu);
  if (du.length) datCuoc(du[du.length - 1]!);
});
const kXu = (n: number): string => `${(n / 1000).toLocaleString(bcp(), { maximumFractionDigits: 1 })}k`;
function chonCuoc(m: number): void { if (!mucDu(m)) return; sfx.select(); datCuoc(m); }
const duXu = computed(() => props.xu >= phi.value);
/** Ô Đối thủ chỉ chứa 2 hàng (máy hẹp 4 ô/hàng) (11.12.2026: debug chọn 20 người làm vỡ giao diện) — quá thì hiện 9 người + ô "+N" mở bảng chọn. */
const O_TOI_DA = 8;
const traO = computed(() => chon.value.length + (du.value ? 0 : 1) > O_TOI_DA);
const chonHien = computed(() => (traO.value ? chon.value.slice(0, O_TOI_DA - 1) : chon.value));
const daChon = (n: UngVien): boolean => chon.value.some((c) => c.tk === n.tk);

/** Tên những người đã từng thách / bị thách (hộp 30 ngày) — lọc "Đã đấu". */
const daDau = computed(() => {
  const s = new Set<string>();
  for (const d of hop.value?.den ?? []) s.add(d.tu.name);
  for (const g of hop.value?.di ?? []) for (const n of g.nguoi) s.add(n.name);
  return s;
});
/** DEBUG: gõ từ 2 chữ → tìm trên toàn bộ người chơi (máy chủ), không chỉ 20 người quanh hạng. */
const timXa = ref<UngVien[] | null>(null);
/** Đang chờ máy chủ tìm (kể cả lúc chờ gõ xong) → hiện "Đang tìm kiếm…" thay vì "không có ai" rồi mới hiện kết quả (chủ dự án 11.12.2026). */
const dangTim = ref(false);
let timHen: ReturnType<typeof setTimeout> | undefined;
watch(tim, (q) => {
  clearTimeout(timHen);
  const s = q.trim();
  if (!dangDebug.value || s.length < 2) { timXa.value = null; dangTim.value = false; return; }
  timXa.value = null; dangTim.value = true;
  timHen = setTimeout(async () => {
    const r = await timNguoi(s);
    if (tim.value.trim() === s) { timXa.value = r; dangTim.value = false; }
  }, 350);
});
onUnmounted(() => clearTimeout(timHen));
const dsHien = computed(() => {
  if (timXa.value) return timXa.value;
  const c = cua.value;
  if (!c || typeof c !== 'object') return [];
  const q = tim.value.trim().toLocaleLowerCase();
  return c.ds.filter((n) => (loc.value !== 'da' || daDau.value.has(n.name))
    && (!q || ten(n).toLocaleLowerCase().includes(q)));
});
/** Dòng "Bạn" chen đúng hạng mình (chỉ ở Gần hạng, không tìm): trước người đầu tiên đứng sau mình. */
const viTriToi = computed(() => {
  const c = cua.value;
  if (loc.value !== 'gan' || tim.value.trim() || !c || typeof c !== 'object' || !c.hang) return -1;
  const i = dsHien.value.findIndex((n) => n.hang > c.hang);
  return i < 0 ? dsHien.value.length : i;
});
const diemToi = computed(() => (cua.value && typeof cua.value === 'object' ? cua.value.diem ?? null : null));
const hangToi = computed(() => (cua.value && typeof cua.value === 'object' ? cua.value.hang : 0));
/** Dòng "Bạn" giống bảng xếp hạng (11.12.2026, chủ dự án: "chỗ bạn sao ko hiện giống trên bảng xếp hạng"): mặt + tên + cờ + nhãn Bạn. */
const toiMau = computed(() => (hoSo.value.xong ? hoSo.value.mau : undefined));
const toiQg = computed(() => bxhLanTruoc('tuan')?.toi?.qg ?? bxhLanTruoc('tat')?.toi?.qg ?? undefined);

/* ĐẾM NGƯỜI x/3 (12.12.2026, chủ dự án: "chọn xong số người tối đa mời thì phải báo là đã mời hết, hoặc có nút x/3 người"):
 * chip đếm ở tiêu đề bảng chọn + nhãn Đối thủ; chọn đủ thì báo một lần, bấm thêm người khi đã đủ thì báo lại. */
const baoDu = (): void => baoNoi({ loai: 'tot', ic: 'canhBao', chu: t('thd.duNguoi', { m: tran.value }) });
function doiChon(n: UngVien): void {
  if (daChon(n)) { sfx.select(); chon.value = chon.value.filter((c) => c.tk !== n.tk); return; }
  if (n.day) return;
  if (du.value) { sfx.miss(); baoDu(); return; }
  sfx.select();
  chon.value = [...chon.value, n];
  if (du.value && tran.value > 1) baoDu();
}
function bo(n: UngVien): void { sfx.select(); chon.value = chon.value.filter((c) => c.tk !== n.tk); }
function doiLink(v: boolean): void { if (v && !tran.value) return; sfx.select(); cheLink.value = v; }
const dangKiem = ref(false);
async function gui(): Promise<void> {
  if (!themes.value.length) return;
  if (cheLink.value) { if (!tran.value) return; sfx.select(); emit('tao-link', banRa()); return; }
  if (!chon.value.length || !duXu.value || !tran.value || dangKiem.value) return;
  sfx.select();
  // Kiểm trước khi chơi (11.12.2026): hết lượt / ai đó đầy hộp → báo ngay, bỏ chọn người đầy, KHÔNG vào ván
  dangKiem.value = true;
  const k = await kiemThach(chon.value.map((n) => n.tk));
  dangKiem.value = false;
  if (k?.loi === 'hetLuot') { baoNoi({ loai: 'can', ic: 'canhBao', chu: t('thd.loi.hetLuot') }); return; }
  if (k?.loi === 'dayHop') {
    const day = new Set(k.tk ?? []);
    const ten = chon.value.filter((n) => day.has(n.tk)).map((n) => n.name || t('thd.anDanh')).join(', ');
    chon.value = chon.value.filter((n) => !day.has(n.tk));
    baoNoi({ loai: 'can', ic: 'canhBao', chu: tTen('thd.loi.dayHopTen', { ten, n: THACH.CHO_TOI_DA }), ms: 5000 });
    return;
  }
  emit('tao', banRa(), chon.value, cuoc.value);
}
function lui(): void { if (moBang.value) moBang.value = false; else emit('close'); }
</script>

<template>
  <div class="overlay" role="dialog" aria-modal="true" aria-labelledby="thmTitle" @keydown.esc="lui">
    <div class="thm">
      <header class="dau">
        <button class="btn lui" type="button" :aria-label="t('menu.quayLai')" @click="lui"><ChevronLeft :size="22" /></button>
        <h2 id="thmTitle">{{ t('thd.thachMoi') }}</h2>
      </header>

      <!-- thân cuộn được: 2 hàng đối thủ + bàn + luật dài hơn khung trên máy thấp → nút Gửi bị cắt (31.12.2026) -->
      <div class="than">
      <p class="nhan nhan-dem">{{ t('thd.doiThu') }}<span v-if="!cheLink && tran" class="dem-nguoi" :class="{ du }">{{ t('thd.demNguoi', { n: chon.length, m: tran }) }}</span></p>
      <div v-if="cheLink" class="doithu link">
        <span class="cong"><Link2 :size="22" /></span>
        <span class="lk-chu"><b>{{ t('thd.quaLink') }}</b><small>{{ t('thd.quaLinkPhu') }}</small></span>
        <button class="xo thach th-nho" type="button" :aria-label="t('thd.boLink')" @click="doiLink(false)"><X :size="12" :stroke-width="3" /></button>
      </div>
      <button v-else-if="!chon.length" class="doithu rong thach" type="button" :disabled="!tran" @click="sfx.select(); moBang = true">
        <span class="cong"><Plus :size="24" /></span>{{ tran ? t('thd.chonDoiThu') : t('thd.hetLuotMoi') }}
      </button>
      <div v-else class="doithu">
        <span v-for="n in chonHien" :key="n.tk" class="pc">
          <span class="av" :class="{ 'vong-mau': !!n.mau }" :style="n.mau ? { '--m': n.mau } : undefined"><MatNguoi :mat="n.mat" /><DauPremium :loai="n.hh" /><CoNuoc :qg="n.qg" goc /></span>
          <span class="pt">{{ ten(n) }}</span>
          <button class="xo thach th-nho" type="button" :aria-label="t('thd.boChon', { ten: ten(n) })" @click="bo(n)"><X :size="12" :stroke-width="3" /></button>
        </span>
        <button v-if="traO" class="pc them con thach" type="button" :aria-label="t('thd.demNguoi', { n: chon.length, m: tran })" @click="sfx.select(); moBang = true">
          <span class="av">+{{ chon.length - chonHien.length }}</span><span class="pt">&nbsp;</span>
        </button>
        <button v-else-if="!du" class="pc them thach" type="button" @click="sfx.select(); moBang = true">
          <span class="av"><Plus :size="22" /></span><span class="pt">{{ t('thd.them') }}</span>
        </button>
      </div>
      <button v-if="!cheLink" class="lk thach th-nho" type="button" :disabled="!tran" @click="doiLink(true)"><Link2 :size="16" />{{ t('thd.hoacLink') }}</button>

      <p class="nhan">{{ t('thd.banChoi') }}</p>
      <span class="kieu-seg" role="radiogroup" :aria-label="t('menu.kieuChoi')">
        <button class="nut-kieu thach th-nho th-chon" type="button" role="radio" aria-checked="true">{{ t('menu.kieu.thuong') }}</button>
        <button class="nut-kieu thach th-nho th-chon sap" type="button" role="radio" aria-checked="false" @click="bamTimThe">{{ t('tt.ten') }}<small>{{ t('pm.sapCo') }}</small></button>
      </span>
      <button class="nh-dong ban-dong thach" type="button" :disabled="!themes.length" @click="sfx.select(); moBan = true">
        <span class="nh-hinh" aria-hidden="true"><img v-for="h in hinh" :key="h" :src="h" alt=""></span>
        <span class="nh-chu"><strong>{{ t('on.ban', { n: soThe }) }}</strong><small>{{ boTom }} · {{ luatTom }}</small></span>
        <span class="nh-sua">{{ t('menu.nhanh.doi') }} ›</span>
      </button>

      <div class="luat">
        <span><Trophy :size="15" /><span>{{ t('thd.luatThang') }}</span></span>
        <span><Play :size="15" /><span>{{ cheLink ? t('thd.luatLink') : t('thd.luatTruoc') }}</span></span>
        <span><Clock :size="15" /><span>{{ cheLink ? t('thl.luat1') : t('thd.luatHan') }}</span></span>
      </div>
      </div>

      <div class="cuoi">
        <div v-if="!cheLink" class="cuoc">
          <p class="cuoc-nhan"><b>{{ t('thd.cuoc.muc') }}</b><span>{{ t('thd.cuoc.vi', { n: num(xu) }) }}</span></p>
          <div class="cuoc-chips" role="radiogroup" :aria-label="t('thd.cuoc.muc')">
            <button
              v-for="m in THACH.CUOC" :key="m" class="thach th-nho th-chon chip-cuoc" type="button" role="radio"
              :aria-checked="m === cuoc" :disabled="!mucDu(m)" @click="chonCuoc(m)"
            ><b>{{ kXu(m) }}</b><small>+{{ kXu(xuThang(m)) }}</small></button>
          </div>
          <p class="cuoc-tom">{{ t('thd.cuoc.tom', { n: num(xuThang(cuoc)), p: Math.round(THACH.PHI_HT * 100) }) }}</p>
        </div>
        <button class="btn-primary thach th-tim gui" :class="{ 'co-dau-debug': DAU_THACH }" type="button" :disabled="cheLink ? !tran : (!chon.length || !duXu || !tran || dangKiem)" :aria-busy="dangKiem" @click="gui">
          <component :is="cheLink ? Play : Send" :size="20" />
          {{ cheLink ? t('thd.choiLayLink') : !chon.length ? t('thd.chonTruoc') : !duXu ? t('thd.khongDuXu') : t('thd.choiGui') }}
          <small v-if="!cheLink && chon.length" class="phi"><DongXu :size="15" />{{ num(phi) }}</small>
          <DauDebug v-if="DAU_THACH" />
        </button>
      </div>

      <!-- BẢNG CHỌN ĐỐI THỦ -->
      <div v-if="moBang" class="sheet-nen" @click.self="moBang = false">
        <div class="sheet" role="dialog" :aria-label="t('thd.chonDoiThu')">
          <span class="keo" aria-hidden="true" />
          <div class="sh-dau">
            <h3>{{ t('thd.chonDoiThu') }}</h3>
            <span v-if="!dangDebug" class="cn">{{ t('thd.conHomNay', { n: conLuot, m: THACH.LAN_NGAY }) }}</span>
            <span v-if="tran" class="dem-nguoi" :class="{ du }" role="status">{{ t('thd.demNguoi', { n: chon.length, m: tran }) }}</span>
          </div>
          <label class="tim"><Search :size="16" /><input :value="tim" type="search" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" @input="tim = ($event.target as HTMLInputElement).value" :placeholder="t('thd.timTen')" :aria-label="t('thd.timTen')"></label>
          <div class="loc" role="radiogroup">
            <button v-for="k in (['gan', 'da'] as const)" :key="k" class="thach th-nho" :class="{ 'th-xanh': loc === k }" type="button" role="radio" :aria-checked="loc === k" @click="sfx.select(); loc = k">
              {{ td(`thd.loc.${k}`) }}
            </button>
          </div>
          <div class="danh">
            <p v-if="cua === 'tai'" class="trong">{{ t('thd.dangTai') }}</p>
            <p v-else-if="cua === 'loi'" class="trong">{{ t('thd.loiMang') }}</p>
            <p v-else-if="dangTim" class="trong tim-tai" role="status"><LoaderCircle :size="18" :stroke-width="2.6" class="quay" aria-hidden="true" />{{ t('thd.dangTim') }}</p>
            <p v-else-if="!dsHien.length && tim.trim()" class="trong">{{ t('thd.khongThay', { q: tim.trim() }) }}</p>
            <p v-else-if="!dsHien.length" class="trong">{{ t('thd.chuaCoHang') }}</p>
            <!-- DÒNG Y NHƯ BẢNG XẾP HẠNG (11.12.2026, chủ dự án: "giống với bảng xếp hạng, chỉ là có thêm nút select thôi"): hạng · mặt
                 (chấm online) · tên + cờ + "Đang chơi" · điểm vàng — thêm đúng một nút chọn tròn cuối dòng; bấm cả dòng cũng chọn -->
            <ol v-else class="bxh">
              <template v-for="(n, i) in dsHien" :key="n.tk">
                <li v-if="i === viTriToi" class="toi"><span class="hang">{{ num(hangToi) }}</span><span class="mat" :class="{ 'vong-mau': !!toiMau }" :style="toiMau ? { '--m': toiMau } : undefined"><MatBot :mat="hoSo.mat || '🙂'" /><DauPremium :loai="huyHieuDangDeo || undefined" /></span><span class="ten"><span class="tt">{{ tenToi || t('thd.ban') }}</span><CoNuoc :qg="toiQg" /><i class="nhan-ban">{{ t('bxh.ban') }}</i></span><span class="so">{{ diemToi == null ? '–' : num(diemToi) }}</span><span class="cho-chon" /></li>
                <li :class="{ chon: daChon(n), khoa: !daChon(n) && (du || n.day) }" @click="doiChon(n)">
                  <span class="hang">{{ n.hang ? num(n.hang) : '–' }}</span>
                  <span class="mat" :class="{ 'vong-mau': !!n.mau }" :style="n.mau ? { '--m': n.mau } : undefined"><MatBot :mat="n.mat ?? '🙂'" /><DauPremium :loai="n.hh" /><i v-if="n.ol" class="dot" :class="{ ban: n.ol.ban }" /></span>
                  <span class="ten"><span class="tt">{{ ten(n) }}</span><CoNuoc :qg="n.qg" /><small v-if="n.day" class="day-chu">{{ t('thd.dayHop', { n: THACH.CHO_TOI_DA }) }}</small><small v-else-if="n.ol?.ban" class="dang-choi">{{ t('bxh.dangChoi') }}</small><span v-else-if="n.ol" class="sr-only">{{ t('bxh.online') }}</span></span>
                  <span class="so">{{ num(n.totalScore) }}</span>
                  <button class="chon-nut thach th-nho" :class="{ 'th-tim': daChon(n) }" type="button" :aria-pressed="daChon(n)" :aria-label="ten(n)" :aria-disabled="!daChon(n) && (du || n.day)" @click.stop="doiChon(n)"><Check v-if="daChon(n)" :size="13" :stroke-width="3.4" /></button>
                </li>
              </template>
              <li v-if="viTriToi === dsHien.length" class="toi"><span class="hang">{{ num(hangToi) }}</span><span class="mat" :class="{ 'vong-mau': !!toiMau }" :style="toiMau ? { '--m': toiMau } : undefined"><MatBot :mat="hoSo.mat || '🙂'" /><DauPremium :loai="huyHieuDangDeo || undefined" /></span><span class="ten"><span class="tt">{{ tenToi || t('thd.ban') }}</span><CoNuoc :qg="toiQg" /><i class="nhan-ban">{{ t('bxh.ban') }}</i></span><span class="so">{{ diemToi == null ? '–' : num(diemToi) }}</span><span class="cho-chon" /></li>
            </ol>
          </div>
          <button class="btn-primary xong" type="button" @click="sfx.select(); moBang = false">{{ chon.length ? t('thd.xongNM', { n: chon.length, m: tran }) : t('thd.xong') }}</button>
        </div>
      </div>
    </div>
    <ChonBanThach v-if="moBan" :cau="cau" :themes="themes" @xong="xongBan" @dong="moBan = false" />
  </div>
</template>

<style scoped>
.overlay {
  position: fixed; inset: 0; z-index: 21; display: flex; align-items: center; justify-content: center;
  padding: calc(12px + env(safe-area-inset-top, 0px)) 12px calc(12px + env(safe-area-inset-bottom, 0px));
  background: rgba(10, 12, 32, .55); backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px);
}
.thm {
  position: relative; width: min(410px, 100%); height: min(720px, 100%); display: flex; flex-direction: column; gap: 8px;
  padding: 14px 14px 16px; background: var(--panel-solid, #fff); border-radius: 28px; overflow: hidden; color: var(--fg);
}
.dau { display: flex; align-items: center; gap: 8px; margin-bottom: 4px; }
.dau h2 { flex: 1; min-width: 0; margin: 0; font-family: var(--font-display); font-weight: 900; font-size: 19px; }
.lui { width: 38px; height: 38px; min-height: 38px; padding: 0; display: grid; place-items: center; flex: none; }
.nhan { margin: 4px 2px 0; font-family: var(--font-display); font-weight: 900; font-size: 15px; }
.doithu {
  flex: none; width: 100%; min-height: 96px; border: 0; border-radius: 20px; background: var(--panel-soft); color: inherit; padding: 12px;
  display: flex; align-items: center; justify-content: center; gap: 10px; flex-wrap: wrap; box-shadow: inset 0 0 0 2px var(--line, rgba(128, 128, 170, .3));
  font-family: var(--font-display); font-weight: 900; font-size: 17px;
}
.doithu.rong { color: var(--muted); cursor: pointer; min-height: 64px; padding: 8px 12px; font-size: 16px; }   /* nhỏ hơn (chủ dự án 11.12.2026) */
.doithu.rong .cong { width: 36px; height: 36px; border-radius: 12px; }
.doithu.link { position: relative; flex-wrap: nowrap; justify-content: flex-start; text-align: start; padding: 12px 14px; }
.lk-chu { flex: 1; min-width: 0; display: grid; gap: 2px; }
.lk-chu b { font-size: 16px; }
.lk-chu small { font: 600 12.5px/1.35 var(--font-body, inherit); color: var(--muted); }
.doithu.link .xo { top: 8px; right: 8px; }
.doithu.rong:disabled { cursor: default; opacity: .7; }
.cong { width: 44px; height: 44px; border-radius: 14px; display: grid; place-items: center; background: linear-gradient(#a98bff, #7a52e0); color: #fff; box-shadow: 0 3px 0 #4f2fa8; }
.pc { position: relative; width: 60px; display: grid; justify-items: center; gap: 3px; font: 800 11.5px var(--font-body, inherit); border: 0; background: none; color: inherit; padding: 0; }
.pc .av { width: 48px; height: 48px; border-radius: 15px; font-size: 26px; }
.pc .pt { max-width: 60px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.pc.them { cursor: pointer; color: var(--muted); width: 60px; min-height: 0; padding: 4px 0; border-radius: 15px; }
.pc.them .av { background: transparent; }
.pc.con .av { background: color-mix(in srgb, #7a52e0 18%, transparent); color: var(--fg); font: 900 17px var(--font-display); }
.xo { position: absolute; top: -8px; right: -2px; width: 24px; height: 24px; min-height: 24px; border-radius: 50%; display: grid; place-items: center; padding: 0; }
.lk { align-self: center; min-height: 36px; padding: 0 14px; display: inline-flex; align-items: center; gap: 6px; font-weight: 800; font-size: 13px; }
.lk:disabled { opacity: .5; cursor: default; }
.kieu-seg { flex: none; display: grid; grid-template-columns: 1fr 1fr; gap: 3px; padding: 3px; border-radius: 999px; background: var(--panel-soft); border: 2px solid var(--line); box-shadow: inset 0 2px 4px rgba(29, 42, 90, .14); }
.nut-kieu { min-height: 40px; margin: 0; border-radius: 999px; font: 800 15px var(--font-display); display: inline-flex; align-items: center; justify-content: center; gap: 6px; }
.nut-kieu.sap { opacity: .6; }
.nut-kieu small { font: 800 10.5px var(--font-body); padding: 1px 6px; border-radius: 99px; background: color-mix(in srgb, var(--fg) 10%, transparent); }
.ban-dong { margin: 0; height: auto; min-height: 52px; padding: 6px 12px; border-radius: 16px; }
.ban-dong:disabled { opacity: .6; }
.luat { display: grid; gap: 5px; padding: 10px 12px; border-radius: 16px; background: var(--panel-soft); color: var(--muted); font-size: 12.5px; font-weight: 600; line-height: 1.4; margin-top: 4px; }
.luat > span { display: flex; gap: 8px; align-items: center; }
.luat svg { flex: none; }
.than { flex: 1 1 auto; min-height: 0; overflow-y: auto; overscroll-behavior: contain; display: flex; flex-direction: column; gap: 8px; margin: 0 -6px; padding: 2px 6px 6px; }
.than > * { flex-shrink: 0; }
.cuoi { flex: none; margin-top: auto; display: grid; gap: 8px; }
.cuoc { display: grid; gap: 7px; }
.cuoc-nhan { margin: 0; display: flex; justify-content: space-between; align-items: center; font-size: 13px; }
.cuoc-nhan span { color: var(--muted); font-weight: 700; font-size: 12.5px; }
.cuoc-chips { display: grid; grid-template-columns: repeat(4, 1fr); gap: 7px; }
.thach.chip-cuoc { min-height: 50px; margin: 0; padding: 4px 2px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 1px; line-height: 1.05; }
.thach.chip-cuoc b { font-family: var(--font-display); font-weight: 900; font-size: 17px; }
.thach.chip-cuoc small { color: var(--muted); font-weight: 800; font-size: 11px; }
.thach.chip-cuoc[aria-checked='true'] small { color: inherit; opacity: .8; }
.thach.chip-cuoc:disabled { opacity: .42; }
.cuoc-tom { margin: 0; text-align: center; color: var(--muted); font-size: 12.5px; font-weight: 700; }
.gui { margin-top: 0; min-height: 52px; display: inline-flex; align-items: center; justify-content: center; gap: 7px; position: relative; }
.phi { display: inline-flex; align-items: center; gap: 4px; font-size: 14px; font-weight: 800; padding: 2px 8px; border-radius: 99px; background: rgba(0, 0, 0, .18); font-variant-numeric: tabular-nums; }
/* bảng chọn */
.sheet-nen { position: absolute; inset: 0; z-index: 3; display: flex; align-items: flex-end; background: rgba(10, 14, 30, .5); }
.sheet { width: 100%; height: 90%; display: flex; flex-direction: column; gap: 8px; padding: 8px 12px 14px; border-radius: 26px 26px 0 0; background: var(--panel-solid, #fff); }
.keo { width: 40px; height: 5px; border-radius: 9px; background: var(--line, rgba(128, 128, 170, .4)); align-self: center; margin-bottom: 2px; }
.sh-dau { display: flex; align-items: center; gap: 8px; }
.sh-dau h3 { flex: 1; min-width: 0; margin: 0; font-family: var(--font-display); font-weight: 900; font-size: 19px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.cn { color: var(--muted); font-size: 12px; font-weight: 800; white-space: nowrap; }
.tim { display: flex; align-items: center; gap: 8px; min-height: 42px; padding: 0 12px; border-radius: 14px; background: var(--panel-soft); color: var(--muted); box-shadow: inset 0 0 0 1.5px var(--line, rgba(128, 128, 170, .3)); }
.tim input { flex: 1; min-width: 0; border: 0; background: none; color: var(--fg); font: inherit; font-size: 15px; outline: none; }
.loc { display: grid; grid-template-columns: repeat(2, 1fr); gap: 6px; }
.loc button { min-height: 36px; padding: 0 6px; display: inline-flex; align-items: center; justify-content: center; gap: 5px; font-size: 12.5px; font-weight: 800; white-space: nowrap; }
.danh { flex: 1; min-height: 0; overflow-y: auto; padding: 3px 2px 6px; }
.trong { margin: 0; padding: 20px 10px; text-align: center; color: var(--muted); font-size: 14px; }
.tim-tai { display: flex; align-items: center; justify-content: center; gap: 8px; }
.tim-tai .quay { animation: tm-quay 1s linear infinite; }
@keyframes tm-quay { to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) { .tim-tai .quay { animation-duration: 3s; } }
/* BẢN SAO DÒNG BẢNG XẾP HẠNG (BangXepHang.vue, cỡ chữ gọn 21.11.2026) — sửa bên đó thì sửa cả đây */
.sheet { --toi-nen: #ffe7b3; --toi-vien: #f0c64a; --toi-day: 2px; --toi-chu: #3d2f08; --toi-phu: #5b4510; --toi-so: #8a5a00; --diem: #b97800; --ol: #22a55a; --ol-ban: #e08a12; }
:global([data-theme='dark'] .thm .sheet) { --toi-nen: #2e2817; --toi-vien: #8f7124; --toi-day: 1.5px; --toi-chu: #f0dfae; --toi-phu: #c9b27a; --toi-so: #ffcf4d; --diem: #ffcf4d; --ol: #3ccf75; --ol-ban: #f2a23a; }
.bxh { margin: 0; padding: 0; list-style: none; display: grid; gap: 4px; }
.bxh li { display: flex; align-items: center; gap: 7px; padding: 4px 6px; min-height: 34px; box-sizing: border-box; border-radius: 9px; background: color-mix(in srgb, var(--fg) 5%, transparent); cursor: pointer; }
.bxh li.toi { cursor: default; background: var(--toi-nen); color: var(--toi-chu); box-shadow: inset 0 0 0 var(--toi-day) var(--toi-vien); }
.bxh li.toi .hang { color: var(--toi-phu); }
.bxh li.toi .so { color: var(--toi-so); }
.bxh li.chon { background: color-mix(in srgb, #7a52e0 14%, transparent); box-shadow: inset 0 0 0 1.5px color-mix(in srgb, #7a52e0 55%, transparent); }
.bxh li.khoa { opacity: .62; }
.hang { min-width: 22px; flex: none; text-align: center; font-weight: 800; font-size: 12px; color: var(--muted); font-variant-numeric: tabular-nums; }
.mat { position: relative; font-size: 17px; line-height: 1; flex: 0 0 auto; }
.ten { flex: 1; min-width: 0; display: flex; align-items: center; font-size: 12.5px; font-weight: 800; overflow: hidden; white-space: nowrap; }
.ten .tt { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ten .dang-choi { flex: none; margin-inline-start: 6px; font-size: 10.5px; font-weight: 700; color: var(--ol-ban); }
.ten .nhan-ban { flex: none; font-style: normal; font-size: 11px; font-weight: 800; color: #fff; background: #c2621a; border-radius: 8px; padding: 1px 6px; margin-inline-start: 6px; }
:global([data-theme='dark'] .thm .ten .nhan-ban) { color: #ffe39a; background: #6b5214; }   /* :global(...) phải bọc CẢ selector — bọc nửa là Vue bỏ phần sau, tô cả khung .thm (lỗi 1.13.31) */
.ten .day-chu { flex: 0 1 auto; min-width: 0; margin-inline-start: 6px; overflow: hidden; text-overflow: ellipsis; font-size: 10.5px; font-weight: 800; color: #e2475c; }
.so { flex: none; min-width: 5ch; font-family: var(--font-display); font-weight: 800; font-size: 14px; font-variant-numeric: tabular-nums; text-align: end; white-space: nowrap; color: var(--diem); }
.dot { position: absolute; right: -1px; bottom: 1px; width: 6px; height: 6px; border-radius: 50%; background: var(--ol); box-shadow: 0 0 0 1.5px var(--panel-solid); }
.dot.ban { background: var(--ol-ban); }
/* Nút chọn: viên tròn nhỏ cuối dòng — trống khi chưa chọn, tím + dấu tích khi đã chọn */
.chon-nut { flex: none; width: 26px; height: 26px; min-height: 26px; padding: 0; display: grid; place-items: center; border-radius: 50%; color: transparent; }
.chon-nut.th-tim { color: #fff; }
.cho-chon { flex: none; width: 26px; }
.av { position: relative; width: 38px; height: 38px; flex: none; display: grid; place-items: center; border-radius: 12px; background: var(--panel-soft); font-size: 22px; }
.av.vong-mau { background: var(--m); }
.av .dot { right: -3px; bottom: -3px; width: 11px; height: 11px; box-shadow: 0 0 0 2px var(--panel-solid, #fff); }
.xong { margin-top: 0; min-height: 50px; }
.nhan-dem { display: flex; align-items: center; gap: 8px; }
.dem-nguoi {
  margin-inline-start: auto; flex: none; padding: 3px 10px; border-radius: 99px; font-family: var(--font-display); font-weight: 900; font-size: 13px;
  background: color-mix(in srgb, var(--fg) 8%, transparent); color: var(--muted); font-variant-numeric: tabular-nums;
}
.dem-nguoi.du { background: #2f9e5a; color: #fff; }
</style>
