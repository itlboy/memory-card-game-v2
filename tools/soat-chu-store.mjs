/**
 * SOÁT CHỮ APP STORE TRƯỚC KHI NỘP — Apple đã từ chối HAI lần vì chữ store:
 *  - 1.11.3 (01.12.2026) — 2.3.10: ảnh + Promotional text nhắc "iPhone và Android".
 *  - 1.14.0 (15.12.2026) — 2.3.7 + 2.3.10: phụ đề hai ảnh 1v1 "Free · No ads · iPhone + Android".
 *    Apple: nhắc "miễn phí"/giảm giá cũng là nhắc GIÁ, không được có trong ảnh/tên/phụ đề/từ khoá.
 *
 * Luật:
 *  - NỀN TẢNG KHÁC (Android, Google Play, …): cấm ở MỌI chữ App Store thấy — chữ ảnh, Name, Subtitle,
 *    Promotional text, Keywords, Description, "Có gì mới".
 *  - GIÁ ("free"/"miễn phí"/"gratis"…, ký hiệu tiền): cấm ở chữ ảnh, Name, Subtitle, Promotional text,
 *    Keywords, "Có gì mới". Description được phép (Apple tự gợi ý ghi giá ở đó) — vẫn nên tránh.
 *  - "Không quảng cáo"/"No ads" KHÔNG phải giá, được phép.
 *  - CỜ BẠC (cược/stake/bet/賭…): cấm ở mọi chữ — Thách đấu dùng xu, đừng tả như đặt cược.
 *
 * Chạy tay: `node tools/soat-chu-store.mjs`. asc-store.mjs gọi hàm này TRƯỚC khi đụng ASC và dừng nếu có lỗi;
 * apps/web/test/chu-store.test.ts chặn ở CI.
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { CHU } from './anh-store-chu.mjs';
import { MOI } from './asc-moi.mjs';

const NEN_TANG = /android|google\s*play|play\s*store|huawei|app\s*gallery|samsung\s*galaxy\s*store|steam\b|windows|xbox|playstation|nintendo/i;

// "free"/"miễn phí" ở các ngôn ngữ của app (45). Chữ Latinh soát theo ranh giới từ để không bắt nhầm (freeze, carefree…).
const GIA_LATINH = /(^|[^\p{L}])(free|gratis|grátis|gratuit|gratuito|gratuita|gratuïta|gratuït|kostenlos|umsonst|za darmo|darmow\p{L}*|zdarma|zadarmo|ingyen\p{L}*|ücretsiz|bedava|percuma|miễn phí|mien phi|ilmai\p{L}*|brezplač\p{L}*|besplat\p{L}*|gratuitement|sale|discount|giảm giá|khuyến mãi)(?![\p{L}-])/iu;
const GIA_KHAC = /無料|무료|免费|免費|бесплатн|безкоштовн|δωρεάν|חינם|مجان|مفت|मुफ़्त|मुफ्त|मोफत|বিনামূল্যে|ਮੁਫ਼ਤ|ਮੁਫ਼ਤ|મફત|ମାଗଣା|இலவச|ఉచిత|ಉಚಿತ|സൗജന്യ|ฟรี|[$€£¥₫₹]\s?\d|\d\s?[$€£¥₫₹]/u;

const coGia = (s) => GIA_LATINH.test(s) || GIA_KHAC.test(s);

// CÁCH NÓI CỜ BẠC (Thách đấu dùng xu — Apple 5.3 / phân loại tuổi "Simulated Gambling"): cấm ở MỌI chữ App Store.
// 15.12.2026 chú thích ảnh Thách đấu từng ghi "Stake coins / Cược xu / コインを賭ける" ở cả 28 ngôn ngữ.
const CO_BAC = /(^|[^\p{L}])(bet|bets|betting|stake|stakes|wager\p{L}*|gambl\p{L}*|jackpot|casino|cược|đặt cược|apuesta\p{L}*|apost\p{L}*|aposta\p{L}*|misez|parier|einsatz|wette\p{L}*|scommess\p{L}*|bahis|inzet|satsa|stawk\p{L}*|zakład\p{L}*|vsaď|sázk\p{L}*|pariaz\p{L}*|fogad\p{L}*|πόνταρ\p{L}*|στοίχημα|ставк\p{L}*|taruhan|pertaruh\p{L}*|taruh)(?![\p{L}])/iu;
const CO_BAC_KHAC = /賭|押注|赌|베팅|걸기|เดิมพัน|شرط|راهن|رهان|बाज़ी|दांव|הימור|münzen setzen|punta monete|jeton koy|zet munten in|tégy fel/iu;

/** Đọc các trường App Store của từng mục ngôn ngữ trong docs/store-listing.md. */
function truongStoreListing() {
  const md = readFileSync(fileURLToPath(new URL('../docs/store-listing.md', import.meta.url)), 'utf8');
  const ra = [];
  for (const muc of md.split(/\n(?=## )/)) {
    const ten = muc.match(/^## (.+)/)?.[1] ?? '?';
    for (const m of muc.matchAll(/\*\*([^*]+)\*\* \((\d+)\)([^\n]*)\n```\n(.*?)\n```/gs)) {
      const truong = m[1].trim();
      if (!['Name', 'Subtitle', 'Promotional text', 'Keywords', 'Description'].includes(truong)) continue;
      ra.push({ noi: `store-listing / ${ten} / ${truong}`, chu: m[4], gia: truong !== 'Description' });
    }
  }
  return ra;
}

/** Trả về danh sách lỗi (rỗng = sạch). */
export function soatChuStore() {
  const cac = [...truongStoreListing()];
  for (const [ng, canh] of Object.entries(CHU)) {
    for (const [k, v] of Object.entries(canh)) {
      for (const s of [v].flat()) if (typeof s === 'string') cac.push({ noi: `ảnh store / ${ng} / ${k}`, chu: s, gia: true });
    }
  }
  for (const [ng, v] of Object.entries(MOI)) cac.push({ noi: `Có gì mới / ${ng}`, chu: String(v), gia: true });

  const loi = [];
  for (const { noi, chu, gia } of cac) {
    const nt = chu.match(NEN_TANG);
    if (nt) loi.push(`${noi}: nhắc nền tảng khác "${nt[0]}" (Apple 2.3.10)`);
    const cb = chu.match(CO_BAC)?.[2] ?? chu.match(CO_BAC_KHAC)?.[0];
    if (cb) loi.push(`${noi}: cách nói cờ bạc "${cb}" (Apple 5.3 / Simulated Gambling)`);
    if (gia && coGia(chu)) loi.push(`${noi}: nhắc giá/"miễn phí" (Apple 2.3.7) — "${chu.slice(0, 80)}"`);
  }
  return loi;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const loi = soatChuStore();
  if (loi.length) {
    console.error(`✗ ${loi.length} chỗ chữ App Store sẽ bị từ chối:\n  ` + loi.join('\n  '));
    process.exit(1);
  }
  console.log('✓ chữ App Store sạch: không nhắc nền tảng khác, không nhắc giá');
}
