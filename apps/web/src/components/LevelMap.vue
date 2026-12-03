<script setup lang="ts">
import { CHAPTERS, allLevels, laManChot, type Level } from '@mm/engine';
import { computed, nextTick, onMounted, ref, watch } from 'vue';
import { Lock, TriangleAlert } from 'lucide-vue-next';
import type { LevelProgress } from '@/lib/storage';
import Sao3D from './Sao3D.vue';
import OptionIcon from './OptionIcon.vue';
import { t, td } from '@/lib/i18n';
import { anhEmoji } from '@/lib/emoji';
import { ICON_LUAT, tenLuat, tenLuatMan } from '@/lib/luat-man';

/** Vương miện màn trùm: ảnh Noto 3D như mặt bài (cùng chất 3D), dự phòng là ký tự. */
const VUONG_MIEN = anhEmoji('👑', true, 128);
/** Chú giải: mọi luật đơn (thứ tự gần đúng lúc gặp lần đầu trên bản đồ). */
const CHU_GIAI = (['xemTruoc', 'xao', 'mang', 'dacBiet', 'nhanh'] as const).map((l) => ({ l, icon: ICON_LUAT[l], ten: tenLuat(l) }));

const props = defineProps<{
  progress: Record<string, LevelProgress>;
  unlocked: number;
  /** Số biểu tượng lớn nhất có thể gom được. Cấp cần nhiều cặp hơn số này thì
   *  KHÔNG bộ theme nào dựng được bàn — phải chặn ở đây, không thì engine ném
   *  lỗi và màn hình trắng xoá. */
  symbolCount: number;
  /** Chiến dịch xếp sao; các chế độ khác chỉ đánh dấu đã qua. */
  showStars?: boolean;
}>();
const emit = defineEmits<{ play: [id: number] }>();

const levels = allLevels();
const starsOf = (id: number): number => props.progress[String(id)]?.stars ?? 0;
/** Ngôi sao thứ 4: đã thắng màn này mà không quên lần nào. */
const hhOf = (id: number): boolean => !!props.progress[String(id)]?.hh;
const hhCount = computed(() => levels.filter((l) => hhOf(l.id)).length);
const cleared = (id: number): boolean => starsOf(id) > 0;
const needsMore = (l: Level): boolean => l.pairs > props.symbolCount;

/** Cấp cần chơi tiếp: đã mở khoá nhưng chưa qua. Bản đồ phải chỉ rõ đi đâu
 *  tiếp, không thì người chơi phải tự dò trong 50 ô giống nhau. */
const nextLevel = computed(() =>
  levels.find((l) => l.id <= props.unlocked && !cleared(l.id))?.id ?? null);

const doneCount = computed(() => levels.filter((l) => cleared(l.id)).length);
const totalStars = computed(() => levels.reduce((n, l) => n + starsOf(l.id), 0));

/** Mỗi chặng kèm sẵn số liệu để template không phải tính trong v-for. */
const chapters = computed(() => CHAPTERS.map((c) => {
  const list = levels.filter((l) => l.id >= c.from && l.id <= c.to);
  const done = list.filter((l) => cleared(l.id)).length;
  return {
    ...c, list, done,
    /* Chặng coi là "đang chơi" nếu cấp cần chơi tiếp nằm trong nó — thẻ đó được
       thắp sáng để mắt tìm thấy ngay giữa bốn thẻ. */
    active: nextLevel.value != null && nextLevel.value >= c.from && nextLevel.value <= c.to,
    /* Khoá cả chặng: chưa mở tới cấp đầu tiên của nó. */
    locked: c.from > props.unlocked,
    /* Tên chặng của engine là tiếng Việt — đi dịch qua khoá theo id chặng. */
    name: td(`cd.chang.${c.id}`),
    cards: list[0]!.pairs === list.at(-1)!.pairs
      ? t('cd.theN', { n: list[0]!.pairs * 2 })
      : t('cd.theKhoang', { a: list[0]!.pairs * 2, b: list.at(-1)!.pairs * 2 }),
    /* Nhiều màn dùng chung một cỡ bàn, khác nhau ở LUẬT (27.10.2026). Nói ra, không
       thì người chơi thấy năm màn cùng cỡ bàn và tưởng game lặp — đúng lời chê đã nhận. */
    nhieuLuat: new Set(list.map((l) => l.luat)).size > 1,
    blocked: list.filter((l) => l.id <= props.unlocked && needsMore(l)).length
  };
}));

/* Cuộn cho MÀN ĐANG CHƠI nằm GIỮA khung (chủ dự án 18.10.2026). Bản cũ cuộn tới đầu chặng bằng
   `offsetTop` — số đó tính theo tổ tiên định vị gần nhất chứ không theo khung cuộn, nên lệch
   và màn đang chơi bị đẩy sát mép trên, nửa hàng bị che. Đo bằng toạ độ thật của cả hai. */
const list = ref<HTMLElement | null>(null);
async function scrollToActive(): Promise<void> {
  await nextTick();
  const khung = list.value;
  const el = khung?.querySelector<HTMLElement>('.node.next') ?? khung?.querySelector<HTMLElement>('.chapter.active');
  if (!el || !khung) return;
  // scrollIntoView cuộn cả trang trên một số trình duyệt; tính tay để CHỈ khung này cuộn
  const k = khung.getBoundingClientRect(), r = el.getBoundingClientRect();
  khung.scrollTop += (r.top + r.height / 2) - (k.top + k.height / 2);
}
onMounted(scrollToActive);
watch(nextLevel, scrollToActive);
</script>

<template>
  <div class="wrap">
    <p class="summary">
      <template v-if="showStars">
        {{ t('cd.daDat') }}<b>{{ totalStars }}</b>{{ t('cd.daDatSau', { tong: levels.length * 3 }) }}<template v-if="hhCount"> · <Sao3D loai="sao4" /> <b>{{ hhCount }}</b></template>
      </template>
      <template v-else>{{ t('cd.daQua') }}<b>{{ doneCount }}</b>{{ t('cd.daQuaSau', { tong: levels.length }) }}</template>
    </p>
    <!-- Chú giải nhãn luật ở góc ô: không có nó thì icon nhỏ trên ô là câu đố -->
    <p v-if="showStars" class="chu-giai">
      <span><i class="o-tron" aria-hidden="true" />{{ t('cd.tron') }}</span>
      <span v-for="c in CHU_GIAI" :key="c.l"><OptionIcon :name="c.icon" :size="15" />{{ c.ten }}</span>
      <span><img v-if="VUONG_MIEN" class="vm" :src="VUONG_MIEN" alt="" /><template v-else>👑</template>{{ t('cd.trum') }}</span>
    </p>

    <!-- Ngoại lệ DUY NHẤT của luật không scroll: 60 màn không thể nén vừa một
         màn hình mà ô vẫn đủ 44px để bấm. Cuộn nằm TRONG khung này, cả trang
         vẫn khoá 100dvh. -->
    <div ref="list" class="chapters">
      <section
        v-for="c in chapters" :key="c.id"
        class="chapter" :class="{ active: c.active, locked: c.locked, done: c.done === c.list.length, 'huyen-thoai': c.id === 5, 'than-thoai': c.id === 6 }"
      >
        <header>
          <h3>{{ t('cd.chang', { n: c.id, ten: c.name }) }}</h3>
          <Lock v-if="c.locked" class="ch-lock" :size="15" />
          <b v-else class="tally">{{ c.done }}/{{ c.list.length }}</b>
        </header>

        <ol class="nodes">
          <li v-for="l in c.list" :key="l.id">
            <button
              class="node thach"
              :class="{
                locked: l.id > unlocked,
                cleared: cleared(l.id),
                trum: laManChot(l),
                next: l.id === nextLevel && !needsMore(l),
                nosym: l.id <= unlocked && needsMore(l)
              }"
              :disabled="l.id > unlocked || needsMore(l)"
              :aria-label="t('cd.oAria', { id: l.id, n: l.pairs * 2 }) + t('cd.oAriaLuat', { ten: tenLuatMan(l) }) + (
                l.id > unlocked ? t('cd.oAriaKhoa') : needsMore(l) ? t('cd.oAriaThieu') : ''
              )"
              type="button"
              @click="emit('play', l.id)"
            >
              <b>{{ l.id }}</b>
              <!-- SỐ THẺ LUÔN HIỆN, mọi trạng thái: đây là thông tin để chọn cấp.
                   Trước đây nó nằm trong nhánh v-else của phần sao, nên cấp ĐÃ QUA
                   hiện sao thay cho số thẻ — mất đúng thứ người chơi cần. Sao và
                   ổ khoá chuyển thành dấu ở GÓC nên không giành chỗ của nó. -->
              <small>{{ t('cd.theN', { n: l.pairs * 2 }) }}</small>
              <span v-if="cleared(l.id)" class="stars" aria-hidden="true">
                <template v-if="showStars">
                  <Sao3D v-for="k in 3" :key="k" :loai="k <= starsOf(l.id) ? 'sang' : 'tat'" /><Sao3D v-if="hhOf(l.id)" loai="sao4" />
                </template>
                <template v-else>✓</template>
              </span>
              <Lock v-if="l.id > unlocked" class="node-lock" :size="10" aria-hidden="true" />
              <!-- Nhãn luật: dán ở GÓC DƯỚI PHẢI, thò ra ngoài mép — không chiếm dòng của số
                   màn / số thẻ. Màn trùm: vương miện nghiêng ở góc trên trái. -->
              <span v-if="laManChot(l)" class="luat vm" aria-hidden="true">
                <img v-if="VUONG_MIEN" :src="VUONG_MIEN" alt="" /><template v-else>👑</template>
              </span>
              <!-- Huyền thoại: màn 2 luật không vương miện — hiện cả HAI icon luật ở góc (28.11.2026) -->
              <!-- Thần thoại: 3–4 luật — hai icon nằm NGANG + chip "+N" (mockup duyệt 03.12.2026) -->
              <span v-else-if="l.cacLuat.length > 2" class="luat ba" aria-hidden="true">
                <OptionIcon v-for="x in l.cacLuat.slice(0, 2)" :key="x" :name="ICON_LUAT[x]" :size="14" /><b class="them">+{{ l.cacLuat.length - 2 }}</b>
              </span>
              <span v-else-if="l.cacLuat.length" class="luat" :class="{ hai: l.cacLuat.length > 1 }" aria-hidden="true">
                <OptionIcon v-for="x in l.cacLuat.slice(0, 2)" :key="x" :name="ICON_LUAT[x]" :size="l.cacLuat.length > 1 ? 14 : 16" />
              </span>
            </button>
          </li>
        </ol>

        <footer>
          <span>{{ c.cards }}<template v-if="c.nhieuLuat">{{ t('cd.moiLuat') }}</template></span>
          <span v-if="c.blocked" class="need-theme">
            <TriangleAlert :size="13" /> {{ t('cd.canTheme', { n: c.blocked }) }}
          </span>
        </footer>
      </section>
    </div>
  </div>
</template>

<style scoped>
.wrap { flex: 1; min-height: 0; display: flex; flex-direction: column; }
.summary { margin: 0 0 8px; color: var(--muted); font-size: var(--text-sm); }
.chu-giai {
  margin: -2px 0 8px; display: flex; flex-wrap: wrap; align-items: center; gap: 4px 12px;
  font-size: var(--text-xs); font-weight: 600; color: var(--muted);
}
.chu-giai span { display: inline-flex; align-items: center; gap: 4px; white-space: nowrap; }
.chu-giai .o-tron { width: 12px; height: 12px; border-radius: 4px; border: 2px solid var(--line); }
.chu-giai .vm { width: 16px; height: 16px; }
.chapters {
  flex: 1; min-height: 0;
  display: flex; flex-direction: column; gap: 12px;
  overflow-y: auto; -webkit-overflow-scrolling: touch;
  overscroll-behavior: contain;   /* cuộn hết bản đồ thì KHÔNG kéo theo cả trang */
  /* Đệm NGANG thật cho viền/bóng của chặng đang chơi (Neon/Gỗ/Đêm Sao vẽ ra ngoài mép 4–5px, khung
     cuộn cắt phẳng hai bên trên iPhone — do:safari 18.10.2026); margin âm bù để thẻ không hẹp đi. */
  padding: 2px 8px; margin-inline: -6px;
}

/* ---------- thẻ một chặng ---------- */

.chapter {
  border: 1px solid var(--line); border-radius: var(--r-lg);
  background: var(--panel-soft); padding: 12px;
  display: flex; flex-direction: column; gap: 10px;
}
/* Chặng đang chơi: viền tím + bóng, ô duy nhất mắt dừng lại ở giữa bốn thẻ */
.chapter.active {
  border-color: color-mix(in srgb, var(--accent) 55%, var(--line));
  box-shadow: var(--elev-1);
}
.chapter.done { border-color: color-mix(in srgb, var(--ok) 45%, var(--line)); }
.chapter.locked { opacity: .62; }

.chapter header { display: flex; align-items: center; gap: 8px; }
.chapter h3 {
  margin: 0; flex: 1; min-width: 0;
  font-family: var(--font-display); font-weight: 700; font-size: var(--text-md);
}
.chapter.done h3 { color: var(--ok); }
.tally { font-size: var(--text-xs); font-weight: 800; color: var(--muted); }
.chapter.active .tally { color: var(--accent); }
.chapter.done .tally { color: var(--ok); }
.ch-lock { color: var(--muted); flex-shrink: 0; }

.chapter footer {
  display: flex; align-items: center; gap: 8px; flex-wrap: wrap;
  font-size: var(--text-xs); color: var(--muted);
}
.need-theme {
  display: inline-flex; align-items: center; gap: 4px;
  color: var(--warn); font-weight: 700; margin-inline-start: auto;
}

/* ---------- ô một cấp ---------- */

/* 5 cột: cỡ chặng đều là bội của 5 nên hàng cuối luôn đầy. Ô vuông theo bề
   rộng, tối thiểu 44px cho ngón tay (NF-07). */
.nodes {
  display: grid; grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 8px; list-style: none; margin: 0; padding: 0;
}
.nodes li { display: flex; }
.node {
  width: 100%; aspect-ratio: 1; min-height: 44px;
  display: flex; flex-direction: column; align-items: center;
  /* visible: nhãn luật thò ra ngoài góc ô (chữ trong ô đã tự co theo cqw, không tràn) */
  justify-content: center; gap: 1px; padding: 2px; overflow: visible;
  border: 2px solid var(--line); border-radius: var(--r-md);
  background: var(--panel-solid); color: var(--fg);
  container-type: inline-size;   /* số cấp co theo cỡ ô, như các ô lựa chọn khác */
}
.node b {
  font-family: var(--font-display); font-weight: 800; font-size: clamp(15px, 38cqw, 21px);
  line-height: 1.05;
}
.node.cleared b { margin-top: 13px; }   /* chừa hàng sao ở trên */
.node small { color: var(--muted); font-size: clamp(8px, 22cqw, 11px); white-space: nowrap; }
/* Sao/dấu tick ở GÓC TRÊN, không chiếm dòng: dòng đó là của số thẻ. Cách mép
   trên một khoảng thở — dán sát mép trông như bị tràn ra ngoài ô. */
.node .stars {
  position: absolute; top: 6px; left: 0; right: 0;
  font-size: clamp(7px, 19cqw, 10px); color: var(--gold); letter-spacing: 0;
  /* line-height 1 cắt mất phần dưới của ngôi sao (đo được scrollHeight vượt
     clientHeight); overflow: hidden thì cắt im lặng, không ai thấy. */
  line-height: 1.2; white-space: nowrap;
}

/* Đã qua: nền xanh nhạt + viền xanh, đọc được ngay là "xong rồi" */
.node.cleared {
  border-color: color-mix(in srgb, var(--ok) 50%, transparent);
  background: color-mix(in srgb, var(--ok) 12%, var(--panel-solid));
}
/* Cấp cần chơi tiếp: ô duy nhất mang gradient thương hiệu, hơi lớn hơn */
.node.next {
  border-color: transparent; color: var(--chon-chu);
  background: var(--chon-nen);
  /* Bóng trung tính + vòng mảnh, không glow màu — glow lan vào khe giữa các ô
     làm chúng dính vào nhau */
  box-shadow: 0 0 0 3px var(--accent-soft), var(--elev-1);
}
/* Chữ nhỏ theo CÙNG token chữ của nền chọn: trắng cứng trên nền vàng Kẹo khó đọc
   (chủ dự án 14.10.2026) — skin nào cũng đúng tương phản */
.node.next small { color: var(--chon-chu); opacity: .85; font-weight: 700; }
/* Khoá: mờ đi nhưng vẫn đọc được số cấp và số thẻ, kèm ổ khoá nhỏ ở góc */
.node.locked { background: transparent; color: var(--muted); opacity: .72; }
.node { position: relative; }
.node-lock { position: absolute; top: 2px; right: 2px; color: var(--muted); }
/* Nhãn luật: 16px, lệch ra ngoài 6px — phần nằm trong ô chỉ ~10px ở góc, không chạm
   chữ "N thẻ" canh giữa. Viền trắng tách icon khỏi nền ô cùng tông. */
.luat {
  position: absolute; right: -6px; bottom: -6px; z-index: 1; line-height: 0;
  filter: drop-shadow(0 1px 1px rgba(10, 20, 60, .25));
}
.luat :deep(.opt-ico) { border-radius: 5px; outline: 2px solid #fff; }
.luat.vm { right: auto; bottom: auto; left: -6px; top: -6px; rotate: -18deg; font-size: 16px; line-height: 1; }
.luat.vm img { width: 20px; height: 20px; }
.node.locked .luat { opacity: .75; }
.luat.hai { display: flex; flex-direction: column; gap: 1px; right: -7px; bottom: -4px; }
/* CHẶNG 5 · HUYỀN THOẠI: khung vàng + ánh vàng nhạt — nhìn là biết chặng cuối (mockup duyệt 28.11.2026) */
.chapter.huyen-thoai {
  border: 2px solid var(--gold, #e6a10f);
  background: linear-gradient(160deg, color-mix(in srgb, var(--gold, #e6a10f) 14%, var(--panel-soft)), var(--panel-soft) 60%);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--gold, #e6a10f) 22%, transparent);
}
.luat.ba { display: flex; gap: 1px; right: -6px; bottom: -6px; }
.luat .them {
  min-width: 14px; height: 14px; padding: 0 2px; border-radius: 5px; outline: 2px solid #fff;
  background: #64748b; color: #fff; font: 800 9px/14px system-ui, sans-serif; text-align: center;
}
/* CHẶNG 6 · THẦN THOẠI: khung tím-đỏ thẫm, khác vàng Huyền thoại — chặng cuối (mockup duyệt 03.12.2026) */
.chapter.than-thoai {
  --tt: #9b3dd6;
  border: 2px solid var(--tt);
  background: linear-gradient(160deg, color-mix(in srgb, var(--tt) 16%, var(--panel-soft)), var(--panel-soft) 70%);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--tt) 26%, transparent);
}
:root[data-theme='dark'] .chapter.than-thoai { --tt: #b468ec; }
/* Đã mở nhưng không bộ theme nào đủ biểu tượng cho bàn này */
.node.nosym {
  border-color: color-mix(in srgb, var(--warn) 60%, var(--line));
  background: color-mix(in srgb, var(--warn) 12%, transparent);
}

@media (hover: hover) {
  .node:not(:disabled):hover { border-color: var(--accent); transform: translateY(-1px); }
}
</style>
