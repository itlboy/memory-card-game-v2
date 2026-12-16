import { tkToi } from '@/lib/thach-dau';
import { ROOM_LIMITS, isDraw, thangLoatTheoTen, unpackView } from '@mm/engine';
import { anCo } from '@/lib/co-quoc-gia';
import { ghiSoOnline } from '@/lib/sanh';
import { matVaoPhong } from '@/lib/thidau';
import { anhHopLe } from '@mm/engine';
import type { BotChatTinh, BotLevel, DoiId } from '@mm/engine';
import { me } from '@/lib/taikhoan';
import { ghiUrl, urlApp } from '@/lib/appUrl';
import { SESSION_KEY, docPhien, type StoredSession } from '@/lib/phien-online';
export { maPhongDangDo } from '@/lib/phien-online';
import type {
  ClientMsg, GameView, PublicEvent, PublicRoom, QuickEmoji, QuickSay, RoomConfig, RoomInfo, ServerMsg, TimView
} from '@mm/engine';
import { computed, onScopeDispose, ref, shallowRef, nextTick, watch } from 'vue';
import { CARD_BACKS } from '@mm/engine';
import { sfx } from '@/lib/audio';
import { moChucNang, suKien } from '@/lib/phan-tich';
import { botChatBat, ghiBotNoi, ghiNguoiGui } from '@/lib/bot-chat';
import { batDauDemCham, chupNhatKy } from '@/lib/nhat-ky-may';
import { nenApp } from '@/lib/native';
import { rung } from '@/lib/rung';
import { store } from '@/lib/storage';
import { daMuaPremium, huyHieuDangDeo } from '@/lib/premium';
import { bungGhep } from '@/lib/hieu-ung-premium';
import { doNhip } from '@/lib/do-nhip';
import { t, td } from '@/lib/i18n';
import { SERVER_URL } from '@/lib/native';
import { tenNguoi } from '@/lib/ten';
import { maMayHienTai } from '@/lib/thong-bao';

/**
 * Địa chỉ server online. Bản deploy dùng CHÍNH origin đang chạy: web và worker
 * giờ là một Worker duy nhất (xem apps/server/wrangler.jsonc), nên không còn
 * phải khai địa chỉ server cho từng môi trường — thiếu khai là hỏng im lặng.
 * Lúc dev thì vite ở :3001 còn wrangler ở :8787 nên vẫn cần địa chỉ riêng.
 * VITE_SERVER_URL vẫn được tôn trọng để trỏ tay khi cần.
 */
/**
 * CÔNG TẮC: có hiện banner "Đến lượt …" giữa ván online không (`true` = có).
 *
 * Để `false`. Chip của người đang đi nay nở rộng và sáng gradient nên "đang tới
 * lượt ai" đã đọc được ngay trên dải; thêm một tấm banner đập vào giữa màn hình
 * MỖI LƯỢT là phiền, kể cả tấm báo lượt của chính mình (người chơi báo sau khi
 * thử bản chỉ còn báo lượt mình). Bật lại chỉ bằng đúng dòng này.
 *
 * Chuyện ĐÓNG BĂNG không đi theo công tắc: "X bị đóng băng, mất lượt" là một
 * SỰ KIỆN hiếm, không phải nhịp lặp mỗi lượt, và chip chỉ đeo được một icon
 * chứ không kể được chuyện.
 */
const BAO_DEN_LUOT = false;

const SERVER = SERVER_URL;
const WS_SERVER = SERVER.replace(/^http/, 'ws');

type Phase = 'idle' | 'connecting' | 'lobby' | 'playing' | 'ended' | 'error';


/**
 * RỜI PHÒNG CHƯA BÁO ĐƯỢC (18.10.2026, chủ dự án báo: thoát ra, vào lại vẫn thấy phòng mình,
 * vào thì "người kia rớt mạng" — chính là mình). Thoát lúc socket đã chết (màn lỗi sau khi mất
 * mạng lâu, đang nối) thì lời `cancel`/`leave` RƠI MẤT (`send` bỏ tin) mà phiên lại bị xoá →
 * server giữ "mình cũ" như người rớt mạng, mình vào lại thành người mới. Nay ghi ý định + token
 * vào đây; lần sau mở màn online `guiRoiCho()` nối bằng token đó, gửi lời rời, rồi ngắt.
 */
const ROI_CHO_KEY = 'mm.roiPhongCho';
/** Quá hạn thì bỏ: phòng chờ vắng hẳn tự dọn sau 15 phút (EMPTY_LOBBY_MS) ở server. */
const HAN_ROI_CHO_MS = 20 * 60 * 1000;
interface RoiCho { code: string; token: string; name: string; loai: 'cancel' | 'leave'; luc: number }

/**
 * PHIÊN NẰM Ở localStorage, KHÔNG PHẢI sessionStorage.
 *
 * `token` là thứ DUY NHẤT server dùng để nhận ra ai vào lại (`room.ts`: tìm
 * người theo token, không khớp thì cấp danh tính mới). Để nó trong
 * sessionStorage nghĩa là nó chết theo cái TAB: đóng tab rồi mở lại, hay mở
 * bằng tab mới, là thành người lạ — id mới, avatar mới, chiếm thêm một chỗ
 * trong phòng. Đo được thật: một người hoá hai, cùng tên, khác avatar.
 *
 * Đổi chỗ lưu KHÔNG đụng gì tới mô hình bảo mật: token vẫn do server sinh và
 * vẫn là bí mật riêng của người đó. Nó chỉ sống lâu hơn cái tab.
 */




/** Danh sách phòng tải được lần gần nhất — sống qua các lần vào/ra màn online. */
let dsDaTai: PublicRoom[] | null = null;
/** Số lần tải danh sách hụt LIỀN NHAU; hụt lẻ một lần thì im lặng. */
let loiDsLienTiep = 0;
const LOI_DS_SAU = 3;


/**
 * Rớt kết nối thì thử lại ĐỀU ĐẶN mỗi bấy nhiêu ms — không backoff.
 *
 * Bản trước giãn dần 1,5 → 3 → 6 → 10 giây để đỡ đập một server có khi đang
 * chết. Nhưng ca thật hay gặp không phải server chết, mà là sóng chớp một nhịp
 * giữa ván: giãn ra thành người chơi ngồi chờ tới 10 giây cho một sự cố đã hết
 * từ lâu, mà một lượt chỉ có 15 giây. Thử dày thì gần như lần nào cũng nối lại
 * xong trước khi có ai kịp nhận ra.
 *
 * Đánh đổi đã biết: server chết hẳn thì trong hạn 5 phút sẽ có tới ~600 lượt mở
 * socket. Chấp nhận — mở một WebSocket vào cổng không ai nghe là rẻ, và đây là
 * lựa chọn của chủ dự án.
 */
const RECONNECT_EVERY_MS = 500;

/**
 * Rớt liên tục bấy nhiêu ms thì MỚI báo cho người chơi biết.
 *
 * Dưới ngưỡng này tuyệt đối im lặng: với nhịp thử 500ms, một lần chớp sóng
 * thường được vá trong 1-2 lượt thử, và nháy dòng "mất kết nối" cho chuyện đó
 * chỉ làm người ta hoảng giữa ván. Báo là báo MỘT lần cho cả đợt (xem
 * `batNoiLai`), không phải mỗi lượt thử một dòng.
 */
const BANNER_AFTER_MS = 5_000;

/**
 * CHẬP CHỜN: socket MỞ ĐƯỢC rồi chết ngay, lặp lại (19.11.2026).
 *
 * Nhịp 500ms ở trên là cho ca rớt THƯỜNG và giữ nguyên. Nhưng tối 18.11 một máy iOS
 * mở được socket rồi bị cắt ngay (mã 1005), 0,5 giây sau mở lại, lại bị cắt — 331 lượt
 * trong 4 phút, vì mỗi lần mở được là coi như đã nối lại xong và vòng lặp không bao giờ hết hạn.
 * Nay: socket sống chưa tới `SONG_ON_DINH_MS` mà đứt thì tính là một lần "đứt nhanh"; từ lần
 * thứ hai liên tiếp thì giãn theo `CHO_CHAP_CHON`. Sống đủ lâu một lần là bộ đếm về 0.
 * Socket không mở được (server chết, mất sóng) KHÔNG tính — ca đó vẫn thử dày như cũ.
 */
const SONG_ON_DINH_MS = 10_000;
const CHO_CHAP_CHON = [1_000, 2_000, 4_000, 8_000, 10_000];

/**
 * Client online: mọi luật chơi nằm trên server (ON-09) — composable này chỉ
 * gửi hành động, nhận sự kiện + view đã che thẻ úp, và lo tự vào lại khi
 * rớt mạng trong hạn ROOM_LIMITS.reconnectMs (ON-07).
 */
export function useOnlineRoom() {
  const phase = ref<Phase>('idle');
  /* PHÂN TÍCH ONLINE (17.11.2026): rời phòng VÌ SAO, ở GIAI ĐOẠN nào, sau bao lâu; kết nối rớt có nối lại
   * được không. Theo dõi `phase` thay vì gắn từng nút — lối thoát nào cũng đếm. `lyDoRoi` do chỗ gây ra
   * việc rời đặt TRƯỚC khi phase đổi; chỗ đặt trước thắng (`||=`). Vào phòng = tới phòng chờ / ván / kết
   * quả — lỗi lúc còn đang nối (sai mã, phòng đầy) không phải "rời phòng". */
  let vaoPhongLuc = 0;
  let lyDoRoi = '';
  let rotLuc = 0;
  let rotMa = 0;
  /** Nhật ký máy chờ gửi khi server chào (`welcome`) trên socket mới — xem lib/nhat-ky-may.ts. */
  let nhatKyCho: ClientMsg | null = null;
  /** Tìm Thẻ: mốc bắt đầu pha `hoi` của lượt đang chạy + lượt đã báo (không báo trùng). */
  let hoiLuc = 0;
  let daBaoBoLuot = '';
  /** Lúc socket hiện tại mở (0 = chưa mở) và số lần liên tiếp nó chết sớm — xem `SONG_ON_DINH_MS`. */
  let moLuc = 0;
  let dutNhanh = 0;
  const trongPhong = (x?: Phase): boolean => x === 'lobby' || x === 'playing' || x === 'ended';
  watch(phase, (p, truoc) => {
    if (trongPhong(p)) { if (!vaoPhongLuc) vaoPhongLuc = Date.now(); return; }
    if ((p === 'idle' || p === 'error') && vaoPhongLuc) {
      suKien('online_roi_phong', {
        ly_do: p === 'error' ? 'mat_mang' : lyDoRoi || 'khac',
        giai_doan: truoc === 'playing' ? 'choi' : truoc === 'ended' ? 'ket_qua' : 'cho',
        giay: Math.round((Date.now() - vaoPhongLuc) / 1000)
      });
      vaoPhongLuc = 0;
      lyDoRoi = '';
    }
  });
  /**
   * SỰ CỐ MẠNG MÀ APP TỰ CỨU (18.11.2026, chủ dự án: ván 3 người "hay lỗi mạng, treo" mà không có số
   * liệu). `online_ket_noi` chỉ đếm socket ĐỨT HẲN; mấy lối tự cứu dưới đây (mất nhịp tim, nước đi không
   * được xác nhận, bàn đứng im) trước đây im lặng — người chơi thấy treo, GA không thấy gì.
   * `ly_do`: mat_nhip · mat_nhip_noi_lai · ack_cham · ack_hong · ban_dung · ban_dung_noi_lai · thuc_noi_lai · chap_chon (socket mở rồi chết ngay, lần thứ 3 liên tiếp).
   * Mỗi loại tối đa một lần / 20 giây để một cơn mạng tệ không thành trăm sự kiện.
   * Ghép với log server `[ws]` (apps/node-server/src/index.ts) theo giờ + mã phòng.
   */
  const suCoLuc = new Map<string, number>();
  function baoSuCo(loai: string): void {
    const luc = Date.now();
    if (luc - (suCoLuc.get(loai) ?? 0) < 20_000) return;
    suCoLuc.set(loai, luc);
    suKien('online_su_co', {
      ly_do: loai,
      giai_doan: phase.value === 'playing' ? 'choi' : phase.value === 'ended' ? 'ket_qua' : 'cho',
      so_nguoi: room.value?.players.length ?? 0,
      ma_phong: code || undefined
    });
  }
  /**
   * TÌM THẺ — BỎ LƯỢT (28.11.2026): log 27.11 có người ngồi yên cả ván không chọn. Hết giờ mà mình chưa chọn thì gửi
   * nhật ký máy của pha `hoi` (có xuống nền? treo? chạm màn bao nhiêu lần?) — phân biệt "không hiểu luật" với "bấm
   * không ăn" / "app bị treo".
   */
  function baoBoLuotTim(cu: TimView | null, moi: TimView): void {
    if (moi.pha === 'hoi' && cu?.pha !== 'hoi') { hoiLuc = Date.now(); batDauDemCham(); return; }
    if (spectator.value || moi.pha !== 'dap-an' || !hoiLuc) return;
    const khoa = `${moi.van}:${moi.luot}`;
    if (daBaoBoLuot === khoa) return;
    if (moi.nguoi.find((p) => p.id === myId.value)?.kq?.ketCuc !== 'het-gio') return;
    daBaoBoLuot = khoa;
    send({ t: 'suCo', loai: 'tim_bo_luot', giay: Math.round((Date.now() - hoiLuc) / 1000), may: chupNhatKy(hoiLuc, batDauDemCham()) });
    hoiLuc = 0;
  }
  const error = ref('');
  /** Bị mời ra / chủ huỷ phòng → hộp thoại "Đã hiểu" (BaoPhongDong) thay vì ô đỏ `error` (20.11.2026). */
  const phongDong = ref<{ code: 'kicked' | 'cancelled'; ma?: string } | null>(null);
  const room = shallowRef<RoomInfo | null>(null);
  const view = shallowRef<GameView | null>(null);
  /**
   * TÌM THẺ ONLINE (27.11.2026): trạng thái ván do server gửi (`t:'tim'`), và lúc máy này NHẬN nó (`performance.now()`) —
   * client đếm giờ pha từ đó (server gửi `conMs`, không gửi mốc tuyệt đối: đồng hồ máy lệch).
   */
  const tim = shallowRef<TimView | null>(null);
  const timNhanLuc = ref(0);
  const myId = ref('');
  /** Số cặp ghép LIỀN hiện tại của từng người — server chỉ gửi `bestStreak`, nhãn "Chuỗi N" cần chuỗi đang chạy. */
  const chuoiOnline = new Map<string, number>();
  const spectator = ref(false);
  const reconnecting = ref(false);
  /** Đã kêu tiếng "vào phòng rồi" chưa — mỗi phiên đúng một lần. */
  let daVaoPhong = false;

  /* ---------- danh sách phòng công khai (ON-10) ---------- */

  const phongCongKhai = ref<PublicRoom[]>(dsDaTai ?? []);
  const nhacTu = ref<{ ten: string; so: number } | null>(null);
  /** Đang tải danh sách LẦN ĐẦU TRONG ĐỜI APP — màn dùng để vẽ skeleton. */
  const dangTaiPhong = ref(false);
  /** Lần làm mới gần nhất thất bại? Danh sách trống vì lỗi ≠ trống vì không có
   *  phòng nào, và hai cái đó phải nói khác nhau. */
  const loiTaiPhong = ref(false);

  /**
   * Tải danh sách phòng đang chờ.
   *
   * KHÔNG ném lỗi ra ngoài: danh sách hỏng thì màn online vẫn phải dùng được —
   * người chơi còn tạo phòng và nhập mã được như trước khi có tính năng này.
   */
  /** Nhận một danh sách mới (hỏi HTTP, hoặc server đẩy qua sảnh — lib/sanh `phongDay`). */
  function apDungPhong(moi: PublicRoom[]): void {
    // Không đổi gì thì GIỮ NGUYÊN mảng cũ: khỏi vẽ lại danh sách.
    if (JSON.stringify(moi) !== JSON.stringify(phongCongKhai.value)) phongCongKhai.value = moi;
    dsDaTai = moi;
    loiDsLienTiep = 0;
    loiTaiPhong.value = false;
    dangTaiPhong.value = false;
  }

  async function taiPhongCongKhai(): Promise<void> {
    /*
     * LÀM MỚI LÀ VIỆC NGẦM (chủ dự án 15.10.2026: "tự động refresh ngầm, không
     * cần hiện"). Bản cũ bật skeleton mỗi khi danh sách TRỐNG — tức cứ 5 giây
     * (CHU_KY_S) cả khung xám nháy lên một lần ở màn không có phòng nào. Nay
     * skeleton chỉ ở lần tải ĐẦU TIÊN trong đời app (`dsDaTai` sống qua các lần
     * vào/ra màn online), và một lần tải hụt lẻ không lật "chưa có phòng" thành
     * "lỗi" — phải hụt liền LOI_DS_SAU lần, hoặc chưa từng tải được.
     */
    if (dsDaTai === null) dangTaiPhong.value = true;
    try {
      // `?v=2` = hiểu `dangChoi` (phòng đang chơi, vào để XEM) — server chỉ trả nó cho ai khai
      const res = await fetch(`${SERVER}/api/rooms/public?v=2`);
      if (!res.ok) throw new Error(String(res.status));
      const data = (await res.json()) as { rooms?: PublicRoom[]; online?: number };
      ghiSoOnline(data.online);
      apDungPhong(data.rooms ?? []);
    } catch {
      loiDsLienTiep++;
      if (dsDaTai === null || loiDsLienTiep >= LOI_DS_SAU) loiTaiPhong.value = true;
    } finally {
      dangTaiPhong.value = false;
    }
  }
  /** Còn đủ thứ để nối lại (mã phòng + token) → màn lỗi hiện nút "Thử lại".
   *  Ref chứ không phải computed: `code`/`token` là biến thường, không phản ứng. */
  const coThuLai = ref(false);
  /** Hiệu ứng phía client — cùng ngôn ngữ với chế độ offline. */
  const wrongPair = ref<number[]>([]);
  /**
   * GIỮ THẺ MỞ ĐỦ LÂU CHO NGƯỜI XEM — index → symbol.
   *
   * Server đếm `flipBackMs` từ lúc NÓ xử nước đi, rồi úp lại và gửi view mới.
   * Nhưng người kia nhận tin trễ: mạng lag 500ms thì họ chỉ còn 300ms để nhìn,
   * và nếu view "đã úp" tới sát ngay sau đó thì thẻ loé lên rồi tắt — đúng lỗi
   * đã bị phản ánh: "mở rồi úp rất nhanh, không xem được".
   *
   * Nên client GHIM hai lá đó ngửa, đếm đủ `hideAfterMs` KỂ TỪ LÚC NHẬN, bất kể
   * view mới nói gì. Người xem luôn được đủ thời gian như nhau, dù mạng ai lag.
   *
   * KHÔNG lộ bài: chỉ ghim thẻ mà server VỪA BÁO NGỬA trong chính tin nhắn đó —
   * symbol chụp từ `view` đi kèm, không lấy từ bàn-biết-trước.
   */
  const giuMo = ref<Map<number, string>>(new Map());
  /**
   * So trạng thái sẵn sàng cũ với mới rồi phát tiếng. Phát theo THAY ĐỔI chứ
   * không theo cú bấm của mình: server gửi cùng một tin cho cả phòng, nên hai
   * bên đều nghe và đều biết đối phương vừa làm gì.
   */
  function announceReady(next: RoomInfo): void {
    const before = room.value;
    if (!before) return;
    // Có người vừa bấm "chơi lại": phát tiếng cho cả phòng, không thì bên kia
    // bấm mà bên này không hay biết gì
    const wasVotes = new Set(before.againVotes ?? []);
    for (const id of next.againVotes ?? []) if (!wasVotes.has(id)) sfx.ready();
    if (next.status !== 'lobby') return;
    for (const p of next.players) {
      const was = before.players.find((q) => q.id === p.id);
      if (!was || !!was.ready === !!p.ready) continue;
      if (p.ready) sfx.ready(); else sfx.unready();
    }
  }

  /** Mình đã bấm "chơi lại" chưa. */
  const iWantAgain = computed(() =>
    !!myId.value && (room.value?.againVotes ?? []).includes(myId.value));
  /** Tên những người KHÁC đã bấm chơi lại. Bên chưa bấm phải thấy dòng này, nếu
   *  không thì đối phương bấm xong mà bên này không hay biết gì. */
  const againFrom = computed(() => {
    const r = room.value;
    if (!r) return [] as string[];
    return (r.againVotes ?? [])
      .filter((id) => id !== myId.value)
      .map((id) => { const p = r.players.find((x) => x.id === id); return p ? tenNguoi(p) : undefined; })
      .filter((n): n is string => !!n);
  });

  /** Tên những người CÒN chưa bấm — để nói rõ đang chờ ai. */
  const againWaiting = computed(() => {
    const r = room.value;
    if (!r) return [] as string[];
    const voted = new Set(r.againVotes ?? []);
    return r.players.filter((p) => p.connected && !voted.has(p.id)).map((p) => tenNguoi(p));
  });

  /* ---------- nhịp tim: đo độ trễ mạng của CHÍNH MÌNH ---------- */

  /**
   * Độ trễ vòng đi-về, ms. null = chưa đo được lần nào.
   *
   * Hiện số GIỮA của 5 nhịp gần nhất, không hiện nhịp mới nhất: mạng thật dao
   * động 50–60ms rồi thỉnh thoảng vọt 300ms, mà hiện số tức thời thì chip nhảy
   * loạn — vừa khó đọc vừa làm người chơi tưởng mạng đang tệ trong khi chỉ là
   * một nhịp lẻ.
   */
  const ping = ref<number | null>(null);
  /** 5 nhịp gần nhất, để lấy số giữa. */
  const pingSamples: number[] = [];
  /** Mất bao lâu chưa nhận được pong — dùng để biết mình đang mất mạng. */
  const pingLost = ref(0);
  /** Mốc lúc mất tiếng server, để đồng hồ lượt đứng lại — xem `ngungDem`. */
  const dungTu = ref(0);
  /** Lý do đang có sự cố đường truyền, '' là không có. Hiện lên UI. */
  const netTrouble = ref('');
  /**
   * Hẹn giờ chờ xác nhận, MỘT CÁI CHO MỖI Ô.
   *
   * Dùng chung một biến là bug thật đã gặp: bấm dồn nhiều ô thì mỗi lần bấm lại
   * `clearTimeout` cái của ô trước, nên chỉ ô cuối được giải phóng. Các ô còn lại
   * mắc trong `pending` vĩnh viễn, mà ô pending được vẽ xoay 90° — nhìn từ cạnh
   * nên coi như THẺ BỊ MẤT trên bàn.
   */
  const ackTimers = new Map<number, ReturnType<typeof setTimeout>>();
  /**
   * Số thứ tự nước lật, để server bỏ được tin TRÙNG và nhờ vậy ta DÁM GỬI LẠI.
   *
   * Khởi tạo bằng `Date.now()` chứ không phải 0: tải lại trang giữa ván mà đếm
   * lại từ đầu là mọi nước đi mới rơi vào vùng "đã xử rồi" của server và bị
   * nuốt sạch — im lặng, không lỗi nào hiện ra. Mốc thời gian thì lần sau bao
   * giờ cũng lớn hơn lần trước. `welcome.flipSeq` còn kéo nó lên trên con số
   * server đang giữ, phòng khi đồng hồ máy bị chỉnh lùi.
   */
  let flipSeq = Date.now();
  /** `seq` đã dùng cho từng ô đang chờ — gửi lại phải giữ NGUYÊN số cũ. */
  const seqCuaO = new Map<number, number>();
  /**
   * ĐẾM số view server đã gửi. Dùng để phân biệt hai ca rất khác nhau: server im
   * hẳn (phải vào lại) và server có trả lời nhưng BỎ QUA nước bấm (chỉ cần thả ô
   * ra, vào lại là vô ích và còn làm giật màn hình).
   *
   * Đếm chứ không so mốc thời gian: dưới đồng hồ giả của test, `Date.now()` đứng
   * yên nên hai mốc bằng nhau và phép so sai — đã đỏ đúng vì chuyện đó.
   */
  let viewCount = 0;

  function clearAck(index?: number): void {
    if (index === undefined) {
      for (const t of ackTimers.values()) clearTimeout(t);
      ackTimers.clear();
      return;
    }
    const t = ackTimers.get(index);
    if (t) { clearTimeout(t); ackTimers.delete(index); }
  }

  /** Bỏ một ô khỏi `pending` và huỷ hẹn giờ của nó. */
  function unpend(index: number): void {
    clearAck(index);
    seqCuaO.delete(index);
    if (!pending.value.has(index)) return;
    pending.value = new Set([...pending.value].filter((i) => i !== index));
  }
  let pingSentAt = 0;
  let pingTimer: ReturnType<typeof setInterval> | undefined;

  /**
   * 4 giây một nhịp. Server trả lời bằng auto-response nên KHÔNG đánh thức
   * Durable Object (không tính tiền thời gian chạy), còn tin vào tính theo tỷ
   * lệ 20:1 nên hai người chơi cả tiếng cũng chỉ tốn vài trăm request.
   */
  function startHeartbeat(): void {
    stopHeartbeat();
    const beat = (): void => {
      if (ws?.readyState !== WebSocket.OPEN) return;
      if (pingSentAt) {
        pingLost.value += 1;   // nhịp trước chưa có trả lời
        if (!dungTu.value) dungTu.value = Date.now();
      }
      /*
       * MẤT NHỊP THÌ CŨNG ĐI TỪ RẺ TỚI ĐẮT.
       *
       * iOS treo kết nối khi người chơi rời app mà `readyState` vẫn báo OPEN,
       * nên phải có đường tự cứu — nhưng bản trước mất 2 nhịp (6 giây) là MỞ
       * LẠI SOCKET ngay, tức lấy bắt tay TCP+TLS+WS làm cách chữa đầu tiên,
       * đúng thứ dễ hỏng nhất trên mạng yếu (xem thang xử lý của nước đi: 1,5s
       * gửi lại · 3s gửi lại · 4,5s resync · 6s mới mở lại socket).
       *
       * Đo được hậu quả trên iPhone thật: mạng di động nghẽn 6–10 giây là
       * thường, nên client tự đá socket ĐANG SỐNG rồi bắt tay lại giữa lúc mạng
       * tệ nhất — mỗi lần như vậy là một dòng "Mất kết nối — đang vào lại…" và
       * một cục tin dồn về sau đó, đọc ra thành "nghe tiếng trước, thấy hình
       * sau" (người chơi báo, có ảnh).
       *
       * Nay: mất 2 nhịp → XIN LẠI TRẠNG THÁI trên socket đang mở (vài chục
       * byte, không bắt tay); mất 3 nhịp (12 giây) mới mở lại. 12 giây giờ nằm
       * gọn trong một lượt 25 giây (TURN_LIMIT_SEC) và đồng hồ lượt còn tự dừng
       * khi server thấy mình nghẽn, nên không mất lượt oan như hồi lượt 15 giây.
       */
      if (pingLost.value === 2 && send({ t: 'resync' })) {
        baoSuCo('mat_nhip');
        pingSentAt = performance.now();
        ws.send(JSON.stringify({ t: 'ping' }));
        ws.send(JSON.stringify({ t: 'alive' }));
        return;
      }
      if (pingLost.value >= 3 && code && token) {
        baoSuCo('mat_nhip_noi_lai');
        batNoiLai();
        connect(code, myName, token);
        return;
      }
      pingSentAt = performance.now();
      ws.send(JSON.stringify({ t: 'ping' }));
      // Kèm một tin ĐI VÀO Durable Object mỗi nhịp (4 giây): `ping` được server tự
      // trả lời nên DO không thức, tức DO không biết ai còn kết nối — xem chú
      // thích `alive` trong engine/online.ts. Phải đủ dày để phát hiện mất mạng
      // NHANH HƠN đồng hồ lượt 15 giây, không thì đối thủ ngồi nhìn bàn im.
      ws.send(JSON.stringify({ t: 'alive' }));
    };
    beat();   // đo ngay, không thì 4 giây đầu ván chỗ hiện ping còn trống
    // 3 giây, không phải 4: `alive` chính là bằng chứng duy nhất server có để
    // biết đường truyền còn thông, mà ngưỡng dừng đồng hồ bên đó (LAG_MS) là 7
    // giây — nhịp phải đủ dày để hụt HAI nhịp mới chạm ngưỡng, không thì một
    // nhịp trễ vặt cũng làm đồng hồ giật.
    pingTimer = setInterval(beat, 3000);
  }
  function stopHeartbeat(): void {
    if (pingTimer) clearInterval(pingTimer);
    pingTimer = undefined;
    pingSentAt = 0;
    pingLost.value = 0;
    dungTu.value = 0;
    ping.value = null;
    pingSamples.length = 0;
  }

  /** Ô đã bấm nhưng server chưa xác nhận — UI lật tới 90 độ để bấm là thấy phản hồi. */
  const pending = ref<Set<number>>(new Set());

  /**
   * Nội dung cả bàn, do server gửi trước (`t:'predeal'`) để lật thẻ hiện NGAY,
   * không phải chờ vòng đi-về ~180ms. Server tắt cờ `PREDEAL` là biến này rỗng
   * và mọi thứ quay về hành vi chờ server như cũ — không có cờ nào ở client.
   *
   * ĐỂ RIÊNG, KHÔNG nhét vào `view`: `view.cards[].symbol` của thẻ úp phải tiếp
   * tục rỗng, để một cái `v-if` sai hay một animation bắt đầu sai góc không thể
   * lôi cả bàn ra trước mắt người chơi. Cửa duy nhất lấy dữ liệu này là
   * `symbolNeuDuocPhep()` bên dưới.
   *
   * KHÔNG dùng ref sâu cho Map: thay cả Map mới mỗi lần nhận, theo đúng lối
   * `pending` đang làm.
   */
  const predeal = ref<Map<number, string>>(new Map());

  /**
   * Symbol để VẼ cho một ô — cửa duy nhất mà bàn-biết-trước chảy ra tầng UI.
   *
   * Chỉ trả về khi ô đó ĐƯỢC PHÉP ngửa:
   *   - server đã báo `up`/`matched` (thì symbol có sẵn trong view rồi), hoặc
   *   - chính mình vừa bấm và đang chờ server trả lời (`pending`) — đây đúng là
   *     chỗ tiết kiệm được 180ms.
   * Mọi ô khác trả `''`. Sai điều kiện ở đây là lộ bài, nên có test canh riêng.
   */
  function symbolNeuDuocPhep(index: number, tuView: string | undefined, ngua: boolean): string {
    if (tuView) return tuView;
    if (!ngua && !pending.value.has(index)) return '';
    return predeal.value.get(index) ?? '';
  }
  /**
   * CỬA THỨ HAI, chỉ để TẢI TRƯỚC ảnh mặt bài: TẬP hình của bàn, đã bỏ trùng và SẮP
   * XẾP — không còn vị trí nên không lộ được lá nào nằm đâu (mọi hình rồi cũng hiện ra
   * khi chơi). Không trả Map/index dưới bất kỳ dạng nào. test/predeal.test.ts canh.
   */
  const hinhCuaBan = computed<string[]>(() => [...new Set(predeal.value.values())].sort());
  /**
   * Chờ server xác nhận nước bấm bao lâu thì coi như tin đã rơi. Vòng đi-về đo
   * được 69ms lúc bình thường và 376ms lúc tệ, nên 1,5 giây là dư an toàn mà
   * vẫn kịp cứu lượt 15 giây.
   */
  const FLIP_ACK_MS = 1_500;
  /**
   * Đồng hồ lượt về 0 mà server im bấy nhiêu ms thì coi như bàn treo.
   *
   * 4 giây: server chỉ cần ~50ms để chuyển lượt sau khi đồng hồ hết, nên 4 giây
   * là chắc chắn có chuyện. Đủ ngắn để người chơi chưa kịp bỏ đi.
   */
  const STUCK_MS = 4_000;
  /** Lúc bắt đầu thấy bàn đứng im; 0 = đang bình thường. */
  let stuckSince = 0;

  /**
   * Bỏ khỏi `pending` những ô server đã trả lời. Không xoá sạch cả tập: người
   * chơi bấm ô thứ hai trước khi view của ô thứ nhất về là chuyện thường, xoá
   * sạch thì ô thứ hai bật ngược về mặt úp rồi lật lại — thấy giật.
   *
   * Ô nào server vẫn báo 'down' thì giữ, vì có thể view này chưa kịp mang câu
   * trả lời cho nó. Lượt bị từ chối (không phải lượt mình) không có view riêng
   * nào cả, nên phải có hẹn giờ dọn ở flip().
   */
  function settlePending(v: GameView): void {
    if (!pending.value.size) return;
    const still = new Set(
      [...pending.value].filter((i) => v.cards[i]?.state === 'down')
    );
    for (const i of pending.value) if (!still.has(i)) clearAck(i);
    if (still.size !== pending.value.size) pending.value = still;
  }
  /** Hai ô vừa bị thẻ tráo đổi hoán chỗ — BoardGrid dùng để chạy hiệu ứng. */
  const swapPair = ref<{ a: number; b: number; key: number } | null>(null);
  /** Cặp vừa ghép (xem useGameSession) + người ghép — GhepFx bay điểm về đúng chip người đó. */
  const lastGain = ref<{ amount: number; index: number; index2?: number; chuoi?: number; ai?: string; key: number } | null>(null);
  const turnBanner = ref<{ name: string; avatar: string; id?: string; frozen: string | null; key: number } | null>(null);
  /** Emoji mới nhất phóng to giữa bàn cho ấn tượng. */
  // `from` = id người gửi: EmojiBlast dùng nó để tìm chip của người đó và bay
  // lên TỪ ĐÚNG CHỖ ĐÓ, thay vì luôn nổi giữa mép trên màn hình.
  /*
   * BONG BÓNG EMOJI (09.11.2026, mockup duyệt https://claude.ai/artifact/XLV7MArxK818WLkYLXMMKp):
   * MỖI NGƯỜI MỘT BONG BÓNG, hiện cùng lúc được (bản cũ một emoji chung → người sau đè người
   * trước). Gửi tiếp khi bong bóng còn đó thì emoji mới BAY LÊN từ bong bóng (chủ dự án thích
   * hiệu ứng bay cũ — không đếm ×2, ×3). Đứng BONG_MS kể từ lần gửi cuối; vẽ ở EmojiBlast.vue.
   */
  const BONG_MS = 2600;
  const emojiBong = ref<{ from: string; name: string; emoji: QuickEmoji; key: number }[]>([]);
  /** ĐỒNG ĐỘI: lá đồng đội vừa chỉ (`key` tăng mỗi lần để vẽ lại hiệu ứng). */
  const chiThe = ref<{ from: string; index: number; key: number } | null>(null);
  const bongHen = new Map<string, ReturnType<typeof setTimeout>>();
  let bongKey = 0;
  /** Câu nói nhanh đang hiện — MỖI NGƯỜI MỘT bong bóng (câu mới của cùng người
   *  thay câu cũ), nhiều người nói cùng lúc thì hiện cùng lúc. Xem LoiNoi.vue. */
  const loiNoi = ref<{ from: string; id: QuickSay; name: string; key: number }[]>([]);
  const loiNoiHen = new Map<string, ReturnType<typeof setTimeout>>();
  let loiNoiKey = 0;
  const timeBonusFor = ref<{ playerId: string; key: number } | null>(null);
  /** Hạn chót lượt (ms cục bộ) — server gửi số giây còn lại, client đếm tiếp cho mượt. */
  const turnDeadline = ref(0);
  /** Mốc thời gian đã trôi của ván (giây + thời điểm nhận) — đếm tiếp cục bộ. */
  const elapsedMark = ref<{ sec: number; at: number } | null>(null);
  /** Hạn chót của giai đoạn hé mở cả bàn (ms cục bộ); 0 = không hé mở.
   *  Giống `turnDeadline`: server gửi SỐ GIÂY còn lại, client đổi thành mốc rồi
   *  tự đếm — không thì đồng hồ nhảy giật theo nhịp tin nhắn. */
  const peekDeadline = ref(0);
  /** Đếm ngược trước ván (ROOM_LIMITS.countdownMs) + người đi đầu. */
  /** Lỗi hiện tại là "bạn cần cập nhật app" → kèm nút Cập nhật (16.11.2026). Tự tắt khi lỗi được xoá. */
  const canCapNhat = ref(false);
  watch(error, (e) => { if (!e) canCapNhat.value = false; });
  const countdown = ref<{ endsAt: number; firstId: string; firstName: string } | null>(null);
  /**
   * TÊN ĐỂ HIỆN của một người/đội theo mã — MỌI câu báo (đếm ngược, đến lượt, mất/hồi mạng…)
   * phải đi qua đây. Tên bot server gửi là chữ gốc tiếng Việt ("Bot rồng thần"), chỉ `tenNguoi`
   * mới dịch theo ngôn ngữ; đội (`doi-N`) thì ghép tên từng thành viên.
   */
  function tenHien(id: string | null | undefined): string {
    if (!id) return '';
    if (id === myId.value) return t('chung.ban');
    const p = room.value?.players.find((x) => x.id === id) ?? view.value?.players.find((x) => x.id === id);
    if (!p) return '';
    const tv = (p as { thanhVien?: string[] }).thanhVien;
    if (tv?.length) return tv.map((m) => tenHien(m)).filter(Boolean).join(' & ');
    return tenNguoi(p);
  }
  /** Mặt sau của ván — bốc ngẫu nhiên mỗi ván mới. */
  /** Mặt sau lấy TỪ SERVER: bốc tại client thì hai người chơi cùng một bàn lại
   *  thấy hai kiểu khác nhau — đúng lỗi đã gặp. */
  const backStyle = computed<string>(() => view.value?.back ?? CARD_BACKS[0]!);
  /** Lá vừa được mở (bởi bất kỳ ai trong phòng) — bàn loé một vòng sáng ở đó. */
  const vuaMo = ref<{ index: number; key: number; cuaToi: boolean } | null>(null);
  let lastCountdownSec = -1;
/**
 * ĐỒNG HỒ: NHỊP LOGIC 200ms, NHƯNG CHỈ ĐẨY VÀO REACTIVE MỖI GIÂY.
 *
 * Vòng phải chạy dày (200ms) để bắt bàn đứng im và giục tiếng tick, nhưng mọi
 * thứ đọc `clock` (`turnTimeLeft`, `elapsed`, `countdownLeft`, `peekLeft`) đều
 * hiện ra bằng GIÂY TRÒN — nên gán ref 5 lần/giây là bốn lần render không đổi
 * lấy một điểm ảnh nào. Phần logic dùng `luc` (biến thường) để vẫn nhạy 200ms.
 *
 * KHÔNG phải nguyên nhân của cái lag ở bàn 88 thẻ online: ván offline gán ref
 * reactive MỖI KHUNG HÌNH (60 lần/giây, xem `loop` ở useGameSession) mà vẫn
 * mượt, nên tần suất render không phải chỗ đắt. Đây chỉ là bớt việc vô ích.
 */
  const clock = ref(0);
  let lastUrgentTick = 0;
  const clockTimer = setInterval(() => {
    const luc = Date.now();
    if (Math.floor(luc / 1000) !== Math.floor(clock.value / 1000)) clock.value = luc;
    // Đếm ngược trước ván: mỗi giây một tick
    const cd = countdownLeft.value;
    if (cd !== null && cd !== lastCountdownSec) { lastCountdownSec = cd; sfx.countdown(cd); }
    // Đếm xong: hợp âm vào ván, giải quyết câu nhạc mà countdown() dựng lên
    if (cd === null && lastCountdownSec > 0) { lastCountdownSec = -1; sfx.go(); }
    // BÀN ĐỨNG IM: đồng hồ lượt đã về 0 mà server không nói gì thêm. Có thể là
    // chuỗi alarm phía server bị đứt (đã gặp thật: hai thẻ mở, đồng hồ 0, không
    // ai làm gì được). Người chơi KHÔNG được ngồi nhìn màn hình chết mà không
    // biết vì sao — nói ra, rồi tự đồng bộ lại.
    const tLuot = turnTimeLeft.value;
    // Đồng hồ server đang dừng chờ người mất kết nối thì bàn đứng là ĐÚNG — không xin resync mỗi 4 giây (log 20.11.2026)
    if (view.value?.status === 'playing' && tLuot === 0 && !dangNoiLai && !view.value.turnPaused) {
      if (!stuckSince) stuckSince = luc;
      else if (luc - stuckSince >= STUCK_MS) {
        stuckSince = 0;
        baoSuCo('ban_dung');
        // Xin lại trạng thái trên socket đang mở TRƯỚC. Chỉ khi cả cái đó cũng
        // không đi được mới mở lại kết nối — thang rẻ trước, đắt sau.
        if (!send({ t: 'resync' })) { baoSuCo('ban_dung_noi_lai'); reconnectNow(t('or.banKhongPhanHoi')); }
      }
    } else stuckSince = 0;

    // Tới lượt mình mà còn ≤10 giây: tick dồn dập mỗi 500ms để giục
    const left = turnTimeLeft.value;
    if (left !== null && left > 0 && left <= 10
      && (view.value?.nguoiLat !== undefined ? view.value.nguoiLat === myId.value : view.value?.currentId === myId.value)
      && luc - lastUrgentTick >= 500) {
      lastUrgentTick = luc;
      sfx.tick();
    }
  }, 200);

  const turnTimeLeft = computed(() => {
    if (!turnDeadline.value || view.value?.status !== 'playing' || view.value.summary) return null;
    // ĐỨNG LẠI KHI ĐANG MẤT TIẾNG SERVER. `turnDeadline` là mốc tuyệt đối lấy
    // từ view gần nhất, nên trong lúc nghẽn mạng KHÔNG có view nào tới mà số
    // vẫn tụt đều — người chơi nhìn thấy mình mất lượt vì đường truyền, đúng
    // cái vừa được sửa ở server. Server đã dừng đồng hồ (LAG_MS), đây chỉ là
    // cho màn hình kể đúng chuyện đó. Neo vào lúc mất tiếng chứ không phải lúc
    // này, không thì mỗi lần vẽ lại là một mốc mới và đồng hồ đứng luôn.
    // Server đã DỪNG đồng hồ (người tới lượt mất kết nối): giữ nguyên số server gửi, đừng đếm lùi về 0
    if (view.value.turnPaused) return view.value.turnTimeLeft;
    const moc = ngungDem.value || clock.value;
    return Math.max(0, (turnDeadline.value - moc) / 1000);
  });

  /**
   * Mốc lúc bắt đầu mất tiếng server (0 = đang nghe bình thường).
   *
   * Một nhịp ping hụt là đã đủ nghi ngờ: nhịp 3 giây, nên tới đây đã im ít
   * nhất 3 giây trong khi lượt chỉ dài 15. Thà đứng nhầm một nhịp — pong hay
   * view tới là chạy tiếp ngay, và mốc thật vẫn do server giữ.
   */
  const ngungDem = computed(() => (pingLost.value > 0 || reconnecting.value ? dungTu.value : 0));

  /** Giây đếm ngược còn lại; null = không trong giai đoạn đếm ngược. */
  const countdownLeft = computed(() => {
    if (!countdown.value) return null;
    const left = (countdown.value.endsAt - clock.value) / 1000;
    return left > 0 ? Math.ceil(left) : null;
  });

  /** Giây còn lại của lúc hé mở cả bàn; null = không đang hé mở. */
  const peekLeft = computed(() => {
    if (!peekDeadline.value) return null;
    return Math.max(0, (peekDeadline.value - clock.value) / 1000);
  });
  /** Cả bàn đang hé mở (Chớp nhoáng đầu ván, hoặc thẻ Mắt thần). */
  const revealingAll = computed(() => view.value?.status === 'peeking' || (peekLeft.value ?? 0) > 0);

  const elapsed = computed(() => {
    const m = elapsedMark.value;
    if (!m) return 0;
    if (view.value?.summary) return m.sec;                        // ván xong thì đứng
    return m.sec + Math.max(0, (clock.value - m.at) / 1000);
  });

  let ws: WebSocket | null = null;
  let token = '';
  /** Config host đã chọn trước khi tạo phòng — gửi lên ngay sau welcome. */
  let pendingConfig: Partial<RoomConfig> | null = null;
  let myName = '';
  let code = '';
  let intentionalClose = false;
  let reconnectTimer: ReturnType<typeof setTimeout> | undefined;
  let reconnectDeadline = 0;
  /**
   * ĐANG nối lại — cờ NỘI BỘ, bật NGAY từ nhịp rớt đầu tiên.
   *
   * Tách khỏi `reconnecting` (cờ hiển thị) vì hai câu hỏi khác nhau: cái này trả
   * lời "đã có một lượt nối lại đang chạy chưa" nên phải đúng tức thì, không thì
   * `reconnectNow` mở chồng mấy cái socket một lúc.
   */
  let dangNoiLai = false;
  /** `error` hiện tại là lời từ chối TẠM của server (tự xoá khi phòng đổi). */
  let loiTam = false;

  /**
   * Dịch lời từ chối của server theo MÃ — `message` là tiếng Việt viết ở server,
   * in thẳng ra là người chơi tiếng Anh đọc "Chưa sẵn sàng: …". Mã lạ (server mới
   * hơn client) thì đành dùng `message`.
   */
  function loiServer(ma: string, message: string, ten?: string[]): string {
    switch (ma) {
      // Chủ phòng: ai đó dùng app cũ không hiểu đội theo số (server gửi kèm tên)
      case 'doi-client-cu': case 'tim-client-cu': return ten?.length ? t('or.loi.canCapNhatTen', { ten: ten.join(', ') }) : message;
      // CHÍNH mình dùng bản cũ — OnlineScreen hiện kèm nút Cập nhật (`canCapNhat`)
      case 'can-cap-nhat': return t('or.loi.canCapNhat');
      case 'not-host': return t('or.loi.notHost');
      case 'not-lobby': return t('or.loi.notLobby');
      case 'not-enough': return t('or.loi.notEnough');
      case 'doi-thieu': return t('dd.thieu');
      case 'not-ready': {
        const r = room.value;
        const ten = r?.players.filter((p) => p.id !== r.hostId && !p.ready && p.connected)
          .map((p) => tenNguoi(p)).join(', ');
        return ten ? t('or.loi.notReady', { ten }) : message;
      }
      default: return message;
    }
  }
  /** Lúc nhận tin gần nhất từ server — để dò socket "đông cứng" khi mở app lại. */
  let tinCuoiLuc = 0;
  /** Lúc app chuyển xuống nền (0 = đang hiện). */
  let anTu = 0;
  let doThucTimer: ReturnType<typeof setTimeout> | undefined;
  /** Mốc rớt đầu tiên, để biết đã im lặng đủ BANNER_AFTER_MS chưa. */
  let rotTu = 0;
  let bannerNoiLai: ReturnType<typeof setTimeout> | undefined;
  let bannerTimer: ReturnType<typeof setTimeout> | undefined;

  /** `id` là mình — hoặc (ván ĐỒNG ĐỘI) là ĐỘI của mình: engine tính điểm/mạng/thắng theo đội. */
  function laToi(id: string | null | undefined): boolean {
    if (!id || !myId.value) return false;
    if (id === myId.value) return true;
    return !!view.value?.players.find((p) => p.id === id)?.thanhVien?.includes(myId.value);
  }
  const isHost = computed(() => !!room.value && room.value.hostId === myId.value);
  const me = computed(() => room.value?.players.find((p) => p.id === myId.value) ?? null);
  const myTurn = computed(() =>
    !spectator.value && !!view.value && !!myId.value
    // ĐỒNG ĐỘI: "lượt của mình" = mình là người phải lật LÁ NÀY (`nguoiLat`), không phải đội đang đi
    && (view.value.nguoiLat !== undefined ? view.value.nguoiLat === myId.value : view.value.currentId === myId.value));

  /** Gửi tin; trả về false nếu socket không mở (tin bị bỏ). */
  function send(msg: ClientMsg): boolean {
    if (ws?.readyState !== WebSocket.OPEN) return false;
    ws.send(JSON.stringify(msg));
    return true;
  }

  /**
   * Vào lại NGAY, không đợi nhịp tim.
   *
   * Vì sao cần: nhịp tim 4 giây và chỉ kết luận socket chết sau 3 nhịp trượt —
   * tức tới 12 giây. Một lượt chỉ có 15 giây, nên người chơi có thể CHÁY TRỌN
   * LƯỢT trước khi client kịp nhận ra là mình đang nói vào chỗ không ai nghe.
   * Đúng lỗi đã bị phản ánh: "bấm rồi mà server không phản hồi, mất lượt luôn".
   */
  /**
   * Bắt đầu (hoặc tiếp tục) một đợt nối lại.
   *
   * IM LẶNG TRONG BANNER_AFTER_MS ĐẦU. Gần như mọi lần rớt là chớp nhoáng —
   * đổi sóng, wifi sang 4G, iOS treo tab một nhịp — và nối lại xong trước khi
   * người chơi kịp nhận ra. Báo ngay là mỗi lần sóng chớp lại nháy một dòng đỏ
   * giữa ván, đọc thành "mạng lởm" trong khi chẳng có gì hỏng.
   *
   * Và CHỈ BẬT MỘT LẦN cho cả đợt: hẹn giờ chỉ đặt khi chưa có đợt nào chạy
   * (`rotTu === 0`), nên hai chục lượt thử của một đợt vẫn là ĐÚNG MỘT dòng
   * thông báo, không nháy đi nháy lại theo từng lượt.
   */
  function batNoiLai(): void {
    dangNoiLai = true;
    if (rotTu) return;               // đợt cũ còn chạy: không đặt lại gì cả
    rotTu = Date.now();
    bannerNoiLai = setTimeout(() => { reconnecting.value = true; }, BANNER_AFTER_MS);
  }

  /** Nối được rồi: tắt cả cờ lẫn hẹn giờ, dòng thông báo biến mất (hoặc chưa
   *  từng kịp hiện). */
  function tatNoiLai(): void {
    dangNoiLai = false;
    rotTu = 0;
    clearTimeout(bannerNoiLai);
    bannerNoiLai = undefined;
    reconnecting.value = false;
  }

  /**
   * Gửi lại những nước lật chưa được xác nhận, sau khi nối lại xong.
   *
   * Đây là nửa còn lại của `seq`: giữ `pending` qua lần vào lại mới chỉ để cái
   * ô còn đứng đó chờ, phải có ai đó gửi lại thì nó mới thành nước đi. Giữ
   * NGUYÊN `seq` cũ, không cấp số mới — số cũ mới là thứ cho server nhận ra
   * đây vẫn là nước đi ấy chứ không phải một nước thứ hai.
   */
  function guiLaiChoGui(): void {
    for (const index of pending.value) {
      const seq = seqCuaO.get(index);
      if (seq === undefined) { unpend(index); continue; }
      if (!send({ t: 'flip', index, seq })) return;
      canhAck(index);
    }
  }

  /**
   * Canh xác nhận cho MỘT ô: server nhận được thì view về trong vài chục ms.
   *
   * Quá `FLIP_ACK_MS` mà im lặng thì GỬI LẠI — chứ không thả ô ra và bỏ nước đi
   * như bản trước. Bản trước không dám gửi lại vì tin không có danh tính (nước
   * đầu có thể đã tới, gửi lại thành lật thêm một thẻ); nay có `seq` nên server
   * bỏ được tin trùng, và gửi lại là việc đúng đắn nhất một game đi lần lượt
   * nên làm.
   *
   * Thử hai lần rồi mới `resync` (một tin nhỏ trên socket đang mở), rồi mới
   * tính tới chuyện mở lại socket. Thang này đi từ RẺ tới ĐẮT, ngược hẳn với
   * bản trước — bản trước gặp nghi ngờ đầu tiên đã mở lại socket, mà bắt tay
   * lại chính là thứ dễ hỏng nhất trên mạng yếu.
   */
  function canhAck(index: number, lan = 0): void {
    clearAck(index);
    const viewsLucBam = viewCount;
    ackTimers.set(index, setTimeout(() => {
      ackTimers.delete(index);
      if (!pending.value.has(index)) return;
      const seq = seqCuaO.get(index);
      if (seq === undefined) return unpend(index);
      if (lan < 2 && send({ t: 'flip', index, seq })) return canhAck(index, lan + 1);
      if (lan < 3 && send({ t: 'resync' })) { baoSuCo('ack_cham'); return canhAck(index, lan + 1); }
      // Hết đường rẻ: thả ô ra (ô treo ở 90 độ trông như MẤT thẻ) rồi nối lại.
      const serverConNoi = viewCount > viewsLucBam;
      unpend(index);
      baoSuCo('ack_hong');
      if (!serverConNoi) reconnectNow(t('or.mangCham'));
    }, FLIP_ACK_MS));
  }

  /** Màn đúng với trạng thái phòng — dùng khi quay về phòng mà không qua 'connecting'. */
  function phaseTheoPhong(r: RoomInfo): Phase {
    return r.status === 'lobby' ? 'lobby' : r.status === 'ended' ? 'ended' : 'playing';
  }

  /**
   * PHÒNG CÒN KHÔNG? Hỏi khi đang nối lại mà socket cứ đứt.
   *
   * Server trả 404 cho phòng đã dẹp, nhưng WebSocket không cho client đọc mã
   * HTTP — với client, phòng đã đóng trông y hệt mạng chập. Bản cũ vì thế quay
   * vòng nối lại suốt 5 phút (ROOM_LIMITS.reconnectMs) trước một phòng không
   * còn, rồi mới hiện "Mất kết nối" kèm nút Thử lại vô ích. Hỏi thẳng API thì
   * biết ngay. Thưa (mỗi 3 giây một lần) vì vòng nối lại chạy mỗi 500ms.
   */
  let kiemPhongLuc = 0;
  function kiemPhongCon(): void {
    if (!code || Date.now() - kiemPhongLuc < 3000) return;
    kiemPhongLuc = Date.now();
    const ma = code;
    void fetch(`${SERVER}/api/rooms/${ma}`)
      .then((r) => (r.ok ? r.json() as Promise<{ exists: boolean }> : null))
      .then((d) => { if (d && d.exists === false && code === ma) phongDaDong(ma); })
      .catch(() => { /* mất mạng thật: cứ để vòng nối lại lo */ });
  }

  /** Phòng không còn: về màn danh sách phòng kèm một dòng báo — như tin 'closed'. */
  function phongDaDong(ma: string): void {
    if (ws?.readyState === WebSocket.OPEN) return;   // vừa nối được thì thôi
    lyDoRoi ||= 'phong_dong';
    rotLuc = 0;
    clearStored();
    leaveSocket();
    tatNoiLai();
    reconnectDeadline = 0;
    clearAck();
    pending.value = new Set();
    seqCuaO.clear();
    room.value = null;
    view.value = null; tim.value = null;
    coThuLai.value = false;
    netTrouble.value = '';
    phase.value = 'idle';
    error.value = t('or.phongDaDong', { ma });
  }

  function reconnectNow(why: string): void {
    if (!code || !token || dangNoiLai) return;
    netTrouble.value = why;
    batNoiLai();
    connect(code, myName, token);
  }

  async function createRoom(name: string, config?: Partial<RoomConfig>): Promise<void> {
    phase.value = 'connecting';
    error.value = '';
    pendingConfig = config ?? null;
    try {
      // `?tb=` = mã máy nhận thông báo: server bỏ qua máy này khi báo "có phòng mới" (thongbao.ts)
      const tb = maMayHienTai();
      const res = await fetch(`${SERVER}/api/rooms${tb ? `?tb=${encodeURIComponent(tb)}` : ''}`, { method: 'POST' });
      if (!res.ok) throw new Error(String(res.status));
      const data = (await res.json()) as { code: string };
      muonXem = false; connect(data.code, name);
    } catch {
      phase.value = 'error';
      error.value = t('or.khongKetNoiMayChu');
    }
  }

  /**
   * Vào phòng có sẵn. Kiểm mã TRƯỚC khi mở WebSocket: mã sai thì socket chỉ
   * đóng lặng lẽ, người chơi không biết vì sao — mà trước đây còn tệ hơn, mã
   * sai được lập thành phòng mới nên họ ngồi chờ mãi một người sẽ không tới.
   */
  async function join(roomCode: string, name: string): Promise<void> {
    const c = roomCode.trim();
    phase.value = 'connecting';
    error.value = '';
    try {
      const res = await fetch(`${SERVER}/api/rooms/${c}`);
      const { exists } = (await res.json()) as { exists: boolean };
      if (!exists) {
        phase.value = 'idle';
        error.value = t('or.khongCoPhong', { ma: c });
        return;
      }
    } catch {
      // Không kiểm được (mất mạng) thì cứ thử kết nối — server vẫn chặn mã lạ
    }
    muonXem = false; connect(c, name);
  }

  function connect(roomCode: string, name: string, useToken = ''): void {
    leaveSocket();
    intentionalClose = false;
    code = roomCode;
    myName = name;
    coThuLai.value = Boolean(useToken);
    /*
     * NỐI LẠI LÀ VIỆC NGẦM — người chơi không được thấy (chủ dự án 15.10.2026).
     * Đang ở phòng chờ / màn kết quả mà đổi sang 'connecting' là màn hình nháy
     * về form nhập mã rồi mới quay lại phòng: đúng cảm giác "app tải lại" mỗi
     * lần mở app lên. Nay giữ nguyên màn đang có; từ màn lỗi mà còn ảnh phòng
     * thì về luôn màn phòng, tin `welcome`/`room`/`state` tới sẽ tự cập nhật.
     */
    if (phase.value === 'idle' || phase.value === 'error') {
      phase.value = room.value ? phaseTheoPhong(room.value) : 'connecting';
    }
    error.value = '';

    const params = new URLSearchParams({ name });
    if (useToken) params.set('token', useToken);
    // Đang ở vai NGƯỜI XEM (tự chọn, hoặc vào lúc ván đang chạy): nối lại vẫn là người xem — xem `muonXem`
    if (muonXem && !useToken) params.set('xem', '1');
    // Định danh bền của trình duyệt (xem storage.clientId): thứ duy nhất cho
    // phép cộng lịch sử ván đấu theo NGƯỜI. Không có nó thì `playerId` đổi mỗi
    // lần vào phòng, còn tên thì hai người trùng tên là một.
    params.set('cid', store.clientId());
    // Phòng thi đấu: giữ mặt sảnh đã cấp (lib/thidau.ts) — server chỉ nhận cho phòng thi đấu
    if (matVaoPhong.value?.ma === roomCode) params.set('mat', matVaoPhong.value.mat);
    // HỒ SƠ NGƯỜI CHƠI (25.11.2026): phòng thường dùng avatar + màu mình chọn (server chỉ nhận trong danh sách chung)
    else {
      const hs = store.hoSo();
      if (hs?.xong) params.set('mat', hs.mat);
    }
    { const hs = store.hoSo(); if (hs?.xong) params.set('mau', hs.mau); }
    // Huy hiệu Premium đang đeo (lib/premium.ts) — server chỉ nhận mã trong `HUY_HIEU`
    if (huyHieuDangDeo.value) params.set('hh', huyHieuDangDeo.value);
    { const tk = tkToi(); if (tk) params.set('ntk', tk); }   // mã người chơi mờ: người khác bấm avatar mở thẻ (lib/xem-nguoi)
    if (anCo.value) params.set('anco', '1');   // cờ quốc gia: nước do server đọc, mình chỉ nói có ẩn hay không (lib/co-quoc-gia)
    // Có Premium → người khác thấy hiệu ứng ghép cặp Premium của mình (lib/hieu-ung-premium.ts)
    if (daMuaPremium.value) params.set('pm', '1');
    // Ảnh Google của người đã đăng nhập (11.11.2026) — server chỉ nhận ảnh máy chủ Google
    const anh = anhHopLe(me.value?.avatar);
    if (anh) params.set('anh', anh);
    /*
     * KHAI LÀ HIỂU VIEW DẠNG GỌN. Server chỉ gửi dạng gọn cho ai khai — mặc
     * định vẫn là dạng đầy đủ.
     *
     * Bắt buộc phải có, vì web này là PWA: service worker giữ bản JS cũ trong
     * cache, nên ngay sau mỗi lần deploy luôn có người đang chạy client cũ hơn
     * server. Không có cờ này thì họ nhận `{n, o}`, đọc `view.cards` ra
     * `undefined` và thấy BÀN TRẮNG KHÔNG CÓ THẺ NÀO — đã xảy ra thật trên
     * iPhone. Luật chung: đổi dạng trên dây thì CLIENT khai, đừng để server
     * tự quyết.
     */
    params.set('pv', '1');
    /* KHAI DẠNG MẶT SAU. `bv=2` = hiểu id `<hoạ tiết>.<bảng màu>`; ai không khai
       thì server hạ về sáu tên cũ (`backVeCu`). Cùng lý do với `pv` ở trên: nếu
       server cứ gửi id mới thì client cũ trong cache không khớp class nào và mặt
       sau ra Ô TRẮNG TRƠN giữa ván. */
    params.set('bv', '2');
    /* KHAI HIỂU ĐỘI THEO SỐ (`dd=2`, 15.11.2026; `dd=1` là bản 1.7 với đội A/B). Có người chung
       đội mà ai đó trong phòng không khai mức này thì server không mở ván, nhắc họ cập nhật. */
    params.set('dd', '2');
    /* KHAI VẼ ĐƯỢC TÌM THẺ ONLINE (`tim=1`, 27.11.2026): phòng Tìm Thẻ chặn ai không khai (app cũ không có màn đó). */
    params.set('tim', '1');
    /* Chỉ để LOG server (`[ws]` ở node-server): bản web/OTA + nền tảng — biết lỗi rơi vào bản nào, máy nào. */
    params.set('v', __OTA_ID__);
    params.set('nen', nenApp);
    const s = new WebSocket(`${WS_SERVER}/ws/${roomCode}?${params}`);
    ws = s;
    doNhip.noiLai++;
    doNhip.socket = 'đang nối'; // i18n-bo-qua — bảng đo nội bộ (DoNhip), không phải chữ cho người chơi

    ws.onopen = () => {
      if (ws !== s) return;   // socket đã bị thay (xem leaveSocket)
      doNhip.socket = 'mở'; // i18n-bo-qua — bảng đo nội bộ
      moLuc = Date.now();
      startHeartbeat();
      if (rotLuc) {   // nối lại được sau một lần rớt (đang mở app)
        const giay = Math.round((Date.now() - rotLuc) / 1000);
        suKien('online_ket_noi', { ket_qua: 'noi_lai_ok', ma_dong: rotMa, giay });
        nhatKyCho = { t: 'suCo', loai: 'noi_lai', ma: rotMa, giay, may: chupNhatKy(rotLuc) };
        rotLuc = 0;
      }
    };
    ws.onmessage = (e) => {
      if (ws !== s) return;
      tinCuoiLuc = Date.now();
      // Đếm cho bảng đo (`?debug=1`). Ghi ở đây vì bật bảng lúc đã trong phòng
      // thì cái bọc `window.WebSocket` không thấy socket này nữa.
      doNhip.goi++;
      doNhip.tinCuoi = performance.now();
      const tin = JSON.parse(String(e.data)) as ServerMsg;
      const t0 = performance.now();
      handle(tin);
      // Chỉ tính gói ĐỔI BÀN: 'room'/'ping' không làm bàn thẻ render lại.
      if (tin.t === 'state' || tin.t === 'events') {
        void nextTick(() => { doNhip.tinToiDom = Math.round(performance.now() - t0); });
      }
    };
    ws.onclose = (e) => {
      if (ws !== s) return;   // onclose MUỘN của socket cũ — không được hẹn nối lại
      doNhip.socket = `đứt(${e.code})`; // i18n-bo-qua — DoNhip.vue so `startsWith('đứt')`
      doNhip.maDong = e.code;
      // 4000: bị thay bằng socket mới · 4001: tự rời · 4002: chủ phòng huỷ
      // 4003: bị chủ phòng mời ra — KHÔNG nối lại, không thì quay vào ngay
      if (intentionalClose || (e.code >= 4000 && e.code <= 4003)) return;
      if (moLuc) {
        dutNhanh = Date.now() - moLuc < SONG_ON_DINH_MS ? dutNhanh + 1 : 0;
        moLuc = 0;
        if (dutNhanh === 3) baoSuCo('chap_chon');
      }
      const cho = dutNhanh >= 2 ? CHO_CHAP_CHON[Math.min(dutNhanh - 2, CHO_CHAP_CHON.length - 1)]! : RECONNECT_EVERY_MS;
      // Tự vào lại trong hạn giữ chỗ của server (ON-07). Kể cả ở màn kết quả:
      // phòng vẫn sống, mất socket ở đó mà bỏ luôn thì "Về phòng chờ" hết cửa.
      if ((token || spectator.value) && phase.value !== 'idle') {
        /*
         * App đang nằm NỀN: cứ thử lại (máy tính đổi tab vẫn giữ được chỗ) nhưng
         * KHÔNG đếm hạn bỏ cuộc và không hẹn dòng báo — người chơi đâu có nhìn.
         * Đếm ở nền là quay lại app sau vài phút thấy ngay màn "Mất kết nối"
         * cho một phòng vẫn đang chờ mình; `onWake` mở một đợt mới, sạch.
         */
        const oNen = document.visibilityState === 'hidden';
        if (!oNen && !reconnectDeadline) reconnectDeadline = Date.now() + ROOM_LIMITS.reconnectMs;
        // Rớt lúc ĐANG MỞ app mới đếm — vào nền thì hệ điều hành cắt socket là chuyện bình thường
        if (!oNen && !rotLuc) { rotLuc = Date.now(); rotMa = e.code; }
        /*
         * APP (iOS/Android) NẰM NỀN: KHÔNG thử lại — chờ mở app lên (`onWake` mở đợt nối lại mới). Log server
         * 20.11.2026: iPhone khoá màn giữa ván vẫn mở socket mỗi 0,5 giây, hệ điều hành cắt ngay sau 0,2 giây
         * (1006, cuối cùng "closed due to suspension") — hơn trăm lượt/phút, người khác thấy "mất kết nối /
         * vào lại" nhảy liên tục. Trình duyệt máy tính đổi tab thì vẫn thử như cũ (giữ được chỗ).
         */
        if (oNen && nenApp !== 'web') { dangNoiLai = true; return; }
        if (oNen || Date.now() < reconnectDeadline) {
          if (oNen) dangNoiLai = true; else batNoiLai();
          kiemPhongCon();
          reconnectTimer = setTimeout(() => connect(code, myName, token), cho);
          return;
        }
      }
      // HẾT ĐƯỜNG. Thả nốt những ô đang chờ: nay `pending` được giữ qua các lần
      // vào lại (để gửi lại nước đi), nên chỗ này là lối duy nhất dọn nó — bỏ
      // sót là ô nằm treo ở 90 độ trên màn lỗi, trông như bàn mất thẻ.
      clearAck();
      pending.value = new Set();
      seqCuaO.clear();
      if (rotLuc) {
        suKien('online_ket_noi', { ket_qua: 'noi_lai_hong', ma_dong: rotMa || e.code, giay: Math.round((Date.now() - rotLuc) / 1000) });
        rotLuc = 0;
      }
      phase.value = 'error';
      error.value ||= t('or.matKetNoiPhong');
    };
    ws.onerror = () => { /* onclose sẽ lo */ };
  }

  function handle(msg: ServerMsg): void {
    // MÁY THẢ EMOJI (bot-chat, 01.12.2026): tắt "Máy thả emoji" ở Cài đặt là máy trong phòng im trên máy mình
    // (01.12.2026, đề xuất 122 kịch bản: máy nói cả câu nói nhanh — tắt thì im cả câu)
    if ((msg.t === 'emoji' || msg.t === 'say') && !botChatBat.value && room.value?.players.some((p) => p.id === msg.from && p.may)) return;
    switch (msg.t) {
      case 'welcome':
        myId.value = msg.playerId;
        token = msg.token;
        if (nhatKyCho) { send(nhatKyCho); nhatKyCho = null; }
        // Khán giả không có token nhưng VẪN nối lại được (vào lại không token =
        // lại làm khán giả, hoặc thành người chơi nếu phòng chờ có chỗ).
        coThuLai.value = true;
        if (msg.spectator && !spectator.value) moChucNang('online_xem');   // THỐNG KÊ: vào xem trận (trước khi gán — nối lại không đếm lần nữa)
        spectator.value = !!msg.spectator;
        if (msg.spectator) muonXem = true;   // đã là người xem thì GIỮ vai đó tới khi tự bấm "Vào chơi"
        if (baoSangXem) { baoSangXem = false; if (msg.spectator) error.value = t('or.dong.sang-xem'); }
        tatNoiLai();
        reconnectDeadline = 0;
        room.value = msg.room;
        layLoatTuServer(msg.room);
        // Bộ đếm phải nằm TRÊN con số server đang giữ, không thì nước đi mới bị
        // chốt chống trùng nuốt — xem `flipSeq`.
        if (typeof msg.flipSeq === 'number' && msg.flipSeq >= flipSeq) flipSeq = msg.flipSeq + 1;
        guiLaiChoGui();
        if (msg.spectator) {
          // Khán giả: phòng đã bắt đầu / đầy — chỉ xem, không lưu phiên.
          // Phòng chờ đầy thì ở màn PHÒNG CHỜ (bản cũ đưa vào màn chơi không bàn).
          phase.value = phaseTheoPhong(msg.room);
          break;
        }
        phase.value = msg.room.status === 'lobby' ? 'lobby' : phase.value;
        luuPhien();
        // Bàn chơi host đã chọn trong wizard trước khi tạo phòng
        if (pendingConfig && msg.room.hostId === msg.playerId) {
          send({ t: 'config', config: pendingConfig });
          pendingConfig = null;
        }
        break;

      case 'room':
        // Ai đó bấm sẵn sàng hay huỷ: phát tiếng cho CẢ PHÒNG nghe. Trước đây
        // bấm xong im lặng nên không ai biết đối phương đã sẵn sàng hay chưa.
        announceReady(msg.room);
        // Lời từ chối ("Chưa sẵn sàng: …") chỉ đúng tới lần phòng đổi kế tiếp —
        // để lại là nó nằm dưới phòng chờ cả khi người kia đã sẵn sàng.
        if (loiTam) { loiTam = false; error.value = ''; }
        /* Vào phòng XONG thì phải có tiếng báo: bấm "Vào phòng chơi" rồi màn
           hình đổi lặng lẽ, người chơi không biết mình đã vào hay còn đang chờ.
           Chỉ kêu LẦN ĐẦU của mỗi phiên — `room` về liên tục mỗi khi ai đó bấm
           sẵn sàng hay đổi cấu hình, kêu mỗi lần là thành ồn. */
        if (!daVaoPhong) { daVaoPhong = true; sfx.go(); }
        room.value = msg.room;
        layLoatTuServer(msg.room);
        /*
         * KHÁN GIẢ Ở LẠI LÀM KHÁN GIẢ khi phòng về phòng chờ (23.11.2026, chủ dự án: "vào phòng với tư cách người xem thì
         * kết thúc lại là tư cách người chơi"). Bản cũ tự nối lại không token để thành người chơi ngay khi có chỗ. Nay
         * phòng chờ hiện thẻ "Bạn đang xem" + nút "Vào chơi" (`vaoChoi`) — đổi vai là việc người dùng tự bấm.
         */
        if (msg.room.status === 'lobby') {
          phase.value = 'lobby';
          // "Về phòng chờ" sau ván: kết ván đã xoá phiên và lau ?room= — ghi lại,
          // không thì app bị tắt / F5 lúc này là mất chỗ (và chủ phòng mất phòng).
          if (!spectator.value && token && !location.search.includes('room=')) {
            ghiUrl(`${location.pathname}?room=${code}`);
          }
          view.value = null; tim.value = null;          // "Chơi lại" đưa cả phòng về lobby — bỏ view ván cũ
          countdown.value = null;
        }
        if (msg.room.status === 'playing') {
          countdown.value = null;     // hết đếm ngược, ván chạy thật
          phase.value = 'playing';
        }
        if (msg.room.status === 'ended') endSession();
        else if (!spectator.value && token) luuPhien();   // ảnh phòng + hạn phiên luôn mới
        break;

      case 'tim':
        /*
         * Đã RỜI phòng (bấm thoát, phòng đóng) mà tin Tìm Thẻ tới muộn → BỎ. Server phát tin này mỗi lần đổi nhịp (dày hơn
         * `state` của ghép cặp nhiều): nhận vào là `phase` nhảy lại 'playing' khi không còn phòng — màn ván ghép cặp
         * TRỐNG (đồng hồ 0:00) hiện ra, đúng ảnh chủ dự án gửi 27.11.2026 sau khi thoát ra vào lại.
         */
        if (!room.value || room.value.config.kieu !== 'tim' || phase.value === 'idle' || phase.value === 'error') break;
        baoBoLuotTim(tim.value, msg.view);
        tim.value = msg.view;
        timNhanLuc.value = performance.now();
        phase.value = 'playing';
        if (msg.view.pha === 'xong') endSession();
        break;

      case 'state': {
        const v = unpackView(msg.view);
        view.value = v;
        settlePending(v);
        syncTurnClock(v);
        if (v.status === 'playing' || room.value?.status === 'countdown') phase.value = 'playing';
        if (v.summary) endSession();
        break;
      }

      case 'countdown':
        /*
         * Ván mới có thể bắt đầu THẲNG từ màn kết quả (mọi người bấm Chơi lại),
         * mà kết ván đã xoá phiên (`endSession`). Ghi lại ngay, không thì F5 giữa
         * ván mới là thành người lạ — một người hoá hai.
         */
        if (!spectator.value && token) luuPhien();
        // Ván mới: chuỗi ghép liền tính lại từ 0 (08.12.2026, chủ dự án: "streak 7 từ ván trước, sang ván sau lên 8 luôn dù là
        // thẻ đầu tiên") — trước đây `chuoiOnline` sống qua các ván "Chơi lại".
        chuoiOnline.clear();
        countdown.value = {
          endsAt: Date.now() + msg.endsInMs,
          // Ván ĐỘI: server báo mã ĐỘI (`doi-N`) — người lật đầu tiên là `nguoiLat` của view
          firstId: view.value?.nguoiLat || msg.firstId,
          firstName: tenHien(view.value?.nguoiLat || msg.firstId) || msg.firstName
        };
        phase.value = 'playing';
        // "Sắp bắt đầu": nốt đầu của câu đếm ngược, không dùng ding-dong chuyển
        // lượt — hai việc khác nhau thì không nên cùng một tiếng.
        sfx.countdown(5);
        break;

      case 'predeal':
        // Cả bàn, gửi khi bàn ĐỔI CHỖ THẺ (xáo thẻ, thẻ Tráo đổi) và mỗi khi
        // server nói riêng với một socket. Trước đây gửi kèm MỌI view — đúng
        // nhưng tốn ~1KB thừa sau mỗi nước lật trên bàn 88 thẻ, vì bàn có đổi
        // đâu. Vẫn không cần lớp đồng bộ nào: cứ nhận là thay trọn bản đồ.
        predeal.value = new Map(
          Object.entries(msg.symbols).map(([i, sym]) => [Number(i), sym]),
        );
        break;

      case 'events': {
        const v = unpackView(msg.view);
        applyEvents(msg.events, v);
        view.value = v;
        settlePending(v);
        syncTurnClock(v);
        if (v.status === 'playing') phase.value = 'playing';
        break;
      }

      case 'closed':
        /*
         * BỊ CHUYỂN SANG XEM (25.11.2026): bot phòng chờ lâu mà mình chưa sẵn sàng → server thu ghế kèm mã `sang-xem`.
         * Không về sảnh: nối lại ngay vào chính phòng đó làm NGƯỜI XEM, kèm một dòng báo (hiện ở tin `welcome` kế).
         */
        if (msg.code === 'sang-xem' && code) {
          const ma = code, ten = myName;
          token = '';
          clearStored();
          muonXem = true;
          baoSangXem = true;
          moChucNang('online_sang_xem');
          connect(ma, ten);
          break;
        }
        lyDoRoi ||= msg.code === 'kicked' ? 'bi_kick' : 'chu_huy';
        /*
         * Phòng đóng (chủ phòng huỷ) hoặc bị mời ra: về MÀN CHỜ kèm một dòng
         * báo, không phải màn lỗi.
         *
         * `phase = 'idle'` chứ không phải `'error'`: đây không phải sự cố, chỉ
         * là phòng hết. Đẩy vào màn lỗi thì người chơi nhìn thấy nút "Thử lại"
         * cho một phòng không còn tồn tại — còn ở màn chờ thì họ thấy ngay
         * danh sách phòng khác và nút tạo phòng mới.
         */
        const maDong = room.value?.code || code || undefined;
        clearStored();
        leaveSocket();
        room.value = null;
        view.value = null; tim.value = null;
        coThuLai.value = false;
        phase.value = 'idle';
        if (msg.code === 'kicked' || msg.code === 'cancelled') {
          error.value = '';
          phongDong.value = { code: msg.code, ma: maDong };
        } else error.value = msg.code ? td(`or.dong.${msg.code}`) : msg.message;
        break;

      case 'emoji': {
        const sender = room.value?.players.find((p) => p.id === msg.from);
        if (sender?.may && msg.tinh) ghiBotNoi(sender.may, msg.tinh as BotChatTinh, 'online', msg.combo ? 'combo' : 'emoji');
        const moi = {
          from: msg.from,
          name: msg.ten ?? tenHien(msg.from),   // `ten`: emoji của người xem (không có chip)
          emoji: msg.emoji,
          key: ++bongKey
        };
        emojiBong.value = [...emojiBong.value.filter((b) => b.from !== msg.from), moi];
        // Emoji và câu nói đứng CÙNG MỘT CHỖ trên mặt (lib/neo-bong.ts) → cái mới THAY cái cũ của người đó
        loiNoi.value = loiNoi.value.filter((x) => x.from !== msg.from);
        clearTimeout(bongHen.get(msg.from));
        bongHen.set(msg.from, setTimeout(() => {
          emojiBong.value = emojiBong.value.filter((b) => b.from !== msg.from);
          bongHen.delete(msg.from);
        }, BONG_MS));
        // Của MÌNH thì đã kêu lúc bấm (sendEmoji) — kêu lại lúc server dội về là HAI tiếng (lỗi 18.10.2026)
        if (msg.from !== myId.value) sfx.select();
        break;
      }

      case 'say': {
        const sender = room.value?.players.find((p) => p.id === msg.from);
        if (sender?.may && msg.tinh) ghiBotNoi(sender.may, msg.tinh as BotChatTinh, 'online', msg.combo ? 'combo' : 'noi');
        const name = tenHien(msg.from);
        loiNoi.value = [...loiNoi.value.filter((x) => x.from !== msg.from), { from: msg.from, id: msg.id, name, key: ++loiNoiKey }];
        emojiBong.value = emojiBong.value.filter((b) => b.from !== msg.from);   // cùng chỗ với bong bóng emoji — thay nhau
        clearTimeout(loiNoiHen.get(msg.from));
        // 3,2 giây: đủ đọc một câu ngắn, không đủ lâu để che bàn thẻ
        loiNoiHen.set(msg.from, setTimeout(() => {
          loiNoi.value = loiNoi.value.filter((x) => x.from !== msg.from);
          loiNoiHen.delete(msg.from);
        }, 3200));
        if (msg.from !== myId.value) sfx.select();   // câu của mình đã kêu lúc bấm (sendSay)
        break;
      }

      /* ĐỒNG ĐỘI: đồng đội chỉ một lá — server chỉ gửi cho đồng đội, đội kia không nhận. */
      case 'chi':
        chiThe.value = { from: msg.from, index: msg.index, key: (chiThe.value?.key ?? 0) + 1 };
        break;

      case 'error':
        error.value = loiServer(msg.code, msg.message, msg.ten);
        canCapNhat.value = msg.code === 'can-cap-nhat';
        loiTam = true;
        break;

      case 'nhac':
        // Chủ phòng nhắc mình bấm Sẵn sàng — OnlineScreen hiện dải báo + rung + nút nhịp sáng
        nhacTu.value = { ten: msg.from, so: (nhacTu.value?.so ?? 0) + 1 };
        return;
      case 'pong':
        if (pingSentAt) {
          pingSamples.push(Math.round(performance.now() - pingSentAt));
          if (pingSamples.length > 5) pingSamples.shift();
          const sorted = [...pingSamples].sort((a, b) => a - b);
          ping.value = sorted[Math.floor(sorted.length / 2)]!;
          pingSentAt = 0;
          pingLost.value = 0;
          dungTu.value = 0;   // nghe lại được: đồng hồ chạy tiếp
        }
        break;
    }
  }

  function syncTurnClock(v: GameView): void {
    turnDeadline.value = v.turnTimeLeft === null ? 0 : Date.now() + v.turnTimeLeft * 1000;
    // View về = server còn nghe: xoá cờ sự cố và ghi mốc. Hẹn giờ của từng ô do
    // settlePending() dọn theo trạng thái thật.
    viewCount++;
    netTrouble.value = '';
    dungTu.value = 0;   // view về = server còn nghe, đồng hồ hết lý do đứng
    elapsedMark.value = { sec: v.elapsed, at: Date.now() };
    peekDeadline.value = v.peekLeft === null ? 0 : Date.now() + v.peekLeft * 1000;
  }

  function applyEvents(events: PublicEvent[], viewMoi?: GameView): void {
    let frozenId: string | null = null;
    let turnId: string | null = null;
    for (const e of events) {
      switch (e.type) {
        case 'flip':
          // Thẻ mình tự bấm đã phát tiếng ngay lúc bấm rồi; phát lại là nghe đôi
          if (!pending.value.has(e.index)) sfx.flip();
          /*
           * BÁO RA LÁ ĐỐI THỦ VỪA MỞ. Người chơi phản ánh: bàn nhiều thẻ thì
           * không thấy đối phương mở lá nào, tới lượt mình đã quên mất. Loé cho
           * MỌI lá vừa mở, kể cả lá của chính mình — với mình nó thành dấu xác
           * nhận server đã nhận nước đi.
           */
          /*
           * "CỦA AI" quyết định hiệu ứng mạnh tới đâu: lá của CHÍNH MÌNH thì
           * ngón tay đã biết nó ở đâu, chỉ cần một nhịp xác nhận; lá của ĐỐI
           * THỦ mới là thứ phải bắt được mắt ở bàn 88 thẻ.
           *
           * Sự kiện `flip` KHÔNG mang `playerId` (payload cố ý gọn — xem NF-04),
           * nên nhận ra lá của mình bằng `pending`: lá mình bấm nằm trong đó cho
           * tới khi server xác nhận, mà tin xác nhận CHÍNH LÀ sự kiện này — ngay
           * dòng trên cũng đang dựa vào đúng tính chất ấy để khỏi kêu hai tiếng.
           */
          vuaMo.value = {
            index: e.index,
            key: (vuaMo.value?.key ?? 0) + 1,
            cuaToi: pending.value.has(e.index)
          };
          break;
        case 'match': {
          const streak = 1 + (view.value?.players.find((p) => p.id === e.playerId)?.bestStreak ?? 0);
          sfx.match(Math.min(streak, 4));
          if (e.playerId === myId.value) rung.ghep(streak);
          else if (view.value?.nguoiLat !== undefined && laToi(e.playerId)) rung.ghep(streak);   // Đồng đội: cặp của ĐỘI mình
          lastGain.value = { amount: e.gained, index: e.indices[1], index2: e.indices[0], chuoi: (chuoiOnline.get(e.playerId) ?? 0) + 1, ai: e.playerId, key: (lastGain.value?.key ?? 0) + 1 };
          // Hiệu ứng Premium: cặp của MÌNH khi mình có Premium, cặp của NGƯỜI KHÁC khi server báo họ có (`pm`) — người chưa có
          // Premium nhìn thấy hiệu ứng của bạn chơi là biết có thứ này (chủ dự án duyệt 26.11.2026)
          {
            const n = (chuoiOnline.get(e.playerId) ?? 0) + 1;
            chuoiOnline.set(e.playerId, n);
            const coPm = e.playerId === myId.value ? daMuaPremium.value : !!room.value?.players.find((p) => p.id === e.playerId)?.pm;
            if (coPm) bungGhep(e.indices, n);
          }
          break;
        }
        case 'miss': {
          // Trượt: chuỗi của người vừa lật về 0 (view mới chưa gán nên currentId vẫn là người đó)
          if (view.value?.currentId) chuoiOnline.set(view.value.currentId, 0);
          sfx.miss();
          // View mới chưa gán nên currentId vẫn là người vừa lật
          if (myTurn.value) rung.sai();
          wrongPair.value = e.indices;
          /*
           * Chụp symbol từ `viewMoi` — view ĐI KÈM tin này — chứ không phải
           * `view.value`: chỗ này chạy TRƯỚC khi view mới được gán, nên
           * `view.value` còn là view cũ, chưa có lá thứ hai.
           */
          const ghim = new Map(giuMo.value);
          for (const i of e.indices) {
            const sym = viewMoi?.cards.find((c) => c.index === i)?.symbol;
            if (sym) ghim.set(i, sym);
          }
          giuMo.value = ghim;
          const het = e.indices;
          setTimeout(() => {
            wrongPair.value = [];
            const con = new Map(giuMo.value);
            for (const i of het) con.delete(i);
            giuMo.value = con;
          }, e.hideAfterMs);
          break;
        }
        /*
         * XÁO THẺ trong phòng online — thiếu nhánh này là cả phòng thấy bàn tự
         * đổi chỗ mà KHÔNG hiệu ứng, không tiếng gì: mặt sau mọi lá giống hệt
         * nhau nên họ chỉ kết luận là mình nhớ sai. Đúng lỗi đã bị phản ánh:
         * "ghi là xáo 2 lần mà lại không xáo".
         */
        case 'shuffle':
          /*
           * XÁO THẺ LÀ PHẢI THẢ HẾT GHIM.
           *
           * `giuMo` ghim "lá ở ô số i đang mở, biểu tượng là X" để hai lá lật
           * sai được xem đủ 1,5 giây. Nhưng xáo thẻ (và thẻ Tráo đổi) đổi CHỖ
           * các lá, nên ngay sau đó ô số i là một lá khác — cái ghim biến thành
           * "mở một lá không liên quan, hiện biểu tượng của lá đã đi chỗ khác".
           * Đó là lộ bài sai chỗ, và cũng là đường ra ô trắng trơn khi biểu
           * tượng cũ không còn hợp với lá mới.
           */
          giuMo.value = new Map();
          sfx.swap();
          swapPair.value = { a: e.affected[0], b: e.affected[1], key: (swapPair.value?.key ?? 0) + 1 };
          setTimeout(() => { swapPair.value = null; }, 1200);   // khớp swap-move 1,15 s (CardTile)
          break;
        case 'power':
          if (e.power === 'bomb') sfx.bomb();
          else if (e.power === 'freeze') sfx.freeze();
          else if (e.power === 'swap') sfx.swap();
          else sfx.power();
          // Mặt sau mọi lá bài giống hệt nhau, nên không có hiệu ứng thì cả
          // phòng không ai biết vừa có hai thẻ đổi chỗ (giống chơi đơn)
          if (e.power === 'swap' && e.affected.length === 2) {
            swapPair.value = { a: e.affected[0]!, b: e.affected[1]!, key: (swapPair.value?.key ?? 0) + 1 };
            setTimeout(() => { swapPair.value = null; }, 1200);   // khớp swap-move 1,15 s (CardTile)
          }
          break;
        case 'turn':
          if (e.skipped) frozenId = e.playerId;
          else { turnId = e.playerId; sfx.turn(); }
          break;
        case 'turn-timeout':
          sfx.miss();
          break;
        case 'time-bonus':
          timeBonusFor.value = { playerId: e.playerId, key: (timeBonusFor.value?.key ?? 0) + 1 };
          setTimeout(() => { timeBonusFor.value = null; }, 1400);
          break;
        case 'life-gain': {
          sfx.lifeGain();
          lifeGain.value = { name: tenHien(e.playerId), key: (lifeGain.value?.key ?? 0) + 1 };
          setTimeout(() => { lifeGain.value = null; }, 3200);
          break;
        }
        /*
         * MẤT MẠNG: người chơi đang nhìn bàn thẻ chứ không nhìn chip người chơi,
         * nên số tim bớt đi một là thứ gần như không ai để ý. Chỉ kêu tiếng khi
         * MÌNH mất — mất mạng của đối thủ là tin vui, không đáng giật mình.
         */
        case 'life-lost': {
          if (laToi(e.playerId)) sfx.lifeLost();
          lifeLost.value = {
            name: tenHien(e.playerId), left: e.livesLeft, cuaToi: laToi(e.playerId),
            key: (lifeLost.value?.key ?? 0) + 1
          };
          setTimeout(() => { lifeLost.value = null; }, 2600);
          break;
        }
        case 'end': {
          const draw = isDraw(e.summary.ranking);
          // Tỷ số cả loạt trong phòng: chủ phòng bấm "chơi lại" nhiều ván nên
          // đây là con số người trong phòng thực sự theo dõi. Giữ ở client theo
          // TÊN (id đổi khi vào lại phòng), hoà thì không ai được cộng.
          // 23.11.2026: server mới TỰ ĐẾM (RoomInfo.soVan + players[].thang, xem `layLoatTuServer`) — khán giả / người vào
          // sau cũng thấy đúng tỷ số. Chỉ còn tự cộng ở đây khi nối vào server cũ.
          if (!loatTuServer) soVanLoat.value++;
          const champName = e.summary.ranking[0]?.name;
          if (champName && !draw && !loatTuServer) {
            seriesWins.value = { ...seriesWins.value, [champName]: (seriesWins.value[champName] ?? 0) + 1 };
          }
          const iLead = laToi(e.summary.ranking[0]?.id);
          if (draw) sfx.win();                     // hoà: mừng nhẹ, không fanfare
          else if (iLead || spectator.value) sfx.victory();   // người xem: mừng người thắng (15.12.2026)
          // Thua: tiếng do KetCucFx phát theo biến thể (TIENG_BIEN_THE), không phát ở đây
          // Điểm của CHÍNH mình được cộng vào tổng tích luỹ — chơi online cả
          // buổi mà tổng không nhích thì không mở được theme nào
          store.addScore(e.summary.ranking.find((p) => p.id === myId.value)?.score ?? 0);
          endSession();
          break;
        }
      }
    }
    if (turnId) {
      const find = (id: string | null) => room.value?.players.find((p) => p.id === id);
      const p = find(turnId);
      /*
       * Bàn chơi CHUNG MÁY (useGameSession) thì ngược lại, vẫn báo MỌI lượt: ở
       * đó banner là lời gọi đưa máy cho người kế tiếp, không có khái niệm
       * "lượt của bạn". Công tắc `BAO_LUOT_NGUOI_KHAC` ở đầu file chỉ chỉnh
       * ván ONLINE.
       */
      const coDongBang = find(frozenId) !== undefined;
      if (p && (BAO_DEN_LUOT || coDongBang)) {
        turnBanner.value = {
          name: p.id === myId.value ? t('or.banThuong') : tenNguoi(p),
          avatar: p.avatar ?? '', id: p.id,
          frozen: frozenId && find(frozenId) ? tenHien(frozenId) : null,
          key: (turnBanner.value?.key ?? 0) + 1
        };
        clearTimeout(bannerTimer);
        bannerTimer = setTimeout(() => { turnBanner.value = null; }, 1500);
      }
    }
  }

  /** Ghi phiên (token) để đóng tab / F5 vẫn vào lại đúng chỗ. */
  function luuPhien(): void {
    try {
      localStorage.setItem(SESSION_KEY, JSON.stringify({
        code, token, name: myName, luc: Date.now(),
        ...(room.value && myId.value ? { phong: room.value, id: myId.value } : {}),
        // Bàn chỉ lưu khi giữa ván — đúng thứ cần để mở lại app là VẼ NGAY bàn.
        ...(room.value && room.value.status !== 'lobby' && view.value ? { ban: view.value } : {})
      } satisfies StoredSession));
    } catch { /* chế độ riêng tư chặn ghi */ }
  }

  function clearStored(): void {
    try { localStorage.removeItem(SESSION_KEY); } catch { /* bỏ qua */ }
  }

  /**
   * Ván đã kết thúc: xoá phiên + làm sạch URL để F5/quay lại không bị hút
   * ngược vào màn kết thúc của trận cũ nữa.
   */
  function endSession(): void {
    phase.value = 'ended';
    clearStored();
    if ((location.search + urlApp()).includes('room=')) ghiUrl(location.pathname);   // cả URL app đang nhớ (Back đã kéo location lùi)
  }

  /**
   * Có phiên dở dang trong localStorage (reload trang, hay đóng tab mở lại)?
   * `matchCode`: chỉ resume nếu đúng phòng đó (khi vào bằng link mời).
   */
  /**
   * Có phiên cũ để vào lại không — TRẢ LỜI ĐỒNG BỘ, không kết nối gì cả.
   *
   * Màn online cần biết điều này ở nhịp dựng ĐẦU TIÊN. `resumeStored()` chỉ chạy
   * trong `onMounted`, mà tới lúc đó khung đầu tiên đã vẽ xong rồi: F5 giữa
   * phòng thì `?room=CODE` làm màn "🎉 Bạn được mời vào phòng" loé lên một cái
   * rồi mới nhảy vào phòng — giật và khó hiểu, vì người ta có được ai mời đâu,
   * họ đang ngồi trong phòng đó.
   */
  function coPhienLuu(matchCode?: string): boolean {
    const s = docPhien();
    return !!s && (!matchCode || s.code === matchCode);
  }

  function resumeStored(matchCode?: string): boolean {
    const s = docPhien();
    if (!s) return false;
    if (matchCode && s.code !== matchCode) return false;
    token = s.token;
    /*
     * VẼ NGAY PHÒNG CHỜ từ ảnh lần cuối, rồi nối lại NGẦM. Không có bước này thì
     * mở lại app (bị hệ điều hành tắt khi nằm nền) là thấy màn "Đang vào lại
     * phòng…" — đúng thứ chủ dự án không muốn người chơi thấy. Giữa ván thì vẽ
     * từ bàn đã lưu (`ban`, ghi lúc app xuống nền); `state` tới là thay.
     * Ảnh sai (phòng đã đổi) thì tin `welcome` vài trăm ms sau ghi đè; phòng đã
     * đóng thì `kiemPhongCon` đưa về danh sách kèm dòng báo.
     */
    const dungPhong = !!s.phong && !!s.id && s.phong.code === s.code;
    if (dungPhong && s.phong!.status === 'lobby') {
      room.value = s.phong!;
      myId.value = s.id!;
      phase.value = 'lobby';
      daVaoPhong = true;            // đã ở trong phòng từ trước, đừng kêu "vào phòng"
    } else if (dungPhong && s.ban && s.phong!.status !== 'ended') {
      room.value = s.phong!;
      myId.value = s.id!;
      view.value = s.ban;
      phase.value = 'playing';
      daVaoPhong = true;
    }
    connect(s.code, s.name, s.token);
    return true;
  }

  /** Chất lượng mạng của MÌNH, gộp thành ba mức cho UI. */
  const netQuality = computed<'good' | 'ok' | 'bad' | 'lost'>(() => {
    if (pingLost.value >= 2) return 'lost';
    const p = ping.value;
    if (p === null) return 'ok';
    // Mốc theo mạng thật: dưới 100ms là "tốt". Trần "chậm" 400ms (21.11.2026, chủ dự án): server chính đã
    // sang Dallas, người chơi ở Việt Nam thường ~230–290ms — mốc cũ 250ms làm gần như ai cũng hiện "chậm".
    if (p < 100) return 'good';
    if (p < 400) return 'ok';
    return 'bad';
  });

  /*
   * HIỂN THỊ ỔN ĐỊNH (18.10.2026, chủ dự án: "thời gian ping ms cứ nháy liên tục"). Số đo thô đổi
   * theo từng nhịp và về `null` mỗi lần socket mở lại, nên số ms nhảy `···` ↔ số và chấm đổi màu
   * liên tục. Màn hình đọc HAI giá trị đã làm êm: số giữ giá trị cuối thêm 4 giây khi đang nối lại;
   * chấm/dòng "mất mạng" chỉ đổi khi trạng thái mới GIỮ được 1,5 giây (2,5 giây với 'lost').
   * Cơ chế nối lại vẫn đọc số đo thô — chỉ phần nhìn được làm êm.
   */
  const pingHien = ref<number | null>(null);
  let henPing: ReturnType<typeof setTimeout> | undefined;
  watch(ping, (p) => {
    clearTimeout(henPing);
    if (p !== null) { pingHien.value = p; return; }
    henPing = setTimeout(() => { if (ping.value === null) pingHien.value = null; }, 4000);
  }, { immediate: true });
  const netHien = ref<'good' | 'ok' | 'bad' | 'lost'>(netQuality.value);
  let henNet: ReturnType<typeof setTimeout> | undefined;
  watch(netQuality, (q) => {
    clearTimeout(henNet);
    if (q === netHien.value) return;
    henNet = setTimeout(() => { netHien.value = netQuality.value; }, q === 'lost' ? 2500 : 1500);
  });
  onScopeDispose(() => { clearTimeout(henPing); clearTimeout(henNet); });

  function leaveSocket(): void {
    clearTimeout(reconnectTimer);
    // GIỮ `pending` qua lần vào lại — trước đây xoá sạch ở đây, nên chớp mạng
    // đúng lúc bấm là cú bấm bốc hơi. Nay nước đi được GỬI LẠI sau khi nối
    // (`guiLaiChoGui`), an toàn nhờ chốt chống trùng theo `seq` ở server. Vẫn
    // xoá hẹn giờ: hẹn cũ đếm từ trước lúc rớt, để lại là nó nổ ngay khi vừa về.
    clearAck();
    stopHeartbeat();
    moLuc = 0;   // socket cũ bị bỏ chủ động — không để lần mở hỏng kế tiếp bị tính là "đứt nhanh" của nó
    if (ws) {
      intentionalClose = true;
      /*
       * GỠ HẾT HANDLER TRƯỚC KHI ĐÓNG (21.11.2026, vòng nối lại vô hạn — log server: iPhone mở socket mới mỗi
       * 0,3–1 giây, người trong phòng thấy mình "nháy" liên tục). `onclose` của socket cũ chạy BẤT ĐỒNG BỘ, SAU
       * khi `connect()` đã đặt lại `intentionalClose = false` cho socket mới → nó tưởng rớt mạng, hẹn `connect()`
       * → lần đó đóng socket mới đang mở dở → onclose của nó lại muộn → lặp mãi. Socket đã bỏ thì im hẳn.
       */
      ws.onopen = null; ws.onmessage = null; ws.onclose = null; ws.onerror = null;
      try { ws.close(); } catch { /* đã đóng */ }
      ws = null;
    }
  }

  /**
   * Thử nối lại bằng tay sau khi đã báo mất kết nối. Đặt lại cả hạn lẫn bộ đếm
   * backoff, vì đây là một lượt thử MỚI do người chơi chủ động — giữ hạn cũ thì
   * bấm xong lại rơi thẳng về 'error'.
   */
  function retry(): void {
    if (!code || (!token && !spectator.value)) return;
    reconnectDeadline = 0;
    batNoiLai();
    error.value = '';
    connect(code, myName, token);
  }

  /**
   * Rời phòng CÓ BÁO server và CHỜ XÁC NHẬN. Không tin `send()`: mất mạng mà socket vẫn báo
   * OPEN (đo được — cắt mạng thì socket không đóng) là tin đi vào chỗ trống. Server xác nhận
   * bằng cách đóng socket mã 4001 (đã rời) / 4002 (đã đóng phòng). Gửi xong TÁCH socket khỏi
   * composable (không tự nối lại, không đụng state) rồi chờ tối đa 1,5 giây; không có mã đó →
   * ghi ROI_CHO_KEY để `guiRoiCho` báo bù. Giao diện chuyển màn NGAY, không đợi.
   */
  function roiCoBao(loai: 'cancel' | 'leave'): void {
    lyDoRoi ||= loai === 'cancel' ? 'huy_phong' : 'tu_roi';
    const s = ws, maPhong = code, tk = token, ten = myName;
    const ghi = (): void => {
      if (!maPhong || !tk) return;
      try {
        localStorage.setItem(ROI_CHO_KEY, JSON.stringify({ code: maPhong, token: tk, name: ten, loai, luc: Date.now() } satisfies RoiCho));
      } catch { /* chế độ riêng tư */ }
    };
    if (s && s.readyState === WebSocket.OPEN && maPhong && tk) {
      ws = null;                           // leave() bên dưới không đóng nó — ta còn chờ xác nhận
      let xacNhan = false;
      s.onmessage = null;
      const henCho = setTimeout(() => { if (!xacNhan) { ghi(); try { s.close(); } catch { /* */ } } }, 1500);
      s.onclose = (e) => {
        clearTimeout(henCho);
        if (e.code === 4001 || e.code === 4002) xacNhan = true;
        else if (!xacNhan) ghi();
      };
      try { s.send(JSON.stringify({ t: loai })); } catch { ghi(); }
    } else ghi();
    leave();
  }

  /**
   * Thoát KHÔNG qua hộp hỏi (màn lỗi / đang nối / ván đã xong): còn phiên ở một phòng đang sống
   * thì báo `leave` (gỡ đúng mình, không đóng phòng của người khác) — trước đây chỉ `leave()` trơn,
   * xoá phiên mà server không hề biết.
   */
  function thoatPhong(): void {
    /*
     * KỂ CẢ KHI VÁN ĐÃ XONG (14.11.2026, chủ dự án: "tạo phòng, chơi, rời phòng rồi vào vẫn thấy
     * phòng đang chờ, vào thì thấy tôi cũ đang đứt mạng"). Trước đây màn kết quả thoát bằng `leave()`
     * trơn — đúng hồi hết ván + 0 socket là server xoá phòng. Từ 09.11 server GIỮ phòng khi cả phòng
     * ra ngoài app sau ván (đưa về phòng chờ, giữ đủ người 15 phút), mà nó không phân biệt được
     * "app vào nền" với "bấm Thoát phòng" — cả hai chỉ là socket đóng. Phải NÓI rõ là mình rời.
     */
    if (token && code) roiCoBao('leave');
    else leave();
  }

  /** Báo bù lời rời phòng chưa tới server (xem ROI_CHO_KEY). Xong (hoặc hết hạn) thì xoá. */
  async function guiRoiCho(): Promise<void> {
    let r: RoiCho | null = null;
    try { r = JSON.parse(localStorage.getItem(ROI_CHO_KEY) ?? 'null') as RoiCho | null; } catch { r = null; }
    if (!r?.code || !r.token) return;
    const xoa = (): void => { try { localStorage.removeItem(ROI_CHO_KEY); } catch { /* bỏ qua */ } };
    if (Date.now() - r.luc > HAN_ROI_CHO_MS) { xoa(); return; }
    await new Promise<void>((xong) => {
      const p = new URLSearchParams({ name: r!.name, token: r!.token, cid: store.clientId(), pv: '1', bv: '2', dd: '2' });
      let s: WebSocket;
      try { s = new WebSocket(`${WS_SERVER}/ws/${r!.code}?${p}`); } catch { xong(); return; }
      const het = setTimeout(() => { try { s.close(); } catch { /* */ } xong(); }, 4000);
      s.onmessage = (e) => {
        let m: { t?: string } | null = null;
        try { m = JSON.parse(String(e.data)); } catch { /* bỏ qua */ }
        if (m?.t === 'welcome') {
          s.send(JSON.stringify({ t: r!.loai }));
          xoa();
          setTimeout(() => { try { s.close(); } catch { /* */ } clearTimeout(het); xong(); }, 300);
        } else if (m?.t === 'closed' || m?.t === 'error') { xoa(); }
      };
      s.onerror = () => { clearTimeout(het); xong(); };
      s.onclose = () => { clearTimeout(het); xong(); };
    });
  }

  function leave(): void {
    lyDoRoi ||= 'tu_roi';
    rotLuc = 0;
    dutNhanh = 0;
    leaveSocket();
    clearStored();
    daVaoPhong = false;
    phase.value = 'idle';
    room.value = null;
    view.value = null; tim.value = null;
    myId.value = '';
    token = '';
    error.value = '';
    reconnectDeadline = 0;
    coThuLai.value = false;
  }

  /**
   * Quay lại app (đổi tab, mở lại từ màn khoá): đo ngay một nhịp thay vì đợi
   * hết 4 giây. Trên iPhone đây là lúc dễ phát hiện socket đã chết trong lúc
   * app nằm nền.
   */
  function onWake(): void {
    if (document.visibilityState !== 'visible') {
      // Sắp nằm nền: làm mới hạn phiên + ảnh phòng — app có thể bị tắt hẳn ngay sau
      if (code && token && !spectator.value && phase.value !== 'idle' && phase.value !== 'ended') luuPhien();
      anTu = Date.now();
      return;
    }
    const anBao = anTu ? Date.now() - anTu : 0;
    anTu = 0;
    if (!code || (!token && !spectator.value) || phase.value === 'idle') return;
    /*
     * MỞ APP LÊN = MỘT ĐỢT NỐI LẠI MỚI, SẠCH. Hạn bỏ cuộc, dòng báo, màn lỗi của
     * đợt cũ (chạy — hoặc đứng — trong lúc máy ngủ) đều bỏ: bản cũ để hẹn giờ
     * dòng báo đã quá hạn nổ ngay lúc mở app, nên người chơi vừa mở máy đã thấy
     * "Mất kết nối" nháy lên rồi tắt; nằm nền đủ lâu thì thấy hẳn màn lỗi.
     */
    if (ws?.readyState !== WebSocket.OPEN || phase.value === 'error') {
      reconnectDeadline = 0;
      tatNoiLai();
      batNoiLai();
      connect(code, myName, token);
      kiemPhongCon();
      return;
    }
    /*
     * Socket báo OPEN — nhưng iOS báo OPEN cả cho kết nối đã chết trong lúc app
     * nằm nền, và nhịp tim cần tới 12 giây mới kết luận. Nằm nền quá vài giây
     * thì DÒ NGAY: xin lại trạng thái, 1,5 giây không có tin nào về là mở socket
     * mới (vài trăm ms, người chơi không thấy gì). Socket còn sống thì `resync`
     * cũng chính là thứ kéo về những gì đã đổi trong lúc vắng.
     */
    startHeartbeat();                        // khởi động lại = đập một nhịp ngay
    if (anBao > 3000) {
      const truoc = tinCuoiLuc;
      send({ t: 'resync' });
      clearTimeout(doThucTimer);
      doThucTimer = setTimeout(() => {
        if (tinCuoiLuc !== truoc || !code || !token || phase.value === 'idle') return;
        baoSuCo('thuc_noi_lai');
        batNoiLai();
        connect(code, myName, token);
      }, 1500);
    }
  }
  document.addEventListener('visibilitychange', onWake);
  window.addEventListener('pageshow', onWake);

  onScopeDispose(() => {
    clearTimeout(doThucTimer);
    document.removeEventListener('visibilitychange', onWake);
    window.removeEventListener('pageshow', onWake);
    leaveSocket();
    clearInterval(clockTimer);
  });

  /* ---------- chống spam emoji ---------- */
  // Server mới là nơi thực sự chặn (client không đáng tin — ON-09); phần này chỉ
  // để người chơi THẤY mình đã hết lượt, chứ không phải bấm mà chẳng có gì xảy ra.
  /** Số ván thắng của từng người trong phòng, theo tên. */
  const seriesWins = ref<Record<string, number>>({});
  /** Số ván đã xong trong loạt của phòng (kể cả ván hoà) — dòng "Ván N" ở màn kết quả. */
  /**
   * VAI NGƯỜI XEM là lựa chọn được GIỮ (23.11.2026): true từ lúc server nhận mình làm người xem (vào phòng đang chơi, phòng
   * đầy, hoặc tự bấm "Chỉ xem") cho tới khi tự bấm "Vào chơi" hoặc vào phòng khác. Lúc true, mọi lần nối lại không token
   * đều khai `?xem=1` để server không xếp mình vào ghế người chơi dù phòng chờ còn chỗ.
   */
  let muonXem = false;
  /** Vừa bị chuyển sang xem (mã `sang-xem`) — báo một dòng khi nối lại xong. */
  let baoSangXem = false;
  /** Người xem bấm "Vào chơi" ở phòng chờ: nối lại KHÔNG `xem=1` — còn chỗ thì server cho ngồi, hết chỗ thì vẫn là người xem. */
  function vaoChoi(): void {
    if (!spectator.value || !code) return;
    muonXem = false;
    connect(code, myName);
  }
  /** Người chơi (không phải chủ phòng) ở phòng chờ bấm "Chỉ xem": trả ghế rồi nối lại làm người xem. */
  function chuyenXem(): void {
    if (spectator.value || !code || room.value?.status !== 'lobby' || isHost.value) return;
    const ma = code, ten = myName;
    send({ t: 'leave' });
    token = '';
    clearStored();
    muonXem = true;
    // Chờ một nhịp cho tin `leave` đi hết rồi mới đổi socket (đổi ngay thì tin có thể rơi, ghế bị giữ tới hết hạn giữ chỗ)
    setTimeout(() => { if (code === ma) connect(ma, ten); }, 200);
  }
  const soVanLoat = ref(0);
  /** Server có tự đếm tỷ số loạt không (có `RoomInfo.soVan`). Có thì lấy theo server ở MỌI tin `room`/`welcome`. */
  let loatTuServer = false;
  function layLoatTuServer(r: RoomInfo | null | undefined): void {
    if (!r || typeof r.soVan !== 'number') return;
    loatTuServer = true;
    // Cùng loạt (số ván không lùi): người đã THOÁT không còn trong `r.players` → giữ số ván thắng cũ của họ, không để bảng kết quả
    // tụt về 0 (chủ dự án 08.12.2026). Loạt mới (số ván lùi về) thì bỏ hết số cũ.
    const cungLoat = r.soVan > 0 && r.soVan >= soVanLoat.value;
    soVanLoat.value = r.soVan;
    // Khoá theo TÊN như cũ (chip, bảng kết quả, ảnh chia sẻ đều tra theo tên)
    // + khoá TÊN ĐỘI khi có đội ghép (01.12.2026: tra "Kiên & Máy" hụt → đội thắng cuộn "-1 → 0") — engine `thangLoatTheoTen`
    seriesWins.value = { ...(cungLoat ? seriesWins.value : {}), ...thangLoatTheoTen(r.players) };
  }
  /** Ai vừa hồi mạng (Sinh tồn). */
  const lifeGain = ref<{ name: string; key: number } | null>(null);
  /** Ai vừa MẤT một mạng, còn mấy mạng, và có phải mình không. */
  const lifeLost = ref<{ name: string; left: number; cuaToi: boolean; key: number } | null>(null);

  const emojiSentAt: number[] = [];
  const emojiReady = ref(true);
  /** Giây còn lại tới lúc gửi được tiếp; 0 khi đang rảnh. Hiện lên UI để người
   *  chơi biết phải chờ bao lâu, chứ không phải bấm mãi mà không hiểu vì sao. */
  const emojiCooldown = ref(0);
  let emojiTimer: ReturnType<typeof setInterval> | undefined;

  function refreshEmojiQuota(): void {
    // Người xem có hạn mức riêng, thưa hơn (ROOM_LIMITS.xemEmoji*) — server cũng chặn theo đúng số này
    const cuaSo = spectator.value ? ROOM_LIMITS.xemEmojiWindowMs : ROOM_LIMITS.emojiWindowMs;
    const burst = spectator.value ? ROOM_LIMITS.xemEmojiBurst : ROOM_LIMITS.emojiBurst;
    const cutoff = Date.now() - cuaSo;
    while (emojiSentAt.length && emojiSentAt[0]! <= cutoff) emojiSentAt.shift();
    emojiReady.value = emojiSentAt.length < burst;
    if (emojiReady.value) {
      emojiCooldown.value = 0;
      clearInterval(emojiTimer);
      emojiTimer = undefined;
      return;
    }
    // Mở lại đúng lúc cái cũ nhất rơi ra khỏi cửa sổ
    const openAt = emojiSentAt[0]! + cuaSo;
    emojiCooldown.value = Math.max(1, Math.ceil((openAt - Date.now()) / 1000));
    if (!emojiTimer) emojiTimer = setInterval(refreshEmojiQuota, 250);
  }

  onScopeDispose(() => clearInterval(emojiTimer));

  function sendEmoji(emoji: string): void {
    refreshEmojiQuota();
    if (!emojiReady.value) return;
    emojiSentAt.push(Date.now());
    send({ t: 'emoji', emoji });
    refreshEmojiQuota();
    ghiNguoiGui();   // đáp lại máy trong 5 giây → GA bot_chat_dap
    moChucNang('online_emoji', {}, true);   // chỉ đếm lần đầu mỗi phiên — bấm liên tục là nhiễu
    // Kêu NGAY lúc bấm (tiếng bấm mặc định tự im); server dội về thì không kêu lại
    sfx.select();
  }

  /** Câu nói nhanh — CHUNG hạn mức với emoji (server cũng tính chung). */
  function sendSay(id: QuickSay): void {
    if (spectator.value) return;   // người xem chỉ thả emoji, không có chat chữ
    refreshEmojiQuota();
    if (!emojiReady.value) return;
    emojiSentAt.push(Date.now());
    send({ t: 'say', id });
    refreshEmojiQuota();
    ghiNguoiGui();   // câu nói cũng là đáp lại máy (01.12.2026 — máy đọc được câu nói)
    moChucNang('online_noi_nhanh', {}, true);
    // Kêu NGAY lúc bấm (tiếng bấm mặc định tự im); server dội về thì không kêu lại
    sfx.select();
  }
  onScopeDispose(() => { for (const h of loiNoiHen.values()) clearTimeout(h); });

  return {
    /** Token của mình trong phòng đang ở — chỉ để chủ phòng xác thực khi mời người online (lib/sanh.ts). */
    layToken: (): string => token,
    phase, error, phongDong, room, view, tim, timNhanLuc, myId, isHost, me, myTurn, reconnecting, coThuLai, spectator, hinhCuaBan,
    vaoChoi, chuyenXem,
    phongCongKhai, dangTaiPhong, loiTaiPhong, taiPhongCongKhai, apDungPhong,
    wrongPair, giuMo, swapPair, lastGain, turnBanner, emojiBong, loiNoi, sendSay, turnTimeLeft, timeBonusFor, elapsed,
    peekLeft, revealingAll,
    /** Cửa DUY NHẤT lấy symbol để vẽ. Đừng đọc `predeal` từ ngoài — đọc trực
     *  tiếp là mất lớp kiểm tra "ô này có được phép ngửa chưa". */
    symbolNeuDuocPhep,
    countdown, countdownLeft, backStyle,
    canCapNhat,
    createRoom, join, leave, thoatPhong, guiRoiCho, retry, resumeStored, coPhienLuu,
    setReady: (ready: boolean) => send({ t: 'ready', ready }),
    /** Bỏ phiếu số thẻ lúc server đang mở lượt chọn (`room.chon`) — xem ChonSoThe.vue. */
    chonThe: (the: number) => { moChucNang('online_chon_the', { the }); send({ t: 'chon', the }); },
    /** TÌM THẺ: chọn ô; `ms` = giờ chọn đo tại máy này (server kẹp). */
    timChon: (viTri: number, ms: number) => send({ t: 'timChon', viTri, ms: Math.round(ms) }),
    /** Đầu hàng (đang chơi) hoặc rời phòng (lobby) rồi thoát. */
    surrender: () => roiCoBao('leave'),
    /** Chủ phòng huỷ phòng — mọi người bị đưa ra ngoài. */
    cancelRoom: () => roiCoBao('cancel'),
    setConfig: (config: Partial<RoomConfig>) => send({ t: 'config', config }),
    /** Chủ phòng mời một người ra khỏi phòng. */
    moiRa: (playerId: string) => { sfx.miss(); send({ t: 'kick', playerId }); },
    /** Máy chơi cùng (1.6.0) — chỉ chủ phòng, ở phòng chờ; server kiểm lại cả hai điều đó. */
    themMay: (level: BotLevel = 'normal') => send({ t: 'bot', op: 'add', level }),
    /** ĐỒNG ĐỘI (chủ phòng, phòng chờ): bật/tắt chế độ, chuyển một người sang đội kia. */
    doiDoi: (playerId: string, doi: DoiId) => send({ t: 'doi', playerId, doi }),
    /** ĐỒNG ĐỘI: chỉ một lá úp cho đồng đội. */
    chiLa: (index: number) => send({ t: 'chi', index }),
    chiThe, laToi,
    doiMucMay: (id: string, level: BotLevel) => send({ t: 'bot', op: 'set', id, level }),
    boMay: (id: string) => send({ t: 'bot', op: 'remove', id }),
    /** Đổi tên mình — nhớ luôn cho lần chơi sau. */
    doiTen: (ten: string) => {
      const t = ten.trim().slice(0, 16);
      if (!t) return;
      store.savePlayerNames([t]);
      sfx.select();
      send({ t: 'rename', name: t });
    },
    start: () => send({ t: 'start' }),
    ping,
    netQuality, netTrouble, pingHien, netHien,
    again: () => {
      // Phản hồi ngay tại chỗ, y như bấm thẻ: chờ server xác nhận mới đổi gì
      // thì người bấm tưởng nút bị hỏng
      sfx.ready();
      send({ t: 'again' });
    },
    /** Về phòng chờ, giữ nguyên mã phòng. Một người bấm là cả phòng về lobby —
     *  khác 'again' (phải đủ phiếu), nên đây là lối thoát khi đối phương đã đi. */
    veLobby: () => { sfx.select(); send({ t: 'tolobby' }); },
    /** Chủ phòng NHẮC người chưa sẵn sàng (server giới hạn NHAC_CACH_MS một lần). */
    nhac: () => { sfx.select(); send({ t: 'nhac' }); },
    /** Lần gần nhất chủ phòng nhắc MÌNH (`so` tăng mỗi lần để watch bắt được). */
    nhacTu,
    /** Tên mình đã dùng để vào phòng — người xem khỏi tự báo "X đang vào xem" cho chính mình. */
    tenCuaToi: () => myName,
    /** Chủ phòng bật/tắt hiện trong danh sách công khai (ON-10). */
    datCongKhai: (on: boolean) => { sfx.select(); send({ t: 'public', on }); },
    iWantAgain,
    againWaiting,
    againFrom,
    flip: (index: number) => {
      // Phản hồi NGAY, không chờ server. Vòng đi-về đo được 69ms lúc bình
      // thường nhưng có lúc vọt 376ms, và trong suốt khoảng đó màn hình không
      // có gì thay đổi — chính khoảng lặng đó là cảm giác lag, không phải con
      // số. Đánh dấu "đang chờ" để UI lật thẻ tới 90 độ (cạnh thẻ, CHƯA thấy
      // mặt nên không bịa thông tin — NF-04 vẫn nguyên), rồi khi view về mới
      // lật nốt sang mặt thật.
      // Chặn ngay ở client những cú bấm server CHẮC CHẮN bỏ qua: không phải lượt
      // mình, hoặc đã có 2 ô đang chờ/đang mở. Gửi làm gì cũng bị bỏ, mà ô đó lại
      // mắc trong `pending` và bị vẽ xoay 90° — trông như thẻ biến mất. Đây đúng
      // là điều xảy ra khi bấm spam.
      const cards = view.value?.cards ?? [];
      const upNow = cards.filter((c) => c.state === 'up').length;
      const oNay = cards[index];
      if (!myTurn.value) return;
      if (oNay && oNay.state !== 'down') return;    // ô đang mở / đã ghép
      if (pending.value.has(index)) return;         // bấm hai lần cùng một ô
      if (upNow + pending.value.size >= 2) return;  // đã đủ hai ô cho lượt này

      pending.value = new Set(pending.value).add(index);
      const seq = ++flipSeq;
      seqCuaO.set(index, seq);
      sfx.flip();
      if (!send({ t: 'flip', index, seq })) {
        // Socket không mở. KHÔNG bỏ nước đi nữa: giữ nguyên ô đang chờ, nối lại
        // rồi `guiLaiChoGui()` gửi lại đúng nước ấy với đúng `seq` ấy.
        reconnectNow(t('or.dangVaoLai'));
        return;
      }
      netTrouble.value = '';
      canhAck(index);
    },
    pending, vuaMo,
    sendEmoji,
    /** Còn được gửi emoji không — dùng để làm mờ và chặn nút. */
    emojiReady,
    /** Giây còn lại tới lúc gửi được tiếp (0 = đang rảnh). */
    emojiCooldown,
    /** Số ván thắng trong loạt của phòng (theo tên). */
    seriesWins,
    /** Số ván đã xong trong loạt (kể cả hoà). */
    soVanLoat,
    /** Ai vừa hồi mạng (Sinh tồn). */
    lifeGain,
    lifeLost,
    roomCode: () => code
  };
}
