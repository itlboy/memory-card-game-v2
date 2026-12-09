<script setup lang="ts">
/**
 * CỜ QUỐC GIA (09.12.2026, lib/co-quoc-gia.ts). Ảnh cờ Noto 3D có sẵn (bộ thẻ "Cờ quốc gia") phóng cho lấp kín khung 3:2 bo góc —
 * hiện được cả trên Windows (emoji cờ ở đó chỉ ra hai chữ cái). `goc`: dấu nhỏ ở góc DƯỚI TRÁI avatar (góc trên phải là
 * huy hiệu Premium) — đặt làm con trực tiếp của ô avatar như DauPremium. Không `goc`: nằm sau tên. Mã lạ / thiếu ảnh → không vẽ.
 */
import { computed, ref } from 'vue';
import { anhEmoji } from '@/lib/emoji';
import { coEmoji } from '@/lib/co-quoc-gia';
import { ngonNgu } from '@/lib/i18n';
const props = defineProps<{ qg?: string | null; goc?: boolean }>();
const hong = ref(false);
const anh = computed(() => (props.qg && /^[A-Z]{2}$/.test(props.qg) ? anhEmoji(coEmoji(props.qg), true, 128) : null));
const tenNuoc = computed(() => {
  if (!props.qg) return '';
  try { return new Intl.DisplayNames([ngonNgu.value], { type: 'region' }).of(props.qg) ?? props.qg; } catch { return props.qg; }
});
</script>

<template>
  <span v-if="anh && !hong" class="co-nuoc" :class="{ goc }" role="img" :aria-label="tenNuoc" :title="tenNuoc">
    <img :src="anh" alt="" draggable="false" loading="lazy" @error="hong = true">
  </span>
</template>

<style>
/* KHÔNG scoped: luật `:has()` phải chạm được ô avatar của component cha (như DauPremium) */
:where(.avatar, .av, .mat):has(> .co-nuoc.goc) { position: relative; overflow: visible; }
.co-nuoc {
  position: relative; display: inline-block; flex: none; overflow: hidden; vertical-align: -.1em;
  width: 1.2em; aspect-ratio: 3 / 2; border-radius: 3px; margin-inline-start: .35em;
  box-shadow: 0 0 0 1px rgba(0, 0, 0, .16);
}
/* Ảnh Noto là lá cờ đang bay giữa khung vuông (chừa lề trên dưới) — phóng 122% + dời tâm để mép sóng nằm ngoài khung */
.co-nuoc img { position: absolute; left: 50%; top: 50%; width: 122%; height: auto; aspect-ratio: 1; max-width: none; transform: translate(-50%, -48.5%); }
.co-nuoc.goc {
  position: absolute; inset-inline-start: -5px; bottom: -3px; z-index: 1; margin: 0;
  /* Cỡ theo avatar nhưng kẹp 15–20px: avatar thẻ phòng chờ 52px (font 30px) mà theo em thì cờ to đè lên tên */
  width: clamp(15px, .62em, 20px); border-radius: 3px; box-shadow: 0 0 0 1.5px var(--panel-solid, #fff), 0 1px 3px rgba(0, 0, 0, .3);
}
</style>
