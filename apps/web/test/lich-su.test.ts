import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { effectScope, nextTick, ref } from 'vue';
import { CUA_SO_MS, TRAN_GHI, _datLaiLichSu, datBaoLichSu, ghiLichSu } from '@/lib/lich-su';
import { ghiUrl } from '@/lib/appUrl';
import { _resetBackGuard, useBackCloser } from '@/composables/useBackGuard';

/**
 * GHI LỊCH SỬ CÓ HẠN MỨC (02.12.2026 — lần thứ hai app tự lùi gói sau cập nhật: Safari ném "history.pushState()/replaceState()
 * more than 100 times per 10 seconds" khi một vòng watcher ghi lịch sử liên tục → app đứng → OTA lùi về bản cũ).
 * Canh: vòng lặp nào cũng KHÔNG được chạm giới hạn của Safari, và trình duyệt có ném lỗi thì app không văng.
 */
const doc = (p: string): string => readFileSync(join(process.cwd(), 'src', p), 'utf8');

let push: ReturnType<typeof vi.spyOn>;
let replace: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  _datLaiLichSu();
  _resetBackGuard();
  history.replaceState(null, '', '/');
  push = vi.spyOn(history, 'pushState');
  replace = vi.spyOn(history, 'replaceState');
});
afterEach(() => { vi.restoreAllMocks(); vi.useRealTimers(); });

describe('lib/lich-su.ts — cửa ghi lịch sử', () => {
  it('ghi trùng địa chỉ + state đang có thì bỏ qua (vòng "ghi cùng một URL" vô hại)', () => {
    expect(ghiLichSu('replace', history.state, '/?a=1')).toBe(true);
    for (let i = 0; i < 300; i++) ghiLichSu('replace', history.state, '/?a=1');
    expect(replace).toHaveBeenCalledTimes(1);
  });

  it('hai watcher giành nhau ghi URL 500 lần → trình duyệt chỉ nhận tối đa TRAN_GHI lần (< 100 của Safari), báo đúng MỘT lần', () => {
    const bao = vi.fn();
    datBaoLichSu(bao);
    expect(() => { for (let i = 0; i < 500; i++) ghiUrl(i % 2 ? '/?online=1' : '/?w=nhanh'); }).not.toThrow();
    expect(replace.mock.calls.length).toBeLessThanOrEqual(TRAN_GHI);
    expect(TRAN_GHI).toBeLessThan(100);
    expect(bao).toHaveBeenCalledTimes(1);
    expect(String(bao.mock.calls[0]![0])).toMatch(/^tran_replace/);
  });

  it('hết cửa sổ 10 giây thì ghi lại được bình thường', () => {
    vi.useFakeTimers();
    for (let i = 0; i < 100; i++) ghiLichSu('replace', null, `/?n=${i}`);
    expect(ghiLichSu('replace', null, '/?sau=1')).toBe(false);
    vi.advanceTimersByTime(CUA_SO_MS + 1);
    expect(ghiLichSu('replace', null, '/?sau=2')).toBe(true);
    expect(location.search).toBe('?sau=2');
  });

  it('trình duyệt ném SecurityError → không văng ra ngoài, báo chẩn đoán', () => {
    const bao = vi.fn();
    datBaoLichSu(bao);
    replace.mockImplementation(() => { throw new DOMException('Attempt to use history.replaceState() more than 100 times per 10 seconds', 'SecurityError'); });
    expect(() => ghiUrl('/?x=1')).not.toThrow();
    expect(bao).toHaveBeenCalledTimes(1);
    expect(String(bao.mock.calls[0]![0])).toMatch(/^nem_replace/);
  });
});

describe('useBackGuard — chốt Back không thể đẩy lịch sử dồn dập', () => {
  it('200 cú popstate liên tiếp với thứ đóng không hết (co luôn true) → pushState ≤ TRAN_GHI, không ném', async () => {
    const scope = effectScope();
    const mo = ref(true);
    scope.run(() => useBackCloser(30, () => mo.value, () => { /* cố tình không đóng */ }));
    await nextTick();
    for (let i = 0; i < 200; i++) { window.dispatchEvent(new PopStateEvent('popstate')); await nextTick(); }
    expect(push.mock.calls.length).toBeLessThanOrEqual(TRAN_GHI);
    scope.stop();
  });
});

describe('không còn chỗ nào gọi thẳng history.pushState / replaceState ngoài lib/lich-su.ts', () => {
  it('mọi file nguồn đi qua ghiLichSu', () => {
    const tep = ['lib/appUrl.ts', 'composables/useBackGuard.ts', 'main.ts', 'App.vue', 'components/OnlineScreen.vue', 'components/MenuScreen.vue', 'composables/useOnlineRoom.ts', 'lib/i18n.ts'];
    for (const f of tep) {
      const ma = doc(f).split('\n').filter((l) => !/^\s*(\*|\/\/|\/\*)/.test(l)).join('\n');
      expect(ma, f).not.toMatch(/history\.(pushState|replaceState)\(/);
    }
  });
});
