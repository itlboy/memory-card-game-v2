import { beforeEach, describe, expect, it } from 'vitest';
import { congXuCapNhat, XU_CAP_NHAT } from '../src/lib/ota';
import { store } from '../src/lib/storage';

describe('xu theo cập nhật', () => {
  beforeEach(() => localStorage.clear());

  it('mỗi gói nhận 1.000 xu đúng một lần', () => {
    const truoc = store.totalScore();
    expect(XU_CAP_NHAT).toBe(1000);
    expect(congXuCapNhat('1.11.31-a', '1.11.32-b')).toBe(1000);
    expect(store.totalScore()).toBe(truoc + 1000);
    expect(congXuCapNhat('1.11.31-a', '1.11.32-b')).toBe(0);
    expect(store.totalScore()).toBe(truoc + 1000);
    expect(congXuCapNhat('1.11.32-b', '1.11.33-c')).toBe(1000);
    expect(store.totalScore()).toBe(truoc + 2000);
  });
});
