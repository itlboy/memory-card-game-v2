/**
 * TẤM "TRƯỚC KHI VÀO MÀN" (02.12.2026, mockup duyệt https://claude.ai/artifact/TpLf89Gfid5hhYWtP1iiF2; chủ dự án: "một số màn không
 * có popup mà hiện luôn màn chơi làm người chơi không hiểu về luật chơi hay các điều kiện của màn"). Dựng nội dung từ CẤU HÌNH VÁN
 * (GameConfig) nên đúng cho mọi chế độ đi qua `launch()` của App: Chiến dịch, Chơi nhanh, Đấu máy, nhiều người, Thử thách.
 * Bản 2 (02.12.2026, mockup duyệt https://claude.ai/artifact/PFWCc3Ybd75tU4bsotf4Jf; chủ dự án: "popup này đơn giản quá… ghi thêm là
 * không giới hạn thời gian, không giới hạn mạng"): LUÔN đủ Số thẻ · Mạng · Thời gian (không áp = "Không giới hạn", xanh) + dòng Thẻ đặc
 * biệt (số loại / "Không có", chip tên thẻ ở hàng riêng bên dưới để tiếng dài không vỡ dòng); Xem trước, Xáo bài chỉ thêm khi ván có.
 * Thuần (không đọc store) — App đưa vào ngữ cảnh.
 */
import { BOT_LEVELS, type BotLevel, type GameConfig, type Level, type Power } from '@mm/engine';
import { bcp, t, td } from './i18n';
import { moTaLuat, tenLuatMan } from './luat-man';

export type KieuTruocVan = 'chien_dich' | 'nhanh' | 'may' | 'nhieu' | 'ttn' | 'thach' | 'online';
export type IcTruocVan = 'gio' | 'tim' | 'mat' | 'xao' | 'la' | 'dacBiet' | 'xu' | 'luot';
/** Một dòng điều kiện: `k` tên dòng, `v` giá trị, `s` chú thích nhỏ, `vo` = không giới hạn (tô xanh). */
export interface OTruocVan { ic: IcTruocVan; mau: string; k: string; v: string; s?: string; vo?: boolean }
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
  /** Thách đấu / online: mặt người thay cặp lá giữa dải màu (thách = hai mặt + VS, online = cả phòng). */
  mat?: MatTruocVan[];
  vs?: boolean;
}
export interface MatTruocVan { mat: string; mau?: string; anh?: string }
export interface NguCanhTruocVan {
  cfg: GameConfig;
  kieu: KieuTruocVan;
  level?: Level;
  bot?: BotLevel | null;
  ttn?: { cua: number; luot: number; soLuot: number; heSo: number; tenLuat: string; moTaLuat: string };
  /** THÁCH ĐẤU (11.12.2026, mockup duyệt https://claude.ai/artifact/JxNXPFtTahNRpw6wSjLXnL): `tao` = người thách đặt mốc (nút phụ Đổi bàn),
   *  `nhan` = người nhận vượt mốc (thêm dòng Mốc cần vượt, nút phụ Để sau). */
  thach?: { vai: 'tao' | 'nhan'; toi: MatTruocVan; doi: (MatTruocVan & { ten: string })[]; link?: boolean; moc?: { xu: number; ms: number } };
  /** ONLINE THƯỜNG: cả phòng + người đi trước (ván ghép cặp có lượt). */
  online?: { nguoi: MatTruocVan[]; diTruoc?: string };
}

const MAU = { gio: '#2f7bf6', tim: '#ef4b5f', mat: '#8a5cf6', xao: '#8a5cf6', la: '#ff8a1f', dacBiet: '#ef4b5f', xu: '#e0a10e', luot: '#2f7bf6' } as const;
/** Loại thẻ đặc biệt có thể ra: `powers` nếu có, không thì mặc định của engine (đơn: bom · tráo · ×2; nhiều người thêm đóng băng). */
function cacPower(cfg: GameConfig): Power[] {
  if (!(cfg.specialRate && cfg.specialRate > 0)) return [];
  if (cfg.powers?.length) return [...cfg.powers];
  return (cfg.players?.length ?? 1) > 1 ? ['bomb', 'swap', 'x2', 'freeze'] : ['bomb', 'swap', 'x2'];
}

export function thongTinTruocVan(n: NguCanhTruocVan): ThongTinTruocVan {
  const { cfg } = n;
  const cap = cfg.pairs ?? Math.floor((cfg.cols * cfg.rows) / 2);
  const vo = t('tv.khongGioiHan');
  const o: OTruocVan[] = [
    { ic: 'la', mau: MAU.la, k: t('tv.soThe'), v: t('menu.theN', { n: cap * 2 }), s: t('tv.cap', { n: cap }) },
    cfg.lives ? { ic: 'tim', mau: MAU.tim, k: t('tv.mang'), v: t('opt.goiY.mang', { n: cfg.lives }), s: t('tv.quenMat') }
      : { ic: 'tim', mau: MAU.tim, k: t('tv.mang'), v: vo, vo: true },
    cfg.timeLimit ? { ic: 'gio', mau: MAU.gio, k: t('tv.thoiGian'), v: t('opt.goiY.giay', { n: cfg.timeLimit }), s: t('tv.cong2') }
      : { ic: 'gio', mau: MAU.gio, k: t('tv.thoiGian'), v: vo, vo: true }
  ];
  if (cfg.peekMs) o.push({ ic: 'mat', mau: MAU.mat, k: t('tv.xemTruoc'), v: t('opt.goiY.giay', { n: Math.round(cfg.peekMs / 1000) }), s: t('tv.latDau') });
  if (cfg.shuffleCount) o.push({ ic: 'xao', mau: MAU.xao, k: t('tv.xaoBai'), v: t('tv.xaoN', { n: cfg.shuffleCount }), s: t('tv.giuaVan') });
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
  if (n.kieu === 'thach' && n.thach) {
    const x = n.thach;
    const dau = x.doi[0];
    if (x.vai === 'nhan' && dau) {
      const giay = ((x.moc?.ms ?? 0) / 1000).toLocaleString(bcp(), { maximumFractionDigits: 1 });
      if (x.moc) o.unshift({ ic: 'xu', mau: MAU.xu, k: t('tv.mocVuot'), v: t('tv.nXu', { n: x.moc.xu.toLocaleString(bcp()) }), s: t('tv.mocPhu', { ten: dau.ten, s: giay }) });
      return { kieu: 'thach', nhan: t('tv.thach'), ten: t('tv.thachVuot', { ten: dau.ten }), muc: t('tv.thachMucNhan', { ten: dau.ten }), o, dacBiet, phu: t('tv.deSau'), mat: [dau, x.toi], vs: true };
    }
    const ten = x.link ? t('tv.thachBanBe') : x.doi.length > 1 ? t('tv.thachNNguoi', { n: x.doi.length }) : dau?.ten ?? '';
    return {
      kieu: 'thach', nhan: t('tv.thach'), ten: t('tv.thachDatMoc', { ten }), muc: t('tv.thachMucTao', { n: cap }), o, dacBiet, phu: t('tv.doiBan'),
      mat: [x.toi, ...(x.link || !dau ? [] : [dau])], vs: !x.link && !!dau
    };
  }
  if (n.kieu === 'online' && n.online) {
    const x = n.online;
    if (cfg.turnLimit) o.splice(3, 0, { ic: 'luot', mau: MAU.luot, k: t('tv.moiLuot'), v: t('opt.goiY.giay', { n: cfg.turnLimit }) });
    return {
      // Tiêu đề NGẮN (chụp thật 11.12.2026: câu luật làm tiêu đề xuống 2 dòng, lá trang trí đè chữ) — người đi trước là tin cần nhất lúc đếm
      kieu: 'online', nhan: t('tv.online', { n: x.nguoi.length }), ten: x.diTruoc ? t('game.diTruoc', { ten: x.diTruoc }) : t('tv.nhieuTen', { n: x.nguoi.length }), muc: t('tv.mucNhieu'),
      o, dacBiet, phu: '', mat: x.nguoi.slice(0, 6)
    };
  }
  if (n.kieu === 'nhieu') {
    return { kieu: 'nhieu', nhan: t('tv.nhieu'), ten: t('tv.nhieuTen', { n: cfg.players?.length ?? 2 }), muc: t('tv.mucNhieu'), o, dacBiet, phu: t('tv.doiBan') };
  }
  return { kieu: 'nhanh', nhan: t('menu.choiNhanh'), ten: t('menu.choiNhanh'), muc: t(coGio ? 'tv.mucGio' : 'tv.mucGhep', { n: cap }), o, dacBiet, phu: t('tv.doiBan') };
}
