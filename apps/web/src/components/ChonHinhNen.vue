<script setup lang="ts">
import { vChamNgoai } from '@/lib/cham-ngoai';
/**
 * CHỌN HÌNH NỀN (26.11.2026) — mở từ dòng "Hình nền" trong menu ☰ (chủ dự án duyệt: đặt ngay dưới "Giao diện" cho dễ
 * thấy). CHỈ BA HÌNH một hàng: Mặc định, Thiên hà, Hoa anh đào (5 hành tinh lẻ đã bỏ 26.11.2026 — "hơi rối").
 * NGƯỜI CHƯA CÓ PREMIUM bấm hình khoá (đeo vương miện) → đóng bảng này, mở bảng Premium với đúng hình đó ở đầu bảng
 * (chủ dự án: "người dùng free bấm vào sẽ yêu cầu nâng cấp"). Có Premium thì áp ngay, bảng vẫn mở để đổi tiếp.
 */
import { Check, CheckCheck, Crown, X } from 'lucide-vue-next';
import { computed, onMounted, ref } from 'vue';
import { moChucNang } from '@/lib/phan-tich';
import { t, td } from '@/lib/i18n';
import { daMuaPremium, moPremium } from '@/lib/premium';
import { CANH_TAT_CA, batCanh, canhChon, canhNuocMinh, daChonHet, datCanhNgauNhien, type Canh } from '@/lib/canh';
/* BỐ CỤC GỌN (03.12.2026, chủ dự án: "trang settings theme đẹp hơn ko bị thừa"): Mặc định (miễn phí) thành MỘT DÒNG trên cùng,
   các hình Premium nằm dưới tiêu đề "Premium" thành lưới 3 cột đủ hàng (9 hình) — bỏ vương miện lặp trên từng ô và dòng ghi
   chú cuối bảng (tiêu đề nhóm đã nói rõ). Cảnh của NƯỚC MÌNH (`canhNuocMinh`) đứng đầu lưới. */
const nha = canhNuocMinh();
const dsCanh = computed<readonly Canh[]>(() => {
  const ds: Canh[] = CANH_TAT_CA.filter((c) => c !== 'goc');
  return nha && ds.includes(nha) ? [nha, ...ds.filter((c) => c !== nha)] : ds;
});

const tenCanh = (c: Canh): [string, string] => { const [a, ...b] = td(`pm.nen.${c}`).split(' · '); return [a ?? '', b.join(' · ')]; };

const emit = defineEmits<{ close: [] }>();
const khoa = (c: Canh): boolean => c !== 'goc' && !daMuaPremium.value;
const nutDong = ref<HTMLButtonElement | null>(null);
onMounted(() => { nutDong.value?.focus(); moChucNang('hinh_nen_mo'); });

function chon(c: Canh): void {
  if (khoa(c)) { moChucNang('premium_nen_khoa', { canh: c }); emit('close'); moPremium('nen', c); return; }
  batCanh(c);   // CHỌN NHIỀU (02.12.2026): bấm = tích / bỏ tích; từ 2 hình là tự đổi ngẫu nhiên trong các hình đã tích
}
/** "Chọn tất cả" (thay mục "Ngẫu nhiên" cũ): tích hết; đang tích hết thì bấm lại = chỉ giữ hình đang hiện.
 *  Chưa có Premium thì mời nâng cấp. */
function chonTatCa(): void {
  if (!daMuaPremium.value) { moChucNang('premium_nen_khoa', { canh: 'ngau-nhien' }); emit('close'); moPremium('nen'); return; }
  datCanhNgauNhien(!daChonHet());
}
</script>

<template>
  <div class="overlay" role="dialog" aria-modal="true" aria-labelledby="hnTitle" @keydown.esc="emit('close')" @click.self="emit('close')" v-cham-ngoai="() => emit('close')">
    <div class="panel hn">
      <header>
        <h2 id="hnTitle">{{ t('pm.s.nen') }}</h2>
        <button ref="nutDong" class="btn" :aria-label="t('dhd.dong')" type="button" @click="emit('close')"><X :size="20" /></button>
      </header>
      <div class="hn-lon">
        <button data-phang class="o goc-hang" type="button" :aria-pressed="canhChon.includes('goc')" @click="chon('goc')">
          <span class="anh goc" aria-hidden="true"><i class="l1" /><i class="l2" /><i class="l3" /></span>
          <span class="ten"><b>{{ tenCanh('goc')[0] }}</b><small>{{ t('tp.mienPhi') }}</small></span>
          <span v-if="canhChon.includes('goc')" class="dang tinh" aria-hidden="true"><Check :size="14" :stroke-width="3.4" /></span>
        </button>
        <!-- NHÓM PREMIUM: tiêu đề + nút "Chọn tất cả" gọn (02.12.2026 thay mục "Ngẫu nhiên"): tích hết; từ 2 hình là tự đổi ~30 phút
             một lần trong các hình đã tích (lib/canh.ts `canhChon`). -->
        <div class="nhom">
          <span class="nhom-ten"><Crown :size="15" :stroke-width="2.8" aria-hidden="true" />{{ t('tp.premium') }}</span>
          <button class="nn thach" :class="{ chon: daChonHet() }" type="button" :aria-pressed="daChonHet()" @click="chonTatCa">
            <CheckCheck :size="16" :stroke-width="2.6" aria-hidden="true" />{{ t('hn.tatCa') }}
          </button>
        </div>
        <p class="nhom-chu">{{ t('hn.tatCaNen') }}</p>
        <div class="luoi">
          <button v-for="c in dsCanh" :key="c" data-phang class="o lon" type="button" :aria-pressed="canhChon.includes(c)" @click="chon(c)">
            <span class="anh" :class="c" aria-hidden="true"><i class="l1" /><i class="l2" /><i class="l3" /></span>
            <!-- Tên KHÔNG cắt "…" (02.12.2026): cảnh quốc gia "Nước · Danh thắng" tách hai dòng; ô nào cũng chừa đủ 2 dòng cho thẳng hàng. -->
            <span class="ten"><b>{{ tenCanh(c)[0] }}</b><small>{{ tenCanh(c)[1] || '\u00a0' }}</small></span>
            <span v-if="!daMuaPremium" class="vm" :aria-label="t('tp.premium')"><Crown :size="12" :stroke-width="2.8" aria-hidden="true" /></span>
            <span v-if="canhChon.includes(c)" class="dang" aria-hidden="true"><Check :size="13" :stroke-width="3.4" /></span>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.overlay {
  position: fixed; inset: 0; z-index: 20; display: flex; align-items: center; justify-content: center;
  padding: calc(12px + env(safe-area-inset-top, 0px)) 12px calc(12px + env(safe-area-inset-bottom, 0px));
  background: rgba(10, 12, 32, .55); backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px);
}
.hn {
  --vang: #f0b429; --ke: #e3e7f5;
  width: min(410px, 100%); max-height: 100%; overflow: hidden; display: flex; flex-direction: column; gap: 12px;
  padding: 16px; background: var(--panel-solid, #fff); border-radius: 28px;
}
:global([data-theme='dark'] .hn) { --ke: #343c80; }
.hn > * { flex-shrink: 0; }
.hn header { display: flex; align-items: center; justify-content: space-between; }
.hn h2 { margin: 0; font-size: var(--text-xl); }
/* CHỈ LƯỚI ẢNH CUỘN (chủ dự án 02.12.2026: "settings theme bị scroll" — cả bảng cuộn làm tiêu đề + nút đóng trôi mất):
   tiêu đề, dòng Ngẫu nhiên, ghi chú đứng yên. Đệm 3px để viền vàng ô đang chọn không bị cắt. */
.hn-lon { display: flex; flex-direction: column; gap: 8px; flex: 0 1 auto; min-height: 0; overflow-y: auto; overscroll-behavior: contain; margin: -3px; padding: 3px 3px 4px; }
.luoi { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
.o.goc-hang { flex-direction: row; align-items: center; gap: 12px; padding: 5px 12px 5px 5px; text-align: start; }
.o.goc-hang .anh { width: 52px; flex: none; aspect-ratio: 1; }
.o.goc-hang .ten { flex: 1; }
.o.goc-hang .ten b { font-size: 15px; }
.nhom { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: 6px; }
.nhom-ten { display: inline-flex; align-items: center; gap: 6px; font: 900 16px/1.2 var(--font-display); }
.nhom-ten svg { color: #d99a00; }
.nhom-chu { margin: -4px 0 2px; color: var(--muted); font: 600 12px/1.35 var(--font-body); }
.o { position: relative; display: flex; flex-direction: column; gap: 6px; min-width: 0; padding: 5px 5px 8px; border: 2px solid var(--ke); border-radius: 18px; background: none; color: inherit; cursor: pointer; text-align: center; }
.o[aria-pressed='true'] { border-color: var(--vang); box-shadow: 0 3px 0 color-mix(in srgb, var(--vang) 55%, transparent); }
.anh { position: relative; display: block; overflow: hidden; border-radius: 13px; aspect-ratio: 5 / 4; background: linear-gradient(#0a1238, #1c2a70); }
.o.lon .anh { aspect-ratio: 1; }
.anh i { position: absolute; }
.ten { display: flex; flex-direction: column; gap: 1px; min-width: 0; padding-inline: 2px; }
.ten b { font: 800 13px/1.2 var(--font-body); overflow-wrap: anywhere; text-wrap: balance; }
.o.lon .ten b { font-size: 13.5px; }
.ten small { font: 600 11.5px/1.3 var(--font-body); color: var(--muted); text-wrap: balance; }
.o.lon .ten { min-height: calc(13.5px * 1.2 + 11.5px * 1.3 * 2 + 1px); }
.vm, .dang { position: absolute; top: 9px; right: 9px; display: grid; place-items: center; width: 22px; height: 22px; border-radius: 50%; }
.vm { background: linear-gradient(180deg, #ffe08a, #f5b324); color: #5b3d00; box-shadow: 0 2px 0 #c98f12; }
.dang { right: auto; left: 9px; background: #1f9d6b; color: #fff; }
/* MẶC ĐỊNH thu nhỏ: trời xanh, mặt trời, đồi, ba lá xoè */
.anh.goc .l1 { left: 22%; top: 46%; width: 26%; aspect-ratio: 3 / 4; border-radius: 16%; border: 2px solid #fff; background: #2b4c9b; rotate: -14deg; }
.anh.goc .l2 { left: 52%; top: 45%; width: 26%; aspect-ratio: 3 / 4; border-radius: 16%; border: 2px solid #fff; background: #2b4c9b; rotate: 12deg; }
.anh.goc .l3 { left: 36%; top: 42%; width: 28%; aspect-ratio: 3 / 4; border-radius: 16%; border: 2px solid #6d8fdc; background: linear-gradient(#fffdf2, #fff1c9); rotate: -3deg; }
.anh.goc { background: radial-gradient(circle at 70% 34%, #ffe066 0 15%, rgba(255, 232, 130, .5) 16% 26%, transparent 27%), radial-gradient(90% 50% at 30% 118%, #5cc23f 60%, transparent 61%), linear-gradient(#45b3ef, #b5e8ff); }
/* THIÊN HÀ thu nhỏ: trời xanh thẳm, Sao Thổ, một lá bài trong quỹ đạo */
.anh.thien-ha { background: radial-gradient(60% 30% at 20% 30%, rgba(60, 200, 255, .3), transparent 72%), radial-gradient(70% 30% at 90% 60%, rgba(80, 110, 255, .35), transparent 72%), linear-gradient(#030719, #0d2466 70%, #153a8c); }
.anh.thien-ha .l1 { right: -14%; top: 4%; width: 74%; aspect-ratio: 3 / 2; background: var(--ht-sao-tho) center / contain no-repeat; }
.anh.thien-ha .l2 { left: 8%; top: 52%; width: 84%; aspect-ratio: 3 / 1; border-radius: 50%; border: 2px solid rgba(255, 255, 255, .7); rotate: -14deg; box-shadow: 0 0 8px rgba(130, 200, 255, .9); }
.anh.thien-ha .l3 { left: 36%; top: 44%; width: 28%; aspect-ratio: 3 / 4; border-radius: 16%; border: 2px solid #5f9bff; background: linear-gradient(#fffdf2, #fff1c9); rotate: 4deg; box-shadow: 0 0 10px rgba(130, 200, 255, .9); }
/* HOA ANH ĐÀO thu nhỏ: trời hồng, mặt trời, núi tuyết, hai lá bài đang rơi */
.anh.anh-dao { background: radial-gradient(circle at 78% 20%, #fffbe8 0 9%, rgba(255, 248, 214, .6) 10% 20%, transparent 21%), linear-gradient(#ff9fc0, #ffc1d4 45%, #ffe9d6); }
.anh.anh-dao .l1 { left: 10%; bottom: 0; width: 80%; aspect-ratio: 2 / 1; background: linear-gradient(#d98ab6, rgba(246, 195, 216, 0)); clip-path: polygon(0 100%, 30% 40%, 43% 15%, 50% 11%, 57% 15%, 70% 40%, 100% 100%); }
.anh.anh-dao .l2 { left: 14%; top: 22%; width: 22%; aspect-ratio: 3 / 4; border-radius: 16%; border: 2px solid #fff; background: linear-gradient(155deg, #ff9dc0, #e2558c); rotate: -22deg; }
.anh.anh-dao .l3 { left: 56%; top: 46%; width: 16%; aspect-ratio: 3 / 4; border-radius: 16%; border: 2px solid #fff; background: linear-gradient(155deg, #ff9dc0, #e2558c); rotate: 26deg; opacity: .85; }
.nn { display: inline-flex; align-items: center; gap: 6px; min-height: 36px; padding: 6px 12px; border-radius: 999px; color: inherit; cursor: pointer; font: 800 13.5px/1 var(--font-body); white-space: nowrap; }
.nn.chon { outline: 2.5px solid var(--vang); outline-offset: 1px; }
.nn svg { color: #7a5af0; }
.vm.tinh, .dang.tinh { position: static; flex: none; }
</style>
