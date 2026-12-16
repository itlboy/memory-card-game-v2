import { QUICK_EMOJIS, laNuoc, type NuocVan } from '@mm/engine';

/**
 * XEM VÁN NGƯỜI KHÁC (02.12.2026, mockup duyệt https://claude.ai/artifact/LFxgEJ3vLzAfZuDUQSk2cC — chủ dự án: "cho phép người
 * chơi xem bất kỳ trận đấu nào của người khác và có thể thả icon như trận online, cho phép bật / tắt").
 *
 * Ván chơi một mình chạy HẲN trên máy người chơi (không có phòng ở máy chủ), nên đi nhờ KẾT NỐI SẢNH mà app vốn đã giữ khi
 * đang mở: một pod giữ sảnh → người chơi và người xem luôn cùng pod, không phải định tuyến giữa các pod như phòng online.
 *
 *  - Người chơi bật "Cho người khác xem" và đang trong ván → `{ t: 'vs', bat: true, tt }` (`tt` = cho người xem tương tác).
 *    Hết ván / rời bàn → `{ t: 'vs', bat: false }`. Loại ván lấy từ `hd` (hoạt động app đã khai cho trang quản trị).
 *  - Người xem: `vsXem { sid }` → `vsVao` (ai, loại ván, số người xem) + trạng thái ván; `vsBo` thôi xem; `vsEm { e }` thả
 *    emoji — người chơi tắt tương tác thì máy chủ nuốt (app người xem cũng khoá thanh emoji theo `tt`).
 *  - Danh sách cho sảnh: `{ t: 'vsDs', ds }` tới máy đang mở danh sách phòng (`xemPhong`), chỉ khi đổi.
 *  - Công tắc máy chủ: biến môi trường `XEM_VAN=0` → không mở module, lời chào không có `xv` → app ẩn hết tính năng.
 *
 * HAI ĐƯỜNG GỬI VÁN (04.12.2026, chủ dự án duyệt — CLAUDE.md "XEM VÁN BẰNG SỰ KIỆN"):
 *
 *  1. ẢNH CHỤP (đường cũ, app ≤ 1.11.111): người chơi gửi CẢ BÀN (`vsBan`, tới 15 KB) mỗi 250 ms khi có người xem; máy chủ
 *     chuyển nguyên văn, giữ gói cuối cho người vào sau. Còn dùng cho Tìm Thẻ / Mưa Thẻ, cho app cũ, và làm DỰ PHÒNG.
 *  2. SỰ KIỆN (ghép cặp, app mới, máy chủ có Redis — lời chào mang `xvSk`): người chơi khai `vs { sk: 1 }`, gửi MỘT gói
 *     khởi đầu `vsDau { d }` (seed + luật, không có bàn) rồi từng nước `vsSk { id, sk: [[seq, loại, ms, ô?]…] }`. Máy chủ
 *     lưu ở Redis (`KhoVan`: danh sách, hạn 10 phút, gia hạn mỗi lần ghi, xoá khi hết ván) và chuyển cho người xem; người xem
 *     vào giữa chừng nhận `vsLai` (khởi đầu + mọi nước) rồi tự tua nhanh. Redis mất dữ liệu (hết hạn) → `vsXin` bảo người
 *     chơi gửi lại từ bộ nhớ của họ. Redis HỎNG → ván đó về đường 1 (`vsSo.ban = true` bảo người chơi gửi ảnh chụp).
 *     Người xem bằng app CŨ (không khai `sk` khi vào xem) → cũng `ban = true`: người chơi gửi CẢ HAI, máy chủ chỉ chuyển ảnh
 *     chụp cho người cần.
 *
 * CHỜ NGƯỜI CHƠI MẤT KẾT NỐI (04.12.2026): socket người chơi đóng (vào nền, đổi mạng) mà app có mã phiên (`ph`) thì CHƯA
 * kết thúc — người xem nhận `vsMat`, chờ `CHO_MAT_MS` (15 s). Cùng phiên app nối lại và khai `vs` → gắn lại đúng ván
 * (`vsVe`), người xem không bị đẩy ra. Người xem tra ván theo KHOÁ = sid lúc bắt đầu phát (không đổi khi người chơi nối lại).
 */
export const TOI_DA_NGUOI_XEM = 50;
/** Bàn 88 thẻ ngửa gần hết ~ 6 KB — trần 16 KB cho mỗi gói bàn, quá thì bỏ (không cắt). */
export const TOI_DA_BAN = 16_384;
/** Chờ người chơi nối lại trước khi báo người xem "đã rời ván". */
export const CHO_MAT_MS = 15_000;
/** Trần số nước một ván (chống lạm dụng) — quá thì ván về đường ảnh chụp. */
export const TOI_DA_NUOC = 20_000;
/** Thả emoji: tối đa 6 cái mỗi 5 giây mỗi người xem. */
const EM_TOI_DA = 6;
const EM_KHUNG_MS = 5_000;
const GOM_DS_MS = 800;
const MA_VAN = /^[A-Za-z0-9]{4,16}$/;

/**
 * Kho ván đang phát (Redis ở cụm — cum.ts `khoVan`). `khoa` do module này đặt (`<khoá phát>:<mã ván>`), mỗi khoá là MỘT
 * danh sách: phần tử đầu = gói khởi đầu, sau đó từng nước (JSON). Mọi lần ghi gia hạn 10 phút.
 */
export interface KhoVan {
  /** Đang nối được (Redis `ready`) — không thì ván mới đi đường ảnh chụp luôn, khỏi chờ lệnh treo. */
  san(): boolean;
  /** Xoá cũ + ghi khởi đầu. */
  ghiDau(khoa: string, dau: string): Promise<void>;
  them(khoa: string, nuoc: string[]): Promise<void>;
  doc(khoa: string): Promise<string[]>;
  xoa(khoa: string): Promise<void>;
}

/** Phần "đang phát" gắn trên kết nối người chơi (và nằm trong sổ `phat` theo khoá). */
export interface PhatSong {
  tt: boolean; ban: string | null; xem: Set<string>; luc: number;
}
/** Phần kết nối sảnh module này đọc / ghi. */
export interface KetNoiXv {
  sid: string; ten: string; mat: string; mau?: string; qg?: string; ma?: string;
  hd: Record<string, string | number | boolean> | null;
  /** Mã phiên app — nối lại cùng phiên thì gắn lại ván đang phát. */
  ph?: string;
  cu?: true;
  vs?: PhatSong;
  /** Khoá ván mình đang xem. */
  dangXem?: string;
  /** Người xem bằng app hiểu sự kiện (khai `sk: 1` khi vào xem). */
  xvSk?: boolean;
  em?: number[];
  xemPhong?: boolean;
}
export interface DongXv {
  sid: string; ten: string; mat: string; mau?: string;
  /** Mã người chơi mờ (16.12.2026). */
  ma?: string;
  /** Mã nước (cờ) của người chơi — danh sách "Đang chơi — vào xem" (11.12.2026). */
  qg?: string;
  hd: Record<string, string | number | boolean> | null;
  /** Số người đang xem. */
  n: number;
  /** Cho tương tác (thả emoji). */
  tt: boolean;
  luc: number;
}
export interface XemVan {
  /** Xử lý tin sảnh; true = đã nhận. */
  tin(k: KetNoiXv, m: Record<string, unknown>): boolean;
  /** Kết nối đóng. */
  roi(k: KetNoiXv): void;
  /** `hd` / tên của ai đó đổi — danh sách có thể đổi. */
  doi(): void;
  ds(): DongXv[];
  /** Vừa khai xemPhong: gửi danh sách hiện thời ngay. */
  guiDs(k: KetNoiXv): void;
  /** Có đường sự kiện (có kho) — lời chào kèm `xvSk`. */
  coSk(): boolean;
  dong(): void;
}

interface Phat<K> extends PhatSong {
  khoa: string;
  /** null = người chơi đang mất kết nối (chờ `CHO_MAT_MS`). */
  chu: K | null;
  ph: string;
  ten: string; mat: string; mau?: string; qg?: string; hd: KetNoiXv['hd'];
  /** Người chơi gửi sự kiện (app mới + máy chủ có kho). */
  sk: boolean;
  /** Mã ván sự kiện hiện tại + seq cuối đã nhận. */
  id: string | null; seq: number;
  /** Kho hỏng với ván này → đường ảnh chụp tới hết ván. */
  hong: boolean;
  kq: unknown;
  /** Nước cuối nhận được là TẠM DỪNG (vào nền) — rớt kết nối ngay sau đó thì người xem được báo "tạm dừng". */
  dung: boolean;
  /** Đồng hồ người chơi − đồng hồ máy chủ (gói người chơi mang `c`) — người xem vào sau ước giờ người chơi. */
  lechC: number;
  hen?: ReturnType<typeof setTimeout>;
  /** Chuỗi lệnh kho tuần tự (giữ thứ tự ghi / đọc). */
  cho: Promise<unknown>;
}

export function moXemVan<K extends KetNoiXv>(o: {
  ketNoi: Map<string, K>;
  gui(k: K, tin: unknown): void;
  guiTho(k: K, tin: string): void;
  hien(k: K): boolean;
  now?: () => number;
  /** Kho Redis (cụm) — không có thì chỉ có đường ảnh chụp. Đọc lúc dùng (cụm dựng sau sảnh). */
  kho?: () => KhoVan | null;
  choMatMs?: number;
}): XemVan {
  const now = o.now ?? Date.now;
  const choMat = o.choMatMs ?? CHO_MAT_MS;
  const kho = (): KhoVan | null => o.kho?.() ?? null;
  /** Sổ ván đang phát theo KHOÁ (sid lúc bắt đầu phát). */
  const phat = new Map<string, Phat<K>>();
  let dsJson = '';
  let hen: ReturnType<typeof setTimeout> | undefined;

  const cua = (k: K): Phat<K> | undefined => (k.vs ? (k.vs as Phat<K>) : undefined);
  const hienP = (p: Phat<K>): boolean => !p.chu || o.hien(p.chu);
  const nguoiXem = (p: Phat<K>): K[] => [...p.xem].flatMap((sid) => { const x = o.ketNoi.get(sid); return x && x.dangXem === p.khoa ? [x] : []; });
  /** Người xem này đi đường sự kiện với ván này. */
  const diSk = (p: Phat<K>, x: K): boolean => p.sk && !p.hong && !!x.xvSk;
  const khoaKho = (p: Phat<K>, id: string): string => `${p.khoa}:${id}`;
  const thongTin = (p: Phat<K>): { ten: string; mat: string; mau?: string; qg?: string; ma?: string; hd: KetNoiXv['hd'] } => {
    const c = p.chu ?? p;
    return { ten: c.ten, mat: c.mat, ...(c.mau ? { mau: c.mau } : {}), ...(c.qg ? { qg: c.qg } : {}), ...(p.chu?.ma ? { ma: p.chu.ma } : {}), hd: c.hd };
  };

  function ds(): DongXv[] {
    const ra: DongXv[] = [];
    for (const p of phat.values()) {
      if (!hienP(p)) continue;
      ra.push({ sid: p.khoa, ...thongTin(p), n: p.xem.size, tt: p.tt, luc: p.luc });
    }
    // Đông người xem lên trước, rồi ván mới bắt đầu
    return ra.sort((a, b) => b.n - a.n || b.luc - a.luc).slice(0, 40);
  }
  function baoDs(): void {
    if (hen) return;
    hen = setTimeout(() => {
      hen = undefined;
      const d = ds();
      const j = JSON.stringify(d);
      if (j === dsJson) return;
      dsJson = j;
      const tin = JSON.stringify({ t: 'vsDs', ds: d });
      for (const k of o.ketNoi.values()) if (k.xemPhong) o.guiTho(k, tin);
    }, GOM_DS_MS);
    hen.unref?.();
  }
  /** Báo số người xem cho người chơi + mọi người xem. `ban` (chỉ tới người chơi) = có người cần ẢNH CHỤP. */
  function baoSo(p: Phat<K>): void {
    const xs = nguoiXem(p);
    const n = p.xem.size;
    // Danh sách người xem (tên + mặt + màu) — app vẽ bằng ChipXem như phòng online; tối đa 20 dòng
    const ds = xs.slice(0, 20).map((x) => ({ ten: x.ten, mat: x.mat, ...(x.mau ? { mau: x.mau } : {}), ...(x.ma ? { tk: x.ma } : {}) }));
    if (p.chu) o.gui(p.chu, { t: 'vsSo', n, ds, ...(p.sk ? { ban: xs.some((x) => !diSk(p, x)) } : {}) });
    for (const x of xs) o.gui(x, { t: 'vsSo', n, ds });
    baoDs();
  }
  /** Ghi / đọc kho theo hàng đợi của ván; lỗi → ván về đường ảnh chụp. */
  function quaKho<T>(p: Phat<K>, viec: (kv: KhoVan) => Promise<T>, xong?: (v: T) => void): void {
    const kv = kho();
    if (!kv || !kv.san()) { hong(p); return; }
    p.cho = p.cho.then(() => viec(kv)).then((v) => { if (phat.get(p.khoa) === p) xong?.(v as T); }, (e: unknown) => {
      console.error('[xem-van] kho lỗi — ván về đường ảnh chụp:', (e as Error)?.message);
      hong(p);
    });
  }
  function hong(p: Phat<K>): void {
    if (p.hong || !p.sk) return;
    p.hong = true;
    baoSo(p);   // `ban: true` → người chơi gửi ảnh chụp; người xem sự kiện nhận ảnh chụp và tự chuyển cách vẽ
  }
  /** Gửi cho MỘT người xem đường sự kiện toàn bộ ván (khởi đầu + mọi nước) từ kho. */
  function guiLai(p: Phat<K>, x: K): void {
    const id = p.id;
    if (!id) return;   // người chơi chưa gửi khởi đầu — sẽ tới và được chuyển cho mọi người xem
    quaKho(p, (kv) => kv.doc(khoaKho(p, id)), (ds) => {
      if (p.id !== id || x.dangXem !== p.khoa) return;
      if (!ds.length) {
        // Hết hạn / mất: nhờ người chơi gửi lại từ bộ nhớ của họ (tới mọi người xem — ai đang có thì dựng lại, vô hại)
        if (p.chu) o.gui(p.chu, { t: 'vsXin' });
        return;
      }
      let dau: unknown;
      const sk: NuocVan[] = [];
      try {
        dau = JSON.parse(ds[0]!);
        for (const s of ds.slice(1)) { const n = JSON.parse(s) as unknown; if (laNuoc(n)) sk.push(n); }
      } catch { if (p.chu) o.gui(p.chu, { t: 'vsXin' }); return; }
      o.gui(x, { t: 'vsLai', id, d: dau, sk, c: now() + p.lechC });
      if (p.kq) o.gui(x, { t: 'vsKq', id, kq: p.kq });
    });
  }
  function thoiXem(k: K): void {
    const khoa = k.dangXem;
    if (!khoa) return;
    k.dangXem = undefined;
    const p = phat.get(khoa);
    if (p?.xem.delete(k.sid)) {
      if (!p.xem.size) p.ban = null;   // hết người xem: bỏ bàn cũ, lần sau người chơi gửi lại bản mới
      baoSo(p);
    }
  }
  function ketThuc(p: Phat<K>): void {
    if (phat.get(p.khoa) !== p) return;
    phat.delete(p.khoa);
    clearTimeout(p.hen);
    if (p.chu && p.chu.vs === p) p.chu.vs = undefined;
    for (const x of nguoiXem(p)) { x.dangXem = undefined; o.gui(x, { t: 'vsHet' }); }
    if (p.id) { const id = p.id; quaKho(p, (kv) => kv.xoa(khoaKho(p, id))); }
    baoDs();
  }
  /** Người chơi rời (socket đóng): có mã phiên thì chờ nối lại, không thì hết ván ngay. */
  function matChu(p: Phat<K>): void {
    if (!p.ph || choMat <= 0) { ketThuc(p); return; }
    const c = p.chu;
    if (c) { p.ten = c.ten; p.mat = c.mat; p.mau = c.mau; p.hd = c.hd; }
    p.chu = null;
    const tin = { t: 'vsMat', ...(p.dung ? { dung: 1 } : {}) };
    for (const x of nguoiXem(p)) o.gui(x, tin);
    clearTimeout(p.hen);
    p.hen = setTimeout(() => ketThuc(p), choMat);
    p.hen.unref?.();
  }
  /** Báo người chơi máy chủ đang có gì của ván hiện tại — app gửi bù phần thiếu (nước rơi lúc mất kết nối). */
  function baoCo(p: Phat<K>): void {
    if (p.chu && p.sk) o.gui(p.chu, { t: 'vsCo', ...(p.id && !p.hong ? { id: p.id, seq: p.seq } : {}) });
  }
  function chuyenSk(p: Phat<K>, tin: unknown): void {
    let j: string | null = null;
    for (const x of nguoiXem(p)) if (diSk(p, x)) o.guiTho(x, j ??= JSON.stringify(tin));
  }
  const docC = (m: Record<string, unknown>): number | null => (typeof m.c === 'number' && Number.isFinite(m.c) ? m.c : null);

  return {
    tin(k0, m) {
      const k = k0 as K;
      switch (m.t) {
        case 'vs': {
          if (m.bat !== true) { const p = cua(k); if (p) { k.vs = undefined; if (p.chu === k) ketThuc(p); } return true; }
          const tt = m.tt !== false;
          let p = cua(k);
          if (!p && k.ph) {
            // Cùng phiên app nối lại (vào nền / đổi mạng): GẮN LẠI ván đang phát, người xem ở lại
            for (const q of phat.values()) {
              if (q.ph !== k.ph || q.chu === k) continue;
              if (q.chu && q.chu.vs === q) q.chu.vs = undefined;
              clearTimeout(q.hen); q.hen = undefined;
              q.chu = k; k.vs = q; p = q;
              for (const x of nguoiXem(q)) o.gui(x, { t: 'vsVe' });
              break;
            }
          }
          if (!p) {
            p = {
              khoa: k.sid, chu: k, ph: k.ph ?? '', ten: k.ten, mat: k.mat, ...(k.mau ? { mau: k.mau } : {}), ...(k.qg ? { qg: k.qg } : {}), hd: k.hd,
              tt, ban: null, xem: new Set(), luc: now(), sk: false, id: null, seq: 0, hong: false, kq: null, dung: false, lechC: 0, cho: Promise.resolve()
            };
            phat.set(p.khoa, p);
            k.vs = p;
            // Đang xem ván người khác mà bắt đầu ván mình: thôi xem
            thoiXem(k);
          }
          if (p.tt !== tt) {
            p.tt = tt;
            for (const x of nguoiXem(p)) o.gui(x, { t: 'vsTt', tt });
          }
          const sk = m.sk === 1 && !!kho();
          if (sk !== p.sk) { p.sk = sk; baoSo(p); } else if (p.xem.size) baoSo(p);
          baoCo(p);
          baoDs();
          return true;
        }
        case 'vsDau': {
          const p = cua(k);
          const d = m.d as Record<string, unknown> | null;
          if (!p || p.chu !== k || !p.sk || !d || typeof d !== 'object' || typeof d.id !== 'string' || !MA_VAN.test(d.id)
            || typeof d.t0 !== 'number' || !(d.cfg || d.snap)) return true;
          const id = d.id;
          const c = docC(m);
          if (c !== null) p.lechC = c - now();
          if (id !== p.id) {
            // Ván mới: bỏ ván cũ khỏi kho, thử lại kho (ván trước hỏng thì ván này vẫn có cơ hội đi đường sự kiện)
            if (p.id) { const cu = p.id; quaKho(p, (kv) => kv.xoa(khoaKho(p, cu))); }
            p.kq = null;
            if (p.hong) { p.hong = false; baoSo(p); }
          }
          p.id = id; p.seq = 0; p.dung = false;
          const dj = JSON.stringify(d);
          quaKho(p, (kv) => kv.ghiDau(khoaKho(p, id), dj));
          chuyenSk(p, { t: 'vsDau', d, ...(c !== null ? { c } : {}) });
          return true;
        }
        case 'vsSk': {
          const p = cua(k);
          if (!p || p.chu !== k || !p.sk || p.hong || m.id !== p.id || !Array.isArray(m.sk)) return true;
          const nhan: NuocVan[] = [];
          for (const n of m.sk as unknown[]) {
            if (!laNuoc(n)) continue;
            if (n[0] <= p.seq) continue;   // gửi bù trùng
            if (n[0] !== p.seq + 1) { baoCo(p); break; }   // hở: bảo người chơi gửi lại từ seq máy chủ đang có
            p.seq = n[0];
            nhan.push(n);
            if (n[1] === 3) p.dung = true; else if (n[1] === 4 || n[1] === 2) p.dung = false;
          }
          if (!nhan.length) return true;
          if (p.seq > TOI_DA_NUOC) { hong(p); return true; }
          const c = docC(m);
          if (c !== null) p.lechC = c - now();
          const id = p.id!;
          const js = nhan.map((n) => JSON.stringify(n));
          quaKho(p, (kv) => kv.them(khoaKho(p, id), js));
          chuyenSk(p, { t: 'vsSk', id, sk: nhan, ...(c !== null ? { c } : {}) });
          return true;
        }
        case 'vsKq': {
          const p = cua(k);
          if (!p || p.chu !== k || !p.sk || m.id !== p.id) return true;
          p.kq = m.kq && typeof m.kq === 'object' ? m.kq : null;
          chuyenSk(p, { t: 'vsKq', id: p.id, kq: p.kq });
          return true;
        }
        case 'vsBan': {
          const p = cua(k);
          if (!p || p.chu !== k || !p.xem.size || !m.v || typeof m.v !== 'object') return true;
          const tin = JSON.stringify({ t: 'vsBan', v: m.v });
          if (tin.length > TOI_DA_BAN) return true;
          p.ban = tin;
          for (const x of nguoiXem(p)) if (!diSk(p, x)) o.guiTho(x, tin);
          return true;
        }
        case 'vsXem': {
          const p = phat.get(String(m.sid ?? ''));
          if (!p || p.chu === k || (k.ph && p.ph === k.ph) || !hienP(p)) { o.gui(k, { t: 'vsHet' }); return true; }
          k.xvSk = m.sk === 1;
          if (k.dangXem === p.khoa) return true;
          if (p.xem.size >= TOI_DA_NGUOI_XEM) { o.gui(k, { t: 'vsHet', day: true }); return true; }
          thoiXem(k);
          p.xem.add(k.sid);
          k.dangXem = p.khoa;
          const sk = diSk(p, k);
          o.gui(k, { t: 'vsVao', sid: p.khoa, ...thongTin(p), tt: p.tt, n: p.xem.size, ...(sk ? { sk: 1 } : {}) });
          if (sk) guiLai(p, k);
          else if (p.ban) o.guiTho(k, p.ban);
          if (!p.chu) o.gui(k, { t: 'vsMat', ...(p.dung ? { dung: 1 } : {}) });
          baoSo(p);
          return true;
        }
        case 'vsLai': {
          // Người xem thấy hở seq / vừa nối lại: gửi lại cả ván từ kho
          const p = k.dangXem ? phat.get(k.dangXem) : undefined;
          if (p && diSk(p, k)) guiLai(p, k);
          return true;
        }
        case 'vsBo': thoiXem(k); return true;
        case 'vsEm': {
          const e = String(m.e ?? '');
          // NGƯỜI CHƠI thả lại cho người xem (02.12.2026, chủ dự án: "bên chơi cũng cho icon chat vào") — cùng hạn mức
          const cuaMinh = cua(k);
          if (cuaMinh && !k.dangXem) {
            if (!QUICK_EMOJIS.includes(e)) return true;
            const t = now();
            const em = (k.em ?? []).filter((x) => x > t - EM_KHUNG_MS);
            if (em.length >= EM_TOI_DA) { k.em = em; return true; }
            em.push(t); k.em = em;
            for (const x of nguoiXem(cuaMinh)) o.gui(x, { t: 'vsEm', e, tu: k.ten, chu: true });
            return true;
          }
          const p = k.dangXem ? phat.get(k.dangXem) : undefined;
          if (!p || !p.tt || !QUICK_EMOJIS.includes(e)) return true;
          const t = now();
          const em = (k.em ?? []).filter((x) => x > t - EM_KHUNG_MS);
          if (em.length >= EM_TOI_DA) { k.em = em; return true; }
          em.push(t); k.em = em;
          // `tu` = tên người thả — app vẽ bong bóng "😂 Leo" như phòng online (EmojiBlast)
          if (p.chu) o.gui(p.chu, { t: 'vsEm', e, tu: k.ten });
          for (const x of nguoiXem(p)) o.gui(x, { t: 'vsEm', e, tu: k.ten, ...(x === k ? { toi: true } : {}) });
          return true;
        }
        default: return false;
      }
    },
    roi(k0) {
      const k = k0 as K;
      thoiXem(k);
      const p = cua(k);
      k.vs = undefined;
      if (p && p.chu === k) matChu(p);
    },
    doi() { if (phat.size) baoDs(); },
    ds,
    guiDs(k0) { o.gui(k0 as K, { t: 'vsDs', ds: ds() }); },
    coSk() { return !!kho(); },
    dong() { clearTimeout(hen); for (const p of phat.values()) clearTimeout(p.hen); }
  };
}
