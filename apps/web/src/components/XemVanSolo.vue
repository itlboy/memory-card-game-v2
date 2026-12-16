<script setup lang="ts">
import ChuTen from '@/components/ChuTen.vue';
/**
 * MÀN NGƯỜI XEM VÁN CHƠI MỘT MÌNH CỦA NGƯỜI KHÁC (02.12.2026, mockup duyệt https://claude.ai/artifact/LFxgEJ3vLzAfZuDUQSk2cC màn 2;
 * lib/xem-van.ts). Bàn chỉ để XEM (khoá chạm), thanh emoji đáy màn như phòng online (khoá khi người chơi tắt tương tác),
 * nút "Mời … chơi cùng" → OnlineScreen tạo phòng + gửi lời mời (như nút Mời ở sảnh).
 */
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import { ChevronLeft } from 'lucide-vue-next';
import ChipXem from './ChipXem.vue';
import { mauKhac, tenToi } from '@/lib/ho-so';
import { BOARD_SIZES, type Card, type Player, type QuickEmoji } from '@mm/engine';
import EmojiBlast from './EmojiBlast.vue';
import BaoGhiNho from './BaoGhiNho.vue';
import BoardGrid from './BoardGrid.vue';
import HudBar from './HudBar.vue';
import PlayerStrip from './PlayerStrip.vue';
import GhepFx from './GhepFx.vue';
import ChuoiFx from './ChuoiFx.vue';
import BanVongTim from './BanVongTim.vue';
import { anhEmoji } from '@/lib/emoji';
import EmojiDock from './EmojiDock.vue';
import { vXemNguoi } from '@/lib/xem-nguoi';
import MatNguoi from './MatNguoi.vue';
import OptionIcon from './OptionIcon.vue';
import DongXu from './DongXu.vue';
import { useBoardFit } from '@/composables/useBoardFit';
import { useBackCloser } from '@/composables/useBackGuard';
import { t, tTen } from '@/lib/i18n';
import { sfx } from '@/lib/audio';
import { clock, num } from '@/lib/format';
import { moChucNang } from '@/lib/phan-tich';
import {
  banXem, cheDoXem, daCoKetQua, dangXem, datPhienXem, dongHoXem, emojiXem, goiXem, ketQuaXem, khungXem, loaiXem, nguoiMat, taoGuong, thaEmoji,
  nguoiMatDung, thoiXemVan, toiMatNoi, vanHet, vanXem, xemVanCua, type GoiMua, type GoiTim, type GuongCap
} from '@/lib/xem-van';
import { useGameSession } from '@/composables/useGameSession';
import ResultDialog from './ResultDialog.vue';
import KetCucFx from './KetCucFx.vue';
import MatBot from './MatBot.vue';
import { HIEN_BANG_MS, chonCanh, type LoaiKetCuc } from '@/lib/ketcuc-fx';
import { BOT_SPECS, laBotId, type BotLevel } from '@mm/engine';
import { tenLoaiVan } from '@/lib/ten-loai-van';

/** `hd`: hoạt động của ván lấy từ dòng sảnh (số thẻ, loại) — dựng sẵn bàn úp lúc chờ gói đầu. */
const props = defineProps<{ sid: string; coMoi: boolean; hd?: Record<string, string | number | boolean> | null }>();
const emit = defineEmits<{ thoat: []; moi: [n: { sid: string; ten: string; mat: string }] }>();

/*
 * XEM VÁN BẰNG SỰ KIỆN (04.12.2026): engine CỦA RIÊNG người xem, dựng từ seed + luật rồi phát lại từng nước của người chơi
 * (lib/xem-van `khungXem` mỗi khung hình) — điểm, chuỗi, đồng hồ, hiệu ứng tự tính bằng chính useGameSession. Phải đăng ký
 * TRƯỚC `xemVanCua` để khởi đầu tới là có chỗ nạp.
 */
const phien = useGameSession({ xem: { dongHo: dongHoXem, moiKhung: khungXem } });
datPhienXem(phien);
xemVanCua(props.sid);
moChucNang('xv_xem');
onUnmounted(() => { datPhienXem(null); thoiXemVan(); });
/** Đang vẽ bằng engine phát lại (không phải ảnh chụp). */
const laSk = computed(() => cheDoXem.value === 'sk' && !!phien.game.value);
const gSk = computed(() => (laSk.value ? phien.game.value : null));
function thoat(): void { sfx.select(); emit('thoat'); }
useBackCloser(30, () => true, thoat);

const v = computed(() => banXem.value);
/*
 * CHỜ GÓI ĐẦU (02.12.2026, chủ dự án: "loading khi vào phòng xem rất xấu… hay cứ hiện sẵn bàn úp rồi loading"): dựng sẵn bàn
 * ÚP đúng số thẻ của ván (từ dòng sảnh) + nhãn nhỏ "Đang kết nối…" trên bàn — không lớp phủ đen, không chữ đầu màn kiểu cũ.
 */
const cho = computed(() => !goiXem.value && !laSk.value);
const laTim = computed(() => props.hd?.l === 'tim' || props.hd?.l === 'timcd');
const coBanCho = computed(() => {
  const the = Number(props.hd?.the) || 0;
  if (!the || laTim.value || props.hd?.l === 'mua') return null;
  const b = BOARD_SIZES.find((x) => x.pairs * 2 === the);
  const cols = b?.cols ?? Math.max(2, Math.round(Math.sqrt(the * 0.6)));
  return { the, cols, rows: b?.rows ?? Math.ceil(the / cols) };
});
const theCho = computed<Card[]>(() => Array.from({ length: coBanCho.value?.the ?? 0 }, (_, i) => ({ index: i, pairId: -1, symbol: '' })));
const rong = new Set<number>();
const { wrap, fitStyle, xoay } = useBoardFit(() => (gSk.value ? { cols: gSk.value.config.cols, rows: gSk.value.config.rows }
  : v.value ? { cols: v.value.cols, rows: v.value.rows } : coBanCho.value ? { cols: coBanCho.value.cols, rows: coBanCho.value.rows } : null));
const cards = computed<Card[]>(() => (v.value?.cards ?? []).map((c) => ({
  index: c.index, pairId: -1, symbol: c.symbol ?? '',
  ...(c.power ? { power: c.power as Card['power'] } : {}), ...(c.blank ? { blank: true } : {})
})));
const faceUp = computed(() => new Set((v.value?.cards ?? []).filter((c) => c.state === 'up').map((c) => c.index)));
const matched = computed(() => new Set((v.value?.cards ?? []).filter((c) => c.state === 'matched').map((c) => c.index)));
const nguoi = computed(() => v.value?.players.find((p) => p.id === v.value?.currentId) ?? v.value?.players[0]);
const loai = computed(() => tenLoaiVan(dangXem.value?.hd ?? null));

/* GƯƠNG GHÉP CẶP (GameScreen `goiCap`, app ≥ 1.11.65): đúng prop HudBar / PlayerStrip / BoardGrid / GhepFx của người chơi →
   màn xem dùng lại chính các component đó (chủ dự án: "giao diện người xem gần giống người đang chơi thật"). Gói cũ không có
   gương thì vẽ dạng gọn như trước. */
const guong = computed<GuongCap | null>(() => (gSk.value ? taoGuong(phien, gSk.value, vanXem.value?.ui?.lv)
  : loaiXem.value === 'cap' ? ((goiXem.value as { g?: GuongCap } | null)?.g ?? null) : null));
/* Dải báo trên bàn: mình mất mạng > người chơi mất kết nối > người chơi tạm dừng */
const baoTrenBan = computed(() => {
  const ten = dangXem.value?.ten ?? '';
  if (toiMatNoi.value) return t('xv.toiMat');
  // Vào nền ngay sau khi tạm dừng (nước cuối máy chủ có là tạm dừng): báo tạm dừng, không báo mất kết nối
  if (nguoiMat.value && nguoiMatDung.value) return tTen('xv.tamDung', { ten });
  if (nguoiMat.value) return tTen('xv.nguoiMat', { ten });
  if (laSk.value && phien.paused.value && !phien.summary.value) return tTen('xv.tamDung', { ten });
  return null;
});
const nguoiStrip = computed(() => (guong.value?.pl ?? null) as Player[] | null);
const scoreBump = ref(0);
const goc = ref<HTMLElement | null>(null);
/** Đích của điểm bay — như GameScreen `scoreTarget`: ô Điểm ở HUD, hay ô điểm trong chip người đang chơi. */
function diemDich(): Element | null {
  const g = guong.value, root = goc.value;
  if (!g || !root) return null;
  return g.hud.multiplayer && g.cur ? root.querySelector(`[data-pts-for="${g.cur}"]`) : root.querySelector('[data-score-target] b');
}

/* TÌM THẺ (gói `k: 'tim'`): vẽ bằng chính BanVongTim của màn chơi, khoá chạm */
const tim = computed(() => (loaiXem.value === 'tim' ? goiXem.value as unknown as GoiTim : null));
/* MƯA THẺ (gói `k: 'mua'`): giếng tự đo; lá trượt tới vị trí mới trong đúng nhịp gửi (150ms) nên nhìn liền mạch */
const mua = computed(() => (loaiXem.value === 'mua' ? goiXem.value as unknown as GoiMua : null));
const gieng = ref<HTMLElement | null>(null);
const gW = ref(0), gH = ref(0);
let ro: ResizeObserver | undefined;
onMounted(() => { ro = new ResizeObserver(() => { gW.value = gieng.value?.clientWidth ?? 0; gH.value = gieng.value?.clientHeight ?? 0; }); });
watch(gieng, (el) => { ro?.disconnect(); if (el) ro?.observe(el); });
onUnmounted(() => ro?.disconnect());
const laMua = computed(() => {
  const m = mua.value;
  if (!m || !gW.value) return [];
  // Ô VUÔNG như bàn người chơi (lá cao = rộng): cạnh ô theo chiều chật hơn, cả bàn căn giữa giếng
  const o = Math.min(gW.value / m.soCot, gH.value / m.soHang), laW = Math.max(8, o - 8);
  const x0 = (gW.value - o * m.soCot) / 2, y0 = (gH.value - o * m.soHang) / 2;
  return m.la.map(([id, cot, y, sym, co]) => ({
    id, sym, chon: !!(co & 1), an: !!(co & 2), sai: !!(co & 4), w: laW,
    tf: `translate(${x0 + cot * o + (o - laW) / 2}px, ${y0 + y * o + (o - laW) / 2}px)`
  }));
});

/* Thanh emoji: cùng dạng `o` mà EmojiDock nhận (useOnlineRoom); người xem không có nút nói nhanh */
const thanh = {
  spectator: { value: true },
  emojiReady: computed(() => !!dangXem.value?.tt),
  emojiCooldown: { value: 0 },
  sendEmoji: (e: string) => { thaEmoji(e); moChucNang('xv_emoji', { e }); },
  sendSay: () => {}
};
/* Bong bóng emoji như phòng online: mỗi người xem một bong bóng (thả tiếp thì thay), EmojiBlast tự tìm chỗ neo */
const bongEmoji = { emojiBong: computed(() => {
  const theoAi = new Map<string, { from: string; name: string; emoji: QuickEmoji; key: number }>();
  for (const x of emojiXem.value) {
    const ten = x.toi ? tenToi.value : (x.ten ?? '');
    theoAi.set(ten, { from: `xem:${ten}`, name: ten, emoji: x.e as QuickEmoji, key: x.id });
  }
  return [...theoAi.values()];
}) };

/*
 * KẾT QUẢ CHO NGƯỜI XEM (03.12.2026, mockup duyệt https://claude.ai/artifact/JtDggu7xCDgSw8uGmJ5fEV): gói mang `kq` → ĐÚNG bảng kết
 * quả của người chơi (ResultDialog chế độ `nguoiXem`): thắng/thua, sao, điểm, tỉ số; hàng phản ứng (tối đa `PU_TOI_DA` mỗi
 * bảng); "Xem ván tiếp của …" (ẩn bảng, chờ trên bàn) / "Về sảnh". KHÔNG đẩy người xem ra nữa: người chơi Chơi lại → dải
 * "… vào ván mới!" đếm 3-2-1; về trang chủ → "… đã nghỉ"; thoát giữa ván → "… đã rời ván" (cả hai tự về sảnh sau 5 giây).
 */
const PU_TOI_DA = 3;
/* Xem bằng sự kiện phát trễ `DEM_MS`: kết quả tới trước nước cuối → chờ bàn phát lại xong rồi mới ăn mừng (quá 1,5 giây thì thôi chờ) */
const khoiCho = ref(false);
let henCho: ReturnType<typeof setTimeout> | undefined;
watch(ketQuaXem, (k, cu) => {
  if (!k) { clearTimeout(henCho); khoiCho.value = false; }
  else if (!cu) henCho = setTimeout(() => { khoiCho.value = true; }, 1500);
}, { immediate: true });
onUnmounted(() => clearTimeout(henCho));
const kq = computed(() => (ketQuaXem.value && (!laSk.value || phien.summary.value || khoiCho.value) ? ketQuaXem.value : null));
const kqKhoa = computed(() => { const k = kq.value; return k ? `${k.s.score}|${k.s.moves}|${k.s.seconds}|${k.lv ?? ''}|${k.s.reason}` : ''; });
const anKq = ref(false);
const soPu = ref(0);
const vanMoi = ref(0);
let henMoi: ReturnType<typeof setInterval> | undefined;
/*
 * CẢNH KẾT VÁN CHO NGƯỜI XEM (15.12.2026, chủ dự án: "xem người khác chơi… ko có hiệu ứng thắng thua"): CÙNG KetCucFx của người
 * chơi, dưới góc nhìn NGƯỜI CHƠI (thắng/thua/hoà; một mình xong ván = thắng; kỷ lục), bảng kết quả hiện sau nhịp `HIEN_BANG_MS`.
 */
const fxXem = ref<{ loai: LoaiKetCuc; kyLuc: boolean; seed: number } | null>(null);
const kqTre = ref(false);
let henKqTre: ReturnType<typeof setTimeout> | undefined;
onUnmounted(() => clearTimeout(henKqTre));
const coApp = typeof document !== 'undefined' && !!document.getElementById('app');
function chayFxXem(): void {
  const k = kq.value;
  if (!k) return;
  // `lk` = kết cục chính máy người chơi đang diễn; thiếu (app cũ) thì suy ra như trước
  const loai: LoaiKetCuc = k.lk ?? k.kc ?? (k.tt || k.s.status === 'won' ? 'thang' : 'thua');
  const kyLuc = !!k.rec && loai === 'thang';
  let seed = 7;
  for (const c of kqKhoa.value) seed = (seed * 31 + c.charCodeAt(0)) >>> 0;
  fxXem.value = { loai, kyLuc, seed: k.sd ?? gSk.value?.config.seed ?? seed };
  // Xem bằng sự kiện: phiên phát lại đã phát tiếng thắng ở nước cuối; ảnh chụp / Tìm Thẻ thì phát ở đây
  if (!laSk.value) { if (loai === 'hoa') sfx.win(); else if (loai === 'thang') sfx.victory(); }
  kqTre.value = false; clearTimeout(henKqTre);
  henKqTre = setTimeout(() => { kqTre.value = true; }, HIEN_BANG_MS[chonCanh(loai, { kyLuc })]);
}
// Bảng bên người chơi đã mở → mở luôn bên này (không đợi hết giờ của riêng mình)
watch(() => !!kq.value?.mo, (mo) => { if (mo) { clearTimeout(henKqTre); kqTre.value = true; } }, { flush: 'post' });
watch(kqKhoa, (k, cu) => {
  if (!k) { fxXem.value = null; kqTre.value = false; clearTimeout(henKqTre); }
  if (k) { if (kq.value?.mo) fxXem.value = null; else chayFxXem();   /* vào xem lúc bảng đã mở: khỏi diễn lại */ anKq.value = false; soPu.value = 0; moChucNang('xv_ket_qua', { thang: kq.value?.kc ? kq.value.kc === 'thang' : kq.value?.s.status === 'won' }); return; }
  if (cu && !vanHet.value) {
    // Người chơi vào ván mới (bảng kết quả bên họ đóng) — đếm 3-2-1 trên bàn
    clearInterval(henMoi);
    vanMoi.value = 3;
    henMoi = setInterval(() => { vanMoi.value -= 1; if (vanMoi.value <= 0) clearInterval(henMoi); }, 1000);
  }
});
function phanUng(e: string): void {
  if (soPu.value >= PU_TOI_DA) return;
  soPu.value += 1;
  thaEmoji(e);
  moChucNang('xv_phan_ung', { e });
}
function xemTiep(): void { sfx.select(); anKq.value = true; moChucNang('xv_xem_tiep'); }
function veSanh(): void { moChucNang('xv_ve_sanh'); thoat(); }
const mauCuaKq = (id: string): string | undefined => (kq.value?.mc ? kq.value.mc[id] : laBotId(id) ? undefined : dangXem.value?.mau);

// Ván hết / người chơi rời: báo (đã nghỉ / rời ván) rồi 5 giây sau về sảnh
const henVe = ref<ReturnType<typeof setTimeout> | undefined>();
const nghi = ref(false);
/*
 * ĐỢI XEM XONG KẾT QUẢ (16.12.2026): thử thách ngày / thách đấu thì người chơi rời bàn ngay sau cảnh ăn mừng → máy chủ báo hết ván
 * khi bảng kết quả vừa mở. Giữ bảng ít nhất `GIU_KQ_MS` rồi mới báo "đã nghỉ". `hetHien` = lúc màn xem thật sự coi là hết.
 */
const GIU_KQ_MS = 5000;
const hetHien = ref(false);
let bangMoLuc = 0, henHet: ReturnType<typeof setTimeout> | undefined;
watch(kqTre, (m) => { if (m) bangMoLuc = Date.now(); });
function coiNhuHet(): void { clearTimeout(henHet); hetHien.value = true; henVe.value = setTimeout(() => emit('thoat'), 5000); }
watch(vanHet, (h) => {
  if (!h) return;
  nghi.value = daCoKetQua.value; clearInterval(henMoi); vanMoi.value = 0;
  const con = !kq.value || anKq.value ? 0 : kqTre.value ? bangMoLuc + GIU_KQ_MS - Date.now() : HIEN_BANG_MS.thang + GIU_KQ_MS;
  if (con <= 0) coiNhuHet(); else henHet = setTimeout(coiNhuHet, con);
});
watch(anKq, (a) => { if (a && vanHet.value && !hetHien.value) coiNhuHet(); });
onUnmounted(() => { clearTimeout(henHet); clearTimeout(henVe.value); clearInterval(henMoi); });

/*
 * ÂM THANH NHƯ NGƯỜI CHƠI (02.12.2026, chủ dự án: "vào màn chơi chưa có âm thanh"): so gói mới với gói trước —
 * lá mới ngửa → lật · thêm cặp → ăn (kèm chuỗi) · cặp sai / tráo / mất mạng → đúng tiếng của màn chơi · có kết quả → thắng.
 * Mưa Thẻ: điểm tăng → ăn. Gói đầu tiên chỉ ghi nhận, không kêu.
 */
let truoc: { up: Set<number>; cap: number; sai: string; trao: number; mang: number; xong: boolean; diem: number } | null = null;
// Đường sự kiện: tiếng do chính useGameSession phát (cùng `handle` với người chơi) — ở đây chỉ cho ảnh chụp
watch(goiXem, () => {
  const g = guong.value, vv = v.value, m = mua.value;
  const up = new Set((vv?.cards ?? []).filter((c) => c.state === 'up').map((c) => c.index));
  const nay = {
    up, cap: vv?.matchedPairs ?? 0, sai: (g?.wrong ?? []).join(','), trao: g?.swap?.key ?? 0,
    mang: g?.hud.lifeLostKey ?? 0, xong: !!vv?.summary, diem: m?.diem ?? 0
  };
  const t0 = truoc;
  truoc = nay;
  if (!t0) return;
  if (nay.xong && !t0.xong) return;   // tiếng kết ván: chayFxXem
  if (nay.cap > t0.cap) sfx.match(g?.gain?.chuoi ?? 1);
  else if (nay.sai && nay.sai !== t0.sai) sfx.miss();
  else if ([...up].some((i) => !t0.up.has(i))) sfx.flip();
  if (nay.trao && nay.trao !== t0.trao) sfx.swap();
  if (nay.mang > t0.mang) sfx.lifeLost();
  if (m && nay.diem > t0.diem) sfx.match(1);
});

function moi(): void {
  const d = dangXem.value;
  if (!d) return;
  sfx.select();
  moChucNang('xv_moi');
  emit('moi', { sid: d.sid, ten: d.ten, mat: d.mat });
}
</script>

<template>
  <section ref="goc" class="xv game" :style="fitStyle">
    <!-- GƯƠNG: HUD + dải người chơi y như màn của người chơi; nút trái của HUD = thoát xem -->
    <template v-if="guong">
      <!-- KHUÔN Y NHƯ XEM PHÒNG ONLINE (02.12.2026, chủ dự án so ảnh: "khác quá"): HUD (quay lại · đồng hồ · ô phải) + dải
           người chơi (điểm nằm ở dải, nên HUD ở chế độ nhiều người) + bàn + thanh emoji. Không dòng "Đang xem", không nút to. -->
      <HudBar v-bind="guong.hud" :score-bump="scoreBump" @quit="thoat">
        <template #phai>
          <span class="xv-phai">
            <button v-if="coMoi && dangXem" class="thach th-nho th-xanh xv-nut-moi" type="button" :aria-label="t('xv.moiCung', { ten: dangXem.ten })" @click="moi">{{ t('on.sanh.moiNgay') }}</button>
            <ChipXem v-if="dangXem?.ds?.length" :xem="dangXem.ds" :toi="tenToi" />
          </span>
        </template>
      </HudBar>
      <PlayerStrip v-if="nguoiStrip" :players="nguoiStrip" :series-wins="vanXem?.ui?.sw ?? guong.sw" :current-id="guong.cur" :turn-left="guong.turnLeft" :bonus-for="guong.bonusFor" />
    </template>
    <!-- TÌM THẺ (15.12.2026, chủ dự án: "tìm thẻ giao diện chưa được giống"): CÙNG khuôn HUD của TimThe — viên xu + lượt, dải
         người chơi khi đấu máy; nút trái = thoát xem (chỗ nút tạm dừng của người chơi) -->
    <template v-else-if="tim">
      <div class="xt-hud">
        <button class="tron thach xt-nut" type="button" :aria-label="t('menu.quayLai')" @click="thoat"><ChevronLeft :size="22" /></button>
        <div class="vien"><DongXu :size="22" /><b>{{ num(tim.nguoi[0]?.diem ?? 0) }}</b></div>
        <span class="gian" />
        <button v-if="coMoi && dangXem" class="thach th-nho th-xanh xv-nut-moi" type="button" :aria-label="t('xv.moiCung', { ten: dangXem.ten })" @click="moi">{{ t('on.sanh.moiNgay') }}</button>
        <ChipXem v-if="dangXem?.ds?.length" :xem="dangXem.ds" :toi="tenToi" />
        <div class="vien luot">{{ t('tt.luot', { n: Math.min(tim.luot + 1, tim.soLuot), tong: tim.soLuot }) }}</div>
      </div>
      <div v-if="tim.nguoi.length > 1" class="xt-nguoi">
        <div v-for="(n, i) in tim.nguoi" :key="i" class="khay-nho ng" :class="{ toi: i === 0 }">
          <span class="av" :style="{ background: n.may ? mauKhac(0) : dangXem?.mau }">
            <MatBot v-if="n.may" :mat="BOT_SPECS[n.may as BotLevel]?.avatar ?? ''" /><MatNguoi v-else :mat="dangXem?.mat ?? ''" />
          </span>
          <span class="ten">{{ i === 0 ? (dangXem?.ten ?? n.ten) : n.ten }}</span>
          <b class="d">{{ num(n.diem) }}</b>
        </div>
      </div>
    </template>
    <div v-else class="xv-dau">
      <button class="btn back thach" type="button" :aria-label="t('menu.quayLai')" @click="thoat"><ChevronLeft :size="22" /></button>
      <template v-if="!cho">
      <span v-xem-nguoi="{ tk: dangXem.ma, ten: dangXem.ten, mat: dangXem.mat, mau: dangXem.mau, ol: { ban: true }, tu: 'xem_van' }" v-if="dangXem" class="xv-ai" :class="{ 'vong-mau': !!dangXem.mau }" :style="dangXem.mau ? { '--m': dangXem.mau } : undefined"><MatNguoi :mat="dangXem.mat" /></span>
      <span class="xv-chu">
        <b><ChuTen :chu="dangXem ? tTen('xv.dangXem', { ten: dangXem.ten }) : t('xv.dangNoi')" /></b>
        <small v-if="loai">{{ loai }}</small>
      </span>
      <button v-if="coMoi && dangXem" class="thach th-nho th-xanh xv-nut-moi" type="button" :aria-label="t('xv.moiCung', { ten: dangXem.ten })" @click="moi">{{ t('on.sanh.moiNgay') }}</button>
      <ChipXem v-if="dangXem?.ds?.length" :xem="dangXem.ds" :toi="tenToi" />
      </template>
    </div>

    <!-- Tìm Thẻ: cùng các viên như HUD của người chơi (xu + lượt); đấu máy thì thêm điểm của máy -->
    <div v-if="mua" class="xv-hud" role="status">
      <span class="vien"><b>{{ num(mua.diem) }}</b></span>
      <span class="vien"><b>{{ t('mt.cap', { n: mua.cap }) }}</b></span>
      <span v-if="mua.chuoi > 1" class="vien"><b>×{{ mua.chuoi }}</b></span>
    </div>
    <div v-else-if="v && !guong" class="xv-hud" role="status">
      <span class="vien"><b>{{ v.matchedPairs }}/{{ v.totalPairs }}</b></span>
      <span class="vien"><b>{{ clock(v.timeLeft ?? v.elapsed) }}</b></span>
      <span v-if="nguoi && nguoi.lives !== null" class="vien"><OptionIcon name="lives" :size="15" /><b>{{ nguoi.lives }}</b></span>
      <span v-if="nguoi" class="vien"><b>{{ num(nguoi.score) }}</b></span>
    </div>

    <!-- XEM TRƯỚC (12.12.2026, chủ dự án: "màn của họ có xem trước thì tôi ko thấy hiện thông báo và đếm ngược… cho cả tôi thấy"):
         cùng ô "Ghi nhớ!" + thanh giờ của người chơi (BaoGhiNho). Xem bằng sự kiện có đủ giờ; xem bằng ảnh chụp chỉ có cờ `rev`. -->
    <div class="notice-bar">
      <Transition name="toast">
        <BaoGhiNho v-if="gSk ? phien.revealingAll.value : !!guong?.rev" key="ghi-nho" :con="gSk ? phien.peekLeft.value : null" />
      </Transition>
    </div>
    <div ref="wrap" class="board-wrap">
      <!-- Chờ gói đầu: bàn úp dựng sẵn + nhãn nhỏ -->
      <template v-if="cho && !vanHet">
        <BanVongTim v-if="laTim" :so-the="Number(hd?.the) || 5" :hinh="[]" :hinh-dich="null" :dich="null" nhip="up" :chon="null" :cho-cham="false" />
        <BoardGrid
          v-else-if="coBanCho" :cards="theCho" :cols="coBanCho.cols" :xoay="xoay" :face-up="rong" :matched="rong"
          :wrong-pair="[]" :revealing-all="false" :locked="true"
        />
        <p class="xv-noi" role="status"><span class="xv-lat" aria-hidden="true"><i class="la-nho-lung" /><i class="la-nho-lung" /><i class="la-nho-lung" /></span>{{ t('xv.dangNoi') }}</p>
      </template>
      <BanVongTim
        v-else-if="tim" :so-the="tim.soThe" :hinh="tim.hinh" :hinh-dich="tim.hinhDich" :dich="tim.dich"
        :nhip="tim.nhip" :chon="tim.chon" :cho-cham="false"
      />
      <div v-else-if="mua" ref="gieng" class="xv-gieng">
        <div
          v-for="l in laMua" :key="l.id" class="xv-la" :class="{ 'la-nho-lung': !l.sym, ngua: !!l.sym, chon: l.chon, an: l.an, sai: l.sai }"
          :style="{ transform: l.tf, width: `${l.w}px`, height: `${l.w}px` }"
        >
          <img v-if="l.sym && anhEmoji(l.sym, undefined, 128)" :src="anhEmoji(l.sym, undefined, 128)!" alt="" draggable="false">
          <span v-else-if="l.sym">{{ l.sym }}</span>
        </div>
      </div>
      <BoardGrid
        v-else-if="gSk"
        :cards="phien.cards.value" :cols="gSk.config.cols" :xoay="xoay"
        :face-up="phien.faceUp.value" :matched="phien.matchedSet.value" :wrong-pair="phien.wrongPair.value"
        :swap="phien.swapPair.value" :vua-mo="phien.vuaMo.value"
        :revealing-all="phien.revealingAll.value" :locked="true" :back="phien.backStyle.value"
      />
      <BoardGrid
        v-else-if="v"
        :cards="cards" :cols="v.cols" :xoay="xoay"
        :face-up="faceUp" :matched="matched" :wrong-pair="guong?.wrong ?? []"
        :swap="guong?.swap ?? null" :vua-mo="guong?.vuaMo ?? null"
        :revealing-all="guong?.rev ?? false" :locked="true" :back="guong?.back ?? String(v.back)"
      />
      <!-- Điểm bay khi ăn cặp — cùng GhepFx với người chơi -->
      <GhepFx v-if="guong" :gain="guong.gain" :dich="diemDich" @cap-ben="scoreBump++" />
      <ChuoiFx v-if="guong" :gain="guong.gain" />
      <!-- Mất kết nối (mình / người chơi) hay người chơi tạm dừng — KHÔNG đẩy ra, chờ trên bàn -->
      <p v-if="baoTrenBan && !vanHet && !(kq && !anKq)" class="xv-noi" role="status"><span class="xv-lat" aria-hidden="true"><i class="la-nho-lung" /><i class="la-nho-lung" /><i class="la-nho-lung" /></span><ChuTen :chu="baoTrenBan" /></p>
      <!-- Đã bấm "Xem ván tiếp": chờ trên bàn -->
      <p v-if="kq && anKq && !vanHet && dangXem" class="xv-noi" role="status"><span class="xv-lat" aria-hidden="true"><i class="la-nho-lung" /><i class="la-nho-lung" /><i class="la-nho-lung" /></span>{{ t('xv.choTiep', { ten: dangXem.ten }) }}</p>
      <!-- Người chơi vào ván mới -->
      <p v-if="vanMoi > 0 && dangXem" class="xv-moi khay" role="status">
        <span v-xem-nguoi="{ tk: dangXem.ma, ten: dangXem.ten, mat: dangXem.mat, mau: dangXem.mau, ol: { ban: true }, tu: 'xem_van' }" class="xv-ai" :class="{ 'vong-mau': !!dangXem.mau }" :style="dangXem.mau ? { '--m': dangXem.mau } : undefined"><MatNguoi :mat="dangXem.mat" /></span>
        <b><ChuTen :chu="tTen('xv.vanMoi', { ten: dangXem.ten })" /></b><span class="xv-dem" aria-hidden="true">{{ vanMoi }}</span>
      </p>
    </div>
    <!-- CHỜ GÓI ĐẦU / VÁN HẾT: popup giữa màn trên lớp mờ (chủ dự án 02.12.2026: "lúc kết nối hiện background trống không như
         lỗi, hãy hiện popup lên") — không để bàn trống trơn -->
    <div v-if="hetHien" class="xv-phu" role="status" aria-live="polite">
      <div class="xv-pop khay">
        <span v-if="dangXem" class="xv-ai lon" :class="{ 'vong-mau': !!dangXem.mau }" :style="dangXem.mau ? { '--m': dangXem.mau } : undefined"><MatNguoi :mat="dangXem.mat" /></span>
        <b>{{ dangXem ? t(nghi ? 'xv.nghi' : 'xv.roi', { ten: dangXem.ten }) : t('xv.vanHet') }}</b>
        <small>{{ t(nghi ? 'xv.nghiChu' : 'xv.roiChu') }}</small>
        <button class="btn xv-ve" type="button" @click="thoat">{{ t('xv.veSanhNgay') }}</button>
      </div>
    </div>
    <!-- BẢNG KẾT QUẢ của người đang được xem — đúng ResultDialog của người chơi -->
    <Teleport to="#app" :disabled="!coApp">
      <KetCucFx v-if="kq && fxXem && !anKq && !hetHien" :loai="fxXem.loai" :ky-luc="fxXem.kyLuc" :seed="fxXem.seed" />
    </Teleport>
    <ResultDialog
      v-if="kq && kqTre && !anKq && !hetHien && dangXem"
      :summary="kq.s" :is-record="kq.rec" :show-stars="kq.sao" :multiplayer="kq.mp" :fresh-achievements="kq.dh"
      :star-misses="kq.sm" :minh-ket-cuc="kq.kc" :tim-the="kq.tt" :ghi-chu-sao="kq.gcs" :nguoi-choi="kq.nc" :series-wins="kq.sw"
      :has-next="false" :level-id="kq.lv" :so-cap="kq.cap" :so-van="kq.sv" :mau-cua="mauCuaKq"
      :nguoi-xem="{ ten: dangXem.ten, mat: dangXem.mat, mau: dangXem.mau, tuongTac: !!dangXem.tt, conPhanUng: PU_TOI_DA - soPu, tn: kq.tn }"
      @phan-ung="phanUng" @xem-tiep="xemTiep" @lobby="veSanh" @menu="veSanh"
    />


    <!-- Bong bóng emoji của người xem — CÙNG EmojiBlast với phòng online -->
    <EmojiBlast :o="bongEmoji" />
    <EmojiDock v-if="!(kq && !anKq) && !vanHet" :o="thanh" />
    <div class="eb-cho" aria-hidden="true" />
  </section>
</template>

<style scoped>
.game { display: flex; flex-direction: column; gap: 8px; height: 100%; position: relative; }
.xv-dau { display: flex; align-items: center; gap: 10px; }
.xv-ai { width: 38px; height: 38px; border-radius: 12px; display: grid; place-items: center; font-size: 22px; background: var(--m, var(--panel-soft)); flex: none; }
.xv-chu { flex: 1; min-width: 0; display: flex; flex-direction: column; line-height: 1.2; }
.xv-chu b { font-family: var(--font-display); font-weight: 900; font-size: 17px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.xv-chu small { font-weight: 700; font-size: 12.5px; color: var(--muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.xv-so { flex: none; display: inline-flex; align-items: center; gap: 4px; font-family: var(--font-display); font-weight: 800; font-size: 14px; color: var(--muted); }
.xv-hud { display: flex; gap: 6px; justify-content: center; flex-wrap: wrap; }
.xv-hud .vien {
  display: inline-flex; align-items: center; gap: 4px; padding: 3px 10px; border-radius: 12px; background: var(--panel-soft);
  font-family: var(--font-display); font-weight: 800; font-size: 14px; font-variant-numeric: tabular-nums;
}
/* Tìm Thẻ: y khuôn TimThe.vue (.tt-hud / .vien / .tt-nguoi) */
.xt-hud { display: flex; align-items: center; gap: 6px; flex: none; }
.xt-hud .vien {
  display: flex; align-items: center; gap: 6px; height: 38px; padding: 0 14px; border-radius: 999px;
  font-family: var(--font-display); font-size: 18px; font-weight: 900; font-variant-numeric: tabular-nums;
  background: linear-gradient(#fff 20%, #e9effc); color: #1d2a5a;
  box-shadow: inset 0 2px 0 rgba(255, 255, 255, .8), 0 3px 0 #b9c6e6, 0 6px 10px rgba(20, 30, 70, .15);
}
.xt-hud .vien.luot { font-size: 15px; padding: 0 12px; }
.xt-hud .gian { flex: 1; }
.xt-nut { flex: none; width: 44px; height: 44px; min-width: 0; min-height: 0; padding: 0; display: grid; place-items: center; border-radius: 50%; }
.xt-nguoi { flex: none; display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.xt-nguoi .ng { position: relative; display: flex; align-items: center; gap: 8px; padding: 6px 10px; min-width: 0; }
.xt-nguoi .ng.toi { border-color: #ffc21a; }
.xt-nguoi .av { position: relative; flex: none; width: 32px; height: 32px; border-radius: 9px; display: grid; place-items: center; font-size: 19px; }
.xt-nguoi .ten { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 700; font-size: 14px; }
.xt-nguoi .d { font-family: var(--font-display); font-weight: 800; font-size: 17px; font-variant-numeric: tabular-nums; }
.board-wrap { position: relative; flex: 1; min-height: 0; display: flex; align-items: center; justify-content: center; }
.board-wrap :deep(.board) { width: var(--fit, 100%); }
/* Lớp ĐEN phủ cả màn (chủ dự án: "nhìn riêng background trông xấu") — như lớp đếm ngược trước ván */
.xv-phu { position: fixed; inset: 0; z-index: 16; display: grid; place-items: center; background: rgba(8, 10, 28, .62);
  padding: max(24px, env(safe-area-inset-top, 0px)) 24px max(24px, env(safe-area-inset-bottom, 0px)); }
.xv-pop { min-width: min(280px, 100%); padding: 20px 22px 18px; border-radius: 22px; display: flex; flex-direction: column; align-items: center; gap: 8px; text-align: center; animation: xv-pop .22s ease-out; }
@keyframes xv-pop { from { transform: scale(.92); opacity: 0; } }
.xv-ai.lon { width: 52px; height: 52px; border-radius: 50%; font-size: 30px; }
.xv-ve { width: 100%; margin-top: 6px; }
.xv-pop small { max-width: 260px; }
/* Dải "… vào ván mới!" trên bàn (03.12.2026) */
.xv-moi { position: absolute; left: 50%; top: 10px; transform: translateX(-50%); z-index: 9; margin: 0; display: flex; align-items: center; gap: 10px; padding: 8px 10px 8px 8px; border-radius: 18px; white-space: nowrap; animation: xv-pop .22s ease-out; }
.xv-moi b { font-family: var(--font-display); font-weight: 900; font-size: 16px; }
.xv-moi .xv-ai { width: 34px; height: 34px; border-radius: 50%; font-size: 19px; }
.xv-dem { width: 38px; height: 38px; border-radius: 50%; display: grid; place-items: center; background: var(--accent, #3a63d8); color: #fff; font-family: var(--font-display); font-weight: 900; font-size: 20px; }
.xv-noi {
  position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); z-index: 8; margin: 0;
  display: inline-flex; align-items: center; gap: 10px; padding: 10px 18px 10px 12px; border-radius: 999px; white-space: nowrap;
  background: var(--panel-solid); color: var(--fg); box-shadow: var(--elev-2, 0 6px 18px rgba(0, 0, 0, .25));
  font-family: var(--font-display); font-weight: 900; font-size: 16px;
}
.xv-noi .xv-lat { height: 26px; }
.xv-noi .xv-lat i { width: 16px; height: 22px; border-radius: 5px; }
.xv-pop b { font-family: var(--font-display); font-weight: 900; font-size: 18px; }
.xv-pop small { font-weight: 700; font-size: 13px; color: var(--muted); }
/* Ba lá lật lần lượt — báo đang chờ, không phải lỗi */
.xv-lat { display: flex; gap: 6px; height: 34px; align-items: center; }
.xv-lat i { width: 22px; height: 30px; border-radius: 6px; box-shadow: inset 0 0 0 2px rgba(255, 255, 255, .35); animation: xv-lat 1.2s ease-in-out infinite; }
.xv-lat i:nth-child(2) { animation-delay: .15s; }
.xv-lat i:nth-child(3) { animation-delay: .3s; }
@keyframes xv-lat { 0%, 60%, 100% { transform: rotateY(0); } 30% { transform: rotateY(180deg); } }
@media (prefers-reduced-motion: reduce) { .xv-lat i, .xv-pop { animation: none; } }
.xv-gieng { position: relative; width: 100%; height: 100%; overflow: hidden; border-radius: 16px; background: var(--panel-soft); }
.xv-la {
  position: absolute; left: 0; top: 0; border-radius: 12px; display: grid; place-items: center;
  box-shadow: inset 0 0 0 2px rgba(255, 255, 255, .3);
  transition: transform .15s linear, opacity .3s;
}
.xv-la.ngua { background: var(--panel-solid); box-shadow: inset 0 0 0 2px var(--line); }
.xv-la.chon { box-shadow: inset 0 0 0 3px #ffc83d; }
.xv-la.sai { box-shadow: inset 0 0 0 3px var(--bad); }
.xv-la.an { opacity: 0; transform: scale(1.3); }
.xv-la img { width: 78%; height: 78%; object-fit: contain; pointer-events: none; }
.xv-la span { font-size: 26px; }
.xv-phai { display: inline-flex; align-items: center; gap: 6px; flex: none; }
.xv-nut-moi { flex: none; min-height: 36px; padding: 0 14px; font: 900 15px var(--font-display); }
</style>
