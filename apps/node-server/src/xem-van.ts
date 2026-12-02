import { QUICK_EMOJIS } from '@mm/engine';

/**
 * XEM VÁN NGƯỜI KHÁC (02.12.2026, mockup duyệt https://claude.ai/artifact/LFxgEJ3vLzAfZuDUQSk2cC — chủ dự án: "cho phép người
 * chơi xem bất kỳ trận đấu nào của người khác và có thể thả icon như trận online, cho phép bật / tắt").
 *
 * Ván chơi một mình chạy HẲN trên máy người chơi (không có phòng ở máy chủ), nên đi nhờ KẾT NỐI SẢNH mà app vốn đã giữ khi
 * đang mở: một pod giữ sảnh → người chơi và người xem luôn cùng pod, không phải định tuyến giữa các pod như phòng online.
 *
 *  - Người chơi bật "Cho người khác xem" và đang trong ván → `{ t: 'vs', bat: true, tt }` (`tt` = cho người xem tương tác).
 *    Hết ván / rời bàn → `{ t: 'vs', bat: false }`. Loại ván lấy từ `hd` (hoạt động app đã khai cho trang quản trị).
 *  - TIẾT KIỆM (chủ dự án: "tốn quá thì tắt"): người chơi CHỈ gửi bàn (`vsBan`) khi máy chủ báo đang có người xem (`vsSo` n>0).
 *    Không ai xem thì sảnh chỉ biết "đang chơi". Người đầu tiên vào xem → `vsSo` → app gửi bàn ngay.
 *  - Người xem: `vsXem { sid }` → `vsVao` (ai, loại ván, số người xem) + bàn mới nhất; `vsBo` thôi xem; `vsEm { e }` thả emoji —
 *    người chơi tắt tương tác thì máy chủ nuốt (app người xem cũng khoá thanh emoji theo `tt`).
 *  - Danh sách cho sảnh: `{ t: 'vsDs', ds }` tới máy đang mở danh sách phòng (`xemPhong`), chỉ khi đổi.
 *  - Công tắc máy chủ: biến môi trường `XEM_VAN=0` → không mở module, lời chào không có `xv` → app ẩn hết tính năng.
 */
export const TOI_DA_NGUOI_XEM = 50;
/** Bàn 88 thẻ ngửa gần hết ~ 6 KB — trần 16 KB cho mỗi gói bàn, quá thì bỏ (không cắt). */
export const TOI_DA_BAN = 16_384;
/** Thả emoji: tối đa 6 cái mỗi 5 giây mỗi người xem. */
const EM_TOI_DA = 6;
const EM_KHUNG_MS = 5_000;
const GOM_DS_MS = 800;

export interface PhatSong { tt: boolean; ban: string | null; xem: Set<string>; luc: number }
/** Phần kết nối sảnh module này đọc / ghi. */
export interface KetNoiXv {
  sid: string; ten: string; mat: string; mau?: string;
  hd: Record<string, string | number | boolean> | null;
  vs?: PhatSong;
  /** sid người mình đang xem. */
  dangXem?: string;
  em?: number[];
  xemPhong?: boolean;
}
export interface DongXv {
  sid: string; ten: string; mat: string; mau?: string;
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
  dong(): void;
}

export function moXemVan<K extends KetNoiXv>(o: {
  ketNoi: Map<string, K>;
  gui(k: K, tin: unknown): void;
  guiTho(k: K, tin: string): void;
  hien(k: K): boolean;
  now?: () => number;
}): XemVan {
  const now = o.now ?? Date.now;
  let dsJson = '';
  let hen: ReturnType<typeof setTimeout> | undefined;

  function ds(): DongXv[] {
    const ra: DongXv[] = [];
    for (const k of o.ketNoi.values()) {
      if (!k.vs || !o.hien(k)) continue;
      ra.push({ sid: k.sid, ten: k.ten, mat: k.mat, ...(k.mau ? { mau: k.mau } : {}), hd: k.hd, n: k.vs.xem.size, tt: k.vs.tt, luc: k.vs.luc });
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
  /** Báo số người xem cho người chơi + mọi người xem. */
  function baoSo(chu: K): void {
    const vs = chu.vs;
    if (!vs) return;
    const n = vs.xem.size;
    // Danh sách người xem (tên + mặt + màu) — app vẽ bằng ChipXem như phòng online; tối đa 20 dòng
    const ds = [...vs.xem].slice(0, 20).flatMap((sid) => { const x = o.ketNoi.get(sid); return x ? [{ ten: x.ten, mat: x.mat, ...(x.mau ? { mau: x.mau } : {}) }] : []; });
    o.gui(chu, { t: 'vsSo', n, ds });
    for (const sid of vs.xem) { const x = o.ketNoi.get(sid); if (x) o.gui(x, { t: 'vsSo', n, ds }); }
    baoDs();
  }
  function thoiXem(k: K): void {
    const sid = k.dangXem;
    if (!sid) return;
    k.dangXem = undefined;
    const chu = o.ketNoi.get(sid);
    if (chu?.vs?.xem.delete(k.sid)) {
      if (!chu.vs.xem.size) chu.vs.ban = null;   // hết người xem: bỏ bàn cũ, lần sau người chơi gửi lại bản mới
      baoSo(chu);
    }
  }
  function ketThuc(chu: K): void {
    const vs = chu.vs;
    if (!vs) return;
    chu.vs = undefined;
    for (const sid of vs.xem) {
      const x = o.ketNoi.get(sid);
      if (x && x.dangXem === chu.sid) { x.dangXem = undefined; o.gui(x, { t: 'vsHet' }); }
    }
    baoDs();
  }

  return {
    tin(k0, m) {
      const k = k0 as K;
      switch (m.t) {
        case 'vs': {
          if (m.bat !== true) { ketThuc(k); return true; }
          const tt = m.tt !== false;
          if (!k.vs) {
            k.vs = { tt, ban: null, xem: new Set(), luc: now() };
            // Đang xem ván người khác mà bắt đầu ván mình: thôi xem
            thoiXem(k);
          } else if (k.vs.tt !== tt) {
            k.vs.tt = tt;
            for (const sid of k.vs.xem) { const x = o.ketNoi.get(sid); if (x) o.gui(x, { t: 'vsTt', tt }); }
          }
          baoDs();
          return true;
        }
        case 'vsBan': {
          const vs = k.vs;
          if (!vs || !vs.xem.size || !m.v || typeof m.v !== 'object') return true;
          const tin = JSON.stringify({ t: 'vsBan', v: m.v });
          if (tin.length > TOI_DA_BAN) return true;
          vs.ban = tin;
          for (const sid of vs.xem) { const x = o.ketNoi.get(sid); if (x) o.guiTho(x, tin); }
          return true;
        }
        case 'vsXem': {
          const chu = o.ketNoi.get(String(m.sid ?? ''));
          if (!chu || chu === k || !chu.vs || !o.hien(chu)) { o.gui(k, { t: 'vsHet' }); return true; }
          if (k.dangXem === chu.sid) return true;
          if (chu.vs.xem.size >= TOI_DA_NGUOI_XEM) { o.gui(k, { t: 'vsHet', day: true }); return true; }
          thoiXem(k);
          chu.vs.xem.add(k.sid);
          k.dangXem = chu.sid;
          o.gui(k, { t: 'vsVao', sid: chu.sid, ten: chu.ten, mat: chu.mat, ...(chu.mau ? { mau: chu.mau } : {}), hd: chu.hd, tt: chu.vs.tt, n: chu.vs.xem.size });
          if (chu.vs.ban) o.guiTho(k, chu.vs.ban);
          baoSo(chu);
          return true;
        }
        case 'vsBo': thoiXem(k); return true;
        case 'vsEm': {
          const e = String(m.e ?? '');
          // NGƯỜI CHƠI thả lại cho người xem (02.12.2026, chủ dự án: "bên chơi cũng cho icon chat vào") — cùng hạn mức
          if (k.vs && !k.dangXem) {
            if (!QUICK_EMOJIS.includes(e)) return true;
            const t = now();
            const em = (k.em ?? []).filter((x) => x > t - EM_KHUNG_MS);
            if (em.length >= EM_TOI_DA) { k.em = em; return true; }
            em.push(t); k.em = em;
            for (const sid of k.vs.xem) { const x = o.ketNoi.get(sid); if (x) o.gui(x, { t: 'vsEm', e, tu: k.ten, chu: true }); }
            return true;
          }
          const chu = k.dangXem ? o.ketNoi.get(k.dangXem) : undefined;
          if (!chu?.vs || !chu.vs.tt || !QUICK_EMOJIS.includes(e)) return true;
          const t = now();
          const em = (k.em ?? []).filter((x) => x > t - EM_KHUNG_MS);
          if (em.length >= EM_TOI_DA) { k.em = em; return true; }
          em.push(t); k.em = em;
          // `tu` = tên người thả — app vẽ bong bóng "😂 Leo" như phòng online (EmojiBlast)
          o.gui(chu, { t: 'vsEm', e, tu: k.ten });
          for (const sid of chu.vs.xem) { const x = o.ketNoi.get(sid); if (x) o.gui(x, { t: 'vsEm', e, tu: k.ten, ...(x === k ? { toi: true } : {}) }); }
          return true;
        }
        default: return false;
      }
    },
    roi(k0) { const k = k0 as K; thoiXem(k); ketThuc(k); },
    doi() { if ([...o.ketNoi.values()].some((k) => k.vs)) baoDs(); },
    ds,
    guiDs(k0) { o.gui(k0 as K, { t: 'vsDs', ds: ds() }); },
    dong() { clearTimeout(hen); }
  };
}
