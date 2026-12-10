import { test } from 'node:test';
import assert from 'node:assert/strict';
import { docTaiApp, layTaiApp } from '../src/taiapp.ts';

const goi = { c: '2026-12-10T00:00:00Z', a: [{ id: 'cozysafe', ten: 'Cozy Safe', den: { android: '2026-12-05', ios: '2026-12-08' }, tong: { android: 67, ios: 5 }, tuan: { android: 0, ios: 3 }, ngay: [['2026-12-08', 0, 1]], nuoc: [['VN', 62, 0]] }] };

test('đọc bản tóm tắt đúng hình dạng', () => {
  assert.equal(docTaiApp(JSON.stringify(goi))?.a[0]?.tong.android, 67);
});

test('từ chối bản sai hoặc rỗng', () => {
  assert.equal(docTaiApp(undefined), null);
  assert.equal(docTaiApp('không phải json'), null);
  assert.equal(docTaiApp(JSON.stringify({ c: 'x', a: [{ id: 'a' }] })), null);
});

test('chưa có secret → 503 chuaCauHinh; sai định dạng → 500', async () => {
  const r = layTaiApp({});
  assert.equal(r.status, 503);
  assert.equal((await r.json() as { chuaCauHinh: boolean }).chuaCauHinh, true);
  assert.equal(layTaiApp({ TAI_APP: '{}' }).status, 500);
  assert.equal(layTaiApp({ TAI_APP: JSON.stringify(goi) }).status, 200);
});
