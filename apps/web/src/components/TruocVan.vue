<script setup lang="ts">
/**
 * TẤM "TRƯỚC KHI VÀO MÀN" (02.12.2026, mockup duyệt https://claude.ai/artifact/TpLf89Gfid5hhYWtP1iiF2) — nội dung dựng ở
 * lib/truoc-van.ts từ cấu hình ván. Trượt lên từ đáy; "Bắt đầu" mới thật sự vào ván (App giữ việc cần làm cho tới lúc đó).
 */
import { onMounted, reactive } from 'vue';
import { ArrowLeftRight, Bomb, Bot, CalendarCheck, Coins, Eye, Flag, Globe, Heart, Hourglass, Layers, Play, Shuffle, Snowflake, Sparkles, Swords, Timer, Users, Zap } from 'lucide-vue-next';
import MatNguoi from './MatNguoi.vue';
import { t } from '@/lib/i18n';
import { sfx } from '@/lib/audio';
import { anhEmoji } from '@/lib/emoji';
import type { IcTruocVan, KieuTruocVan, ThongTinTruocVan } from '@/lib/truoc-van';

/** `dem` (online): số giây còn lại tới lúc vào ván — thay hai nút bằng thanh chạy (cả phòng vào cùng lúc, không ai bấm). */
const props = defineProps<{ tt: ThongTinTruocVan; dem?: number | null; demTong?: number }>();
const emit = defineEmits<{ 'bat-dau': []; phu: [] }>();

const IC_KIEU: Record<KieuTruocVan, unknown> = { chien_dich: Flag, nhanh: Zap, may: Bot, nhieu: Users, ttn: CalendarCheck, thach: Swords, online: Globe };
const MAU_KIEU: Record<KieuTruocVan, [string, string]> = {
  /* ĐỦ TƯƠNG PHẢN CHO CHỮ TRẮNG (02.12.2026, chủ dự án: "xanh chữ trắng hơi khó nhìn", "màu cam chữ trắng khó nhìn quá") — mọi dải
     đậm hơn; nền tối còn dịu thêm ở CSS (`:root[data-theme='dark'] .tv-dau`), không chói giữa màn tối */
  chien_dich: ['#34a043', '#1f7d2d'], nhanh: ['#3f86f0', '#2456c4'], may: ['#e5507a', '#b8324f'], nhieu: ['#9461f0', '#6a3bc9'], ttn: ['#e0701c', '#b84a14'],
  thach: ['#9461f0', '#6a3bc9'], online: ['#1f9e95', '#137a72']
};
const IC_O: Record<IcTruocVan, unknown> = { gio: Timer, tim: Heart, mat: Eye, xao: Shuffle, la: Layers, dacBiet: Sparkles, xu: Coins, luot: Hourglass };
const IC_POWER: Record<string, unknown> = { bomb: Bomb, swap: ArrowLeftRight, freeze: Snowflake, x2: Sparkles };

onMounted(() => { if (props.dem == null) sfx.select(); });
/* LÁ ÚP MỞ TRONG DẢI MÀU (bản 2, chủ dự án: "chỗ xanh da trời cho thêm các hiệu ứng lá bài úp mở cho vui mắt"): cặp lá giữa lật ra
   cùng hình rồi sáng viền xanh (ghép đúng), 4 lá nhỏ hai bên trôi + lật chậm. Chỉ CSS transform, không filter; giảm chuyển động thì đứng. */
/* Mỗi vòng lật ra HÌNH KHÁC (chủ dự án: "các thẻ popup mở ra thì đổi nội dung"): đổi lúc hết một vòng (`animationiteration`) — đúng lúc
   lá đang úp, người chơi không thấy hình nhảy. */
const KHO = ['🐠', '🍓', '🐙', '🍋', '🦊', '🐼', '🌵', '🍩', '🚀', '🐢', '🌈', '🦄', '🍉', '🐝', '⚽', '🎈'];
const cap = reactive({ k: 0 });
const NHO = reactive([
  { x: '6%', y: '40%', w: 26, tre: '0s', r: '8deg', k: 1 },
  { x: '13%', y: '8%', w: 22, tre: '-1.2s', r: '-6deg', k: 2 },
  { x: '80%', y: '10%', w: 24, tre: '-2s', r: '7deg', k: 3 },
  { x: '87%', y: '44%', w: 28, tre: '-.6s', r: '-9deg', k: 4 }
]);
const hinh = (k: number): string => KHO[k % KHO.length]!;
const sac = (k: number): number => (k * 67) % 360;
let tiep = 5;
const doiNho = (i: number): void => { NHO[i]!.k = tiep++; };
const doiCap = (): void => { cap.k = tiep++; };
const sao = (n: number): string => '★'.repeat(Math.min(3, n === 4 ? 3 : n - 1));
const saoTrong = (n: number): string => '★'.repeat(3 - Math.min(3, n === 4 ? 3 : n - 1));
</script>

<template>
  <div class="tv-nen">
    <div class="tv" role="dialog" aria-modal="true" aria-labelledby="tvTen" :style="{ '--g1': MAU_KIEU[tt.kieu][0], '--g2': MAU_KIEU[tt.kieu][1] }">
      <div class="tv-dau">
        <span class="tv-nhan">{{ tt.nhan }}</span>
        <span class="tv-bay" aria-hidden="true">
          <span v-for="(l, i) in NHO" :key="i" class="lm" :style="{ left: l.x, top: l.y, '--w': `${l.w}px`, '--tre': l.tre, '--r': l.r, '--h': sac(l.k) }">
            <i @animationiteration="doiNho(i)"><b class="lung" /><em class="mat"><img v-if="anhEmoji(hinh(l.k))" :src="anhEmoji(hinh(l.k))!" alt=""><template v-else>{{ hinh(l.k) }}</template></em></i>
          </span>
        </span>
        <!-- Thách / online: MẶT NGƯỜI thay cặp lá giữa (mockup duyệt JxNXPFtTahNRpw6wSjLXnL) -->
        <span v-if="tt.mat?.length" class="tv-mat" :class="{ vs: tt.vs }" aria-hidden="true">
          <template v-for="(m, i) in tt.mat" :key="i">
            <b v-if="tt.vs && i === 1" class="chu-vs">VS</b>
            <span class="av" :class="{ 'vong-mau': !!m.mau }" :style="m.mau ? { '--m': m.mau } : undefined"><MatNguoi :mat="m.mat" :anh="m.anh" /></span>
          </template>
        </span>
        <span v-else class="tv-cap" aria-hidden="true">
          <span v-for="k in 2" :key="k" class="lm ghep" :style="{ '--w': '46px', '--h': sac(cap.k), '--tre': k === 2 ? '.25s' : '0s' }">
            <i @animationiteration="k === 2 && doiCap()"><b class="lung" /><em class="mat"><img v-if="anhEmoji(hinh(cap.k))" :src="anhEmoji(hinh(cap.k))!" alt=""><template v-else>{{ hinh(cap.k) }}</template></em></i>
          </span>
          <span class="tv-ic"><component :is="IC_KIEU[tt.kieu]" :size="18" :stroke-width="2.8" /></span>
        </span>
        <b id="tvTen" class="tv-ten">{{ tt.ten }}</b>
        <span v-if="tt.muc" class="tv-muc">{{ tt.muc }}</span>
      </div>
      <div class="tv-than">
        <div class="tv-dk">
          <div v-for="(o, i) in tt.o" :key="i" class="dong">
            <span class="ci" :style="{ '--c': o.mau }" aria-hidden="true"><component :is="IC_O[o.ic]" :size="18" :stroke-width="2.6" /></span>
            <span class="k">{{ o.k }}</span>
            <span class="v" :class="{ vo: o.vo }">{{ o.v }}<small v-if="o.s">{{ o.s }}</small></span>
          </div>
          <!-- Thẻ đặc biệt: dòng chính chỉ số loại; chip tên thẻ ở HÀNG RIÊNG bên dưới (chủ dự án: "bị xuống dòng, có sợ vỡ không?") -->
          <div class="dong co-phep">
            <span class="ci" style="--c: #8a5cf6" aria-hidden="true"><Sparkles :size="18" :stroke-width="2.6" /></span>
            <span class="k">{{ t('tv.dacBiet') }}</span>
            <span class="v">{{ tt.dacBiet.length ? t('tv.nLoai', { n: tt.dacBiet.length }) : t('tv.khongCo') }}</span>
            <span v-if="tt.dacBiet.length" class="phep">
              <span v-for="d in tt.dacBiet" :key="d.power" :title="d.mo"><component :is="IC_POWER[d.power]" :size="14" :stroke-width="2.6" aria-hidden="true" />{{ d.ten }}</span>
            </span>
          </div>
        </div>
        <p v-if="tt.luat" class="tv-luat">{{ tt.luat }}</p>
        <div v-if="tt.sao" class="tv-sao">
          <div v-for="m in tt.sao" :key="m.sao"><span class="s" aria-hidden="true">{{ sao(m.sao) }}<span class="x">{{ saoTrong(m.sao) }}</span></span><small>{{ m.txt }}</small></div>
        </div>
        <div v-if="tt.may" class="tv-may">
          <span class="av" aria-hidden="true"><Bot :size="26" :stroke-width="2.4" /></span>
          <b>{{ tt.may.ten }}</b>
          <span class="vach" :aria-label="`${tt.may.bac}/${tt.may.tong}`"><i v-for="k in tt.may.tong" :key="k" :class="{ d: k <= tt.may.bac }" /></span>
        </div>
      </div>
      <div v-if="dem != null" class="tv-nut">
        <span class="tv-dem" role="status" aria-live="polite">
          <i :style="{ animationDuration: `${(demTong ?? 3) * 1000}ms` }" aria-hidden="true" /><span>{{ t('tv.vaoSau', { n: dem }) }}</span>
        </span>
      </div>
      <div v-else class="tv-nut">
        <button v-if="tt.phu" class="thach th-nho phu" type="button" @click="emit('phu')">{{ tt.phu }}</button>
        <button class="thach th-xanh chinh" type="button" @click="emit('bat-dau')"><Play :size="18" fill="currentColor" aria-hidden="true" />{{ t('tv.batDau') }}</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.tv-nen {
  /* GIỮA MÀN (12.12.2026, chủ dự án: "cho thông báo sắp vào bàn chơi lên giữa màn hình… đang ở dưới đáy hơi khó nhìn") */
  position: fixed; inset: 0; z-index: 30; display: flex; align-items: center; justify-content: center; background: rgba(10, 14, 32, .5);
  padding: calc(12px + env(safe-area-inset-top, 0px)) 12px calc(12px + env(safe-area-inset-bottom, 0px)); animation: tv-mo .25s ease both;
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
.tv-dau { overflow: hidden; }
/* Nền tối: dải màu pha thẫm (giữ sắc theo chế độ) — bản sáng y nguyên ở nền tối thì chói, chữ trắng chìm */
:root[data-theme='dark'] .tv-dau {
  background: radial-gradient(circle at 15% 20%, rgba(255, 255, 255, .12) 0 8%, transparent 9%), radial-gradient(circle at 85% 30%, rgba(255, 255, 255, .09) 0 6%, transparent 7%),
    linear-gradient(160deg, color-mix(in srgb, var(--g1) 62%, #121735), color-mix(in srgb, var(--g2) 62%, #121735));
}
.tv-nhan { color: #fff; }
.tv-nhan, .tv-ten, .tv-muc { position: relative; z-index: 1; }
.tv-cap { position: relative; display: flex; gap: 10px; margin: 12px 0 8px; }
.tv-ic { position: absolute; left: 50%; bottom: -8px; translate: -50% 0; z-index: 2; width: 30px; height: 30px; border-radius: 10px; display: grid; place-items: center;
  background: #fff; color: var(--g2); box-shadow: 0 3px 0 rgba(0, 0, 0, .2); }
.tv-bay { position: absolute; inset: 0; pointer-events: none; }
.lm { position: absolute; width: var(--w); aspect-ratio: 3 / 4; perspective: 300px; animation: tv-troi 5s ease-in-out infinite alternate; animation-delay: var(--tre); }
.tv-cap .lm { position: relative; animation: none; }
.lm > i { position: absolute; inset: 0; transform-style: preserve-3d; animation: tv-lat 3.6s ease-in-out infinite; animation-delay: var(--tre); }
.lm .lung, .lm .mat { position: absolute; inset: 0; border-radius: 22%; backface-visibility: hidden; -webkit-backface-visibility: hidden; display: grid; place-items: center;
  box-shadow: inset 0 0 0 2px rgba(255, 255, 255, .55), 0 3px 6px rgba(10, 20, 80, .25); }
.lm .lung { background: #2b47b8; }
.lm .lung::after { content: '★'; color: #ffd34d; font-size: calc(var(--w) * .42); line-height: 1; }
.lm .mat { transform: rotateY(180deg); background: hsl(var(--h) 85% 88%); font-style: normal; font-size: calc(var(--w) * .5); line-height: 1; }
.lm .mat img { width: 62%; height: auto; }
.tv-cap .lm > i { animation-name: tv-ghep; }
.tv-cap .lm .mat { animation: tv-sang 3.6s infinite; animation-delay: var(--tre); }
@keyframes tv-lat { 0%, 30% { transform: rotateY(0); } 45%, 80% { transform: rotateY(180deg); } 95%, 100% { transform: rotateY(360deg); } }
@keyframes tv-ghep { 0%, 15% { transform: rotateY(0); } 28%, 88% { transform: rotateY(180deg); } 100% { transform: rotateY(360deg); } }
@keyframes tv-sang { 0%, 38%, 85%, 100% { box-shadow: inset 0 0 0 2px rgba(255, 255, 255, .55), 0 3px 6px rgba(10, 20, 80, .25); }
  48%, 75% { box-shadow: inset 0 0 0 3px #6ccb3a, 0 0 14px #9cf27a; } }
@keyframes tv-troi { to { translate: 0 -8px; rotate: var(--r); } }
.tv-ten { font: 900 25px/1.1 var(--font-display); text-shadow: 0 2px 0 rgba(0, 0, 0, .28); }
.tv-muc { font-weight: 800; font-size: 13.5px; text-shadow: 0 1px 2px rgba(0, 0, 0, .25); }
.tv-than { padding: 14px 14px 0; }
.tv-dk { display: grid; gap: 2px; padding: 6px; border-radius: 18px; background: var(--surface-2, color-mix(in srgb, var(--fg) 5%, transparent)); }
.dong { display: flex; align-items: center; gap: 10px; padding: 6px 6px; min-width: 0; }
.ci { width: 32px; height: 32px; flex: none; border-radius: 10px; display: grid; place-items: center; color: #fff; background: var(--c); box-shadow: 0 3px 0 color-mix(in srgb, var(--c) 70%, #000 25%); }
.dong .k { flex: 1; min-width: 0; font-weight: 700; font-size: 14px; color: var(--muted); overflow-wrap: anywhere; }
.dong .v { flex: none; max-width: 58%; text-align: end; font: 900 15px/1.15 var(--font-display); }
.dong .v.vo { color: #2e9a38; }
:root[data-theme='dark'] .dong .v.vo { color: #6fdc8c; }
.dong .v small { display: block; font: 700 11px/1.25 var(--font-body); color: var(--muted); }
.dong.co-phep { flex-wrap: wrap; }
.phep { flex-basis: 100%; display: flex; flex-wrap: wrap; gap: 6px; padding-inline-start: 42px; }
.phep span { display: inline-flex; align-items: center; gap: 4px; white-space: nowrap; font: 800 12.5px var(--font-body); padding: 4px 10px; border-radius: 99px;
  color: #c4304a; background: rgba(239, 75, 95, .14); }
:root[data-theme='dark'] .phep span { color: #ffb3bf; background: rgba(239, 75, 95, .2); }
.tv-luat { margin: 10px 2px 0; font-size: 13px; font-weight: 600; color: var(--muted); line-height: 1.4; text-align: center; }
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
/* Mặt người (thách / online) */
.tv-mat { position: relative; z-index: 1; display: flex; align-items: center; justify-content: center; gap: 6px; margin: 12px 0 8px; }
.tv-mat .av { width: 40px; height: 40px; border-radius: 13px; display: grid; place-items: center; font-size: 22px; background: rgba(255, 255, 255, .92); box-shadow: 0 0 0 2.5px rgba(255, 255, 255, .6), 0 3px 0 rgba(0, 0, 0, .18); }
.tv-mat .av.vong-mau { background: var(--m); }
.tv-mat.vs { gap: 12px; }
.tv-mat.vs .av { width: 56px; height: 56px; border-radius: 17px; font-size: 30px; }
.chu-vs { width: 36px; height: 36px; border-radius: 50%; display: grid; place-items: center; font: 900 14px var(--font-display); color: #6a3b00;
  background: linear-gradient(#ffe07a, #f2b51c); box-shadow: 0 3px 0 #b9800b; }
/* Online: thanh chạy tới lúc vào ván (transform — không đụng layout) */
.tv-dem { position: relative; flex: 1; height: 50px; border-radius: 16px; overflow: hidden; display: grid; place-items: center; background: var(--surface-2, color-mix(in srgb, var(--fg) 7%, transparent));
  font: 900 17px var(--font-display); }
.tv-dem i { position: absolute; inset: 0; transform-origin: left; background: linear-gradient(90deg, #8fe35f, #4caf2a); opacity: .45; animation: tv-chay linear both; }
.tv-dem span { position: relative; }
@keyframes tv-chay { from { transform: scaleX(0); } to { transform: scaleX(1); } }
:dir(rtl) .tv-dem i { transform-origin: right; }
.tv-nut .chinh { flex: 1; display: flex; align-items: center; justify-content: center; gap: 8px; padding: 13px; font: 900 19px var(--font-display); }
.tv-nut .phu { padding: 13px 14px; font: 800 14px var(--font-body); }
@keyframes tv-mo { from { opacity: 0; } }
@keyframes tv-len { from { transform: scale(.85); opacity: 0; } }
@media (prefers-reduced-motion: reduce) { .tv, .tv-nen, .lm, .lm > i, .lm .mat { animation: none !important; } .tv-dem i { animation-duration: 0s !important; transform: scaleX(1); opacity: .25; } }
</style>
