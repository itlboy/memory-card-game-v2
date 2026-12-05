/* eslint-disable @typescript-eslint/no-unused-vars */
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
import { session, THEMES, passCountdown, flush, wrapper, mountApp, click, TAT_HET, LUAT_CUA_CHE_DO, luatDangCho, pickMode, xongTuyChon, chonMuc, banDe, chonBan, chonSoThe, moTen, moLuatBan, start, winGame } from './flows-chung';

describe('luồng trọn ván', () => {
  it('thắng ván Cổ điển: hiện kết quả, lưu kỷ lục, mở thành tích không-lật-sai', async () => {
    await mountApp();
    await pickMode('Cổ điển');
    await start();
    await winGame();
    expect(wrapper.find('[role="dialog"]').exists()).toBe(true);
    expect(wrapper.text()).toContain('Kỷ lục mới');
    expect(wrapper.text()).toContain('Trí nhớ siêu phàm');   // misses = 0
    expect(localStorage.getItem('mm.v2')).toContain(`"classic:L${banDe(8)}"`);
  });

  it('ván có lật sai thì không được thành tích không-lật-sai', async () => {
    await mountApp();
    await pickMode('Cổ điển');
    await start();
    await winGame(true);
    // Ván đã xong và có danh hiệu mở (chữ "Hoàn thành" cũ nằm trong MÔ TẢ danh
    // hiệu, nay bảng kết quả chỉ in tên)
    expect(wrapper.text()).toContain('Bạn đã mở hết các cặp');
    expect(wrapper.find('.achievements').exists()).toBe(true);
    // Soi đúng danh sách VỪA MỞ — tên danh hiệu còn có thể nằm ở dòng gợi ý "Chinh phục"
    expect(wrapper.find('.achievements').text()).not.toContain('Trí nhớ siêu phàm');
  });

  it('thắng lại với điểm thấp hơn thì không báo kỷ lục mới', async () => {
    await mountApp();
    await pickMode('Cổ điển');
    await start();
    await winGame();
    expect(wrapper.text()).toContain('Kỷ lục mới');
    await click('Chơi lại cấp này');   // nút chính giờ là "Cấp tiếp theo""
    await flush();
    await winGame(true);                                     // kém hơn: có 1 lượt sai
    expect(wrapper.text()).toContain('Hoàn thành');
    expect(wrapper.text()).not.toContain('Kỷ lục mới');
  });

  it('Đua thời gian: hết giờ thì hiện "Hết thời gian", không lưu kỷ lục', async () => {
    await mountApp();
    await pickMode('Đua thời gian');
    await start();
    await wrapper.findAll('.card')[0]!.trigger('click');     // khởi động đồng hồ
    await vi.advanceTimersByTimeAsync(76_000);               // giới hạn 4×4 mức Vừa là 75s
    await vi.advanceTimersByTimeAsync(HIEN_BANG_MS.thua + 100); // thua: popup vào sau cảnh thua
    await flush();
    expect(wrapper.find('[role="dialog"]').exists()).toBe(true);
    expect(wrapper.text()).toContain('Hết thời gian');
    expect(localStorage.getItem('mm.v2') ?? '').not.toContain('"time:4x4"');
  // Tua 76s giả × 16ms/khung ≈ 4.750 nhịp: chạy riêng ~3s, nhưng trong cả bộ (nhiều worker giành CPU) từng vượt 15s và đỏ
  // GIẢ hai lần ngày 25.11.2026, chặn phát hành. Trần 60s — chỉ nới thời gian, mọi điều kiện kiểm giữ nguyên.
  }, 60_000);

  it('nút Đổi bàn đóng kết quả và về ĐÚNG bước chọn số thẻ, không về tận màn đầu', async () => {
    await mountApp();
    await pickMode('Cổ điển');
    await start();
    await winGame();
    await wrapper.findAll('[role="dialog"] .btn').find((b) => b.text() === 'Đổi bàn')!.trigger('click');
    await flush();
    expect(wrapper.find('[role="dialog"]').exists()).toBe(false);
    expect(wrapper.text()).toContain('Chọn số thẻ');
    expect(location.search).toContain('w=level');
  });

  it('vào ván: nhạc nền NHỎ DẦN rồi tắt hẳn (tập trung); thoát ra menu: nhạc chạy lại', async () => {
    const lang = vi.spyOn(nhac, 'nhoDanRoiTat');
    const chay = vi.spyOn(nhac, 'chay');
    await mountApp();
    await pickMode('Cổ điển');
    chay.mockClear();
    await start();
    expect(lang).toHaveBeenCalled();
    expect(chay).not.toHaveBeenCalled();
    await wrapper.find('[aria-label="Thoát về menu"]').trigger('click');
    await flush();
    await click('Thoát ván');
    expect(chay).toHaveBeenCalledWith('menu', expect.anything());
    lang.mockRestore(); chay.mockRestore();
  });

  it('nút ↻ chơi lại (một mình): LUÔN hỏi trước, đồng ý thì ván mới từ đầu', async () => {
    await mountApp();
    await pickMode('Cổ điển');
    await start();
    const nut = () => wrapper.find('[aria-label="Chơi lại"]');
    expect(nut().exists()).toBe(true);
    const cu = session(wrapper).game.value;
    // Chưa lật lá nào vẫn phải hỏi
    await nut().trigger('click');
    await flush();
    expect(wrapper.text()).toContain('Chơi lại từ đầu?');
    await click('Ở lại');
    expect(session(wrapper).game.value).toBe(cu);
    await wrapper.findAll('.card')[0]!.trigger('click');
    await wrapper.findAll('.card')[1]!.trigger('click');
    await flush();
    await nut().trigger('click');
    await flush();
    expect(wrapper.text()).toContain('Chơi lại từ đầu?');
    await click('Ở lại');
    expect(session(wrapper).game.value).toBe(cu);              // vẫn ván cũ
    await nut().trigger('click');
    await flush();
    await wrapper.findAll('[role="alertdialog"] button').find((b) => b.text() === 'Chơi lại')!.trigger('click');
    await flush();
    expect(session(wrapper).game.value).not.toBe(cu);          // ván mới
    expect(session(wrapper).moves.value).toBe(0);
    expect(wrapper.findAll('.card')).toHaveLength(16);
  });

  it('thoát giữa ván: hỏi xác nhận, đồng ý thì về ĐÚNG bước trước khi vào ván (16.10.2026)', async () => {
    await mountApp();
    await pickMode('Cổ điển');
    await start();
    await wrapper.findAll('.card')[0]!.trigger('click');       // ván đã "đang chơi"
    await wrapper.find('[aria-label="Thoát về menu"]').trigger('click');
    await flush();
    // Popup xác nhận hiện ra, ván vẫn còn phía sau
    expect(wrapper.find('[role="alertdialog"]').exists()).toBe(true);
    expect(wrapper.text()).toContain('Thoát ván đang chơi?');
    await click('Ở lại');
    expect(wrapper.find('[role="alertdialog"]').exists()).toBe(false);
    expect(wrapper.findAll('.card')).toHaveLength(16);          // vẫn trong ván
    await wrapper.find('[aria-label="Thoát về menu"]').trigger('click');
    await flush();
    await click('Thoát ván');
    // Về màn Chơi nhanh (nơi vừa bấm Bắt đầu), không về tận trang chủ
    expect(wrapper.text()).toContain('Bắt đầu — bàn 16 thẻ');
    expect(location.search).toBe('?w=nhanh');
    expect(wrapper.find('[role="dialog"]').exists()).toBe(false);
  });

  it('bấm logo giữa ván cũng hỏi xác nhận; ở menu thì không hỏi', async () => {
    await mountApp();
    await click('Chơi nhanh'); await click('1 người chơi');
    await wrapper.find('[aria-label$="Về trang chủ"]').trigger('click');
    await flush();
    expect(wrapper.find('[role="alertdialog"]').exists()).toBe(false);   // menu: về thẳng
    expect(wrapper.text()).toContain('Bạn muốn chơi thế nào?');

    await pickMode('Cổ điển');
    await start();
    await wrapper.findAll('.card')[0]!.trigger('click');
    await wrapper.find('[aria-label$="Về trang chủ"]').trigger('click');
    await flush();
    expect(wrapper.text()).toContain('Thoát ván đang chơi?');
    await click('Thoát ván');
    expect(wrapper.text()).toContain('Bạn muốn chơi thế nào?');
  });

  it('thắng cấp 1 Chiến dịch: lưu sao, hiện nút "Cấp tiếp theo", mở khoá cấp sau', async () => {
    await mountApp();
    await pickMode('Chiến dịch');
    await start(1);                                          // cấp 1 = 2 cặp = bàn 2×2
    expect(wrapper.findAll('.card')).toHaveLength(4);
    await winGame();
    expect(wrapper.text()).toContain('Cấp tiếp theo');
    expect(wrapper.findAll('.stars .sao3d.sang').length).toBeGreaterThan(0);
    await wrapper.find('[role="dialog"] .btn-primary').trigger('click');   // sang cấp 3
    await flush();
    expect(wrapper.findAll('.card').length).toBeGreaterThan(0);
    expect(localStorage.getItem('mm.v2')).toContain('"campaign:1"');
  });

  it('Sinh tồn: HUD hiển thị mạng, chỉ mất khi thẻ trùng đã lộ', async () => {
    await mountApp();
    await pickMode('Sinh tồn');
    await start();
    // 3 mạng chứ không phải 5: số mạng giờ neo theo cỡ bàn (bàn 16 thẻ, mức
    // "Vừa" = sống sót 60% số ván), không còn là hằng số của một chế độ.
    // Đọc qua aria-label vì HUD giờ vẽ icon gradient + số, không phải emoji.
    expect(wrapper.find('[aria-label="Mạng còn lại"]').text()).toBe('3');
    // Chỉ dùng cặp KHÔNG mang thẻ đặc biệt: bấm nhầm lá mắt thần là cả bàn lật
    // lên, lượt dò không còn tính là lật sai — seed là ngẫu nhiên nên test sẽ
    // đỏ thất thường (đã đỏ thật một lần).
    const cards = session(wrapper).game.value!.cards;
    const plain = new Map<number, number[]>();
    for (const c of cards) {
      if (c.blank || c.power) continue;
      plain.set(c.pairId, [...(plain.get(c.pairId) ?? []), c.index]);
    }
    const clean = [...plain.values()].filter((ix) => ix.length === 2);
    expect(clean.length, 'bàn phải còn ít nhất hai cặp thường').toBeGreaterThanOrEqual(2);
    const [pairA, slotsB] = clean as [number[], number[]];

    const missTurn = async (i: number, j: number): Promise<void> => {
      await wrapper.findAll('.card')[i]!.trigger('click');
      await wrapper.findAll('.card')[j]!.trigger('click');
      await vi.advanceTimersByTimeAsync(FLIP_BACK_MS + 100);
      await flush();
    };

    // Lượt dò: cả hai thẻ đều chưa ai thấy → không mất mạng
    await missTurn(pairA[0]!, slotsB[0]!);
    expect(wrapper.find('[aria-label="Mạng còn lại"]').text(), 'lượt dò không được mất mạng').toBe('3');

    // Lượt sau: thẻ trùng của cả hai đã lộ ở lượt trước → mất mạng
    await missTurn(pairA[1]!, slotsB[1]!);
    expect(wrapper.find('[aria-label="Mạng còn lại"]').text()).toBe('2');

  });

  it('Chớp nhoáng: thẻ hé mở lúc đầu và không bấm được, hết giờ nhìn thì úp lại', async () => {
    await mountApp();
    await pickMode('Chớp nhoáng');
    await start();
    await passCountdown();
    expect(wrapper.text()).toContain('Ghi nhớ vị trí');
    expect(wrapper.findAll('.card.up, .card.peek').length).toBeGreaterThan(0);
    await wrapper.findAll('.card')[0]!.trigger('click');     // bị chặn khi đang hé mở
    await flush();
    expect(session(wrapper).game.value!.cards.length).toBe(16);
    // Thời gian nhìn giãn theo số thẻ (16 thẻ ≈ 6,2 giây) nên lấy từ engine
    await vi.advanceTimersByTimeAsync((session(wrapper).game.value!.config.peekMs ?? 0) + 300);
    await flush();
    expect(wrapper.text()).not.toContain('Ghi nhớ vị trí');
  });
});

describe('điều hướng bàn phím (NF-07)', () => {
  it('mũi tên di chuyển focus theo lưới 4 cột', async () => {
    await mountApp();
    await pickMode('Cổ điển');
    await start();
    const board = wrapper.find('[role="grid"]');
    const tiles = wrapper.findAll('.card');
    (tiles[0]!.element as HTMLElement).focus();
    await board.trigger('keydown', { key: 'ArrowRight' });
    expect(document.activeElement).toBe(tiles[1]!.element);
    await board.trigger('keydown', { key: 'ArrowDown' });
    expect(document.activeElement).toBe(tiles[5]!.element);
    await board.trigger('keydown', { key: 'ArrowLeft' });
    expect(document.activeElement).toBe(tiles[4]!.element);
    await board.trigger('keydown', { key: 'ArrowUp' });
    expect(document.activeElement).toBe(tiles[0]!.element);
  });

  it('không đi ra ngoài biên lưới', async () => {
    await mountApp();
    await pickMode('Cổ điển');
    await start();
    const board = wrapper.find('[role="grid"]');
    const tiles = wrapper.findAll('.card');
    (tiles[0]!.element as HTMLElement).focus();
    await board.trigger('keydown', { key: 'ArrowUp' });
    expect(document.activeElement).toBe(tiles[0]!.element);
    (tiles[15]!.element as HTMLElement).focus();
    await board.trigger('keydown', { key: 'ArrowDown' });
    expect(document.activeElement).toBe(tiles[15]!.element);
  });

  it('phím khác không bị chặn hành vi mặc định', async () => {
    await mountApp();
    await pickMode('Cổ điển');
    await start();
    const board = wrapper.find('[role="grid"]');
    await board.trigger('keydown', { key: 'Tab' });   // không ném lỗi là đạt
  });
});

describe('bàn nhỏ và bàn đầy', () => {
  it('cấp 1 là bàn 2×2, thắng với 2 cặp', async () => {
    await mountApp();
    await pickMode('Cổ điển');
    await start(1);
    expect(wrapper.findAll('.card')).toHaveLength(4);
    expect(wrapper.findAll('.card.blank')).toHaveLength(0);
    await winGame();
    expect(wrapper.find('[role="dialog"]').exists()).toBe(true);
  });

  it('bàn kín đúng cols×rows, không ô trống nào', async () => {
    // Engine đã kiểm cả 50 cấp (test/symmetry.test.ts); ở đây chỉ xác nhận UI
    // vẽ đúng số ô đó, không tự thêm ô trống nào.
    await mountApp();
    await pickMode('Cổ điển');
    await start(20);
    const g = session(wrapper).game.value!;
    expect(wrapper.findAll('.card')).toHaveLength(g.config.cols * g.config.rows);
    expect(wrapper.findAll('.card.blank')).toHaveLength(0);
  });
});

describe('F5 giữa ván (state trên URL + snapshot)', () => {
  it('vào ván thì URL có ?playing=1; thoát ván → ?w=<bước trước>; bấm LOGO → URL sạch', async () => {
    await mountApp();
    await pickMode('Cổ điển');
    await start();
    expect(location.search).toBe('?playing=1');
    await wrapper.find('[aria-label="Thoát về menu"]').trigger('click');
    await flush();
    await click('Thoát ván');   // qua popup xác nhận
    expect(location.search).toBe('?w=nhanh');
    // Logo vẫn là "về trang chủ" (luật cũ: lau sạch URL), kể cả từ giữa ván
    await click('Bắt đầu');
    await wrapper.findAll('.card')[0]!.trigger('click');
    await wrapper.find('[aria-label$="Về trang chủ"]').trigger('click');
    await flush();
    await click('Thoát ván');
    expect(location.search).toBe('');
  });

  it('thoát ván khi location đã bị Back kéo về mục cũ (sạch) → URL app vẫn lau ?playing=1 (29.11.2026)', async () => {
    // Chủ dự án: "bấm update ở trang chủ lại được đẩy về bàn chơi cũ" — URL app còn ?playing=1 nên cập nhật/F5 dựng lại ván
    await mountApp();
    await pickMode('Cổ điển');
    await start();
    expect(urlApp()).toContain('playing=1');
    history.replaceState(null, '', location.pathname);        // trình duyệt đã lùi về mục cũ, chưa có query
    await wrapper.find('[aria-label$="Về trang chủ"]').trigger('click');
    await flush();
    await click('Thoát ván');
    expect(urlApp()).not.toContain('playing=1');
    expect(location.search).toBe('');
  });

  it('reload giữa ván khôi phục đúng bàn: cặp đã ghép, điểm, số lượt', async () => {
    await mountApp();
    await pickMode('Cổ điển');
    await start();
    // Ghép đúng 1 cặp + lật sai 1 lượt rồi "F5"
    const cards = session(wrapper).game.value!.cards.filter((c) => !c.blank);
    const byPair = new Map<number, number[]>();
    for (const c of cards) byPair.set(c.pairId, [...(byPair.get(c.pairId) ?? []), c.index]);
    const [p0, p1] = [...byPair.values()];
    const tiles = () => wrapper.findAll('.card');
    await tiles()[p0![0]!]!.trigger('click');
    await tiles()[p0![1]!]!.trigger('click');   // đúng
    await tiles()[p1![0]!]!.trigger('click');
    const wrongIdx = [...byPair.values()][2]![0]!;
    await tiles()[wrongIdx]!.trigger('click');  // sai → -10
    await vi.advanceTimersByTimeAsync(1100);
    await flush();
    expect(wrapper.text()).toContain('1/8');

    window.dispatchEvent(new Event('beforeunload'));   // chốt snapshot như trước khi reload
    wrapper.unmount();
    // URL vẫn là ?playing=1 → mount mới (trang mới) phải dựng lại ván
    expect(location.search).toBe('?playing=1');
    await mountApp();
    expect(wrapper.findAll('.card')).toHaveLength(16);
    expect(wrapper.findAll('.card.done')).toHaveLength(2);   // cặp đã ghép còn nguyên
    expect(wrapper.text()).toContain('1/8');
    expect(wrapper.text()).toContain('100');   // không còn phạt −10 khi lật sai                  // 100 - 10 điểm phạt
    // HUD gọn chỉ in số lượt khi có giới hạn lượt — kiểm thẳng engine đã khôi phục
    expect(session(wrapper).game.value!.moves).toBe(2);
  });

  it('reload sau khi thắng không dựng lại ván — về menu sạch sẽ', async () => {
    await mountApp();
    await pickMode('Cổ điển');
    await start();
    await winGame();
    wrapper.unmount();
    await mountApp();
    expect(wrapper.text()).toContain('Bạn muốn chơi thế nào?');
    expect(wrapper.findAll('.card')).toHaveLength(0);
  });

  it('reload giữa cấp Chiến dịch giữ nguyên số cấp', async () => {
    await mountApp();
    await pickMode('Chiến dịch');
    await start(1);
    window.dispatchEvent(new Event('beforeunload'));
    wrapper.unmount();
    await mountApp();
    expect(wrapper.findAll('.card')).toHaveLength(4);   // cấp 1 = 2×2
    // HUD gọn (13.10.2026) không in số cấp nữa — kiểm thẳng bản lưu của ván
    window.dispatchEvent(new Event('beforeunload'));
    expect(sessionStorage.getItem('mm.resume') ?? '').toContain('"levelId":1');
  });
});

describe('đồng hồ lượt (multiplayer cùng máy)', () => {
  async function startTwoPlayer(): Promise<void> {
    await mountApp();
    await click('Chơi nhanh');
    await click('2 người chơi');
    // (bước tên giờ là bước phụ, không bắt buộc — để trống dùng "Người 1/2")
    await start();
    await passCountdown();
  }

  it('người đang tới lượt có đồng hồ đếm ngược từ đầu', async () => {
    await startTwoPlayer();
    expect(wrapper.find('.turn-clock').exists()).toBe(true);
    expect(wrapper.find('.turn-clock').text()).toContain(String(TURN_LIMIT_SEC));
    // Chỉ hiện trên đúng 1 chip — người đang tới lượt
    expect(wrapper.findAll('.turn-clock')).toHaveLength(1);
    expect(wrapper.find('.player.active .turn-clock').exists()).toBe(true);
  });

  it('dưới 10 giây đồng hồ chuyển trạng thái giục (đỏ, nhấp nháy)', async () => {
    await startTwoPlayer();
    expect(wrapper.find('.turn-clock.urgent').exists()).toBe(false);
    await vi.advanceTimersByTimeAsync((TURN_LIMIT_SEC - 9) * 1000);
    await flush();
    expect(wrapper.find('.turn-clock.urgent').exists()).toBe(true);
  });

  it('hết lượt thì tự chuyển sang người kia', async () => {
    await startTwoPlayer();
    const firstActive = wrapper.find('.player.active b').text();
    await vi.advanceTimersByTimeAsync(TURN_LIMIT_SEC * 1000 + 500);
    await flush();
    const nowActive = wrapper.find('.player.active b').text();
    expect(nowActive).not.toBe(firstActive);
    // Người mới nhận một đồng hồ ĐẦY, không phải phần thừa của lượt trước
    expect(wrapper.find('.turn-clock').text()).toContain(String(TURN_LIMIT_SEC));
  });

  it('ghép đúng hiện +5s và đồng hồ không vượt trần', async () => {
    await startTwoPlayer();
    await vi.advanceTimersByTimeAsync(4000);       // còn ~ trần trừ 4
    const cards = session(wrapper).game.value!.cards.filter((c) => !c.blank);
    const pairId = cards[0]!.pairId;
    const [a, b] = cards.filter((c) => c.pairId === pairId).map((c) => c.index);
    const tiles = wrapper.findAll('.card');
    await tiles[a!]!.trigger('click');
    await tiles[b!]!.trigger('click');
    await flush();
    expect(wrapper.find('.plus10').exists()).toBe(true);
    const secs = Number(wrapper.find('.turn-clock').text().replace(/\D/g, ''));
    expect(secs).toBeGreaterThan(TURN_LIMIT_SEC - 4);
    expect(secs).toBeLessThanOrEqual(TURN_LIMIT_SEC);
  });
});

describe('đếm ngược 5 giây trước ván multiplayer', () => {
  it('hiện đếm ngược + tên người đi đầu, chưa lật được thẻ, hết 5s thì chơi', async () => {
    await mountApp();
    await click('Chơi nhanh');
    await click('2 người chơi');
    // (bước tên là bước phụ, không bắt buộc)
    await start();
    expect(wrapper.find('.countdown').exists()).toBe(true);
    expect(wrapper.text()).toContain('đi trước!');
    // Trong lúc đếm ngược không lật được
    await wrapper.findAll('.card')[0]!.trigger('click');
    await flush();
    expect(wrapper.findAll('.card.up')).toHaveLength(0);
    await passCountdown();
    expect(wrapper.find('.countdown').exists()).toBe(false);
    await wrapper.findAll('.card')[0]!.trigger('click');
    await flush();
    expect(wrapper.findAll('.card.up')).toHaveLength(1);   // giờ mới lật được
  });

  it('chơi đơn không có đếm ngược', async () => {
    await mountApp();
    await pickMode('Cổ điển');
    await start();
    expect(wrapper.find('.countdown').exists()).toBe(false);
    await wrapper.findAll('.card')[0]!.trigger('click');
    await flush();
    expect(wrapper.findAll('.card.up')).toHaveLength(1);
  });
});

describe('F5 giữ bước wizard (?w= trên URL)', () => {
  it('màn Chơi nhanh: F5 vẫn đứng ở màn đó, chọn số thẻ ở dải kéo ngang', async () => {
    await mountApp();
    await click('Chơi nhanh'); await click('1 người chơi');
    expect(location.search).toBe('?w=nhanh');
    wrapper.unmount();
    await mountApp();                                  // "F5" ở màn Chơi nhanh
    expect(wrapper.find('.step-body.nhanh').exists()).toBe(true);
    await chonSoThe(16);                               // dải kéo ngang: bấm thẳng ô 16
    expect(location.search).toBe('?w=nhanh');
    expect(wrapper.text()).toContain('Bắt đầu — bàn 16 thẻ');
  });

  it('Back về trang chủ khi mục lịch sử cũ KHÔNG có ?w= (chốt đặt từ trang chủ) → URL app vẫn sạch (29.11.2026)', async () => {
    // Chủ dự án: "đang ở trang chủ mà update lại vào trang cấu hình" — URL app còn ?w=nhanh nên cập nhật/F5 mở nhầm
    await mountApp();
    await click('Chơi nhanh'); await click('1 người chơi');
    expect(location.search).toBe('?w=nhanh');
    history.replaceState(null, '', location.pathname);       // trình duyệt lùi về mục cũ (trang chủ, chưa có ?w=)
    window.dispatchEvent(new PopStateEvent('popstate'));
    await nextTick(); await nextTick(); await nextTick();
    expect(wrapper.find('.step-body.home').exists()).toBe(true);
    expect(urlApp()).not.toContain('w=');
    expect(location.search).toBe('');
  });

  it('logo về trang chủ thì URL sạch và về bước 1 — mất trạng thái là chủ đích', async () => {
    await mountApp();
    await click('Chơi nhanh'); await click('1 người chơi');
    await wrapper.find('[aria-label$="Về trang chủ"]').trigger('click');
    await flush();
    expect(wrapper.text()).toContain('Bạn muốn chơi thế nào?');
    expect(location.search).toBe('');
    wrapper.unmount();
    await mountApp();
    expect(wrapper.text()).toContain('Bạn muốn chơi thế nào?');   // F5 sau đó cũng về bước 1
  });

  it('F5 ở màn vào online quay lại màn online', async () => {
    vi.stubGlobal('WebSocket', class {
      onmessage: unknown = null; onclose: unknown = null;
      close(): void {} send(): void {}
    });
    await mountApp();
    await click('Chơi online');
    expect(location.search).toBe('?online=1');
    wrapper.unmount();
    await mountApp();
    expect(wrapper.text()).toContain('Nhập mã 6 số');   // đứng ở màn online
  });
});

describe('Chớp nhoáng: báo trước rồi mới mở bài', () => {
  it('đếm ngược 5 giây kèm lời báo, rồi hé mở có đồng hồ đếm xuống', async () => {
    await mountApp();
    await pickMode('Chớp nhoáng');
    await start();

    // Chưa mở bài: đang đếm ngược, và nói rõ sắp có gì thay vì báo người đi đầu
    expect(wrapper.find('.countdown').exists()).toBe(true);
    expect(wrapper.text()).toContain('Sắp mở cả bàn');
    expect(wrapper.findAll('.card.peek')).toHaveLength(0);

    await passCountdown();

    // Hết đếm ngược thì cả bàn hé mở, kèm thanh giờ còn lại
    expect(wrapper.find('.countdown').exists()).toBe(false);
    expect(wrapper.findAll('.card.peek').length).toBeGreaterThan(0);
    expect(wrapper.text()).toContain('Ghi nhớ vị trí');
    // Bàn 16 thẻ được hơn 6 giây nhìn (2s + 16×0,26s)
    const peekMs = session(wrapper).game.value!.config.peekMs!;
    expect(peekMs).toBe(6000);
    // Thanh giờ (BaoGhiNho, 05.12.2026 — thay số giây nhảy) rút trong đúng thời gian nhìn
    expect(wrapper.find('.bgn .thanh b').attributes('style')).toContain(`animation-duration: ${peekMs / 1000}s`);

    // Hết giờ nhìn thì bài úp lại và chơi được
    await vi.advanceTimersByTimeAsync(peekMs);
    await flush();
    expect(wrapper.findAll('.card.peek')).toHaveLength(0);
    expect(wrapper.find('.bgn').exists()).toBe(false);
  });
});

describe('thẻ tráo đổi', () => {
  /**
   * Lộ ra hai thẻ không thành cặp (để chúng vào tập "đã thấy"), rồi lật thẻ mang
   * power tráo. Phải có bước lộ trước: thẻ tráo chỉ tráo thẻ ĐÃ TỪNG LỘ, nên lật
   * nó ngay nước đầu thì đúng theo luật là không tráo gì cả.
   */
  async function triggerSwap(): Promise<void> {
    const g = session(wrapper).game.value!;
    for (const c of g.cards) (c as { power?: string }).power = undefined;
    const tiles = () => wrapper.findAll('.card');
    const a = g.cards[0]!;
    const b = g.cards.find((c) => c.pairId !== a.pairId)!;
    await tiles()[a.index]!.trigger('click');
    await tiles()[b.index]!.trigger('click');
    await vi.advanceTimersByTimeAsync(FLIP_BACK_MS + 200);        // chờ hai thẻ úp lại
    await flush();

    const carrier = g.cards.find((c) => c.index !== a.index && c.index !== b.index)!;
    (g.cards[carrier.index] as { power?: string }).power = 'swap';
    await tiles()[carrier.index]!.trigger('click');
    await flush();
  }

  it('hai thẻ bay chéo qua nhau ngay, và bay TRÊN các thẻ khác', async () => {
    await mountApp();
    await pickMode('Cổ điển');
    await start(12);
    await triggerSwap();

    const flying = wrapper.findAll('.card.swapping');
    expect(flying).toHaveLength(2);
    // Mỗi thẻ mang độ lệch tới chỗ CŨ của nó; hai độ lệch phải ngược dấu nhau
    const offs = flying.map((c) => (c.attributes('style') ?? ''));
    for (const st of offs) expect(st).toMatch(/--sx:/);
    expect(offs[0]).not.toBe(offs[1]);
  });

  it('thông báo đợi thẻ đáp mới hiện — hiện ngay thì chữ che đúng hai thẻ đang bay', async () => {
    await mountApp();
    await pickMode('Cổ điển');
    await start(12);
    await triggerSwap();

    // Đang bay: chưa có chữ nào che bàn
    expect(wrapper.find('.toast').exists()).toBe(false);

    await vi.advanceTimersByTimeAsync(1300);
    await flush();
    expect(wrapper.find('.toast').text()).toContain('Tráo đổi');
    expect(wrapper.findAll('.card.swapping')).toHaveLength(0);   // đã đáp
  });

  /*
   * Bom đã được BẬT LẠI. Nó từng bị tắt vì "đòn quá nặng", nhưng cái khó chịu
   * thật không phải bản thân hiệu ứng mà là chuyện bàn dồn nhiều thẻ cùng loại
   * — nay mỗi loại tối đa hai lần và chênh nhau không quá một, nên không có
   * bàn-toàn-bom nữa. Đổi lại phải canh: KHÔNG loại nào được quá hai lần.
   */
  it('không loại thẻ đặc biệt nào xuất hiện quá hai lần trong một bàn', async () => {
    await mountApp();
    await pickMode('Sinh tồn');       // luôn có thẻ đặc biệt
    await start(20);
    const g = session(wrapper).game.value!;
    const dem = new Map<string, number>();
    for (const c of g.cards) if (c.power) dem.set(c.power, (dem.get(c.power) ?? 0) + 1);
    expect([...dem.values()].length, 'bàn phải có thẻ đặc biệt').toBeGreaterThan(0);
    for (const [loai, n] of dem) expect(n, `${loai} xuất hiện ${n} lần`).toBeLessThanOrEqual(2);
  });
});

describe('phản hồi tức thì khi bấm thẻ (ván online)', () => {
  /**
   * Ván online là server-authoritative: bấm thẻ chỉ gửi `{t:'flip'}` rồi chờ
   * view về. Vòng đi-về đo trên bản thật là 69ms lúc thường nhưng có lúc vọt
   * 376ms, và trong suốt khoảng đó màn hình KHÔNG đổi gì — đó là cảm giác lag.
   *
   * Cách chữa: đánh dấu ô vừa bấm là `pending`, CardTile lật tới đúng 90 độ —
   * cạnh thẻ, chưa thấy mặt nào nên không bịa thông tin (NF-04 vẫn nguyên).
   */
  it('ô vừa bấm nhận class pending ngay, và mất khi server xác nhận', async () => {
    // Dựng trực tiếp trên CardTile: chạy cả phòng online trong unit test thì
    // phải giả WebSocket, mà thứ cần kiểm ở đây chỉ là trạng thái hiển thị.
    const { default: CardTile } = await import('@/components/CardTile.vue');
    const card = { index: 0, pairId: 1, symbol: '🦊' };

    const waiting = mount(CardTile, {
      props: { card, dealOrder: 0, faceUp: false, matched: false, wrong: false, peeking: false, disabled: false, pending: true }
    });
    expect(waiting.find('.card').classes()).toContain('pending');
    expect(waiting.find('.card').classes()).not.toContain('up');

    const confirmed = mount(CardTile, {
      props: { card, dealOrder: 0, faceUp: true, matched: false, wrong: false, peeking: false, disabled: false, pending: false }
    });
    expect(confirmed.find('.card').classes()).toContain('up');
    expect(confirmed.find('.card').classes()).not.toContain('pending');
  });

  it('thẻ đã ngửa thì pending không được ghi đè — 90 độ chỉ dành cho lúc chờ', async () => {
    const { default: CardTile } = await import('@/components/CardTile.vue');
    // Trạng thái chuyển tiếp: server đã xác nhận (faceUp) mà pending chưa dọn
    const w = mount(CardTile, {
      props: {
        card: { index: 0, pairId: 1, symbol: '🦊' }, dealOrder: 0,
        faceUp: true, matched: false, wrong: false, peeking: false, disabled: false, pending: true
      }
    });
    // CSS dùng `.pending:not(.up)`, nên có cả hai class thì .up thắng
    expect(w.find('.card').classes()).toContain('up');
  });
});

describe('thanh trên cùng không cắt tên game', () => {
  it('điểm sáu chữ số hiện gọn, không đẩy tên game ra ngoài', async () => {
    const { numShort } = await import('@/lib/format');
    // Dưới 10 nghìn giữ nguyên cho dễ đọc từng điểm
    expect(numShort(0)).toBe('0');
    expect(numShort(9_999)).toBe('9.999');
    // Từ 10 nghìn trở lên mới gọn — đây là mốc huy hiệu bắt đầu phình ra
    expect(numShort(90_000)).toBe('90k');
    expect(numShort(1_250_000)).toBe('1,3tr');
    // Chuỗi gọn phải NGẮN hơn hẳn chuỗi đầy đủ, không thì gọn làm gì
    expect(numShort(90_000).length).toBeLessThan((90_000).toLocaleString('vi-VN').length);
  });
});

describe('bảng kết quả nhiều người', () => {
  const summary = {
    status: 'won' as const, reason: 'cleared' as const, score: 0, moves: 20, seconds: 60,
    stars: 0, bestStreak: 0, timeBonus: 0, pairs: 0,
    ranking: [
      { id: 'a', name: 'Kiên', score: 740, pairs: 7, bestStreak: 4 },
      { id: 'b', name: 'An', score: 260, pairs: 3, bestStreak: 2 }
    ]
  };
  const base = {
    summary, isRecord: false, showStars: false, multiplayer: true,
    freshAchievements: [], hasNext: false
  };

  it('hiện đủ tên, điểm và dòng "cặp · chuỗi" của từng người', async () => {
    const { default: ResultDialog } = await import('@/components/ResultDialog.vue');
    const w = mount(ResultDialog, { props: base });
    expect(w.find('.ranking').html()).toContain('Kiên');
    expect(w.find('.ranking small').text()).toBe('7 cặp · chuỗi 4');
    // Hai hàng, hàng đầu là người thắng
    const rows = w.findAll('.ranking li');
    expect(rows).toHaveLength(2);
    expect(rows[0]!.text()).toContain('Kiên');
    expect(rows[0]!.find('b').text()).toBe('740');
  });

  /*
   * "Ai muốn chơi tiếp / ai đã đi" đọc ngay CẠNH TÊN trong bảng xếp hạng, không
   * còn là dòng thông báo dưới nút: bảng đã là chỗ mắt đang đọc tên từng người.
   * Tra theo ID, nên hai người trùng tên vẫn ra hai nhãn khác nhau.
   */
  it('ai đã bấm chơi tiếp thì nhãn nằm ngay cạnh TÊN người đó', async () => {
    const { default: ResultDialog } = await import('@/components/ResultDialog.vue');
    const w = mount(ResultDialog, { props: { ...base, rematchState: { b: 'in' } } });
    const rows = w.findAll('.ranking li');
    expect(rows[1]!.text()).toContain('An');
    expect(rows[1]!.find('.tag.in').text()).toContain('Chơi lại');
    // Người chưa bấm KHÔNG gắn nhãn — không thì cả bảng đầy nhãn, đọc không ra ai
    expect(rows[0]!.find('.tag').exists()).toBe(false);
  });

  it('ai đã rời thì nhãn "Đã rời" cạnh tên, không lẫn với "Chơi lại" (chữ thống nhất 19.11.2026)', async () => {
    const { default: ResultDialog } = await import('@/components/ResultDialog.vue');
    const w = mount(ResultDialog, { props: { ...base, rematchState: { a: 'in', b: 'out' } } });
    const rows = w.findAll('.ranking li');
    expect(rows[0]!.find('.tag.in').text()).toContain('Chơi lại');
    expect(rows[1]!.find('.tag.out').text()).toContain('Đã rời');
    expect(rows[1]!.find('.tag.in').exists()).toBe(false);
  });

  it('không còn dòng thông báo "đang chờ" / "muốn chơi lại" dưới nút', async () => {
    const { default: ResultDialog } = await import('@/components/ResultDialog.vue');
    const w = mount(ResultDialog, { props: { ...base, rematchState: { a: 'in' } } });
    expect(w.text()).not.toContain('muốn chơi lại');
    expect(w.text()).not.toContain('Chờ');
  });

  it('đối phương rời hẳn thì không còn nút chơi lại', async () => {
    const { default: ResultDialog } = await import('@/components/ResultDialog.vue');
    const w = mount(ResultDialog, { props: { ...base, rematchBlocked: true } });
    expect(w.text()).toContain('đã rời phòng');
    const labels = w.findAll('button').map((b) => b.text());
    expect(labels.some((t) => t.includes('Chơi lại'))).toBe(false);
  });
});

describe('không bao giờ để vùng chính trắng xoá', () => {
  it('screen báo đang chơi mà không có ván thì tự về menu', async () => {
    await mountApp();
    await pickMode('Cổ điển');
    await start(8);
    expect(wrapper.findAll('.card').length).toBeGreaterThan(0);

    // Dựng đúng trạng thái bế tắc: đang ở màn chơi nhưng ván bị mất
    session(wrapper).game.value = null;
    await flush();
    await flush();

    const main = wrapper.find('main');
    expect(main.element.children.length, 'vùng chính KHÔNG được rỗng')
      .toBeGreaterThan(0);
    expect(main.text()).toContain('Bạn muốn chơi thế nào?');   // đã về menu
    expect(location.search).toBe('');                          // URL cũng lau sạch
  });
});

describe('vào online rồi về trang chủ', () => {
  it('không để lại trang trắng — lỗi từng phải F5 mới thoát', async () => {
    await mountApp();
    await click('Chơi online');
    await flush();
    expect(wrapper.text()).toContain('Chơi online');

    // Bấm logo về trang chủ
    await wrapper.find('[aria-label$="Về trang chủ"]').trigger('click');
    await flush();
    await vi.advanceTimersByTimeAsync(400);
    await flush();

    const main = wrapper.find('main');
    expect(main.element.children.length, 'vùng chính KHÔNG được rỗng').toBeGreaterThan(0);
    expect(main.text()).toContain('Bạn muốn chơi thế nào?');
  });
});
