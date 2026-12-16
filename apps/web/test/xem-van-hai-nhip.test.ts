import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/* Kết quả cho người xem đi hai nhịp (16.12.2026): xong ván gửi ngay, bảng mở gửi lại kèm `mo` — người xem không trễ một cảnh. */
const doc = (p: string): string => readFileSync(join(process.cwd(), 'src', p), 'utf8');

describe('kết quả người xem: hai nhịp', () => {
  const app = doc('App.vue');
  const khoi = app.slice(app.indexOf('/* KẾT QUẢ CHO NGƯỜI XEM'), app.indexOf('watch(() => !!onlineRef'));
  it('App: không chặn theo bảng kết quả, chạy sau watch(summary), kèm kết cục + seed', () => {
    expect(khoi).not.toMatch(/!showResult\.value[^;]*datKetQuaPhat\(null\)/);
    expect(khoi).toContain("flush: 'post'");
    expect(khoi).toContain('lk: session.loaiKetCuc.value');
    expect(khoi).toContain('mo: true');
  });
  it('Tìm Thẻ: gửi ngay, `mo` theo bảng', () => {
    const tt = doc('components/TimThe.vue');
    expect(tt).toContain('...(hienKq.value ? { mo: true } : {})');
    expect(tt).not.toMatch(/!hienKq\.value \|\| !s\)/);
  });
  it('bảng kết quả người xem không đọc Chỉ số trí nhớ của máy mình', () => {
    expect(doc('components/ResultDialog.vue')).toContain('props.nguoiXem ? props.nguoiXem.tn ?? null : vuaDoi.value');
  });
});
