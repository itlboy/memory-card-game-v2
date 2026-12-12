<script setup lang="ts">
import ChuTen from '@/components/ChuTen.vue';
import { tenNguoi } from '@/lib/ten';
import { t, td, tTen } from '@/lib/i18n';
import { packView, publicView, type MemoryGame } from '@mm/engine';
import { NHIP_BAN_MS, phatVan, soNguoiXem, taoGuong, thaEmojiChoNguoiXem } from '@/lib/xem-van';
import { tenToi } from '@/lib/ho-so';
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import { clock, num } from '@/lib/format';
import MatNguoi from './MatNguoi.vue';
import DongXu from './DongXu.vue';
import { useBoardFit } from '@/composables/useBoardFit';
import BoardGrid from './BoardGrid.vue';
import HudBar from './HudBar.vue';
import TamDung from './TamDung.vue';
import PlayerStrip from './PlayerStrip.vue';
import { mauTaiMay } from '@/lib/ho-so';
import MatBot from './MatBot.vue';
import BaoVaoTran from './BaoVaoTran.vue';
import BaoGhiNho from './BaoGhiNho.vue';
/** "Sắp mở cả bàn —" → "Sắp mở cả bàn" (dòng nhỏ của BaoVaoTran không cần gạch nối). */
const boGach = (s: string): string => s.replace(/\s*[—–-]\s*$/, '');
const hoaDau = (s: string): string => s.charAt(0).toLocaleUpperCase() + s.slice(1);
import GhepFx from './GhepFx.vue';
import ChuoiFx from './ChuoiFx.vue';
import OptionIcon from './OptionIcon.vue';
import type { IconName } from './OptionIcon.vue';
import { laBot, type useGameSession } from '@/composables/useGameSession';
import { CalendarCheck, Swords } from 'lucide-vue-next';
import EmojiBlast from './EmojiBlast.vue';
import EmojiDock from './EmojiDock.vue';
import LoiNoi from './LoiNoi.vue';
import NguoiXemVan from './NguoiXemVan.vue';
import { botChatBat } from '@/lib/bot-chat';

const props = defineProps<{
  session: ReturnType<typeof useGameSession>;
  game: MemoryGame;
  levelId?: number;
  /** Số ván thắng của từng người trong loạt (theo tên). */
  seriesWins?: Record<string, number>;
  /** Dòng trên HUD — Thử thách hàng ngày: "Ngày Bom · Cửa 2/4 · lượt 1/4". */
  nhanTren?: string;
  /** Lượt Thử thách hôm nay: mất tim báo "Quên rồi! Còn N tim", xáo bài báo "Xáo bài!" (01.12.2026, luật của ngày). */
  thuThach?: boolean;
  /** THÁCH ĐẤU (10.12.2026, lib/thach-dau.ts): đấu với bản ghi — xu + số cặp của người thách ở CÙNG giây chơi (App `duaThach`). */
  /** Dòng trên HUD là của ván thách đấu (icon kiếm thay lịch). */
  nhanThach?: boolean;
  dua?: { ten: string; mat: string; mau?: string; xu: number; cap: number; tongCap: number; xong: boolean };
}>();

const emit = defineEmits<{ quit: []; 'choi-lai': [] }>();
/** Nút chơi lại: ván một mình hoặc đấu máy (nhận ra bằng BOT_ID trong danh sách người chơi). */
const choiLaiDuoc = computed(() => !props.game.isMultiplayer || props.game.players.some((p) => laBot(p.id)));
const board = ref<InstanceType<typeof BoardGrid> | null>(null);
onMounted(() => board.value?.focusFirst());

const s = props.session;
/*
 * MÁY THẢ EMOJI (01.12.2026, đề xuất "Bot biết chat" chủ dự án duyệt): ván có máy dùng lại bong bóng chat online
 * (EmojiBlast, neo `data-chip-for` ở PlayerStrip) + thanh emoji đáy màn (EmojiDock) để người chơi trêu/khen lại máy.
 * Tắt "Máy thả emoji" ở Cài đặt thì ẩn cả thanh. Hết ván thì ẩn thanh (bảng kết quả offline không chừa chỗ cho nó).
 */
const coChat = computed(() => botChatBat.value && Object.keys(s.bots.value).length > 0);
/*
 * THẢ EMOJI LẠI CHO NGƯỜI XEM (02.12.2026, chủ dự án: "bên chơi cũng cho icon chat vào"): có người xem thì luôn có thanh emoji
 * đáy màn; ván có máy thì emoji vừa tới máy (như cũ) vừa tới người xem.
 */
const coNguoiXem = computed(() => soNguoiXem.value > 0);
const thanhEmoji = computed(() => {
  const cuaMay = s.chat.thanh;
  const choXem = (e: string): void => thaEmojiChoNguoiXem(e, tenToi.value || t('xem.ban'));
  if (coChat.value) return { ...cuaMay, sendEmoji: (e: string) => { cuaMay.sendEmoji(e); choXem(e); } };
  return { spectator: { value: true }, emojiReady: { value: true }, emojiCooldown: { value: 0 }, sendEmoji: choXem, sendSay: () => {} };
});
onUnmounted(() => s.chat.datLai());
/* Rời app (chuyển tab, khoá máy, nghe điện thoại) thì TỰ tạm dừng: quay lại
   không thấy đã thua vì hết giờ lúc mình không nhìn. */
const anTrang = (): void => { if (document.hidden) s.pause(); };
// pagehide: đóng tab / iOS bỏ trang có khi không kèm visibilitychange — cũng dừng (nước "tạm dừng" tới người xem trước khi sảnh đóng)
const boTrang = (): void => s.pause();
onMounted(() => { document.addEventListener('visibilitychange', anTrang); window.addEventListener('pagehide', boTrang); });
onUnmounted(() => { document.removeEventListener('visibilitychange', anTrang); window.removeEventListener('pagehide', boTrang); });
/* Chữ và icon TÁCH RIÊNG: icon là <OptionIcon> (cùng bộ với Luật chơi và màn
 * tuỳ chọn), không phải emoji nhét trong chuỗi. */
const POWER_ICON: Record<string, IconName> = { bomb: 'bomb', swap: 'swap', x2: 'x2', eye: 'eye', freeze: 'freeze' };

const soloScore = computed(() => s.players.value[0]?.score ?? 0);
/** Màu hồ sơ của người ở dòng "Đến lượt…" và dòng "đi trước" — cùng nguồn với chip lượt (lib/ho-so `mauTaiMay`). */
const dsId = computed(() => s.players.value.map((p) => p.id));
const mauLuot = computed(() => (s.turnBanner.value?.id ? mauTaiMay(s.turnBanner.value.id, dsId.value) : undefined));

/** Đổi số này để con số Điểm ở HUD nảy đúng lúc viên điểm bay tới (GhepFx phát `capBen`). */
const scoreBump = ref(0);
const gameEl = ref<HTMLElement | null>(null);

/** Đích của điểm bay: ô "Điểm" ở HUD, hoặc ô điểm trong chip người đang chơi. */
function scoreTarget(): Element | null {
  const root = gameEl.value;
  if (!root) return null;
  const id = s.current.value?.id;
  return props.game.isMultiplayer && id
    ? root.querySelector(`[data-pts-for="${id}"]`)
    : root.querySelector('[data-score-target] b');
}
// Nhiều người: mạng hiển thị trong chip từng người, không chiếm chỗ HUD
const lives = computed(() =>
  props.game.config.lives == null || props.game.isMultiplayer
    ? null
    : (s.players.value[0]?.lives ?? 0)
);
// Lượt của máy cũng là bàn KHOÁ: không khoá thì người chơi bấm được, mà nước
// đó lại tính cho máy — tự tay mở thẻ cho đối thủ.
const locked = computed(() =>
  s.locked.value || s.revealingAll.value || s.countdownLeft.value !== null || s.botTurnNow.value);
/** Ván Chớp nhoáng: màn đếm ngược nói sắp mở bài thay vì báo người đi đầu. */
const isPeek = computed(() => (props.game.config.peekMs ?? 0) > 0);

/**
 * Bàn thẻ phải lọt trọn màn hình và LẤP hết chỗ được chia.
 * Cách cũ trừ một hằng số "chrome" đoán trước (230/255px) rồi khoá thẻ ở 3:4:
 * hằng số đoán sai, và tỉ lệ cứng khiến lưới vuông trên màn dọc chạm bề rộng
 * trước rồi bỏ không hàng trăm pixel chiều cao (4×4 thừa 301px trên iPhone 13).
 * Giờ đo thật chỗ còn lại. Logic nằm ở useBoardFit, DÙNG CHUNG với màn online —
 * hai bản riêng là hai bản lệch nhau.
 */
const { wrap, fitStyle, xoay } = useBoardFit(() => props.game.config);

/*
 * Xếp tầng cho dải thông báo: thông báo (thẻ đặc biệt / hé mở / hồi mạng) và
 * banner chuyển lượt có thể tới CÙNG LÚC, mà cả hai neo một chỗ nên cái sau đè
 * cái trước.
 *
 * Luật: cái nào tới SAU nằm CAO HƠN; chỉ có một thứ hiện thì nó về đúng tầng
 * dưới, không treo lơ lửng. Cùng luật với màn online (OnlineGame.vue).
 */
const newest = ref<'toast' | 'banner'>('toast');
/*
 * LỜI BÁO XÁO BÀI Ở MỌI CHẾ ĐỘ (03.12.2026 — đánh giá App Store 1.10.134: "rõ ràng không có chế độ xáo bài mà bài cứ đổi chỗ").
 * Màn Chiến dịch có luật "xao" xáo hai thẻ giữa ván, nhưng lời báo trước đây CHỈ hiện ở Thử thách ngày → người chơi tưởng lỗi.
 * LẦN ĐẦU trên máy (`mm.meo.xao`): báo dài, giải thích luật, giữ lâu hơn; các lần sau chỉ "Xáo bài!".
 */
const KHOA_MEO_XAO = 'mm.meo.xao';
const meoXao = ref(false);
let henMeoXao: ReturnType<typeof setTimeout> | undefined;
watch(() => s.xaoBai.value?.key, (k) => {
  if (k === undefined) return;
  try { if (localStorage.getItem(KHOA_MEO_XAO)) return; localStorage.setItem(KHOA_MEO_XAO, '1'); } catch { return; }
  meoXao.value = true;
  clearTimeout(henMeoXao);
  henMeoXao = setTimeout(() => { meoXao.value = false; }, 4200);
});
onUnmounted(() => clearTimeout(henMeoXao));
watch(
  () => [s.lastPower.value?.index, s.lifeGain.value?.key, s.revealingAll.value, s.xaoBai.value?.key, s.nhacMoLai.value?.key] as const,
  () => { newest.value = 'toast'; }
);
watch(() => s.turnBanner.value?.key, (k) => { if (k !== undefined) newest.value = 'banner'; });
const bothShown = computed(() => {
  const toast = s.revealingAll.value || !!s.lifeGain.value || !!s.lastPower.value || !!s.xaoBai.value || meoXao.value || !!s.nhacMoLai.value;
  return toast && !!s.turnBanner.value;
});
/** Nâng cái tới TRƯỚC lên tầng trên; cái tới SAU ở lại tầng dưới sát bàn thẻ,
 *  đúng chỗ mắt đang nhìn. Chỉ nâng khi CẢ HAI đang hiện. */
const raised = (who: 'toast' | 'banner'): boolean => bothShown.value && newest.value !== who;

/*
 * XEM VÁN NGƯỜI KHÁC (lib/xem-van.ts, 02.12.2026 — chủ dự án: "giao diện người xem gần giống người đang chơi thật, tái sử
 * dụng"): gói = bàn công khai (packView, như phòng online) + GƯƠNG — đúng các prop màn này đang đưa vào HudBar, PlayerStrip,
 * BoardGrid, GhepFx. Bên xem (XemVanSolo) dùng lại CHÍNH các component đó với các prop này → cùng HUD, cùng điểm bay, cùng
 * hiệu ứng lật sai / tráo. Chỉ lấy khi có người xem (xem-van tự lo).
 */
function goiCap(): object {
  const g = props.game;
  return { k: 'cap', ...packView(publicView(g, Date.now(), () => true)), g: { ...taoGuong(s, g, props.levelId), ...(props.seriesWins ? { sw: props.seriesWins } : {}) } };
}
/* XEM VÁN BẰNG SỰ KIỆN (04.12.2026): đưa kèm PHIÊN — máy chủ có kho thì người xem nhận seed + từng nước thay vì ảnh chụp;
   `goiCap` còn dùng khi máy chủ cũ / có người xem app cũ / kho hỏng. */
onMounted(() => phatVan(goiCap, NHIP_BAN_MS, { s, lv: props.levelId, sw: () => props.seriesWins }));
onUnmounted(() => phatVan(null));
</script>

<template>
  <section ref="gameEl" class="game" :style="fitStyle">
    <p v-if="nhanTren" class="nhan-tren khay-nho khay-noi" :class="{ thach: nhanThach }"><Swords v-if="nhanThach" :size="16" :stroke-width="2.6" aria-hidden="true" /><CalendarCheck v-else :size="16" :stroke-width="2.6" aria-hidden="true" /><ChuTen :chu="nhanTren" /></p>
    <!-- ĐUA VỚI BẢN GHI (thách đấu): hai dòng sát bàn — mình và người thách ở cùng giây chơi; ai NHIỀU XU hơn đang dẫn -->
    <div v-if="dua" class="dua khay-nho khay-noi" role="status">
      <span class="dg" :class="{ dan: soloScore > dua.xu }">
        <span class="dg-ten">{{ t('thd.ban') }}</span>
        <span class="dg-cap">{{ s.matchedCount.value }}/{{ dua.tongCap }}</span>
        <b><DongXu :size="15" />{{ num(soloScore) }}</b>
      </span>
      <span class="dg bong" :class="{ dan: dua.xu > soloScore }">
        <span class="dg-mat" :style="dua.mau ? { background: dua.mau } : undefined"><MatNguoi :mat="dua.mat" /></span>
        <span class="dg-ten">{{ dua.ten || t('thd.anDanh') }}<small>{{ t('thd.banGhi') }}</small></span>
        <span class="dg-cap">{{ dua.cap }}/{{ dua.tongCap }}</span>
        <b><DongXu :size="15" />{{ num(dua.xu) }}</b>
      </span>
    </div>
    <HudBar
      :score="soloScore"
      :moves="s.moves.value"
      :matched="s.matchedCount.value"
      :total-pairs="s.totalPairs.value"
      :combo="s.combo.value"
      :elapsed="s.elapsed.value"
      :time-left="s.timeLeft.value"
      :moves-left="s.movesLeft.value"
      :lives="lives"
      :life-lost-key="s.lifeLost.value?.key ?? 0"
      :level-id="levelId"
      :multiplayer="game.isMultiplayer"
      :score-bump="scoreBump"
      :star-misses="game.config.starMisses"
      :misses="s.players.value[0]?.quen ?? 0"
      pausable
      :choi-lai="choiLaiDuoc"
      @choi-lai="emit('choi-lai')"
      @quit="emit('quit')"
      @pause="s.pause()"
    >
      <!-- Có người đang xem ván (lib/xem-van.ts, 02.12.2026): viên con mắt + số, chỉ hiện khi có người xem -->
      <template #them><NguoiXemVan /></template>
    </HudBar>

    <PlayerStrip
      v-if="game.isMultiplayer"
      :players="s.players.value"
      :current-id="s.current.value?.id ?? ''"
      :turn-left="s.turnTimeLeft.value"
      :bonus-for="s.timeBonusFor.value"
      :series-wins="seriesWins"
    />

    <!-- Dải thông báo TRÊN bàn (không che thẻ) — quy tắc ở global.css -->
    <div class="notice-bar">
      <!-- Thẻ đặc biệt / hé mở / hồi mạng -->
      <Transition name="toast">
        <!-- Ô vàng "Ghi nhớ!" + thanh giờ rút dần (BaoGhiNho, duyệt 05.12.2026) — chữ ngắn MỘT dòng để không che thêm hàng thẻ -->
        <BaoGhiNho v-if="s.revealingAll.value" :con="s.peekLeft.value" :class="{ raised: raised('toast') }" />
        <p v-else-if="s.lifeLost.value && thuThach" :key="`hpq-${s.lifeLost.value.key}`" class="toast hurt" :class="{ raised: raised('toast') }" role="status">
          <OptionIcon name="lives" :size="20" />
          <b>{{ s.lifeLost.value.left > 0 ? t(s.lifeLost.value.moLai ? 'ttn.moLaiMat' : 'ttn.quenRoi', { n: s.lifeLost.value.left }) : t('ttn.hetTim') }}</b>
        </p>
        <!-- Phạt mở lại (12.12.2026): nhắc trước lần mở lại đầu, để mất tim lần sau không bất ngờ -->
        <p v-else-if="s.nhacMoLai.value" :key="`ml-${s.nhacMoLai.value.key}`" class="toast dai" :class="{ raised: raised('toast') }" role="status">
          <OptionIcon name="lives" :size="20" /> <span>{{ t('game.nhacMoLai') }}</span>
        </p>
        <p v-else-if="meoXao" key="xao-meo" class="toast dai" :class="{ raised: raised('toast') }" role="status">
          <OptionIcon name="shuffle" :size="20" /> <span><b>{{ t('ttn.xaoBai') }}</b> {{ t('game.xaoLanDau') }}</span>
        </p>
        <p v-else-if="s.xaoBai.value" :key="`xao-${s.xaoBai.value.key}`" class="toast" :class="{ raised: raised('toast') }" role="status">
          <OptionIcon name="shuffle" :size="20" /> <b>{{ t('ttn.xaoBai') }}</b>
        </p>
        <p v-else-if="s.lifeLost.value" :key="`hp-${s.lifeLost.value.key}`" class="toast hurt" :class="{ raised: raised('toast') }" role="status">
          <OptionIcon name="lives" :size="20" />
          {{ t(s.lifeLost.value.moLai ? 'game.matMangMoLai' : 'game.matMang') }}
          <b v-if="s.lifeLost.value.left > 0">{{ t('game.conMang', { n: s.lifeLost.value.left }) }}</b>
          <b v-else>{{ t('game.hetMang') }}</b>
        </p>
        <p v-else-if="s.lifeGain.value" :key="`life-${s.lifeGain.value.key}`" class="toast life" :class="{ raised: raised('toast') }" role="status">
          <OptionIcon name="lives" :size="20" /> {{ t('game.hoiMang') }}
        </p>
        <p v-else-if="s.lastPower.value" :key="s.lastPower.value.index" class="toast" :class="{ raised: raised('toast') }" role="status">
          <OptionIcon v-if="POWER_ICON[s.lastPower.value.power]" :name="POWER_ICON[s.lastPower.value.power]!" :size="20" />
          {{ td(`game.the.${s.lastPower.value.power}`) }}
        </p>
      </Transition>
      <!-- Chuyển lượt (MP-03) -->
      <Transition name="banner">
        <div
          v-if="s.turnBanner.value"
          :key="s.turnBanner.value.key"
          class="turn-banner"
          :class="{ raised: raised('banner') }"
          role="status"
          aria-live="polite"
        >
          <small v-if="s.turnBanner.value.frozen" class="ico-line">
            <OptionIcon name="freeze" :size="15" /> <ChuTen :chu="tTen('game.dongBang', { ten: s.turnBanner.value.frozen })" />
          </small>
          <span class="who">
            <span class="avatar" :class="{ 'vong-mau': !!mauLuot }" :style="mauLuot ? { '--m': mauLuot } : undefined"><MatBot :mat="s.turnBanner.value.avatar || '🎮'" /></span>
            {{ t('game.denLuot') }} <b>{{ s.turnBanner.value.name }}</b>
          </span>
        </div>
      </Transition>
    </div>

    <div ref="wrap" class="board-wrap">
      <BoardGrid
        ref="board"
        :cards="s.cards.value"
        :cols="game.config.cols"
        :xoay="xoay"
        :face-up="s.faceUp.value"
        :matched="s.matchedSet.value"
        :wrong-pair="s.wrongPair.value"
        :swap="s.swapPair.value"
        :vua-mo="s.vuaMo.value"
        :revealing-all="s.revealingAll.value"
        :locked="locked"
        :back="s.backStyle.value"
        @flip="s.flip"
      />
      <!-- Hiệu ứng ăn bài: thạch nảy + chùm sao + viên điểm bay về ô Điểm (GhepFx.vue, mockup duyệt 29.11.2026) -->
      <GhepFx :gain="s.lastGain.value" :dich="scoreTarget" @cap-ben="scoreBump++" />
      <!-- Báo chuỗi ghép liền: chỗ DUY NHẤT (ChuoiFx — quạt lá + số, đập xuống đầu bàn) -->
      <ChuoiFx :gain="s.lastGain.value" />

      <!-- Đếm ngược trước ván: báo người đi đầu (multiplayer), hoặc báo
           trước khi cả bàn bật lên (Chớp nhoáng) -->
      <div v-if="s.countdownLeft.value !== null" class="countdown" role="status" aria-live="assertive">
        <!-- Số to + ô vàng (BaoVaoTran.vue, kiểu C — MỞ CHO MỌI NGƯỜI 05.12.2026) -->
        <BaoVaoTran
          :n="s.countdownLeft.value"
          :nhan="isPeek ? boGach(t('game.sapMoBan')) : undefined"
          :chu="isPeek ? hoaDau(t('game.chuanBiNho')) : tTen('game.diTruoc', { ten: tenNguoi(s.current.value) })"
        >
          <template #mat><OptionIcon v-if="isPeek" name="peek" :size="24" /><MatBot v-else :mat="s.current.value?.avatar || '🎮'" /></template>
        </BaoVaoTran>
      </div>

    </div>

    <!-- TẠM DỪNG: che KÍN bàn (mờ + phủ) — dừng mà vẫn nhìn được bàn thì là
         thời gian nhớ miễn phí. Nút chính là Chơi tiếp, lối thoát đi đúng
         đường quit cũ (App hỏi xác nhận). -->
    <!-- Màn tạm dừng DÙNG CHUNG với Mưa Thẻ (TamDung.vue) -->
    <TamDung
      v-if="s.paused.value"
      :so-lieu="[
        { nhan: t('hud.thoiGian'), gt: clock(s.timeLeft.value ?? s.elapsed.value) },
        ...(!game.isMultiplayer ? [{ nhan: t('hud.diem'), gt: num(soloScore) }] : []),
        { nhan: t('hud.cap2'), gt: `${s.matchedCount.value}/${s.totalPairs.value}` }
      ]"
      :tien-do="s.totalPairs.value ? s.matchedCount.value / s.totalPairs.value : 0"
      @tiep="s.resume()" @thoat="emit('quit')"
    />

    <template v-if="coChat">
      <EmojiBlast :o="s.chat" />
      <!-- Câu nói nhanh của máy và của mình (01.12.2026, đề xuất 122 kịch bản) — cùng chỗ neo với bong bóng emoji -->
      <LoiNoi :o="s.chat" />
      <!-- GIỮ THANH CHAT CẢ LÚC XONG VÁN (02.12.2026, chủ dự án: "cuối màn ô chat biến mất làm bàn chơi bị giãn chiều cao,
           cứ cho ô chat còn nguyên") — như phòng online; hộp kết quả đã chừa chỗ cho thanh (ResultDialog) -->
    </template>
    <template v-if="coChat || coNguoiXem">
      <EmojiDock :o="thanhEmoji" />
      <div class="eb-cho" aria-hidden="true" />
    </template>
  </section>
</template>

<style scoped>
.nhan-tren {
  flex: none; align-self: center; margin: 0; display: inline-flex; align-items: center; gap: 6px; padding: 4px 12px; border-radius: 99px;
  font-family: var(--font-display); font-weight: 800; font-size: 14px;
}
.nhan-tren svg { color: #d99a00; }
.nhan-tren.thach svg { color: #8a5cf6; }
.dua { flex: none; display: grid; gap: 2px; padding: 6px 8px; border-radius: 16px; font-size: 13px; }
.dg { display: flex; align-items: center; gap: 8px; padding: 2px 4px; border-radius: 10px; }
.dg.dan { background: rgba(138, 92, 246, .14); }
.dg-ten { flex: 1; min-width: 0; font-weight: 800; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dg-ten small { margin-inline-start: 6px; font-weight: 700; font-size: 11px; color: var(--muted); }
.dg-mat { width: 22px; height: 22px; flex: none; display: grid; place-items: center; border-radius: 7px; font-size: 14px; background: var(--surface); }
.dg-cap { font-variant-numeric: tabular-nums; color: var(--muted); font-weight: 700; }
.dg b { display: inline-flex; align-items: center; gap: 3px; min-width: 64px; justify-content: flex-end; font-family: var(--font-display); font-variant-numeric: tabular-nums; }
.dg.bong { opacity: .85; }
.game { display: flex; flex-direction: column; gap: 10px; height: 100%; position: relative; }
.board-wrap {
  position: relative; flex: 1; min-height: 0;
  display: flex; align-items: center; justify-content: center;
}
.board-wrap :deep(.board) { width: var(--fit, 100%); }


/* Xem chú thích cùng khối trong OnlineGame: trùm qua mép 4px và KHÔNG tự bo
   góc, để khung app cắt — bo 18px trong khung bo 28px thì hở một vành mỏng. */
/*
 * Cân giữa CẢ MÀN HÌNH, không phải giữa bàn thẻ. `position: absolute` trong
 * .board-wrap thì tâm cụm nằm ở tâm BÀN — mà bàn bắt đầu dưới HUD nên tâm đó
 * thấp hơn tâm màn hình 63px (đo trên iPhone 13), đọc ra thành lệch xuống dưới,
 * càng rõ trên máy màn ngắn. `fixed` + inset 0 đưa cụm về đúng giữa: con số nhích
 * lên, tên người đi đầu nằm dưới nó.
 */
.countdown {
  /* 16: TRÊN thanh trên cùng (TopBar 15) — 7 cũ để logo/xu/menu nằm sáng trên lớp phủ tối */
  position: fixed; inset: 0; z-index: 16;
  display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px;
  /* LỚP PHỦ TỐI (chủ dự án duyệt mockup 09.11.2026, https://claude.ai/artifact/XLV7MArxK818WLkYLXMMKp):
     cho số đếm + ô "đi trước" nổi lên. Lần trước (16.10.2026) lớp phủ bị gỡ vì "nháy chưa kín
     màn rồi mới kín" — nên NỀN NẰM NGAY TRÊN khối này (fixed, inset 0: kín màn từ khung đầu),
     chỉ mờ dần độ trong suốt, KHÔNG backdrop-filter, KHÔNG phần tử phủ riêng lớn dần. */
  background: rgba(10, 14, 40, .55);
  animation: cd-phu .2s ease-out;
  pointer-events: none;
}
@keyframes cd-phu { from { background-color: rgba(10, 14, 40, 0); } }

/* Nằm trong .notice-bar nên phải gọn MỘT DÒNG: xếp dọc là dải phải cao gấp
   đôi, mà chỗ đó lấy từ bàn thẻ. */
/* Tầng TRÊN của dải, dành cho thông báo tới TRƯỚC (nó đã hiện một lúc, sắp tan).
   Lấn lên vùng HUD — chỗ đó đọc lúc nào cũng được. */
.notice-bar > .raised { bottom: 58px; }

.turn-banner {
  display: flex; flex-direction: row; align-items: center; gap: 8px;
  padding: 7px 16px; border-radius: var(--r-full);
  background: color-mix(in srgb, var(--panel) 88%, transparent);
  border: 2px solid var(--accent);
  box-shadow: 0 10px 40px var(--card-back-glow), var(--shadow);
  backdrop-filter: blur(6px);
  pointer-events: none; z-index: 5; white-space: nowrap;
}
.turn-banner .who { display: flex; align-items: center; gap: 8px; font-size: clamp(17px, 4.5vw, 22px); }
.turn-banner b { color: var(--accent); }
.turn-banner .avatar { font-size: clamp(24px, 6vw, 32px); animation: wave .5s ease; }
.turn-banner small { color: var(--muted); font-size: 12.5px; }
@keyframes wave { 40% { transform: rotate(-12deg) scale(1.2); } 70% { transform: rotate(9deg); } }

.banner-enter-active { transition: opacity .18s ease, transform .25s cubic-bezier(.3, 1.5, .5, 1); }
.banner-enter-from { opacity: 0; transform: translateX(-50%) scale(.6); }
.banner-leave-active { transition: opacity .3s ease, transform .3s ease; }
.banner-leave-to { opacity: 0; transform: translateX(-50%) translateY(-12px) scale(.95); }
/* GIỮA bàn, không đẩy bố cục. Trước đây nằm sát mép trên (top: 8px) nên che
   đúng hàng thẻ đầu — chỗ người chơi đang bấm. Giữa bàn thì đọc xong là biến,
   và hơi trong suốt để vẫn thấy thẻ phía sau. */
.toast {
  max-width: min(94%, 460px);
  margin: 0; padding: 10px 16px; border-radius: var(--r-full);
  font-family: var(--font-display); font-weight: 700;
  font-size: clamp(15px, 4.2vw, 20px); line-height: 1.25; text-align: center;
  color: var(--fg); background: var(--panel-solid);
  border: 2px solid color-mix(in srgb, var(--accent) 45%, var(--line));
  box-shadow: var(--shadow);
  opacity: .93;
  /* Làm mờ thẻ ngay dưới thông báo, để chữ đọc được mà bàn vẫn hiện ra */
  backdrop-filter: blur(2px);
  pointer-events: none;
}
/* Lời báo LẦN ĐẦU (xáo bài) dài hơn một dòng: cho xuống dòng, chữ nhỏ hơn — mọc lên trên, không che bàn */
.toast.dai { white-space: normal; width: min(92vw, 420px); border-radius: 20px; font-size: clamp(14px, 3.8vw, 17px); }
/* Icon trong thông báo: canh giữa theo dòng chữ, không đẩy dải cao thêm */
.toast, .ico-line { display: flex; align-items: center; justify-content: center; gap: 7px; }
.toast.life { border-color: color-mix(in srgb, var(--ok) 70%, var(--line)); }
/* Mất mạng: viền đỏ và lắc nhẹ một nhịp — đây là tin xấu, không được trông
   giống mọi thông báo khác. */
.toast.hurt {
  border-color: color-mix(in srgb, var(--bad) 75%, var(--line));
  animation: toast-in .32s cubic-bezier(.3, 1.5, .5, 1), hp-shake .4s .12s ease-out;
}
.toast.hurt b { color: var(--bad); }
@keyframes hp-shake {
  0%, 100% { margin-inline-start: 0; }
  25% { margin-inline-start: -5px; }
  60% { margin-inline-start: 4px; }
}
@media (prefers-reduced-motion: reduce) { .toast.hurt { animation: none; } }
.toast-enter-active { animation: toast-in .32s cubic-bezier(.3, 1.5, .5, 1); }
.toast-leave-active { transition: opacity .3s ease, transform .3s ease; }
.toast-leave-to { opacity: 0; transform: translateX(-50%) translateY(-10px) scale(.96); }
@keyframes toast-in {
  from { opacity: 0; transform: translateX(-50%) scale(.88); }
  to { opacity: .93; transform: translateX(-50%) scale(1); }
}
</style>
