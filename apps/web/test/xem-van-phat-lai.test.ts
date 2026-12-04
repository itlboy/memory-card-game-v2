import { afterEach, describe, expect, it, vi } from 'vitest';
import { effectScope, type EffectScope } from 'vue';
import { Rng, type GameConfig, type MemoryGame } from '@mm/engine';

/**
 * XEM VÁN BẰNG SỰ KIỆN — HAI ĐẦU APP (04.12.2026). Một phiên NGƯỜI CHƠI (useGameSession thật, vòng rAF thật trên đồng hồ ảo)
 * phát qua lib/xem-van; "máy chủ" giả chuyển tin như xem-van.ts; một phiên NGƯỜI XEM (useGameSession chế độ xem) phát lại.
 * Hết ván: engine hai bên phải trùng `snapshot()` từng byte, kể cả khi người xem vào GIỮA ván (tua nhanh) hay người chơi
 * mất kết nối một quãng (gửi bù sau `vsCo`).
 */
const SYM = ['🐶', '🐱', '🦊', '🐻', '🐼', '🐨', '🦁', '🐯', '🐵', '🐷', '🐸', '🐧', '🦉', '🦋', '🐢', '🐬', '🦄', '🐔'];
let scope: EffectScope;
afterEach(() => { scope?.stop(); vi.useRealTimers(); });

async function dung() {
  vi.resetModules();
  vi.useFakeTimers({ now: 1_764_806_400_000 });
  const xv = await import('@/lib/xem-van');
  const { useGameSession } = await import('@/composables/useGameSession');
  let mang = true;
  const di: Record<string, unknown>[] = [];
  xv.datCuaGuiXv((m) => { if (!mang) return false; di.push(m as Record<string, unknown>); return true; });
  xv.noiLaiXv(true, true);
  scope = effectScope();
  let nguoi!: ReturnType<typeof useGameSession>;
  let xem!: ReturnType<typeof useGameSession>;
  scope.run(() => {
    nguoi = useGameSession();
    xem = useGameSession({ xem: { dongHo: xv.dongHoXem, moiKhung: xv.khungXem } });
  });
  /** "Máy chủ" giả: những gì người chơi gửi theo đường sự kiện → chuyển cho người xem (như xem-van.ts `chuyenSk`). */
  let doc = 0;
  const kho: { dau: unknown; sk: unknown[] } = { dau: null, sk: [] };
  let dangXem = false;
  function chuyen(): void {
    for (; doc < di.length; doc++) {
      const m = di[doc]!;
      if (m.t === 'vsDau') { kho.dau = m.d; kho.sk = []; }
      if (m.t === 'vsSk') kho.sk.push(...(m.sk as unknown[]));
      if (dangXem && (m.t === 'vsDau' || m.t === 'vsSk' || m.t === 'vsKq')) xv.nhanTinXv(m);
    }
  }
  function vaoXem(): void {
    xv.datPhienXem(xem);
    xv.xemVanCua('k1');
    xv.nhanTinXv({ t: 'vsVao', sid: 'k1', ten: 'Mia', mat: '🐼', hd: null, tt: true, n: 1, sk: 1 });
    dangXem = true;
    if (kho.dau) xv.nhanTinXv({ t: 'vsLai', id: (kho.dau as { id: string }).id, d: kho.dau, sk: kho.sk, c: Date.now() });
  }
  return { xv, nguoi, xem, di, chuyen, vaoXem, kho, datMang: (v: boolean) => { mang = v; } };
}

/** Chơi kiểu người: 0,3–1,2 giây một lần chạm, biết đôi một nửa số lần. */
async function choi(s: { nguoi: { flip(i: number): void; game: { value: MemoryGame | null } }; chuyen(): void }, r: Rng, buoc: number, moiBuoc?: (i: number) => void): Promise<void> {
  for (let i = 0; i < buoc; i++) {
    await vi.advanceTimersByTimeAsync(300 + r.int(900));
    const g = s.nguoi.game.value!;
    if (g.finished) break;
    let o = r.int(g.cards.length);
    const mo = g.selection[0];
    if (mo !== undefined && r.next() < 0.5) o = g.cards.find((c) => c.index !== mo && !c.blank && c.pairId === g.cards[mo]!.pairId)?.index ?? o;
    s.nguoi.flip(o);
    await vi.advanceTimersByTimeAsync(0);
    s.chuyen();
    moiBuoc?.(i);
  }
}

const CFG: GameConfig = { mode: 'survival', cols: 6, rows: 4, symbols: SYM, seed: 4711, lives: 4, specialRate: 0.5, shuffleCount: 3, peekMs: 2000 };

describe('người xem phát lại khớp người chơi', () => {
  it('xem từ đầu: cùng ảnh chụp engine, cùng điểm / chuỗi / mạng; nước được phát trễ đúng khoảng đệm', async () => {
    const s = await dung();
    s.vaoXem();
    s.nguoi.start(CFG);
    s.xv.phatVan(() => ({ k: 'cap' }), 250, { s: s.nguoi, lv: 7 });
    s.chuyen();
    expect(s.di.find((m) => m.t === 'vs')).toMatchObject({ bat: true, sk: 1 });
    const dau = s.di.find((m) => m.t === 'vsDau')!.d as { cfg: GameConfig; ui: { lv: number; back: string }; cd?: number };
    expect(dau.cfg.seed).toBe(4711);
    expect(dau.ui).toEqual({ back: s.nguoi.backStyle.value, lv: 7 });
    expect(dau.cd).toBe(3000);   // Chớp nhoáng: đếm ngược trước ván
    // ảnh chụp KHÔNG gửi khi không ai cần (vsSo.ban = false)
    s.xv.nhanTinXv({ t: 'vsSo', n: 1, ds: [], ban: false });
    await vi.advanceTimersByTimeAsync(4000);
    s.chuyen();
    expect(s.di.some((m) => m.t === 'vsBan')).toBe(false);
    await choi(s, new Rng(1), 400, () => {
      // giữa ván: người xem chậm hơn người chơi KHÔNG quá đệm + 1 khung
      expect(s.xem.game.value!.moves).toBeLessThanOrEqual(s.nguoi.game.value!.moves);
    });
    await vi.advanceTimersByTimeAsync(3000);
    s.chuyen();
    expect(s.nguoi.game.value!.finished).toBe(true);
    expect(s.xem.game.value!.snapshot()).toBe(s.nguoi.game.value!.snapshot());
    expect(s.xem.summary.value).toEqual(s.nguoi.summary.value);
    expect(s.xem.backStyle.value).toBe(s.nguoi.backStyle.value);
    expect(s.xv.cheDoXem.value).toBe('sk');
  });

  it('vào GIỮA ván: tua nhanh tới hiện tại (không chờ phát lại từng nước), rồi xem tiếp khớp tới cuối', async () => {
    const s = await dung();
    s.nguoi.start({ ...CFG, seed: 99, peekMs: 0 });
    s.xv.phatVan(() => ({ k: 'cap' }), 250, { s: s.nguoi });
    const r = new Rng(2);
    await choi(s, r, 14);
    s.vaoXem();
    await vi.advanceTimersByTimeAsync(100);
    // đã bắt kịp gần như tức thì (chỉ còn đúng các nước trong khoảng đệm)
    expect(s.nguoi.game.value!.moves - s.xem.game.value!.moves).toBeLessThanOrEqual(1);
    await choi(s, r, 400);
    await vi.advanceTimersByTimeAsync(3000);
    expect(s.xem.game.value!.snapshot()).toBe(s.nguoi.game.value!.snapshot());
  });

  it('người chơi MẤT KẾT NỐI một quãng: nước không đi được thì giữ lại, máy chủ báo vsCo → gửi bù đủ, khớp', async () => {
    const s = await dung();
    s.vaoXem();
    s.nguoi.start({ ...CFG, seed: 5, peekMs: 0 });
    s.xv.phatVan(() => ({ k: 'cap' }), 250, { s: s.nguoi });
    const r = new Rng(3);
    await choi(s, r, 6);
    const seqTruoc = s.kho.sk.length;
    s.datMang(false);
    s.xv.matNoiXv();
    await choi(s, r, 8);
    expect(s.kho.sk.length).toBe(seqTruoc);
    // nối lại: máy chủ (còn giữ ván) báo đang có tới đâu
    s.datMang(true);
    s.xv.noiLaiXv(true, true);
    s.xv.nhanTinXv({ t: 'vsCo', id: (s.kho.dau as { id: string }).id, seq: seqTruoc });
    s.chuyen();
    expect(s.kho.sk.length).toBe(s.nguoi.vanGhi.value!.ghi.nuoc.length);
    await choi(s, r, 400);
    await vi.advanceTimersByTimeAsync(3000);
    expect(s.xem.game.value!.snapshot()).toBe(s.nguoi.game.value!.snapshot());
  });

  it('ảnh chụp: gói rơi lúc socket chưa mở được gửi lại (lỗi `banCuoi` cũ)', async () => {
    const s = await dung();
    s.xv.phatVan(() => ({ k: 'cap', a: 1 }));
    s.datMang(false);
    s.xv.nhanTinXv({ t: 'vsSo', n: 1, ds: [] });
    await vi.advanceTimersByTimeAsync(600);
    expect(s.di.some((m) => m.t === 'vsBan')).toBe(false);
    s.datMang(true);
    await vi.advanceTimersByTimeAsync(600);
    expect(s.di.filter((m) => m.t === 'vsBan')).toHaveLength(1);
  });

  it('người xem thấy hở seq → xin lại cả ván (vsLai), có hãm 2 giây', async () => {
    const s = await dung();
    s.vaoXem();
    s.xv.nhanTinXv({ t: 'vsDau', d: { id: 'v9', t0: Date.now(), cfg: { ...CFG, peekMs: 0 } } });
    s.xv.nhanTinXv({ t: 'vsSk', id: 'v9', sk: [[1, 0, 0]] });
    s.xv.nhanTinXv({ t: 'vsSk', id: 'v9', sk: [[3, 2, 500, 1]] });
    s.xv.nhanTinXv({ t: 'vsSk', id: 'v9', sk: [[4, 2, 600, 2]] });
    expect(s.di.filter((m) => m.t === 'vsLai')).toHaveLength(1);
  });

  it('người chơi mất kết nối / mình mất kết nối: cờ cho màn xem, không đẩy ra', async () => {
    const s = await dung();
    s.vaoXem();
    s.xv.nhanTinXv({ t: 'vsMat' });
    expect(s.xv.nguoiMat.value).toBe(true);
    expect(s.xv.vanHet.value).toBe(false);
    s.xv.nhanTinXv({ t: 'vsVe' });
    expect(s.xv.nguoiMat.value).toBe(false);
    s.xv.matNoiXv();
    expect(s.xv.toiMatNoi.value).toBe(true);
    s.xv.noiLaiXv(true, true);
    expect(s.xv.toiMatNoi.value).toBe(false);
    expect(s.di.at(-1)).toEqual({ t: 'vsXem', sid: 'k1', sk: 1 });
  });

  it('VÀO NỀN: nước "tạm dừng" đi NGAY khi sảnh sắp đóng (xaXv), không chờ microtask', async () => {
    const s = await dung();
    s.nguoi.start({ ...CFG, seed: 8, peekMs: 0 });
    s.xv.phatVan(() => ({ k: 'cap' }), 250, { s: s.nguoi });
    await choi(s, new Rng(4), 3);
    const truoc = s.di.length;
    s.nguoi.pause();
    s.xv.xaXv();   // đồng bộ — đúng chỗ sanh.ts gọi trước dong()
    const moi = s.di.slice(truoc).filter((m) => m.t === 'vsSk').flatMap((m) => m.sk as number[][]);
    expect(moi.some((n) => n[1] === 3)).toBe(true);
    // microtask hẹn trước đó không gửi trùng
    await vi.advanceTimersByTimeAsync(0);
    expect(s.di.slice(truoc).filter((m) => m.t === 'vsSk')).toHaveLength(1);
  });

  it('người chơi mất kết nối → ĐÓNG BĂNG đồng hồ người xem (không chạy rồi giật lùi); về lại thì chạy tiếp', async () => {
    const s = await dung();
    s.vaoXem();
    s.nguoi.start({ ...CFG, mode: 'time', timeLimit: 120, seed: 12, peekMs: 0, lives: null });
    s.xv.phatVan(() => ({ k: 'cap' }), 250, { s: s.nguoi });
    const r = new Rng(5);
    await choi(s, r, 4);
    await vi.advanceTimersByTimeAsync(1000);
    s.xv.nhanTinXv({ t: 'vsMat' });
    await vi.advanceTimersByTimeAsync(50);   // một khung hình để `now` của phiên xem bám giờ đã đóng băng
    const dung1 = s.xem.elapsed.value;
    await vi.advanceTimersByTimeAsync(5000);
    expect(s.xem.elapsed.value).toBe(dung1);
    expect(s.xv.nguoiMatDung.value).toBe(false);
    s.xv.nhanTinXv({ t: 'vsVe' });
    await vi.advanceTimersByTimeAsync(1000);
    expect(s.xem.elapsed.value).toBeGreaterThan(dung1 + 5);
    // vào nền sau khi tạm dừng: máy chủ báo kèm `dung` → màn xem báo tạm dừng
    s.xv.nhanTinXv({ t: 'vsMat', dung: 1 });
    expect(s.xv.nguoiMatDung.value).toBe(true);
    s.xv.nhanTinXv({ t: 'vsVe' });
    expect(s.xv.nguoiMatDung.value).toBe(false);
    // ván vẫn khớp tới cuối
    await choi(s, r, 400);
    await vi.advanceTimersByTimeAsync(3000);
    expect(s.xem.game.value!.snapshot()).toBe(s.nguoi.game.value!.snapshot());
  });

  it('sanh.ts: vào nền đóng TRỄ, đẩy nước còn treo (xaXv) rồi mới đóng; pagehide cũng đẩy', async () => {
    const { readFileSync } = await import('node:fs');
    const src = readFileSync('src/lib/sanh.ts', 'utf8');
    expect(src).toMatch(/setTimeout\(\(\) => \{ henDong = undefined; if \(!nenMo\(\)\) \{ xaXv\(\); dong\(\); \} \}, TRE_DONG_MS\)/);
    expect(src).toContain("window.addEventListener('pagehide', () => xaXv())");
    expect(readFileSync('src/components/GameScreen.vue', 'utf8')).toContain("window.addEventListener('pagehide', boTrang)");
  });
});
