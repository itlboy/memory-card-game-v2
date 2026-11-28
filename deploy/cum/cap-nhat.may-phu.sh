#!/bin/sh
# MẪU /opt/latthe/cap-nhat.sh ở MÁY PHỤ: kéo ảnh mới, thay pod của máy này KHÔNG GIÁN ĐOẠN (đóng tunnel → thay pod →
# mở tunnel, chờ nối Cloudflare — lý do ở cap-nhat.may-chinh.sh). Do máy chính gọi sang (SSH nội bộ, khoá chỉ chạy được
# lệnh này) SAU KHI máy chính đã xong và tunnel bên đó đã nối lại. Tên service: server3 (đổi nếu khác).
#
# Cron giờ :30 là DỰ PHÒNG (khi máy chính không gọi sang được), chạy với DU_PHONG=1:
#   30 * * * * DU_PHONG=1 /opt/latthe/chay.sh cap-nhat
# Dự phòng thấy ảnh mới thì CHỜ 5 phút rồi mới làm: CI đẩy ảnh sát :30 thì máy chính đang thay chính nó — làm ngay là hai
# máy cùng đóng cửa. Trong 5 phút đó cron giữ flock, lời gọi của máy chính bị bỏ qua ("đang chạy") — không sao, cron làm.
set -eu
cd /opt/latthe
anh=ghcr.io/itlboy/memory-card-game-v2/lat-the-server:latest
MAY_CHINH=10.19.106.3

doi_khoe() {
  i=0
  while [ $i -lt 45 ]; do
    if docker compose exec -T server3 wget -qO- http://127.0.0.1:8080/health 2>/dev/null | grep -q '"pod"'; then
      echo "server3 khoẻ"; return 0
    fi
    i=$((i + 1)); sleep 2
  done
  echo "server3 KHÔNG khoẻ sau 90 s — tunnel máy này để TẮT (máy chính gánh)"; return 1
}
doi_tunnel() {
  i=0
  while [ $i -lt 30 ]; do
    if docker compose exec -T server3 wget -qO- http://tunnel:20241/ready 2>/dev/null | grep -q '"readyConnections":[1-9]'; then
      echo "tunnel đã nối Cloudflare"; return 0
    fi
    i=$((i + 1)); sleep 2
  done
  echo "tunnel CHƯA nối được Cloudflare sau 60 s"; return 1
}
may_chinh_song() { docker compose exec -T server3 wget -qO- -T 3 "http://$MAY_CHINH:8080/health" 2>/dev/null | grep -q '"pod"'; }

if ! docker compose ps --status running -q tunnel | grep -q .; then
  echo "tunnel đang tắt (lần trước dừng giữa chừng?)"
  doi_khoe && docker compose up -d --no-deps tunnel && doi_tunnel
fi

cu=$(docker image inspect -f '{{.Id}}' $anh 2>/dev/null || true)
docker compose pull -q server3
moi=$(docker image inspect -f '{{.Id}}' $anh)
if [ "$cu" = "$moi" ] && docker compose ps -q server3 | grep -q .; then echo "server3: ảnh không đổi"; exit 0; fi
if [ "${DU_PHONG:-}" = 1 ]; then echo "dự phòng: có ảnh mới — chờ 5 phút cho máy chính xong việc"; sleep 300; fi

if may_chinh_song; then
  docker compose stop -t 10 tunnel
  sleep 2
  docker compose up -d --no-deps server3
  doi_khoe
  docker compose up -d --no-deps tunnel
  doi_tunnel
else
  echo "máy chính không trả lời — thay pod tại chỗ, sẽ gián đoạn vài giây"
  docker compose up -d --no-deps server3
  doi_khoe
fi
docker image prune -f >/dev/null
