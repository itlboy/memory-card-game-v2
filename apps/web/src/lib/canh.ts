import { ref, watch } from 'vue';
import { moChucNang } from './phan-tich';
import { daMuaPremium } from './premium';
import { ghiMocDoi } from './ngau-nhien';

/**
 * HÌNH NỀN (cảnh sau bàn chơi + trang chủ) của skin Kẹo — quyền lợi PREMIUM đang làm (25.11.2026).
 * `goc` là cảnh mọi người đang có (mặt trời / trăng); các cảnh còn lại thay thiên thể bằng một HÀNH TINH
 * (styles/skins/keo-canh.css, đè biến `--thien-the`). Bản đầu (biển, hoàng hôn, núi tuyết, kẹo ngọt) đã bỏ vì bị che.
 * ĐANG THỬ: chỉ chọn được ở trang debug (DebugMenu). Khi mở bán thì thêm cổng `daMuaPremium` vào `datCanh`
 * và đưa bảng chọn ra Cài đặt.
 */
/*
 * CẢNH TRỌN BỘ (26.11.2026, chủ dự án: "hình nền đẹp hơn, thậm chí bày bố lại cả 3 lá bài, thay đổi các icon bay đằng
 * sau"): `thien-ha` và `anh-dao` đổi CẢ trời, chân trời, cách bày ba lá ở trang chủ (QuatLa), mặt lưng lá và bộ icon
 * bay (IconBay đọc `ICON_CANH`). Hành tinh chỉ đổi thiên thể. Mỗi cảnh có bản sáng + tối theo nền người chơi chọn.
 */
/* 26.11.2026: BỎ 5 hình nền hành tinh lẻ (chủ dự án: bảng chọn "hơi rối, chỉ có mặc định, thiên hà và hoa anh đào thôi").
   Máy đang lưu một hành tinh thì `doc()` trả về `goc`. Ảnh hành tinh (--ht-…) vẫn giữ: Thiên hà vẽ bằng Sao Thổ + Sao Hoả. */
export const CANH = ['goc', 'thien-ha', 'anh-dao'] as const;
/*
 * HÌNH NỀN THEO QUỐC GIA (02.12.2026, mockup duyệt https://claude.ai/artifact/EbMWNzuUNfKAmS5W23hrY6 — "làm cho chế độ debug
 * trước"): danh thắng của các nước nhiều người chơi, mỗi cảnh ngày/đêm + 2 mặt lưng. CSS sinh bởi tools/canh-quoc-gia.mjs.
 * MỞ CHO MỌI NGƯỜI 1.11.79 (02.12.2026, chủ dự án: "thấy ổn rồi, phát hành cho tất cả"): hiện ở bảng chọn, vào bộ ngẫu nhiên.
 */
export const CANH_QG = ['qg-us', 'qg-vn', 'qg-br', 'qg-tr', 'qg-cn', 'qg-mx', 'qg-th', 'qg-de', 'qg-cz', 'qg-in'] as const;
export const CANH_TAT_CA = [...CANH, ...CANH_QG] as const;
/** Bộ icon bay riêng của cảnh trọn bộ — cảnh khác dùng bộ mặc định của IconBay. */
export const ICON_CANH: Partial<Record<string, string[]>> = {
  'thien-ha': ['🚀', '🪐', '⭐', '🛸', '☄️', '🌙', '👽', '🛰️', '🌟', '💫', '🌠', '🔭', '🌍', '✨', '👾'],
  'anh-dao': ['🌸', '🦋', '🍡', '🎐', '🏮', '🐦', '🍵', '🎏', '🌷', '🍃', '💮', '🎋', '🐞', '🌸', '🪷']
};
export type Canh = (typeof CANH_TAT_CA)[number];
/** Tên hiển thị: td(`pm.nen.${c}`) — 28 ngôn ngữ. */

/*
 * CẢNH CỦA NƯỚC MÌNH (03.12.2026, chủ dự án: "ưu tiên người mới thấy theme của quốc gia họ"). Đoán nước bằng MÚI GIỜ trước
 * (người Việt dùng máy tiếng Anh vẫn ở Asia/Ho_Chi_Minh), rồi tới vùng trong ngôn ngữ máy (pt-BR, es-MX…), cuối cùng ngôn ngữ
 * máy không vùng (vi, th, tr…). Không có cảnh cho nước đó → null. Dùng: lần đầu có Premium hiện cảnh này trước; bảng chọn
 * xếp nó đầu tiên. Không gửi đi đâu, chỉ đoán trên máy.
 */
const MUI_GIO: [RegExp, Canh][] = [
  [/^Asia\/(Ho_Chi_Minh|Saigon)$/, 'qg-vn'], [/^Asia\/Bangkok$/, 'qg-th'], [/^(Europe|Asia)\/Istanbul$/, 'qg-tr'],
  [/^Asia\/(Shanghai|Chongqing|Harbin|Urumqi)$/, 'qg-cn'], [/^Asia\/Tokyo$/, 'anh-dao'],
  [/^Europe\/(Berlin|Busingen)$/, 'qg-de'], [/^Europe\/Prague$/, 'qg-cz'], [/^Asia\/(Kolkata|Calcutta)$/, 'qg-in'],
  [/^America\/(Mexico_City|Monterrey|Cancun|Merida|Tijuana|Chihuahua|Hermosillo|Mazatlan|Matamoros|Ojinaga|Bahia_Banderas)$/, 'qg-mx'],
  [/^America\/(Sao_Paulo|Fortaleza|Recife|Bahia|Belem|Manaus|Maceio|Cuiaba|Campo_Grande|Porto_Velho|Boa_Vista|Araguaina|Santarem|Rio_Branco|Noronha)$/, 'qg-br'],
  [/^(America\/(New_York|Chicago|Denver|Los_Angeles|Phoenix|Anchorage|Detroit|Boise|Juneau|Indiana\/.+|Kentucky\/.+)|Pacific\/Honolulu)$/, 'qg-us']
];
const VUNG: Record<string, Canh> = { VN: 'qg-vn', TH: 'qg-th', TR: 'qg-tr', CN: 'qg-cn', JP: 'anh-dao', MX: 'qg-mx', BR: 'qg-br', US: 'qg-us', DE: 'qg-de', CZ: 'qg-cz', IN: 'qg-in' };
const NGON_NGU: Record<string, Canh> = { vi: 'qg-vn', th: 'qg-th', tr: 'qg-tr', ja: 'anh-dao', de: 'qg-de', cs: 'qg-cz', hi: 'qg-in' };
export function canhNuocMinh(muiGio?: string, ngonNgu?: readonly string[]): Canh | null {
  try {
    const mg = muiGio ?? Intl.DateTimeFormat().resolvedOptions().timeZone ?? '';
    for (const [re, c] of MUI_GIO) if (re.test(mg)) return c;
    // Múi giờ thật của nước khác (London, Taipei…) thì THÔI — ngôn ngữ máy chỉ dùng khi không biết múi giờ (UTC, Etc/…)
    if (mg && !/^(UTC|GMT|Etc\/)/.test(mg)) return null;
    const ds = ngonNgu ?? (typeof navigator === 'undefined' ? [] : navigator.languages?.length ? navigator.languages : [navigator.language]);
    for (const l of ds) { const v = /^[a-z]+-(?:[A-Za-z]{4}-)?([A-Z]{2})\b/.exec(l ?? '')?.[1]; if (v && VUNG[v]) return VUNG[v]; }
    for (const l of ds) { const c = NGON_NGU[(l ?? '').slice(0, 2).toLowerCase()]; if (c) return c; }
  } catch { /* máy không có Intl */ }
  return null;
}

const KHOA = 'mm.canh';
function doc(): Canh {
  try { const v = localStorage.getItem(KHOA); return (CANH_TAT_CA as readonly string[]).includes(v ?? '') ? (v as Canh) : 'goc'; } catch { return 'goc'; }
}
export const canh = ref<Canh>(doc());

/*
 * NGẪU NHIÊN (26.11.2026, chủ dự án: "trong các settings đó có thêm mục ngẫu nhiên… chúng ta sẽ đổi ngẫu nhiên"): bật thì
 * khoảng 30 PHÚT MỘT LẦN hình nền đổi sang một hình khác (`doiCanhNgauNhien`; nhịp ở lib/ngau-nhien.ts, App giữ nhịp).
 * KHÔNG đổi giữa ván — nền đổi lúc đang nhớ thẻ là phá người chơi. Chọn tay một hình là tắt ngẫu nhiên.
 * Cần Premium (chưa có thì chỉ có một hình, không có gì để đổi): hết Premium là tắt theo.
 */
const KHOA_NN = 'mm.canh.nn';
/*
 * MẶC ĐỊNH LÀ NGẪU NHIÊN (26.11.2026, chủ dự án: "settings mặc định là để ngẫu nhiên được không? về chủ đề và âm thanh").
 * Khoá `mm.canh.nn`: '1' bật · '0' người chơi đã TỰ TẮT (chọn tay một chủ đề) · chưa có khoá = mặc định BẬT — trừ khi máy
 * đang lưu một chủ đề chọn tay từ trước (`mm.canh`): đó là lựa chọn thật, không đè lên.
 */
export const canhNgauNhien = ref((() => {
  try {
    const v = localStorage.getItem(KHOA_NN);
    return v === '1' || (v === null && localStorage.getItem(KHOA) === null);
  } catch { return true; }
})());
function luuCanh(c: Canh): void {
  canh.value = c;
  try { if (c === 'goc') localStorage.removeItem(KHOA); else localStorage.setItem(KHOA, c); } catch { /* chế độ riêng tư */ }
  ganCanh();
}
/*
 * CHỌN NHIỀU (02.12.2026, chủ dự án: "cho người dùng chọn nhiều, chọn nhiều thành ngẫu nhiên trong các cái đó, nút ngẫu nhiên
 * giờ thành chọn tất cả"): `canhChon` = các hình người chơi tích. MỘT hình = cố định; HAI trở lên = cứ ~30 phút đổi ngẫu nhiên
 * TRONG các hình đó (`canhNgauNhien` = có từ 2 hình). Nút cũ "Ngẫu nhiên" thành "Chọn tất cả" (`datCanhNgauNhien`).
 * Khoá `mm.canh.ds` (JSON); máy cũ chưa có khoá: đang ngẫu nhiên → tất cả, không thì đúng hình đang dùng.
 */
const KHOA_DS = 'mm.canh.ds';
/** Các hình được phép bốc lúc này — cảnh quốc gia chỉ khi bật debug. */
const coSan = (): readonly Canh[] => CANH_TAT_CA;   // cảnh quốc gia mở cho mọi người 1.11.79 (02.12.2026)
export const canhChon = ref<Canh[]>((() => {
  try {
    const v = JSON.parse(localStorage.getItem(KHOA_DS) ?? 'null') as unknown;
    if (Array.isArray(v)) { const ds = v.filter((x): x is Canh => (CANH_TAT_CA as readonly string[]).includes(x)); if (ds.length) return ds; }
  } catch { /* hỏng thì dựng lại */ }
  return canhNgauNhien.value ? [...CANH_TAT_CA] : [canh.value];
})());
function luuDs(ds: Canh[]): void {
  canhChon.value = ds;
  try { localStorage.setItem(KHOA_DS, JSON.stringify(ds)); } catch { /* chế độ riêng tư */ }
  luuNN(ds.length >= 2);
}
/*
 * CHỦ ĐỀ MỚI TỰ ĐƯỢC TÍCH (02.12.2026, chủ dự án: "sau có theme nào mới thì người chơi sẽ chọn cả theme đó, trừ khi họ bỏ"):
 * `mm.canh.biet` = các chủ đề máy này ĐÃ BIẾT. Mở app thấy chủ đề chưa biết → thêm vào bộ đang tích, nếu người chơi đang ở chế
 * độ nhiều hình (≥ 2). Ai đã cố tình chọn MỘT hình cố định thì giữ nguyên. Chủ đề họ tự bỏ tích vẫn nằm trong `biet` → không
 * tự thêm lại. Máy chưa có khoá (lần đầu có tính năng này) coi như đã biết hết — không đụng gì.
 */
const KHOA_BIET = 'mm.canh.biet';
export function themCanhMoi(): void {
  try {
    const v = JSON.parse(localStorage.getItem(KHOA_BIET) ?? 'null') as unknown;
    if (Array.isArray(v)) {
      const moi = CANH_TAT_CA.filter((c) => !v.includes(c) && !canhChon.value.includes(c));
      if (moi.length && canhChon.value.length >= 2) luuDs([...canhChon.value, ...moi]);
    }
    localStorage.setItem(KHOA_BIET, JSON.stringify(CANH_TAT_CA));
  } catch { /* chế độ riêng tư */ }
}
themCanhMoi();
/** Đã tích hết mọi hình đang có chưa (nút "Chọn tất cả" sáng). */
export const daChonHet = (): boolean => coSan().every((c) => canhChon.value.includes(c));
/** Tích / bỏ tích một hình (người có Premium). Tích = hiện hình đó ngay; bỏ hình đang hiện = sang hình khác trong bộ.
 *  Hình CUỐI CÙNG không bỏ được (phải còn một hình để hiện). */
export function batCanh(c: Canh): void {
  const co = canhChon.value.includes(c);
  if (co && canhChon.value.length === 1) return;
  const truoc = canhChon.value.length;
  const ds = co ? canhChon.value.filter((x) => x !== c) : [...canhChon.value, c];
  luuDs(ds);
  if (!co) luuCanh(c);
  else if (canh.value === c) luuCanh(ds[Math.floor(Math.random() * ds.length)]!);
  if (truoc < 2 && ds.length >= 2) ghiMocDoi();
  moChucNang('hinh_nen', { canh: c, bat: !co, so: ds.length });
}
function luuNN(bat: boolean): void {
  canhNgauNhien.value = bat;
  try { localStorage.setItem(KHOA_NN, bat ? '1' : '0'); } catch { /* chế độ riêng tư */ }   // '0' = đã tự tắt, khác với "chưa từng đụng"
}
/** Đang bật ngẫu nhiên thì đổi sang một hình nền KHÁC hình đang dùng. Trả hình mới (hoặc null nếu không đổi). */
export function doiCanhNgauNhien(): Canh | null {
  if (!canhNgauNhien.value || !daMuaPremium.value) return null;
  const sanCo = coSan();
  let ung = canhChon.value.filter((c) => sanCo.includes(c) && c !== canh.value);
  if (!ung.length) ung = CANH_TAT_CA.filter((c) => c !== canh.value);
  const moi = ung[Math.floor(Math.random() * ung.length)]!;
  luuCanh(moi);
  return moi;
}
/** Bật/tắt mục "Ngẫu nhiên" ở bảng hình nền. Bật là đổi ngay một lần cho người chơi thấy. */
export function datCanhNgauNhien(bat: boolean): void {
  luuDs(bat ? [...coSan()] : [canh.value]);
  moChucNang('hinh_nen', { canh: bat ? 'ngau-nhien' : canh.value });
  if (bat) { doiCanhNgauNhien(); ghiMocDoi(); }   // 30 phút tính từ lúc bật
}

export function ganCanh(): void {
  if (canh.value === 'goc') delete document.documentElement.dataset.canh;
  else document.documentElement.dataset.canh = canh.value;
}
export function datCanh(c: Canh): void {
  luuDs([c]);   // chọn tay MỘT hình = thôi ngẫu nhiên
  luuCanh(c);
  moChucNang('hinh_nen', { canh: c });
}

/** HẾT / HUỶ PREMIUM thì về cảnh gốc — hình nền hành tinh là quyền lợi của gói (trang debug vẫn bật thử tự do được). */
// `luuCanh` chứ không `datCanh`: hết Premium KHÔNG phải người chơi tự tắt ngẫu nhiên — có Premium lại thì ngẫu nhiên chạy tiếp
/*
 * VỪA CÓ PREMIUM → ĐỔI HÌNH NỀN NGAY (27.11.2026, chủ dự án: "khi người dùng chọn premium thì đổi ngay cả theme hiện tại cho họ,
 * không chờ lần sau, để họ thấy hiệu quả luôn, chuyển cấu hình về ngẫu nhiên nhưng đổi ngay"): bật Ngẫu nhiên + lấy ngay một
 * hình nền Premium (không phải cảnh gốc), mốc 30 phút tính lại từ lúc này.
 */
watch(daMuaPremium, (co) => {
  if (!co) { if (canh.value !== 'goc') { luuCanh('goc'); moChucNang('hinh_nen', { canh: 'goc' }); } return; }
  luuDs([...CANH_TAT_CA]);
  // Cảnh nước mình trước (03.12.2026) — không có thì bốc ngẫu nhiên như cũ
  const nha = canhNuocMinh();
  const ung = CANH_TAT_CA.filter((c) => c !== 'goc' && c !== canh.value);
  if (nha && nha !== canh.value) luuCanh(nha);
  else if (ung.length) luuCanh(ung[Math.floor(Math.random() * ung.length)]!);
  ghiMocDoi();
  moChucNang('hinh_nen', { canh: 'ngau-nhien', tu: 'nhan-premium' });
});
