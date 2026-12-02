<script setup lang="ts">
/**
 * MÀN NGƯỜI XEM VÁN CHƠI MỘT MÌNH CỦA NGƯỜI KHÁC (02.12.2026, mockup duyệt https://claude.ai/artifact/LFxgEJ3vLzAfZuDUQSk2cC màn 2;
 * lib/xem-van.ts). Bàn chỉ để XEM (khoá chạm), thanh emoji đáy màn như phòng online (khoá khi người chơi tắt tương tác),
 * nút "Mời … chơi cùng" → OnlineScreen tạo phòng + gửi lời mời (như nút Mời ở sảnh).
 */
import { computed, onUnmounted, ref, watch } from 'vue';
import { ChevronLeft, Eye, Lock, UserPlus } from 'lucide-vue-next';
import type { Card } from '@mm/engine';
import BoardGrid from './BoardGrid.vue';
import EmojiDock from './EmojiDock.vue';
import MatNguoi from './MatNguoi.vue';
import OptionIcon from './OptionIcon.vue';
import { useBoardFit } from '@/composables/useBoardFit';
import { useBackCloser } from '@/composables/useBackGuard';
import { t } from '@/lib/i18n';
import { sfx } from '@/lib/audio';
import { clock, num } from '@/lib/format';
import { moChucNang } from '@/lib/phan-tich';
import { banXem, dangXem, emojiXem, thaEmoji, thoiXemVan, vanHet, xemVanCua } from '@/lib/xem-van';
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
  <section class="xv game" :style="fitStyle">
    <div class="xv-dau">
      <button class="btn back thach" type="button" :aria-label="t('menu.quayLai')" @click="thoat"><ChevronLeft :size="22" /></button>
      <span v-if="dangXem" class="xv-ai" :class="{ 'vong-mau': !!dangXem.mau }" :style="dangXem.mau ? { '--m': dangXem.mau } : undefined"><MatNguoi :mat="dangXem.mat" /></span>
      <span class="xv-chu">
        <b>{{ dangXem ? t('xv.dangXem', { ten: dangXem.ten }) : t('xv.dangNoi') }}</b>
        <small v-if="loai">{{ loai }}</small>
      </span>
      <span v-if="dangXem" class="xv-so" :aria-label="t('xv.soNguoiXem', { n: dangXem.n })"><Eye :size="16" aria-hidden="true" />{{ dangXem.n }}</span>
    </div>

    <div v-if="v" class="xv-hud" role="status">
      <span class="vien"><b>{{ v.matchedPairs }}/{{ v.totalPairs }}</b></span>
      <span class="vien"><b>{{ clock(v.timeLeft ?? v.elapsed) }}</b></span>
      <span v-if="nguoi && nguoi.lives !== null" class="vien"><OptionIcon name="lives" :size="15" /><b>{{ nguoi.lives }}</b></span>
      <span v-if="nguoi" class="vien"><b>{{ num(nguoi.score) }}</b></span>
    </div>

    <div ref="wrap" class="board-wrap">
      <BoardGrid
        v-if="v"
        :cards="cards" :cols="v.cols" :xoay="xoay"
        :face-up="faceUp" :matched="matched" :wrong-pair="[]"
        :revealing-all="false" :locked="true" :back="String(v.back)"
      />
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
