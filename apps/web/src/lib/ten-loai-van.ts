import { t, td } from './i18n';

/**
 * Tên loại ván cho dòng sảnh / màn người xem (xem ván người khác, 02.12.2026) — đọc từ `hd` (hoạt động app khai với sảnh,
 * App.vue): `{ l: 'may', may: 'divine', the }` → "Đấu máy · Bot rồng thần · 20 thẻ".
 */
export function tenLoaiVan(hd: Record<string, string | number | boolean> | null): string {
  if (!hd) return '';
  const the = Number(hd.the) > 0 ? t('on.soThe', { n: Number(hd.the) }) : '';
  const noi = (...xs: string[]): string => xs.filter(Boolean).join(' · ');
  switch (hd.l) {
    // NÓI RÕ CHƠI VỚI AI (08.12.2026, chủ dự án: "2 người với máy, 3 người với máy???" — "cùng máy" = cùng điện thoại
    // đọc thành "với bot"). `hd.n` = tổng ghế ở bàn (đấu máy: gồm 1 máy). Khoá TÁCH theo số người khác (1 / ≥2) — mọi ngôn
    // ngữ cùng bộ tham số (test từ điển đòi), và tránh số ít/số nhiều: "Với máy" · "Với 1 người và 1 máy" · "Với 2 người".
    case 'may': {
      const k = Math.max(0, (Number(hd.n) || 2) - 2);   // người KHÁC mình (trừ mình + máy)
      return noi(k === 0 ? t('xv.k.may') : k === 1 ? t('xv.k.may1') : t('xv.k.mayNguoi', { n: k }), hd.may ? td(`bot.${String(hd.may)}`) : '', the);
    }
    case 'cd': return noi(t('xv.k.cd', { man: String(hd.man ?? '') }), the);
    case 'ttn': return noi(t('xv.k.ttn', { cua: Number(hd.cua) || 1 }), the);
    case 'nhanh': { const k = (Number(hd.n) || 1) - 1; return noi(k < 1 ? t('xv.k.nhanh') : k === 1 ? t('xv.k.voi1') : t('xv.k.nhieu', { n: k }), the); }
    // Tìm Thẻ: hd { l: 'tim', the, kho, doi } · Chiến dịch Tìm Thẻ { l: 'timcd', man } · Mưa Thẻ { l: 'mua' }
    case 'tim': return noi(t('tt.ten'), the);
    case 'timcd': return noi(t('tt.ten'), t('xv.k.cd', { man: String(hd.man ?? '') }));
    case 'mua': return t('mt.ten');
    default: return the;
  }
}
