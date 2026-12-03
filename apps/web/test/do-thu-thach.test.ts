/**
 * ĐO ĐỘ KHÓ THỬ THÁCH HÀNG NGÀY — công cụ đo, KHÔNG phải test thường (01.12.2026).
 * Chạy: DO_TTN=1 pnpm --filter web exec vitest run test/do-thu-thach.test.ts -t "luật × bậc"
 *
 * Chủ dự án: "trước mắt bạn nên xác định được thế nào là dễ thế nào là khó đã; nếu không xác định được thì khó lòng mà làm tốt".
 * ĐỊNH NGHĨA (chuẩn dùng mỗi lần chỉnh độ khó):
 *  - Người chơi chuẩn của bậc = máy tương ứng (Đồng–Vàng: Gà cứng · Bạch kim: Báo đen · Kim cương: Rồng thần), nhịp 1,25 s/lá
 *    (nhịp đã khớp người thật ở chiến dịch), mô hình nhớ của `choi` trong packages/engine/test/do-chien-dich.test.ts.
 *  - p1 = % qua MỘT ván với cấu hình của lượt đó. Thang: Rất dễ ≥ 90 · Dễ 70–90 · Vừa 40–70 · Khó 15–40 · Rất khó < 15.
 *  - THANG LƯỢT (01.12.2026, chủ dự án: "mỗi vòng có tối đa 4 lần chơi; các lần sẽ là các mức khó khác nhau, càng về sau
 *    càng dễ hơn … lần 1 sẽ khó cực hạn; lấy thời gian / tim làm con số chính, xáo thẻ cũng có nhưng đừng nhiều quá"):
 *    MỤC TIÊU p1 lượt 1→4 = 10 / 30 / 55 / 80 (`MUC_TIEU_LUOT`), như nhau ở mọi cửa; ngày May mắn +15 (tối đa 95).
 *  - % qua cửa = 1 − Π(1 − p1 lượt k) · trọn ngày = tích bốn cửa.
 *  - Có GA (`thu_thach_ngay` · bac/cua/luot/ket_qua/luat) thì so cùng con số với người thật; lệch thì tin số thật.
 */
import { describe, it } from 'vitest';
import { choi } from '../../../packages/engine/test/do-chien-dich.test';
import { BOT_SPECS, type BotLevel } from '@mm/engine';
import { BANG_BAC, MUC_TIEU_LUOT, cauHinhCua, khoaDoKho, luatNgay, tranXao } from '@/lib/thu-thach-ngay';

const NHIP_MS = 1250;
const N = Number(process.env.N ?? 300);
const MAY_BAC: BotLevel[] = ['normal', 'normal', 'normal', 'hard', 'divine'];
const TEN_BAC = ['Đồng', 'Bạc', 'Vàng', 'Bạch kim', 'Kim cương'];
/** Một ngày mỗi thứ: T2 … CN (tuần 30.11–06.12.2026). */
const NGAY = ['2026-11-30', '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06'];
const SYM = Array.from({ length: 60 }, (_, i) => `s${i}`);
const CUA = [0, 1, 2, 3], LUOT = [0, 1, 2, 3];

/** Mục tiêu p1 của lượt — ngày May mắn là "ngày dễ thở": +15, tối đa 95. */
export const mucTieu = (ngay: string, luot: number): number =>
  Math.min(95, MUC_TIEU_LUOT[luot]! + (luatNgay(ngay) === 'mayMan' ? 15 : 0));

interface Doi { lives?: number | null; timeLimit?: number; shuffleCount?: number }
export function p1(cua: number, ngay: string, bac: number, luot = 0, doi: Doi = {}): number {
  const c = { ...cauHinhCua(cua, ngay, SYM, bac, luot), ...doi };
  const m = { ten: 'may', keep: 1, retain: BOT_SPECS[MAY_BAC[bac]!].retain };
  const cfg = { cols: c.cols, rows: c.rows, pairs: c.pairs, timeLimit: c.timeLimit, shuffleCount: c.shuffleCount,
    lives: c.lives, peekMs: c.peekMs, powers: c.powers, specialRate: c.specialRate };
  let w = 0;
  for (let i = 0; i < N; i++) if (choi(cfg, 7000 + i * 17 + cua * 104729 + bac * 7919, m, NHIP_MS).thang) w++;
  return (w / N) * 100;
}
const muc = (p: number): string => (p >= 90 ? 'rất dễ' : p >= 70 ? 'dễ' : p >= 40 ? 'vừa' : p >= 15 ? 'khó' : 'rất khó');

/** % qua trong 4 lượt từ p1 từng lượt. */
const quaCua = (ps: number[]): number => 100 * (1 - ps.reduce((a, p) => a * (1 - p / 100), 1));

describe.skipIf(!process.env.DO_TTN)('đo độ khó Thử thách hàng ngày', () => {
  it('p1 theo luật × bậc × cửa × lượt', () => {
    const bacs = (process.env.BAC ?? '0,1,2,3,4').split(',').map(Number);
    for (const bac of bacs) {
      console.log(`\nĐO ${TEN_BAC[bac]} (máy ${MAY_BAC[bac]}) — mục tiêu p1 lượt 1→4 ${MUC_TIEU_LUOT.join(' / ')} (May mắn +15)`);
      for (const ngay of NGAY) {
        let ngayOk = 1;
        const o = CUA.map((cua) => {
          const ps = LUOT.map((l) => p1(cua, ngay, bac, l));
          const q = quaCua(ps);
          ngayOk *= q / 100;
          return `${ps.map((p) => p.toFixed(0).padStart(3)).join('/')} →${q.toFixed(0).padStart(4)}%`;
        });
        console.log(`ĐO ${khoaDoKho(ngay).padEnd(20)} | ${o.join(' | ')} | ngày ${(ngayOk * 100).toFixed(0)}%`);
      }
    }
  }, 3_600_000);
});

/**
 * DÒ TỪNG Ô → sinh apps/web/src/lib/thu-thach-do-kho.ts. Mỗi ô (luật hoặc cặp Chủ Nhật × bậc × cửa × lượt) = [tim, giây, xáo]:
 *  - Xáo = trần của lượt (`tranXao`) — xáo ÍT, con số chính là giờ + tim.
 *  - Đồng–Vàng (Gà cứng hay quên): giữ giờ của bậc (BANG_BAC), chọn số tim 1..6 hoặc không đếm cho p1 SÁT mục tiêu — khó bằng
 *    TRÍ NHỚ trước. 1 tim vẫn dễ hơn mục tiêu quá 8 điểm → rút giờ (chia đôi) tới khi chạm. Không đếm tim vẫn khó hơn mục
 *    tiêu quá 8 điểm → nới giờ (tới ×3).
 *  - Bạch kim/Kim cương (máy gần như không quên): 1 tim + dò giờ; lượt 3–4 được 2–3 tim nếu giờ ×2 của Đồng chưa đủ.
 *  - SÀN GIỜ = số lá × 1,0 giây (giờ gốc) — lượt 1 "cực hạn" được gắt, nhưng không bất khả thi với người thật.
 *  - ÉP ĐƠN ĐIỆU: lượt sau giờ không giảm, tim không giảm (0 = không đếm là dễ nhất), xáo không tăng.
 * Chạy: DO_TTN=1 CHINH=o GHI=1 N=150 pnpm --filter web exec vitest run test/do-thu-thach.test.ts -t "từng ô"
 */
describe.skipIf(!process.env.DO_TTN || process.env.CHINH !== 'o')('dò từng ô', () => {
  it('từng ô', async () => {
    // 6 ngày thường + 8 Chủ Nhật liên tiếp (đủ 8 cặp Trùm)
    const ngays = [...NGAY.slice(0, 6)];
    for (let w = 0; w < 8; w++) ngays.push(new Date(Date.UTC(2026, 11, 6 + 7 * w)).toISOString().slice(0, 10));
    const bang: Record<string, [number, number, number][][][]> = {};
    const TIMS = [1, 2, 3, 4, 5, 6, 0];
    const deTim = (L: number): number => (L === 0 ? 99 : L);
    for (const ngay of ngays) {
      const k = khoaDoKho(ngay);
      bang[k] = [];
      for (const bac of [0, 1, 2, 3, 4]) {
        const hangBac: [number, number, number][][] = [];
        for (const cua of CUA) {
          const the = BANG_BAC[bac]![cua]!.the;
          const san = the;   // số lá × 1,0 giây
          const goc = BANG_BAC[bac]![cua]!.giay;
          const hang: [number, number, number][] = [];
          // DÒ NGƯỢC lượt 4 → 1: lượt dễ hơn đã chốt là TRẦN cho lượt trước (giờ ≤, tim ≤) — đơn điệu ngay từ cách dò.
          // (Dò xuôi rồi ép đơn điệu từng kẹt: Bom cửa 4 lượt 2 = 6 tim/95 s → lượt 3 phải ≥ 95 s mà 6 tim 24%, không đếm 97%.)
          let tren: [number, number] | null = null;
          for (const luot of [...LUOT].reverse()) {
            const m = mucTieu(ngay, luot);
            const xao = tranXao(cua, ngay, luot);
            const P = (L: number, g: number): number => p1(cua, ngay, bac, luot, { lives: L || null, timeLimit: g, shuffleCount: xao });
            /** Giờ trong [lo, hi] cho p1 sát mục tiêu: giờ nhỏ nhất còn ≥ mục tiêu, hoặc giờ ngay dưới nếu bên đó gần hơn
             *  (đường p1 theo giờ là BẬC THANG — máy đi đều 1,25 s/lá — nên hai bên vách có thể cách nhau vài chục điểm). */
            const chiaDoi = (L: number, lo0: number, hi: number): number => {
              let lo = lo0;
              while (lo < hi) { const g = (lo + hi) >> 1; if (P(L, g) >= m) hi = g; else lo = g + 1; }
              // chỉ lượt 1 "cực hạn" được đứng phía dưới vách; lượt 2–4 luôn phía trên (không để hai lượt liền gần như bất khả)
              if (luot === 0 && lo > lo0 && Math.abs(P(L, lo - 1) - m) < Math.abs(P(L, lo) - m)) return lo - 1;
              return lo;
            };
            const timDuoc = (l: number): boolean => !tren || deTim(l) <= deTim(tren[0]);
            const gioTran = tren ? tren[1] : Infinity;
            let L = 1, gio: number;
            if (bac <= 2) {
              // quét tim ở giờ bậc (không vượt giờ của lượt sau); chọn số tim cho p1 sát mục tiêu nhất
              gio = Math.max(san, Math.min(goc, gioTran));
              const quet: { L: number; p: number }[] = [];
              for (const l of TIMS.filter(timDuoc)) { const p = P(l, gio); quet.push({ L: l, p }); if (p > m + 8) break; }
              const tot = quet.reduce((a, b) => (Math.abs(b.p - m) < Math.abs(a.p - m) ? b : a));
              L = tot.L;
              if (tot.p > m + 8) gio = chiaDoi(L, san, gio);   // ít tim nhất mà vẫn dễ quá → rút giờ
              else if (tot.p < m - 8) {
                // khoảng trống giữa hai mức tim (vd Bom: 6 tim 24%, không đếm 97%) → lấy mức dễ hơn kế tiếp rồi rút giờ
                const de = quet.find((q) => q.p > m);
                if (de) { L = de.L; gio = chiaDoi(L, san, gio); }
                else if (!tren) { L = quet[quet.length - 1]!.L; gio = chiaDoi(L, gio, goc * 3); }   // lượt 4: nới giờ
              }
            } else {
              // máy gần như không quên: 1 tim + dò giờ; lượt 3–4 được 2–3 tim nếu giờ chưa đủ
              // trần giờ = giờ của Đồng (giờ ×2 từng cho lượt 4 Bạch kim 140–190 s khi 1 tim không chạm 80%)
              const hi = Math.max(san, Math.min(gioTran, BANG_BAC[0]![cua]!.giay));
              const toiDa = Math.min(luot >= 2 ? 3 : 1, tren ? deTim(tren[0]) : 3);
              let tot = { L: 1, g: hi, d: Infinity };
              for (let l = 1; l <= toiDa; l++) {
                const g = chiaDoi(l, san, hi), d = Math.abs(P(l, g) - m);
                if (d < tot.d - 2) tot = { L: l, g, d };   // thêm tim chỉ khi gần mục tiêu hơn rõ
              }
              L = tot.L; gio = tot.g;
            }
            gio = Math.max(san, gio);
            hang.unshift([L, gio, xao]);
            tren = [L, gio];
          }
          // lưới an toàn: ép đơn điệu theo lượt (dò ngược đã đúng thì không đổi gì)
          for (let l = 1; l < hang.length; l++) {
            const [Lt, gt, xt] = hang[l - 1]!;
            const o = hang[l]!;
            if (deTim(o[0]) < deTim(Lt)) o[0] = Lt;
            o[1] = Math.max(o[1], gt);
            o[2] = Math.min(o[2], xt);
          }
          hangBac.push(hang);
        }
        bang[k].push(hangBac);
        console.log(`O ${k.padEnd(20)} ${TEN_BAC[bac]!.padEnd(9)} ${hangBac.map((h) => h.map(([l, g, x]) => `${l ? '♥' + l : '♥-'}/${g}s${x ? '/x' + x : ''}`).join(' ')).join(' | ')}`);
      }
    }
    if (process.env.GHI) {
      const { writeFileSync } = await import('node:fs');
      const dong = Object.entries(bang).map(([k, v]) => `  '${k}': ${JSON.stringify(v)},`).join('\n');
      writeFileSync(`${process.cwd()}/src/lib/thu-thach-do-kho.ts`, `/**
 * SINH TỰ ĐỘNG bởi apps/web/test/do-thu-thach.test.ts (DO_TTN=1 CHINH=o GHI=1) — đừng sửa tay, chạy lại công cụ.
 * Khoá: luật của ngày, hoặc \`trum:a+b\` cho Chủ Nhật. Giá trị: [bậc 0..4][cửa 0..3][lượt 0..3] = [tim | 0 không đếm, giây gốc, số lần xáo].
 * Mục tiêu p1 lượt 1..4 = ${MUC_TIEU_LUOT.join(' / ')} (May mắn +15; người chơi chuẩn = máy của bậc, 1,25 s/lá, N = ${N}).
 */
export const DO_KHO: Readonly<Record<string, readonly (readonly (readonly (readonly [number, number, number])[])[])[]>> = {
${dong}
};
`);
    }
  }, 7_200_000);
});
