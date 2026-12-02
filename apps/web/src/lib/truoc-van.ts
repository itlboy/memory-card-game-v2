/**
 * TẤM "TRƯỚC KHI VÀO MÀN" (02.12.2026, mockup duyệt https://claude.ai/artifact/TpLf89Gfid5hhYWtP1iiF2; chủ dự án: "một số màn không
 * có popup mà hiện luôn màn chơi làm người chơi không hiểu về luật chơi hay các điều kiện của màn"). Dựng nội dung từ CẤU HÌNH VÁN
 * (GameConfig) nên đúng cho mọi chế độ đi qua `launch()` của App: Chiến dịch, Chơi nhanh, Đấu máy, nhiều người, Thử thách.
 * Chỉ hiện ô của điều kiện ván ĐÓ CÓ. Thuần (không đọc store) — App đưa vào ngữ cảnh.
 */
import { BOT_LEVELS, type BotLevel, type GameConfig, type Level, type Power } from '@mm/engine';
import { t, td } from './i18n';
import { moTaLuat, tenLuatMan } from './luat-man';

export type KieuTruocVan = 'chien_dich' | 'nhanh' | 'may' | 'nhieu' | 'ttn';
export type IcTruocVan = 'gio' | 'tim' | 'mat' | 'xao' | 'la' | 'dacBiet';
export interface OTruocVan { ic: IcTruocVan; mau: string; b: string; s?: string }
export interface DacBiet { power: Power; ten: string; mo: string }
export interface ThongTinTruocVan {
  kieu: KieuTruocVan;
  nhan: string;
  ten: string;
  muc: string;
  o: OTruocVan[];
  /** Một câu luật màn (chiến dịch) / luật của ngày (Thử thách). */
  luat?: string;
  dacBiet: DacBiet[];
  /** Mốc sao chiến dịch: [sao, chữ] — sao 4 = "không quên" (thang 3 sao của app tính 4 = hoàn hảo). */
  sao?: { sao: number; txt: string }[];
  may?: { ten: string; bac: number; tong: number };
  /** Nút phụ (Về bản đồ / Đổi bàn / Về lộ trình). */
  phu: string;
}
export interface NguCanhTruocVan {
  cfg: GameConfig;
  kieu: KieuTruocVan;
  level?: Level;
  bot?: BotLevel | null;
  ttn?: { cua: number; luot: number; soLuot: number; heSo: number; tenLuat: string; moTaLuat: string };
}

const MAU = { gio: '#2f7bf6', tim: '#ef4b5f', mat: '#8a5cf6', xao: '#8a5cf6', la: '#ff8a1f', dacBiet: '#ef4b5f' } as const;
/** Loại thẻ đặc biệt có thể ra: `powers` nếu có, không thì mặc định của engine (đơn: bom · tráo · ×2; nhiều người thêm đóng băng). */
function cacPower(cfg: GameConfig): Power[] {
  if (!(cfg.specialRate && cfg.specialRate > 0)) return [];
  if (cfg.powers?.length) return [...cfg.powers];
  return (cfg.players?.length ?? 1) > 1 ? ['bomb', 'swap', 'x2', 'freeze'] : ['bomb', 'swap', 'x2'];
}

export function thongTinTruocVan(n: NguCanhTruocVan): ThongTinTruocVan {
  const { cfg } = n;
  const cap = cfg.pairs ?? Math.floor((cfg.cols * cfg.rows) / 2);
  const o: OTruocVan[] = [];
  if (cfg.timeLimit) o.push({ ic: 'gio', mau: MAU.gio, b: t('opt.goiY.giay', { n: cfg.timeLimit }), s: t('tv.cong2') });
  if (cfg.lives) o.push({ ic: 'tim', mau: MAU.tim, b: t('opt.goiY.mang', { n: cfg.lives }), s: t('tv.quenMat') });
  if (cfg.peekMs) o.push({ ic: 'mat', mau: MAU.mat, b: t('tv.xemGiay', { n: Math.round(cfg.peekMs / 1000) }), s: t('tv.latDau') });
  if (cfg.shuffleCount) o.push({ ic: 'xao', mau: MAU.xao, b: t('tv.xaoN', { n: cfg.shuffleCount }), s: t('tv.giuaVan') });
  o.push({ ic: 'la', mau: MAU.la, b: t('menu.theN', { n: cap * 2 }), s: t('tv.cap', { n: cap }) });
  // Chỉ CÂU ĐẦU của mô tả (bản dài ở Luật chơi) — 3 loại thẻ × 3 câu làm tấm cao quá màn hình (02.12.2026, soát ảnh thật)
  const cauDau = (x: string): string => x.split(/(?<=[.!?。؟।])\s+/)[0] ?? x;
  const dacBiet = cacPower(cfg).filter((p) => p !== 'eye').map((p) => ({ power: p, ten: td(`lc.phep.${p}`), mo: cauDau(td(`lc.phep.${p}Mo`)) }));
  const coGio = !!cfg.timeLimit;

  if (n.kieu === 'chien_dich' && n.level) {
    const lv = n.level;
    const [max2, max3] = lv.starMisses;
    return {
      kieu: 'chien_dich', nhan: `${t('menu.chienDich')} · ${t('menu.man', { n: lv.id })}`,
      ten: `${t('menu.man', { n: lv.id })} · ${tenLuatMan(lv)}`,
      muc: t(coGio ? 'tv.mucGio' : 'tv.mucGhep', { n: cap }), o, luat: moTaLuat(lv) || undefined, dacBiet,
      sao: [
        { sao: 2, txt: t('menu.quenDuoi', { n: max2 + 1 }) },
        ...(max3 > 0 ? [{ sao: 3, txt: t('menu.quenDuoi', { n: max3 + 1 }) }] : []),
        { sao: 4, txt: t('menu.khongQuen') }
      ],
      phu: t('ctd.veBanDo')
    };
  }
  if (n.kieu === 'ttn' && n.ttn) {
    const x = n.ttn;
    return {
      kieu: 'ttn', nhan: `${t('ttn.ten')} · ${x.tenLuat}`, ten: t('ttn.cua', { n: x.cua + 1 }),
      muc: t('tv.mucTtn', { l: x.luot, m: x.soLuot, h: x.heSo.toLocaleString() }), o, luat: x.moTaLuat || undefined, dacBiet,
      phu: t('ttn.veLoTrinh')
    };
  }
  if (n.kieu === 'may' && n.bot) {
    const ten = td(`bot.${n.bot}`);
    return {
      kieu: 'may', nhan: t('menu.dauMay'), ten: t('tv.dauVoi', { ten }), muc: t('tv.mucMay'), o, dacBiet,
      may: { ten, bac: BOT_LEVELS.indexOf(n.bot) + 1, tong: BOT_LEVELS.length }, phu: t('tv.doiBan')
    };
  }
  if (n.kieu === 'nhieu') {
    return { kieu: 'nhieu', nhan: t('tv.nhieu'), ten: t('tv.nhieuTen', { n: cfg.players?.length ?? 2 }), muc: t('tv.mucNhieu'), o, dacBiet, phu: t('tv.doiBan') };
  }
  return { kieu: 'nhanh', nhan: t('menu.choiNhanh'), ten: t('menu.choiNhanh'), muc: t(coGio ? 'tv.mucGio' : 'tv.mucGhep', { n: cap }), o, dacBiet, phu: t('tv.doiBan') };
}
