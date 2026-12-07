import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';

/**
 * CHỐT HIỆU NĂNG (08.12.2026, chủ dự án: "chơi một lúc thấy hơi nóng máy", "hiệu ứng thắng cuối ván còn giật giật",
 * "có cho vào note / test để ko bị lại đc ko"). Đo bằng Chrome hãm CPU ×4 (kịch bản Playwright, xem CLAUDE.md "Hiệu năng"):
 *
 * 1. HOẠT ẢNH VÔ HẠN chỉ được làm động transform / opacity (GPU ghép lớp, không vẽ lại). `box-shadow` / `outline` / `filter` /
 *    `left`… vô hạn = vẽ lại (hoặc tính bố cục) 60 lần/giây suốt màn đó → nóng máy. Đã gặp: `chip-breathe` (quầng chip lượt
 *    suốt CẢ VÁN), `tt-quet` (`left`, trang chủ). Bắt buộc dùng `steps(n)` (vẽ lại n lần/nhịp) hoặc khai ngoại lệ có lý do.
 * 2. HIỆU ỨNG KẾT VÁN không chèn ký tự mà phông game không có (♪ ♫ ✦ …) hay emoji dạng CHỮ: lần đầu trình duyệt lục phông dự
 *    phòng + định hình chữ ~140ms trong lượt bố cục bị ép → khung treo 200–280ms đúng lúc thắng. Vẽ bằng SVG / ảnh emoji.
 */
const SRC = resolve(process.cwd(), 'src');
function tep(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? tep(join(dir, e.name)) : /\.(vue|css)$/.test(e.name) ? [join(dir, e.name)] : []);
}
/** Thuộc tính làm động được mà KHÔNG vẽ lại/tính bố cục (GPU ghép lớp) + những thứ không tốn (biến, visibility…). */
const RE = new Set(['transform', 'translate', 'rotate', 'scale', 'opacity', 'offset', 'visibility', 'animation-timing-function', 'z-index']);
/** Ngoại lệ ĐÃ XÉT — vô hạn mà làm động thuộc tính đắt, chỉ ở trang chủ / vùng nhỏ. Thêm mới phải có lý do + đo. */
const NGOAI_LE: Record<string, string> = {
  'tt-tho': 'viền ô Thử thách (trang chủ, vùng nhỏ, chỉ khi chưa chơi hôm nay) — chưa đổi được: ô overflow hidden cắt mất lớp giả',
  'vpm-lac': 'quầng vương miện Premium 34px, box-shadow chỉ đổi trong 25% đầu nhịp',
};
/**
 * NỢ CŨ (08.12.2026) — có từ trước khi có test, NGOÀI bàn chơi (trang chủ, Premium, kết quả, minh hoạ cài app…). Sửa dần
 * (transform/opacity hoặc steps) rồi GỠ khỏi đây — test đỏ nếu một mục nợ đã sạch mà vẫn nằm trong danh sách.
 * Đã sửa cùng ngày (trong ván / sảnh online): chip-breathe, breathe, meo-nhip, nhip-dich, cham-song, tt-quet.
 */
const NO_CU = ['song', 'chi-nhip', 'so-phong-song', 'vpm-quang', 'vtn-loe', 'dap', 'tayI2', 'lap', 'cs-loe', 'loe-huy', 'loe-nut', 'tv-sang',
  'sao3d-tho', 'sao3d-anh',   // chỉ sao thứ 4 có `song` (bản đồ / kết quả) — HUD trong ván dùng sang/tat, KHÔNG động
  'mcn-bay'];

function khungHinh(css: string): Map<string, Set<string>> {
  const m = new Map<string, Set<string>>();
  const re = /@keyframes\s+([\w-]+)\s*\{/g;
  let k: RegExpExecArray | null;
  while ((k = re.exec(css))) {
    let i = re.lastIndex, sau = 1;
    while (i < css.length && sau > 0) { if (css[i] === '{') sau++; else if (css[i] === '}') sau--; i++; }
    const than = css.slice(re.lastIndex, i - 1);
    const props = new Set([...than.matchAll(/([a-z-]+)\s*:/g)].map((x) => x[1]!).filter((p) => !p.startsWith('--')));
    m.set(k[1]!, new Set([...(m.get(k[1]!) ?? []), ...props]));
  }
  return m;
}

describe('hiệu năng CSS', () => {
  const tatCa = tep(SRC).map((f) => ({ f: f.slice(SRC.length + 1), s: readFileSync(f, 'utf8') }));
  const kf = new Map<string, Set<string>>();
  for (const { s } of tatCa) for (const [k, v] of khungHinh(s)) kf.set(k, new Set([...(kf.get(k) ?? []), ...v]));

  it('hoạt ảnh vô hạn chỉ làm động transform/opacity (hoặc steps(), hoặc ngoại lệ đã xét)', () => {
    const loi: string[] = []; const conNo = new Set<string>();
    for (const { f, s } of tatCa) {
      for (const m of s.matchAll(/animation(?:-name)?\s*:\s*([^;}]+)/g)) {
        const gt = m[1]!;
        for (const phan of gt.split(/,(?![^(]*\))/)) {
          if (!/\binfinite\b/.test(phan)) continue;
          const ten = phan.trim().split(/\s+/).find((w) => kf.has(w));
          if (!ten || NGOAI_LE[ten] || /steps\(/.test(phan)) continue;
          const dat = [...kf.get(ten)!].filter((p) => !RE.has(p));
          if (dat.length) conNo.add(ten);
          if (dat.length && !NO_CU.includes(ten)) loi.push(`${f}: "${ten}" vô hạn làm động ${dat.join(', ')} — đổi sang transform/opacity, hoặc steps(n), hoặc ghi vào NGOAI_LE kèm lý do`);
        }
      }
    }
    expect(loi).toEqual([]);
    expect(NO_CU.filter((t) => !conNo.has(t)), 'mục nợ đã sạch — gỡ khỏi NO_CU').toEqual([]);
  });

  it('chip lượt "thở" theo nấc (box-shadow cả ván)', () => {
    expect(readFileSync(join(SRC, 'components/DaiNguoiChoi.vue'), 'utf8')).toMatch(/animation:\s*chip-breathe[^;]*steps\(/);
  });
});

describe('hiệu ứng kết ván không cần phông dự phòng', () => {
  const vue = readFileSync(join(SRC, 'components/KetCucFx.vue'), 'utf8');
  const tpl = vue.slice(vue.indexOf('<template>'), vue.lastIndexOf('</template>')).replace(/<!--[\s\S]*?-->/g, '');
  it('không có ♪ ♫ ✦ dạng chữ trong template', () => {
    expect(tpl).not.toMatch(/[♪♫✦★☆♥❤]/u);
  });
  it('emoji dạng chữ chỉ được làm đường lui (v-else khi người chơi chọn emoji của máy)', () => {
    const conLai = tpl.replace(/<template v-else>[^<]*<\/template>/g, '');
    expect(conLai).not.toMatch(/\p{Extended_Pictographic}/u);
  });
});
