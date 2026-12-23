<script setup lang="ts">
import { maPhongDangDo } from '@/lib/phien-online';
import { LoaderCircle } from 'lucide-vue-next';
import { boEmojiVeMacDinh } from '@/lib/emoji';
import { skinVeMacDinh } from '@/lib/skin';
import { datPingSo } from '@/lib/ping-so';
import { MemoryGame, presetConfig, configFromOptions, isDraw, CAMPAIGN_LEVELS, LEVEL_KEYS, MAN_THAN_THOAI } from '@mm/engine';
import ThanThoaiDialog from './components/ThanThoaiDialog.vue';
import { datKetQuaPhat, phatVan } from './lib/xem-van';
import { bacSoDu, baoTaiXong, batPhanTich, doiCaiDat, moChucNang, suKien, thamSoVanDau } from '@/lib/phan-tich';
import { BOARD_SIZES, BOT_SPECS, OPTION_KEYS, Rng, THACH, campaignSpec, phiMoiNguoi, laManChot, xoayNguoiDau } from '@mm/engine';
import type { BoardOptions, BotLevel, GameConfig, Mode, PlayerInit } from '@mm/engine';
import { computed, defineAsyncComponent, nextTick, onMounted, onUnmounted, ref, watch, watchEffect } from 'vue';
import KetCucFx from './components/KetCucFx.vue';
import ConfirmDialog from './components/ConfirmDialog.vue';
import GameScreen from './components/GameScreen.vue';
import MenuScreen from './components/MenuScreen.vue';
import ThanhTrai, { type MucTrai } from './components/ThanhTrai.vue';
import SidebarPhai from './components/SidebarPhai.vue';
import { laMay, laMayGon } from '@/lib/giao-dien-may';
const OnlineScreen = defineAsyncComponent(() => import('./components/OnlineScreen.vue'));
import ResultDialog from './components/ResultDialog.vue';
const RulesDialog = defineAsyncComponent(() => import('./components/RulesDialog.vue'));
const DebugDialog = defineAsyncComponent(() => import('./components/DebugDialog.vue'));
import { MUA_THE_MO } from './lib/mua-the';
const MuaThe = defineAsyncComponent(() => import('./components/MuaThe.vue'));
const TimThe = defineAsyncComponent(() => import('./components/TimThe.vue'));
import { manTim, moToiTim } from './lib/chien-dich-tim';
import { TIM_THE_MO, cheDoGa, dangTimOnline, docChon, luuChon, type TimTheChon, type TimTheKetVan } from './lib/tim-the';
const SoTriNho = defineAsyncComponent(() => import('./components/SoTriNho.vue'));
const ThuThachNgay = defineAsyncComponent(() => import('./components/ThuThachNgay.vue'));
const ThachDau = defineAsyncComponent(() => import('./components/ThachDau.vue'));
const ThachMoi = defineAsyncComponent(() => import('./components/ThachMoi.vue'));
const ThachBao = defineAsyncComponent(() => import('./components/ThachBao.vue'));
const ThachGui = defineAsyncComponent(() => import('./components/ThachGui.vue'));
const LichSuVan = defineAsyncComponent(() => import('./components/LichSuVan.vue'));
const XemLaiVan = defineAsyncComponent(() => import('./components/XemLaiVan.vue'));
const ThachLink = defineAsyncComponent(() => import('./components/ThachLink.vue'));
import type { KetThachHien } from './components/ThachDau.vue';
import * as thdLib from './lib/thach-dau';
import { thachMo } from './lib/thach-dau';
import { coGioiHan, phatLaiThach, xuTaiMoc, capTaiMoc, type TienDoBanGhi } from '@mm/engine';
import * as thuThach from './lib/thu-thach-ngay';
import { dongBoHen } from './lib/nhac-luot';
import { bayGio, dongBoGio } from './lib/gio-may-chu';
// Bậc trí nhớ cho Thử thách hàng ngày: chỉ số chính thức → điểm tạm → Đồng (01.12.2026, chủ dự án: tự xếp, không cho chọn)
thuThach.datLayBac(() => { const c = chiSoHomNay(); return c.bac ?? c.bacTho ?? 0; });
thuThach.datLaySoXu(() => store.totalScore());   // thưởng Thử thách = 2% số xu (02.12.2026)
const BangPremium = defineAsyncComponent(() => import('./components/BangPremium.vue'));
import LaRoi from './components/LaRoi.vue';
const ChonHinhNen = defineAsyncComponent(() => import('./components/ChonHinhNen.vue'));
const ChonNhac = defineAsyncComponent(() => import('./components/ChonNhac.vue'));
const ChonHuyHieu = defineAsyncComponent(() => import('./components/ChonHuyHieu.vue'));
import GhepPremiumFx from './components/GhepPremiumFx.vue';
import { bocLungVan } from './lib/lung-la';
import { canhNgauNhien, doiCanhNgauNhien } from './lib/canh';
import { denGioDoi, duNhipCanhSauVan, ghiMocCanh, ghiMocDoi } from './lib/ngau-nhien';
import { tenBaiNhac } from './lib/ten-bai-nhac';
import { boVuaThang, ghiKhoanhKhac, ghiVuaThang, hopDanhGia, thuXinDanhGia } from './lib/xin-danh-gia';
import HopDanhGia from './components/HopDanhGia.vue';
import HopQua from './components/HopQua.vue';
import NvXongPopup from './components/NvXongPopup.vue';
import { lamMoiNv, tuNhanNv } from './lib/nhiem-vu-online';
import { kiemQua, quaCho } from './lib/qua';
import TruocVan from './components/TruocVan.vue';
import { thongTinTruocVan, type NguCanhTruocVan, type ThongTinTruocVan } from './lib/truoc-van';
import { lanX2, nenHoiNhac, vuaThang as vuaThangGv } from './lib/gio-vang';
import { coChuong, gioVangBat, khaiLaiDanhTinh, moThachTuTb, thachTbDen } from './lib/thong-bao';
const HoiNhacGioVang = defineAsyncComponent(() => import('./components/HoiNhacGioVang.vue'));
const MatKhauDebug = defineAsyncComponent(() => import('./components/MatKhauDebug.vue'));
import SaoBang from './components/SaoBang.vue';
import { dangDebug } from './lib/debug';
import { canh } from './lib/canh';
const HoSoDialog = defineAsyncComponent(() => import('./components/HoSoDialog.vue'));
import { laCong } from './lib/nen-fb';
import { baoGameplay, cg, laCrazy, phongDuocMoi, taoPhongNgay } from './lib/crazy';
import { baoNoi } from './lib/dai-bao';
import { num } from './lib/format';
import DaiBao from './components/DaiBao.vue';
const BaoLoiDialog = defineAsyncComponent(() => import('./components/BaoLoiDialog.vue'));
import { ghiManGanNhat, type NoiBl } from './lib/bao-loi';
import { ghiThuong, guiHoSo, tieuXu } from '@/lib/taikhoan';
import { canMoChao, hoSo, mauTaiMay, tenToi } from '@/lib/ho-so';
import { laTenTuSinh } from '@/lib/ten-goc';
import { chiSoHomNay, ghiVanTriNho, hienTriNho, vuaDoi } from './lib/tri-nho';
const CaiAppDialog = defineAsyncComponent(() => import('./components/CaiAppDialog.vue'));
import { hienCai, moCai } from './lib/cai-app';
import { opManHinh, opTen } from './lib/openpanel';
import { guiHoSoOp } from './lib/op-ho-so';
import type { XemFx } from './components/DebugMenu.vue';
import type OnlineScreenT from './components/OnlineScreen.vue';
import type MuaTheT from './components/MuaThe.vue';
import type TimTheT from './components/TimThe.vue';
import { useBackCloser } from '@/composables/useBackGuard';
import { ghiQuery, urlApp } from '@/lib/appUrl';
import { laApp } from '@/lib/native';
import { giuSang } from '@/lib/giu-sang';
import { ngonNgu, t, td, tTen } from '@/lib/i18n';
import { ganTenNeuChua } from '@/lib/ten-ngau-nhien';
import IconDefs from './components/IconDefs.vue';
/*
 * BẢNG ĐO chỉ nạp khi có `?debug=1` — `defineAsyncComponent` nên người chơi
 * thường không tải một byte nào của nó. Nó bọc `window.WebSocket` để biết gói
 * tin về lúc nào, nên KHÔNG được mount ngoài lúc đang soi lỗi.
 */
const DoNhip = defineAsyncComponent(() => import('./components/DoNhip.vue'));
/**
 * Bật bằng nút trong bảng hướng dẫn (nhớ trong localStorage) HOẶC bằng `?debug=1`
 * cho một lần. `?debug=1` cũng GHI vào bản lưu, để mở link một lần rồi chơi tiếp
 * mấy ván sau vẫn còn số đo — lỗi cần soi thường không xuất hiện ở ván đầu.
 */
/* MẬT KHẨU (25.11.2026): BẬT debug — 7 chạm hay `?debug=1` — đều phải qua MatKhauDebug; máy đã bật từ trước thì giữ. */
const debug = ref(!!store.prefs().debug);
const hoiMkDebug = ref(!debug.value && new URLSearchParams(location.search).get('debug') === '1');
function xinDebug(v: boolean): void { if (v) { if (!debug.value) hoiMkDebug.value = true; } else debug.value = false; }
// Skin khác Kẹo chỉ dành cho debug: debug tắt là về Kẹo, trừ lượt mở có `?skin=` (công cụ đo, chụp store)
const coSkinUrl = new URLSearchParams(location.search).has('skin');
watch(debug, (v) => {
  store.savePrefs({ debug: v });
  dangDebug.value = v;
  // Nút viền đều (`data-nut-deu`) + lá tranh (`data-la-tranh`, mặt lưng tràn lá) đã MỞ CHO MỌI NGƯỜI 05.12.2026 — gắn sẵn ở
  // index.html cho khung đầu, không bật/tắt ở đây. Báo vào trận mới (BaoVaoTran.vue) vẫn CHỈ DEBUG (dangDebug).
  if (!v) { boEmojiVeMacDinh(); datPingSo(false); if (!coSkinUrl) skinVeMacDinh(); }
}, { immediate: true });
/** Bảng đo nhịp: công tắc riêng trong khu debug, mặc định tắt. */
const doNhip = ref(!!store.prefs().doNhip);
watch(doNhip, (v) => store.savePrefs({ doNhip: v }));
import TopBar from './components/TopBar.vue';
import LoiMoi from './components/LoiMoi.vue';
const ThiDau = defineAsyncComponent(() => import('./components/ThiDau.vue'));
import { baoLaiTk, batDauSanh, buocMenu, choiMotMinh, dangChoiOffline, phongChiMay, datLayTk, hoatDong, nhanMoi, thachCho, trongPhongOnline, type HoatDong, type ThachDau } from './lib/sanh';
import { goiDangCo } from './lib/premium';
import { docKieu } from './lib/tim-the';
import { tongSaoTim } from './lib/chien-dich-tim';
import { tdTran } from './lib/thidau';
import IconBay from './components/IconBay.vue';
import MayTroi from './components/MayTroi.vue';
import VatDong from './components/VatDong.vue';
import { BOT_ID, laBot, maBot, useGameSession } from './composables/useGameSession';
import {
  ACHIEVEMENTS, dhAn, dsHien, byId, daCo, dangKhoe, earned, earnedTim, vuaMo, goiY as chonGoiY, levelChoCells, moKhoa, napLaiDaCo, thongKeHienTai, xetThongKe,
  type Achievement
} from './lib/achievements';
const DanhHieuDialog = defineAsyncComponent(() => import('./components/DanhHieuDialog.vue'));
import MoKhoaFx from './components/MoKhoaFx.vue';
import { HIEN_BANG_MS, chonCanh } from './lib/ketcuc-fx';
import { DEFAULT_OPTIONS } from '@mm/engine';
const TaiKhoanDialog = defineAsyncComponent(() => import('./components/TaiKhoanDialog.vue'));
import type { PhaKyLuc } from '@/lib/taikhoan';
import { nguoiDangXem } from './lib/xem-nguoi';
const XemNguoiHop = defineAsyncComponent(() => import('./components/XemNguoiHop.vue'));
const BangXepHang = defineAsyncComponent(() => import('./components/BangXepHang.vue'));
import { me as taiKhoanMe, san as taiKhoanSan, taiKhoan } from './lib/taikhoan';
import { sfx } from './lib/audio';
import { rung } from './lib/rung';
import { nhac, BAI_NHAC, BAI_PREMIUM, baiChoiDuoc, laBaiNhac, type BaiNhac } from './lib/nhac';
import { useViewportLock } from './composables/useViewportLock';
import { diemVuaCong, ngayMay, store, type SoundLevel } from './lib/storage';
import { loadThemes, type CardTheme } from './lib/themes';
import { batChiNutPremium, choiDuoc, daMuaPremium, hienPremium, hienVienPremium, kiemHetHanTang, ngayConLai, tangTuDong, yeuCauPremium, type NoiMoPremium } from './lib/premium';

const prefs = store.prefs();
/*
 * NỀN SÁNG/TỐI của skin Neon (skin khác mang bảng màu riêng): mặc định THEO HỆ
 * ĐIỀU HÀNH (chủ dự án 16.10.2026), đổi được thành Sáng/Tối cố định. Bản lưu cũ
 * chỉ có `dark`: ai đã bật nền tối thì giữ Tối, còn lại (mặc định cũ) về Tự động.
 */
const nen = ref<'tu' | 'sang' | 'toi'>(prefs.nen ?? (prefs.dark ? 'toi' : 'tu'));
const mqToi = typeof matchMedia === 'function' ? matchMedia('(prefers-color-scheme: dark)') : null;
const heToi = ref(!!mqToi?.matches);
mqToi?.addEventListener?.('change', (e) => { heToi.value = e.matches; });
const dark = computed(() => nen.value === 'toi' || (nen.value === 'tu' && heToi.value));
const soundLevel = ref<SoundLevel>(prefs.soundLevel);
/** Rung khi ghép thẻ — công tắc riêng cạnh âm thanh trong menu (lib/rung.ts). */
// Công tắc rung TRỞ LẠI (chủ dự án 17.10.2026, trước đó bỏ 14.10.2026). Bản lưu cũ
// `prefs.rung = false` từ thời đó cũng là lựa chọn thật của người chơi nên vẫn đọc.
const rungBat = ref(prefs.rung !== false);
watch(rungBat, (v) => { rung.bat = v; store.savePrefs({ rung: v }); }, { immediate: true });
/** Nhạc nền (lib/nhac.ts): menu vui, trong ván chậm và thưa. Tắt âm thanh là tắt luôn. */
const nhacBat = ref(prefs.nhac !== false);
/** Bài đang chọn. Bài premium mà gói chưa mua/hết hạn thì phát bài mặc định (`baiThat`)
 *  — vẫn giữ lựa chọn, mua lại là về đúng bài cũ. */
const baiNhac = ref<BaiNhac>(laBaiNhac(prefs.baiNhac) ? prefs.baiNhac : 'keo');
const baiThat = computed<BaiNhac>(() => (baiChoiDuoc(baiNhac.value) ? baiNhac.value : 'keo'));
/*
 * NHẠC NGẪU NHIÊN (26.11.2026, chủ dự án: "có thêm mục ngẫu nhiên… chúng ta sẽ đổi ngẫu nhiên"): bật thì khoảng 30 phút một
 * lần (nhịp chung với hình nền — `doiNgauNhienNeuDenGio` bên dưới) đổi sang một bài KHÁC trong các bài chơi được (bài Premium chỉ khi đã có Premium).
 * Chọn tay một bài hoặc Tắt là thôi ngẫu nhiên.
 */
// MẶC ĐỊNH BẬT (chủ dự án 26.11.2026: "settings mặc định là để ngẫu nhiên… về chủ đề và âm thanh"): máy chưa từng đụng mục
// này (`undefined`) thì ngẫu nhiên — trừ khi đang lưu một bài KHÁC bài mặc định, tức người chơi đã tự chọn bài từ trước.
const nhacNgauNhien = ref(prefs.nhacNgauNhien ?? (!laBaiNhac(prefs.baiNhac) || prefs.baiNhac === 'keo'));
function doiNhacNgauNhien(): void {
  if (!nhacNgauNhien.value || !nhacBat.value) return;
  const ung = BAI_NHAC.filter((b) => baiChoiDuoc(b) && b !== baiNhac.value);
  if (ung.length) baiNhac.value = ung[Math.floor(Math.random() * ung.length)]!;
}
function datNhac(v: 'off' | 'nn' | BaiNhac): void {
  if (v === 'off') { nhacBat.value = false; nhacNgauNhien.value = false; return; }
  nhacBat.value = true;
  if (v === 'nn') { nhacNgauNhien.value = true; doiNhacNgauNhien(); ghiMocDoi(); return; }   // 30 phút tính từ lúc bật
  nhacNgauNhien.value = false; baiNhac.value = v;
}
/*
 * VỪA CÓ PREMIUM → NHẠC NỀN NGẪU NHIÊN NGAY (28.11.2026, chủ dự án đồng ý — cùng cách hình nền ở lib/canh.ts): bật Ngẫu nhiên +
 * chuyển ngay sang một bài PREMIUM, để người chơi nghe quyền lợi mới luôn. Đang TẮT nhạc thì tôn trọng, không tự bật lại.
 */
watch(daMuaPremium, (co) => {
  if (!co || !nhacBat.value) return;
  nhacNgauNhien.value = true;
  const ung = BAI_NHAC.filter((b) => BAI_PREMIUM.has(b) && baiChoiDuoc(b) && b !== baiNhac.value);
  if (ung.length) baiNhac.value = ung[Math.floor(Math.random() * ung.length)]!;
  ghiMocDoi();
});
/** Độ to của từng mức. Loa điện thoại ở sát tai nên 3,5 (mức thử trên loa máy
 *  tính) là quá to; 2,6 nghe rõ mà không giật mình, "nhỏ" thì đủ để biết mình
 *  vừa bấm gì trong phòng yên tĩnh. */
const SOUND_GAIN: Record<SoundLevel, number> = { off: 0, low: 1, high: 2.6 };
/** Nút chạy con thoi tắt → nhỏ → to rồi to → nhỏ → tắt: không bao giờ nhảy
 *  thẳng từ to sang tắt, nên bấm quá tay vẫn còn nghe được. */
const soundUp = ref(true);
function cycleSound(): void {
  const cur = soundLevel.value;
  if (cur === 'low') soundLevel.value = soundUp.value ? 'high' : 'off';
  else {
    soundLevel.value = 'low';
    soundUp.value = cur === 'off';   // vừa ở tắt thì đi lên, vừa ở to thì đi xuống
  }
  // Áp mức MỚI trước khi phát, không thì tiếng xác nhận vẫn ở mức cũ
  applySound();
  sfx.select();   // mức tắt thì im — chính nó cũng là phản hồi
}

function applySound(): void {
  // CrazyGames tắt tiếng (lib/crazy.ts) đè lên nút âm thanh trong game — yêu cầu Full Launch
  sfx.enabled = soundLevel.value !== 'off' && !cg.muteAudio;
  if (soundLevel.value !== 'off') sfx.volume = SOUND_GAIN[soundLevel.value];
}
const mode = ref<Mode>(prefs.mode);
/** Tuỳ chọn bàn chơi — chỉ dùng cho "chơi nhanh"; Chiến dịch có luật riêng
 *  từng màn nên KHÔNG đi qua đây. */
const options = ref<BoardOptions>(prefs.options);
const level = ref(Math.min(LEVEL_KEYS, Math.max(1, prefs.level)));
const themeIds = ref<string[]>(prefs.themes);
const playerCount = ref(prefs.playerCount);
/** Đấu với máy: mức của máy, null là không đấu máy. KHÔNG lưu vào prefs — mở
 *  app lên phải là trang chủ bình thường, không tự nhảy vào ván đấu máy. */
const botLevel = ref<BotLevel | null>(null);
/** MÁY CHƠI CÙNG ở ván nhiều người chung máy: chỗ i (0..3) là máy mức nào, null = người.
 *  Chỗ 0 luôn là người. Không lưu prefs — như botLevel. */
const mayCung = ref<(BotLevel | null)[]>([]);
/** Mã người chơi → mức, cho session. Đấu máy: `{ bot }`; nhiều người: bot, bot2, bot3 theo thứ tự chỗ. */
function banDoMay(): Record<string, BotLevel> {
  if (botLevel.value) return { [BOT_ID]: botLevel.value };
  if (playerCount.value < 2) return {};
  const ra: Record<string, BotLevel> = {};
  let k = 0;
  for (let i = 1; i < playerCount.value; i++) {
    const l = mayCung.value[i];
    if (l) ra[maBot(k++)] = l;
  }
  return ra;
}
/**
 * Số đếm "tiến độ vừa đổi". Cần vì store đọc localStorage — computed nào gọi
 * store.unlockedLevel() không có phụ thuộc phản ứng nào, sẽ nhớ mãi giá trị cũ.
 * KHÔNG dùng totalScore làm mốc: ván đấu Bot dễ không cộng điểm, gán lại cùng
 * một số thì Vue không coi là thay đổi.
 */
const progressRev = ref(0);
const totalScore = ref(store.totalScore());
// Xu vừa được cộng ở BẤT KỲ đâu (kể cả ván online, cộng trong useOnlineRoom) → đọc lại tổng ngay, không chờ về trang chủ
watch(diemVuaCong, () => { totalScore.value = store.totalScore(); });

const themes = ref<CardTheme[]>([]);
/** 'mua-the' = chế độ thẻ rơi (components/MuaThe.vue) — ô ngang ở trang chủ + trang Debug; `?mua=1` trên URL. */
/** 'tim-the' = Tìm Thẻ (components/TimThe.vue, 26.11.2026) — bước Thể loại + trang Debug; `?tim=1` trên URL. */
const screen = ref<'menu' | 'game' | 'online' | 'mua-the' | 'tim-the'>('menu');
const muaTheRef = ref<InstanceType<typeof MuaTheT> | null>(null);
const timTheRef = ref<InstanceType<typeof TimTheT> | null>(null);
/** Màn Chiến dịch Tìm Thẻ đang chơi (lib/chien-dich-tim); null = Tìm Thẻ thường (Chơi nhanh / Đấu máy / danh hiệu). */
const timMan = ref<number | null>(null);
watch(screen, (sc) => { if (sc !== 'tim-the') timMan.value = null; });
function vaoManTim(id: number): void { timMan.value = id; nhoBuocTruoc(); screen.value = 'tim-the'; }
/** Màn chơi RIÊNG ngoài bàn ghép cặp (Mưa Thẻ, Tìm Thẻ): cùng cách dừng / hỏi / thoát — một chỗ cho mọi lối. */
const laManRieng = (sc: string = screen.value): boolean => sc === 'mua-the' || sc === 'tim-the';
/** Đang ở BÀN CHƠI (ván offline, Mưa/Tìm Thẻ, bàn online đang chơi / xem / vừa xong) — nền thôi bay icon, thôi rơi lá. */
const dangChoiNen = computed(() => screen.value === 'game' || laManRieng() || dangTimOnline.value
  // `xemvan` = đang xem ván chơi một mình của người khác (XemVanSolo, 02.12.2026) — cũng là bàn chơi: thôi lá rơi Hoa anh đào
  || (screen.value === 'online' && ['playing', 'ended', 'xem', 'xemvan'].includes(String(hoatDong.value.o ?? ''))));
const manRieng = (): { dangDo: () => boolean; tamDung: () => void; veLai: () => void } | null =>
  screen.value === 'mua-the' ? muaTheRef.value : screen.value === 'tim-the' ? timTheRef.value : null;
const onlineRef = ref<InstanceType<typeof OnlineScreenT> | null>(null);
/**
 * VÁN ĐANG CHẠY (chưa có kết quả) — TopBar chỉ hoãn hỏi/diễn THỨ HẠNG trong lúc này. Hết ván (bảng kết quả đang hiện) là hỏi
 * hạng và cập nhật luôn, không chờ về trang chủ như trước (23.11.2026). Mưa Thẻ giữ cách cũ (không có cờ "đã xong" để đọc).
 */
const vanDangChay = computed(() => (screen.value === 'game' && !session.summary.value)
  || (screen.value === 'online' && !!onlineRef.value?.dangChoi)
  || laManRieng());
/** Đang trong VÁN (offline hoặc online đang chơi) — nhạc nền nhỏ dần rồi tắt (16.10.2026). */
// Đang XEM ván người khác (XemVanSolo) cũng là trong ván: tắt nhạc nền như khi xem phòng online (02.12.2026)
const trongVan = computed(() => screen.value === 'game' || laManRieng() || (screen.value === 'online' && !!(onlineRef.value?.dangChoi || onlineRef.value?.dangXemVan)));

/*
 * MỜI NGƯỜI ONLINE (21.11.2026, lib/sanh.ts): mời được ai KHÔNG ở phòng online nào — trang chủ hay đang chơi
 * offline đều được. Nhận lời khi đang dở ván offline: DỪNG ván và hỏi lại ("Bỏ ván này để vào phòng?").
 */
const onlineKey = ref(0);
watchEffect(() => { trongPhongOnline.value = screen.value === 'online' && !!onlineRef.value?.trongPhong; });
watchEffect(() => { phongChiMay.value = screen.value === 'online' && !!onlineRef.value?.chiCoMay; });
watchEffect(() => { dangChoiOffline.value = screen.value === 'game' || laManRieng(); });
/*
 * "AI ĐANG ONLINE" trên trang quản trị (28.11.2026, mockup duyệt https://claude.ai/artifact/3TE9pgPE7keg4BhyMSVj7c): màn đang mở
 * → `hoatDong` (lib/sanh gửi lên sảnh). Chỉ vài thông số ngắn: số thẻ, số người, mức máy, màn — không gửi gì riêng tư.
 */
/** Thử thách hôm nay đang mở / đang chơi (01.12.2026, chủ dự án: "cho thêm trạng thái đang chơi thử thách") — đặt ở khối
 * thử thách bên dưới (ttDang/showThuThach khai báo sau), ưu tiên hơn màn đang hiện. */
const hdThuThach = ref<HoatDong | null>(null);
watchEffect(() => {
  const sc = screen.value;
  let hd: HoatDong;
  if (hdThuThach.value) hd = hdThuThach.value;
  else if (sc === 'game') {
    const g = session.game.value;
    const the = g?.cards.length ?? 0, n = g?.players.length ?? playerCount.value;
    const luat = OPTION_KEYS.filter((k) => options.value[k] > 0).join(',');
    hd = mode.value === 'campaign' && levelId.value ? { l: 'cd', man: levelId.value, the }
      : botLevel.value ? { l: 'may', may: botLevel.value, the, n, ...(luat ? { luat } : {}) }
      : { l: 'nhanh', the, n, ...(luat ? { luat } : {}) };
  } else if (sc === 'tim-the') {
    const c = docChon();
    hd = timMan.value ? { l: 'timcd', man: timMan.value } : { l: 'tim', the: c.soThe, kho: c.doKho, doi: c.doiThu };
  } else if (sc === 'mua-the') hd = { l: 'mua' };
  else if (sc === 'online') hd = onlineRef.value?.hoatDong ?? { l: 'online', o: 'sanh' };
  else hd = buocMenu.value ? { l: 'menu', w: buocMenu.value, che: mode.value === 'campaign' ? 'cd' : botLevel.value ? 'may' : 'nhanh', kieu: docKieu() } : { l: 'chu' };
  hoatDong.value = hd;
});
datLayTk(() => ({
  xu: store.totalScore(), dh: store.achievements().length, cd: Math.max(0, store.unlockedLevel() - 1),
  cdTim: tongSaoTim(store.timCD()), pr: daMuaPremium.value || !!goiDangCo.value, ban: __APP_VERSION__,
  // Chủ đề nền + có để ngẫu nhiên không + sáng/tối (29.11.2026, chủ dự án: "theo dõi cả theme… cho cả vào trạng thái online")
  cn: canh.value, cnn: canhNgauNhien.value, toi: dark.value
}));
watch([canh, canhNgauNhien, dark], () => baoLaiTk());
// MỘT người thật (một mình / đấu máy / Mưa Thẻ): thi đấu vẫn hỏi; chơi nhiều người cùng máy thì không
watchEffect(() => {
  choiMotMinh.value = laManRieng()
    || (screen.value === 'game' && (session.game.value?.players.filter((p) => !laBot(p.id)).length ?? 0) === 1);
});
// Trận thi đấu THÀNH giữa lúc đang chơi một mình: dừng ván ngay (lớp phủ trận che bàn); vào phòng thì `diVaoPhongMoi`
// dọn ván, trận bị huỷ thì người chơi bấm tiếp tục từ màn tạm dừng.
watch(() => tdTran.value?.id, (id) => {
  if (!id) return;
  if (screen.value === 'game' && session.game.value && !session.game.value.finished) session.pause();
  else if (manRieng()?.dangDo()) manRieng()!.tamDung();
});
if (import.meta.env.MODE !== 'test') onMounted(batDauSanh);
// HỘP QUÀ (lib/qua.ts): hỏi sau khi mở 4 giây (danh tính đã nạp), khi đăng nhập / đổi tài khoản, và mỗi lần quay lại app
if (import.meta.env.MODE !== 'test') {
  onMounted(() => { setTimeout(() => { void kiemQua(); }, 4000); });
  watch(taiKhoanMe, () => { void kiemQua(); });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') void kiemQua(); });
  // LỊCH SỬ VÁN (lib/thach-dau.ts): gửi bù ván chưa lên được; THÁCH ĐẤU (debug): tải lời mời + nhận thưởng/hoàn
  // Không bật debug mà từng chơi thách (link) → vẫn tải hộp để nhận thưởng + trừ bù phí (thdLib.daDungThach)
  const canHop = (): boolean => thdLib.thachMo.value || thdLib.daDungThach();
  // Hộp tải NGAY (11.12.2026, rà soát: trễ 5 giây thì popup/chấm đỏ bật lên giữa lúc đang bấm); gửi bù ván vẫn trễ cho nhẹ lúc mở
  onMounted(() => { if (canHop()) void thdLib.taiHop(); setTimeout(() => { void thdLib.guiVanCho(); }, 5000); });
  watch(taiKhoanMe, () => { khaiLaiDanhTinh(); if (canHop()) void thdLib.taiHop(); });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && canHop()) void thdLib.taiHop(); });
  // 14.12.2026 (chủ dự án: "có thông báo Josie chơi mà vào app thì ko thấy popup báo kết quả"): iOS không phải lúc nào cũng bắn
  // visibilitychange khi app trở lại từ nền (xem `wake` bên dưới) → hộp không tải lại, popup kết quả không có gì để hiện. Nghe thêm
  // `resume` của Capacitor, và tải lại khi thông báo thách tới (app đang mở) hoặc được bấm.
  if (laApp) void import('@capacitor/app').then(({ App }) => { void App.addListener('resume', () => { if (canHop()) void thdLib.taiHop(); }); }).catch(() => undefined);
  watch([thachTbDen, moThachTuTb], () => { if (canHop()) void thdLib.taiHop(); });
}
const hoiBoVanMoi = ref(false);
let maMoiCho = '';
/*
 * THÁCH ĐẤU từ bảng xếp hạng (lib/sanh.ts `thachCho`): đóng bảng, sang màn online — OnlineScreen tạo phòng rồi mời.
 * Đang dở ván offline: dừng và hỏi như khi nhận lời mời (cùng hộp thoại "Bỏ ván này…").
 */
let thachSau = false;

function thachDau(n: ThachDau): void {
  showBxh.value = false;
  thachCho.value = n;
  if (screen.value === 'game' && session.game.value && !session.game.value.finished) { session.pause(); thachSau = true; hoiBoVanMoi.value = true; return; }
  if (manRieng()?.dangDo()) { manRieng()!.tamDung(); thachSau = true; hoiBoVanMoi.value = true; return; }
  diThach();
}
function dongYBoVanMoi(): void { boVanDo('thoat'); if (thachSau) diThach(); else diVaoPhongMoi(); }
function huyBoVanMoi(): void { hoiBoVanMoi.value = false; maMoiCho = ''; thachSau = false; thachCho.value = null; }
function diThach(): void {
  hoiBoVanMoi.value = false;
  thachSau = false;
  if (screen.value === 'game' || laManRieng()) backToMenu();
  joinCode.value = '';
  onlineKey.value++;
  screen.value = 'online';
}
/** Phím tắt Thách đấu trên bảng xếp hạng → tab Thách đấu màn Online (đang dở ván thì về trang chủ như nút Online). */
function moThachTuBxh(): void {
  showBxh.value = false;
  moChucNang('thach_bxh');
  if (dangDoVan()) { goHome(); return; }
  thdLib.tabOnline.value = 'thach';
  screen.value = 'online';
}
/** Thi đấu (ThiDau.vue): trận đã chốt bàn → vào phòng thi đấu bằng mã, cùng lối với "được mời". Chỉ tới từ trang chủ. */
function vaoPhongThiDau(ma: string): void {
  maMoiCho = ma;
  diVaoPhongMoi();
}
function vaoPhongMoi(): void {
  const ma = nhanMoi();
  if (!ma) return;
  maMoiCho = ma;
  sfx.select();
  if (screen.value === 'game' && session.game.value && !session.game.value.finished) { session.pause(); hoiBoVanMoi.value = true; return; }
  if (manRieng()?.dangDo()) { manRieng()!.tamDung(); hoiBoVanMoi.value = true; return; }
  // Đang đấu với máy ở phòng online: hỏi như ván offline ("Bỏ ván này…"), đồng ý thì đầu hàng + rời phòng
  if (screen.value === 'online' && onlineRef.value?.chiCoMay && onlineRef.value.dangChoi) { hoiBoVanMoi.value = true; return; }
  diVaoPhongMoi();
}
function diVaoPhongMoi(): void {
  hoiBoVanMoi.value = false;
  if (!maMoiCho) return;
  // Đang ở ván offline / Mưa Thẻ (đã đồng ý bỏ) hay màn kết quả: dọn như lối "về trang chủ" rồi mới sang
  if (screen.value === 'game' || laManRieng()) backToMenu();
  // Phòng online chỉ có mình với máy: rời hẳn (báo server) rồi mới sang phòng được mời
  if (screen.value === 'online' && onlineRef.value?.chiCoMay) onlineRef.value.roiNgay();
  joinCode.value = maMoiCho;
  maMoiCho = '';
  onlineKey.value++;          // đang ở danh sách phòng: dựng lại màn online theo lối "được mời"
  screen.value = 'online';
}
/*
 * CRAZYGAMES (lib/crazy.ts, 09.12.2026): bấm link mời của CrazyGames → vào đúng phòng (cùng lối "được mời" ở trên, đang dở
 * ván thì hỏi bỏ ván). "Instant multiplayer" → mở game là vào thẳng một phòng mới (OnlineScreen `taoNgay`). gameplayStart/Stop
 * theo `trongVan`. Tên tài khoản CrazyGames thay tên tự sinh (yêu cầu game nhiều người: hiện tên CrazyGames).
 */
const taoPhongKhiVao = ref(false);
if (laCrazy) {
  watch(phongDuocMoi, (ma) => {
    if (!ma) return;
    phongDuocMoi.value = null;
    maMoiCho = ma;
    if (screen.value === 'online' && joinCode.value === ma) return;   // đang ở đúng phòng đó rồi
    if (screen.value === 'game' && session.game.value && !session.game.value.finished) { session.pause(); hoiBoVanMoi.value = true; return; }
    if (manRieng()?.dangDo()) { manRieng()!.tamDung(); hoiBoVanMoi.value = true; return; }
    diVaoPhongMoi();
    moChucNang('cg_vao_phong');
  });
  watch(taoPhongNgay, (co) => {
    if (!co) return;
    taoPhongNgay.value = false;
    if (screen.value !== 'menu') return;   // chỉ lúc vừa mở game (đang ở trang chủ)
    taoPhongKhiVao.value = true;
    joinCode.value = '';
    onlineKey.value++;
    screen.value = 'online';
    moChucNang('cg_tao_phong_ngay');
  });
  watch(() => cg.ten, (ten) => {
    if (!ten) return;
    const ds = store.playerNames();
    if ((ds[0] ?? '').trim() && !laTenTuSinh((ds[0] ?? '').trim())) return;   // người chơi đã tự gõ tên: giữ
    store.savePlayerNames([ten, ...ds.slice(1)]);
    tenToi.value = ten;
  });
}
watch([nhacBat, baiNhac, baiThat, soundLevel, trongVan, nhacNgauNhien, () => cg.muteAudio], () => {
  store.savePrefs({ nhac: nhacBat.value, baiNhac: baiNhac.value, nhacNgauNhien: nhacNgauNhien.value });
  sfx.trongBat = nhacBat.value;   // nhạc trống Tìm Thẻ đi theo nút Nhạc (tắt âm thanh thì sfx tự câm)
  applySound();
  if (!nhacBat.value || soundLevel.value === 'off' || cg.muteAudio) nhac.dung();
  else if (trongVan.value) nhac.nhoDanRoiTat();
  else nhac.chay('menu', baiThat.value);
}, { immediate: true });
/**
 * Mã phòng từ link mời (?room=ABC123).
 *
 * PHẢI XOÁ khi rời màn online (xem `@back` bên dưới). Trước đây nó chỉ được
 * đặt một lần lúc mount và giữ nguyên suốt phiên, nên: vào bằng link mời →
 * thoát ra menu → bấm "Chơi online" lại là màn online vẫn thấy `joinCode` cũ,
 * tự nối vào PHÒNG CŨ (đã chết) rồi báo lỗi — mà ô nhập mã thì bị ẩn vì đang ở
 * nhánh "được mời". Đúng lỗi đã bị phản ánh: không còn chỗ nào nhập mã mới.
 */
const joinCode = ref('');
const levelId = ref<number | null>(null);
const isRecord = ref(false);
/** Số ván THẮNG của từng người trong loạt đang chơi (nhiều người cùng máy).
 *  Khoá theo danh sách tên: đổi người hoặc đổi số người là loạt mới, tự về 0 —
 *  không thì tỷ số của nhóm cũ dính sang nhóm mới. */
const seriesKey = ref('');
const seriesWins = ref<Record<string, number>>({});
/** Số ván đã xong trong loạt (kể cả hoà) — dòng "Ván N" ở màn kết quả nhiều người. */
const soVanLoat = ref(0);
const freshAchievements = ref<string[]>([]);
/** Ăn mừng 5 giây trước rồi mới hiện popup kết quả. */
const showResult = ref(false);
/** Popup mở khoá chặng 6 Thần thoại — lần đầu thắng màn 75 (03.12.2026). */
const showThanThoai = ref(false);
let resultTimer: ReturnType<typeof setTimeout> | undefined;

const session = useGameSession();
/*
 * MẶT LƯNG THEO HÌNH NỀN: mỗi VÁN MỚI bốc một mặt lưng cho cả bàn (lib/lung-la.ts). Ván offline = `session.game` đổi sang
 * ván khác (bắt đầu, chơi lại, khôi phục sau F5); ván online = phòng chuyển sang đang chơi.
 */
watch(() => session.game.value, (g, cu) => { if (g && g !== cu) bocLungVan(); });
/*
 * XEM VÁN NGƯỜI KHÁC (02.12.2026, lib/xem-van.ts): đang ở bàn chơi offline (một mình, đấu máy, Chiến dịch, Thử thách ngày, nhiều
 * người cùng máy) → phát cho sảnh. Bàn CHỈ được lấy khi có người xem (xem-van tự lo), dạng gói như phòng online (packView).
 */
watchEffect(() => {
  // Mỗi màn chơi tự phát gói của nó (GameScreen `cap` + gương, TimThe `tim`, MuaThe `mua`); ra khỏi các màn đó thì thôi phát
  if (screen.value === 'game' || screen.value === 'tim-the' || screen.value === 'mua-the') return;
  phatVan(null);
});
/* KẾT QUẢ CHO NGƯỜI XEM (03.12.2026, lib/xem-van.ts `ketQuaPhat`): gửi NGAY lúc ván xong để cảnh ăn mừng hai bên cùng lúc, bảng
   kết quả mở thì gửi lại kèm `mo` (16.12.2026 — trước đó đợi bảng mở mới gửi nên người xem trễ trọn một cảnh). Ván mới → bỏ (người
   xem thấy "… vào ván mới!"); về trang chủ thì GIỮ NGUYÊN, `tatPhat` tự dọn (bỏ ngay là người xem thấy nhầm "vào ván mới!").
   `flush: 'post'`: phải chạy SAU watch(session.summary) bên dưới — nó mới đặt kỷ lục, danh hiệu, tỷ số, chỉ số. */
watchEffect(() => {
  const s = session.summary.value, g = session.game.value;
  if (screen.value !== 'game') { if (screen.value === 'tim-the' || screen.value === 'mua-the') datKetQuaPhat(null); return; }
  if (!s) { datKetQuaPhat(null); return; }
  const rieng = !!ttDang.value || !!thDang.value;   // thử thách / thách đấu: không có bảng, `vuaDoi` vẫn là của ván này
  datKetQuaPhat({
    lk: session.loaiKetCuc.value, ...(g ? { sd: g.config.seed, cap: g.totalPairs } : {}),
    ...(showResult.value && !rieng ? { mo: true } : {}),
    ...(g?.isMultiplayer && soVanLoat.value ? { sv: soVanLoat.value } : {}),
    ...(hienTriNho.value && vuaDoi.value ? { tn: { ...vuaDoi.value, ...(vuaDoi.value.sau === null ? { du: [...chiSoHomNay().duNhom] } : {}) } } : {}),
    s, rec: isRecord.value, sao: !!levelId.value, mp: !!g?.isMultiplayer, dh: [...freshAchievements.value],
    ...(g?.config.starMisses ? { sm: g.config.starMisses } : {}),
    ...(session.minhKetCuc.value ? { kc: session.minhKetCuc.value } : {}),
    ...(g?.isMultiplayer ? { mc: Object.fromEntries(g.players.flatMap((p) => { const m = mauKetQua(p.id); return m ? [[p.id, m]] : []; })), nc: g.players.map((p) => ({ id: p.id, name: p.name, avatar: p.avatar })), sw: { ...seriesWins.value } } : {}),
    ...(levelId.value ? { lv: levelId.value } : {})
  });
}, { flush: 'post' });
watch(() => !!onlineRef.value?.dangChoi, (v) => { if (v) bocLungVan(); });
/* Nhạc dồn dần về cuối ván: tiến độ cặp đã ghép, hoặc gấp nhất khi đồng hồ còn
   ≤ 15 giây. Làm tròn để watch không chạy mỗi khung hình theo đồng hồ. */
const doGapNhac = computed(() => {
  const g = session.game.value;
  if (!g || screen.value !== 'game') return 0;
  const left = session.timeLeft.value;
  if (left !== null && left <= 15) return 1;
  const tong = session.totalPairs.value;
  return tong ? Math.round((session.matchedCount.value / tong) * 20) / 20 : 0;
});
watch(doGapNhac, (v) => { nhac.gap = v; }, { immediate: true });
/* Khoá chiều cao thật + kéo document về 0 mỗi lần trang hiện lại — không có nó
   thì mở lại Chrome trên iPhone là header nằm ngoài màn hình. */
useViewportLock();
const confirmQuit = ref(false);
const showRules = ref(false);
/** Báo lỗi / góp ý (BaoLoiDialog) — mở từ menu. */
const showBaoLoi = ref(false);
/** Trang debug riêng (DebugDialog) — mở từ nút "🐞 Debug" cạnh chữ Cài đặt trong menu. */
const showDebug = ref(false);
useBackCloser(30, () => showDebug.value, () => { showDebug.value = false; });
const showSoTriNho = ref(false);
/** Bảng Premium — CHỈ mở từ menu debug cho tới khi bán thật (25.11.2026). */
const showPremium = ref(false);
/** Nơi người chơi bấm để mở bảng — bảng mở đầu bằng đúng thứ họ vừa chạm (lib/premium.ts `moPremium`). */
const premiumTu = ref<NoiMoPremium>('menu');
watch(yeuCauPremium, (y) => { if (y) { premiumTu.value = y.tu; showPremium.value = true; } });
/** Bảng chọn hình nền — dòng "Hình nền" trong menu ☰ (cùng cổng debug với Premium cho tới khi bán thật). */
const showHinhNen = ref(false);
useBackCloser(31, () => showHinhNen.value, () => { showHinhNen.value = false; });
/** Bảng chọn nhạc nền — dòng "Nhạc nền" trong menu ☰ khi có bài Premium để bày (ChonNhac.vue). */
const showNhac = ref(false);
/*
 * ĐÓNG BẢNG LÀ VỀ LẠI MENU ☰ (chủ dự án 26.11.2026: "các settings này nếu đóng thì vẫn hiện settings bên ngoài được chứ, hiện
 * đóng là mất luôn"). Hai bảng mở TỪ menu nên đóng (nút ✕, chạm ngoài, nút Back) phải trả người chơi về menu. Ngoại lệ: bảng
 * đóng để nhường chỗ cho bảng Premium (bấm mục khoá) — lúc đó `showPremium` đã bật, không mở menu chồng lên.
 */
const topBar = ref<{ moMenu: (trang?: 'cd', trai?: boolean) => void } | null>(null);

/* GIAO DIỆN MÁY TÍNH (lib/giao-dien-may.ts): thanh trái chỉ ở màn menu; mỗi mục mở đúng lối như bấm ô / nút sẵn có. */
const menuRef = ref<{ di: (k: 'nha' | 'chienDich' | 'dauMay' | 'nhanh') => void; muc: 'nha' | 'chienDich' | 'dauMay' | 'nhanh' | null } | null>(null);
// Sảnh / phòng chờ online cũng có thanh trái (chủ dự án 03.12.2026: "bấm chơi online bị mất sidebar… ko giống các thể loại chơi
// khác"); bàn đang chơi / xem ván thì không (`dangChoiNen`).
const coThanhTrai = computed(() => laMay.value && (screen.value === 'menu' || screen.value === 'online' || screen.value === 'game' || screen.value === 'tim-the'));
// Sidebar phải (SidebarPhai.vue): HAI BÊN GIỮ NGUYÊN trên mọi màn, kể cả trong ván — chỉ cột giữa đổi (chủ dự án 04.12.2026: "chỉ đổi
// giao diện giữa thôi còn 2 bên giữ nguyên, bàn chơi sẽ giống điện thoại… đỡ rủi ro nhất"). Cửa sổ gọn (< 1300px) không đủ chỗ → ẩn.
// Bản cổng: thanh gọn VẪN có sidebar phải (bản hẹp 180px — may-tinh.css `[data-cong]`), khung CrazyGames nhỏ khỏi trống bên phải
const coSidebarPhai = computed(() => coThanhTrai.value && (!laMayGon.value || laCong));
// Mục đang mở: hộp Danh hiệu / Xếp hạng / Chỉ số trí nhớ đang mở thì tô mục đó, không tô Trang chủ (review bố cục 03.12.2026)
const mucTrai = computed((): MucTrai | null => (showDanhHieu.value ? 'danhHieu' : showBxh.value ? 'xepHang' : showSoTriNho.value ? 'triNho'
  : screen.value === 'menu' && menuRef.value?.muc === 'nha' ? 'nha' : null));
/** Ván offline / Tìm Thẻ đang dở (sidebar máy tính: vào phòng khác giữa ván thì hỏi thoát trước, mở hộp thì tạm dừng). */
function dangDoVan(): boolean {
  return (screen.value === 'game' && !!session.game.value && !session.game.value.finished) || (laManRieng() && !!manRieng()?.dangDo());
}
function tamDungVan(): void {
  if (screen.value === 'game' && session.game.value && !session.game.value.finished) session.pause();
  else if (laManRieng() && manRieng()?.dangDo()) manRieng()!.tamDung();
}
function diTrai(k: MucTrai): void {
  moChucNang('thanh_trai', { muc: k });
  if (k === 'nha') {
    // Ngoài menu (sảnh / phòng online, ván offline, Tìm Thẻ): đi đúng lối bấm logo — ván dở thì HỎI thoát (goHome)
    if (screen.value !== 'menu') { goHome(); return; }
    menuRef.value?.di('nha');
    return;
  }
  // Mở hộp giữa ván: tạm dừng trước (đồng hồ không chạy sau lưng hộp)
  tamDungVan();
  if (k === 'danhHieu') showDanhHieu.value = true;
  else if (k === 'xepHang') showBxh.value = true;
  else if (k === 'triNho') showSoTriNho.value = true;
  // Menu CHÍNH (có Giao diện / Âm thanh / Nhạc nền + dòng vào trang Cài đặt con), mọc cạnh thanh trái
  else if (k === 'caiDat') topBar.value?.moMenu(undefined, true);
  else if (k === 'luat') showRules.value = true;
  else showBaoLoi.value = true;
}
/* BẤM RA NGOÀI THÌ THOÁT TRANG CON (máy tính, chủ dự án 03.12.2026: "bấm chơi nhanh hay các menu rồi bấm ra ngoài ko tự thoát"):
   trang con (Chơi nhanh, Đấu máy, Chiến dịch…) là bảng giữa khung — bấm đúng NỀN (main / #app, không phải bảng, thanh trái, sidebar,
   hộp thoại) là về trang chủ, như nút ‹. Điện thoại: trang con kín màn, không có "bên ngoài". */
function bamNgoaiTrangCon(e: MouseEvent): void {
  if (!laMay.value || screen.value !== 'menu') return;
  const muc = menuRef.value?.muc;
  if (!muc || muc === 'nha') return;
  const el = e.target as HTMLElement | null;
  if (!el || !(el.tagName === 'MAIN' || el.id === 'app')) return;
  menuRef.value?.di('nha');
}
onMounted(() => document.addEventListener('click', bamNgoaiTrangCon));
onUnmounted(() => document.removeEventListener('click', bamNgoaiTrangCon));
/** Bảng con mở từ mục "Cài đặt Premium" ở trang Cài đặt của menu ☰ — đóng lại thì về lại trang Cài đặt. */
let tuCaiDat = false;
function moTuCaiDat(muc: 'nen' | 'nhac' | 'hh'): void {
  tuCaiDat = true;
  if (muc === 'nen') showHinhNen.value = true; else if (muc === 'nhac') showNhac.value = true; else showHuyHieu.value = true;
}
/** Bảng Chủ đề / Nhạc nền vừa được mở TỪ BẢNG PREMIUM (dòng "Cài đặt Premium") — đóng lại thì về bảng Premium, không về menu. */
let tuPremium = false;
function moTuPremium(muc: 'nen' | 'nhac' | 'hh'): void {
  showPremium.value = false;
  tuPremium = true;
  if (muc === 'nen') showHinhNen.value = true; else if (muc === 'nhac') showNhac.value = true; else showHuyHieu.value = true;
}
/** Bảng chọn huy hiệu Premium — chỉ mở được từ bảng Premium (ChonHuyHieu.vue). */
const showHuyHieu = ref(false);
useBackCloser(31, () => showHuyHieu.value, () => { showHuyHieu.value = false; });
function veMenuKhiDong(mo: boolean, truoc: boolean): void {
  if (mo || !truoc) return;
  const vePremium = tuPremium, veCaiDat = tuCaiDat;
  tuPremium = false; tuCaiDat = false;
  void nextTick(() => {
    if (showPremium.value) return;
    if (vePremium) { premiumTu.value = 'trang-chu'; showPremium.value = true; } else topBar.value?.moMenu(veCaiDat ? 'cd' : undefined);
  });
}
/** Chữ ở dòng "Nhạc nền" của bảng Premium. */
const nhacHien = computed(() => (!nhacBat.value || soundLevel.value === 'off' ? t('tb.amNgan.off') : nhacNgauNhien.value ? t('cn.ngauNhien') : tenBaiNhac(baiThat.value)));
watch(showHinhNen, veMenuKhiDong);
watch(showNhac, veMenuKhiDong);
watch(showHuyHieu, veMenuKhiDong);
useBackCloser(31, () => showNhac.value, () => { showNhac.value = false; });
useBackCloser(31, () => showPremium.value, () => { showPremium.value = false; });
/** Tấm SỬA hồ sơ (mở từ menu). Màn chào bắt buộc thì theo `canMoChao`, không có cờ riêng. */
const showHoSo = ref(false);
useBackCloser(31, () => showHoSo.value, () => { showHoSo.value = false; });
useBackCloser(31, () => showSoTriNho.value, () => { showSoTriNho.value = false; });

/* ---------- THỬ THÁCH HÀNG NGÀY (01.12.2026; MỞ CHO MỌI NGƯỜI 1.11.28) — luật ở lib/thu-thach-ngay.ts ---------- */
const showThuThach = ref(false);
const ttTrangThai = ref(thuThach.doc());
/** Kết quả lượt vừa chơi (mở tấm trượt / qua cửa ở màn lộ trình). */
const ttVuaXong = ref<'thang' | 'thua' | null>(null);
const ttXuVua = ref(0);
/** Ván đang chạy là một lượt thử thách — App rẽ nhánh kết ván (xu GIỮ LẠI, không cộng tổng, không bảng kết quả). */
const ttDang = ref<{ cua: number; luot: number } | null>(null);
watchEffect(() => {
  const d = ttDang.value, s = ttTrangThai.value;
  hdThuThach.value = d && screen.value === 'game'
    ? { l: 'ttn', o: 'choi', cua: d.cua + 1, luot: d.luot, luat: thuThach.luatNgay(s.ngay), bac: s.bac ?? 0, the: session.game.value?.cards.length ?? 0 }
    : showThuThach.value ? { l: 'ttn', o: 'lo', cua: Math.min(s.cua + 1, thuThach.SO_CUA), luat: thuThach.luatNgay(s.ngay), bac: s.bac ?? 0 } : null;
});
/* LUẬT CỦA NGÀY (01.12.2026, chủ dự án duyệt mockup — artifact VpBA7GrSyguKMH1WHuqn1c): chuỗi ngày (qua cửa 1 là giữ lửa,
   mốc 3 · 7 · 30 thưởng xu qua store.addScore như thưởng thử thách). Lưu riêng khoá KHOA_CHUOI — nút ↺ debug không đụng tới. */
const ttChuoi = ref(thuThach.docChuoi());
const ttMocVua = ref<{ n: number; x: number } | null>(null);
/** Dòng trên HUD khi đang chơi một lượt: "Ngày Bom · Cửa 2/4 · lượt 1/4". */
const nhanTrenTT = computed(() => {
  const d = ttDang.value;
  if (!d) return undefined;
  const ten = td(`ttn.luat.${thuThach.luatNgay(ttTrangThai.value.ngay)}`);
  return `${t('ttn.ngayLuat', { ten })} · ${t('ttn.trongVan', { c: d.cua + 1, n: thuThach.SO_CUA, l: d.luot, m: thuThach.LUOT_TOI_DA })}`;
});
const chuoiTT = computed(() => thuThach.chuoiHienTai(ttChuoi.value, ttTrangThai.value.ngay));
useBackCloser(31, () => showThuThach.value, () => { showThuThach.value = false; });
// Lượt dở từ phiên trước (tắt app giữa ván) → tính là trượt
{
  const s0 = thuThach.doc();
  if (s0.dang) {
    thuThach.luu(thuThach.donLuotDo(s0)); ttTrangThai.value = thuThach.doc();
    try { sessionStorage.removeItem('mm.resume'); } catch { /* ván dở không khôi phục thành ván thường */ }
  }
}
/** Ô ở trang chủ (mở cho mọi người 01.12.2026, 1.11.28 — kéo theo TRANG CHỦ GỌN của MenuScreen). */
const thuThachO = computed(() => {
  const s = ttTrangThai.value;
  const tt = thuThach.tinhTrang(s, bayGio());
  return {
    cua: Math.min(s.cua, thuThach.SO_CUA - 1), soCua: thuThach.SO_CUA, qua: s.cua, loai: tt.loai, nhan: thuThach.nhanDuoc(s),
    // trang chủ gọn (01.12.2026, mockup duyệt trang-chu-ttn.html): bậc, hệ số, chấm "mới", đếm ngược khi chờ lượt
    bac: s.bac ?? 2, heSo: thuThach.heSoThuong(s), moi: s.cua === 0 && s.thua.length === 0 && !s.dang,
    moLuc: tt.loai === 'cho' ? tt.moLuc : null, xu: thuThach.thuongCuoi(s),
    luat: thuThach.luatNgay(s.ngay), chuoi: chuoiTT.value,
    // ô trang chủ (03.12.2026, mockup RzPi17jSC2rWZ4zTbnicwq): "+N" = xu nhận nếu qua hết từ giờ
    duKien: thuThach.duKienXu(s, totalScore.value)
  };
});
/** Debug: xoá lượt hôm nay rồi mở lại từ cửa 1 — bậc chốt lại theo Chỉ số / điểm giả đang đặt. */
/** Đổi số này để dựng lại màn thử thách sau nút ↺ (xoá trạng thái tấm đã đóng). */
const ttLai = ref(0);
function laiThuThach(): void {
  try { localStorage.removeItem(thuThach.KHOA); } catch { /* không ghi được thì thôi */ }
  moThuThach();
}
function moThuThach(): void {
  ttTrangThai.value = thuThach.doc();
  henBaoThuThach(ttTrangThai.value);
  ttChuoi.value = thuThach.docChuoi();
  ttVuaXong.value = null;
  ttMocVua.value = null;
  showThuThach.value = true;
  moChucNang('thu_thach_ngay');
}
/** Hẹn / huỷ thông báo "lượt đã mở" theo trạng thái (lib/nhac-luot.ts) — gọi sau mọi lần trạng thái thử thách đổi. */
function henBaoThuThach(s: thuThach.TrangThaiTT): void {
  const ten = t('ttn.ngayLuat', { ten: td(`ttn.luat.${thuThach.luatNgay(s.ngay)}`) });
  void dongBoHen(s, bayGio(), (l) => ({ tieuDe: t('ttn.ten'), than: t('ttn.baoMo', { l, ten }) }));
}
henBaoThuThach(ttTrangThai.value);   // mở app: qua ngày / đã hết chờ → huỷ hẹn cũ
/** Bỏ chờ 30 phút bằng xu (giá = % số xu đang có theo lần trong ngày, trần = thưởng cửa đó — `giaBoCho`) — trừ qua store.tieuXu, mở lượt ngay. */
function boChoThuThach(): void {
  const now = bayGio();
  const s = thuThach.doc();
  const tt = thuThach.tinhTrang(s, now);
  const lan = thuThach.lanBoChoKe(s);
  const soDu = store.totalScore();
  const gia = thuThach.giaBoCho(soDu, lan, thuThach.tranBoCho(s, now, soDu));
  // tieuXu (taikhoan.ts): trừ trên máy + đang đăng nhập thì ghi sổ tiêu lên tài khoản (BXH tổng tụt theo, bảng tuần không)
  if (tt.loai !== 'cho' || !tieuXu(gia, 'bo_cho')) return;
  const s2 = thuThach.boCho(s, now);
  thuThach.luu(s2);
  ttTrangThai.value = s2;
  totalScore.value = store.totalScore();
  suKien('thu_thach_cho', { cua: tt.cua + 1, luot: tt.luot, cach: 'bo_cho', xu: gia, lan });
  // sự kiện CHUNG mọi lần tiêu xu (chủ dự án: "thống kê cả việc người chơi bỏ xu ra tiêu") — số dư theo bậc, không lộ số thật
  suKien('tieu_xu', { noi: 'bo_cho', xu: gia, lan, so_du_truoc: bacSoDu(soDu), cua: tt.cua + 1, luot: tt.luot });
  henBaoThuThach(s2);
}
function vaoCuaThuThach(): void {
  const now = Date.now();
  let s = thuThach.doc();
  const tt = thuThach.tinhTrang(s, now);
  if (tt.loai !== 'choi') return;
  try {
    // thang lượt: lượt 1 khó nhất, lượt sau dễ dần (lib/thu-thach-do-kho.ts)
    const cfg = thuThach.cauHinhCua(tt.cua, s.ngay, symbols.value, s.bac, tt.luot - 1);
    const dsLuat = thuThach.luatCua(tt.cua, s.ngay);
    hoiTruocVan({
      cfg, kieu: 'ttn', ttn: { cua: tt.cua, luot: tt.luot, soLuot: thuThach.LUOT_TOI_DA, heSo: thuThach.heSoLuot(tt.luot - 1),
        tenLuat: td(`ttn.luat.${thuThach.luatNgay(s.ngay)}`), moTaLuat: dsLuat.map((x) => td(`ttn.moTa.${x}`)).join(' ') }
    }, () => vaoCuaThuThachThat(cfg));
  } catch { /* theme không đủ biểu tượng: ở lại màn lộ trình */ }
}
function vaoCuaThuThachThat(cfg: GameConfig): void {
  const now = Date.now();
  let s = thuThach.doc();
  const tt = thuThach.tinhTrang(s, now);
  if (tt.loai !== 'choi') return;
  try {
    // đã chờ đủ 30 phút rồi quay lại (không trả xu) — đo % quay lại sau chờ
    if (tt.luot > thuThach.LUOT_LIEN && s.boCho !== tt.luot) suKien('thu_thach_cho', { cua: tt.cua + 1, luot: tt.luot, cach: 'quay_lai' });
    s = thuThach.batDau(s, now);
    thuThach.luu(s);
    ttTrangThai.value = s;
    henBaoThuThach(s);
    ttDang.value = { cua: tt.cua, luot: tt.luot };
    ttVuaXong.value = null;
    showThuThach.value = false;
    levelId.value = null;
    session.setBots({});
    suKien('van_bat_dau', { ...thamSoVanDau(), che_do: 'thu_thach_ngay', so_the: (cfg.pairs ?? 0) * 2, man: tt.cua + 1 });
    launch(cfg);
  } catch { /* theme không đủ biểu tượng: ở lại màn lộ trình */ }
}
/** Ghi một lượt thử thách: thắng giữ xu + sang cửa sau, thua thêm một lượt trượt (bỏ ngang cũng là trượt). */
function ghiLuotThuThach(thang: boolean, xu: number, cach: 'thang' | 'thua' | 'bo', giay: number, quen = 0): void {
  const d = ttDang.value;
  if (!d) return;
  ttDang.value = null;
  const s = thuThach.ghiKetQua(thuThach.doc(), thang, xu, bayGio(), thuThach.SO_CUA, quen);
  thuThach.luu(s);
  ttTrangThai.value = s;
  ttVuaXong.value = thang ? 'thang' : 'thua';
  // phần cửa này góp vào thưởng: ¼ × 2% số xu × hệ số lượt qua (×2 lượt 1 … ×1 lượt 4)
  ttXuVua.value = thang ? thuThach.xuMotCua(s.luotQua[s.luotQua.length - 1] ?? 1) : 0;
  const ttSau = thuThach.tinhTrang(s, bayGio());
  if (!thang && ttSau.loai === 'cho') suKien('thu_thach_cho', { cua: ttSau.cua + 1, luot: ttSau.luot, cach: 'cho' });
  henBaoThuThach(s);
  ttMocVua.value = null;
  // Qua cửa 1 = giữ lửa hôm nay. Cùng ngày ghi lại (sau nút ↺ debug) thì ghiChuoi trả nguyên, không cộng/thưởng lần hai.
  if (thang && d.cua === 0) {
    const { chuoi, moc } = thuThach.ghiChuoi(thuThach.docChuoi(), s.ngay);
    thuThach.luuChuoi(chuoi);
    ttChuoi.value = chuoi;
    if (moc) {
      const x = thuThach.MOC_CHUOI[moc]!;
      store.addScore(x);
      totalScore.value = store.totalScore();
      ttMocVua.value = { n: moc, x };
      suKien('thu_thach_chuoi', { moc, xu: x });
    }
  }
  suKien('thu_thach_ngay', { bac: s.bac ?? 2, luat: thuThach.luatNgay(s.ngay), cua: d.cua + 1, luot: d.luot, ket_qua: cach, giay, het: s.het || undefined, xong: s.cua >= thuThach.SO_CUA || undefined });
}
/** Đã xem hộp giới thiệu luật của ngày — không hiện lại tới hết ngày (trừ khi ↺ debug). */
function daXemLuatThuThach(): void {
  const s = { ...thuThach.doc(), daGioiThieu: true };
  thuThach.luu(s);
  ttTrangThai.value = s;
}
function veLoTrinhThuThach(): void {
  session.stop();
  session.summary.value = null;
  screen.value = 'menu';
  clearResume();
  showThuThach.value = true;
}
/** Bỏ ngang lượt thử thách (thoát / chơi lại giữa ván) = trượt lượt đó. */
function boThuThach(): void {
  const g = session.game.value;
  if (g && !g.finished) ghiLuotThuThach(false, 0, 'bo', Math.round(session.elapsed.value), g.players[0]?.quen ?? 0);
  ttDang.value = null;
  veLoTrinhThuThach();
}
function nhanThuThach(): void {
  const s = thuThach.doc();
  if (!thuThach.nhanDuoc(s)) return;
  // 2% số xu (2.000–20.000) × hệ số lượt — KHÔNG nhân Giờ vàng; bảng tuần chỉ phần cố định (02.12.2026)
  const xu = thuThach.thuongCuoi(s);
  const tuan = thuThach.thuongTuan(s);
  store.addScore(xu, false);
  ghiThuong(xu, tuan);
  thuThach.luu(thuThach.daNhanThuong(s));
  ttTrangThai.value = thuThach.doc();
  totalScore.value = store.totalScore();
  suKien('thu_thach_nhan', { xu, tuan });
}
/* ĐO LƯỢT DÙNG Chỉ số trí nhớ (25.11.2026, chủ dự án hỏi "có nhiều người dùng không" mà chưa có số): mở màn + bấm "Luyện ngay". */
watch(showSoTriNho, (mo) => { if (mo) moChucNang('tri_nho'); });
/** Đổi key để ép MenuScreen dựng lại — logo "về trang chủ" là về bước 1 của wizard. */
const menuKey = ref(0);

/* ---------- nút Back của trình duyệt ----------
 * Mục tiêu: lỡ bấm Back theo thói quen thì KHÔNG bị ném ra khỏi web. Mỗi thứ
 * đang mở chiếm một mục lịch sử; Back đóng cái trên cùng. Chỉ khi đứng ở trang
 * chủ, không còn gì mở, thì Back mới thật sự rời trang — đúng như mong đợi.
 */
// Hộp thoại đóng TRƯỚC mọi thứ bên dưới nó
useBackCloser(30, () => showRules.value, () => { showRules.value = false; });
useBackCloser(30, () => showBaoLoi.value, () => { showBaoLoi.value = false; });
const dongCai = (): void => { hienCai.value = false; };
useBackCloser(30, () => hienCai.value, dongCai);
/** Màn tài khoản (đăng nhập Google, điểm, danh hiệu). */
const showAccount = ref(false);
useBackCloser(30, () => showAccount.value, () => { showAccount.value = false; });
const showBxh = ref(false);
useBackCloser(30, () => showBxh.value, () => { showBxh.value = false; });
// Dò server có tài khoản không + nạp hồ sơ nếu còn phiên. Lỗi gì cũng nuốt
// trong đó — đây là lớp phủ, không được chặn trang chủ.
onMounted(() => {
  void dongBoGio();   // giờ máy chủ cho Thử thách hàng ngày (lib/gio-may-chu.ts)
  // Người mới chưa có tên → tên ngẫu nhiên "Sóc Đỏ Nhỏ" (lib/ten-ngau-nhien.ts); có server thì tránh tên đã dùng
  void taiKhoan.khoiDong().finally(() => {
    void ganTenNeuChua(ngonNgu.value, taiKhoan.san.value ? taiKhoan.tenTrong : undefined);
    void guiHoSo();   // hồ sơ (tên/avatar/màu) lên bảng xếp hạng — người đã lưu hồ sơ trước bản 1.9.53 cũng có
  });
  batPhanTich();
  // Màn đầu + thời gian tới khi khung đầu ĐÃ VẼ (hai rAF) — phễu người mới, lib/phan-tich.ts
  requestAnimationFrame(() => requestAnimationFrame(() => baoTaiXong(String(screen.value))));
});
// Hồ sơ đổi (đồng bộ từ máy khác về) → số trên thanh và theme mở theo điểm đổi
// theo; danh hiệu đếm (tổng điểm, số ván thắng của tài khoản) mở lặng lẽ.
watch(taiKhoanMe, (m) => {
  totalScore.value = store.totalScore();
  progressRev.value++;
  napLaiDaCo();
  moKhoa(xetThongKe(thongKeHienTai(m?.wins ?? 0)), { im: true });
});

/* ---------- danh hiệu ---------- */
const showDanhHieu = ref(false);

/* ---------- PHÂN TÍCH: chức năng nào được vào, cài đặt nào được đổi (13.11.2026) ----------
 * Theo dõi BIẾN TRẠNG THÁI chứ không gắn vào từng nút: mở bằng lối nào (nút, Back, chinh phục,
 * F5) cũng đếm, và thêm lối mới không phải nhớ gắn sự kiện. Tên cố định — xem `moChucNang`. */
watch(screen, (sc) => {
  if (sc === 'online') moChucNang('choi_online');
  else if (sc === 'mua-the') moChucNang('mua_the');
  else if (sc === 'tim-the') moChucNang('tim_the');
});
for (const [r, ten] of [
  [showRules, 'luat_choi'], [showAccount, 'tai_khoan'], [showBxh, 'xep_hang'], [showDanhHieu, 'danh_hieu'], [hienCai, 'cai_app']
] as const) watch(r, (v) => { if (v) moChucNang(ten); });
watch(nen, (v) => doiCaiDat('nen', v));
/* OPENPANEL — màn đang hiện cho luồng đi (lib/openpanel `opManHinh`, chỉ OpenPanel, không GA). Hộp thoại trên cùng
   thắng màn chính; thứ tự dưới = ưu tiên (hộp mở SAU thường đè lên). Thêm hộp thoại mới thì thêm một dòng. */
const manOp = computed((): string => {
  for (const [r, d] of [
    [showDebug, '/debug'], [showBaoLoi, '/bao-loi'], [showResult, '/ket-qua'], [showPremium, '/premium'],
    [showHoSo, '/ho-so'], [showAccount, '/tai-khoan'], [showBxh, '/xep-hang'], [showDanhHieu, '/danh-hieu'],
    [showHuyHieu, '/huy-hieu'], [showSoTriNho, '/tri-nho'], [showThuThach, '/thu-thach'], [showHinhNen, '/hinh-nen'],
    [showNhac, '/nhac'], [showRules, '/luat-choi'], [hienCai, '/cai-app']
  ] as const) if (r.value) return d;
  const sc = screen.value;
  // Ván: theo CHẾ ĐỘ (chơi nhanh / đấu máy mức… / chiến dịch / thử thách) chứ không theo luật bàn — "/van/classic" không nói ván gì (02.12.2026)
  return sc === 'game' ? `/van/${ttDang.value ? 'thu_thach_ngay' : thDang.value ? 'thach_dau' : kieuVan()}` : `/${sc}`;
});
watch(manOp, opManHinh, { immediate: true });
watch(tenToi, opTen, { immediate: true });   // tên công khai → hồ sơ OpenPanel (lib/openpanel `opTen`)
/* Thông tin hồ sơ OpenPanel (lib/op-ho-so): lúc mở app, khi xu đổi (gom 4 giây), khi về trang chủ */
let henHoSo: ReturnType<typeof setTimeout> | undefined;
const hoSoSau = (ms: number): void => { clearTimeout(henHoSo); henHoSo = setTimeout(() => guiHoSoOp(nen.value), ms); };
onMounted(() => hoSoSau(3000));
// Nhiệm vụ 3 ván online: đủ từ trước mà chưa nhận (bản cũ phải bấm) → mở app là tự cộng + popup (14.12.2026)
onMounted(() => { lamMoiNv(); tuNhanNv(2500); });
watch(totalScore, () => hoSoSau(4000));
watch(screen, (sc) => { if (sc === 'menu') hoSoSau(1500); });
/* BÁO LỖI: nhớ màn chơi gần nhất để hộp báo lỗi chọn sẵn "Ở đâu" (người chơi thường báo SAU khi rời màn gặp lỗi). Trang
   chủ không ghi đè — mở menu từ trang chủ vẫn giữ màn vừa rời. */
watch([screen, mode, botLevel], () => {
  const n: NoiBl | null = screen.value === 'online' ? 'online' : screen.value === 'tim-the' ? 'timThe' : screen.value === 'mua-the' ? 'premium'
    : screen.value === 'game' ? (mode.value === 'campaign' ? 'chienDich' : botLevel.value ? 'may' : 'motMinh') : null;
  if (n) ghiManGanNhat(n);
}, { immediate: true });
watch(soundLevel, (v) => doiCaiDat('am_thanh', v));
// Đang ngẫu nhiên thì chỉ ghi MỘT lần 'ngau_nhien' — không ghi từng lần bài tự đổi (đó không phải người chơi đổi cài đặt)
watch(() => (!nhacBat.value ? 'off' : nhacNgauNhien.value ? 'ngau_nhien' : baiNhac.value), (v) => doiCaiDat('nhac', v));
watch(rungBat, (v) => doiCaiDat('rung', v));
useBackCloser(30, () => showDanhHieu.value, () => { showDanhHieu.value = false; });
const daCoSet = computed(() => new Set(daCo.value));
/** Số liệu tích luỹ — đọc lại mỗi khi tiến độ đổi (progressRev). */
const thongKe = computed(() => { void progressRev.value; return thongKeHienTai(taiKhoanMe.value?.wins ?? 0); });
/** Theme ĐANG KHOÁ (premium chưa mua) — danh hiệu của chúng không gợi ý "chinh phục". */
const themeKhoa = computed(() => new Set(themes.value.filter((t) => !choiDuoc(t)).map((t) => t.id)));
// Chưa bật bán Premium: danh hiệu của theme premium ẨN HẲN (lib/premium.ts banPremium)
watchEffect(() => {
  const prem = new Set(themes.value.filter((t) => t.premium).map((t) => t.id));
  dhAn.value = hienPremium.value ? new Set()
    : new Set(ACHIEVEMENTS.filter((a) => a.chinhPhuc?.theme && prem.has(a.chinhPhuc.theme)).map((a) => a.id));
});
const goiYVan = ref<Achievement | null>(null);

/* ---------- xem thử hiệu ứng (chế độ debug) ---------- */
const xemFx = ref<(XemFx & { key: number; seed: number }) | null>(null);
let xemFxHen: ReturnType<typeof setTimeout> | undefined;
function xemThuFx(fx: XemFx): void {
  showRules.value = false;
  clearTimeout(xemFxHen);
  xemFx.value = { ...fx, key: (xemFx.value?.key ?? 0) + 1, seed: Math.floor(Math.random() * 1e9) };   // mỗi lần một con vật khác
  xemFxHen = setTimeout(() => { xemFx.value = null; }, 4500);
}

/* ---------- dải lối tắt trên trang chủ ---------- */
const goiYTrangChu = computed(() => {
  const a = chonGoiY(daCoSet.value, thongKe.value, themeKhoa.value);
  return a ? { id: a.id, name: a.name } : null;
});
/** Chuỗi ngày ĐANG GIỮ (không phải dài nhất): chơi hôm nay hoặc hôm qua mới còn. */
const chuoiNgayNay = computed(() => {
  void progressRev.value;
  const b = store.boDem();
  const homQua = new Date(); homQua.setDate(homQua.getDate() - 1);
  return b.ngayCuoi === ngayMay() || b.ngayCuoi === ngayMay(homQua) ? b.chuoi : 0;
});
/** Màn chiến dịch đang mở — chỉ hiện khi đã chơi chiến dịch. */
const manChienDich = computed(() => (thongKe.value.campaignMax > 0 ? store.unlockedLevel() : 0));
/**
 * Ván MỘT MÌNH (không máy, không người khác) — chỉ khi đó cảnh thua mới kèm dòng an
 * ủi "còn N cặp". Đọc BẢNG XẾP HẠNG, không cờ botLevel (cờ tắt được giữa ván).
 */
const motMinh = computed(() => (session.summary.value?.ranking.length ?? 0) <= 1);
/** Cảnh kết ván của ván vừa xong — quyết định lúc nào bảng kết quả hiện. */
const canhVan = () => chonCanh(session.loaiKetCuc.value, { kyLuc: isRecord.value });

/**
 * "CHINH PHỤC" một danh hiệu từ màn Tài khoản: dựng đúng bàn cần cho nó rồi
 * vào ván luôn. Tuỳ chọn còn lại về 0 (bàn trơn) để điều kiện là tối thiểu.
 */
function chinhPhuc(a: Achievement): void {
  moChucNang('chinh_phuc', { danh_hieu: a.id });
  showAccount.value = false;
  showDanhHieu.value = false;
  // Đang ở bảng kết quả: đóng nó trước, không thì nó nằm đè lên ván mới
  if (session.summary.value) { session.stop(); session.summary.value = null; }
  const c = a.chinhPhuc;
  if (!c) return;
  if (c.online) { screen.value = 'online'; return; }
  // Danh hiệu Tìm Thẻ: mở màn Tìm Thẻ với cỡ bàn / tốc độ / đối thủ của danh hiệu (người chơi vẫn đổi được trước khi bắt đầu)
  if (c.timThe) { luuChon({ ...docChon(), ...c.timThe }); timMan.value = null; screen.value = 'tim-the'; return; }
  if (c.timCD) { timMan.value = moToiTim(store.timCD()); screen.value = 'tim-the'; return; }
  if (c.campaign) {
    mode.value = 'campaign'; botLevel.value = null; playerCount.value = 1;
    startLevel(store.unlockedLevel());
    return;
  }
  mode.value = 'classic';
  botLevel.value = c.bot ?? null;
  playerCount.value = c.bot ? 2 : 1;
  options.value = { ...DEFAULT_OPTIONS, ...(c.options ?? {}) };
  // Danh hiệu theme: chơi ĐÚNG một theme. Lựa chọn này được lưu như mọi lựa
  // chọn theme khác — người chơi đổi lại ở bước chọn theme như thường.
  if (c.theme) themeIds.value = [c.theme];
  startLevel(levelChoCells(c.cells ?? 16));
}
/*
 * PHÁ KỶ LỤC từ trang Tài khoản (22.11.2026, mockup duyệt https://claude.ai/artifact/KzuWVG5QwHxQ13Hi7AUN3C): vào thẳng
 * đúng màn Chiến dịch / đúng cỡ bàn (một người, không máy, luật mặc định — kỷ lục ghi theo cỡ bàn).
 */
function phaKyLuc(r: PhaKyLuc): void {
  moChucNang('pha_ky_luc', { che_do: r.mode, so_the: r.cells });
  showAccount.value = false;
  if (session.summary.value) { session.stop(); session.summary.value = null; }
  botLevel.value = null; playerCount.value = 1;
  if (r.mode === 'campaign') { mode.value = 'campaign'; startLevel(r.cap); return; }
  mode.value = 'classic';
  options.value = { ...DEFAULT_OPTIONS };
  startLevel(levelChoCells(r.cells));
}
useBackCloser(30, () => confirmQuit.value, () => { confirmQuit.value = false; });
/**
 * Đang trong ván / phòng online: Back làm đúng việc của nút logo — tức là HỎI
 * trước khi bỏ ván dở, không lặng lẽ thoát. popstate không huỷ được nên phải
 * hỏi SAU khi đã lùi; `goHome()` tự lo chuyện đó, và hộp hỏi mà nó mở ra sẽ
 * thành chốt mới cho cú Back kế tiếp.
 */
useBackCloser(20, () => screen.value !== 'menu', () => {
  if (screen.value === 'game') thoatVan();
  else if (laManRieng()) manRieng()?.veLai();
  // Online: Back giữa ván về MÀN ONLINE chứ không ra trang chủ (23.11.2026) — OnlineScreen `requestBack`
  else if (screen.value === 'online') onlineRef.value?.requestBack();
  else goHome();
});

/** Bấm logo: về trang chủ — đang dở việc thì hỏi trước. */
function goHome(): void {
  if (laManRieng()) {
    // Ván Mưa Thẻ / Tìm Thẻ dở: dừng rồi HỎI như ván thường (bản đầu thoát thẳng — chủ dự án báo 27.10.2026).
    // Huỷ thì ở lại màn tạm dừng của Mưa Thẻ.
    if (manRieng()?.dangDo()) { manRieng()!.tamDung(); thoatVeBuoc.value = false; confirmQuit.value = true; return; }
    screen.value = 'menu'; return;
  }
  if (screen.value === 'online') {
    onlineRef.value?.requestHome();   // OnlineScreen tự hỏi đầu hàng / huỷ phòng
    return;
  }
  if (screen.value === 'game' && session.game.value && !session.game.value.finished) {
    thoatVeBuoc.value = false; confirmQuit.value = true;   // ván offline đang chơi (logo → trang chủ)
    return;
  }
  menuKey.value++;
  backToMenu();
}

/* ---------- state trên URL + khôi phục ván dở khi F5 ---------- */

const RESUME_KEY = 'mm.resume';

/** Ghi query state vào URL (không đẩy history mới) — xem lib/appUrl.ts. */
const setUrl = ghiQuery;

/** Lưu snapshot ván đang chơi — gọi sau mỗi biến động và trước khi rời trang. */
function persistGame(): void {
  const g = session.game.value;
  // Ván THÁCH không lưu để khôi phục (11.12.2026, rà soát): F5 dựng lại thành ván thường → lời thách kẹt + lách luật bỏ ngang.
  // Bỏ dở thì máy chủ tự chốt thua sau THACH.DANG_TOI_DA_MS.
  if (!g || g.finished || thDang.value) return;
  try {
    sessionStorage.setItem(RESUME_KEY, JSON.stringify({ snap: g.snapshot(), levelId: levelId.value, bot: botLevel.value, may: session.bots.value }));
  } catch { /* chế độ riêng tư */ }
}

function clearResume(): void {
  try { sessionStorage.removeItem(RESUME_KEY); } catch { /* bỏ qua */ }
  // Xét cả URL APP ĐANG NHỚ (29.11.2026, chủ dự án: "bấm update ở trang chủ lại được đẩy về bàn chơi cũ"): thoát ván bằng
  // Back/vuốt thì `location` đã lùi về mục cũ (sạch) → bản cũ bỏ qua, useBackGuard ghi lại `?playing=1` → cập nhật/F5 dựng lại ván
  if (location.search || urlApp().includes('?')) setUrl(null);
}

/** F5 giữa ván: dựng lại đúng ván từ snapshot. Trả về true nếu khôi phục được. */
function restoreGame(): boolean {
  try {
    const raw = sessionStorage.getItem(RESUME_KEY);
    if (!raw) return false;
    const blob = JSON.parse(raw) as { snap: string; levelId: number | null; bot?: BotLevel | null; may?: Record<string, BotLevel> };
    const g = MemoryGame.restore(blob.snap);
    // Ván đấu máy khôi phục sau F5: phải bật lại bộ điều khiển, không thì tới
    // lượt máy là ván treo vĩnh viễn. Mức lưu kèm snapshot.
    botLevel.value = blob.bot ?? null;
    // Máy chơi cùng (nhiều người) lưu theo mã; bản lưu cũ chỉ có `bot`
    session.setBots(blob.may ?? (botLevel.value ? { [BOT_ID]: botLevel.value } : {}));
    if (g.finished) return false;
    levelId.value = blob.levelId;
    session.adopt(g);
    screen.value = 'game';
    return true;
  } catch { return false; }
}

watch(
  () => [session.moves.value, session.faceUp.value.size, session.matchedCount.value],
  persistGame
);

void loadThemes().then((list) => {
  themes.value = list;
  // Bỏ cả theme premium chưa mua: bản lưu có thể chọn chúng từ hồi còn mở bằng
  // điểm (trước 14.10.2026), hoặc từ lúc gói premium còn hiệu lực.
  const valid = themeIds.value.filter((id) => list.some((t) => t.id === id && choiDuoc(t)));
  // Chưa từng chọn (hoặc bản lưu trỏ tới theme không còn tồn tại): lấy TẤT CẢ
  // theme đang mở khoá — bàn thẻ đa dạng ngay ván đầu, và người chơi thấy luôn
  // là chọn được nhiều. Đã chọn rồi thì tôn trọng lựa chọn của họ.
  themeIds.value = valid.length
    ? valid
    : list.filter(choiDuoc).map((t) => t.id);
});

onMounted(() => {
  // iOS/Android chỉ cho phát âm sau CỬ CHỈ người dùng. Quan trọng: sau khi thoát
  // ra home rồi vào lại, iOS đòi cử chỉ mới — nên phải gắn LẠI bộ mở khoá mỗi
  // lần trang hiện lại, không chỉ một lần lúc mở app (đó là lý do trước đây vào
  // lại vẫn mất tiếng: resume() gọi ngoài cử chỉ bị iOS từ chối).
  const GESTURES = ['pointerdown', 'keydown', 'touchstart'] as const;
  const unlock = (): void => {
    sfx.unlock();
    nhac.daCham = true;
    armUnlock();   // tự gắn lại cho lần sau
  };
  function armUnlock(): void {
    for (const ev of GESTURES) {
      document.removeEventListener(ev, unlock);
      document.addEventListener(ev, unlock, { once: true, passive: true });
    }
  }
  armUnlock();
  // TRONG APP thì khỏi chờ chạm: Capacitor tắt luật "phải có cử chỉ mới phát"
  // của WebView ở cả hai nền (iOS mediaTypesRequiringUserActionForPlayback = [],
  // Android setMediaPlaybackRequiresUserGesture(false)), nên mở app là có nhạc
  // ngay — người chơi báo "phải chạm mới có nhạc" là cảm giác trang web, không
  // phải app. Trình duyệt vẫn giữ luật cũ: ở đó chạm trước là bắt buộc thật.
  if (laApp) {
    sfx.tuDungLai = true;   // quay lại từ nền: context hỏng thì dựng lại ngay, khỏi chờ chạm
    sfx.unlock();
    nhac.daCham = true;
  }

  /*
   * MỌI NÚT ĐỀU CÓ TIẾNG — gắn ở MỘT chỗ, không rải vào từng handler.
   *
   * Người chơi báo nút thoát bàn bấm mà im lặng; rà lại thì còn cả loạt nút
   * khác cùng cảnh (đóng hộp thoại, mũi tên quay lại, sao chép link, mở hướng
   * dẫn). Gắn tay từng nút không giải quyết được gốc: nút mới thêm sau này lại
   * im. Ở đây bắt trên `pointerdown` PHA CAPTURE của document nên không handler
   * nào chặn được, và `sfx.clickMacDinh()` tự im nếu nút đó có tiếng riêng.
   *
   * `data-nosfx` để một nút chủ đích không kêu (nút gạt âm lượng ở mức TẮT).
   */
  const KHONG_KEU = '[data-nosfx]';
  const nutKeuDuoc = (e: Event): boolean => {
    const el = (e.target as Element | null)?.closest?.('button, [role="button"], a[href]');
    if (!el || el.closest(KHONG_KEU)) return false;
    if (el instanceof HTMLButtonElement && el.disabled) return false;
    return el.getAttribute('aria-disabled') !== 'true';
  };
  /*
   * HAI NHỊP (18.10.2026, sửa lỗi "bấm Chơi nhanh kêu hai tiếng"): chạm xuống chỉ GHI MỐC,
   * còn quyết kêu hay không thì đợi `click` — lúc đó handler của nút đã chạy và tiếng riêng
   * (nếu có) đã phát. Quyết ngay từ pointerdown thì giữ tay lâu là tiếng mặc định kêu trước.
   */
  document.addEventListener('pointerdown', (e) => { if (nutKeuDuoc(e)) sfx.ghiMocCham(); }, { capture: true, passive: true });
  // Bàn phím: Enter/Space trên nút cũng ra `click`; ghi mốc lúc phím xuống cho cùng một luật.
  document.addEventListener('keydown', (e) => {
    if ((e.key === 'Enter' || e.key === ' ') && nutKeuDuoc(e)) sfx.ghiMocCham();
  }, { capture: true, passive: true });
  const chamNut = (e: Event): void => { if (nutKeuDuoc(e)) sfx.clickMacDinh(); };
  document.addEventListener('click', chamNut, { capture: true, passive: true });

  // Quay lại app: thử chạy lại ngay (có khi được), đồng thời vũ trang cử chỉ để
  // lần chạm kế tiếp chắc chắn mở khoá được.
  const wake = (): void => { sfx.resume(); armUnlock(); };
  document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });
  window.addEventListener('focus', wake);
  window.addEventListener('pageshow', wake);
  // iOS: WKWebView không phải lúc nào cũng bắn visibilitychange khi app trở lại từ nền, và có bắn
  // thì đôi khi SỚM hơn lúc phiên âm thanh bật lại → nghe thêm `resume` của Capacitor (như lib/ota.ts).
  if (laApp) void import('@capacitor/app').then(({ App }) => { void App.addListener('resume', wake); }).catch(() => undefined);
  // Khôi phục vị trí từ URL sau F5 / mở link mời
  const q = new URLSearchParams(location.search);
  const code = q.get('room');
  // Mở app KHÔNG ở ván dở: bỏ snapshot ván cũ (29.11.2026, "bấm cập nhật lại về bàn chơi cũ") — snapshot sống trong
  // sessionStorage qua cả lần nạp gói OTA; còn sót thì bất kỳ dấu khôi phục sai nào cũng dựng lại được bàn cũ.
  if (q.get('playing') !== '1') { try { sessionStorage.removeItem(RESUME_KEY); } catch { /* bỏ qua */ } }
  if (code && /^\d{6}$/.test(code)) {
    // Online: giữ ?room=CODE trên URL suốt phiên — F5 quay lại đúng phòng
    joinCode.value = code;
    screen.value = 'online';
  } else if (q.get('playing') === '1') {
    // Ván offline dở: URL chỉ là con trỏ, ruột ván nằm trong snapshot
    if (!restoreGame()) setUrl(null);
  } else if (q.get('online') === '1') {
    screen.value = 'online';           // F5 ở màn vào online
  } else if (q.get('mua') === '1' && (MUA_THE_MO || debug.value)) {
    screen.value = 'mua-the';          // F5 ở Mưa Thẻ: về màn mở đầu (ván dở không giữ — ván chỉ vài phút)
  } else if (q.get('tim') === '1' && (TIM_THE_MO || debug.value)) {
    screen.value = 'tim-the';          // F5 ở Tìm Thẻ: về màn cấu hình (ván ~2 phút, không giữ)
  } else if (q.get('w')) {
    /* bước wizard — MenuScreen tự khôi phục từ ?w= */
  } else if (thdLib.laMaThach(q.get('t')) && !laCong) {
    // THÁCH BẰNG LINK: ?t=MÃ → trang link (ai mở cũng đấu được, không cần debug) rồi lau URL
    thachLink.value = { ma: q.get('t')! };
    setUrl(null);
  } else if (q.get('thach') === '1' && thdLib.thachMo.value) {
    // Bấm thông báo "có người thách bạn" (bản cũ tải lại app với ?thach=1) → tab Thách đấu (lời mời nhận được nằm ở đó)
    moTabThach();
    setUrl(null);
  } else if (q.get('cai') === '1') {
    // Link chia sẻ hướng dẫn cài lên màn hình chính (lib/cai-app.ts): mở hộp rồi lau URL
    moCai();
    setUrl(null);
  } else if (location.search) {
    setUrl(null);
  } else if (maPhongDangDo()) {
    /*
     * MỞ LẠI APP MÀ CÒN PHÒNG ONLINE DỞ: vào thẳng phòng. App nằm nền hay bị
     * iOS/Android tắt hẳn, mở lại là WebView nạp từ gốc — mất `?room=` — nên bản
     * cũ đưa người chơi về trang chủ và phòng (vẫn đang chờ ở server) trông như
     * đã mất. Phiên chỉ còn khi chưa chủ động rời phòng (rời = xoá phiên) và
     * chưa quá HAN_PHIEN_MS.
     */
    joinCode.value = maPhongDangDo()!;
    screen.value = 'online';
  }

  // Chốt snapshot lần cuối + hỏi confirm nếu đang dở việc (F5/đóng tab nhầm)
  window.addEventListener('beforeunload', (e) => {
    persistGame();
    const inGame = (screen.value === 'game' && !!session.game.value && !session.game.value.finished)
      || !!manRieng()?.dangDo();
    const inOnline = screen.value === 'online' && (onlineRef.value?.isBusy() ?? false);
    if (inGame || inOnline) {
      e.preventDefault();
      e.returnValue = '';   // trình duyệt hiện hộp thoại xác nhận chuẩn
    }
  });
});

// Màn online (chưa vào phòng) cũng đánh dấu lên URL để F5 quay lại đúng chỗ
// Rời menu là giữ màn hình sáng (người xem ván không chạm gì → máy tự tắt màn) — lib/giu-sang.ts
watch(screen, (sc) => giuSang(sc !== 'menu'), { immediate: true });
/*
 * NHỊP NGẪU NHIÊN (26.11.2026 "khoảng 30 phút một lần, và không đổi khi trong ván"; 09.12.2026 hạ còn 10 phút). Hỏi
 * `denGioDoi()` lúc mở app, lúc RỜI ván, mỗi phút, và lúc app hiện lại — nhưng chỉ khi đang NGOÀI ván (`trongVan` gồm
 * ván offline, Mưa Thẻ và phòng online đang chơi). Đủ 10 phút giữa ván thì chờ: vừa rời ván là đổi.
 */
function doiNgauNhienNeuDenGio(): void {
  if (trongVan.value || (!canhNgauNhien.value && !nhacNgauNhien.value)) return;
  if (!denGioDoi()) return;
  doiCanhNgauNhien(); doiNhacNgauNhien();
  ghiMocDoi();
}
/* Rời ván: đủ 30 phút thì đổi cả hình nền + nhạc như trên; chưa thì riêng HÌNH NỀN đổi nếu đã ≥ 5 phút từ lần đổi trước
   (09.12.2026, chủ dự án: "đổi sau mỗi ván, nhưng vẫn tối đa 1 lần trong 5 phút" — lib/ngau-nhien.ts).
   MỞ APP / QUAY LẠI APP cũng vậy (09.12.2026, chủ dự án: "thoát app ra vào lại trang chủ ko thấy đổi" → "làm luôn đổi hình nền
   khi mở app"): cùng mốc 5 phút. `tu` vào sự kiện để biết đổi vì đâu. */
function doiCanhSauVan(tu: 'sau-van' | 'mo-app' | 'hien-lai' = 'sau-van'): void {
  if (trongVan.value || !canhNgauNhien.value || !duNhipCanhSauVan()) return;
  const moi = doiCanhNgauNhien();
  if (!moi) return;
  ghiMocCanh();
  moChucNang('hinh_nen', { canh: moi, tu });
}
watch(trongVan, (v) => { if (!v) { doiNgauNhienNeuDenGio(); doiCanhSauVan(); } });
// CrazyGames: gameplayStart khi vào ván / Mưa Thẻ / Tìm Thẻ / ván online, gameplayStop khi ra (lib/crazy.ts) — và khi TẠM DỪNG / ván đã
// xong (bảng kết quả) ở ván offline (09.12.2026, chủ dự án: "làm luôn gameplayStop khi tạm dừng"; docs CrazyGames: stop ở mọi lúc nghỉ)
const dangChoiThat = computed(() => trongVan.value
  && !(screen.value === 'game' && (session.paused.value || !!session.game.value?.finished)));
watch(dangChoiThat, (v) => baoGameplay(v), { immediate: true });
let henNgauNhien: ReturnType<typeof setInterval> | undefined;
const khiHienLai = (): void => { if (!document.hidden) { doiNgauNhienNeuDenGio(); doiCanhSauVan('hien-lai'); } };
/*
 * THỐNG KÊ "NGƯỜI CHƠI CÓ THÍCH PREMIUM KHÔNG" (26.11.2026, chủ dự án: "cần đặt thống kê trước, mở tính năng sau" — trước đợt
 * tặng Premium dùng thử). Mỗi lần mở app ghi MỘT sự kiện `premium_trang_thai`: có Premium không, đang dùng chủ đề + bài nhạc
 * nào, có bật ngẫu nhiên không. Đếm theo ngày là biết bao nhiêu người có Premium THẬT SỰ dùng quyền lợi (chủ đề khác `goc`,
 * bài nhạc Premium) chứ không chỉ nhận rồi để đó. Các sự kiện hành động đã có sẵn: `hinh_nen`, `hinh_nen_mo`, `nhac_nen_mo`,
 * `lung_la` (mỗi ván), `premium_nen_khoa`, `premium_nhac_khoa`, `doi_cai_dat` (muc = nhac).
 */
function ghiTrangThaiPremium(): void {
  moChucNang('premium_trang_thai', {
    co: daMuaPremium.value,
    // GA chỉ có chiều `chu_de` (không thêm chiều mới được bằng tài khoản chỉ đọc) → gói cả sáng/tối + ngẫu nhiên vào:
    // `anh-dao|toi|nn`. Admin tách lại (thongke.ts `hinh_nen`). Dữ liệu trước 29.11.2026 chỉ có tên chủ đề.
    chu_de: `${canh.value}|${dark.value ? 'toi' : 'sang'}${canhNgauNhien.value ? '|nn' : ''}`,
    nhac: !nhacBat.value || soundLevel.value === 'off' ? 'off' : baiThat.value,
    nhac_premium: nhacBat.value && soundLevel.value !== 'off' && BAI_PREMIUM.has(baiThat.value),
    nn_chu_de: canhNgauNhien.value,
    nn_nhac: nhacNgauNhien.value
  }, true);
}
/** Tặng Premium luôn khi người chơi đã qua màn chào (người mới: ngay sau khi điền xong hồ sơ). */
function thuTangLuon(): void {
  if (!hoSo.value.xong || !tangTuDong()) return;
  moChucNang('premium_tang_tu_dong');
  // Bản cổng game: vẫn tặng, nhưng KHÔNG phủ bảng lên menu (cổng chấm "vào ván trong ≤ 1 cú bấm") — báo bằng dải nổi trên cùng,
  // tự tắt sau 5 giây, không chặn bấm (28.11.2026, chủ dự án: "cho bên cổng"). Chữ dùng lại hai câu đã dịch của bảng Premium.
  if (laCong) { baoNoi({ loai: 'tot', ic: 'chuPhong', chu: `${t('pm.qua.tieuDe')} ${t('pm.b.con', { n: ngayConLai() })}`, ms: 5000 }); return; }
  // Bản thường: tặng LẶNG LẼ, không bật bảng Premium (11.12.2026, chủ dự án: "bỏ luôn popup premium đi").
  // Vẫn chỉ vào nút Premium một lần (như lúc đóng bảng quà cũ) để người chơi biết mình đã có quà.
  batChiNutPremium();
}
watch(() => hoSo.value.xong, (x) => { if (x) thuTangLuon(); });
onMounted(() => {
  ghiTrangThaiPremium();
  thuTangLuon();
  doiNgauNhienNeuDenGio();
  doiCanhSauVan('mo-app');
  // mỗi phút: nhịp ngẫu nhiên + gói quà tặng Premium hết hạn giữa lúc app đang mở thì về bản thường ngay
  henNgauNhien = setInterval(() => { kiemHetHanTang(); doiNgauNhienNeuDenGio(); }, 60_000);
  document.addEventListener('visibilitychange', khiHienLai);
});
onUnmounted(() => { clearInterval(henNgauNhien); document.removeEventListener('visibilitychange', khiHienLai); });
// Về trang chủ sau một ván THẮNG → có thể xin đánh giá (luật ở lib/xin-danh-gia.ts: đủ gắn bó, thưa, không giữa ván)
/*
 * Về trang chủ sau ván THẮNG: GIỜ VÀNG hỏi bật nhắc trước (lib/gio-vang.ts `nenHoiNhac` — chỉ app, tối đa 2 lần); lần nào đã hỏi
 * thì KHÔNG xin đánh giá chồng lên (xin-danh-gia `boVuaThang`). Không đủ điều kiện hỏi → xin đánh giá như cũ.
 */
const hienHoiGv = ref(false);
/* Giờ vàng: một khoản xu vừa được nhân đôi (lib/gio-vang-gio.ts `lanX2`) → dải báo + sự kiện đo. Gộp các lần sát nhau (một ván có thể cộng hai cửa). */
let x2Luc = 0;
watch(lanX2, () => {
  if (Date.now() - x2Luc < 3000) return;
  x2Luc = Date.now();
  moChucNang('gio_vang_x2');
  baoNoi({ loai: 'tot', ic: 'lua', chu: t('gv.x2'), ms: 3500 });
});
watch(screen, (sc, cu) => {
  if (sc !== 'menu' || cu === 'menu') return;
  setTimeout(() => {
    if (nenHoiNhac({ coChuong: coChuong.value, gvBat: gioVangBat.value, vuaThang: vuaThangGv.value })) {
      vuaThangGv.value = false; boVuaThang(); hienHoiGv.value = true; return;
    }
    vuaThangGv.value = false;
    void thuXinDanhGia();
  }, 900);
});
watch(screen, (sc, cu) => {
  if (sc === 'online' && !location.search.includes('room=')) setUrl('online=1');
  if (sc === 'mua-the') setUrl('mua=1');
  else if (sc === 'tim-the') setUrl('tim=1');
  // logo về trang chủ: lau ?mua=1. Thoát bằng nút trong màn thì `veBuocTruoc` đã ghi ?w=kieu — giữ nguyên
  // đọc `urlApp()` (URL app MUỐN), không `location`: Back của trình duyệt đã kéo location lùi về mục cũ, rồi
  // useBackGuard ghi lại urlApp() — đọc location là bỏ sót và ?mua=1 sống lại (đo được 28.10.2026)
  // VỀ TRANG CHỦ từ BẤT KỲ màn nào (ván, Mưa/Tìm Thẻ, online): lau con trỏ màn đó khỏi URL app (29.11.2026 — trước chỉ lau
  // mua/tim; về từ online / thoát ván bằng Back để sót `?online=1` / `?playing=1` → cập nhật/F5 mở lại màn cũ)
  else if (sc === 'menu' && cu !== 'menu' && /(^|[?&])(playing|online|mua|tim|room)=/.test(urlApp())) setUrl(null);
});

/** Hết ván Mưa Thẻ: điểm vào TỔNG XU như mọi ván một mình (không ghi kỷ lục theo cỡ bàn — Mưa Thẻ có
 *  kỷ lục riêng theo số cột trong MuaThe.vue) + một sự kiện GA4. */
function xongMuaThe(kq: { diem: number; cap: number; soCap: number; soCot: number; giay: number }): void {
  store.addScore(kq.diem);
  totalScore.value = store.totalScore();
  suKien('mua_the_ket_thuc', { diem: kq.diem, cap: kq.cap, so_cap: kq.soCap, so_cot: kq.soCot, giay: Math.round(kq.giay) });
}

/** Vào Tìm Thẻ: hình lấy từ BỘ THẺ đang chọn (chốt 26.11.2026); bộ đó ít hơn 12 hình thì trộn mọi theme chơi được. */
const hinhTimThe = computed(() => (symbols.value.length >= 12
  ? symbols.value
  : [...new Set(themes.value.filter(choiDuoc).flatMap((t) => t.symbols))]));

/** Bắt đầu ván Tìm Thẻ: CÙNG sự kiện `van_bat_dau` với ghép cặp — `che_do` tim_the / tim_the_may_<mức>, độ khó ở `tuy_chon`. */
function batDauTimThe(c: TimTheChon): void {
  suKien('van_bat_dau', {
    ...thamSoVanDau(), che_do: cheDoGa(c.doiThu), so_the: c.soThe, tuy_chon: c.doKho,
    so_nguoi: c.doiThu === 'mot' ? 1 : 2, theme: themeIds.value.join(',').slice(0, 100)
  });
}

/**
 * Hết ván Tìm Thẻ (luật thưởng chủ dự án duyệt 26.11.2026):
 *  · xu = điểm của mình, thua vẫn được; đấu Gà mờ 0 xu (cùng lý do với ghép cặp: chống cày máy dễ);
 *  · đấu máy lên sổ tài khoản + bộ đếm thắng máy như ghép cặp; ván MỘT MÌNH chỉ tính số ván / chuỗi ngày
 *    (không có thắng thua) và đồng bộ tổng xu lên tài khoản;
 *  · CHƯA tính Chỉ số trí nhớ (công thức dựa trên ghép cặp). DANH HIỆU nhóm Tìm Thẻ từ 29.11.2026 (`earnedTim`), khoe sau khi
 *    bảng kết quả hiện — cùng nhịp với ván ghép cặp.
 */
function xongTimThe(kq: TimTheKetVan): void {
  const may = kq.doiThu !== 'mot';
  store.addScore(kq.diem);   // mọi mức máy đều có xu (15.12.2026, chủ dự án: "cứ chơi là có xu" — trước Gà mờ 0 xu)
  totalScore.value = store.totalScore();
  if (kq.kyLucMoi) ghiKhoanhKhac('ky_luc');   // Tìm Thẻ một mình phá kỷ lục cũng là lúc vui (xin đánh giá bản 2)
  const tim = { dung: kq.dung };
  if (may) {
    const thang = kq.ketQua === 'thang';
    store.ghiVanBoDem({ thang, may: thang && kq.doiThu !== 'easy', tim });   // bộ đếm thắng máy (danh hiệu) vẫn không tính Gà mờ
    if (thang) ghiVuaThang();
    void taiKhoan.ghiVan({ ketQua: kq.ketQua === 'xong' ? 'hoa' : kq.ketQua, score: kq.diem });
  } else {
    store.ghiVanBoDem({ thang: false, tim });
    void taiKhoan.dongBo();
  }
  const loai = kq.ketQua === 'xong' ? 'thang' : kq.ketQua;
  moKhoa(earnedTim({
    soThe: kq.soThe, doKho: kq.doKho, dung: kq.dung, soLuot: kq.soLuot, doiThu: kq.doiThu, ketQua: kq.ketQua,
    nhanhNhatMs: kq.nhanhNhatMs ?? null, thongKe: thongKeHienTai(taiKhoanMe.value?.wins ?? 0)
  }), { treMs: HIEN_BANG_MS[chonCanh(loai, { kyLuc: kq.kyLucMoi })] + 400 });
  suKien('van_ket_thuc', {
    che_do: cheDoGa(kq.doiThu), ket_qua: kq.ketQua, so_the: kq.soThe, tuy_chon: kq.doKho, giay: kq.giay,
    diem: kq.diem, so_dung: kq.dung, so_luot: kq.soLuot, chuoi_dai: kq.chuoiDai, ky_luc: kq.kyLucMoi,
    ...(kq.man ? { man: kq.man.id, sao: kq.man.sao, qua: kq.man.qua } : {})
  });
}

/* ---------- tuỳ chọn hiển thị ---------- */
watchEffect(() => { document.documentElement.dataset.theme = dark.value ? 'dark' : 'light'; });
watchEffect(applySound);
watch([nen, dark, soundLevel, mode, level, themeIds, playerCount, options], () => {
  store.savePrefs({
    dark: dark.value, nen: nen.value, sound: soundLevel.value !== 'off', soundLevel: soundLevel.value, mode: mode.value,
    level: level.value, themes: themeIds.value, playerCount: playerCount.value,
    options: options.value
  });
});

/** Biểu tượng của MỌI theme đang mở khoá — trần trên của số cặp chơi được, để
 *  bản đồ cấp biết cấp nào không bộ theme nào gánh nổi. */
const maxSymbols = computed(() => new Set(
  themes.value.filter(choiDuoc).flatMap((t) => t.symbols)
).size);

/** Trộn biểu tượng của mọi theme đã chọn, loại trùng. */
const symbols = computed(() => [...new Set(
  themes.value.filter((t) => themeIds.value.includes(t.id)).flatMap((t) => t.symbols)
)]);

function playerList(): PlayerInit[] | undefined {
  // Đấu máy: người chơi luôn đi trước, máy là 'bot' — id này khớp với id mà
  // bộ điều khiển trong useGameSession chờ tới lượt
  if (botLevel.value) {
    const spec = BOT_SPECS[botLevel.value];
    return batDauLoat([
      // Đấu máy LUÔN là "Bạn", không lấy tên đã lưu: tên là chuyện của phòng
      // online (và của nhiều người cùng máy). Lôi tên sót lại từ đó sang đây thì
      // người chơi thấy một cái tên mình chưa từng đặt cho ván này, mà nhánh
      // đấu máy lại không có bước nhập tên để sửa (MenuScreen bỏ bước 'names').
      // Từ 25.11.2026 có HỒ SƠ (tên tự đặt ở màn chào bắt buộc): dùng tên + avatar của mình. Chưa có tên thì vẫn "Bạn".
      { id: 'p1', name: tenToi.value || 'Bạn', avatar: hoSo.value.mat }, // i18n-bo-qua — dữ liệu ván; tenNguoi() dịch lúc vẽ
      { id: 'bot', name: spec.name, avatar: spec.avatar }
    ]);
  }
  if (playerCount.value < 2) return undefined;
  const saved = store.playerNames();
  let k = 0;
  const list: PlayerInit[] = Array.from({ length: playerCount.value }, (_, i) => {
    const l = i > 0 ? mayCung.value[i] : null;
    if (l) return { id: maBot(k++), name: BOT_SPECS[l].name, avatar: BOT_SPECS[l].avatar };
    return { id: `p${i + 1}`, name: saved[i] || t('menu.nguoiN', { n: i + 1 }), ...(i === 0 ? { avatar: hoSo.value.mat } : {}) };   // '' = để trống; người 1 = mình (avatar hồ sơ)
  });
  return batDauLoat(list);
}

/** Nhóm khác (đổi tên, đổi số người, hay đổi MỨC MÁY) thì bắt đầu loạt mới từ 0.
 *  Nhánh đấu máy từng return sớm trước chỗ này, nên đổi từ Gà mờ sang Rồng thần
 *  vẫn mang theo số ván thắng của mức cũ. Khoá có id để "Bạn" vs máy không trùng
 *  với một nhóm người tình cờ cùng tên. */
function batDauLoat(list: PlayerInit[]): PlayerInit[] {
  const key = list.map((p) => `${p.id}:${p.name}`).join('|');
  if (key !== seriesKey.value) {
    seriesKey.value = key;
    seriesWins.value = {};
    soVanLoat.value = 0;
    matLoat = {};
  }
  // MẶT THÚ GIỮ NGUYÊN CẢ LOẠT (15.11.2026, chủ dự án): engine bốc ngẫu nhiên mỗi ván, nên chơi
  // lại là cả bàn đổi mặt. Bàn mới (danh sách đổi) thì bốc lại; bot có mặt cố định, không đụng.
  return list.map((p) => (p.avatar || !matLoat[p.id] ? p : { ...p, avatar: matLoat[p.id] }));
}
/** Mặt engine đã bốc cho từng người của loạt hiện tại — ghi sau mỗi lần vào ván (`launch`). */
let matLoat: Record<string, string> = {};

/** Seed lấy từ ngoài engine để engine giữ tính tất định (dùng chung với server sau này). */
const newSeed = (): number => Math.floor(Math.random() * 0xffffffff) || 1;

/**
 * Trạng thái không nhất quán thì tự chữa: `screen` báo đang chơi mà không có ván
 * nào là bế tắc — vùng chính rỗng và người chơi chỉ còn cách tải lại trang. Đưa
 * về menu và lau URL.
 */
watch(
  () => [screen.value, !!session.game.value] as const,
  ([sc, hasGame]) => {
    if (sc === 'game' && !hasGame) {
      screen.value = 'menu';
      setUrl(null);
    }
  }
);

/*
 * THOÁT VÁN = VỀ BƯỚC TRƯỚC KHI VÀO VÁN (chủ dự án 16.10.2026), không về tận trang chủ.
 * Vào ván thì URL thành `?playing=1` và mất `?w=<bước wizard>`, nên nhớ bước đó lại lúc
 * vào (sessionStorage: F5 giữa ván vẫn còn). Nút thoát trong ván + nút Back đi lối này;
 * bấm LOGO vẫn về trang chủ (luật cũ: logo lau sạch URL). Vào từ lối tắt trang chủ thì
 * không có bước nào → về trang chủ, cũng chính là "trang trước".
 */
const BUOC_TRUOC_KEY = 'mm.buocTruoc';
const docBuocTruoc = (): string | null => { try { return sessionStorage.getItem(BUOC_TRUOC_KEY); } catch { return null; } };
function nhoBuocTruoc(): void {
  const w = new URLSearchParams(location.search).get('w');
  try { if (w) sessionStorage.setItem(BUOC_TRUOC_KEY, w); else sessionStorage.removeItem(BUOC_TRUOC_KEY); } catch { /* bỏ qua */ }
}
/** Về menu, đứng ở bước wizard trước khi vào ván (cách làm như `doiBan`). */
function veBuocTruoc(): void {
  const w = docBuocTruoc();
  backToMenu();
  if (w) ghiQuery(`w=${w}`);
  menuKey.value++;
}
/** Nút thoát trong ván / nút Back: ván đang dở thì hỏi trước. */
const thoatVeBuoc = ref(false);
function thoatVan(): void {
  if (session.game.value && !session.game.value.finished) {
    thoatVeBuoc.value = true; confirmQuit.value = true;
    return;
  }
  veBuocTruoc();
}

function launch(config: GameConfig): void {
  nhoBuocTruoc();
  isRecord.value = false;
  freshAchievements.value = [];
  const g = session.start(config);
  if ((config.players?.length ?? 0) > 1) for (const p of g.players) if (p.avatar) matLoat[p.id] = p.avatar;
  screen.value = 'game';
  setUrl('playing=1');
  persistGame();
}

/**
 * "LUYỆN NGAY" ở màn Chỉ số trí nhớ (25.11.2026): vào thẳng một ván MỘT MÌNH kiểu Chơi nhanh, cỡ bàn gần `soThe`
 * nhất mà theme đang chọn đủ biểu tượng (thiếu thì `startLevel` nuốt lỗi và người chơi đứng yên ở trang chủ).
 */
function luyenTriNho(soThe: number): void {
  showSoTriNho.value = false;
  moChucNang('tri_nho_luyen');
  const du = BOARD_SIZES.filter((b) => b.pairs <= symbols.value.length);
  const ban = du.find((b) => b.pairs * 2 >= soThe) ?? du[du.length - 1];
  if (!ban) return;
  mode.value = 'classic';
  botLevel.value = null;
  playerCount.value = 1;
  startLevel(ban.level);
}

/** Màu hồ sơ ở bảng kết quả ván TRÊN MÁY — cùng nguồn với chip lượt. Ván một mình: không tô (bảng không có hàng người chơi). */
const mauKetQua = (id: string): string | undefined => {
  const ds = session.game.value?.players ?? [];
  return ds.length > 1 ? mauTaiMay(id, ds.map((p) => p.id)) : undefined;
};

/** Vào một cấp. MỌI chế độ đều qua đây, nên chế độ nào cũng có cấp tiếp theo
 *  để chơi tiếp — trước đây chỉ Chiến dịch có, các chế độ khác chơi xong chỉ
 *  còn "chơi lại" và "về trang chủ". */
/*
 * TẤM TRƯỚC KHI VÀO MÀN (02.12.2026, mockup duyệt https://claude.ai/artifact/TpLf89Gfid5hhYWtP1iiF2 — components/TruocVan.vue,
 * lib/truoc-van.ts). Hiện TRƯỚC mọi việc ghi (lượt Thử thách, van_bat_dau, nhớ tuỳ chọn): bấm "Bắt đầu" mới chạy `tiep`; nút phụ
 * (Về bản đồ / Đổi bàn / Về lộ trình) chỉ đóng tấm, không mất lượt, không tính ván bỏ dở. "Chơi lại" ở màn kết quả bỏ qua tấm.
 */
const truocVan = ref<ThongTinTruocVan | null>(null);
let tiepTruocVan: (() => void) | null = null;
/** Việc của nút phụ (thách: Đổi bàn → mở lại Thách mới); không có = chỉ đóng tấm. */
let phuTruocVan: (() => void) | null = null;
function hoiTruocVan(n: NguCanhTruocVan, tiep: () => void, phu?: () => void): void {
  truocVan.value = thongTinTruocVan(n);
  tiepTruocVan = tiep;
  phuTruocVan = phu ?? null;
  suKien('truoc_van', { hanh_dong: 'hien', kieu: n.kieu });
}
function batDauTruocVan(): void {
  const f = tiepTruocVan;
  const kieu = truocVan.value?.kieu;
  truocVan.value = null; tiepTruocVan = null; phuTruocVan = null;
  suKien('truoc_van', { hanh_dong: 'bat_dau', kieu });
  f?.();
}
function dongTruocVan(): void {
  suKien('truoc_van', { hanh_dong: 'thoat', kieu: truocVan.value?.kieu });
  const p = phuTruocVan;
  truocVan.value = null; tiepTruocVan = null; phuTruocVan = null;
  p?.();
}
useBackCloser(32, () => !!truocVan.value, dongTruocVan);

function startLevel(id: number, boQuaTruocVan = false): void {
  // Engine ném lỗi nếu theme đang chọn không đủ biểu tượng cho bàn của cấp —
  // không bắt thì Vue chết giữa render và người chơi nhận màn hình trắng.
  // Bản đồ đã chặn các cấp đó, đây là lưới an toàn cuối.
  try {
    // Chiến dịch giữ nguyên presetConfig: luật của nó do TỪNG MÀN quyết định
    // (mốc sao, tỉ lệ thẻ đặc biệt tăng dần), không phải do người chơi đặt.
    const cfg = mode.value === 'campaign'
      ? presetConfig({ mode: 'campaign', level: id, symbols: symbols.value, seed: newSeed(), players: playerList() })
      : configFromOptions({ options: options.value, level: id, symbols: symbols.value, seed: newSeed(), players: playerList() });
    const vao = (): void => { try { vaoLevel(id, cfg); } catch { /* như dưới */ } };
    if (boQuaTruocVan) { vao(); return; }
    hoiTruocVan({
      cfg, kieu: mode.value === 'campaign' ? 'chien_dich' : botLevel.value ? 'may' : playerCount.value > 1 ? 'nhieu' : 'nhanh',
      level: mode.value === 'campaign' ? campaignSpec(id) : undefined, bot: botLevel.value
    }, vao);
  } catch { /* bản đồ hiện cảnh báo "cần thêm theme" */ }
}
/** Phần THẬT của vào cấp (sau tấm Trước khi vào màn). */
function vaoLevel(id: number, cfg: GameConfig): void {
  {
    xoayLuotDau(cfg);
    suKien('van_bat_dau', {
      ...thamSoVanDau(),
      che_do: kieuVan(), so_the: (cfg.pairs ?? 0) * 2, man: mode.value === 'campaign' ? id : undefined,
      so_nguoi: playerCount.value, theme: themeIds.value.join(',').slice(0, 100),
      tuy_chon: mode.value === 'campaign' ? undefined : tomTatTuyChon()
    });
    levelId.value = id;
    // Màn Chiến dịch (1..60) và khoá cỡ bàn (1..50) là hai thang khác nhau —
    // ghi màn vào `level` là bước chọn số thẻ đọc ra cỡ bàn sai hoặc ném lỗi.
    if (mode.value !== 'campaign') level.value = id;
    // Ván CHƠI NHANH: nhớ cỡ bàn + số người để lần sau bấm ô Chơi nhanh là vào luôn (Prefs.nhanh)
    if (mode.value !== 'campaign' && !botLevel.value) store.savePrefs({ nhanh: { level: id, playerCount: playerCount.value } });
    // Ván ĐẤU MÁY: nhớ máy + cỡ bàn (Prefs.dauMay) — màn Đấu máy một trang điền sẵn lần sau
    if (mode.value !== 'campaign' && botLevel.value) store.savePrefs({ dauMay: { bot: botLevel.value, level: id } });
    session.setBots(banDoMay());
    launch(cfg);
  }
}

/**
 * XOAY VÒNG NGƯỜI ĐI ĐẦU (chủ dự án yêu cầu 11.10.2026) — nhiều người cùng máy và
 * đấu máy. Giữ thứ tự người chơi như đã nhập, ván sau bắt đầu từ người ngay sau
 * người đi đầu ván trước. Ván đầu (hay đổi người) thì bốc ngẫu nhiên một lần.
 * Tắt `shufflePlayers` của engine: chính nó làm lượt đầu ngẫu nhiên mỗi ván.
 * Online làm cùng luật ở server (`prepareGame` trong room.ts).
 */
let nguoiDauTruoc: string | null = null;
function xoayLuotDau(cfg: GameConfig): void {
  if (!cfg.players || cfg.players.length < 2) return;
  // Ván đầu bốc theo SEED của ván (tất định: F5/khôi phục và test ra cùng người)
  cfg.players = xoayNguoiDau(cfg.players, nguoiDauTruoc, new Rng(cfg.seed).next());
  cfg.shufflePlayers = false;
  nguoiDauTruoc = cfg.players[0]!.id;
}

/** Cấp cuối của thang đang chơi: màn Chiến dịch hay khoá cỡ bàn. */
const tranCap = (): number => (mode.value === 'campaign' ? CAMPAIGN_LEVELS : LEVEL_KEYS);

/** Loại ván cho phân tích: chiến dịch · đấu máy (mức) · nhiều người · chơi nhanh một mình. */
function kieuVan(): string {
  // Cùng tên với `van_bat_dau` của hai chế độ này (15.12.2026: trước đây kết thúc / bỏ dở ghi nhầm `choi_nhanh`)
  if (ttDang.value) return 'thu_thach_ngay';
  if (thDang.value) return 'thach_dau';
  if (mode.value === 'campaign') return 'chien_dich';
  if (botLevel.value) return `dau_may_${botLevel.value}`;
  if (playerCount.value > 1) return Object.keys(banDoMay()).length ? 'nhieu_nguoi_may' : 'nhieu_nguoi';
  return 'choi_nhanh';
}

/** Tuỳ chọn ván đang bật, gọn cho GA: `peek2,time1` — bàn trơn là `tron`. */
function tomTatTuyChon(): string {
  const bat = Object.entries(options.value).filter(([, v]) => Number(v) > 0).map(([k, v]) => `${k}${v}`);
  return bat.length ? bat.join(',').slice(0, 100) : 'tron';
}

/** Ván offline BỎ NGANG (thoát / chơi lại / đóng trang khi chưa xong) — biết người chơi nản ở đâu. */
function boVanDo(cach: string): void {
  const g = session.game.value;
  if (screen.value === 'mua-the') { if (cach !== 'choi_lai') suKien('mua_the_bo_do', { cach }); return; }
  if (screen.value === 'tim-the') {
    const d = timTheRef.value?.boDo();
    // CÙNG sự kiện `van_bo_do` với ghép cặp (che_do = tim_the…): so được tỉ lệ bỏ ngang hai kiểu trong một báo cáo
    if (d) suKien('van_bo_do', { che_do: cheDoGa(d.doiThu), cach, so_the: d.soThe, tuy_chon: d.doKho, tien_do: Math.round((d.luot / d.soLuot) * 100), giay: d.giay });
    if (d && d.doiThu !== 'mot' && d.luot > 0 && cach !== 'dong_trang') ghiThuaBoNgang({ dung: 0 });
    return;
  }
  if (!g || g.finished || screen.value !== 'game') return;
  if (botLevel.value && g.isMultiplayer && g.moves > 0 && !thDang.value && !ttDang.value && cach !== 'dong_trang') ghiThuaBoNgang();
  suKien('van_bo_do', {
    che_do: kieuVan(), cach, so_the: g.cards.length,
    man: g.config.mode === 'campaign' ? (levelId.value ?? undefined) : undefined,
    tien_do: Math.round((session.matchedCount.value / Math.max(1, session.totalPairs.value)) * 100),
    giay: Math.round(session.elapsed.value)
  });
}
/*
 * BỎ NGANG VÁN ĐẤU MÁY = THUA (14.12.2026, chủ dự án: "rà soát lại toàn bộ chỗ bàn chơi để đếm cho chính xác"): trước đây thoát /
 * chơi lại giữa ván không đếm gì → thấy sắp thua máy là bấm thoát, tỉ lệ thắng mãi 100%. Nay đã đi ít nhất một nước thì tính MỘT
 * VÁN THUA (0 xu) vào bộ đếm + sổ tài khoản/bảng khách. Đóng trang KHÔNG tính (ván được khôi phục khi mở lại). Ván một mình,
 * chung máy, Thử thách ngày, Thách đấu (máy chủ tự chốt) không qua đây.
 */
function ghiThuaBoNgang(tim?: { dung: number }): void {
  store.ghiVanBoDem({ thang: false, tim });
  void taiKhoan.ghiVan({ ketQua: 'thua', score: 0, achievements: [] });
  moChucNang('bo_ngang_may');
}
const khiRoiTrang = (): void => { boVanDo('dong_trang'); };
onMounted(() => window.addEventListener('pagehide', khiRoiTrang));
onUnmounted(() => window.removeEventListener('pagehide', khiRoiTrang));

/** Nút người chơi bấm ở bảng kết quả. */
const chonKetQua = (h: string): void => { suKien('ket_qua_chon', { hanh_dong: h, che_do: kieuVan() }); };

/** Popup Thần thoại → "Vào chặng 6": về bản đồ Chiến dịch (LevelMap tự cuộn tới màn kế = 76). */
function vaoThanThoai(): void {
  showThanThoai.value = false;
  suKien('mo_khoa_than_thoai', { chon: 'vao' });
  backToMenu();
  void nextTick(() => menuRef.value?.di('chienDich'));
}

function nextLevel(): void {
  if (levelId.value && levelId.value < tranCap()) startLevel(levelId.value + 1);
  else backToMenu();
}

function replay(): void {
  if (ttDang.value) { boThuThach(); return; }
  if (thDang.value) { boThachDau(); return; }
  startLevel(levelId.value ?? level.value, true);   // "Chơi lại": vừa xem tấm rồi — bỏ qua
}

/** Nút ↻ trên HUD (ván một mình / đấu máy): LUÔN hỏi trước khi ván chưa xong (chủ dự án
 *  16.10.2026 — lỡ tay là mất ván). Dùng chung `replay()` với bảng kết quả. */
const confirmChoiLai = ref(false);
useBackCloser(30, () => confirmChoiLai.value, () => { confirmChoiLai.value = false; });
function choiLaiVan(): void {
  const g = session.game.value;
  if (g && !g.finished) { confirmChoiLai.value = true; return; }
  replay();
}

/** "Đổi bàn" ở bảng kết quả: về menu nhưng đứng sẵn ở bước chọn cỡ bàn (hoặc
 *  bản đồ màn nếu là Chiến dịch), giữ nguyên nhánh đang chơi. */
function doiBan(): void {
  backToMenu();
  ghiQuery('w=level');
  menuKey.value++;                     // dựng lại MenuScreen để nó đọc ?w=level
}

function backToMenu(): void {
  if (ttDang.value) { boThuThach(); return; }
  if (thDang.value) { boThachDau(); return; }
  session.stop();
  session.summary.value = null;   // đóng dialog kết quả nếu đang mở
  screen.value = 'menu';
  totalScore.value = store.totalScore();
  clearResume();
}

/*
 * THÁCH ĐẤU ONLINE (10.12.2026, mockup duyệt https://claude.ai/artifact/4RifJp5huH7JDz6kMaUsa6 — lib/thach-dau.ts, màn
 * components/ThachDau.vue). CHỈ KHI BẬT DEBUG (đợt đầu). Ván thách chạy như ván một mình; `thDang` rẽ nhánh kết ván: xu trong ván
 * CỘNG tổng như ván thường (+5.000 thêm cho người thắng cặp), không bảng kết quả — hết cảnh kết ván thì gửi lên rồi mở màn kết quả.
 *  - 'tao': người thách chơi trước; lật hết bàn mới gửi được, lúc đó mới trừ phí 2.000 xu × số người (máy chủ báo `phi`).
 *  - 'dau': người nhận đấu với bản ghi (dải đua trên bàn: xu của họ ở cùng giây chơi). Bỏ ngang cũng gửi = thua.
 */
const showThachDau = ref(false);
const ketThach = ref<KetThachHien | null>(null);
/** Thống kê LỖI thách đấu (12.12.2026, rà soát): mọi màn lỗi đi qua ketThach → một chỗ đếm (hetLuot, dayHop, chuaXong, daDau, het…). */
watch(ketThach, (k) => { if (k?.loai === 'loi') suKien('thach_loi', { loi: k.loi, ben: k.ben ?? 'tao' }); });
const showLichSuVan = ref(false);
const xemLaiVan = ref<{ id: number; nhan?: string; moc?: number } | null>(null);
type ThDang =
  | { kieu: 'tao'; nguoi: thdLib.UngVien[]; link?: boolean; cuoc?: number; ban?: thdLib.BanPhongThach }
  | { kieu: 'dau'; ma: string; tu: thdLib.NguoiCong; bg: TienDoBanGhi; vanDoi: number; link?: boolean; cuoc?: number };
/** THÁCH BẰNG LINK (components/ThachLink.vue): `tao` = chọn bàn để tạo link; `ma` = trang của một link (mở từ ?t=MÃ hoặc vừa tạo). */
const thachLink = ref<{ ma: string; moi?: boolean; ket?: 1 | 0 | -1; n?: number } | null>(null);
const thDang = ref<ThDang | null>(null);
let dangGuiThach = false;
useBackCloser(33, () => showThachDau.value && !xemLaiVan.value && !showLichSuVan.value, () => { showThachDau.value = false; ketThach.value = null; });
const thachTab = ref<'moi' | 'gui' | 'ls'>('moi');
function moThachDau(tab: 'moi' | 'gui' | 'ls' = 'moi'): void {
  ketThach.value = null;
  thachTab.value = tab;
  showThachDau.value = true;
  moChucNang('thach_dau');
}
/** POPUP THÁCH (ThachBao.vue): chỉ khi đang ở trang chủ và không có lớp phủ nào khác (quà, đánh giá, hộp thoại…). */
const thachBaoRanh = computed(() => (screen.value === 'menu' || (screen.value === 'online' && thdLib.tabOnline.value === 'thach' && !onlineRef.value?.dangChoi)) && !thachMoi.value && !thachGuiPop.value && !showThachDau.value && !thachLink.value && !showBxh.value
  && !showAccount.value && !showDanhHieu.value && !showHoSo.value && !showPremium.value && !showDebug.value && !showThuThach.value
  && !showSoTriNho.value && !showHinhNen.value && !showNhac.value && !showHuyHieu.value && !showRules.value && !showBaoLoi.value
  && !showLichSuVan.value && !hopDanhGia.value && !quaCho.value.length && !thDang.value && !thachDangMo.value && !thachDangGui.value);
function moTabThach(): void { thdLib.tabOnline.value = 'thach'; screen.value = 'online'; }
/** THÁCH MỚI (11.12.2026, components/ThachMoi.vue): mở từ tab Thách đấu, hộp thách, hoặc thẻ người chơi ở bảng xếp hạng (điền sẵn). */
const thachMoi = ref<{ soThe?: number; nguoi?: thdLib.UngVien | thdLib.UngVien[]; ban?: thdLib.BanPhongThach } | null>(null);
useBackCloser(34, () => !!thachMoi.value, () => { thachMoi.value = null; });
/** THÁCH LẠI (11.12.2026, màn kết quả mới): mở Thách mới chọn sẵn người vừa đấu, cùng số thẻ. Vẫn tốn một lượt như thường. */
function thachLai(n: thdLib.NguoiCong, soThe: number): void {
  if (!n.tk) return;
  showThachDau.value = false; ketThach.value = null;
  thachMoi.value = { soThe, nguoi: { ...n, tk: n.tk, hang: 0, totalScore: 0 } };
  moChucNang('thach_moi', { tu: 'thach_lai' });
}
/** Thách đấu từ thẻ người chơi mở bằng avatar (16.12.2026): đóng các màn đang phủ rồi mở Thách mới chọn sẵn người đó. */
function thachTuThe(soThe: number, n: thdLib.UngVien): void {
  nguoiDangXem.value = null;
  showBxh.value = false; showThachDau.value = false; ketThach.value = null; thachLink.value = null;
  moChucNang('the_nguoi_thach');
  moThachMoi(soThe, n);
}
function moThachMoi(soThe?: number, nguoi?: thdLib.UngVien): void {
  thachMoi.value = { soThe, nguoi };
  moChucNang('thach_moi', { tu: nguoi ? 'bxh' : 'sanh' });
}
const matToi = (): { mat: string; mau?: string } => ({ mat: hoSo.value.mat || '🙂', mau: hoSo.value.xong ? hoSo.value.mau : undefined });
const nguoiToi = (): PlayerInit[] => [{ id: 'p1', name: tenToi.value || 'Bạn', avatar: hoSo.value.mat }];   // i18n-bo-qua — dữ liệu ván
function vaoVanThach(cfg: GameConfig, d: ThDang): void {
  thDang.value = d;
  showThachDau.value = false;
  thachLink.value = null;
  levelId.value = null;
  session.setBots({});
  suKien('van_bat_dau', { ...thamSoVanDau(), che_do: 'thach_dau', so_the: (cfg.pairs ?? 0) * 2, kieu: d.kieu });
  launch(cfg);
  clearResume();
}
/** "Chơi ván của bạn": bàn 16/20/30/42 thẻ (THACH.SO_THE) kiểu Chơi nhanh cổ điển (không thẻ đặc biệt — luật thách chấm bằng xu). */
function taoThachDau(soThe: number, nguoi: thdLib.UngVien[], link = false, cuoc = 0, ban?: thdLib.BanPhongThach): void {
  const lv = (BOARD_SIZES.find((b) => b.pairs * 2 === soThe) ?? BOARD_SIZES.find((b) => b.pairs * 2 === THACH.SO_THE[0])!).level;
  try {
    // Bàn chọn ở Thách mới (cỡ + bộ thẻ + luật như phòng online; thẻ đặc biệt luôn tắt)
    const cfg = ban
      ? configFromOptions({ options: { ...ban.options, special: 0 }, level: ban.level, symbols: ban.symbols, seed: newSeed(), players: nguoiToi() })
      : presetConfig({ mode: 'classic', level: lv, symbols: symbols.value, seed: newSeed(), players: nguoiToi() });
    banThachCuoi = ban ?? null;
    if (ban) suKien('thach_ban', { so_the: ban.soThe, link: link || undefined, luat: Object.entries(ban.options).filter(([k, v]) => k !== 'special' && v > 0).map(([k, v]) => `${k}${v}`).join(',') || 'thuong' });
    // TẤM GIỚI THIỆU trước ván (11.12.2026, mockup duyệt https://claude.ai/artifact/JxNXPFtTahNRpw6wSjLXnL): "Đặt mốc cho …";
    // nút phụ Đổi bàn = mở lại Thách mới đúng người + bàn (chưa tốn lượt, chưa gửi gì)
    hoiTruocVan(
      { cfg, kieu: 'thach', thach: { vai: 'tao', toi: matToi(), doi: nguoi.map((n) => ({ ten: n.name || t('thd.anDanh'), mat: n.mat, mau: n.mau })), link } },
      () => vaoVanThach(cfg, { kieu: 'tao', nguoi, link, cuoc: link ? 0 : cuoc, ban }),
      () => { thachMoi.value = { soThe, nguoi, ban }; }
    );
  } catch { /* theme không đủ biểu tượng: ở lại màn thách */ }
}
/** Đang nhận bàn (/nhan) → phủ "Đang mở bàn…", chặn bấm Đấu hai lần, popup khác không nháy lên (11.12.2026 rà soát). */
const thachDangMo = ref(false);
/** Người nhận: TẤM GIỚI THIỆU TRƯỚC khi nhận bàn (/nhan = máy chủ bắt đầu tính, bỏ dở quá giờ là thua) — luật đọc từ hộp thư (`luat`).
 *  Link (trang link đã có đủ thông tin) và lời cũ không có hộp thì vào thẳng. */
function dauThachDau(ma: string, vanLink?: number): void {
  if (thachDangMo.value) return;
  const d = vanLink === undefined ? thdLib.hop.value?.den.find((x) => x.ma === ma) : undefined;
  if (!d) { void dauThachDauThat(ma, vanLink); return; }
  const l = d.luat;
  const cfg: GameConfig = {
    mode: 'classic', cols: 0, rows: 0, pairs: Math.floor(d.soThe / 2), symbols: [], seed: 0,
    ...(l?.tim ? { lives: l.tim } : {}), ...(l?.gio ? { timeLimit: l.gio } : {}), ...(l?.xem ? { peekMs: l.xem } : {}), ...(l?.xao ? { shuffleCount: l.xao } : {})
  };
  hoiTruocVan(
    { cfg, kieu: 'thach', thach: { vai: 'nhan', toi: matToi(), doi: [{ ten: d.tu.name || t('thd.anDanh'), mat: d.tu.mat, mau: d.tu.mau }], moc: { xu: d.diem, ms: d.ms } } },
    () => { void dauThachDauThat(ma, vanLink); }
  );
}
async function dauThachDauThat(ma: string, vanLink?: number): Promise<void> {
  if (thachDangMo.value) return;
  // CƯỢC (11.12.2026): người nhận đặt đúng mức người thách chọn — không đủ xu thì chưa cho nhận bàn
  const cuocMoi = vanLink !== undefined ? 0 : thdLib.hop.value?.den.find((d) => d.ma === ma)?.cuoc ?? 0;
  if (cuocMoi > 0 && store.totalScore() < cuocMoi) { sfx.miss(); baoNoi({ loai: 'can', ic: 'canhBao', chu: t('thd.cuoc.canXu', { n: num(cuocMoi) }) }); return; }
  thachDangMo.value = true;
  const r = await thdLib.nhanThach(ma).finally(() => { thachDangMo.value = false; });
  const link = vanLink !== undefined;
  const vanDoi = vanLink ?? thdLib.hop.value?.den.find((d) => d.ma === ma)?.vanId ?? 0;
  if ('loi' in r || !r.dau?.cfg) {
    if (link) { thachLink.value = { ma, n: Date.now() }; return; }   // đã đấu / hết hạn / đầy: trang link tự nói lý do (n: dựng lại trang)
    ketThach.value = { loai: 'loi', loi: 'loi' in r ? r.loi : 'khac' }; void thdLib.taiHop(); return;
  }
  let bg: TienDoBanGhi;
  try { bg = phatLaiThach(r.dau, r.nuoc); } catch { ketThach.value = { loai: 'loi', loi: 'khac' }; return; }
  if (!link && (r.cuoc ?? cuocMoi) > 0) {
    // Thiếu xu lúc trừ (xu đổi giữa lúc kiểm và lúc nhận) → không vào ván; máy chủ tự chốt bỏ dở = thua sau hạn
    const soDuNhan = store.totalScore();
    if (!thdLib.truCuoc(ma, r.cuoc ?? cuocMoi)) {
      // Trả lời thách về hàng chờ (máy chủ cho trong 2 phút) — không thì bị chốt thua mất cược chưa từng trả
      sfx.miss(); baoNoi({ loai: 'can', ic: 'canhBao', chu: t('thd.cuoc.canXu', { n: num(r.cuoc ?? cuocMoi) }) });
      suKien('thach_loi', { loi: 'thieuXuNhan', ben: 'nhan' });
      void thdLib.traThach(ma).finally(() => void thdLib.taiHop()); return;
    }
    suKien('tieu_xu', { noi: 'thach_cuoc', xu: r.cuoc ?? cuocMoi, so_du_truoc: bacSoDu(soDuNhan) });
    totalScore.value = store.totalScore();
  }
  // Thói quen: bao lâu sau khi nhận lời mời thì chơi (giờ, làm tròn) — đo độ "nóng" của lời thách
  const denLuc = link ? undefined : thdLib.hop.value?.den.find((d) => d.ma === ma)?.luc;
  suKien('thach_nhan', { so_the: (r.dau.cfg.pairs ?? 0) * 2, cuoc: link ? 0 : r.cuoc ?? cuocMoi, link: link || undefined, ...(denLuc ? { cho_gio: Math.round((Date.now() - denLuc) / 3_600_000) } : {}) });
  try { vaoVanThach({ ...r.dau.cfg, players: nguoiToi() }, { kieu: 'dau', ma, tu: r.tu, bg, vanDoi, link, cuoc: link ? 0 : r.cuoc ?? cuocMoi }); } catch { ketThach.value = { loai: 'loi', loi: 'khac' }; }
}
/** Dải đua trên bàn (chỉ lúc đấu bản ghi): xu + số cặp của người thách ở CÙNG giây chơi. */
const duaThach = computed(() => {
  const d = thDang.value;
  if (!d || d.kieu !== 'dau' || screen.value !== 'game') return undefined;
  const ms = session.elapsed.value * 1000;   // engine elapsed() tính bằng GIÂY; bản ghi tính ms
  return { ten: d.tu.name, mat: d.tu.mat, mau: d.tu.mau, xu: xuTaiMoc(d.bg, ms), cap: capTaiMoc(d.bg, ms), tongCap: d.bg.capTong, xong: ms >= d.bg.ms };
});
const nhanTrenThach = computed(() => {
  const d = thDang.value;
  if (!d) return undefined;
  return d.kieu === 'tao' ? t('thd.hudTao') : tTen('thd.hudDau', { ten: d.tu.name || t('thd.anDanh') });
});
/** Hết ván thách (thắng / thua / bỏ ngang): gửi lên máy chủ, mở màn kết quả. */
/** Đang gửi kết quả ván thách lên máy chủ → phủ "Đang gửi…" lên trang chủ, không để trang chủ trơ trọi rồi bảng mời/kết quả
 *  mới bật lên sau (chủ dự án 11.12.2026: "chơi xong lại thoát ra trang chủ sau đó mới hiện"). */
const thachDangGui = ref(false);
/** Popup gửi lời thách (đang gửi → thành công / lỗi mạng) — thay hộp "Đang gửi" + màn "Đã gửi" (11.12.2026, mockup duyệt). */
const thachGuiPop = ref<{ trang: 'gui' | 'xong' | 'loi'; nguoi: thdLib.UngVien[]; diem: number | null; ms: number | null; phi: number } | null>(null);
/** Giữ trạng thái "đang gửi" tối thiểu một chút — mạng nhanh thì popup không chớp. */
const choToiThieu = async (tu: number): Promise<void> => { const con = 700 - (Date.now() - tu); if (con > 0) await new Promise((r) => setTimeout(r, con)); };
/** Bấm thông báo thách: đang ở ván (thường hoặc thách) thì để ván yên, về trang chủ mới mở; không thì mở ngay. */
const choMoThachTb = ref(false);
watch(moThachTuTb, () => {
  if (!thdLib.thachMo.value) return;
  if (screen.value === 'game' || thDang.value) { choMoThachTb.value = true; return; }
  thachMoi.value = null; showThachDau.value = false; ketThach.value = null; showBxh.value = false;
  moTabThach();
});
watch(() => screen.value === 'menu' && !thDang.value && !thachDangGui.value && !showThachDau.value, (ranh) => {
  if (ranh && choMoThachTb.value) { choMoThachTb.value = false; moTabThach(); }
});
async function xongThach(boNgang: boolean, thang: boolean): Promise<void> {
  const d = thDang.value;
  const v = session.vanGhi.value;
  thDang.value = null;
  if (!d || dangGuiThach) return;
  dangGuiThach = true;
  thachDangGui.value = !(d.kieu === 'tao' && boNgang);
  try {
    if (d.kieu === 'tao') {
      const soThe = v?.dau.cfg?.pairs ? v.dau.cfg.pairs * 2 : THACH.SO_THE[0];
      // Bỏ ngang lúc đang tạo: quay lại Thách mới với đúng người + số thẻ đã chọn (11.12.2026 rà soát), không bung hộp Đã gửi
      if (boNgang) { ketThach.value = null; moLaiThachMoi = d.link ? null : { soThe, nguoi: d.nguoi, ban: d.ban }; return; }
      // Luật có tim / giờ / lượt: thua giữa chừng vẫn gửi (xu tính tới lúc thua — chủ dự án 11.12.2026); không giới hạn thì phải lật hết
      const guiDuoc = thang || (!!v?.dau.cfg && coGioiHan(v.dau.cfg) && !!session.game.value?.finished);
      if (!v || !guiDuoc) { ketThach.value = { loai: 'loi', loi: 'chuaXong', lai: d.link ? undefined : { soThe, nguoi: d.nguoi } }; return; }
      const batDau = Date.now();
      if (!d.link) {
        // Popup gửi nằm trên TAB THÁCH ĐẤU, không phải trang chủ (11.12.2026, chủ dự án: "đang gửi lời thách hãy để ở trang thách đấu")
        moTabThach();
        const p0 = session.game.value?.players[0];
        thachGuiPop.value = { trang: 'gui', nguoi: d.nguoi, diem: p0 ? p0.score : null, ms: Math.round(session.elapsed.value * 1000), phi: d.nguoi.length * phiMoiNguoi(d.cuoc ?? 0) };
      }
      const r = d.link
        ? await thdLib.taoThach({ link: true, dau: v.dau, nuoc: v.ghi.nuoc })
        : await thdLib.taoThach({ nguoi: d.nguoi.map((n) => n.tk), cuoc: d.cuoc, dau: v.dau, nuoc: v.ghi.nuoc });
      if ('loi' in r) {
        // Mất phản hồi /tao (11.12.2026 rà soát): máy chủ có thể ĐÃ tạo → xem hộp, thấy lời mới thì coi như gửi xong (trừ phí như thường)
        if (r.loi === 'mang' && !d.link) {
          await thdLib.taiHop();
          const tk = new Set(d.nguoi.map((n) => n.tk));
          const g = thdLib.hop.value?.di.find((x) => !x.link && x.luc >= batDau - 120_000 && x.nguoi.length === tk.size && x.nguoi.every((n) => !!n.tk && tk.has(n.tk)));
          if (g) {
            await thdLib.truPhi(g.ma, g.phiNo ?? g.nguoi.length * phiMoiNguoi(g.cuoc ?? 0));
            totalScore.value = store.totalScore();
            await choToiThieu(batDau);
            thachGuiPop.value = { trang: 'xong', nguoi: d.nguoi, diem: g.diem, ms: g.ms, phi: g.nguoi.length * phiMoiNguoi(g.cuoc ?? 0) };
            return;
          }
          thachGuiLai = { nguoi: d.nguoi, cuoc: d.cuoc ?? 0, dau: v.dau, nuoc: v.ghi.nuoc };
          await choToiThieu(batDau);
          if (thachGuiPop.value) thachGuiPop.value = { ...thachGuiPop.value, trang: 'loi' };
          return;
        }
        thachGuiPop.value = null;
        ketThach.value = { loai: 'loi', loi: r.loi, lai: d.link ? undefined : { soThe, nguoi: d.nguoi } };
        return;
      }
      if (d.link) {
        suKien('thach_tao', { link: true, so_the: v.dau.cfg?.pairs ? v.dau.cfg.pairs * 2 : 0, xu: r.diem });
        // Chơi xong ván link: đứng ở TAB THÁCH ĐẤU, đóng trang link không văng ra trang chủ (11.12.2026, chủ dự án báo)
        moTabThach();
        thachLink.value = { ma: r.ma, moi: true };
        return;
      }
      const soDu = store.totalScore();
      await thdLib.truPhi(r.ma, r.phi);   // trừ một lần theo mã + báo máy chủ (rơi thì mở app lần sau trừ bù)
      totalScore.value = store.totalScore();
      suKien('thach_tao', { so_nguoi: d.nguoi.length, so_the: v.dau.cfg?.pairs ? v.dau.cfg.pairs * 2 : 0, xu: r.diem, cuoc: r.cuoc ?? d.cuoc ?? 0 });
      suKien('tieu_xu', { noi: 'thach', xu: r.phi, so_du_truoc: bacSoDu(soDu) });
      await choToiThieu(batDau);
      thachGuiPop.value = { trang: 'xong', nguoi: d.nguoi, diem: r.diem, ms: r.ms, phi: r.phi };
    } else {
      if (!v) { ketThach.value = { loai: 'loi', loi: 'khac' }; return; }
      const r = await thdLib.guiKetThach(d.ma, v.dau, v.ghi.nuoc);
      // Link: lỗi cũng về trang link (người không bật debug không thấy hộp ThachDau — trước đây lỗi im lặng)
      if ('loi' in r) {
        // Mất mạng: kết quả đã lưu ở máy, lib tự gửi bù (mở app / có mạng lại) — không để máy chủ chốt thua oan sau 1 giờ
        if (r.loi === 'mang') thdLib.luuKetCho(d.ma, v.dau, v.ghi.nuoc);
        if (d.link) { if (thdLib.thachMo.value) moTabThach(); thachLink.value = { ma: d.ma, n: Date.now() }; return; }
        ketThach.value = { loai: 'loi', loi: r.loi === 'mang' ? 'mangKet' : r.loi, ben: 'nhan' };
        return;
      }
      // Hiệu quả (12.12.2026, chủ dự án: "đặt thống kê theo dõi hiệu quả và thói quen"): mức cược, link hay lời mời, chênh xu với mốc
      suKien('thach_xong', { ket: r.ket, bo: boNgang || undefined, so_the: v.dau.cfg?.pairs ? v.dau.cfg.pairs * 2 : 0, cuoc: d.cuoc ?? 0, link: d.link || undefined, chenh_xu: r.toi.diem - r.doi.diem });
      if (d.link) { if (thdLib.thachMo.value) moTabThach(); thachLink.value = { ma: d.ma, ket: r.ket }; return; }   // link: về trang link (bảng có dòng của mình)
      ketThach.value = { loai: 'dau', soDu: store.totalScore(), ten: d.tu, cuoc: d.cuoc, ket: r.ket, toi: r.toi, doi: r.doi, vanDoi: d.vanDoi, vanToi: r.vanId, soThe: v.dau.cfg?.pairs ? v.dau.cfg.pairs * 2 : 16 };
    }
  } finally {
    dangGuiThach = false;
    thachDangGui.value = false;
    void thdLib.taiHop().then(() => { totalScore.value = store.totalScore(); });
    if (moLaiThachMoi) { const m = moLaiThachMoi; moLaiThachMoi = null; thachMoi.value = { soThe: m.soThe, nguoi: m.nguoi, ban: m.ban }; }
    else if (!thachLink.value && !thachGuiPop.value) showThachDau.value = true;
  }
}
let moLaiThachMoi: { soThe: number; nguoi: thdLib.UngVien[]; ban?: thdLib.BanPhongThach } | null = null;
/** Ván tạo thách đã chơi xong nhưng /tao mất mạng (và hộp không thấy lời mới) → nút "Gửi lại" dùng đúng ván đó. */
let thachGuiLai: { nguoi: thdLib.UngVien[]; cuoc: number; dau: Parameters<typeof thdLib.taoThach>[0]['dau']; nuoc: Parameters<typeof thdLib.taoThach>[0]['nuoc'] } | null = null;
async function guiLaiThach(): Promise<void> {
  const g = thachGuiLai;
  if (!g || thachDangGui.value) return;
  thachDangGui.value = true;
  const tu = Date.now();
  const pop = thachGuiPop.value;
  if (pop) thachGuiPop.value = { ...pop, trang: 'gui' };
  try {
    const r = await thdLib.taoThach({ nguoi: g.nguoi.map((n) => n.tk), cuoc: g.cuoc, dau: g.dau, nuoc: g.nuoc });
    if ('loi' in r) {
      await choToiThieu(tu);
      if (pop && r.loi === 'mang') { thachGuiPop.value = { ...pop, trang: 'loi' }; return; }
      thachGuiPop.value = null;
      ketThach.value = { loai: 'loi', loi: r.loi, guiLai: r.loi === 'mang' };
      showThachDau.value = true;
      return;
    }
    thachGuiLai = null;
    await thdLib.truPhi(r.ma, r.phi);
    totalScore.value = store.totalScore();
    suKien('thach_tao', { so_nguoi: g.nguoi.length, gui_lai: true, xu: r.diem });
    if (pop) { await choToiThieu(tu); thachGuiPop.value = { trang: 'xong', nguoi: g.nguoi, diem: r.diem, ms: r.ms, phi: r.phi }; }
    else ketThach.value = { loai: 'gui', nguoi: g.nguoi, diem: r.diem, ms: r.ms, phi: r.phi };
  } finally { thachDangGui.value = false; void thdLib.taiHop(); }
}
/** "Chơi lại" ở màn lỗi tạo thách (thua ván của mình / lỗi) — cùng người, cùng số thẻ. */
/** Bàn của ván thách vừa tạo — "Chơi lại" dùng đúng bàn đó (không rơi về bàn cổ điển). */
let banThachCuoi: thdLib.BanPhongThach | null = null;
function choiLaiThach(soThe: number, nguoi: thdLib.UngVien[]): void {
  showThachDau.value = false; ketThach.value = null;
  const b = banThachCuoi && banThachCuoi.soThe === soThe ? banThachCuoi : undefined;
  taoThachDau(soThe, nguoi, false, thdLib.cuocChon.value, b);
}
/** Bỏ ngang ván thách (thoát / chơi lại giữa ván). */
function boThachDau(): void {
  const g = session.game.value;
  const dangDo = !!g && !g.finished;
  // Lấy "thắng" TRƯỚC khi xoá summary (11.12.2026: đọc sau khi xoá → mọi lời thách tự tạo báo "Phải lật hết bàn")
  const thang = session.summary.value?.status === 'won';
  session.stop();
  session.summary.value = null;
  // Hết ván thách: kết quả / popup gửi nằm trên TAB THÁCH ĐẤU, không phải trang chủ (11.12.2026, chủ dự án: "nó phải trên nền
  // của thách đấu"). Ván LINK cũng vậy (11.12.2026, chủ dự án: "chơi ván link vẫn ra ngoài trang chủ" — trước đây về trang chủ
  // ~1 giây lúc gửi rồi trang link mới bật lên, cả người tạo lẫn người nhận). Chỉ bản cổng (chưa mở thách) mới về trang chủ.
  if (thDang.value && (!thDang.value.link || thdLib.thachMo.value)) moTabThach(); else screen.value = 'menu';
  clearResume();
  void xongThach(dangDo, thang);
}
/** Thưởng / hoàn vừa nhận (lib/thach-dau `thuongVua`) → số xu trên thanh trên. */
watch(thdLib.thuongVua, (v) => {
  if (!v) return;
  totalScore.value = store.totalScore();
  // Báo một dòng (11.12.2026 rà soát: thưởng/hoàn trước đây vào ví lặng lẽ)
  const chu = [v.thang ? t('thd.bao.thang', { n: num(v.thang) }) : '', v.hoan ? t('thd.bao.hoan', { n: num(v.hoan) }) : ''].filter(Boolean).join(' · ');
  // Kết quả thách đang (hoặc sắp) hiện hàng ví xu chạy (ViXuThach) → không báo thêm dòng (23.12.2026). Popup người thách bật ngay
  // sau lần tải hộp này nên chờ một nhịp rồi mới xét.
  if (chu) setTimeout(() => { if (!thdLib.viThachHien.value) baoNoi({ loai: 'tot', ic: 'danhHieu', chu, ms: 4500 }); }, 900);
});

/* ---------- ghi kết quả khi ván kết thúc ---------- */
watch(session.summary, (s) => {
  clearTimeout(resultTimer);
  showResult.value = false;
  const game = session.game.value;
  if (!s || !game) return;
  // THỬ THÁCH / THÁCH ĐẤU rẽ nhánh và `return` sớm bên dưới → `van_ket_thuc` phải gửi ở đây (15.12.2026, GA từng ghi 0 ván xong)
  if (ttDang.value || thDang.value) {
    suKien('van_ket_thuc', {
      che_do: kieuVan(), ket_qua: s.status === 'won' ? 'thang' : 'thua', so_the: game.cards.length, giay: s.seconds,
      man: ttDang.value ? ttDang.value.cua + 1 : undefined
    });
  }
  if (ttDang.value) {
    // Lượt THỬ THÁCH: xu giữ lại (không cộng tổng), không bảng kết quả — hết cảnh kết ván thì về màn lộ trình
    ghiLuotThuThach(s.status === 'won', s.score, s.status === 'won' ? 'thang' : 'thua', s.seconds, game.players[0]?.quen ?? 0);
    thdLib.luuVanVuaXong('ttn', session.vanGhi.value, s.status === 'won' ? 'thang' : 'thua');
    // TÍNH VÀO CHỈ SỐ TRÍ NHỚ (16.12.2026, chủ dự án: "tính luôn thử thách hàng ngày vào chỉ số trí nhớ")
    ghiVanTriNho(hienTriNho.value ? game.players[0] : undefined, game.totalPairs);
    resultTimer = setTimeout(veLoTrinhThuThach, HIEN_BANG_MS[canhVan()]);
    return;
  }
  if (thDang.value) {
    // Ván THÁCH ĐẤU: xu ăn được CỘNG VÀO TỔNG như ván thường (chủ dự án 10.12: "cộng vào tổng chứ"), không bảng kết quả —
    // hết cảnh kết ván thì gửi lên + mở màn kết quả thách
    store.addScore(s.score);
    totalScore.value = store.totalScore();
    // ĐẾM LÀ MỘT VÁN + gửi lên sổ như ván đấu máy (11.12.2026, chủ dự án: "kkk có chơi vài ván thách đấu rồi, bạn ko cộng
    // vào à") — trước đây chỉ cộng xu ở máy: số ván đứng yên, tài khoản không nhận xu ván thách ở máy chủ.
    store.ghiVanBoDem({ thang: s.status === 'won' });
    void taiKhoan.ghiVan({ ketQua: s.status === 'won' ? 'thang' : 'thua', score: s.score });
    // TÍNH VÀO CHỈ SỐ TRÍ NHỚ (16.12.2026, chủ dự án: "chơi thách đấu cũng phải được tính vào chỉ số trí nhớ") — ván một
    // người, chấm trên lượt của chính người chơi như ván thường
    ghiVanTriNho(hienTriNho.value ? game.players[0] : undefined, game.totalPairs);
    resultTimer = setTimeout(boThachDau,HIEN_BANG_MS[canhVan()]);
    return;
  }
  // LỊCH SỬ VÁN: ván một mình / đấu máy (nhiều người chung máy thì không — không biết ai cầm máy)
  if (!game.isMultiplayer || botLevel.value) {
    thdLib.luuVanVuaXong(game.config.mode === 'campaign' ? 'cd' : botLevel.value ? 'may' : 'nhanh', session.vanGhi.value,
      session.loaiKetCuc.value === 'thang' || (!game.isMultiplayer && s.status === 'won') ? 'thang' : session.loaiKetCuc.value === 'hoa' ? 'hoa' : 'thua',
      game.config.mode === 'campaign' ? String(levelId.value ?? '') : '');
  }
  // Thắng: để pháo hoa + vỗ tay chiếm sóng 5 giây rồi popup mới vào
  // Cùng lý do với bản online (OnlineGame.vue): 5 giây nhìn bàn đứng im là lâu
  // thật, mà hiệu ứng vẫn chạy tiếp phía sau bảng nên rút xuống không mất gì.

  const player = game.players[0]!;
  suKien('van_ket_thuc', {
    che_do: kieuVan(), ket_qua: session.loaiKetCuc.value, so_the: game.cards.length,
    man: game.config.mode === 'campaign' ? (levelId.value ?? undefined) : undefined,
    sao: s.stars, hoan_hao: !!s.hoanHao, giay: s.seconds,
    // 01.12.2026: thua vì đâu (het_gio | het_tim | het_luot | dau_hang) — chỉnh độ khó Chiến dịch theo đúng thứ gắt
    ly_do: s.status === 'lost' ? ({ timeout: 'het_gio', 'no-lives': 'het_tim', 'no-moves': 'het_luot', forfeit: 'dau_hang' } as const)[s.reason as 'timeout'] : undefined
  });
  if (!game.isMultiplayer) {
    const id = levelId.value ?? level.value;
    // Cấp và kỷ lục ghi RIÊNG: saveLevel mở cấp sau (chế độ không xếp sao thì
    // 1 sao = đã qua), saveResult giữ kỷ lục và cộng điểm vào tổng.
    // Lần ĐẦU thắng màn 75 (chặng 6 chưa mở): popup mở khoá Thần thoại — xét TRƯỚC saveLevel (nó mở màn 76)
    showThanThoai.value = s.status === 'won' && game.config.mode === 'campaign' && id === MAN_THAN_THOAI - 1
      && store.unlockedLevel() <= id;
    if (s.status === 'won') store.saveLevel(game.config.mode, id, Math.max(1, s.stars), s.score, !!s.hoanHao);
    isRecord.value = s.status === 'won'
      && store.saveResult(game.config.mode, id, {
        score: s.score, moves: s.moves, seconds: s.seconds
      });
    // THUA VẪN CÓ XU (15.12.2026, chủ dự án: "cứ chơi là có xu"): saveResult (cộng tổng) chỉ chạy khi thắng nên khách thua
    // một mình / Chiến dịch được 0 xu — trong khi tài khoản thì máy chủ cộng `s.score` qua ghiVan (lệch nhau), đấu máy thua vẫn có.
    if (s.status !== 'won' && s.score > 0) store.addScore(s.score);
    store.ghiVanBoDem({ thang: s.status === 'won', hoanHao: s.status === 'won' && player.misses === 0 });
    if (s.status === 'won') ghiVuaThang();   // xin đánh giá lúc về trang chủ (lib/xin-danh-gia.ts)
    // Khoảnh khắc vui hơn thắng thường (xin đánh giá bản 2): phá kỷ lục · qua màn CHỐT (vương miện) chiến dịch
    if (isRecord.value) ghiKhoanhKhac('ky_luc');
    if (s.status === 'won' && game.config.mode === 'campaign' && levelId.value && laManChot(campaignSpec(levelId.value))) ghiKhoanhKhac('man_chot');
    ghiVanTriNho(hienTriNho.value ? player : undefined, game.totalPairs);
    const dat = earned({
      summary: s,
      mode: game.config.mode,
      cells: game.cards.length,
      misses: player.misses,
      lives: game.config.lives ?? null,
      peekMs: game.config.peekMs ?? 0,
      livesLeft: player.lives,
      levelId: levelId.value ?? undefined,
      options: game.config.mode === 'campaign' ? null : options.value,
      themeIds: themeIds.value, timeLimit: game.config.timeLimit ?? null, gio: new Date().getHours(),
      thongKe: thongKeHienTai(taiKhoanMe.value?.wins ?? 0)
    });
    freshAchievements.value = moKhoa(dat, { treMs: HIEN_BANG_MS[canhVan()] + 400 });
    // Có tài khoản thì ván này đi lên sổ của người chơi — một lần, ở đây.
    void taiKhoan.ghiVan({
      ketQua: s.status === 'won' ? 'thang' : 'thua', score: s.score,
      boardKey: `${game.config.mode}:L${id}`, moves: s.moves, seconds: s.seconds, achievements: dat
    });
  } else {
    // Ván thi đấu cũng phải được cộng vào tổng tích luỹ, nếu không chơi nhiều
    // người cả buổi mà điểm vẫn đứng yên — và theme khoá theo điểm nên người
    // hay chơi cùng bạn bè không bao giờ mở được gì. Lấy điểm người dẫn đầu:
    // đây là thành tích của MÁY này, không phân biệt được ai đang cầm.
    // Đấu bot MỞ được cấp sau, nhưng chỉ khi NGƯỜI THẮNG (hoặc hoà).
    //
    // Vì sao không phải "bàn sạch là mở": trong ván đấu bot thì phần lớn bàn do
    // BOT dọn. Chọn Bot siêu đẳng rồi ngồi xem nó phá là mở hết cấp mà không
    // chơi gì — thang cấp mất nghĩa. Ngược lại, cấm hẳn thì ai chỉ đấu bot lại
    // mắc mãi ở cấp 1. Thắng bot là bằng chứng đã chơi được cấp này; muốn dễ
    // thì hạ mức bot xuống, vẫn phải tự lật đủ cặp.
    if (botLevel.value && session.thang.value) {   // `thang` xét cả trường hợp bot dẫn đầu
      store.saveLevel(game.config.mode, levelId.value ?? level.value, 1, 0);
    }
    // Đấu máy: chỉ cộng điểm CỦA NGƯỜI. Mọi mức kể cả Gà mờ đều có xu (15.12.2026, chủ dự án: "cứ chơi là có xu";
    // trước mức Dễ 0 xu để khỏi cày — người chơi thắng Gà mờ cả chục ván mà bảng xếp hạng đứng im, tưởng lỗi).
    if (botLevel.value) {
      const diemNguoi = s.ranking.find((r) => r.id !== 'bot')?.score ?? 0;
      store.addScore(diemNguoi);
      // Đấu máy là ván CỦA MỘT NGƯỜI nên lên sổ tài khoản được; kết cục đọc
      // `loaiKetCuc` (hoà là kết cục thứ ba). Nhiều người chung máy thì KHÔNG:
      // không biết ai đang cầm máy.
      // Danh hiệu đấu máy (hạ gà cứng… rồng thần) xét theo KẾT CỤC CỦA NGƯỜI
      const thangMay = session.loaiKetCuc.value === 'thang';
      // Thắng Gà mờ không tính vào bộ đếm thắng máy (cùng lý do không cộng điểm)
      store.ghiVanBoDem({ thang: thangMay, may: thangMay && botLevel.value !== 'easy', hoanHao: thangMay && player.misses === 0 });
      if (thangMay) ghiVuaThang();   // xin đánh giá lúc về trang chủ (lib/xin-danh-gia.ts)
      // Trí nhớ chấm trên lượt của CHÍNH NGƯỜI nên đấu máy mức nào cũng ghi (kể cả Dễ)
      ghiVanTriNho(hienTriNho.value ? s.ranking.find((r) => !laBot(r.id)) : undefined, game.totalPairs);
      const dat = earned({
        summary: s, mode: game.config.mode, cells: game.cards.length,
        misses: player.misses, lives: game.config.lives ?? null, peekMs: game.config.peekMs ?? 0,
        livesLeft: player.lives, options: options.value, botLevel: botLevel.value,
        ketQua: session.loaiKetCuc.value,
        themeIds: themeIds.value, timeLimit: game.config.timeLimit ?? null, gio: new Date().getHours(),
        thongKe: thongKeHienTai(taiKhoanMe.value?.wins ?? 0)
      });
      freshAchievements.value = moKhoa(dat, { treMs: HIEN_BANG_MS[canhVan()] + 400 });
      void taiKhoan.ghiVan({
        ketQua: session.loaiKetCuc.value, score: diemNguoi, achievements: dat
      });
    } else {
      const diemChung = s.ranking.find((r) => !laBot(r.id))?.score ?? 0;
      store.addScore(diemChung);   // điểm MÁY không cộng vào tổng
      /*
       * CHUNG MÁY LÊN BẢNG XẾP HẠNG (09.12.2026, chủ dự án đồng ý — người chơi "bi" chơi 2 người chung máy có 10.840 xu mà không
       * có tên trên bảng): trước đây ván chung máy chỉ cộng tổng trên máy, KHÔNG đếm ván (server chỉ hiện ai có `matches > 0`)
       * và không gửi lên. Nay: đếm là MỘT VÁN của máy (không tính thắng — tự chơi 2 người không mở được danh hiệu thắng) và gửi
       * điểm người dẫn đầu như tổng trên máy; khách → guiKhach, tài khoản → /api/me/van (kết cục 'hoa'). Server vẫn chặn cày
       * (mỗi 30 giây tối đa một ván).
       */
      store.ghiVanBoDem({ thang: false });
      void taiKhoan.ghiVan({ ketQua: 'hoa', score: diemChung, achievements: [] });
    }
    soVanLoat.value++;
    // Tỷ số loạt: hoà thì không ai được cộng
    const champ = s.ranking[0];
    if (champ && !isDraw(s.ranking)) {
      seriesWins.value = { ...seriesWins.value, [champ.name]: (seriesWins.value[champ.name] ?? 0) + 1 };
    }
  }
  totalScore.value = store.totalScore();
  progressRev.value++;
  // Bảng kết quả vào khi phần chính của cảnh đã chạy xong. Đặt SAU khi biết kỷ
  // lục (isRecord) vì cảnh kỷ lục dài hơn cảnh thắng thường.
  resultTimer = setTimeout(() => { showResult.value = true; }, HIEN_BANG_MS[canhVan()]);
  // Gợi ý tính SAU khi đã cộng ván này (điểm, bộ đếm, danh hiệu vừa mở)
  goiYVan.value = game.isMultiplayer && !botLevel.value
    ? null
    : chonGoiY(new Set(daCo.value), thongKeHienTai(taiKhoanMe.value?.wins ?? 0), themeKhoa.value);
  try { sessionStorage.removeItem(RESUME_KEY); } catch { /* bỏ qua */ }
});

/**
 * Có nút "Cấp tiếp theo" bấm được hay không.
 *
 * Chơi MỘT MÌNH thì phải hỏi store: thua thì cấp sau chưa mở, nút vẫn bấm được
 * là nhảy vào cấp bị khoá — bản đồ khoá nó nhưng nút thì không biết.
 *
 * Các nhánh khác (nhiều người cùng máy, đấu máy) mở sẵn hết cấp nên luôn đi tiếp
 * được, thắng hay thua cũng vậy — cùng luật với bản đồ cấp ở MenuScreen.
 */
const hasNext = computed(() => {
  void progressRev.value;                   // đếm để computed chạy lại sau mỗi ván
  const id = levelId.value;
  if (!id || id >= tranCap()) return false;
  const soloLadder = playerCount.value < 2 && !botLevel.value;
  if (!soloLadder) return true;
  return (mode.value === 'campaign' ? store.unlockedLevel() : store.unlockedKey()) > id;
});
</script>

<template>
  <!-- Icon bay lơ lửng sau các màn menu — KHÔNG có trong lúc chơi (xem IconBay.vue) -->
  <!-- …kể cả Mưa Thẻ: icon bay giữa các lá đang rơi trông như một lá nữa -->
  <!-- Mây trôi (03.12.2026, MayTroi.vue): lớp riêng sau lá bài bay; trong ván thì đứng yên -->
  <!-- Vật động trên hình nền quốc gia (03.12.2026, VatDong.vue): thuyền, cáp treo, xe trên cầu…; trong ván đứng yên -->
  <VatDong :dung="dangChoiNen" />
  <MayTroi :dung="dangChoiNen" />
  <IconBay v-if="!dangChoiNen" />
  <!-- Lá bài rơi như cánh hoa — riêng hình nền Hoa anh đào (LaRoi.vue), cùng luật với icon bay: không rơi lúc đang chơi
       (kể cả bàn online). GIỮ component, chỉ bật `dung`: lá đang rơi rơi hết rồi nghỉ, không biến mất giữa trời -->
  <LaRoi v-if="canh === 'anh-dao'" :dung="dangChoiNen" />
  <!-- Sao băng thưa: chỉ đi kèm hình nền hành tinh (Premium), không có lúc đang chơi Mưa Thẻ -->
  <!-- Hiệu ứng ghép cặp Premium (lib/hieu-ung-premium.ts) — lớp vẽ chung cho ván offline + online -->
  <GhepPremiumFx />
  <SaoBang v-if="canh !== 'goc' && canh !== 'anh-dao' && screen !== 'mua-the'" />
  <TopBar
    ref="topBar"
    :debug="debug"
    @update:debug="xinDebug" @mo-debug="showDebug = true" @premium="premiumTu = 'menu'; showPremium = true" @hinh-nen="showHinhNen = true" @nhac-nen="showNhac = true" @mo-pm="moTuCaiDat"
    :nen="nen" :sound-level="soundLevel" :total-score="totalScore" :nhac="nhacBat" :bai-nhac="baiNhac" :nhac-ngau-nhien="nhacNgauNhien"
    :danh-hieu="{ co: Math.max(0, dsHien.filter((a) => daCo.includes(a.id)).length - vuaMo.length - dangKhoe), tong: dsHien.length }"
    @danh-hieu="showDanhHieu = true"
    :dung-yen="screen !== 'menu'"
    :trong-van="vanDangChay"
    @set-nhac="datNhac"
    :account="taiKhoanSan" :bxh-mo="showBxh" :signed-in="!!taiKhoanMe" :avatar="taiKhoanMe?.avatar"
    @set-nen="nen = $event"
    :rung="rungBat" :co-rung="rung.coTheRung()"
    @toggle-rung="rungBat = !rungBat; if (rungBat) rung.ghep(1)"
    @account="showAccount = true"
    @ho-so="showHoSo = true"
    @xep-hang="showBxh = true"
    @set-sound="(l: SoundLevel) => { soundLevel = l; applySound(); }"
    :ten-tk="taiKhoanMe?.name"
    @rules="showRules = true"
    @bao-loi="showBaoLoi = true"
    @cycle-sound="cycleSound"
    @home="goHome"
  />

  <!-- ĐỔI MÀN TỨC THÌ, KHÔNG HIỆU ỨNG (chủ dự án 16.10.2026: thoát ván mà còn thấy
       trang trượt/mờ là "không được nhanh"). Bản cũ mờ + trượt 10px ~0,3 giây, hai màn
       chồng nhau một nhịp — đừng dựng lại. -->
  <ThanhTrai v-if="coThanhTrai" :muc="mucTrai" :da-co="daCoSet" :tk="thongKe" @di="diTrai" />
  <SidebarPhai
    v-if="coSidebarPhai" :phong="screen !== 'online'"
    @vao="(ma: string) => { sfx.select(); if (dangDoVan()) goHome(); else vaoPhongThiDau(ma); }"
    @online="sfx.select(); if (dangDoVan()) goHome(); else { thdLib.tabOnline.value = 'phong'; screen = 'online'; }" @bxh="tamDungVan(); showBxh = true"
  />
  <main :class="{ 'co-trai': coThanhTrai, 'co-phai': coSidebarPhai }">
    <MenuScreen
      ref="menuRef"
      @doi-nen="nen = dark ? 'sang' : 'toi'"
      v-if="screen === 'menu'"
      :key="menuKey"
      :themes="themes"
      :mode="mode"
      :level="level"
      :theme-ids="themeIds"
      :player-count="playerCount"
      :bot-level="botLevel"
      :may-cung="mayCung"
      :options="options"
      :total-score="totalScore"
      :symbol-count="symbols.length"
      :max-symbol-count="maxSymbols"
      @update:mode="mode = $event"
      @update:level="level = $event"
      @update:theme-ids="themeIds = $event"
      @update:player-count="playerCount = $event"
      @update:bot-level="botLevel = $event"
      @update:may-cung="mayCung = $event"
      @update:options="options = $event"
      @start-level="startLevel"
      @online="screen = 'online'"
      @vao-phong="(ma: string) => { sfx.select(); vaoPhongThiDau(ma); }"
      @mua-the="nhoBuocTruoc(); screen = 'mua-the'"
      @tim-the="nhoBuocTruoc(); timMan = null; screen = 'tim-the'"
      @tim-man="vaoManTim"
      @so-tri-nho="showSoTriNho = true"
      :thu-thach="thuThachO" @thu-thach="moThuThach" :che="showThuThach"
      :goi-y="goiYTrangChu" :chuoi-ngay="chuoiNgayNay" :man-chien-dich="manChienDich"
      @chinh-phuc="(id: string) => { const a = byId(id); if (a) chinhPhuc(a); }"
    />

    <OnlineScreen
      v-else-if="screen === 'online'"
      :key="onlineKey"
      ref="onlineRef"
      :join-code="joinCode"
      :tao-ngay="taoPhongKhiVao"
      @back="screen = 'menu'; joinCode = ''; taoPhongKhiVao = false"
      @thach-dau="(k: 'gui' | 'ls') => moThachDau(k)" @thach-vao="(ma: string) => dauThachDau(ma)" @thach-moi="moThachMoi()" @thach-xem="(id: number, nhan: string, moc?: number) => { xemLaiVan = { id, nhan, moc } }"
    />

    <MuaThe
      v-else-if="screen === 'mua-the'"
      ref="muaTheRef"
      :themes="themes"
      @thoat="veBuocTruoc"
      @bat-dau="(soCot: number) => suKien('mua_the_bat_dau', { so_cot: soCot })"
      @ket-thuc="xongMuaThe"
    />

    <TimThe
      v-else-if="screen === 'tim-the'"
      :key="`tim-${timMan ?? 0}`"
      ref="timTheRef"
      :hinh="hinhTimThe"
      :man="timMan ? manTim(timMan) : null"
      @man-tiep="(id: number) => { timMan = id; }"
      @thoat="veBuocTruoc"
      @bat-dau="batDauTimThe"
      @ket-thuc="xongTimThe"
    />

    <GameScreen
      v-else-if="screen === 'game' && session.game.value"
      :session="session"
      :game="session.game.value"
      :level-id="levelId ?? undefined"
      :series-wins="seriesWins"
      :nhan-tren="nhanTrenTT ?? nhanTrenThach"
      :nhan-thach="!!thDang"
      :dua="duaThach"
      :thu-thach="!!ttDang"
      @quit="thoatVan"
      @choi-lai="choiLaiVan"
    />

    <!-- Nhánh CUỐI bắt buộc phải có. Trước đây chuỗi kết thúc ở điều kiện
         `session.game.value`, nên trạng thái nào không khớp là vùng chính RỖNG:
         thanh trên vẫn hiện (nó ở ngoài) mà giữa trang trắng xoá, và không có
         đường nào thoát ngoài tải lại. Watcher bên dưới tự đưa về menu; khối này
         là lưới an toàn cho một frame giữa hai trạng thái. -->
    <MenuScreen
      @doi-nen="nen = dark ? 'sang' : 'toi'"
      v-else
      :key="`fallback-${menuKey}`"
      :themes="themes"
      :mode="mode"
      :level="level"
      :theme-ids="themeIds"
      :player-count="playerCount"
      :bot-level="botLevel"
      :may-cung="mayCung"
      :options="options"
      :total-score="totalScore"
      :symbol-count="symbols.length"
      :max-symbol-count="maxSymbols"
      @update:mode="mode = $event"
      @update:level="level = $event"
      @update:theme-ids="themeIds = $event"
      @update:player-count="playerCount = $event"
      @update:bot-level="botLevel = $event"
      @update:may-cung="mayCung = $event"
      @update:options="options = $event"
      @start-level="startLevel"
      @online="screen = 'online'"
      @mua-the="nhoBuocTruoc(); screen = 'mua-the'"
      @tim-the="nhoBuocTruoc(); timMan = null; screen = 'tim-the'"
      @tim-man="vaoManTim"
      @so-tri-nho="showSoTriNho = true"
      :thu-thach="thuThachO" @thu-thach="moThuThach" :che="showThuThach"
      :goi-y="goiYTrangChu" :chuoi-ngay="chuoiNgayNay" :man-chien-dich="manChienDich"
      @chinh-phuc="(id: string) => { const a = byId(id); if (a) chinhPhuc(a); }"
    />
  </main>

  <!-- Kho hình + gradient cho <OptionIcon>. Mount ĐÚNG MỘT LẦN: id gradient là
       toàn cục, nhiều bản sao thì mọi icon lấy chung một màu. -->
  <IconDefs />
  <DoNhip v-if="debug && doNhip" />

  <TaiKhoanDialog v-if="showAccount" @pha-ky-luc="phaKyLuc" @close="showAccount = false" @danh-hieu="showAccount = false; showDanhHieu = true" @xep-hang="showAccount = false; showBxh = true" />
  <BangXepHang v-if="showBxh" :xu="totalScore" @close="showBxh = false" @thach="thachDau" @thach-dau="(n: number, nguoi: thdLib.UngVien) => { showBxh = false; moThachMoi(n, nguoi); }" @mo-thach="moThachTuBxh" />
  <DanhHieuDialog
    v-if="showDanhHieu" :da-co="daCoSet" :tk="thongKe" :theme-khoa="themeKhoa"
    @close="showDanhHieu = false" @chinh-phuc="chinhPhuc"
  />
  <MoKhoaFx />
  <!-- Xem thử hiệu ứng (chế độ debug): dựng cảnh 4,5 giây rồi tự gỡ -->
  <KetCucFx
    v-if="xemFx" :key="xemFx.key" xem-thu
    :loai="xemFx.loai" :seed="xemFx.seed" :ky-luc="xemFx.kyLuc" mot-minh
  />

  <DebugDialog
    v-if="showDebug && debug" :do-nhip="doNhip"
    @close="showDebug = false"
    @lai-thu-thach="showDebug = false; laiThuThach()"
    @update:do-nhip="doNhip = $event"
    @xem-fx="(fx: XemFx) => { showDebug = false; xemThuFx(fx); }"
    @mua-the="showDebug = false; nhoBuocTruoc(); screen = 'mua-the'"
    @so-tri-nho="showDebug = false; showSoTriNho = true"
    @premium="showDebug = false; premiumTu = 'debug'; showPremium = true"
    @tat="debug = false; showDebug = false"
  />
  <SoTriNho v-if="showSoTriNho" @close="showSoTriNho = false" @luyen="luyenTriNho" />
  <!-- Tấm trước khi vào màn (lib/truoc-van, 02.12.2026) -->
  <TruocVan v-if="truocVan" :tt="truocVan" @bat-dau="batDauTruocVan" @phu="dongTruocVan" />
  <!-- Hộp lời nhắn xin đánh giá (lib/xin-danh-gia, 02.12.2026) -->
  <!-- Quà từ Lật Thẻ (lib/qua.ts) — vd cảm ơn góp ý -->
  <HopQua />
  <NvXongPopup />
  <ThachBao v-if="dangDebug || thdLib.THACH_CONG_KHAI" :ranh="thachBaoRanh" @hien="(h: string) => { if (h !== 'gt' && screen === 'menu') moTabThach(); }" @dau="(ma: string) => dauThachDau(ma)" @mo="moTabThach" @xem="(id: number, nhan: string, moc?: number) => { xemLaiVan = { id, nhan, moc } }" @da-gui="moThachDau('gui')" />
  <HopDanhGia v-if="hopDanhGia" :ly="hopDanhGia.ly" :lan="hopDanhGia.lan" :thu="hopDanhGia.thu" @dong="hopDanhGia = null" />
  <ThuThachNgay
    v-if="showThuThach" :key="`ttn-${ttTrangThai.ngay}-${ttLai}`" :trang-thai="ttTrangThai" :vua-xong="ttVuaXong" :xu-vua="ttXuVua"
    :chuoi="chuoiTT" :moc-vua="ttMocVua" :debug="debug"
    @close="showThuThach = false; ttVuaXong = null" @vao="vaoCuaThuThach" @nhan="nhanThuThach"
    :xu="totalScore" @bo-cho="boChoThuThach"
    @da-xem="daXemLuatThuThach" @lai="ttLai++; laiThuThach()"
  />
  <!-- THÁCH ĐẤU + LỊCH SỬ VÁN (10.12.2026, debug trước — lib/thach-dau.ts) -->
  <ThachMoi
    v-if="thachMoi && thachMo" :xu="totalScore" :so-the="thachMoi.soThe" :dau-tien="thachMoi.nguoi ?? null" :ban="thachMoi.ban ?? null"
    @close="thachMoi = null" @tao="(b: thdLib.BanPhongThach, ds: thdLib.UngVien[], c: number) => { thachMoi = null; taoThachDau(b.soThe, ds, false, c, b); }" @tao-link="(b: thdLib.BanPhongThach) => { thachMoi = null; taoThachDau(b.soThe, [], true, 0, b); }"
  />
  <ThachDau
    v-if="showThachDau && thachMo" :key="ketThach ? `k-${ketThach.loai}` : `hop-${thachTab}`" :xu="totalScore" :ket="ketThach" :tab="thachTab"
    @close="showThachDau = false; ketThach = null" @tao-moi="showThachDau = false; ketThach = null; moThachMoi()" @tao-link="(n: number) => taoThachDau(n, [], true)" @mo-link="(ma: string) => { thachLink = { ma } }" @dau="dauThachDau"
    @xem="(id: number, nhan: string, moc?: number) => { xemLaiVan = { id, nhan, moc } }" @lich-su="showLichSuVan = true" @xong-ket="ketThach = null; showThachDau = false; thdLib.tabOnline.value = 'thach'; screen = 'online'"
    @thach-lai="thachLai" @gui-lai="guiLaiThach" @choi-lai="choiLaiThach"
  />
 <ThachGui
    v-if="thachGuiPop" :trang="thachGuiPop.trang" :nguoi="thachGuiPop.nguoi" :diem="thachGuiPop.diem" :ms="thachGuiPop.ms" :phi="thachGuiPop.phi"
    @xong="thachGuiPop = null" @xem="thachGuiPop = null" @gui-lai="guiLaiThach"
  />
  <div v-if="(thachDangGui && !thachGuiPop) || thachDangMo" class="thach-gui-phu" role="status" aria-live="polite">
    <div class="thach-gui-hop"><LoaderCircle :size="22" :stroke-width="2.6" class="thach-gui-quay" aria-hidden="true" />{{ thachDangMo ? t('thd.dangMoBan') : t('bl.dangGui') }}</div>
  </div>
  <ThachLink
    v-if="thachLink" :key="`${thachLink.ma ?? 'tao'}-${thachLink.ket ?? ''}-${thachLink.n ?? ''}`" :ma="thachLink.ma" :moi="thachLink.moi" :ket="thachLink.ket"
    @close="thachLink = null" @dau="(ma: string, v: number) => dauThachDau(ma, v)"
    @xem="(id: number, nhan: string, moc?: number) => { xemLaiVan = { id, nhan, moc } }"
  />
  <LichSuVan v-if="showLichSuVan && thachMo" @dong="showLichSuVan = false" @xem="(id: number) => { xemLaiVan = { id } }" />
  <XemLaiVan v-if="xemLaiVan" :key="xemLaiVan.id" :id="xemLaiVan.id" :nhan="xemLaiVan.nhan" :moc="xemLaiVan.moc" @dong="xemLaiVan = null" />
  <!-- Bấm avatar người chơi ở bất kỳ đâu → thẻ người chơi (lib/xem-nguoi.ts) -->
  <XemNguoiHop
    v-if="nguoiDangXem" :key="nguoiDangXem.tk" :n="nguoiDangXem" :xu="totalScore" :chi-xem="trongVan || trongPhongOnline"
    @close="nguoiDangXem = null" @thach="thachTuThe"
  />
  <MatKhauDebug v-if="hoiMkDebug" @dung="hoiMkDebug = false; debug = true" @dong="hoiMkDebug = false" />
  <BangPremium v-if="showPremium && (debug || hienVienPremium)" :tu="premiumTu" :nhac-hien="nhacHien" :nhac-dang="nhacBat && soundLevel !== 'off' ? baiThat : null" @close="if (premiumTu === 'qua') batChiNutPremium(); showPremium = false" @mo="moTuPremium" />
  <ChonHinhNen v-if="showHinhNen && (debug || hienPremium)" @close="showHinhNen = false" />
  <ChonHuyHieu v-if="showHuyHieu" @close="showHuyHieu = false" />
  <ChonNhac v-if="showNhac" :nhac="nhacBat" :bai="baiNhac" :ngau-nhien="nhacNgauNhien" @chon="datNhac" @close="showNhac = false" />
  <!-- HỒ SƠ NGƯỜI CHƠI (25.11.2026): màn chào BẮT BUỘC (chưa xong là chặn), tấm sửa mở từ menu -->
  <BaoLoiDialog v-if="showBaoLoi" @xong="showBaoLoi = false" />
  <!-- Dải báo chung ngoài màn online — chỉ bản cổng game cần (báo quà Premium); màn online tự gắn bản của nó, đừng gắn hai bản cùng lúc -->
  <!-- Dải báo chung ngoài màn online (màn online tự gắn bản của nó): báo quà Premium ở bản cổng, và "Giờ vàng: ×2 xu" ở mọi bản -->
  <DaiBao v-if="screen !== 'online'" />
  <HoiNhacGioVang v-if="hienHoiGv && screen === 'menu'" @close="hienHoiGv = false" />
  <HoSoDialog v-if="canMoChao" kieu="chao" />
  <HoSoDialog v-else-if="showHoSo" kieu="sua" @xong="showHoSo = false" @tai-khoan="showHoSo = false; showAccount = true" />

  <CaiAppDialog v-if="hienCai" @close="dongCai" />

  <RulesDialog
    v-if="showRules" :debug="debug"
    @close="showRules = false"
    @update:debug="xinDebug"
  />

  <ConfirmDialog
    v-if="confirmChoiLai"
    :title="t('choiLai.tieuDe')"
    :body="t('choiLai.than')"
    :confirm-label="t('choiLai.nut')"
    @confirm="boVanDo('choi_lai'); confirmChoiLai = false; replay()"
    @cancel="confirmChoiLai = false"
  />

  <LoiMoi @vao="vaoPhongMoi" />
  <ThiDau @vao="vaoPhongThiDau" />
  <ConfirmDialog
    v-if="hoiBoVanMoi"
    :title="t('moi.boVan.tieuDe')"
    :body="t('moi.boVan.than')"
    :confirm-label="t('moi.boVan.nut')"
    @confirm="dongYBoVanMoi"
    @cancel="huyBoVanMoi"
  />

  <ConfirmDialog
    v-if="confirmQuit"
    :title="t('thoat.tieuDe')"
    :body="thDang?.kieu === 'dau' ? t('thd.thoatDau') : thDang ? t('thd.thoatTao') : t('thoat.than')"
    :confirm-label="t('thoat.nut')"
    @confirm="boVanDo('thoat'); confirmQuit = false; if (thoatVeBuoc) veBuocTruoc(); else { menuKey++; backToMenu(); }"
    @cancel="confirmQuit = false"
  />

  <!--
    THẮNG · THUA · HOÀ phải nhìn ra KHÁC NHAU. `status === 'won'` chỉ là "bàn
    đã sạch", nên thua bot cũng từng được pháo hoa — xem `session.loaiKetCuc`.
    Ván offline thua thì trước đây trống trơn, giống hệt một ván đang chơi dở.
    Hình cụ thể bốc theo seed trong `lib/ketcuc-fx.ts`, không nằm ở đây.
  -->
  <KetCucFx
    v-if="session.summary.value && screen === 'game'"
    :loai="session.loaiKetCuc.value"
    :seed="session.game.value?.config.seed"
    :ky-luc="isRecord"
    :mot-minh="motMinh"
  />

  <ResultDialog
    v-if="session.summary.value && showResult"
    @chi-so="showSoTriNho = true"
    :summary="session.summary.value"
    :is-record="isRecord"
    :star-misses="session.game.value?.config.starMisses"
    :so-cap="session.game.value?.totalPairs"
    :show-stars="!!levelId"
    :multiplayer="!!session.game.value?.isMultiplayer"
    :mau-cua="mauKetQua"
    :minh-ket-cuc="session.minhKetCuc.value"
    :fresh-achievements="freshAchievements"
    :goi-y="goiYVan"
    @chinh-phuc="chinhPhuc"
    :series-wins="seriesWins"
    :so-van="soVanLoat"
    :nguoi-choi="session.game.value?.players"
    :has-next="hasNext"
    :level-id="levelId ?? level"
    @replay="chonKetQua('choi_lai'); replay()"
    @next="chonKetQua('man_tiep'); nextLevel()"
    @menu="chonKetQua('ve_menu'); backToMenu()"
    @doi-ban="chonKetQua('doi_ban'); doiBan()"
  />
  <ThanThoaiDialog
    v-if="showThanThoai && showResult && session.summary.value"
    @vao="vaoThanThoai"
    @dong="showThanThoai = false; suKien('mo_khoa_than_thoai', { chon: 'de_sau' })"
  />
</template>

<style scoped>
/* Phủ "Đang gửi…" sau ván thách (11.12.2026) — chặn bấm vào trang chủ trong lúc chờ máy chủ */
.thach-gui-phu { position: fixed; inset: 0; z-index: 90; display: grid; place-items: center; background: rgba(10, 16, 40, .45); }
.thach-gui-hop { display: flex; align-items: center; gap: 10px; padding: 14px 22px; border-radius: 18px; background: var(--panel-solid); color: var(--text); font-weight: 800; font-size: 16px; box-shadow: 0 6px 0 rgba(0, 0, 0, .18), 0 12px 28px rgba(0, 0, 0, .25); }
.thach-gui-quay { color: var(--accent, #3b82f6); animation: thach-gui-quay 1s linear infinite; }
@keyframes thach-gui-quay { to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) { .thach-gui-quay { animation-duration: 3s; } }
main {
  /* position: relative để màn đang rời (.screen-leave-active, inset: 0) neo
     theo đây thay vì theo viewport */
  position: relative;
  flex: 1; min-height: 0; display: flex; justify-content: center;
  padding: 12px; overflow-y: auto;
}
/* Cột app đã cố định bề rộng (440px trên desktop, full trên mobile) nên panel
   chỉ cần chiếm trọn chỗ — không còn chặn 760px hay ghim 820px theo viewport. */
main > * { width: 100%; }
</style>
