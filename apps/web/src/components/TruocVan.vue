<script setup lang="ts">
/**
 * TẤM "TRƯỚC KHI VÀO MÀN" (02.12.2026, mockup duyệt https://claude.ai/artifact/TpLf89Gfid5hhYWtP1iiF2) — nội dung dựng ở
 * lib/truoc-van.ts từ cấu hình ván. Trượt lên từ đáy; "Bắt đầu" mới thật sự vào ván (App giữ việc cần làm cho tới lúc đó).
 */
import { onMounted, onUnmounted, ref } from 'vue';
import { ArrowLeftRight, Bomb, Bot, CalendarCheck, Eye, Flag, Heart, Layers, Play, Shuffle, Snowflake, Sparkles, Timer, Users, Zap } from 'lucide-vue-next';
import { t } from '@/lib/i18n';
import { sfx } from '@/lib/audio';
import type { IcTruocVan, KieuTruocVan, ThongTinTruocVan } from '@/lib/truoc-van';

const props = defineProps<{ tt: ThongTinTruocVan }>();
const emit = defineEmits<{ 'bat-dau': []; phu: [] }>();

const IC_KIEU: Record<KieuTruocVan, unknown> = { chien_dich: Flag, nhanh: Zap, may: Bot, nhieu: Users, ttn: CalendarCheck };
const MAU_KIEU: Record<KieuTruocVan, [string, string]> = {
  chien_dich: ['#4fc35a', '#2a9a39'], nhanh: ['#5a9bff', '#2f62d6'], may: ['#ff6f93', '#d8405f'], nhieu: ['#b07cff', '#7a48d8'], ttn: ['#ffb23c', '#f0782a']
};
const IC_O: Record<IcTruocVan, unknown> = { gio: Timer, tim: Heart, mat: Eye, xao: Shuffle, la: Layers, dacBiet: Sparkles };
const IC_POWER: Record<string, unknown> = { bomb: Bomb, swap: ArrowLeftRight, freeze: Snowflake, x2: Sparkles };

/* lá mini tự lật cho thấy thẻ đặc biệt trông thế nào */
const lat = ref(false);
let hen: ReturnType<typeof setInterval> | undefined;
onMounted(() => { sfx.select(); setTimeout(() => { lat.value = true; }, 700); hen = setInterval(() => { lat.value = !lat.value; }, 1800); });
onUnmounted(() => clearInterval(hen));
const sao = (n: number): string => '★'.repeat(Math.min(3, n === 4 ? 3 : n - 1));
const saoTrong = (n: number): string => '★'.repeat(3 - Math.min(3, n === 4 ? 3 : n - 1));
</script>

<template>
  <div class="tv-nen">
    <div class="tv" role="dialog" aria-modal="true" aria-labelledby="tvTen" :style="{ '--g1': MAU_KIEU[tt.kieu][0], '--g2': MAU_KIEU[tt.kieu][1] }">
      <div class="tv-dau">
        <span class="tv-nhan">{{ tt.nhan }}</span>
        <span class="tv-ic" aria-hidden="true"><component :is="IC_KIEU[tt.kieu]" :size="42" :stroke-width="2.4" /></span>
        <b id="tvTen" class="tv-ten">{{ tt.ten }}</b>
        <span class="tv-muc">{{ tt.muc }}</span>
      </div>
      <div class="tv-than">
        <div class="tv-o">
          <div v-for="(o, i) in tt.o" :key="i" class="o">
            <span class="ci" :style="{ '--c': o.mau }" aria-hidden="true"><component :is="IC_O[o.ic]" :size="18" :stroke-width="2.6" /></span>
            <span class="oc"><b>{{ o.b }}</b><small v-if="o.s">{{ o.s }}</small></span>
          </div>
        </div>
        <p v-if="tt.luat" class="tv-luat">{{ tt.luat }}</p>
        <div v-for="d in tt.dacBiet" :key="d.power" class="tv-db">
          <span class="mini" :class="{ lat }" aria-hidden="true"><i class="l" /><i class="m"><component :is="IC_POWER[d.power]" :size="24" :stroke-width="2.4" /></i></span>
          <span><b>{{ d.ten }}</b><small>{{ d.mo }}</small></span>
        </div>
        <div v-if="tt.sao" class="tv-sao">
          <div v-for="m in tt.sao" :key="m.sao"><span class="s" aria-hidden="true">{{ sao(m.sao) }}<span class="x">{{ saoTrong(m.sao) }}</span></span><small>{{ m.txt }}</small></div>
        </div>
        <div v-if="tt.may" class="tv-may">
          <span class="av" aria-hidden="true"><Bot :size="26" :stroke-width="2.4" /></span>
          <b>{{ tt.may.ten }}</b>
          <span class="vach" :aria-label="`${tt.may.bac}/${tt.may.tong}`"><i v-for="k in tt.may.tong" :key="k" :class="{ d: k <= tt.may.bac }" /></span>
        </div>
      </div>
      <div class="tv-nut">
        <button class="thach th-nho phu" type="button" @click="emit('phu')">{{ tt.phu }}</button>
        <button class="thach th-xanh chinh" type="button" @click="emit('bat-dau')"><Play :size="18" fill="currentColor" aria-hidden="true" />{{ t('tv.batDau') }}</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.tv-nen {
  position: fixed; inset: 0; z-index: 30; display: flex; align-items: flex-end; justify-content: center; background: rgba(10, 14, 32, .5);
  padding: env(safe-area-inset-top, 0px) 12px calc(14px + env(safe-area-inset-bottom, 0px)); animation: tv-mo .25s ease both;
}
.tv {
  width: 100%; max-width: 440px; max-height: 100%; overflow-y: auto; border-radius: 28px; background: var(--panel-solid); color: var(--fg);
  box-shadow: 0 8px 0 var(--line), 0 20px 44px rgba(0, 0, 0, .35); padding-bottom: 16px; animation: tv-len .5s cubic-bezier(.3, 1.3, .5, 1) both;
}
.tv-dau {
  position: relative; display: flex; flex-direction: column; align-items: center; gap: 2px; padding: 18px 16px 14px; color: #fff; text-align: center;
  background: radial-gradient(circle at 15% 20%, rgba(255, 255, 255, .3) 0 8%, transparent 9%), radial-gradient(circle at 85% 30%, rgba(255, 255, 255, .22) 0 6%, transparent 7%),
    linear-gradient(160deg, var(--g1), var(--g2));
}
.tv-nhan { font: 800 11.5px var(--font-body); letter-spacing: .06em; text-transform: uppercase; background: rgba(255, 255, 255, .25); border-radius: 99px; padding: 3px 10px; }
.tv-ic { width: 76px; height: 76px; margin: 10px 0 6px; border-radius: 24px; display: grid; place-items: center; background: rgba(255, 255, 255, .95); color: var(--g2);
  box-shadow: 0 6px 0 rgba(0, 0, 0, .18); animation: tv-nay 2.4s ease-in-out infinite; }
.tv-ten { font: 900 25px/1.1 var(--font-display); text-shadow: 0 2px 0 rgba(0, 0, 0, .2); }
.tv-muc { font-weight: 700; font-size: 13.5px; opacity: .95; }
.tv-than { padding: 14px 14px 0; }
.tv-o { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
.o { display: flex; align-items: center; gap: 8px; min-width: 0; background: var(--surface-2, color-mix(in srgb, var(--fg) 5%, transparent)); border-radius: 14px; padding: 8px 9px; box-shadow: 0 3px 0 var(--line); }
.ci { width: 32px; height: 32px; flex: none; border-radius: 10px; display: grid; place-items: center; color: #fff; background: var(--c); box-shadow: 0 3px 0 color-mix(in srgb, var(--c) 70%, #000 25%); }
.oc { min-width: 0; }
.oc b { display: block; font: 900 15px/1.15 var(--font-display); }
.oc small { display: block; font-size: 10.5px; font-weight: 700; color: var(--muted); line-height: 1.2; }
.tv-luat { margin: 10px 2px 0; font-size: 13px; font-weight: 600; color: var(--muted); line-height: 1.4; text-align: center; }
.tv-db { margin-top: 10px; display: flex; gap: 10px; align-items: center; border-radius: 16px; padding: 10px; border: 2px dashed rgba(239, 75, 95, .55); background: rgba(239, 75, 95, .08); }
.tv-db b { display: block; font: 900 15px var(--font-display); }
.tv-db small { display: block; margin-top: 2px; font-size: 12px; font-weight: 600; color: var(--muted); line-height: 1.35; }
.mini { position: relative; width: 44px; height: 58px; flex: none; perspective: 300px; }
.mini i { position: absolute; inset: 0; border-radius: 9px; display: grid; place-items: center; backface-visibility: hidden; transition: transform .5s; }
.mini .l { background: linear-gradient(160deg, #3a55d6, #1a2a8a); border: 2px solid #fff; }
.mini .m { background: #fff; color: #ef4b5f; border: 2px solid #ef4b5f; transform: rotateY(180deg); }
.mini.lat .l { transform: rotateY(-180deg); }
.mini.lat .m { transform: rotateY(0); }
.tv-sao { display: flex; gap: 6px; margin-top: 10px; border-radius: 16px; padding: 8px 10px; background: var(--surface-2, color-mix(in srgb, var(--fg) 5%, transparent)); }
.tv-sao div { flex: 1; text-align: center; }
.tv-sao .s { color: #ffc93c; font-size: 15px; letter-spacing: 1px; }
.tv-sao .s .x { color: var(--line); }
.tv-sao small { display: block; font-size: 11px; font-weight: 800; color: var(--muted); }
.tv-may { margin-top: 10px; display: flex; align-items: center; gap: 10px; border-radius: 16px; padding: 10px; background: var(--surface-2, color-mix(in srgb, var(--fg) 5%, transparent)); }
.tv-may .av { width: 44px; height: 44px; border-radius: 14px; display: grid; place-items: center; background: #2b2b2b; color: #ffd23f; box-shadow: 0 3px 0 #000; }
.tv-may b { font: 900 16px var(--font-display); }
.tv-may .vach { margin-inline-start: auto; display: flex; gap: 3px; }
.tv-may .vach i { width: 7px; height: 18px; border-radius: 3px; background: var(--line); }
.tv-may .vach i.d { background: #ef4b5f; }
.tv-nut { display: flex; gap: 8px; padding: 14px 14px 0; }
.tv-nut .chinh { flex: 1; display: flex; align-items: center; justify-content: center; gap: 8px; padding: 13px; font: 900 19px var(--font-display); }
.tv-nut .phu { padding: 13px 14px; font: 800 14px var(--font-body); }
@keyframes tv-mo { from { opacity: 0; } }
@keyframes tv-len { from { transform: translateY(110%); } }
@keyframes tv-nay { 0%, 100% { transform: translateY(0) rotate(-3deg); } 50% { transform: translateY(-5px) rotate(3deg); } }
@media (prefers-reduced-motion: reduce) { .tv, .tv-nen, .tv-ic { animation: none; } .mini i { transition: none; } }
</style>
