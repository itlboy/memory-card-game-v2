<script setup lang="ts">
/**
 * THỬ THÁCH HÀNG NGÀY — CHỈ KHI DEBUG (App mở). Luật ở lib/thu-thach-ngay.ts.
 * 01.12.2026 — chủ dự án duyệt mockup luật của ngày (artifact VpBA7GrSyguKMH1WHuqn1c): dải luật của ngày, lộ trình dạng
 * DANH SÁCH 4 cửa có tên vai + huy hiệu luật + số tim, hộp giới thiệu luật lần đầu mở trong ngày, thẻ kết quả (ô màu theo
 * lượt qua, số lần quên, chuỗi ngày) + nút Khoe (chữ kiểu Wordle) + hé luật ngày mai. Ngọn lửa = chuỗi ngày.
 * Debug: nút ↺ cạnh tiêu đề chơi lại hôm nay từ cửa 1 (dùng `laiThuThach()` của App, chuỗi ngày không đổi).
 */
import { computed, onMounted, onUnmounted, ref } from 'vue';
import { Check, Coins, Crown, Heart, Lock, Play, RotateCcw, Share2, Timer, X } from 'lucide-vue-next';
import { bcp, t, td } from '@/lib/i18n';
import { bayGio } from '@/lib/gio-may-chu';
import { num } from '@/lib/format';
import { SITE_URL } from '@/lib/native';
import { chiaSeChu } from '@/lib/anh-ket-qua';
import DongXu from './DongXu.vue';
import IconLuat from './IconLuat.vue';
import DauDebug from './DauDebug.vue';
import {
  EMOJI_LUAT, GIA_BO_CHO, LUOT_LIEN, heSoLuot, thieuXuBoCho, LUOT_TOI_DA, SO_CUA, VAI, cacCua, cacLuatNgay, chuChiaSe, conToiMai, dinhDangCho, heSoThuong,
  gioCua, luatCua, luatNgay, ngayMai, nhanDuoc, oKetQua, soThuThach, thuongCuoi, timCua, tinhTrang, tongXu,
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
  /** Xu đang có — nút bỏ chờ (GIA_BO_CHO). */
  xu?: number;
}>();
const emit = defineEmits<{ close: []; vao: []; nhan: []; 'da-xem': []; lai: []; 'bo-cho': [] }>();

const bay = ref(bayGio());
let hen: ReturnType<typeof setInterval> | undefined;
onMounted(() => { hen = setInterval(() => { bay.value = bayGio(); }, 1000); });
onUnmounted(() => clearInterval(hen));

const s = computed(() => props.trangThai);
const ds = computed(() => cacCua(SO_CUA, s.value.bac));
const tt = computed(() => tinhTrang(s.value, bay.value));
const conNgay = computed(() => dinhDangCho(conToiMai(new Date(bay.value))));
const xongHet = computed(() => tt.value.loai === 'xong');
const thuong = computed(() => thuongCuoi(s.value));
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
/** Câu ngắn trên dải luật (câu đầy đủ ở hộp giới thiệu). */
const moTaNgan = computed(() => {
  if (luat.value !== 'trum') return td(`ttn.ngan.${luat.value}`);
  const [a, b] = cacLuatNgay(s.value.ngay);
  return t('ttn.ngan.trum', { a: tenLuat(a!), b: tenLuat(b!) });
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
const thieuXu = computed(() => thieuXuBoCho(props.xu ?? 0));
/** "2 và 4" — số cửa (1-based) nối bằng "và" của ngôn ngữ. */
function noiCua(cua: number[]): string {
  const n = cua.map((c) => String(c + 1));
  return n.length <= 1 ? n.join('') : `${n.slice(0, -1).join(', ')} ${t('ttn.va')} ${n[n.length - 1]}`;
}
const gioiThieu = computed(() => {
  const cuaLuat = ds.value.map((_, i) => i).filter((i) => huyHieu(i).length > 0);
  const cuaTim = ds.value.map((_, i) => i).filter((i) => tim(i) !== null);
  return { cuaLuat: noiCua(cuaLuat), cuaTim: noiCua(cuaTim), coLuat: cuaLuat.length > 0 };
});
/** Mặt thẻ minh hoạ của hộp giới thiệu (emoji chỉ ở mặt thẻ). */
const vd = computed(() => (luat.value === 'xemTruoc' ? ['🐼', '🦊', '🐸', '🐵'] : ['🐼', EMOJI_LUAT[luat.value], '', '']));

type Loai = 'xong' | 'dang' | 'cho' | 'truot' | 'khoa';
function loaiCua(i: number): Loai {
  if (i < s.value.cua) return 'xong';
  if (i > s.value.cua) return 'khoa';
  if (s.value.het) return 'truot';
  return tt.value.loai === 'cho' ? 'cho' : 'dang';
}
function dongPhu(i: number): string {
  const c = ds.value[i]!;
  const phan = [t('ttn.la', { n: c.the }), t('ttn.giay', { n: gio(i) })];
  const l = loaiCua(i);
  if (l === 'xong') phan.push(t('ttn.qua1', { n: s.value.luotQua[i] ?? 1 }));
  else if (l === 'dang' || l === 'cho') phan.push(t('ttn.luot', { n: `${s.value.thua.length + 1}/${LUOT_TOI_DA}` }));
  return phan.join(' · ');
}

/* ---------- tấm ---------- */
const anTam = ref(false);
type Tam = 'gioi-thieu' | 'truot' | 'het' | 'qua' | 'hoan-thanh' | null;
const tam = computed<Tam>(() => {
  if (xongHet.value && nhanDuoc(s.value)) return 'hoan-thanh';
  if (anTam.value) return null;
  if (props.vuaXong === 'thua') return s.value.het ? 'het' : 'truot';
  if (props.vuaXong === 'thang' && !xongHet.value) return 'qua';
  if (!s.value.daGioiThieu && s.value.cua === 0 && s.value.thua.length === 0 && !s.value.het) return 'gioi-thieu';
  return null;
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
function vaoTuGioiThieu(): void { emit('da-xem'); emit('vao'); }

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
        <button v-if="debug" class="btn nut-dbg co-dau-debug" type="button" :aria-label="t('dbg.laiThuThach')" :title="t('dbg.laiThuThach')" @click="emit('lai')"><RotateCcw :size="16" :stroke-width="2.6" /><DauDebug /></button>
        <button class="btn ttn-dong" type="button" :aria-label="t('dhd.dong')" @click="emit('close')"><X :size="20" /></button>
      </header>

      <div class="bang-luat khay-nho khay-noi">
        <IconLuat :luat="luat" :co="42" />
        <div class="bl-chu">
          <b>{{ tenNgay(s.ngay) }}</b>
          <p>{{ moTaNgan }} {{ t('ttn.thuongNgan', { n: SO_CUA, h: heSoThuong(s) }) }}</p>
        </div>
        <span v-if="tongXu(s) > 0" class="giu"><DongXu :size="16" />{{ num(tongXu(s)) }}</span>
      </div>

      <ol class="ds-cua">
        <li v-for="(_, i) in ds" :key="i" class="hcua khay-noi" :class="loaiCua(i)">
          <span class="so-c" aria-hidden="true">
            <Check v-if="loaiCua(i) === 'xong'" :size="20" :stroke-width="3.2" />
            <X v-else-if="loaiCua(i) === 'truot'" :size="20" :stroke-width="3.2" />
            <Crown v-else-if="i === ds.length - 1" :size="20" :stroke-width="2.6" />
            <Lock v-else-if="loaiCua(i) === 'khoa'" :size="18" :stroke-width="2.6" />
            <template v-else>{{ i + 1 }}</template>
          </span>
          <span class="tt">
            <b>{{ td(`ttn.vai.${VAI[i]}`) }}</b>
            <span>{{ dongPhu(i) }}</span>
          </span>
          <span v-if="huyHieu(i).length" class="the-l"><IconLuat v-for="l in huyHieu(i)" :key="l" :luat="l" :co="22" /></span>
          <span v-if="tim(i) !== null" class="tim-so"><Heart :size="13" fill="currentColor" :stroke-width="2.4" aria-hidden="true" />×{{ tim(i) }}</span>
        </li>
      </ol>

      <div class="day">
        <div :class="{ hai: khoeDuoc }">
          <button v-if="khoeDuoc" class="nut-to thach th-troi" type="button" @click="khoe"><Share2 :size="18" aria-hidden="true" />{{ t('ttn.khoe') }}</button>
          <button class="nut-to thach th-to" :class="nutChinh.bat ? (xongHet ? 'th-vang' : 'th-xanh') : 'tat'" type="button" :disabled="!nutChinh.bat" @click="bamChinh">
            <Play v-if="tt.loai === 'choi'" :size="20" fill="currentColor" aria-hidden="true" />
            <Timer v-else-if="tt.loai === 'cho'" :size="20" aria-hidden="true" />
            {{ nutChinh.chu }}
          </button>
        </div>
        <!-- bỏ chờ bằng xu: hàng riêng dưới nút đếm ngược (không che đồng hồ, không chật ở 360px) -->
        <template v-if="tt.loai === 'cho'"><button class="nut-to thach bo-cho" :class="thieuXu > 0 ? 'tat' : 'th-vang'" type="button" :disabled="thieuXu > 0" @click="emit('bo-cho')">
            <Coins :size="18" aria-hidden="true" />{{ t('ttn.boCho', { n: num(GIA_BO_CHO) }) }}
          </button></template>
        <p class="ghi" role="status">{{ bao || (xongHet || tt.loai === 'het' ? maiLuat : tt.loai === 'cho' && thieuXu > 0 ? t('ttn.thieuXu', { n: num(thieuXu) }) : goiYLuot || t('ttn.ghiLien')) }}</p>
      </div>

      <!-- TẤM: giới thiệu luật · trượt · hết lượt · qua cửa · hoàn thành -->
      <div v-if="tam" class="phu">
        <div class="hop">
          <template v-if="tam === 'gioi-thieu'">
            <IconLuat class="gt-ic" :luat="luat" :co="68" />
            <h3>{{ t('ttn.homNay', { ten: tenNgay(s.ngay) }) }}</h3>
            <p>{{ moTa }}</p>
            <div class="vd" aria-hidden="true"><span v-for="(e, k) in vd" :key="k" class="la" :class="{ ngua: !!e, dac: k === 1 && luat !== 'xemTruoc' }">{{ e }}</span></div>
            <ul class="gt-ds">
              <li><span class="ic-ok"><Check :size="13" :stroke-width="3.2" /></span>{{ t('ttn.gt1') }}</li>
              <li v-if="gioiThieu.coLuat"><IconLuat :luat="luat" :co="22" />{{ t('ttn.gtLuat', { c: gioiThieu.cuaLuat, ten: tenLuat(luat) }) }}</li>
              <li><IconLuat luat="thep" :co="22" />{{ t('ttn.gtTim', { c: gioiThieu.cuaTim }) }}</li>
            </ul>
            <p class="nho">{{ t('ttn.gtTimGhi') }}</p>
            <button class="nut-to thach th-to th-xanh" type="button" @click="vaoTuGioiThieu"><Play :size="20" fill="currentColor" aria-hidden="true" />{{ t('ttn.vaoTiep', { n: 1 }) }}</button>
          </template>
          <template v-else-if="tam === 'truot'">
            <div class="bieu do" aria-hidden="true"><Timer :size="30" :stroke-width="2.6" /></div>
            <h3>{{ t('ttn.truotTieuDe', { n: s.cua + 1 }) }}</h3>
            <template v-if="choCon">
              <p>{{ t('ttn.conLuotCho', { n: conLuot, l: s.thua.length + 1 }) }}</p>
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
            <template v-if="choCon"><button class="nut-to thach bo-cho" :class="thieuXu > 0 ? 'tat' : 'th-vang'" type="button" :disabled="thieuXu > 0" @click="emit('bo-cho')">
            <Coins :size="18" aria-hidden="true" />{{ t('ttn.boCho', { n: num(GIA_BO_CHO) }) }}
          </button></template>
            <p v-if="choCon && thieuXu > 0" class="ghi">{{ t('ttn.thieuXu', { n: num(thieuXu) }) }}</p>
          </template>
          <template v-else-if="tam === 'qua'">
            <div class="bieu xanh" aria-hidden="true"><Check :size="30" :stroke-width="3.2" /></div>
            <h3>{{ t('ttn.quaTieuDe', { n: s.cua }) }}</h3>
            <p>{{ t('ttn.quaThan', { x: num(xuVua ?? 0), h: heSoThuong(s) }) }}</p>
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
                <span class="cu">{{ t('ttn.xu', { n: num(tongXu(s)) }) }}</span>
                <span class="x3 nho">×{{ heSoThuong(s) }}</span>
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
  --luc: #3fbf4a; --lucd: #278a31; --khoa: #e6ebf6; --khoac: #8d99bb; --o: #f1f4fb; --ov: #d5def3; --hong: #f2557d;
  position: relative; width: min(410px, 100%); height: min(720px, 100%); display: flex; flex-direction: column; gap: 10px;
  padding: 14px 14px 16px; background: var(--panel-solid, #fff); border-radius: 28px; overflow: hidden; color: var(--fg);
}
:global([data-theme='dark'] .ttn) {
  --xanh: #3f82ff; --xanhd: #2152b8; --vang: #f2bf3a; --vangd: #a87a06; --do: #e5485c; --dod: #9c2333;
  --luc: #3cb446; --lucd: #22782a; --khoa: #2b3263; --khoac: #8a95c8; --o: #262d5e; --ov: #3a4384; --hong: #ff6f93;
}
.ttn > * { flex-shrink: 0; }
.ttn-dau { display: flex; align-items: center; gap: 8px; }
.ttn-tde { flex: 1; min-width: 0; padding-inline-start: 2px; }
.ttn-tde h2 { margin: 0; font-family: var(--font-display); font-weight: 900; font-size: 18px; line-height: 1.15; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.phu-de { display: flex; align-items: center; gap: 6px; font-size: 12px; font-weight: 600; color: var(--muted); font-variant-numeric: tabular-nums; white-space: nowrap; }
.ttn-dong { width: 36px; height: 36px; min-height: 36px; padding: 0; display: grid; place-items: center; flex: none; }
/* nút debug: cỡ nhỏ 32px (trang công cụ 30–38px) */
.nut-dbg { width: 32px; height: 32px; min-height: 32px; padding: 0; display: grid; place-items: center; flex: none; border-radius: 11px; }
.lua {
  display: inline-flex; align-items: center; gap: 3px; flex: none; padding: 1px 7px 1px 1px; border-radius: 99px; margin-top: 2px;
  font: 800 12.5px var(--font-display); color: var(--fg); background: var(--o); box-shadow: 0 2px 0 var(--ov);
}

.bang-luat { display: flex; align-items: center; gap: 10px; padding: 9px 12px; border-radius: 18px; }
.bl-chu { flex: 1; min-width: 0; }
.bl-chu b { display: block; font-family: var(--font-display); font-weight: 900; font-size: 16px; line-height: 1.15; }
.bl-chu p { margin: 2px 0 0; font-size: 11.5px; line-height: 1.35; color: var(--muted); font-weight: 600; }
.giu { display: inline-flex; align-items: center; gap: 4px; font-weight: 800; font-size: 13px; flex: none; }
.x3 {
  font-family: var(--font-display); font-weight: 900; font-size: 24px; color: #fff; line-height: 1.2; padding: 2px 10px;
  background: var(--vang); box-shadow: 0 4px 0 var(--vangd), inset 0 2px 0 rgba(255, 255, 255, .45); border-radius: 14px;
  text-shadow: 0 1.5px 0 rgba(120, 70, 0, .45); flex: none;
}
.x3.nho { font-size: 18px; padding: 1px 8px; }

/* lộ trình: danh sách 4 cửa */
.ds-cua { flex: 1 1 auto; min-height: 0; margin: 0; padding: 4px 0 0; list-style: none; display: flex; flex-direction: column; gap: 10px; overflow-y: auto; }
.hcua { display: flex; align-items: center; gap: 10px; padding: 8px 10px; border-radius: 16px; background: var(--o); box-shadow: 0 3px 0 var(--ov); min-width: 0; }
.hcua.dang, .hcua.cho { outline: 3px solid color-mix(in srgb, var(--xanh) 35%, transparent); }
.so-c {
  width: 40px; height: 44px; border-radius: 12px 12px 9px 9px; display: grid; place-items: center; flex: none;
  font: 900 19px var(--font-display); color: #fff;
}
.xong .so-c { background: var(--luc); box-shadow: 0 4px 0 var(--lucd), inset 0 2px 0 rgba(255, 255, 255, .3); }
.dang .so-c { background: var(--xanh); box-shadow: 0 4px 0 var(--xanhd), inset 0 2px 0 rgba(255, 255, 255, .35); }
.cho .so-c, .truot .so-c { background: var(--do); box-shadow: 0 4px 0 var(--dod), inset 0 2px 0 rgba(255, 255, 255, .3); }
.khoa .so-c { background: var(--khoa); color: var(--khoac); box-shadow: 0 4px 0 var(--ov); }
.tt { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.tt b { font-size: 13.5px; font-weight: 800; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.tt span { font-size: 11px; color: var(--muted); font-weight: 600; }
.the-l { display: flex; gap: 4px; flex: none; }
.tim-so { display: inline-flex; align-items: center; gap: 2px; flex: none; font-weight: 800; font-size: 12px; color: var(--hong); }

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
.hop { position: relative; width: 100%; max-height: 100%; overflow-y: auto; box-shadow: 0 6px 0 var(--ov); border-radius: 24px; padding: 18px 16px 16px; text-align: center; background: var(--panel-solid, #fff); }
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
