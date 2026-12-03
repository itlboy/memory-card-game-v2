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
    case 'may': return noi(t('xv.k.may'), hd.may ? td(`bot.${String(hd.may)}`) : '', the);
    case 'cd': return noi(t('xv.k.cd', { man: String(hd.man ?? '') }), the);
    case 'ttn': return noi(t('xv.k.ttn', { cua: Number(hd.cua) || 1 }), the);
    case 'nhanh': return noi(Number(hd.n) > 1 ? t('xv.k.nhieu', { n: Number(hd.n) }) : t('xv.k.nhanh'), the);
    // Tìm Thẻ: hd { l: 'tim', the, kho, doi } · Chiến dịch Tìm Thẻ { l: 'timcd', man } · Mưa Thẻ { l: 'mua' }
    case 'tim': return noi(t('tt.ten'), the);
    case 'timcd': return noi(t('tt.ten'), t('xv.k.cd', { man: String(hd.man ?? '') }));
    case 'mua': return t('mt.ten');
    default: return the;
  }
}
