<script setup lang="ts">
/**
 * MÀN TÌM THẺ — kiểu chơi không ghép cặp (26.11.2026, bản chơi thử chủ dự án duyệt:
 * https://claude.ai/artifact/ESzywRX1pBqhx72tD1u1tz). Luật ở engine (`tim-the.ts`, `VanTimThe`).
 *
 * Một lượt đi qua năm NHỊP: `xem` (cả bàn ngửa) → `up` (úp, nghỉ một nhịp — chỉ của màn hình) →
 * `noi` (thẻ cần tìm hiện TO CHÍNH GIỮA BÀN trên lớp mờ, chưa chạm được, KHÔNG tính giờ chọn) →
 * `hoi` (chạm một lần) → `dap-an` (cả bàn ngửa: thẻ đúng viền xanh, chọn sai viền đỏ).
 * Nhịp `noi` (27.11.2026, chủ dự án duyệt https://claude.ai/artifact/45faUe94GByb1Qp2Q7C6fy): thẻ cần tìm chỉ ở bảng
 * trên cùng làm mắt rời khỏi bàn, mất tập trung — giờ nó hiện đúng chỗ mắt đang nhìn rồi tan tại chỗ.
 * Đồng hồ tự cộng `dt` trong vòng rAF nên TẠM DỪNG là đứng hẳn (không dùng setTimeout cho nhịp ván).
 * Thanh giờ ghi thẳng `transform` — Vue chỉ vẽ lại khi nhịp / lựa chọn đổi (`rev`).
 */
import { computed, nextTick, onMounted, onUnmounted, ref, shallowRef, watch, watchEffect } from 'vue';
import { useMeoTimThe } from '@/lib/meo-tim-the';
import {
  BOT_SPECS, TIM_THE_CHO_MS, TIM_THE_DAP_AN_MS, TIM_THE_NOI_MS, TIM_THE_SO_LUOT, TIM_THE_UP_MS, VanTimThe,
  type TimTheKetQua
} from '@mm/engine';
import {
  docChon, docKyLuc, ghiKyLuc, tomTatTimThe,
  type TimTheBoDo, type TimTheChon, type TimTheKetVan
} from '@/lib/tim-the';
import { chonCoAnh, taiTruocAnh } from '@/lib/emoji';
import { MOC_SAO_TIM, SO_MAN_TIM, chonCuaMan, quaManTim, saoTim, thieuSaoKe, type ManTim } from '@/lib/chien-dich-tim';
import { store } from '@/lib/storage';
import Sao3D from './Sao3D.vue';
import { hoSo, mauKhac, tenToi } from '@/lib/ho-so';
import { tenBot } from '@/lib/ten';
import { sfx } from '@/lib/audio';
import { moChucNang } from '@/lib/phan-tich';
import { rung } from '@/lib/rung';
import { bcp, t, td } from '@/lib/i18n';
import { num } from '@/lib/format';
import DongXu from './DongXu.vue';
import KetCucFx from './KetCucFx.vue';
import ResultDialog from './ResultDialog.vue';
import { HIEN_BANG_MS, chonCanh, type LoaiKetCuc } from '@/lib/ketcuc-fx';
import MatBot from './MatBot.vue';
import TamDung from './TamDung.vue';
import BanVongTim from './BanVongTim.vue';
import DemNguocPhu from './DemNguocPhu.vue';
import { Check, Ellipsis, Pause, TimerOff, X, Zap } from 'lucide-vue-next';
import EmojiBlast from './EmojiBlast.vue';
import { useBotChat } from '@/composables/useBotChat';
import { TheoDoiTimThe } from '@mm/engine';
import { botChatBat } from '@/lib/bot-chat';
import { datKetQuaPhat, phatVan, type GoiTim } from '@/lib/xem-van';
import NguoiXemVan from './NguoiXemVan.vue';

const props = defineProps<{
  /** Hình của bộ thẻ người chơi đang chọn (đã loại trùng). Thiếu thì dùng bộ dự phòng. */
  hinh: string[];
  /** Màn Chiến dịch Tìm Thẻ (28.11.2026): có thì cấu hình theo màn, hiện tờ "Trước khi chơi", tính sao + "Màn tiếp". */
  man?: ManTim | null;
}>();
const emit = defineEmits<{
  thoat: [];
  'man-tiep': [id: number];
  'bat-dau': [chon: TimTheChon];
  'ket-thuc': [kq: TimTheKetVan];
}>();

const TOI = 'p1';
const MAY = 'bot';
const DU_PHONG = ['🐶', '🐱', '🦊', '🐼', '🐸', '🐵', '🦁', '🐷', '🐰', '🐨', '🐯', '🐮', '🐙', '🦄', '🐻', '🐔', '🦉', '🐢'];

const chon = ref<TimTheChon>(props.man ? chonCuaMan(props.man) : docChon());

/*
 * MÁY THẢ EMOJI (01.12.2026, đề xuất "Bot biết chat"): chỉ bong bóng của máy (EmojiBlast neo `data-chip-for` ở hàng
 * người chơi) — KHÔNG thêm thanh emoji: màn Tìm Thẻ cố ý chỉ có bàn thẻ (chủ dự án: "mất tập trung"). Máy nói lúc chào,
 * lúc lật đáp án (đúng/nhanh hơn · sai) và hết ván.
 */
const chat = useBotChat({
  may: () => { const v = van.value?.nguoi.find((p) => p.may); return v?.may ? { [v.id]: v.may } : {}; },
  toi: () => TOI,
  tenCua: (id) => van.value?.nguoi.find((p) => p.id === id)?.ten ?? '',
  cheDo: 'tim_the'
});
/** Đọc ván Tìm Thẻ → tình huống (đề xuất 122 kịch bản, 01.12.2026): máy thắng 3 câu liền, cả hai sai, câu cuối quyết định… */
let theoDoiTim = new TheoDoiTimThe();
const kyLuc = ref(docKyLuc(chon.value.soThe, chon.value.doKho));

const giayGon = (ms: number): string => (ms / 1000).toLocaleString(bcp(), { maximumFractionDigits: 1 });
/** Giây CHỌN: dưới 1 giây hiện 2 chữ số, sàn 0,01 — "0s" là vô lý (chủ dự án 27.11.2026: "Làm gì có 0 giây"). */
const giayChon = (ms: number): string => (Math.max(10, ms) / 1000).toLocaleString(bcp(), { maximumFractionDigits: ms < 1000 ? 2 : 1, minimumFractionDigits: ms < 1000 ? 2 : 0 });

/* ---------- ván ---------- */
const van = shallowRef<VanTimThe | null>(null);
const rev = ref(0);
/** KHÔNG còn màn cấu hình riêng (27.11.2026): số thẻ / độ khó / đối thủ chọn ở màn Chơi nhanh / Đấu với máy
 *  (ChonTimThe) — vào màn này là vào ván ngay; `dau` chỉ là nhịp trước khi `onMounted` chia bàn. */
const buoc = ref<'dau' | 'choi' | 'dung' | 'cuoi'>('dau');
/** `cho` = bàn mới nằm ÚP `TIM_THE_CHO_MS` rồi mới lật cho xem (đầu mỗi lượt, chủ dự án 27.11.2026). */
type Nhip = 'cho' | 'xem' | 'up' | 'noi' | 'hoi' | 'dap-an';
const nhip = ref<Nhip>('xem');
const chonCuaToi = ref<number | null>(null);
/** Mẹo lần đầu (lib/meo-tim-the) — chơi một mình / đấu máy thì luôn là người chơi. */
const meoTim = useMeoTimThe(nhip, computed(() => true));
const ketToi = ref<TimTheKetQua | null>(null);
const ketVan = ref<TimTheKetVan | null>(null);
/*
 * ĂN MỪNG HẾT VÁN (27.11.2026, chủ dự án: "thắng không có hiệu ứng ăn mừng như trước"): CÙNG màn KetCucFx của ván ghép cặp —
 * cảnh thắng / kỷ lục / thua / hoà, bảng kết quả hiện SAU nhịp `HIEN_BANG_MS` như ghép cặp. Teleport ra #app để phủ kín màn.
 */
const fx = ref<{ loai: LoaiKetCuc; kyLuc: boolean; seed: number } | null>(null);
const hienKq = ref(false);
let henKq: ReturnType<typeof setTimeout> | undefined;
const coApp = typeof document !== 'undefined' && !!document.getElementById('app');
/** ms đã trôi trong nhịp hiện tại / trong cả ván — KHÔNG tính lúc tạm dừng. */
let tNhip = 0;
let tVan = 0;
let soDaChon = 0;
let giayCu = -1;

/**
 * Hình ĐANG VẼ trên mặt lá — chỉ đổi sang bàn mới lúc LẬT LÊN (`xem`). Lúc `cho` (lá đang úp xuống sau đáp án) vẫn là hình
 * bàn cũ: đổi ngay thì mặt lá đổi hình giữa cú úp, thấy rõ. Lượt đầu chưa có gì: mặt trống (lá đang úp).
 */
const hinhHien = ref<string[]>([]);
const dsThe = computed(() => { void rev.value; const n = van.value?.cfg.soThe ?? chon.value.soThe; return Array.from({ length: n }, (_, i) => hinhHien.value[i] ?? ''); });
const ngua = computed(() => nhip.value === 'xem' || nhip.value === 'dap-an');
const toi = computed(() => { void rev.value; return van.value?.nguoi.find((p) => p.id === TOI) ?? null; });
const heSo = computed(() => { void rev.value; return van.value?.heSoKe(TOI) ?? 1; });
const nhieu = computed(() => !!van.value?.nhieuNguoi);

interface NguoiHien { id: string; ten: string; mat: string; mau: string; diem: number; tt: '' | 'da' | 'dung' | 'nhanh' | 'sai' | 'het'; cong: number; giay: string }
const nguoiHien = computed((): NguoiHien[] => {
  void rev.value;
  const v = van.value;
  if (!v) return [];
  return v.nguoi.map((p) => {
    const kq = nhip.value === 'dap-an' ? v.ketLuot?.ketQua.find((k) => k.id === p.id) : undefined;
    const tt = kq
      ? (kq.ketCuc === 'dung' ? (kq.nhanhNhat ? 'nhanh' : 'dung') : kq.ketCuc === 'sai' ? 'sai' : 'het')
      : nhip.value === 'hoi' && v.daChon(p.id, tNhip) ? 'da' : '';
    return {
      id: p.id, ten: p.id === TOI ? (tenToi.value || t('tt.ban')) : p.ten, diem: p.diem, tt, cong: kq?.diem ?? 0, giay: kq && kq.ms !== null ? giayChon(kq.ms) : '',
      mat: p.may ? BOT_SPECS[p.may].avatar : hoSo.value.mat, mau: p.may ? mauKhac(0) : hoSo.value.mau
    };
  });
});
const ICON_TT = { da: Ellipsis, dung: Check, nhanh: Zap, sai: X, het: TimerOff } as const;

const bangKq = computed(() => {
  const k = ketToi.value;
  if (!k) return null;
  if (k.ketCuc !== 'dung') return { ic: k.ketCuc === 'sai' ? 'saiRoi' : 'hetGio', chu: t(k.ketCuc === 'sai' ? 'tt.sai' : 'tt.hetGio'), phu: t('tt.xemDapAn') } as const;
  const s = giayChon(k.ms ?? 0);
  const dau = k.nhanhNhat ? t('tt.nhanhNhat', { s }) : t('tt.chonTrong', { s });
  return {
    ic: k.nhanhNhat ? 'nhanhNhat' : 'dungRoi', chu: t('tt.dung', { n: num(k.diem) }),
    phu: k.heSo > 1 ? `${dau} · ${t('tt.chuoi', { n: k.chuoi, hs: k.heSo.toLocaleString(bcp()) })}` : dau
  } as const;
});

/* ---------- bàn vòng tròn (BanVongTim tự đo khung, xếp lá) ---------- */
const banVong = ref<InstanceType<typeof BanVongTim> | null>(null);
/** Cỡ ảnh emoji tải trước — lá vòng tròn rộng ~60–110px. */
const coAnh = computed(() => chonCoAnh(56));

/* ---------- vòng lặp ---------- */
let raf = 0;
let truoc = 0;
let hen: ReturnType<typeof setTimeout>[] = [];

function vaoNhip(n: Nhip): void { nhip.value = n; tNhip = 0; giayCu = -1; rev.value++; if (n === 'cho') demSo.value = 0; }
/** Số đang đếm 3-2-1 ở nhịp `cho` (trước MỖI lần lật cho nhớ, lớp phủ tối — 27.11.2026); 0 = không hiện. */
const demSo = ref(0);
/** Số 3-2-1 đặt đúng tâm thẻ giữa (đo lại mỗi số — xoay máy / đổi cỡ giữa chừng vẫn đúng). */
const tamDem = ref<[number, number] | null>(null);
watch(demSo, (n) => { if (n > 0) tamDem.value = banVong.value?.tamGiua() ?? null; });

function khung(ms: number): void {
  const dt = Math.min(100, ms - truoc);
  truoc = ms;
  const v = van.value;
  if (v && buoc.value === 'choi') {
    tNhip += dt; tVan += dt;
    if (nhip.value === 'cho' && tNhip < TIM_THE_CHO_MS) {
      const n = Math.ceil((TIM_THE_CHO_MS - tNhip) / 1000);
      if (n !== demSo.value) { demSo.value = n; sfx.countdown(n); }
    }
    if (nhip.value === 'cho' && tNhip >= TIM_THE_CHO_MS) { demSo.value = 0; hinhHien.value = [...v.the]; vaoNhip('xem'); sfx.flip(); }
    else if (nhip.value === 'xem' && tNhip >= v.xemMs) { vaoNhip('up'); sfx.swap(); }
    else if (nhip.value === 'up' && tNhip >= TIM_THE_UP_MS) { vaoNhip('noi'); sfx.timGiua(); }
    else if (nhip.value === 'noi' && tNhip >= TIM_THE_NOI_MS) { v.moHoi(); soDaChon = 0; daNghe.clear(); vaoNhip('hoi'); chat.noiLo(theoDoiTim.cauHoi(v, TOI)); }
    else if (nhip.value === 'hoi') {
      const k = v.nguoi.filter((p) => v.daChon(p.id, tNhip)).length;
      if (k !== soDaChon) {
        // Máy vừa chọn (27.11.2026: tiếng của người khác, như bản online)
        if (k > soDaChon && v.nguoi.some((p) => p.id !== TOI && v.daChon(p.id, tNhip) && !daNghe.has(p.id))) {
          for (const p of v.nguoi) if (p.id !== TOI && v.daChon(p.id, tNhip)) daNghe.add(p.id);
          sfx.timKhacChon();
        }
        soDaChon = k; rev.value++;
      }
      if (tNhip >= v.chotLuc) chot(v);
    } else if (nhip.value === 'dap-an' && tNhip >= TIM_THE_DAP_AN_MS) {
      if (v.tiep()) luotMoi(v); else ketThuc(v);
    }
    veGio(v);
  }
  raf = requestAnimationFrame(khung);
}

/** Vạch giờ quanh thẻ giữa + nhạc trống (BanVongTim) + tiếng tích ba giây cuối của nhịp hỏi. */
function veGio(v: VanTimThe): void {
  const dai = nhip.value === 'hoi' ? v.chonMs : 0;
  // Lúc NHÌN cũng có vạch đếm ngược quanh thẻ giữa, y hệt lúc tìm (chủ dự án 27.11.2026) — nhưng không gõ trống
  if (nhip.value === 'xem') banVong.value?.veGio(1 - tNhip / v.xemMs, false);
  else banVong.value?.veGio(dai ? 1 - tNhip / dai : null, chonCuaToi.value === null);
  if (!dai) return;
  const s = Math.ceil((dai - tNhip) / 1000);
  if (s !== giayCu) {
    if (giayCu !== -1 && nhip.value === 'hoi' && s <= 3 && s > 0 && chonCuaToi.value === null) sfx.tick();
    giayCu = s;
  }
}

/*
 * ĐIỂM BAY (27.11.2026, chủ dự án: "hiện ngay chỗ lá bài được mở… cho nó bay về phía điểm như việc lật hai thẻ
 * trùng"): chọn đúng thì số giây nằm trên lá vừa chọn, "+điểm" bật lên ở tâm lá rồi bị hút về ô Điểm — CÙNG
 * đường cong `gain-suck` của GameScreen. Ô Điểm chỉ nhảy số khi điểm CẬP BẾN (850ms), như bàn chính.
 */
const gain = ref<{ key: number; i: number; diem: number; s: string } | null>(null);
let gainEl: HTMLElement | null = null;
function datGain(el: unknown): void { gainEl = el instanceof HTMLElement ? el : null; }
const diemHien = ref(0);
const nay = ref(0);
let henBay: ReturnType<typeof setTimeout> | undefined;
async function bayDiem(i: number, diem: number, ms: number): Promise<void> {
  clearTimeout(henBay);
  gain.value = { key: (gain.value?.key ?? 0) + 1, i, diem, s: giayChon(ms) };
  await nextTick();
  const dich = document.querySelector('.tim-the .vien.diem b');
  if (gainEl && dich) {
    const a = gainEl.getBoundingClientRect(), b = dich.getBoundingClientRect();
    gainEl.style.setProperty('--to-x', `${b.left + b.width / 2 - (a.left + a.width / 2)}px`);
    gainEl.style.setProperty('--to-y', `${b.top + b.height / 2 - (a.top + a.height / 2)}px`);
  }
  henBay = setTimeout(() => { diemHien.value = toi.value?.diem ?? 0; nay.value++; }, 850);
}

function luotMoi(v: VanTimThe): void {
  chonCuaToi.value = null; ketToi.value = null; gain.value = null;
  taiTruocAnh(v.the, coAnh.value);
  // Bàn mới nằm úp một nhịp rồi mới lật (lượt sau: lá đang ngửa úp xuống ngay tại chỗ)
  if (ngua.value) sfx.swap();
  vaoNhip('cho');
}

function batDau(): void {
  fx.value = null; hienKq.value = false; clearTimeout(henKq);
  hen.forEach(clearTimeout); hen = [];
  const c = chon.value;
  const khac = [...new Set(props.hinh)];
  const hinh = khac.length >= c.soThe ? khac : DU_PHONG;
  const nguoi = [{ id: TOI, ten: tenToi.value || t('tt.ban') }, ...(c.doiThu === 'mot' ? [] : [{ id: MAY, ten: tenBot(c.doiThu), may: c.doiThu }])];
  const v = new VanTimThe({ soThe: c.soThe, doKho: c.doKho }, nguoi, hinh, Math.floor(Math.random() * 0xffffffff));
  van.value = v;
  tVan = 0; ketVan.value = null; diemHien.value = 0; clearTimeout(henBay);
  buoc.value = 'choi';
  chat.datLai();
  theoDoiTim = new TheoDoiTimThe();
  chat.noi({ tinh: 'chao' });
  luotMoi(v);
  emit('bat-dau', { ...c });
}

function cham(i: number): void {
  meoTim.daCham();
  const v = van.value;
  if (!v || buoc.value !== 'choi' || nhip.value !== 'hoi' || chonCuaToi.value !== null) return;
  // `tNhip` chỉ cộng theo KHUNG HÌNH — chạm ngay khung đầu của nhịp hỏi thì nó còn 0. Cộng thêm phần đã trôi
  // từ khung trước tới lúc chạm (không quá một khung, như `dt` trong vòng lặp) để ra đúng thời gian thật.
  const them = Math.min(100, Math.max(0, performance.now() - truoc));
  if (!v.chon(TOI, i, Math.min(tNhip + them, v.chonMs))) return;
  chonCuaToi.value = i;
  sfx.timChon();
  rung.tach();
  rev.value++;
}

const daNghe = new Set<string>();
function chot(v: VanTimThe): void {
  const tatCa = v.chot().ketQua;
  const kq = tatCa.find((k) => k.id === TOI) ?? null;
  // Chốt điểm của máy sau tiếng của mình một nhịp
  const may = tatCa.find((k) => k.id !== TOI);
  if (may) setTimeout(() => { if (may.ketCuc === 'dung') sfx.timChotDung(1); else sfx.timChotSai(); }, 420);
  // Máy đúng mà nhanh hơn (hoặc mình không đúng) → khoe (3 câu liền thì khoe to); máy chọn sai → tự trách; cả hai sai;
  // mình nhanh hơn máy; mình sai — engine `TheoDoiTimThe.chot`
  chat.noiLo(theoDoiTim.chot(tatCa, TOI));
  ketToi.value = kq;
  if (kq?.ketCuc === 'dung' && kq.viTri != null) void bayDiem(kq.viTri, kq.diem, kq.ms ?? 0);
  vaoNhip('dap-an');
  if (kq?.ketCuc === 'dung') { sfx.match(kq.chuoi); rung.ghep(kq.chuoi); } else if (kq?.ketCuc === 'sai') { sfx.miss(); rung.sai(); }
  // Hết giờ chưa chọn: vòng sáng quay về đáp án rồi mới lật — tiếng trung tính lúc lật (`latBan`)
}
function latBan(): void { if (ketToi.value && ketToi.value.ketCuc !== 'dung' && ketToi.value.ketCuc !== 'sai') { sfx.timHet(); rung.sai(); } }

function ketThuc(v: VanTimThe): void {
  const c = chon.value;
  const p = v.nguoi.find((x) => x.id === TOI)!;
  const may = v.nguoi.find((x) => x.id === MAY);
  const ketQua = !may ? 'xong' : p.diem > may.diem ? 'thang' : p.diem < may.diem ? 'thua' : 'hoa';
  if (may && ketQua !== 'xong') chat.noiLo(theoDoiTim.ketVan(ketQua, may.id));
  const kyLucMoi = !may && p.diem > 0 && ghiKyLuc(c.soThe, c.doKho, p.diem);
  if (kyLucMoi) kyLuc.value = p.diem;
  const kq: TimTheKetVan = {
    ...c, diem: p.diem, dung: p.dung, soLuot: v.cfg.soLuot, chuoiDai: p.chuoiDai, ketQua, kyLucMoi, giay: Math.round(tVan / 1000),
    nhanhNhatMs: p.nhanhNhatMs ?? null
  };
  if (props.man) {
    const sao = saoTim(p.dung), qua = quaManTim(props.man, p.dung, ketQua);
    if (qua) store.ghiTimCD(props.man.id, sao, p.diem);
    kq.man = { id: props.man.id, sao: qua ? sao : 0, qua };
  }
  ketVan.value = kq;
  buoc.value = 'cuoi';
  rev.value++;
  if (ketQua === 'thua') sfx.defeat(); else sfx.win();   // tiếng kỷ lục do KetCucFx phát
  // Một mình: không có thắng thua — vẫn là ván XONG, ăn mừng như thắng (phá kỷ lục thì cảnh kỷ lục)
  const loai: LoaiKetCuc = ketQua === 'xong' ? 'thang' : ketQua;
  fx.value = { loai, kyLuc: kyLucMoi, seed: Math.floor(Math.random() * 0xffffffff) };
  hienKq.value = false; clearTimeout(henKq);
  henKq = setTimeout(() => { hienKq.value = true; }, HIEN_BANG_MS[chonCanh(loai, { kyLuc: kyLucMoi })]);
  emit('ket-thuc', kq);
}

/** Kết quả ván cho ResultDialog: mình mang tên + mặt hồ sơ, máy mang tên + mặt của máy. */
const tomTat = computed(() => {
  void rev.value;
  const v = van.value, k = ketVan.value;
  if (!v || !k) return null;
  const s = tomTatTim(v, k);
  return k.man ? { ...s, stars: k.man.sao as 0 | 1 | 2 | 3, status: k.man.qua ? 'won' as const : 'lost' as const } : s;
});
/** Dòng dưới hàng sao (Chiến dịch): thiếu mấy lượt đúng cho sao kế, hay vì sao chưa qua. */
const ghiChuSao = computed((): string | undefined => {
  const k = ketVan.value, m = props.man;
  if (!k?.man || !m) return undefined;
  if (!k.man.qua) return saoTim(k.dung) === 0 ? t('ctd.canIt', { n: MOC_SAO_TIM[0] }) : t('ctd.phaiThang', { may: tenBot(m.may!) });
  const ke = thieuSaoKe(k.dung);
  return ke ? t('ctd.conThieu', { n: ke.thieu, sao: '★'.repeat(ke.sao) }) : undefined;
});
function tomTatTim(v: VanTimThe, k: TimTheKetVan) {
  return tomTatTimThe(v.nguoi.map((p) => ({
    id: p.id, ten: p.id === TOI ? (tenToi.value || t('tt.ban')) : p.ten, mat: p.may ? BOT_SPECS[p.may].avatar : hoSo.value.mat,
    diem: p.diem, dung: p.dung, chuoiDai: p.chuoiDai
  })), TOI, k.soLuot, k.giay);
}
const mauCuaTim = (id: string): string | undefined => (id === TOI ? hoSo.value.mau : mauKhac(0));

function tamDung(): void { if (buoc.value === 'choi') buoc.value = 'dung'; }
function anTrang(): void { if (document.hidden) tamDung(); }

/* XEM VÁN NGƯỜI KHÁC (lib/xem-van.ts, gói `k: 'tim'`): đúng những gì BanVongTim của mình đang vẽ — chỉ hình đang lộ */
function goiTim(): GoiTim | null {
  const v = van.value;
  if (!v) return null;
  const n = nhip.value as GoiTim['nhip'];
  return {
    k: 'tim', soThe: v.cfg.soThe, hinh: [...dsThe.value],
    hinhDich: n !== 'cho' && n !== 'xem' && n !== 'up' ? v.hinhDich : null, dich: n === 'dap-an' ? v.dich : null,
    nhip: n, chon: chonCuaToi.value, luot: v.luot, soLuot: v.cfg.soLuot,
    nguoi: v.nguoi.map((p) => ({ ten: p.may ? tenBot(p.may) : p.ten, diem: p.diem, ...(p.may ? { may: p.may } : {}) }))
  };
}
/* Kết quả cho người xem (03.12.2026, lib/xem-van.ts `ketQuaPhat`) — đúng các prop bảng kết quả bên dưới đang dùng */
watchEffect(() => {
  const s = tomTat.value, k = ketVan.value;
  if (buoc.value !== 'cuoi' || !k || !s || !fx.value) { datKetQuaPhat(null); return; }
  datKetQuaPhat({
    lk: fx.value.loai, sd: fx.value.seed, ...(hienKq.value ? { mo: true } : {}),   // hai nhịp: xong ván → bảng mở
    s, rec: k.kyLucMoi, sao: !!props.man, mp: nhieu.value, dh: [], tt: k.soLuot,
    ...(nhieu.value && fx.value?.loai ? { kc: fx.value.loai } : {}),
    ...(ghiChuSao.value ? { gcs: ghiChuSao.value } : {}),
    ...(nhieu.value ? { mc: Object.fromEntries(s.ranking.flatMap((p) => { const m = mauCuaTim(p.id); return m ? [[p.id, m]] : []; })), nc: s.ranking.map((p) => ({ id: p.id, name: p.name, avatar: p.avatar })) } : {}),
    ...(props.man ? { lv: props.man.id } : {})
  });
});
onMounted(() => {
  phatVan(goiTim);
  document.addEventListener('visibilitychange', anTrang);
  raf = requestAnimationFrame((ms) => { truoc = ms; raf = requestAnimationFrame(khung); });
  if (!props.man) batDau();   // Chiến dịch: chờ bấm "Bắt đầu" ở tờ Trước khi chơi
});
onUnmounted(() => {
  phatVan(null);   // kết quả để `tatPhat` dọn: bỏ ngay ở đây thì người xem thấy nhầm "vào ván mới!"
  clearTimeout(henKq);
  clearTimeout(henBay);
  cancelAnimationFrame(raf);
  hen.forEach(clearTimeout);
  document.removeEventListener('visibilitychange', anTrang);
});

/** Back của máy / nút thoát: đang chơi thì dừng trước, đứng ở lớp phủ thì ra hẳn. */
defineExpose({
  veLai: () => { if (buoc.value === 'choi') tamDung(); else emit('thoat'); },
  /** Ván đang dở (đang chơi hoặc tạm dừng) — bấm logo / đóng tab phải HỎI trước. */
  dangDo: (): boolean => buoc.value === 'choi' || buoc.value === 'dung',
  tamDung,
  /** Số liệu ván đang dở, cho GA `van_bo_do`; không dở thì `null`. */
  boDo: (): TimTheBoDo | null => {
    const v = van.value;
    if (!v || (buoc.value !== 'choi' && buoc.value !== 'dung')) return null;
    return { ...chon.value, luot: v.luot, soLuot: v.cfg.soLuot, giay: Math.round(tVan / 1000) };
  }
});
</script>

<template>
  <section class="tim-the">
    <div class="tt-hud">
      <div :key="nay" class="vien diem" :class="{ nay: nay > 0 }" :title="t('mt.diem')"><DongXu :size="22" /><b>{{ num(diemHien) }}</b></div>
      <div v-if="heSo > 1 && buoc === 'choi'" :key="heSo" class="vien combo" :title="t('tt.heSo')">×{{ heSo.toLocaleString(bcp()) }}</div>
      <span class="gian" />
      <!-- Có người đang xem ván (lib/xem-van.ts) -->
      <NguoiXemVan />
      <div class="vien luot">{{ t('tt.luot', { n: Math.min((van?.luot ?? 0) + 1, van?.cfg.soLuot ?? TIM_THE_SO_LUOT), tong: van?.cfg.soLuot ?? TIM_THE_SO_LUOT }) }}</div>
      <button class="tron thach nut-dung" type="button" :aria-label="t('hud.tamDung')" :disabled="buoc !== 'choi'" @click="tamDung"><Pause :size="18" /></button>
    </div>

    <div v-if="nhieu" class="tt-nguoi">
      <div v-for="p in nguoiHien" :key="p.id" class="khay-nho ng" :class="{ toi: p.id === TOI }" :data-chip-for="p.id">
        <span class="av" :style="{ background: p.mau }">
          <MatBot :mat="p.mat" />
          <span v-if="p.tt" :key="p.tt" class="huy" :class="p.tt" :aria-label="p.tt === 'da' ? t('tt.daChon') : undefined"><component :is="ICON_TT[p.tt]" :size="11" :stroke-width="3.2" aria-hidden="true" /></span>
        </span>
        <span class="ten">{{ p.ten }}</span>
        <b class="d">{{ num(p.diem) }}</b>
        <span v-if="p.cong" :key="`c${van?.luot}`" class="cong">+{{ num(p.cong) }}</span>
        <span v-if="p.giay" :key="`g${van?.luot}`" class="giay-chip" :class="{ sai: p.tt === 'sai' }">{{ p.giay }}s</span>
      </div>
    </div>

    <!-- KHÔNG có bảng thông báo, KHÔNG thanh giờ (27.11.2026, chủ dự án: "Cứ nháy nháy mất tập trung lắm", "Ng chơi
         hiểu mà", "thanh ghi nhớ thời gian cũng bỏ đi"). Màn chơi CHỈ có bàn thẻ; giờ báo bằng tiếng tích 3 giây cuối.
         Dòng dưới chỉ cho trình đọc màn hình. -->
    <p class="an-di" aria-live="polite">{{ nhip === 'hoi' && van ? `${t('tt.hoi')} ${van.hinhDich}` : bangKq?.chu ?? '' }}</p>
    <div class="tt-ban">
      <BanVongTim
        ref="banVong" :so-the="van?.cfg.soThe ?? chon.soThe" :hinh="dsThe" :hinh-dich="van && nhip !== 'cho' && nhip !== 'xem' && nhip !== 'up' ? van.hinhDich : null"
        :dich="nhip === 'dap-an' ? (van?.dich ?? null) : null" :nhip="nhip" :chon="chonCuaToi" :cho-cham="buoc === 'choi'" :dung="buoc !== 'choi'"
        :meo="buoc === 'dau' ? null : meoTim.meo.value" @cham="cham" @lat="latBan"
      >
        <template #the="{ i, lat }">
          <template v-if="gain && gain.i === i && nhip === 'dap-an' && lat">
            <span :key="`s${gain.key}`" class="tt-giay" aria-hidden="true">{{ gain.s }}s</span>
            <span :key="`g${gain.key}`" :ref="datGain" class="tt-gain" aria-hidden="true">+{{ num(gain.diem) }}</span>
          </template>
        </template>
      </BanVongTim>

      <!-- KẾT QUẢ = ĐÚNG bảng kết quả của ván ghép cặp (ResultDialog, chế độ `tim-the`; chủ dự án 27.11.2026) -->
      <ResultDialog
        v-if="buoc === 'cuoi' && ketVan && hienKq && tomTat"
        :summary="tomTat" :is-record="ketVan.kyLucMoi" :show-stars="!!man" :multiplayer="nhieu"
        :minh-ket-cuc="nhieu ? fx?.loai : undefined" :fresh-achievements="[]" :tim-the="ketVan.soLuot"
        :has-next="!!man && !!ketVan.man?.qua && man.id < SO_MAN_TIM" :level-id="man?.id" :ghi-chu-sao="ghiChuSao"
        :nguoi-choi="tomTat.ranking.map((p) => ({ id: p.id, name: p.name, avatar: p.avatar }))" :mau-cua="mauCuaTim"
        @replay="moChucNang('tim_the_choi_lai'); batDau()" @next="man ? emit('man-tiep', man.id + 1) : batDau()"
        @menu="emit('thoat')" @doi-ban="moChucNang('tim_the_doi_cau_hinh'); emit('thoat')"
      />
    </div>

    <!-- TRƯỚC KHI CHƠI (Chiến dịch, mockup duyệt https://claude.ai/artifact/BZWf4m2Ma6Tp6rGvnBWJrV): số thẻ, tốc độ, máy, mốc sao -->
    <div v-if="man && buoc === 'dau'" class="truoc-nen">
      <div class="truoc" role="dialog" :aria-label="t('ctd.man', { n: man.id })">
        <h2>{{ t('ctd.man', { n: man.id }) }}<span v-if="man.trum" aria-hidden="true"> 👑</span></h2>
        <p class="tr-chip">
          <span>{{ t('cd.theN', { n: man.soThe }) }}</span>
          <span>{{ t(man.doKho === 'de' ? 'tt.de' : man.doKho === 'vua' ? 'tt.vua' : 'tt.kho') }}</span>
          <span>{{ t('ctd.luot', { n: TIM_THE_SO_LUOT }) }}</span>
        </p>
        <p v-if="man.may" class="tr-luat">
          <span class="tr-mat" aria-hidden="true"><MatBot :mat="BOT_SPECS[man.may].avatar" /></span>
          <span><b>{{ t('ctd.dauVoi', { may: tenBot(man.may) }) }}</b> {{ t('ctd.luatMay') }}</span>
        </p>
        <p class="tr-moc">
          <span v-for="(m, i) in MOC_SAO_TIM" :key="m"><Sao3D v-for="k in i + 1" :key="k" /> {{ m === TIM_THE_SO_LUOT ? `${m}/${m}` : t('ctd.dungN', { n: m }) }}</span>
        </p>
        <button class="btn btn-primary" type="button" @click="moChucNang('tim_the_chien_dich', { man: man.id }); batDau()">{{ t('ctd.batDau', { n: man.id }) }}</button>
        <button class="btn link" type="button" @click="emit('thoat')">{{ t('ctd.veBanDo') }}</button>
      </div>
    </div>

    <DemNguocPhu v-if="buoc === 'choi' && nhip === 'cho' && demSo > 0" :n="demSo" :tam="tamDem" />
    <EmojiBlast v-if="nhieu && botChatBat" :o="chat" />
    <Teleport to="#app" :disabled="!coApp">
      <KetCucFx v-if="buoc === 'cuoi' && fx" :loai="fx.loai" :ky-luc="fx.kyLuc" :seed="fx.seed" />
    </Teleport>

    <!-- TẠM DỪNG: CÙNG màn với ván thường (TamDung.vue) -->
    <TamDung
      v-if="buoc === 'dung'"
      :so-lieu="[
        { nhan: t('mt.diem'), gt: num(toi?.diem ?? 0) },
        { nhan: t('tt.luotNhan'), gt: `${(van?.luot ?? 0) + 1}/${van?.cfg.soLuot ?? TIM_THE_SO_LUOT}` },
        { nhan: t('tt.dungNhan'), gt: String(toi?.dung ?? 0) }
      ]"
      :tien-do="(van?.luot ?? 0) / (van?.cfg.soLuot ?? TIM_THE_SO_LUOT)"
      @tiep="buoc = 'choi'" @thoat="emit('thoat')"
    />
  </section>
</template>

<style scoped>
.truoc-nen { position: absolute; inset: 0; z-index: 20; display: flex; align-items: flex-end; justify-content: center; padding: 12px; background: rgba(10, 15, 42, .45); }
.truoc {
  width: min(100%, 460px); box-sizing: border-box; padding: 20px 18px 12px; border-radius: var(--r-lg, 24px);
  background: var(--panel-solid); color: var(--fg); box-shadow: var(--elev-2, 0 -6px 30px rgba(0, 0, 0, .3));
  display: flex; flex-direction: column; gap: 10px; text-align: center;
}
.truoc h2 { margin: 0; font-family: var(--font-display); font-size: 28px; }
.tr-chip { margin: 0; display: flex; justify-content: center; flex-wrap: wrap; gap: 6px; }
.tr-chip span { padding: 4px 12px; border-radius: 999px; background: var(--panel-soft); font-weight: 800; font-size: 14px; }
.tr-luat {
  margin: 0; display: flex; align-items: center; gap: 10px; text-align: start; padding: 10px 12px; font-size: 14px;
  border-radius: var(--r-md, 16px); border: 2px solid color-mix(in srgb, var(--accent) 40%, var(--line)); background: var(--panel-soft);
}
.tr-mat { width: 44px; height: 44px; flex: none; font-size: 32px; display: grid; place-items: center; }
.tr-moc { margin: 0; display: flex; justify-content: center; flex-wrap: wrap; gap: 4px 14px; font-size: 13px; font-weight: 800; color: var(--muted); }
.tr-moc span { white-space: nowrap; }
.tim-the {
  /* KHÔNG `height: 100%`: <main> không có chiều cao xác định nên % rơi về chiều cao nội dung — màn cấu hình (bàn còn
     trống) co về 0 và mất hẳn (bắt được ở ảnh chụp 26.11.2026). Kéo giãn theo trục chéo của <main> thì luôn đủ cao. */
  position: relative; display: flex; flex-direction: column; gap: 10px; min-height: 0; align-self: stretch; box-sizing: border-box;
}
.tt-hud { display: flex; align-items: center; gap: 6px; flex: none; }
/* Viên số: cùng chất với Mưa Thẻ — thạch trắng (điểm, lượt), thạch hồng (hệ số chuỗi) */
.vien {
  display: flex; align-items: center; gap: 6px; height: 38px; padding: 0 14px; border-radius: 999px;
  font-family: var(--font-display); font-size: 18px; font-weight: 900; font-variant-numeric: tabular-nums;
  background: linear-gradient(#fff 20%, #e9effc); color: #1d2a5a;
  box-shadow: inset 0 2px 0 rgba(255, 255, 255, .8), 0 3px 0 #b9c6e6, 0 6px 10px rgba(20, 30, 70, .15);
}
.vien.luot { font-size: 15px; padding: 0 12px; }
.vien.combo { background: linear-gradient(#ff9cb2, #ee3a5e); color: #fff; box-shadow: 0 3px 0 #c21f42, 0 6px 10px rgba(20, 30, 70, .15); animation: nay .3s; }
@keyframes nay { 40% { transform: scale(1.25); } }
.vien.diem.nay { animation: nay .3s; }
/* Điểm bay: cùng đường cong `gain-suck` của GameScreen (bàn chính) */
.o.co-gain { z-index: 8; }
.tt-gain {
  --to-x: 0px; --to-y: -120px;
  position: absolute; left: 50%; top: 50%; z-index: 9; transform: translate(-50%, -50%); pointer-events: none; white-space: nowrap;
  font-family: var(--font-display); font-weight: 800; font-size: clamp(22px, 6vw, 30px); color: #ffd23a;
  -webkit-text-stroke: 4px #8a5a00; paint-order: stroke; text-shadow: 0 3px 10px rgba(217, 158, 0, .5);
  animation: gain-suck 1.05s cubic-bezier(.35, .05, .3, 1) forwards;
}
@keyframes gain-suck {
  0% { opacity: 0; transform: translate(-50%, -50%) scale(.5); }
  18% { opacity: 1; transform: translate(-50%, -50%) scale(1.35); }
  45% { opacity: 1; transform: translate(calc(-50% + var(--to-x) * .18), calc(-50% + var(--to-y) * .18)) scale(1.2); }
  100% { opacity: 0; transform: translate(calc(-50% + var(--to-x)), calc(-50% + var(--to-y))) scale(.45); }
}
/* Số giây chọn: viên nhỏ dính đáy lá vừa chọn, ở lại tới bàn sau */
.tt-giay {
  position: absolute; left: 0; right: 0; bottom: -10px; z-index: 9; width: fit-content; margin: 0 auto; pointer-events: none; white-space: nowrap;
  padding: 2px 10px; border-radius: 999px; background: #2f9e57; color: #fff; font-family: var(--font-display); font-weight: 800;
  font-size: 15px; font-variant-numeric: tabular-nums; box-shadow: 0 2px 0 #1f7a3e; animation: no .25s both;
}
.gian { flex: 1; }
.nut-dung { flex: none; width: 44px; height: 44px; min-width: 0; min-height: 0; padding: 0; display: grid; place-items: center; border-radius: 50%; }

/* hai người (bạn + máy): ô nhỏ, mặt trong ô vuông tô đặc màu hồ sơ (phẳng, như bảng xếp hạng) */
.tt-nguoi { flex: none; display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.ng { position: relative; display: flex; align-items: center; gap: 8px; padding: 6px 10px; min-width: 0; }
.ng.toi { border-color: #ffc21a; }
.av { position: relative; flex: none; width: 32px; height: 32px; border-radius: 9px; display: grid; place-items: center; font-size: 19px; }
.ten { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 700; font-size: 14px; }
.d { font-family: var(--font-display); font-weight: 800; font-size: 17px; font-variant-numeric: tabular-nums; }
.huy {
  position: absolute; right: -6px; bottom: -5px; width: 18px; height: 18px; border-radius: 50%; display: grid; place-items: center;
  color: #fff; border: 2px solid var(--k-nen, #fff); box-sizing: border-box; animation: no .25s both;
}
.huy.da { background: #7d88a8; } .huy.dung { background: #2f9e57; } .huy.nhanh { background: #f0a816; color: #5a3d00; }
.huy.sai, .huy.het { background: #e0533a; }
/* GIÂY CHỌN trên khung điểm (27.11.2026, chủ dự án: "hiện cả thời gian chọn… cho người xem cũng thấy"): mỗi người đã chọn
   có viên số giây ở góc dưới khung tới hết đáp án — xanh nếu đúng, xám nếu sai */
.giay-chip {
  position: absolute; right: 6px; bottom: -9px; z-index: 2; pointer-events: none; white-space: nowrap;
  padding: 1px 7px; border-radius: 999px; background: #2f9e57; color: #fff; font-family: var(--font-display); font-weight: 800;
  font-size: 11.5px; font-variant-numeric: tabular-nums; box-shadow: 0 2px 0 #1f7a3e; animation: no .25s both;
}
.giay-chip.sai { background: #7d88a8; box-shadow: 0 2px 0 #5b6688; }
.cong {
  position: absolute; right: 8px; top: -8px; font-family: var(--font-display); font-weight: 800; font-size: 14px; color: #fff;
  -webkit-text-stroke: 3px #2f9e57; paint-order: stroke; pointer-events: none; animation: bay 1s both;
}
@keyframes bay { from { transform: translateY(8px); opacity: 0; } 25% { opacity: 1; } to { transform: translateY(-6px); opacity: 1; } }
@keyframes no { from { transform: scale(.5); opacity: 0; } 60% { transform: scale(1.12); } to { transform: none; opacity: 1; } }





.an-di { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); margin: 0; }
.tt-ban { position: relative; flex: 1; min-height: 0; display: grid; place-items: center; }


/* màn mở đầu: HUD + bàn vẫn dựng (để đo) nhưng ẩn */
/* FONT: nút HÀNH ĐỘNG dùng `btn`/`btn-primary` (Kẹo cho font tiêu đề) — `thach` trần KHÔNG đặt font. Số và nhãn
   to đặt `--font-display`. test/tim-the-font.test.ts canh (cùng luật với Mưa Thẻ). */

.ic-n { vertical-align: -2px; }
@media (prefers-reduced-motion: reduce) {
  .huy, .cong, .vien.combo, .tt-giay, .vien.diem.nay { animation: none; }
}
</style>
