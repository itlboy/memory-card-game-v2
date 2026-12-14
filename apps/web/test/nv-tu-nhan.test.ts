import { beforeEach, describe, expect, it, vi } from 'vitest';
import { lamMoiNv, nvBao, nvOnline, SO_VAN_NV, tuNhanNv, ghiVanNv } from '@/lib/nhiem-vu-online';
import { store } from '@/lib/storage';

/** Nhiệm vụ 3 ván online: đủ ván là TỰ cộng xu + bật popup (14.12.2026), không cần bấm nhận. */
describe('nhiệm vụ online tự nhận', () => {
  beforeEach(() => { localStorage.clear(); lamMoiNv(); nvBao.value = null; });

  it('chưa đủ ván thì không làm gì', () => {
    ghiVanNv(true); ghiVanNv(true);
    tuNhanNv();
    expect(nvBao.value).toBeNull();
    expect(nvOnline.value.daNhan).toBe(false);
  });

  it('đủ ván: cộng xu đúng một lần, báo số xu, có trễ thì chờ', () => {
    vi.useFakeTimers();
    const truoc = store.totalScore();
    for (let i = 0; i < SO_VAN_NV; i++) ghiVanNv(true);
    tuNhanNv(1000); tuNhanNv(1000);
    expect(nvBao.value).toBeNull();
    vi.advanceTimersByTime(1000);
    expect(nvBao.value).toBeGreaterThanOrEqual(4000);
    expect(store.totalScore() - truoc).toBe(nvBao.value);
    nvBao.value = null;
    tuNhanNv();
    expect(nvBao.value).toBeNull();   // đã nhận rồi
    vi.useRealTimers();
  });
});
