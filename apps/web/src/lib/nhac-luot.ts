/**
 * BÁO KHI LƯỢT THỬ THÁCH ĐÃ MỞ (01.12.2026, chủ dự án duyệt) — thông báo CỤC BỘ trên máy, không qua server.
 *
 * - Plugin `@capacitor/local-notifications` (chính chủ). Gói OTA chạy trên app CŨ chưa có plugin → `isPluginAvailable` =
 *   false → im lặng (không nâng `minNative`). Web: bỏ qua êm.
 * - Xin quyền ĐÚNG LÚC: lần đầu người chơi phải chờ lượt (không hỏi lúc mở app). Đã từ chối thì thôi, không hỏi lại.
 * - Một hẹn duy nhất (ID cố định). `dongBoHen` so với `henCanCo` của lib: cần hẹn → hẹn (đổi thì hẹn lại), không cần (đã
 *   vào chơi, bỏ chờ bằng xu, qua ngày) → huỷ. Khoá hẹn đã đặt ở localStorage `mm.thuThach.hen` để khỏi hẹn lặp.
 */
import { laApp } from './native';
import { henCanCo, type TrangThaiTT } from './thu-thach-ngay';

const ID = 7301;
const KHOA = 'mm.thuThach.hen';
const PLUGIN = 'LocalNotifications';

function pluginCo(): boolean {
  const cap = (globalThis as { Capacitor?: { isPluginAvailable?: (n: string) => boolean } }).Capacitor;
  return laApp && cap?.isPluginAvailable?.(PLUGIN) === true;
}
const docKhoa = (): string | null => { try { return localStorage.getItem(KHOA); } catch { return null; } };
const ghiKhoa = (v: string | null): void => {
  try { if (v) localStorage.setItem(KHOA, v); else localStorage.removeItem(KHOA); } catch { /* chế độ riêng tư */ }
};

/**
 * Đồng bộ hẹn với trạng thái thử thách. `chu(luot)` = nội dung đã dịch. Im lặng mọi lỗi — báo là lớp phủ.
 */
export async function dongBoHen(s: TrangThaiTT, now: number, chu: (luot: number) => { tieuDe: string; than: string }): Promise<void> {
  const can = henCanCo(s, now);
  const cu = docKhoa();
  if ((can?.khoa ?? null) === cu) return;
  if (!pluginCo()) { ghiKhoa(null); return; }
  try {
    const { LocalNotifications } = await import('@capacitor/local-notifications');
    if (cu) await LocalNotifications.cancel({ notifications: [{ id: ID }] }).catch(() => undefined);
    ghiKhoa(null);
    if (!can) return;
    let q = await LocalNotifications.checkPermissions();
    if (q.display === 'prompt' || q.display === 'prompt-with-rationale') q = await LocalNotifications.requestPermissions();
    if (q.display !== 'granted') return;
    const { tieuDe, than } = chu(can.luot);
    await LocalNotifications.schedule({ notifications: [{ id: ID, title: tieuDe, body: than, schedule: { at: new Date(can.moLuc), allowWhileIdle: true } }] });
    ghiKhoa(can.khoa);
  } catch { /* không hẹn được thì thôi */ }
}
