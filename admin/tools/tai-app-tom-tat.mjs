#!/usr/bin/env node
/**
 * Gói số tải app (đầu ra đã giải mã của thongke-tai.yml: daily.json, breakdown.json, status.json) thành
 * MỘT bản tóm tắt nhỏ cho ô "Lượt tải trên store" của admin.cozypi.com (secret TAI_APP của Worker, ≤ 5 KB).
 *
 *   node admin/tools/tai-app-tom-tat.mjs latthe="Lật Thẻ":<thư mục> cozysafe="Cozy Safe":<thư mục> > tai-app.json
 *
 * Chỉ số tổng hợp (tải mới theo ngày, theo nước) — không có gì nhận ra được người dùng.
 * Chạy trên máy chủ dự án (số liệu không bao giờ nằm trong repo hay log CI): xem admin/README.md.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const NGAY = 28, NUOC = 10;
const doc = (dir, f) => JSON.parse(readFileSync(join(dir, f), 'utf8'));
const STORE = { Android: 'android', iOS: 'ios' };

const apps = process.argv.slice(2).map((a) => {
  const m = a.match(/^([a-z0-9-]+)=([^:]+):(.+)$/);
  if (!m) throw new Error(`Tham số sai: ${a} (dạng id=Tên:thư-mục)`);
  const [, id, ten, dir] = m;
  const daily = doc(dir, 'daily.json'), bd = doc(dir, 'breakdown.json'), st = doc(dir, 'status.json');
  const den = {}, tong = { android: 0, ios: 0 }, tuan = { android: 0, ios: 0 };
  for (const s of st) if (STORE[s.store]) den[STORE[s.store]] = s.last_date ?? null;
  const theoNgay = new Map();
  for (const r of daily) {
    const k = STORE[r.store];
    if (!k || r.installs == null) continue;
    tong[k] += Number(r.installs);
    const o = theoNgay.get(r.date) ?? { android: 0, ios: 0 };
    o[k] += Number(r.installs); theoNgay.set(r.date, o);
  }
  // 7 ngày tới ngày cuối có số của TỪNG store (Play trễ hơn Apple)
  for (const k of ['android', 'ios']) {
    if (!den[k]) continue;
    const tu = new Date(Date.parse(den[k] + 'T00:00:00Z') - 6 * 864e5).toISOString().slice(0, 10);
    for (const [d, o] of theoNgay) if (d >= tu && d <= den[k]) tuan[k] += o[k];
  }
  const cuoi = [den.android, den.ios].filter(Boolean).sort().pop() ?? [...theoNgay.keys()].sort().pop();
  const ngay = [];
  if (cuoi) {
    for (let i = NGAY - 1; i >= 0; i--) {
      const d = new Date(Date.parse(cuoi + 'T00:00:00Z') - i * 864e5).toISOString().slice(0, 10);
      const o = theoNgay.get(d) ?? { android: 0, ios: 0 };
      ngay.push([d, o.android, o.ios]);
    }
  }
  const nuoc = new Map();
  for (const r of bd) {
    const k = STORE[r.store];
    if (!k || r.dimension !== 'country') continue;
    const o = nuoc.get(r.value) ?? [r.value, 0, 0];
    o[k === 'android' ? 1 : 2] += Number(r.installs) || 0; nuoc.set(r.value, o);
  }
  const dsNuoc = [...nuoc.values()].sort((a, b) => b[1] + b[2] - a[1] - a[2]);
  const top = dsNuoc.slice(0, NUOC);
  if (dsNuoc.length > NUOC) {
    const khac = dsNuoc.slice(NUOC).reduce((o, x) => [o[0], o[1] + x[1], o[2] + x[2]], ['khac', 0, 0]);
    top.push(khac);
  }
  return { id, ten, den, tong, tuan, ngay, nuoc: top };
});

const out = JSON.stringify({ c: new Date().toISOString(), a: apps });
if (out.length > 5000) throw new Error(`Bản tóm tắt ${out.length} byte, quá 5 KB của secret Worker`);
process.stdout.write(out);
