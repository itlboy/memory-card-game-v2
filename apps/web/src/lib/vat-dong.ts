/**
 * VẬT ĐỘNG TRÊN HÌNH NỀN QUỐC GIA (03.12.2026, mockup duyệt https://claude.ai/artifact/HZfWWxrwvdzggTxELn1LhP). Dữ liệu sinh bởi
 * tools/canh-quoc-gia.mjs (`dong` của từng cảnh → vat-dong-data.ts); hình nền KHÔNG vẽ các vật này nữa, VatDong.vue vẽ trong một
 * SVG CÙNG viewBox với nền (0 70 300 600, xMidYMin slice) nên thuyền luôn trên nước, cabin trên cáp, xe trên cầu.
 * Chủ dự án: vật đi MỘT CHIỀU rồi ra khỏi màn — không đưa đi đưa lại (cáp treo: chạy một chiều, vào ga thì mờ đi).
 */
export interface Vat {
  id: string; x: number; y: number; svg: string; kieu: 'troi' | 'cap' | 'nhap' | 'lac' | 'duong';
  /** Lớp khi ghép khổ ngang (tools/canh-quoc-gia.mjs `vatTheoKho`) — dữ liệu khổ ngang đã dời sẵn, app không đọc trường này. */
  lop?: 'nen' | 'giua' | 'trai' | 'phai';
  xoay?: number; tinh?: boolean; tinhX?: number;
  /** troi: lệch từ tu → den (đơn vị khung), mỗi vòng `giay` giây; khuHoi = đi rồi về (không dùng nữa); nhap = biên dập dềnh */
  tu?: number; den?: number; giay?: number; khuHoi?: boolean; nhap?: number;
  /** troi: lệch DỌC tuY → denY cùng nhịp (bóng bay, đèn trời bay lên); phai = mờ vào/ra ở hai đầu (vật xuất hiện giữa màn) */
  tuY?: number; denY?: number; phai?: boolean;
  /** cap: dây cáp bezier bậc hai, móc cách cáp `moc`, dừng `dung` giây ở ga; motChieu = chạy một chiều */
  duong?: [number, number][]; moc?: number; dung?: number; motChieu?: boolean;
  /** nhap: biên dọc / ngang; lac: biên góc (độ) */
  bien?: number; ngang?: number;
  /** duong: đi đều theo đường gấp khúc `diem` (vd mặt tường thành), mỗi vòng `giay` giây; nguoc = đi từ cuối về đầu */
  diem?: [number, number][]; nguoc?: boolean;
}
const em = (u: number): number => (u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2);
const diemCap = (d: [number, number][], u: number): [number, number] => {
  const [[x0, y0], [x1, y1], [x2, y2]] = d as [[number, number], [number, number], [number, number]];
  const a = (1 - u) * (1 - u), b = 2 * u * (1 - u), c = u * u;
  return [a * x0 + b * x1 + c * x2, a * y0 + b * y1 + c * y2];
};
/** Độ dài cộng dồn của đường gấp khúc — tính một lần mỗi đường. */
const doDai = new WeakMap<[number, number][], number[]>();
function diemTren(d: [number, number][], f: number): [number, number] {
  let cd = doDai.get(d);
  if (!cd) { cd = [0]; for (let i = 1; i < d.length; i++) cd.push(cd[i - 1]! + Math.hypot(d[i]![0] - d[i - 1]![0], d[i]![1] - d[i - 1]![1])); doDai.set(d, cd); }
  const s = f * cd[cd.length - 1]!;
  let i = 1;
  while (i < cd.length - 1 && cd[i]! < s) i++;
  const k = (s - cd[i - 1]!) / Math.max(1e-6, cd[i]! - cd[i - 1]!), [x0, y0] = d[i - 1]!, [x1, y1] = d[i]!;
  return [x0 + (x1 - x0) * k, y0 + (y1 - y0) * k];
}
/** Vị trí (transform SVG) + độ hiện của vật ở thời điểm `t` giây; `pha` (0–10) làm mỗi vật lệch nhịp. */
export function viTri(v: Vat, t: number, pha: number): { tf: string; mo: number } {
  let x = v.x, y = v.y, r = v.xoay ?? 0, mo = 1;
  const giay = v.giay ?? 10;
  if (v.kieu === 'troi') {
    const f = ((((t + (pha * giay) / 10) / giay) % 1) + 1) % 1;
    const u = v.khuHoi ? em(f < 0.5 ? f * 2 : 2 - f * 2) : f;
    x += (v.tu ?? 0) + ((v.den ?? 0) - (v.tu ?? 0)) * u;
    y += (v.tuY ?? 0) + ((v.denY ?? 0) - (v.tuY ?? 0)) * u;
    if (v.phai) mo = Math.max(0, Math.min(1, f / 0.08, (1 - f) / 0.12));
    if (v.nhap) { y += Math.sin(t * 1.6 + pha) * v.nhap; r += Math.sin(t * 1.3 + pha) * v.nhap * 1.4; }
  } else if (v.kieu === 'cap' && v.duong) {
    const dung = v.dung ?? 2;
    if (v.motChieu) {
      const chu = giay + 2 * dung, tt = (t + pha) % chu, vao = 0.8;
      const u = tt < dung ? 0 : tt < dung + giay ? em((tt - dung) / giay) : 1;
      [x, y] = diemCap(v.duong, u);
      mo = tt < dung ? Math.min(1, tt / vao) : tt < dung + giay ? 1 : Math.max(0, 1 - (tt - dung - giay) / vao);
      if (u > 0 && u < 1) r += Math.sin(t * 2.2) * 2;
    } else {
      const chu = 2 * (giay + dung), tt = (t + pha) % chu;
      const u = tt < giay ? em(tt / giay) : tt < giay + dung ? 1 : tt < 2 * giay + dung ? 1 - em((tt - giay - dung) / giay) : 0;
      [x, y] = diemCap(v.duong, u);
      const dangChay = tt < giay || (tt > giay + dung && tt < 2 * giay + dung);
      r += dangChay ? Math.sin(t * 2.2) * 2 : Math.sin(t * 1.4) * 0.8;   // lắc nhẹ trên cáp
    }
    y += v.moc ?? 0;
  } else if (v.kieu === 'nhap') {
    y += Math.sin((t / giay) * Math.PI * 2 + pha) * (v.bien ?? 4);
    x += Math.sin((t / (giay * 1.7)) * Math.PI * 2 + pha) * (v.ngang ?? 0);
  } else if (v.kieu === 'duong' && v.diem?.length) {
    const f = ((((t + (pha * giay) / 10) / giay) % 1) + 1) % 1;
    [x, y] = diemTren(v.diem, v.nguoc ? 1 - f : f);
    y -= Math.abs(Math.sin(t * 5 + pha)) * 0.5;   // nhún bước
  } else if (v.kieu === 'lac') {
    r += Math.sin((t / giay) * Math.PI * 2 + pha) * (v.bien ?? 6);
  }
  return { tf: `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${r.toFixed(2)})`, mo };
}
