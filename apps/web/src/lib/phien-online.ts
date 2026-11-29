/**
 * PHIÊN ONLINE LƯU TRONG MÁY (`mm.online`) — tách khỏi composables/useOnlineRoom.ts (29.11.2026, tách code): App.vue chỉ cần
 * biết "có phòng dở không" lúc mở app; nạp cả useOnlineRoom (~95 KB) cho việc đó là kéo toàn bộ code online vào file chính.
 */
import type { GameView, RoomInfo } from '@mm/engine';

export interface StoredSession {
  code: string; token: string; name: string; luc?: number;
  /** Ảnh chụp phòng chờ lần cuối — để mở lại app là VẼ NGAY phòng chờ, không
   *  qua màn "đang vào lại" (xem `resumeStored`). Chỉ dữ liệu công khai. */
  phong?: RoomInfo; id?: string;
  /** Bàn chơi lần cuối (view công khai, thẻ úp vẫn rỗng — NF-04) khi đang giữa ván. */
  ban?: GameView;
}
export const SESSION_KEY = 'mm.online';
/**
 * Phiên cũ hơn ngần này thì bỏ.
 *
 * localStorage sống mãi, nên không có hạn thì hôm sau bấm "Chơi online" là bị
 * kéo thẳng vào cái phòng đã chết từ đời nào. 30 phút: rộng hơn nhiều so với
 * mọi mốc phía server (giữ chỗ 5 phút trong ván, 30 giây ở phòng chờ, phòng
 * rỗng sống 15 phút) nên không bao giờ cắt ngang một lần quay lại thật, mà vẫn
 * đủ ngắn để không ai bị lôi vào phòng của hôm qua.
 */
export const HAN_PHIEN_MS = 30 * 60 * 1000;

/** Đọc phiên còn hạn; quá hạn thì dọn luôn và coi như không có. */
export function docPhien(): StoredSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const s = JSON.parse(raw) as StoredSession;
    if (!s?.token || !s?.code) return null;
    if (s.luc && Date.now() - s.luc > HAN_PHIEN_MS) {
      localStorage.removeItem(SESSION_KEY);
      return null;
    }
    return s;
  } catch { return null; }
}

/**
 * Mã phòng của phiên online còn hạn, nếu có. App.vue dùng lúc KHỞI ĐỘNG: app bị
 * iOS/Android tắt hẳn khi nằm nền thì mở lại là mất `?room=` trên URL (WebView
 * nạp lại từ gốc), và bản cũ đưa chủ phòng về trang chủ — phòng vẫn sống ở
 * server nhưng người chơi thấy nó "biến mất".
 */
export function maPhongDangDo(): string | null {
  return docPhien()?.code ?? null;
}
