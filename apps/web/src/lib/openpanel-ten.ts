/**
 * TÊN THÂN THIỆN CHO OPENPANEL (01.12.2026, chủ dự án: "đổi label cho thân thiện"). CHỈ đổi tên gửi OpenPanel — GA giữ tên
 * snake_case cũ (đổi là đứt chuỗi số liệu). Thêm sự kiện / chức năng / màn mới: thêm một dòng ở đây; quên thì OpenPanel
 * hiện tên gốc (không mất dữ liệu). Đổi chữ ở đây = đổi tên sự kiện trên OpenPanel → báo cáo đã lưu theo tên cũ phải chọn lại.
 */

export const TEN_SU_KIEN: Record<string, string> = {
  mo_app: 'Mở app', ve_nen: 'Ẩn app', tro_lai: 'Quay lại app', bam_nut: 'Bấm nút', tai_xong: 'Tải xong',
  buoc_menu: 'Bước menu', doi_cai_dat: 'Đổi cài đặt', loi_js: 'Lỗi JS', ls_qua_nhieu: 'Lỗi: ghi lịch sử quá nhiều',
  van_bat_dau: 'Bắt đầu ván', van_ket_thuc: 'Kết thúc ván', van_bo_do: 'Bỏ ván giữa chừng', mo_khoa_than_thoai: 'Mở khoá Thần thoại', ket_qua_chon: 'Chọn ở màn kết quả',
  mua_the_bat_dau: 'Mưa Thẻ: bắt đầu', mua_the_ket_thuc: 'Mưa Thẻ: kết thúc', mua_the_bo_do: 'Mưa Thẻ: bỏ giữa chừng',
  thu_thach_ngay: 'Thử thách: chơi cửa', thu_thach_cho: 'Thử thách: chờ / bỏ chờ', thu_thach_nhan: 'Thử thách: nhận thưởng', nv_online_van: 'Nhiệm vụ online: xong ván', nv_online_nhan: 'Nhiệm vụ online: nhận thưởng',
  thu_thach_chuoi: 'Thử thách: mốc chuỗi ngày', tieu_xu: 'Tiêu xu', xu_cap_nhat: 'Nhận xu cập nhật',
  online_ket_noi: 'Online: kết nối', online_su_co: 'Online: sự cố', online_roi_phong: 'Online: rời phòng',
  bot_chat: 'Bot chat', bot_chat_dap: 'Bot chat: đáp lại',
  dang_nhap: 'Đăng nhập', chia_se: 'Chia sẻ', xin_danh_gia: 'Xin đánh giá: hiện', xin_danh_gia_bam: 'Xin đánh giá: bấm', xin_danh_gia_sau: 'Xin đánh giá: để sau', danh_gia_ve: 'Đánh giá: quay lại từ store', danh_gia_khong_mo: 'Đánh giá: không mở được store', bao_loi_gui: 'Gửi báo lỗi',
  thong_bao_bat: 'Bật thông báo', thong_bao_tat: 'Tắt thông báo', thong_bao_mo: 'Mở từ thông báo',
  nhac_bat: 'Bật nhạc', nhac_tat: 'Tắt nhạc', nhac_mo: 'Mở nhạc', nhac_hoi: 'Hỏi bật nhạc',
  cai_app_ket_qua: 'Cài app: kết quả', goi_y_app_cai: 'Gợi ý cài app: cài', goi_y_app_an: 'Gợi ý cài app: ẩn',
  cap_nhat_ota: 'Cập nhật: tải xong', ota_khoi_dong: 'Cập nhật: chạy bản mới', ota_ve_trang: 'Cập nhật: về trang',
  truoc_van: 'Tấm trước ván', page_view: 'Xem trang', user_engagement: 'Thời gian dùng', vao_man: 'Vào màn'
};

export const TEN_CHUC_NANG: Record<string, string> = {
  bao_loi: 'Báo lỗi', bxh_an: 'Ẩn khỏi bảng xếp hạng', chat_o: 'Ô chat', chien_dich: 'Chiến dịch', chien_dich_choi_tiep: 'Chiến dịch: chơi tiếp',
  chinh_phuc: 'Chinh phục danh hiệu', choi_nhanh: 'Chơi nhanh', choi_online: 'Chơi online', danh_gia_nut: 'Nút đánh giá', dau_may: 'Đấu máy',
  giao_dien_may: 'Giao diện máy tính', gio_vang_vao: 'Giờ vàng: vào', gio_vang_x2: 'Giờ vàng ×2', hinh_nen: 'Hình nền', hinh_nen_mo: 'Mở hình nền', ho_so: 'Hồ sơ', ho_so_luu: 'Lưu hồ sơ',
  huy_hieu: 'Huy hiệu', huy_hieu_mo: 'Mở huy hiệu', kieu_choi: 'Kiểu chơi', loi_moi: 'Lời mời', lung_la: 'Lung lay lá', luu_chia_se_anh: 'Lưu / chia sẻ ảnh',
  mua_the: 'Mưa Thẻ', nhac_nen_mo: 'Nhạc nền', online_chep_loi_moi: 'Online: chép lời mời', online_chep_ma: 'Online: chép mã phòng',
  online_chon_the: 'Online: chọn bộ thẻ', online_emoji: 'Online: emoji', online_moi_ban: 'Online: mời bạn', online_moi_nguoi: 'Online: mời người', online_moi_sanh: 'Online: mở danh sách mời ở sảnh', online_cai_dat: 'Online: mở Cài đặt online',
  xv_xem: 'Xem ván người khác', xv_emoji: 'Xem ván: thả emoji', xv_moi: 'Xem ván: mời chơi cùng', xv_hop: 'Xem ván: mở hộp người xem trên bàn',
  xv_cho: 'Công tắc: cho người khác xem ván', xv_tt: 'Công tắc: cho người xem tương tác', cd_nhan_moi: 'Công tắc: nhận lời mời chơi', on_chuong: 'Công tắc: báo khi có phòng mới',
  online_noi_nhanh: 'Online: nói nhanh', online_sang_xem: 'Online: sang xem', online_tao_phong: 'Online: tạo phòng',
  online_vao_phong_ds: 'Online: vào phòng từ danh sách', online_xem: 'Online: xem', pha_ky_luc: 'Phá kỷ lục', phong_kieu_choi: 'Phòng: kiểu chơi',
  premium: 'Premium', premium_chi_nut_hien: 'Premium: chỉ nút', premium_chi_nut_xong: 'Premium: chỉ nút xong', premium_chon_goi: 'Premium: chọn gói',
  premium_emoji_khoa: 'Premium: emoji khoá', premium_khoi_phuc: 'Premium: khôi phục', premium_mua: 'Premium: mua', premium_mua_xong: 'Premium: mua xong',
  premium_nen_khoa: 'Premium: nền khoá', premium_nghe_thu: 'Premium: nghe thử', premium_nhac_khoa: 'Premium: nhạc khoá',
  premium_tang_bo_qua: 'Premium tặng: bỏ qua', premium_tang_hien: 'Premium tặng: hiện', premium_tang_nhan: 'Premium tặng: nhận',
  premium_tang_tu_dong: 'Premium tặng tự động', premium_trang_thai: 'Premium: trạng thái', premium_tri_nho_khoa: 'Premium: trí nhớ khoá',
  thi_dau_chot: 'Thi đấu: chốt', thu_thach_ngay: 'Thử thách hôm nay', thu_thach_o: 'Thử thách: ô trang chủ',
  tim_online_choi_lai: 'Tìm Thẻ online: chơi lại', tim_online_thoat: 'Tìm Thẻ online: thoát', tim_online_ve_phong: 'Tìm Thẻ online: về phòng',
  tim_the: 'Tìm Thẻ', tim_the_chien_dich: 'Tìm Thẻ: chiến dịch', tim_the_choi_lai: 'Tìm Thẻ: chơi lại', tim_the_chon: 'Tìm Thẻ: chọn',
  tim_the_doi_cau_hinh: 'Tìm Thẻ: đổi cấu hình', tri_nho: 'Chỉ số trí nhớ', tri_nho_14_ngay: 'Trí nhớ: 14 ngày', tri_nho_ca_nam: 'Trí nhớ: cả năm',
  tri_nho_can_them: 'Trí nhớ: cần thêm ván', tri_nho_chia_se: 'Trí nhớ: chia sẻ', tri_nho_choi_can: 'Trí nhớ: chơi cần', tri_nho_giai_thich: 'Trí nhớ: giải thích',
  tri_nho_luyen: 'Trí nhớ: luyện', tri_nho_tu_ket_qua: 'Trí nhớ: từ màn kết quả', van_the_may: 'Ván thẻ máy', xep_hang_tab: 'Xếp hạng: đổi tab',
  xep_hang_thach: 'Xếp hạng: thạch', meo_tim_the_hoi: 'Mẹo Tìm Thẻ: hỏi', meo_tim_the_xem: 'Mẹo Tìm Thẻ: xem', luat_choi: 'Luật chơi', tai_khoan: 'Tài khoản', xep_hang: 'Bảng xếp hạng', danh_hieu: 'Danh hiệu', cai_app: 'Cài app'
};

/** Tiêu đề màn (screen_view `__title`) theo đường dẫn App.vue/opManHinh. */
const TEN_MAN: Record<string, string> = {
  '/menu': 'Trang chủ', '/menu/players': 'Trang chủ', '/menu/kieu': 'Chọn kiểu chơi', '/menu/bot': 'Chọn máy đấu', '/menu/count': 'Chọn số người',
  '/menu/nhanh': 'Chơi nhanh', '/menu/names': 'Đặt tên người chơi', '/menu/level': 'Chọn màn', '/menu/theme': 'Chọn bộ thẻ', '/menu/options': 'Tuỳ chọn bàn',
  '/online': 'Chơi online', '/mua-the': 'Mưa Thẻ', '/tim-the': 'Tìm Thẻ', '/debug': 'Debug', '/bao-loi': 'Báo lỗi', '/ket-qua': 'Kết quả ván',
  '/premium': 'Premium', '/ho-so': 'Hồ sơ', '/tai-khoan': 'Tài khoản', '/xep-hang': 'Bảng xếp hạng', '/danh-hieu': 'Danh hiệu', '/huy-hieu': 'Huy hiệu',
  '/tri-nho': 'Chỉ số trí nhớ', '/thu-thach': 'Thử thách hôm nay', '/hinh-nen': 'Hình nền', '/nhac': 'Nhạc', '/luat-choi': 'Luật chơi', '/cai-app': 'Cài app',
  '/app/ios': 'Mở app (iOS)', '/app/android': 'Mở app (Android)'
};

/** Tên sự kiện gửi OpenPanel: `mo_chuc_nang` tách thành "Mở: <chức năng>", còn lại tra bảng, không có thì giữ tên gốc. */
export function tenOp(ten: string, thamSo: Record<string, unknown>): string {
  if (ten === 'mo_chuc_nang') {
    const cn = String(thamSo.chuc_nang ?? '');
    return `Mở: ${TEN_CHUC_NANG[cn] ?? cn}`;
  }
  if (ten.startsWith('ota_')) {
    if (TEN_SU_KIEN[ten]) return TEN_SU_KIEN[ten]!;
    // chẩn đoán cập nhật (lib/appUrl, lib/ota): ota_ap_<trang> · ota_bam_<trang> · ota_ve_<cách>_<trang>_<n>
    const m = /^ota_(ap|bam|ve)_(.+)$/.exec(ten);
    if (m) {
      const viec = { ap: 'áp gói', bam: 'bấm cập nhật', ve: 'khôi phục trang' }[m[1] as 'ap' | 'bam' | 've'];
      const chiTiet = m[2]!.replace(/(^|_)trong(_|$)/, '$1trang chủ$2').replace(/_/g, ' ');
      return `Cập nhật: ${viec} (${chiTiet})`;
    }
    return `Cập nhật: ${ten.slice(4).replace(/_/g, ' ')}`;
  }
  /*
   * TÊN CỤ THỂ (02.12.2026, chủ dự án: "bấm nút là bấm cái gì? vào ván gì… phải làm nội dung cụ thể"): sự kiện chung chung ghép
   * chi tiết vào TÊN để danh sách sự kiện đọc là hiểu — "Bấm: Chơi nhanh", "Bắt đầu ván: Đấu máy: Gà cứng · 16 thẻ",
   * "Kết thúc ván: Chơi nhanh · Thắng". Mã gốc vẫn ở thuộc tính "Mã sự kiện" (lọc gộp mọi lần bấm / mọi ván theo mã).
   */
  const gt = (khoa: string): string => { const v = thamSo[khoa]; return v === undefined || v === null ? '' : String(v); };
  if (ten === 'bam_nut') return `Bấm: ${gt('nhan') || tenNut(gt('nut'))}`;
  if (ten === 'van_bat_dau' || ten === 'van_ket_thuc' || ten === 'van_bo_do') {
    const dau = { van_bat_dau: 'Bắt đầu ván', van_ket_thuc: 'Kết thúc ván', van_bo_do: 'Bỏ ván' }[ten];
    const phan = [tenCheDo(gt('che_do'))];
    const the = gt('so_the') || gt('the');
    if (the && ten === 'van_bat_dau') phan.push(`${the} thẻ`);
    if (ten === 'van_ket_thuc' && gt('ket_qua')) phan.push(GIA_TRI.ket_qua?.[gt('ket_qua')] ?? gt('ket_qua'));
    return `${dau}: ${phan.filter(Boolean).join(' · ')}`;
  }
  if (ten === 'ket_qua_chon') return `Kết quả: ${GIA_TRI.hanh_dong?.[gt('hanh_dong')] ?? (gt('hanh_dong') || 'chọn')}`;
  if (ten === 'truoc_van') return `Trước ván: ${GIA_TRI.hanh_dong?.[gt('hanh_dong')] ?? gt('hanh_dong')}${gt('kieu') ? ` · ${GIA_TRI.kieu_truoc_van?.[gt('kieu')] ?? gt('kieu')}` : ''}`;
  if (ten === 'buoc_menu' && gt('buoc')) return `Bước menu: ${GIA_TRI.buoc?.[gt('buoc')] ?? gt('buoc')}`;
  if (ten === 'vao_man') return `Vào màn: ${gt('ten_man')}`;
  return TEN_SU_KIEN[ten] ?? ten;
}
/** Chế độ chơi tiếng Việt; hậu tố máy (`…_may`, lib/phan-tich hauToMay) đọc thành "(có máy)". */
function tenCheDo(cd: string): string {
  if (!cd) return '';
  const coMay = /_may$/.test(cd) && !GIA_TRI.che_do?.[cd];
  const goc = coMay ? cd.replace(/_may$/, '') : cd;
  return `${GIA_TRI.che_do?.[goc] ?? goc.replace(/_/g, ' ')}${coMay ? ' (có máy)' : ''}`;
}
/** Nút không có chữ (icon / có tên người): đọc mã nút `thẻ.lớp` thành chữ dễ hiểu nhất có thể. */
function tenNut(nut: string): string {
  const lop = nut.split('.').slice(1).join(' ').replace(/-/g, ' ');
  return lop || 'nút không tên';
}

export function tenMan(duong: string): string | undefined {
  return TEN_MAN[duong] ?? (duong.startsWith('/van/') ? `Ván ${tenCheDo(duong.slice(5))}` : duong.startsWith('/menu/') ? `Menu: ${GIA_TRI.buoc?.[duong.slice(6)] ?? duong.slice(6)}` : duong.startsWith('/cong/') ? `Cổng game ${duong.slice(6)}` : undefined);
}

/* ------------------------------------------------------------------------------------------------
 * TIẾNG VIỆT CÓ DẤU cho KHOÁ + GIÁ TRỊ thuộc tính (02.12.2026, chủ dự án: "nhiều chỗ còn tiếng Việt không dấu"). GA bắt buộc
 * tên tham số ASCII nên app giữ snake_case — CHỈ đổi lúc gửi OpenPanel. Khoá `__…` là của OpenPanel, giữ nguyên. Đổi chữ ở
 * đây = đổi tên thuộc tính trên OpenPanel → báo cáo/dashboard lọc theo tên cũ phải sửa (tools: dashboard dựng bằng SQL).
 * ------------------------------------------------------------------------------------------------ */
export const TEN_KHOA: Record<string, string> = {
  // chung
  nen_tang: 'Nền tảng', nhom_la: 'Thử nghiệm lá', ban_web: 'Bản web', ma_nguoi: 'Mã người chơi', ma_su_kien: 'Mã sự kiện', hang: 'Hãng máy', thiet_bi: 'Thiết bị', ma_may: 'Mã máy',
  hdh: 'Hệ điều hành', ban_hdh: 'Bản hệ điều hành',
  // hành trình
  man: 'Màn', nut: 'Mã nút', nhan: 'Chữ trên nút', giay_choi: 'Số giây đã chơi', giay_vang: 'Số giây rời đi', giay_o_store: 'Số giây ở store', noi_bam: 'Bấm từ đâu', lan_dau: 'Lần đầu mở',
  man_hinh: 'Màn mở ra', ms_toi_menu: 'Ms tới menu', ms_tu_mo: 'Ms từ lúc mở', van_dau_phien: 'Ván đầu phiên', chuc_nang: 'Chức năng',
  buoc: 'Bước', nhanh: 'Nhánh', muc: 'Mục', gia_tri: 'Giá trị',
  // ván
  che_do: 'Chế độ', so_nguoi: 'Số người', so_the: 'Số thẻ', the: 'Số thẻ', kieu: 'Kiểu', ket_qua: 'Kết quả', kq: 'Kết quả',
  sao: 'Số sao', hoan_hao: 'Hoàn hảo', diem: 'Điểm', ky_luc: 'Kỷ lục', ly_do: 'Lý do', hanh_dong: 'Hành động', tuy_chon: 'Tuỳ chọn',
  theme: 'Bộ thẻ', chu_de: 'Chủ đề', canh: 'Cảnh nền', lung: 'Lưng thẻ', nhac: 'Nhạc', nhac_premium: 'Nhạc Premium',
  nn_chu_de: 'Theo chủ đề', nn_nhac: 'Nhạc theo chủ đề', do_kho: 'Độ khó', so_luot: 'Số lượt', so_dung: 'Số đúng', tien_do: 'Tiến độ',
  giai_doan: 'Giai đoạn', tinh_huong: 'Tình huống', danh_hieu: 'Danh hiệu', chuoi_dai: 'Chuỗi dài nhất', so_cot: 'Số cột', so_o: 'Số ô',
  so_cap: 'Số cặp', cap: 'Cấp', xong: 'Xong', het: 'Hết', co: 'Có', loai: 'Loại', kenh: 'Kênh', emoji: 'Emoji', bai: 'Bài nhạc',
  // thử thách + xu
  cua: 'Cửa', luot: 'Lượt', luat: 'Luật của ngày', bac: 'Bậc', qua: 'Qua ở lượt', cach: 'Cách', xu: 'Xu', noi: 'Tiêu ở đâu',
  lan: 'Lần trong ngày', van: 'Ván thứ', ten_man: 'Màn', quoc_gia: 'Quốc gia', ngon_ngu_may: 'Ngôn ngữ máy', so_du_truoc: 'Số dư trước', tuan: 'Phần cộng bảng tuần', tu: 'Từ', den: 'Đến',
  // cập nhật
  giay: 'Số giây', kieu_tai: 'Kiểu tải', so_file: 'Số file', ms_ap: 'Ms áp bản', loi: 'Lỗi', ma_dong: 'Mã đóng kết nối',
  thong_diep: 'Thông điệp lỗi', nguon: 'Nguồn lỗi', ngan_xep: 'Ngăn xếp',
  // hồ sơ (lib/op-ho-so)
  ngay_mo_dau: 'Ngày mở app đầu tiên', so_ngay_choi: 'Số ngày đã chơi', chuoi_ngay: 'Chuỗi ngày', chuoi_dai_nhat: 'Chuỗi dài nhất',
  ngay_choi_cuoi: 'Ngày chơi gần nhất', tong_xu: 'Tổng xu', xu_da_tieu: 'Xu đã tiêu', so_van: 'Số ván', thang: 'Số ván thắng',
  thang_may: 'Thắng máy', thang_online: 'Thắng online', van_hoan_hao: 'Ván hoàn hảo', man_chien_dich: 'Màn chiến dịch',
  so_danh_hieu: 'Số danh hiệu', ttn_bac: 'Thử thách: bậc', ttn_chuoi: 'Thử thách: chuỗi ngày', ttn_hom_nay_cua: 'Thử thách: cửa hôm nay',
  tai_khoan: 'Tài khoản', premium: 'Premium', ngon_ngu: 'Ngôn ngữ', giao_dien: 'Giao diện', thong_bao: 'Thông báo', am_thanh: 'Âm thanh'
};

const BAC_TEN = ['Đồng', 'Bạc', 'Vàng', 'Bạch kim', 'Kim cương'];
/** Giá trị theo khoá. Không có trong bảng → giữ nguyên. */
const GIA_TRI: Record<string, Record<string, string>> = {
  nen_tang: { ios: 'iOS', android: 'Android', web: 'Web' },
  nhom_la: { thach: 'A · Thạch nhạt', cu: 'Lá cũ' },
  hdh: { ios: 'iOS', android: 'Android' },
  ket_qua: { thang: 'Thắng', thua: 'Thua', hoa: 'Hòa', ok: 'Thành công', loi: 'Lỗi', cu_qua: 'App quá cũ', truot: 'Trượt', qua: 'Qua' },
  che_do: {
    nhieu_nguoi_may: 'Nhiều người (có máy)', chien_dich: 'Chiến dịch', choi_nhanh: 'Chơi nhanh', online: 'Online', nhieu_nguoi: 'Nhiều người', thu_thach_ngay: 'Thử thách hôm nay',
    dau_may_easy: 'Đấu máy: Gà mờ', dau_may_normal: 'Đấu máy: Gà cứng', dau_may_hard: 'Đấu máy: Báo đen', dau_may_divine: 'Đấu máy: Rồng thần',
    tim_the: 'Tìm Thẻ', tim_the_may_easy: 'Tìm Thẻ: máy dễ', tim_the_may_normal: 'Tìm Thẻ: máy vừa', mua_the: 'Mưa Thẻ',
    tim_the_online: 'Tìm Thẻ online', classic: 'Cổ điển', campaign: 'Chiến dịch', time: 'Tính giờ', survival: 'Sinh tồn', peek: 'Nhìn trộm'
  },
  kieu_truoc_van: { chien_dich: 'Chiến dịch', nhanh: 'Chơi nhanh', may: 'Đấu máy', nhieu: 'Nhiều người', ttn: 'Thử thách' },
  nhanh: { trang_chu: 'Trang chủ', dau_may: 'Đấu máy', choi_nhanh: 'Chơi nhanh', chien_dich: 'Chiến dịch' },
  buoc: { players: 'Trang chủ', kieu: 'Kiểu chơi', bot: 'Chọn máy', count: 'Số người', nhanh: 'Chơi nhanh', names: 'Đặt tên', level: 'Chọn màn', theme: 'Bộ thẻ', options: 'Tuỳ chọn' },
  hanh_dong: { doi_ban: 'Đổi bàn', choi_lai: 'Chơi lại', man_tiep: 'Màn tiếp', hien: 'hiện', bat_dau: 'bắt đầu', thoat: 'thoát', ve_ban_do: 'Về bản đồ', ve_menu: 'Về menu', chia_se: 'Chia sẻ' },
  ly_do: { thang: 'Vừa thắng', man_chot: 'Qua màn chốt', len_bac: 'Lên bậc', debug: 'Debug', huy_phong: 'Huỷ phòng', ky_luc: 'Kỷ lục', tu_roi: 'Tự rời', het_gio: 'Hết giờ', het_tim: 'Hết tim' },
  cach: { nut: 'Bấm Để sau', ngoai: 'Chạm ngoài', tu_dong: 'Tự đóng sau 20 giây', tat_mo: 'Tắt rồi mở', phu: 'Màn cập nhật', nen: 'Chạy nền', dong_trang: 'Đóng trang', thoat: 'Thoát', choi_lai: 'Chơi lại', bo_cho: 'Bỏ chờ bằng xu', cho: 'Chờ' },
  giai_doan: { choi: 'Đang chơi', cho: 'Chờ', ket_qua: 'Kết quả' },
  kieu: { thuong: 'Thường', tim: 'Tìm Thẻ', emoji: 'Emoji', noi: 'Nói nhanh' },
  luat: { xemTruoc: 'Xem trước', bom: 'Bom', trao: 'Tráo đổi', thep: 'Trí nhớ thép', mayMan: 'May mắn', xao: 'Xáo nhẹ', trum: 'Trùm tuần' },
  noi: { bo_cho: 'Bỏ chờ Thử thách' },
  kieu_tai: { chenh_lech: 'Từng file thay đổi', zip: 'Cả gói zip' },
  man_hinh: { menu: 'Trang chủ', online: 'Online' },
  muc: { nen: 'Giao diện', nhac: 'Nhạc', am_thanh: 'Âm thanh', rung: 'Rung' },
  gia_tri: { sang: 'Sáng', toi: 'Tối', tu: 'Theo máy', off: 'Tắt', low: 'Nhỏ', high: 'To' },
  tai_khoan: { khach: 'Khách', dang_nhap: 'Đã đăng nhập' },
  giao_dien: { sang: 'Sáng', toi: 'Tối', tu: 'Theo máy' },
  am_thanh: { off: 'Tắt', low: 'Nhỏ', high: 'To' },
  ttn_bac: { dong: 'Đồng', bac: 'Bạc', vang: 'Vàng', bach_kim: 'Bạch kim', kim_cuong: 'Kim cương' }
};

/** Đổi một bộ thuộc tính sang khoá + giá trị tiếng Việt có dấu (giữ nguyên khoá `__…`). */
export function dichThuocTinh(o: Record<string, unknown>): Record<string, unknown> {
  const ra: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(o)) {
    if (k.startsWith('__')) { ra[k] = v; continue; }
    let gt: unknown = v;
    if (typeof v === 'boolean') gt = v ? 'Có' : 'Không';
    else if (k === 'bac' && (typeof v === 'number' || /^\d$/.test(String(v)))) gt = BAC_TEN[Number(v)] ?? v;
    else if (k === 'man' && typeof v === 'string' && v.startsWith('/')) gt = tenMan(v) ?? v;
    else if (typeof v === 'string' && GIA_TRI[k]?.[v]) gt = GIA_TRI[k]![v];
    ra[TEN_KHOA[k] ?? k] = gt;
  }
  return ra;
}
