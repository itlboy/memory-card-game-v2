<script setup lang="ts">
/**
 * THỬ THÁCH HÀNG NGÀY — mở cho mọi người từ 1.11.28 (01.12.2026); nút ↺ công cụ vẫn chỉ khi debug. Luật ở lib/thu-thach-ngay.ts.
 * 01.12.2026 — chủ dự án duyệt mockup luật của ngày (artifact VpBA7GrSyguKMH1WHuqn1c): dải luật của ngày, lộ trình dạng
 * DANH SÁCH 4 cửa có tên vai + huy hiệu luật + số tim, hộp giới thiệu luật lần đầu mở trong ngày, thẻ kết quả (ô màu theo
 * lượt qua, số lần quên, chuỗi ngày) + nút Khoe (chữ kiểu Wordle) + hé luật ngày mai. Ngọn lửa = chuỗi ngày.
 * 01.12.2026 (sau) — chủ dự án chê danh sách, duyệt mockup con đường ngoằn ngoèo (artifact LkKA9SFuCEvfE7kHDU72WY): lộ trình
 * quay lại kiểu đường chấm của 1.11.15–1.11.22, giữ đủ thông tin của bản danh sách.
 * Debug: nút ↺ cạnh tiêu đề chơi lại hôm nay từ cửa 1 (dùng `laiThuThach()` của App, chuỗi ngày không đổi).
 */
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue';
import { Check, Coins, Crown, Heart, HeartCrack, Lock, Play, RotateCcw, Share2, Timer, Trophy, X } from 'lucide-vue-next';
import { bcp, t, td } from '@/lib/i18n';
import { bayGio } from '@/lib/gio-may-chu';
import { num } from '@/lib/format';
import { SITE_URL } from '@/lib/native';
import { chiaSeChu } from '@/lib/anh-ket-qua';
import DongXu from './DongXu.vue';
import IconLuat from './IconLuat.vue';
import DauDebug from './DauDebug.vue';
import { bayXu, chaySo, soDongXu } from '@/lib/xu-bay';
import { phaoGiay } from '@/lib/phao-giay';
import { sfx } from '@/lib/audio';
import {
  EMOJI_LUAT, giaBoCho, lanBoChoKe, LUOT_LIEN, heSoLuot, thieuXuBoCho, LUOT_TOI_DA, SO_CUA, VAI, cacCua, cacLuatNgay, chuChiaSe, conToiMai, dinhDangCho, heSoThuong,
  gioCua, gocThuong, luatCua, luatNgay, ngayMai, nhanDuoc, oKetQua, soThuThach, thuongCuoi, timCua, tinhTrang, tranBoCho, xuMotCua,
  type LuatNgay, type TrangThaiTT
} from '@/lib/thu-thach-ngay';

const props = defineProps<{
  trangThai: TrangThaiTT;
  /** Kết quả lượt vừa chơi — mở tấm tương ứng. */
  vuaXong?: 'thang' | 'thua' | null;
  /** Xu vừa ăn ở cửa vừa qua (giữ lại). */
  xuVua?: number;
  /** Chuỗi ngày đang sống (ngọn lửa). */
  chuoi?: number;
  /** Vừa chạm mốc chuỗi (3 · 7 · 30) ở lượt này: số ngày + xu thưởng. */
  mocVua?: { n: number; x: number } | null;
  /** Debug bật — hiện nút ↺ chơi lại hôm nay. */
  debug?: boolean;
  /** Xu đang có — giá bỏ chờ theo % số xu (`giaBoCho`). */
  xu?: number;
}>();
const emit = defineEmits<{ close: []; vao: []; nhan: []; 'da-xem': []; lai: []; 'bo-cho': [] }>();

/*
 * VÍ XU + HIỆU ỨNG TIÊU XU (01.12.2026, mockup duyệt https://claude.ai/artifact/VSkzBWAD3bqVAtqajnCN6S): màn này che viên xu
 * của thanh trên cùng nên có ví riêng ở góc trên. Bỏ chờ → ví lắc, "−N" đỏ, xu bay từ ví xuống nút vừa bấm (lib/xu-bay),
 * số chạy lùi. Chỗ nhận xu lấy LÚC BẤM (sau khi trả, nút đổi thành "Vào cửa" nên không đo lại được).
 */
const viEl = ref<HTMLElement | null>(null);
const xuHien = ref(props.xu ?? 0);
const viTru = ref<{ n: number; key: number } | null>(null);
let dichBay: { hop: DOMRect; luc: number } | null = null;
let huyChay: (() => void) | null = null;
let henTat: ReturnType<typeof setTimeout> | undefined;
function boCho(e: MouseEvent): void {
  dichBay = { hop: (e.currentTarget as HTMLElement).getBoundingClientRect(), luc: Date.now() };
  emit('bo-cho');
}
watch(() => props.xu ?? 0, (toi, tu) => {
  huyChay?.();
  if (toi >= tu) { xuHien.value = toi; return; }
  viTru.value = { n: tu - toi, key: (viTru.value?.key ?? 0) + 1 };
  huyChay = chaySo(tu, toi, (v) => { xuHien.value = v; });
  clearTimeout(henTat);
  henTat = setTimeout(() => { viTru.value = null; }, 1400);
  if (dichBay && Date.now() - dichBay.luc < 2000 && viEl.value) {
    const nut = dichBay.hop;
    bayXu(viEl.value.getBoundingClientRect(), nut, soDongXu(tu - toi), (i) => sfx.xuRoi(i));
  }
  dichBay = null;
});
onUnmounted(() => { huyChay?.(); clearTimeout(henTat); });


const bay = ref(bayGio());
let hen: ReturnType<typeof setInterval> | undefined;
onMounted(() => { hen = setInterval(() => { bay.value = bayGio(); }, 1000); });
onUnmounted(() => clearInterval(hen));

const s = computed(() => props.trangThai);
const ds = computed(() => cacCua(SO_CUA, s.value.bac));
const tt = computed(() => tinhTrang(s.value, bay.value));
const conNgay = computed(() => dinhDangCho(conToiMai(new Date(bay.value))));
const xongHet = computed(() => tt.value.loai === 'xong');
const thuong = computed(() => thuongCuoi(s.value, SO_CUA, props.xu ?? 0));
const bac = computed(() => (s.value.bac ?? 2) as 0 | 1 | 2 | 3 | 4);

/* ---------- luật của ngày ---------- */
const luat = computed<LuatNgay>(() => luatNgay(s.value.ngay));
const tenLuat = (l: LuatNgay): string => td(`ttn.luat.${l}`);
const tenNgay = (ngay: string): string => t('ttn.ngayLuat', { ten: tenLuat(luatNgay(ngay)) });
const moTa = computed(() => {
  if (luat.value !== 'trum') return td(`ttn.moTa.${luat.value}`);
  const [a, b] = cacLuatNgay(s.value.ngay);
  return t('ttn.moTa.trum', { a: tenLuat(a!), b: tenLuat(b!) });
});
const huyHieu = (i: number): readonly LuatNgay[] => luatCua(i, s.value.ngay).filter((l) => l !== 'thep');
/**
 * THANG LƯỢT (01.12.2026): mỗi cửa 4 lượt, lượt 1 khó nhất. Cửa đang mở hiện giờ + tim của LƯỢT KẾ TIẾP; cửa đã qua hiện
 * lượt đã qua; cửa khoá hiện lượt 1.
 */
function luotHien(i: number): number {
  if (i < s.value.cua) return Math.max(0, (s.value.luotQua[i] ?? 1) - 1);
  if (i === s.value.cua) return Math.min(LUOT_TOI_DA - 1, s.value.thua.length);
  return 0;
}
const tim = (i: number): number | null => timCua(i, s.value.ngay, bac.value, luotHien(i));
const gio = (i: number): number => gioCua(i, s.value.ngay, bac.value, luotHien(i));
/** "Lượt 2: +12 giây, +1 tim" — lượt kế tiếp ở cửa đang mở dễ hơn lượt vừa trượt bao nhiêu. */
const deHon = computed(() => {
  const i = s.value.cua, l = s.value.thua.length;
  if (l <= 0 || l >= LUOT_TOI_DA || s.value.het) return '';
  const g = gioCua(i, s.value.ngay, bac.value, l) - gioCua(i, s.value.ngay, bac.value, l - 1);
  const ta = timCua(i, s.value.ngay, bac.value, l), tb = timCua(i, s.value.ngay, bac.value, l - 1);
  const phan: string[] = [];
  if (g > 0) phan.push(t('ttn.themGiay', { n: g }));
  if (ta === null && tb !== null) phan.push(t('ttn.khongDemTim'));
  else if (ta !== null && tb !== null && ta > tb) phan.push(t('ttn.themTim', { n: ta - tb }));
  return t('ttn.luotDeHon', { l: l + 1, ds: phan.length ? phan.join(', ') : t('ttn.itXao') });
});
/** Gợi ý dưới nút chính: lượt đang tới + hệ số thưởng của lượt. */
const goiYLuot = computed(() => {
  const x = tt.value;
  if (x.loai !== 'choi' && x.loai !== 'cho') return '';
  return x.luot === 1 ? t('ttn.luot1Kho') : t('ttn.luotThuong', { l: x.luot, h: heSoLuot(x.luot - 1).toLocaleString(bcp()) });
});
const lanBo = computed(() => lanBoChoKe(s.value));
/* TRẦN GIÁ BỎ CHỜ (03.12.2026, mockup duyệt RzPi17jSC2rWZ4zTbnicwq): giá ≤ xu thưởng của cửa đang chờ ở lượt sắp mở; dưới nút ghi
 * "Qua cửa: +N xu" để người chơi tự so. */
const tranBo = computed(() => tranBoCho(s.value, bay.value, props.xu ?? 0));
const giaBo = computed(() => giaBoCho(props.xu ?? 0, lanBo.value, tranBo.value));
const thieuXu = computed(() => thieuXuBoCho(props.xu ?? 0, lanBo.value, tranBo.value));
const xuQuaCuaCho = computed(() => (tt.value.loai === 'cho' ? xuMotCua(tt.value.luot, props.xu ?? 0) : 0));
/*
 * XU TỪNG CỬA (03.12.2026, chủ dự án: "ghi rõ số xu thưởng", duyệt mockup RzPi17jSC2rWZ4zTbnicwq — xu từng cửa, KHÔNG dải tổng ở
 * đầu): đã qua = số đã nhận (+, xanh) · đang mở = số nhận nếu qua ở lượt sắp chơi · chưa mở = lượt 1. Thay bản 1.11.52 chỉ ghi ở cửa cuối.
 */
const xuCua = (i: number): number => xuMotCua(luotHien(i) + 1, props.xu ?? 0);
/** Hàng 4 ô lượt (thay câu "Lượt 1 khó nhất · qua sớm thưởng ×2"): xu mỗi cửa theo lượt, ô lượt sắp chơi sáng viền. */
const hangLuot = computed(() => {
  const x = tt.value;
  if (x.loai !== 'choi' && x.loai !== 'cho') return [];
  return Array.from({ length: LUOT_TOI_DA }, (_, k) => ({ l: k + 1, xu: xuMotCua(k + 1, props.xu ?? 0), on: k + 1 === x.luot, qua: k + 1 < x.luot }));
});
/** "2 và 4" — số cửa (1-based) nối bằng "và" của ngôn ngữ. */
type Loai = 'xong' | 'dang' | 'cho' | 'truot' | 'khoa';
function loaiCua(i: number): Loai {
  if (i < s.value.cua) return 'xong';
  if (i > s.value.cua) return 'khoa';
  if (s.value.het) return 'truot';
  return tt.value.loai === 'cho' ? 'cho' : 'dang';
}
/**
 * Dòng phụ dưới tên vai: số lá · giờ lượt sắp chơi · lượt x/4. Cửa đã qua: số lá · qua lượt n (mockup đường 01.12).
 * Trả về từng mẩu để bọc <bdi> — nối thành một chuỗi thì ở RTL số chạy lung tung ("cards · 25 s 16").
 */
function dongPhu(i: number): string[] {
  const c = ds.value[i]!;
  const l = loaiCua(i);
  if (l === 'xong') return [t('ttn.la', { n: c.the }), t('ttn.qua1', { n: s.value.luotQua[i] ?? 1 })];
  return [t('ttn.la', { n: c.the }), t('ttn.giay', { n: gio(i) })];
}
/** Bốn ô lượt dưới cửa đang mở: đỏ = đã trượt · vòng đồng hồ = lượt phải chờ · trống = còn. */
function oLuot(i: number): string[] {
  const l = loaiCua(i);
  if (l === 'xong' || l === 'khoa') return [];
  const thua = s.value.thua.length;
  return Array.from({ length: LUOT_TOI_DA }, (_, k) => (k < thua ? 'da' : k >= LUOT_LIEN ? 'gio' : ''));
}

/* ---------- con đường ngoằn ngoèo ----------
 * Bản 1.11.15–1.11.22 vẽ trên khung 100×100 co giãn với x cố định 16/84 — lệch tâm ô cửa khi màn hẹp/rộng. Giờ đo tâm thật
 * của từng ô cửa (đúng cả RTL, cả khi ô co lại ở màn thấp) rồi nối cùng kiểu đường cong chữ S như cũ. */
const loEl = ref<HTMLElement | null>(null);
const khung = ref({ w: 100, h: 100 });
const tam4 = ref<{ x: number; y: number }[]>([]);
function doDuong(): void {
  const lo = loEl.value;
  if (!lo) return;
  // offset* (không phải getBoundingClientRect): không bị lệch khi tấm đang chạy hiệu ứng phóng to lúc mở
  khung.value = { w: Math.max(1, lo.clientWidth), h: Math.max(1, lo.clientHeight) };
  tam4.value = [...lo.querySelectorAll<HTMLElement>('.o-cua')].map((o) => {
    const c = o.offsetParent as HTMLElement;
    return { x: c.offsetLeft + o.offsetLeft + o.offsetWidth / 2, y: c.offsetTop + o.offsetTop + o.offsetHeight / 2 };
  });
}
function noiTam(p: { x: number; y: number }[]): string {
  if (p.length < 2) return '';
  let d = `M${p[0]!.x} ${p[0]!.y}`;
  for (let i = 1; i < p.length; i++) {
    const a = p[i - 1]!, b = p[i]!, ym = (a.y + b.y) / 2;
    d += ` C ${a.x} ${ym}, ${b.x} ${ym}, ${b.x} ${b.y}`;
  }
  return d;
}
const duong = computed(() => noiTam(tam4.value));
/*
 * ĐƯỜNG ĐÃ ĐI (01.12.2026, mockup duyệt https://claude.ai/artifact/HpSt8RQWRzMWzh63qWBr6D): từ cửa 1 tới cửa ĐANG CHƠI là
 * đường liền xanh lá (cùng màu ô đã qua, viền đậm dưới như khối thạch); phía trước vẫn chấm. Qua cửa mới rồi mở lộ trình:
 * đoạn mới "vẽ" dần (nhớ cửa đã vẽ theo ngày ở `mm.ttn.ve`). Giảm chuyển động: hiện sẵn.
 */
const tamDi = computed(() => Math.min(s.value.cua, tam4.value.length - 1));
const duongDi = computed(() => (tamDi.value > 0 ? noiTam(tam4.value.slice(0, tamDi.value + 1)) : ''));
const lopDi = ref<SVGGElement | null>(null);
const VE_KEY = 'mm.ttn.ve';
let daVe = false;
watch(duongDi, (d) => {
  if (!d || daVe) return;
  daVe = true;
  let cu = 0;
  try { const [ngay, c] = (localStorage.getItem(VE_KEY) ?? '').split(':'); if (ngay === String(s.value.ngay)) cu = Number(c) || 0; } catch { /* bỏ qua */ }
  try { localStorage.setItem(VE_KEY, `${s.value.ngay}:${tamDi.value}`); } catch { /* bỏ qua */ }
  if (cu >= tamDi.value || typeof matchMedia === 'undefined' || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  void nextTick(() => {
    const ds2 = lopDi.value ? [...lopDi.value.querySelectorAll('path')] : [];
    const dCu = cu > 0 ? noiTam(tam4.value.slice(0, cu + 1)) : '';
    for (const el of ds2) {
      const L = el.getTotalLength();
      let Lcu = 0;
      if (dCu) { const tam = el.cloneNode() as SVGPathElement; tam.setAttribute('d', dCu); el.parentNode?.appendChild(tam); Lcu = tam.getTotalLength(); tam.remove(); }
      el.style.strokeDasharray = `${L} ${L}`;
      if (el === ds2[1]) setTimeout(() => sfx.veDuong(), 450);
      const an = el.animate([{ strokeDashoffset: L - Lcu }, { strokeDashoffset: 0 }], { duration: 1100, delay: 450, easing: 'ease-out', fill: 'backwards' });
      an.onfinish = () => { el.style.strokeDasharray = ''; };
    }
  });
}, { flush: 'post' });
let soi: ResizeObserver | undefined;
onMounted(() => {
  doDuong();
  if (typeof ResizeObserver !== 'undefined' && loEl.value) { soi = new ResizeObserver(doDuong); soi.observe(loEl.value); }
});
onUnmounted(() => soi?.disconnect());

/* ---------- tấm ---------- */
const anTam = ref(false);
type Tam = 'truot' | 'het' | 'qua' | 'hoan-thanh' | null;
const tam = computed<Tam>(() => {
  if (xongHet.value && nhanDuoc(s.value)) return 'hoan-thanh';
  if (anTam.value) return null;
  if (props.vuaXong === 'thua') return s.value.het ? 'het' : 'truot';
  if (props.vuaXong === 'thang' && !xongHet.value) return 'qua';
  // Không còn hộp giới thiệu (02.12.2026, chủ dự án: "bỏ popup lần đầu, nó che bản đồ… hiển thị mọi thông tin trong bản đồ")
  return null;
});
/*
 * KẾT QUẢ LƯỢT (02.12.2026, mockup duyệt https://claude.ai/artifact/BKqw1dTzfwv8mhkts2Gp9M): tấm hiện là có hình + tiếng —
 * qua cửa: ✓ bật + vòng sáng, pháo giấy nhẹ, 3 nốt + "keng" · trượt: tấm lắc, tim nứt, "tạch" · xong cả ngày: pháo giấy dày,
 * nhạc thắng + mưa "keng" · hết lượt: một nốt dịu. Chỉ diễn khi tấm vừa đổi (mở lại lộ trình không diễn lại).
 */
watch(() => tam.value, (moi, cu) => {
  if (!moi || moi === cu) return;
  if (moi === 'qua') { sfx.star(3); setTimeout(() => sfx.muaXu(3), 350); phaoGiay(26, 1600); }
  else if (moi === 'truot') sfx.tach();
  else if (moi === 'hoan-thanh') { sfx.victory(); setTimeout(() => sfx.muaXu(6), 900); phaoGiay(70, 2400); }
  else if (moi === 'het') sfx.xuongHang();
});
const choCon = computed(() => (tt.value.loai === 'cho' ? dinhDangCho(tt.value.moLuc - bay.value) : null));
const conLuot = computed(() => LUOT_TOI_DA - s.value.thua.length);

const nutChinh = computed(() => {
  const x = tt.value;
  if (x.loai === 'choi') return { chu: t('ttn.vao', { c: x.cua + 1, l: x.luot }), bat: true };
  if (x.loai === 'cho') return { chu: t('ttn.moSau', { l: x.luot, t: dinhDangCho(x.moLuc - bay.value) }), bat: false };
  if (x.loai === 'het') return { chu: t('ttn.oHet'), bat: false };
  return { chu: s.value.daNhan ? t('ttn.daNhan', { n: num(thuong.value) }) : t('ttn.nhan', { n: num(thuong.value) }), bat: !s.value.daNhan };
});
function bamChinh(): void {
  if (tt.value.loai === 'choi') emit('vao');
  else if (xongHet.value && nhanDuoc(s.value)) emit('nhan');
}
/* ---------- thẻ kết quả + Khoe ---------- */
const oKq = computed(() => oKetQua(s.value, ds.value.length));
const ngayNgan = computed(() => s.value.ngay.slice(8, 10) + '.' + s.value.ngay.slice(5, 7));
const dauThe = computed(() => t('ttn.chiaDau', { app: t('tb.thuongHieu'), n: soThuThach(s.value.ngay) }));
const maiLuat = computed(() => t('ttn.maiLuat', { ten: tenNgay(ngayMai(s.value.ngay)) }));
const khoeDuoc = computed(() => xongHet.value || s.value.het);
const bao = ref('');
async function khoe(): Promise<void> {
  const chu = chuChiaSe({
    dau: `${dauThe.value} ${EMOJI_LUAT[luat.value]} ${tenNgay(s.value.ngay)}`,
    bac: t('tn.bacTen', { ten: td(`tn.bac.${bac.value}`) }),
    o: oKq.value,
    quen: t('ttn.quen', { n: s.value.quen ?? 0 }),
    chuoi: props.chuoi ? `🔥 ${t('ttn.chuoi', { n: props.chuoi })}` : undefined,
    link: `${SITE_URL}/?utm_source=chia_se&utm_medium=thu_thach`
  });
  if (await chiaSeChu(chu) === 'copy') { bao.value = t('ttn.daChep'); setTimeout(() => { bao.value = ''; }, 2200); }
}
</script>

<template>
  <div class="overlay" role="dialog" aria-modal="true" aria-labelledby="ttnTitle" @keydown.esc="emit('close')">
    <div class="ttn">
      <header class="ttn-dau">
        <div class="ttn-tde">
          <h2 id="ttnTitle">{{ t('ttn.ten') }}</h2>
          <span class="phu-de">
            {{ td(`tn.bac.${bac}`) }} · {{ xongHet ? t('ttn.hoanThanh') : t('ttn.con', { t: conNgay }) }}
            <span v-if="chuoi" class="lua" :aria-label="t('ttn.chuoi', { n: chuoi })"><IconLuat luat="lua" :co="18" />{{ chuoi }}</span>
          </span>
        </div>
        <span v-if="xu !== undefined" ref="viEl" class="vi-xu" :class="{ tru: viTru }" :aria-label="t('tb.tongDiem', { n: num(xu) })">
          <DongXu :size="18" /><b>{{ num(xuHien) }}</b>
          <i v-if="viTru" :key="viTru.key" class="tru-n" aria-hidden="true">−{{ num(viTru.n) }}</i>
        </span>
        <button v-if="debug" class="btn nut-dbg co-dau-debug" type="button" :aria-label="t('dbg.laiThuThach')" :title="t('dbg.laiThuThach')" @click="emit('lai')"><RotateCcw :size="16" :stroke-width="2.6" /><DauDebug /></button>
        <button class="btn ttn-dong" type="button" :aria-label="t('dhd.dong')" @click="emit('close')"><X :size="20" /></button>
      </header>

      <div class="bang-luat khay-nho khay-noi">
        <IconLuat :luat="luat" :co="42" />
        <div class="bl-chu">
          <b>{{ tenNgay(s.ngay) }}</b>
          <p>{{ moTa }}</p>
          <small class="bl-tim"><Heart :size="12" fill="currentColor" :stroke-width="2.4" aria-hidden="true" />{{ t('ttn.timNgan') }}</small>
        </div>
        <!-- Bỏ số tổng ở đầu (02.12.2026, chủ dự án: "ghi cho đơn giản hơn, hiển thị số xu ở mỗi cửa là đủ, hiện trên bản đồ") -->
      </div>

      <!-- lộ trình: con đường ngoằn ngoèo (cửa xen trái/phải, đường chấm nối tâm các ô cửa — đo bằng ResizeObserver) -->
      <div ref="loEl" class="lo" :style="{ '--n': ds.length }">
        <svg class="duong" :viewBox="`0 0 ${khung.w} ${khung.h}`" aria-hidden="true">
          <path :d="duong" fill="none" stroke-width="7" stroke-linecap="round" stroke-dasharray="1 13" />
          <g v-if="duongDi" ref="lopDi" class="di" fill="none" stroke-linecap="round">
            <path class="di-bong" :d="duongDi" stroke-width="9" /><path class="di-than" :d="duongDi" stroke-width="9" /><path class="di-sang" :d="duongDi" stroke-width="2.5" />
          </g>
        </svg>
        <div v-for="(_, i) in ds" :key="i" class="cua" :class="[loaiCua(i), { phai: i % 2 === 1 }]">
          <div class="o-cua" aria-hidden="true">
            <Check v-if="loaiCua(i) === 'xong'" class="ic-c" :stroke-width="3.2" />
            <X v-else-if="loaiCua(i) === 'truot'" class="ic-c" :stroke-width="3.2" />
            <Crown v-else-if="i === ds.length - 1" class="ic-c" :stroke-width="2.6" />
            <Lock v-else-if="loaiCua(i) === 'khoa'" class="ic-c" :stroke-width="2.6" />
            <template v-else>{{ i + 1 }}</template>
            <span v-if="tim(i) !== null" class="tim-h"><Heart :size="10" fill="currentColor" :stroke-width="2.4" />{{ tim(i) }}</span>
            <span v-if="huyHieu(i).length" class="huy"><IconLuat v-for="l in huyHieu(i)" :key="l" :luat="l" :co="20" /></span>
          </div>
          <div class="ttc">
            <b>{{ td(`ttn.vai.${VAI[i]}`) }}</b>
            <span class="so"><template v-for="(m, k) in dongPhu(i)" :key="k">{{ k ? ' · ' : '' }}<bdi>{{ m }}</bdi></template></span>
            <!-- XU TỪNG CỬA (03.12.2026): xu cửa chỉ GIỮ, qua đủ 4 cửa mới nhận → cửa đã qua ghi "Đang giữ N" (xanh), đã nhận thì "+N";
                 còn lại = "+N" nếu qua ở lượt sắp chơi. Trượt hẳn = mất phần giữ → không ghi. -->
            <span v-if="!s.het" class="xu-c" :class="{ da: i < s.cua }"><DongXu :size="13" />{{ i < s.cua && !s.daNhan ? t('ttn.dangGiu', { n: num(xuCua(i)) }) : `+${num(xuCua(i))}` }}</span>
            <span v-if="oLuot(i).length" class="luot" aria-hidden="true"><span v-for="(o, k) in oLuot(i)" :key="k" :class="o" /></span>
          </div>
        </div>
      </div>
      <div v-if="hangLuot.length" class="hang-luot" :aria-label="goiYLuot">
        <span v-for="o in hangLuot" :key="o.l" :class="{ on: o.on, qua: o.qua }">{{ t('ttn.luotO', { n: o.l }) }}<b>{{ num(o.xu) }}</b></span>
      </div>

      <div class="day">
        <div :class="{ hai: khoeDuoc }">
          <button v-if="khoeDuoc" class="nut-to thach th-troi" type="button" @click="khoe"><Share2 :size="18" aria-hidden="true" />{{ t('ttn.khoe') }}</button>
          <button class="nut-to thach th-to" :class="nutChinh.bat ? (xongHet ? 'th-vang' : 'th-xanh') : 'tat'" type="button" :disabled="!nutChinh.bat" @click="bamChinh">
            <Play v-if="tt.loai === 'choi'" :size="20" fill="currentColor" aria-hidden="true" />
            <Timer v-else-if="tt.loai === 'cho'" :size="20" aria-hidden="true" />
            {{ nutChinh.chu }}
            <span v-if="tt.loai === 'choi'" class="nut-xu"><DongXu :size="15" />+{{ num(xuCua(s.cua)) }}</span>
          </button>
        </div>
        <!-- bỏ chờ bằng xu: hàng riêng dưới nút đếm ngược (không che đồng hồ, không chật ở 360px) -->
        <template v-if="tt.loai === 'cho'"><button class="nut-to thach bo-cho" :class="thieuXu > 0 ? 'tat' : 'th-vang'" type="button" :disabled="thieuXu > 0" @click="boCho">
            <Coins :size="18" aria-hidden="true" />{{ t('ttn.boCho', { n: num(giaBo) }) }}
          </button></template>
        <!-- Bỏ dòng "Lượt 1 và 2 chơi liền…" (03.12.2026, bớt chữ): tấm trượt đã có đồng hồ; khi chờ thì ghi xu qua cửa để tự so giá -->
        <p class="ghi" role="status">{{ bao || (xongHet || tt.loai === 'het' ? maiLuat : tt.loai === 'cho' ? (thieuXu > 0 ? t('ttn.thieuXu', { n: num(thieuXu) }) : t('ttn.quaCuaXu', { n: num(xuQuaCuaCho) })) : '') }}</p>
      </div>

      <!-- TẤM: giới thiệu luật · trượt · hết lượt · qua cửa · hoàn thành -->
      <div v-if="tam" class="phu" :class="`kq-${tam}`">
        <div class="hop">
          <template v-if="tam === 'truot'">
            <div class="bieu do" aria-hidden="true"><HeartCrack :size="30" :stroke-width="2.6" /></div>
            <h3>{{ t('ttn.truotTieuDe', { n: s.cua + 1 }) }}</h3>
            <template v-if="choCon">
              <p>{{ t('ttn.luotMoSau', { l: s.thua.length + 1 }) }}</p>
              <div class="dem">{{ choCon }}</div>
            </template>
            <p v-else>{{ t('ttn.conLuotNgay', { n: conLuot }) }}</p>
            <p v-if="deHon" class="de-hon">{{ deHon }}</p>
            <div class="luot giua" aria-hidden="true">
              <span v-for="k in LUOT_TOI_DA" :key="k" :class="k <= s.thua.length ? 'da' : k > LUOT_LIEN ? 'gio' : ''" />
            </div>
            <div class="hai">
              <button class="nut-to thach th-troi" type="button" @click="anTam = true">{{ t('ttn.veLoTrinh') }}</button>
              <button v-if="!choCon" class="nut-to thach th-xanh" type="button" @click="emit('vao')">{{ t('ttn.choiLai') }}</button>
            </div>
            <template v-if="choCon"><button class="nut-to thach bo-cho" :class="thieuXu > 0 ? 'tat' : 'th-vang'" type="button" :disabled="thieuXu > 0" @click="boCho">
            <Coins :size="18" aria-hidden="true" />{{ t('ttn.boCho', { n: num(giaBo) }) }}
          </button></template>
            <p v-if="choCon" class="ghi" :class="{ loi: thieuXu <= 0 }">{{ thieuXu > 0 ? t('ttn.thieuXu', { n: num(thieuXu) }) : t('ttn.quaCuaXu', { n: num(xuQuaCuaCho) }) }}</p>
          </template>
          <template v-else-if="tam === 'qua'">
            <div class="bieu xanh" aria-hidden="true"><span class="vong-sang" /><Check :size="30" :stroke-width="3.2" /></div>
            <h3>{{ t('ttn.quaTieuDe', { n: s.cua }) }}</h3>
            <p>{{ t('ttn.quaGiu', { x: num(xuVua ?? 0) }) }}</p>
            <p class="de-hon">{{ t('ttn.quaLuot', { l: s.luotQua[s.luotQua.length - 1] ?? 1, h: heSoLuot((s.luotQua[s.luotQua.length - 1] ?? 1) - 1).toLocaleString(bcp()) }) }}</p>
            <p v-if="mocVua" class="moc"><IconLuat luat="lua" :co="22" />{{ t('ttn.mocChuoi', { n: mocVua.n, x: num(mocVua.x) }) }}</p>
            <div class="hai">
              <button class="nut-to thach th-troi" type="button" @click="anTam = true">{{ t('ttn.veLoTrinh') }}</button>
              <button class="nut-to thach th-xanh" type="button" @click="emit('vao')">{{ t('ttn.vaoTiep', { n: s.cua + 1 }) }}</button>
            </div>
          </template>
          <template v-else>
            <!-- hết lượt · hoàn thành: cùng thẻ kết quả + Khoe -->
            <div class="the-kq">
              <div class="dau"><span>{{ dauThe }}</span><span>{{ ngayNgan }}</span></div>
              <h4><IconLuat :luat="luat" :co="28" />{{ tenNgay(s.ngay) }} · {{ td(`tn.bac.${bac}`) }}</h4>
              <div class="o4"><i v-for="(o, k) in oKq" :key="k" :class="o || 'trong'">{{ o === 'tr' ? '' : o ? o.slice(1) : '' }}<X v-if="o === 'tr'" :size="14" :stroke-width="3.4" /></i></div>
              <div class="chan">
                <span><Heart :size="14" fill="currentColor" aria-hidden="true" />{{ t('ttn.quen', { n: s.quen ?? 0 }) }}</span>
                <span v-if="chuoi"><IconLuat luat="lua" :co="18" />{{ t('ttn.chuoi', { n: chuoi }) }}</span>
              </div>
            </div>
            <template v-if="tam === 'het'">
              <h3>{{ t('ttn.hetTieuDe', { n: s.cua + 1 }) }}</h3>
              <p>{{ t('ttn.hetThan') }}</p>
              <div class="hai">
                <button class="nut-to thach th-tim" type="button" @click="anTam = true">{{ t('ttn.veLoTrinh') }}</button>
                <button class="nut-to thach th-troi" type="button" @click="khoe"><Share2 :size="18" aria-hidden="true" />{{ t('ttn.khoe') }}</button>
              </div>
            </template>
            <template v-else>
              <div class="tong">
                <span class="cu">{{ t('ttn.xu', { n: num(gocThuong(xu ?? 0)) }) }}</span>
                <span class="x3 nho">×{{ heSoThuong(s).toLocaleString(bcp()) }}</span>
                <span class="moi"><DongXu :size="24" />{{ num(thuong) }}</span>
              </div>
              <div class="hai">
                <button class="nut-to thach th-troi" type="button" @click="khoe"><Share2 :size="18" aria-hidden="true" />{{ t('ttn.khoe') }}</button>
                <button class="nut-to thach th-xanh" type="button" @click="emit('nhan')">{{ t('ttn.nhan', { n: num(thuong) }) }}</button>
              </div>
            </template>
            <p class="ghi" role="status">{{ bao || maiLuat }}</p>
          </template>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.overlay {
  position: fixed; inset: 0; z-index: 20; display: flex; align-items: center; justify-content: center;
  padding: calc(12px + env(safe-area-inset-top, 0px)) 12px calc(12px + env(safe-area-inset-bottom, 0px));
  background: rgba(10, 12, 32, .55); backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px);
}
.ttn {
  --xanh: #2f7bf6; --xanhd: #1d55b8; --vang: #ffc93c; --vangd: #d99a00; --do: #ef4b5f; --dod: #b72c3e;
  --luc: #3fbf4a; --lucd: #278a31; --khoa: #e6ebf6; --khoac: #8d99bb; --o: #f1f4fb; --ov: #d5def3; --hong: #f2557d; --duong: #c6d4f2;
  position: relative; width: min(410px, 100%); height: min(720px, 100%); display: flex; flex-direction: column; gap: 10px;
  padding: 14px 14px 16px; background: var(--panel-solid, #fff); border-radius: 28px; overflow: hidden; color: var(--fg);
}
:global([data-theme='dark'] .ttn) {
  --xanh: #3f82ff; --xanhd: #2152b8; --vang: #f2bf3a; --vangd: #a87a06; --do: #e5485c; --dod: #9c2333;
  --luc: #3cb446; --lucd: #22782a; --khoa: #2b3263; --khoac: #8a95c8; --o: #262d5e; --ov: #3a4384; --hong: #ff6f93; --duong: #3a4384;
}
.ttn > * { flex-shrink: 0; }
.ttn-dau { display: flex; align-items: center; gap: 8px; }
.ttn-tde { flex: 1; min-width: 0; padding-inline-start: 2px; }
.ttn-tde h2 { margin: 0; font-family: var(--font-display); font-weight: 900; font-size: 18px; line-height: 1.15; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.phu-de { display: flex; align-items: center; gap: 6px; font-size: 12px; font-weight: 600; color: var(--muted); font-variant-numeric: tabular-nums; white-space: nowrap; }
.ttn-dong { width: 36px; height: 36px; min-height: 36px; padding: 0; display: grid; place-items: center; flex: none; }
/* nút debug: cỡ nhỏ 32px (trang công cụ 30–38px) */
.vi-xu { position: relative; display: inline-flex; align-items: center; gap: 4px; flex: none; padding: 3px 10px 3px 4px; border-radius: 99px;
  background: var(--o, var(--surface)); box-shadow: 0 3px 0 var(--ov, rgba(0, 0, 0, .12)); font-family: var(--font-display); font-weight: 800; font-size: 14px;
  font-variant-numeric: tabular-nums; transition: color .2s; }
.vi-xu.tru { color: var(--do, #ef4b5f); animation: vi-lac .42s ease; }
@keyframes vi-lac { 0%, 100% { translate: 0; } 20% { translate: -3px 0; } 40% { translate: 3px 0; } 60% { translate: -2px 0; } 80% { translate: 1px 0; } }
.tru-n { position: absolute; inset-inline-end: 4px; top: 100%; font-family: var(--font-display); font-weight: 900; font-size: 15px; font-style: normal;
  color: var(--do, #ef4b5f); white-space: nowrap; pointer-events: none; animation: tru-roi 1.3s ease-out forwards; }
@keyframes tru-roi { 0% { opacity: 0; translate: 0 -6px; scale: .7; } 15% { opacity: 1; scale: 1.15; } 30% { scale: 1; } 100% { opacity: 0; translate: 0 26px; } }
@media (prefers-reduced-motion: reduce) { .vi-xu.tru { animation: none; } .tru-n { animation-duration: 1.6s; animation-name: tru-mo; } }
@keyframes tru-mo { 0%, 70% { opacity: 1; } 100% { opacity: 0; } }
.nut-dbg { width: 32px; height: 32px; min-height: 32px; padding: 0; display: grid; place-items: center; flex: none; border-radius: 11px; }
.lua {
  display: inline-flex; align-items: center; gap: 3px; flex: none; padding: 1px 7px 1px 1px; border-radius: 99px; margin-top: 2px;
  font: 800 12.5px var(--font-display); color: var(--fg); background: var(--o); box-shadow: 0 2px 0 var(--ov);
}

.bang-luat { display: flex; align-items: center; gap: 10px; padding: 9px 12px; border-radius: 18px; }
.bl-chu { flex: 1; min-width: 0; }
.bl-chu b { display: block; font-family: var(--font-display); font-weight: 900; font-size: 16px; line-height: 1.15; }
.bl-chu p { margin: 2px 0 0; font-size: 11.5px; line-height: 1.35; color: var(--muted); font-weight: 600; }
.giu { display: inline-flex; align-items: center; gap: 4px; font-family: var(--font-display); font-weight: 800; font-size: 14px; font-variant-numeric: tabular-nums; flex: none; }
.x3 {
  font-family: var(--font-display); font-weight: 900; font-size: 24px; color: #fff; line-height: 1.2; padding: 2px 10px;
  background: var(--vang); box-shadow: 0 4px 0 var(--vangd), inset 0 2px 0 rgba(255, 255, 255, .45); border-radius: 14px;
  text-shadow: 0 1.5px 0 rgba(120, 70, 0, .45); flex: none;
}
.x3.nho { font-size: 18px; padding: 1px 8px; }

/* lộ trình: con đường ngoằn ngoèo — ô cửa co theo chiều cao khung (cqh) để 4 hàng không chồng nhau ở màn thấp */
.lo {
  flex: 1 1 auto; min-height: 0; position: relative; display: grid; grid-template-rows: repeat(var(--n), minmax(0, 1fr));
  padding: 0 4px; container-type: size;
  --oc: clamp(42px, calc(100cqh / var(--n) - 18px), 64px);
}
.duong { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; overflow: visible; }
.duong path { stroke: var(--duong); }
.duong .di-bong { stroke: var(--lucd); transform: translateY(3px); }
.duong .di-than { stroke: var(--luc); }
.duong .di-sang { stroke: rgba(255, 255, 255, .45); transform: translateY(-2px); }
.cua { display: flex; align-items: center; gap: 10px; width: 78%; min-height: 0; min-width: 0; position: relative; }
.cua.phai { flex-direction: row-reverse; text-align: end; justify-self: end; }
.o-cua {
  position: relative; width: calc(var(--oc) * .9); height: var(--oc); border-radius: 18px 18px 12px 12px; display: grid; place-items: center; flex: none;
  font-family: var(--font-display); font-weight: 900; font-size: calc(var(--oc) * .4); color: #fff;
}
.ic-c { width: calc(var(--oc) * .4); height: calc(var(--oc) * .4); }
.xong .o-cua { background: var(--luc); box-shadow: 0 5px 0 var(--lucd), inset 0 2px 0 rgba(255, 255, 255, .3); }
.dang .o-cua { background: var(--xanh); box-shadow: 0 5px 0 var(--xanhd), inset 0 2px 0 rgba(255, 255, 255, .35), 0 0 0 4px color-mix(in srgb, var(--xanh) 30%, transparent); }
.cho .o-cua, .truot .o-cua { background: var(--do); box-shadow: 0 5px 0 var(--dod), inset 0 2px 0 rgba(255, 255, 255, .3), 0 0 0 4px color-mix(in srgb, var(--do) 25%, transparent); }
.khoa .o-cua { background: var(--khoa); color: var(--khoac); box-shadow: 0 5px 0 var(--ov); }
/* viên tim hồng góc trên (đầu dòng) · huy hiệu luật góc dưới (cuối dòng) — inset-inline tự đảo ở RTL */
.tim-h {
  position: absolute; top: -7px; inset-inline-start: -7px; display: inline-flex; align-items: center; gap: 1px;
  padding: 1px 6px 1px 4px; border-radius: 99px; font: 800 10.5px var(--font-body); color: #fff;
  background: var(--hong); box-shadow: 0 2px 0 color-mix(in srgb, var(--hong) 60%, #000);
}
.huy { position: absolute; bottom: -7px; inset-inline-end: -7px; display: flex; gap: 2px; padding: 2px; border-radius: 99px; background: var(--panel-solid, #fff); }
/* nền chữ trùng nền tấm: che đường chấm chạy ngang qua chữ */
.ttc { min-width: 0; flex: 0 1 auto; position: relative; padding: 2px 6px; border-radius: 12px; background: var(--panel-solid, #fff); display: flex; flex-direction: column; }
.bl-tim { display: flex; align-items: flex-start; gap: 5px; margin-top: 4px; font: 600 11.5px/1.35 var(--font-body); color: var(--muted); }
.bl-tim svg { flex: none; margin-top: 2px; color: #ef4b5f; }
/* viên xu từng cửa (03.12.2026): vàng = sẽ nhận, xanh = đã nhận */
.xu-c { display: inline-flex; align-items: center; gap: 3px; align-self: flex-start; margin-top: 2px; padding: 1px 7px 1px 2px; border-radius: 99px; font: 800 12.5px/1.25 var(--font-display); font-variant-numeric: tabular-nums; background: #fff1bf; color: #7a4b00; }
.cua.phai .xu-c { align-self: flex-end; }
.xu-c.da { background: #ddf5dd; color: #22762c; }
:root[data-theme='dark'] .xu-c { background: #4a3a10; color: #ffe08a; }
:root[data-theme='dark'] .xu-c.da { background: #1d4a26; color: #8fe6a3; }
/* hàng 4 lượt: xu mỗi cửa theo lượt, ô sắp chơi viền xanh (thay câu "Lượt 1 khó nhất…") */
.hang-luot { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 5px; margin: 2px 0 6px; }
.hang-luot span { display: flex; flex-direction: column; align-items: center; padding: 3px 2px; border-radius: 9px; background: var(--surface-2, rgba(127, 140, 190, .14)); font-size: 11px; font-weight: 700; color: var(--muted); line-height: 1.2; }
.hang-luot b { font: 800 13px var(--font-display); color: var(--fg); font-variant-numeric: tabular-nums; }
.hang-luot span.qua { opacity: .45; }
.hang-luot span.on { background: #e4f7dc; color: #22631a; box-shadow: inset 0 0 0 2px #5cc23e; }
:root[data-theme='dark'] .hang-luot span.on { background: #1f4a1f; color: #bff0a8; }
.nut-xu { display: inline-flex; align-items: center; gap: 3px; margin-inline-start: 4px; padding: 1px 8px 1px 3px; border-radius: 99px; background: rgba(255, 255, 255, .92); color: #7a4b00; font-size: 14px; text-shadow: none; font-variant-numeric: tabular-nums; }
.ghi.loi { color: #2e9a38; font-weight: 800; }
:root[data-theme='dark'] .ghi.loi { color: #8fe6a3; }
.ttc b { font-size: 13.5px; font-weight: 800; line-height: 1.25; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.so {
  font-size: 11px; line-height: 1.3; color: var(--muted); font-weight: 600; overflow-wrap: anywhere;
  display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
}
/* mỗi mẩu dòng phụ không bẻ giữa chừng (de: "Versuch" / "3/4" rơi hai dòng) — xuống dòng chỉ ở dấu · */
.so bdi { white-space: nowrap; }
.luot { display: flex; gap: 4px; margin-top: 4px; }
.phai .luot { justify-content: flex-end; }
.goi { margin: 0; text-align: center; font-size: 11.5px; font-weight: 800; color: var(--fg); }

.day { display: flex; flex-direction: column; gap: 8px; }
.nut-to {
  width: 100%; display: flex; align-items: center; justify-content: center; gap: 8px;
  font-family: var(--font-display); font-weight: 900; font-size: 18px; padding: 12px; border-radius: 18px;
}
.nut-to.tat { background: var(--khoa) !important; color: var(--khoac) !important; box-shadow: 0 5px 0 var(--ov) !important; font-size: 16px; text-shadow: none !important; }
.ghi { margin: 0; text-align: center; font-size: 11.5px; color: var(--muted); font-weight: 600; min-height: 1.4em; }
.hai { display: flex; gap: 8px; }
.hai .nut-to { font-size: 15px; padding: 11px 8px; white-space: nowrap; }
.hai .nut-to.tat { font-size: 14px; }

/* tấm */
.phu { position: absolute; inset: 0; background: rgba(10, 14, 40, .45); display: flex; align-items: flex-end; padding: 12px; z-index: 2; }
.hop { position: relative; width: 100%; max-height: 100%; overflow-y: auto; box-shadow: 0 18px 40px rgba(10, 20, 60, .28), 0 2px 4px rgba(10, 20, 60, .12); border-radius: 24px; padding: 18px 16px 16px; text-align: center; background: var(--panel-solid, #fff); }
.hop h3 { font-family: var(--font-display); font-weight: 900; font-size: 22px; margin: 8px 0 4px; }
.hop p { margin: 0 0 10px; font-size: 13px; color: var(--muted); font-weight: 600; line-height: 1.45; }
.hop p.nho { font-size: 11.5px; margin-bottom: 12px; }
.gt-ic { margin: 0 auto 2px; display: grid !important; }
.vd { display: flex; justify-content: center; gap: 6px; margin: 2px 0 12px; }
.la {
  width: 34px; aspect-ratio: .72; border-radius: 8px; display: grid; place-items: center; font-size: 17px;
  background: #2b4c9b; box-shadow: 0 3px 0 #1d3570;
}
.la.ngua { background: #fff; box-shadow: 0 3px 0 #cdd6ec; }
.la.dac { background: #ffe1e5; }
:global([data-theme='dark'] .ttn .la) { background: #3a5ec0; box-shadow: 0 3px 0 #263f86; }
:global([data-theme='dark'] .ttn .la.ngua) { background: #eef1ff; box-shadow: 0 3px 0 #8f9ac8; }
:global([data-theme='dark'] .ttn .la.dac) { background: #ffd6dd; }
.gt-ds { text-align: start; font-size: 12.5px; color: var(--muted); font-weight: 600; margin: 0 0 8px; padding: 0; list-style: none; display: flex; flex-direction: column; gap: 7px; }
.gt-ds li { display: flex; gap: 8px; align-items: center; }
.ic-ok { width: 22px; height: 22px; border-radius: 50%; display: grid; place-items: center; flex: none; color: #fff; background: var(--luc); box-shadow: 0 2px 0 var(--lucd); }
.bieu { width: 58px; height: 58px; border-radius: 20px; margin: 0 auto; display: grid; place-items: center; color: #fff; }
.bieu.do { background: var(--do); box-shadow: 0 5px 0 var(--dod); }
.bieu.xanh { background: var(--luc); box-shadow: 0 5px 0 var(--lucd); }
.bieu.vang { background: #ffc93c; color: #5a3a00; box-shadow: 0 5px 0 #d99a00; }
/* kết quả lượt (02.12.2026) */
.bieu { position: relative; }
.kq-qua .bieu, .kq-hoan-thanh .bieu { animation: kq-bat .55s cubic-bezier(.3, 1.8, .5, 1) both; }
@keyframes kq-bat { from { transform: scale(0) rotate(-30deg); } }
.vong-sang { position: absolute; inset: -6px; border-radius: 24px; border: 3px solid var(--luc); animation: kq-gon 1s .2s ease-out both; pointer-events: none; }
@keyframes kq-gon { 0% { opacity: .9; transform: scale(.8); } 100% { opacity: 0; transform: scale(1.7); } }
.kq-truot .hop { animation: kq-lac .5s ease; }
@keyframes kq-lac { 20% { translate: -8px 0; } 40% { translate: 8px 0; } 60% { translate: -5px 0; } 80% { translate: 3px 0; } }
.kq-truot .bieu :deep(svg) { animation: kq-vo .6s .2s ease-in both; }
@keyframes kq-vo { to { transform: translateY(3px) rotate(8deg); } }
@media (prefers-reduced-motion: reduce) { .kq-qua .bieu, .kq-hoan-thanh .bieu, .vong-sang, .kq-truot .hop, .kq-truot .bieu :deep(svg) { animation: none; } }
.gt-ds.cach { margin: 6px 0 14px; gap: 9px; font-size: 13px; }
.gt-ds.cach li { align-items: flex-start; line-height: 1.4; }
.gt-ds.cach .stt { width: 22px; height: 22px; border-radius: 50%; display: grid; place-items: center; flex: none; font: 900 12px var(--font-display); color: #fff; background: var(--luc); box-shadow: 0 2px 0 var(--lucd); }
.dem { font-family: var(--font-display); font-weight: 900; font-size: 28px; color: var(--do); font-variant-numeric: tabular-nums; }
.moc { display: flex; align-items: center; justify-content: center; gap: 6px; color: var(--fg) !important; font-weight: 800 !important; }
.luot { display: flex; gap: 4px; }
.luot.giua { justify-content: center; margin: 6px 0 14px; }
.luot span { width: 12px; height: 12px; border-radius: 4px; background: var(--o); box-shadow: inset 0 0 0 1.5px var(--ov); position: relative; }
.luot span.da { background: var(--do); box-shadow: none; }
.luot span.gio { background: none; box-shadow: inset 0 0 0 1.5px var(--khoac); }
.luot span.gio::after { content: ''; position: absolute; inset: 3px; border-radius: 50%; border: 1.5px solid var(--khoac); border-top-color: transparent; }

/* thẻ kết quả — nền tím xanh cố định, đọc được cả sáng lẫn tối */
.the-kq {
  background: linear-gradient(160deg, #2b4c9b, #5b3fb8); color: #fff; border-radius: 20px; padding: 14px; text-align: start;
  margin: 0 0 12px; box-shadow: 0 5px 0 #1d2a6b;
}
.the-kq .dau { display: flex; justify-content: space-between; gap: 8px; font-size: 11px; font-weight: 700; opacity: .85; }
.the-kq h4 { font: 900 17px var(--font-display); margin: 6px 0 10px; display: flex; align-items: center; gap: 8px; }
.o4 { display: flex; gap: 5px; margin-bottom: 9px; }
.o4 i { flex: 1; height: 28px; border-radius: 8px; display: grid; place-items: center; font: 900 13px var(--font-display); font-style: normal; color: #fff; }
.o4 .q1 { background: #3fbf4a; }
.o4 .q2 { background: #a5d63a; color: #203400; }
.o4 .q3 { background: #ffc93c; color: #4a2f00; }
.o4 .q4 { background: #ff8a3c; }
.o4 .tr { background: #ef4b5f; }
.o4 .trong { background: rgba(255, 255, 255, .16); }
.the-kq .chan { display: flex; flex-wrap: wrap; gap: 6px 14px; font-size: 12px; font-weight: 700; opacity: .95; }
.the-kq .chan span { display: inline-flex; align-items: center; gap: 5px; }
.tong {
  display: flex; align-items: center; justify-content: center; gap: 10px; border-radius: 16px; padding: 10px; margin-bottom: 12px;
  font-weight: 800; background: color-mix(in srgb, var(--vang) 18%, transparent);
}
.tong .cu { color: var(--muted); font-size: 14px; }
.tong .moi { font-family: var(--font-display); font-weight: 900; font-size: 28px; display: flex; align-items: center; gap: 6px; }
.hop .ghi { margin-top: 10px; }
/* lượt sau dễ hơn bao nhiêu / qua ở lượt mấy — chữ nhấn, không phải hộp riêng */
.bo-cho { font-size: 15px; padding: 9px 12px; }
.hop .bo-cho { margin-top: 10px; }
.hop p.de-hon { color: var(--fg); font-weight: 800; }
</style>
