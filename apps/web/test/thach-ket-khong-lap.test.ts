import { mount, flushPromises } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { nextTick } from 'vue';

/**
 * POPUP KẾT QUẢ NGƯỜI THÁCH KHÔNG LẶP (23.12.2026, lỗi 1.15.17): popup chờ tải hộp xong mới bật (để ví xu chạy đúng số) nhưng từng ẩn
 * MỖI LẦN hộp tải lại — mà popup bật thì App chuyển sang tab Thách đấu, tab đó tải lại hộp → popup tắt rồi bật, nhạc + xu bay chạy lại.
 * Đã bật thì phải giữ tới khi đóng, nhạc đúng một lần.
 */
beforeEach(() => {
  document.body.innerHTML = ''; localStorage.clear();
  vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 200 })));
});
afterEach(() => { vi.unstubAllGlobals(); });

describe('popup kết quả người thách', () => {
  it('hộp tải lại lúc popup đang hiện: popup vẫn đó, nhạc thắng chỉ một lần', async () => {
    vi.resetModules();
    const lib = await import('@/lib/thach-dau');
    const { sfx } = await import('@/lib/audio');
    const nhac = vi.spyOn(sfx, 'thachThang').mockImplementation(() => undefined);
    lib.hopDangTai.value = true;   // như app thật: popup nạp sẵn, hộp đang tải
    lib.hop.value = { daDung: 0, den: [], di: [{ ma: 'B7MD46DQ', soThe: 16, diem: 1820, ms: 43000, luot: 23, vanId: 3, link: false, luc: Date.now(), han: Date.now() + 1e8, cuoc: 20000,
      nguoi: [{ name: 'Dogs game', mat: '🐶', trang: 'xong', diem: 0, ms: 51000, luot: 30, ket: 1, vanId: 9 }] }] };
    const ThachBao = (await import('@/components/ThachBao.vue')).default;
    const w = mount(ThachBao, { props: { ranh: true }, attachTo: document.body });
    await flushPromises();
    lib.hopDangTai.value = false; await nextTick();
    expect(document.querySelector('.tb-phu')).not.toBeNull();
    expect(nhac).toHaveBeenCalledTimes(1);
    // Tab Thách đấu tải lại hộp (hai lần, như mở tab + quay lại app)
    for (let i = 0; i < 2; i++) {
      lib.hopDangTai.value = true; await nextTick();
      expect(document.querySelector('.tb-phu')).not.toBeNull();
      lib.hopDangTai.value = false; await nextTick();
    }
    expect(nhac).toHaveBeenCalledTimes(1);
    w.unmount();
  });

  it('lần bật ĐẦU vẫn chờ tải hộp xong (ví gồm thưởng)', async () => {
    vi.resetModules();
    const lib = await import('@/lib/thach-dau');
    lib.hopDangTai.value = true;
    lib.hop.value = { daDung: 0, den: [], di: [{ ma: 'C7MD46DQ', soThe: 16, diem: 1820, ms: 43000, luot: 23, vanId: 3, link: false, luc: Date.now(), han: Date.now() + 1e8, cuoc: 20000,
      nguoi: [{ name: 'Dogs game', mat: '🐶', trang: 'xong', diem: 0, ms: 51000, luot: 30, ket: 1, vanId: 9 }] }] };
    const ThachBao = (await import('@/components/ThachBao.vue')).default;
    const w = mount(ThachBao, { props: { ranh: true }, attachTo: document.body });
    await flushPromises();
    expect(document.querySelector('.tb-phu')).toBeNull();
    lib.hopDangTai.value = false; await nextTick();
    expect(document.querySelector('.tb-phu')).not.toBeNull();
    w.unmount();
  });
});
