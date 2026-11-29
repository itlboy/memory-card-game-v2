#!/bin/sh
# MẪU /opt/latthe/cap-nhat.sh ở MÁY CHÍNH — điều khiển cập nhật CUỐN CHIẾU cả cụm. Gọi qua chay.sh (flock + syslog):
# từ hook CI (inotifyd) và cron 15 phút. Thứ tự: máy chính → bot → lần lượt từng máy phụ.
#
# KHÔNG GIÁN ĐOẠN (28.11.2026). Bẫy của bản trước: thay pod mà để nguyên tunnel máy đó → trong ~7 s pod mới khởi động,
# Cloudflare vẫn đưa request vào tunnel máy này, cloudflared gặp "connection refused" và trả 502 — Cloudflare KHÔNG tự
# chuyển sang connector máy kia. Người chơi rớt cùng lúc, nối lại cũng hỏng tới khi pod mới lên.
# Nay mỗi máy làm đúng 3 bước:
#   1) ĐÓNG CỬA: dừng tunnel máy này → Cloudflare dồn request mới sang tunnel máy kia. Socket đang đi qua tunnel này đứt,
#      app nối lại sau 0,5 s qua máy kia; pod máy kia chuyển tiếp về pod ở đây (vẫn chạy, vẫn giữ phòng).
#   2) THAY POD: pod cũ tắt êm (ghi MySQL → nhả khoá → đóng socket 1012) → app nối lại, pod máy kia giành phòng ngay.
#   3) MỞ CỬA và CHỜ tunnel nối xong với Cloudflare (`/ready` của cloudflared) rồi mới động tới máy khác — không chờ là
#      có lúc cả cụm không còn cửa nào.
# KHÔNG BAO GIỜ tắt hai pod / hai tunnel cùng lúc: bước nào hỏng thì DỪNG, máy khác giữ nguyên.
set -eu
cd /opt/latthe
anh=ghcr.io/itlboy/memory-card-game-v2/lat-the-server:latest

doi_khoe() {
  i=0
  while [ $i -lt 45 ]; do
    if docker compose exec -T "$1" wget -qO- http://127.0.0.1:8080/health 2>/dev/null | grep -q '"pod"'; then
      echo "$1 khoẻ"; return 0
    fi
    i=$((i + 1)); sleep 2
  done
  echo "$1 KHÔNG khoẻ sau 90 s — dừng, tunnel máy này để TẮT (máy khác gánh), các pod khác giữ nguyên"; return 1
}

# cloudflared chạy với `--metrics 0.0.0.0:20241`: /ready trả readyConnections ≥ 1 khi đã nối được Cloudflare.
# Hỏi từ trong pod (ảnh cloudflared không có wget/curl).
doi_tunnel() {
  i=0
  while [ $i -lt 30 ]; do
    if docker compose exec -T "$1" wget -qO- http://tunnel:20241/ready 2>/dev/null | grep -q '"readyConnections":[1-9]'; then
      echo "tunnel đã nối Cloudflare"; return 0
    fi
    i=$((i + 1)); sleep 2
  done
  echo "tunnel CHƯA nối được Cloudflare sau 60 s — DỪNG, không sang máy khác"; return 1
}

# Có máy phụ nào đang sống để gánh trong lúc máy này đóng cửa không (đọc /health qua IP nội bộ).
co_may_ganh() {
  [ -f may-phu ] || return 1
  while read -r ip; do
    [ -n "$ip" ] || continue
    docker compose exec -T server wget -qO- -T 3 "http://$ip:8080/health" 2>/dev/null | grep -q '"pod"' && return 0
  done < may-phu
  return 1
}

# Tự chữa: lần trước dừng giữa chừng (pod mới không khoẻ) để lại tunnel tắt — pod nay khoẻ thì mở cửa lại.
if ! docker compose ps --status running -q tunnel | grep -q .; then
  echo "tunnel đang tắt (lần trước dừng giữa chừng?)"
  doi_khoe server && docker compose up -d --no-deps tunnel && doi_tunnel server
fi

cu=$(docker image inspect -f '{{.Id}}' $anh 2>/dev/null || true)
docker compose pull -q server
moi=$(docker image inspect -f '{{.Id}}' $anh)
[ "$cu" = "$moi" ] && exit 0
echo "ảnh server mới → thay cuốn chiếu"

if co_may_ganh; then
  docker compose stop -t 10 tunnel
  sleep 2
  docker compose up -d --no-deps server
  doi_khoe server
  docker compose up -d --no-deps tunnel
  doi_tunnel server
else
  # Không còn máy nào gánh: đóng cửa là cả cụm tắt — thay pod tại chỗ (gián đoạn ~7 s như trước)
  echo "không có máy phụ nào sống — thay pod tại chỗ, sẽ gián đoạn vài giây"
  docker compose up -d --no-deps server
  doi_khoe server
fi
# 29.11.2026: phòng bot ĐÃ BỎ (chủ dự án) — không dựng lại bot khi cập nhật
docker image prune -f >/dev/null

# Máy phụ: mỗi dòng của /opt/latthe/may-phu là IP nội bộ một máy. Khoá /root/.ssh/cum_may_phu chỉ chạy được
# `chay.sh cap-nhat` bên đó (authorized_keys: command=…, from=<IP máy chính>). Máy phụ tự làm 3 bước như trên.
[ -f may-phu ] || exit 0
while read -r ip; do
  [ -n "$ip" ] || continue
  echo "máy phụ $ip…"
  ssh -T -n -i /root/.ssh/cum_may_phu -o IdentitiesOnly=yes -o BatchMode=yes -o StrictHostKeyChecking=accept-new \
    -o ConnectTimeout=10 "root@$ip" || echo "máy phụ $ip: không gọi được (cron bên đó sẽ tự cập nhật)"
done < may-phu
echo "xong"
