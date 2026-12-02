<script setup lang="ts">
/**
 * MÀN NGƯỜI XEM VÁN CHƠI MỘT MÌNH CỦA NGƯỜI KHÁC (02.12.2026, mockup duyệt https://claude.ai/artifact/LFxgEJ3vLzAfZuDUQSk2cC màn 2;
 * lib/xem-van.ts). Bàn chỉ để XEM (khoá chạm), thanh emoji đáy màn như phòng online (khoá khi người chơi tắt tương tác),
 * nút "Mời … chơi cùng" → OnlineScreen tạo phòng + gửi lời mời (như nút Mời ở sảnh).
 */
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import { ChevronLeft, Eye, Lock, UserPlus } from 'lucide-vue-next';
import type { Card, Player } from '@mm/engine';
import BoardGrid from './BoardGrid.vue';
import HudBar from './HudBar.vue';
import PlayerStrip from './PlayerStrip.vue';
import GhepFx from './GhepFx.vue';
import BanVongTim from './BanVongTim.vue';
import { anhEmoji } from '@/lib/emoji';
import EmojiDock from './EmojiDock.vue';
import MatNguoi from './MatNguoi.vue';
import OptionIcon from './OptionIcon.vue';
import DongXu from './DongXu.vue';
import { useBoardFit } from '@/composables/useBoardFit';
import { useBackCloser } from '@/composables/useBackGuard';
import { t } from '@/lib/i18n';
import { sfx } from '@/lib/audio';
import { clock, num } from '@/lib/format';
import { moChucNang } from '@/lib/phan-tich';
import { banXem, dangXem, emojiXem, goiXem, loaiXem, thaEmoji, thoiXemVan, vanHet, xemVanCua, type GoiMua, type GoiTim, type GuongCap } from '@/lib/xem-van';
import { tenLoaiVan } from '@/lib/ten-loai-van';

const props = defineProps<{ sid: string; coMoi: boolean }>();
const emit = defineEmits<{ thoat: []; moi: [n: { sid: string; ten: string; mat: string }] }>();

xemVanCua(props.sid);
moChucNang('xv_xem');
onUnmounted(() => thoiXemVan());
function thoat(): void { sfx.select(); emit('thoat'); }
useBackCloser(30, () => true, thoat);

const v = computed(() => banXem.value);
const { wrap, fitStyle, xoay } = useBoardFit(() => (v.value ? { cols: v.value.cols, rows: v.value.rows } : null));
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
const guong = computed(() => (loaiXem.value === 'cap' ? ((goiXem.value as { g?: GuongCap } | null)?.g ?? null) : null));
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
/* Emoji bay to giữa màn (người xem thấy rõ, khác bên người chơi chỉ hiện nhỏ ở mép) */
const lech = (id: number): string => `${14 + ((id * 41) % 68)}%`;

// Ván hết / người chơi rời: báo 2,5 giây rồi về sảnh
const henVe = ref<ReturnType<typeof setTimeout> | undefined>();
watch(vanHet, (h) => { if (h) henVe.value = setTimeout(() => emit('thoat'), 2500); });
onUnmounted(() => clearTimeout(henVe.value));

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
      <HudBar v-bind="guong.hud" :score-bump="scoreBump" @quit="thoat" />
      <PlayerStrip v-if="nguoiStrip" :players="nguoiStrip" :current-id="guong.cur" :turn-left="guong.turnLeft" :bonus-for="guong.bonusFor" />
      <p v-if="dangXem" class="xv-nhan">
        <span class="xv-ai nho" :class="{ 'vong-mau': !!dangXem.mau }" :style="dangXem.mau ? { '--m': dangXem.mau } : undefined"><MatNguoi :mat="dangXem.mat" /></span>
        <b>{{ t('xv.dangXem', { ten: dangXem.ten }) }}</b><span v-if="loai" class="xv-loai"> · {{ loai }}</span>
        <span class="xv-so"><Eye :size="14" aria-hidden="true" />{{ dangXem.n }}</span>
      </p>
    </template>
    <div v-else class="xv-dau">
      <button class="btn back thach" type="button" :aria-label="t('menu.quayLai')" @click="thoat"><ChevronLeft :size="22" /></button>
      <span v-if="dangXem" class="xv-ai" :class="{ 'vong-mau': !!dangXem.mau }" :style="dangXem.mau ? { '--m': dangXem.mau } : undefined"><MatNguoi :mat="dangXem.mat" /></span>
      <span class="xv-chu">
        <b>{{ dangXem ? t('xv.dangXem', { ten: dangXem.ten }) : t('xv.dangNoi') }}</b>
        <small v-if="loai">{{ loai }}</small>
      </span>
      <span v-if="dangXem" class="xv-so" :aria-label="t('xv.soNguoiXem', { n: dangXem.n })"><Eye :size="16" aria-hidden="true" />{{ dangXem.n }}</span>
    </div>

    <!-- Tìm Thẻ: cùng các viên như HUD của người chơi (xu + lượt); đấu máy thì thêm điểm của máy -->
    <div v-if="tim" class="xv-hud" role="status">
      <span class="vien"><DongXu :size="18" /><b>{{ num(tim.nguoi[0]?.diem ?? 0) }}</b></span>
      <span v-for="(n, i) in tim.nguoi.slice(1)" :key="i" class="vien">{{ n.ten }} <b>{{ num(n.diem) }}</b></span>
      <span class="vien"><b>{{ t('tt.luot', { n: Math.min(tim.luot + 1, tim.soLuot), tong: tim.soLuot }) }}</b></span>
    </div>
    <div v-else-if="mua" class="xv-hud" role="status">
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

    <div ref="wrap" class="board-wrap">
      <BanVongTim
        v-if="tim" :so-the="tim.soThe" :hinh="tim.hinh" :hinh-dich="tim.hinhDich" :dich="tim.dich"
        :nhip="tim.nhip" :chon="tim.chon" :cho-cham="false"
      />
      <div v-else-if="mua" ref="gieng" class="xv-gieng">
        <div
          v-for="l in laMua" :key="l.id" class="xv-la" :class="{ ngua: !!l.sym, chon: l.chon, an: l.an, sai: l.sai }"
          :style="{ transform: l.tf, width: `${l.w}px`, height: `${l.w}px` }"
        >
          <img v-if="l.sym && anhEmoji(l.sym, undefined, 128)" :src="anhEmoji(l.sym, undefined, 128)!" alt="" draggable="false">
          <span v-else-if="l.sym">{{ l.sym }}</span>
        </div>
      </div>
      <BoardGrid
        v-else-if="v"
        :cards="cards" :cols="v.cols" :xoay="xoay"
        :face-up="faceUp" :matched="matched" :wrong-pair="guong?.wrong ?? []"
        :swap="guong?.swap ?? null" :vua-mo="guong?.vuaMo ?? null"
        :revealing-all="guong?.rev ?? false" :locked="true" :back="guong?.back ?? String(v.back)"
      />
      <!-- Điểm bay khi ăn cặp — cùng GhepFx với người chơi -->
      <GhepFx v-if="guong" :gain="guong.gain" :dich="diemDich" @cap-ben="scoreBump++" />
      <p v-else-if="!vanHet" class="xv-cho">{{ t('xv.dangNoi') }}</p>
      <div v-if="vanHet" class="xv-het khay" role="status">{{ t('xv.vanHet') }}</div>
      <div class="xv-bay" aria-hidden="true">
        <span v-for="x in emojiXem" :key="x.id" class="xv-e" :class="{ toi: x.toi }" :style="{ left: lech(x.id) }">{{ x.e }}</span>
      </div>
    </div>

    <p v-if="dangXem && !dangXem.tt" class="xv-khoa"><Lock :size="14" aria-hidden="true" />{{ t('xv.khongTt') }}</p>
    <button v-if="coMoi && dangXem" class="btn-primary xv-moi" type="button" @click="moi">
      <UserPlus :size="18" aria-hidden="true" />{{ t('xv.moiCung', { ten: dangXem.ten }) }}
    </button>

    <EmojiDock :o="thanh" />
    <div class="eb-cho" aria-hidden="true" />
  </section>
</template>

<style scoped>
.game { display: flex; flex-direction: column; gap: 8px; height: 100%; position: relative; }
.xv-dau { display: flex; align-items: center; gap: 10px; }
.xv-nhan { margin: 0; align-self: center; display: inline-flex; align-items: center; gap: 6px; max-width: 100%; padding: 3px 12px 3px 4px; border-radius: 99px; background: var(--panel-soft); font-size: 13px; white-space: nowrap; overflow: hidden; }
.xv-nhan b { font-family: var(--font-display); font-weight: 800; font-size: 14px; }
.xv-loai { color: var(--muted); font-weight: 700; overflow: hidden; text-overflow: ellipsis; }
.xv-ai.nho { width: 26px; height: 26px; border-radius: 8px; font-size: 16px; }
.xv-nhan .xv-so { margin-inline-start: 4px; font-size: 13px; }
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
.board-wrap { position: relative; flex: 1; min-height: 0; display: flex; align-items: center; justify-content: center; }
.board-wrap :deep(.board) { width: var(--fit, 100%); }
.xv-cho { color: var(--muted); font-weight: 700; }
.xv-gieng { position: relative; width: 100%; height: 100%; overflow: hidden; border-radius: 16px; background: var(--panel-soft); }
.xv-la {
  position: absolute; left: 0; top: 0; border-radius: 12px; display: grid; place-items: center;
  background: linear-gradient(var(--bk-1, #5d7bff), var(--bk-2, #4060e6)); box-shadow: inset 0 0 0 2px rgba(255, 255, 255, .3);
  transition: transform .15s linear, opacity .3s;
}
.xv-la.ngua { background: var(--panel-solid); box-shadow: inset 0 0 0 2px var(--line); }
.xv-la.chon { box-shadow: inset 0 0 0 3px #ffc83d; }
.xv-la.sai { box-shadow: inset 0 0 0 3px var(--bad); }
.xv-la.an { opacity: 0; transform: scale(1.3); }
.xv-la img { width: 78%; height: 78%; object-fit: contain; pointer-events: none; }
.xv-la span { font-size: 26px; }
.xv-het { position: absolute; inset: auto 12% 45% 12%; text-align: center; padding: 14px; border-radius: 16px; font-family: var(--font-display); font-weight: 900; font-size: 17px; z-index: 6; }
.xv-bay { position: absolute; inset: 0; pointer-events: none; overflow: hidden; z-index: 7; }
.xv-e { position: absolute; bottom: 4%; font-size: 40px; line-height: 1; animation: xv-bay 1.9s ease-out forwards; }
.xv-e.toi { font-size: 46px; }
@keyframes xv-bay {
  0% { transform: translateY(0) scale(.4); opacity: 0; }
  15% { transform: translateY(-24px) scale(1.15); opacity: 1; }
  100% { transform: translateY(-300px) scale(1); opacity: 0; }
}
@media (prefers-reduced-motion: reduce) { .xv-e { animation-duration: 1.1s; } }
.xv-khoa { margin: 0; display: flex; align-items: center; justify-content: center; gap: 5px; font-size: 12.5px; font-weight: 700; color: var(--muted); }
.xv-moi { flex: none; display: inline-flex; align-items: center; justify-content: center; gap: 6px; }
</style>
