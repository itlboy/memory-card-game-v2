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

describe('đấu với máy', () => {
  /** Vào ván đấu máy ở mức cho trước. */
  /** Tắt bot để tự ghép hết bàn: hai test điểm bên dưới kiểm LUẬT CỘNG ĐIỂM,
   *  nếu để bot cùng lật thì nó chen vào giữa hai cú bấm của một cặp và ván
   *  không bao giờ xong — test đỏ thất thường. Việc bot tự đi có test riêng. */
  async function muteBot(): Promise<void> {
    (wrapper.vm as unknown as { session: { setBot: (l: null) => void } }).session.setBot(null);
    // Bot vừa lật sai thì bàn đang KHOÁ chờ úp lại; bấm tiếp trong lúc đó là
    // engine bỏ nước, ghép hết bàn thành ghép được 0 cặp.
    await vi.advanceTimersByTimeAsync(1300);
    await flush();
  }

  async function startVsBot(level: string): Promise<void> {
    await click('Đấu với máy');
    await click(level);
    await start(4);   // 4 cặp — đủ ngắn để máy chơi xong trong test
  }

  it('ô đấu máy nằm ngay sau Chiến dịch và Chơi nhanh ở bước đầu', async () => {
    await mountApp();
    const tiles = wrapper.findAll('.step-body.home :is(.o-chien-dich, .o-vuong)');
    expect(tiles[0]!.text()).toContain('Chiến dịch');
    expect(tiles[1]!.text()).toContain('Chơi nhanh');
    expect(tiles[2]!.text()).toContain('Đấu với máy');
  });

  it('vào Đấu máy ngay sau Chiến dịch vẫn có nút quay lại', async () => {
    // Bản cũ chỉ đổi mode khỏi 'campaign' lúc CHỌN MỨC máy, nên ở bước chọn mức
    // đường đi vẫn là của Chiến dịch (không có 'bot') và nút quay lại biến mất.
    await mountApp();
    await pickMode('Chiến dịch');
    await click('Quay lại');
    await click('Đấu với máy');
    expect(wrapper.find('.wizard-head .back').exists(), 'bước chọn máy thiếu nút quay lại').toBe(true);
    await click('Quay lại');
    expect(wrapper.find('.step-body.home').exists()).toBe(true);
  });

  it('đấu máy MỘT MÀN: chọn máy không chuyển màn; lần sau vào lại thì máy + cỡ bàn ván trước chọn sẵn', async () => {
    await mountApp();
    await click('Đấu với máy');
    expect(wrapper.find('.step-body.nhanh .may-hang').exists()).toBe(true);
    await click(BOT_SPECS.hard.name);
    expect(wrapper.find('.may-hang').exists(), 'chọn máy KHÔNG được sang màn khác').toBe(true);
    expect(wrapper.find('.may-o[aria-checked="true"]').attributes('aria-label')).toContain(BOT_SPECS.hard.name);
    await start(4);
    expect(JSON.parse(localStorage.getItem('mm.v2')!).prefs.dauMay).toMatchObject({ bot: 'hard' });
    wrapper.unmount();
    // Ván vừa rồi để lại ?playing=1 + snapshot: dọn để mở lại ở trang chủ (như mở app lần sau)
    history.replaceState(null, '', location.pathname); sessionStorage.clear();
    await mountApp();
    await click('Đấu với máy');
    expect(wrapper.find('.may-o[aria-checked="true"]').attributes('aria-label')).toContain(BOT_SPECS.hard.name);
  });

  it('ván đấu máy có đúng hai người: người chơi và máy', async () => {
    await mountApp();
    await startVsBot(BOT_SPECS.hard.name);
    const names = wrapper.findAll('.card').length > 0
      ? (wrapper.vm as unknown as { session: { players: { value: { id: string }[] } } }).session.players.value
      : [];
    expect(names.map((p) => p.id).sort()).toEqual(['bot', 'p1']);
  });

  it('máy TỰ lật khi tới lượt nó — không cần người chơi bấm hộ', async () => {
    await mountApp();
    await startVsBot(BOT_SPECS.hard.name);
    await passCountdown();
    const s = (wrapper.vm as unknown as {
      session: { moves: { value: number }; current: { value: { id: string } | null } }
    }).session;
    // Máy đi trước thì nó phải tự đi; người đi trước thì lật hộ một nước cho tới lượt máy
    if (s.current.value?.id !== 'bot') {
      // Phải là hai lá LỆCH nhau: bấm hai lá bất kỳ có lúc trúng đúng một cặp,
      // ghép đúng thì người chơi GIỮ lượt, bot không bao giờ được đi và test đỏ
      // ngẫu nhiên (đã đỏ thật, ~1/15 bàn).
      const cards = session(wrapper).game.value!.cards.filter((c) => !c.blank);
      const a = cards[0]!;
      const b = cards.find((c) => c.pairId !== a.pairId)!;
      await wrapper.findAll('.card')[a.index]!.trigger('click');
      await wrapper.findAll('.card')[b.index]!.trigger('click');
      await vi.advanceTimersByTimeAsync(FLIP_BACK_MS + 200);
      await flush();
      expect(s.current.value?.id, 'lật lệch thì lượt phải sang máy').toBe('bot');
    }
    const before = s.moves.value;
    // Nhịp nghĩ là một KHOẢNG (Bot Pro tới 3,5s mỗi nước), nên phải chờ dư cho
    // hai nước lật, không thì test đỏ đúng lúc bot rút phải nhịp chậm.
    await vi.advanceTimersByTimeAsync(12_000);
    await flush();
    expect(s.moves.value, 'máy phải tự đi được ít nhất một nước').toBeGreaterThan(before);
  });

  it('mức Gà mờ CŨNG cộng điểm (15.12.2026, chủ dự án: "cứ chơi là có xu" — trước 0 xu)', async () => {
    await mountApp();
    await startVsBot(BOT_SPECS.easy.name);
    await passCountdown();
    const before = Number(JSON.parse(localStorage.getItem('mm.v2') ?? '{}').totalScore ?? 0);
    await muteBot();
    await winGame();
    const after = Number(JSON.parse(localStorage.getItem('mm.v2') ?? '{}').totalScore ?? 0);
    expect(wrapper.text(), 'ván phải thật sự kết thúc, nếu không phép so điểm vô nghĩa')
      .toContain('Chơi lại');
    // Ai đi trước ngẫu nhiên theo seed → điểm người có thể 0; phần cộng vào phải ĐÚNG điểm người (như mức Pro)
    const s = (wrapper.vm as unknown as { session: { summary: { value: { ranking: { id: string; score: number }[] } | null } } }).session.summary.value!;
    expect(after - before).toBe(s.ranking.find((r) => r.id !== 'bot')!.score);
  });

  it('mức Pro cộng ĐÚNG điểm của người, không cộng điểm của bot', async () => {
    await mountApp();
    await startVsBot(BOT_SPECS.hard.name);
    await passCountdown();
    await muteBot();
    const before = Number(JSON.parse(localStorage.getItem('mm.v2') ?? '{}').totalScore ?? 0);
    await winGame();
    const s = (wrapper.vm as unknown as {
      session: { summary: { value: { ranking: { id: string; score: number }[] } | null } }
    }).session.summary.value!;
    // Ai đi trước là ngẫu nhiên theo seed, nên điểm người có thể là 0 — điều
    // phải đúng là phần CỘNG VÀO khớp điểm người, và không bao giờ là điểm bot.
    const mine = s.ranking.find((r) => r.id !== 'bot')!.score;
    const after = Number(JSON.parse(localStorage.getItem('mm.v2') ?? '{}').totalScore ?? 0);
    expect(after - before).toBe(mine);
  });
});

describe('lượt của bot thì người chơi bị chặn', () => {
  it('bấm thẻ trong lượt máy KHÔNG tính — nếu tính thì người tự mở thẻ cho máy ăn', async () => {
    await mountApp();
    await click('Đấu với máy');
    await click(BOT_SPECS.insane.name);
    await chonBan(8);
    await xongTuyChon();
    await passCountdown();

    // ĐẶT lượt về máy thay vì chơi cho tới lượt máy: nhờ vào nhịp đi của bot là
    // test phụ thuộc thời gian, đổi tham số trí nhớ của bot là đỏ oan (đã đỏ
    // đúng như thế khi nửa đời ký ức tăng lên).
    //
    // Và ĐỌC THẲNG ENGINE, không qua computed: đặt turnIndex không kích `rev`
    // nên computed của Vue còn giữ giá trị cũ — cũng đã đỏ oan vì chuyện này.
    const g = session(wrapper).game.value! as unknown as {
      players: { id: string }[]; turnIndex: number; moves: number;
      current: { id: string };
    };
    g.turnIndex = g.players.findIndex((p) => p.id === 'bot');
    expect(g.current.id, 'phải đang là lượt máy mới kiểm được').toBe('bot');

    const before = g.moves;
    await wrapper.findAll('.card')[0]!.trigger('click');
    await wrapper.findAll('.card')[1]!.trigger('click');
    await flush();
    expect(g.moves, 'nước bấm trong lượt máy phải bị bỏ').toBe(before);
  });
});

describe('không lộ nội dung thẻ đang úp', () => {
  it('vào ván xong, thẻ úp KHÔNG chạy animation lật — keyframe lật-xuống mở ở mặt trước', async () => {
    await mountApp();
    await pickMode('Cổ điển');
    await start();
    // Qua hết cửa sổ chia bài rồi mới xét: lúc này lá úp phải "im", nếu có
    // class lắc thì nó bắt đầu ở rotateY(180deg) — mặt trước quay ra ngoài.
    await vi.advanceTimersByTimeAsync(1500);
    await flush();
    const down = wrapper.findAll('.card:not(.up):not(.done)');
    expect(down.length).toBeGreaterThan(0);
    for (const c of down) {
      expect(c.classes(), 'thẻ úp không được lắc khi chưa từng bị lật').not.toContain('wob-down');
    }
  });

  it('lật lên rồi úp lại thì MỚI lắc', async () => {
    await mountApp();
    await pickMode('Cổ điển');
    await start();
    await vi.advanceTimersByTimeAsync(1500);
    await flush();
    const cards = session(wrapper).game.value!.cards.filter((c) => !c.blank);
    const tiles = () => wrapper.findAll('.card');
    await tiles()[cards[0]!.index]!.trigger('click');
    await flush();
    expect(tiles()[cards[0]!.index]!.classes()).toContain('wob-up');
  });
});

describe('mở khoá cấp sau', () => {

  it('THUA bot thì KHÔNG mở cấp — không thì cứ để bot siêu đẳng phá là mở hết', async () => {
    localStorage.removeItem('mm.v2');
    await mountApp();
    await click('Đấu với máy');
    await click(BOT_SPECS.hard.name);
    await chonBan(1);
    await xongTuyChon();
    await passCountdown();
    await muteBotOf(wrapper);
    // Bơm điểm cho bot để nó dẫn đầu lúc kết ván: mô phỏng đúng tình huống
    // "để bot phá bàn" mà không phải điều khiển được lượt của nó trong test.
    const g = session(wrapper).game.value! as unknown as { players: { id: string; score: number }[] };
    g.players.find((p) => p.id === 'bot')!.score = 99_999;
    await winGame();
    const champ = (wrapper.vm as unknown as {
      session: { summary: { value: { ranking: { id: string }[] } | null } }
    }).session.summary.value?.ranking[0];
    expect(champ?.id, 'bot phải dẫn đầu để phép kiểm có nghĩa').toBe('bot');
    expect(localStorage.getItem('mm.v2') ?? '', 'thua bot thì KHÔNG được mở cấp')
      .not.toContain('"classic:1"');
    // Nút "Cấp tiếp theo" vẫn bấm được: đấu bot MỞ SẴN hết cấp (thang cấp chỉ
    // dành cho chơi một mình). Điều phải đúng là THANG CẤP của chơi đơn không bị
    // ghi thêm — tức không thể để bot phá bàn rồi mở cấp cho chế độ một mình.
    const next = wrapper.findAll('[role="dialog"] button')
      .find((b) => b.text().includes('Cấp tiếp theo'));
    expect(next, 'nút cấp sau phải vẫn hiện').toBeTruthy();
    expect(next!.attributes('disabled'), 'đấu bot thì đi tiếp được, thắng hay thua').toBeUndefined();
    expect(wrapper.text()).toContain('Chơi lại');
  });

  it('THẮNG ván đấu máy thì mở cấp sau — không thì ai chỉ đấu bot sẽ mắc mãi ở cấp 1', async () => {
    localStorage.removeItem('mm.v2');   // bắt đầu sạch: chỉ cấp 1 được mở
    await mountApp();
    await click('Đấu với máy');
    await click(BOT_SPECS.hard.name);
    await chonBan(1);
    await xongTuyChon();
    await passCountdown();
    await muteBotOf(wrapper);
    // Ép lượt về NGƯỜI trước khi ghép: ghép đúng thì giữ lượt, nên ai đang tới
    // lượt sẽ ăn trọn bàn. Bot đi trước là bot thắng và test kiểm sai thứ.
    forceHumanTurn(wrapper);
    await winGame();
    expect(localStorage.getItem('mm.v2')).toContain('"classic:1"');
    expect(wrapper.text(), 'thắng thì phải có nút sang cấp sau').toContain('Cấp tiếp theo');

    // Và thang cấp của CHƠI MỘT MÌNH cũng được mở theo (thắng bot là bằng chứng
    // đã chơi được cấp này)
    await wrapper.find('[aria-label$="Về trang chủ"]').trigger('click');
    await flush();
    await click('Chơi nhanh'); await click('1 người chơi');
    // Thang cấp của chơi đơn không còn khoá gì (chọn thẳng số thẻ), nên thứ
    // phải đúng chỉ là TIẾN ĐỘ đã được ghi — kiểm ở dòng `classic:1` phía trên.
    expect(wrapper.findAll('.keo-o').length).toBe(BOARD_SIZES.length);   // dải kéo ngang: đủ 12 cỡ
    expect(wrapper.findAll('.keo-o[disabled]').length).toBe(0);
  });
});

/** Đưa lượt về người chơi (id 'p1'). */
function forceHumanTurn(w: VueWrapper): void {
  const g = (w.vm as unknown as {
    session: { game: { value: { players: { id: string }[]; turnIndex: number } | null } }
  }).session.game.value!;
  g.turnIndex = g.players.findIndex((p) => p.id !== 'bot');
}

/** Tắt bot rồi chờ hết khoá bàn — dùng lại ở nhiều describe. */
async function muteBotOf(w: VueWrapper): Promise<void> {
  (w.vm as unknown as { session: { setBot: (l: null) => void } }).session.setBot(null);
  await vi.advanceTimersByTimeAsync(1300);
  await flush();
}

describe('hover không được làm lộ bài', () => {
  it('nhịp lắc lúc hover nằm ở lớp NGOÀI, không ghi đè animation lật của .inner', () => {
    // Lộ bài xảy ra khi hover và animation lật ở CÙNG một phần tử: rời chuột
    // là `flip-down` chạy lại từ khung đầu — mà khung đầu là rotateY(180deg),
    // mặt trước quay ra ngoài (đo được -180° trên trình duyệt thật).
    const css = readFileSync(resolve(process.cwd(), 'src/components/CardTile.vue'), 'utf8');
    const hoverRules = css.split('\n').filter((l) => l.includes(':hover') && l.includes('.inner'));
    for (const r of hoverRules) {
      expect(r, `rule hover không được đụng animation của .inner: ${r}`).not.toMatch(/animation/);
    }
    /*
     * HOVER LÀ PHÓNG TO BẰNG TRANSITION, KHÔNG PHẢI ANIMATION.
     *
     * Animation không cắt giữa nhịp cho êm được — bản cũ phải để nó chạy hết
     * 1,4 giây, nên rời chuột rồi lá vẫn to thêm hơn một giây (đã bị phản ánh).
     * Transition nội suy từ cỡ ĐANG CÓ nên rời chuột là thu về ngay.
     */
    const khoi = /\.card\.wob-hover \{([^}]*)\}/.exec(css)![1];
    expect(khoi, 'quay lại animation là rời chuột không thu về ngay được')
      .not.toContain('animation');
    expect(khoi).toMatch(/scale\(1\.0[3-7]\)/);
    expect(khoi, 'đổi sang phóng to rồi thì bỏ hẳn nhấc lên').not.toContain('translateY');
    const z = Number(/z-index:\s*(\d+)/.exec(khoi)![1]);
    expect(z, 'lá phóng to bị lá kế bên cắt mép').toBeGreaterThan(0);
    expect(z, 'chờm lên thẻ Tráo đổi đang bay').toBeLessThan(6);
    expect(khoi, 'nhịp vào phải nhanh').toMatch(/transition-duration:\s*0?\.2[0-9]s/);
    const ra = /\.card\.settled \{ transition: transform ([\d.]+)s/.exec(css);
    expect(ra, 'thiếu transition ở .card.settled thì không có nhịp thu về').not.toBeNull();
    expect(Number(ra![1]), 'nhịp thu về là 1 giây').toBeCloseTo(1, 1);
    const vue = readFileSync(resolve(process.cwd(), 'src/components/CardTile.vue'), 'utf8');
    expect(vue, 'thiếu pointerleave là lá không bao giờ thu về khi rời chuột')
      .toContain('@pointerleave="onLeave"');
  });
});

describe('nhịp lắc không được nháy', () => {
  it('không animation nào của thẻ gắn vào selector :hover — rời chuột là cắt giữa nhịp', () => {
    const css = readFileSync(resolve(process.cwd(), 'src/components/CardTile.vue'), 'utf8');
    // Lấy phần <style>
    const style = css.slice(css.indexOf('<style'));
    // Chỉ xét animation làm ĐỔI CHỖ/HÌNH của thẻ (trên .card hoặc .inner). Hiệu
    // ứng trang trí trên ::after (vệt sáng lướt) bị cắt cũng không sao: nó chạy
    // ra ngoài mép thẻ nên cắt giữa nhịp là biến mất, không nhảy về chỗ khác.
    for (const line of style.split('\n')) {
      if (!line.includes(':hover') || !/animation:\s*(?!none)/.test(line)) continue;
      const target = line.split('{')[0] ?? '';
      if (target.includes('::after') || target.includes('::before')) continue;
      throw new Error(`animation gắn vào :hover sẽ bị cắt giữa nhịp khi rời chuột: ${line.trim()}`);
    }
    // Nhịp hover phải do class JS gắn
    expect(style, 'hover phải là transition, không phải animation')
      .toMatch(/\.card\.wob-hover \{[^}]*transform: perspective\(700px\) scale/);
    // Và khai báo `deal` phải được TẮT sau khi chạy xong, không thì hết nhịp
    // hover là deal chạy lại từ đầu (đo được cú nhảy 29°).
    expect(style).toContain('.card.settled { animation: none; }');
  });
});

describe('đếm ngược vào ván', () => {
  it('dài đúng ROOM_LIMITS.countdownLocalMs (3 giây; online countdownMs 5 giây), và client-server đọc CHUNG con số', async () => {
    await mountApp();
    await pickMode('Chớp nhoáng');
    await start();
    const s = (wrapper.vm as unknown as {
      session: { countdownLeft: { value: number | null } }
    }).session;
    expect(s.countdownLeft.value).toBe(Math.ceil(ROOM_LIMITS.countdownLocalMs / 1000));

    // Chưa hết hạn thì vẫn còn đếm
    await vi.advanceTimersByTimeAsync(ROOM_LIMITS.countdownLocalMs - 400);
    await flush();
    expect(s.countdownLeft.value).not.toBeNull();

    // Qua hạn thì vào ván
    await vi.advanceTimersByTimeAsync(700);
    await flush();
    expect(s.countdownLeft.value).toBeNull();
  });

  it('KHÔNG còn tiếng chia bài — nó gây khó chịu, đã bỏ', () => {
    expect((sfx as unknown as Record<string, unknown>).deal).toBeUndefined();
  });
});

describe('bản đồ cấp hiện số thẻ', () => {
  // Bản đồ cấp nay CHỈ còn ở Chiến dịch: các chế độ khác chọn thẳng số thẻ.
  it('cấp ĐÃ QUA vẫn hiện số thẻ — đó là thông tin để chọn cấp', async () => {
    // Qua cấp 1 và 2, mở tới cấp 3
    localStorage.setItem('mm.v2', JSON.stringify({
      levels: { 'campaign:1': { stars: 3, score: 900 }, 'campaign:2': { stars: 1, score: 100 } }
    }));
    await mountApp();
    await pickMode('Chiến dịch');
    const nodes = wrapper.findAll('.node');
    expect(nodes.length).toBeGreaterThan(3);
    // Trước đây số thẻ nằm trong nhánh v-else của phần sao, nên ô đã qua chỉ
    // hiện sao và MẤT số thẻ.
    for (const n of nodes.slice(0, 3)) {
      expect(n.text(), `ô "${n.text()}" phải ghi số thẻ`).toMatch(/\d+ thẻ/);
    }
    expect(nodes[0]!.classes(), 'ô cấp 1 phải là ô đã qua').toContain('cleared');
    expect(nodes[0]!.text()).toMatch(/\d+ thẻ/);
  });

  it('ô KHOÁ cũng ghi số thẻ, để người chơi biết phía trước là gì', async () => {
    localStorage.removeItem('mm.v2');
    await mountApp();
    await pickMode('Chiến dịch');
    const locked = wrapper.findAll('.node.locked');
    expect(locked.length).toBeGreaterThan(0);
    expect(locked[0]!.text()).toMatch(/\d+ thẻ/);
  });
});

describe('bố cục nút ở màn kết quả', () => {
  /** Ba nút ĐIỀU HƯỚNG, đúng thứ tự: chơi lại · cấp tiếp theo · về menu.
   *  Bỏ nút "Chinh phục" của dòng gợi ý danh hiệu — nó là lời mời, không phải lối đi. */
  const labels = (): string[] => wrapper.findAll('[role="dialog"] button:not(.di):not(.nut-lcs)')
    .map((b) => b.text()).filter((t) => t.length > 0);

  it('thắng: hàng trên là "Chơi lại cấp này" rồi "Cấp tiếp theo", "Đổi bàn" ở dưới', async () => {
    await mountApp();
    await pickMode('Cổ điển');
    await start();
    await winGame();
    const l = labels();
    expect(l[0]).toContain('Chơi lại cấp này');
    expect(l[1]).toContain('Cấp tiếp theo');
    expect(l[2]).toContain('Đổi bàn');
    // Cả hai nút hàng trên đều bấm được, và cùng là nút nổi bật
    const btns = wrapper.findAll('[role="dialog"] .row button');
    expect(btns).toHaveLength(2);
    for (const b of btns) {
      expect(b.classes()).toContain('btn-primary');
      expect(b.attributes('disabled')).toBeUndefined();
    }
  });

  it('THUA: bố cục y nguyên, chỉ nút cấp sau bị tắt', async () => {
    localStorage.removeItem('mm.v2');
    await mountApp();
    await pickMode('Đua thời gian');
    await start(1);
    // Hết giờ mà chưa ghép xong → thua
    await vi.advanceTimersByTimeAsync(120_000);
    await flush();
    await vi.advanceTimersByTimeAsync(1500);
    await flush();
    expect(wrapper.text()).toContain('Hết thời gian');
    const l = labels();
    expect(l[0]).toContain('Chơi lại');
    expect(l[1]).toContain('Cấp tiếp theo');
    expect(l[2]).toContain('Đổi bàn');
    const next = wrapper.findAll('[role="dialog"] .row button')[1]!;
    expect(next.attributes('disabled'), 'thua thì cấp sau phải tắt').toBeDefined();
  });
});

describe('màn đếm ngược cân giữa màn hình', () => {
  it('overlay đếm ngược dùng position: fixed, không phải absolute trong bàn thẻ', () => {
    // absolute trong .board-wrap thì cụm cân giữa BÀN, mà bàn bắt đầu dưới HUD
    // nên tâm nó thấp hơn tâm màn hình (đo được 63px trên iPhone 13) — đọc ra
    // thành lệch xuống dưới, rõ nhất trên máy màn ngắn.
    // Online: đếm ngược ở DemNguocPhu (KhungOnline dùng chung, 28.11.2026)
    for (const [file, sel] of [['GameScreen.vue', '.countdown {'], ['DemNguocPhu.vue', '.dem-phu {']] as const) {
      const css = readFileSync(resolve(process.cwd(), `src/components/${file}`), 'utf8');
      const block = css.slice(css.indexOf(sel));
      const rule = block.slice(0, block.indexOf('}'));
      expect(rule, `${file}: overlay phải fixed`).toContain('position: fixed');
      expect(rule, `${file}: phải phủ trọn màn hình`).toContain('inset: 0');
    }
  });

  it('có số đếm và tên người đi đầu, số ở trên tên ở dưới', async () => {
    await mountApp();
    await pickMode('Chớp nhoáng');
    await start();
    const cd = wrapper.find('.countdown');
    expect(cd.exists()).toBe(true);
    // Kiểu C (BaoVaoTran, 05.12.2026): số to ở trên, ô vàng báo ở dưới
    const kids = cd.find('.bvt').element.children;
    expect(kids[0]!.className, 'con đầu là số đếm').toContain('so');
    expect(kids[1]!.className, 'con thứ hai là dòng báo').toContain('bang');
  });
});

describe('không ô nào bị dính viền "đang chọn"', () => {
  it('bước bấm-là-đi: lựa chọn lần trước KHÔNG làm ô sáng viền lúc vừa vào', async () => {
    // Đi một vòng để lựa chọn được nhớ vào prefs
    await mountApp();
    await click('Chơi nhanh'); await click('1 người chơi');
    await flush();
    // Về trang chủ rồi vào lại bước đầu
    await wrapper.find('[aria-label$="Về trang chủ"]').trigger('click');
    await flush();
    for (const tile of wrapper.findAll('.step-body .option')) {
      expect(tile.attributes('aria-pressed'), `ô "${tile.text().slice(0, 14)}" không được mang aria-pressed`)
        .toBeUndefined();
    }
  });

  it('bước có trạng thái thật (theme) VẪN đánh dấu ô đang chọn', async () => {
    await mountApp();
    await pickMode('Cổ điển');
    await chonBan(1);
    const checked = wrapper.findAll('.step-body [aria-checked="true"]');
    expect(checked.length, 'theme là chọn nhiều, phải đánh dấu ô đang bật').toBeGreaterThan(0);
  });
});

describe('emoji lúc chat to gấp đôi nút bấm', () => {
  it('emoji người kia gửi lớn hơn hẳn nút gửi, và có TÊN người gửi kèm dưới', () => {
    // Thanh gửi ở EmojiBar.vue, emoji người kia gửi ở EmojiBlast.vue — đọc cả hai
    const css = ['EmojiBar.vue', 'EmojiBlast.vue']
      .map((f) => readFileSync(resolve(process.cwd(), `src/components/${f}`), 'utf8'))
      .join('\n');
    const px = (sel: string): number => {
      const at = css.indexOf(sel);
      expect(at, `không thấy rule ${sel}`).toBeGreaterThan(-1);
      const rule = css.slice(at, css.indexOf('}', at));
      const m = /font-size:[^;]*?(\d+)px/.exec(rule);
      expect(m, `rule ${sel} phải có font-size theo px`).toBeTruthy();
      return Number(m![1]);
    };
    // Neo vào ĐẦU DÒNG: '.emoji {' còn khớp cả trong '.emoji-bar.spent .emoji {'
    // Bong bóng emoji (09.11.2026): emoji trong bong bóng to gấp đôi nút gửi
    expect(px('\n.e {')).toBeGreaterThanOrEqual(px('\n.emoji {') * 2);
    // MỖI NGƯỜI MỘT BONG BÓNG — key theo người gửi, không phải một emoji chung cho cả phòng
    expect(css).toContain(':key="b.from"');
    // Không neo được thì vẫn có TÊN người gửi
    expect(css).toContain('class="ai"');
  });
});


describe('hai thông báo cùng lúc thì không đè nhau', () => {
  it('cái tới SAU nằm tầng trên; một mình thì về tầng dưới', async () => {
    await mountApp();
    await pickMode('Chớp nhoáng');
    await start(4);
    await passCountdown();
    await flush();

    // Chớp nhoáng: đang hé mở cả bàn → có toast, chưa có banner chuyển lượt
    const toast = wrapper.find('.notice-bar .bgn');   // ô "Ghi nhớ!" (BaoGhiNho)
    expect(toast.exists()).toBe(true);
    expect(toast.classes(), 'một mình thì KHÔNG nâng tầng').not.toContain('raised');
  });

  it('màn chơi đơn có tầng trên cho thông báo tới trước', () => {
    // Chỉ màn chơi đơn cần: bên online, emoji đã teleport ra body nên nó không
    // nằm chung dải với thông báo chuyển lượt nữa.
    const css = readFileSync(resolve(process.cwd(), 'src/components/GameScreen.vue'), 'utf8');
    expect(css).toContain('.notice-bar > .raised');
  });
});

describe('ngoài Chiến dịch: chọn SỐ THẺ, không khoá gì', () => {
  /** Ô cỡ bàn còn bấm được (chỉ bị chặn khi bộ theme thiếu biểu tượng). */
  const oMo = (): number => wrapper.findAll('.keo-o:not([disabled])').length;
  const oTatCa = (): number => wrapper.findAll('.keo-o').length;

  it('chơi một mình: KHÔNG còn thang cấp — mọi cỡ bàn chọn được ngay từ đầu', async () => {
    localStorage.removeItem('mm.v2');
    await mountApp();
    await pickMode('Cổ điển');
    expect(wrapper.findAll('.node').length, 'không còn bản đồ cấp ở chế độ thường').toBe(0);
    // Không còn ô nào bị KHOÁ theo tiến độ. Ô duy nhất có thể bấm không được là
    // ô mà bộ theme đang mở chưa đủ biểu tượng — lý do khác hẳn, và có ghi rõ
    // trên ô.
    expect(oTatCa()).toBe(BOARD_SIZES.length);
    // Ô khoá duy nhất có thể có: bộ thẻ đang mở chưa đủ biểu tượng cho cỡ đó (luôn là các cỡ LỚN nhất)
    const khoa = wrapper.findAll('.keo-o').map((o) => o.attributes('disabled') !== undefined);
    expect(khoa.indexOf(true) === -1 || khoa.slice(khoa.indexOf(true)).every(Boolean)).toBe(true);
  });

  it('nhiều người cùng máy: cũng là lưới số thẻ', async () => {
    localStorage.removeItem('mm.v2');
    await mountApp();
    await click('Chơi nhanh');
    await click('2 người chơi');
    expect(oMo(), 'mọi cỡ bàn phải mở').toBeGreaterThanOrEqual(oTatCa() - 1);
  });

  it('đấu máy: cũng là lưới số thẻ', async () => {
    localStorage.removeItem('mm.v2');
    await mountApp();
    await click('Đấu với máy');
    await click(BOT_SPECS.hard.name);
    expect(oMo()).toBeGreaterThanOrEqual(oTatCa() - 1);
  });

  it('Chiến dịch VẪN giữ bản đồ cấp — ở đó cấp mới là độ khó thật', async () => {
    localStorage.removeItem('mm.v2');
    await mountApp();
    await pickMode('Chiến dịch');
    expect(wrapper.findAll('.node').length).toBeGreaterThan(1);
    expect(wrapper.findAll('.size-grid').length).toBe(0);
  });
});

describe('phiên bản ở cuối bảng Luật chơi', () => {
  it('hiện số phiên bản, ngày giờ build và tuổi bản build', async () => {
    await mountApp();
    await wrapper.find('[aria-label="Menu"]').trigger('click');
    await flush();
    await wrapper.find('[aria-label="Luật chơi"]').trigger('click');
    await flush();
    const box = wrapper.find('.build');
    expect(box.exists(), 'phải có chân trang phiên bản').toBe(true);
    expect(box.text()).toMatch(/^v\d+\.\d+\.\d+/);        // v1.1.0
    expect(box.text()).toMatch(/\d{2}\/\d{2}\/\d{4}/);     // 25/08/2026
    expect(box.text()).toMatch(/(trước|vừa xong)/);        // tuổi bản build
  });

  /*
   * Chỉ kiểm ĐƯỜNG DÂY: bảng luật có gọi hàm đổi tuổi build thành chữ. Luật của
   * hàm (giữ hai đơn vị, không in số 0) được kiểm tất định ở build-age.test.ts.
   *
   * Bản cũ của test này soi thẳng chuỗi và đòi "không có 0 phút" trong khi hàm
   * lúc đó chỉ cắt số 0 ở đầu — nên nó ĐỎ đúng vào phút thứ 0 của mỗi giờ, tức
   * thất thường theo giờ chạy CI. Test không được phụ thuộc lúc nó chạy.
   */
  it('tuổi bản build hiện theo đơn vị thời gian, không in số 0', async () => {
    await mountApp();
    await wrapper.find('[aria-label="Menu"]').trigger('click');
    await flush();
    await wrapper.find('[aria-label="Luật chơi"]').trigger('click');
    await flush();
    const txt = wrapper.find('.build').text();
    expect(txt).toMatch(/\d+ (ngày|giờ|phút|giây) trước|vừa xong/);
    expect(txt).not.toMatch(/\b0 (ngày|giờ|phút|giây)/);
  });
});

/*
 * "GIẬT GIẬT KHI MỞ LÁ BÀI" ở phòng online — đã đo được với trễ 87ms/chiều
 * (ping 175ms): lá đang ở 80,2° thì nhảy thẳng lên 180° trong MỘT frame (96,2°).
 *
 * Gốc: cả `flip-up` (0% = rotateY(0)) và `shake` (mọi keyframe = rotateY(180deg))
 * đều là animation với góc TUYỆT ĐỐI. Ở online, lá dừng ở 90° chờ server; khi câu
 * trả lời về thì `pending` tắt và `faceUp` bật TRONG CÙNG MỘT NHỊP, animation
 * chiếm quyền giữa lúc transition đang chạy và lá nhảy phắt về góc mở đầu của
 * keyframe. Chơi đơn không có đường này nên không bao giờ thấy.
 *
 * Test đọc nguồn vì đây là luật CSS + thứ tự nhịp Vue: dựng lại cảnh này trong
 * jsdom thì không có layout, không có transition, không đo được góc nào.
 */
/*
 * Trong một dãy CHỌN-MỘT, mục đang chọn luôn phải trông như đang chọn — kể cả
 * mức tắt ("Vô hạn" / "Không"), vốn là nút ĐẦU TIÊN của mọi hàng.
 *
 * Lỗi đã bị phản ánh thật: mức tắt trước đây chỉ đổi viền cho "đỡ ồn", nên khi
 * bàn để mặc định thì bốn hàng đầu đều trông như CHƯA CHỌN GÌ — người chơi
 * không đọc ra được là mình đang tắt hay là nút bị hỏng.
 */
describe('bảng tuỳ chọn: hàng nào cũng có đúng một nút đang chọn', () => {
  it('kể cả khi mức đang chọn là mức tắt (nút đầu hàng)', async () => {
    await mountApp();
    await click('Chơi nhanh'); await click('1 người chơi');
    await chonBan(1);
    await moLuatBan();
    // Đưa MỌI hàng về mức tắt — đây là cảnh dễ trông thành "không chọn gì nhất"
    for (const hang of ['Thời gian', 'Số mạng', 'Xem trước', 'Xáo thẻ', 'Thẻ đặc biệt']) {
      const row = wrapper.findAll('.opt-row').find((r) => r.find('.opt-name').text() === hang)!;
      const tat = row.findAll('.seg-btn')[0]!;          // nút đầu = mức tắt
      await tat.trigger('click');
      await flush();
      const sang = row.findAll('.seg-btn').filter((b) => b.attributes('aria-pressed') === 'true');
      expect(sang, `hàng "${hang}" phải có ĐÚNG MỘT nút đang chọn`).toHaveLength(1);
      expect(sang[0]!.text(), `hàng "${hang}": nút đang chọn phải là nút vừa bấm`).toBe(tat.text());
    }
    // Và không nút nào mang class riêng làm nó nhạt đi so với các mức khác
    const src = readFileSync(resolve(process.cwd(), 'src/components/MenuScreen.vue'), 'utf8');
    expect(src, 'mức tắt không được có luật CSS riêng làm nó trông như chưa chọn')
      .not.toMatch(/\.seg-btn\.zero\[aria-pressed/);
  });
});

describe('lật thẻ online không được nhảy góc', () => {
  const src = readFileSync(resolve(process.cwd(), 'src/components/CardTile.vue'), 'utf8');

  it('có nhớ trạng thái vừa-chờ-server, vì pending và faceUp đổi cùng một nhịp', () => {
    // Đọc props.pending trong watcher của faceUp thì nó ĐÃ là false — cái guard
    // `if (props.pending) return` một mình không bao giờ bắt được đường online.
    expect(src).toMatch(/const daCho = ref\(false\)/);
    expect(src).toMatch(/watch\(\(\) => props\.pending/);
  });

  it('lắc sau khi chờ server phải bắt đầu ĐÚNG ở 180 độ (wob-tail), không phải 0', () => {
    // '@keyframes wob-tail {' có dấu ngoặc: chuỗi không ngoặc còn khớp cả chú
    // thích ở đầu file, cắt từ đó ra thì đọc phải comment thay vì keyframes.
    const at = src.indexOf('@keyframes wob-tail {');
    expect(at, 'thiếu keyframes wob-tail').toBeGreaterThan(-1);
    const kf = src.slice(at, src.indexOf('}\n', src.indexOf('100%', at)));
    expect(kf, 'wob-tail phải mở màn ở 180deg').toMatch(/0%\s*\{\s*transform: rotateY\(180deg\)/);
    // flip-up thì ngược lại: nó mở màn ở 0 độ, nên KHÔNG được dùng cho đường online
    const up = src.slice(src.indexOf('@keyframes flip-up'));
    expect(up.slice(0, 120)).toMatch(/0%\s*\{\s*transform: rotateY\(0\)/);
  });

  it('lắc "ghép sai" đi qua lacSai, không gắn thẳng prop wrong', () => {
    // shake ép rotateY(180deg) ở mọi keyframe: gắn lúc lá còn ở 90° là lá nhảy
    // phắt lên 180 và cú lật biến mất.
    expect(src).toMatch(/wrong: lacSai/);
    expect(src, 'shake vẫn phải cùng trục rotateY với cú lật').toMatch(
      /@keyframes shake[\s\S]{0,200}rotateY\(180deg\)/
    );
  });

  it('mốc hoãn lắc bằng đúng transition-duration của .inner', () => {
    const flipMs = Number(/const FLIP_MS = (\d+)/.exec(src)![1]);
    const trans = /transition: transform \.(\d+)s/.exec(src)![1];
    expect(flipMs, `FLIP_MS phải bằng transition .${trans}s`).toBe(Number(trans) * 10);
  });
});

describe('máy chơi cùng ván nhiều người (14.11.2026)', () => {
  type S = { session: { players: { value: { id: string; name: string }[] }; bots: { value: Record<string, string> };
    botTurnNow: { value: boolean }; game: { value: { finished: boolean; current: { id: string } } | null } } };
  const s = (): S['session'] => (wrapper.vm as unknown as S).session;

  async function vaoBan3(mayO: number[]): Promise<void> {
    await mountApp();
    await click('Chơi nhanh');
    await click('3 người chơi');
    await moTen();                  // bước phụ "Tên": chọn người/máy từng chỗ
    const dong = wrapper.findAll('.name-row');
    expect(dong.length).toBe(3);
    expect(dong[0]!.find('.loai').exists(), 'dòng 1 luôn là người, không có công tắc').toBe(false);
    for (const i of mayO) {
      const nut = dong[i]!.findAll('.loai button').find((b) => b.text() === 'Máy')!;
      await nut.trigger('click');
      await flush();
    }
    await click('Tiếp tục');
    await start(4);
  }

  it('1 người + 2 máy: mã bot, bot2; mỗi máy mức riêng (mặc định Gà cứng)', async () => {
    await vaoBan3([1, 2]);
    expect(s().players.value.map((p) => p.id).sort()).toEqual(['bot', 'bot2', 'p1']);
    expect(s().bots.value).toEqual({ bot: 'normal', bot2: 'normal' });
  });

  it('đổi mức một máy qua bảng chọn mức', async () => {
    await mountApp();
    await click('Chơi nhanh');
    await click('3 người chơi');
    await moTen();                  // bước phụ "Tên": chọn người/máy từng chỗ
    const dong = () => wrapper.findAll('.name-row');
    await dong()[2]!.findAll('.loai button').find((b) => b.text() === 'Máy')!.trigger('click');
    await flush();
    await dong()[2]!.find('.may-ten').trigger('click');
    await flush();
    await wrapper.findAll('.muc-bang .option').find((b) => b.text().includes(BOT_SPECS.divine.name.replace('Bot ', '')))!.trigger('click');
    await flush();
    expect(wrapper.find('.muc-bang').exists(), 'chọn xong là đóng bảng').toBe(false);
    await click('Tiếp tục');
    await start(4);
    expect(s().bots.value).toEqual({ bot: 'divine' });
    // Máy ở chỗ 3 nhưng là máy ĐẦU tiên → mã 'bot'; người chỗ 2 vẫn là p2
    expect(s().players.value.map((p) => p.id).sort()).toEqual(['bot', 'p1', 'p2']);
  });

  it('máy tự đi; tới lượt máy thì người bị chặn; ván chạy tới hết', async () => {
    await vaoBan3([1, 2]);
    await passCountdown();
    for (let k = 0; k < 200 && !s().game.value!.finished; k++) {
      const g = s().game.value!;
      if (!g.current.id.startsWith('bot')) {
        // Người: lật hai lá lệch để nhường lượt
        const cards = session(wrapper).game.value!.cards.filter((c) => !c.blank);
        const a = cards.find((c) => !wrapper.findAll('.card')[c.index]!.classes().some((x) => /matched|up/.test(x)))!;
        const b = cards.find((c) => c.index !== a.index && c.pairId !== a.pairId
          && !wrapper.findAll('.card')[c.index]!.classes().some((x) => /matched|up/.test(x)));
        await wrapper.findAll('.card')[a.index]!.trigger('click');
        if (b) await wrapper.findAll('.card')[b.index]!.trigger('click');
      } else {
        expect(s().botTurnNow.value).toBe(true);
      }
      await vi.advanceTimersByTimeAsync(1500);
      await flush();
    }
    expect(s().game.value!.finished, 'ván 1 người + 2 máy phải chạy tới hết').toBe(true);
  });
});
