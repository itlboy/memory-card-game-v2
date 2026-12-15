# Store listing — Flip Match (Lật Thẻ)

Bản chép-dán cho App Store Connect và Google Play Console — 45 ngôn ngữ, ngôn ngữ chính
English (U.S.); App Store có thêm 2 bản địa phương `en-GB` (English (U.K.)) và `es-MX` (Español (México)), Google Play không dùng (30.11.2026). `tools/asc-store.mjs` và `tools/play-store.mjs` đọc thẳng file này. Con số
trong mô tả (120 màn chiến dịch = 90 Lật cặp + 30 Tìm Thẻ, 45 ngôn ngữ, …; bộ hình KHÔNG ghi số — "rất nhiều theme, icon 3D đẹp", chủ dự án 04.11.2026) theo [`ban-do.md`](ban-do.md). Số ký tự đã đếm (giới hạn ghi trong ngoặc);
sửa nội dung thì chạy `python3 tools/dem-ky-tu-store.py` để soát lại.

Đổi luật chơi hay thêm tính năng thì sửa cả file này — cùng lý do với
`RulesDialog.vue` (CLAUDE.md: "Đổi thể thức chơi thì PHẢI cập nhật hướng dẫn").

## Ảnh chụp màn hình

> **CẤM trong mọi chữ App Store** (chữ trên ảnh, Name, Subtitle, Keywords, Promotional text, Có gì mới): nhắc **Android /
> nền tảng khác** (2.3.10) và nhắc **giá — kể cả "Free / Miễn phí / Gratis"** (2.3.7). Apple đã từ chối 1.11.3 (01.12.2026) và
> 1.14.0 (15.12.2026, phụ đề ảnh 1v1 "Free · No ads · iPhone + Android"). `node tools/soat-chu-store.mjs` soát; asc-store tự dừng nếu dính.

`node tools/chup-store.mjs <url server> <thư mục ra> <en|vi>` chụp 7 cảnh ở khung
iPhone 1290×2796 (màn app chụp ở cỡ iPhone 15 Pro Max 430×932 — 28.11.2026, chủ dự án: ảnh cũ 1320×2868 "hơi dài quá"; App Store nhận ở mục 6,7"/6,9"). Android 1080×1920, máy bên trong vẫn là màn iPhone 15 Pro Max. Server
phải chạy bản build mới (`pnpm node:dev`) vì cảnh phòng online cần API thật.
Kịch bản ở `tools/chup-store-kichban.mjs`; thêm ngôn ngữ = thêm một dòng `NHAN`.
**Google Play cần bộ riêng**: `KHUNG=android node tools/chup-store.mjs …` ra 1080×1920
— Play từ chối ảnh dài hơn 2:1, mà khung iPhone 6.9" là 2,17:1. Play còn bắt buộc
ảnh bìa (feature graphic) 1024×500 — dựng từ `tools/og/og.html` đổi chữ sang tiếng
Anh — và icon 512×512 (`apps/web/public/icon-512.png`).

**Ảnh Play hiện dùng bộ v2** (`KICHBAN=tools/chup-store-v2.mjs`, CI `play-store.yml`): màn thật trong
khung máy + chữ quảng cáo (`tools/anh-store-chu.mjs`). 10 cảnh, Play lấy 8 đầu. Từ 1.14 (mockup C + D duyệt 11.12.2026):
**1v1 online · thắng 1v1** · chơi · Tìm Thẻ · chiến dịch · đấu máy · trí nhớ · giao diện · danh hiệu · ngôn ngữ.
**Từ 1.15 (mockup duyệt 14.12.2026, https://claude.ai/artifact/3mmxMsngu47vseJZuV7mnR):** 1v1 online · thắng 1v1 · **chơi chung một máy** ·
chơi · **Thách đấu** · Tìm Thẻ · **Thử thách hàng ngày** · chiến dịch · đấu máy · trí nhớ (bỏ giao diện, danh hiệu, ngôn ngữ). Cảnh Thách đấu
dùng hộp thư DỰNG SẴN (ghi đè fetch `/api/thach/*`) vì server thử là Worker, không có Thách đấu. Bộ chụp phải đặt `mm.thachGioiThieu`
— không thì tấm giới thiệu Thách đấu (công khai 12.12) chắn mọi cảnh trang chủ.
Hai ảnh đầu là ván online THẬT giữa máy chụp (Sam, sáng) và một trình duyệt phụ (Mia, tối) qua máy chủ test, **phủ kín ảnh**
(học từ game ghép cặp top: bàn kín khung, gần như không chữ) — chỉ một dải chữ trên cùng che thanh đầu app; iPad vẫn dùng khung máy.
Kịch bản ghép cặp bằng trí nhớ (1.13.29 bỏ ký hiệu lá úp khỏi DOM), chỉ bấm lá thứ hai khi lá đầu thật sự lật (đúng lượt),
chụp VICTORY khi `.ketcuc-fx` hiện + 0,8 s (bảng kết quả che ở 2,3 s). Máy phải hiện TRỌN, không cắt đáy (03.11.2026). Tên người trong cảnh 2 người phải NGẮN
(ô tên người chưa tới lượt cắt chữ: "Маша" ra "Ма…").

## Chung

| Trường | Giá trị |
|---|---|
| Support URL | https://flipmatch.cozypi.com/support.html |
| Marketing URL | https://flipmatch.cozypi.com/about.html (trang công khai của app; trang studio cozypi.com là repo riêng `itlboy/cozypi-site`) |
| Privacy Policy URL | https://flipmatch.cozypi.com/privacy.html |
| Category (Apple) | Games → Primary **Puzzle**, Secondary **Board** |
| Category (Google) | Game → **Puzzle** |
| Copyright | 2026 Cozy Pi |
| Price | Free, no in-app purchases, no ads |

## English (U.S.)

**Name** (30) — App Store. CÓ "Memory" từ 1.15 (14.12.2026, chủ dự án chọn, học Memory • Classic Game) — ghi chú dưới khối
```
Flip Match: Memory Games
```
1.3.0 từng bị từ chối (Guideline 5.2.1, nhãn hiệu Ravensburger) khi CHƯA có tên tiếng Đức riêng. Tiếng Đức (và mọi ngôn ngữ khác)
vẫn KHÔNG "Memory". Bị từ chối lần nữa → chỉ sửa chữ, nộp lại, không cần build mới; quay về "Flip Match: Matching Card Game".
ĐỪNG chèn dòng giữa tiêu đề `**Trường** (n)` và khối ``` — asc-store / play-store đọc bằng regex, chèn là mất trường (14.12.2026: Play báo 403
"no title for the default language").

**Play title** (30) — Google Play. Khớp App Store (14.12.2026 thêm "Memory"; 02.11.2026 từng bỏ chỉ để khớp, Play không từ chối)
```
Flip Match: Memory Games
```
KHÔNG "Flip Match: Memory Card Game": app khác (LeiYang, com.studio.tiles.flipandmatch) đã dùng trên Play. Play cấm "free"/"no ads" trong tên.

**Subtitle** (30) — App Store
```
Find Pairs Online with Friends
```

**Promotional text** (170) — App Store, sửa được bất cứ lúc nào không cần duyệt
```
Play online with up to 4 friends. Or try Find the Card: remember a ring of cards, then tap the match fast. Solo and vs bot too.
```

**Keywords** (100) — App Store, phẩy không cách, KHÔNG lặp từ đã có trong Name
```
matching,2 player,one,device,picture,concentration,kids,seniors,adults,card,offline,family,classic
```

**Short description** (80) — Google Play
```
Memory card game: match pairs solo, vs bot, 2 player on one device or online
```

**Description** (4000) — cả hai store
```
Flip Match is the classic memory card game, rebuilt for quick fun alone or with friends.

Flip two cards. Same picture? It's a match. Different? Remember where they were and try again. Clear the board in as few moves as you can.

PLAY YOUR WAY
• Solo — beat your own best time and move count
• Versus bot — five levels, from Wobbly Chick to Divine Dragon
• Same device — pass the phone around, up to 4 players
• Online rooms — create a room, share the 6-digit code or link, up to 4 players
• Teams and bots — pick the same team number to play together, or fill empty seats with bots
• Campaign — a 120-level journey where every stage has its own twist

NEW: FIND THE CARD
• A ring of cards flips face-up for a few seconds — remember them before they turn over
• The target card appears in the center with a countdown ring: tap its match as fast as you can
• 5 rounds, 3 to 8 cards, three speeds — the faster you answer correctly, the more you score
• Play solo, against the computer, or online with friends

A DAILY BRAIN SCORE
• Play a few small, medium and large boards each day to get your score for the day
• Climb the tiers: Bronze, Silver, Gold, Platinum and Diamond
• A chart tracks your score day by day, so you can watch your memory improve over weeks and months

MAKE THE BOARD YOURS
• 12 board sizes, from a 4-card warm-up to a brutal 88-card challenge
• 5 optional rules, each with 4 levels: timer, lives, peek, shuffle and special cards
• Lots of card themes with beautiful 3D icons: animals, food, flags, numbers and more
• Glossy 3D candy look with light and dark mode

KEEP COMING BACK
• 200+ achievements to unlock
• Records for every board size
• Optional Sign in with Apple or Google to sync progress across devices and climb the leaderboard

MADE TO FEEL GOOD
• Smooth card flips with haptic feedback
• Pause anytime — the clock stops and the board hides until you're back
• Satisfying win effects and sounds
• Works offline — no connection needed for solo, bot or same-device games
• 45 languages
• No ads. No in-app purchases.

GREAT FOR
• Brain training — a quick daily workout for memory and concentration
• Kids, parents and grandparents — easy to learn, fun at any age
• Family game night — a matching pairs game everyone can play together
```

## Tiếng Việt

**Name** (30)
```
Lật Thẻ: Game Lật Hình Trí Nhớ
```

**Subtitle** (30)
```
Ghép cặp với bạn bè, đấu máy
```

**Promotional text** (170)
```
Chơi online tối đa 4 người, bạn bè ở đâu cũng chung một bàn. Thử thêm Tìm Thẻ: nhớ vòng thẻ rồi chạm thật nhanh vào thẻ giống. Chơi một mình hay đấu máy cũng được.
```

**Keywords** (100)
```
giống nhau,tìm,đôi,trò chơi,rèn,não,giải đố,thẻ bài,trẻ em,gia đình,nhiều người,online,offline
```

**Short description** (80) — Google Play
```
Lật hình tìm cặp giống nhau, rèn trí nhớ. Chơi một mình, đấu máy, online với bạn
```

**Description** (4000)
```
Lật Thẻ là trò chơi trí nhớ kinh điển, làm mới để chơi nhanh một mình hay vui cùng bạn bè.

Lật hai lá. Cùng hình? Ghép được! Khác hình? Nhớ vị trí rồi thử lại. Dọn sạch bàn với ít lượt nhất có thể.

CHƠI THEO CÁCH CỦA BẠN
• Một mình — phá kỷ lục thời gian và số lượt của chính mình
• Đấu máy — năm mức, từ Gà Mờ tới Rồng Thần
• Chung một máy — chuyền điện thoại, tối đa 4 người
• Phòng online — tạo phòng, gửi mã 6 số hoặc link, tối đa 4 người
• Đội và máy — chọn cùng số đội để chơi chung, hoặc thêm máy vào chỗ trống
• Chiến dịch — hành trình 120 màn, màn nào cũng có luật riêng

MỚI: TÌM THẺ
• Các thẻ quanh vòng tròn lật ngửa vài giây — nhớ thật nhanh trước khi chúng úp lại
• Thẻ cần tìm hiện giữa vòng, kèm vòng đếm ngược: chạm đúng thẻ giống nó càng nhanh càng tốt
• 5 vòng, 3 tới 8 thẻ, ba tốc độ — trả lời đúng càng nhanh càng nhiều điểm
• Chơi một mình, đấu máy hoặc online với bạn bè

THEO DÕI TRÍ NHỚ MỖI NGÀY
• Chơi vài bàn nhỏ, vừa và lớn mỗi ngày để có chỉ số trí nhớ của hôm đó
• Leo bậc: Đồng, Bạc, Vàng, Bạch kim, Kim cương
• Biểu đồ theo ngày cho bạn thấy trí nhớ tiến bộ qua từng tuần, từng tháng

BÀN CHƠI CỦA RIÊNG BẠN
• 12 cỡ bàn, từ 4 thẻ khởi động tới 88 thẻ siêu khó
• 5 luật tuỳ chọn, mỗi luật 4 mức: đồng hồ, số mạng, xem trước, xáo thẻ, thẻ đặc biệt
• Rất nhiều bộ hình với icon 3D đẹp mắt: con vật, đồ ăn, cờ các nước, chữ số và nhiều nữa
• Giao diện kẹo 3D bóng bẩy, có chế độ sáng và tối

MUỐN CHƠI MÃI
• Hơn 200 danh hiệu để chinh phục
• Kỷ lục riêng cho từng cỡ bàn
• Đăng nhập Apple hoặc Google (tuỳ chọn) để đồng bộ giữa các máy và lên bảng xếp hạng

CHƠI LÀ SƯỚNG
• Lật thẻ mượt, có rung phản hồi
• Tạm dừng bất cứ lúc nào — đồng hồ đứng, bàn được che cho tới khi bạn quay lại
• Hiệu ứng và âm thanh thắng ván đã tai đã mắt
• Chơi không cần mạng — một mình, đấu máy, chung máy đều chạy offline
• 45 ngôn ngữ
• Không quảng cáo. Không mua trong app.

PHÙ HỢP CHO
• Rèn trí nhớ và khả năng tập trung — vài phút luyện não mỗi ngày
• Trẻ em, bố mẹ và ông bà — dễ chơi, vui ở mọi lứa tuổi
• Cả nhà quây quần — trò lật hình tìm cặp ai cũng chơi được
```

## Español

**Name** (30)
```
Flip Match: Juego de Memoria
```

**Subtitle** (30)
```
Memorama de parejas con amigos
```

**Play title** (30) — Google Play (khác Name: phủ thêm từ khoá Play)
```
Flip Match: Memorama Parejas
```

**Promotional text** (170)
```
Juega online hasta 4 personas. Prueba también Encuentra la carta: memoriza un círculo de cartas y toca la igual. Solo o contra un bot.
```

**Keywords** (100)
```
memotest,cartas,concentración,cerebro,puzzle,niños,familia,multijugador,online,offline,memorizar
```

**Short description** (80) — Google Play
```
Memorama clásico: voltea cartas y encuentra parejas. Solo, vs bot u online
```

**Description** (4000)
```
Flip Match es el clásico juego de memoria con cartas, renovado para echar una partida rápida solo o con amigos.

Voltea dos cartas. ¿Mismo dibujo? ¡Pareja! ¿Distinto? Recuerda dónde estaban y vuelve a intentarlo. Limpia el tablero con el menor número de movimientos posible.

JUEGA A TU MANERA
• Solo: supera tu mejor tiempo y tu récord de movimientos
• Contra el bot: cinco niveles, del Pollito Torpe al Dragón Divino
• Mismo dispositivo: pasa el móvil, hasta 4 jugadores
• Salas online: crea una sala, comparte el código de 6 dígitos o el enlace, hasta 4 jugadores
• Equipos y bots: elegid el mismo número de equipo para jugar juntos o llenad los huecos con bots
• Campaña: un viaje de 120 niveles, cada uno con su propio giro

NUEVO: ENCUENTRA LA CARTA
• Las cartas de un círculo se muestran boca arriba unos segundos: memorízalas antes de que se volteen
• La carta objetivo aparece en el centro con un anillo de cuenta atrás: toca la igual lo más rápido que puedas
• 5 rondas, de 3 a 8 cartas y tres velocidades: cuanto antes aciertes, más puntos
• Juega solo, contra la máquina u online con amigos

TU PROGRESO DÍA A DÍA
• Juega unos tableros pequeños, medianos y grandes cada día y obtén tu puntuación diaria
• Sube de rango: Bronce, Plata, Oro, Platino y Diamante
• Un gráfico día a día te muestra cómo mejora tu memoria semana tras semana y mes a mes

UN TABLERO A TU MEDIDA
• 12 tamaños de tablero, desde un calentamiento de 4 cartas hasta un desafío brutal de 88
• 5 reglas opcionales con 4 niveles cada una: tiempo, vidas, vistazo, barajar y cartas especiales
• Muchísimos temas con preciosos iconos 3D: animales, comida, banderas, números y mucho más
• Estilo dulce en 3D con modo claro y oscuro

SIEMPRE HAY UN MOTIVO PARA VOLVER
• Más de 200 logros por desbloquear
• Récords para cada tamaño de tablero
• Inicia sesión con Apple o Google (opcional) para sincronizar tu progreso entre dispositivos y subir en la clasificación

HECHO PARA DISFRUTAR
• Volteos suaves con respuesta háptica
• Pausa cuando quieras: el reloj se detiene y el tablero se oculta hasta que vuelvas
• Efectos y sonidos de victoria muy satisfactorios
• Funciona sin conexión: no necesitas internet para jugar solo, contra el bot o en el mismo dispositivo
• 45 idiomas
• Sin anuncios. Sin compras dentro de la app.

IDEAL PARA
• Entrenar la mente — un ejercicio diario de memoria y concentración
• Niños, padres y abuelos — fácil de aprender, divertido a cualquier edad
• Noches de juego en familia — un memorama de parejas para todos
```

## Português (Brasil)

**Name** (30)
```
Flip Match: Jogo da Memória
```

**Subtitle** (30)
```
Encontre os pares com amigos
```

**Promotional text** (170)
```
Jogue online com até 4 pessoas. Experimente também Ache a carta: lembre um círculo de cartas e toque na igual. Sozinho ou contra o bot.
```

**Keywords** (100)
```
cartas,concentração,cérebro,treino,quebra-cabeça,crianças,família,multiplayer,online,offline
```

**Short description** (80) — Google Play
```
Jogo da memória clássico: vire cartas e ache os pares. Sozinho, vs bot ou online
```

**Description** (4000)
```
Flip Match é o clássico jogo da memória, repaginado para partidas rápidas sozinho ou com os amigos.

Vire duas cartas. Mesma figura? Par formado! Diferentes? Lembre onde estavam e tente de novo. Limpe o tabuleiro com o mínimo de jogadas possível.

JOGUE DO SEU JEITO
• Sozinho — bata seu próprio recorde de tempo e de jogadas
• Contra o bot — cinco níveis, do Pintinho Tonto ao Dragão Divino
• Mesmo aparelho — passe o celular, até 4 jogadores
• Salas online — crie uma sala, compartilhe o código de 6 dígitos ou o link, até 4 jogadores
• Equipes e bots — escolham o mesmo número de equipe para jogar juntos ou completem as vagas com bots
• Campanha — uma jornada de 120 fases, cada uma com uma regra diferente

NOVO: ACHE A CARTA
• As cartas em círculo ficam viradas para cima por alguns segundos — memorize antes que se escondam
• A carta-alvo aparece no centro com um anel de contagem regressiva: toque na carta igual o mais rápido possível
• 5 rodadas, de 3 a 8 cartas, três velocidades — quanto mais rápido acertar, mais pontos
• Jogue sozinho, contra o computador ou online com amigos

SEU PROGRESSO DIA A DIA
• Jogue alguns tabuleiros pequenos, médios e grandes por dia e ganhe sua pontuação diária
• Suba de nível: Bronze, Prata, Ouro, Platina e Diamante
• Um gráfico dia a dia mostra sua memória melhorando ao longo de semanas e meses

UM TABULEIRO DO SEU JEITO
• 12 tamanhos de tabuleiro, de um aquecimento com 4 cartas a um desafio brutal com 88
• 5 regras opcionais, cada uma com 4 níveis: tempo, vidas, espiadinha, embaralhar e cartas especiais
• Muitos temas com lindos ícones 3D: animais, comidas, bandeiras, números e muito mais
• Visual doce em 3D com modo claro e escuro

SEMPRE TEM MOTIVO PARA VOLTAR
• Mais de 200 conquistas para desbloquear
• Recordes para cada tamanho de tabuleiro
• Entre com Apple ou Google (opcional) para sincronizar o progresso entre aparelhos e subir no ranking

FEITO PARA SER GOSTOSO DE JOGAR
• Cartas que viram suave, com resposta tátil
• Pause quando quiser — o relógio para e o tabuleiro fica escondido até você voltar
• Efeitos e sons de vitória caprichados
• Funciona offline — sem internet para jogar sozinho, contra o bot ou no mesmo aparelho
• 45 idiomas
• Sem anúncios. Sem compras no app.

PERFEITO PARA
• Treinar o cérebro — um exercício diário de memória e concentração
• Crianças, pais e avós — fácil de aprender, divertido em qualquer idade
• Noite de jogos em família — um jogo da memória de pares para todos
```

## Français

**Name** (30)
```
Flip Match : Jeu de Mémoire
```

**Subtitle** (30)
```
Trouvez les paires entre amis
```

**Promotional text** (170)
```
Jouez en ligne jusqu'à 4. Essayez aussi Trouve la carte : retenez un cercle de cartes et touchez la bonne. Seul ou contre un bot.
```

**Keywords** (100)
```
cartes,concentration,cerveau,entraînement,puzzle,enfants,famille,multijoueur,hors,ligne,réflexion
```

**Short description** (80) — Google Play
```
Jeu de mémoire : retournez les cartes, trouvez les paires. Solo, bot ou en ligne
```

**Description** (4000)
```
Flip Match, c'est le grand classique du jeu de mémoire, remis au goût du jour pour des parties rapides en solo ou entre amis.

Retournez deux cartes. Même image ? C'est une paire ! Images différentes ? Retenez leur place et réessayez. Videz le plateau en un minimum de coups.

JOUEZ COMME VOUS VOULEZ
• Solo — battez votre meilleur temps et votre record de coups
• Contre le bot — cinq niveaux, du Poussin Pataud au Dragon Divin
• Sur le même appareil — passez-vous le téléphone, jusqu'à 4 joueurs
• Salons en ligne — créez un salon, partagez le code à 6 chiffres ou le lien, jusqu'à 4 joueurs
• Équipes et bots — choisissez le même numéro d'équipe pour jouer ensemble, ou complétez avec des bots
• Campagne — un parcours de 120 niveaux, chacune avec sa propre surprise

NOUVEAU : TROUVE LA CARTE
• Les cartes disposées en cercle se dévoilent quelques secondes — mémorisez-les avant qu'elles se retournent
• La carte à trouver apparaît au centre avec un anneau de compte à rebours : touchez sa jumelle le plus vite possible
• 5 manches, de 3 à 8 cartes, trois vitesses — plus vous répondez vite et juste, plus vous marquez
• En solo, contre l'ordinateur ou en ligne entre amis

VOS PROGRÈS JOUR APRÈS JOUR
• Jouez quelques plateaux petits, moyens et grands chaque jour pour obtenir votre score du jour
• Grimpez les paliers : Bronze, Argent, Or, Platine et Diamant
• Un graphique jour par jour vous montre votre mémoire progresser au fil des semaines et des mois

UN PLATEAU À VOTRE IMAGE
• 12 tailles de plateau, de l'échauffement à 4 cartes au défi redoutable de 88 cartes
• 5 règles au choix, chacune sur 4 niveaux : chrono, vies, aperçu, mélange et cartes spéciales
• Plein de thèmes aux jolies icônes 3D : animaux, nourriture, drapeaux, chiffres et bien plus
• Style bonbon en 3D avec mode clair et sombre

TOUJOURS UNE RAISON DE REVENIR
• Plus de 200 succès à débloquer
• Des records pour chaque taille de plateau
• Connexion avec Apple ou Google (facultative) pour synchroniser votre progression entre appareils et grimper au classement

UN VRAI PLAISIR À JOUER
• Des cartes qui se retournent en douceur, avec retour haptique
• Pause à tout moment — le chrono s'arrête et le plateau se cache jusqu'à votre retour
• Des effets et des sons de victoire jubilatoires
• Fonctionne hors ligne — pas besoin de connexion en solo, contre le bot ou sur le même appareil
• 45 langues
• Sans pub. Sans achats intégrés.

IDÉAL POUR
• Entraîner son cerveau — un exercice quotidien de mémoire et de concentration
• Enfants, parents et grands-parents — facile à apprendre, amusant à tout âge
• Les soirées jeux en famille — un jeu de paires que tout le monde peut jouer
```

## Deutsch

**Name** (30)
```
Flip Match: Paare finden
```

**Subtitle** (30)
```
Gedächtnisspiel mit Freunden
```

**Play title** (30) — Google Play (khác Name: phủ thêm từ khoá Play)
```
Flip Match: Memo Paare finden
```

**Promotional text** (170)
```
Online mit bis zu 4 Spielern. Dazu Karte finden: Kartenkreis merken, dann schnell die gleiche antippen. Auch allein oder gegen Bot.
```

**Keywords** (100)
```
memo,kartenspiel,konzentration,gehirnjogging,merkspiel,online,kinder,familie,mehrspieler,offline
```

**Short description** (80) — Google Play
```
Karten umdrehen, Paare finden: Gedächtnisspiel allein, gegen Bot oder online.
```

**Description** (4000)
```
Flip Match ist das klassische Gedächtnisspiel mit Karten – neu gemacht für schnellen Spaß allein oder mit Freunden.

Dreh zwei Karten um. Gleiches Bild? Ein Paar! Unterschiedlich? Merk dir, wo sie lagen, und versuch es noch einmal. Räum das Spielfeld mit so wenigen Zügen wie möglich ab.

SPIEL, WIE DU WILLST
• Allein – schlag deine eigene Bestzeit und deinen Zugrekord
• Gegen den Bot – fünf Stufen, vom Wackelküken bis zum Götterdrachen
• Am selben Gerät – reich das Handy weiter, bis zu 4 Spieler
• Online-Räume – Raum erstellen, 6-stelligen Code oder Link teilen, bis zu 4 Spieler
• Teams und Bots – gleiche Teamnummer wählen und zusammen spielen oder freie Plätze mit Bots füllen
• Kampagne – eine Reise über 120 Level, jede mit eigenem Kniff

NEU: KARTE FINDEN
• Die Karten im Kreis liegen ein paar Sekunden offen – merk sie dir, bevor sie sich umdrehen
• Die gesuchte Karte erscheint in der Mitte mit einem Countdown-Ring: Tippe so schnell wie möglich auf ihr Gegenstück
• 5 Runden, 3 bis 8 Karten, drei Tempostufen – je schneller richtig, desto mehr Punkte
• Allein, gegen den Computer oder online mit Freunden

DEIN FORTSCHRITT TAG FÜR TAG
• Spiel jeden Tag ein paar kleine, mittlere und große Spielfelder und erhalte deinen Tageswert
• Steig auf: Bronze, Silber, Gold, Platin und Diamant
• Ein Diagramm zeigt Tag für Tag, wie sich dein Gedächtnis über Wochen und Monate verbessert

DEIN SPIELFELD, DEINE REGELN
• 12 Spielfeldgrößen, vom Aufwärmen mit 4 Karten bis zur knallharten Herausforderung mit 88
• 5 optionale Regeln mit je 4 Stufen: Zeit, Leben, Vorschau, Mischen und Spezialkarten
• Jede Menge Kartenthemen mit schönen 3D-Icons: Tiere, Essen, Flaggen, Zahlen und vieles mehr
• Glänzender 3D-Bonbon-Look mit hellem und dunklem Modus

IMMER WIEDER GERN
• Über 200 Erfolge zum Freischalten
• Rekorde für jede Spielfeldgröße
• Optional mit Apple oder Google anmelden, um den Fortschritt geräteübergreifend zu synchronisieren und in der Bestenliste aufzusteigen

EINFACH SCHÖN ZU SPIELEN
• Flüssige Kartenanimationen mit haptischem Feedback
• Jederzeit pausieren – die Uhr stoppt und das Spielfeld bleibt verdeckt, bis du zurück bist
• Befriedigende Sieg-Effekte und Sounds
• Funktioniert offline – allein, gegen den Bot oder am selben Gerät ganz ohne Internet
• 45 Sprachen
• Keine Werbung. Keine In-App-Käufe.

PERFEKT FÜR
• Gehirntraining — tägliche Übung für Gedächtnis und Konzentration
• Kinder, Eltern und Großeltern — leicht zu lernen, Spaß in jedem Alter
• Familienspieleabende — ein Paare-Suchspiel für alle
```

## 日本語

**Name** (30)
```
Flip Match: 神経衰弱カードゲーム
```

**Subtitle** (30)
```
友達とオンライン対戦・脳トレ
```

**Play title** (30) — Google Play (khác Name: phủ thêm từ khoá Play)
```
Flip Match: 神経衰弱 脳トレ
```

**Promotional text** (170)
```
オンラインで最大4人対戦。「カードさがし」では円に並んだカードを覚えて、同じカードをすばやくタップ。ひとりでもCPU対戦でも。
```

**Keywords** (100)
```
記憶力,ペア,絵合わせ,トランプ,子供,知育,家族,二人,2人,マルチプレイ,CPU,オフライン,暇つぶし,パズル,集中力,カード合わせ,広告なし,ボードゲーム,幼児,記憶,頭の体操,カードめくり
```

**Short description** (80) — Google Play
```
カードをめくってペアをそろえる神経衰弱。ひとりでも、CPU対戦でも、友達とオンラインでも。
```

**Description** (4000)
```
Flip Match は、おなじみの神経衰弱をひとりでも友達とでもサクッと楽しめるように作り直したカードゲームです。

カードを2枚めくって、同じ絵ならペア成立！ ちがったら場所を覚えてもう一度。できるだけ少ない手数で場をすべて取りきろう。

好きなスタイルで遊べる
• ひとりで ― 自己ベストのタイムと手数に挑戦
• CPU対戦 ― よちよちヒヨコから神龍まで5段階
• 1台でみんなで ― スマホを回して最大4人
• オンラインルーム ― ルームを作って6桁のコードやリンクを送るだけ、最大4人
• チームとボット ― 同じチーム番号を選べば一緒にプレイ、空いた席はボットで埋められます
• キャンペーン ― ステージごとに違うルールが待つ全120ステージの冒険

新モード「カードさがし」
• 円に並んだカードが数秒だけ表に ― 裏返る前に覚えよう
• 中央にお題のカードとカウントダウンのリングが登場。同じカードをすばやくタップ
• 全5ラウンド、カード3〜8枚、スピードは3段階 ― 早く正解するほど高得点
• ひとりで、CPU対戦で、友達とオンラインでも

毎日の成長が見える
• 毎日、小・中・大の盤面を何回か遊ぶと、その日のスコアが出ます
• ブロンズ、シルバー、ゴールド、プラチナ、ダイヤとランクアップ
• 日ごとのグラフで、記憶力が週・月単位で伸びていく様子をチェック

自分好みの盤面に
• 4枚のウォームアップから88枚の超難関まで、12種類の盤面サイズ
• 5つのオプションルール（各4段階）：制限時間・ライフ・先読み・シャッフル・特殊カード
• かわいい3Dアイコンのカードテーマがたくさん：動物、食べ物、国旗、数字など
• つやつや3Dのキャンディデザイン、ライト／ダークモード対応

何度でも遊びたくなる
• 200以上の実績を解除しよう
• 盤面サイズごとの自己記録
• Apple または Google でサインイン（任意）すれば、機種をまたいで進行を同期してランキングにも参加

気持ちよく遊べる
• なめらかなカードめくりと触覚フィードバック
• いつでも一時停止 ― 時計が止まり、戻るまで盤面は隠れたまま
• 爽快な勝利演出とサウンド
• オフラインOK ― ひとり、CPU対戦、1台でのプレイは通信不要
• 45言語に対応
• 広告なし。アプリ内課金なし。

こんな方におすすめ
• 脳トレ — 記憶力と集中力を毎日きたえる
• 子どもから大人、シニアまで — ルールが簡単で誰でも楽しめる
• 家族や友だちと — みんなで遊べる神経衰弱・ペア探しゲーム
```

## 한국어

**Name** (30)
```
Flip Match: 같은 그림 찾기
```

**Subtitle** (30)
```
카드 짝맞추기 · 친구와 온라인
```

**Play title** (30) — Google Play (khác Name: phủ thêm từ khoá Play)
```
Flip Match: 같은그림찾기 짝맞추기
```

**Promotional text** (170)
```
온라인으로 최대 4명이 함께! ‘카드 찾기’ 모드: 둥글게 놓인 카드를 외우고 같은 카드를 빠르게 탭. 혼자서, 봇과 대결도 가능해요.
```

**Keywords** (100)
```
기억력,두뇌,훈련,메모리,퍼즐,보드게임,어린이,유아,가족,멀티,2인,대결,오프라인,집중력,뒤집기,카드게임,두뇌게임,노인,아이,초등,혼자,파티,그림맞추기,광고없음,짝꿍
```

**Short description** (80) — Google Play
```
카드를 뒤집어 같은 그림을 찾는 기억력 게임. 혼자, 봇과 대결, 친구와 온라인으로.
```

**Description** (4000)
```
Flip Match는 클래식 카드 짝맞추기 게임을 혼자서도, 친구와도 가볍게 즐길 수 있게 새로 만든 게임입니다.

카드 두 장을 뒤집어 보세요. 같은 그림이면 짝 완성! 다르면 위치를 기억해 두고 다시 도전하세요. 최대한 적은 횟수로 판을 모두 비워 보세요.

원하는 방식으로 플레이
• 혼자서 — 내 최고 기록(시간, 횟수)에 도전
• 봇 대결 — 아장아장 병아리부터 신룡까지 5단계
• 한 기기로 함께 — 폰을 돌려 가며 최대 4명
• 온라인 방 — 방을 만들고 6자리 코드나 링크만 보내면 끝, 최대 4명
• 팀과 봇 — 같은 팀 번호를 고르면 함께 플레이, 빈자리는 봇으로 채우기
• 캠페인 — 스테이지마다 새로운 규칙이 기다리는 120스테이지 여정

새 모드: 카드 찾기
• 원 모양으로 놓인 카드가 몇 초 동안 앞면을 보여 줘요 — 뒤집히기 전에 기억하세요
• 가운데에 찾을 카드와 카운트다운 링이 나타나면 같은 카드를 최대한 빨리 탭
• 5라운드, 카드 3~8장, 속도 3단계 — 빨리 맞힐수록 높은 점수
• 혼자서, 컴퓨터와 대결, 친구와 온라인으로

매일 성장하는 나
• 매일 작은 판, 중간 판, 큰 판을 몇 번 플레이하면 오늘의 점수가 나와요
• 브론즈, 실버, 골드, 플래티넘, 다이아로 등급 상승
• 날짜별 그래프로 몇 주, 몇 달에 걸쳐 기억력이 좋아지는 걸 확인하세요

나만의 게임판
• 4장짜리 워밍업부터 88장짜리 극악 난이도까지 12가지 판 크기
• 각각 4단계인 5가지 선택 규칙: 시간 제한, 목숨, 미리 보기, 섞기, 특수 카드
• 예쁜 3D 아이콘의 다양한 카드 테마: 동물, 음식, 국기, 숫자 등
• 반짝이는 3D 캔디 디자인, 라이트·다크 모드 지원

자꾸 생각나는 게임
• 잠금 해제할 수 있는 200개 이상의 업적
• 판 크기별 개인 기록
• Apple 또는 Google 로그인(선택)으로 기기 간 진행 상황 동기화 및 랭킹 도전

손맛이 좋은 게임
• 부드러운 카드 뒤집기와 햅틱 피드백
• 언제든 일시정지 — 시계가 멈추고 돌아올 때까지 판이 가려져요
• 짜릿한 승리 효과와 사운드
• 오프라인 지원 — 혼자, 봇 대결, 한 기기 플레이는 인터넷 없이도 OK
• 45개 언어 지원
• 광고 없음. 인앱 결제 없음.

이런 분께 추천해요
• 두뇌 훈련 — 매일 기억력과 집중력 키우기
• 아이부터 부모님, 할머니 할아버지까지 — 배우기 쉽고 누구나 즐거운
• 가족 게임 시간 — 다 함께 즐기는 같은 그림 찾기 짝 맞추기 게임
```

## 简体中文

**Name** (30)
```
Flip Match: 记忆翻牌找相同
```

**Subtitle** (30)
```
和好友联机对战的配对游戏
```

**Play title** (30) — Google Play (khác Name: phủ thêm từ khoá Play)
```
Flip Match: 记忆翻牌配对
```

**Promotional text** (170)
```
在线最多 4 人同桌。还有“找卡片”模式：记住一圈卡牌，再飞快点出相同的那张。也可以单人玩或对战电脑。
```

**Keywords** (100)
```
记忆力,训练,脑力,专注力,找对子,翻翻乐,益智,卡牌,儿童,亲子,家庭,多人,双人,单机,休闲,无广告,幼儿,宝宝,老人,图案,记忆大师,桌游,好友,离线,头脑,小游戏,在线
```

**Short description** (80) — Google Play
```
翻牌找相同，锻炼记忆力。单人、对战电脑，或和好友在线一起玩。
```

**Description** (4000)
```
Flip Match 是经典的翻牌记忆游戏，全新打造，一个人玩或和朋友一起玩都轻松上手。

翻开两张牌。图案相同？配对成功！不同？记住它们的位置，再试一次。用尽可能少的步数清空整个牌桌。

想怎么玩就怎么玩
• 单人 — 挑战自己的最佳用时和最少步数
• 人机对战 — 五个难度，从菜鸟小鸡到神龙
• 同屏多人 — 一台手机轮流玩，最多 4 人
• 在线房间 — 创建房间，分享 6 位房间号或链接，最多 4 人
• 组队与机器人 — 选同一队号即可同队，空位可加机器人
• 战役 — 120 关的冒险旅程，每一关都有独特玩法

新模式：找卡片
• 围成一圈的卡牌翻开几秒钟 — 在它们盖上之前记住
• 中央出现目标卡牌和倒计时圆环，尽快点出和它相同的那张
• 共 5 轮，3 到 8 张牌，三种速度 — 答对越快，得分越高
• 可单人、对战电脑，或和好友在线玩

每天看见进步
• 每天玩几局小、中、大牌桌，即可得出当天的得分
• 从青铜、白银、黄金、铂金一路升到钻石
• 按天显示的图表，让你看到记忆力在几周、几个月里不断提升

打造你的专属牌桌
• 12 种牌桌尺寸，从 4 张热身到 88 张极限挑战
• 5 种可选规则，每种 4 个等级：限时、生命、预览、洗牌、特殊卡
• 海量卡牌主题，精美 3D 图标：动物、美食、国旗、数字等等
• 亮泽的 3D 糖果风格，支持浅色和深色模式

越玩越上瘾
• 200 多个成就等你解锁
• 每种牌桌尺寸都有独立纪录
• 可选使用 Apple 或 Google 登录，跨设备同步进度并冲击排行榜

玩起来就是舒服
• 流畅的翻牌动画，配合触感反馈
• 随时暂停 — 时钟停止，牌桌隐藏，等你回来再继续
• 爽快的胜利特效和音效
• 支持离线 — 单人、人机对战和同屏多人都无需联网
• 支持 45 种语言
• 无广告。无内购。

适合人群
• 大脑训练 —— 每天锻炼记忆力和专注力
• 孩子、父母和老人 —— 上手简单，老少皆宜
• 家庭游戏时间 —— 全家一起玩的翻牌配对游戏
```

## Русский

**Name** (30) — App Store. KHÔNG "Мемори" (= Memory, nhãn hiệu Ravensburger — Apple 5.2.1, 28.10.2026)
```
Flip Match: Найди пару
```

**Play title** (30) — Google Play. KHÔNG "Мемори" (02.11.2026, khớp App Store)
```
Flip Match: Найди пару
```

**Subtitle** (30)
```
Игра на память с друзьями
```

**Promotional text** (170)
```
Онлайн до 4 игроков. А в режиме «Найди карту» запомни круг карточек и быстро найди нужную. Можно и одному, и против бота.
```

**Keywords** (100)
```
карточки,картинки,пары,тренировка,мозга,внимание,логика,головоломка,дети,семья,онлайн,офлайн,бот
```

**Short description** (80) — Google Play
```
Игра на память: найди пару карточек. Один, против бота или онлайн с друзьями.
```

**Description** (4000)
```
Flip Match — классическая игра на память с карточками, обновлённая для быстрых партий в одиночку или с друзьями.

Переверни две карточки. Одинаковые картинки? Пара найдена! Разные? Запомни, где они лежат, и попробуй снова. Очисти поле за как можно меньшее число ходов.

ИГРАЙ ПО-СВОЕМУ
• Один — побей свой лучший результат по времени и ходам
• Против бота — пять уровней, от Цыплёнка до Дракона
• На одном устройстве — передавай телефон по кругу, до 4 игроков
• Онлайн-комнаты — создай комнату, поделись 6-значным кодом или ссылкой, до 4 игроков
• Команды и боты — выберите одинаковый номер команды, чтобы играть вместе, или добавьте ботов на свободные места
• Кампания — путешествие из 120 уровней, и в каждом своя особенность

НОВОЕ: НАЙДИ КАРТУ
• Карточки по кругу открываются на несколько секунд — запомни их, пока они не перевернулись
• В центре появляется нужная карточка с кольцом обратного отсчёта: нажми на такую же как можно быстрее
• 5 раундов, от 3 до 8 карточек, три скорости — чем быстрее верный ответ, тем больше очков
• Один, против компьютера или онлайн с друзьями

ПРОГРЕСС ДЕНЬ ЗА ДНЁМ
• Сыграй за день несколько маленьких, средних и больших полей — и получи оценку дня
• Поднимайся по ступеням: Бронза, Серебро, Золото, Платина, Алмаз
• График по дням показывает, как твоя память становится лучше неделя за неделей, месяц за месяцем

ПОЛЕ ПОД ТЕБЯ
• 12 размеров поля: от разминки на 4 карточки до суровых 88
• 5 дополнительных правил, у каждого 4 уровня: время, жизни, подсказка, перемешивание и особые карточки
• Много тем с красивыми 3D-иконками: животные, еда, флаги, цифры и многое другое
• Яркое 3D-оформление в стиле конфет со светлой и тёмной темой

ХОЧЕТСЯ ВОЗВРАЩАТЬСЯ
• Более 200 достижений
• Рекорды для каждого размера поля
• Вход через Apple или Google (по желанию), чтобы синхронизировать прогресс между устройствами и подниматься в рейтинге

ПРИЯТНО ИГРАТЬ
• Плавный переворот карточек с тактильной отдачей
• Пауза в любой момент — часы останавливаются, а поле скрыто, пока ты не вернёшься
• Эффектные победные анимации и звуки
• Работает без интернета — в одиночку, против бота и на одном устройстве
• 45 языков
• Без рекламы. Без встроенных покупок.

ОТЛИЧНО ПОДХОДИТ ДЛЯ
• Тренировки мозга — ежедневная разминка для памяти и внимания
• Детей, родителей, бабушек и дедушек — легко научиться, весело в любом возрасте
• Семейных вечеров — игра «найди пару», в которую играют все вместе
```

## Bahasa Indonesia

**Name** (30)
```
Flip Match: Game Memori Kartu
```

**Subtitle** (30)
```
Cocokkan gambar & asah otak
```

**Promotional text** (170)
```
Main online sampai 4 orang. Coba juga Cari Kartu: hafalkan lingkaran kartu lalu ketuk yang sama secepatnya. Bisa sendiri atau lawan bot.
```

**Keywords** (100)
```
ingatan,pasangan,kembar,anak,keluarga,teman,mabar,online,offline,multiplayer,puzzle,konsentrasi
```

**Short description** (80) — Google Play
```
Balik kartu, cocokkan gambar, asah otak. Main sendiri, lawan bot, atau online.
```

**Description** (4000)
```
Flip Match adalah game ingatan kartu klasik yang dibuat ulang untuk main cepat sendirian atau bareng teman.

Balik dua kartu. Gambarnya sama? Cocok! Beda? Ingat posisinya lalu coba lagi. Bersihkan papan dengan langkah sesedikit mungkin.

MAIN SESUKAMU
• Sendiri — kalahkan rekor waktu dan jumlah langkahmu sendiri
• Lawan bot — lima level, dari Anak Ayam sampai Naga Dewa
• Satu perangkat — gantian pegang HP, sampai 4 pemain
• Room online — buat room, bagikan kode 6 digit atau link, sampai 4 pemain
• Tim dan bot — pilih nomor tim yang sama untuk main bersama, atau isi kursi kosong dengan bot
• Kampanye — petualangan 120 level, tiap tahap punya aturan unik

BARU: CARI KARTU
• Kartu yang tersusun melingkar terbuka beberapa detik — hafalkan sebelum tertutup lagi
• Kartu target muncul di tengah dengan cincin hitung mundur: ketuk kartu yang sama secepat mungkin
• 5 ronde, 3 sampai 8 kartu, tiga tingkat kecepatan — makin cepat benar, makin besar skornya
• Main sendiri, lawan komputer, atau online bareng teman

PANTAU KEMAJUANMU TIAP HARI
• Main beberapa papan kecil, sedang, dan besar tiap hari untuk dapat skor harianmu
• Naik tingkat: Perunggu, Perak, Emas, Platinum, Berlian
• Grafik harian menunjukkan daya ingatmu makin tajam dari minggu ke minggu, bulan ke bulan

PAPAN SESUAI SELERAMU
• 12 ukuran papan, dari pemanasan 4 kartu sampai tantangan berat 88 kartu
• 5 aturan opsional, masing-masing 4 level: waktu, nyawa, intip, kocok, dan kartu spesial
• Banyak tema kartu dengan ikon 3D yang cantik: hewan, makanan, bendera, angka, dan banyak lagi
• Tampilan permen 3D yang mengilap, dengan mode terang dan gelap

BIKIN BALIK LAGI
• Lebih dari 200 pencapaian untuk dibuka
• Rekor untuk setiap ukuran papan
• Masuk dengan Apple atau Google (opsional) untuk sinkronkan progres antar perangkat dan naik di papan peringkat

ASYIK DIMAINKAN
• Kartu terbalik mulus dengan getaran haptik
• Jeda kapan saja — waktu berhenti dan papan tertutup sampai kamu kembali
• Efek dan suara kemenangan yang memuaskan
• Bisa offline — main sendiri, lawan bot, atau satu perangkat tanpa internet
• 45 bahasa
• Tanpa iklan. Tanpa pembelian dalam aplikasi.

COCOK UNTUK
• Latihan otak — olahraga harian untuk daya ingat dan konsentrasi
• Anak-anak, orang tua, kakek dan nenek — mudah dipelajari, seru untuk semua usia
• Main bareng keluarga — game cari pasangan gambar yang bisa dimainkan semua orang
```

## ไทย

**Name** (30)
```
Flip Match: เกมจับคู่ภาพ
```

**Subtitle** (30)
```
เกมความจำ เปิดไพ่ ฝึกสมอง
```

**Play title** (30) — Google Play (khác Name: phủ thêm từ khoá Play)
```
Flip Match เกมจับคู่ภาพความจำ
```

**Promotional text** (170)
```
เล่นออนไลน์ได้สูงสุด 4 คน ลองโหมดหาการ์ด จำการ์ดรอบวงแล้วแตะใบที่เหมือนให้เร็วที่สุด เล่นคนเดียวหรือท้าบอทก็ได้
```

**Keywords** (100)
```
จับคู่,การ์ด,ไพ่,ความจำ,จำภาพ,สมาธิ,ปริศนา,เด็ก,ครอบครัว,เพื่อน,หลายคน,ออนไลน์,ไม่ใช้เน็ต,สนุก
```

**Short description** (80) — Google Play
```
เกมเปิดไพ่จับคู่ภาพ ฝึกความจำ เล่นคนเดียว ท้าบอท หรือออนไลน์กับเพื่อน
```

**Description** (4000)
```
Flip Match คือเกมเปิดไพ่จับคู่ฝึกความจำสุดคลาสสิก ทำใหม่ให้เล่นสนุกได้ทันทีทั้งคนเดียวและกับเพื่อน

เปิดไพ่สองใบ ภาพเหมือนกัน? จับคู่สำเร็จ! ไม่เหมือน? จำตำแหน่งไว้แล้วลองใหม่ เคลียร์กระดานให้หมดโดยใช้จำนวนตาให้น้อยที่สุด

เล่นแบบที่คุณชอบ
• คนเดียว — ทำลายสถิติเวลาและจำนวนตาของตัวเอง
• ท้าบอท — ห้าระดับ ตั้งแต่ลูกเจี๊ยบไปจนถึงมังกรเทพ
• เครื่องเดียวกัน — ส่งโทรศัพท์ต่อกัน สูงสุด 4 คน
• ห้องออนไลน์ — สร้างห้อง แชร์รหัส 6 หลักหรือลิงก์ สูงสุด 4 คน
• ทีมและบอท — เลือกเลขทีมเดียวกันเพื่อเล่นด้วยกัน หรือเติมที่ว่างด้วยบอท
• แคมเปญ — การผจญภัย 120 ด่าน แต่ละด่านมีกติกาเฉพาะ

ใหม่! โหมดหาการ์ด
• การ์ดที่วางเป็นวงกลมจะเปิดหน้าให้ดูไม่กี่วินาที — จำให้ได้ก่อนจะคว่ำลง
• การ์ดเป้าหมายโผล่ตรงกลางพร้อมวงนับถอยหลัง แตะใบที่เหมือนกันให้เร็วที่สุด
• 5 รอบ การ์ด 3–8 ใบ ความเร็วสามระดับ — ตอบถูกเร็วเท่าไร ยิ่งได้คะแนนมาก
• เล่นคนเดียว ท้าคอม หรือออนไลน์กับเพื่อน

เห็นพัฒนาการทุกวัน
• เล่นกระดานเล็ก กลาง และใหญ่วันละไม่กี่ตา ก็ได้คะแนนประจำวัน
• ไต่ระดับ: ทองแดง เงิน ทอง แพลทินัม เพชร
• กราฟรายวันให้คุณเห็นความจำที่ดีขึ้นทุกสัปดาห์ ทุกเดือน

กระดานในแบบของคุณ
• กระดาน 12 ขนาด ตั้งแต่วอร์มอัป 4 ใบไปจนถึงสุดโหด 88 ใบ
• กติกาเสริม 5 แบบ แบบละ 4 ระดับ: จับเวลา ชีวิต แอบดู สับไพ่ และการ์ดพิเศษ
• ธีมการ์ดมากมาย ไอคอน 3D สวยงาม: สัตว์ อาหาร ธงชาติ ตัวเลข และอีกมากมาย
• ดีไซน์ลูกกวาด 3D สดใส พร้อมโหมดสว่างและมืด

เล่นแล้วอยากกลับมาอีก
• ความสำเร็จให้ปลดล็อกกว่า 200 รายการ
• สถิติแยกสำหรับกระดานทุกขนาด
• ลงชื่อเข้าใช้ด้วย Apple หรือ Google (ไม่บังคับ) เพื่อซิงค์ความคืบหน้าข้ามอุปกรณ์และไต่อันดับ

เล่นแล้วฟิน
• เปิดไพ่ลื่นไหล พร้อมการสั่นตอบสนอง
• หยุดพักได้ทุกเมื่อ — นาฬิกาหยุด และกระดานถูกซ่อนจนกว่าคุณจะกลับมา
• เอฟเฟกต์และเสียงฉลองชัยชนะสุดสะใจ
• เล่นออฟไลน์ได้ — เล่นคนเดียว ท้าบอท หรือเล่นในเครื่องเดียวกันโดยไม่ต้องใช้เน็ต
• รองรับ 45 ภาษา
• ไม่มีโฆษณา ไม่มีการซื้อในแอป

เหมาะสำหรับ
• ฝึกสมอง — บริหารความจำและสมาธิทุกวัน
• เด็ก พ่อแม่ และผู้สูงอายุ — เล่นง่าย สนุกได้ทุกวัย
• เวลาครอบครัว — เกมเปิดไพ่จับคู่ภาพที่เล่นด้วยกันได้ทั้งบ้าน
```

## Italiano

**Name** (30) — App Store
```
Flip Match: Gioco di memoria
```

**Subtitle** (30) — App Store
```
Trova le coppie, anche online
```

**Play title** (30) — Google Play (khác Name: phủ thêm từ khoá Play)
```
Flip Match: Memoria e Coppie
```

**Promotional text** (170) — App Store, sửa được bất cứ lúc nào không cần duyệt
```
Gioca online fino a 4 persone. Prova Trova la carta: ricorda un cerchio di carte e tocca quella uguale. Da solo o contro il bot.
```

**Keywords** (100) — App Store, phẩy không cách, KHÔNG lặp từ đã có trong Name
```
carte,abbina,immagini,concentrazione,cervello,allenamento,bambini,famiglia,amici,offline,bot
```

**Short description** (80) — Google Play
```
Gira le carte e trova le coppie. Da solo, contro il bot o online con gli amici.
```

**Description** (4000) — cả hai store
```
Flip Match è il classico gioco di memoria con le carte, rinnovato per partite veloci da solo o con gli amici.

Gira due carte. Stesso disegno? È una coppia! Diverse? Ricorda dov'erano e riprova. Svuota il tabellone con meno mosse possibile.

GIOCA COME VUOI
• Da solo: batti il tuo miglior tempo e il tuo record di mosse
• Contro il bot: cinque livelli, dal Pulcino Goffo al Drago Divino
• Stesso dispositivo: passa il telefono, fino a 4 giocatori
• Stanze online: crea una stanza, condividi il codice di 6 cifre o il link, fino a 4 giocatori
• Squadre e bot: scegliete lo stesso numero di squadra per giocare insieme o riempite i posti con i bot
• Campagna: un viaggio di 120 livelli, ognuna con la sua sorpresa

NOVITÀ: TROVA LA CARTA
• Le carte disposte in cerchio restano scoperte per qualche secondo: memorizzale prima che si girino
• Al centro appare la carta da trovare con un anello di conto alla rovescia: tocca quella uguale il più in fretta possibile
• 5 round, da 3 a 8 carte, tre velocità: più rispondi veloce e giusto, più punti fai
• Da solo, contro il computer o online con gli amici

I TUOI PROGRESSI GIORNO DOPO GIORNO
• Gioca qualche tabellone piccolo, medio e grande ogni giorno per ottenere il punteggio del giorno
• Sali di livello: Bronzo, Argento, Oro, Platino e Diamante
• Un grafico giorno per giorno ti mostra come migliora la tua memoria nel corso di settimane e mesi

UN TABELLONE TUTTO TUO
• 12 dimensioni del tabellone, da un riscaldamento con 4 carte a una sfida tremenda con 88
• 5 regole facoltative, ognuna con 4 livelli: tempo, vite, anteprima, mescolamento e carte speciali
• Tantissimi temi con bellissime icone 3D: animali, cibo, bandiere, numeri e tanto altro
• Stile caramella in 3D con modalità chiara e scura

SEMPRE UN MOTIVO PER TORNARE
• Oltre 200 obiettivi da sbloccare
• Record per ogni dimensione del tabellone
• Accesso facoltativo con Apple o Google per sincronizzare i progressi tra i dispositivi e scalare la classifica

FATTO PER FARTI STARE BENE
• Carte che si girano in modo fluido, con feedback aptico
• Pausa quando vuoi: il cronometro si ferma e il tabellone si nasconde finché non torni
• Effetti e suoni di vittoria appaganti
• Funziona offline: niente connessione per le partite da solo, contro il bot o sullo stesso dispositivo
• 45 lingue
• Niente pubblicità. Nessun acquisto in-app.

PERFETTO PER
• Allenare la mente — un esercizio quotidiano per memoria e concentrazione
• Bambini, genitori e nonni — facile da imparare, divertente a ogni età
• Serate di giochi in famiglia — un gioco delle coppie per tutti
```

## Türkçe

**Name** (30) — App Store
```
Flip Match: Hafıza Oyunu
```

**Subtitle** (30) — App Store
```
Kartları eşleştir, eşini bul
```

**Promotional text** (170) — App Store, sửa được bất cứ lúc nào không cần duyệt
```
Çevrim içi 4 kişiye kadar oyna. Kartı Bul'u da dene: çemberdeki kartları aklında tut, aynısına hızla dokun. Tek başına ya da bota karşı.
```

**Keywords** (100) — App Store, phẩy không cách, KHÔNG lặp từ đã có trong Name
```
kart,çift,zeka,beyin,dikkat,bulmaca,resim,çocuk,aile,arkadaş,iki,kişilik,online,çevrimdışı,reklamsız
```

**Short description** (80) — Google Play
```
Kartları çevir, eşini bul, hafızanı geliştir. Tek, bota karşı ya da online oyna.
```

**Description** (4000) — cả hai store
```
Flip Match, klasik hafıza kartı oyununun tek başına ya da arkadaşlarla hızlı eğlence için yeniden tasarlanmış hâli.

İki kart çevir. Aynı resim mi? Eşleşme! Farklı mı? Yerlerini aklında tut ve yeniden dene. Tahtayı olabildiğince az hamlede temizle.

İSTEDİĞİN GİBİ OYNA
• Tek başına — kendi en iyi süreni ve hamle sayını geç
• Bota karşı — Sakar Civciv'den İlahi Ejderha'ya beş seviye
• Aynı cihazda — telefonu elden ele dolaştır, en fazla 4 oyuncu
• Çevrim içi odalar — oda kur, 6 haneli kodu ya da bağlantıyı paylaş, en fazla 4 oyuncu
• Takımlar ve botlar — birlikte oynamak için aynı takım numarasını seçin ya da boş yerleri botlarla doldurun
• Kampanya — her aşamanın kendine özgü bir sürprizi olduğu 120 seviyelik bir yolculuk

YENİ: KARTI BUL
• Çember şeklinde dizilen kartlar birkaç saniye açık kalır — kapanmadan önce aklında tut
• Ortada geri sayım halkasıyla hedef kart belirir: aynısına olabildiğince hızlı dokun
• 5 tur, 3 ila 8 kart, üç hız seviyesi — ne kadar hızlı doğru cevap, o kadar çok puan
• Tek başına, bilgisayara karşı ya da arkadaşlarınla çevrim içi

HER GÜN İLERLEMENİ GÖR
• Her gün birkaç küçük, orta ve büyük tahta oyna, günün puanını al
• Seviye atla: Bronz, Gümüş, Altın, Platin, Elmas
• Günlük grafik, hafızanın haftalar ve aylar içinde nasıl geliştiğini gösterir

TAHTAN, KURALLARIN
• 4 kartlık ısınmadan 88 kartlık zorlu bir meydan okumaya kadar 12 tahta boyutu
• Her biri 4 seviyeli 5 isteğe bağlı kural: süre, can, ön izleme, karıştırma ve özel kartlar
• Güzel 3D simgeli bir sürü kart teması: hayvanlar, yemekler, bayraklar, sayılar ve daha fazlası
• Parlak 3D şeker görünümü, açık ve koyu mod

HEP GERİ DÖN
• Açılacak 200'den fazla başarım
• Her tahta boyutu için rekorlar
• İlerlemeni cihazlar arasında eşitlemek ve liderlik tablosunda yükselmek için isteğe bağlı Apple ya da Google ile giriş

İÇİNİ ISITAN BİR OYUN
• Dokunsal geri bildirimli akıcı kart çevirme
• İstediğin an duraklat — sen dönene kadar saat durur, tahta gizlenir
• Tatmin edici zafer efektleri ve sesleri
• Çevrim dışı çalışır — tek başına, bota karşı ya da aynı cihazdaki oyunlar için internet gerekmez
• 45 dil
• Reklam yok. Uygulama içi satın alma yok.

KİMLER İÇİN
• Beyin egzersizi — hafıza ve odaklanma için günlük antrenman
• Çocuklar, ebeveynler, büyükanne ve büyükbabalar — öğrenmesi kolay, her yaşta eğlenceli
• Aile oyun geceleri — herkesin birlikte oynayabileceği bir eşleştirme oyunu
```

## 繁體中文

**Name** (30) — App Store
```
Flip Match：記憶翻牌找相同
```

**Subtitle** (30) — App Store
```
和好友線上對戰的配對遊戲
```

**Play title** (30) — Google Play (khác Name: phủ thêm từ khoá Play)
```
Flip Match：記憶翻牌配對
```

**Promotional text** (170) — App Store, sửa được bất cứ lúc nào không cần duyệt
```
線上最多 4 人同桌！還有「找卡片」模式：記住一圈卡牌，再飛快點出相同的那張。也能單人玩或對戰電腦。
```

**Keywords** (100) — App Store, phẩy không cách, KHÔNG lặp từ đã có trong Name
```
記憶力,訓練,腦力,專注力,翻翻樂,益智,卡牌,兒童,親子,家庭,多人,雙人,單機,休閒,桌遊,無廣告,幼兒,寶寶,長輩,圖案,記憶大師,好友,離線,頭腦,小遊戲,找對子,神經衰弱
```

**Short description** (80) — Google Play
```
翻牌找相同，訓練記憶力。單人、對戰電腦，或和好友線上一起玩。
```

**Description** (4000) — cả hai store
```
Flip Match 是經典的記憶翻牌遊戲，全新打造，一個人玩或和朋友一起玩都輕鬆上手。

翻開兩張牌。圖案相同？配對成功！不一樣？記住它們的位置，再試一次。用最少的步數清空整個牌桌。

想怎麼玩就怎麼玩
• 單人 — 挑戰自己的最佳時間和最少步數
• 對戰電腦 — 五種難度，從菜鳥小雞到神龍
• 同一支手機 — 輪流傳手機，最多 4 人
• 線上房間 — 建立房間，分享 6 位數房號或連結，最多 4 人
• 組隊與機器人 — 選同一隊號即可同隊，空位可加機器人
• 闖關模式 — 120 關的冒險旅程，每一關都有獨特玩法

新模式：找卡片
• 圍成一圈的卡牌翻開幾秒鐘 — 在蓋上之前記住它們
• 中央出現目標卡牌和倒數圓環，盡快點出和它相同的那張
• 共 5 回合，3 到 8 張牌，三種速度 — 答對越快，得分越高
• 可以單人、對戰電腦，或和好友線上玩

每天看見進步
• 每天玩幾局小、中、大牌桌，就能得出當天的分數
• 從青銅、白銀、黃金、白金一路升到鑽石
• 按日顯示的圖表，讓你看到記憶力在幾週、幾個月裡持續進步

打造專屬牌桌
• 12 種牌桌大小，從 4 張暖身到 88 張極限挑戰
• 5 種選用規則，各有 4 個等級：計時、生命、預覽、洗牌和特殊牌
• 超多卡牌主題，精美 3D 圖示：動物、美食、國旗、數字等等
• 亮澤的 3D 糖果風格，支援淺色與深色模式

越玩越想玩
• 200 多項成就等你解鎖
• 每種牌桌大小都有獨立紀錄
• 可選擇使用 Apple 或 Google 登入，跨裝置同步進度並挑戰排行榜

玩起來就是舒服
• 流暢的翻牌動畫，搭配觸覺回饋
• 隨時暫停 — 時鐘停止、牌桌隱藏，等你回來再繼續
• 爽快的勝利特效和音效
• 支援離線 — 單人、對戰電腦和同一支手機輪流玩都不需要連網
• 支援 45 種語言
• 沒有廣告。沒有 App 內購買。

適合誰玩
• 大腦訓練 —— 每天鍛鍊記憶力與專注力
• 孩子、父母和長輩 —— 規則簡單，老少咸宜
• 家庭遊戲時光 —— 全家一起玩的翻牌配對遊戲
```

## English (U.K.)

Chép từ English (U.S.), chính tả Anh-Anh (centre). Chỉ App Store (`en-GB`); Google Play không dùng mục này.

**Name** (30) — App Store. CÓ "Memory" từ 1.15 (14.12.2026, chủ dự án chọn, học Memory • Classic Game) — ghi chú dưới khối
```
Flip Match: Memory Games
```
1.3.0 từng bị từ chối (Guideline 5.2.1, nhãn hiệu Ravensburger) khi CHƯA có tên tiếng Đức riêng. Tiếng Đức (và mọi ngôn ngữ khác)
vẫn KHÔNG "Memory". Bị từ chối lần nữa → chỉ sửa chữ, nộp lại, không cần build mới; quay về "Flip Match: Matching Card Game".
ĐỪNG chèn dòng giữa tiêu đề `**Trường** (n)` và khối ``` — asc-store / play-store đọc bằng regex, chèn là mất trường (14.12.2026: Play báo 403
"no title for the default language").

**Play title** (30) — Google Play. Khớp App Store (14.12.2026 thêm "Memory"; 02.11.2026 từng bỏ chỉ để khớp, Play không từ chối)
```
Flip Match: Memory Games
```
KHÔNG "Flip Match: Memory Card Game": app khác (LeiYang, com.studio.tiles.flipandmatch) đã dùng trên Play. Play cấm "free"/"no ads" trong tên.

**Subtitle** (30) — App Store
```
Find Pairs Online with Friends
```

**Promotional text** (170) — App Store, sửa được bất cứ lúc nào không cần duyệt
```
Play online with up to 4 friends. Or try Find the Card: remember a ring of cards, then tap the match fast. Solo and vs bot too.
```

**Keywords** (100) — App Store, phẩy không cách, KHÔNG lặp từ đã có trong Name
```
matching,2 player,one,device,picture,concentration,kids,seniors,adults,card,offline,family,classic
```

**Short description** (80) — Google Play
```
Memory card game: match pairs solo, vs bot, 2 player on one device or online
```

**Description** (4000) — cả hai store
```
Flip Match is the classic memory card game, rebuilt for quick fun alone or with friends.

Flip two cards. Same picture? It's a match. Different? Remember where they were and try again. Clear the board in as few moves as you can.

PLAY YOUR WAY
• Solo — beat your own best time and move count
• Versus bot — five levels, from Wobbly Chick to Divine Dragon
• Same device — pass the phone around, up to 4 players
• Online rooms — create a room, share the 6-digit code or link, up to 4 players
• Teams and bots — pick the same team number to play together, or fill empty seats with bots
• Campaign — a 120-level journey where every stage has its own twist

NEW: FIND THE CARD
• A ring of cards flips face-up for a few seconds — remember them before they turn over
• The target card appears in the centre with a countdown ring: tap its match as fast as you can
• 5 rounds, 3 to 8 cards, three speeds — the faster you answer correctly, the more you score
• Play solo, against the computer, or online with friends

A DAILY BRAIN SCORE
• Play a few small, medium and large boards each day to get your score for the day
• Climb the tiers: Bronze, Silver, Gold, Platinum and Diamond
• A chart tracks your score day by day, so you can watch your memory improve over weeks and months

MAKE THE BOARD YOURS
• 12 board sizes, from a 4-card warm-up to a brutal 88-card challenge
• 5 optional rules, each with 4 levels: timer, lives, peek, shuffle and special cards
• Lots of card themes with beautiful 3D icons: animals, food, flags, numbers and more
• Glossy 3D candy look with light and dark mode

KEEP COMING BACK
• 200+ achievements to unlock
• Records for every board size
• Optional Sign in with Apple or Google to sync progress across devices and climb the leaderboard

MADE TO FEEL GOOD
• Smooth card flips with haptic feedback
• Pause anytime — the clock stops and the board hides until you're back
• Satisfying win effects and sounds
• Works offline — no connection needed for solo, bot or same-device games
• 45 languages
• No ads. No in-app purchases.

GREAT FOR
• Brain training — a quick daily workout for memory and concentration
• Kids, parents and grandparents — easy to learn, fun at any age
• Family game night — a matching pairs game everyone can play together
```

## Español (México)

> Tên RIÊNG (30.11.2026): "Flip Match: Juego de Memoria" đã có app của tài khoản khác giữ ở store Mexico (Apple 409). "Memorama" = cách người Mexico gọi game lật thẻ.

Chép từ Español, đổi vài chữ cho giọng Mexico (celular, ustedes, cuenta regresiva). Chỉ App Store (`es-MX`); Google Play không dùng mục này.

**Name** (30)
```
Flip Match: Memorama de Pares
```

**Subtitle** (30)
```
Memorama de parejas con amigos
```

**Play title** (30) — Google Play (khác Name: phủ thêm từ khoá Play)
```
Flip Match: Memorama Parejas
```

**Promotional text** (170)
```
Juega online hasta 4 personas. Prueba también Encuentra la carta: memoriza un círculo de cartas y toca la igual. Solo o contra un bot.
```

**Keywords** (100)
```
memotest,cartas,concentración,cerebro,niños,familia,multijugador,online,offline,memorizar,juegos
```

**Short description** (80) — Google Play
```
Memorama clásico: voltea cartas y encuentra parejas. Solo, vs bot u online
```

**Description** (4000)
```
Flip Match es el clásico juego de memoria con cartas, renovado para echar una partida rápida solo o con amigos.

Voltea dos cartas. ¿Mismo dibujo? ¡Pareja! ¿Distinto? Recuerda dónde estaban y vuelve a intentarlo. Limpia el tablero con el menor número de movimientos posible.

JUEGA A TU MANERA
• Solo: supera tu mejor tiempo y tu récord de movimientos
• Contra el bot: cinco niveles, del Pollito Torpe al Dragón Divino
• Mismo dispositivo: pasa el celular, hasta 4 jugadores
• Salas online: crea una sala, comparte el código de 6 dígitos o el enlace, hasta 4 jugadores
• Equipos y bots: elijan el mismo número de equipo para jugar juntos o llenen los lugares vacíos con bots
• Campaña: un viaje de 75 niveles, cada uno con su propio giro

NUEVO: ENCUENTRA LA CARTA
• Las cartas de un círculo se muestran boca arriba unos segundos: memorízalas antes de que se volteen
• La carta objetivo aparece en el centro con un anillo de cuenta regresiva: toca la igual lo más rápido que puedas
• 5 rondas, de 3 a 8 cartas y tres velocidades: cuanto antes aciertes, más puntos
• Juega solo, contra la máquina u online con amigos

TU PROGRESO DÍA A DÍA
• Juega unos tableros pequeños, medianos y grandes cada día y obtén tu puntuación diaria
• Sube de rango: Bronce, Plata, Oro, Platino y Diamante
• Un gráfico día a día te muestra cómo mejora tu memoria semana tras semana y mes a mes

UN TABLERO A TU MEDIDA
• 12 tamaños de tablero, desde un calentamiento de 4 cartas hasta un desafío brutal de 88
• 5 reglas opcionales con 4 niveles cada una: tiempo, vidas, vistazo, barajar y cartas especiales
• Muchísimos temas con preciosos iconos 3D: animales, comida, banderas, números y mucho más
• Estilo dulce en 3D con modo claro y oscuro

SIEMPRE HAY UN MOTIVO PARA VOLVER
• Más de 200 logros por desbloquear
• Récords para cada tamaño de tablero
• Inicia sesión con Apple o Google (opcional) para sincronizar tu progreso entre dispositivos y subir en la clasificación

HECHO PARA DISFRUTAR
• Volteos suaves con respuesta háptica
• Pausa cuando quieras: el reloj se detiene y el tablero se oculta hasta que vuelvas
• Efectos y sonidos de victoria muy satisfactorios
• Funciona sin conexión: no necesitas internet para jugar solo, contra el bot o en el mismo dispositivo
• 45 idiomas
• Sin anuncios. Sin compras dentro de la app.

IDEAL PARA
• Entrenar la mente — un ejercicio diario de memoria y concentración
• Niños, padres y abuelos — fácil de aprender, divertido a cualquier edad
• Noches de juego en familia — un memorama de parejas para todos
```

## Nederlands

**Name** (30) — App Store. KHÔNG "Memory" (nhãn hiệu Ravensburger, ở NL "memory" là tên trò chơi phổ biến nhất nhưng vẫn là nhãn hiệu)
```
Flip Match: Paren zoeken
```

**Play title** (30) — Google Play (khác Name: phủ thêm từ khoá "geheugenspel")
```
Flip Match: Geheugenspel
```

**Subtitle** (30) — App Store
```
Kaartspel met vrienden online
```

**Promotional text** (170) — App Store
```
Speel online met tot 4 vrienden. Of probeer Zoek de kaart: onthoud een kring kaarten en tik snel het paar. Ook solo en tegen bot.
```

**Keywords** (100) — App Store, phẩy không cách, không lặp từ trong Name
```
geheugenspel,breintraining,kaartspel,concentratie,kinderen,familie,offline,puzzel,2 spelers,brein
```

**Short description** (80) — Google Play
```
Klassiek geheugenspel: draai kaarten, vind paren. Solo, tegen bot of online
```

**Description** (4000) — cả hai store
```
Flip Match is het klassieke geheugenspel met kaarten, opnieuw gemaakt voor snel plezier alleen of met vrienden.

Draai twee kaarten om. Hetzelfde plaatje? Een paar! Verschillend? Onthoud waar ze lagen en probeer het opnieuw. Speel het bord leeg in zo weinig zetten als je kunt.

SPEEL ZOALS JIJ WILT
• Solo — verbeter je eigen beste tijd en aantal zetten
• Tegen de computer — vijf niveaus, van Wiebelkuiken tot Godendraak
• Op één toestel — geef de telefoon door, tot 4 spelers
• Online kamers — maak een kamer, deel de 6-cijferige code of link, tot 4 spelers
• Teams en bots — kies hetzelfde teamnummer om samen te spelen, of vul lege plekken met bots
• Campagne — een tocht van 120 levels waarin elke etappe een eigen twist heeft

NIEUW: ZOEK DE KAART
• Een kring kaarten ligt een paar seconden open — onthoud ze voordat ze omdraaien
• De gezochte kaart verschijnt in het midden met een aftelring: tik zo snel mogelijk op het paar
• 5 rondes, 3 tot 8 kaarten, drie snelheden — hoe sneller je goed antwoordt, hoe meer punten
• Speel solo, tegen de computer of online met vrienden

EEN DAGELIJKSE GEHEUGENSCORE
• Speel elke dag een paar kleine, middelgrote en grote borden voor je score van de dag
• Klim door de rangen: Brons, Zilver, Goud, Platina en Diamant
• Een grafiek volgt je score dag na dag, zodat je je geheugen over weken en maanden ziet groeien

MAAK HET BORD VAN JOU
• 12 bordgroottes, van een opwarmertje met 4 kaarten tot een keiharde uitdaging met 88 kaarten
• 5 optionele regels, elk met 4 standen: klok, levens, vooraf kijken, schudden en speciale kaarten
• Veel kaartthema’s met prachtige 3D-iconen: dieren, eten, vlaggen, cijfers en meer
• Glanzende 3D-snoeplook met lichte en donkere modus

BLIJF TERUGKOMEN
• Meer dan 100 prestaties om te ontgrendelen
• Records voor elke bordgrootte
• Optioneel inloggen met Apple of Google om je voortgang te synchroniseren en op de ranglijst te klimmen

GEMAAKT OM FIJN TE VOELEN
• Soepel omdraaiende kaarten met haptische feedback
• Pauzeer wanneer je wilt — de klok stopt en het bord verdwijnt tot je terug bent
• Heerlijke effecten en geluiden als je wint
• Werkt offline — geen verbinding nodig voor solo, tegen de bot of op één toestel
• 45 talen
• Geen reclame. Geen in-app-aankopen.

IDEAAL VOOR
• Breintraining — een korte dagelijkse workout voor geheugen en concentratie
• Kinderen, ouders en grootouders — makkelijk te leren, leuk op elke leeftijd
• Spelletjesavond met het gezin — een paren-zoekspel dat iedereen samen kan spelen
```

## Svenska

**Name** (30) — App Store. KHÔNG "Memory" (nhãn hiệu Ravensburger)
```
Flip Match: Hitta paren
```

**Play title** (30) — Google Play (khác Name: phủ thêm từ khoá "minnesspel")
```
Flip Match: Minnesspel
```

**Subtitle** (30) — App Store
```
Kortspel online med vänner
```

**Promotional text** (170) — App Store
```
Spela online med upp till 4 vänner. Eller testa Hitta kortet: minns en ring av kort och tryck snabbt på paret. Även solo och mot bot.
```

**Keywords** (100) — App Store, phẩy không cách, không lặp từ trong Name
```
minnesspel,hjärngympa,kortspel,koncentration,barn,familj,offline,pussel,2 spelare,minne,hjärna
```

**Short description** (80) — Google Play
```
Klassiskt minnesspel: vänd kort, hitta par. Solo, mot bot eller online
```

**Description** (4000) — cả hai store
```
Flip Match är det klassiska minnesspelet med kort, nygjort för snabb underhållning på egen hand eller med vänner.

Vänd två kort. Samma bild? Ett par! Olika? Kom ihåg var de låg och försök igen. Töm brädet på så få drag som möjligt.

SPELA SOM DU VILL
• Solo — slå din egen bästa tid och ditt eget dragrekord
• Mot datorn — fem nivåer, från Vinglig kyckling till Gudadrake
• På samma enhet — skicka runt telefonen, upp till 4 spelare
• Onlinerum — skapa ett rum, dela den 6-siffriga koden eller länken, upp till 4 spelare
• Lag och botar — välj samma lagnummer för att spela ihop, eller fyll tomma platser med botar
• Kampanj — en resa genom 120 nivåer där varje etapp har sin egen twist

NYTT: HITTA KORTET
• En ring av kort visas i några sekunder — minns dem innan de vänds
• Målkortet dyker upp i mitten med en nedräkningsring: tryck på paret så snabbt du kan
• 5 omgångar, 3 till 8 kort, tre tempon — ju snabbare du svarar rätt, desto mer poäng
• Spela solo, mot datorn eller online med vänner

DAGLIGA MINNESPOÄNG
• Spela några små, mellanstora och stora brädor varje dag för att få dagens poäng
• Klättra genom rangerna: Brons, Silver, Guld, Platina och Diamant
• Ett diagram följer dina poäng dag för dag, så att du ser minnet bli bättre över veckor och månader

GÖR BRÄDET TILL DITT
• 12 brädstorlekar, från en uppvärmning med 4 kort till en tuff utmaning med 88 kort
• 5 valfria regler med 4 nivåer var: klocka, liv, förhandstitt, blandning och specialkort
• Massor av korttema med snygga 3D-ikoner: djur, mat, flaggor, siffror med mera
• Glansig 3D-godislook med ljust och mörkt läge

FÅR DIG ATT KOMMA TILLBAKA
• Över 100 prestationer att låsa upp
• Rekord för varje brädstorlek
• Valfri inloggning med Apple eller Google för att synka framsteg mellan enheter och klättra på topplistan

GJORT FÖR ATT KÄNNAS SKÖNT
• Mjuka kortvändningar med haptisk återkoppling
• Pausa när du vill — klockan stannar och brädet döljs tills du är tillbaka
• Härliga vinsteffekter och ljud
• Funkar offline — ingen anslutning behövs för solo, mot bot eller på samma enhet
• 45 språk
• Ingen reklam. Inga köp i appen.

PERFEKT FÖR
• Hjärngympa — ett kort dagligt pass för minne och koncentration
• Barn, föräldrar och mor- och farföräldrar — lätt att lära sig, kul i alla åldrar
• Spelkväll med familjen — ett parspel som alla kan spela tillsammans
```

## Polski

**Name** (30) — App Store
```
Flip Match: znajdź pary
```

**Play title** (30) — Google Play
```
Flip Match: znajdź pary
```

**Subtitle** (30) — App Store
```
Pary online ze znajomymi
```

**Promotional text** (170) — App Store
```
Graj online z maks. 4 osobami. Albo spróbuj Znajdź kartę: zapamiętaj krąg kart i szybko stuknij parę. Jest też solo i bot.
```

**Keywords** (100) — App Store
```
pamięć,karty,pary,mózg,trening,koncentracja,dla dzieci,rodzinna,dla dwojga,offline,łamigłówka
```

**Short description** (80) — Google Play
```
Klasyczna gra pamięciowa: odkrywaj karty, szukaj par. Solo, z botem lub online
```

**Description** (4000) — cả hai store
```
Flip Match to klasyczna karciana gra pamięciowa, stworzona do szybkiej zabawy w pojedynkę lub ze znajomymi.

Odwróć dwie karty. Ten sam obrazek? Masz parę! Różne? Zapamiętaj, gdzie leżą, i spróbuj jeszcze raz. Wyczyść planszę w jak najmniejszej liczbie ruchów.

GRAJ PO SWOJEMU
• Solo — pobij własny rekord czasu i ruchów
• Z botem — pięć poziomów, od Chwiejnego Kurczaka po Boskiego Smoka
• Jedno urządzenie — podawajcie sobie telefon, do 4 graczy
• Pokoje online — załóż pokój, udostępnij 6-cyfrowy kod lub link, do 4 graczy
• Drużyny i boty — wybierzcie ten sam numer drużyny, by grać razem, albo zapełnijcie wolne miejsca botami
• Kampania — wyprawa przez 120 poziomów, w której każdy etap ma własny haczyk

NOWOŚĆ: ZNAJDŹ KARTĘ
• Krąg kart odsłania się na kilka sekund — zapamiętaj je, zanim się odwrócą
• Na środku pojawia się karta-cel z odliczającym pierścieniem: jak najszybciej stuknij jej parę
• 5 rund, od 3 do 8 kart, trzy prędkości — im szybciej odpowiesz dobrze, tym więcej punktów
• Graj solo, z komputerem albo online ze znajomymi

CODZIENNY WYNIK PAMIĘCI
• Zagraj każdego dnia kilka małych, średnich i dużych plansz, by poznać swój wynik dnia
• Zdobywaj kolejne rangi: Brąz, Srebro, Złoto, Platyna i Diament
• Wykres pokazuje wynik dzień po dniu — zobacz, jak Twoja pamięć rośnie z tygodnia na tydzień i z miesiąca na miesiąc

PLANSZA NA TWOJĄ MIARĘ
• 12 rozmiarów planszy, od rozgrzewki na 4 karty po brutalne wyzwanie na 88
• 5 opcjonalnych zasad, każda z 4 poziomami: czas, życia, podgląd, tasowanie i karty specjalne
• Mnóstwo motywów kart z pięknymi ikonami 3D: zwierzęta, jedzenie, flagi, liczby i nie tylko
• Błyszczący, cukierkowy styl 3D z trybem jasnym i ciemnym

WRACAJ PO WIĘCEJ
• Ponad 200 osiągnięć do zdobycia
• Rekordy dla każdego rozmiaru planszy
• Opcjonalne logowanie przez Apple lub Google, by synchronizować postępy między urządzeniami i wspinać się w rankingu

PRZYJEMNOŚĆ Z GRY
• Płynne odwracanie kart z wibracjami
• Pauza w każdej chwili — zegar staje, a plansza się chowa, aż wrócisz
• Efektowne animacje i dźwięki zwycięstwa
• Działa offline — gra solo, z botem i na jednym urządzeniu nie wymaga internetu
• 45 języków
• Bez reklam. Bez zakupów w aplikacji.

ŚWIETNA DLA
• Treningu mózgu — krótkie codzienne ćwiczenie pamięci i koncentracji
• Dzieci, rodziców i dziadków — łatwo się nauczyć, frajda w każdym wieku
• Rodzinnych wieczorów — gra w pary, w którą wszyscy mogą grać razem
```

## Čeština

**Name** (30) — App Store. KHÔNG chữ "Memory"
```
Flip Match: Pexeso s kartami
```

**Play title** (30) — Google Play. Cũng KHÔNG "Memory"
```
Flip Match: Pexeso s kartami
```

**Subtitle** (30) — App Store
```
Hledej páry online s přáteli
```

**Promotional text** (170) — App Store, sửa được bất cứ lúc nào không cần duyệt
```
Hraj online až se 4 přáteli. Nebo zkus Najdi kartu: zapamatuj si kruh karet a rychle klepni na pár. Hraj i sólo a s robotem.
```

**Keywords** (100) — App Store, phẩy không cách, KHÔNG lặp từ đã có trong Name
```
paměť,hra,mozek,trénink,páry,karty,děti,rodina,dva hráči,multiplayer,offline,soustředění,hádanky
```

**Short description** (80) — Google Play
```
Klasické pexeso: otáčej karty a hledej páry. Sólo, s robotem i online s přáteli
```

**Description** (4000) — cả hai store
```
Flip Match je klasické pexeso v novém kabátě – na rychlou zábavu o samotě i s přáteli.

Otoč dvě karty. Stejný obrázek? Máš pár. Jiný? Zapamatuj si, kde byly, a zkus to znovu. Vyčisti plochu na co nejméně tahů.

HRAJ PO SVÉM
• Sólo – překonávej svůj nejlepší čas a počet tahů
• Proti robotovi – pět úrovní, od Kuřátka Motovidla po Božského draka
• Na jednom zařízení – předávejte si telefon, až 4 hráči
• Online místnosti – založ místnost, pošli šestimístný kód nebo odkaz, až 4 hráči
• Týmy a roboti – stejné číslo týmu znamená hrát spolu, prázdná místa obsadí roboti
• Kampaň – cesta 120 úrovněmi, kde má každá etapa svůj háček

NOVINKA: NAJDI KARTU
• Kruh karet se na pár sekund otočí lícem nahoru – zapamatuj si je, než se otočí zpět
• Hledaná karta se objeví uprostřed s odpočtem: klepni na její pár co nejrychleji
• 5 kol, 3 až 8 karet, tři rychlosti – čím rychleji odpovíš správně, tím víc bodů
• Hraj sólo, proti počítači nebo online s přáteli

DENNÍ SKÓRE PAMĚTI
• Zahraj si každý den pár malých, středních a velkých ploch a získej skóre dne
• Stoupej po stupních: Bronz, Stříbro, Zlato, Platina a Diamant
• Graf sleduje tvé skóre den po dni, takže uvidíš, jak se ti paměť zlepšuje za týdny i měsíce

PLOCHA PODLE TEBE
• 12 velikostí plochy, od rozehřívacích 4 karet po drsných 88
• 5 volitelných pravidel, každé se 4 úrovněmi: čas, životy, náhled, míchání a speciální karty
• Spousta motivů karet s krásnými 3D ikonami: zvířata, jídlo, vlajky, čísla a další
• Lesklý 3D bonbonový vzhled se světlým i tmavým režimem

DŮVODY SE VRACET
• Přes 100 úspěchů k odemčení
• Rekordy pro každou velikost plochy
• Nepovinné přihlášení přes Apple nebo Google – synchronizace postupu mezi zařízeními a žebříček

PŘÍJEMNÉ HRANÍ
• Plynulé otáčení karet s hmatovou odezvou
• Pauza kdykoli – čas se zastaví a plocha se skryje, dokud se nevrátíš
• Parádní efekty a zvuky při výhře
• Funguje offline – sólo, robot i hra na jednom zařízení bez připojení
• 45 jazyků
• Bez reklam. Bez nákupů v aplikaci.

SKVĚLÉ PRO
• Trénink mozku – rychlé denní cvičení paměti a soustředění
• Děti, rodiče i prarodiče – snadno se naučí, baví v každém věku
• Rodinné hraní – pexeso, které si zahrají všichni společně
```

## Română

**Name** (30) — App Store. KHÔNG chữ "Memory"
```
Flip Match: Joc de perechi
```

**Play title** (30) — Google Play. Cũng KHÔNG "Memory"
```
Flip Match: Joc de perechi
```

**Subtitle** (30) — App Store
```
Perechi online cu prietenii
```

**Promotional text** (170) — App Store, sửa được bất cứ lúc nào không cần duyệt
```
Joacă online cu până la 4 prieteni. Sau joacă Găsește cartea: reții un cerc de cărți, atingi rapid perechea. Și singur sau cu botul.
```

**Keywords** (100) — App Store, phẩy không cách, KHÔNG lặp từ đã có trong Name
```
memorie,cărți,creier,minte,atenție,concentrare,logică,copii,familie,2 jucători,multiplayer,offline
```

**Short description** (80) — Google Play
```
Joc clasic de memorie: întoarce cărți, găsește perechi. Singur, cu botul, online
```

**Description** (4000) — cả hai store
```
Flip Match este clasicul joc de memorie cu cărți, refăcut pentru distracție rapidă, singur sau cu prietenii.

Întoarce două cărți. Aceeași imagine? E o pereche. Diferite? Ține minte unde erau și încearcă din nou. Golește tabla din cât mai puține mutări.

JOACĂ CUM ÎȚI PLACE
• Singur — bate-ți propriul record de timp și de mutări
• Contra botului — cinci niveluri, de la Puiul Buimac la Dragonul Divin
• Pe același dispozitiv — dați telefonul din mână în mână, până la 4 jucători
• Camere online — creează o cameră, trimite codul din 6 cifre sau linkul, până la 4 jucători
• Echipe și boți — alegeți același număr de echipă ca să jucați împreună sau umpleți locurile libere cu boți
• Campanie — o călătorie de 120 de niveluri, fiecare etapă cu surpriza ei

NOU: GĂSEȘTE CARTEA
• Un cerc de cărți stă cu fața în sus câteva secunde — reține-le înainte să se întoarcă
• Cartea căutată apare în centru, cu un cerc de numărătoare inversă: atinge-i perechea cât poți de repede
• 5 runde, de la 3 la 8 cărți, trei viteze — cu cât răspunzi corect mai repede, cu atât iei mai multe puncte
• Joacă singur, contra calculatorului sau online cu prietenii

UN SCOR ZILNIC PENTRU MINTE
• Joacă în fiecare zi câteva table mici, medii și mari ca să primești scorul zilei
• Urcă pe trepte: Bronz, Argint, Aur, Platină și Diamant
• Un grafic îți urmărește scorul zi de zi, ca să vezi cum ți se îmbunătățește memoria în săptămâni și luni

TABLA TA, REGULILE TALE
• 12 mărimi de tablă, de la o încălzire cu 4 cărți la o provocare dură cu 88 de cărți
• 5 reguli opționale, fiecare cu 4 trepte: cronometru, vieți, previzualizare, amestecare și cărți speciale
• Multe teme de cărți cu pictograme 3D frumoase: animale, mâncare, steaguri, cifre și altele
• Aspect 3D lucios, ca de bomboane, cu mod luminos și întunecat

MOTIVE SĂ REVII
• Peste 100 de realizări de deblocat
• Recorduri pentru fiecare mărime de tablă
• Conectare opțională cu Apple sau Google, ca să-ți sincronizezi progresul pe dispozitive și să urci în clasament

FĂCUT SĂ FIE PLĂCUT
• Cărți care se întorc lin, cu vibrații discrete
• Pauză oricând — ceasul se oprește și tabla se ascunde până revii
• Efecte și sunete de victorie pe cinste
• Merge offline — nu ai nevoie de internet pentru jocul singur, cu botul sau pe același dispozitiv
• 45 limbi
• Fără reclame. Fără achiziții în aplicație.

POTRIVIT PENTRU
• Antrenamentul minții — un exercițiu zilnic rapid pentru memorie și concentrare
• Copii, părinți și bunici — ușor de învățat, distractiv la orice vârstă
• Seara de jocuri în familie — un joc cu perechi pe care îl pot juca toți împreună
```

## Magyar

**Name** (30) — App Store
```
Flip Match: Párkereső játék
```

**Play title** (30) — Google Play
```
Flip Match: Párkereső játék
```

**Subtitle** (30) — App Store
```
Párkeresés online barátokkal
```

**Promotional text** (170) — App Store
```
Játssz online akár 4 baráttal. Vagy próbáld a Kártyakeresőt: jegyezd meg a kört, és koppints a párra. Egyedül és gép ellen is.
```

**Keywords** (100) — App Store
```
memória,memóriajáték,agytorna,kártyajáték,kártya,pár,teszt,többjátékos,család,gyerek,offline,logika
```

**Short description** (80) — Google Play
```
Klasszikus párkereső: fordíts kártyát, keress párt. Egyedül, gép ellen, online
```

**Description** (4000) — cả hai store
```
A Flip Match a klasszikus párkereső kártyajáték, újragondolva gyors szórakozásra egyedül vagy barátokkal.

Fordíts fel két kártyát. Ugyanaz a kép? Megvan a pár. Különböző? Jegyezd meg, hol voltak, és próbáld újra. Pucold ki a táblát a lehető legkevesebb lépésből.

JÁTSSZ, AHOGY SZERETSZ
• Egyedül — döntsd meg a saját idő- és lépésrekordodat
• Gép ellen — öt szint, a Totyogó Csibétől az Isteni Sárkányig
• Egy eszközön — adjátok körbe a telefont, legfeljebb 4 játékos
• Online szobák — hozz létre szobát, oszd meg a 6 jegyű kódot vagy a linket, legfeljebb 4 játékos
• Csapatok és gépek — azonos csapatszámmal együtt játszotok, az üres helyekre gépet tehetsz
• Kampány — 120 pályás kaland, minden szakasznak saját csavarja van

ÚJ: KÁRTYAKERESŐ
• Egy kártyakör néhány másodpercre felfordul — jegyezd meg, mielőtt lefordulnak
• Középen megjelenik a keresett kártya visszaszámláló gyűrűvel: koppints a párjára, amilyen gyorsan csak tudsz
• 5 kör, 3–8 kártya, három tempó — minél gyorsabban válaszolsz jól, annál több pont jár
• Játszhatsz egyedül, a gép ellen vagy online a barátaiddal

NAPI MEMÓRIAPONT
• Játssz naponta néhány kicsi, közepes és nagy táblát, és megkapod a napi pontszámodat
• Lépj feljebb a fokozatokon: Bronz, Ezüst, Arany, Platina és Gyémánt
• Egy grafikon napról napra mutatja a pontszámodat, így hetek és hónapok alatt láthatod, hogyan fejlődik a memóriád

ALAKÍTSD A SAJÁT TÁBLÁDAT
• 12 táblaméret, a 4 kártyás bemelegítéstől a kemény 88 kártyás kihívásig
• 5 választható szabály, mindegyik 4 fokozattal: időzítő, életek, előnézet, keverés és különleges lapok
• Rengeteg kártyatéma gyönyörű 3D ikonokkal: állatok, ételek, zászlók, számok és még sok más
• Fényes 3D cukorka-stílus világos és sötét móddal

MINDIG VAN MIÉRT VISSZATÉRNI
• Több mint 100 megszerezhető eredmény
• Rekordok minden táblaméretre
• Nem kötelező bejelentkezés Apple- vagy Google-fiókkal: szinkronizálás az eszközeid között és ranglista

JÓ ÉRZÉS JÁTSZANI
• Sima kártyafordítás, finom rezgéssel
• Bármikor szüneteltetheted — az óra megáll, a tábla elrejtőzik, amíg vissza nem jössz
• Látványos győzelmi effektek és hangok
• Offline is működik — egyéni, gép elleni és egy eszközös játékhoz nem kell internet
• 45 nyelv
• Nincs reklám. Nincsenek alkalmazáson belüli vásárlások.

KINEK AJÁNLJUK?
• Agytornához — gyors napi edzés a memóriának és a koncentrációnak
• Gyerekeknek, szülőknek és nagyszülőknek — könnyű megtanulni, bármely korban szórakoztató
• Családi játékestékre — párkereső játék, amelyet mindenki együtt játszhat
```

## Ελληνικά

**Name** (30) — App Store
```
Flip Match: Βρες τα ζευγάρια
```

**Play title** (30) — Google Play
```
Flip Match: Βρες τα ζευγάρια
```

**Subtitle** (30) — App Store
```
Ζευγάρια online με φίλους
```

**Promotional text** (170) — App Store
```
Παίξε online με έως 4 φίλους. Ή δοκίμασε το «Βρες την κάρτα»: θυμήσου τον κύκλο, πάτα γρήγορα το ταίρι. Και σόλο ή με μποτ.
```

**Keywords** (100) — App Store
```
μνήμη,παιχνίδι μνήμης,κάρτες,μυαλό,εγκέφαλος,2 παίκτες,οικογένεια,παιδιά,συγκέντρωση,offline,παζλ
```

**Short description** (80) — Google Play
```
Κλασικό παιχνίδι μνήμης: γύρνα κάρτες, βρες ζευγάρια. Μόνος, με μποτ ή online
```

**Description** (4000) — cả hai store
```
Το Flip Match είναι το κλασικό παιχνίδι μνήμης με κάρτες, φτιαγμένο από την αρχή για γρήγορη διασκέδαση μόνος ή με φίλους.

Γύρνα δύο κάρτες. Ίδια εικόνα; Ζευγάρι! Διαφορετική; Θυμήσου πού ήταν και δοκίμασε ξανά. Καθάρισε το ταμπλό με όσο λιγότερες κινήσεις μπορείς.

ΠΑΙΞΕ ΟΠΩΣ ΘΕΣ
• Σόλο — σπάσε το δικό σου ρεκόρ χρόνου και κινήσεων
• Εναντίον μποτ — πέντε επίπεδα, από το Κοτοπουλάκι μέχρι τον Θεϊκό Δράκο
• Ίδια συσκευή — δώσε το κινητό στον επόμενο, έως 4 παίκτες
• Online δωμάτια — φτιάξε δωμάτιο, μοιράσου τον εξαψήφιο κωδικό ή τον σύνδεσμο, έως 4 παίκτες
• Ομάδες και μποτ — διαλέξτε τον ίδιο αριθμό ομάδας για να παίξετε μαζί, ή γέμισε τις άδειες θέσεις με μποτ
• Καμπάνια — ένα ταξίδι 120 πιστών όπου κάθε στάδιο έχει τη δική του έκπληξη

ΝΕΟ: ΒΡΕΣ ΤΗΝ ΚΑΡΤΑ
• Ένας κύκλος από κάρτες ανοίγει για λίγα δευτερόλεπτα — θυμήσου τες πριν γυρίσουν
• Η κάρτα-στόχος εμφανίζεται στο κέντρο με κύκλο αντίστροφης μέτρησης: πάτα το ταίρι της όσο πιο γρήγορα μπορείς
• 5 γύροι, 3 έως 8 κάρτες, τρεις ταχύτητες — όσο πιο γρήγορα απαντάς σωστά, τόσο περισσότερους πόντους παίρνεις
• Παίξε σόλο, εναντίον του υπολογιστή ή online με φίλους

ΚΑΘΗΜΕΡΙΝΟ ΣΚΟΡ ΜΝΗΜΗΣ
• Παίξε μερικά μικρά, μεσαία και μεγάλα ταμπλό κάθε μέρα για να πάρεις το σκορ της ημέρας
• Ανέβα επίπεδα: Χάλκινο, Ασημένιο, Χρυσό, Πλατινένιο και Διαμαντένιο
• Ένα διάγραμμα δείχνει το σκορ σου μέρα με τη μέρα, για να βλέπεις τη μνήμη σου να βελτιώνεται μέσα σε εβδομάδες και μήνες

ΦΤΙΑΞΕ ΤΟ ΤΑΜΠΛΟ ΟΠΩΣ ΤΟ ΘΕΛΕΙΣ
• 12 μεγέθη ταμπλό, από ζέσταμα με 4 κάρτες μέχρι σκληρή πρόκληση με 88 κάρτες
• 5 προαιρετικοί κανόνες με 4 επίπεδα ο καθένας: χρόνος, ζωές, ματιά, ανακάτεμα και ειδικές κάρτες
• Πολλά θέματα καρτών με όμορφα 3D εικονίδια: ζώα, φαγητό, σημαίες, αριθμοί και άλλα
• Γυαλιστερή 3D εμφάνιση καραμέλας με φωτεινή και σκοτεινή λειτουργία

ΘΑ ΘΕΛΕΙΣ ΝΑ ΞΑΝΑΓΥΡΙΖΕΙΣ
• Πάνω από 100 επιτεύγματα για ξεκλείδωμα
• Ρεκόρ για κάθε μέγεθος ταμπλό
• Προαιρετική σύνδεση με Apple ή Google για συγχρονισμό της προόδου σε όλες τις συσκευές και άνοδο στην κατάταξη

ΦΤΙΑΓΜΕΝΟ ΓΙΑ ΝΑ ΣΕ ΚΑΝΕΙ ΝΑ ΝΙΩΘΕΙΣ ΩΡΑΙΑ
• Ομαλό γύρισμα καρτών με απτική απόκριση
• Παύση όποτε θες — το ρολόι σταματά και το ταμπλό κρύβεται μέχρι να επιστρέψεις
• Ικανοποιητικά εφέ και ήχοι νίκης
• Παίζει offline — δεν χρειάζεται σύνδεση για σόλο, μποτ ή παιχνίδια στην ίδια συσκευή
• 45 γλώσσες
• Χωρίς διαφημίσεις. Χωρίς αγορές μέσα στην εφαρμογή.

ΙΔΑΝΙΚΟ ΓΙΑ
• Εξάσκηση του μυαλού — μια γρήγορη καθημερινή γυμναστική για τη μνήμη και τη συγκέντρωση
• Παιδιά, γονείς και παππούδες — μαθαίνεται εύκολα, διασκεδαστικό σε κάθε ηλικία
• Οικογενειακές βραδιές — ένα παιχνίδι ζευγαριών που μπορούν να παίξουν όλοι μαζί
```

## Українська

**Name** (30) — App Store
```
Flip Match: знайди пару
```

**Play title** (30) — Google Play
```
Flip Match: знайди пару
```

**Subtitle** (30) — App Store
```
Пари онлайн із друзями
```

**Promotional text** (170) — App Store
```
Грай онлайн до 4 гравців. Або спробуй «Знайди картку»: запам’ятай коло карток і швидко торкнись пари. Є соло й бот.
```

**Keywords** (100) — App Store
```
пам'ять,картки,мозок,тренування,уважність,для дітей,сімейна,на двох,мультиплеєр,офлайн,головоломка
```

**Short description** (80) — Google Play
```
Класична гра на пам’ять: перевертай картки, шукай пари. Соло, з ботом чи онлайн
```

**Description** (4000) — cả hai store
```
Flip Match — класична карткова гра на пам’ять, створена для швидкої розваги наодинці чи з друзями.

Переверни дві картки. Однакові картинки? Це пара! Різні? Запам’ятай, де вони лежать, і спробуй ще. Очисть поле за якомога менше ходів.

ГРАЙ ЯК ХОЧЕШ
• Соло — побий власний рекорд часу й ходів
• Проти бота — п’ять рівнів, від Курчати-незграби до Божественного дракона
• Один пристрій — передавайте телефон по колу, до 4 гравців
• Онлайн-кімнати — створи кімнату, поділися 6-значним кодом або посиланням, до 4 гравців
• Команди й боти — виберіть однаковий номер команди, щоб грати разом, або заповніть вільні місця ботами
• Кампанія — подорож на 120 рівнів, де кожен етап має свою родзинку

НОВЕ: ЗНАЙДИ КАРТКУ
• Коло карток відкривається на кілька секунд — запам’ятай їх, поки вони не перевернулися
• У центрі з’являється картка-ціль із кільцем відліку: якнайшвидше торкнись її пари
• 5 раундів, від 3 до 8 карток, три швидкості — що швидше правильна відповідь, то більше очок
• Грай сам, проти комп’ютера або онлайн із друзями

ЩОДЕННИЙ ПОКАЗНИК ПАМ’ЯТІ
• Зіграй кілька малих, середніх і великих полів за день — і отримай свій показник дня
• Підіймайся рангами: Бронза, Срібло, Золото, Платина й Діамант
• Графік показує результат день за днем — дивись, як пам’ять покращується тижнями й місяцями

НАЛАШТУЙ ПОЛЕ ПІД СЕБЕ
• 12 розмірів поля, від розминки на 4 картки до жорсткого виклику на 88
• 5 додаткових правил, кожне з 4 рівнями: таймер, життя, попередній показ, перемішування та спецкартки
• Безліч тем карток із гарними 3D-іконками: тварини, їжа, прапори, числа й інше
• Глянцевий 3D-стиль «цукерка» зі світлою й темною темою

ПОВЕРТАЙСЯ ЗНОВУ
• Понад 200 досягнень
• Рекорди для кожного розміру поля
• Вхід через Apple або Google за бажанням — щоб синхронізувати прогрес між пристроями й підійматися в таблиці лідерів

ПРИЄМНО ГРАТИ
• Плавне перевертання карток із тактильним відгуком
• Пауза будь-коли — годинник зупиняється, а поле ховається, доки ти не повернешся
• Яскраві ефекти й звуки перемоги
• Працює офлайн — для соло, гри з ботом і на одному пристрої інтернет не потрібен
• 45 мов
• Без реклами. Без покупок у застосунку.

ІДЕАЛЬНО ДЛЯ
• Тренування мозку — коротка щоденна зарядка для пам’яті й уважності
• Дітей, батьків, бабусь і дідусів — легко навчитися, цікаво в будь-якому віці
• Сімейного вечора — гра в пари, у яку можуть грати всі разом
```

## اردو

**Name** (30) — App Store. KHÔNG chữ "Memory"/phiên âm (Apple 5.2.1)
```
Flip Match: کارڈ جوڑنے کا کھیل
```

**Play title** (30) — Google Play. Cũng KHÔNG "Memory"
```
Flip Match: کارڈ جوڑنے کا کھیل
```

**Subtitle** (30) — App Store
```
دوستوں سے آن لائن جوڑے ملائیں
```

**Promotional text** (170) — App Store, sửa được bất cứ lúc nào không cần duyệt
```
4 دوستوں تک آن لائن کھیلیں۔ یا کارڈ ڈھونڈیں آزمائیں: کارڈز کا دائرہ یاد کریں، پھر جوڑا تیزی سے ٹیپ کریں۔ اکیلے اور بوٹ سے بھی۔
```

**Keywords** (100) — App Store, phẩy không cách, KHÔNG lặp từ đã có trong Name
```
یادداشت,دماغ,ذہنی,پزل,گیم,بچوں,فیملی,دو کھلاڑی,ملٹی پلیئر,آف لائن,توجہ,brain
```

**Short description** (80) — Google Play
```
کلاسک یادداشت گیم: کارڈ پلٹیں، جوڑے ڈھونڈیں۔ اکیلے، بوٹ سے یا دوستوں کے ساتھ
```

**Description** (4000) — cả hai store
```
Flip Match یادداشت کا کلاسک کارڈ گیم ہے، جو اکیلے یا دوستوں کے ساتھ فوری تفریح کے لیے نئے سرے سے بنایا گیا ہے۔

دو کارڈ پلٹیں۔ ایک جیسی تصویر؟ جوڑا بن گیا۔ مختلف؟ یاد رکھیں وہ کہاں تھے اور پھر کوشش کریں۔ کم سے کم چالوں میں بورڈ صاف کریں۔

اپنے انداز میں کھیلیں
• اکیلے — اپنا بہترین وقت اور چالوں کا ریکارڈ توڑیں
• بوٹ سے مقابلہ — پانچ درجے، لڑکھڑاتے چوزے سے آسمانی ڈریگن تک
• ایک ہی ڈیوائس — فون ایک دوسرے کو دیں، زیادہ سے زیادہ 4 کھلاڑی
• آن لائن کمرے — کمرہ بنائیں، 6 ہندسوں کا کوڈ یا لنک شیئر کریں، زیادہ سے زیادہ 4 کھلاڑی
• ٹیمیں اور بوٹس — ساتھ کھیلنے کے لیے ایک ہی ٹیم نمبر چنیں، یا خالی جگہیں بوٹس سے بھریں
• مہم — 120 لیولز کا سفر جس کے ہر مرحلے کا اپنا انداز ہے

نیا: کارڈ ڈھونڈیں
• کارڈز کا ایک دائرہ چند سیکنڈ کے لیے سیدھا ہوتا ہے — الٹنے سے پہلے انہیں یاد کر لیں
• مطلوبہ کارڈ بیچ میں الٹی گنتی کے دائرے کے ساتھ آتا ہے: جتنی جلدی ہو سکے اس کا جوڑا ٹیپ کریں
• 5 راؤنڈ، 3 سے 8 کارڈ، تین رفتاریں — جتنا تیز درست جواب، اتنے زیادہ پوائنٹس
• اکیلے، کمپیوٹر کے خلاف یا دوستوں کے ساتھ آن لائن کھیلیں

روزانہ دماغی اسکور
• دن کا اسکور پانے کے لیے روزانہ چند چھوٹے، درمیانے اور بڑے بورڈ کھیلیں
• درجے چڑھیں: کانسی، چاندی، سونا، پلاٹینم اور ہیرا
• ایک چارٹ روز بروز آپ کا اسکور دکھاتا ہے، تاکہ آپ ہفتوں اور مہینوں میں اپنی یادداشت بہتر ہوتی دیکھ سکیں

بورڈ اپنی مرضی کا بنائیں
• 12 بورڈ سائز، 4 کارڈ کی ہلکی پھلکی شروعات سے 88 کارڈ کے سخت چیلنج تک
• 5 اختیاری اصول، ہر ایک کے 4 درجے: ٹائمر، جانیں، پیش نظارہ، ردوبدل اور خاص کارڈ
• خوبصورت 3D آئیکنز کے ساتھ بہت سی کارڈ تھیمز: جانور، کھانے، جھنڈے، اعداد اور بہت کچھ
• چمکدار 3D کینڈی انداز، روشن اور تاریک موڈ کے ساتھ

بار بار لوٹ کر آئیں
• کھولنے کے لیے 100+ کامیابیاں
• ہر بورڈ سائز کے ریکارڈ
• اختیاری طور پر Apple یا Google سے سائن ان کریں تاکہ پیش رفت ہر ڈیوائس پر ساتھ رہے اور لیڈر بورڈ پر آگے بڑھیں

دل خوش کرنے کے لیے بنایا گیا
• ہموار کارڈ پلٹنا، ہلکی وائبریشن کے ساتھ
• کبھی بھی وقفہ — گھڑی رک جاتی ہے اور واپسی تک بورڈ چھپ جاتا ہے
• جیت کے مزیدار اثرات اور آوازیں
• آف لائن چلتا ہے — اکیلے، بوٹ یا ایک ڈیوائس والے کھیل کے لیے انٹرنیٹ ضروری نہیں
• 45 زبانیں
• کوئی اشتہار نہیں۔ ایپ کے اندر کوئی خریداری نہیں۔

کس کے لیے بہترین
• دماغی ورزش — یادداشت اور توجہ کے لیے روزانہ کی مختصر مشق
• بچے، والدین اور دادا دادی — سیکھنا آسان، ہر عمر میں مزہ
• گھر والوں کی گیم نائٹ — جوڑے ملانے کا کھیل جو سب مل کر کھیل سکیں
```

## हिन्दी

**Name** (30) — App Store
```
Flip Match: जोड़ी मिलाओ गेम
```

**Play title** (30) — Google Play
```
Flip Match: जोड़ी मिलाओ गेम
```

**Subtitle** (30) — App Store
```
दोस्तों संग ऑनलाइन जोड़ी खेल
```

**Promotional text** (170) — App Store
```
4 दोस्तों तक के साथ ऑनलाइन खेलें। या कार्ड ढूँढो आज़माएँ: कार्डों का घेरा याद करें, फिर जल्दी जोड़ी टैप करें। अकेले और बॉट से भी।
```

**Keywords** (100) — App Store, phẩy không cách, KHÔNG lặp từ đã có trong Name
```
याददाश्त,दिमाग,मेमोरी,कार्ड,पहेली,परिवार,बच्चे,2 खिलाड़ी,ऑफ़लाइन,ब्रेन,टेस्ट,ध्यान
```

**Short description** (80) — Google Play
```
क्लासिक याददाश्त गेम: कार्ड पलटें, जोड़ी ढूँढें। अकेले, बॉट से या ऑनलाइन
```

**Description** (4000) — cả hai store
```
Flip Match क्लासिक याददाश्त कार्ड गेम है, जिसे अकेले या दोस्तों के साथ झटपट मज़े के लिए नए सिरे से बनाया गया है।

दो कार्ड पलटें। एक जैसा चित्र? जोड़ी बन गई। अलग? याद रखें वे कहाँ थे और फिर कोशिश करें। जितनी कम चालों में हो सके, बोर्ड साफ़ करें।

अपने तरीके से खेलें
• अकेले — अपना सबसे अच्छा समय और चालों का रिकॉर्ड तोड़ें
• बॉट से मुकाबला — पाँच स्तर, डगमग चूज़े से दिव्य ड्रैगन तक
• एक ही डिवाइस — फ़ोन घुमाते रहें, 4 खिलाड़ी तक
• ऑनलाइन रूम — रूम बनाएँ, 6 अंकों का कोड या लिंक शेयर करें, 4 खिलाड़ी तक
• टीम और बॉट — साथ खेलने के लिए एक ही टीम नंबर चुनें, या खाली जगहें बॉट से भरें
• कैंपेन — 120 लेवल का सफ़र, जहाँ हर चरण में नया मोड़ है

नया: कार्ड ढूँढो
• कार्डों का एक घेरा कुछ सेकंड के लिए खुलता है — उलटने से पहले उन्हें याद कर लें
• बीच में उल्टी गिनती वाले घेरे के साथ लक्ष्य कार्ड आता है: उसकी जोड़ी जितनी जल्दी हो सके टैप करें
• 5 राउंड, 3 से 8 कार्ड, तीन रफ़्तार — जितनी जल्दी सही जवाब, उतने ज़्यादा अंक
• अकेले, कंप्यूटर से या दोस्तों के साथ ऑनलाइन खेलें

रोज़ का दिमागी स्कोर
• उस दिन का स्कोर पाने के लिए रोज़ कुछ छोटे, मध्यम और बड़े बोर्ड खेलें
• स्तरों पर चढ़ें: कांस्य, रजत, स्वर्ण, प्लैटिनम और हीरा
• एक चार्ट दिन-ब-दिन आपका स्कोर दिखाता है, ताकि आप हफ़्तों और महीनों में अपनी याददाश्त बेहतर होते देख सकें

बोर्ड आपकी मर्ज़ी का
• 12 बोर्ड आकार, 4 कार्ड के वॉर्म-अप से 88 कार्ड की कड़ी चुनौती तक
• 5 वैकल्पिक नियम, हर एक के 4 स्तर: टाइमर, जानें, झलक, फेंटना और ख़ास कार्ड
• सुंदर 3D आइकन वाली ढेरों कार्ड थीम: जानवर, खाना, झंडे, अंक और भी बहुत कुछ
• लाइट और डार्क मोड के साथ चमकदार 3D कैंडी लुक

बार-बार लौटने की वजह
• खोलने के लिए 100+ उपलब्धियाँ
• हर बोर्ड आकार के रिकॉर्ड
• डिवाइसों में प्रगति सिंक करने और लीडरबोर्ड पर चढ़ने के लिए Apple या Google से वैकल्पिक साइन इन

खेलने में मज़ेदार
• हैप्टिक फ़ीडबैक के साथ स्मूद कार्ड पलट
• कभी भी रोकें — घड़ी रुक जाती है और आपके लौटने तक बोर्ड छिपा रहता है
• जीत के शानदार इफ़ेक्ट और आवाज़ें
• ऑफ़लाइन चलता है — अकेले, बॉट या एक डिवाइस वाले गेम के लिए इंटरनेट नहीं चाहिए
• 45 भाषाएँ
• कोई विज्ञापन नहीं। कोई इन-ऐप ख़रीदारी नहीं।

किसके लिए बढ़िया
• ब्रेन ट्रेनिंग — याददाश्त और ध्यान के लिए रोज़ की छोटी कसरत
• बच्चे, माता-पिता और दादा-दादी — सीखने में आसान, हर उम्र में मज़ेदार
• परिवार की गेम नाइट — जोड़ी मिलाने वाला गेम जिसे सब साथ खेल सकें
```

## Bahasa Melayu

**Name** (30) — App Store
```
Flip Match: Permainan Kad
```

**Play title** (30) — Google Play
```
Flip Match: Permainan Kad
```

**Subtitle** (30) — App Store
```
Cari Pasangan, Main Online
```

**Promotional text** (170) — App Store
```
Main online dengan hingga 4 kawan. Atau cuba Cari Kad: ingat bulatan kad, lalu ketik pasangannya pantas. Ada solo dan lawan bot.
```

**Keywords** (100) — App Store, phẩy không cách, KHÔNG lặp từ đã có trong Name
```
ingatan,memori,otak,minda,pasangan,padan,2 pemain,keluarga,kanak-kanak,tumpuan,luar talian,teka
```

**Short description** (80) — Google Play
```
Permainan ingatan klasik: terbalik kad, cari pasangan. Solo, lawan bot, online
```

**Description** (4000) — cả hai store
```
Flip Match ialah permainan kad ingatan klasik, dibina semula untuk keseronokan pantas seorang diri atau bersama kawan.

Terbalikkan dua kad. Gambar sama? Itu pasangan. Berbeza? Ingat kedudukannya dan cuba lagi. Selesaikan papan dengan langkah sesedikit mungkin.

MAIN IKUT CARA ANDA
• Solo — pecahkan rekod masa dan langkah terbaik anda
• Lawan bot — lima tahap, dari Anak Ayam Lembik hingga Naga Sakti
• Satu peranti — bergilir guna telefon, sehingga 4 pemain
• Bilik online — cipta bilik, kongsi kod 6 digit atau pautan, sehingga 4 pemain
• Pasukan dan bot — pilih nombor pasukan yang sama untuk main bersama, atau isi tempat kosong dengan bot
• Kempen — perjalanan 120 tahap, setiap peringkat ada kejutan tersendiri

BAHARU: CARI KAD
• Sebulatan kad terbuka selama beberapa saat — ingat semuanya sebelum ia tertutup
• Kad sasaran muncul di tengah dengan gelang kiraan detik: ketik pasangannya secepat mungkin
• 5 pusingan, 3 hingga 8 kad, tiga kelajuan — semakin cepat anda betul, semakin tinggi skor
• Main solo, lawan komputer, atau online dengan kawan

SKOR OTAK HARIAN
• Main beberapa papan kecil, sederhana dan besar setiap hari untuk dapat skor hari itu
• Naik tahap: Gangsa, Perak, Emas, Platinum dan Berlian
• Carta menjejak skor anda hari demi hari, supaya anda nampak ingatan anda bertambah baik dari minggu ke bulan

PAPAN IKUT CITA RASA ANDA
• 12 saiz papan, dari 4 kad untuk memanaskan badan hingga cabaran sengit 88 kad
• 5 peraturan pilihan, setiap satu ada 4 tahap: pemasa, nyawa, pratonton, kocok dan kad khas
• Banyak tema kad dengan ikon 3D yang cantik: haiwan, makanan, bendera, nombor dan banyak lagi
• Rupa gula-gula 3D berkilat dengan mod cerah dan gelap

SENTIASA MAHU KEMBALI
• Lebih 100 pencapaian untuk dibuka
• Rekod untuk setiap saiz papan
• Log masuk dengan Apple atau Google (pilihan) untuk menyegerakkan kemajuan antara peranti dan mendaki papan pendahulu

DIBUAT UNTUK RASA SERONOK
• Terbalikan kad yang lancar dengan maklum balas getaran
• Jeda bila-bila masa — jam berhenti dan papan disembunyikan sehingga anda kembali
• Kesan dan bunyi kemenangan yang memuaskan
• Boleh main luar talian — tak perlu sambungan untuk solo, lawan bot atau satu peranti
• 45 bahasa
• Tanpa iklan. Tanpa pembelian dalam aplikasi.

SESUAI UNTUK
• Latihan otak — senaman harian yang pantas untuk ingatan dan tumpuan
• Kanak-kanak, ibu bapa dan datuk nenek — mudah dipelajari, seronok pada sebarang umur
• Malam permainan keluarga — permainan mencari pasangan yang semua boleh main bersama
```

## العربية

**Name** (30) — App Store. KHÔNG chữ "Memory"
```
Flip Match: لعبة الذاكرة
```

**Play title** (30) — Google Play. Cũng KHÔNG "Memory"
```
Flip Match: لعبة الذاكرة
```

**Subtitle** (30) — App Store
```
طابق الأزواج أونلاين مع رفاقك
```

**Promotional text** (170) — App Store, sửa được bất cứ lúc nào không cần duyệt
```
العب أونلاين مع حتى 4 أصدقاء. أو جرّب «ابحث عن البطاقة»: احفظ الحلقة ثم اضغط الشبيهة بسرعة. وفردي وضد الروبوت.
```

**Keywords** (100) — App Store, phẩy không cách, KHÔNG lặp từ đã có trong Name
```
بطاقات,أزواج,مطابقة,تطابق,ذكاء,تركيز,عقل,ألغاز,أطفال,عائلة,صور,تدريب,لاعبين,بدون نت,حفظ
```

**Short description** (80) — Google Play
```
لعبة ذاكرة كلاسيكية: اقلب البطاقات وطابق الأزواج. وحدك أو ضد الروبوت أو أونلاين
```

**Description** (4000) — cả hai store
```
Flip Match هي لعبة بطاقات الذاكرة الكلاسيكية، بحلّة جديدة لمتعة سريعة وحدك أو مع أصدقائك.

اقلب بطاقتين. الصورة نفسها؟ تطابق! مختلفتان؟ تذكّر مكانهما وحاول مجددًا. أفرغ اللوحة بأقل عدد ممكن من الحركات.

العب على طريقتك
• فردي — حطّم أفضل وقت وأقل عدد حركات لديك
• ضد الروبوت — خمسة مستويات، من الكتكوت المترنّح إلى التنين الأسطوري
• جهاز واحد — مرّروا الهاتف بينكم، حتى 4 لاعبين
• غرف أونلاين — أنشئ غرفة وشارك الرمز المكوّن من 6 أرقام أو الرابط، حتى 4 لاعبين
• فرق وروبوتات — اختاروا رقم الفريق نفسه لتلعبوا معًا، أو املأ المقاعد الفارغة بالروبوتات
• المغامرة — رحلة من 120 مرحلة، لكل فصل فيها مفاجأته الخاصة

جديد: ابحث عن البطاقة
• تنكشف حلقة من البطاقات لبضع ثوانٍ — احفظها قبل أن تنقلب
• تظهر البطاقة المطلوبة في الوسط مع حلقة عدّ تنازلي: اضغط شبيهتها بأسرع ما يمكن
• 5 جولات، من 3 إلى 8 بطاقات، وثلاث سرعات — كلما أجبت أسرع بشكل صحيح زادت نقاطك
• العب وحدك، أو ضد الكمبيوتر، أو أونلاين مع أصدقائك

مؤشر ذاكرة يومي
• العب بضع لوحات صغيرة ومتوسطة وكبيرة كل يوم لتحصل على مؤشر يومك
• اصعد الفئات: برونزي، فضي، ذهبي، بلاتيني، ماسي
• رسم بياني يتابع مؤشرك يومًا بيوم، لترى ذاكرتك تتحسن على مدى الأسابيع والأشهر

اللوحة كما تريدها
• 12 حجمًا للوحة، من إحماء بـ4 بطاقات إلى تحدٍّ قاسٍ بـ88 بطاقة
• 5 قواعد اختيارية، لكل منها 4 مستويات: المؤقت والأرواح والمعاينة والخلط والبطاقات الخاصة
• سمات بطاقات كثيرة بأيقونات ثلاثية الأبعاد جميلة: حيوانات وطعام وأعلام وأرقام والمزيد
• مظهر حلوى لامع ثلاثي الأبعاد بوضعين فاتح وداكن

ستعود إليها كل يوم
• أكثر من 100 إنجاز لتفتحها
• أرقام قياسية لكل حجم لوحة
• تسجيل دخول اختياري باستخدام Apple أو Google لمزامنة تقدّمك بين الأجهزة والصعود في لوحة المتصدرين

صُمّمت لتمنحك شعورًا رائعًا
• قلب بطاقات سلس مع اهتزاز لطيف
• أوقف اللعب متى شئت — يتوقف الوقت وتختفي اللوحة حتى تعود
• مؤثرات وأصوات فوز ممتعة
• تعمل دون إنترنت — لا حاجة إلى اتصال في اللعب الفردي وضد الروبوت وعلى جهاز واحد
• 45 لغة
• بلا إعلانات. بلا مشتريات داخل التطبيق.

مثالية لـ
• تدريب الدماغ — تمرين يومي سريع للذاكرة والتركيز
• الأطفال والآباء والأجداد — سهلة التعلّم وممتعة في كل الأعمار
• سهرات العائلة — لعبة مطابقة أزواج يلعبها الجميع معًا
```

## עברית

**Name** (30) — App Store. KHÔNG chữ "Memory"
```
Flip Match: משחק זיכרון בקלפים
```

**Play title** (30) — Google Play. Cũng KHÔNG "Memory"
```
Flip Match: משחק זיכרון בקלפים
```

**Subtitle** (30) — App Store
```
מוצאים זוגות אונליין עם חברים
```

**Promotional text** (170) — App Store, sửa được bất cứ lúc nào không cần duyệt
```
משחקים אונליין עם עד 4 חברים. או "מצאו את הקלף": זוכרים טבעת קלפים ומקישים מהר על התואם. יש גם סולו ונגד בוט.
```

**Keywords** (100) — App Store, phẩy không cách, KHÔNG lặp từ đã có trong Name
```
זכרון,קלפים,התאמה,זוג,אימון,מוח,ריכוז,חשיבה,פאזל,ילדים,משפחה,מרובה משתתפים,שניים,אופליין,מבחן
```

**Short description** (80) — Google Play
```
משחק זיכרון קלאסי: הופכים קלפים, מוצאים זוגות. סולו, נגד בוט או אונליין
```

**Description** (4000) — cả hai store
```
Flip Match הוא משחק הזיכרון הקלאסי בקלפים, בגרסה חדשה לכיף מהיר — לבד או עם חברים.

הופכים שני קלפים. אותה תמונה? זה זוג. תמונות שונות? זוכרים איפה הן היו ומנסים שוב. מנקים את הלוח בכמה שפחות מהלכים.

לשחק איך שרוצים
• סולו — שוברים את השיא האישי בזמן ובמהלכים
• נגד בוט — חמש רמות, מהאפרוח המתנדנד ועד הדרקון האלוהי
• מכשיר אחד — מעבירים את הטלפון, עד 4 שחקנים
• חדרי אונליין — פותחים חדר, משתפים את הקוד בן 6 הספרות או קישור, עד 4 שחקנים
• קבוצות ובוטים — בוחרים אותו מספר קבוצה כדי לשחק יחד, או ממלאים מקומות פנויים בבוטים
• מסע — מסע של 120 שלבים, ולכל שלב טוויסט משלו

חדש: מצאו את הקלף
• טבעת קלפים נחשפת לכמה שניות — זוכרים אותם לפני שהם מתהפכים
• קלף המטרה מופיע במרכז עם טבעת ספירה לאחור: מקישים על התואם הכי מהר שאפשר
• 5 סבבים, 3 עד 8 קלפים, שלוש מהירויות — ככל שעונים נכון מהר יותר, הניקוד גבוה יותר
• משחקים סולו, נגד המחשב או אונליין עם חברים

ציון זיכרון יומי
• משחקים כמה לוחות קטנים, בינוניים וגדולים בכל יום ומקבלים את הציון של היום
• מטפסים בדרגות: ארד, כסף, זהב, פלטינה ויהלום
• גרף עוקב אחרי הציון יום אחרי יום, כדי לראות איך הזיכרון משתפר לאורך שבועות וחודשים

הלוח שלכם, החוקים שלכם
• 12 גדלי לוח, מחימום של 4 קלפים ועד אתגר אכזרי של 88 קלפים
• 5 חוקים לבחירה, לכל אחד 4 רמות: שעון, חיים, הצצה, ערבוב וקלפים מיוחדים
• המון נושאי קלפים עם אייקונים יפים בתלת־ממד: חיות, אוכל, דגלים, מספרים ועוד
• מראה סוכריה מבריק בתלת־ממד, עם מצב בהיר וכהה

סיבות לחזור
• יותר מ־100 הישגים לפתוח
• שיאים לכל גודל לוח
• התחברות עם Apple או Google (רשות) כדי לסנכרן התקדמות בין מכשירים ולטפס בטבלת המובילים

נעים לשחק
• היפוכי קלפים חלקים עם משוב רטט
• השהיה בכל רגע — השעון נעצר והלוח מוסתר עד שחוזרים
• אפקטים וצלילי ניצחון מספקים
• עובד בלי חיבור — לא צריך אינטרנט למשחק סולו, נגד בוט או על מכשיר אחד
• 45 שפות
• בלי פרסומות. בלי רכישות בתוך האפליקציה.

מושלם ל...
• אימון מוח — אימון יומי קצר לזיכרון ולריכוז
• ילדים, הורים, סבים וסבתות — קל ללמוד, כיף בכל גיל
• ערב משחקים משפחתי — משחק התאמת זוגות שכולם יכולים לשחק יחד
```

Số ký tự (đếm bằng script, xem cuối file): xem mục "Đếm".

## Català

**Name** (30) — App Store. KHÔNG chữ "Memory": Apple từ chối 1.3.0 (27.10.2026, Guideline 5.2.1 — nhãn hiệu Ravensburger)
```
Flip Match: Joc de parelles
```

**Play title** (30) — Google Play. Cũng KHÔNG "Memory" (đổi lúc lên production 02.11.2026, cho khớp App Store)
```
Flip Match: Joc de parelles
```

**Subtitle** (30) — App Store
```
Troba parelles amb amics
```

**Promotional text** (170) — App Store, sửa được bất cứ lúc nào không cần duyệt
```
Juga en línia amb fins a 4 amics. O prova Troba la carta: memoritza un cercle de cartes i toca'n la parella ràpid. També en solitari i contra el bot.
```

**Keywords** (100) — App Store, phẩy không cách, KHÔNG lặp từ đã có trong Name
```
memòria,cervell,test,multijugador,2 jugadors,festa,família,nens,adults,concentració,trencaclosques
```

**Short description** (80) — Google Play
```
Joc de memòria clàssic: gira cartes, troba parelles. Sol, contra bot o en línia
```

**Description** (4000) — cả hai store
```
Flip Match és el clàssic joc de memòria amb cartes, renovat per passar-ho bé de pressa, sol o amb amics.

Gira dues cartes. Mateixa imatge? Has fet parella. Diferent? Recorda on eren i torna-ho a provar. Neteja el tauler amb els mínims moviments possibles.

JUGA A LA TEVA MANERA
• En solitari — supera el teu millor temps i nombre de moviments
• Contra el bot — cinc nivells, del Pollet maldestre al Drac diví
• Mateix dispositiu — passa el mòbil de mà en mà, fins a 4 jugadors
• Sales en línia — crea una sala, comparteix el codi de 6 xifres o l'enllaç, fins a 4 jugadors
• Equips i bots — tria el mateix número d'equip per jugar junts, o omple els llocs buits amb bots
• Campanya — un viatge de 120 nivells on cada etapa té el seu gir

NOVETAT: TROBA LA CARTA
• Un cercle de cartes es destapa uns segons — memoritza-les abans que es tornin a girar
• La carta objectiu apareix al centre amb un anell de compte enrere: toca'n la parella tan de pressa com puguis
• 5 rondes, de 3 a 8 cartes, tres velocitats — com més ràpid encertes, més puntues
• Juga en solitari, contra l'ordinador o en línia amb amics

UNA PUNTUACIÓ DIÀRIA DE CERVELL
• Juga uns quants taulers petits, mitjans i grans cada dia per obtenir la puntuació del dia
• Puja de nivell: Bronze, Plata, Or, Platí i Diamant
• Un gràfic segueix la teva puntuació dia a dia, per veure com millora la memòria al llarg de setmanes i mesos

FES TEU EL TAULER
• 12 mides de tauler, d'un escalfament de 4 cartes a un repte brutal de 88 cartes
• 5 regles opcionals, cadascuna amb 4 nivells: temps, vides, cop d'ull, barreja i cartes especials
• Molts temes de cartes amb icones 3D precioses: animals, menjar, banderes, números i més
• Aspecte 3D de caramel lluent amb mode clar i fosc

TORNA-HI SEMPRE
• Més de 200 assoliments per desbloquejar
• Rècords per a cada mida de tauler
• Inici de sessió opcional amb Apple o Google per sincronitzar el progrés entre dispositius i pujar a la classificació

FET PER AGRADAR
• Girs de cartes suaus amb resposta hàptica
• Pausa quan vulguis — el rellotge s'atura i el tauler s'amaga fins que tornis
• Efectes i sons de victòria molt satisfactoris
• Funciona sense connexió — no cal internet per jugar en solitari, contra el bot o al mateix dispositiu
• 45 idiomes
• Sense anuncis. Sense compres dins de l'app.

IDEAL PER A
• Entrenar el cervell — un entrenament diari ràpid de memòria i concentració
• Nens, pares i avis — fàcil d'aprendre, divertit a qualsevol edat
• Nit de jocs en família — un joc de parelles al qual tothom pot jugar junt
```

## Dansk

**Name** (30) — App Store. KHÔNG "Memory" (nhãn hiệu Ravensburger)
```
Flip Match: Find parrene
```

**Play title** (30) — Google Play (khác Name: phủ thêm từ khoá "huskespil")
```
Flip Match: Huskespil
```

**Subtitle** (30) — App Store
```
Kortspil online med venner
```

**Promotional text** (170) — App Store
```
Spil online med op til 4 venner. Eller prøv Find kortet: husk en ring af kort, og tryk hurtigt på det rigtige par. Også alene og mod bot.
```

**Keywords** (100) — App Store, phẩy không cách, không lặp từ trong Name
```
huskespil,hjernetræning,kortspil,koncentration,børn,familie,offline,puslespil,2 spillere,hukommelse
```

**Short description** (80) — Google Play
```
Klassisk huskespil: vend kort, find par. Alene, mod bot eller online med venner
```

**Description** (4000) — cả hai store
```
Flip Match er det klassiske kortspil for hukommelsen, bygget om til hurtig sjov alene eller med venner.

Vend to kort. Samme billede? Så er det et par. Forskellige? Husk, hvor de lå, og prøv igen. Ryd brættet med så få træk som muligt.

SPIL, SOM DU VIL
• Alene — slå din egen bedste tid og dit eget rekordantal træk
• Mod bot — fem niveauer, fra Usikker Kylling til Guddommelig Drage
• På samme enhed — send telefonen rundt, op til 4 spillere
• Onlinerum — opret et rum, del den 6-cifrede kode eller linket, op til 4 spillere
• Hold og bots — vælg samme holdnummer for at spille sammen, eller fyld tomme pladser med bots
• Kampagne — en rejse gennem 120 niveauer, hvor hver etape har sin egen twist

NYT: FIND KORTET
• En ring af kort vender med forsiden opad i et par sekunder — husk dem, før de vender om
• Målkortet dukker op i midten med en nedtællingsring: tryk på dets par så hurtigt, du kan
• 5 runder, 3 til 8 kort, tre hastigheder — jo hurtigere du svarer rigtigt, jo flere point
• Spil alene, mod computeren eller online med venner

EN DAGLIG HUKOMMELSESSCORE
• Spil nogle små, mellemstore og store bræt hver dag for at få dagens score
• Klatr op gennem rangerne: Bronze, Sølv, Guld, Platin og Diamant
• Et diagram følger din score dag for dag, så du kan se din hukommelse blive bedre over uger og måneder

GØR BRÆTTET TIL DIT EGET
• 12 brætstørrelser, fra en opvarmning med 4 kort til en benhård udfordring med 88 kort
• 5 valgfrie regler med 4 niveauer hver: ur, liv, forhåndsvisning, blanding og specialkort
• Masser af korttemaer med flotte 3D-ikoner: dyr, mad, flag, tal og mere
• Blankt 3D-slikudseende med lys og mørk tilstand

FÅR DIG TIL AT KOMME TILBAGE
• Over 200 præstationer at låse op
• Rekorder for hver brætstørrelse
• Valgfrit login med Apple eller Google for at synkronisere fremskridt mellem enheder og klatre op ad ranglisten

LAVET TIL AT GØRE GODT
• Bløde kortvendinger med haptisk feedback
• Pause når som helst — uret stopper, og brættet skjules, til du er tilbage
• Tilfredsstillende sejrseffekter og lyde
• Virker offline — ingen forbindelse nødvendig til spil alene, mod bot eller på samme enhed
• 45 sprog
• Ingen reklamer. Ingen køb i appen.

GODT TIL
• Hjernetræning — et hurtigt dagligt træningspas for hukommelse og koncentration
• Børn, forældre og bedsteforældre — let at lære, sjovt i alle aldre
• Familiespilleaften — et parspil, som alle kan spille sammen
```

## Norsk

**Name** (30) — App Store. KHÔNG "Memory" (nhãn hiệu Ravensburger)
```
Flip Match: Finn parene
```

**Play title** (30) — Google Play (khác Name: phủ thêm từ khoá "minnespill")
```
Flip Match: Minnespill
```

**Subtitle** (30) — App Store
```
Kortspill online med venner
```

**Promotional text** (170) — App Store
```
Spill online med opptil 4 venner. Eller prøv Finn kortet: husk en ring av kort og trykk raskt på paret. Også alene og mot bot.
```

**Keywords** (100) — App Store, phẩy không cách, không lặp từ trong Name
```
minnespill,hjernetrim,kortspill,konsentrasjon,barn,familie,offline,puslespill,2 spillere,minne
```

**Short description** (80) — Google Play
```
Klassisk minnespill: vend kort, finn par. Alene, mot bot eller online med venner
```

**Description** (4000) — cả hai store
```
Flip Match er det klassiske minnespillet med kort, laget på nytt for rask moro alene eller med venner.

Vend to kort. Samme bilde? Det er et par! Ulike? Husk hvor de lå, og prøv igjen. Rydd brettet med så få trekk som mulig.

SPILL SOM DU VIL
• Alene — slå din egen beste tid og ditt eget rekordantall trekk
• Mot bot — fem nivåer, fra Vaklende kylling til Guddommelig drage
• På samme enhet — send telefonen rundt, opptil 4 spillere
• Onlinerom — lag et rom, del koden på 6 sifre eller lenken, opptil 4 spillere
• Lag og boter — velg samme lagnummer for å spille sammen, eller fyll tomme plasser med boter
• Kampanje — en reise gjennom 120 nivåer der hver etappe har sin egen vri

NYTT: FINN KORTET
• En ring av kort vises i noen sekunder — husk dem før de snus
• Målkortet dukker opp i midten med en nedtellingsring: trykk på paret så fort du kan
• 5 runder, 3 til 8 kort, tre tempoer — jo raskere du svarer riktig, desto mer poeng
• Spill alene, mot datamaskinen eller online med venner

DAGLIGE MINNEPOENG
• Spill noen små, middels store og store brett hver dag for å få dagens poeng
• Klatre gjennom rangeringene: Bronse, Sølv, Gull, Platina og Diamant
• Et diagram følger poengene dine dag for dag, så du ser hukommelsen bli bedre over uker og måneder

GJØR BRETTET DITT
• 12 brettstørrelser, fra en oppvarming med 4 kort til en tøff utfordring med 88 kort
• 5 valgfrie regler med 4 nivåer hver: tid, liv, forhåndsvisning, stokking og spesialkort
• Masse korttemaer med flotte 3D-ikoner: dyr, mat, flagg, tall og mer
• Blankt 3D-godterilook med lys og mørk modus

FÅR DEG TIL Å KOMME TILBAKE
• Over 200 prestasjoner å låse opp
• Rekorder for hver brettstørrelse
• Valgfri innlogging med Apple eller Google for å synkronisere fremgang mellom enheter og klatre på topplisten

LAGET FOR Å FØLES GODT
• Myke kortvendinger med haptisk tilbakemelding
• Sett på pause når du vil — klokka stopper og brettet skjules til du er tilbake
• Tilfredsstillende seierseffekter og lyder
• Funker offline — ingen tilkobling nødvendig for spill alene, mot bot eller på samme enhet
• 45 språk
• Ingen reklame. Ingen kjøp i appen.

PERFEKT FOR
• Hjernetrim — en rask daglig økt for hukommelse og konsentrasjon
• Barn, foreldre og besteforeldre — lett å lære, gøy i alle aldre
• Familiekveld — et parspill som alle kan spille sammen
```

## Suomi

**Name** (30) — App Store. KHÔNG "Memory" (nhãn hiệu Ravensburger)
```
Flip Match: Etsi parit
```

**Play title** (30) — Google Play
```
Flip Match: Muistipeli
```

**Subtitle** (30) — App Store
```
Etsi pareja kavereiden kanssa
```

**Promotional text** (170) — App Store, sửa được bất cứ lúc nào không cần duyệt
```
Pelaa verkossa jopa 4 kaverin kanssa. Tai kokeile Etsi kortti -tilaa: muista korttirengas ja napauta nopeasti pari. Myös yksin ja bottia vastaan.
```

**Keywords** (100) — App Store, phẩy không cách, KHÔNG lặp từ đã có trong Name
```
muisti,aivot,testi,moninpeli,2 pelaajaa,juhla,perhe,lapset,aikuiset,keskittyminen,offline,pulma
```

**Short description** (80) — Google Play
```
Muistipeli: käännä kortit, etsi parit. Yksin, bottia vastaan tai verkossa
```

**Description** (4000) — cả hai store
```
Flip Match on klassinen muistipeli korteilla, rakennettu uudelleen nopeaan hauskanpitoon yksin tai kavereiden kanssa.

Käännä kaksi korttia. Sama kuva? Se on pari. Eri? Muista, missä ne olivat, ja yritä uudelleen. Tyhjennä lauta mahdollisimman vähillä siirroilla.

PELAA OMALLA TAVALLASI
• Yksin — ylitä oma paras aikasi ja siirtojesi määrä
• Bottia vastaan — viisi tasoa, Huterasta tipusta Jumalaiseen lohikäärmeeseen
• Samalla laitteella — kierrätä puhelinta, jopa 4 pelaajaa
• Verkkohuoneet — luo huone, jaa 6-numeroinen koodi tai linkki, jopa 4 pelaajaa
• Joukkueet ja botit — valitse sama joukkuenumero pelataksesi yhdessä tai täytä tyhjät paikat boteilla
• Kampanja — 120 tason matka, jossa jokaisella vaiheella on oma käänteensä

UUTTA: ETSI KORTTI
• Korttirengas käännetään näkyviin muutamaksi sekunniksi — paina kortit mieleen, ennen kuin ne kääntyvät
• Kohdekortti ilmestyy keskelle lähtölaskentarenkaan kera: napauta sen paria niin nopeasti kuin voit
• 5 kierrosta, 3–8 korttia, kolme nopeutta — mitä nopeammin vastaat oikein, sitä enemmän pisteitä
• Pelaa yksin, tietokonetta vastaan tai verkossa kavereiden kanssa

PÄIVITTÄISET MUISTIPISTEET
• Pelaa joka päivä muutama pieni, keskikokoinen ja iso lauta saadaksesi päivän pisteet
• Nouse luokissa: Pronssi, Hopea, Kulta, Platina ja Timantti
• Kaavio seuraa pisteitäsi päivä päivältä, joten näet muistisi paranevan viikkojen ja kuukausien aikana

TEE LAUDASTA OMASI
• 12 laudan kokoa, 4 kortin lämmittelystä armottomaan 88 kortin haasteeseen
• 5 valinnaista sääntöä, joilla kullakin on 4 tasoa: aika, elämät, esikatselu, sekoitus ja erikoiskortit
• Paljon korttiteemoja kauniilla 3D-kuvakkeilla: eläimet, ruoka, liput, numerot ja paljon muuta
• Kiiltävä 3D-karkkiulkoasu vaalealla ja tummalla tilalla

PALAA AINA UUDELLEEN
• Yli 200 avattavaa saavutusta
• Ennätykset jokaiselle laudan koolle
• Valinnainen kirjautuminen Applella tai Googlella synkronoi edistymisen laitteiden välillä ja vie sinut tulostaulun kärkeen

TEHTY TUNTUMAAN HYVÄLTÄ
• Sujuvat korttien käännöt haptisella palautteella
• Keskeytä milloin vain — kello pysähtyy ja lauta piilotetaan, kunnes palaat
• Tyydyttävät voittotehosteet ja äänet
• Toimii offline-tilassa — yhteyttä ei tarvita yksin-, botti- tai samalla laitteella pelattuihin peleihin
• 45 kieltä
• Ei mainoksia. Ei sovelluksensisäisiä ostoksia.

SOPII ERINOMAISESTI
• Aivojumppaan — nopea päivittäinen treeni muistille ja keskittymiselle
• Lapsille, vanhemmille ja isovanhemmille — helppo oppia, hauskaa kaiken ikäisille
• Perheen peli-iltaan — paripeli, jota kaikki voivat pelata yhdessä
```

## Slovenčina

**Name** (30) — App Store. KHÔNG chữ "Memory"
```
Flip Match: Pexeso s kartami
```

**Play title** (30) — Google Play. Cũng KHÔNG "Memory"
```
Flip Match: Pexeso s kartami
```

**Subtitle** (30) — App Store
```
Hľadaj páry online s priateľmi
```

**Promotional text** (170) — App Store, sửa được bất cứ lúc nào không cần duyệt
```
Hraj online až so 4 priateľmi. Alebo skús Nájdi kartu: zapamätaj si kruh kariet a rýchlo klepni na pár. Hraj aj sólo a proti botovi.
```

**Keywords** (100) — App Store, phẩy không cách, KHÔNG lặp từ đã có trong Name
```
pamäť,hra,mozog,tréning,páry,karty,deti,rodina,dvaja hráči,multiplayer,offline,sústredenie,hlavolam
```

**Short description** (80) — Google Play
```
Klasické pexeso: otáčaj karty a hľadaj páry. Sólo, s botom aj online s priateľmi
```

**Description** (4000) — cả hai store
```
Flip Match je klasické pexeso v novom šate – na rýchlu zábavu osamote aj s priateľmi.

Otoč dve karty. Rovnaký obrázok? Máš pár. Iný? Zapamätaj si, kde boli, a skús to znova. Vyčisti plochu na čo najmenej ťahov.

HRAJ PO SVOJOM
• Sólo – prekonávaj svoj najlepší čas a počet ťahov
• Proti botovi – päť úrovní, od Vrávoravého kuriatka po Božského draka
• Na jednom zariadení – podávajte si telefón, až 4 hráči
• Online miestnosti – vytvor miestnosť, pošli 6-miestny kód alebo odkaz, až 4 hráči
• Tímy a boti – rovnaké číslo tímu znamená hrať spolu, prázdne miesta obsadia boti
• Kampaň – cesta 120 úrovňami, kde má každá etapa svoj zvrat

NOVINKA: NÁJDI KARTU
• Kruh kariet sa na pár sekúnd otočí lícom nahor – zapamätaj si ich skôr, než sa otočia späť
• Hľadaná karta sa objaví v strede s odpočítavaním: klepni na jej pár čo najrýchlejšie
• 5 kôl, 3 až 8 kariet, tri rýchlosti – čím rýchlejšie odpovieš správne, tým viac bodov
• Hraj sólo, proti počítaču alebo online s priateľmi

DENNÝ INDEX PAMÄTE
• Zahraj si každý deň pár malých, stredných a veľkých plôch a získaj skóre dňa
• Stúpaj po stupňoch: Bronz, Striebro, Zlato, Platina a Diamant
• Graf sleduje tvoje skóre deň po dni, takže uvidíš, ako sa ti pamäť zlepšuje počas týždňov aj mesiacov

PLOCHA PODĽA TEBA
• 12 veľkostí plochy, od rozcvičky so 4 kartami po drsných 88
• 5 voliteľných pravidiel, každé so 4 úrovňami: čas, životy, náhľad, miešanie a špeciálne karty
• Množstvo tém kariet s krásnymi 3D ikonami: zvieratá, jedlo, vlajky, čísla a ďalšie
• Lesklý 3D cukríkový vzhľad so svetlým aj tmavým režimom

DÔVODY VRACAŤ SA
• Vyše 200 úspechov na odomknutie
• Rekordy pre každú veľkosť plochy
• Nepovinné prihlásenie cez Apple alebo Google – synchronizácia postupu medzi zariadeniami a rebríček

PRÍJEMNÉ HRANIE
• Plynulé otáčanie kariet s hmatovou odozvou
• Pauza kedykoľvek – čas sa zastaví a plocha sa skryje, kým sa nevrátiš
• Pôsobivé efekty a zvuky pri výhre
• Funguje offline – sólo, bot aj hra na jednom zariadení bez pripojenia
• 45 jazykov
• Bez reklám. Bez nákupov v aplikácii.

SKVELÉ PRE
• Tréning mozgu – rýchle denné cvičenie pamäte a sústredenia
• Deti, rodičov aj starých rodičov – ľahko sa naučí, baví v každom veku
• Rodinný herný večer – pexeso, ktoré si zahrajú všetci spoločne
```

## Slovenščina

**Name** (30) — App Store
```
Flip Match: poišči pare
```

**Play title** (30) — Google Play
```
Flip Match: poišči pare
```

**Subtitle** (30) — App Store
```
Pari na spletu s prijatelji
```

**Promotional text** (170) — App Store
```
Igraj na spletu z do 4 prijatelji. Ali preizkusi Najdi karto: zapomni si krog kart in hitro tapni par. Na voljo tudi sam in proti botu.
```

**Keywords** (100) — App Store
```
spomin,možgani,test,večigralska,družina,otroci,odrasli,koncentracija,brez povezave,uganka,kartice
```

**Short description** (80) — Google Play
```
Klasična igra spomina: obračaj karte, išči pare. Sam, proti botu ali na spletu
```

**Description** (4000) — cả hai store
```
Flip Match je klasična igra spomina s kartami, prenovljena za hitro zabavo sam ali s prijatelji.

Obrni dve karti. Ista slika? Par je tvoj. Različni? Zapomni si, kje sta bili, in poskusi znova. Počisti ploščo s čim manj potezami.

IGRAJ PO SVOJE
• Sam — premagaj svoj najboljši čas in število potez
• Proti botu — pet ravni, od Majavega piščanca do Božanskega zmaja
• Ista naprava — podajaj telefon naprej, do 4 igralci
• Spletne sobe — ustvari sobo, deli 6-mestno kodo ali povezavo, do 4 igralci
• Ekipe in boti — izberite isto številko ekipe in igrajte skupaj ali zapolnite prosta mesta z boti
• Kampanja — pot s 120 ravnmi, na kateri ima vsaka stopnja svoj preobrat

NOVO: NAJDI KARTO
• Krog kart se za nekaj sekund obrne z licem navzgor — zapomni si jih, preden se obrnejo nazaj
• Iskana karta se pojavi na sredini z odštevalnim obročem: čim hitreje tapni njen par
• 5 krogov, od 3 do 8 kart, tri hitrosti — hitreje ko pravilno odgovoriš, več točk dobiš
• Igraj sam, proti računalniku ali na spletu s prijatelji

DNEVNA OCENA SPOMINA
• Vsak dan odigraj nekaj majhnih, srednjih in velikih plošč ter dobi oceno dneva
• Plezaj po stopnjah: Bron, Srebro, Zlato, Platina in Diamant
• Graf spremlja tvojo oceno dan za dnem, da vidiš, kako se tvoj spomin izboljšuje skozi tedne in mesece

PRILAGODI SI PLOŠČO
• 12 velikosti plošč, od ogrevanja s 4 kartami do neusmiljenega izziva z 88 kartami
• 5 neobveznih pravil, vsako s 4 stopnjami: časovnik, življenja, predogled, mešanje in posebne karte
• Veliko tem kart z lepimi 3D ikonami: živali, hrana, zastave, števila in več
• Svetleč 3D bonbonast videz s svetlim in temnim načinom

VRAČAJ SE ŠE
• Več kot 200 dosežkov za odklepanje
• Rekordi za vsako velikost plošče
• Neobvezna prijava z Applom ali Googlom za sinhronizacijo napredka med napravami in vzpon po lestvici

NAREJENO, DA JE PRIJETNO
• Gladki obrati kart s haptičnim odzivom
• Premor kadar koli — ura se ustavi in plošča se skrije, dokler se ne vrneš
• Zadovoljivi učinki in zvoki zmage
• Deluje brez povezave — za igre samega, proti botu ali na isti napravi povezava ni potrebna
• 45 jezikov
• Brez oglasov. Brez nakupov v aplikaciji.

ODLIČNA ZA
• Urjenje možganov — hitra dnevna vadba spomina in koncentracije
• Otroke, starše in stare starše — preprosta za učenje, zabavna v vsaki starosti
• Družinske večere iger — igra iskanja parov, ki jo lahko igrajo vsi skupaj
```

## Hrvatski

**Name** (30) — App Store. KHÔNG chữ "Memory": Apple từ chối 1.3.0 (27.10.2026, Guideline 5.2.1 — nhãn hiệu Ravensburger)
```
Flip Match: Igra s kartama
```

**Play title** (30) — Google Play. Cũng KHÔNG "Memory" (đổi lúc lên production 02.11.2026, cho khớp App Store)
```
Flip Match: Igra s kartama
```

**Subtitle** (30) — App Store
```
Parovi online s prijateljima
```

**Promotional text** (170) — App Store, sửa được bất cứ lúc nào không cần duyệt
```
Igraj online s do 4 prijatelja. Ili isprobaj Pronađi kartu: zapamti krug karata, pa brzo dodirni par. Tu su i solo igra te igra protiv bota.
```

**Keywords** (100) — App Store, phẩy không cách, KHÔNG lặp từ đã có trong Name
```
pamćenje,mozak,test,multiplayer,za 2 igrača,zabava,obitelj,djeca,odrasli,fokus,offline,slagalica
```

**Short description** (80) — Google Play
```
Klasična igra pamćenja: okreći karte, traži parove. Solo, protiv bota ili online
```

**Description** (4000) — cả hai store
```
Flip Match je klasična igra pamćenja s kartama, nanovo osmišljena za brzu zabavu sam ili s prijateljima.

Okreni dvije karte. Ista slika? To je par. Različite? Zapamti gdje su bile i pokušaj ponovno. Očisti ploču s što manje poteza.

IGRAJ NA SVOJ NAČIN
• Solo — obori vlastito najbolje vrijeme i broj poteza
• Protiv bota — pet razina, od Nespretnog pilića do Božanskog zmaja
• Isti uređaj — dodavaj telefon dalje, do 4 igrača
• Online sobe — napravi sobu, podijeli 6-znamenkasti kod ili poveznicu, do 4 igrača
• Timovi i botovi — odaberi isti broj tima da igrate zajedno ili prazna mjesta popuni botovima
• Kampanja — putovanje od 120 razina u kojem svaka etapa ima vlastiti obrat

NOVO: PRONAĐI KARTU
• Krug karata na nekoliko sekundi okrene se licem prema gore — zapamti ih prije nego se okrenu
• Tražena karta pojavi se u sredini s prstenom odbrojavanja: dodirni njezin par što brže možeš
• 5 rundi, 3 do 8 karata, tri brzine — što brže točno odgovoriš, to više bodova dobivaš
• Igraj solo, protiv računala ili online s prijateljima

DNEVNA OCJENA MOZGA
• Svaki dan odigraj nekoliko malih, srednjih i velikih ploča da dobiješ ocjenu za taj dan
• Penji se po rangovima: Bronca, Srebro, Zlato, Platina i Dijamant
• Grafikon prati tvoju ocjenu dan za danom pa možeš gledati kako ti se pamćenje poboljšava tijekom tjedana i mjeseci

PRILAGODI PLOČU SEBI
• 12 veličina ploče, od zagrijavanja s 4 karte do brutalnog izazova s 88 karata
• 5 neobaveznih pravila, svako s 4 razine: sat, životi, pregled, miješanje i posebne karte
• Mnogo tema karata s prekrasnim 3D ikonama: životinje, hrana, zastave, brojevi i više
• Sjajan 3D bombonski izgled sa svijetlim i tamnim načinom

VRAĆAJ SE STALNO
• Više od 200 postignuća za otključavanje
• Rekordi za svaku veličinu ploče
• Neobavezna prijava putem Applea ili Googlea za sinkronizaciju napretka među uređajima i penjanje na ljestvici

NAPRAVLJENO DA PRIJA
• Glatko okretanje karata uz haptičku povratnu informaciju
• Pauziraj bilo kada — sat staje, a ploča se skriva dok se ne vratiš
• Zadovoljavajući efekti i zvukovi pobjede
• Radi offline — veza nije potrebna za solo igre, igre protiv bota ili na istom uređaju
• 45 jezika
• Bez reklama. Bez kupnji u aplikaciji.

SAVRŠENO ZA
• Trening mozga — brz dnevni trening pamćenja i koncentracije
• Djecu, roditelje i bake i djedove — lako se nauči, zabavno u svakoj dobi
• Obiteljsku večer igara — igra spajanja parova u kojoj svi mogu igrati zajedno
```

## Filipino

**Name** (30) — App Store. KHÔNG chữ "Memory": Apple từ chối 1.3.0 (27.10.2026, Guideline 5.2.1 — nhãn hiệu Ravensburger)
```
Flip Match: Laro ng Pares
```

**Play title** (30) — Google Play. Cũng KHÔNG "Memory" (đổi lúc lên production 02.11.2026, cho khớp App Store)
```
Flip Match: Laro ng Pares
```

**Subtitle** (30) — App Store
```
Hanapin ang Pares, Online
```

**Promotional text** (170) — App Store, sửa được bất cứ lúc nào không cần duyệt
```
Maglaro online kasama ang hanggang 4 na kaibigan. O subukan ang Hanapin ang Card: tandaan ang hilera ng card, tapos pindutin agad ang kapares. Solo at kontra bot din.
```

**Keywords** (100) — App Store, phẩy không cách, KHÔNG lặp từ đã có trong Name
```
memory,utak,pagsubok,multiplayer,2 manlalaro,party,pamilya,bata,matanda,focus,offline,puzzle
```

**Short description** (80) — Google Play
```
Klasikong memory game: buklatin ang card, hanapin ang pares. Solo, bot o online
```

**Description** (4000) — cả hai store
```
Ang Flip Match ay klasikong memory card game, ginawang bago para sa mabilis na saya, mag-isa man o kasama ang mga kaibigan.

Buklatin ang dalawang card. Parehong larawan? Tugma! Magkaiba? Tandaan kung nasaan sila at subukan ulit. Linisin ang board nang pinakakaunting galaw.

LARO MO, PARAAN MO
• Solo — talunin ang sarili mong best time at bilang ng galaw
• Kontra bot — limang level, mula Lutang na Sisiw hanggang Banal na Dragon
• Iisang device — ipasa ang phone, hanggang 4 na manlalaro
• Mga online room — gumawa ng room, ibahagi ang 6-digit na code o link, hanggang 4 na manlalaro
• Mga team at bot — pumili ng parehong numero ng team para maglaro nang magkakampi, o punuin ng bot ang mga bakanteng upuan
• Kampanya — 120 level na paglalakbay kung saan may sariling twist ang bawat yugto

BAGO: HANAPIN ANG CARD
• Bubukas ang hilera ng card nang ilang segundo — tandaan sila bago ito tumaob
• Lalabas sa gitna ang hinahanap na card na may countdown ring: pindutin agad ang kapares nito
• 5 round, 3 hanggang 8 card, tatlong bilis — kung mas mabilis ang tamang sagot, mas mataas ang puntos
• Maglaro nang solo, kontra computer, o online kasama ang mga kaibigan

ARAW-ARAW NA BRAIN SCORE
• Maglaro ng ilang maliit, katamtaman at malaking board bawat araw para makuha ang score mo sa araw na iyon
• Umakyat sa mga ranggo: Tanso, Pilak, Ginto, Platinum at Diyamante
• Sinusubaybayan ng chart ang score mo araw-araw, para makita mong gumagaling ang memorya mo sa loob ng mga linggo at buwan

GAWING IYO ANG BOARD
• 12 laki ng board, mula sa 4-card na pampainit hanggang sa matinding 88-card na hamon
• 5 opsyonal na patakaran, tig-4 na level: timer, buhay, silip, halo at espesyal na card
• Maraming theme ng card na may magagandang 3D icon: mga hayop, pagkain, watawat, numero at marami pa
• Makintab na 3D na itsurang kendi na may light at dark mode

BALIK-BALIKAN
• 200+ tagumpay na pwedeng makuha
• Mga record para sa bawat laki ng board
• Opsyonal na Sign in with Apple o Google para ma-sync ang progress sa mga device at umakyat sa leaderboard

MASARAP SA PAKIRAMDAM
• Makinis na pagbuklat ng card na may haptic feedback
• Mag-pause anumang oras — humihinto ang oras at nakatago ang board hanggang bumalik ka
• Nakakaaliw na mga effect at tunog kapag nanalo
• Gumagana offline — hindi kailangan ng connection sa solo, bot o iisang device na laro
• 45 wika
• Walang ads. Walang in-app purchase.

BAGAY PARA SA
• Pagsasanay ng utak — mabilis na ehersisyo araw-araw para sa memorya at konsentrasyon
• Mga bata, magulang at lolo't lola — madaling matutunan, masaya sa kahit anong edad
• Family game night — larong pagtutugma ng pares na kayang laruin ng lahat nang sabay
```

## मराठी

**Name** (30) — App Store. KHÔNG chữ "Memory": Apple từ chối 1.3.0 (27.10.2026, Guideline 5.2.1 — nhãn hiệu Ravensburger)
```
Flip Match: जोड्या जुळवा
```

**Play title** (30) — Google Play. Cũng KHÔNG "Memory" (đổi lúc lên production 02.11.2026, cho khớp App Store)
```
Flip Match: जोड्या जुळवा
```

**Subtitle** (30) — App Store
```
मित्रांसोबत ऑनलाइन जोड्या शोधा
```

**Promotional text** (170) — App Store, sửa được bất cứ lúc nào không cần duyệt
```
4 मित्रांपर्यंत ऑनलाइन खेळा. किंवा “कार्ड शोधा” वापरून पाहा: कार्डांचे वर्तुळ लक्षात ठेवा, मग जोडीचे कार्ड पटकन टॅप करा. एकट्याने आणि बॉटविरुद्धही खेळता येते.
```

**Keywords** (100) — App Store, phẩy không cách, KHÔNG lặp từ đã có trong Name
```
स्मरणशक्ती,मेंदू,कोडे,मल्टीप्लेअर,कुटुंब,मुले,प्रौढ,एकाग्रता,ऑफलाइन,कार्ड,खेळ,पार्टी,memory
```

**Short description** (80) — Google Play
```
क्लासिक स्मृती खेळ: कार्डे उलटा, जोड्या शोधा. एकट्याने, बॉटविरुद्ध किंवा ऑनलाइन
```

**Description** (4000) — cả hai store
```
Flip Match हा क्लासिक स्मरणशक्तीचा कार्ड गेम आहे, एकट्याने किंवा मित्रांसोबत झटपट मजेसाठी नव्याने बनवलेला.

दोन कार्डे उलटा. चित्र सारखे? ती जोडी जुळली. वेगळे? ती कुठे होती ते लक्षात ठेवा आणि पुन्हा प्रयत्न करा. कमीत कमी चालींमध्ये बोर्ड पूर्ण करा.

तुमच्या पद्धतीने खेळा
• एकट्याने — तुमचा स्वतःचा सर्वोत्तम वेळ आणि चालींचा विक्रम मोडा
• बॉटविरुद्ध — पाच पातळ्या, डगमगणाऱ्या पिल्लापासून दिव्य ड्रॅगनपर्यंत
• एकाच डिव्हाइसवर — फोन फिरवत खेळा, 4 खेळाडूंपर्यंत
• ऑनलाइन रूम — रूम बनवा, 6 अंकी कोड किंवा लिंक शेअर करा, 4 खेळाडूंपर्यंत
• संघ आणि बॉट — एकत्र खेळण्यासाठी सारखा संघ क्रमांक निवडा, किंवा रिकाम्या जागा बॉटने भरा
• मोहीम — 120 लेव्हलचा प्रवास, जिथे प्रत्येक टप्प्यात एक नवा ट्विस्ट आहे

नवे: कार्ड शोधा
• कार्डांचे एक वर्तुळ काही सेकंद उघडे होते — ते उलटे होण्याआधी लक्षात ठेवा
• मध्यभागी लक्ष्य कार्ड उलट मोजणीच्या वर्तुळासह दिसते: त्याची जोडी जमेल तितक्या वेगाने टॅप करा
• 5 फेऱ्या, 3 ते 8 कार्डे, तीन गती — जितक्या वेगाने बरोबर उत्तर द्याल तितके जास्त गुण
• एकट्याने, संगणकाविरुद्ध किंवा मित्रांसोबत ऑनलाइन खेळा

रोजचा मेंदू स्कोअर
• रोज काही लहान, मध्यम आणि मोठे बोर्ड खेळा आणि तुमचा दिवसाचा स्कोअर मिळवा
• श्रेणी चढत जा: कांस्य, रौप्य, सुवर्ण, प्लॅटिनम आणि डायमंड
• एक आलेख तुमचा स्कोअर दिवसेंदिवस दाखवतो, म्हणजे आठवडे आणि महिन्यांत तुमची स्मरणशक्ती सुधारताना पाहता येते

बोर्ड तुमच्या आवडीचे बनवा
• 12 बोर्ड आकार, 4 कार्डांच्या सरावापासून कठीण 88 कार्डांच्या आव्हानापर्यंत
• 5 ऐच्छिक नियम, प्रत्येकाच्या 4 पातळ्या: टायमर, जीव, झलक, पिसणे आणि खास कार्डे
• सुंदर 3D आयकॉनसह भरपूर कार्ड थीम: प्राणी, खाद्यपदार्थ, ध्वज, अंक आणि बरेच काही
• चमकदार 3D कँडी रूप, लाइट आणि डार्क मोडसह

पुन्हा पुन्हा खेळावेसे वाटेल असे
• मिळवण्यासाठी 200+ उपलब्धी
• प्रत्येक बोर्ड आकारासाठी विक्रम
• Apple किंवा Google ने साइन इन (ऐच्छिक): डिव्हाइसांमध्ये प्रगती सिंक करा आणि लीडरबोर्डवर वर चढा

खेळताना छान वाटावे म्हणून
• कंपनासह गुळगुळीत कार्ड उलटणे
• केव्हाही थांबवा — घड्याळ थांबते आणि तुम्ही परत येईपर्यंत बोर्ड लपते
• समाधान देणारे विजयाचे इफेक्ट आणि आवाज
• ऑफलाइन चालते — एकट्याने, बॉटविरुद्ध किंवा एकाच डिव्हाइसवरील खेळांना कनेक्शन नको
• 45 भाषा
• जाहिराती नाहीत. अॅपमधील खरेदी नाही.

यासाठी उत्तम
• मेंदूचा सराव — स्मरणशक्ती आणि एकाग्रतेसाठी रोजचा झटपट व्यायाम
• मुले, पालक आणि आजी-आजोबा — शिकायला सोपा, कोणत्याही वयात मजेदार
• कौटुंबिक खेळाची रात्र — जोड्या जुळवण्याचा खेळ जो सर्वजण एकत्र खेळू शकतात
```

## বাংলা

**Name** (30) — App Store
```
Flip Match: জোড়া মেলানোর গেম
```

**Play title** (30) — Google Play
```
Flip Match: জোড়া মেলানোর গেম
```

**Subtitle** (30) — App Store
```
বন্ধুদের সঙ্গে জোড়া খুঁজুন
```

**Promotional text** (170) — App Store
```
4 বন্ধু পর্যন্ত নিয়ে অনলাইনে খেলুন। অথবা কার্ড খুঁজুন চেষ্টা করুন: কার্ডের বলয় মনে রাখুন, তারপর দ্রুত জোড়াটি ট্যাপ করুন। একা বা বটের সঙ্গেও।
```

**Keywords** (100) — App Store, phẩy không cách, KHÔNG lặp từ đã có trong Name
```
মেমোরি,স্মৃতি,মস্তিষ্ক,কার্ড,ধাঁধা,পরিবার,শিশু,মাল্টিপ্লেয়ার,অফলাইন,ব্রেন,টেস্ট,মনোযোগ,পার্টি
```

**Short description** (80) — Google Play
```
ক্লাসিক মেমোরি গেম: কার্ড উল্টে জোড়া খুঁজুন। একা, বট বা অনলাইনে
```

**Description** (4000) — cả hai store
```
Flip Match ক্লাসিক মেমোরি কার্ড গেম, একা বা বন্ধুদের সঙ্গে চটজলদি মজার জন্য নতুন করে বানানো।

দুটি কার্ড উল্টান। একই ছবি? জোড়া মিলে গেল। আলাদা? কোথায় ছিল মনে রেখে আবার চেষ্টা করুন। যত কম চালে পারেন, বোর্ড সাফ করুন।

নিজের মতো করে খেলুন
• একা — নিজের সেরা সময় ও চালের রেকর্ড ভাঙুন
• বটের সঙ্গে — পাঁচটি স্তর, টলমলে ছানা থেকে দিব্য ড্রাগন পর্যন্ত
• একই ডিভাইসে — ফোন হাতে হাতে ঘোরান, 4 জন পর্যন্ত
• অনলাইন রুম — রুম বানান, 6 সংখ্যার কোড বা লিংক শেয়ার করুন, 4 জন পর্যন্ত
• দল ও বট — একসঙ্গে খেলতে একই দলের নম্বর বাছুন, বা খালি আসনে বট বসান
• ক্যাম্পেইন — 120 লেভেলের যাত্রা, যেখানে প্রতিটি ধাপে নতুন মোড়

নতুন: কার্ড খুঁজুন
• কার্ডের একটি বলয় কয়েক সেকেন্ডের জন্য খুলে যায় — উল্টে যাওয়ার আগে মনে রাখুন
• মাঝখানে উল্টো গণনার বলয়সহ লক্ষ্য কার্ড আসে: যত দ্রুত পারেন তার জোড়াটি ট্যাপ করুন
• 5 রাউন্ড, 3 থেকে 8 কার্ড, তিনটি গতি — যত দ্রুত সঠিক উত্তর, তত বেশি পয়েন্ট
• একা, কম্পিউটারের সঙ্গে বা বন্ধুদের সঙ্গে অনলাইনে খেলুন

রোজকার মস্তিষ্কের স্কোর
• দিনের স্কোর পেতে রোজ কয়েকটি ছোট, মাঝারি ও বড় বোর্ড খেলুন
• স্তর বেয়ে উঠুন: ব্রোঞ্জ, সিলভার, গোল্ড, প্ল্যাটিনাম ও ডায়মন্ড
• একটি চার্ট দিনের পর দিন আপনার স্কোর দেখায়, যাতে সপ্তাহ আর মাসের ব্যবধানে স্মৃতি ভালো হতে দেখতে পান

বোর্ড হোক আপনার মতো
• 12টি বোর্ডের মাপ, 4 কার্ডের ওয়ার্ম-আপ থেকে কঠিন 88 কার্ডের চ্যালেঞ্জ পর্যন্ত
• 5টি ঐচ্ছিক নিয়ম, প্রতিটির 4টি স্তর: টাইমার, জীবন, প্রিভিউ, শাফল ও বিশেষ কার্ড
• সুন্দর 3D আইকনের অনেক কার্ড থিম: প্রাণী, খাবার, পতাকা, সংখ্যা আরও কত কী
• হালকা ও গাঢ় মোডসহ চকচকে 3D ক্যান্ডি লুক

বারবার ফিরে আসার কারণ
• আনলক করার জন্য 200+ অর্জন
• প্রতিটি বোর্ডের মাপের রেকর্ড
• ডিভাইসগুলোর মধ্যে অগ্রগতি সিঙ্ক করতে ও লিডারবোর্ডে উঠতে Apple বা Google দিয়ে ঐচ্ছিক সাইন ইন

খেলতে ভালো লাগার মতো
• হ্যাপটিক ফিডব্যাকসহ মসৃণ কার্ড ওল্টানো
• যখন খুশি বিরতি — ঘড়ি থেমে যায় আর আপনি না ফেরা পর্যন্ত বোর্ড লুকানো থাকে
• জয়ের মনোহর ইফেক্ট ও শব্দ
• অফলাইনে চলে — একা, বট বা একই ডিভাইসের খেলায় ইন্টারনেট লাগে না
• 45টি ভাষা
• কোনো বিজ্ঞাপন নেই। কোনো ইন-অ্যাপ কেনাকাটা নেই।

যাদের জন্য দারুণ
• ব্রেন ট্রেনিং — স্মৃতি ও মনোযোগের জন্য রোজকার ছোট কসরত
• শিশু, বাবা-মা ও দাদা-দাদি — শেখা সহজ, সব বয়সে মজার
• পারিবারিক গেম নাইট — জোড়া মেলানোর এমন খেলা, যা সবাই মিলে খেলতে পারে
```

## ગુજરાતી

**Name** (30) — App Store
```
Flip Match: જોડી મેળવો ગેમ
```

**Play title** (30) — Google Play
```
Flip Match: જોડી મેળવો ગેમ
```

**Subtitle** (30) — App Store
```
મિત્રો સાથે ઓનલાઇન જોડી શોધો
```

**Promotional text** (170) — App Store
```
4 મિત્રો સુધી સાથે ઓનલાઇન રમો. અથવા કાર્ડ શોધો અજમાવો: કાર્ડનું વર્તુળ યાદ રાખો, પછી ઝડપથી જોડી ટૅપ કરો. એકલા અને બોટ સામે પણ.
```

**Keywords** (100) — App Store, phẩy không cách, KHÔNG lặp từ đã có trong Name
```
યાદશક્તિ,મગજ,મેમરી,કાર્ડ,કોયડો,પરિવાર,બાળકો,2 ખેલાડી,ઑફલાઇન,ટેસ્ટ,એકાગ્રતા,મલ્ટિપ્લેયર
```

**Short description** (80) — Google Play
```
ક્લાસિક યાદશક્તિ ગેમ: કાર્ડ પલટો, જોડી શોધો. એકલા, બોટ કે મિત્રો સાથે ઓનલાઇન
```

**Description** (4000) — cả hai store
```
Flip Match એ ક્લાસિક યાદશક્તિની કાર્ડ ગેમ છે, જે એકલા કે મિત્રો સાથે ઝટપટ મજા માટે નવેસરથી બનાવાઈ છે.

બે કાર્ડ પલટો. એક જ ચિત્ર? તો મેળ થયો. અલગ? તો તે ક્યાં હતાં તે યાદ રાખીને ફરી પ્રયાસ કરો. બને તેટલી ઓછી ચાલમાં બોર્ડ સાફ કરો.

તમારી રીતે રમો
• એકલા — તમારો પોતાનો શ્રેષ્ઠ સમય અને ચાલની સંખ્યા હરાવો
• બોટ સામે — ડગમગતા બચ્ચાથી દિવ્ય ડ્રેગન સુધી પાંચ સ્તર
• એક જ ડિવાઇસ પર — ફોન હાથોહાથ ફેરવો, 4 ખેલાડી સુધી
• ઓનલાઇન રૂમ — રૂમ બનાવો, 6 અંકનો કોડ અથવા લિંક શેર કરો, 4 ખેલાડી સુધી
• ટીમ અને બોટ — સાથે રમવા સરખો ટીમ નંબર પસંદ કરો, અથવા ખાલી જગ્યાઓ બોટથી ભરો
• અભિયાન — 120 લેવલની સફર, જ્યાં દરેક તબક્કાનો પોતાનો નવો વળાંક છે

નવું: કાર્ડ શોધો
• કાર્ડનું એક વર્તુળ થોડી સેકન્ડ માટે ખુલ્લું દેખાય છે — ઊંધાં થાય તે પહેલાં તેમને યાદ રાખો
• વચ્ચે ગણતરી-રિંગ સાથે લક્ષ્ય કાર્ડ દેખાય છે: તેની જોડીને બને તેટલી ઝડપથી ટૅપ કરો
• 5 રાઉન્ડ, 3 થી 8 કાર્ડ, ત્રણ ગતિ — જેટલા ઝડપથી સાચો જવાબ, તેટલો વધુ સ્કોર
• એકલા, કમ્પ્યુટર સામે, અથવા મિત્રો સાથે ઓનલાઇન રમો

રોજનો બ્રેઇન સ્કોર
• તે દિવસનો સ્કોર મેળવવા રોજ થોડાં નાનાં, મધ્યમ અને મોટાં બોર્ડ રમો
• સ્તર ચઢો: કાંસ્ય, ચાંદી, સુવર્ણ, પ્લૅટિનમ અને હીરો
• ચાર્ટ તમારો સ્કોર દિવસે દિવસે બતાવે છે, જેથી અઠવાડિયાં અને મહિનાઓમાં તમારી યાદશક્તિ સુધરતી જુઓ

બોર્ડને તમારું બનાવો
• 12 બોર્ડ કદ, 4 કાર્ડના વૉર્મ-અપથી લઈને આકરા 88 કાર્ડના પડકાર સુધી
• 5 વૈકલ્પિક નિયમો, દરેકના 4 સ્તર: ટાઇમર, જીવ, ઝલક, ફેરબદલ અને ખાસ કાર્ડ
• સુંદર 3D આઇકનવાળી ઘણી કાર્ડ થીમ: પ્રાણીઓ, ખાણીપીણી, ધ્વજ, અંકો અને ઘણું બધું
• ચળકતો 3D કેન્ડી દેખાવ, લાઇટ અને ડાર્ક મોડ સાથે

ફરી ફરી આવવાનું મન થાય
• ખોલવા માટે 200+ સિદ્ધિઓ
• દરેક બોર્ડ કદ માટે રેકોર્ડ
• ડિવાઇસો વચ્ચે પ્રગતિ સિંક કરવા અને લીડરબોર્ડ પર ચઢવા Apple અથવા Google થી વૈકલ્પિક સાઇન ઇન

રમવાની મજા આવે એવી રીતે બનાવેલી
• હૅપ્ટિક પ્રતિસાદ સાથે સરળ કાર્ડ પલટા
• ગમે ત્યારે થોભાવો — ઘડિયાળ અટકે છે અને તમે પાછા આવો ત્યાં સુધી બોર્ડ છુપાઈ જાય છે
• સંતોષ આપતી જીતની ઇફેક્ટ અને અવાજ
• ઑફલાઇન ચાલે છે — એકલા, બોટ કે એક જ ડિવાઇસની રમતો માટે કનેક્શનની જરૂર નથી
• 45 ભાષાઓ
• જાહેરાત નહીં. ઇન-ઍપ ખરીદી નહીં.

આ માટે ઉત્તમ
• મગજની કસરત — યાદશક્તિ અને એકાગ્રતા માટે રોજની ઝટપટ કસરત
• બાળકો, માતાપિતા અને દાદા-દાદી — શીખવામાં સરળ, દરેક ઉંમરે મજા
• પરિવારની રમત-સાંજ — જોડી મેળવવાની એવી ગેમ જે બધા સાથે રમી શકે
```

## ଓଡ଼ିଆ

**Name** (30) — App Store. KHÔNG chữ "Memory": Apple từ chối 1.3.0 (27.10.2026, Guideline 5.2.1 — nhãn hiệu Ravensburger)
```
Flip Match: କାର୍ଡ ଯୋଡ଼ି ଖେଳ
```

**Play title** (30) — Google Play. Cũng KHÔNG "Memory" (đổi lúc lên production 02.11.2026, cho khớp App Store)
```
Flip Match: କାର୍ଡ ଯୋଡ଼ି ଖେଳ
```

**Subtitle** (30) — App Store
```
ସାଙ୍ଗ ସହ ଅନଲାଇନ୍ ଯୋଡ଼ି ଖୋଜ
```

**Promotional text** (170) — App Store, sửa được bất cứ lúc nào không cần duyệt
```
୪ ସାଙ୍ଗ ପର୍ଯ୍ୟନ୍ତ ଅନଲାଇନ୍ ଖେଳ। କିମ୍ବା କାର୍ଡ ଖୋଜ ଚେଷ୍ଟା କର: କାର୍ଡ ଚକ୍ର ମନେ ରଖି ମେଳ ଶୀଘ୍ର ଟାପ୍ କର। ଏକୁଟିଆ ଓ ବଟ୍ ସହ ମଧ୍ୟ।
```

**Keywords** (100) — App Store, phẩy không cách, KHÔNG lặp từ đã có trong Name
```
ସ୍ମୃତି,ମସ୍ତିଷ୍କ,ପରୀକ୍ଷା,ମଲ୍ଟିପ୍ଲେୟର,ଦୁଇଜଣ,ପାର୍ଟି,ପରିବାର,ପିଲା,ବଡ଼ମାନେ,ଏକାଗ୍ରତା,ଅଫଲାଇନ୍,ପଜଲ୍
```

**Short description** (80) — Google Play
```
କ୍ଲାସିକ୍ ସ୍ମୃତି ଖେଳ: କାର୍ଡ ଓଲଟାଅ, ଯୋଡ଼ି ଖୋଜ। ଏକୁଟିଆ, ବଟ୍ କିମ୍ବା ଅନଲାଇନ୍ ସାଙ୍ଗ ସହ
```

**Description** (4000) — cả hai store
```
Flip Match ହେଉଛି କ୍ଲାସିକ୍ ସ୍ମୃତି କାର୍ଡ ଖେଳ, ଏକୁଟିଆ କିମ୍ବା ସାଙ୍ଗମାନଙ୍କ ସହ ଶୀଘ୍ର ମଜା ପାଇଁ ପୁଣି ତିଆରି।

ଦୁଇ କାର୍ଡ ଓଲଟାଅ। ସମାନ ଛବି? ମେଳ ହେଲା। ଭିନ୍ନ? ସେମାନେ କେଉଁଠି ଥିଲେ ମନେ ରଖି ପୁଣି ଚେଷ୍ଟା କର। ଯଥାସମ୍ଭବ କମ୍ ଚାଲରେ ବୋର୍ଡ ସଫା କର।

ନିଜ ଢଙ୍ଗରେ ଖେଳ
• ଏକୁଟିଆ — ନିଜର ସର୍ବୋତ୍ତମ ସମୟ ଓ ଚାଲ ସଂଖ୍ୟାକୁ ହରାଅ
• ବଟ୍ ବିରୁଦ୍ଧରେ — ଟଳମଳ ଚିଆଁଠାରୁ ଦିବ୍ୟ ଡ୍ରାଗନ୍ ପର୍ଯ୍ୟନ୍ତ ପାଞ୍ଚ ସ୍ତର
• ଏକ ଡିଭାଇସ୍ — ଫୋନ୍ ହାତକୁ ହାତ ବୁଲାଅ, ୪ ଖେଳାଳି ପର୍ଯ୍ୟନ୍ତ
• ଅନଲାଇନ୍ ରୁମ୍ — ଏକ ରୁମ୍ ବନାଅ, ୬ ଅଙ୍କର କୋଡ୍ କିମ୍ବା ଲିଙ୍କ୍ ଶେୟାର୍ କର, ୪ ଖେଳାଳି ପର୍ଯ୍ୟନ୍ତ
• ଦଳ ଓ ବଟ୍ — ଏକାଠି ଖେଳିବାକୁ ସମାନ ଦଳ ନମ୍ବର ବାଛ, କିମ୍ବା ଖାଲି ଆସନକୁ ବଟ୍ ଦ୍ୱାରା ଭର୍ତ୍ତି କର
• ଅଭିଯାନ — ୧୦୫ ସ୍ତରର ଯାତ୍ରା, ଯେଉଁଠି ପ୍ରତ୍ୟେକ ପର୍ଯ୍ୟାୟର ନିଜସ୍ୱ ମୋଡ଼

ନୂଆ: କାର୍ଡ ଖୋଜ
• କିଛି ସେକେଣ୍ଡ ପାଇଁ ଏକ କାର୍ଡ ଚକ୍ର ଓଲଟି ଦେଖାଯାଏ — ସେମାନେ ପୁଣି ଓଲଟିବା ଆଗରୁ ମନେ ରଖ
• ଲକ୍ଷ୍ୟ କାର୍ଡ ମଝିରେ କାଉଣ୍ଟଡାଉନ୍ ବଳୟ ସହ ଦେଖାଯାଏ: ଯେତେ ଶୀଘ୍ର ପାର ତାର ମେଳ ଟାପ୍ କର
• ୫ ରାଉଣ୍ଡ, ୩ ରୁ ୮ କାର୍ଡ, ତିନି ଗତି — ଯେତେ ଶୀଘ୍ର ଠିକ୍ ଉତ୍ତର ଦେବ, ସ୍କୋର ସେତେ ଅଧିକ
• ଏକୁଟିଆ, କମ୍ପ୍ୟୁଟର ବିରୁଦ୍ଧରେ, କିମ୍ବା ସାଙ୍ଗମାନଙ୍କ ସହ ଅନଲାଇନ୍ ଖେଳ

ଏକ ଦୈନିକ ମସ୍ତିଷ୍କ ସ୍କୋର
• ଆଜିର ସ୍କୋର ପାଇବାକୁ ପ୍ରତିଦିନ କିଛି ଛୋଟ, ମଧ୍ୟମ ଓ ବଡ଼ ବୋର୍ଡ ଖେଳ
• ଶ୍ରେଣୀ ଚଢ଼: ବ୍ରୋଞ୍ଜ, ରୌପ୍ୟ, ସୁନା, ପ୍ଲାଟିନମ୍ ଓ ହୀରା
• ଏକ ଚାର୍ଟ ଦିନକୁ ଦିନ ତୁମ ସ୍କୋର ଟ୍ରାକ୍ କରେ, ଯେପରି ସପ୍ତାହ ଓ ମାସ ଧରି ତୁମ ସ୍ମୃତି ଉନ୍ନତ ହେବା ଦେଖିପାରିବ

ବୋର୍ଡକୁ ନିଜର କର
• ୪-କାର୍ଡ ୱାର୍ମ-ଅପ୍‌ରୁ ଏକ କଠିନ ୮୮-କାର୍ଡ ଚାଲେଞ୍ଜ ପର୍ଯ୍ୟନ୍ତ ୧୨ ବୋର୍ଡ ଆକାର
• ୫ ବୈକଳ୍ପିକ ନିୟମ, ପ୍ରତ୍ୟେକର ୪ ସ୍ତର: ଟାଇମର୍, ଜୀବନ, ଝଲକ, ଫେଣ୍ଟ ଓ ବିଶେଷ କାର୍ଡ
• ସୁନ୍ଦର 3D ଆଇକନ୍ ସହ ଅନେକ କାର୍ଡ ଥିମ୍: ପଶୁପକ୍ଷୀ, ଖାଦ୍ୟ, ପତାକା, ସଂଖ୍ୟା ଓ ଅଧିକ
• ଉଜ୍ଜ୍ୱଳ ଓ ଗାଢ଼ ମୋଡ୍ ସହ ଚକ୍‌ଚକିଆ 3D କ୍ୟାଣ୍ଡି ରୂପ

ବାରମ୍ବାର ଫେରି ଆସ
• ଖୋଲିବାକୁ ୨୦୦+ ଉପଲବ୍ଧି
• ପ୍ରତ୍ୟେକ ବୋର୍ଡ ଆକାର ପାଇଁ ରେକର୍ଡ
• ଡିଭାଇସ୍ ମଧ୍ୟରେ ପ୍ରଗତି ସିଙ୍କ୍ କରିବାକୁ ଓ ଲିଡରବୋର୍ଡରେ ଚଢ଼ିବାକୁ Apple କିମ୍ବା Google ସହ ବୈକଳ୍ପିକ ସାଇନ୍ ଇନ୍

ଭଲ ଲାଗିବା ପାଇଁ ତିଆରି
• ହାପ୍ଟିକ୍ ଫିଡବ୍ୟାକ୍ ସହ ସୁଗମ କାର୍ଡ ଓଲଟା
• ଯେକୌଣସି ବେଳେ ବିରତି — ଘଡ଼ି ଅଟକେ ଓ ତୁମେ ଫେରିବା ପର୍ଯ୍ୟନ୍ତ ବୋର୍ଡ ଲୁଚେ
• ମନଲୋଭା ଜିତ ଇଫେକ୍ଟ ଓ ଧ୍ୱନି
• ଅଫଲାଇନ୍ ଚାଲେ — ଏକକ, ବଟ୍ କିମ୍ବା ଏକ-ଡିଭାଇସ୍ ଖେଳ ପାଇଁ ସଂଯୋଗ ଦରକାର ନାହିଁ
• ୪୫ ଭାଷା
• ବିଜ୍ଞାପନ ନାହିଁ। ଆପ୍-ଭିତର କିଣା ନାହିଁ।

ଏଥିପାଇଁ ଉତ୍ତମ
• ମସ୍ତିଷ୍କ ତାଲିମ — ସ୍ମୃତି ଓ ଏକାଗ୍ରତା ପାଇଁ ଏକ ଶୀଘ୍ର ଦୈନିକ ବ୍ୟାୟାମ
• ପିଲା, ମାତାପିତା ଓ ଜେଜେମା-ଜେଜେବାପା — ଶିଖିବା ସହଜ, ଯେକୌଣସି ବୟସରେ ମଜା
• ପାରିବାରିକ ଖେଳ ରାତି — ଏକ ଯୋଡ଼ି ମେଳ ଖେଳ ଯାହା ସମସ୍ତେ ଏକାଠି ଖେଳିପାରିବେ
```

## தமிழ்

**Name** (30) — App Store
```
Flip Match: ஜோடி அட்டை ஆட்டம்
```

**Play title** (30) — Google Play
```
Flip Match: ஜோடி அட்டை ஆட்டம்
```

**Subtitle** (30) — App Store
```
நண்பருடன் ஆன்லைன் ஜோடி ஆட்டம்
```

**Promotional text** (170) — App Store
```
4 நண்பர்கள் வரை ஆன்லைனில் ஆடுங்கள். அல்லது “அட்டையைக் கண்டுபிடி” முயலுங்கள்: அட்டை வளையத்தை நினைவில் வைத்து, ஜோடியை வேகமாகத் தட்டுங்கள். தனியாக, பாட்டுடனும்.
```

**Keywords** (100) — App Store, phẩy không cách, KHÔNG lặp từ đã có trong Name
```
நினைவாற்றல்,மூளை,பயிற்சி,புதிர்,குடும்பம்,குழந்தைகள்,இருவர்,ஆஃப்லைன்,கவனம்,சோதனை,மெமரி,பார்ட்டி
```

**Short description** (80) — Google Play
```
நினைவு ஆட்டம்: அட்டை புரட்டி ஜோடி தேடுங்கள். தனியாக, பாட்டுடன், ஆன்லைனில்
```

**Description** (4000) — cả hai store
```
Flip Match கிளாசிக் நினைவாற்றல் அட்டை விளையாட்டு; தனியாகவோ நண்பர்களுடனோ விரைவான இன்பத்துக்காக புதிதாக உருவாக்கப்பட்டது.

இரண்டு அட்டைகளைப் புரட்டுங்கள். ஒரே படமா? ஜோடி! வேறா? அவை எங்கே இருந்தன என்பதை நினைவில் வைத்து மீண்டும் முயலுங்கள். முடிந்தவரை குறைந்த நகர்வுகளில் பலகையை முடியுங்கள்.

உங்கள் வழியில் ஆடுங்கள்
• தனி — உங்கள் சிறந்த நேரத்தையும் நகர்வு எண்ணிக்கையையும் முறியடியுங்கள்
• பாட்டுடன் — தடுமாறும் குஞ்சு முதல் தெய்வ டிராகன் வரை ஐந்து நிலைகள்
• ஒரே சாதனம் — போனைக் கைமாற்றி 4 வீரர்கள் வரை ஆடலாம்
• ஆன்லைன் அறைகள் — அறை உருவாக்கி, 6 இலக்கக் குறியீடு அல்லது இணைப்பைப் பகிருங்கள், 4 வீரர்கள் வரை
• அணிகளும் பாட்டுகளும் — சேர்ந்து ஆட ஒரே அணி எண்ணைத் தேர்க, அல்லது காலி இடங்களைப் பாட்டுகளால் நிரப்புங்கள்
• பயணம் — 120 நிலைகளின் பயணம், ஒவ்வொரு கட்டத்திலும் புதிய திருப்பம்

புதியது: அட்டையைக் கண்டுபிடி
• அட்டை வளையம் சில விநாடி திறந்திருக்கும் — மூடும் முன் நினைவில் வையுங்கள்
• நடுவில் கவுண்ட்டவுன் வளையத்துடன் இலக்கு அட்டை வரும்: அதன் ஜோடியை முடிந்தவரை வேகமாகத் தட்டுங்கள்
• 5 சுற்றுகள், 3 முதல் 8 அட்டைகள், மூன்று வேகங்கள் — எவ்வளவு வேகமாகச் சரியாகச் சொல்கிறீர்களோ அவ்வளவு புள்ளிகள்
• தனியாக, கணினியுடன், அல்லது நண்பர்களுடன் ஆன்லைனில் ஆடுங்கள்

தினசரி மூளை மதிப்பெண்
• அன்றைய மதிப்பெண் பெற தினமும் சில சிறிய, நடுத்தர, பெரிய பலகைகளில் ஆடுங்கள்
• நிலைகளில் ஏறுங்கள்: வெண்கலம், வெள்ளி, தங்கம், பிளாட்டினம், வைரம்
• நாள்தோறும் உங்கள் மதிப்பெண்ணை வரைபடம் காட்டும்; வாரங்கள், மாதங்களில் நினைவாற்றல் மேம்படுவதைப் பாருங்கள்

பலகை உங்கள் விருப்பம்
• 12 பலகை அளவுகள், 4 அட்டை வார்ம்-அப் முதல் கடுமையான 88 அட்டைச் சவால் வரை
• 5 விருப்ப விதிகள், ஒவ்வொன்றுக்கும் 4 நிலைகள்: டைமர், உயிர்கள், முன்னோட்டம், கலக்கல், சிறப்பு அட்டைகள்
• அழகான 3D ஐகான்களுடன் ஏராளமான அட்டை தீம்கள்: விலங்குகள், உணவு, கொடிகள், எண்கள் மற்றும் பல
• ஒளி & இருள் முறையுடன் மின்னும் 3D மிட்டாய்த் தோற்றம்

மீண்டும் மீண்டும் வர
• திறக்க 200+ சாதனைகள்
• ஒவ்வொரு பலகை அளவுக்கும் சாதனைப் பதிவுகள்
• சாதனங்களுக்கிடையே முன்னேற்றத்தை ஒத்திசைக்கவும் தரவரிசையில் ஏறவும் Apple அல்லது Google மூலம் விருப்ப உள்நுழைவு

ஆடுவதே இனிமை
• அதிர்வுடன் மென்மையான அட்டைப் புரட்டல்
• எப்போது வேண்டுமானாலும் இடைநிறுத்துங்கள் — கடிகாரம் நிற்கும், நீங்கள் திரும்பும் வரை பலகை மறையும்
• திருப்தி தரும் வெற்றி விளைவுகளும் ஒலிகளும்
• ஆஃப்லைனிலும் இயங்கும் — தனி, பாட், ஒரே சாதன ஆட்டங்களுக்கு இணைப்பு தேவையில்லை
• 45 மொழிகள்
• விளம்பரமில்லை. ஆப்பில் வாங்குதல் இல்லை.

யாருக்கு ஏற்றது
• மூளைப் பயிற்சி — நினைவாற்றல், கவனத்துக்கான தினசரி சிறு உடற்பயிற்சி
• குழந்தைகள், பெற்றோர், தாத்தா பாட்டி — கற்க எளிது, எந்த வயதிலும் இனிது
• குடும்ப விளையாட்டு இரவு — அனைவரும் சேர்ந்து ஆடக்கூடிய ஜோடி விளையாட்டு
```

## తెలుగు

**Name** (30)
```
Flip Match: జతల కార్డ్ గేమ్
```

**Play title** (30)
```
Flip Match: జతల కార్డ్ గేమ్
```

**Subtitle** (30)
```
స్నేహితులతో ఆన్‌లైన్ జతల ఆట
```

**Promotional text** (170)
```
4 మంది స్నేహితులతో ఆన్‌లైన్‌లో ఆడండి. లేదా కార్డ్ కనుగొను ప్రయత్నించండి: కార్డుల వలయం గుర్తుపెట్టుకుని, జతను వేగంగా నొక్కండి. ఒంటరిగా, బాట్‌తో కూడా ఆడొచ్చు.
```

**Keywords** (100)
```
memory,మెమరీ,మెదడు,పజిల్,మల్టీప్లేయర్,కుటుంబం,పిల్లలు,పెద్దలు,ఏకాగ్రత,ఆఫ్‌లైన్,brain,puzzle
```

**Short description** (80)
```
క్లాసిక్ జ్ఞాపక ఆట: కార్డులు తిప్పి జతలు కనుగొనండి. ఒంటరిగా లేదా స్నేహితులతో
```

**Description** (4000)
```
Flip Match క్లాసిక్ మెమరీ కార్డ్ గేమ్, ఒంటరిగా లేదా స్నేహితులతో త్వరగా ఆనందించడానికి కొత్తగా తీర్చిదిద్దాం.

రెండు కార్డులు తిప్పండి. ఒకే చిత్రమా? అది జత. వేరా? అవి ఎక్కడున్నాయో గుర్తుపెట్టుకుని మళ్లీ ప్రయత్నించండి. వీలైనంత తక్కువ కదలికల్లో బోర్డ్ ఖాళీ చేయండి.

మీకు నచ్చినట్లు ఆడండి
• ఒంటరిగా — మీ ఉత్తమ సమయాన్ని, కదలికల సంఖ్యను అధిగమించండి
• బాట్‌తో పోటీ — తడబడే కోడిపిల్ల నుండి దివ్య డ్రాగన్ వరకు ఐదు స్థాయిలు
• ఒకే పరికరం — ఫోన్‌ను చేతులు మార్చుకుంటూ ఆడండి, 4 ఆటగాళ్ల వరకు
• ఆన్‌లైన్ గదులు — గది సృష్టించి, 6 అంకెల కోడ్ లేదా లింక్ పంచుకోండి, 4 ఆటగాళ్ల వరకు
• జట్లు, బాట్‌లు — కలిసి ఆడటానికి ఒకే జట్టు నంబర్ ఎంచుకోండి, లేదా ఖాళీ సీట్లను బాట్‌లతో నింపండి
• క్యాంపెయిన్ — 120 లెవల్స్ ప్రయాణం, ప్రతి దశకూ సొంత మలుపు

కొత్త: కార్డ్ కనుగొను
• కార్డుల వలయం కొన్ని సెకన్లు పైకి తిరుగుతుంది — అవి బోర్లా పడేలోగా గుర్తుపెట్టుకోండి
• లక్ష్య కార్డ్ మధ్యలో కౌంట్‌డౌన్ వలయంతో కనిపిస్తుంది: దాని జతను వీలైనంత వేగంగా నొక్కండి
• 5 రౌండ్లు, 3 నుండి 8 కార్డులు, మూడు వేగాలు — ఎంత వేగంగా సరిగ్గా చెబితే అంత స్కోర్
• ఒంటరిగా, కంప్యూటర్‌తో లేదా స్నేహితులతో ఆన్‌లైన్‌లో ఆడండి

రోజువారీ మెదడు స్కోర్
• ప్రతిరోజూ కొన్ని చిన్న, మధ్యస్థ, పెద్ద బోర్డ్‌లు ఆడి ఆ రోజు స్కోర్ పొందండి
• స్థాయిలు ఎక్కండి: కాంస్యం, రజతం, స్వర్ణం, ప్లాటినం, వజ్రం
• చార్ట్ మీ స్కోర్‌ను రోజురోజుకూ చూపుతుంది, వారాలు, నెలల్లో మీ జ్ఞాపకశక్తి మెరుగవడం చూడవచ్చు

బోర్డ్‌ను మీదిగా మార్చుకోండి
• 12 బోర్డ్ పరిమాణాలు, 4 కార్డుల వార్మప్ నుండి కఠినమైన 88 కార్డుల సవాల్ వరకు
• 5 ఐచ్ఛిక నియమాలు, ప్రతిదానికి 4 స్థాయిలు: టైమర్, ప్రాణాలు, ప్రివ్యూ, షఫుల్, ప్రత్యేక కార్డులు
• అందమైన 3D చిహ్నాలతో ఎన్నో కార్డ్ థీమ్‌లు: జంతువులు, ఆహారం, జెండాలు, సంఖ్యలు ఇంకా మరిన్ని
• లైట్, డార్క్ మోడ్‌లతో మెరిసే 3D క్యాండీ రూపం

మళ్లీ మళ్లీ రావాలనిపిస్తుంది
• సాధించడానికి 200కు పైగా ఘనతలు
• ప్రతి బోర్డ్ పరిమాణానికి రికార్డులు
• పరికరాల మధ్య ప్రగతి సింక్ చేయడానికి, లీడర్‌బోర్డ్ ఎక్కడానికి Apple లేదా Googleతో ఐచ్ఛిక సైన్ ఇన్

హాయిగా అనిపించేలా తయారైంది
• హాప్టిక్ స్పందనతో సాఫీగా తిరిగే కార్డులు
• ఎప్పుడైనా ఆపండి — గడియారం ఆగి, మీరు తిరిగి వచ్చేవరకు బోర్డ్ దాగుతుంది
• సంతృప్తినిచ్చే గెలుపు ఎఫెక్ట్‌లు, శబ్దాలు
• ఆఫ్‌లైన్‌లో పనిచేస్తుంది — ఒంటరి, బాట్, ఒకే పరికరం ఆటలకు కనెక్షన్ అక్కర్లేదు
• 45 భాషలు
• ప్రకటనలు లేవు. ఇన్-యాప్ కొనుగోళ్లు లేవు.

వీటికి చాలా బాగుంటుంది
• మెదడు శిక్షణ — జ్ఞాపకశక్తి, ఏకాగ్రత కోసం రోజూ చిన్న వ్యాయామం
• పిల్లలు, తల్లిదండ్రులు, తాతయ్యలు, బామ్మలు — నేర్చుకోవడం సులభం, ఏ వయసులోనైనా సరదా
• కుటుంబ ఆటల రాత్రి — అందరూ కలిసి ఆడగల జతల ఆట
```

## ಕನ್ನಡ

**Name** (30) — App Store
```
Flip Match: ಜೋಡಿ ಹುಡುಕುವ ಆಟ
```

**Play title** (30) — Google Play
```
Flip Match: ಜೋಡಿ ಹುಡುಕುವ ಆಟ
```

**Subtitle** (30) — App Store
```
ಸ್ನೇಹಿತರ ಜೊತೆ ಆನ್‌ಲೈನ್ ಜೋಡಿ
```

**Promotional text** (170) — App Store
```
4 ಸ್ನೇಹಿತರವರೆಗೆ ಆನ್‌ಲೈನ್ ಆಡಿ. ಅಥವಾ ಕಾರ್ಡ್ ಹುಡುಕಿ ಪ್ರಯತ್ನಿಸಿ: ಕಾರ್ಡ್‌ಗಳ ವೃತ್ತ ನೆನಪಿಡಿ, ನಂತರ ಜೋಡಿಯನ್ನು ಬೇಗ ಟ್ಯಾಪ್ ಮಾಡಿ. ಒಬ್ಬರೇ ಮತ್ತು ಬಾಟ್ ವಿರುದ್ಧವೂ.
```

**Keywords** (100) — App Store, phẩy không cách, KHÔNG lặp từ đã có trong Name
```
ನೆನಪು,ಮೆದುಳು,ಕಾರ್ಡ್,ಒಗಟು,ಕುಟುಂಬ,ಮಕ್ಕಳು,2 ಆಟಗಾರ,ಆಫ್‌ಲೈನ್,ಬ್ರೇನ್,ಪರೀಕ್ಷೆ,ಏಕಾಗ್ರತೆ,ಪಾರ್ಟಿ
```

**Short description** (80) — Google Play
```
ಕ್ಲಾಸಿಕ್ ನೆನಪಿನ ಆಟ: ಕಾರ್ಡ್ ತಿರುಗಿಸಿ, ಜೋಡಿ ಹುಡುಕಿ. ಒಬ್ಬರೇ, ಬಾಟ್ ಅಥವಾ ಆನ್‌ಲೈನ್
```

**Description** (4000) — cả hai store
```
Flip Match ಕ್ಲಾಸಿಕ್ ನೆನಪಿನ ಕಾರ್ಡ್ ಆಟ, ಒಬ್ಬರೇ ಅಥವಾ ಸ್ನೇಹಿತರೊಂದಿಗೆ ಬೇಗನೆ ಮೋಜು ಪಡೆಯಲು ಹೊಸದಾಗಿ ರೂಪಿಸಲಾಗಿದೆ.

ಎರಡು ಕಾರ್ಡ್ ತಿರುಗಿಸಿ. ಒಂದೇ ಚಿತ್ರವೇ? ಜೋಡಿ ಆಯಿತು. ಬೇರೆಯೇ? ಅವು ಎಲ್ಲಿದ್ದವು ನೆನಪಿಡಿ, ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ. ಸಾಧ್ಯವಾದಷ್ಟು ಕಡಿಮೆ ನಡೆಯಲ್ಲಿ ಬೋರ್ಡ್ ಖಾಲಿ ಮಾಡಿ.

ನಿಮ್ಮ ರೀತಿಯಲ್ಲಿ ಆಡಿ
• ಒಬ್ಬರೇ — ನಿಮ್ಮದೇ ಅತ್ಯುತ್ತಮ ಸಮಯ ಮತ್ತು ನಡೆ ಸಂಖ್ಯೆ ಮೀರಿಸಿ
• ಬಾಟ್ ವಿರುದ್ಧ — ಓಲಾಡುವ ಮರಿಯಿಂದ ದಿವ್ಯ ಡ್ರ್ಯಾಗನ್‌ವರೆಗೆ ಐದು ಹಂತ
• ಒಂದೇ ಸಾಧನ — ಫೋನ್ ಕೈಯಿಂದ ಕೈಗೆ ಕೊಡಿ, 4 ಆಟಗಾರರವರೆಗೆ
• ಆನ್‌ಲೈನ್ ಕೋಣೆ — ಕೋಣೆ ರಚಿಸಿ, 6 ಅಂಕಿಯ ಕೋಡ್ ಅಥವಾ ಲಿಂಕ್ ಹಂಚಿ, 4 ಆಟಗಾರರವರೆಗೆ
• ತಂಡ ಮತ್ತು ಬಾಟ್ — ಒಟ್ಟಿಗೆ ಆಡಲು ಒಂದೇ ತಂಡ ಸಂಖ್ಯೆ ಆರಿಸಿ, ಅಥವಾ ಖಾಲಿ ಸ್ಥಾನಗಳನ್ನು ಬಾಟ್‌ಗಳಿಂದ ತುಂಬಿಸಿ
• ಅಭಿಯಾನ — 120 ಹಂತದ ಪಯಣ, ಪ್ರತಿ ಹಂತಕ್ಕೂ ತನ್ನದೇ ತಿರುವು

ಹೊಸದು: ಕಾರ್ಡ್ ಹುಡುಕಿ
• ಕಾರ್ಡ್‌ಗಳ ವೃತ್ತ ಕೆಲವು ಸೆಕೆಂಡ್ ತೆರೆದಿರುತ್ತದೆ — ಅವು ತಿರುಗುವ ಮೊದಲು ನೆನಪಿಡಿ
• ಮಧ್ಯದಲ್ಲಿ ಕೌಂಟ್‌ಡೌನ್ ಉಂಗುರದೊಂದಿಗೆ ಗುರಿ ಕಾರ್ಡ್ ಬರುತ್ತದೆ: ಅದರ ಜೋಡಿಯನ್ನು ಸಾಧ್ಯವಾದಷ್ಟು ಬೇಗ ಟ್ಯಾಪ್ ಮಾಡಿ
• 5 ಸುತ್ತು, 3 ರಿಂದ 8 ಕಾರ್ಡ್, ಮೂರು ವೇಗ — ಎಷ್ಟು ಬೇಗ ಸರಿ ಉತ್ತರಿಸುತ್ತೀರೋ ಅಷ್ಟು ಹೆಚ್ಚು ಅಂಕ
• ಒಬ್ಬರೇ, ಕಂಪ್ಯೂಟರ್ ವಿರುದ್ಧ, ಅಥವಾ ಸ್ನೇಹಿತರೊಂದಿಗೆ ಆನ್‌ಲೈನ್ ಆಡಿ

ದೈನಂದಿನ ಮೆದುಳಿನ ಅಂಕ
• ಆ ದಿನದ ಅಂಕ ಪಡೆಯಲು ಪ್ರತಿದಿನ ಕೆಲವು ಚಿಕ್ಕ, ಮಧ್ಯಮ ಮತ್ತು ದೊಡ್ಡ ಬೋರ್ಡ್ ಆಡಿ
• ಶ್ರೇಣಿಗಳನ್ನು ಏರಿ: ಕಂಚು, ಬೆಳ್ಳಿ, ಚಿನ್ನ, ಪ್ಲಾಟಿನಂ ಮತ್ತು ವಜ್ರ
• ಚಾರ್ಟ್ ದಿನದಿಂದ ದಿನಕ್ಕೆ ನಿಮ್ಮ ಅಂಕ ತೋರಿಸುತ್ತದೆ, ವಾರ ಮತ್ತು ತಿಂಗಳುಗಳಲ್ಲಿ ನಿಮ್ಮ ನೆನಪು ಸುಧಾರಿಸುವುದನ್ನು ನೋಡಬಹುದು

ಬೋರ್ಡ್ ನಿಮ್ಮದಾಗಿಸಿ
• 12 ಬೋರ್ಡ್ ಗಾತ್ರ, 4 ಕಾರ್ಡ್‌ನ ವಾರ್ಮ್-ಅಪ್‌ನಿಂದ ಕಠಿಣ 88 ಕಾರ್ಡ್ ಸವಾಲಿನವರೆಗೆ
• 5 ಐಚ್ಛಿಕ ನಿಯಮ, ಪ್ರತಿಯೊಂದಕ್ಕೂ 4 ಮಟ್ಟ: ಟೈಮರ್, ಜೀವ, ಮುನ್ನೋಟ, ಬೆರೆಸು ಮತ್ತು ವಿಶೇಷ ಕಾರ್ಡ್
• ಸುಂದರ 3D ಐಕಾನ್‌ಗಳ ಹಲವು ಕಾರ್ಡ್ ಥೀಮ್: ಪ್ರಾಣಿ, ಆಹಾರ, ಧ್ವಜ, ಸಂಖ್ಯೆ ಮತ್ತು ಇನ್ನೂ ಹಲವು
• ಲೈಟ್ ಮತ್ತು ಡಾರ್ಕ್ ಮೋಡ್‌ನೊಂದಿಗೆ ಹೊಳೆಯುವ 3D ಕ್ಯಾಂಡಿ ನೋಟ

ಮತ್ತೆ ಮತ್ತೆ ಬರಲು ಕಾರಣ
• ತೆರೆಯಲು 200+ ಸಾಧನೆಗಳು
• ಪ್ರತಿ ಬೋರ್ಡ್ ಗಾತ್ರದ ದಾಖಲೆಗಳು
• ಸಾಧನಗಳ ನಡುವೆ ಪ್ರಗತಿ ಸಿಂಕ್ ಮಾಡಲು ಮತ್ತು ಲೀಡರ್‌ಬೋರ್ಡ್ ಏರಲು Apple ಅಥವಾ Google ನಿಂದ ಐಚ್ಛಿಕ ಸೈನ್ ಇನ್

ಖುಷಿ ಕೊಡುವಂತೆ ರೂಪಿಸಲಾಗಿದೆ
• ಹ್ಯಾಪ್ಟಿಕ್ ಸ್ಪಂದನೆಯೊಂದಿಗೆ ಸುಗಮ ಕಾರ್ಡ್ ತಿರುವು
• ಯಾವಾಗ ಬೇಕಾದರೂ ವಿರಾಮ — ಗಡಿಯಾರ ನಿಲ್ಲುತ್ತದೆ, ನೀವು ಮರಳುವವರೆಗೆ ಬೋರ್ಡ್ ಮರೆಯಾಗಿರುತ್ತದೆ
• ತೃಪ್ತಿ ಕೊಡುವ ಗೆಲುವಿನ ಎಫೆಕ್ಟ್ ಮತ್ತು ಧ್ವನಿ
• ಆಫ್‌ಲೈನ್‌ನಲ್ಲಿ ಕೆಲಸ ಮಾಡುತ್ತದೆ — ಒಬ್ಬರೇ, ಬಾಟ್ ಅಥವಾ ಒಂದೇ ಸಾಧನದ ಆಟಕ್ಕೆ ಇಂಟರ್ನೆಟ್ ಬೇಡ
• 45 ಭಾಷೆಗಳು
• ಜಾಹೀರಾತಿಲ್ಲ. ಆ್ಯಪ್‌ನಲ್ಲಿ ಖರೀದಿಯಿಲ್ಲ.

ಇವರಿಗೆ ಅತ್ಯುತ್ತಮ
• ಮೆದುಳಿನ ತರಬೇತಿ — ನೆನಪು ಮತ್ತು ಏಕಾಗ್ರತೆಗೆ ದಿನದ ಚಿಕ್ಕ ವ್ಯಾಯಾಮ
• ಮಕ್ಕಳು, ಪೋಷಕರು ಮತ್ತು ಅಜ್ಜ-ಅಜ್ಜಿ — ಕಲಿಯಲು ಸುಲಭ, ಯಾವ ವಯಸ್ಸಿನಲ್ಲೂ ಮೋಜು
• ಕುಟುಂಬದ ಆಟದ ರಾತ್ರಿ — ಎಲ್ಲರೂ ಒಟ್ಟಿಗೆ ಆಡಬಹುದಾದ ಜೋಡಿ ಹುಡುಕುವ ಆಟ
```

## മലയാളം

**Name** (30) — App Store
```
Flip Match: ജോടി ചേർക്കൽ ഗെയിം
```

**Play title** (30) — Google Play
```
Flip Match: ജോടി ചേർക്കൽ ഗെയിം
```

**Subtitle** (30) — App Store
```
കൂട്ടുകാരുമായി ഓൺലൈൻ ജോടികൾ
```

**Promotional text** (170) — App Store
```
4 കൂട്ടുകാർ വരെയുമായി ഓൺലൈനിൽ കളിക്കൂ. അല്ലെങ്കിൽ കാർഡ് കണ്ടെത്തൂ പരീക്ഷിക്കൂ: കാർഡുകളുടെ വലയം ഓർത്ത് ജോടി വേഗം ടാപ്പ് ചെയ്യൂ. ഒറ്റയ്ക്കും ബോട്ടിനെതിരെയും കളിക്കാം.
```

**Keywords** (100) — App Store, phẩy không cách, KHÔNG lặp từ đã có trong Name
```
ഓർമ്മ,തലച്ചോർ,മെമ്മറി,കാർഡ്,പസിൽ,കുടുംബം,കുട്ടികൾ,2 പേർ,ഓഫ്‌ലൈൻ,ബ്രെയിൻ,ടെസ്റ്റ്,ശ്രദ്ധ
```

**Short description** (80) — Google Play
```
ഓർമ്മ ഗെയിം: കാർഡ് മറിച്ച് ജോടി കണ്ടെത്തൂ. ഒറ്റയ്ക്ക്, ബോട്ടിനോട്, ഓൺലൈനിൽ
```

**Description** (4000) — cả hai store
```
Flip Match ഒറ്റയ്ക്കോ കൂട്ടുകാരോടൊപ്പമോ പെട്ടെന്ന് രസിക്കാൻ പുതുക്കിപ്പണിത ക്ലാസിക് ഓർമ്മ കാർഡ് ഗെയിമാണ്.

രണ്ട് കാർഡ് മറിക്കൂ. ഒരേ ചിത്രമാണോ? ജോടി ചേർന്നു. വ്യത്യസ്തമോ? അവ എവിടെയായിരുന്നു എന്ന് ഓർത്തുവച്ച് വീണ്ടും ശ്രമിക്കൂ. കഴിയുന്നത്ര കുറച്ച് നീക്കങ്ങളിൽ ബോർഡ് ക്ലിയർ ചെയ്യൂ.

നിങ്ങളുടെ രീതിയിൽ കളിക്കൂ
• ഒറ്റയ്ക്ക് — സ്വന്തം മികച്ച സമയവും നീക്കങ്ങളും മറികടക്കൂ
• ബോട്ടിനെതിരെ — ആടിയാടും കോഴിക്കുഞ്ഞ് മുതൽ ദിവ്യ ഡ്രാഗൺ വരെ അഞ്ച് ലെവൽ
• ഒരേ ഉപകരണം — ഫോൺ കൈമാറി കളിക്കൂ, 4 കളിക്കാർ വരെ
• ഓൺലൈൻ മുറികൾ — മുറി ഉണ്ടാക്കി 6 അക്ക കോഡോ ലിങ്കോ പങ്കിടൂ, 4 കളിക്കാർ വരെ
• ടീമുകളും ബോട്ടുകളും — ഒന്നിച്ച് കളിക്കാൻ ഒരേ ടീം നമ്പർ തിരഞ്ഞെടുക്കൂ, അല്ലെങ്കിൽ ഒഴിഞ്ഞ സീറ്റുകളിൽ ബോട്ടുകളെ ഇരുത്തൂ
• ക്യാംപെയ്ൻ — 120 ലെവലുള്ള യാത്ര, ഓരോ ഘട്ടത്തിനും സ്വന്തം വഴിത്തിരിവ്

പുതിയത്: കാർഡ് കണ്ടെത്തൂ
• കാർഡുകളുടെ ഒരു വലയം കുറച്ച് സെക്കൻഡ് മുഖം മുകളിലാകും — മറിയും മുമ്പ് ഓർത്തുവയ്ക്കൂ
• നടുവിൽ കൗണ്ട്ഡൗൺ വളയത്തോടെ ലക്ഷ്യ കാർഡ് തെളിയും: അതിന്റെ ജോടി കഴിയുന്നത്ര വേഗം ടാപ്പ് ചെയ്യൂ
• 5 റൗണ്ട്, 3 മുതൽ 8 വരെ കാർഡ്, മൂന്ന് വേഗം — ശരിയായി എത്ര വേഗം ഉത്തരം നൽകുന്നോ അത്രയും സ്കോർ
• ഒറ്റയ്ക്കോ കംപ്യൂട്ടറിനെതിരെയോ കൂട്ടുകാരോടൊപ്പം ഓൺലൈനിലോ കളിക്കൂ

ദിവസേനയുള്ള ബ്രെയിൻ സ്കോർ
• ദിവസത്തെ സ്കോർ ലഭിക്കാൻ ദിവസവും കുറച്ച് ചെറിയ, ഇടത്തരം, വലിയ ബോർഡുകൾ കളിക്കൂ
• തലങ്ങൾ കയറൂ: വെങ്കലം, വെള്ളി, സ്വർണം, പ്ലാറ്റിനം, ഡയമണ്ട്
• ഒരു ചാർട്ട് നിങ്ങളുടെ സ്കോർ ദിവസം തോറും രേഖപ്പെടുത്തും, ആഴ്ചകളും മാസങ്ങളും കൊണ്ട് ഓർമ്മ മെച്ചപ്പെടുന്നത് കാണാം

ബോർഡ് നിങ്ങളുടേതാക്കൂ
• 12 ബോർഡ് വലുപ്പങ്ങൾ, 4 കാർഡിന്റെ വാം-അപ്പ് മുതൽ കടുപ്പമേറിയ 88 കാർഡ് വെല്ലുവിളി വരെ
• 5 ഐച്ഛിക നിയമങ്ങൾ, ഓരോന്നിനും 4 ലെവൽ: ടൈമർ, ജീവൻ, പ്രിവ്യൂ, ഷഫിൾ, പ്രത്യേക കാർഡുകൾ
• മനോഹര 3D ഐക്കണുകളുള്ള ധാരാളം കാർഡ് തീമുകൾ: മൃഗങ്ങൾ, ഭക്ഷണം, പതാകകൾ, അക്കങ്ങൾ എന്നിവയും മറ്റും
• ലൈറ്റ്, ഡാർക്ക് മോഡോടു കൂടിയ തിളങ്ങുന്ന 3D മിഠായി രൂപം

വീണ്ടും വീണ്ടും വരൂ
• അൺലോക്ക് ചെയ്യാൻ 200+ നേട്ടങ്ങൾ
• ഓരോ ബോർഡ് വലുപ്പത്തിനും റെക്കോർഡുകൾ
• ഉപകരണങ്ങളിലുടനീളം പുരോഗതി സിങ്ക് ചെയ്യാനും ലീഡർബോർഡിൽ കയറാനും Apple അല്ലെങ്കിൽ Google ഉപയോഗിച്ച് ഐച്ഛിക സൈൻ ഇൻ

കളിക്കാൻ സുഖം തോന്നിക്കുംവിധം
• ഹാപ്റ്റിക് ഫീഡ്ബാക്കോടെ സുഗമമായ കാർഡ് മറിക്കൽ
• എപ്പോൾ വേണമെങ്കിലും നിർത്താം — ക്ലോക്ക് നിൽക്കും, നിങ്ങൾ തിരികെ വരുംവരെ ബോർഡ് മറഞ്ഞിരിക്കും
• തൃപ്തികരമായ വിജയ ഇഫക്റ്റുകളും ശബ്ദങ്ങളും
• ഓഫ്‌ലൈനിലും പ്രവർത്തിക്കും — സോളോ, ബോട്ട്, ഒരേ ഉപകരണ കളികൾക്ക് കണക്ഷൻ വേണ്ട
• 45 ഭാഷകൾ
• പരസ്യമില്ല. ആപ്പിനുള്ളിൽ വാങ്ങലുകളില്ല.

ഇവയ്ക്ക് ഉത്തമം
• ബ്രെയിൻ ട്രെയിനിങ് — ഓർമ്മയ്ക്കും ശ്രദ്ധയ്ക്കുമുള്ള വേഗത്തിലുള്ള ദൈനംദിന വ്യായാമം
• കുട്ടികൾ, മാതാപിതാക്കൾ, മുത്തശ്ശിമുത്തശ്ശന്മാർ — പഠിക്കാൻ എളുപ്പം, ഏത് പ്രായത്തിലും രസം
• കുടുംബ ഗെയിം രാത്രി — എല്ലാവർക്കും ഒരുമിച്ച് കളിക്കാവുന്ന ജോടി ചേർക്കൽ ഗെയിം
```

## ਪੰਜਾਬੀ

**Name** (30) — App Store
```
Flip Match: ਜੋੜੇ ਮਿਲਾਓ ਗੇਮ
```

**Play title** (30) — Google Play
```
Flip Match: ਜੋੜੇ ਮਿਲਾਓ ਗੇਮ
```

**Subtitle** (30) — App Store
```
ਦੋਸਤਾਂ ਨਾਲ ਆਨਲਾਈਨ ਜੋੜੇ ਲੱਭੋ
```

**Promotional text** (170) — App Store
```
4 ਦੋਸਤਾਂ ਤੱਕ ਨਾਲ ਆਨਲਾਈਨ ਖੇਡੋ। ਜਾਂ ਕਾਰਡ ਲੱਭੋ ਅਜ਼ਮਾਓ: ਕਾਰਡਾਂ ਦਾ ਘੇਰਾ ਯਾਦ ਕਰੋ, ਫਿਰ ਜੋੜ ਜਲਦੀ ਟੈਪ ਕਰੋ। ਇਕੱਲੇ ਅਤੇ ਬੋਟ ਨਾਲ ਵੀ।
```

**Keywords** (100) — App Store, phẩy không cách, KHÔNG lặp từ đã có trong Name
```
ਯਾਦਦਾਸ਼ਤ,ਦਿਮਾਗ਼,ਕਾਰਡ,ਪਹੇਲੀ,ਪਰਿਵਾਰ,ਬੱਚੇ,ਮਲਟੀਪਲੇਅਰ,ਆਫ਼ਲਾਈਨ,ਇਕਾਗਰਤਾ,ਟੈਸਟ,ਪਾਰਟੀ,ਬਜ਼ੁਰਗ
```

**Short description** (80) — Google Play
```
ਕਲਾਸਿਕ ਯਾਦਦਾਸ਼ਤ ਗੇਮ: ਕਾਰਡ ਪਲਟੋ, ਜੋੜੇ ਲੱਭੋ। ਇਕੱਲੇ, ਬੋਟ ਨਾਲ ਜਾਂ ਆਨਲਾਈਨ
```

**Description** (4000) — cả hai store
```
Flip Match ਕਲਾਸਿਕ ਯਾਦਦਾਸ਼ਤ ਕਾਰਡ ਗੇਮ ਹੈ, ਜਿਸਨੂੰ ਇਕੱਲੇ ਜਾਂ ਦੋਸਤਾਂ ਨਾਲ ਝਟਪਟ ਮਜ਼ੇ ਲਈ ਨਵੇਂ ਸਿਰੇ ਤੋਂ ਬਣਾਇਆ ਗਿਆ ਹੈ।

ਦੋ ਕਾਰਡ ਪਲਟੋ। ਇੱਕੋ ਜਿਹੀ ਤਸਵੀਰ? ਜੋੜਾ ਬਣ ਗਿਆ। ਵੱਖਰੀ? ਯਾਦ ਰੱਖੋ ਉਹ ਕਿੱਥੇ ਸਨ ਅਤੇ ਮੁੜ ਕੋਸ਼ਿਸ਼ ਕਰੋ। ਜਿੰਨੀਆਂ ਘੱਟ ਚਾਲਾਂ ਵਿੱਚ ਹੋ ਸਕੇ, ਬੋਰਡ ਸਾਫ਼ ਕਰੋ।

ਆਪਣੇ ਅੰਦਾਜ਼ ਵਿੱਚ ਖੇਡੋ
• ਇਕੱਲੇ — ਆਪਣਾ ਸਭ ਤੋਂ ਵਧੀਆ ਸਮਾਂ ਅਤੇ ਚਾਲਾਂ ਦਾ ਰਿਕਾਰਡ ਤੋੜੋ
• ਬੋਟ ਨਾਲ ਮੁਕਾਬਲਾ — ਪੰਜ ਪੱਧਰ, ਡਗਮਗ ਚੂਚੇ ਤੋਂ ਦੈਵੀ ਡਰੈਗਨ ਤੱਕ
• ਇੱਕੋ ਡਿਵਾਈਸ — ਫ਼ੋਨ ਘੁਮਾਉਂਦੇ ਰਹੋ, 4 ਖਿਡਾਰੀਆਂ ਤੱਕ
• ਆਨਲਾਈਨ ਰੂਮ — ਰੂਮ ਬਣਾਓ, 6 ਅੰਕਾਂ ਦਾ ਕੋਡ ਜਾਂ ਲਿੰਕ ਸਾਂਝਾ ਕਰੋ, 4 ਖਿਡਾਰੀਆਂ ਤੱਕ
• ਟੀਮਾਂ ਅਤੇ ਬੋਟ — ਇਕੱਠੇ ਖੇਡਣ ਲਈ ਇੱਕੋ ਟੀਮ ਨੰਬਰ ਚੁਣੋ, ਜਾਂ ਖਾਲੀ ਸੀਟਾਂ ਬੋਟਾਂ ਨਾਲ ਭਰੋ
• ਕੈਂਪੇਨ — 120 ਲੈਵਲ ਦਾ ਸਫ਼ਰ, ਜਿੱਥੇ ਹਰ ਪੜਾਅ ਦਾ ਆਪਣਾ ਨਵਾਂ ਮੋੜ ਹੈ

ਨਵਾਂ: ਕਾਰਡ ਲੱਭੋ
• ਕਾਰਡਾਂ ਦਾ ਇੱਕ ਘੇਰਾ ਕੁਝ ਸਕਿੰਟਾਂ ਲਈ ਖੁੱਲ੍ਹਦਾ ਹੈ — ਉਲਟਣ ਤੋਂ ਪਹਿਲਾਂ ਉਨ੍ਹਾਂ ਨੂੰ ਯਾਦ ਕਰ ਲਓ
• ਵਿਚਕਾਰ ਉਲਟੀ ਗਿਣਤੀ ਵਾਲੇ ਘੇਰੇ ਨਾਲ ਨਿਸ਼ਾਨਾ ਕਾਰਡ ਆਉਂਦਾ ਹੈ: ਉਸਦਾ ਜੋੜ ਜਿੰਨੀ ਜਲਦੀ ਹੋ ਸਕੇ ਟੈਪ ਕਰੋ
• 5 ਗੇੜ, 3 ਤੋਂ 8 ਕਾਰਡ, ਤਿੰਨ ਰਫ਼ਤਾਰਾਂ — ਜਿੰਨੀ ਤੇਜ਼ੀ ਨਾਲ ਸਹੀ ਜਵਾਬ, ਓਨੇ ਵੱਧ ਅੰਕ
• ਇਕੱਲੇ, ਕੰਪਿਊਟਰ ਨਾਲ, ਜਾਂ ਦੋਸਤਾਂ ਨਾਲ ਆਨਲਾਈਨ ਖੇਡੋ

ਰੋਜ਼ ਦਾ ਦਿਮਾਗ਼ੀ ਸਕੋਰ
• ਉਸ ਦਿਨ ਦਾ ਸਕੋਰ ਲੈਣ ਲਈ ਹਰ ਰੋਜ਼ ਕੁਝ ਛੋਟੇ, ਦਰਮਿਆਨੇ ਅਤੇ ਵੱਡੇ ਬੋਰਡ ਖੇਡੋ
• ਦਰਜਿਆਂ ’ਤੇ ਚੜ੍ਹੋ: ਕਾਂਸੀ, ਚਾਂਦੀ, ਸੋਨਾ, ਪਲੈਟੀਨਮ ਅਤੇ ਹੀਰਾ
• ਇੱਕ ਚਾਰਟ ਦਿਨ-ਬ-ਦਿਨ ਤੁਹਾਡਾ ਸਕੋਰ ਦਿਖਾਉਂਦਾ ਹੈ, ਤਾਂ ਜੋ ਤੁਸੀਂ ਹਫ਼ਤਿਆਂ ਅਤੇ ਮਹੀਨਿਆਂ ਵਿੱਚ ਆਪਣੀ ਯਾਦਦਾਸ਼ਤ ਨੂੰ ਬਿਹਤਰ ਹੁੰਦੇ ਦੇਖ ਸਕੋ

ਬੋਰਡ ਆਪਣੀ ਮਰਜ਼ੀ ਦਾ
• 12 ਬੋਰਡ ਆਕਾਰ, 4 ਕਾਰਡਾਂ ਦੇ ਵਾਰਮ-ਅੱਪ ਤੋਂ ਲੈ ਕੇ 88 ਕਾਰਡਾਂ ਦੀ ਕਰੜੀ ਚੁਣੌਤੀ ਤੱਕ
• 5 ਚੋਣਵੇਂ ਨਿਯਮ, ਹਰ ਇੱਕ ਦੇ 4 ਪੱਧਰ: ਟਾਈਮਰ, ਜਾਨਾਂ, ਝਲਕ, ਫੈਂਟਣਾ ਅਤੇ ਖ਼ਾਸ ਕਾਰਡ
• ਸੋਹਣੇ 3D ਆਈਕਨਾਂ ਵਾਲੇ ਢੇਰ ਸਾਰੇ ਕਾਰਡ ਥੀਮ: ਜਾਨਵਰ, ਖਾਣਾ, ਝੰਡੇ, ਅੰਕ ਅਤੇ ਹੋਰ ਬਹੁਤ ਕੁਝ
• ਹਲਕੇ ਅਤੇ ਗੂੜ੍ਹੇ ਮੋਡ ਨਾਲ ਚਮਕਦਾਰ 3D ਕੈਂਡੀ ਦਿੱਖ

ਮੁੜ-ਮੁੜ ਆਉਣ ਦੀ ਵਜ੍ਹਾ
• ਖੋਲ੍ਹਣ ਲਈ 200+ ਪ੍ਰਾਪਤੀਆਂ
• ਹਰ ਬੋਰਡ ਆਕਾਰ ਦੇ ਰਿਕਾਰਡ
• ਡਿਵਾਈਸਾਂ ਵਿੱਚ ਤਰੱਕੀ ਸਿੰਕ ਕਰਨ ਅਤੇ ਲੀਡਰਬੋਰਡ ’ਤੇ ਚੜ੍ਹਨ ਲਈ Apple ਜਾਂ Google ਨਾਲ ਚੋਣਵਾਂ ਸਾਈਨ ਇਨ

ਖੇਡਣ ਵਿੱਚ ਮਜ਼ੇਦਾਰ
• ਹੈਪਟਿਕ ਫੀਡਬੈਕ ਨਾਲ ਸੁਚਾਰੂ ਕਾਰਡ ਪਲਟੇ
• ਕਦੇ ਵੀ ਰੋਕੋ — ਘੜੀ ਰੁਕ ਜਾਂਦੀ ਹੈ ਅਤੇ ਤੁਹਾਡੇ ਵਾਪਸ ਆਉਣ ਤੱਕ ਬੋਰਡ ਲੁਕ ਜਾਂਦਾ ਹੈ
• ਮਨ ਨੂੰ ਭਾਉਂਦੇ ਜਿੱਤ ਦੇ ਇਫ਼ੈਕਟ ਅਤੇ ਆਵਾਜ਼ਾਂ
• ਆਫ਼ਲਾਈਨ ਚੱਲਦੀ ਹੈ — ਇਕੱਲੇ, ਬੋਟ ਜਾਂ ਇੱਕੋ-ਡਿਵਾਈਸ ਖੇਡਾਂ ਲਈ ਕਨੈਕਸ਼ਨ ਦੀ ਲੋੜ ਨਹੀਂ
• 45 ਭਾਸ਼ਾਵਾਂ
• ਕੋਈ ਇਸ਼ਤਿਹਾਰ ਨਹੀਂ। ਕੋਈ ਐਪ-ਅੰਦਰ ਖਰੀਦ ਨਹੀਂ।

ਇਨ੍ਹਾਂ ਲਈ ਬਿਹਤਰੀਨ
• ਦਿਮਾਗ਼ੀ ਸਿਖਲਾਈ — ਯਾਦਦਾਸ਼ਤ ਅਤੇ ਇਕਾਗਰਤਾ ਲਈ ਰੋਜ਼ ਦੀ ਝਟਪਟ ਕਸਰਤ
• ਬੱਚੇ, ਮਾਪੇ ਅਤੇ ਦਾਦਾ-ਦਾਦੀ — ਸਿੱਖਣ ਵਿੱਚ ਆਸਾਨ, ਹਰ ਉਮਰ ਵਿੱਚ ਮਜ਼ੇਦਾਰ
• ਪਰਿਵਾਰਕ ਖੇਡ ਰਾਤ — ਜੋੜੇ ਮਿਲਾਉਣ ਵਾਲੀ ਖੇਡ ਜੋ ਸਾਰੇ ਇਕੱਠੇ ਖੇਡ ਸਕਦੇ ਹਨ
```

## App Review

Điền vào mục **App Review Information** của phiên bản (`tools/asc-store.mjs`). Số điện
thoại KHÔNG nằm ở đây (repo công khai) — lấy từ secret `ASC_REVIEW_PHONE`.

**First name** (100)
```
Kien
```

**Last name** (100)
```
Nguyen
```

**Email** (100)
```
support@cozypi.com
```

**Notes** (4000)
```
Thank you for reviewing Flip Match.

NO ACCOUNT NEEDED
Every feature can be tested without signing in. No demo account is required.

WHAT TO TRY
- Home screen > "Quick play" > "Solo" > pick a board size > "Next" > "Start". Flip two cards to find matching pairs.
- "Play the computer" plays against a built-in opponent, fully offline.
- During a game, the Pause button (top right) stops the clock and hides the board.
- Menu (top right) > "Appearance" switches between Auto, Light and Dark mode.

ONLINE MULTIPLAYER
- "Play online" > "Create new room" creates a room with a 6-digit code.
- To test alone, tap "+ Add bot" in the room, then "Start". Bots run on our server.
- Every player has a team tag ("Team 1"…"Team 4"). Tap it to pick a team; players with the same number play as one team and take turns.
- To join from a second device, open "Play online" and enter the code, or open https://flipmatch.cozypi.com in Safari on any device.

CHALLENGES AND COINS
- Coins are earned only by playing (finishing games, daily quests). They cannot be bought (there are no in-app purchases) and cannot be exchanged for money or anything outside the game.
- In "Challenges" both players put in the same number of coins as an entry; whoever finds more pairs in the memory match wins the coins. The result depends on memory skill, and no real money is involved at any point.

SIGN IN (OPTIONAL)
- Menu > "Sign in" offers Sign in with Apple or Google. Signing in only syncs scores and achievements across devices.
- Account deletion is available in the app: Menu > Account > "Delete account". It permanently deletes the account and its server data.

OTHER
- No in-app purchases, no ads. Google Analytics measures aggregate usage only (advertising features off, no cross-app tracking).
- Haptics are used for match/miss feedback on supported devices.
- Privacy policy: https://flipmatch.cozypi.com/privacy.html
```

## Phân loại độ tuổi (Apple) / Content rating (Google)

Trả lời "None" cho mọi mục bạo lực, tình dục, cờ bạc, thuốc… Hai mục cần chú ý:
- **User-generated content / Unrestricted web access**: KHÔNG. Chat online chỉ là
  danh sách emoji đóng (ON-08); thứ người chơi tự gõ duy nhất là tên hiển thị.
- **Social media / interacts with others online**: CÓ — phòng online cho người lạ
  vào cùng ván (phòng công khai), có bảng xếp hạng hiện tên.
Kết quả mong đợi: Apple 4+ / 9+, Google PEGI 3 / Everyone. Đặt độ tuổi mục tiêu
(Google, Target audience) là **13+** để không rơi vào chính sách Families.

## App Privacy (Apple) / Data safety (Google)

Khớp với `apps/web/public/privacy.html`:

| Dữ liệu | Thu khi | Gắn danh tính | Mục đích |
|---|---|---|---|
| Email, Name | đăng nhập (tuỳ chọn) | Có | App functionality (tài khoản) |
| User ID (mã Apple/Google) | đăng nhập | Có | App functionality |
| Gameplay content (điểm, kỷ lục, danh hiệu) | đăng nhập | Có | App functionality |
| Other user content (tên hiển thị online) | chơi online | Không | App functionality |
| Device ID (mã ngẫu nhiên do app tạo) | chơi online + Google Analytics | Không | Analytics |
| Product interaction (màn đã xem, chức năng đã mở, ván bắt đầu/kết thúc/bỏ ngang, chế độ, cài đặt đã đổi) | luôn (Google Analytics) | Không | Analytics |
| Coarse location (vùng, suy từ IP bởi Google Analytics) | luôn | Không | Analytics |
| Other diagnostic data (phiên bản app, loại máy) | luôn (Google Analytics) | Không | Analytics |

- Có **Google Analytics 4** từ 15.10.2026 (`lib/phan-tich.ts`): tắt Google Signals + quảng cáo,
  không ghép với dữ liệu app/web khác để quảng cáo → theo định nghĩa của Apple vẫn KHÔNG là
  "tracking" → không cần App Tracking Transparency. Bật quảng cáo/Google Signals là phải xét lại.
- **CẦN KHAI LẠI** ở lần nộp kế tiếp: App Privacy (App Store Connect) và Data safety (Play)
  thêm 3 hàng Analytics ở trên — chỉ làm được trên giao diện.
- **Từ 1.8.17 (chuông "có phòng mới")**: máy BẬT chuông gửi lên server mã nhận thông báo
  (APNs/FCM) + ngôn ngữ + múi giờ, không gắn danh tính, tắt chuông là xoá. Apple: mã push KHÔNG
  phải "Device ID" theo định nghĩa của họ — không thêm hàng. Google Data safety: khai "Device or
  other IDs" → App functionality (FCM token). `privacy.html` mục "Playing online" đã thêm đoạn `pv.s2c` (chủ dự án duyệt 19.11.2026, 15 ngôn ngữ). Nộp store lần đầu có chuông: 1.8.27.
- **Từ 1.8.31 (khách trên bảng xếp hạng)**: máy CHƯA đăng nhập gửi mã khách ngẫu nhiên (server chỉ giữ
  băm SHA-256), biệt danh, tổng điểm, số ván/thắng — hiện công khai trên bảng. Đoạn `pv.s2d` (duyệt
  19.11.2026, 15 ngôn ngữ). Khai lại: Play Data safety → "Personal info › Name" (biệt danh) + "App
  activity › Other actions" / "Game progress" (điểm) — App functionality, không chia sẻ. Từ 20.11.2026 "Ẩn tôi khỏi bảng" chỉ ẨN (giữ
  điểm, hiện lại được) và điểm từng tuần được lưu làm lịch sử (`pv.s2d` đã sửa) — khi khai lại Data safety, mục
  "người dùng yêu cầu xoá" của dữ liệu khách đi qua email hỗ trợ, không còn nút xoá trong app. Mã khách ngẫu nhiên nằm chung hàng "Device or other IDs" đã có. Apple App
  Privacy: thêm "Gameplay Content"/"Other User Content" (biệt danh) + "Product Interaction" nếu soát
  thấy thiếu — không gắn danh tính, không tracking.
- **Từ 1.10.134 (Báo lỗi / Góp ý trong menu, build 917)**: người chơi TỰ GỬI (tuỳ chọn) loại / nơi / ô vấn đề, chữ,
  ảnh chụp màn hình, email; app gửi kèm dòng máy, hệ điều hành, màn hình, bản app, ngôn ngữ, lỗi JS gần đây, chất lượng mạng.
  Không tên, không gắn tài khoản, không chia sẻ, giữ ≤ 12 tháng, xoá theo yêu cầu (`pv.bl`, 15 ngôn ngữ, 28.11.2026). Khai:
  **ĐÃ KHAI 28.11.2026** — Apple App Privacy (đã Publish, cấp app): **Customer Support** (App Functionality, LINKED vì thư có
  thể kèm email) + **Other Diagnostic Data** (App Functionality + Analytics, LINKED cùng lý do) — không tracking; Email
  Address giữ như cũ (App Functionality, Linked). Google Data safety (đã LƯU, CHƯA gửi duyệt — gửi lúc này huỷ đợt duyệt
  đang chạy từ 28.11): khai bù luôn phần còn thiếu từ trước — Vị trí ước chừng (GA, bắt buộc, Analytics), Tên + Email +
  Mã người dùng (tuỳ chọn; App functionality + Account management, Email thêm Developer communications), Ảnh (tuỳ chọn,
  App functionality), App interactions (GA, bắt buộc, Analytics), Other user-generated content (tuỳ chọn), Other actions
  (điểm/tiến trình, bắt buộc, App functionality) — không chia sẻ, không xử lý tạm thời, mã hoá khi truyền.
- **Từ 1.11.34 (OpenPanel tự dựng `tk.cozypi.com`, 01.12.2026)**: song song GA, gửi về MÁY CHỦ CỦA MÌNH (bên thứ nhất, không
  chia sẻ, không quảng cáo): mọi sự kiện GA + màn đã xem, nút đã bấm (chữ trên nút, không chữ người dùng gõ), mở/ẩn app, đời
  máy + bản hệ điều hành, vùng gần đúng (IP → quốc gia/thành phố, không lưu IP), và — TRỪ châu Âu — mã người chơi ẩn danh
  (`u<id tài khoản>` / `k<băm khách>` / `m<mã máy>`) + TÊN CÔNG KHAI. Hệ quả: dữ liệu thống kê nay **GẮN DANH TÍNH**.
  **TÌNH TRẠNG 01.12.2026:** Google Play — ĐÃ GỬI DUYỆT (Data safety: thêm Analytics cho Tên + Mã nhận dạng người dùng;
  Mã thiết bị, Chẩn đoán, Tương tác, Vị trí ước chừng vốn đã có Analytics). Apple — CHƯA SỬA ĐƯỢC: App Privacy khoá khi
  có bản đang "In Review" (iOS 1.11.3) — sửa ngay sau khi 1.11.3 duyệt xong; thêm luôn **Coarse Location** (đang THIẾU
  dù GA thu từ 15.10.2026). Bản khai Apple hiện tại: Name/Email/User ID/Gameplay/Customer Support/Other Diagnostic =
  Linked; Device ID/Product Interaction/Crash/Performance = Analytics, NOT linked → đổi sang Linked như dưới.
  **Danh sách sửa (lưu lại để đối chiếu):**
  - Apple App Privacy (App Store Connect → App Privacy → Edit), mỗi loại chọn "Linked to the user", KHÔNG "Used for tracking":
    · **Name** — thêm mục đích **Analytics** (giữ App Functionality).
    · **User ID** — thêm **Analytics**.
    · **Device ID** — Analytics, đổi sang **Linked**.
    · **Product Interaction** — Analytics, đổi sang **Linked**.
    · **Coarse Location** — Analytics, đổi sang **Linked**.
    · **Other Diagnostic Data** — đã Linked; giữ App Functionality + Analytics.
    Xong bấm **Publish** (không cần nộp bản mới).
  - Google Play Data safety (Play Console → App content → Data safety → Edit), mọi loại: Collected, **không** Shared,
    không xử lý tạm thời, mã hoá khi truyền, người dùng yêu cầu xoá được (email hỗ trợ):
    · **Personal info › Name** — thêm mục đích **Analytics** (giữ App functionality, Account management); tuỳ chọn.
    · **Personal info › User IDs** — thêm **Analytics**.
    · **Device or other IDs** — thêm **Analytics**.
    · **App activity › App interactions** — Analytics (đã có), bắt buộc.
    · **App info and performance › Diagnostics** — thêm, **Analytics**, bắt buộc (đời máy, bản hệ điều hành, lỗi JS).
    · **Location › Approximate location** — Analytics (đã có).
    Lưu rồi **gửi duyệt cùng đợt nộp kế tiếp** (gửi riêng lúc đang có đợt duyệt sẽ huỷ đợt đó — xem ghi chú 28.11).
- Dữ liệu mã hoá khi truyền: CÓ. Người dùng xoá được: CÓ (trong app).
