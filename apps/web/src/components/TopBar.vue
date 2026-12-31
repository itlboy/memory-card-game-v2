<script setup lang="ts">
import { laCong } from '@/lib/nen-fb';
import { vChamNgoai } from '@/lib/cham-ngoai';
import { hoSo, tenToi } from '@/lib/ho-so';
import { daMuaPremium, hienPremium, huyHieu, huyHieuDangDeo, moiNangCap } from '@/lib/premium';
import { canh, canhNgauNhien } from '@/lib/canh';
import { tenBaiNhac } from '@/lib/ten-bai-nhac';
import DauPremium from './DauPremium.vue';
import DauDebug from './DauDebug.vue';
import { DAU_THACH, thachMo } from '@/lib/thach-dau';
import { Award, Bell, Bot, Bug, ChevronLeft, ChevronRight, CircleCheck, Clock, Crown, Flame, HelpCircle, Image, Info, Languages, MailPlus, Menu, MessageSquareWarning, Music, Star, Palette, Pencil, RefreshCw, Settings2, Shuffle, Smartphone, SmartphoneNfc, Swords, Trophy, UserRound, Volume1, Volume2, VolumeX, X } from 'lucide-vue-next';
import { SITE_URL, laApp, nenApp } from '@/lib/native';
import { LINK_PLAY_APP, STORE_APP } from '@/lib/goi-y-app';
import { doSauKhiBamDanhGia, moDanhGiaAndroid } from '@/lib/xin-danh-gia';
import { trangThaiOta } from '@/lib/ota';
import { datNhanLoiMoi, nhanLoiMoi } from '@/lib/sanh';
import { anKhach, conTheMay, khachDangAn } from '@/lib/taikhoan';
import { store } from '@/lib/storage';
import { moChucNang, suKien } from '@/lib/phan-tich';
import { coThiDau, datGoiYThiDau, goiYThiDau } from '@/lib/thidau';
import { botChatBat, datBotChat } from '@/lib/bot-chat';
import { batChuong, batGioVang, batThach, coChuong, dangBat, gioVangBat, tatChuong, tatGioVang, tatThach, thachBat, tuBatThach } from '@/lib/thong-bao';
import { moCai, nenMoiCai } from '@/lib/cai-app';
import { coNenToi, skin } from '@/lib/skin';
import { ICON_BAI, baiChoiDuoc, baiHien, type BaiNhac } from '@/lib/nhac';
import { NGON_NGU, ngonNgu, t, td } from '@/lib/i18n';
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue';
import { loaiTrang, menuKhoiPhuc, nhoMenu, nhoTrang } from '@/lib/appUrl';
import { useBackCloser } from '@/composables/useBackGuard';
import { num, numShort } from '@/lib/format';
import DongXu from './DongXu.vue';
import { sfx } from '@/lib/audio';
import { daXemMeoXu, doiHangCho, hangXu, hoiLanDau, hoiSauDiem, tatMeoXu, type KieuDoiHang } from '@/lib/hang-xu';
import type { SoundLevel } from '@/lib/storage';
import { dinhDangCon, gioVang } from '@/lib/gio-vang';

/** `account`: server có tài khoản không — không có (bản Cloudflare) thì giấu nút.
 *  `avatar`: ảnh Google của người đang đăng nhập, null là chưa đăng nhập. */
const props = defineProps<{
  nen: 'tu' | 'sang' | 'toi'; soundLevel: SoundLevel; totalScore: number;
  account?: boolean; avatar?: string | null; signedIn?: boolean;
  /** Nhạc nền đang bật. */
  nhac?: boolean;
  /** Rung đang bật; `coRung`: máy có đường rung không (web trên iPhone thì không). */
  rung?: boolean; coRung?: boolean;
  /** Bài nhạc nền đang chọn (lib/nhac.ts). */
  baiNhac?: BaiNhac;
  /** Nhạc đang ở chế độ ngẫu nhiên — dòng "Nhạc nền" hiện biểu tượng xáo thay cho bài. */
  nhacNgauNhien?: boolean;
  /** Tên tài khoản Google đang đăng nhập — hiện ở khối tài khoản của menu. */
  tenTk?: string | null;
  /** Danh hiệu: đã có / tổng — viên 🏅 cạnh điểm, bấm mở màn Danh hiệu. */
  danhHieu?: { co: number; tong: number };
  /** Đang trong ván (offline hay online): lá bài trên viên danh hiệu đứng yên. */
  dungYen?: boolean;
  /** Ván đang chạy, chưa có kết quả — hoãn hỏi và diễn thứ hạng. Hết ván (bảng kết quả) là làm ngay. Thiếu = như `dungYen`. */
  trongVan?: boolean;
  /** Chế độ debug đang bật — đèn nháy vàng/đỏ ở góc logo để không quên tắt. */
  debug?: boolean;
  /** Bảng xếp hạng đang mở — hiệu ứng lên hạng chờ bảng đóng mới diễn. */
  bxhMo?: boolean;
}>();
/** Khách đã có mã (đã từng gửi điểm) — đọc lại mỗi lần mở trang Cài đặt. */
const coKhach = ref(!!store.khach(false));
const dangDoiAn = ref(false);
async function doiAnBxh(): Promise<void> {
  const an = !khachDangAn.value;
  dangDoiAn.value = true;
  moChucNang('bxh_an', { an: an ? 1 : 0 });
  try { await anKhach(an); } catch { /* mất mạng: cờ đã lưu ở máy, lần gửi điểm sau mang theo */ } finally { dangDoiAn.value = false; }
}
const emit = defineEmits<{
  'bao-loi': []; 'ho-so': []; 'set-nen': ['tu' | 'sang' | 'toi']; 'cycle-sound': []; 'set-sound': [SoundLevel]; 'set-nhac': ['off' | 'nn' | BaiNhac]; 'toggle-rung': []; home: []; rules: []; account: []; 'danh-hieu': []; 'xep-hang': [];
  'update:debug': [boolean]; 'mo-debug': []; premium: []; 'hinh-nen': []; 'nhac-nen': []; 'mo-pm': ['nen' | 'nhac' | 'hh'] }>();

/*
 * CỬA VÀO CHẾ ĐỘ DEBUG: chạm 7 LẦN LIÊN TIẾP vào chữ "Cài đặt" HOẶC dòng "Giao diện" trong
 * menu (chủ dự án 16.10.2026 — chữ "Cài đặt" nhỏ, hay chạm trượt; đường cũ qua Luật chơi
 * vẫn giữ). Ngắt quá 1,5 giây là đếm lại; chạm lẫn hai chỗ vẫn cộng chung.
 * `pointerup` chứ không `click`: Safari iOS không phát click trên <p> không bấm được.
 */
const SO_CHAM_DEBUG = 7;
let soChamDebug = 0;
let hetChamDebug: ReturnType<typeof setTimeout> | undefined;
function chamCaiDat(): void {
  clearTimeout(hetChamDebug);
  soChamDebug += 1;
  if (soChamDebug >= SO_CHAM_DEBUG) { soChamDebug = 0; if (!props.debug) emit('update:debug', true); return; }
  hetChamDebug = setTimeout(() => { soChamDebug = 0; }, 1500);
}

/*
 * MỘT NÚT MENU thay cho bốn nút rời. Bốn nút × 44px + khoảng cách là 208px —
 * trên iPhone 15 Pro Max (430px) viên điểm đã chờm lên chữ "Lật Thẻ" (ảnh người
 * chơi gửi 08.10.2026). Hàng trên giờ chỉ còn logo · điểm · menu; thứ hiếm bấm
 * (luật, nền, âm thanh, tài khoản) nằm trong menu thả xuống. Nút menu mang
 * AVATAR khi đã đăng nhập để nhìn là biết mình đang là ai.
 */
/*
 * TÊN APP KHÔNG VỪA THÌ CHỈ GIỮ BIỂU TƯỢNG. Viên điểm rộng ra sau mỗi ván và tên
 * mỗi ngôn ngữ dài khác nhau ("Lật Thẻ" vừa, "Flip Match" thì không) — trên iPhone
 * SE chữ logo từng lòi đè lên viên điểm (tools/do-ngon-ngu.mjs bắt được, 11 ngôn
 * ngữ). Ngưỡng phụ thuộc độ dài tên nên ĐO THẬT chứ không đặt cứng một con số.
 */
const h1El = ref<HTMLElement | null>(null);
const tenEl = ref<HTMLElement | null>(null);
const anTen = ref(false);
/** Hệ số cỡ chữ của tên (1 = cỡ gốc). Thiếu chỗ thì THU NHỎ trước, chỉ ẩn khi nhỏ
 *  tới TEN_NHO_NHAT vẫn không vừa — máy Android 360px với điểm "15k" từng mất hẳn
 *  tên trong khi chỉ thiếu vài px (chủ dự án báo 14.10.2026). */
const tenCo = ref(1);
const TEN_NHO_NHAT = 0.72;
/*
 * HAI DÒNG trước khi ẩn (29.11.2026, chủ dự án: "Tên cũng ko có" — đã đăng nhập thì viên xu có thêm cúp hạng tuần, máy
 * 430px chỉ còn ~67px cho tên, "Flip Match" một dòng cần ~0,5 cỡ gốc → bị ẩn ở 14/15 ngôn ngữ). Xếp mỗi từ một dòng
 * ("Flip / Match") thì chỉ cần chỗ cho TỪ DÀI NHẤT. Cỡ trần 0,62: hai dòng cao vừa khung logo 30px, header không cao lên.
 * Từ dài nhất vẫn không vừa ở 0,5 thì mới ẩn.
 */
const haiDong = ref(false);
const HAI_DONG_TRAN = 0.62;
const HAI_DONG_DAY = 0.5;
/*
 * Hai dòng vẫn không vừa (máy ≤375px đã đăng nhập: viên xu + cúp hạng + viên danh hiệu ăn hết chỗ) → viên danh hiệu
 * bỏ "/213", chỉ còn số đã có (29.11.2026, chủ dự án đồng ý). aria-label vẫn đọc đủ. dhDay = bề rộng viên lúc đầy đủ,
 * để biết khi nào máy đủ rộng mà trả lại "/213" (không thì bật/tắt qua lại).
 */
const dhEl = ref<HTMLElement | null>(null);
const gonDh = ref(false);
let dhDay = 0;
let doChu: CanvasRenderingContext2D | null | undefined;
/** Đo tên ở CỠ GỐC bằng canvas theo đúng font đang vẽ: bề rộng cả tên một dòng + bề rộng từ dài nhất. */
function doBangCanvas(ten: HTMLElement): { motDong: number; tuDai: number } | null {
  doChu ??= typeof document !== 'undefined' ? document.createElement('canvas').getContext?.('2d') ?? null : null;
  if (!doChu) return null;
  const chu = (ten.textContent ?? '').trim();
  const cs = getComputedStyle(ten);
  const coNay = parseFloat(cs.fontSize) || 16;
  const coGoc = parseFloat(getComputedStyle(ten.parentElement ?? ten).fontSize) || coNay;
  doChu.font = `${cs.fontWeight} ${coNay}px ${cs.fontFamily}`;
  const k = coGoc / coNay;
  const tu = chu.split(/\s+/);
  return { motDong: doChu.measureText(chu).width * k, tuDai: tu.length < 2 ? Infinity : Math.max(...tu.map((w) => doChu!.measureText(w).width)) * k };
}
/** Chỗ cho đèn debug sau tên: gap 8px của .brand − 3px lề âm + chấm 10px (khớp `.den-debug`). */
const DEN_RONG = 15;
function doTen(): void {
  const h = h1El.value, ten = tenEl.value;
  if (!h || !ten) return;
  // Bề rộng CẦN = logo + khoảng cách + chữ (đo cả khi đang ẩn: scrollWidth của span vẫn đúng)
  const logo = h.querySelector('.logo')?.getBoundingClientRect().width ?? 30;
  // Bề rộng ở cỡ gốc. Đang HAI DÒNG thì scrollWidth chỉ là từ dài nhất → đo cả tên bằng canvas (không thì nhảy qua lại).
  const canvas = haiDong.value ? doBangCanvas(ten) : null;
  const goc = canvas ? canvas.motDong : ten.scrollWidth / tenCo.value;
  const den = props.debug ? DEN_RONG : 0;               // chấm debug đứng sau tên
  const cho = h.clientWidth - logo - 8 - den;
  // Đang rút gọn viên danh hiệu: chỗ cho tên NẾU viên đầy đủ = chỗ hiện tại − phần "/213" đã cắt
  const dh = dhEl.value;
  const du = gonDh.value && dh ? Math.max(0, dhDay - dh.offsetWidth) : 0;
  const day = xepTen(cho - du, goc, ten);
  if (!day.an || !props.danhHieu || !dh) { gonDh.value = false; datTen(day); return; }
  // Viên đầy đủ thì mất tên: rút còn "75" — h1 rộng ra, ResizeObserver gọi lại doTen và đo với chỗ mới
  if (!gonDh.value) { dhDay = dh.offsetWidth; gonDh.value = true; datTen(day); return; }
  datTen(xepTen(cho, goc, ten));
}
type XepTen = { an: boolean; hai: boolean; co: number };
function xepTen(cho: number, goc: number, ten: HTMLElement): XepTen {
  const co = cho / goc;
  if (co >= TEN_NHO_NHAT) return { an: false, hai: false, co: Math.min(1, Math.floor(co * 100) / 100) };
  // Một dòng không vừa: thử mỗi từ một dòng (scrollWidth lúc hai dòng là từ dài nhất — nên đo bằng canvas, không phụ thuộc trạng thái đang vẽ)
  const co2 = cho / (doBangCanvas(ten)?.tuDai ?? Infinity);
  const hai = co2 >= HAI_DONG_DAY;
  return { an: !hai, hai, co: hai ? Math.min(HAI_DONG_TRAN, Math.floor(co2 * 100) / 100) : TEN_NHO_NHAT };
}
function datTen(x: XepTen): void { haiDong.value = x.hai; anTen.value = x.an; tenCo.value = x.co; }
let ro: ResizeObserver | undefined;
/*
 * Theo dõi CẢ chữ tên, không chỉ h1 (28.11.2026, chủ dự án gửi ảnh iPhone: "Flip Match" lòi dưới viên xu ở skin
 * Kẹo). Font của skin (Grandstander) có thể tới SAU `document.fonts.ready` — ready đã xong trước khi font đó được
 * yêu cầu — nên lần đo cuối dùng font dự phòng HẸP hơn: tên để cỡ gốc, font thật về thì tên phình ra mà bề rộng
 * h1 không đổi → không ai đo lại. Quan sát span tên thì đổi font là đo lại ngay; `loadingdone` là lưới thứ hai.
 * Không lặp vô hạn: doTen tính từ cỡ gốc (scrollWidth / tenCo) nên lần gọi do chính nó gây ra ra đúng số cũ.
 */
const doTenKhiFont = (): void => doTen();
onMounted(() => {
  if (typeof ResizeObserver === 'function' && h1El.value) {
    ro = new ResizeObserver(() => doTen());
    ro.observe(h1El.value);
    if (tenEl.value) ro.observe(tenEl.value);
  }
  doTen();
  document.fonts?.ready.then(doTen).catch(() => { /* không có Font Loading API */ });
  document.fonts?.addEventListener?.('loadingdone', doTenKhiFont);
});
onUnmounted(() => { ro?.disconnect(); document.fonts?.removeEventListener?.('loadingdone', doTenKhiFont); });
watch(ngonNgu, () => nextTick(doTen));

let henBao: ReturnType<typeof setTimeout> | undefined;
/** Bài nhạc premium chưa mua: báo "sắp ra mắt" một lúc thay vì đổi. */
const baoPlusNhac = ref(false);
function chonNhac(b: 'off' | BaiNhac): void {
  if (b !== 'off' && !baiChoiDuoc(b)) {
    baoPlusNhac.value = true; clearTimeout(henBao); henBao = setTimeout(() => { baoPlusNhac.value = false; }, 2500);
    return;
  }
  emit('set-nhac', b);
}
const open = ref(false);
const menuEl = ref<HTMLElement | null>(null);
function dong(): void { open.value = false; }
/** App gọi khi bảng Hình nền / Nhạc nền đóng lại: người chơi quay về đúng menu họ vừa rời (xem App.vue `veMenuKhiDong`). */
/** `cd`: mở thẳng trang Cài đặt (đóng bảng con mở từ mục Cài đặt Premium ở trang đó thì về lại đây). */
/** Mở từ THANH TRÁI của giao diện máy tính (ThanhTrai.vue): menu mọc cạnh thanh trái thay vì góc phải (styles/may-tinh.css `.menu-trai`). */
const menuTrai = ref(false);
defineExpose({ moMenu: (trang?: 'cd', trai = false): void => { menuTrai.value = trai; open.value = true; if (trang === 'cd') void nextTick(() => { trangCd.value = true; }); } });
/* Vừa cập nhật xong từ menu / trang Cài đặt: mở lại đúng chỗ đó (lib/appUrl `menuKhoiPhuc`) */
onMounted(() => { if (menuKhoiPhuc) { const m = menuKhoiPhuc; setTimeout(() => { open.value = true; if (m === 'cd') void nextTick(() => { moTrangCd(); }); }, 400); } });
/** Menu đang hiện bảng chọn ngôn ngữ thay cho danh sách cài đặt; đóng menu là về danh sách. */
const chonNN = ref(false);
watch(open, (v) => { if (!v) { chonNN.value = false; trangCd.value = false; menuTrai.value = false; } else if (kiemCN.value !== 'dang') kiemCN.value = ''; });
/** Đã có bản mới đang tải/chờ áp — chấm đỏ ở nút menu và nút Cập nhật. */
/** Nút "Đánh giá Lật Thẻ": iOS mở thẳng ô viết đánh giá, Android trang app trên Play (Play không có link viết thẳng). */
const LINK_DANH_GIA = nenApp === 'ios' ? `${STORE_APP.ios.url}?action=write-review`
  : nenApp === 'android' ? LINK_PLAY_APP : `${SITE_URL}/downloads.html`;
/** Android: hộp chấm sao của Google trong app, không hiện thì mở Play Store (xem `moDanhGiaAndroid`). iOS/web: đi theo link. */
function bamDanhGia(e: MouseEvent): void {
  moChucNang('danh_gia_nut', { nen: nenApp });
  if (nenApp === 'android') { e.preventDefault(); void moDanhGiaAndroid(LINK_DANH_GIA); } else doSauKhiBamDanhGia('menu');
  dong();
}
const coBanMoi = computed(() => laApp && (trangThaiOta.value.buoc === 'tai' || trangThaiOta.value.buoc === 'choMoLai'));

/*
 * KIỂM TRA CẬP NHẬT (mockup duyệt 16.11.2026): chỉ app (web luôn là bản mới khi tải lại). Menu ở
 * lại trong lúc kiểm, kết quả ghi ngay bên phải dòng; có bản mới thì đóng menu, lib/ota phủ
 * "Đang cập nhật" và khởi động lại — ở bất kỳ màn nào, vì người dùng tự bấm.
 */
const banHien = __APP_VERSION__;
const kiemCN = ref<'' | 'dang' | 'moiNhat' | 'matMang' | 'cuQua'>('');
async function kiemCapNhat(): Promise<void> {
  if (kiemCN.value === 'dang') return;
  kiemCN.value = 'dang';
  // Nhớ đang mở menu / trang Cài đặt: gói mới nạp xong mở lại đúng chỗ (lib/appUrl `nhoMenu`, 28.11.2026)
  nhoMenu(trangCd.value ? 'cd' : 'menu');
  // Ghi trang NGAY LÚC BẤM, trước khi đóng menu / tải gói (đóng menu có thể kéo địa chỉ lùi về trang chủ — xem lib/appUrl)
  nhoTrang();
  suKien(`ota_bam_${loaiTrang()}`);
  const { kiemTraThuCong } = await import('@/lib/ota');
  const kq = await kiemTraThuCong();
  if (kq === 'coBan') { kiemCN.value = ''; dong(); return; }
  nhoMenu(null);
  kiemCN.value = kq === 'web' ? 'moiNhat' : kq;
  // Kết quả hiện 3 giây rồi nút về chữ "Cập nhật" (chủ dự án 24.11.2026: chữ kết quả nằm mãi trên nút thì khó hiểu)
  clearTimeout(henCN);
  henCN = setTimeout(() => { kiemCN.value = ''; }, 3000);
}
let henCN: ReturnType<typeof setTimeout> | undefined;
const tenNN = computed(() => NGON_NGU.find((l) => l.id === ngonNgu.value)?.ten ?? '');
/* Hộp mọc NGAY DƯỚI nút Ngôn ngữ, mép phải thẳng nút (chủ dự án: "đúng vị trí bấm, không xa quá");
   không đủ chỗ phía dưới thì đẩy lên cho lọt cột game. Toạ độ tính theo #app (nơi teleport tới). */
const nnHop = ref<HTMLElement | null>(null);
const viTriNN = ref<Record<string, string>>({});
function moNN(e: MouseEvent): void {
  const app = document.getElementById('app');
  const nut = (e.currentTarget as HTMLElement).getBoundingClientRect();
  if (!app) { chonNN.value = true; return; }
  const a = app.getBoundingClientRect();
  const rong = Math.min(340, a.width - 16);
  const phai = Math.min(Math.max(8, a.right - nut.right), a.width - rong - 8);
  viTriNN.value = { top: `${nut.bottom - a.top + 6}px`, right: `${phai}px`, width: `${rong}px` };
  chonNN.value = true;
  void nextTick(() => {
    const h = nnHop.value?.offsetHeight ?? 0;
    const top = nut.bottom - a.top + 6;
    const tran = a.height - h - 8;
    if (top > tran) viTriNN.value = { ...viTriNN.value, top: `${Math.max(8, tran)}px` };
  });
}
const nnEl = ref<HTMLElement | null>(null);
function ngoai(e: PointerEvent): void {
  // Bấm trong hộp chọn ngôn ngữ (nằm ngoài menu vì teleport) KHÔNG phải bấm ra ngoài menu
  if (nnEl.value?.contains(e.target as Node)) return;
  if (open.value && menuEl.value && !menuEl.value.contains(e.target as Node)) dong();
}
onMounted(() => document.addEventListener('pointerdown', ngoai, true));
onUnmounted(() => document.removeEventListener('pointerdown', ngoai, true));
// Nút Back của máy đóng menu trước mọi thứ khác (cùng mức với hộp thoại)
useBackCloser(31, () => chonNN.value, () => { chonNN.value = false; });
useBackCloser(30, () => open.value, dong);

/*
 * CÀI ĐẶT = TRANG CON TRONG MENU (24.11.2026, mockup duyệt https://claude.ai/artifact/R2Az6gHMGXHopiK7eNWXfo — chủ dự án:
 * "không nên làm settings full page, bấm back lại thì vẫn ở menu cũ"). Cùng khung menu, trượt ngang; ‹ hoặc Back của máy
 * về menu chứ không đóng hẳn. Không lặp Giao diện/Âm thanh/Nhạc (đã ở menu); dòng không chú thích, không ô màu.
 */
const trangCd = ref(false);
/** Bề ngang trang chính lúc bấm "Cài đặt" — trang con giữ đúng bề ngang đó, khung menu không co giật. */
const rongMenu = ref(0);
function moTrangCd(): void {
  coKhach.value = !!store.khach(false);
  tbKq.value = '';
  rongMenu.value = menuEl.value?.querySelector<HTMLElement>('.menu')?.offsetWidth ?? 0;
  trangCd.value = true;
}
// 30.5: trên menu (30) — Back ở trang con là về menu; dưới bảng ngôn ngữ (31)
useBackCloser(30.5, () => open.value && trangCd.value && !chonNN.value, () => { trangCd.value = false; });
/** Chuông "Báo khi có phòng" — cùng lib với chuông ở màn Online; kết quả hiện ngay dưới dòng. */
const tbDangLam = ref(false);
const tbKq = ref<'' | 'bat' | 'chan' | 'loi' | 'tat'>('');
async function bamChuong(): Promise<void> {
  if (tbDangLam.value) return;
  tbDangLam.value = true;
  try {
    if (dangBat.value) { await tatChuong(); tbKq.value = 'tat'; return; }
    tbKq.value = await batChuong();
  } finally { tbDangLam.value = false; }
}

/* Nhắc giờ vàng (lib/gio-vang.ts, 28.11.2026) — công tắc riêng, cùng mã máy với chuông */
const gvDangLam = ref(false);
const gvKq = ref<'' | 'bat' | 'chan' | 'loi' | 'tat'>('');
async function bamGioVang(): Promise<void> {
  if (gvDangLam.value) return;
  gvDangLam.value = true;
  try {
    if (gioVangBat.value) { await tatGioVang(); gvKq.value = 'tat'; return; }
    gvKq.value = await batGioVang();
  } finally { gvDangLam.value = false; }
}

/* Lời thách (10.12.2026, debug) — công tắc thứ ba cùng mã máy */
const thDangLam = ref(false);
const thKq = ref<'' | 'bat' | 'chan' | 'loi' | 'tat'>('');
async function bamThach(): Promise<void> {
  if (thDangLam.value) return;
  thDangLam.value = true;
  try {
    if (thachBat.value) { await tatThach(); thKq.value = 'tat'; return; }
    thKq.value = await batThach();
  } finally { thDangLam.value = false; }
}

const soundIcon = computed(() =>
  props.soundLevel === 'off' ? VolumeX : props.soundLevel === 'low' ? Volume1 : Volume2);

/** Số đang hiển thị — chạy dần lên số thật để người chơi THẤY điểm được cộng. */
const shown = ref(props.totalScore);
/** Bong bóng "+N" bay lên mỗi lần điểm tăng. */
const gain = ref<{ amount: number; key: number } | null>(null);
/** "−N" đỏ rơi ra dưới viên xu mỗi lần TIÊU xu (01.12.2026, mockup https://claude.ai/artifact/VSkzBWAD3bqVAtqajnCN6S). */
const tru = ref<{ amount: number; key: number } | null>(null);
/* NỔI BẬT (02.12.2026, mockup duyệt https://claude.ai/artifact/6VNuw2oUsgmdF6Ueued3MK; chủ dự án: "xu hơn 1 triệu giờ chẳng thấy gì"):
   lúc xu đổi, viên xu phóng to + phát sáng và TẠM HIỆN ĐỦ SỐ (1.234.567 — số rút gọn "1,23M" không nhích khi +100), "+N" to,
   đốm vàng toả; xong thì thu về số rút gọn. */
const noiBat = ref<'tang' | 'giam' | null>(null);
let noiBatTimer: ReturnType<typeof setTimeout> | undefined;
let truTimer: ReturnType<typeof setTimeout> | undefined;
const bump = ref(0);
let raf = 0;
let gainTimer: ReturnType<typeof setTimeout> | undefined;

// Bật/tắt debug đổi chỗ cần cho tên (đèn sau tên) mà bề rộng h1 không đổi → đo lại tay
watch(() => props.debug, () => nextTick(doTen));
watch(() => props.totalScore, (to, from) => {
  const delta = to - from;
  if (delta > 0) {
    gain.value = { amount: delta, key: (gain.value?.key ?? 0) + 1 };
    bump.value++;
    clearTimeout(gainTimer);
    gainTimer = setTimeout(() => { gain.value = null; }, 1500);
  }
  if (delta < 0) {
    // TIÊU xu: lắc + "−N" đỏ + chạy lùi (trước 01.12.2026 nhảy thẳng — không ai nhận ra mình vừa trả)
    tru.value = { amount: -delta, key: (tru.value?.key ?? 0) + 1 };
    clearTimeout(truTimer);
    truTimer = setTimeout(() => { tru.value = null; }, 1400);
  }
  // Điểm nhảy thẳng sang số mới thì không ai kịp nhận ra là mình vừa được cộng
  cancelAnimationFrame(raf);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce || delta === 0) { shown.value = to; return; }
  const dur = delta < 0 ? 760 : Math.min(1200, 380 + Math.abs(delta) * 1.6);
  noiBat.value = delta > 0 ? 'tang' : 'giam';
  clearTimeout(noiBatTimer);
  noiBatTimer = setTimeout(() => { noiBat.value = null; }, dur + 1100);
  const t0 = performance.now();
  const step = (now: number): void => {
    const p = Math.min(1, (now - t0) / dur);
    const eased = 1 - Math.pow(1 - p, 3);            // chậm dần về cuối
    shown.value = Math.round(from + delta * eased);
    if (p < 1) raf = requestAnimationFrame(step);
  };
  raf = requestAnimationFrame(step);
});

/*
 * HẠNG TUẦN TRÊN VIÊN XU (20.11.2026, mockup duyệt https://claude.ai/artifact/4GKeTS7QbeoLB2XV3phdne) — lib/hang-xu.ts.
 * Ít gọi server: khởi động app một lần (`hoiLanDau`); điểm mình vừa tăng → một lần khi VÁN ĐÃ XONG (`diemDoi` gom mọi
 * lần cộng trong ván, 1,5 giây cho điểm khách kịp lên server); mở bảng xếp hạng. Hạng ĐỔI (`doiHangCho`) thì khi BẢNG
 * ĐÓNG (`bxhMo` false) và đang ngoài ván (`dungYen`) mới diễn — diễn sau lớp phủ là không ai thấy:
 *  · lên hạng: chip nảy + loé vàng + sóng sáng, số chạy từ hạng cũ tới mới, ▲N xanh bay lên, "tưng" (sfx.lenHang);
 *  · bị vượt: chip lắc nhẹ, ▼N đỏ, "tạch" buồn xíu (sfx.xuongHang) — chủ dự án: không phạt;
 *  · lần đầu có hạng tuần này: cúp trống → có số, nảy + sóng sáng, ba nốt (sfx.coHang). KHÔNG chữ (chủ dự án bỏ "Có hạng!").
 * Bỏ bóng chữ "Lên hạng #129 (↑8)" cũ. Mẹo "bấm vào đây…" một lần đời máy, sau khi đã có xu.
 */
/** Hoãn hỏi/diễn thứ hạng CHỈ khi ván đang chạy (23.11.2026: trước là "cứ ngoài trang chủ là hoãn" — hết ván vẫn phải về
 *  trang chủ mới thấy hạng mới). App cũ không truyền `trongVan` thì giữ cách cũ. */
const hoanHang = (): boolean => props.trongVan ?? !!props.dungYen;
const doiHang = ref<{ kieu: KieuDoiHang; n: number; key: number } | null>(null);
/** Số đang hiện trên chip — chạy từ hạng cũ tới hạng mới khi diễn. */
const hangHien = ref<number | null>(hangXu.value);
watch(hangXu, (v) => { if (!doiHang.value) hangHien.value = v; });
const meo = ref(false);
let doiTimer: ReturnType<typeof setTimeout> | undefined;
let doiRaf = 0;
function dien(): void {
  const c = doiHangCho.value;
  if (!c || hoanHang() || props.bxhMo) return;
  doiHangCho.value = null;
  doiHang.value = { kieu: c.kieu, n: c.tu ? Math.abs(c.tu - c.den) : 0, key: (doiHang.value?.key ?? 0) + 1 };
  meo.value = false;
  if (c.kieu === 'len') sfx.lenHang(); else if (c.kieu === 'xuong') sfx.xuongHang(); else sfx.coHang();
  // Số chạy từ hạng cũ (lần đầu: từ hạng mới luôn) tới hạng mới trong 0,6 giây
  cancelAnimationFrame(doiRaf);
  const tu = c.tu ?? c.den, bd = performance.now();
  const chay = (t: number): void => {
    const k = Math.min(1, (t - bd) / 600);
    hangHien.value = Math.round(tu + (c.den - tu) * (1 - Math.pow(1 - k, 3)));
    if (k < 1) doiRaf = requestAnimationFrame(chay);
  };
  doiRaf = requestAnimationFrame(chay);
  clearTimeout(doiTimer);
  doiTimer = setTimeout(() => { doiHang.value = null; hangHien.value = hangXu.value; }, 2400);
}
function xemMeo(): void {
  if (props.account && !props.dungYen && !props.bxhMo && props.totalScore > 0 && !daXemMeoXu() && !doiHang.value) meo.value = true;
}
onMounted(() => { xemMeo(); if (props.account) void hoiLanDau(); });
watch(() => props.account, (co) => { if (co) void hoiLanDau(); });   // tài khoản sẵn sàng sau khi dựng
let diemDoi = false;
let hoiTimer: ReturnType<typeof setTimeout> | undefined;
function hoiNeuDiemDoi(): void {
  if (!diemDoi || !props.account || hoanHang()) return;
  diemDoi = false;
  clearTimeout(hoiTimer);
  hoiTimer = setTimeout(() => { void hoiSauDiem(); }, 1500);
}
watch(() => props.totalScore, (to, from) => { if (to > from) { diemDoi = true; hoiNeuDiemDoi(); } });
watch(() => [props.dungYen, props.trongVan], hoiNeuDiemDoi);
watch(() => [doiHangCho.value, props.dungYen, props.trongVan, props.bxhMo, props.totalScore, props.account], () => { dien(); xemMeo(); });
onUnmounted(() => { clearTimeout(doiTimer); clearTimeout(hoiTimer); cancelAnimationFrame(doiRaf); });
function moBxh(): void {
  if (meo.value) { meo.value = false; tatMeoXu(); }
  emit('xep-hang');
}
function hieuMeo(): void { meo.value = false; tatMeoXu(); }
/**
 * Mẹo xếp hạng chỉ hiện ở TRANG CHỦ TRỐNG: rời trang chủ (Online, ván chơi) hay có hộp thoại/popup đang mở thì ẩn — trước
 * đây mẹo đã bật thì ở mãi, đè lên đầu màn Online và lên popup thách đấu (tự chơi thử 11.12.2026). Chỉ theo dõi DOM
 * trong lúc mẹo còn chờ (mỗi người thấy một lần), không tốn gì về sau.
 */
const coHop = ref(false);
const DS_HOP = '[aria-modal="true"], dialog[open]';
let dongHop: MutationObserver | undefined;
watch(meo, (m) => {
  dongHop?.disconnect(); dongHop = undefined;
  if (!m || typeof MutationObserver === 'undefined') { coHop.value = false; return; }
  const soat = (): void => { coHop.value = !!document.querySelector(DS_HOP); };
  soat();
  dongHop = new MutationObserver(soat);
  dongHop.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['aria-modal', 'open'] });
}, { immediate: true });
onUnmounted(() => dongHop?.disconnect());
const hienMeo = computed(() => meo.value && !doiHang.value && !props.dungYen && !props.bxhMo && !coHop.value);
</script>

<template>
  <header class="topbar">
    <h1 ref="h1El" :class="{ 'an-ten': anTen, 'hai-dong': haiDong }" :style="{ '--ten-co': tenCo }">
      <button data-phang class="brand" type="button" :aria-label="`${t('tb.thuongHieu')} — ${t('tb.veTrangChu')}`" @click="$emit('home')">
        <!-- Hai lá bài chồng nghiêng — emoji 🃏 mỗi máy vẽ một kiểu, không dùng
             được làm dấu hiệu thương hiệu. Khung CỐ ĐỊNH 30×30 để không giãn
             kín header khi nằm trong flex. -->
        <span class="logo" aria-hidden="true">
          <i class="card-l" /><i class="card-r" />
        </span><span ref="tenEl" class="name">{{ t('tb.thuongHieu') }}</span><b v-if="debug" class="den-debug" />
      </button>
    </h1>

    <!-- BẤM ĐƯỢC (19.11.2026): mở Bảng xếp hạng — mockup https://claude.ai/artifact/CYPTEG9edvmDEgEGFuEnzy -->
    <div class="xu-wrap">
    <button class="total thach" :class="{ pop: bump, len: doiHang && doiHang.kieu !== 'xuong', tru, 'noi-an': noiBat }" :key="bump" type="button"
      :title="t('tb.tongDiem', { n: num(totalScore) })"
      :aria-label="t('tb.moBxh', { n: num(totalScore) }) + (account && hangXu ? ` · ${t('tb.hangTuan', { n: num(hangXu) })}` : '')" @click="moBxh">
      <!-- Đồng xu = ĐIỂM, cùng hình với HUD (sao chỉ là đánh giá Chiến dịch) -->
      <DongXu :size="16" />
      <b>{{ numShort(shown) }}</b>
      <!-- Huy hiệu HẠNG TUẦN: cúp + SỐ (không "#"). Chưa có hạng tuần này → chỉ cúp. Hiệu ứng theo `doiHang`. -->
      <span v-if="account" :key="doiHang?.key" class="hg" :class="doiHang?.kieu" aria-hidden="true"><Trophy :size="11" :stroke-width="2.6" />{{ hangHien ? numShort(hangHien) : '' }}<i v-if="doiHang && doiHang.n" class="mui">{{ doiHang.kieu === 'xuong' ? '▼' : '▲' }}{{ numShort(doiHang.n) }}</i></span>
      <i v-if="doiHang && doiHang.kieu !== 'xuong'" :key="`t${doiHang.key}`" class="tia" aria-hidden="true" />
      <Transition name="gain">
        <i v-if="gain" :key="gain.key" class="gain" aria-hidden="true">+{{ num(gain.amount) }}</i>
      </Transition>
      <span v-if="gain" :key="`tia${gain.key}`" class="tia-xu" aria-hidden="true"><i v-for="k in 8" :key="k" :style="{ '--g': `${k * 45}deg` }" /></span>
      <i v-if="tru" :key="`tru${tru.key}`" class="tru-n" aria-hidden="true">−{{ num(tru.amount) }}</i>
    </button>
    <!-- Lớp NỔI hiện đủ số khi xu đổi — viên gốc giữ nguyên cỡ nên tên app / viên danh hiệu không bị xô (02.12.2026) -->
    <span v-if="noiBat" class="xu-day" :class="noiBat" aria-hidden="true"><DongXu :size="18" /><b>{{ num(shown) }}</b></span>
    <!-- GIỜ VÀNG (28.11.2026, lib/gio-vang.ts): nhãn vàng dưới viên xu — "20:00" trong 3 tiếng trước, "×2 xu" trong 20:00–21:00 giờ máy
         (MỌI ván được ×2 xu, nên nhãn nằm ở XU chứ không ở ô Chơi online). Chữ đầy đủ ở aria-label. -->
    <span
      v-if="gioVang.dang || gioVang.truocPhut !== null" class="nhan-gv"
      :aria-label="gioVang.dang ? t('gv.dang') : t('gv.sau', { t: dinhDangCon(gioVang.truocPhut ?? 0) })"
      :title="gioVang.dang ? t('gv.dang') : t('gv.sau', { t: dinhDangCon(gioVang.truocPhut ?? 0) })"
    ><component :is="gioVang.dang ? Flame : Clock" :size="11" :stroke-width="2.8" aria-hidden="true" />{{ gioVang.dang ? t('gv.x2Ngan') : '20:00' }}</span>
    <Transition name="nhac-xu">
      <div v-if="hienMeo" class="nhac-xu meo-xu" role="note">
        {{ t('tb.meoXu') }}
        <button type="button" class="ok thach th-vang th-nho" @click="hieuMeo">{{ t('tb.daHieu') }}</button>
      </div>
    </Transition>
    </div>
    <!-- Viên danh hiệu RIÊNG, không ghép vào viên điểm: hai thước đo khác nhau,
         ghép chung thì "536k · 10/103" đọc thành một con số khó hiểu. -->
    <button
      v-if="danhHieu" ref="dhEl" class="dh thach th-do" type="button"
      :aria-label="`${danhHieu.co}/${danhHieu.tong} — ${t('tb.danhHieuAria', { co: danhHieu.co, tong: danhHieu.tong })}`"
      @click="$emit('danh-hieu')"
    >
      <!-- Lá bài nhỏ thay huy chương 🏅 (chủ dự án duyệt 19.10.2026, kiểu "vệt sáng quét"): đúng mặt lưng
           của game + sao 3D. Chỉ động ngoài ván (`dungYen`) — trong ván đừng kéo mắt khỏi bàn thẻ. -->
      <span class="the-mini" :class="{ dong: !dungYen }" aria-hidden="true"><i /></span><b>{{ danhHieu.co }}<template v-if="!gonDh">/{{ danhHieu.tong }}</template></b>
    </button>
    <div ref="menuEl" class="menu-wrap">
      <button
        class="btn menu-btn" :class="{ in: signedIn }"
        :aria-label="t('tb.menu')" aria-haspopup="menu" :aria-expanded="open"
        type="button" @click="open = !open"
      >
        <!-- Gộp danh tính (25.11.2026, mockup A https://claude.ai/artifact/X6UfSDYiaQz8ZWGhUfCyt1): avatar HỒ SƠ, không còn ảnh Google -->
        <span v-if="hoSo.xong" class="mb-av" :style="{ '--m': hoSo.mau }" aria-hidden="true">{{ hoSo.mat }}<DauPremium :loai="huyHieuDangDeo" /></span>
        <img v-else-if="avatar" :src="avatar" alt="" referrerpolicy="no-referrer">
        <Menu v-else :size="22" />
        <i v-if="coBanMoi && !open" class="cham-do" aria-hidden="true" />
      </button>
      <!--
        HAI KHỐI (duyệt 11.10.2026): trên là TÀI KHOẢN (ai đang chơi), dưới là
        CÀI ĐẶT dạng công tắc — người chơi thấy trạng thái cả ba thứ một lúc
        thay vì phải bấm xoay vòng để đoán. Bấm công tắc thì menu ở lại.
      -->
      <div v-if="open" class="menu" :class="{ 'menu-cd': trangCd, 'menu-trai': menuTrai }" :style="trangCd && rongMenu ? { width: `${rongMenu}px` } : undefined" role="menu" @keydown.esc="dong">
        <Transition :name="trangCd ? 'cd-vao' : 'cd-ra'" mode="out-in">
        <div v-if="!trangCd" key="chinh" class="mat">
          <!-- HỒ SƠ (25.11.2026): avatar + màu + tên của mình, chạm là mở tấm sửa (HoSoDialog) -->
          <button class="item ho-so thach" role="menuitem" type="button" :aria-label="t('hs.sua')" @click="dong(); emit('ho-so')">
            <span class="hs-av" :style="{ '--m': hoSo.mau }" aria-hidden="true">{{ hoSo.mat }}<i v-if="signedIn" class="hs-g">G</i><DauPremium :loai="huyHieuDangDeo" /></span>
            <span class="tk-chu"><b>{{ tenToi || t('hs.hoSo') }}</b><small>{{ signedIn ? `${t('hs.sua')} · ${t('hs.daLuu')}` : t('hs.sua') }}</small></span>
            <Pencil class="hs-but" :size="16" :stroke-width="2.6" aria-hidden="true" />
          </button>
          <!-- Dòng TÀI KHOẢN riêng chỉ còn khi chưa qua màn chào hồ sơ; đã có hồ sơ thì tài khoản nằm cuối tấm hồ sơ -->
          <button
            v-if="account && !hoSo.xong" class="item tk thach" role="menuitem" type="button"
            :aria-label="signedIn ? t('tb.tkCuaBan') : t('tb.dangNhap')"
            @click="dong(); $emit('account')"
          >
            <img v-if="avatar" :src="avatar" alt="" referrerpolicy="no-referrer">
            <UserRound v-else :size="20" />
            <span class="tk-chu"><b>{{ signedIn ? (tenTk || t('tb.taiKhoan')) : t('tb.dangNhap') }}</b>
              <small>{{ signedIn ? t('tb.hoSoXepHang') : t('tb.giuDiem') }}</small></span>
          </button>

          <!-- Dòng "Premium" ở đầu menu ĐÃ BỎ (chủ dự án 26.11.2026: "bỏ cả thanh premium kia đi, nhìn xấu quá"). Bảng Premium
               vẫn mở được từ mục khoá ở bảng Hình nền / Nhạc nền / bộ hình, và từ trang Debug. -->
          <div class="nhom-hang">
            <p class="nhom" role="presentation" @pointerup="chamCaiDat">{{ t('tb.caiDat') }}</p>
            <!-- Debug đang bật: nút vào TRANG debug riêng (DebugDialog) — menu không chứa công cụ debug -->
            <button data-phang v-if="debug" class="nut-debug co-dau-debug" role="menuitem" type="button" @click="dong(); emit('mo-debug')"><Bug :size="14" :stroke-width="2.5" aria-hidden="true" /> Debug<DauDebug /></button>
          </div>
          <!-- Giao diện = Sáng/Tối của Kẹo (chủ dự án 17.10.2026: chỉ còn Kẹo cho người chơi; skin
               khác chọn ở trang Debug). Skin không có nền tối (Gỗ…) thì chỉ còn dòng chữ. -->
          <div class="item am" role="group" :aria-label="t('tb.giaoDien')">
            <!-- Cũng là cửa bật debug (7 chạm) — chữ "Cài đặt" nhỏ quá, hay chạm trượt (16.10.2026) -->
            <Palette :size="20" /><span class="cham-debug" @pointerup="chamCaiDat">{{ t('tb.giaoDien') }}</span>
            <span v-if="coNenToi(skin)" class="nac">
              <button data-phang
                v-for="n in (['tu', 'sang', 'toi'] as const)" :key="n" type="button" role="menuitemradio"
                :aria-checked="nen === n" :aria-label="`${t('tb.nen')}: ${td(`tb.nenNgan.${n}`)}`"
                @click="$emit('set-nen', n)"
              >{{ td(`tb.nenNgan.${n}`) }}</button>
            </span>
          </div>
          <!-- HÌNH NỀN (26.11.2026, chủ dự án duyệt đặt ngay dưới "Giao diện"): ba hình tròn nhỏ là lời mời, bấm mở bảng chọn.
               Người chưa có Premium bấm hình khoá trong bảng đó sẽ được mời nâng cấp. Mở cho mọi người cùng Premium (27.11.2026, `hienPremium`). -->
          <button v-if="debug || hienPremium" data-phang class="item nut-nen co-dau-debug" role="menuitem" type="button" @click="dong(); emit('hinh-nen')">
            <Image :size="20" /><span>{{ t('pm.s.nen') }}</span><DauDebug v-if="!hienPremium" />
            <span class="ba-ht" aria-hidden="true"><i class="th" /><i class="ad" /></span>
            <Crown class="vm-nho" :size="14" :stroke-width="2.8" aria-hidden="true" /><ChevronRight :size="18" aria-hidden="true" />
          </button>
          <div class="item am" role="group" :aria-label="t('tb.amThanh')">
            <component :is="soundIcon" :size="20" /><span>{{ t('tb.amThanh') }}</span>
            <span class="nac">
              <button data-phang
                v-for="l in (['off', 'low', 'high'] as const)" :key="l" type="button" role="menuitemradio"
                :aria-checked="soundLevel === l" :aria-label="td(`tb.am.${l}`)"
                @click="$emit('set-sound', l)"
              >{{ td(`tb.amNgan.${l}`) }}</button>
            </span>
          </div>
          <!-- Nhạc nền: Tắt · từng bài (lib/nhac.ts), cùng dạng nút chia đoạn với Âm thanh.
               Nhãn bài là biểu tượng — khỏi dịch, khỏi tràn menu; tên đầy đủ ở aria-label.
               MỘT HÀNG như Âm thanh khi ≤ 3 bài (chủ dự án 15.10.2026); nhiều hơn (bày cả bài
               Premium) thì HAI TẦNG — chữ trên, dải nút chia đều dưới: một hàng 6 nút làm menu
               phình 371px và lòi khỏi iPhone SE (do:safari bắt, 15.10.2026). -->
          <!-- CÓ BÀI PREMIUM ĐỂ BÀY (đã có Premium, đã mở bán, hoặc đang debug — cùng cổng với "Hình nền"): MỘT DÒNG mở bảng chọn nhạc (ChonNhac.vue), y như "Hình nền" (dòng PHẲNG, không phải thanh thạch — chủ dự án chê "sao làm một thanh thế kia, làm giống hình nền đi") — chủ dự án
               26.11.2026: "nhạc nền bấm vào tôi cũng muốn ra trang settings giống như hình nền". Thay bộ lật ‹ bài ›: lật
               từng bài thì không thấy cả danh sách, bài Premium nằm khuất. Bên phải là bài đang phát (hoặc "Tắt"). -->
          <button v-if="debug || baiHien.length > 3" data-phang class="item nut-nen nut-nhac co-dau-debug" role="menuitem" type="button" @click="dong(); emit('nhac-nen')">
            <Music :size="20" /><span>{{ t('tb.nhacNen') }}</span><DauDebug v-if="baiHien.length <= 3" />
            <span class="bai-dang" aria-hidden="true"><Shuffle v-if="nhac && nhacNgauNhien" :size="17" :stroke-width="2.4" /><component v-else-if="nhac" :is="ICON_BAI[baiNhac ?? 'keo']" :size="17" :stroke-width="2.4" /><template v-else>{{ td('tb.amNgan.off') }}</template></span>
            <Crown class="vm-nho" :size="14" :stroke-width="2.8" aria-hidden="true" /><ChevronRight :size="18" aria-hidden="true" />
          </button>
          <div v-else class="item am nhac" role="group" :aria-label="t('tb.nhacNen')">
            <Music :size="20" /><span>{{ t('tb.nhacNen') }}</span>
            <span class="nac ds-nhac">
              <button data-phang
                type="button" role="menuitemradio" :aria-checked="!nhac"
                :aria-label="td('tb.nhacBai.off')" @click="chonNhac('off')"
              >{{ td('tb.amNgan.off') }}</button>
              <button data-phang
                v-for="b in baiHien" :key="b" type="button" role="menuitemradio" class="bai"
                :aria-checked="!!nhac && baiNhac === b" :aria-label="td(`tb.nhacBai.${b}`)" @click="chonNhac(b)"
              ><component :is="ICON_BAI[b]" :size="16" :stroke-width="2.4" aria-hidden="true" /></button>
            </span>
          </div>
          <p v-if="baoPlusNhac" class="bao-plus" role="status">{{ t('tb.skinPlus') }}</p>
          <hr class="ke" />
          <button class="item thach" role="menuitem" type="button" @click="moTrangCd">
            <Settings2 :size="20" /><span>{{ t('tb.caiDat') }}</span><ChevronRight :size="18" aria-hidden="true" />
          </button>
          <!-- Hàng cuối chia đôi: Luật chơi | Cập nhật (chỉ app — web tải lại là bản mới). Kết quả kiểm hiện ngay trên nút. -->
          <div class="hang-cuoi">
            <button class="item thach" role="menuitem" :aria-label="t('tb.luatChoi')" type="button" @click="dong(); $emit('rules')">
              <HelpCircle :size="20" /><span>{{ t('tb.luatChoi') }}</span>
            </button>
            <button v-if="laApp" class="item thach nut-cn" :class="[kiemCN, { moi: coBanMoi }]" role="menuitem" type="button"
              :aria-busy="kiemCN === 'dang'" :aria-label="t('tb.kiemCapNhat')" @click="kiemCapNhat">
              <RefreshCw :size="19" aria-hidden="true" />
              <span>{{ kiemCN === 'dang' ? t('tb.dangKiem') : t('tb.capNhat') }}</span>
              <!-- KẾT QUẢ = BONG BÓNG nổi trên nút 3 giây (24.11.2026: chữ "Mới nhất" trên nút khó hiểu, chữ dài thì bị cắt "…" và
                   đổi chữ làm menu nhảy). Nổi đè nên không đổi kích thước menu; câu đủ nghĩa ở mọi ngôn ngữ. -->
              <span v-if="kiemCN && kiemCN !== 'dang'" class="bong-cn" :class="kiemCN" role="status">
                <CircleCheck v-if="kiemCN === 'moiNhat'" :size="15" :stroke-width="2.6" aria-hidden="true" />{{ kiemCN === 'moiNhat' ? t('tb.banMoiNhat') : kiemCN === 'matMang' ? t('tb.matMang') : t('tb.canBanStore') }}
              </span>
              <i v-if="coBanMoi" class="cham-do" aria-hidden="true" />
            </button>
          </div>
          <!-- ĐÁNH GIÁ LẬT THẺ (29.11.2026, mockup duyệt): mở thẳng trang viết đánh giá trên store; bản web → trang tải app -->
          <!-- Bản cổng game: KHÔNG — link dẫn sang trang tải app/store, CrazyGames cấm quảng bá chéo (09.12.2026) -->
          <a v-if="!laCong" class="item thach nut-bl nut-dg" role="menuitem" :href="LINK_DANH_GIA" target="_blank" rel="noopener" @click="bamDanhGia">
            <Star :size="20" aria-hidden="true" class="sao-dg" /><span>{{ t('tb.danhGia') }}</span>
          </a>
          <!-- BÁO LỖI / GÓP Ý (28.11.2026, mockup duyệt): hàng riêng dưới "Luật chơi | Cập nhật" — không nút thường trực trên màn chơi -->
          <button class="item thach nut-bl" role="menuitem" type="button" @click="dong(); emit('bao-loi')">
            <MessageSquareWarning :size="20" aria-hidden="true" /><span>{{ t('tb.baoLoi') }}</span>
          </button>
        </div>
        <div v-else key="cd" class="mat cd-mat">
          <div class="cd-dau">
            <button class="cd-lui thach" type="button" :aria-label="t('tb.menu')" @click="trangCd = false"><ChevronLeft :size="18" /></button>
            <p class="nhom" role="presentation">{{ t('tb.caiDat') }}</p>
          </div>
          <!-- CÀI ĐẶT PREMIUM ngay trong trang Cài đặt (26.11.2026, chủ dự án: "trong cài đặt giờ cũng cho menu cài đặt premium,
               tương tự bấm vào nút premium") — cùng ba ô như bảng Premium. Đóng bảng con là về lại ĐÚNG trang này (App
               `veMenuKhiDong` gọi `moMenu('cd')`). Chưa có Premium (đang được mời) thì một dòng mở bảng Premium. Cùng cổng
               với mọi đồ Premium: chỉ khi có Premium hoặc `moiNangCap`. -->
          <template v-if="daMuaPremium || moiNangCap">
            <p class="nhom cd-pm-nhom" role="presentation"><Crown :size="13" :stroke-width="2.8" aria-hidden="true" />{{ t('pm.caiDat') }}</p>
            <div v-if="daMuaPremium" class="cd-pm" role="group" :aria-label="t('pm.caiDat')">
              <button class="thach cd-pm-o" type="button" @click="emit('mo-pm', 'nen')"><Image :size="18" :stroke-width="2.4" aria-hidden="true" /><b>{{ t('pm.s.nen') }}</b><small>{{ canhNgauNhien ? t('cn.ngauNhien') : td(`pm.nen.${canh}`) }}</small></button>
              <button class="thach cd-pm-o" type="button" @click="emit('mo-pm', 'nhac')"><Music :size="18" :stroke-width="2.4" aria-hidden="true" /><b>{{ t('tb.nhacNen') }}</b><small>{{ !nhac ? td('tb.amNgan.off') : nhacNgauNhien ? t('cn.ngauNhien') : tenBaiNhac(baiNhac ?? 'keo') }}</small></button>
              <button class="thach cd-pm-o" type="button" @click="emit('mo-pm', 'hh')"><Award :size="18" :stroke-width="2.4" aria-hidden="true" /><b>{{ t('pm.cd.huyHieu') }}</b><small>{{ huyHieu ? t(`hhb.${huyHieu}`) : td('tb.amNgan.off') }}</small></button>
            </div>
            <button v-else class="item thach" type="button" @click="dong(); emit('premium')">
              <Crown :size="20" /><span>{{ t('pm.moi.menu') }}</span><ChevronRight :size="18" aria-hidden="true" />
            </button>
            <hr class="ke" />
          </template>
          <!-- Rung: giấu khi máy không rung được (web trên iPhone) — công tắc không làm gì là công tắc nói dối -->
          <button data-phang v-if="coRung" class="item cong-tac" role="menuitemcheckbox" type="button"
            :aria-checked="!!rung" :aria-label="rung ? t('tb.rungBat') : t('tb.rungTat')" @click="$emit('toggle-rung')">
            <SmartphoneNfc :size="20" /><span>{{ t('tb.rung') }}</span><i class="sw" :class="{ bat: rung }" aria-hidden="true" />
          </button>
          <!-- Ngôn ngữ: đổi TỨC THÌ (lib/i18n.ts); bảng chọn nổi đè lên menu -->
          <div class="item am" role="group" :aria-label="t('tb.ngonNgu')">
            <Languages :size="20" /><span>{{ t('tb.ngonNgu') }}</span>
            <button class="chon-nn thach" type="button" :aria-label="`${t('tb.ngonNgu')}: ${tenNN}`" @click="moNN($event)">
              <span :lang="ngonNgu">{{ tenNN }}</span><ChevronRight :size="16" aria-hidden="true" />
            </button>
          </div>
          <hr class="ke" />
          <!-- Nhận lời mời chơi (lib/sanh.ts) — tắt là app thôi giữ kết nối sảnh, không ai thấy mình để mời -->
          <button data-phang class="item cong-tac" role="switch" type="button" :aria-checked="nhanLoiMoi" @click="datNhanLoiMoi(!nhanLoiMoi)">
            <MailPlus :size="20" /><span>{{ t('cd.nhanMoi') }}</span><i class="sw" :class="{ bat: nhanLoiMoi }" aria-hidden="true" />
          </button>
          <!-- Hiện tôi trên bảng xếp hạng (25.11.2026: chuyển từ nút "Ẩn tôi" ở chân bảng sang đây). Chỉ KHÁCH đã có mã
               mới có dòng trên bảng dạng khách; đã đăng nhập thì không ẩn được nên giấu công tắc. -->
          <button data-phang v-if="account && !signedIn && coKhach && !conTheMay" class="item cong-tac" role="switch" type="button" :aria-checked="!khachDangAn" :disabled="dangDoiAn" @click="doiAnBxh">
            <Trophy :size="20" /><span>{{ t('cd.hienBxh') }}</span><i class="sw" :class="{ bat: !khachDangAn }" aria-hidden="true" />
          </button>
          <!-- Gợi ý thi đấu (lib/thidau.ts) — tắt là không nhận thẻ hỏi "Thi đấu online?" lẫn tin đẩy thi đấu -->
          <button data-phang v-if="coThiDau" class="item cong-tac" role="switch" type="button" :aria-checked="goiYThiDau" @click="datGoiYThiDau(!goiYThiDau)">
            <Swords :size="20" /><span>{{ t('cd.goiYTd') }}</span><i class="sw" :class="{ bat: goiYThiDau }" aria-hidden="true" />
          </button>
          <!-- Máy thả emoji (lib/bot-chat.ts, 01.12.2026) — tắt là máy im ở mọi ván (đấu máy, Tìm Thẻ, máy trong phòng online) -->
          <button data-phang class="item cong-tac" role="switch" type="button" :aria-checked="botChatBat" @click="datBotChat(!botChatBat)">
            <Bot :size="20" /><span>{{ t('cd.botChat') }}</span><i class="sw" :class="{ bat: botChatBat }" aria-hidden="true" />
          </button>
          <!-- Báo khi có phòng: CÙNG công tắc với chuông ở màn Online (lib/thong-bao.ts) — chỉ app có push.
               Chỉ hiện dòng nhỏ khi vừa bấm (bật/bị chặn/lỗi), bình thường không chú thích. -->
          <button data-phang v-if="coChuong" class="item cong-tac" role="switch" type="button" :aria-checked="dangBat" :disabled="tbDangLam" @click="bamChuong">
            <Bell :size="20" /><span class="tk-chu"><b>{{ t('cd.baoPhong') }}</b><small v-if="tbKq" :class="{ loi: tbKq === 'chan' || tbKq === 'loi' }" role="status">{{ t(tbKq === 'bat' ? 'on.tb.daBat' : tbKq === 'chan' ? 'on.tb.biChan' : tbKq === 'tat' ? 'on.tb.daTat' : 'on.tb.loi') }}</small></span><i class="sw" :class="{ bat: dangBat }" aria-hidden="true" />
          </button>
          <!-- Nhắc giờ vàng 20:00 (lib/gio-vang.ts) — chỉ app có push; tin 19:55 tối đa 1 lần/ngày -->
          <button data-phang v-if="coChuong" class="item cong-tac" role="switch" type="button" :aria-checked="gioVangBat" :disabled="gvDangLam" @click="bamGioVang">
            <Flame :size="20" /><span class="tk-chu"><b>{{ t('gv.caiDat') }}</b><small v-if="gvKq === 'chan' || gvKq === 'loi'" class="loi" role="status">{{ t('gv.biChan') }}</small></span><i class="sw" :class="{ bat: gioVangBat }" aria-hidden="true" />
          </button>
          <!-- Lời thách (10.12.2026, debug — lib/thong-bao.ts batThach) -->
          <button data-phang v-if="coChuong && thachMo" class="item cong-tac" :class="{ 'co-dau-debug': DAU_THACH }" role="switch" type="button" :aria-checked="thachBat" :disabled="thDangLam" @click="bamThach">
            <Swords :size="20" /><span class="tk-chu"><b>{{ t('thd.tbCaiDat') }}<i v-if="tuBatThach" class="tu-bat">{{ t('tbh.tuBat') }}</i></b><small v-if="thKq === 'chan' || thKq === 'loi'" class="loi" role="status">{{ t('gv.biChan') }}</small></span><i class="sw" :class="{ bat: thachBat }" aria-hidden="true" /><DauDebug v-if="DAU_THACH" />
          </button>
          <hr class="ke" />
          <div class="item am"><Info :size="20" /><span>{{ t('cd.phienBan') }}</span><small class="kq-ban">{{ banHien }}</small></div>
          <button v-if="nenMoiCai" class="item thach" type="button" @click="dong(); moCai()">
            <Smartphone :size="20" /><span>{{ t('cai.menu') }}</span><ChevronRight :size="18" aria-hidden="true" />
          </button>
        </div>
        </Transition>
      </div>
    </div>
    <!-- DẢI BÁO ĐỔI HẠNG (02.12.2026, mockup 6VNuw2oUsgmdF6Ueued3MK): trượt xuống dưới thanh trên cùng cùng lúc chip diễn -->
    <Transition name="dai-hang">
      <div v-if="doiHang && doiHang.kieu !== 'moi' && hangXu" :key="doiHang.key" class="dai-hang" :class="doiHang.kieu" role="status">
        <span class="dh-cup" aria-hidden="true"><Trophy :size="22" :stroke-width="2.4" /></span>
        <span class="dh-chu">
          <b>{{ t(doiHang.kieu === 'len' ? 'tb.dhLen' : 'tb.dhXuong', { n: num(hangXu) }) }}</b>
          <small>{{ t(doiHang.kieu === 'len' ? 'tb.dhLenPhu' : 'tb.dhXuongPhu') }}</small>
        </span>
        <span v-if="doiHang.n" class="dh-mui" aria-hidden="true">{{ doiHang.kieu === 'len' ? '▲' : '▼' }}{{ num(doiHang.n) }}</span>
      </div>
    </Transition>
  </header>
  <!-- BẢNG CHỌN NGÔN NGỮ (17.10.2026, chủ dự án: <select> gốc mở danh sách hệ điều hành "dài quá";
       bản đổi ruột menu thì "ẩn menu dưới không hợp lý" + ô hẹp vỡ chữ). Hộp RIÊNG nổi giữa cột,
       menu vẫn mở phía sau. Lưới 4×7 = đúng 28 ngôn ngữ (1.11), tròn hàng, không cuộn. Tên viết bằng CHÍNH
       ngôn ngữ đó; KHÔNG cờ (cờ Đài Loan cho zh-TW bị luật 4+ cấm). Teleport vào #app: header có
       backdrop-filter nên `fixed` bên trong bị nhốt theo header. role=dialog + aria-modal để cập
       nhật nóng không tải lại giữa lúc đang chọn (lib/ota.ts). -->
  <Teleport to="#app">
    <div v-if="chonNN" ref="nnEl" class="nn-phu" role="dialog" aria-modal="true" :aria-label="t('tb.ngonNgu')"
      @click.self="chonNN = false" v-cham-ngoai="() => { chonNN = false; }" @keydown.esc.stop="chonNN = false">
      <div ref="nnHop" class="nn-hop khay" :style="viTriNN">
        <div class="nn-dau">
          <Languages :size="22" /><span>{{ t('tb.ngonNgu') }}</span>
          <button class="nn-dong thach" type="button" :aria-label="t('dhd.dong')" @click="chonNN = false"><X :size="20" /></button>
        </div>
        <div class="bang-nn">
          <button
            v-for="l in NGON_NGU" :key="l.id" type="button" role="radio" class="o-nn thach th-chon"
            :aria-checked="ngonNgu === l.id" :lang="l.id"
            @click="ngonNgu = l.id; chonNN = false"
          >{{ l.ten }}</button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.topbar {
  /* backdrop-filter biến header thành stacking context riêng; không có z-index
     thì <main> đứng sau trong DOM vẽ ĐÈ lên menu thả xuống dù menu đặt z-index
     bao nhiêu (đã xảy ra thật trên iPhone). 15: trên bàn thẻ, dưới hộp thoại 20.
     tools/do-menu-tren.mjs đo elementFromPoint để canh. */
  position: relative; z-index: 15;
  display: flex; align-items: center; gap: var(--sp-2);
  padding: var(--sp-2) var(--sp-4);
  border-bottom: 1px solid var(--line);
  background: var(--panel);
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
}
/* Wordmark co cỡ chữ theo bề rộng máy: máy hẹp (320px) không xuống 2 dòng
   làm TopBar cao gấp đôi, cũng không bị cắt chữ */
h1 { flex: 1; min-width: 0; margin: 0; font-size: clamp(17px, 5.2vw, var(--text-xl)); font-weight: 800; }
.brand {
  position: relative;
  display: flex; align-items: center; gap: var(--sp-2);
  border: 0; background: none; padding: 0;
  font: inherit; cursor: pointer;
  min-width: 0; max-width: 100%;
}
/* Logo cao 30px nhưng là nút VỀ TRANG CHỦ, nên vùng chạm phải đủ 44px (NF-07).
   Nới bằng ::after chứ đừng phình cái logo lên — header cao thêm là bàn thẻ hụt
   đi đúng chừng ấy. 30 + 7×2 = 44. */
.brand::after { content: ''; position: absolute; inset: -7px -4px; }
/* Khung cố định — bắt buộc tường minh, để tự do trong flex là nó giãn kín header */
.logo {
  position: relative; flex-shrink: 0;
  width: 30px; height: 30px;
  display: inline-block;
}
.logo i {
  position: absolute; top: 4px;
  width: 17px; height: 23px; border-radius: 5px;
  box-shadow: 0 2px 6px rgba(30, 27, 75, .25);
}
/* Đèn chế độ debug: chấm nhỏ NGAY SAU tên (chủ dự án 14.10.2026), nháy vàng ↔
   xanh mỗi 1 giây. Phép đo ẩn tên (doTen) trừ sẵn DEN_RONG cho nó; tên bị ẩn thì
   chấm đứng cạnh logo, vẫn thấy. */
.den-debug {
  flex: 0 0 auto; width: 10px; height: 10px; margin-inline-start: -3px; border-radius: 50%;
  border: 1.5px solid #fff; background: #ffcc00; box-sizing: border-box;
  animation: den-debug 2s steps(1, end) infinite;
}
@keyframes den-debug { 50% { background: #34c759; } }
@media (prefers-reduced-motion: reduce) { .den-debug { animation: none; } }
.logo .card-l {
  left: 0; transform: rotate(-14deg);
  background: var(--chon-nen);
}
.logo .card-r {
  right: 0; transform: rotate(12deg);
  background: linear-gradient(150deg, #c44cf0, #ff5099);
}
/* Tên game KHÔNG được co: nó là dấu hiệu thương hiệu, cắt mất một chữ còn tệ
   hơn là huy hiệu điểm phải gọn lại (xem numShort). */
.an-ten .name { position: absolute; visibility: hidden; pointer-events: none; }
/* Chật: mỗi từ một dòng ("Flip / Match"), cỡ do doTen() đặt — xem HAI_DONG_TRAN */
.hai-dong .name { white-space: normal; width: min-content; line-height: 1; text-align: start; }
.name {
  flex-shrink: 0;
  font-size: calc(1em * var(--ten-co, 1));   /* thu cả chữ đều tay — không cắt chữ nào */
  background: linear-gradient(100deg, var(--accent), var(--accent-2));
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  white-space: nowrap;
}
/* Huy hiệu điểm không bao giờ bị flex nén hay ngắt dòng */
/* Viên điểm nền PANEL (trắng ở skin sáng): nền vàng cũ nuốt mất đồng xu vàng —
   chủ dự án chọn trắng 17.10.2026. Cặp token panel/fg nên skin tối tự lật. */
.total {
  position: relative;
  flex-shrink: 0; white-space: nowrap;
  display: inline-flex; align-items: center; gap: 5px;
  padding: 4px 10px 4px 8px; border-radius: var(--r-full);
  color: var(--fg);
  background: var(--panel-solid);
  box-shadow: var(--elev-1);
  font: inherit; cursor: pointer;
}
.total b {
  font-family: var(--font-display); font-weight: 800;
  font-variant-numeric: tabular-nums;
  font-size: var(--text-md); color: inherit;
}
.total .dong-xu { flex-shrink: 0; }
/* NỔI BẬT khi xu đổi (02.12.2026): phóng to + viền sáng vàng (giảm: đỏ); đốm vàng toả khi tăng */
.total { transition: transform .25s cubic-bezier(.3, 1.6, .5, 1), box-shadow .25s; }
.total.noi-an > b, .total.noi-an > .dong-xu { visibility: hidden; }
.xu-day {
  position: absolute; left: 50%; top: 50%; z-index: 5; pointer-events: none; white-space: nowrap;
  display: inline-flex; align-items: center; gap: 5px; padding: 5px 11px 5px 8px; border-radius: var(--r-full);
  background: var(--panel-solid); color: var(--fg); font: 800 var(--text-md) var(--font-display); font-variant-numeric: tabular-nums;
  box-shadow: var(--elev-1), 0 0 0 3px rgba(255, 201, 60, .7), 0 0 22px rgba(255, 201, 60, .65);
  transform: translate(-50%, -50%) scale(1.18); animation: xu-day-mo .3s cubic-bezier(.3, 1.6, .5, 1) both;
}
.xu-day.giam { color: #ef4b5f; box-shadow: var(--elev-1), 0 0 0 3px rgba(239, 75, 95, .55), 0 0 16px rgba(239, 75, 95, .45); }
@keyframes xu-day-mo { from { transform: translate(-50%, -50%) scale(.85); opacity: 0; } }
.tia-xu { position: absolute; left: 18px; top: 50%; pointer-events: none; }
.tia-xu i { position: absolute; width: 8px; height: 8px; margin: -4px; border-radius: 50%; background: #ffc93c; box-shadow: 0 0 6px #ffd970;
  animation: tia-xu .7s ease-out forwards; }
@keyframes tia-xu { from { transform: rotate(var(--g)) translateX(0) scale(1); opacity: 1; } to { transform: rotate(var(--g)) translateX(40px) scale(.3); opacity: 0; } }
@media (prefers-reduced-motion: reduce) { .xu-day { animation: none; } .tia-xu { display: none; } }
/* DẢI BÁO ĐỔI HẠNG */
.dai-hang {
  position: absolute; top: calc(100% + 6px); inset-inline: 12px; z-index: 6; display: flex; align-items: center; gap: 10px;
  padding: 10px 12px; border-radius: 16px; background: var(--panel-solid); color: var(--fg);
  box-shadow: var(--elev-1), 0 10px 24px rgba(0, 0, 0, .2); pointer-events: none;
}
.dh-cup { width: 40px; height: 40px; border-radius: 12px; flex: none; display: grid; place-items: center; color: #fff;
  background: #ffc93c; box-shadow: 0 3px 0 #d99a00; }
.dai-hang.xuong .dh-cup { background: #9aa6c6; box-shadow: 0 3px 0 #6f7a99; }
.dh-chu { display: flex; flex-direction: column; min-width: 0; }
.dh-chu b { font: 900 16px/1.15 var(--font-display); }
.dh-chu small { font-size: 12px; font-weight: 700; color: var(--muted); }
.dh-mui { margin-inline-start: auto; font: 900 18px var(--font-display); color: #3fbf4a; }
.dai-hang.xuong .dh-mui { color: #ef4b5f; }
.dai-hang-enter-active { transition: transform .45s cubic-bezier(.3, 1.5, .5, 1), opacity .3s; }
.dai-hang-leave-active { transition: transform .3s ease, opacity .3s; }
.dai-hang-enter-from, .dai-hang-leave-to { transform: translateY(-30px); opacity: 0; }
@media (prefers-reduced-motion: reduce) { .dai-hang-enter-active, .dai-hang-leave-active { transition: opacity .2s; } .dai-hang-enter-from, .dai-hang-leave-to { transform: none; } }
/* Điểm vừa tăng: viên nảy một nhịp */
.total.pop { animation: total-pop .3s cubic-bezier(.3, 1.6, .5, 1); }
@keyframes total-pop { 45% { transform: scale(1.12); } }
/* Bong bóng "+N" trôi XUỐNG dưới huy hiệu — bay lên thì tràn khỏi đỉnh
   viewport (và bị cột desktop overflow:hidden cắt mất) */
.gain {
  position: absolute; left: 50%; top: calc(100% + 2px);
  transform: translateX(-50%);
  font-style: normal; font-family: var(--font-display); font-weight: 900;
  font-size: 26px; color: #ffc93c; white-space: nowrap; z-index: 3;
  text-shadow: 0 3px 0 rgba(0, 0, 0, .28), 0 0 14px rgba(255, 200, 60, .6);
  pointer-events: none;
}
.gain-enter-active { animation: gain-fly 1.5s ease-out forwards; }
.gain-leave-active { display: none; }
@keyframes gain-fly {
  0% { opacity: 0; transform: translate(-50%, -8px) scale(.7); }
  18% { opacity: 1; transform: translate(-50%, 0) scale(1.15); }
  70% { opacity: 1; transform: translate(-50%, 8px) scale(1); }
  100% { opacity: 0; transform: translate(-50%, 20px) scale(.95); }
}
/* Huy hiệu hạng + hiệu ứng lên hạng + lời nhắc (19.11.2026) */
.xu-wrap { position: relative; flex-shrink: 0; display: flex; }
/* TIÊU xu: lắc + số đỏ trong lúc chạy lùi + "−N" rơi xuống (cùng nhịp với ví xu ở ThuThachNgay) */
.total.tru { color: #ef4b5f; animation: xu-lac .42s ease; }
@keyframes xu-lac { 0%, 100% { translate: 0; } 20% { translate: -3px 0; } 40% { translate: 3px 0; } 60% { translate: -2px 0; } 80% { translate: 1px 0; } }
.tru-n { position: absolute; inset-inline-end: 6px; top: 100%; font-family: var(--font-display); font-weight: 900; font-size: 15px; font-style: normal;
  color: #ef4b5f; white-space: nowrap; pointer-events: none; z-index: 2; animation: xu-tru-roi 1.3s ease-out forwards; }
@keyframes xu-tru-roi { 0% { opacity: 0; translate: 0 -6px; scale: .7; } 15% { opacity: 1; scale: 1.15; } 30% { scale: 1; } 100% { opacity: 0; translate: 0 26px; } }
@media (prefers-reduced-motion: reduce) { .total.tru { animation: none; } }
.nhan-gv {
  position: absolute; bottom: -10px; left: 50%; translate: -50% 0; z-index: 3; display: inline-flex; align-items: center; gap: 3px;
  padding: 1px 7px 1px 5px; border-radius: 10px; rotate: -3deg; pointer-events: none; white-space: nowrap;
  background: linear-gradient(#ffd54a, #f5a400); color: #5a2d00; border: 2px solid #fff;
  font: 800 11px/1.2 var(--font-display, inherit); font-variant-numeric: tabular-nums; box-shadow: 0 2px 0 #b86e00;
}
.nhan-gv svg { flex: none; color: #7a3a00; }
.hg {
  display: inline-flex; align-items: center; gap: 2px; margin-inline-start: 1px; padding: 1px 6px 1px 4px;
  border-radius: var(--r-full); background: #fff1c7; color: #8a5a00;
  font: 800 12px var(--font-display); font-variant-numeric: tabular-nums;
}
.hg:has(svg:only-child) { padding: 2px 4px; }
.total.len { animation: total-pop .6s cubic-bezier(.2, 1.5, .4, 1); }
.hg { position: relative; }
.hg.len, .hg.moi { animation: hg-loe 1.6s ease-out; }
.hg.xuong { animation: hg-lac .5s ease-in-out; }
/* ▲N / ▼N bay lên trên chip rồi mờ */
.hg .mui { position: absolute; bottom: calc(100% + 2px); right: -4px; font: 800 11px var(--font-display); font-style: normal; white-space: nowrap; pointer-events: none; animation: mui-bay 2.2s ease-out forwards; text-shadow: 0 1px 0 var(--panel-solid); }
.hg.len .mui { color: #1f9a46; }
.hg.xuong .mui { color: #c2513f; }
@keyframes hg-lac { 25% { transform: translateX(-3px); } 75% { transform: translateX(3px); } }
@keyframes mui-bay { 0% { opacity: 0; transform: translateY(6px); } 15%, 75% { opacity: 1; transform: translateY(0); } 100% { opacity: 0; transform: translateY(-8px); } }
.tia { position: absolute; inset: -3px; border-radius: var(--r-full); pointer-events: none; animation: tia-song 1.3s ease-out 2; }
@keyframes hg-loe { 20%, 60% { background: #ffd84d; transform: scale(1.12); } }
@keyframes tia-song { 0% { box-shadow: 0 0 0 0 rgba(255, 200, 40, .75); } 100% { box-shadow: 0 0 0 14px rgba(255, 200, 40, 0); } }
.nhac-xu {
  /* Căn GIỮA theo viên xu: canh phải thì tràn mép trái màn 390px (đo 19.11.2026). Dưới "+N" bay xuống. */
  position: absolute; top: calc(100% + 30px); left: 50%; translate: -50% 0; z-index: 6; margin: 0;
  width: max-content; max-width: min(280px, 80vw); padding: 8px 12px; border-radius: 14px;
  background: var(--panel-solid); color: var(--fg); border: 2px solid #f0c64a; box-shadow: 0 4px 0 #e2b13a;
  font: 700 13px/1.35 var(--font-body); cursor: pointer;
}
.meo-xu { top: calc(100% + 12px); background: #1d2a5a; color: #fff; border-color: #1d2a5a; box-shadow: 0 8px 18px rgba(0, 0, 0, .25); cursor: default; }
.meo-xu::before {
  content: ''; position: absolute; left: calc(50% - 8px); top: -9px;
  border: 8px solid transparent; border-top: 0; border-bottom-color: #1d2a5a;
}
.meo-xu .ok { display: block; margin-top: 8px; min-height: 30px; padding: 0 14px; border-radius: 10px; font: 800 13px var(--font-body); cursor: pointer; }
.nhac-xu-enter-active { transition: opacity .2s ease, translate .2s ease; transition-delay: .9s; }
.nhac-xu-leave-active { transition: opacity .25s ease; }
.nhac-xu-enter-from { opacity: 0; }
.nhac-xu-leave-to { opacity: 0; }
@media (prefers-reduced-motion: reduce) {
  .total.len, .hg.len, .hg.moi, .hg.xuong, .hg .mui, .tia { animation: none; }
  .nhac-xu-enter-active { transition: none; }
}
/* Máy rất hẹp (320px): nới chỗ cho wordmark bằng cách thu padding/gap,
   không thu chữ thêm nữa — dưới 17px là khó đọc */
@media (max-width: 359px) {
  .topbar { gap: 6px; padding: var(--sp-2); }
  .total { padding: 4px 8px; }
}
/* Máy Android phổ biến 360–400px: hai viên điểm gọn lại một nấc để TÊN game còn
   chỗ (đo: 360px với "15k" + "16/103" thì tên thu tới 72% vẫn không vừa). */
@media (max-width: 400px) {
  .topbar { gap: 6px; }
  .total { padding-inline: 7px 8px; gap: 3px; }
  .dh { padding-inline: 5px 7px; gap: 2px; }
  .total b, .dh b { font-size: calc(var(--text-md) * .88); }
}
.menu-wrap { position: relative; flex-shrink: 0; }
/* Cùng dáng viên điểm nhưng tím: nhìn là biết hai viên, hai thứ khác nhau */
.dh {
  position: relative; flex-shrink: 0; white-space: nowrap;
  display: inline-flex; align-items: center; gap: 4px;
  min-height: 0; min-width: 0; padding: 4px 9px 4px 6px; border: 0; border-radius: var(--r-full);
  background: var(--nhan-nen); color: var(--nhan-chu);
  font: inherit; cursor: pointer;
}
/* Lá bài nhỏ trên viên danh hiệu: mặt lưng xanh viền giấy trắng + sao 3D, nghiêng nhẹ. */
.the-mini {
  position: relative; flex: none; width: 15px; height: 20px; margin-block: -2px; border-radius: 3.5px;
  background: linear-gradient(#3d63c9, #1a3172); border: 1.5px solid #fdfdfb; box-shadow: 0 1.5px 0 rgba(0, 0, 0, .28);
  transform: rotate(-10deg); overflow: hidden;
}
.the-mini i { position: absolute; inset: 3px 1px; background: var(--sao-3d, url('/img/sao-3d.svg')) center / contain no-repeat; }
/* Vệt sáng chéo quét qua mỗi 3,5 giây + lá nhún một nhịp — bắt mắt mà không nhấp nháy liên tục */
.the-mini.dong { animation: the-nhun 3.5s ease-in-out infinite; }
.the-mini.dong::after {
  content: ''; position: absolute; inset: -30% -60%;
  background: linear-gradient(110deg, transparent 42%, rgba(255, 255, 255, .9) 50%, transparent 58%);
  transform: translateX(-70%); animation: the-quet 3.5s ease-in-out infinite;
}
@keyframes the-quet { 0%, 62% { transform: translateX(-70%); } 100% { transform: translateX(70%); } }
@keyframes the-nhun { 0%, 60%, 100% { transform: rotate(-10deg); } 75% { transform: rotate(-4deg) scale(1.12); } }
@media (prefers-reduced-motion: reduce) { .the-mini.dong, .the-mini.dong::after { animation: none; } }
.dh b { font-family: var(--font-display); font-weight: 800; font-variant-numeric: tabular-nums; font-size: var(--text-md); }
/* Viên cao ~30px; vùng chạm phải đủ 44px (NF-07) */
.dh::after { content: ''; position: absolute; inset: -7px -3px; }
.menu-btn { position: relative; }
.menu-btn img { width: 26px; height: 26px; border-radius: 50%; object-fit: cover; }
.menu-btn.in { border-color: var(--accent); }
/* Thả xuống dưới nút, canh phải; z trên bàn thẻ và dưới hộp thoại (20) */
.menu {
  position: absolute; top: calc(100% + 6px); inset-inline-end: 0; z-index: 15;
  min-width: 200px; padding: 6px; border-radius: 14px;
  background: var(--panel-solid); border: 1px solid var(--line);
  box-shadow: 0 14px 40px rgba(0, 0, 0, .28);
  display: grid; gap: 2px;
}
.item {
  display: flex; align-items: center; gap: 10px;
  min-height: 44px; padding: 0 12px; border: 0; border-radius: 10px;
  background: none; color: var(--fg); font: inherit; font-weight: 700; text-align: start;
  cursor: pointer; white-space: nowrap;
}
.menu { min-width: 236px; }
/* Nhãn dài (tiếng Nga "Оформление · Светлый · Тёмный") làm menu nở quá mép trái màn SE (lố 5px, do:ngon-ngu
   18.10.2026): trần bề ngang = màn trừ lề hai bên. */
.menu { max-width: calc(100vw - 24px); }
/* Khung chứa menu chỉ rộng bằng nút ☰ (44px): không có bề ngang riêng thì menu co về min-content và cắt mất phải.
   BỀ NGANG CỐ ĐỊNH (30.11.2026, chủ dự án: "mở menu lần đầu chiều rộng thay đổi chút", vẫn bị sau khi nạp sẵn font): trước dùng
   max-content — chữ/hình nào hiện muộn (font, ảnh) là menu nhích theo. Nay rộng cố định = màn trừ lề, trần 352px (đủ mọi ngôn
   ngữ đã đo 320–430px), nội dung đổi gì khung cũng đứng yên. Trang Cài đặt vẫn khoá đúng bề ngang này (`rongMenu`). */
.menu { width: min(352px, calc(100vw - 24px)); }
/* Khối debug làm menu dài ra: cuộn TRONG menu, không bao giờ lòi khỏi màn */
.menu { max-height: calc(var(--app-h, 100dvh) - 90px); overflow-y: auto; overscroll-behavior: contain; }
.nhom, .cham-debug { touch-action: manipulation; user-select: none; -webkit-user-select: none; }
.nhom-hang { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.nhom-hang .nhom { flex: 1; }
/* Nút vào trang debug: viên nhỏ viền đứt màu đỏ — công cụ soi lỗi, không phải tính năng */
.nut-debug {
  position: relative; margin: 4px 8px 0 0; padding: 2px 8px; min-height: 0; min-width: 0;
  border: 1px dashed var(--bad); border-radius: 999px; background: none; color: var(--bad);
  font: inherit; font-size: 11px; font-weight: 800; cursor: pointer; white-space: nowrap;
}
.nut-debug::after { content: ''; position: absolute; inset: -10px -6px; }
.item.tk { min-height: 52px; }
.item.ho-so { min-height: 52px; }
.item.ho-so .tk-chu { flex: 1; }
.item.ho-so > span.hs-av { flex: none; width: 36px; height: 36px; border-radius: 10px; display: grid; place-items: center; font-size: 20px; line-height: 1;
  background: var(--m); }
.hs-but { flex: none; color: var(--muted); }
.item.ho-so > span.hs-av { position: relative; }
.hs-g { position: absolute; right: -5px; bottom: -4px; width: 16px; height: 16px; border-radius: 50%; display: grid; place-items: center;
  font: 900 10px/1 var(--font-display); font-style: normal; color: #4285f4; background: #fff; box-shadow: 0 1px 2px rgba(0, 0, 0, .3); }
.mb-av { width: 30px; height: 30px; border-radius: 9px; display: grid; place-items: center; font-size: 18px; line-height: 1;
  background: var(--m); }
/* NỔI KHỐI (11.11.2026): dòng BẤM ĐƯỢC của menu (tài khoản, cài app, luật chơi) là phím thạch
   trắng; dòng cài đặt có công tắc/nấc giữ nền phẳng — chính công tắc/nấc đã nổi khối. */
.item.thach { border-radius: 14px; margin: 2px 0 6px; }
.ba-ht { flex: none !important; display: inline-flex; }
.ba-ht i { width: 26px; height: 26px; margin-inline-start: -7px; border-radius: 50%; background: #1a1a4a center / 118% no-repeat; box-shadow: 0 0 0 2px var(--panel-solid, #fff); }
.ba-ht i.th { background: var(--ht-sao-tho) center / 120% no-repeat, linear-gradient(#030719, #153a8c); }
.ba-ht i.ad { background: var(--ht-anh-dao); background-size: 64%, cover; background-position: center; background-repeat: no-repeat; }
.item.nut-nen { width: 100%; border: 0; background: none; color: inherit; cursor: pointer; text-align: start; }
.vm-nho { flex: none; color: #d99a00; }
.kiem-cn .kq-cn { margin-inline-start: auto; font-size: 12px; font-weight: 700; opacity: .7; white-space: nowrap; font-variant-numeric: tabular-nums; }
.kiem-cn .kq-cn.moiNhat { color: #15803d; opacity: 1; }
.kiem-cn .cham { display: inline-flex; gap: 3px; }
.kiem-cn .cham i { width: 5px; height: 5px; border-radius: 50%; background: currentColor; animation: cham-nhay 1s ease-in-out infinite; }
.kiem-cn .cham i:nth-child(2) { animation-delay: .15s; } .kiem-cn .cham i:nth-child(3) { animation-delay: .3s; }
@keyframes cham-nhay { 50% { opacity: .25; } }
@media (prefers-reduced-motion: reduce) { .kiem-cn .cham i { animation: none; } }
.tk-chu { display: flex; flex-direction: column; line-height: 1.2; min-width: 0; }
.tk-chu small { font-weight: 600; font-size: 12px; color: var(--muted); }
.nhom { margin: 6px 12px 2px; font-size: 11px; font-weight: 800; letter-spacing: .1em; text-transform: uppercase; color: var(--muted); }
.ke { border: 0; border-top: 1px solid var(--line); margin: 4px 6px; }
.item > span:not(.nac):not(.tk-chu):not(.hs-av) { flex: 1; }
/* Công tắc: đổi màu TỨC THÌ (luật thiết kế: trạng thái chọn không transition màu) */
.sw { position: relative; flex: 0 0 auto; width: 38px; height: 22px; border-radius: 999px; background: var(--line); }
.sw::after { content: ''; position: absolute; top: 3px; left: 3px; width: 16px; height: 16px; border-radius: 50%; background: #fff; box-shadow: 0 1px 3px rgba(0, 0, 0, .3); }
.sw.bat { background: var(--nhan-nen); }
.sw.bat::after { left: 19px; }
.item.am { cursor: default; }
.chon-nn {
  display: inline-flex; align-items: center; gap: 4px; max-width: 150px; min-height: 36px; padding: 0 8px 0 12px;
  border: 1px solid var(--line); border-radius: 999px; background: var(--panel-soft); color: var(--fg);
  font: inherit; font-size: 13px; font-weight: 800; cursor: pointer;
}
.chon-nn span { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.nn-phu { position: absolute; inset: 0; z-index: 20; background: rgba(6, 9, 18, .3); }
.nn-hop {
  position: absolute; padding: 14px 14px 16px; border-radius: 22px;
  background: var(--panel-solid); color: var(--fg); box-shadow: var(--elev-3);
}
.nn-dau { display: flex; align-items: center; gap: 8px; margin-bottom: 12px; font-size: 18px; font-weight: 800; }
.nn-dau > span { flex: 1; }
.nn-dong {
  position: relative; display: grid; place-items: center; width: 38px; height: 38px; padding: 0;
  border: 1px solid var(--line); border-radius: 50%; background: var(--panel-soft); color: var(--fg); cursor: pointer;
}
.nn-dong::after { content: ''; position: absolute; inset: -4px; }
.bang-nn { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 6px; }
.o-nn {
  min-height: 46px; padding: 3px 4px; border: 1px solid var(--line); border-radius: 14px;
  background: var(--panel-soft); color: var(--fg); font: inherit; font-size: 13px; font-weight: 800;
  /* chỉ xuống dòng ở KHOẢNG TRẮNG — bẻ giữa từ ra "Françai-s" (đã chụp thấy) */
  line-height: 1.15; text-align: center; overflow-wrap: normal; word-break: keep-all; hyphens: none; cursor: pointer;
}
.o-nn[aria-checked='true'] { background: var(--chon-nen); color: var(--chon-chu); border-color: transparent; }
.o-khoa { position: absolute; top: 3px; right: 3px; color: var(--gold); }
.bao-plus { margin: -2px 10px 8px; font-size: 12px; font-weight: 800; color: var(--accent); text-align: center; }
.nac { display: inline-flex; border: 1px solid var(--line); border-radius: 999px; overflow: hidden; flex: 0 0 auto; }
.nac button {
  position: relative; min-height: 30px; min-width: 38px; padding: 0 8px; border: 0; background: transparent;
  color: var(--muted); font: inherit; font-size: 12px; font-weight: 800; cursor: pointer;
}
.nac button::after { content: ''; position: absolute; inset: -7px 0; }
/* Máy hẹp (Android 360px) + nhãn dài (tiếng Nga): nút chọn co đệm, không để khung menu cắt mất nút cuối */
@media (max-width: 380px) {
  .item.am { gap: 8px; }
  .nac { flex: 0 1 auto; min-width: 0; }
  .nac button { padding: 0 5px; min-width: 30px; white-space: nowrap; }
}
/*
 * MENU KHÔNG BAO GIỜ CUỘN NGANG (rà 15 ngôn ngữ × 320–430px, 29.11.2026): "Reportar un problema / Sugerencia" (es) và
 * "Оформление" + ba nút (ru) rộng hơn trần menu (100vw − 24px) → cả menu cuộn ngang, mép phải bị cắt. Cột lưới không nở
 * theo chữ; nhãn Báo lỗi được xuống dòng; nhãn Giao diện nhường chỗ cho nút chọn (thiếu thì "…").
 */
.mat { grid-template-columns: minmax(0, 1fr); }
.nut-dg { text-decoration: none; color: inherit; }
.nut-dg .sao-dg { color: #f5b301; fill: #f5c518; }
.nut-bl > span { flex: 1; min-width: 0; white-space: normal; line-height: 1.2; padding-block: 6px; }
.item.am > .cham-debug { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; }
.nac button[aria-checked='true'] { background: var(--nhan-nen); color: var(--nhan-chu); }
.nac button.bai { font-size: 15px; }
.bai-dang { flex: none !important; display: inline-flex; align-items: center; color: var(--muted); font: 800 13px/1 var(--font-body); }
.item.nhac .ds-nhac button.bai { min-width: 34px; padding: 0 6px; }
.item.nhac > span:not(.nac) { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.item img { width: 22px; height: 22px; border-radius: 50%; object-fit: cover; }
@media (hover: hover) { .item:hover { background: color-mix(in srgb, var(--accent) 12%, transparent); } }
.item:active { background: color-mix(in srgb, var(--accent) 18%, transparent); }

/* ---------- CÀI ĐẶT TRONG MENU (24.11.2026) ---------- */
.mat { display: grid; gap: 2px; min-width: 0; }
/* Trang con cùng bề ngang trang chính: menu không co giật khi trượt qua lại */
.menu-cd { min-width: 268px; }
.cd-pm-nhom { display: flex; align-items: center; gap: 5px; margin: 6px 4px 0 !important; color: #c9820a !important; }
:global([data-theme='dark'] .cd-pm-nhom) { color: #ffd166 !important; }
.cd-pm { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; padding: 2px 2px 4px; }
.cd-pm-o { display: flex; flex-direction: column; align-items: center; gap: 2px; min-width: 0; padding: 8px 3px 7px; border-radius: 14px; color: inherit; cursor: pointer; }
.cd-pm-o b { font: 800 12.5px/1.15 var(--font-body); }
.cd-pm-o small { max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font: 700 11px/1.15 var(--font-body); color: var(--muted); }
.cd-dau { display: flex; align-items: center; gap: 6px; margin: 2px 4px 2px 2px; }
.cd-dau .nhom { margin: 0; }
.cd-lui {
  position: relative; display: grid; place-items: center; width: 32px; height: 32px; min-height: 0; min-width: 0; padding: 0;
  border-radius: 11px; color: var(--fg); cursor: pointer;
}
.cd-lui::after { content: ''; position: absolute; inset: -6px; }
/* Nhãn công tắc được XUỐNG DÒNG (25.11.2026, ảnh chủ dự án: "Hiện tôi trên bảng xếp hạng" dài hơn khung → cả trang Cài đặt
   phải cuộn ngang, công tắc bị cắt mép). `.item` mặc định nowrap; ở đây chữ nhường chỗ, công tắc giữ nguyên cỡ. */
.cd-mat .item.cong-tac > span:not(.tk-chu) { flex: 1; min-width: 0; white-space: normal; line-height: 1.25; }
.cd-mat .item.cong-tac { padding-block: 8px; }
.cd-mat .item.cong-tac > .sw, .cd-mat .item.cong-tac > svg { flex: none; }
.cd-mat .tk-chu { flex: 1; }
.cd-mat .tk-chu small { white-space: normal; }
/* Dòng công tắc CÓ chữ phụ (`.tk-chu`: Báo phòng mới, Nhắc giờ vàng) — chữ chính `<b>` thừa hưởng nowrap của `.item`:
   tiếng Anh "Golden Hour reminder (8 PM)" đẩy cả trang Cài đặt rộng hơn menu → công tắc, Premium, số bản bị cắt mép phải
   (ảnh chủ dự án 29.11.2026). Cho xuống dòng, và cột lưới của trang không bao giờ nở theo chữ. */
.cd-mat .tk-chu b { white-space: normal; }
.cd-mat { grid-template-columns: minmax(0, 1fr); }
.cd-mat .tk-chu small.loi { color: var(--bad); }
/* Hàng cuối: Luật chơi | Cập nhật chia đôi; web không có nút Cập nhật thì Luật chơi chiếm cả hàng */
/* contain: inline-size — chữ trên nút (Cập nhật → Đang kiểm tra → Không có bản mới) KHÔNG được đổi bề ngang menu:
   menu rộng theo max-content nên đổi chữ là cả khung nhảy (chủ dự án báo 24.11.2026). Chữ dài quá thì "…". */
.hang-cuoi { contain: inline-size; }
.hang-cuoi { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); gap: 8px; }
.hang-cuoi .item { min-width: 0; padding: 0 10px; gap: 8px; }
.hang-cuoi .item > span:not(.bong-cn) { min-width: 0; overflow: hidden; text-overflow: ellipsis; }
.nut-cn { position: relative; }
.nut-cn.dang svg { animation: cn-quay .8s linear infinite; }
.bong-cn {
  position: absolute; inset-inline-end: 0; bottom: calc(100% + 8px); z-index: 2; display: inline-flex; align-items: center; gap: 5px;
  width: max-content; max-width: 250px; padding: 7px 11px; border-radius: 12px; white-space: normal;
  background: #1d2a5a; color: #fff; font-size: 13px; font-weight: 800; line-height: 1.25; box-shadow: 0 6px 16px rgba(0, 0, 0, .25);
  pointer-events: none; animation: bong-hien .18s ease-out;
}
.bong-cn::after { content: ''; position: absolute; right: 22px; top: 100%; border: 7px solid transparent; border-bottom: 0; border-top-color: #1d2a5a; }
.bong-cn.moiNhat svg { color: #5fd27f; }
:global([data-theme='dark'] .bong-cn) { background: #eef0fc; color: #1d2a5a; }
:global([data-theme='dark'] .bong-cn::after) { border-top-color: #eef0fc; }
:global([data-theme='dark'] .bong-cn.moiNhat svg) { color: #15803d; }
@keyframes bong-hien { from { opacity: 0; transform: translateY(4px); } }
@keyframes cn-quay { to { transform: rotate(360deg); } }
.cham-do, .menu-btn .cham-do {
  position: absolute; top: -3px; right: -3px; width: 12px; height: 12px; border-radius: 50%;
  background: #ef3b4a; border: 2px solid var(--panel-solid); pointer-events: none;
}
/* Trượt ngang: vào trang con từ phải, về menu từ trái */
.cd-vao-enter-active, .cd-vao-leave-active, .cd-ra-enter-active, .cd-ra-leave-active { transition: opacity .12s ease, transform .12s ease; }
.cd-vao-enter-from, .cd-ra-leave-to { opacity: 0; transform: translateX(24px); }
.cd-vao-leave-to, .cd-ra-enter-from { opacity: 0; transform: translateX(-24px); }
@media (prefers-reduced-motion: reduce) {
  .nut-cn.dang svg { animation: none; }
  .cd-vao-enter-active, .cd-vao-leave-active, .cd-ra-enter-active, .cd-ra-leave-active { transition: none; }
}
.kq-ban { margin-inline-start: auto; font-size: 12px; font-weight: 700; color: var(--muted); font-variant-numeric: tabular-nums; }
.item:disabled { opacity: .6; cursor: default; }
.tu-bat { margin-inline-start: 6px; padding: 1px 7px; border-radius: 99px; background: #22b35e; color: #fff; font-style: normal; font-size: 10.5px; font-weight: 800; white-space: nowrap; vertical-align: 2px; }
</style>
