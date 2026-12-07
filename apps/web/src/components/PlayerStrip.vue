<script setup lang="ts">
import { mauTaiMay } from '@/lib/ho-so';
import { tenNguoi } from '@/lib/ten';
import { tySoLoat } from '@/lib/ty-so-loat';
import { num, numGon } from '@/lib/format';
import { t } from '@/lib/i18n';
import type { Player } from '@mm/engine';
import { TURN_LIMIT_SEC } from '@mm/engine';
import OptionIcon from './OptionIcon.vue';
import MatBot from './MatBot.vue';
import { HeartCrack, List, Timer } from 'lucide-vue-next';
import { computed, ref, watch } from 'vue';

const props = defineProps<{
  players: Player[];
  currentId: string;
  /** Giây còn lại của lượt hiện tại (đồng hồ 30s); null = không dùng. */
  turnLeft?: number | null;
  /** Người vừa được +10s (ghép đúng), kèm key để lặp animation. */
  bonusFor?: { playerId: string; key: number } | null;
  /** Số ván đã thắng trong loạt (theo tên) — cho biết ai đang dẫn cả loạt. */
  seriesWins?: Record<string, number>;
}>();

// Đủ 10 con — bàn local nay tới 10 người, lặp lại là hai người cùng mặt.
const AVATARS = ['🦊', '🐼', '🐯', '🐸', '🐵', '🐨', '🦁', '🐷', '🐧', '🐙'];
/** Tỷ số cả loạt (lib/ty-so-loat.ts) — luôn hiện từ 2 người, kể cả ván đầu. */
const tySo = computed(() => tySoLoat(props.players, props.seriesWins));
const avatarOf = (p: Player, i: number): string => p.avatar ?? AVATARS[i % AVATARS.length]!;
/** MÀU HỒ SƠ (25.11.2026): vòng quanh avatar — mình (p1) lấy màu đã chọn, người/máy khác xoay vòng các màu còn lại. */
const mauCua = (p: Player, _i: number): string => mauTaiMay(p.id, props.players.map((x) => x.id));

/**
 * TỪ 5 NGƯỜI TRỞ LÊN ĐỔI SANG DẢI GỌN.
 *
 * Tới 4 người thì mỗi chip còn ~85px trên iPhone SE — vừa đủ avatar, tên và
 * điểm, nên giữ nguyên dạng cũ (người chơi đã quen). Từ 5 người, chia đều một
 * hàng là mỗi chip 68px rồi 33px ở 10 người: tên biến thành "Ma…" và điểm rơi
 * ra ngoài. Xếp hai hàng thì đọc được tên nhưng ăn thêm 20px chiều cao của bàn
 * thẻ — mà bàn nay tới 88 thẻ, 20px đó thấy rõ.
 *
 * Dải gọn nói đúng hai điều người chơi cần giữa ván: ĐANG TỚI AI (chip lớn có
 * tên + đồng hồ) và SẮP TỚI AI (avatar đầu hàng được tô nền). Tên đầy đủ của
 * những người còn lại đọc ở bảng bên dưới (nút ☰) và ở bảng kết quả cuối ván.
 */
const gon = computed(() => props.players.length > 4);

const nguoiDangDi = computed(() =>
  props.players.find((p) => p.id === props.currentId) ?? props.players[0]!);

/**
 * Những người KHÔNG đang đi, xoay vòng để người ĐI NGAY SAU đứng đầu hàng.
 * Giữ đúng thứ tự lượt: đọc từ trái sang phải là biết mình phải chờ mấy người.
 */
const nhungNguoiKhac = computed(() => {
  const ps = props.players;
  const at = ps.findIndex((p) => p.id === props.currentId);
  const start = at < 0 ? 1 : at + 1;
  return Array.from({ length: ps.length - 1 }, (_, k) => {
    const i = (start + k) % ps.length;
    return { p: ps[i]!, i };
  });
});

/** Bảng đầy đủ (tên, điểm, mạng) — chỉ mở khi người chơi bấm. */
const moBang = ref(false);
// Bàn khác / số người khác thì đóng lại, đừng để bảng treo che bàn mới.
watch(() => props.players.length, () => { moBang.value = false; });
</script>

<template>
  <div class="wrap">
    <!-- TỚI 4 NGƯỜI: dạng cũ, mỗi người một chip có tên -->
    <ul v-if="!gon" class="strip" :class="{ dong: players.length >= 3 }" :aria-label="t('ps.nguoiChoi')">
      <li
        v-for="(p, i) in players"
        :key="p.id"
        class="player panel"
        :data-chip-for="p.id"
        :class="{ active: p.id === currentId, frozen: p.frozenTurns > 0, 'co-loat': !!tySo }"
        :aria-current="p.id === currentId ? 'true' : undefined"
      >
        <span class="avatar vong-mau" :style="{ '--m': mauCua(p, i) }" aria-hidden="true"><MatBot :mat="avatarOf(p, i)" /></span>
        <b class="name">{{ tenNguoi(p) }}</b>
        <span
          v-if="p.id === currentId && turnLeft !== null && turnLeft !== undefined"
          class="turn-clock"
          :class="{ urgent: turnLeft <= 10 }"
          role="timer"
          :aria-label="t('ps.conGiay', { n: Math.ceil(turnLeft) })"
        >{{ Math.ceil(turnLeft) }}s</span>
        <!-- Đồng hồ lượt còn là THANH RÚT DẦN ở mép dưới chip: `absolute` nên
             tốn 0px bề rộng (xem chú thích ở .pts), và đọc nhanh hơn con số. -->
        <span
          v-if="p.id === currentId && turnLeft !== null && turnLeft !== undefined"
          class="turn-bar" :class="{ urgent: turnLeft <= 10 }" aria-hidden="true"
          :style="{ '--con': Math.max(0, Math.min(1, turnLeft / TURN_LIMIT_SEC)) }"
        ></span>
        <Transition name="plus">
          <span v-if="bonusFor && bonusFor.playerId === p.id" :key="bonusFor.key" class="plus10">+10s</span>
        </Transition>
        <span v-if="tySo" class="wins" :class="{ dan: tySo[p.name]?.dan }" :title="t('ps.daThang', { n: tySo[p.name]?.n ?? 0 })">{{ tySo[p.name]?.n ?? 0 }}</span>
        <span class="pts" :class="{ dai: p.score >= 1000 }" :data-pts-for="p.id" :title="num(p.score)">{{ numGon(p.score) }}</span>
        <!-- MẠNG HIỆN BẰNG SỐ: chuỗi trái tim phình theo số mạng (bàn 42 thẻ có
             tới 56 mạng) nên nó là thứ đẩy điểm ra khỏi chip. -->
        <small v-if="Number.isFinite(p.lives)" class="lives" :title="t('ps.mang', { n: p.lives })">
          <HeartCrack v-if="p.lives <= 0" :size="13" :stroke-width="2.5" class="ic-n het" aria-hidden="true" />
          <template v-else><OptionIcon name="lives" :size="12" />{{ p.lives }}</template>
        </small>
        <span v-if="p.frozenTurns > 0" class="tag" :title="t('ps.dongBang')"><OptionIcon name="freeze" :size="14" /></span>
        <span v-else-if="p.doubleNext" class="tag" :title="t('ps.nhanDoi')"><OptionIcon name="x2" :size="14" /></span>
        <span v-if="p.id === currentId" class="sr-only">{{ t('ps.dangChoi') }}</span>
      </li>
    </ul>

    <!-- TỪ 5 NGƯỜI: chip lượt + hàng avatar -->
    <div v-else class="strip gon" :aria-label="t('ps.nguoiChoi')">
      <div class="turn-chip" :class="{ frozen: nguoiDangDi.frozenTurns > 0 }" :data-chip-for="nguoiDangDi.id" aria-current="true">
        <span class="avatar vong-mau" :style="{ '--m': mauCua(nguoiDangDi, players.indexOf(nguoiDangDi)) }" aria-hidden="true"><MatBot :mat="avatarOf(nguoiDangDi, players.indexOf(nguoiDangDi))" /></span>
        <span class="tb">
          <b class="name">{{ tenNguoi(nguoiDangDi) }}</b>
          <span class="sub">
            <template v-if="turnLeft !== null && turnLeft !== undefined">
              <Timer :size="11" /><span :class="{ urgent: turnLeft <= 10 }">{{ Math.ceil(turnLeft) }}s</span> ·
            </template>
            {{ t('ps.dangDi') }}
          </span>
        </span>
        <Transition name="plus">
          <span v-if="bonusFor && bonusFor.playerId === nguoiDangDi.id" :key="bonusFor.key" class="plus10">+10s</span>
        </Transition>
        <span class="pts" :data-pts-for="nguoiDangDi.id" :title="num(nguoiDangDi.score)">{{ numGon(nguoiDangDi.score) }}</span>
        <span class="sr-only">{{ t('ps.dangChoi') }}</span>
      </div>

      <ul class="rest">
        <li
          v-for="({ p, i }, k) in nhungNguoiKhac" :key="p.id"
          class="mini" :class="{ next: k === 0, frozen: p.frozenTurns > 0 }" :data-chip-for="p.id"
          :title="t('ps.diemCua', { ten: tenNguoi(p), n: p.score })"
        >
          <span class="avatar vong-mau" :style="{ '--m': mauCua(p, i) }" aria-hidden="true"><MatBot :mat="avatarOf(p, i)" /></span>
          <span class="mpts" :data-pts-for="p.id">{{ p.score }}</span>
          <span class="sr-only">{{ t('ps.diemCuaSr', { ten: tenNguoi(p), n: p.score }) }}</span>
        </li>
        <li class="more">
          <button
            type="button" class="more-btn"
            :aria-expanded="moBang" :aria-label="t('ps.bang')"
            @click="moBang = !moBang"
          ><List :size="15" /></button>
        </li>
      </ul>
    </div>

    <!--
      Bảng đầy đủ: nổi ĐÈ lên bàn (position: absolute), không chen vào dòng —
      chen vào là mỗi lần mở lại bóp bàn thẻ nhỏ đi rồi bung ra, thẻ nhảy chỗ
      giữa ván. Sắp theo ĐIỂM, không theo thứ tự lượt: mở bảng là để xem ai
      đang dẫn.
    -->
    <Transition name="sheet">
      <ul v-if="moBang && gon" class="sheet panel" :aria-label="t('ps.bang')">
        <li
          v-for="(p, i) in [...players].sort((a, b) => b.score - a.score)" :key="p.id"
          :class="{ active: p.id === currentId }"
        >
          <span class="rank">{{ i + 1 }}</span>
          <span class="avatar vong-mau" :style="{ '--m': mauCua(p, players.indexOf(p)) }" aria-hidden="true"><MatBot :mat="avatarOf(p, players.indexOf(p))" /></span>
          <b class="name">{{ tenNguoi(p) }}</b>
          <small v-if="Number.isFinite(p.lives)" class="lives">
            <HeartCrack v-if="p.lives <= 0" :size="13" :stroke-width="2.5" class="ic-n het" aria-hidden="true" />
            <template v-else><OptionIcon name="lives" :size="12" />{{ p.lives }}</template>
          </small>
          <span v-if="tySo" class="wins" :class="{ dan: tySo[p.name]?.dan }">{{ tySo[p.name]?.n ?? 0 }}</span>
          <span v-if="p.frozenTurns > 0" class="tag" :title="t('ps.dongBang')"><OptionIcon name="freeze" :size="13" /></span>
          <span v-else-if="p.doubleNext" class="tag" :title="t('ps.nhanDoi')"><OptionIcon name="x2" :size="13" /></span>
          <span class="pts">{{ p.score }}</span>
        </li>
      </ul>
    </Transition>
  </div>
</template>

<style scoped>
/* Bọc để bảng đầy đủ neo được (absolute) mà không đụng tới dòng của bàn thẻ. */
.wrap { position: relative; }

.strip { display: flex; gap: 6px; list-style: none; margin: 0; padding: 0; }
.player {
  /* Chip 1 dòng, nén hết cỡ để nhường diện tích cho bàn thẻ trên mobile */
  container-type: inline-size;
  position: relative;
  flex: 1 1 0; min-width: 0; display: flex; align-items: center; gap: 6px;
  padding: 5px 9px; border-width: 2px; border-radius: 12px;
  overflow: hidden;
  transition: flex-grow .22s ease, transform .22s ease;
}
/*
 * CHIP CAO CỐ ĐỊNH 44px — DẢI KHÔNG ĐƯỢC ĐỔI CHIỀU CAO KHI CHUYỂN LƯỢT.
 * Đo trên iPhone 15 Pro Max, bàn 3 người: chip đang đi cao 46,1px (viên điểm
 * 19px) còn chip chờ 39,8px; lúc chuyển lượt chip mới còn HẸP trong 220ms
 * transition flex-grow nên truy vấn container ≤128px hạ viên điểm xuống 17px →
 * dải 48,5 → 45,5px → ResizeObserver đo lại → bàn 356 → 358px rồi quay về.
 * Đúng cái "bàn đổi kích thước xíu khi chuyển lượt" người chơi báo. Khoá chiều
 * cao thì nội dung chip ra sao cũng không chạm tới bàn thẻ.
 */
.player { height: 44px; }
/*
 * CHIP CỦA NGƯỜI ĐANG ĐI NỞ RỘNG VÀ NỔI LÊN — xem chú thích dài ở
 * OnlineGame.vue. Chỗ nở lấy từ những người đang chờ nên dải KHÔNG cao thêm,
 * và chính chỗ đó là thứ chứa được điểm 4–5 chữ số.
 */
.player.active {
  flex-grow: 2; transform: scale(1.035); z-index: 2;
  border-color: transparent; color: var(--chon-chu);
  background: var(--chon-nen);
  box-shadow: 0 6px 22px var(--card-back-glow), inset 0 1px 0 rgba(255, 255, 255, .3);
  animation: breathe 1.8s steps(6) infinite;   /* theo nấc như chip-breathe (box-shadow cả ván) — test/hieu-nang-css */
}
@keyframes breathe {
  50% { box-shadow: 0 8px 30px var(--card-back-glow), inset 0 1px 0 rgba(255, 255, 255, .3); }
}
@media (prefers-reduced-motion: reduce) { .player.active { animation: none; } }
.player:not(.active) { opacity: .82; transform: scale(.97); }
/* Chừa chỗ cho chip đang đi nở ra (scale 1.035). 2px là đủ: chip cao 44px thì
   nở ra thêm 1,4px mỗi đầu. Đệm 4px cũ ăn 8px chiều cao của BÀN THẺ — mà bàn
   đang bị chặn bởi chiều cao, nên 8px đó biến thành bề rộng bỏ phí. */
.strip { align-items: center; padding: 2px 0; }
/* Thứ tự hy sinh khi chip hẹp dần (ngưỡng là CONTENT-BOX, không phải bề rộng
   chip: chip 200px khớp `max-width: 176px`). */
@container (max-width: 176px) { .player .turn-clock { display: none; } }
@container (max-width: 128px) { .player .lives { display: none; } }
@container (max-width: 72px) {
  .player:not(.active) .name { display: none; }
  .player:not(.active) { justify-content: space-between; }
}
.player.frozen, .mini.frozen, .turn-chip.frozen { opacity: .6; }
.avatar { font-size: 18px; }
.name {
  flex: 1 1 auto; font-size: 12px; min-width: 0;
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.player.active .name { font-size: 12px; }
/* Số ván đã thắng trong loạt — biết ai đang dẫn mà không phải mở bảng kết quả */
.wins {
  /* TỶ SỐ CẢ LOẠT (mockup duyệt 16.11.2026): chỉ con số, không 🏅 (huy chương vàng trên nền
     vàng là chìm). Viên tối chữ trắng cho mọi người — kể cả 0; người DẪN xanh lá (`.dan`,
     lib/ty-so-loat.ts). KHÔNG tô đỏ người thua: đỏ hút mắt và trùng nghĩa mạng yếu. */
  flex-shrink: 0; min-width: 22px; box-sizing: border-box; text-align: center;
  font-size: 12px; font-weight: 900; line-height: 1.35;
  padding: 1px 7px; border-radius: var(--r-full);
  background: rgba(30, 22, 48, .78); color: #fff; box-shadow: 0 1px 3px rgba(0, 0, 0, .3);
  font-variant-numeric: tabular-nums; white-space: nowrap;
}
.wins.dan, .strip.dong .wins.dan { background: #16a34a; }
/* CHIP CHỜ CÓ 🏅: bỏ tên, giữ avatar + 🏅 + điểm — xem chú thích đầy đủ ở OnlineGame.vue
   (lỗi điểm bị cắt ở chip phải, bàn 2 người, iPhone 15 Pro Max, 07.11.2026). */
@container (max-width: 150px) {
  .player.co-loat:not(.active) .name { display: none; }
  .player.co-loat:not(.active) { justify-content: space-between; }
}
.player:not(.active) .wins { padding: 1px 5px; font-size: 11px; min-width: 20px; }
/*
 * BÀN ≥3 NGƯỜI: 🏅 THÀNH HUY HIỆU SỐ Ở GÓC AVATAR (absolute, tốn 0px bề ngang).
 * Chip chờ ở đây chỉ rộng 70px = avatar + điểm; viên 🏅 chen vào là đẩy điểm ra khỏi chip
 * (`pnpm do:chip` đo: SE 4 người cả bốn chip mất điểm). Giống chấm mạng: góc avatar.
 */
/* GÓC DƯỚI-PHẢI của avatar (22.11.2026, chủ dự án gửi ảnh: "nó bị lẹm đi, không hiển thị vị trí đẹp") — trước nằm ở
   góc TRÊN-TRÁI của chip (left/top 2px): chip `overflow: hidden` + bo góc nên vòng trắng bị cắt lẹm, lại đè lên mặt.
   Chỗ mới cách xa mọi góc bo, không đụng chấm mạng (góc trên-phải avatar) và thanh giờ lượt (đáy chip). */
.strip.dong .player .wins {
  position: absolute; z-index: 1; left: 21px; bottom: 3px;
  min-width: 15px; padding: 0 3px; font-size: 9.5px; line-height: 15px; text-align: center;
  background: rgba(30, 22, 48, .85); color: #fff; box-shadow: 0 0 0 1.5px #fff, 0 1px 3px rgba(0, 0, 0, .3);
}
/* Chip đang đi: avatar to hơn và dịch vào trong → viên số dịch theo, nhích lên khỏi thanh giờ lượt */
.strip.dong .player.active .wins { left: 21px; bottom: 5px; }

/*
 * ĐIỂM KHÔNG BAO GIỜ BỊ ĐẨY RA NGOÀI — xem chú thích đầy đủ ở OnlineGame.vue.
 * Tóm tắt: `.pts` có `margin-inline-start: auto` nên nó đứng cuối hàng, mà mọi thứ
 * khác trong chip đều `nowrap`; thiếu `flex-shrink: 0` và `overflow: hidden`
 * là điểm 4 chữ số văng ra NGOÀI MÀN HÌNH (đo được trên iPhone 15 Pro Max).
 */
.pts {
  margin-inline-start: auto; flex: none;
  font-family: var(--font-display); font-size: 16px; font-weight: 800;
  letter-spacing: -.01em; font-variant-numeric: tabular-nums;
}
/* Điểm càng cao càng KHÔNG được nhỏ đi — xem chú thích ở OnlineGame.vue. Chỗ
   để hạ lấy từ những thứ khác trong chip, không từ chính con số. */
.pts.dai { font-size: 15px; }        /* ≥ 1.000 */
.player:not(.active) .name { color: var(--muted); font-weight: 600; }
/*
 * BÀN ĐÔNG (≥3 NGƯỜI): CHIP CHỜ CHỈ CÒN AVATAR + ĐIỂM, NHƯỜNG CHỖ CHO TÊN NGƯỜI ĐANG ĐI
 * (chủ dự án duyệt mockup 17.10.2026). Avatar đã là danh tính, tên đầy đủ ở bảng ☰.
 * Đo "Nguyễn Minh Anh": Pro Max 3 người hiện đủ, 4 người "Nguyễn Mi…"; SE 4 người "Ng…".
 * Bề ngang ĐẶT TAY (70px = avatar 16 + "9,9k" 14px + đệm, `pnpm do:chip` đo), không `auto`: chip có `container-type: inline-size` nên bề
 * rộng theo nội dung tính ra 0 — đã thử, chip chờ co thành sợi chỉ.
 * Lớp `dong` gắn bằng Vue, KHÔNG `:has()` (iOS < 15.4 không có).
 */
.strip.dong .player:not(.active) { flex: 0 1 70px; padding-inline: 6px; gap: 3px; justify-content: space-between; }
.strip.dong .player:not(.active) .name { display: none; }
.strip.dong .player:not(.active) .pts { font-size: 14px; }
.strip.dong .player:not(.active) .avatar { font-size: 16px; }
.player.active .pts {
  /*
   * ĐẢO MÀU: mực tím đậm trên nền TRẮNG ĐẶC.
   *
   * Bản trước để chữ trắng trên nền trắng 18% — trên nền gradient tím thì viên
   * thuốc mờ đó gần như cùng sáng với chữ, đọc rất khó (người chơi báo). Trắng
   * đặc còn làm điểm thành vật SÁNG NHẤT cả dải, đúng vai nó phải đóng.
   */
  font-size: 19px; color: #3b1e8f;
  padding: 1px 6px; border-radius: var(--r-full);
  background: #fff; box-shadow: 0 1px 6px rgba(0, 0, 0, .2);
}
.player.active .pts.dai { font-size: 18px; }
.turn-clock {
  flex: none; display: inline-flex; align-items: center; gap: 2px;
  font-family: var(--font-display); font-size: 12px; font-variant-numeric: tabular-nums;
  color: var(--accent); white-space: nowrap;
}
.player.active .turn-clock { color: color-mix(in srgb, #fff 80%, transparent); }
.turn-clock.urgent {
  color: var(--bad);
  animation: clock-pulse .5s steps(2) infinite;   /* dưới 10s: nhấp nháy nhanh gấp đôi */
}
/* Thanh thời gian: `absolute` nên KHÔNG tốn bề rộng của hàng. */
.turn-bar {
  position: absolute; left: 0; bottom: 0; height: 3px;
  width: calc(var(--con, 1) * 100%);
  border-radius: 0 3px 3px 0;
  background: linear-gradient(90deg, color-mix(in srgb, #fff 55%, var(--accent)), #fff);
}
.turn-bar.urgent { background: linear-gradient(90deg, var(--bad), color-mix(in srgb, var(--bad) 40%, #fff)); }
@keyframes clock-pulse { 50% { opacity: .45; transform: scale(1.12); } }
.plus10 {
  position: absolute; top: -18px; right: 8px;
  font-family: var(--font-display); font-size: 13px; font-weight: 700;
  color: var(--ok); text-shadow: 0 1px 6px rgba(0, 0, 0, .2); pointer-events: none;
}
.plus-enter-active { transition: transform .8s ease-out, opacity .8s ease-out; }
.plus-enter-from { transform: translateY(10px); opacity: 0; }
.plus-leave-active { transition: opacity .3s; }
.plus-leave-to { opacity: 0; }

.lives {
  flex: none; font-size: 11px; font-weight: 800; white-space: nowrap;
  font-variant-numeric: tabular-nums;
  display: inline-flex; align-items: center; gap: 2px;
}
.lives :deep(.opt-ico) { border-radius: 4px; }
.player.active .lives { color: #fff; }
.tag { font-size: 11px; display: inline-flex; align-items: center; }
.tag :deep(.opt-ico) { border-radius: 4px; }
/* .sr-only nay ở global.css — nó là tiện ích chung, không của riêng màn nào. */

/* ---------- DẢI GỌN (từ 5 người) ---------- */

.strip.gon { align-items: stretch; }
/* Chip người đang đi: khối gradient đặc, KHÔNG viền nhấp nháy như dạng cũ —
   ở đây nó đã là thứ duy nhất có màu, thêm animation nữa là dải bồn chồn. */
.turn-chip {
  position: relative; flex-shrink: 0;
  display: flex; align-items: center; gap: 7px; padding: 5px 9px;
  border-radius: 12px; color: var(--chon-chu);
  background: var(--chon-nen);
  box-shadow: 0 4px 16px var(--card-back-glow), inset 0 1px 0 rgba(255, 255, 255, .3);
}
.turn-chip .tb { display: flex; flex-direction: column; line-height: 1.15; min-width: 0; }
.turn-chip .name { font-family: var(--font-display); font-size: 12.5px; font-weight: 800; max-width: 92px; }
.turn-chip .sub {
  display: inline-flex; align-items: center; gap: 3px;
  font-size: 9.5px; font-weight: 700; opacity: .92;
  font-variant-numeric: tabular-nums; white-space: nowrap;
}
/* Sắp hết giờ: nhấp nháy NGAY TRONG chip lượt — đồng hồ đã ở chỗ mắt đang nhìn */
.turn-chip .sub .urgent { animation: clock-pulse .5s steps(2) infinite; }
.turn-chip .pts {
  margin-inline-start: 2px; font-family: var(--font-display); font-size: 17px; font-weight: 800;
}
.turn-chip .plus10 { color: #fff; }

.rest {
  flex: 1; min-width: 0; display: flex; align-items: center; gap: 2px;
  padding: 0 4px; list-style: none; margin: 0;
  border: 1px solid var(--line); border-radius: 12px; background: var(--panel);
}
.mini {
  flex: 1 1 0; min-width: 0;
  display: flex; flex-direction: column; align-items: center;
  border-radius: 9px; padding: 1px 0;
}
/* Người ĐI NGAY SAU: nền nhạt. Chỉ một dấu hiệu, không viền — mười ô có viền
   thì hàng này thành một dãy hộp, mắt không bắt được ô nào đang được chỉ. */
.mini.next { background: var(--accent-soft); }
.mini .avatar { font-size: 15px; line-height: 1.05; }
.mini .mpts {
  font-size: 10px; font-weight: 800; color: var(--muted);
  font-variant-numeric: tabular-nums; line-height: 1.1;
}
.more { flex-shrink: 0; display: flex; align-items: center; }
/* Nút nhỏ mà vùng chạm vẫn phải 44px: nới bằng ::after, KHÔNG phình cái nút
   (phình là dải cao thêm, ăn chỗ của bàn thẻ — đúng thứ dải gọn đang tiết kiệm).
   Phải ghi đè cả min-width/min-height vì `.btn` toàn cục đặt 44px. */
.more-btn {
  position: relative;
  display: flex; align-items: center; justify-content: center;
  width: 26px; height: 26px; min-width: 0; min-height: 0; padding: 0;
  border: 0; border-radius: 8px; background: transparent; color: var(--muted);
}
.more-btn::after { content: ''; position: absolute; inset: -9px; }
.more-btn[aria-expanded='true'] { background: var(--accent-soft); color: var(--accent); }

/* ---------- BẢNG ĐẦY ĐỦ ---------- */

.sheet {
  position: absolute; z-index: 12; top: calc(100% + 6px); left: 0; right: 0;
  display: flex; flex-direction: column; gap: 3px;
  max-height: 58vh; overflow: auto;
  list-style: none; margin: 0; padding: 8px;
}
.sheet li {
  display: flex; align-items: center; gap: 8px;
  min-height: 34px; padding: 3px 7px; border-radius: 9px;
}
.sheet li.active { background: var(--accent-soft); }
.sheet .rank {
  flex-shrink: 0; width: 17px; text-align: center;
  font-family: var(--font-display); font-size: 12px; font-weight: 800; color: var(--muted);
}
.sheet .name { flex: 1; font-size: 13.5px; font-weight: 700; }
.sheet .pts { font-size: 15px; }
.sheet-enter-active, .sheet-leave-active { transition: opacity .14s ease, transform .14s ease; }
.sheet-enter-from, .sheet-leave-to { opacity: 0; transform: translateY(-6px); }

/*
 * KHỐI NÀY PHẢI Ở CUỐI FILE.
 *
 * `.player.active .pts` trong @container có ĐÚNG BẰNG độ đặc hiệu với rule
 * cùng tên ở trên, nên ai đứng sau người đó thắng. Đặt ở trên là truy vấn
 * container chạy đúng mà cỡ chữ vẫn bị rule sau ghi đè — im lặng, không lỗi
 * nào hiện ra. Đây là kiểu lỗi đã hai lần xảy ra ở dự án này.
 */
@container (max-width: 128px) {
  .player.active .pts { font-size: 17px; padding: 1px 5px; }
  .player.active .pts.dai { font-size: 16px; }
}
/* Icon Lucide thay emoji (21.11.2026, lib/icon-vong.ts) */
.ic-n { vertical-align: -2px; flex: none; }
.ic-n.het { color: #e0533a; }
/* vòng màu hồ sơ: class chung `.vong-mau` ở global.css (hình tròn riêng, tốn 0px bề ngang) */

</style>
