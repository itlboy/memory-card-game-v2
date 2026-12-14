import { t, type KhoaDich } from './i18n';

/**
 * SỔ CẢNH KẾT VÁN — bộ mới theo mockup chủ dự án duyệt 11.10.2026
 * (https://claude.ai/artifact/YQ6amnuWjzsHQeisNB1iC4), THAY HẲN bộ cũ.
 *
 * Bộ cũ là 4–5 hình nền mỗi kết cục, bốc ngẫu nhiên theo seed, KHÔNG chạm tới
 * bàn thẻ. Bộ mới là MỘT CẢNH CỐ ĐỊNH CHO MỖI TÌNH HUỐNG, và cảnh dùng chính
 * bàn thẻ: thắng thì cả bàn gợn sóng, thua thì lá chưa ghép rơi xuống. Vì thế
 * luật "≥4 hình mỗi kết cục" cũ đã bỏ (quyết định của chủ dự án).
 *
 * Chia việc:
 *  - ở đây: chọn cảnh, mốc thời gian, lời thoại, và phần CHUYỂN ĐỘNG BẰNG JS
 *    (hạt trên canvas, lá bài, rung màn);
 *  - `styles/ketcuc-fx.css`: chữ lớn, băng kỷ lục, máy trêu, hai nửa màn hoà
 *    (CSS animation có delay — dựng được cả trong test DOM);
 *  - `KetCucFx.vue`: component DUY NHẤT, gắn hai phần trên vào màn.
 *  - TIẾNG vẫn ở chỗ gọi (`sfx.victory/lose/defeat/win`, `sfx.kyLuc`), mốc khớp
 *    với mốc hình dưới đây.
 *
 * Hạt canvas (BoHat) nay chỉ còn MoKhoaFx dùng; cảnh kết ván vẽ pháo bằng CSS
 * transform/opacity (lặp mãi được mà không chặn cú chạm — xem styles/ketcuc-fx.css).
 */

/** Kết cục dưới góc nhìn CỦA NGƯỜI ĐANG NGỒI TRƯỚC MÁY — không phải của bàn. */
export type LoaiKetCuc = 'thang' | 'thua' | 'hoa';

/** Bốn cảnh. Thua MÁY dùng chung cảnh thua với thua người (chủ dự án 14.10.2026: đấu
 *  máy hiện như đấu người — bỏ cảnh "máy trêu" và câu trêu riêng từng mức máy). */
export type CanhKetCuc = 'thang' | 'ky-luc' | 'thua' | 'hoa';

export const TEN_CANH: Record<CanhKetCuc, string> = {
  thang: 'Chiến thắng', 'ky-luc': 'Kỷ lục mới', thua: 'Thua rồi', hoa: 'Hoà'
};

/* BIẾN THỂ (pháo giấy / pháo hoa đêm / vương miện / sư tử khóc) BỎ 14.12.2026: thay bằng MỘT cảnh mỗi
   kết cục + 10 con vật bốc theo seed (`lib/ketcuc-hinh.ts`, mockup chủ dự án duyệt). */

export function chonCanh(loai: LoaiKetCuc, o: { kyLuc?: boolean } = {}): CanhKetCuc {
  if (loai === 'hoa') return 'hoa';
  if (loai === 'thang') return o.kyLuc ? 'ky-luc' : 'thang';
  return 'thua';
}

/**
 * Bảng kết quả hiện sau bao lâu. Cảnh chạy XONG phần chính trước mốc này; sau
 * đó bảng nằm đè, hiệu ứng còn lại (hạt rơi nốt) chạy phía sau nó.
 */
export const HIEN_BANG_MS: Record<CanhKetCuc, number> = {
  // Ba cảnh THÚ (18.10.2026) cùng một nhịp: thú nảy 0,15s, chữ đập 0,35s, thú cử động
  // từ 0,8s — thua/hoà không còn chữ rơi từng ký tự nên ngang mốc thắng.
  // 14.12.2026 chủ dự án: "thời gian chạy hiệu ứng dài hơn chút" → +1,2 s (cảnh vẫn chạy tiếp sau bảng)
  thang: 3500, 'ky-luc': 3800, thua: 3500, hoa: 3500
};



/** Dòng an ủi khi thua MỘT MÌNH (hết giờ/mạng): nói đúng còn thiếu bao nhiêu — lý do
 *  để bấm Chơi lại. Thua người/máy thì KHÔNG hiện: bàn đã sạch, câu đó vô nghĩa. */
export function dongAnUi(capConLai: number): string {
  return capConLai > 0 ? t('fx.conCap', { n: capConLai }) : t('fx.suytNua');
}

/* ---------- hạt: pháo giấy, lấp lánh, bụi — một canvas, tự dừng ---------- */

interface Hat {
  loai: 'giay' | 'sao' | 'bui' | 'giot' | 'xu' | 'tro';
  x: number; y: number; vx: number; vy: number;
  trong: number; can: number; q: number; vq: number; r: number; mau: string; song: number;
}

export const MAU_GIAY = ['#ffd76a', '#f0a500', '#8b7dff', '#ff5fa8', '#3ddc97', '#7ad7ff', '#ffffff'];
/** Trần số hạt: điện thoại yếu vẫn giữ được nhịp. */
const TRAN_HAT = 260;

export class BoHat {
  private hat: Hat[] = [];
  private raf = 0;
  private c2: CanvasRenderingContext2D | null;
  constructor(private cv: HTMLCanvasElement) {
    this.c2 = cv.getContext('2d');
    this.coKhung();
  }
  /*
   * KÍCH THƯỚC LẤY TỪ CHÍNH CANVAS, KHÔNG PHẢI CỬA SỔ — lớp hiệu ứng nằm trong
   * cột game (#app), trên máy tính cột hẹp hơn cửa sổ nhiều. Bản cũ dùng
   * innerWidth nên pháo giấy/xu rơi cả ngoài cột (chủ dự án báo 12.10.2026).
   */
  w = 0; h = 0;
  coKhung(): void {
    const k = Math.min(2, globalThis.devicePixelRatio || 1);
    this.w = this.cv.clientWidth || innerWidth; this.h = this.cv.clientHeight || innerHeight;
    this.cv.width = this.w * k; this.cv.height = this.h * k;
    this.c2?.setTransform(k, 0, 0, k, 0, 0);
  }
  get so(): number { return this.hat.length; }
  /** Đổi toạ độ màn hình (getBoundingClientRect) sang toạ độ trong canvas. */
  diem(x: number, y: number): [number, number] {
    const r = this.cv.getBoundingClientRect();
    return [x - r.left, y - r.top];
  }
  private them(h: Hat): void {
    if (this.hat.length >= TRAN_HAT) return;
    this.hat.push(h);
    if (!this.raf) this.raf = requestAnimationFrame(this.ve);
  }
  phao(x: number, y: number, goc: number, so: number, luc = 13): void {
    for (let i = 0; i < so; i++) {
      const g = goc + (Math.random() - 0.5) * 0.7, v = luc * (0.6 + Math.random() * 0.6);
      this.them({ loai: 'giay', x, y, vx: Math.cos(g) * v, vy: Math.sin(g) * v, trong: 0.32, can: 0.985,
        q: Math.random() * 6, vq: (Math.random() - 0.5) * 0.4, r: 4 + Math.random() * 4, mau: MAU_GIAY[i % MAU_GIAY.length]!, song: 160 + Math.random() * 60 });
    }
  }
  long(x: number, y: number, so: number, mau: readonly string[], luc = 6): void {
    for (let i = 0; i < so; i++) {
      const g = Math.random() * 6.28, v = luc * (0.3 + Math.random());
      this.them({ loai: 'sao', x, y, vx: Math.cos(g) * v, vy: Math.sin(g) * v, trong: 0.05, can: 0.955,
        q: 0, vq: 0.1, r: 3 + Math.random() * 4, mau: mau[i % mau.length]!, song: 50 + Math.random() * 40 });
    }
  }
  mua(so: number, mau: readonly string[]): void {
    for (let i = 0; i < so; i++) {
      this.them({ loai: 'giay', x: Math.random() * this.w, y: -10, vx: (Math.random() - 0.5) * 2, vy: 1 + Math.random() * 2,
        trong: 0.05, can: 0.995, q: Math.random() * 6, vq: 0.1, r: 4, mau: mau[i % mau.length]!, song: 220 });
    }
  }
  /** Giọt mưa rơi thẳng từ dải [x0, x1] ở độ cao y. */
  giot(x0: number, x1: number, y: number, so: number): void {
    for (let i = 0; i < so; i++) {
      this.them({ loai: 'giot', x: x0 + Math.random() * (x1 - x0), y, vx: -0.6, vy: 6 + Math.random() * 3,
        trong: 0.25, can: 1, q: 0, vq: 0, r: 7 + Math.random() * 5, mau: 'rgba(150,190,255,.85)', song: 48 });
    }
  }
  /** Đồng xu vàng rơi xoay (vương miện). */
  xu(so: number): void {
    for (let i = 0; i < so; i++) {
      this.them({ loai: 'xu', x: Math.random() * this.w, y: -16 - Math.random() * 60, vx: (Math.random() - 0.5) * 1.5, vy: 2 + Math.random() * 3,
        trong: 0.18, can: 0.995, q: Math.random() * 6, vq: 0.15 + Math.random() * 0.15, r: 7 + Math.random() * 4, mau: '#ffd76a', song: 200 });
    }
  }
  /** Tro bay theo gió (tan thành tro): bụi xám lẫn than đỏ, gió thổi sang phải. */
  tro(x: number, y: number, w: number, h: number, so: number): void {
    for (let i = 0; i < so; i++) {
      this.them({ loai: 'tro', x: x + Math.random() * w, y: y + Math.random() * h, vx: 2 + Math.random() * 4, vy: -1.2 + Math.random() * 1.6,
        trong: -0.015, can: 0.985, q: 0, vq: 0, r: 1.2 + Math.random() * 2.4,
        mau: i % 7 === 0 ? 'rgba(255,120,60,.95)' : `rgba(${190 + (i % 3) * 20},${195 + (i % 3) * 20},${215 + (i % 3) * 15},.85)`, song: 70 + Math.random() * 40 });
    }
  }
  bui(x: number, y: number, so: number): void {
    for (let i = 0; i < so; i++) {
      this.them({ loai: 'bui', x: x + (Math.random() - 0.5) * 40, y, vx: (Math.random() - 0.5) * 1.2, vy: -Math.random() * 1.4,
        trong: -0.01, can: 0.99, q: 0, vq: 0, r: 1.5 + Math.random() * 2.5, mau: 'rgba(160,166,200,.7)', song: 90 });
    }
  }
  private ve = (): void => {
    const c = this.c2;
    this.raf = 0;
    if (!c) { this.hat = []; return; }
    const w = this.w, h = this.h;
    c.clearRect(0, 0, w, h);
    this.hat = this.hat.filter((p) => p.song > 0 && p.y < h + 40);
    for (const p of this.hat) {
      p.vy += p.trong; p.vx *= p.can; p.vy *= p.can; p.x += p.vx; p.y += p.vy; p.q += p.vq; p.song--;
      c.save(); c.globalAlpha = Math.min(1, p.song / 30); c.translate(p.x, p.y); c.rotate(p.q); c.fillStyle = p.mau;
      if (p.loai === 'giay') c.fillRect(-p.r, -p.r * 0.45, p.r * 2, p.r * 0.9 * Math.abs(Math.cos(p.q * 2)));
      else if (p.loai === 'giot') { c.rotate(-p.q); c.fillRect(-1, -p.r, 2, p.r); }
      else if (p.loai === 'xu') {
        // Đồng xu xoay: ellipse co theo cos góc, mặt sáng/tối đổi khi lật
        const k = Math.max(0.12, Math.abs(Math.cos(p.q)));
        c.rotate(-p.q);
        c.fillStyle = Math.cos(p.q) > 0 ? '#ffd76a' : '#d99a00';
        c.beginPath(); c.ellipse(0, 0, p.r * k, p.r, 0, 0, 7); c.fill();
        c.fillStyle = 'rgba(255,255,255,.55)';
        c.beginPath(); c.ellipse(-p.r * k * 0.3, -p.r * 0.35, p.r * k * 0.25, p.r * 0.25, 0, 0, 7); c.fill();
      }
      else if (p.loai === 'sao') {
        c.beginPath();
        for (let i = 0; i < 8; i++) { const rr = i % 2 ? p.r * 0.35 : p.r; c.lineTo(Math.cos(i * Math.PI / 4) * rr, Math.sin(i * Math.PI / 4) * rr); }
        c.fill();
      } else { c.beginPath(); c.arc(0, 0, p.r, 0, 7); c.fill(); }
      c.restore();
    }
    if (this.hat.length) this.raf = requestAnimationFrame(this.ve);
  };
  dung(): void {
    cancelAnimationFrame(this.raf); this.raf = 0; this.hat = [];
    this.c2?.clearRect(0, 0, this.w, this.h);
  }
}

/* ---------- chạy một cảnh ---------- */

export interface SanKhau {
  /** Lá bài trên bàn đang chơi (`.board button.card`). */
  la(): HTMLElement[];
  ban(): HTMLElement | null;
  /** Phần tử để rung màn. */
  man(): HTMLElement | null;
  rung(soNhip: number): void;
  giamChuyenDong: boolean;
}

/**
 * Chạy phần JS của cảnh. Trả về hàm dọn: huỷ hẹn giờ, huỷ MỌI animation đã gắn
 * lên lá bài / bàn / màn (lá rơi trả về chỗ cũ trước khi bàn mới dựng lên).
 *
 * Dùng thuộc tính RIÊNG `translate`/`rotate`/`scale` chứ không `transform`:
 * lá bài đang dùng `transform` cho cú lật, ghi đè nó là lá lật ngược lại và lộ
 * mặt (luật "không lộ bài, kể cả trong một khung hình").
 */
export function chayCanh(canh: CanhKetCuc, s: SanKhau): () => void {
  const hen: ReturnType<typeof setTimeout>[] = [];
  const anim: Animation[] = [];
  const sau = (ms: number, f: () => void) => hen.push(setTimeout(f, s.giamChuyenDong ? Math.min(ms, 60) : ms));
  const gan = (el: Element | null, kf: Keyframe[], o: KeyframeAnimationOptions) => {
    if (!el || typeof (el as HTMLElement).animate !== 'function') return;
    anim.push((el as HTMLElement).animate(kf, s.giamChuyenDong ? { ...o, duration: 1 } : o));
  };
  const giam = s.giamChuyenDong;
  const rungMan = () => { if (!giam) gan(s.man(), [
    { translate: '0 0' }, { translate: '-4px 2px' }, { translate: '6px -3px' }, { translate: '-6px 3px' },
    { translate: '6px -3px' }, { translate: '-3px 1px' }, { translate: '0 0' }], { duration: 500 }); };

  switch (canh) {
    case 'thang':
    case 'ky-luc': {
      // Gợn sóng toả từ tâm bàn, mỗi lá nảy 1,1 (bàn còn lộ một nhịp trước khi nền màu phủ kín)
      const ban = s.ban()?.getBoundingClientRect();
      if (ban && !giam) {
        const cx = ban.left + ban.width / 2, cy = ban.top + ban.height / 2;
        for (const el of s.la()) {
          const r = el.getBoundingClientRect();
          const d = Math.hypot(r.left + r.width / 2 - cx, r.top + r.height / 2 - cy);
          gan(el, [{ scale: '1' }, { scale: '1.1' }, { scale: '1' }], { duration: 360, delay: d * 0.9, easing: 'ease-out' });
        }
      }
      // Con vật đáp đất (~0,45s) + vương miện cắm xuống (~1,0s); pháo hoa nổ (0,6s + 0,25s/quả) mỗi quả một chạm nhẹ
      sau(450, () => { rungMan(); s.rung(6); });
      for (const t of [600, 850, 1100, 1350]) sau(t, () => s.rung(1));
      if (canh === 'ky-luc') sau(1500, () => s.rung(6));
      break;
    }
    case 'thua':
      // Con vật rơi phịch (0,45s); sấm chớp mỗi 2,2s từ 0,7s (khớp `kc-chop`) — rung theo hai lần sét đầu
      s.rung(1);
      sau(450, () => s.rung(2));
      for (const t of [700, 2900]) sau(t, () => { rungMan(); s.rung(3); });
      break;
    case 'hoa':
      // Hai con lao vào đập "bốp" (0,55s), rồi pháo hoa
      sau(550, () => { rungMan(); s.rung(4); });
      for (const t of [600, 850, 1100]) sau(t, () => s.rung(1));
      break;
  }

  return () => {
    hen.forEach(clearTimeout);
    for (const a of anim) { try { a.cancel(); } catch { /* đã gỡ */ } }
  };
}

/* ---------- huy hiệu danh hiệu theo bậc ---------- */

export type BacDanhHieu = 'dong' | 'bac' | 'vang' | 'bi-mat';
/** Màu của từng bậc. Tên bậc ở từ điển (`fx.bac.<bậc>`). */
export const MAU_BAC: Record<BacDanhHieu, { a: string; b: string; tia: string }> = {
  dong: { a: '#f3b27a', b: '#b56a33', tia: 'rgba(243,178,122,.28)' },
  bac: { a: '#eef2ff', b: '#9aa6c8', tia: 'rgba(220,228,255,.3)' },
  vang: { a: '#ffd76a', b: '#f0a500', tia: 'rgba(255,215,106,.38)' },
  'bi-mat': { a: '#b9f3ff', b: '#7a7dff', tia: 'rgba(185,243,255,.4)' }
};
