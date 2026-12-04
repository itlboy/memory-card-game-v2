/**
 * MÂY SINH THEO LUẬT (03.12.2026, mockup duyệt https://claude.ai/artifact/RS2dqbF4wcSUNfLw7LVwjq — chủ dự án: "thiết kế các thành
 * phần để code tự tạo thành các đám mây với các ràng buộc"). Không có dáng vẽ sẵn: mỗi đám là một HẠT GIỐNG, ghép các cụm tròn:
 *  1. cụm ĐÁY xếp ngang, cụm sau cách cụm trước 45–65% tổng bán kính → LUÔN chồng nhau (không thành chuỗi hạt);
 *  2. bán kính theo ĐƯỜNG VÒM (nhỏ ở mép, to ở giữa), đỉnh vòm lệch trái/phải ngẫu nhiên;
 *  3. ĐÁY GỢN NHẸ (04.12.2026, chủ dự án: "mây bên dưới đang khá phẳng"): bỏ khung cắt thẳng; mỗi cụm đáy lú xuống một chút
 *     khác nhau + cụm "bụng" nhỏ lấp khe giữa hai cụm → đáy phẳng-lượn như mây tích thật, không răng cưa;
 *  4. TẦNG TRÊN chồng giữa hai cụm đáy nơi vòm cao (mây tháp có tầng ba);
 *  5. CHI TIẾT: 1–2 cụm nhỏ lú ở mép; cao ≤ 60% rộng;
 *  6. TÔ 3 lớp: bóng xanh xám mờ dưới đáy · thân trắng chuyển xanh nhạt · đốm sáng trên đỉnh (đêm: ánh trăng, không bóng).
 * Bốn kiểu (bông · dải · tháp · nhỏ) chỉ là bộ tham số. Trả SVG để vẽ bằng <img>: blur tính MỘT lần, trôi chỉ là transform.
 */
export type KieuMay = 'bong' | 'dai' | 'thap' | 'nho';
const KIEU: Record<KieuMay, { n: number; p: number; lech: number; tang: number; rMin: number; rMax: number }> = {
  bong: { n: 5, p: 0.9, lech: 0.3, tang: 0.7, rMin: 0.35, rMax: 1 },
  dai: { n: 8, p: 0.35, lech: 0.25, tang: 0.25, rMin: 0.5, rMax: 0.75 },
  thap: { n: 3, p: 1.5, lech: 0.15, tang: 1, rMin: 0.4, rMax: 1.1 },
  nho: { n: 3, p: 0.8, lech: 0.3, tang: 0.4, rMin: 0.45, rMax: 0.75 }
};
/** Bộ sinh số theo hạt giống (mulberry32) — cùng hạt, cùng đám. */
export function rngTu(hat: number): () => number {
  let a = hat >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** Cụm: [cx, cy, r, lớp] — lớp 0 đáy · 1 tầng trên · 2 chi tiết. Đường đáy là y = 0, mây mọc lên trên (y âm). */
export type Cum = [number, number, number, 0 | 1 | 2];
export function ghepMay(hat: number): { cum: Cum[]; rong: number; cao: number; kieu: KieuMay } {
  const r = rngTu(hat);
  const x0 = r();
  const kieu: KieuMay = x0 < 0.45 ? 'bong' : x0 < 0.7 ? 'dai' : x0 < 0.85 ? 'thap' : 'nho';
  const mac = KIEU[kieu];
  const n = Math.max(2, Math.round(mac.n + (r() - 0.5) * 2));
  const lech = (r() * 2 - 1) * mac.lech;
  const R = 20;
  const cum: Cum[] = [];
  let x = 0, rTruoc = 0;
  for (let i = 0; i < n; i++) {
    let t = i / (n - 1);
    t = Math.min(1, Math.max(0, t - lech * t * (1 - t) * 2));
    const vom = Math.pow(Math.sin(Math.PI * (0.08 + t * 0.84)), mac.p);
    const rr = R * (mac.rMin + (mac.rMax - mac.rMin) * vom) * (0.85 + r() * 0.3);
    if (i > 0) x += (rTruoc + rr) * (0.45 + r() * 0.2);
    cum.push([x, -rr * (0.6 + r() * 0.32), rr, 0]);
    rTruoc = rr;
  }
  const day = cum.slice();
  for (let i = 0; i < day.length - 1; i++) {
    const [x1, y1, r1] = day[i]!, [x2, y2, r2] = day[i + 1]!;
    const rTb = (r1 + r2) / 2;
    if (r() < mac.tang * (rTb / R)) {
      const rr = rTb * (0.7 + r() * 0.25);
      cum.push([(x1 + x2) / 2 + (r() - 0.5) * rTb * 0.4, Math.min(y1, y2) - rr * (0.45 + r() * 0.2), rr, 1]);
      if (kieu === 'thap' && r() < 0.7) cum.push([(x1 + x2) / 2 + (r() - 0.5) * rTb * 0.3, Math.min(y1, y2) - rr * 1.25, rr * 0.75, 1]);
    }
  }
  // BỤNG: cụm dẹt nhỏ giữa hai cụm đáy, lấp khe chữ V dưới đáy (đáy gợn, không thành răng)
  for (let i = 0; i < day.length - 1; i++) {
    const [x1, , r1] = day[i]!, [x2, , r2] = day[i + 1]!;
    const rb = Math.min(r1, r2) * (0.38 + r() * 0.16);
    cum.push([(x1 + x2) / 2 + (r() - 0.5) * rb * 0.6, -rb * (0.35 + r() * 0.35), rb, 2]);
  }
  for (const dau of [0, day.length - 1]) {
    if (r() >= 0.7) continue;
    const [cx, , cr] = day[dau]!, huong = dau === 0 ? -1 : 1;
    cum.push([cx + huong * cr * (0.7 + r() * 0.2), -cr * 0.35, cr * (0.45 + r() * 0.15), 2]);
  }
  const trai = Math.min(...cum.map(([cx, , rr]) => cx - rr)), phai = Math.max(...cum.map(([cx, , rr]) => cx + rr));
  const tren = Math.min(...cum.map(([, cy, rr]) => cy - rr));
  const rong = phai - trai, cao = -tren;
  const ep = cao > rong * 0.6 ? (rong * 0.6) / cao : 1;   // cao ≤ 60% rộng
  return { cum: cum.map(([cx, cy, rr, l]) => [cx - trai, cy * ep, rr * (ep < 1 ? (1 + ep) / 2 : 1), l]), rong, cao: Math.min(cao, rong * 0.6), kieu };
}

/** SVG của một đám (đặt vào <img>). `dem` = mây đêm (sáng ánh trăng, không bóng). Trả kèm tỉ lệ cao/rộng của ảnh. */
export function svgMay(hat: number, dem: boolean): { svg: string; tiLe: number } {
  const { cum, rong, cao } = ghepMay(hat);
  const pad = 10, W = rong + pad * 2, H = cao + pad * 2 + 8;
  const f = (v: number): string => v.toFixed(1);
  const tron = (ds: Cum[], fill: string, dy = 0): string => ds.map(([x, y, rr]) => `<circle cx="${f(x)}" cy="${f(y + dy)}" r="${f(rr)}" fill="${fill}"/>`).join('');
  const top = dem ? '#eef0ff' : '#ffffff', mid = dem ? '#c4cbf0' : '#f3f7fd', bot = dem ? '#8e99d0' : '#b9cbe4';   // bụng xám xanh rõ hơn (04.12.2026) → có khối
  const dinh = cum.filter((c) => c[3] === 1).concat(cum.filter((c) => c[3] === 0).sort((a, b) => (a[1] - a[2]) - (b[1] - b[2])).slice(0, 2));
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-pad} ${f(-cao - pad)} ${f(W)} ${f(H)}" width="${f(W * 2)}" height="${f(H * 2)}"><defs>`
    + `<linearGradient id="g" x1="0" y1="${f(-cao)}" x2="0" y2="${f(cao * 0.12)}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${top}"/><stop offset=".45" stop-color="${mid}"/><stop offset="1" stop-color="${bot}"/></linearGradient>`
    + '<filter id="b" x="-30%" y="-40%" width="160%" height="200%"><feGaussianBlur stdDeviation="5"/></filter>'
    + '<filter id="m" x="-10%" y="-10%" width="120%" height="130%"><feGaussianBlur stdDeviation="1.3"/></filter>'
    + '<filter id="h" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="3"/></filter></defs>'
    + (dem ? '' : `<g opacity=".2" filter="url(#b)">${tron(cum.filter((c) => c[3] === 0), '#4f74a8', 6)}</g>`)
    // viền MỀM: bản to hơn chút, nhoè mạnh, mờ — mép mây tan dần vào trời thay vì một đường cắt
    + `<g opacity="${dem ? 0.25 : 0.4}" filter="url(#h)">${cum.map(([x, y, rr]) => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(rr * 1.08)}" fill="${mid}"/>`).join('')}</g>`
    + `<g filter="url(#m)">${tron(cum, 'url(#g)')}</g>`
    + `<g opacity="${dem ? 0.4 : 0.75}" filter="url(#h)">${dinh.map(([x, y, rr]) => `<circle cx="${f(x - rr * 0.2)}" cy="${f(y - rr * 0.28)}" r="${f(rr * 0.55)}" fill="${top}"/>`).join('')}</g></svg>`;
  return { svg, tiLe: H / W };
}
export const anhMay = (svg: string): string => `data:image/svg+xml,${encodeURIComponent(svg)}`;
