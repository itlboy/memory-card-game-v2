/**
 * ĐO ĐỘ KHÓ THỬ THÁCH HÀNG NGÀY — công cụ đo, KHÔNG phải test thường (01.12.2026).
 * Chạy: DO_TTN=1 pnpm --filter web exec vitest run test/do-thu-thach.test.ts
 *
 * Chủ dự án: "trước mắt bạn nên xác định được thế nào là dễ thế nào là khó đã; nếu không xác định được thì khó lòng mà làm tốt".
 * ĐỊNH NGHĨA (chuẩn dùng mỗi lần chỉnh độ khó):
 *  - Người chơi chuẩn của bậc = máy tương ứng (Đồng–Vàng: Gà cứng · Bạch kim: Báo đen · Kim cương: Rồng thần), nhịp 1,25 s/lá
 *    (nhịp đã khớp người thật ở chiến dịch), mô hình nhớ của `choi` trong packages/engine/test/do-chien-dich.test.ts.
 *  - p1 = % qua ngay lượt 1 · p4 = % qua trong 4 lượt = 1 − (1 − p1)^4 · trọn ngày = tích p4 bốn cửa.
 *  - Thang theo p1: Rất dễ ≥ 90 · Dễ 70–90 · Vừa 40–70 · Khó 15–40 · Rất khó < 15.
 *  - MỤC TIÊU: cửa 1 Dễ (~85) · cửa 2 Vừa (~55) · cửa 3 Khó (~35) · cửa 4 Khó (~20) → trọn ngày ~45%.
 *  - Có GA (`thu_thach_ngay` · bac/cua/luot/ket_qua/luat) thì so cùng ba con số với người thật; lệch thì tin số thật.
 */
import { describe, it } from 'vitest';
import { choi } from '../../../packages/engine/test/do-chien-dich.test';
import { BOT_SPECS, type BotLevel } from '@mm/engine';
import { cauHinhCua, luatNgay } from '@/lib/thu-thach-ngay';

export const MUC_TIEU_P1 = [85, 55, 35, 20];
const NHIP_MS = 1250;
const N = Number(process.env.N ?? 300);
const MAY_BAC: BotLevel[] = ['normal', 'normal', 'normal', 'hard', 'divine'];
const TEN_BAC = ['Đồng', 'Bạc', 'Vàng', 'Bạch kim', 'Kim cương'];
/** Một ngày mỗi thứ: T2 … CN (tuần 30.11–06.12.2026). */
const NGAY = ['2026-11-30', '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06'];
const SYM = Array.from({ length: 60 }, (_, i) => `s${i}`);

export function p1(cua: number, ngay: string, bac: number, doi: { lives?: number | null; timeLimit?: number } = {}): number {
  const c = { ...cauHinhCua(cua, ngay, SYM, bac), ...doi };
  const m = { ten: 'may', keep: 1, retain: BOT_SPECS[MAY_BAC[bac]!].retain };
  const cfg = { cols: c.cols, rows: c.rows, pairs: c.pairs, timeLimit: c.timeLimit, shuffleCount: c.shuffleCount,
    lives: c.lives, peekMs: c.peekMs, powers: c.powers, specialRate: c.specialRate };
  let w = 0;
  for (let i = 0; i < N; i++) if (choi(cfg, 7000 + i * 17 + cua * 104729 + bac * 7919, m, NHIP_MS).thang) w++;
  return (w / N) * 100;
}
const muc = (p: number): string => (p >= 90 ? 'rất dễ' : p >= 70 ? 'dễ' : p >= 40 ? 'vừa' : p >= 15 ? 'khó' : 'rất khó');

describe.skipIf(!process.env.DO_TTN)('đo độ khó Thử thách hàng ngày', () => {
  it('p1 / p4 / trọn ngày theo luật × bậc', () => {
    const bacs = (process.env.BAC ?? '0,1,2,3,4').split(',').map(Number);
    for (const bac of bacs) {
      console.log(`\nĐO ${TEN_BAC[bac]} (máy ${MAY_BAC[bac]}) — mục tiêu p1 ${MUC_TIEU_P1.join(' / ')}`);
      for (const ngay of NGAY) {
        let ngayOk = 1;
        const o = [0, 1, 2, 3].map((cua) => {
          const p = p1(cua, ngay, bac), q = 100 * (1 - (1 - p / 100) ** 4);
          ngayOk *= q / 100;
          return `${p.toFixed(0).padStart(3)}% ${muc(p).padEnd(7)}`;
        });
        console.log(`ĐO ${luatNgay(ngay).padEnd(8)} | ${o.join(' | ')} | ngày ${(ngayOk * 100).toFixed(0)}%`);
      }
    }
  }, 3_600_000);
});

/**
 * DÒ THAM SỐ cho khớp MỤC TIÊU (p1 trung bình 7 luật): Đồng–Vàng giữ giờ, dò số tim (cửa 2–4); Bạch kim/Kim cương 1 tim, dò
 * giờ (máy giỏi gần như không quên — chỉ giờ làm khó được). Cửa 1 không tim, dò giờ. In ra bảng gợi ý.
 * Chạy: DO_TTN=1 CHINH=1 pnpm --filter web exec vitest run test/do-thu-thach.test.ts
 */
describe.skipIf(!process.env.DO_TTN || !process.env.CHINH)('dò tham số Thử thách', () => {
  it('gợi ý tim + giây', () => {
    const tb = (cua: number, bac: number, doi: { lives?: number | null; timeLimit?: number }): number =>
      NGAY.reduce((a, n) => a + p1(cua, n, bac, doi), 0) / NGAY.length;
    for (const bac of (process.env.BAC ?? '0,1,2,3,4').split(',').map(Number)) {
      const ra: string[] = [];
      for (const cua of [0, 1, 2, 3]) {
        const goc = cauHinhCua(cua, NGAY[1]!, SYM, bac).timeLimit!;
        const muc = MUC_TIEU_P1[cua]!;
        const doGio = (L: number | null): [number, number] => {
          let lo = 4, hi = goc * 2;
          while (lo < hi) { const m = (lo + hi) >> 1; if (tb(cua, bac, { lives: L, timeLimit: m }) >= muc) hi = m; else lo = m + 1; }
          return [lo, tb(cua, bac, { lives: L, timeLimit: lo })];
        };
        if (cua === 0) { const [g, p] = doGio(null); ra.push(`C1 ${g}s ♥- → ${p.toFixed(0)}%`); continue; }
        if (bac >= 3) { const [g, p] = doGio(1); ra.push(`C${cua + 1} ${g}s ♥1 → ${p.toFixed(0)}%`); continue; }
        let tot = { L: 1, p: tb(cua, bac, { lives: 1 }) };
        for (let L = 2; L <= 8; L++) { const p = tb(cua, bac, { lives: L }); if (Math.abs(p - muc) < Math.abs(tot.p - muc)) tot = { L, p }; if (p > muc + 15) break; }
        ra.push(`C${cua + 1} ${goc}s ♥${tot.L} → ${tot.p.toFixed(0)}%`);
      }
      console.log(`CHINH ${TEN_BAC[bac]!.padEnd(9)} | ${ra.join(' | ')}`);
    }
  }, 3_600_000);
});


/**
 * DÒ TỪNG Ô → sinh apps/web/src/lib/thu-thach-do-kho.ts. Mỗi ô (luật hoặc cặp Chủ Nhật × bậc × cửa 2–4):
 *  1. số tim L nhỏ nhất (1..6) mà ở GIỜ RỘNG (giờ gốc BANG_BAC × 1,5) p1 ≥ mục tiêu — khó bằng trí nhớ trước;
 *  2. rồi rút giờ (chia đôi trong [5, giờ rộng]) tới giờ nhỏ nhất vẫn giữ p1 ≥ mục tiêu.
 * Chạy: DO_TTN=1 CHINH=o GHI=1 N=120 pnpm --filter web exec vitest run test/do-thu-thach.test.ts -t "từng ô"
 */
describe.skipIf(!process.env.DO_TTN || process.env.CHINH !== 'o')('dò từng ô', () => {
  it('từng ô', async () => {
    const { BANG_BAC, khoaDoKho } = await import('@/lib/thu-thach-ngay');
    // 6 ngày thường + 8 Chủ Nhật liên tiếp (đủ 8 cặp Trùm)
    const ngays = [...NGAY.slice(0, 6)];
    for (let w = 0; w < 8; w++) ngays.push(new Date(Date.UTC(2026, 11, 6 + 7 * w)).toISOString().slice(0, 10));
    const bang: Record<string, [number, number][][]> = {};
    for (const ngay of ngays) {
      const k = khoaDoKho(ngay);
      bang[k] = [];
      for (const bac of [0, 1, 2, 3, 4]) {
        const hang: [number, number][] = [];
        for (const cua of [1, 2, 3]) {
          const muc = MUC_TIEU_P1[cua]!;
          const chiaDoi = (L: number, hi: number): number => {
            let lo = 5;
            while (lo < hi) { const m = (lo + hi) >> 1; if (p1(cua, ngay, bac, { lives: L, timeLimit: m }) >= muc) hi = m; else lo = m + 1; }
            return lo;
          };
          let L = 1, gio: number;
          if (bac <= 2) {
            // Gà cứng: giờ rộng của bậc giữ nguyên, chọn số tim cho p1 SÁT mục tiêu nhất — khó bằng trí nhớ
            gio = BANG_BAC[bac]![cua]!.giay;
            let tot = { L: 1, d: Infinity, p: 0 };
            for (let l = 1; l <= 6; l++) {
              const p = p1(cua, ngay, bac, { lives: l, timeLimit: gio });
              if (Math.abs(p - muc) < tot.d) tot = { L: l, d: Math.abs(p - muc), p };
              if (p > muc + 10) break;
            }
            L = tot.L;
            if (L === 1 && tot.p > muc + 10) gio = chiaDoi(1, gio);   // 1 tim vẫn quá dễ → mới rút giờ
          } else {
            // Báo đen / Rồng thần gần như không quên: 1 tim, rút giờ từ giờ rộng của Đồng
            gio = chiaDoi(1, BANG_BAC[0]![cua]!.giay);
          }
          // SÀN GIỜ: mô phỏng nhớ bàn hé (Xem trước) quá dễ — không có trục "hé bao lâu" — nên rút giờ tới vách tay là sai.
          // Không xuống dưới 50% giờ bậc (Đồng–Vàng) / 40% giờ Vàng (Bạch kim, Kim cương). Ngày May mắn là "ngày dễ thở"
          // (mockup): giữ giờ của bậc, không rút.
          const san = bac <= 2 ? Math.round(BANG_BAC[bac]![cua]!.giay * 0.5) : Math.round(BANG_BAC[2]![cua]!.giay * 0.4);
          if (k === 'mayMan') gio = bac <= 2 ? BANG_BAC[bac]![cua]!.giay : BANG_BAC[2]![cua]!.giay;
          const lo = Math.max(san, gio);
          hang.push([L, lo]);
        }
        bang[k].push(hang);
      }
      console.log(`O ${k.padEnd(22)} ${bang[k].map((h) => h.map(([l, g]) => `♥${l}/${g}s`).join(' ')).join(' | ')}`);
    }
    if (process.env.GHI) {
      const { writeFileSync } = await import('node:fs');
      const dong = Object.entries(bang).map(([k, v]) => `  '${k}': ${JSON.stringify(v)},`).join('\n');
      writeFileSync(`${process.cwd()}/src/lib/thu-thach-do-kho.ts`, `/**
 * SINH TỰ ĐỘNG bởi apps/web/test/do-thu-thach.test.ts (DO_TTN=1 CHINH=o GHI=1) — đừng sửa tay, chạy lại công cụ.
 * Khoá: luật của ngày, hoặc \`trum:a+b\` cho Chủ Nhật. Giá trị: [bậc 0..4][cửa 2..4] = [tim, giây gốc].
 * Mục tiêu p1 cửa 2..4 = ${MUC_TIEU_P1.slice(1).join(' / ')} (người chơi chuẩn = máy của bậc, 1,25 s/lá, N = ${N}).
 */
export const DO_KHO: Readonly<Record<string, readonly (readonly (readonly [number, number])[])[]>> = {
${dong}
};
`);
    }
  }, 7_200_000);
});
