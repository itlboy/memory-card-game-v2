/**
 * CỬA DUY NHẤT GHI LỊCH SỬ TRÌNH DUYỆT (02.12.2026 — lần thứ hai app tự lùi gói sau cập nhật).
 *
 * Chuyện đã xảy ra (OpenPanel, iPhone 15 Pro Max, 1.11.66 và 1.11.67): ~3 giây sau khi mở bản mới, Safari ném
 * `SecurityError: Attempt to use history.pushState()/replaceState() more than 100 times per 10 seconds` — một vòng watcher
 * ghi lịch sử liên tục. Lỗi văng ra giữa hiệu ứng Vue → app đứng → plugin OTA coi bản mới là hỏng và LÙI về bản cũ
 * (người chơi thấy "mất mạng, quay lại bản cũ").
 *
 * Chặn TẬN GỐC thay vì vá từng watcher (vòng lặp kiểu này còn có thể sinh ra ở chỗ khác):
 *  - ghi `replace` TRÙNG địa chỉ + state đang có → bỏ qua (vòng "hai bên ghi cùng một URL" thành vô hại);
 *  - HẠN MỨC `TRAN_GHI` (80) lần mỗi `CUA_SO_MS` (Safari chặn ở 100; người bấm nhanh qua các bước wizard cũng chưa tới) — vượt thì thôi ghi, app vẫn chạy bình thường;
 *  - bọc try/catch: trình duyệt có ném gì thì cũng không văng ra ngoài;
 *  - lần đầu chạm hạn mức / bị ném lỗi → báo MỘT lần (main.ts gửi sự kiện `ls_qua_nhieu` kèm ngăn xếp) để tìm ra vòng lặp.
 * KHÔNG nhập gì: appUrl.ts dùng module này lúc nạp, trước cả Vue.
 */
export const CUA_SO_MS = 10_000;
export const TRAN_GHI = 80;

let moc: number[] = [];
let daBao = false;
let bao: ((chiTiet: string) => void) | null = null;

/** main.ts đặt: nhận chẩn đoán lần đầu chạm hạn mức (ngăn xếp rút gọn). */
export function datBaoLichSu(f: (chiTiet: string) => void): void { bao = f; }

function baoMotLan(ly_do: string): void {
  if (daBao) return;
  daBao = true;
  const ngan = (new Error().stack ?? '').split('\n').slice(3, 7).map((x) => x.trim().replace(/^at /, '').replace(/https?:\/\/[^/]+\//, '')).join(' < ');
  try { bao?.(`${ly_do} | ${ngan}`.slice(0, 200)); } catch { /* bỏ qua */ }
}

/** Ghi một mục lịch sử. Trả true nếu đã ghi thật. */
export function ghiLichSu(kieu: 'push' | 'replace', state: unknown, url: string): boolean {
  if (typeof history === 'undefined' || typeof location === 'undefined') return false;
  if (kieu === 'replace') {
    let dich = url;
    try { dich = new URL(url, location.href).href; } catch { /* để nguyên */ }
    if (dich === location.href && state === history.state) return false;   // không đổi gì
  }
  const bay = Date.now();
  moc = moc.filter((t) => bay - t < CUA_SO_MS);
  if (moc.length >= TRAN_GHI) { baoMotLan(`tran_${kieu}`); return false; }
  moc.push(bay);
  try {
    if (kieu === 'push') history.pushState(state, '', url);
    else history.replaceState(state, '', url);
    return true;
  } catch (e) {
    baoMotLan(`nem_${kieu}:${String((e as Error)?.message ?? e).slice(0, 40)}`);
    return false;
  }
}

/** Chỉ cho test. */
export function _datLaiLichSu(): void { moc = []; daBao = false; bao = null; }
