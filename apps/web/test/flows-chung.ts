/**
 * PHẦN DÙNG CHUNG của bộ test luồng (flows-1/flows-2.test.ts) — tách 05.12.2026 để CI chia 3 máy được đều: một file
 * 1.754 dòng ~38 giây luôn dồn vào một máy (vitest chia theo FILE). beforeEach/afterEach khai ở đây chạy cho file nào import nó.
 */
import { readFileSync } from 'node:fs';
import { HIEN_BANG_MS } from '@/lib/ketcuc-fx';
import { resolve } from 'node:path';
import { mount, type VueWrapper } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { nextTick } from 'vue';
import App from '@/App.vue';
import { urlApp } from '@/lib/appUrl';
import { TURN_LIMIT_SEC, BOARD_SIZES, BOT_SPECS, ROOM_LIMITS, FLIP_BACK_MS, levelSpec } from '@mm/engine';
import { sfx } from '@/lib/audio';
import { nhac } from '@/lib/nhac';

/** Truy cập engine bên trong App để chơi tất định. */
export type Session = {
  game: { value: { cards: { index: number; pairId: number; blank?: boolean; power?: string }[]; totalPairs: number } | null };
};
export const session = (w: VueWrapper): Session => (w.vm as unknown as { session: Session }).session;

export const THEMES = {
  themes: [{ id: 'animals', name: 'Động vật', unlockAt: 0,
    // 50 biểu tượng = đủ cho cỡ lớn nhất (bàn 8×11 = 44 cặp); bộ 24 cũ làm
    // hai cỡ cuối bị khoá "thiếu biểu tượng" và mọi chốt "mọi cỡ đều mở" đỏ.
    symbols: Array.from({ length: 50 }, (_, i) => `S${i}`) }]
};

/**
 * Chờ hết màn đếm ngược vào ván. ĐỌC TỪ HẰNG SỐ, không viết số cứng: đổi
 * countdownMs (5s → 3s) là cả loạt test đỏ vì phần dư của cú advance bị tính
 * vào đồng hồ lượt / đồng hồ hé mở (đã đỏ đúng như thế, 3 test).
 */
export async function passCountdown(): Promise<void> {
  await vi.advanceTimersByTimeAsync(ROOM_LIMITS.countdownLocalMs + 100);
  await flush();
}

export async function flush(times = 4): Promise<void> {
  for (let i = 0; i < times; i++) { await nextTick(); await Promise.resolve(); }
  // Màn tách file (App.vue `defineAsyncComponent`, 29.11.2026): chờ file nạp xong rồi cho Vue vẽ
  await vi.dynamicImportSettled();
  for (let i = 0; i < 2; i++) { await nextTick(); await Promise.resolve(); }
  // Tấm "Trước khi vào màn" (02.12.2026, components/TruocVan.vue): bấm Bắt đầu như người chơi thật
  const tv = wrapper?.find('.tv-nut .chinh');
  if (tv?.exists()) { await tv.trigger('click'); for (let i = 0; i < times; i++) { await nextTick(); await Promise.resolve(); } }
}

export let wrapper: VueWrapper;

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  history.replaceState(null, '', location.pathname);
  // Mọi chế độ giờ đi qua bản đồ cấp, mặc định chỉ mở cấp 1 (bàn 2 thẻ). Test
  // cần bàn lớn nên mở sẵn hết; test nào kiểm chính việc khoá thì tự xoá đi.
  localStorage.setItem('mm.v2', JSON.stringify({ levels: { 'classic:49': { stars: 1, score: 0 } } }));
  // Phải giả cả performance (đồng hồ của engine) và rAF (vòng tick của session)
  vi.useFakeTimers({ toFake: [
    'setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'Date',
    'performance', 'requestAnimationFrame', 'cancelAnimationFrame'
  ] });
  vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(THEMES))));
  vi.stubGlobal('AudioContext', class {
    state = 'running'; currentTime = 0;
    createOscillator() { return { type: '', frequency: { value: 0 }, connect: () => ({}), start() {}, stop() {} }; }
    createGain() { return { gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect: (x: unknown) => x }; }
    get destination() { return {}; }
  });
});

afterEach(() => {
  wrapper?.unmount();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

export async function mountApp(): Promise<void> {
  /*
   * Mặc định của TEST là bàn trơn: chơi nhanh, TẮT thẻ đặc biệt.
   *
   * Vì sao tắt: rất nhiều test đọc trước danh sách thẻ rồi bấm theo chỉ số. Thẻ
   * Tráo đổi làm hai thẻ đổi chỗ giữa chừng nên danh sách đó thành sai và ván
   * không bao giờ kết thúc — đỏ thất thường theo seed. Test nào cần thẻ đặc
   * biệt thì bật rõ ràng (xem `pickMode('Sinh tồn')`).
   *
   * Chỉ `pickMode('Chiến dịch')` mới đặt về null — không đặt lại ở đây thì test
   * sau thừa hưởng nhánh của test trước.
   */
  luatDangCho = { ...TAT_HET };
  wrapper = mount(App, { attachTo: document.body });
  await flush();
  await vi.advanceTimersByTimeAsync(10);
  await flush();
}

/** Bấm nút theo chữ hiển thị hoặc theo aria-label (ô chọn số người chỉ hiện số
 *  to + "người chơi", số thật nằm trong aria-label). */
export async function click(text: string): Promise<void> {
  const btn = wrapper.findAll('button').find(
    (b) => b.text().includes(text) || b.attributes('aria-label')?.includes(text)
  );
  if (!btn) throw new Error(`Không thấy nút "${text}"`);
  await btn.trigger('click');
  await flush();
}

/** Đi tới bước theme của nhánh chơi đơn với chế độ cho trước. */
/*
 * KHÔNG CÒN BƯỚC CHỌN CHẾ ĐỘ. Bốn chế độ cũ giờ là các mức trong bảng tuỳ chọn
 * ở cuối wizard, nên `pickMode('Sinh tồn')` chỉ GHI NHỚ luật cần bật, còn
 * `start()` mới thật sự bấm chúng. Giữ nguyên chữ ký cũ để mọi test đang nói
 * bằng tên chế độ vẫn đọc được — cái chúng kiểm là luật, không phải cái tên.
 */
export const TAT_HET = {
  'Thời gian': 'Vô hạn', 'Số mạng': 'Vô hạn', 'Xem trước': 'Không',
  'Xáo thẻ': 'Không', 'Thẻ đặc biệt': 'Không'
} as const;
// Khai đủ CẢ NĂM hàng ở mỗi bộ, không dựa vào mặc định: mặc định là thứ có thể
// đổi (đã đổi một lần, từ "chỉ đồng hồ" sang "cả năm luật ở mức 1") và test bám
// vào nó thì hàng loạt ván đổi luật giữa chừng mà không ai sửa test có chủ đích.
export const LUAT_CUA_CHE_DO: Record<string, Record<string, string>> = {
  'Cổ điển':        { ...TAT_HET },
  'Đua thời gian':  { ...TAT_HET, 'Thời gian': 'Vừa' },
  'Sinh tồn':       { ...TAT_HET, 'Số mạng': 'Vừa', 'Thẻ đặc biệt': 'Vừa' },
  'Chớp nhoáng':    { ...TAT_HET, 'Xem trước': 'Vừa' }
};
export let luatDangCho: Record<string, string> | null = null;

export async function pickMode(name: string): Promise<void> {
  if (name === 'Chiến dịch') { luatDangCho = null; await click('Chiến dịch'); return; }
  luatDangCho = LUAT_CUA_CHE_DO[name] ?? {};
  await click('Chơi nhanh'); await click('1 người chơi');
}

/** Qua nốt bước theme rồi bảng tuỳ chọn. Chiến dịch không có bảng tuỳ chọn nên
 *  bước theme của nó đã là nút "Bắt đầu cấp N" luôn. */
export async function xongTuyChon(): Promise<void> {
  // Màn Chơi nhanh một màn (16.11.2026): bàn chơi là bước phụ — mở, tắt sạch, Xong, rồi Bắt đầu
  if (wrapper.find('.step-body.nhanh').exists()) {
    await moLuatBan();
    for (const [hang, muc] of Object.entries(TAT_HET)) await chonMuc(hang, muc);
    await click('Xong');
    await click('Bắt đầu');
    return;
  }
  const tiep = wrapper.findAll('button').find((b) => b.text() === 'Tiếp');
  if (tiep) { await tiep.trigger('click'); await flush(); }
  // Tắt sạch năm luật: mặc định nay bật cả năm ở mức 1, mà những test dùng hàm
  // này chỉ muốn một bàn trơn để lật cho hết (có mạng thì bot làm thua ván, có
  // xem trước thì bàn còn đang khoá).
  if (wrapper.find('.opt-row').exists()) {
    for (const [hang, muc] of Object.entries(TAT_HET)) await chonMuc(hang, muc);
  }
  await click('Bắt đầu');
}

/** Bấm một mức trong bảng tuỳ chọn, tra theo TÊN HÀNG để không phụ thuộc thứ tự. */
export async function chonMuc(hang: string, muc: string): Promise<void> {
  const row = wrapper.findAll('.opt-row').find((r) => r.find('.opt-name').text() === hang);
  if (!row) throw new Error(`Không thấy hàng tuỳ chọn "${hang}"`);
  const btn = row.findAll('.seg-btn').find((b) => b.text() === muc);
  if (!btn) throw new Error(`Hàng "${hang}" không có mức "${muc}"`);
  await btn.trigger('click');
  await flush();
}

/** Chọn bàn ở bước đầu. Chiến dịch vẫn là bản đồ cấp; các chế độ khác nay chọn
 *  SỐ THẺ nên nhãn là "16 thẻ". */
/** Cấp đại diện của cỡ bàn mà `level` rơi vào — khoá lưu kỷ lục ngoài Chiến
 *  dịch dùng số này, một khoá cho mỗi cỡ bàn. */
export const banDe = (level: number): number =>
  BOARD_SIZES.find((b) => b.pairs === levelSpec(level).pairs)!.level;

export async function chonBan(level: number): Promise<void> {
  if (luatDangCho === null) { await click(`Cấp ${level},`); return; }
  await chonSoThe(levelSpec(level).pairs * 2);
}

/** Màn Chơi nhanh: dải kéo ngang có đủ 12 cỡ — bấm thẳng ô `n thẻ` (18.11.2026). */
export async function chonSoThe(n: number): Promise<void> {
  const o = wrapper.findAll('.keo-o').find((b) => b.attributes('aria-label') === `${n} thẻ`);
  if (!o) throw new Error(`không thấy ô ${n} thẻ trên dải số thẻ`);
  await o.trigger('click'); await flush();
}

/** Màn Chơi nhanh: mở bước phụ "Tên" (nhiều người). */
export async function moTen(): Promise<void> {
  await wrapper.find('.nh-ten').trigger('click'); await flush();
}

/** Màn Chơi nhanh: mở bước phụ "Luật bàn" (bảng năm tuỳ chọn). */
export async function moLuatBan(): Promise<void> {
  const dong = wrapper.findAll('.nh-dong').find((b) => b.text().includes('Luật bàn'));
  if (!dong) throw new Error('Không thấy dòng "Luật bàn"');
  await dong.trigger('click'); await flush();
}

/** Từ bước chọn bàn: chọn bàn, qua theme, đặt luật rồi Bắt đầu. Cấp 8 = bàn 4×4. */
export async function start(level = 8): Promise<void> {
  await chonBan(level);
  if (luatDangCho === null) { await click('Bắt đầu'); return; }   // Chiến dịch: vào thẳng
  const nhanh = wrapper.find('.step-body.nhanh').exists();
  if (nhanh) await moLuatBan();                                   // Chơi nhanh: bàn chơi là bước phụ
  else await click('Tiếp');                                       // Đấu máy: xong bước theme
  for (const [hang, muc] of Object.entries(luatDangCho)) await chonMuc(hang, muc);
  if (nhanh) await click('Xong');
  await click('Bắt đầu');
}

/** Ghép hết các cặp bằng cách đọc pairId từ engine. */
export async function winGame(missFirst = false): Promise<void> {
  const cards = session(wrapper).game.value!.cards.filter((c) => !c.blank);
  const byPair = new Map<number, number[]>();
  for (const c of cards) byPair.set(c.pairId, [...(byPair.get(c.pairId) ?? []), c.index]);
  const tiles = () => wrapper.findAll('.card');

  if (missFirst) {
    const [p0, p1] = [...byPair.values()];
    await tiles()[p0![0]!]!.trigger('click');
    await tiles()[p1![0]!]!.trigger('click');
    await vi.advanceTimersByTimeAsync(FLIP_BACK_MS + 100);   // chờ úp lại
    await flush();
  }
  for (const [a, b] of byPair.values() as Iterable<[number, number]>) {
    await tiles()[a]!.trigger('click');
    await tiles()[b]!.trigger('click');
    await flush();
  }
  // Thắng xong ăn mừng 5s rồi popup mới hiện. KHÔNG dùng passCountdown() ở đây:
  // đây là màn ăn mừng (App.vue: resultTimer 5000ms), không phải đếm ngược vào
  // ván — hai con số khác nhau và không liên quan gì nhau.
  await vi.advanceTimersByTimeAsync(5100);
  await flush();
}

