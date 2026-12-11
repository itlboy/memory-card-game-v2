import { connect, constants as h2 } from 'node:http2';
import { createPrivateKey, sign } from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Pool } from 'mysql2/promise';
import type { PublicRoom } from '@mm/engine';

/**
 * THÔNG BÁO "CÓ PHÒNG MỚI" (18.11.2026) — CHỈ Ở BẢN NODE, là lớp phủ như tài khoản.
 *
 * Người chơi bấm chuông ở màn Online → app xin quyền, lấy mã máy (APNs token ở iOS,
 * FCM token ở Android) và gửi lên đây. Có phòng CÔNG KHAI mới mà sau `TRE_MS` vẫn còn
 * chờ người thì gửi một thông báo tới các máy đã đăng ký.
 *
 * iOS gửi THẲNG APNs (HTTP/2 + JWT ES256 từ khoá .p8), Android qua FCM HTTP v1 — không
 * dùng Firebase cho iOS để khỏi gói thêm SDK Firebase vào app.
 *
 * CHỐNG LÀM PHIỀN — đây là thứ dễ khiến người ta gỡ app nhất, nên giữ chặt:
 *  - cả game gửi tối đa một đợt mỗi `CACH_DOT_MS` (phòng mở liên tục không thành bão tin);
 *  - mỗi máy nhận tối đa một tin mỗi `CACH_MAY_MS`;
 *  - không gửi trong giờ ngủ 22h–7h THEO GIỜ CỦA MÁY ĐÓ (`lech_phut` máy tự khai);
 *  - phòng phải còn chờ người sau `TRE_MS` — phòng vừa mở đã đủ người/đóng thì thôi;
 *  - tắt chuông là xoá hẳn mã máy khỏi bảng, không chỉ đánh dấu.
 *
 * Bật khi có MySQL VÀ ít nhất một trong hai cách gửi (APNS_* hoặc FCM_SERVICE_ACCOUNT).
 * Thiếu thì `/api/thongbao/*` 404 và client giấu chuông.
 */

/**
 * Chờ bấy nhiêu rồi mới báo — chỉ để bỏ cú "tạo nhầm rồi thoát ngay". Từng là 20 giây, chủ dự án
 * (18.11.2026): "nên báo nhanh hơn để người kia đỡ phải đợi" → 3 giây.
 */
export const TRE_MS = 3_000;
export const CACH_DOT_MS = 10 * 60_000;
export const CACH_MAY_MS = 30 * 60_000;
export const GIO_NGU = { tu: 22, den: 7 };

export type Nen = 'ios' | 'android';
export interface DangKy { token: string; nen: Nen; lang: string; lech_phut: number; gui_cuoi: number; td_day?: number; td_count?: number; gv_day?: number; seen_at?: number }

export interface EnvThongBao {
  APNS_KEY_ID?: string; APNS_TEAM_ID?: string; APNS_PRIVATE_KEY?: string;
  /** Bundle ID iOS — mặc định `com.hello314.flipmatch` (KHÁC Android, xem CLAUDE.md). */
  APNS_TOPIC?: string;
  /** `1` = gửi tới máy chủ sandbox (build Xcode chạy tay). Bản TestFlight/App Store là production. */
  APNS_SANDBOX?: string;
  /** JSON service account của project Firebase (có quyền Firebase Cloud Messaging). */
  FCM_SERVICE_ACCOUNT?: string;
}

const TAO_BANG = `CREATE TABLE IF NOT EXISTS push_subscriptions (
  token VARCHAR(255) NOT NULL PRIMARY KEY,
  platform ENUM('ios','android') NOT NULL,
  lang VARCHAR(8) NOT NULL DEFAULT 'en',
  tz_offset_min SMALLINT NOT NULL DEFAULT 0,
  created_at BIGINT NOT NULL,
  last_sent_at BIGINT NOT NULL DEFAULT 0
) CHARACTER SET ascii`;

/**
 * ĐỔI TÊN `push_dangky` → `push_subscriptions` + cột sang tiếng Anh (19.11.2026, chủ dự án). Chạy TRƯỚC TAO_BANG,
 * giữ dữ liệu (máy đã bật chuông không phải bật lại). Code TS vẫn dùng tên cũ qua bí danh trong SELECT.
 */
async function doiTenBangCu(pool: Pool): Promise<void> {
  const [co] = await pool.query(
    `SELECT table_name AS t FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name IN ('push_dangky', 'push_subscriptions')`
  );
  const ten = new Set((co as { t: string }[]).map((r) => r.t));
  if (!ten.has('push_dangky') || ten.has('push_subscriptions')) return;
  await pool.query('RENAME TABLE push_dangky TO push_subscriptions');
  await pool.query(`ALTER TABLE push_subscriptions
    CHANGE nen platform ENUM('ios','android') NOT NULL,
    CHANGE lech_phut tz_offset_min SMALLINT NOT NULL DEFAULT 0,
    CHANGE tao created_at BIGINT NOT NULL,
    CHANGE gui_cuoi last_sent_at BIGINT NOT NULL DEFAULT 0`);
  console.log('[thongbao] đổi tên bảng push_dangky → push_subscriptions');
}

/** Chữ thông báo theo ngôn ngữ máy đã khai. `{ten}` = tên chủ phòng. */
export const CHU: Record<string, { tieuDe: string; than: string }> = {
  vi: { tieuDe: 'Có phòng mới!', than: '{ten} đang chờ người chơi — vào ngay nhé' },
  en: { tieuDe: 'New room open!', than: '{ten} is waiting for players — join now' },
  es: { tieuDe: '¡Nueva sala!', than: '{ten} está esperando jugadores — únete ya' },
  pt: { tieuDe: 'Nova sala!', than: '{ten} está esperando jogadores — entre agora' },
  fr: { tieuDe: 'Nouveau salon !', than: '{ten} attend des joueurs — rejoins-le' },
  de: { tieuDe: 'Neuer Raum!', than: '{ten} wartet auf Mitspieler — jetzt beitreten' },
  it: { tieuDe: 'Nuova stanza!', than: '{ten} aspetta giocatori — entra ora' },
  tr: { tieuDe: 'Yeni oda açıldı!', than: '{ten} oyuncu bekliyor — hemen katıl' },
  ja: { tieuDe: '新しいルーム！', than: '{ten}さんが対戦相手を待っています' },
  ko: { tieuDe: '새 방이 열렸어요!', than: '{ten}님이 플레이어를 기다려요 — 지금 참가하세요' },
  zh: { tieuDe: '有新房间！', than: '{ten} 正在等待玩家，快来加入' },
  'zh-TW': { tieuDe: '有新房間！', than: '{ten} 正在等待玩家，快來加入' },
  ru: { tieuDe: 'Новая комната!', than: '{ten} ждёт игроков — присоединяйтесь' },
  id: { tieuDe: 'Ada ruang baru!', than: '{ten} sedang menunggu pemain — gabung sekarang' },
  th: { tieuDe: 'มีห้องใหม่!', than: '{ten} กำลังรอผู้เล่น — เข้าร่วมเลย' },
  nl: { tieuDe: 'Nieuwe kamer open!', than: '{ten} wacht op spelers — doe nu mee' },
  sv: { tieuDe: 'Nytt rum öppet!', than: '{ten} väntar på spelare — gå med nu' },
  pl: { tieuDe: 'Nowy pokój!', than: '{ten} czeka na graczy — dołącz teraz' },
  cs: { tieuDe: 'Nová místnost!', than: '{ten} čeká na hráče – připoj se' },
  ro: { tieuDe: 'Cameră nouă deschisă!', than: '{ten} așteaptă jucători — intră acum' },
  hu: { tieuDe: 'Új szoba nyílt!', than: '{ten} játékosokra vár — lépj be most' },
  el: { tieuDe: 'Νέο δωμάτιο!', than: 'Ο/Η {ten} περιμένει παίκτες — μπες τώρα' },
  uk: { tieuDe: 'Нова кімната!', than: '{ten} чекає на гравців — приєднуйся' },
  ur: { tieuDe: 'نیا کمرہ کھلا!', than: '{ten} کھلاڑیوں کا منتظر ہے — ابھی شامل ہوں' },
  hi: { tieuDe: 'नया रूम खुला!', than: '{ten} खिलाड़ियों का इंतज़ार कर रहा है — अभी जुड़ें' },
  ms: { tieuDe: 'Bilik baharu dibuka!', than: '{ten} sedang menunggu pemain — sertai sekarang' },
  ar: { tieuDe: 'غرفة جديدة مفتوحة!', than: '{ten} ينتظر لاعبين — انضم الآن' },
  he: { tieuDe: 'חדר חדש נפתח!', than: '{ten} מחכה לשחקנים — הצטרפו עכשיו' },
  ca: { tieuDe: "Nova sala oberta!", than: "{ten} espera jugadors — entra ara" },
  da: { tieuDe: "Nyt rum åbent!", than: "{ten} venter på spillere — deltag nu" },
  nb: { tieuDe: "Nytt rom åpent!", than: "{ten} venter på spillere — bli med nå" },
  fi: { tieuDe: "Uusi huone auki!", than: "{ten} odottaa pelaajia — liity nyt" },
  sk: { tieuDe: "Nová miestnosť je otvorená!", than: "{ten} čaká na hráčov — pridaj sa" },
  sl: { tieuDe: "Nova soba je odprta!", than: "{ten} čaka na igralce — pridruži se" },
  hr: { tieuDe: "Nova soba je otvorena!", than: "{ten} čeka igrače — pridruži se" },
  fil: { tieuDe: "May bagong room!", than: "Naghihintay si {ten} ng mga kalaro — sumali na" },
  mr: { tieuDe: "नवी रूम सुरू!", than: "{ten} खेळाडूंची वाट पाहत आहे — आता सामील व्हा" },
  bn: { tieuDe: "নতুন রুম খুলেছে!", than: "{ten} খেলোয়াড়দের অপেক্ষায় — এখনই যোগ দিন" },
  pa: { tieuDe: "ਨਵਾਂ ਰੂਮ ਖੁੱਲ੍ਹਿਆ!", than: "{ten} ਖਿਡਾਰੀਆਂ ਦੀ ਉਡੀਕ ਕਰ ਰਿਹਾ ਹੈ — ਹੁਣੇ ਜੁੜੋ" },
  gu: { tieuDe: "નવો રૂમ ખુલ્યો!", than: "{ten} ખેલાડીઓની રાહ જુએ છે — હમણાં જોડાઓ" },
  or: { tieuDe: "ନୂଆ ରୁମ୍ ଖୋଲିଲା!", than: "{ten} ଖେଳାଳିଙ୍କୁ ଅପେକ୍ଷା କରୁଛନ୍ତି — ଏବେ ଯୋଗ ଦିଅନ୍ତୁ" },
  ta: { tieuDe: "புதிய அறை திறந்தது!", than: "{ten} வீரர்களுக்காகக் காத்திருக்கிறார் — இப்போதே சேருங்கள்" },
  te: { tieuDe: "కొత్త రూమ్ తెరిచారు!", than: "{ten} ఆటగాళ్ల కోసం ఎదురుచూస్తున్నారు — ఇప్పుడే చేరండి" },
  kn: { tieuDe: "ಹೊಸ ರೂಮ್ ತೆರೆದಿದೆ!", than: "{ten} ಆಟಗಾರರಿಗಾಗಿ ಕಾಯುತ್ತಿದ್ದಾರೆ — ಈಗಲೇ ಸೇರಿ" },
  ml: { tieuDe: "പുതിയ റൂം തുറന്നു!", than: "{ten} കളിക്കാരെ കാത്തിരിക്കുന്നു — ഇപ്പോൾ ചേരൂ" }
};

export function chuThongBao(lang: string, ten: string): { tieuDe: string; than: string } {
  const c = CHU[lang] ?? CHU.en!;
  return { tieuDe: c.tieuDe, than: c.than.replace('{ten}', ten.slice(0, 40)) };
}

/**
 * LỜI THÁCH (10.12.2026, mockup duyệt https://claude.ai/artifact/AuLZiaQMo6Hg6DsokRZ3xk): máy TỰ BẬT "Báo khi có người thách
 * bạn" (`thach_on`) và khai danh tính (`player` = `u:<id>`/`k:<guest_hash>`, như thachdau.ts). Có lời thách tới danh tính đó →
 * `thach_cho` + 1, `thach_ten` = người thách mới nhất; vòng mỗi phút (và ngay lúc có lời thách) gửi các máy có tin chờ, NGOÀI
 * giờ ngủ 22h–7h theo giờ máy, mỗi máy cách nhau ≥ `CACH_THACH_MS` — tin dồn lại thành MỘT ("3 lời thách đang chờ").
 */
export const CACH_THACH_MS = 10 * 60_000;
export const CHU_THACH: Record<string, { mot: string; motThan: string; nhieu: string; nhieuThan: string }> = {
  vi: { mot: '{ten} thách bạn!', motThan: 'Vượt số xu của họ trong 24 giờ để nhận +5.000 xu.', nhieu: '{n} lời thách đang chờ', nhieuThan: 'Mở Lật Thẻ để đấu trước khi hết hạn.' },
  en: { mot: '{ten} challenged you!', motThan: 'Beat their coins within 24 hours to win +5,000 coins.', nhieu: '{n} challenges waiting', nhieuThan: 'Open Flip Match to play before they expire.' },
  es: { mot: '¡{ten} te ha retado!', motThan: 'Supera sus monedas en 24 horas y gana +5.000 monedas.', nhieu: '{n} retos esperando', nhieuThan: 'Abre Flip Match y juega antes de que caduquen.' },
  pt: { mot: '{ten} desafiou você!', motThan: 'Supere as moedas dele em 24 horas e ganhe +5.000 moedas.', nhieu: '{n} desafios esperando', nhieuThan: 'Abra o Flip Match e jogue antes que expirem.' },
  fr: { mot: '{ten} vous défie !', motThan: 'Battez ses pièces en 24 heures pour gagner +5 000 pièces.', nhieu: '{n} défis en attente', nhieuThan: 'Ouvrez Flip Match avant qu’ils expirent.' },
  de: { mot: '{ten} fordert dich heraus!', motThan: 'Schlag seine Münzen in 24 Stunden und gewinne +5.000 Münzen.', nhieu: '{n} Herausforderungen warten', nhieuThan: 'Öffne Flip Match, bevor sie ablaufen.' },
  id: { mot: '{ten} menantangmu!', motThan: 'Kalahkan koinnya dalam 24 jam untuk +5.000 koin.', nhieu: '{n} tantangan menunggu', nhieuThan: 'Buka Flip Match sebelum kedaluwarsa.' },
  ja: { mot: '{ten}から挑戦状！', motThan: '24時間以内にコインで上回ると+5,000コイン。', nhieu: '挑戦状が{n}件届いています', nhieuThan: '期限切れになる前にFlip Matchを開こう。' },
  ko: { mot: '{ten}님이 도전했어요!', motThan: '24시간 안에 코인을 넘으면 +5,000 코인.', nhieu: '도전 {n}개가 기다려요', nhieuThan: '만료 전에 Flip Match를 열어 보세요.' },
  th: { mot: '{ten} ท้าคุณ!', motThan: 'ทำเหรียญให้มากกว่าภายใน 24 ชม. รับ +5,000 เหรียญ', nhieu: 'มีคำท้า {n} รายการรออยู่', nhieuThan: 'เปิด Flip Match ก่อนหมดเวลา' },
  zh: { mot: '{ten} 向你发起挑战！', motThan: '24 小时内金币超过对方，赢 +5,000 金币。', nhieu: '{n} 个挑战等你应战', nhieuThan: '在过期前打开 Flip Match。' }
};
export function chuThach(lang: string, n: number, ten: string): { tieuDe: string; than: string } {
  const c = CHU_THACH[lang] ?? CHU_THACH[lang.split('-')[0]!] ?? CHU_THACH.en!;
  return n > 1
    ? { tieuDe: c.nhieu.replace('{n}', String(n)), than: c.nhieuThan }
    : { tieuDe: c.mot.replace('{ten}', ten.slice(0, 40) || '?'), than: c.motThan };
}

/**
 * KẾT QUẢ CHO NGƯỜI THÁCH (11.12.2026, chủ dự án: "làm luôn push cho người thách"): người nhận đấu xong → `ket_cho` + 1, `ket_ten` =
 * người vừa đấu, `ket_kq` = kết quả (phía người thách) của lần mới nhất. Gửi chung vòng với lời thách (ngoài giờ ngủ, cách ≥ CACH_THACH_MS
 * riêng theo `ket_sent`), dồn nhiều thành một tin. Bấm → tab Thách đấu (cùng `thach: '1'`).
 */
export const CHU_KET: Record<string, { mot: string; thang: string; thua: string; hoa: string; nhieu: string; nhieuThan: string }> = {
  vi: { mot: '{ten} đã đấu lời thách của bạn', thang: 'Bạn thắng! Mở Lật Thẻ nhận +5.000 xu.', thua: '{ten} thắng lần này — thách lại để gỡ nhé!', hoa: 'Hoà — mở Lật Thẻ xem kết quả.', nhieu: '{n} người đã đấu lời thách của bạn', nhieuThan: 'Mở Lật Thẻ xem kết quả.' },
  en: { mot: '{ten} played your challenge', thang: 'You won! Open Flip Match to claim +5,000 coins.', thua: '{ten} won this time — challenge them again!', hoa: "It's a draw — open Flip Match to see the result.", nhieu: '{n} players played your challenge', nhieuThan: 'Open Flip Match to see the results.' },
  es: { mot: '{ten} jugó tu reto', thang: '¡Ganaste! Abre Flip Match y recibe +5.000 monedas.', thua: '{ten} ganó esta vez: ¡rétalo otra vez!', hoa: 'Empate: abre Flip Match para ver el resultado.', nhieu: '{n} jugadores jugaron tu reto', nhieuThan: 'Abre Flip Match para ver los resultados.' },
  pt: { mot: '{ten} jogou seu desafio', thang: 'Você venceu! Abra o Flip Match e receba +5.000 moedas.', thua: '{ten} venceu desta vez — desafie de novo!', hoa: 'Empate — abra o Flip Match para ver o resultado.', nhieu: '{n} jogadores jogaram seu desafio', nhieuThan: 'Abra o Flip Match para ver os resultados.' },
  fr: { mot: '{ten} a joué votre défi', thang: 'Vous avez gagné ! Ouvrez Flip Match pour recevoir +5 000 pièces.', thua: '{ten} a gagné cette fois — relancez le défi !', hoa: 'Égalité — ouvrez Flip Match pour voir le résultat.', nhieu: '{n} joueurs ont joué votre défi', nhieuThan: 'Ouvrez Flip Match pour voir les résultats.' },
  de: { mot: '{ten} hat deine Herausforderung gespielt', thang: 'Du hast gewonnen! Öffne Flip Match und hol dir +5.000 Münzen.', thua: '{ten} hat diesmal gewonnen — fordere erneut heraus!', hoa: 'Unentschieden — öffne Flip Match für das Ergebnis.', nhieu: '{n} Spieler haben deine Herausforderung gespielt', nhieuThan: 'Öffne Flip Match für die Ergebnisse.' },
  id: { mot: '{ten} memainkan tantanganmu', thang: 'Kamu menang! Buka Flip Match untuk ambil +5.000 koin.', thua: '{ten} menang kali ini — tantang lagi!', hoa: 'Seri — buka Flip Match untuk melihat hasilnya.', nhieu: '{n} pemain memainkan tantanganmu', nhieuThan: 'Buka Flip Match untuk melihat hasilnya.' },
  ja: { mot: '{ten}があなたの挑戦に応じました', thang: '勝利！Flip Matchを開いて+5,000コインを受け取ろう。', thua: '今回は{ten}の勝ち。もう一度挑戦しよう！', hoa: '引き分け。Flip Matchで結果を確認。', nhieu: '{n}人があなたの挑戦に応じました', nhieuThan: 'Flip Matchを開いて結果を確認。' },
  ko: { mot: '{ten}님이 도전에 응했어요', thang: '승리! Flip Match에서 +5,000 코인을 받으세요.', thua: '이번엔 {ten}님 승리 — 다시 도전해 보세요!', hoa: '무승부 — Flip Match에서 결과를 확인하세요.', nhieu: '{n}명이 도전에 응했어요', nhieuThan: 'Flip Match에서 결과를 확인하세요.' },
  th: { mot: '{ten} เล่นคำท้าของคุณแล้ว', thang: 'คุณชนะ! เปิด Flip Match รับ +5,000 เหรียญ', thua: '{ten} ชนะครั้งนี้ — ท้าอีกครั้งเลย!', hoa: 'เสมอ — เปิด Flip Match เพื่อดูผล', nhieu: '{n} คนเล่นคำท้าของคุณแล้ว', nhieuThan: 'เปิด Flip Match เพื่อดูผล' },
  zh: { mot: '{ten} 应战了你的挑战', thang: '你赢了！打开 Flip Match 领取 +5,000 金币。', thua: '这次 {ten} 赢了——再挑战一次吧！', hoa: '平局——打开 Flip Match 查看结果。', nhieu: '{n} 位玩家应战了你的挑战', nhieuThan: '打开 Flip Match 查看结果。' }
};
export function chuKet(lang: string, n: number, ten: string, kq: number): { tieuDe: string; than: string } {
  const c = CHU_KET[lang] ?? CHU_KET[lang.split('-')[0]!] ?? CHU_KET.en!;
  const t = ten.slice(0, 40) || '?';
  if (n > 1) return { tieuDe: c.nhieu.replace('{n}', String(n)), than: c.nhieuThan };
  return { tieuDe: c.mot.replace('{ten}', t), than: (kq === 1 ? c.thang : kq === -1 ? c.thua : c.hoa).replace('{ten}', t) };
}

/** Giờ ngủ theo giờ địa phương của máy. `lechPhut` = phút lệch so với UTC (VN = +420). */
export function dangGioNgu(lechPhut: number, now: number): boolean {
  const gio = new Date(now + lechPhut * 60_000).getUTCHours();
  return GIO_NGU.tu > GIO_NGU.den ? (gio >= GIO_NGU.tu || gio < GIO_NGU.den) : (gio >= GIO_NGU.tu && gio < GIO_NGU.den);
}

/** Lọc máy được nhận tin lúc `now`. Thuần — có test. */
export function chonNguoiNhan(rows: DangKy[], now: number): DangKy[] {
  return rows.filter((r) => now - r.gui_cuoi >= CACH_MAY_MS && !dangGioNgu(r.lech_phut, now));
}

/**
 * THI ĐẤU (22.11.2026, mockup duyệt https://claude.ai/artifact/74bGgXpFDdDXSEXVwEWe6k): có người bấm Tham gia mà trong app
 * không còn ai để ghép → báo máy đã đóng app. ĐỔI LUẬT CŨ "không gửi push cho lời mời" (chủ dự án duyệt: đang ít người
 * online, cần kéo người quay lại). Giữ chặt: mỗi máy tối đa `TD_MOI_NGAY` tin thi đấu/ngày, cách mọi tin khác
 * `CACH_MAY_MS`, nghỉ giờ ngủ, bỏ máy đã tắt "Gợi ý thi đấu" (`td_off`), mỗi `CACH_DOT_TD_MS` một đợt.
 */
export const TD_MOI_NGAY = 3;
export const CACH_DOT_TD_MS = 5 * 60_000;
export const TRE_TD_MS = 5_000;
export const CHU_TD: Record<string, { tieuDe: string; than: string }> = {
  vi: { tieuDe: '{ten} đang chờ thi đấu', than: 'Chạm để vào chơi ngay.' },
  en: { tieuDe: '{ten} is waiting for a match', than: 'Tap to play now.' },
  es: { tieuDe: '{ten} espera una partida', than: 'Toca para jugar ahora.' },
  pt: { tieuDe: '{ten} está esperando uma partida', than: 'Toque para jogar agora.' },
  fr: { tieuDe: '{ten} attend un match', than: 'Touchez pour jouer maintenant.' },
  de: { tieuDe: '{ten} wartet auf ein Match', than: 'Tippen, um jetzt zu spielen.' },
  it: { tieuDe: '{ten} aspetta una partita', than: 'Tocca per giocare subito.' },
  tr: { tieuDe: '{ten} maç bekliyor', than: 'Hemen oynamak için dokun.' },
  ja: { tieuDe: '{ten}さんが対戦相手を待っています', than: 'タップして今すぐ対戦。' },
  ko: { tieuDe: '{ten}님이 대전 상대를 기다려요', than: '탭해서 바로 플레이하세요.' },
  zh: { tieuDe: '{ten} 正在等待对战', than: '点击立即开始。' },
  'zh-TW': { tieuDe: '{ten} 正在等待對戰', than: '點一下立即開始。' },
  ru: { tieuDe: '{ten} ждёт соперника', than: 'Нажмите, чтобы сыграть сейчас.' },
  id: { tieuDe: '{ten} menunggu lawan', than: 'Ketuk untuk main sekarang.' },
  th: { tieuDe: '{ten} กำลังรอคู่แข่ง', than: 'แตะเพื่อเล่นเลย' },
  nl: { tieuDe: '{ten} wacht op een wedstrijd', than: 'Tik om nu te spelen.' },
  sv: { tieuDe: '{ten} väntar på en match', than: 'Tryck för att spela nu.' },
  pl: { tieuDe: '{ten} czeka na rywala', than: 'Stuknij, aby zagrać teraz.' },
  cs: { tieuDe: '{ten} čeká na zápas', than: 'Klepni a hraj hned.' },
  ro: { tieuDe: '{ten} așteaptă un meci', than: 'Atinge ca să joci acum.' },
  hu: { tieuDe: '{ten} meccsre vár', than: 'Koppints, és játssz most.' },
  el: { tieuDe: 'Ο/Η {ten} περιμένει αγώνα', than: 'Πάτα για να παίξεις τώρα.' },
  uk: { tieuDe: '{ten} чекає на суперника', than: 'Торкнись, щоб зіграти зараз.' },
  ur: { tieuDe: '{ten} مقابلے کا منتظر ہے', than: 'ابھی کھیلنے کے لیے ٹیپ کریں۔' },
  hi: { tieuDe: '{ten} मैच का इंतज़ार कर रहा है', than: 'अभी खेलने के लिए टैप करें।' },
  ms: { tieuDe: '{ten} sedang menunggu perlawanan', than: 'Ketik untuk main sekarang.' },
  ar: { tieuDe: '{ten} ينتظر مباراة', than: 'اضغط للعب الآن.' },
  he: { tieuDe: '{ten} מחכה למשחק', than: 'הקשה כדי לשחק עכשיו.' },
  ca: { tieuDe: "{ten} espera una partida", than: "Toca per jugar ara." },
  da: { tieuDe: "{ten} venter på en kamp", than: "Tryk for at spille nu." },
  nb: { tieuDe: "{ten} venter på en kamp", than: "Trykk for å spille nå." },
  fi: { tieuDe: "{ten} odottaa peliä", than: "Napauta ja pelaa nyt." },
  sk: { tieuDe: "{ten} čaká na zápas", than: "Ťukni a hraj hneď." },
  sl: { tieuDe: "{ten} čaka na igro", than: "Tapni in igraj zdaj." },
  hr: { tieuDe: "{ten} čeka partiju", than: "Dodirni i igraj odmah." },
  fil: { tieuDe: "Naghihintay si {ten} ng laban", than: "I-tap para maglaro na." },
  mr: { tieuDe: "{ten} सामन्याची वाट पाहत आहे", than: "आता खेळण्यासाठी टॅप करा." },
  bn: { tieuDe: "{ten} ম্যাচের অপেক্ষায়", than: "এখনই খেলতে ট্যাপ করুন।" },
  pa: { tieuDe: "{ten} ਮੈਚ ਦੀ ਉਡੀਕ ਕਰ ਰਿਹਾ ਹੈ", than: "ਹੁਣੇ ਖੇਡਣ ਲਈ ਟੈਪ ਕਰੋ।" },
  gu: { tieuDe: "{ten} મેચની રાહ જુએ છે", than: "હમણાં રમવા ટેપ કરો." },
  or: { tieuDe: "{ten} ମ୍ୟାଚ୍ ପାଇଁ ଅପେକ୍ଷା କରୁଛନ୍ତି", than: "ଏବେ ଖେଳିବାକୁ ଟ୍ୟାପ୍ କରନ୍ତୁ।" },
  ta: { tieuDe: "{ten} ஆட்டத்துக்காகக் காத்திருக்கிறார்", than: "இப்போதே விளையாட தட்டுங்கள்." },
  te: { tieuDe: "{ten} మ్యాచ్ కోసం ఎదురుచూస్తున్నారు", than: "ఇప్పుడే ఆడటానికి ట్యాప్ చేయండి." },
  kn: { tieuDe: "{ten} ಪಂದ್ಯಕ್ಕಾಗಿ ಕಾಯುತ್ತಿದ್ದಾರೆ", than: "ಈಗಲೇ ಆಡಲು ಟ್ಯಾಪ್ ಮಾಡಿ." },
  ml: { tieuDe: "{ten} മത്സരത്തിനായി കാത്തിരിക്കുന്നു", than: "ഇപ്പോൾ കളിക്കാൻ ടാപ്പ് ചെയ്യൂ." }
};
export function chuThiDau(lang: string, ten: string): { tieuDe: string; than: string } {
  const c = CHU_TD[lang] ?? CHU_TD.en!;
  return { tieuDe: c.tieuDe.replace('{ten}', ten.slice(0, 40)), than: c.than };
}
/**
 * GIỜ VÀNG MỖI TỐI (28.11.2026, mockup duyệt https://claude.ai/artifact/TdLTzxW8Hc61MU3F23cvkk): 20:00–21:00 THEO GIỜ CỦA MÁY.
 * Máy nào TỰ BẬT "nhắc giờ vàng" (`gv_on`) nhận tối đa MỘT tin mỗi ngày (theo ngày địa phương, `gv_day`) trong khung
 * 19:55–20:05 giờ máy. KHÔNG gửi nếu máy đã mở app từ 19:00 hôm đó (`seen_at`) — người đang chơi không cần nhắc.
 * Chạy nhiều pod: mỗi tin được "giành" bằng một UPDATE có điều kiện (`gv_day <> hôm nay`) — pod nào đổi được dòng mới gửi.
 * Giờ vàng THẾ GIỚI (một giờ chung) — chủ dự án để sau.
 */
export const GV_GIO = 20;
export const GV_NHAC_TU_PHUT = 19 * 60 + 55;
export const GV_NHAC_DEN_PHUT = 20 * 60 + 5;
export const GV_MO_TU_PHUT = 19 * 60;
export const CHU_GV: Record<string, { tieuDe: string; than: string }> = {
  vi: { tieuDe: "Giờ vàng bắt đầu lúc 20:00", than: "Mở Lật Thẻ — chơi gì cũng được gấp đôi xu." },
  en: { tieuDe: "Golden Hour starts at 8 PM", than: "Open Flip Match — every game earns double coins." },
  es: { tieuDe: "La Hora Dorada empieza a las 20:00", than: "Abre Flip Match: cada partida da el doble de monedas." },
  pt: { tieuDe: "A Hora Dourada começa às 20h", than: "Abra o Flip Match — toda partida vale o dobro de moedas." },
  fr: { tieuDe: "L’Heure dorée commence à 20 h", than: "Ouvre Flip Match : chaque partie rapporte deux fois plus de pièces." },
  de: { tieuDe: "Die Goldene Stunde beginnt um 20 Uhr", than: "Öffne Flip Match – jedes Spiel bringt doppelte Münzen." },
  it: { tieuDe: "L’Ora d’oro inizia alle 20:00", than: "Apri Flip Match: ogni partita vale il doppio delle monete." },
  tr: { tieuDe: "Altın Saat 20:00’de başlıyor", than: "Flip Match’i aç — her oyun iki kat jeton kazandırır." },
  ja: { tieuDe: "ゴールデンアワーは20時から", than: "Flip Matchを開こう — どのゲームもコインが2倍。" },
  ko: { tieuDe: "골든 아워가 오후 8시에 시작돼요", than: "Flip Match를 열어 보세요 — 모든 게임 코인 2배." },
  zh: { tieuDe: "黄金时段 20:00 开始", than: "打开 Flip Match，玩什么都金币翻倍。" },
  "zh-TW": { tieuDe: "黃金時段 20:00 開始", than: "打開 Flip Match，玩什麼都金幣加倍。" },
  ru: { tieuDe: "Золотой час начинается в 20:00", than: "Откройте Flip Match — за любую игру вдвое больше монет." },
  id: { tieuDe: "Jam Emas mulai pukul 20.00", than: "Buka Flip Match — main apa saja dapat koin dua kali lipat." },
  th: { tieuDe: "ชั่วโมงทองเริ่ม 20:00 น.", than: "เปิด Flip Match — เล่นอะไรก็ได้เหรียญสองเท่า" },
  nl: { tieuDe: "Het Gouden uur begint om 20:00", than: "Open Flip Match — elk spel levert dubbele munten op." },
  sv: { tieuDe: "Gyllene timmen börjar kl. 20", than: "Öppna Flip Match — varje spel ger dubbla mynt." },
  pl: { tieuDe: "Złota godzina od 20:00", than: "Otwórz Flip Match — każda gra daje podwójne monety." },
  cs: { tieuDe: 'Zlatá hodina začíná ve 20:00', than: 'Otevři Flip Match – každá hra dává dvojnásobek mincí.' },
  ro: { tieuDe: 'Ora de aur începe la 20:00', than: 'Deschide Flip Match — fiecare joc aduce monede duble.' },
  hu: { tieuDe: 'Az Aranyóra 20:00-kor kezdődik', than: 'Nyisd meg a Flip Matchet — minden játék dupla érmét ér.' },
  el: { tieuDe: 'Η Χρυσή Ώρα ξεκινά στις 20:00', than: 'Άνοιξε το Flip Match — κάθε παιχνίδι δίνει διπλά κέρματα.' },
  uk: { tieuDe: "Золота година о 20:00", than: "Відкрий Flip Match — кожна гра дає подвійні монети." },
  ur: { tieuDe: "سنہری گھنٹہ رات 8 بجے شروع", than: "Flip Match کھولیں — ہر کھیل میں دگنے سکے۔" },
  hi: { tieuDe: "गोल्डन आवर रात 8 बजे शुरू", than: "Flip Match खोलें — हर गेम में दोगुने सिक्के।" },
  ms: { tieuDe: "Waktu Emas bermula pukul 8 malam", than: "Buka Flip Match — setiap permainan dapat syiling berganda." },
  ar: { tieuDe: "الساعة الذهبية تبدأ في 8 مساءً", than: "افتح Flip Match — كل مباراة تمنحك ضعف العملات." },
  he: { tieuDe: 'שעת הזהב מתחילה ב־20:00', than: 'פותחים את Flip Match — כל משחק שווה מטבעות כפולים.' },
  ca: { tieuDe: "L'Hora Daurada comença a les 20:00", than: "Obre Flip Match — cada partida dona el doble de monedes." },
  da: { tieuDe: "Gylden time starter kl. 20", than: "Åbn Flip Match — hvert spil giver dobbelt mønter." },
  nb: { tieuDe: "Gylden time starter kl. 20", than: "Åpne Flip Match — hvert spill gir doble mynter." },
  fi: { tieuDe: "Kultainen tunti alkaa klo 20", than: "Avaa Flip Match — jokaisesta pelistä tuplakolikot." },
  sk: { tieuDe: "Zlatá hodinka začína o 20:00", than: "Otvor Flip Match — každá hra dáva dvojnásobok mincí." },
  sl: { tieuDe: "Zlata ura se začne ob 20.00", than: "Odpri Flip Match — vsaka igra prinese dvojne kovance." },
  hr: { tieuDe: "Zlatni sat počinje u 20 h", than: "Otvori Flip Match — svaka igra donosi duple novčiće." },
  fil: { tieuDe: "Golden Hour simula 8 PM", than: "Buksan ang Flip Match — doble ang coins sa bawat laro." },
  mr: { tieuDe: "सुवर्ण तास रात्री 8 वाजता", than: "Flip Match उघडा — प्रत्येक खेळात दुप्पट नाणी." },
  bn: { tieuDe: "সোনালি ঘণ্টা শুরু রাত ৮টায়", than: "Flip Match খুলুন — প্রতি খেলায় দ্বিগুণ কয়েন।" },
  pa: { tieuDe: "ਸੁਨਹਿਰੀ ਘੰਟਾ ਰਾਤ 8 ਵਜੇ", than: "Flip Match ਖੋਲ੍ਹੋ — ਹਰ ਖੇਡ ਵਿੱਚ ਦੁੱਗਣੇ ਸਿੱਕੇ।" },
  gu: { tieuDe: "સોનેરી કલાક રાત્રે 8 વાગ્યે", than: "Flip Match ખોલો — દરેક રમતમાં બમણા સિક્કા." },
  or: { tieuDe: "ସୁନେଲି ଘଣ୍ଟା ରାତି 8ଟାରେ", than: "Flip Match ଖୋଲନ୍ତୁ — ପ୍ରତି ଖେଳରେ ଦୁଇଗୁଣ ମୁଦ୍ରା।" },
  ta: { tieuDe: "தங்க நேரம் இரவு 8 மணிக்கு", than: "Flip Match-ஐத் திறங்கள் — ஒவ்வொரு ஆட்டத்துக்கும் இரட்டை நாணயங்கள்." },
  te: { tieuDe: "బంగారు గంట రాత్రి 8కి", than: "Flip Match తెరవండి — ప్రతి ఆటకు రెట్టింపు నాణేలు." },
  kn: { tieuDe: "ಚಿನ್ನದ ಗಂಟೆ ರಾತ್ರಿ 8ಕ್ಕೆ", than: "Flip Match ತೆರೆಯಿರಿ — ಪ್ರತಿ ಆಟಕ್ಕೂ ಎರಡರಷ್ಟು ನಾಣ್ಯ." },
  ml: { tieuDe: "സുവർണ്ണ മണിക്കൂർ രാത്രി 8ന്", than: "Flip Match തുറക്കൂ — ഓരോ കളിക്കും ഇരട്ടി നാണയം." }
};
export function chuGioVang(lang: string): { tieuDe: string; than: string } { return CHU_GV[lang] ?? CHU_GV.en!; }
/** Ngày địa phương (số ngày kể từ epoch, theo giờ máy) + phút trong ngày. Thuần — có test. */
export function gioMay(lechPhut: number, now: number): { ngay: number; phut: number } {
  const t = now + lechPhut * 60_000;
  return { ngay: Math.floor(t / 86_400_000), phut: Math.floor((t % 86_400_000) / 60_000) };
}
/** Máy này có tới lượt nhận tin giờ vàng lúc `now` không. Thuần — có test. */
export function canNhacGioVang(r: { lech_phut: number; gv_day?: number; seen_at?: number }, now: number): boolean {
  const { ngay, phut } = gioMay(r.lech_phut, now);
  if (phut < GV_NHAC_TU_PHUT || phut >= GV_NHAC_DEN_PHUT) return false;
  if ((r.gv_day ?? 0) === ngay) return false;
  const moc19 = now - (phut - GV_MO_TU_PHUT) * 60_000;   // 19:00 giờ máy hôm nay, theo đồng hồ server
  return (r.seen_at ?? 0) < moc19;
}

/** Số ngày (UTC) — mốc đếm "3 tin thi đấu mỗi ngày". */
export const soNgay = (now: number): number => Math.floor(now / 86_400_000);

/* ---------- APNs ---------- */

interface KhoaApns { keyId: string; teamId: string; privateKey: string; topic: string; sandbox: boolean }

function jwtApns(k: KhoaApns, now: number): string {
  const h = Buffer.from(JSON.stringify({ alg: 'ES256', kid: k.keyId })).toString('base64url');
  const b = Buffer.from(JSON.stringify({ iss: k.teamId, iat: Math.floor(now / 1000) })).toString('base64url');
  const chuKy = sign('sha256', Buffer.from(`${h}.${b}`), {
    key: createPrivateKey(k.privateKey.replace(/\\n/g, '\n')), dsaEncoding: 'ieee-p1363'
  });
  return `${h}.${b}.${chuKy.toString('base64url')}`;
}

/** Kết quả gửi một máy: 'ok' | 'bo' (mã máy chết — xoá khỏi bảng) | 'loi' (thử lại lần sau). */
type KetQua = 'ok' | 'bo' | 'loi';

function guiApns(k: KhoaApns, jwt: string, rows: DangKy[], tin: (r: DangKy) => object): Promise<Map<string, KetQua>> {
  const kq = new Map<string, KetQua>();
  if (!rows.length) return Promise.resolve(kq);
  return new Promise((resolve) => {
    const s = connect(k.sandbox ? 'https://api.sandbox.push.apple.com' : 'https://api.push.apple.com');
    let con = rows.length;
    const xong = (token: string, v: KetQua): void => {
      if (kq.has(token)) return;
      kq.set(token, v);
      if (--con === 0) { s.close(); resolve(kq); }
    };
    s.on('error', (e) => {
      console.error('[thongbao] APNs lỗi kết nối:', e.message);
      for (const r of rows) xong(r.token, 'loi');
    });
    for (const r of rows) {
      const req = s.request({
        [h2.HTTP2_HEADER_METHOD]: 'POST',
        [h2.HTTP2_HEADER_PATH]: `/3/device/${r.token}`,
        authorization: `bearer ${jwt}`,
        'apns-topic': k.topic,
        'apns-push-type': 'alert',
        'apns-priority': '10',
        'apns-expiration': String(Math.floor(Date.now() / 1000) + 600)
      });
      let status = 0; let body = '';
      req.on('response', (hd) => { status = Number(hd[h2.HTTP2_HEADER_STATUS]); });
      req.setEncoding('utf8');
      req.on('data', (c: string) => { body += c; });
      req.on('end', () => {
        if (status === 200) xong(r.token, 'ok');
        else {
          const lyDo = (() => { try { return (JSON.parse(body) as { reason?: string }).reason ?? ''; } catch { return ''; } })();
          // 410 = máy đã gỡ app / tắt thông báo; BadDeviceToken = mã sai môi trường hoặc rác
          const chet = status === 410 || lyDo === 'BadDeviceToken' || lyDo === 'Unregistered';
          if (!chet) console.error('[thongbao] APNs', status, lyDo);
          xong(r.token, chet ? 'bo' : 'loi');
        }
      });
      req.on('error', () => xong(r.token, 'loi'));
      req.end(JSON.stringify(tin(r)));
    }
    setTimeout(() => { for (const r of rows) xong(r.token, 'loi'); }, 15_000).unref();
  });
}

/* ---------- FCM ---------- */

interface TaiKhoanFcm { client_email: string; private_key: string; project_id: string }

async function tokenFcm(sa: TaiKhoanFcm, layFetch: typeof fetch): Promise<string> {
  const b64 = (o: object): string => Buffer.from(JSON.stringify(o)).toString('base64url');
  const now = Math.floor(Date.now() / 1000);
  const dau = `${b64({ alg: 'RS256', typ: 'JWT' })}.${b64({
    iss: sa.client_email, scope: 'https://www.googleapis.com/auth/firebase.messaging',
    aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600
  })}`;
  const ky = sign('RSA-SHA256', Buffer.from(dau), createPrivateKey(sa.private_key)).toString('base64url');
  const r = await layFetch('https://oauth2.googleapis.com/token', {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${dau}.${ky}` })
  });
  if (!r.ok) throw new Error(`FCM OAuth ${r.status}`);
  return ((await r.json()) as { access_token: string }).access_token;
}

/* ---------- lớp chính ---------- */

export interface ThongBao {
  /** Xử lý `/api/thongbao/*`. Trả false nếu không phải đường của nó. */
  xuLy(req: IncomingMessage, res: ServerResponse, url: URL,
    json: (res: ServerResponse, body: unknown, status?: number) => void): Promise<boolean>;
  /** Sổ phòng vừa nhận một phòng công khai MỚI. `conCho` kiểm lại sau TRE_MS. */
  phongMoi(phong: PublicRoom, conCho: (code: string) => Promise<boolean>): void;
  /** Máy của chủ phòng (client gửi `?tb=` lúc tạo phòng) — không báo phòng của chính mình. */
  ghiChuPhong(code: string, token: string): void;
  /** Thi đấu: `ten` đang chờ đối thủ. `conCho` kiểm lại sau TRE_TD_MS (đã có người vào thì thôi). */
  choThiDau(ten: string, conCho: () => boolean): void;
  /** Máy `token` bật/tắt "Gợi ý thi đấu" — tắt thì không nhận tin thi đấu. */
  datThiDau(token: string, bat: boolean): void;
  /** Một vòng xét + gửi tin giờ vàng (server tự gọi mỗi phút; test gọi tay). */
  vongGioVang(): Promise<void>;
  /** Có lời thách mới từ người tên `ten` tới các danh tính `ai` — đánh dấu tin chờ rồi gửi (ngoài giờ ngủ). */
  thachMoi(ai: string[], ten: string): void;
  /** Một vòng gửi tin lời thách đang chờ (server tự gọi mỗi phút; test gọi tay). */
  vongThach(): Promise<void>;
  /** Người tên `ten` vừa đấu xong lời thách của danh tính `tuAi`; `ket` theo phía người thách. */
  thachKet(tuAi: string, ten: string, ket: 1 | 0 | -1): void;
  /** Một vòng gửi tin kết quả cho người thách. */
  vongKet(): Promise<void>;
}

function docBody(req: IncomingMessage): Promise<Record<string, unknown> | null> {
  return new Promise((resolve) => {
    let s = '';
    req.on('data', (c: Buffer) => { s += c; if (s.length > 4096) { req.destroy(); resolve(null); } });
    req.on('end', () => { try { resolve(JSON.parse(s) as Record<string, unknown>); } catch { resolve(null); } });
    req.on('error', () => resolve(null));
  });
}

export async function moThongBao(
  pool: Pool | null, env: EnvThongBao, layFetch: typeof fetch = fetch,
  opts?: {
    ghiTd?(d: { gui: number; loi: number }): void; /** Test: không đặt hẹn giờ vòng giờ vàng. */ khongHenGio?: boolean;
    /** Danh tính người chơi từ `khach`/`token` máy gửi (để báo lời thách đúng người). */ aiTu?(khach: unknown, token: unknown): string | null;
  }
): Promise<ThongBao | null> {
  const apns: KhoaApns | null = env.APNS_KEY_ID && env.APNS_TEAM_ID && env.APNS_PRIVATE_KEY
    ? {
      keyId: env.APNS_KEY_ID, teamId: env.APNS_TEAM_ID, privateKey: env.APNS_PRIVATE_KEY,
      topic: env.APNS_TOPIC || 'com.hello314.flipmatch', sandbox: env.APNS_SANDBOX === '1'
    }
    : null;
  let fcm: TaiKhoanFcm | null = null;
  if (env.FCM_SERVICE_ACCOUNT) {
    try { fcm = JSON.parse(env.FCM_SERVICE_ACCOUNT) as TaiKhoanFcm; } catch { console.error('[thongbao] FCM_SERVICE_ACCOUNT không phải JSON'); }
  }
  if (!pool || (!apns && !fcm)) return null;
  await doiTenBangCu(pool);
  await pool.query(TAO_BANG);
  // Cột cho tin thi đấu (22.11.2026): thêm vào bảng có sẵn; đã có thì MySQL báo 1060 — bỏ qua
  // Giờ vàng (28.11.2026): room_on = nhận tin "phòng mới" (chuông) — máy CHỈ bật nhắc giờ vàng thì 0; gv_on/gv_day/seen_at = giờ vàng
  for (const cot of ['td_off TINYINT NOT NULL DEFAULT 0', 'td_day INT NOT NULL DEFAULT 0', 'td_count TINYINT NOT NULL DEFAULT 0',
    'room_on TINYINT NOT NULL DEFAULT 1', 'gv_on TINYINT NOT NULL DEFAULT 0', 'gv_day INT NOT NULL DEFAULT 0', 'seen_at BIGINT NOT NULL DEFAULT 0',
    // Lời thách (10.12.2026)
    'thach_on TINYINT NOT NULL DEFAULT 0', 'player VARCHAR(80) NULL', 'thach_cho SMALLINT NOT NULL DEFAULT 0',
    "thach_ten VARCHAR(60) NOT NULL DEFAULT ''", 'thach_sent BIGINT NOT NULL DEFAULT 0',
    // Kết quả cho người thách (11.12.2026)
    'ket_cho SMALLINT NOT NULL DEFAULT 0', "ket_ten VARCHAR(60) NOT NULL DEFAULT ''", 'ket_kq TINYINT NOT NULL DEFAULT 0', 'ket_sent BIGINT NOT NULL DEFAULT 0']) {
    await pool.query(`ALTER TABLE push_subscriptions ADD COLUMN ${cot}`).catch((e: { errno?: number }) => { if (e.errno !== 1060) throw e; });
  }
  await pool.query('ALTER TABLE push_subscriptions ADD INDEX idx_push_player (player)').catch((e: { errno?: number }) => { if (e.errno !== 1061) throw e; });

  let jwtCache: { jwt: string; luc: number } | null = null;
  const layJwt = (now: number): string => {
    // Apple: JWT sống 1 giờ, làm mới không quá 1 lần mỗi 20 phút
    if (!jwtCache || now - jwtCache.luc > 40 * 60_000) jwtCache = { jwt: jwtApns(apns!, now), luc: now };
    return jwtCache.jwt;
  };
  let fcmCache: { token: string; luc: number } | null = null;
  const layFcm = async (now: number): Promise<string> => {
    if (!fcmCache || now - fcmCache.luc > 50 * 60_000) fcmCache = { token: await tokenFcm(fcm!, layFetch), luc: now };
    return fcmCache.token;
  };

  async function guiFcm(rows: DangKy[], phong: PublicRoom | null, td?: string, gv = false,
    thach?: (r: DangKy) => { tieuDe: string; than: string }): Promise<Map<string, KetQua>> {
    const kq = new Map<string, KetQua>();
    if (!rows.length) return kq;
    let tk: string;
    try { tk = await layFcm(Date.now()); } catch (e) {
      console.error('[thongbao]', (e as Error).message);
      for (const r of rows) kq.set(r.token, 'loi');
      return kq;
    }
    await Promise.all(rows.map(async (r) => {
      const c = thach ? thach(r) : gv ? chuGioVang(r.lang) : phong ? chuThongBao(r.lang, phong.chuPhong) : chuThiDau(r.lang, td ?? '');
      try {
        const res = await layFetch(`https://fcm.googleapis.com/v1/projects/${fcm!.project_id}/messages:send`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${tk}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ message: {
            token: r.token,
            notification: { title: c.tieuDe, body: c.than },
            data: thach ? { thach: '1' } : gv ? { gv: '1' } : phong ? { room: phong.code } : { td: '1' },
            android: { priority: 'high', ttl: thach ? '86400s' : '600s', notification: { tag: thach ? 'thach' : gv ? 'gio-vang' : phong ? 'phong-moi' : 'thi-dau', icon: 'ic_stat_thong_bao', color: '#5bc0f0' } }
          } })
        });
        if (res.ok) kq.set(r.token, 'ok');
        else {
          // CHỈ 404 (UNREGISTERED) là máy chết. 400 có thể do chính tin mình sai — xoá theo 400
          // là một lỗi soạn tin xoá sạch mọi máy Android đã đăng ký.
          const chet = res.status === 404;
          if (!chet) console.error('[thongbao] FCM', res.status);
          kq.set(r.token, chet ? 'bo' : 'loi');
        }
      } catch { kq.set(r.token, 'loi'); }
    }));
    return kq;
  }

  let dotCuoi = 0;
  const daBao = new Map<string, number>();

  const chuPhong = new Map<string, string>();

  async function guiDot(phong: PublicRoom): Promise<void> {
    const now = Date.now();
    if (now - dotCuoi < CACH_DOT_MS) return;
    const [rows] = await pool!.query('SELECT token, platform AS nen, lang, tz_offset_min AS lech_phut, last_sent_at AS gui_cuoi FROM push_subscriptions WHERE last_sent_at <= ? AND room_on = 1', [now - CACH_MAY_MS]);
    const nhan = chonNguoiNhan((rows as DangKy[]).map((r) => ({ ...r, gui_cuoi: Number(r.gui_cuoi) })), now)
      .filter((r) => (r.nen === 'ios' ? !!apns : !!fcm) && r.token !== chuPhong.get(phong.code));
    if (!nhan.length) return;
    dotCuoi = now;
    const ios = nhan.filter((r) => r.nen === 'ios');
    const [kqIos, kqAnd] = await Promise.all([
      apns ? guiApns(apns, layJwt(now), ios, (r) => {
        const c = chuThongBao(r.lang, phong.chuPhong);
        return { aps: { alert: { title: c.tieuDe, body: c.than }, sound: 'default', 'thread-id': 'phong-moi' }, room: phong.code };
      }) : Promise.resolve(new Map<string, KetQua>()),
      fcm ? guiFcm(nhan.filter((r) => r.nen === 'android'), phong) : Promise.resolve(new Map<string, KetQua>())
    ]);
    const ok: string[] = []; const bo: string[] = [];
    for (const m of [kqIos, kqAnd]) for (const [t, v] of m) (v === 'ok' ? ok : v === 'bo' ? bo : []).push(t);
    if (ok.length) await pool!.query('UPDATE push_subscriptions SET last_sent_at = ? WHERE token IN (?)', [now, ok]);
    if (bo.length) await pool!.query('DELETE FROM push_subscriptions WHERE token IN (?)', [bo]);
    console.log(`[thongbao] phòng ${phong.code}: gửi ${ok.length}, bỏ ${bo.length}, lỗi ${nhan.length - ok.length - bo.length}`);
  }

  let dotTdCuoi = 0;
  async function guiDotThiDau(ten: string): Promise<void> {
    const now = Date.now();
    if (now - dotTdCuoi < CACH_DOT_TD_MS) return;
    const hom = soNgay(now);
    const [rows] = await pool!.query(
      'SELECT token, platform AS nen, lang, tz_offset_min AS lech_phut, last_sent_at AS gui_cuoi FROM push_subscriptions WHERE last_sent_at <= ? AND td_off = 0 AND room_on = 1 AND (td_day <> ? OR td_count < ?)',
      [now - CACH_MAY_MS, hom, TD_MOI_NGAY]);
    const nhan = chonNguoiNhan((rows as DangKy[]).map((r) => ({ ...r, gui_cuoi: Number(r.gui_cuoi) })), now)
      .filter((r) => (r.nen === 'ios' ? !!apns : !!fcm));
    if (!nhan.length) return;
    dotTdCuoi = now;
    const [kqIos, kqAnd] = await Promise.all([
      apns ? guiApns(apns, layJwt(now), nhan.filter((r) => r.nen === 'ios'), (r) => {
        const c = chuThiDau(r.lang, ten);
        return { aps: { alert: { title: c.tieuDe, body: c.than }, sound: 'default', 'thread-id': 'thi-dau' }, td: '1' };
      }) : Promise.resolve(new Map<string, KetQua>()),
      fcm ? guiFcm(nhan.filter((r) => r.nen === 'android'), null, ten) : Promise.resolve(new Map<string, KetQua>())
    ]);
    const ok: string[] = []; const bo: string[] = [];
    for (const m of [kqIos, kqAnd]) for (const [t, v] of m) (v === 'ok' ? ok : v === 'bo' ? bo : []).push(t);
    if (ok.length) await pool!.query('UPDATE push_subscriptions SET last_sent_at = ?, td_count = IF(td_day = ?, td_count + 1, 1), td_day = ? WHERE token IN (?)', [now, hom, hom, ok]);
    if (bo.length) await pool!.query('DELETE FROM push_subscriptions WHERE token IN (?)', [bo]);
    console.log(`[thongbao] thi đấu: gửi ${ok.length}, bỏ ${bo.length}, lỗi ${nhan.length - ok.length - bo.length}`);
    opts?.ghiTd?.({ gui: ok.length, loi: nhan.length - ok.length - bo.length });
  }

  /* Giờ vàng: mỗi phút xét các máy đã bật nhắc. Vài chục/vài trăm dòng — lọc trong JS cho rõ (giờ máy khác nhau từng dòng). */
  let gvDangChay = false;
  async function vongGioVang(): Promise<void> {
    if (gvDangChay) return;
    gvDangChay = true;
    try {
      const now = Date.now();
      const [rows] = await pool!.query('SELECT token, platform AS nen, lang, tz_offset_min AS lech_phut, last_sent_at AS gui_cuoi, gv_day, seen_at FROM push_subscriptions WHERE gv_on = 1');
      const ung = (rows as DangKy[]).map((r) => ({ ...r, gui_cuoi: Number(r.gui_cuoi), gv_day: Number(r.gv_day), seen_at: Number(r.seen_at) }))
        .filter((r) => canNhacGioVang(r, now) && (r.nen === 'ios' ? !!apns : !!fcm));
      const nhan: DangKy[] = [];
      for (const r of ung) {
        // GIÀNH tin (nhiều pod cùng chạy vòng này): chỉ pod đổi được gv_day mới gửi
        const ngay = gioMay(r.lech_phut, now).ngay;
        const [kq] = await pool!.query('UPDATE push_subscriptions SET gv_day = ? WHERE token = ? AND gv_day <> ?', [ngay, r.token, ngay]);
        if ((kq as { affectedRows?: number }).affectedRows === 1) nhan.push(r);
      }
      if (!nhan.length) return;
      const [kqIos, kqAnd] = await Promise.all([
        apns ? guiApns(apns, layJwt(now), nhan.filter((r) => r.nen === 'ios'), (r) => {
          const c = chuGioVang(r.lang);
          return { aps: { alert: { title: c.tieuDe, body: c.than }, sound: 'default', 'thread-id': 'gio-vang' }, gv: '1' };
        }) : Promise.resolve(new Map<string, KetQua>()),
        fcm ? guiFcm(nhan.filter((r) => r.nen === 'android'), null, undefined, true) : Promise.resolve(new Map<string, KetQua>())
      ]);
      const ok: string[] = []; const bo: string[] = [];
      for (const m of [kqIos, kqAnd]) for (const [t, v] of m) (v === 'ok' ? ok : v === 'bo' ? bo : []).push(t);
      if (ok.length) await pool!.query('UPDATE push_subscriptions SET last_sent_at = ? WHERE token IN (?)', [now, ok]);
      if (bo.length) await pool!.query('DELETE FROM push_subscriptions WHERE token IN (?)', [bo]);
      console.log(`[thongbao] giờ vàng: gửi ${ok.length}, bỏ ${bo.length}, lỗi ${nhan.length - ok.length - bo.length}`);
    } catch (e) { console.error('[thongbao] lỗi giờ vàng:', (e as Error).message); } finally { gvDangChay = false; }
  }
  /* Lời thách: gửi máy có tin chờ, ngoài giờ ngủ, cách lần trước ≥ CACH_THACH_MS. GIÀNH bằng UPDATE (nhiều pod). */
  let thDangChay = false;
  async function vongThach(): Promise<void> {
    if (thDangChay) return;
    thDangChay = true;
    try {
      const now = Date.now();
      const [rows] = await pool!.query(
        'SELECT token, platform AS nen, lang, tz_offset_min AS lech_phut, last_sent_at AS gui_cuoi, thach_cho, thach_ten FROM push_subscriptions WHERE thach_on = 1 AND thach_cho > 0 AND thach_sent <= ?',
        [now - CACH_THACH_MS]);
      const nhan: (DangKy & { n: number; ten: string })[] = [];
      for (const r of rows as (DangKy & { thach_cho: number; thach_ten: string })[]) {
        if (dangGioNgu(Number(r.lech_phut), now) || !(r.nen === 'ios' ? apns : fcm)) continue;
        const [kq] = await pool!.query('UPDATE push_subscriptions SET thach_cho = 0, thach_sent = ? WHERE token = ? AND thach_cho = ?', [now, r.token, r.thach_cho]);
        if ((kq as { affectedRows?: number }).affectedRows === 1) nhan.push({ ...r, lech_phut: Number(r.lech_phut), n: Number(r.thach_cho), ten: String(r.thach_ten) });
      }
      if (!nhan.length) return;
      const chu = (r: DangKy): { tieuDe: string; than: string } => { const x = r as DangKy & { n: number; ten: string }; return chuThach(r.lang, x.n, x.ten); };
      const [kqIos, kqAnd] = await Promise.all([
        apns ? guiApns(apns, layJwt(now), nhan.filter((r) => r.nen === 'ios'), (r) => {
          const c = chu(r);
          return { aps: { alert: { title: c.tieuDe, body: c.than }, sound: 'default', 'thread-id': 'thach' }, thach: '1' };
        }) : Promise.resolve(new Map<string, KetQua>()),
        fcm ? guiFcm(nhan.filter((r) => r.nen === 'android'), null, undefined, false, chu) : Promise.resolve(new Map<string, KetQua>())
      ]);
      const ok: string[] = []; const bo: string[] = []; const loi: typeof nhan = [];
      for (const m of [kqIos, kqAnd]) for (const [t, v] of m) (v === 'ok' ? ok : v === 'bo' ? bo : []).push(t);
      for (const r of nhan) if (!ok.includes(r.token) && !bo.includes(r.token)) loi.push(r);
      // Lỗi tạm: trả tin chờ về để vòng sau gửi lại
      for (const r of loi) await pool!.query('UPDATE push_subscriptions SET thach_cho = thach_cho + ?, thach_sent = 0 WHERE token = ?', [r.n, r.token]);
      if (bo.length) await pool!.query('DELETE FROM push_subscriptions WHERE token IN (?)', [bo]);
      console.log(`[thongbao] lời thách: gửi ${ok.length}, bỏ ${bo.length}, lỗi ${loi.length}`);
    } catch (e) { console.error('[thongbao] lỗi lời thách:', (e as Error).message); } finally { thDangChay = false; }
  }
  /* Kết quả cho người thách: như vongThach, cột riêng (ket_*) để hai loại tin không nuốt nhau. */
  let ketDangChay = false;
  async function vongKet(): Promise<void> {
    if (ketDangChay) return;
    ketDangChay = true;
    try {
      const now = Date.now();
      const [rows] = await pool!.query(
        'SELECT token, platform AS nen, lang, tz_offset_min AS lech_phut, last_sent_at AS gui_cuoi, ket_cho, ket_ten, ket_kq FROM push_subscriptions WHERE thach_on = 1 AND ket_cho > 0 AND ket_sent <= ?',
        [now - CACH_THACH_MS]);
      const nhan: (DangKy & { n: number; ten: string; kq: number })[] = [];
      for (const r of rows as (DangKy & { ket_cho: number; ket_ten: string; ket_kq: number })[]) {
        if (dangGioNgu(Number(r.lech_phut), now) || !(r.nen === 'ios' ? apns : fcm)) continue;
        const [kq] = await pool!.query('UPDATE push_subscriptions SET ket_cho = 0, ket_sent = ? WHERE token = ? AND ket_cho = ?', [now, r.token, r.ket_cho]);
        if ((kq as { affectedRows?: number }).affectedRows === 1) nhan.push({ ...r, lech_phut: Number(r.lech_phut), n: Number(r.ket_cho), ten: String(r.ket_ten), kq: Number(r.ket_kq) });
      }
      if (!nhan.length) return;
      const chu = (r: DangKy): { tieuDe: string; than: string } => { const x = r as DangKy & { n: number; ten: string; kq: number }; return chuKet(r.lang, x.n, x.ten, x.kq); };
      const [kqIos, kqAnd] = await Promise.all([
        apns ? guiApns(apns, layJwt(now), nhan.filter((r) => r.nen === 'ios'), (r) => {
          const c = chu(r);
          return { aps: { alert: { title: c.tieuDe, body: c.than }, sound: 'default', 'thread-id': 'thach' }, thach: '1' };
        }) : Promise.resolve(new Map<string, KetQua>()),
        fcm ? guiFcm(nhan.filter((r) => r.nen === 'android'), null, undefined, false, chu) : Promise.resolve(new Map<string, KetQua>())
      ]);
      const ok: string[] = []; const bo: string[] = []; const loi: typeof nhan = [];
      for (const m of [kqIos, kqAnd]) for (const [t, v] of m) (v === 'ok' ? ok : v === 'bo' ? bo : []).push(t);
      for (const r of nhan) if (!ok.includes(r.token) && !bo.includes(r.token)) loi.push(r);
      for (const r of loi) await pool!.query('UPDATE push_subscriptions SET ket_cho = ket_cho + ?, ket_sent = 0 WHERE token = ?', [r.n, r.token]);
      if (bo.length) await pool!.query('DELETE FROM push_subscriptions WHERE token IN (?)', [bo]);
      console.log(`[thongbao] kết quả thách: gửi ${ok.length}, bỏ ${bo.length}, lỗi ${loi.length}`);
    } catch (e) { console.error('[thongbao] lỗi kết quả thách:', (e as Error).message); } finally { ketDangChay = false; }
  }
  if (!opts?.khongHenGio) setInterval(() => { void vongGioVang(); void vongThach(); void vongKet(); }, 60_000).unref();

  return {
    vongGioVang,
    vongThach,
    vongKet,
    thachKet(tuAi, ten, ket) {
      if (!tuAi || tuAi.length > 80) return;
      void pool!.query('UPDATE push_subscriptions SET ket_cho = LEAST(ket_cho + 1, 99), ket_ten = ?, ket_kq = ? WHERE thach_on = 1 AND player = ?',
        [ten.slice(0, 60), ket, tuAi])
        .then(() => vongKet())
        .catch((e) => console.error('[thongbao] lỗi ghi kết quả thách:', (e as Error).message));
    },
    thachMoi(ai, ten) {
      const ds = [...new Set(ai)].filter((x) => x && x.length <= 80);
      if (!ds.length) return;
      void pool!.query('UPDATE push_subscriptions SET thach_cho = LEAST(thach_cho + 1, 99), thach_ten = ? WHERE thach_on = 1 AND player IN (?)',
        [ten.slice(0, 60), ds])
        .then(() => vongThach())
        .catch((e) => console.error('[thongbao] lỗi ghi lời thách:', (e as Error).message));
    },
    choThiDau(ten, conCho) {
      setTimeout(() => {
        if (!conCho()) return;
        void guiDotThiDau(ten).catch((e) => console.error('[thongbao] lỗi gửi thi đấu:', (e as Error).message));
      }, TRE_TD_MS).unref();
    },
    datThiDau(token, bat) {
      void pool!.query('UPDATE push_subscriptions SET td_off = ? WHERE token = ?', [bat ? 0 : 1, token]).catch(() => { /* bỏ qua */ });
    },
    ghiChuPhong(code, token) {
      if (!/^[A-Za-z0-9:_-]{20,250}$/.test(token)) return;
      if (chuPhong.size > 5000) chuPhong.clear();
      chuPhong.set(code, token);
    },

    phongMoi(phong, conCho) {
      const now = Date.now();
      for (const [c, luc] of daBao) if (now - luc > 3_600_000) daBao.delete(c);
      if (daBao.has(phong.code)) return;
      daBao.set(phong.code, now);
      setTimeout(() => {
        void conCho(phong.code)
          .finally(() => setTimeout(() => chuPhong.delete(phong.code), 1000).unref())
          .then((con) => (con ? guiDot(phong) : undefined))
          .catch((e) => console.error('[thongbao] lỗi gửi:', (e as Error).message));
      }, TRE_MS).unref();
    },

    async xuLy(req, res, url, json) {
      if (!url.pathname.startsWith('/api/thongbao')) return false;
      if (url.pathname === '/api/thongbao/config' && req.method === 'GET') {
        json(res, { ios: !!apns, android: !!fcm });
        return true;
      }
      if (url.pathname === '/api/thongbao' && req.method === 'POST') {
        const b = await docBody(req);
        const token = typeof b?.token === 'string' ? b.token : '';
        const nen = b?.nen === 'ios' || b?.nen === 'android' ? b.nen : null;
        if (!nen || !/^[A-Za-z0-9:_-]{20,250}$/.test(token)) { json(res, { error: 'Sai dữ liệu' }, 400); return true; }
        const lang = typeof b?.lang === 'string' && CHU[b.lang] ? b.lang : 'en';
        const lech = Math.max(-840, Math.min(840, Math.round(Number(b?.lechPhut) || 0)));
        // Cờ từng loại tin (28.11.2026). App cũ không gửi cờ → phòng mới BẬT (như trước), giờ vàng giữ nguyên giá trị đang có.
        const phong = b?.phong === false ? 0 : 1;
        const gv = typeof b?.gioVang === 'boolean' ? (b.gioVang ? 1 : 0) : null;
        // Lời thách (10.12.2026): app cũ không gửi cờ → giữ nguyên. Danh tính tính lại từ khach/token (không tin chuỗi máy gửi).
        const th = typeof b?.thach === 'boolean' ? (b.thach ? 1 : 0) : null;
        const player = th === null ? null : opts?.aiTu?.(b?.khach, b?.tkToken) ?? null;
        await pool!.query(
          `INSERT INTO push_subscriptions (token, platform, lang, tz_offset_min, created_at, room_on, gv_on, seen_at, thach_on, player) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
           ON DUPLICATE KEY UPDATE platform = VALUES(platform), lang = VALUES(lang), tz_offset_min = VALUES(tz_offset_min), room_on = VALUES(room_on)` +
           (gv === null ? '' : ', gv_on = VALUES(gv_on)') + (th === null ? '' : ', thach_on = VALUES(thach_on), player = VALUES(player)') + ', seen_at = VALUES(seen_at)',
          [token, nen, lang, lech, Date.now(), phong, gv ?? 0, Date.now(), th ?? 0, player]
        );
        json(res, { ok: true });
        return true;
      }
      // App vừa mở / quay lại — mốc "đã mở app hôm nay" để không nhắc giờ vàng người đang chơi
      if (url.pathname === '/api/thongbao/mo' && req.method === 'POST') {
        const b = await docBody(req);
        const token = typeof b?.token === 'string' ? b.token : '';
        if (/^[A-Za-z0-9:_-]{20,250}$/.test(token)) await pool!.query('UPDATE push_subscriptions SET seen_at = ? WHERE token = ?', [Date.now(), token]);
        json(res, { ok: true });
        return true;
      }
      if (url.pathname === '/api/thongbao/tat' && req.method === 'POST') {
        const b = await docBody(req);
        const token = typeof b?.token === 'string' ? b.token : '';
        if (token) await pool!.query('DELETE FROM push_subscriptions WHERE token = ?', [token]);
        json(res, { ok: true });
        return true;
      }
      return false;
    }
  };
}
