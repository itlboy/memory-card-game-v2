/**
 * SMOKE TIÊU XU (01.12.2026, bỏ chờ Thử thách) — server Node CÓ MySQL + GOOGLE_CLIENT_ID (CI docker.yml chạy trước khi đẩy ảnh).
 *
 *   MM_SERVER=http://127.0.0.1:8093 MYSQL_URL=mysql://root:smoke@127.0.0.1:3306/thebai node tools/smoke-tieu-xu.mjs
 *
 * Kiểm trên MySQL THẬT: `/api/me/tieu` trừ total_score (BXH tổng tụt) đúng một lần cho một mã (gửi lặp không trừ hai lần),
 * không âm, KHÔNG đụng weekly_scores; `/api/me/dongbo` không HOÀN xu đã tiêu — cả app cũ (không gửi xuDaThay) lẫn máy chưa
 * thấy lần tiêu; xoá tài khoản dọn sổ `xu_tieu` (CASCADE). Danh tính giả như smoke-taikhoan.mjs (tự ký phiên).
 */
import { createHash, createHmac } from 'node:crypto';
import { createRequire } from 'node:module';

const SERVER = process.env.MM_SERVER ?? 'http://127.0.0.1:8080';
const MYSQL_URL = process.env.MYSQL_URL;
if (!MYSQL_URL) { console.error('cần MYSQL_URL'); process.exit(2); }
const require = createRequire(new URL('../apps/node-server/package.json', import.meta.url));
const { createConnection } = require('mysql2/promise');

const secret = process.env.AUTH_SECRET ?? createHash('sha256').update(`mm-auth:${MYSQL_URL}`).digest('hex');
const ky = (t) => createHmac('sha256', secret).update(t).digest('base64url');
const phien = (uid) => { const t = `${uid}.${Date.now() + 3600_000}`; return `${t}.${ky(t)}`; };

let loi = 0;
const ok = (dk, msg) => { console.log(`${dk ? '✓' : '✗'} ${msg}`); if (!dk) loi++; };
const goi = async (path, { method = 'GET', body, token } = {}) => {
  const res = await fetch(`${SERVER}${path}`, {
    method, body: body ? JSON.stringify(body) : undefined,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }
  });
  let data = null; try { data = await res.json(); } catch { /* không phải json */ }
  return { status: res.status, data };
};

const db = await createConnection({ uri: MYSQL_URL });
const sub = `smoke-tieu-${Date.now()}`;
// server tạo bảng/cột lúc khởi động — chờ có cột xu_da_tieu
await db.execute('INSERT INTO users (google_sub, email, name, created_at, last_login) VALUES (?, ?, ?, ?, ?)', [sub, null, 'TieuXu', Date.now(), Date.now()]);
const [[{ id: uid }]] = await db.query('SELECT id FROM users WHERE google_sub = ?', [sub]);
const token = phien(uid);
const tuan = async () => Number((await db.query('SELECT COALESCE(SUM(score), 0) AS s FROM weekly_scores WHERE is_guest = 0 AND player = ?', [String(uid)]))[0][0].s);

try {
  let r = await goi('/api/me/van', { method: 'POST', token, body: { ketQua: 'thang', score: 10_000 } });
  ok(r.status === 200 && r.data.me.totalScore === 10_000 && r.data.me.xuDaTieu === 0, 'ván 10.000 xu; hồ sơ có xuDaTieu = 0');
  const tuanTruoc = await tuan();

  r = await goi('/api/me/tieu', { method: 'POST', token, body: { ma: 'smoke-ma-1', xu: 113, noi: 'bo_cho' } });
  ok(r.status === 200 && r.data.daTru === 113 && r.data.me.totalScore === 9_887 && r.data.me.xuDaTieu === 113, 'tiêu 113 → tổng 9.887, xuDaTieu 113');
  r = await goi('/api/me/tieu', { method: 'POST', token, body: { ma: 'smoke-ma-1', xu: 113, noi: 'bo_cho' } });
  ok(r.status === 200 && r.data.daTru === 113 && r.data.me.totalScore === 9_887, 'gửi LẶP cùng mã → không trừ hai lần');
  ok(await tuan() === tuanTruoc, 'điểm TUẦN giữ nguyên khi tiêu xu');

  r = await goi('/api/bxh', { token });
  ok(r.status === 200 && r.data.top.some((d) => d.toi && d.totalScore === 9_887), 'bảng xếp hạng tổng đã tụt theo');

  r = await goi('/api/me/dongbo', { method: 'POST', token, body: { totalScore: 10_000, best: {}, achievements: [] } });
  ok(r.data.me.totalScore === 9_887, 'app CŨ đồng bộ số trước khi tiêu (không gửi xuDaThay) → KHÔNG hoàn');
  r = await goi('/api/me/dongbo', { method: 'POST', token, body: { totalScore: 10_000, xuDaThay: 0, best: {}, achievements: [] } });
  ok(r.data.me.totalScore === 9_887, 'máy chưa thấy lần tiêu đồng bộ → KHÔNG hoàn');
  r = await goi('/api/me/dongbo', { method: 'POST', token, body: { totalScore: 9_987, xuDaThay: 113, best: {}, achievements: [] } });
  ok(r.data.me.totalScore === 9_987, 'máy đã thấy lần tiêu và có thêm 100 xu thật → vẫn nâng được');

  r = await goi('/api/me/tieu', { method: 'POST', token, body: { ma: 'smoke-ma-2', xu: 500_000, noi: 'bo_cho' } });
  ok(r.status === 200 && r.data.daTru === 9_987 && r.data.me.totalScore === 0, 'tiêu quá số đang có → trừ tới 0, không âm');
  r = await goi('/api/me/tieu', { method: 'POST', token, body: { ma: 'x', xu: 10, noi: 'bo_cho' } });
  ok(r.status === 400, 'mã sai dạng → 400');
  r = await goi('/api/me/tieu', { method: 'POST', body: { ma: 'smoke-ma-3', xu: 10, noi: 'bo_cho' } });
  ok(r.status === 401, 'không phiên → 401');

  const [so] = await db.query('SELECT COUNT(*) AS n, SUM(xu) AS s FROM xu_tieu WHERE user_id = ?', [uid]);
  ok(Number(so[0].n) === 2 && Number(so[0].s) === 113 + 9_987, 'sổ xu_tieu: 2 dòng, đúng tổng');

  r = await goi('/api/me', { method: 'DELETE', token });
  const [con] = await db.query('SELECT COUNT(*) AS n FROM xu_tieu WHERE user_id = ?', [uid]);
  ok(r.status === 200 && Number(con[0].n) === 0, 'xoá tài khoản → sổ tiêu đi theo (CASCADE)');
} finally {
  await db.execute('DELETE FROM users WHERE google_sub = ?', [sub]);
  await db.end();
}
console.log(loi ? `\n${loi} lỗi` : '\nsmoke tiêu xu: sạch');
process.exit(loi ? 1 : 0);
