// MARK: Additional exhibits from the original desktop and console collections
function exhibit(id, name, maker, year, category, url, technology, descriptions) {
  const languages = ['de', 'en', 'th', 'ja', 'ko'];
  const text = Object.fromEntries(languages.map((language, index) => [
    language,
    { description: descriptions[index], technology: Array.isArray(technology) ? technology[index] : technology }
  ]));
  return { id, name, maker, year, category, sources: [{ name: new URL(url).hostname.replace(/^www\./,''),
    url }], text };
}
export const additionalMuseumItems = [
  exhibit('famicom','Famicom / NES','Nintendo',1983,'console','https://www.nintendo.com/en-gb/Hardware/Nintendo-History/Nintendo-History-625945.html',
    ['8-Bit-Konsole mit Spielmodulen','8-bit cartridge console','เครื่องเล่นเกมแบบตลับ 8 บิต','8ビット、カートリッジ式','8비트 카트리지 콘솔'],[
    'In Japan erschien der Family Computer 1983. Für den nordamerikanischen Markt bekam die Konsole ein anderes Gehäuse und den Namen Nintendo Entertainment System. Dort kam sie ab 1985 in den Handel.',
    'Japan’s Family Computer went on sale in 1983. Nintendo redesigned the enclosure for North America and began selling it there in 1985 under the name Nintendo Entertainment System.',
    'Family Computer ออกจำหน่ายในญี่ปุ่นในปี 1983 สำหรับอเมริกาเหนือ Nintendo ออกแบบตัวเครื่องใหม่และเริ่มวางขายในปี 1985 ในชื่อ Nintendo Entertainment System',
    '日本では1983年にファミリーコンピュータが登場した。北米向けには本体のデザインを変え、Nintendo Entertainment Systemという名前で1985年から販売した。',
    '일본에서는 1983년에 패밀리 컴퓨터가 출시되었다. 북미 모델은 본체 디자인을 바꾼 뒤 Nintendo Entertainment System이라는 이름으로 1985년부터 판매했다.'
  ]),
  exhibit('macintosh-plus','Macintosh Plus','Apple',1986,'computer','https://support.apple.com/en-ca/112183','Motorola 68000 · 1 MB RAM · SCSI',[
    'Der Plus sah dem frühen Macintosh ähnlich, ließ sich aber weiter ausbauen. Am externen SCSI-Anschluss fanden etwa Festplatten Platz. Das interne Laufwerk konnte doppelseitige Disketten mit 800 KB lesen.',
    'The Plus resembled the early Macintosh but gave its owner more room to expand. External drives could connect through SCSI, and the internal drive could read double-sided 800 KB floppies.',
    'Macintosh Plus มีรูปลักษณ์คล้ายรุ่นแรก แต่เพิ่มทางเลือกในการขยายระบบ พอร์ต SCSI ใช้ต่อไดรฟ์ภายนอกได้ ส่วนไดรฟ์ในตัวอ่านฟลอปปีดิสก์สองหน้าขนาด 800 KB ได้',
    '初代に似た外観のMacintosh Plusは、拡張性を高めたモデルだ。SCSI端子に外付けドライブを接続でき、内蔵ドライブは両面800 KBのフロッピーディスクを読み込めた。',
    'Macintosh Plus는 초기 모델과 비슷하게 생겼지만 확장성이 좋아졌다. SCSI 단자로 외장 드라이브를 연결할 수 있었고 내장 드라이브는 양면 800 KB 플로피 디스크를 읽었다.'
  ]),
  exhibit('mega-drive','Mega Drive / Genesis','SEGA',1988,'console','https://www.sega.co.jp/en/company/history/index.html',
    ['16-Bit-Konsole mit Spielmodulen','16-bit cartridge console','เครื่องเล่นเกมแบบตลับ 16 บิต','16ビット、カートリッジ式','16비트 카트리지 콘솔'],[
    'Segas 16-Bit-Konsole startete 1988 in Japan als Mega Drive. In Nordamerika erschien dieselbe Plattform unter dem Namen Genesis. Das Spielmodul wurde oben in das Gehäuse eingesetzt.',
    'Sega launched its 16-bit console in Japan in 1988 as the Mega Drive. In North America the same platform was called Genesis. Players inserted cartridges into the top of the case.',
    'Sega เปิดตัวเครื่องเล่นเกม 16 บิตในญี่ปุ่นเมื่อปี 1988 โดยใช้ชื่อ Mega Drive ส่วนในอเมริกาเหนือใช้ชื่อ Genesis ผู้เล่นเสียบตลับเกมลงในช่องด้านบนของเครื่อง',
    'セガは1988年に日本で16ビット機メガドライブを発売した。北米での名前はGenesis。本体上部のスロットにゲームカートリッジを差し込んで遊ぶ。',
    '세가는 1988년에 일본에서 16비트 콘솔 메가 드라이브를 출시했다. 북미에서는 같은 플랫폼을 제네시스라는 이름으로 판매했다. 게임 카트리지는 본체 위에 꽂았다.'
  ]),
  exhibit('playstation','PlayStation','Sony',1994,'console','https://www.playstation.com/en-us/playstation-history/1994-ps-one/','32-bit R3000 · CD-ROM',[
    'Die erste PlayStation erschien 1994 in Japan. Spiele kamen auf CD, Spielstände auf eine herausnehmbare Memory Card. Ridge Racer brachte mit in Echtzeit berechneten Polygonen eine Spielhallen-Rennstrecke ins Wohnzimmer.',
    'The first PlayStation launched in Japan in 1994. Games came on CD and saves lived on a removable memory card. In Ridge Racer, real-time polygons brought an arcade circuit into the living room.',
    'PlayStation รุ่นแรกเปิดตัวในญี่ปุ่นในปี 1994 เกมบรรจุอยู่บนแผ่นซีดี ส่วนข้อมูลการเล่นบันทึกลงการ์ดที่ถอดได้ เกม Ridge Racer ใช้กราฟิกโพลิกอนแบบเรียลไทม์จำลองสนามแข่งจากตู้เกมมาไว้ที่บ้าน',
    '初代PlayStationは1994年に日本で発売された。ソフトはCD、セーブデータは取り外せるメモリーカードに記録する。『リッジレーサー』ではリアルタイムのポリゴンでゲームセンターのコースを家庭に再現した。',
    '초대 PlayStation은 1994년에 일본에서 출시됐다. 게임은 CD로, 저장 데이터는 분리형 메모리 카드로 관리했다. 릿지 레이서는 실시간 폴리곤으로 오락실의 레이싱 코스를 거실에 옮겼다.'
  ]),
  exhibit('nintendo-64','Nintendo 64','Nintendo',1996,'console','https://www.nintendo.com/en-gb/Hardware/Nintendo-History/Nintendo-64/Nintendo-64-625959.html',
    ['Analogstick, vier Controller-Anschlüsse','Analogue stick, four controller ports','ก้านอนาล็อกและช่องต่อคอนโทรลเลอร์ 4 ช่อง','3Dスティック、コントローラ端子4個','아날로그 스틱, 컨트롤러 단자 4개'],[
    'Die Konsole hatte vorne vier Anschlüsse für Controller. Der mittlere Griff des ungewöhnlich geformten Controllers trug einen Analogstick. In Super Mario 64 bestimmte sein Ausschlag, wie schnell Mario lief.',
    'The console had four controller sockets on the front. An analogue stick sat on the middle prong of its unusual controller. In Super Mario 64, how far you tilted it determined Mario’s speed.',
    'ด้านหน้าของเครื่องมีช่องเสียบคอนโทรลเลอร์สี่ช่อง จอยรูปทรงสามด้ามมีก้านอนาล็อกอยู่ตรงด้ามกลาง ใน Super Mario 64 ระยะที่เอียงก้านเป็นตัวกำหนดว่ามาริโอจะเคลื่อนที่เร็วแค่ไหน',
    '本体前面にはコントローラ端子が4個並ぶ。3本のグリップを備えたコントローラは中央に3Dスティックを配置し、『スーパーマリオ64』では傾ける量でマリオの移動速度が変わった。',
    '본체 앞에는 컨트롤러 단자 네 개가 있었다. 손잡이가 세 개인 컨트롤러의 가운데에 아날로그 스틱이 달려 있었다. 슈퍼 마리오 64에서는 스틱을 기울인 정도에 따라 마리오의 속도가 달라졌다.'
  ]),
  exhibit('imac-g3','iMac G3','Apple',1998,'computer','https://support.apple.com/en-il/112281','PowerPC G3 · 233 MHz · 2 × USB',[
    'Beim ersten iMac steckten Bildschirm und Rechner im selben blau-transparenten Gehäuse. Maus und Tastatur wurden über USB angeschlossen. Dazu kamen ein CD-Laufwerk und Ethernet für das lokale Netzwerk.',
    'The first iMac put the screen and computer inside one translucent blue enclosure. Its keyboard and mouse used USB, and the machine included a CD drive and built-in Ethernet for the local network.',
    'iMac รุ่นแรกบรรจุจอภาพและคอมพิวเตอร์ไว้ด้วยกันในตัวเครื่องสีน้ำเงินโปร่งแสง เมาส์และแป้นพิมพ์เชื่อมต่อผ่าน USB พร้อมไดรฟ์ซีดีและพอร์ต Ethernet สำหรับเครือข่ายภายใน',
    '初代iMacは青い半透明の筐体に画面とコンピュータを一体化した。マウスとキーボードはUSB接続で、CDドライブとローカルネットワーク用のEthernet端子も備えていた。',
    '초대 iMac은 푸른 반투명 케이스 하나에 화면과 컴퓨터를 담았다. 마우스와 키보드는 USB로 연결했으며 CD 드라이브와 유선 네트워크용 이더넷 단자도 내장했다.'
  ]),
  exhibit('dreamcast','Dreamcast','SEGA',1998,'console','https://www.sega.jp/history/hard/dreamcast/','GD-ROM · Visual Memory Unit (VMU)',[
    'Der Dreamcast lag bereits ein Modem bei. Zum Speichern steckte man eine Visual Memory Unit in den Controller. Das kleine Display der VMU konnte bei unterstützten Spielen zusätzliche Informationen zeigen.',
    'The Dreamcast included a modem. To save a game, you inserted a Visual Memory Unit into the controller. In compatible titles the VMU’s small screen could also display additional information.',
    'Dreamcast มาพร้อมโมเด็ม ผู้เล่นเสียบหน่วยความจำ Visual Memory Unit เข้ากับคอนโทรลเลอร์เพื่อบันทึกเกม สำหรับเกมที่รองรับ หน้าจอเล็กบน VMU ยังแสดงข้อมูลเสริมได้',
    'ドリームキャストにはモデムが搭載されていた。コントローラにビジュアルメモリを差し込んでゲームを保存する。対応ソフトでは、その小さな液晶に追加情報を表示できた。',
    '드림캐스트에는 모뎀이 들어 있었다. 비주얼 메모리 유닛을 컨트롤러에 꽂아 게임을 저장했으며, 지원하는 게임에서는 작은 액정 화면으로 추가 정보도 볼 수 있었다.'
  ]),
  exhibit('ibook','iBook G3','Apple',1999,'computer','https://www.apple.com/newsroom/2000/01/25PC-Data-Ranks-iBook-Number-One-Portable-in-U-S/','PowerPC G3 · AirPort',[
    'Das erste iBook ließ sich zusammenklappen und an seinem ausziehbaren Griff tragen. Eine optionale AirPort-Karte verband das Notebook mit einem drahtlosen Netzwerk. Die runden Formen und die Farbflächen griffen das Design des iMac auf.',
    'The first iBook folded shut and could be carried by its pull-out handle. An optional AirPort card connected it to a wireless network. Its curves and brightly coloured panels echoed the iMac.',
    'iBook รุ่นแรกพับปิดแล้วถือด้วยหูหิ้วที่ดึงออกได้ การ์ด AirPort ซึ่งเป็นอุปกรณ์เสริมใช้เชื่อมต่อเครือข่ายไร้สาย รูปทรงโค้งและสีสันของเครื่องมีลักษณะร่วมกับ iMac',
    '初代iBookは折り畳むと、引き出し式のハンドルで持ち運べた。オプションのAirPortカードで無線LANに接続でき、丸みのある形や鮮やかな配色にはiMacとの共通点がある。',
    '초대 iBook은 덮개를 닫고 손잡이를 꺼내 들고 다닐 수 있었다. 선택 사양인 AirPort 카드로 무선 네트워크에 연결했으며 곡선과 선명한 색상은 iMac을 닮았다.'
  ]),
  exhibit('g4-cube','Power Mac G4 Cube','Apple',2000,'computer','https://www.apple.com/newsroom/2000/07/19Apple-Introduces-Revolutionary/','PowerPC G4 · FireWire · USB',[
    'Ein transparenter Mantel umgab den würfelförmigen Rechner. Der G4 Cube nutzte natürliche Luftzirkulation zur Kühlung und kam ohne Lüfter aus. Seine Anschlüsse lagen an der Unterseite des herausnehmbaren Rechnereinsatzes.',
    'A clear outer shell surrounded the cube-shaped computer. The G4 Cube used natural airflow for cooling and ran without a fan. Its connection ports were underneath the removable core.',
    'คอมพิวเตอร์ทรงลูกบาศก์อยู่ในปลอกใส G4 Cube ใช้การไหลเวียนอากาศตามธรรมชาติเพื่อระบายความร้อนโดยไม่ใช้พัดลม พอร์ตต่าง ๆ อยู่ใต้แกนเครื่องที่ถอดออกได้',
    '透明な外装の中に立方体のコンピュータを収めた。自然な空気の流れを使う冷却方式で、ファンを必要としない。取り外せる本体ユニットの下面に各種端子が並ぶ。',
    '투명한 외장 안에 정육면체 컴퓨터가 들어 있다. G4 Cube는 자연스러운 공기 흐름으로 열을 식혀 냉각 팬이 필요 없었다. 분리할 수 있는 본체 유닛의 아래쪽에 단자가 모여 있었다.'
  ]),
  exhibit('xbox','Xbox','Microsoft',2001,'console','https://news.microsoft.com/source/2001/11/15/xbox-erupts-on-the-scene/','DVD · Ethernet · HDD',[
    'Microsofts erste Xbox kam 2001 in Nordamerika auf den Markt. Im Gehäuse steckten bereits eine Festplatte und ein Ethernet-Anschluss. Zum Start konnte man mit Halo: Combat Evolved die ringförmige Welt erkunden, die der Serie ihren Namen gab.',
    'Microsoft launched its first Xbox in North America in 2001, with a hard drive and Ethernet built in. One of its launch games, Halo: Combat Evolved, let players explore the ring-shaped world that gave the series its name.',
    'Microsoft เปิดตัว Xbox รุ่นแรกในอเมริกาเหนือในปี 2001 โดยติดตั้งฮาร์ดดิสก์และพอร์ต Ethernet มาในตัว หนึ่งในเกมช่วงเปิดตัวคือ Halo: Combat Evolved ที่ให้ผู้เล่นสำรวจโลกทรงวงแหวนอันเป็นที่มาของชื่อซีรีส์',
    'マイクロソフト初のXboxは2001年に北米で発売され、ハードディスクとEthernet端子を内蔵していた。同時発売の『Halo: Combat Evolved』では、シリーズ名の由来となった環状の世界を探索できた。',
    '마이크로소프트는 2001년 북미에서 첫 Xbox를 출시했다. 하드 디스크와 이더넷 단자를 내장했으며, 출시작 Halo: Combat Evolved에서는 시리즈 이름의 유래가 된 고리 모양의 세계를 탐험할 수 있었다.'
  ]),
  exhibit('ipod-mini','iPod mini','Apple',2004,'music','https://www.apple.com/newsroom/2004/01/06Apple-Introduces-iPod-mini/','4 GB · Click Wheel',[
    'Der iPod mini steckte in einem farbig eloxierten Aluminiumgehäuse. Sein Click Wheel vereinte die berührungsempfindliche Navigation und die Wiedergabetasten auf einem Ring. Die erste Generation nutzte eine kleine 4-GB-Festplatte.',
    'The iPod mini came in a coloured anodised aluminium body. The Click Wheel combined touch navigation and playback buttons in one ring. The first generation used a miniature 4 GB hard drive.',
    'iPod mini ใช้ตัวเครื่องอะลูมิเนียมชุบสี วงล้อ Click Wheel รวมการเลื่อนด้วยการสัมผัสและปุ่มควบคุมเพลงไว้ด้วยกัน รุ่นแรกเก็บเพลงบนฮาร์ดดิสก์ขนาดเล็กความจุ 4 GB',
    'アルマイト仕上げのカラー筐体を採用した小型iPod。クリックホイールのリングには、タッチ操作と再生ボタンをまとめていた。初代は4 GBの小型ハードディスクを内蔵した。',
    'iPod mini는 색을 입힌 산화 피막 알루미늄 케이스를 사용했다. 클릭 휠 하나에 터치 탐색과 재생 버튼을 함께 넣었다. 초대 모델은 4 GB 소형 하드 디스크를 썼다.'
  ]),
  exhibit('ipod-nano','iPod nano','Apple',2005,'music','https://www.apple.com/newsroom/2005/09/07Apple-Introduces-iPod-nano/','2 GB / 4 GB · Click Wheel',[
    'Beim ersten nano speicherte Apple Musik auf Flashspeicher. Dadurch passten Click Wheel und Farbdisplay in ein schmales Gehäuse. Auf dem Display ließen sich neben der Musiksammlung auch Fotos ansehen.',
    'The original nano stored its music in flash memory. This let Apple fit a Click Wheel and a colour display into a slim enclosure. The display could show photos as well as the music library.',
    'iPod nano รุ่นแรกเก็บเพลงในหน่วยความจำแฟลช จึงใส่ทั้ง Click Wheel และจอสีลงในตัวเครื่องบางได้ นอกจากรายการเพลงแล้ว ผู้ใช้ยังดูภาพถ่ายบนจอได้ด้วย',
    '初代nanoは音楽の保存にフラッシュメモリを使用した。薄い筐体にクリックホイールとカラー画面を収め、曲を選ぶだけでなく写真も表示できた。',
    '초대 nano는 플래시 메모리에 음악을 저장했다. 덕분에 얇은 케이스에 클릭 휠과 컬러 화면을 담았으며, 음악 목록뿐 아니라 사진도 볼 수 있었다.'
  ]),
  exhibit('macbook-pro','MacBook Pro','Apple',2006,'computer','https://www.apple.com/newsroom/2006/01/10Apple-Introduces-MacBook-Pro/','Intel Core Duo · iSight · MagSafe',[
    'Mit dem ersten MacBook Pro wechselte Apples Profi-Notebook auf einen Intel-Prozessor. Eine iSight-Kamera saß im Displayrahmen. Wenn jemand am Ladekabel hängen blieb, konnte sich der magnetische MagSafe-Stecker lösen.',
    'Apple’s first MacBook Pro brought an Intel processor to its professional notebook. An iSight camera was built into the screen bezel. The magnetic MagSafe power connector could release if someone tripped over the cable.',
    'MacBook Pro รุ่นแรกเป็นโน้ตบุ๊กระดับมืออาชีพของ Apple ที่เปลี่ยนมาใช้ชิป Intel มีกล้อง iSight ที่ขอบหน้าจอและหัวชาร์จแม่เหล็ก MagSafe ซึ่งหลุดออกได้เมื่อมีคนสะดุดสาย',
    '初代MacBook Proで、Appleのプロ向けノートはIntelプロセッサに移行した。画面の縁にiSightカメラを内蔵。電源ケーブルに足を引っかけた際には、磁石式のMagSafeコネクタが外れる仕組みだ。',
    '첫 MacBook Pro부터 애플의 전문가용 노트북에 인텔 프로세서가 들어갔다. 화면 테두리에 iSight 카메라가 있고, 전원선에 발이 걸리면 자석식 MagSafe 단자가 빠질 수 있었다.'
  ]),
  exhibit('macbook-air','MacBook Air','Apple',2008,'computer','https://www.apple.com/newsroom/2008/01/15Apple-Introduces-MacBook-Air-The-Worlds-Thinnest-Notebook/','Intel Core 2 Duo · 13.3″ · 802.11n',[
    'Das erste MacBook Air hatte ein keilförmiges Gehäuse und ein großes Trackpad für Gesten mit mehreren Fingern. Ein optisches Laufwerk war nicht eingebaut. Über Remote Disc ließ sich ein freigegebenes Laufwerk eines anderen Rechners nutzen.',
    'The first MacBook Air had a wedge-shaped body and a large trackpad for multi-finger gestures. It omitted a built-in optical drive. Remote Disc let it use a drive shared by another computer.',
    'MacBook Air รุ่นแรกมีตัวเครื่องทรงลิ่มและแทร็คแพดขนาดใหญ่ที่รองรับหลายนิ้ว ตัวเครื่องไม่มีไดรฟ์แผ่นดิสก์ในตัว แต่ Remote Disc ช่วยให้ใช้ไดรฟ์ที่แชร์จากคอมพิวเตอร์เครื่องอื่นได้',
    '初代MacBook Airはくさび形の筐体に、複数の指で操作できる大きなトラックパッドを搭載した。光学式ドライブは内蔵せず、Remote Discで別のコンピュータのドライブを共有できた。',
    '초대 MacBook Air는 쐐기 모양의 본체와 여러 손가락 제스처를 지원하는 큰 트랙패드를 갖췄다. 광학 드라이브는 없었으며 Remote Disc를 통해 다른 컴퓨터가 공유한 드라이브를 사용할 수 있었다.'
  ]),
  exhibit('ipad','iPad','Apple',2010,'tablet','https://www.apple.com/uk/newsroom/2010/01/27Apple-Launches-iPad/','Apple A4 · 9.7″ Multi-Touch',[
    'Das erste iPad vergrößerte die mit den Fingern bedienbare Oberfläche auf 9,7 Zoll. Eine Webseite, eine Buchseite oder eine Landkarte konnten so deutlich mehr Platz einnehmen als auf einem Telefon. Im Gerät arbeitete Apples A4-Chip.',
    'The original iPad gave finger-operated apps a 9.7-inch display. A web page, a page of a book or a map could occupy much more space than on a phone. Apple’s A4 chip powered the tablet.',
    'iPad รุ่นแรกขยายพื้นที่ใช้งานแอปแบบสัมผัสเป็น 9.7 นิ้ว หน้าเว็บ หน้าหนังสือ หรือแผนที่จึงแสดงได้กว้างกว่าโทรศัพท์ ภายในใช้ชิป A4 ของ Apple',
    '初代iPadは指で操作するアプリに9.7インチの画面を用意した。ウェブページも本の1ページも地図も、電話より広く表示できる。内部にはAppleのA4チップを搭載した。',
    '초대 iPad는 손가락으로 조작하는 앱을 위한 9.7인치 화면을 갖췄다. 웹페이지와 책, 지도를 휴대전화보다 넓게 볼 수 있었으며 내부에는 애플의 A4 칩을 탑재했다.'
  ]),
  exhibit('iphone-4','iPhone 4','Apple',2010,'phone','https://www.apple.com/newsroom/2010/06/07Apple-Presents-iPhone-4/','Apple A4 · Retina · FaceTime',[
    'Beim iPhone 4 fasste ein Edelstahlband die Vorder- und Rückseite aus Glas ein. Das Retina-Display stellte kleine Schrift besonders fein dar. Mit der Frontkamera ließ sich das Gegenüber bei einem FaceTime-Anruf ansehen.',
    'On iPhone 4, a stainless steel band joined the glass front and back. The Retina display rendered small type with finer detail. Its front camera let people see each other during a FaceTime call.',
    'iPhone 4 ใช้กรอบสเตนเลสเชื่อมด้านหน้าและด้านหลังที่เป็นกระจก จอ Retina แสดงตัวอักษรเล็กได้ละเอียดขึ้น และกล้องหน้าช่วยให้คู่สนทนามองเห็นกันระหว่างใช้ FaceTime',
    'iPhone 4はガラスの前面と背面をステンレスのフレームでつないだ。Retinaディスプレイは小さな文字を精細に表示し、前面カメラを使うFaceTimeでは相手の顔を見ながら話せた。',
    'iPhone 4는 앞뒤 유리판을 스테인리스 스틸 테두리로 연결했다. 레티나 화면은 작은 글자를 더 선명하게 표시했고 전면 카메라로 FaceTime 영상 통화를 할 수 있었다.'
  ]),
  exhibit('iphone-5','iPhone 5','Apple',2012,'phone','https://www.apple.com/newsroom/2012/09/12Apple-Introduces-iPhone-5/','Apple A6 · 4″ Retina · LTE · Lightning',[
    'Das Display des iPhone 5 wuchs in der Höhe. Damit passte eine zusätzliche Reihe von Apps auf den Home-Bildschirm. Am unteren Rand ersetzte der kleinere, beidseitig einsteckbare Lightning-Stecker den alten 30-poligen Anschluss.',
    'The iPhone 5 display grew taller, leaving room for an extra row of apps on the Home Screen. At the bottom, the smaller reversible Lightning plug replaced the previous 30-pin connector.',
    'หน้าจอของ iPhone 5 ยาวขึ้น ทำให้วางไอคอนแอปบนหน้าจอโฮมได้เพิ่มอีกหนึ่งแถว ด้านล่างเปลี่ยนจากขั้วต่อ 30 พินเป็น Lightning ที่เล็กกว่าและเสียบได้ทั้งสองด้าน',
    'iPhone 5は画面が縦に長くなり、ホーム画面にアプリをもう1段並べられた。底面の30ピンコネクタは、上下どちらの向きでも差し込める小さなLightning端子に代わった。',
    'iPhone 5는 화면이 세로로 길어져 홈 화면에 앱을 한 줄 더 배치할 수 있었다. 하단의 30핀 단자는 어느 방향으로도 꽂을 수 있는 작은 라이트닝 단자로 바뀌었다.'
  ]),
  exhibit('apple-watch','Apple Watch','Apple',2015,'wearable','https://www.apple.com/pl/newsroom/2015/03/09Apple-Watch-Available-in-Nine-Countries-on-April-24/','Digital Crown · Taptic Engine',[
    'Die erste Apple Watch ließ sich mit der Digital Crown bedienen, ohne den kleinen Bildschirm mit dem Finger zu verdecken. Am Handgelenk machten kurze Impulse auf Mitteilungen aufmerksam. Sensoren unterstützten die Erfassung von Bewegung und Herzfrequenz.',
    'The first Apple Watch used the Digital Crown to scroll without covering the small screen. Taps on the wrist signalled notifications. Sensors tracked movement and heart rate.',
    'Apple Watch รุ่นแรกใช้ Digital Crown เพื่อเลื่อนดูข้อมูลโดยไม่ต้องใช้นิ้วบังจอเล็ก ตัวเรือนจะสะกิดข้อมือเมื่อมีการแจ้งเตือน พร้อมเซ็นเซอร์ติดตามการเคลื่อนไหวและอัตราการเต้นของหัวใจ',
    '初代Apple WatchはDigital Crownを回すことで、小さな画面を指で覆わずにスクロールできた。通知は手首への軽い振動で伝え、センサーで体の動きや心拍数も記録できた。',
    '초대 Apple Watch는 디지털 크라운을 돌려 작은 화면을 가리지 않고 스크롤할 수 있었다. 손목을 가볍게 두드리는 느낌으로 알림을 전했으며 센서로 움직임과 심박수를 측정했다.'
  ]),
  exhibit('airpods','AirPods','Apple',2016,'audio','https://www.apple.com/uk/newsroom/2016/09/07Apple-Reinvents-the-Wireless-Headphone-with-AirPods/','Apple W1 · Bluetooth',[
    'Die ersten AirPods lagen zum Laden in einem kleinen Etui mit eigenem Akku. Der W1-Chip unterstützte die Kopplung. Sensoren erkannten, wenn man einen Hörer aus dem Ohr nahm, und konnten die Wiedergabe dann anhalten.',
    'The original AirPods charged in a pocket case with its own battery. The W1 chip handled pairing. Sensors detected when an earbud was removed and could pause playback.',
    'AirPods รุ่นแรกชาร์จในกล่องพกพาที่มีแบตเตอรี่ของตัวเอง ชิป W1 ช่วยในการจับคู่ และเซ็นเซอร์จะตรวจจับเมื่อถอดหูฟังออกจากหูเพื่อหยุดเล่นเพลง',
    '初代AirPodsはバッテリーを備えた小型ケースに収めて充電した。W1チップがペアリングを担い、イヤホンを耳から外すとセンサーが検知して再生を一時停止できた。',
    '초대 AirPods는 배터리가 내장된 휴대용 케이스에서 충전했다. W1 칩이 페어링을 맡았으며 이어버드를 귀에서 빼면 센서가 이를 감지해 재생을 멈출 수 있었다.'
  ]),
  exhibit('iphone-x','iPhone X','Apple',2017,'phone','https://www.apple.com/newsroom/2017/09/the-future-is-here-iphone-x/','A11 Bionic · OLED · TrueDepth',[
    'Das OLED-Display des iPhone X nahm fast die gesamte Vorderseite ein. Eine Wischgeste führte zum Home-Bildschirm. Im Ausschnitt oben saß das TrueDepth-System, mit dem Face ID das Gesicht dreidimensional erfasste.',
    'The iPhone X OLED display filled most of the front. A swipe brought you back to the Home Screen. The cutout at the top housed the TrueDepth system, which mapped the face in three dimensions for Face ID.',
    'จอ OLED ของ iPhone X ครอบคลุมพื้นที่เกือบทั้งหมดด้านหน้า ผู้ใช้ปัดเพื่อกลับหน้าจอโฮม รอยบากด้านบนบรรจุระบบ TrueDepth ที่สร้างแผนที่ใบหน้าสามมิติสำหรับ Face ID',
    'iPhone Xは前面の大部分をOLEDディスプレイが占め、スワイプでホーム画面に戻る操作を採用した。上部の切り欠きには顔を立体的に捉えてFace IDに使うTrueDepthシステムを収めた。',
    'iPhone X는 전면 대부분이 OLED 화면이었다. 위로 쓸어 홈 화면에 돌아갈 수 있었고, 상단 홈에는 Face ID를 위해 얼굴의 입체 형태를 읽는 TrueDepth 시스템이 자리 잡았다.'
  ]),
  exhibit('macbook-air-m1','MacBook Air M1','Apple',2020,'computer','https://www.apple.com/newsroom/2020/11/introducing-the-next-generation-of-mac/','Apple M1 · CPU/GPU · Neural Engine',[
    'Im MacBook Air von 2020 vereinte Apples M1 unter anderem CPU, Grafik und Neural Engine auf einem Chip. Den Arbeitsspeicher konnten mehrere dieser Einheiten gemeinsam nutzen. Das leichte Notebook kühlte ohne Lüfter.',
    'Apple’s M1 in the 2020 MacBook Air combined the CPU, graphics and Neural Engine on one chip. Several parts of the chip could access the same memory. The lightweight notebook operated without a cooling fan.',
    'MacBook Air ปี 2020 ใช้ชิป M1 ของ Apple ซึ่งรวม CPU กราฟิก และ Neural Engine ไว้ด้วยกัน ส่วนต่าง ๆ ของชิปใช้หน่วยความจำร่วมกันได้ และโน้ตบุ๊กระบายความร้อนโดยไม่ต้องใช้พัดลม',
    '2020年のMacBook Airに搭載したM1は、CPU、GPU、Neural Engineなどを1つのチップに集約した。複数の処理回路が同じメモリにアクセスでき、冷却用ファンも不要だった。',
    '2020년 MacBook Air의 M1은 CPU와 그래픽, 뉴럴 엔진 등을 한 칩에 담았다. 여러 처리 장치가 같은 메모리를 쓸 수 있었으며 노트북은 냉각 팬 없이 작동했다.'
  ]),
  exhibit('playstation-5','PlayStation 5','Sony',2020,'console','https://www.playstation.com/en-us/playstation-history/2020-ps5-ps-vr2/','SSD · DualSense · 3D Audio',[
    'Die PS5 lädt Spieldaten von einer internen SSD. Ihr DualSense-Controller kann in unterstützten Spielen Oberflächen über Vibrationen spürbar machen. Adaptive Trigger verändern den Widerstand, etwa beim Spannen eines virtuellen Bogens.',
    'The PS5 reads game data from an internal SSD. Its DualSense controller can suggest the feel of surfaces through vibration in supported games. Adaptive triggers can change resistance, for example when drawing a virtual bow.',
    'PS5 โหลดข้อมูลเกมจาก SSD ภายใน คอนโทรลเลอร์ DualSense ใช้แรงสั่นเพื่อจำลองสัมผัสของพื้นผิวในเกมที่รองรับ ทริกเกอร์แบบปรับได้เปลี่ยนแรงต้าน เช่น เมื่อผู้เล่นง้างคันธนูในเกม',
    'PS5は内蔵SSDからゲームデータを読み込む。対応ソフトではDualSenseの振動で地面の感触などを表現でき、弓を引く場面ではアダプティブトリガーが指にかかる抵抗を変える。',
    'PS5는 내장 SSD에서 게임 데이터를 읽는다. 지원하는 게임에서는 듀얼센스의 진동으로 바닥의 질감을 표현하고, 가상의 활을 당길 때 적응형 트리거의 저항을 바꿀 수 있다.'
  ]),
  exhibit('airtag','AirTag','Apple',2021,'accessory','https://www.apple.com/newsroom/2021/04/apple-introduces-airtag/','Bluetooth LE · U1 · NFC · CR2032',[
    'Ein AirTag kann zum Beispiel am Schlüsselbund hängen. Nahe Apple-Geräte helfen über das Wo-ist-Netzwerk, seinen Standort zu melden. Ein kompatibles iPhone mit Ultrabreitband kann bei der Suche in der Nähe auch Richtung und Entfernung anzeigen.',
    'An AirTag can be attached to a set of keys. Nearby Apple devices help report its location through the Find My network. A compatible Ultra Wideband iPhone can also guide a nearby search by showing direction and distance.',
    'AirTag ใช้ติดกับสิ่งของอย่างพวงกุญแจ อุปกรณ์ Apple ที่อยู่ใกล้ช่วยรายงานตำแหน่งผ่านเครือข่ายค้นหาของฉัน ส่วน iPhone ที่รองรับอัลตร้าไวด์แบนด์สามารถแสดงทิศทางและระยะเมื่อค้นหาใกล้ ๆ ได้',
    'AirTagは鍵などの持ち物に取り付けて使う。近くのApple製デバイスが「探す」ネットワークを通じて位置の通知を助ける。近距離では超広帯域無線に対応するiPhoneに距離と方向を表示できる。',
    'AirTag는 열쇠고리 같은 물건에 달아 쓴다. 근처의 애플 기기가 나의 찾기 네트워크를 통해 위치 확인을 돕는다. 초광대역을 지원하는 iPhone에서는 가까이 있는 AirTag까지의 거리와 방향도 볼 수 있다.'
  ]),
  exhibit('vision-pro','Apple Vision Pro','Apple',2024,'spatial','https://www.apple.com/newsroom/2024/01/apple-vision-pro-available-in-the-us-on-february-2/','visionOS · Apple M2 + R1 · micro-OLED',[
    'Die erste Vision Pro kam im Februar 2024 in den USA in den Handel. Fenster erschienen im Blickfeld und ließen sich im Raum anordnen. Der Blick wählte ein Bedienelement an, eine Geste mit den Fingern bestätigte die Auswahl.',
    'The first Vision Pro went on sale in the US in February 2024. Windows appeared in the wearer’s field of view and could be arranged in space. Looking at a control targeted it, and a finger gesture confirmed the selection.',
    'Vision Pro รุ่นแรกเริ่มวางจำหน่ายในสหรัฐฯ เมื่อเดือนกุมภาพันธ์ 2024 หน้าต่างแอปปรากฏในมุมมองของผู้สวมใส่และจัดวางในพื้นที่รอบตัวได้ ผู้ใช้มองที่ตัวควบคุมแล้วใช้นิ้วยืนยันการเลือก',
    '初代Vision Proは2024年2月に米国で発売された。視界に現れるウインドウは空間内に配置できる。操作したい項目を視線で捉え、指のジェスチャーで選択を確定する。',
    '초대 Vision Pro는 2024년 2월 미국에서 판매를 시작했다. 눈앞에 펼쳐진 앱 창을 공간에 배치할 수 있었고, 조작할 항목을 바라본 뒤 손가락 제스처로 선택했다.'
  ])
];
