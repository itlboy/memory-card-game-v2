import { CAMPAIGN_LEVELS } from '@mm/engine';
import { datSkin } from '../src/lib/skin';
import { banPremium } from '../src/lib/premium';
import { mount, type VueWrapper } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { nextTick } from 'vue';
import App from '@/App.vue';
import { store } from '@/lib/storage';
import { daNhanTang, datPremiumThu } from '@/lib/premium';

const THEMES = {
  themes: [
    { id: 'animals', name: 'Động vật', unlockAt: 0, symbols: Array.from({ length: 30 }, (_, i) => `A${i}`) },
    // Theme mở sẵn THỨ HAI, để tổng biểu tượng đủ cho bàn lớn nhất (56 thẻ = 28
    // cặp). Bản thật có sáu theme mở sẵn; một theme 24 biểu tượng thì không bộ
    // đơn lẻ nào dựng nổi bàn trần, và đó là ý đồ — phải trộn theme.
    { id: 'food', name: 'Đồ ăn', unlockAt: 0, symbols: Array.from({ length: 30 }, (_, i) => `F${i}`) },
    { id: 'locked', name: 'Bị khoá', unlockAt: 0, premium: true, symbols: Array.from({ length: 24 }, (_, i) => `B${i}`) }
  ]
};

/** Chờ themes tải xong (fetch giả) rồi render lại. */
async function flush(times = 4): Promise<void> {
  for (let i = 0; i < times; i++) { await nextTick(); await Promise.resolve(); }
  // Màn tách file (App.vue `defineAsyncComponent`, 29.11.2026): chờ file nạp xong rồi cho Vue vẽ
  await vi.dynamicImportSettled();
  for (let i = 0; i < 2; i++) { await nextTick(); await Promise.resolve(); }
  // Tấm "Trước khi vào màn" (02.12.2026, components/TruocVan.vue): bấm Bắt đầu như người chơi thật
  const tv = wrapper?.find('.tv-nut .chinh');
  if (tv?.exists()) { await tv.trigger('click'); for (let i = 0; i < times; i++) { await nextTick(); await Promise.resolve(); } }
}

let wrapper: VueWrapper;

beforeEach(() => {
  localStorage.clear();
  // Premium nằm ở module (ref) nên sống qua các test: về bản thường + coi như ĐÃ nhận quà, để app KHÔNG tự tặng
  // (27.11.2026 "tặng luôn") rồi mở bảng Premium đè lên màn đang thử
  datPremiumThu(false); daNhanTang.value = true;
  sessionStorage.clear();
  history.replaceState(null, '', location.pathname);
  // Mọi chế độ giờ đi qua bản đồ cấp, mặc định chỉ mở cấp 1 (bàn 2 thẻ). Test
  // cần bàn lớn nên mở sẵn hết; test nào kiểm chính việc khoá thì tự xoá đi.
  localStorage.setItem('mm.v2', JSON.stringify({ levels: { 'classic:49': { stars: 1, score: 0 } } }));
  vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(THEMES), {
    headers: { 'Content-Type': 'application/json' }
  })));
  // AudioContext không tồn tại trong happy-dom
  vi.stubGlobal('AudioContext', class {
    state = 'running';
    currentTime = 0;
    createOscillator() { return { type: '', frequency: { value: 0 }, connect: () => ({}), start() {}, stop() {} }; }
    createGain() { return { gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect: (x: unknown) => x }; }
    get destination() { return {}; }
  });
});

afterEach(() => { wrapper?.unmount(); datSkin('keo'); banPremium.value = false; });

/** Bấm nút/lựa chọn theo chữ hiển thị. */
const click = async (text: string): Promise<void> => {
  const btn = wrapper.findAll('button').find(
    (b) => b.text().includes(text) || b.attributes('aria-label')?.includes(text)
  );
  if (!btn) throw new Error(`Không thấy nút "${text}"`);
  await btn.trigger('click');
  await flush();
};

/**
 * Mở khoá tới cấp `n`. Mọi chế độ giờ đều đi qua bản đồ cấp, mà mặc định chỉ
 * mở cấp 1 (bàn 2 thẻ) — muốn test bàn 4×4 thì phải có tiến độ trước.
 * PHẢI gọi TRƯỚC mount: prefs và tiến độ đọc lúc dựng component.
 */
const unlockTo = (n: number): void => {
  localStorage.setItem('mm.v2', JSON.stringify({
    levels: { [`classic:${n - 1}`]: { stars: 1, score: 0 } }
  }));
};

/** Đi hết wizard chơi đơn: Một mình → chế độ → số thẻ → Bắt đầu. 16 thẻ = 4×4. */
/**
 * Qua nốt bước theme rồi bảng tuỳ chọn (chỉ chơi nhanh mới có bảng đó), và TẮT
 * thẻ đặc biệt.
 *
 * Vì sao tắt: các test dưới đây đọc trước bàn thẻ rồi bấm theo chỉ số. Bấm trúng
 * lá Tráo đổi thì hai thẻ đổi chỗ và chỉ số thành sai, bấm trúng Mắt thần thì cả
 * bàn bật lên — mà thẻ đặc biệt rải theo seed ngẫu nhiên nên test đỏ THẤT
 * THƯỜNG (đã đỏ thật 2/4 lần chạy). Chọn dữ liệu không có yếu tố ngẫu nhiên đó,
 * không phải chạy lại cho tới lúc xanh.
 */
const xongTuyChon = async (): Promise<void> => {
  // Màn Chơi nhanh một màn (16.11.2026): bàn chơi là bước phụ, mở từ dòng "Luật bàn"
  const luat = wrapper.findAll('.nh-dong').find((b) => b.text().includes('Luật bàn'));
  const tiep = luat ?? wrapper.findAll('button').find((b) => b.text() === 'Tiếp');
  if (tiep) {
    await tiep.trigger('click');
    await flush();
    // Tắt SẠCH năm luật, không riêng thẻ đặc biệt: mặc định nay bật cả năm ở
    // mức 1, mà "xem trước" hé cả bàn lúc vào ván nên các phép kiểm đọc mặt thẻ
    // ngay sau khi bắt đầu sẽ thấy bàn đang ngửa.
    const TAT: Record<string, string> = {
      'Thời gian': 'Vô hạn', 'Số mạng': 'Vô hạn', 'Xem trước': 'Không',
      'Xáo thẻ': 'Không', 'Thẻ đặc biệt': 'Không'
    };
    for (const [ten, muc] of Object.entries(TAT)) {
      const hang = wrapper.findAll('.opt-row').find((r) => r.find('.opt-name').text() === ten);
      const tat = hang?.findAll('.seg-btn').find((b) => b.text() === muc);
      if (tat) { await tat.trigger('click'); await flush(); }
    }
    if (luat) await click('Xong');
  }
  await click('Bắt đầu');
};

/** Màn Chơi nhanh: mở bước phụ "Bộ thẻ" (chọn theme). */
const moBoThe = async (): Promise<void> => {
  const dong = wrapper.findAll('.nh-dong').find((b) => b.text().includes('Bộ thẻ'));
  if (!dong) throw new Error('Không thấy dòng "Bộ thẻ"');
  await dong.trigger('click'); await flush();
};

/** Màn Chơi nhanh: dải kéo ngang có đủ 12 cỡ — bấm thẳng ô `n thẻ` (18.11.2026). */
const chonSoThe = async (n: number): Promise<void> => {
  const o = wrapper.findAll('.keo-o').find((b) => b.attributes('aria-label') === `${n} thẻ`);
  if (!o) throw new Error(`không thấy ô ${n} thẻ trên dải số thẻ`);
  await o.trigger('click'); await flush();
};

/** Đi hết wizard chơi nhanh: Chơi nhanh → màn Chơi nhanh (số người, số thẻ, luật bàn) → Bắt đầu. */
const start = async (_mode = '', cards = 16): Promise<void> => {
  await click('Chơi nhanh'); await click('1 người chơi');
  await chonSoThe(cards);
  await xongTuyChon();
};

describe('App', () => {
  it('bước 1 là nơi chọn LỐI ĐI: chiến dịch, chơi nhanh, đấu máy, nhiều người, online', async () => {
    wrapper = mount(App);
    await flush();
    expect(wrapper.text()).toContain('Bạn muốn chơi thế nào?');
    expect(wrapper.text()).toContain('Chơi nhanh');
    expect(wrapper.text()).toContain('Chiến dịch');
    // "Chơi nhiều người" đã gộp vào "Chơi nhanh" (11.10.2026): số người hỏi ở bước sau
    expect(wrapper.text()).not.toContain('Chơi nhiều người');
    // Mô tả rời khỏi ô (trang chủ mới 13.10.2026), còn ở title để di chuột/đọc màn hình
    expect(wrapper.find('.o-vuong[title*="Một mình hoặc 2–4 người"]').exists()).toBe(true);
    // Chưa hiện cấp/theme ở bước đầu — tránh rối
    expect(wrapper.text()).not.toContain('Chọn số thẻ');
    expect(wrapper.text()).not.toContain('Theme thẻ');
  });

  it('theme nạp từ JSON hiện ở bước phụ "Bộ thẻ" của màn Chơi nhanh', async () => {
    wrapper = mount(App);
    await flush();
    await click('Chơi nhanh'); await click('1 người chơi');
    expect(wrapper.text()).not.toContain('Động vật');
    expect(wrapper.text()).toContain('Tất cả 2 bộ');        // dòng tóm tắt: mặc định bật hết theme
    await moBoThe();
    expect(wrapper.text()).toContain('Chọn theme thẻ');
    expect(wrapper.text()).toContain('Động vật');
  });

  it('nút quay lại: bước phụ → màn Chơi nhanh → trang chủ', async () => {
    wrapper = mount(App);
    await flush();
    await click('Chơi nhanh');
    await moBoThe();
    expect(wrapper.text()).toContain('Chọn theme thẻ');
    await wrapper.find('[aria-label="Quay lại"]').trigger('click');
    await flush();
    expect(wrapper.find('.step-body.nhanh').exists()).toBe(true);
    expect(wrapper.text()).toContain('Mấy người chơi?');
    await wrapper.find('[aria-label="Quay lại"]').trigger('click');
    await flush();
    expect(wrapper.text()).toContain('Bạn muốn chơi thế nào?');
  });

  it('theme premium nằm ở tab riêng; chưa mua thì chạm là XEM TRƯỚC, không chọn được', async () => {
    banPremium.value = true;   // luồng ĐÃ MỞ BÁN (bản đầu tắt — lib/premium.ts)
    wrapper = mount(App);
    await flush();
    await click('Chơi nhanh'); await click('1 người chơi');
    await moBoThe();
    // Tab mặc định là Miễn phí: không có ô premium nào
    expect(wrapper.findAll('.theme-opt').some((c) => c.text().includes('Bị khoá'))).toBe(false);
    await click('Premium');
    const o = wrapper.findAll('.theme-opt').find((c) => c.text().includes('Bị khoá'))!;
    expect(o.attributes('role'), 'ô premium chưa mua không phải checkbox').toBeUndefined();
    await o.trigger('click'); await flush();
    const hop = wrapper.find('.tp-phu');
    expect(hop.exists(), 'chạm ô premium phải mở hộp xem trước').toBe(true);
    expect(hop.findAll('.tp-bo span')).toHaveLength(24);   // đủ bộ hình
    expect((wrapper.vm as unknown as { themeIds: string[] }).themeIds ?? []).not.toContain('locked');
    await hop.find('.btn-primary').trigger('click'); await flush();
    expect(wrapper.find('.tp-sap-co').exists(), 'chưa bán thật: nút mua báo sắp có').toBe(true);
  });

  it('đã mua premium thì theme premium chọn được như theme thường', async () => {
    localStorage.setItem('mm.premium', '1');
    const { daMuaPremium } = await import('@/lib/premium');
    daMuaPremium.value = true;
    try {
      wrapper = mount(App);
      await flush();
      await click('Chơi nhanh'); await click('1 người chơi');
      await moBoThe();
      await click('Premium');
      const o = () => wrapper.findAll('[role="checkbox"]').find((c) => c.text().includes('Bị khoá'))!;
      // Đã mua thì "mặc định bật mọi theme chơi được" gồm cả premium
      expect(o().attributes('aria-checked')).toBe('true');
      await o().trigger('click'); await flush();
      expect(o().attributes('aria-checked')).toBe('false');
      expect(wrapper.find('.tp-phu').exists()).toBe(false);
    } finally { daMuaPremium.value = false; }
  });

  it('bắt đầu ván Cổ điển 4×4 thì render đúng 16 thẻ, tất cả úp mặt', async () => {
    wrapper = mount(App);
    await flush();
    await start();
    expect(wrapper.findAll('.card')).toHaveLength(16);
    expect(wrapper.findAll('.card.up')).toHaveLength(0);
    expect(wrapper.text()).toContain('0/8');
  });

  it('lật thẻ thì thẻ ngửa mặt và nhãn a11y đổi theo', async () => {
    wrapper = mount(App);
    await flush();
    await start();
    const first = wrapper.findAll('.card')[0]!;
    expect(first.attributes('aria-label')).toContain('chưa mở');
    await first.trigger('click');
    await flush();
    expect(wrapper.findAll('.card.up')).toHaveLength(1);
    expect(wrapper.findAll('.card')[0]!.attributes('aria-label')).not.toContain('chưa mở');
  });

  it('ghép đúng một cặp thì cả hai thẻ được đánh dấu xong và HUD tăng điểm', async () => {
    wrapper = mount(App);
    await flush();
    await start();
    // Tìm 2 thẻ cùng ký hiệu qua nhãn a11y sau khi lật thử là không khả thi;
    // đọc trực tiếp bàn thẻ từ engine rồi bấm đúng 2 ô của một cặp.
    const cards = (wrapper.vm as unknown as { session: { game: { value: { cards: { index: number; pairId: number }[] } } } })
      .session.game.value.cards;
    const [a, b] = cards.filter((c) => c.pairId === cards[0]!.pairId).map((c) => c.index);
    const tiles = wrapper.findAll('.card');
    await tiles[a!]!.trigger('click');
    await tiles[b!]!.trigger('click');
    await flush();
    expect(wrapper.findAll('.card.done')).toHaveLength(2);
    expect(wrapper.text()).toContain('1/8');
    expect(wrapper.text()).toContain('100');
  });

  it('chọn Chiến dịch thì hiện bản đồ đủ cấp, chưa chơi thì chỉ mở cấp 1', async () => {
    localStorage.clear();          // xoá tiến độ mở sẵn của beforeEach
    wrapper = mount(App);
    await flush();
    // Chiến dịch giờ là lối đi RIÊNG ngay ở màn đầu, không nằm sau "chơi một mình"
    await click('Chiến dịch');
    const nodes = wrapper.findAll('.node');
    expect(nodes).toHaveLength(CAMPAIGN_LEVELS);
    expect(nodes[0]!.attributes('disabled')).toBeUndefined();
    expect(nodes[1]!.attributes('disabled')).toBeDefined();
  });

  it('nhánh nhiều người: số người → tên → chế độ → bàn chơi, vào ván có bảng người chơi', async () => {
    wrapper = mount(App);
    await flush();
    await click('Chơi nhanh');
    expect(wrapper.text()).toContain('Mấy người chơi?');
    await click('2 người chơi');
    // Bước phụ điền tên (mở từ dòng "Tên"): đúng số ô theo số người, để trống thì lấy tên mặc định
    await wrapper.find('.nh-ten').trigger('click'); await flush();
    expect(wrapper.text()).toContain('Tên từng người');
    expect(wrapper.findAll('.name-row input')).toHaveLength(2);
    await click('Tiếp tục');
    // Về màn Chơi nhanh — nhiều người không có Chiến dịch
    expect(wrapper.find('.step-body.nhanh').exists()).toBe(true);
    expect(wrapper.text()).not.toContain('Chiến dịch');
    await chonSoThe(4);
    await xongTuyChon();
    expect(wrapper.findAll('.player')).toHaveLength(2);
    expect(wrapper.text()).toContain('Đang chơi');
  });

  it('lưu và đọc lại tuỳ chọn nền (Neon: Tự động · Sáng · Tối)', async () => {
    // Nền tối chỉ có nghĩa với skin Neon (hai skin kia mang bảng màu riêng)
    datSkin('neon');
    wrapper = mount(App);
    await flush();
    expect(document.documentElement.dataset.theme).toBe('light');
    // Tìm theo nhãn, không theo vị trí: thanh trên cùng còn có nút Luật chơi và
    // âm lượng, thêm nút mới là test theo index sẽ bấm nhầm
    // Các nút này nay nằm trong menu thả xuống của thanh trên — mở menu trước
    await wrapper.find('header [aria-label="Menu"]').trigger('click');
    await flush();
    const nut = (nhan: string) => wrapper.findAll('header .nac button')
      .find((b) => (b.attributes('aria-label') ?? '') === `Nền: ${nhan}`)!;
    expect(nut('Tự động').attributes('aria-checked'), 'mặc định theo hệ điều hành').toBe('true');
    await nut('Tối').trigger('click');
    await flush();
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(localStorage.getItem('mm.v2')).toContain('"nen":"toi"');
    await nut('Sáng').trigger('click');
    await flush();
    expect(document.documentElement.dataset.theme).toBe('light');
  });
});

describe('multi-theme', () => {
  it('nút Chọn tất cả / Bỏ chọn của tab — bỏ chọn vẫn chừa lại một theme', async () => {
    banPremium.value = true;   // luồng ĐÃ MỞ BÁN (bản đầu tắt — lib/premium.ts)
    wrapper = mount(App);
    await flush();
    await click('Chơi nhanh'); await click('1 người chơi');
    await moBoThe();
    const chon = () => wrapper.findAll('.theme-opt[role="checkbox"]').filter((c) => c.attributes('aria-checked') === 'true').length;
    const nut = () => wrapper.find('.tp-het');
    // Mặc định đã bật hết theme miễn phí → nút là "Bỏ chọn"
    expect(nut().text()).toContain('Bỏ chọn');
    await nut().trigger('click'); await flush();
    expect(chon(), 'bỏ chọn hết thì bàn không có hình — phải chừa lại một').toBe(1);
    expect(nut().text()).toContain('Chọn tất cả (2)');
    await nut().trigger('click'); await flush();
    expect(chon()).toBe(2);
    // Tab premium chưa mua: không có nút chọn tất cả
    await click('Premium');
    expect(nut().exists()).toBe(false);
  });

  it('chọn thêm theme thứ hai — cả hai cùng được đánh dấu', async () => {
    wrapper = mount(App);
    await flush();
    await click('Chơi nhanh'); await click('1 người chơi');
    await moBoThe();
    const chip = (name: string) =>
      wrapper.findAll('[role="checkbox"]').find((c) => c.text().includes(name))!;
    // Chưa từng chọn thì App bật SẴN mọi theme đang mở khoá
    expect(chip('Động vật').attributes('aria-checked')).toBe('true');
    expect(chip('Đồ ăn').attributes('aria-checked')).toBe('true');
    // Bỏ một cái thì cái kia ở lại
    await chip('Đồ ăn').trigger('click');
    await flush();
    expect(chip('Đồ ăn').attributes('aria-checked')).toBe('false');
    expect(chip('Động vật').attributes('aria-checked')).toBe('true');
    // Bỏ nốt cái cuối thì bị chặn — bàn không có biểu tượng nào thì không dựng được
    await chip('Động vật').trigger('click');
    await flush();
    expect(chip('Động vật').attributes('aria-checked')).toBe('true');
    expect(localStorage.getItem('mm.v2') ?? '').not.toContain('"themes":[]');
  });
});

describe('màn online (điều hướng, không cần server)', () => {
  it('vào Chơi online rồi quay lại menu — cả hai chiều đều render nội dung', async () => {
    // WebSocket giả không kết nối gì — chỉ cần màn entry render được
    vi.stubGlobal('WebSocket', class {
      onmessage: unknown = null; onclose: unknown = null; onerror: unknown = null;
      readyState = 0;
      close(): void { /* noop */ }
      send(): void { /* noop */ }
    });
    wrapper = mount(App, { attachTo: document.body });
    await flush();
    // Người mới tự có tên ngẫu nhiên (lib/ten-ngau-nhien.ts) → "Tạo phòng" đi thẳng. Xoá tên để còn thử nhánh
    // ô nhập tên (người chơi tự xoá tên vẫn tới được nhánh này).
    await vi.waitFor(() => expect(store.playerNames()[0]).toBeTruthy());
    store.savePlayerNames([]);
    await click('Chơi online');
    // Bước 1: nút tạo phòng + danh sách phòng công khai, chưa hiện form
    expect(wrapper.text()).toContain('Tạo phòng');
    expect(wrapper.text()).toContain('Nhập mã 6 số');
    expect(wrapper.text()).toContain('Nhập mã 6 số');
    expect(wrapper.text()).not.toContain('Tên của bạn');
    await click('Tạo phòng');
    expect(wrapper.text()).toContain('Tên của bạn');
    await wrapper.find('[aria-label="Quay lại"]').trigger('click');
    await flush();
    expect(wrapper.text()).toContain('Nhập mã 6 số');   // quay lại bước chọn
    // Quay lại — trước đây multi-root trong <Transition> làm trắng trang
    await wrapper.find('[aria-label="Quay lại"]').trigger('click');
    await flush();
    expect(wrapper.text()).toContain('Bạn muốn chơi thế nào?');
    expect(wrapper.html().length).toBeGreaterThan(500);
  });

  /*
   * VÀO BẰNG LINK MỜI RỒI THOÁT: lần sau vào màn online phải là màn TRẮNG, không
   * được nhớ mã cũ. `joinCode` từng chỉ được đặt một lần lúc mount và giữ nguyên
   * suốt phiên, nên lần thứ hai màn online vẫn coi mình là "được mời": tự nối vào
   * phòng cũ (đã chết) rồi báo lỗi, mà ô nhập mã lại bị ẩn vì đang ở nhánh được
   * mời — người chơi kẹt ở một màn lỗi không có đường đi tiếp.
   */
  it('thoát khỏi phòng vào bằng link mời: lần sau vào lại KHÔNG nhớ mã cũ', async () => {
    vi.stubGlobal('WebSocket', class {
      onmessage: unknown = null; onclose: unknown = null; onerror: unknown = null;
      onopen: unknown = null;
      readyState = 0;
      close(): void { /* noop */ }
      send(): void { /* noop */ }
    });
    // Không có server: cú hỏi phòng TREO (không trả lỗi) — màn Online giờ nạp tách file, chờ lâu hơn vài nhịp, đủ để
    // fetch thật của jsdom hỏng và chuyển sang "không có phòng" trước khi kịp kiểm màn "được mời" (29.11.2026)
    vi.stubGlobal('fetch', () => new Promise(() => { /* treo */ }));
    history.replaceState(null, '', '/?room=123456');
    wrapper = mount(App, { attachTo: document.body });
    await flush();
    // Được mời: đi thẳng vào form, ô mã bị ẩn vì mã đã có trong link
    expect(wrapper.text()).toContain('Bạn được mời vào phòng');
    expect(wrapper.text()).not.toContain('Mã phòng');

    // Thoát ra menu
    await wrapper.find('[aria-label="Quay lại"]').trigger('click');
    await flush();
    expect(wrapper.text()).toContain('Bạn muốn chơi thế nào?');

    // Vào lại: phải là bước chọn việc, KHÔNG phải màn "được mời" của phòng cũ
    await click('Chơi online');
    expect(wrapper.text()).not.toContain('Bạn được mời vào phòng');
    expect(wrapper.text()).toContain('Nhập mã 6 số');
    await click('Nhập mã 6 số');
    expect(wrapper.text()).toContain('Mã phòng');   // có chỗ nhập mã mới
    history.replaceState(null, '', '/');
  });
});

describe('bản đồ cấp của Chiến dịch', () => {
  it('đủ 90 màn chia 6 chặng (chặng 5 Huyền thoại, chặng 6 Thần thoại), cấp 1 là 4 thẻ và cấp cuối 88 thẻ', async () => {
    wrapper = mount(App);
    await flush();
    await click('Chiến dịch');
    const nodes = wrapper.findAll('.node');
    expect(nodes).toHaveLength(CAMPAIGN_LEVELS);
    expect(nodes[0]!.text()).toContain('4 thẻ');
    expect(nodes.at(-1)!.text()).toContain('88 thẻ');
    // Năm chặng, mỗi chặng một thẻ có tên riêng; chặng 5 khung vàng riêng
    expect(wrapper.findAll('.chapter')).toHaveLength(6);
    expect(wrapper.text()).toContain('Chặng 1 · Nhập môn');
    expect(wrapper.text()).toContain('Chặng 4 · Bậc thầy');
    expect(wrapper.text()).toContain('Chặng 5 · Huyền thoại');
    expect(wrapper.findAll('.chapter.huyen-thoai')).toHaveLength(1);
    expect(wrapper.text()).toContain('Chặng 6 · Thần thoại');
    expect(wrapper.findAll('.chapter.than-thoai')).toHaveLength(1);
    expect(nodes[76]!.find('.luat.ba .them').text()).toBe('+1');   // màn 77: 3 luật → 2 icon + "+1"
    // Chặng ghi khoảng số thẻ, và nói rõ mỗi màn trong chặng có luật riêng
    expect(wrapper.text()).toContain('4 – 20 thẻ');
    expect(wrapper.text()).toContain('mỗi màn một luật mới');
    // Mỗi màn một luật (27.10.2026): 12 vương miện màn trùm + chú giải luật
    // Màn trùm: một cái mỗi cỡ bàn từ 12 thẻ (bàn 4–6 thẻ không có), bàn 88 thẻ hai cái
    // + 4 màn chốt của Huyền thoại (63 · 67 · 71 · 75) + 3 của Thần thoại (80 · 85 · 90)
    expect(wrapper.findAll('.node.trum')).toHaveLength(18);
    expect(wrapper.find('.chu-giai').text()).toContain('Trùm');
    expect(nodes[2]!.find('.luat').exists()).toBe(true);   // màn 3 = 6 thẻ, nhanh
    expect(nodes[0]!.find('.luat').exists()).toBe(false);  // màn 1 = trơn
  });

  it('bật đủ theme thì KHÔNG cấp nào bị chặn — trần 88 thẻ đòi 44 biểu tượng', async () => {
    wrapper = mount(App);
    await flush();
    await click('Chiến dịch');
    expect(wrapper.findAll('.node.nosym')).toHaveLength(0);
    expect(wrapper.text()).not.toContain('cần thêm theme');
  });
});
