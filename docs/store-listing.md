# Store listing — Flip Match (Lật Thẻ)

Bản chép-dán cho App Store Connect và Google Play Console — 28 ngôn ngữ, ngôn ngữ chính
English (U.S.); App Store có thêm 2 bản địa phương `en-GB` (English (U.K.)) và `es-MX` (Español (México)), Google Play không dùng (30.11.2026). `tools/asc-store.mjs` và `tools/play-store.mjs` đọc thẳng file này. Con số
trong mô tả (105 màn chiến dịch = 75 Lật cặp + 30 Tìm Thẻ, 28 ngôn ngữ, …; bộ hình KHÔNG ghi số — "rất nhiều theme, icon 3D đẹp", chủ dự án 04.11.2026) theo [`ban-do.md`](ban-do.md). Số ký tự đã đếm (giới hạn ghi trong ngoặc);
sửa nội dung thì chạy `python3 tools/dem-ky-tu-store.py` để soát lại.

Đổi luật chơi hay thêm tính năng thì sửa cả file này — cùng lý do với
`RulesDialog.vue` (CLAUDE.md: "Đổi thể thức chơi thì PHẢI cập nhật hướng dẫn").

## Ảnh chụp màn hình

`node tools/chup-store.mjs <url server> <thư mục ra> <en|vi>` chụp 7 cảnh ở khung
iPhone 1290×2796 (màn app chụp ở cỡ iPhone 15 Pro Max 430×932 — 28.11.2026, chủ dự án: ảnh cũ 1320×2868 "hơi dài quá"; App Store nhận ở mục 6,7"/6,9"). Android 1080×1920, máy bên trong vẫn là màn iPhone 15 Pro Max. Server
phải chạy bản build mới (`pnpm node:dev`) vì cảnh phòng online cần API thật.
Kịch bản ở `tools/chup-store-kichban.mjs`; thêm ngôn ngữ = thêm một dòng `NHAN`.
**Google Play cần bộ riêng**: `KHUNG=android node tools/chup-store.mjs …` ra 1080×1920
— Play từ chối ảnh dài hơn 2:1, mà khung iPhone 6.9" là 2,17:1. Play còn bắt buộc
ảnh bìa (feature graphic) 1024×500 — dựng từ `tools/og/og.html` đổi chữ sang tiếng
Anh — và icon 512×512 (`apps/web/public/icon-512.png`).

**Ảnh Play hiện dùng bộ v2** (`KICHBAN=tools/chup-store-v2.mjs`, CI `play-store.yml`): màn thật trong
khung máy + chữ quảng cáo (`tools/anh-store-chu.mjs`). 10 cảnh, Play lấy 8 đầu: chơi · thắng ·
**2 người cùng máy** · chiến dịch · bộ hình · đấu máy · online · danh hiệu (rồi sáng/tối · cỡ bàn chỉ
App Store). Máy phải hiện TRỌN, không cắt đáy (03.11.2026). Tên người trong cảnh 2 người phải NGẮN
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

**Name** (30) — App Store. KHÔNG chữ "Memory": Apple từ chối 1.3.0 (27.10.2026, Guideline 5.2.1 — nhãn hiệu Ravensburger)
```
Flip Match: Matching Card Game
```

**Play title** (30) — Google Play. Cũng KHÔNG "Memory" (đổi lúc lên production 02.11.2026, cho khớp App Store)
```
Flip Match: Matching Card Game
```

**Subtitle** (30) — App Store
```
Find Pairs Online with Friends
```

**Promotional text** (170) — App Store, sửa được bất cứ lúc nào không cần duyệt
```
Play online with up to 4 friends — iPhone and Android at the same table. Or try Find the Card: remember a ring of cards, then tap the match fast. Solo and vs bot too.
```

**Keywords** (100) — App Store, phẩy không cách, KHÔNG lặp từ đã có trong Name
```
memory,brain,test,multiplayer,2 player,party,family,kids,adults,concentration,offline,puzzle
```

**Short description** (80) — Google Play
```
Classic memory game: flip cards, find pairs. Solo, vs bot or online with friends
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
• Campaign — a 105-level journey where every stage has its own twist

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
• 28 languages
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
Chơi online tối đa 4 người, iPhone và Android chung một bàn. Thử thêm Tìm Thẻ: nhớ vòng thẻ rồi chạm thật nhanh vào thẻ giống. Chơi một mình hay đấu máy cũng được.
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
• Chiến dịch — hành trình 105 màn, màn nào cũng có luật riêng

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
• 28 ngôn ngữ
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
Juega online hasta 4 personas, iPhone y Android en la misma mesa. Prueba también Encuentra la carta: memoriza un círculo de cartas y toca la igual. Solo o contra un bot.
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
• Campaña: un viaje de 105 niveles, cada uno con su propio giro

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
• 28 idiomas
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
Jogue online com até 4 pessoas, iPhone e Android na mesma mesa. Experimente também Ache a carta: lembre um círculo de cartas e toque na igual. Sozinho ou contra o bot.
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
• Campanha — uma jornada de 105 fases, cada uma com uma regra diferente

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
• 28 idiomas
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
Jouez en ligne jusqu'à 4, iPhone et Android à la même table. Essayez aussi Trouve la carte : retenez un cercle de cartes et touchez la bonne. Seul ou contre un bot.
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
• Campagne — un parcours de 105 niveaux, chacune avec sa propre surprise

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
• 28 langues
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
Online mit bis zu 4 Spielern – iPhone und Android am selben Tisch. Dazu Karte finden: Kartenkreis merken, dann schnell die gleiche antippen. Auch allein oder gegen Bot.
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
• Kampagne – eine Reise über 105 Level, jede mit eigenem Kniff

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
• 28 Sprachen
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
オンラインで最大4人対戦。iPhoneとAndroidが同じテーブルで遊べます。「カードさがし」では円に並んだカードを覚えて、同じカードをすばやくタップ。ひとりでもCPU対戦でも。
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
• キャンペーン ― ステージごとに違うルールが待つ全105ステージの冒険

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
• 28言語に対応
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
온라인으로 최대 4명이 함께! iPhone과 Android가 한 테이블에서 대결해요. ‘카드 찾기’ 모드: 둥글게 놓인 카드를 외우고 같은 카드를 빠르게 탭. 혼자서, 봇과 대결도 가능해요.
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
• 캠페인 — 스테이지마다 새로운 규칙이 기다리는 105스테이지 여정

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
• 28개 언어 지원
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
在线最多 4 人同桌，iPhone 和 Android 一起玩。还有“找卡片”模式：记住一圈卡牌，再飞快点出相同的那张。也可以单人玩或对战电脑。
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
• 战役 — 105 关的冒险旅程，每一关都有独特玩法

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
• 支持 28 种语言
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
Онлайн до 4 игроков: iPhone и Android за одним столом. А в режиме «Найди карту» запомни круг карточек и быстро найди нужную. Можно и одному, и против бота.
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
• Кампания — путешествие из 105 уровней, и в каждом своя особенность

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
• 28 языков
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
Main online sampai 4 orang, iPhone dan Android di satu meja. Coba juga Cari Kartu: hafalkan lingkaran kartu lalu ketuk yang sama secepatnya. Bisa sendiri atau lawan bot.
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
• Kampanye — petualangan 105 level, tiap tahap punya aturan unik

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
• 28 bahasa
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
เล่นออนไลน์ได้สูงสุด 4 คน iPhone กับ Android เล่นโต๊ะเดียวกันได้ ลองโหมดหาการ์ด จำการ์ดรอบวงแล้วแตะใบที่เหมือนให้เร็วที่สุด เล่นคนเดียวหรือท้าบอทก็ได้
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
• แคมเปญ — การผจญภัย 105 ด่าน แต่ละด่านมีกติกาเฉพาะ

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
• รองรับ 28 ภาษา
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
Gioca online fino a 4 persone, iPhone e Android allo stesso tavolo. Prova Trova la carta: ricorda un cerchio di carte e tocca quella uguale. Da solo o contro il bot.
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
• Campagna: un viaggio di 105 livelli, ognuna con la sua sorpresa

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
• 28 lingue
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
Çevrim içi 4 kişiye kadar oyna, iPhone ve Android aynı masada. Kartı Bul'u da dene: çemberdeki kartları aklında tut, aynısına hızla dokun. Tek başına ya da bota karşı.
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
• Kampanya — her aşamanın kendine özgü bir sürprizi olduğu 105 seviyelik bir yolculuk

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
• 28 dil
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
線上最多 4 人同桌，iPhone 和 Android 一起玩！還有「找卡片」模式：記住一圈卡牌，再飛快點出相同的那張。也能單人玩或對戰電腦。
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
• 闖關模式 — 105 關的冒險旅程，每一關都有獨特玩法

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
• 支援 28 種語言
• 沒有廣告。沒有 App 內購買。

適合誰玩
• 大腦訓練 —— 每天鍛鍊記憶力與專注力
• 孩子、父母和長輩 —— 規則簡單，老少咸宜
• 家庭遊戲時光 —— 全家一起玩的翻牌配對遊戲
```

## English (U.K.)

Chép từ English (U.S.), chính tả Anh-Anh (centre). Chỉ App Store (`en-GB`); Google Play không dùng mục này.

**Name** (30) — App Store. KHÔNG chữ "Memory": Apple từ chối 1.3.0 (27.10.2026, Guideline 5.2.1 — nhãn hiệu Ravensburger)
```
Flip Match: Matching Card Game
```

**Play title** (30) — Google Play. Cũng KHÔNG "Memory" (đổi lúc lên production 02.11.2026, cho khớp App Store)
```
Flip Match: Matching Card Game
```

**Subtitle** (30) — App Store
```
Find Pairs Online with Friends
```

**Promotional text** (170) — App Store, sửa được bất cứ lúc nào không cần duyệt
```
Play online with up to 4 friends — iPhone and Android at the same table. Or try Find the Card: remember a ring of cards, then tap the match fast. Solo and vs bot too.
```

**Keywords** (100) — App Store, phẩy không cách, KHÔNG lặp từ đã có trong Name
```
memory,brain,test,multiplayer,2 player,party,family,kids,adults,concentration,offline,puzzle
```

**Short description** (80) — Google Play
```
Classic memory game: flip cards, find pairs. Solo, vs bot or online with friends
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
• Campaign — a 105-level journey where every stage has its own twist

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
• 28 languages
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
Juega online hasta 4 personas, iPhone y Android en la misma mesa. Prueba también Encuentra la carta: memoriza un círculo de cartas y toca la igual. Solo o contra un bot.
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
• 28 idiomas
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
Speel online met tot 4 vrienden – iPhone en Android aan dezelfde tafel. Of probeer Zoek de kaart: onthoud een kring kaarten en tik snel het paar. Ook solo en tegen bot.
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
• Campagne — een tocht van 105 levels waarin elke etappe een eigen twist heeft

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
• 28 talen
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
Spela online med upp till 4 vänner – iPhone och Android vid samma bord. Eller testa Hitta kortet: minns en ring av kort och tryck snabbt på paret. Även solo och mot bot.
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
• Kampanj — en resa genom 105 nivåer där varje etapp har sin egen twist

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
• 28 språk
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
Graj online z maks. 4 osobami — iPhone i Android przy jednym stole. Albo spróbuj Znajdź kartę: zapamiętaj krąg kart i szybko stuknij parę. Jest też solo i bot.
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
• Kampania — wyprawa przez 105 poziomów, w której każdy etap ma własny haczyk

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
• 28 języków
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
Hraj online až se 4 přáteli – iPhone i Android u jednoho stolu. Nebo zkus Najdi kartu: zapamatuj si kruh karet a rychle klepni na pár. Hraj i sólo a s robotem.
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
• Kampaň – cesta 105 úrovněmi, kde má každá etapa svůj háček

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
• 28 jazyků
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
Joacă online cu până la 4 prieteni — iPhone și Android la aceeași masă. Sau joacă Găsește cartea: reții un cerc de cărți, atingi rapid perechea. Și singur sau cu botul.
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
• Campanie — o călătorie de 105 de niveluri, fiecare etapă cu surpriza ei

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
• 28 limbi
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
Játssz online akár 4 baráttal — iPhone és Android egy asztalnál. Vagy próbáld a Kártyakeresőt: jegyezd meg a kört, és koppints a párra. Egyedül és gép ellen is.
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
• Kampány — 105 pályás kaland, minden szakasznak saját csavarja van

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
• 28 nyelv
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
Παίξε online με έως 4 φίλους — iPhone και Android στο ίδιο τραπέζι. Ή δοκίμασε το «Βρες την κάρτα»: θυμήσου τον κύκλο, πάτα γρήγορα το ταίρι. Και σόλο ή με μποτ.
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
• Καμπάνια — ένα ταξίδι 105 πιστών όπου κάθε στάδιο έχει τη δική του έκπληξη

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
• 28 γλώσσες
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
Грай онлайн до 4 гравців — iPhone і Android за одним столом. Або спробуй «Знайди картку»: запам’ятай коло карток і швидко торкнись пари. Є соло й бот.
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
• Кампанія — подорож на 105 рівнів, де кожен етап має свою родзинку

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
• 28 мов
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
4 دوستوں تک آن لائن کھیلیں — iPhone اور Android ایک ہی میز پر۔ یا کارڈ ڈھونڈیں آزمائیں: کارڈز کا دائرہ یاد کریں، پھر جوڑا تیزی سے ٹیپ کریں۔ اکیلے اور بوٹ سے بھی۔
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
• مہم — 105 لیولز کا سفر جس کے ہر مرحلے کا اپنا انداز ہے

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
• 28 زبانیں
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
4 दोस्तों तक के साथ ऑनलाइन खेलें — iPhone और Android एक ही टेबल पर। या कार्ड ढूँढो आज़माएँ: कार्डों का घेरा याद करें, फिर जल्दी जोड़ी टैप करें। अकेले और बॉट से भी।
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
• कैंपेन — 105 लेवल का सफ़र, जहाँ हर चरण में नया मोड़ है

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
• 28 भाषाएँ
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
Main online dengan hingga 4 kawan — iPhone dan Android di meja sama. Atau cuba Cari Kad: ingat bulatan kad, lalu ketik pasangannya pantas. Ada solo dan lawan bot.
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
• Kempen — perjalanan 105 tahap, setiap peringkat ada kejutan tersendiri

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
• 28 bahasa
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
العب أونلاين مع حتى 4 أصدقاء — iPhone وAndroid على الطاولة نفسها. أو جرّب «ابحث عن البطاقة»: احفظ الحلقة ثم اضغط الشبيهة بسرعة. وفردي وضد الروبوت.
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
• المغامرة — رحلة من 105 مراحل، لكل فصل فيها مفاجأته الخاصة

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
• 28 لغة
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
משחקים אונליין עם עד 4 חברים — iPhone ו־Android ליד אותו שולחן. או "מצאו את הקלף": זוכרים טבעת קלפים ומקישים מהר על התואם. יש גם סולו ונגד בוט.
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
• מסע — מסע של 105 שלבים, ולכל שלב טוויסט משלו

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
• 28 שפות
• בלי פרסומות. בלי רכישות בתוך האפליקציה.

מושלם ל...
• אימון מוח — אימון יומי קצר לזיכרון ולריכוז
• ילדים, הורים, סבים וסבתות — קל ללמוד, כיף בכל גיל
• ערב משחקים משפחתי — משחק התאמת זוגות שכולם יכולים לשחק יחד
```

Số ký tự (đếm bằng script, xem cuối file): xem mục "Đếm".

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
