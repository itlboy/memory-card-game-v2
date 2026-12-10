import { test } from 'node:test';
import assert from 'node:assert/strict';
import { docPhienBan, layPhienBan } from '../src/phienban.ts';

const goi = { c: '2026-12-11T00:00:00Z', a: [{ id: 'cozysafe', ten: 'Cozy Safe', n: [
  { k: 'ios', ban: '1.1.4', cho: null, thu: '1.1.4 (1217)' },
  { k: 'mac', ban: null, cho: { v: '1.1.0', t: 'IN_REVIEW' }, thu: '1.1.4 (1217)' },
  { k: 'ms', ban: '1.1.0', cho: null, thu: null, g: 'chưa nối API' },
] }] };

test('đọc bảng đúng hình dạng', () => {
  assert.equal(docPhienBan(JSON.stringify(goi))?.a[0]?.n[1]?.cho?.t, 'IN_REVIEW');
});

test('từ chối bảng sai hoặc rỗng', () => {
  assert.equal(docPhienBan(undefined), null);
  assert.equal(docPhienBan('x'), null);
  assert.equal(docPhienBan(JSON.stringify({ c: 'x', a: [{ id: 'a', ten: 'A', n: [{ k: 'ios', ban: 1 }] }] })), null);
  assert.equal(docPhienBan(JSON.stringify({ c: 'x', a: [{ id: 'a', ten: 'A', n: [{ k: 'ios', cho: { v: '1' } }] }] })), null);
});

test('chưa có secret → 503; sai → 500; đúng → 200', async () => {
  const r = layPhienBan({});
  assert.equal(r.status, 503);
  assert.equal((await r.json() as { chuaCauHinh: boolean }).chuaCauHinh, true);
  assert.equal(layPhienBan({ STORE_STATUS: '{}' }).status, 500);
  assert.equal(layPhienBan({ STORE_STATUS: JSON.stringify(goi) }).status, 200);
});
