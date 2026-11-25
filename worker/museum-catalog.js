import { additionalMuseumItems } from './museum-additional.js';

// MARK: Public museum catalogue
// Each description is specific to the model sold in the stated year.
export const museumCatalog = [
  {
    id: 'macintosh', name: 'Macintosh 128K', maker: 'Apple', year: 1984, category: 'computer',
    sources: [
      { name: 'Apple Support', url: 'https://support.apple.com/en-gu/112190' },
      { name: 'Computer History Museum', url: 'https://www.computerhistory.org/timeline/1984/' }
    ],
    text: {
      de: { description: 'Im ursprünglichen Macintosh saßen Rechner, Bildschirm und Diskettenlaufwerk in einem kompakten Gehäuse. Mit der Maus konnte man in MacPaint zeichnen oder in MacWrite schon beim Schreiben sehen, wie die gedruckte Seite aussehen würde. 128 Kilobyte Arbeitsspeicher mussten für das System, das Programm und das eigene Dokument reichen.', technology: 'Motorola 68000 mit 8 MHz, 128 KB RAM, 400-KB-Diskettenlaufwerk' },
      en: { description: 'The original Macintosh housed its computer, screen and floppy drive in one compact case. Its mouse let you draw in MacPaint or see the layout of a printed page as you typed in MacWrite. The system, the application and your document all had to fit into 128 kilobytes of memory.', technology: '8 MHz Motorola 68000, 128 KB of RAM, 400 KB floppy drive' },
      th: { description: 'Macintosh รุ่นแรกบรรจุคอมพิวเตอร์ จอภาพ และไดรฟ์ฟลอปปีดิสก์ไว้ในเครื่องเดียว ผู้ใช้ใช้เมาส์วาดภาพใน MacPaint หรือดูเค้าโครงหน้ากระดาษระหว่างพิมพ์ใน MacWrite ได้ ทั้งระบบ โปรแกรม และเอกสารที่กำลังทำงานต้องใช้หน่วยความจำ 128 กิโลไบต์ร่วมกัน', technology: 'Motorola 68000 ความเร็ว 8 MHz, RAM 128 KB, ไดรฟ์ฟลอปปีดิสก์ 400 KB' },
      ja: { description: '初代Macintoshは、コンピュータ本体と画面、フロッピーディスクドライブを小さな筐体に収めた。マウスを使ってMacPaintで絵を描けたほか、MacWriteでは印刷時のレイアウトを画面で確かめながら文章を入力できた。システムもアプリも開いている文書も、128キロバイトのメモリを分け合っていた。', technology: 'Motorola 68000（8 MHz）、メモリ128 KB、400 KBフロッピーディスクドライブ' },
      ko: { description: '초대 Macintosh는 컴퓨터 본체와 화면, 플로피 디스크 드라이브를 한 몸체에 담았다. 마우스로 MacPaint에서 그림을 그릴 수 있었고, MacWrite에서는 글을 쓰는 동안 인쇄될 지면의 모습을 확인할 수 있었다. 시스템과 프로그램, 작업 중인 문서가 128킬로바이트의 메모리를 나눠 썼다.', technology: '8 MHz Motorola 68000, RAM 128 KB, 400 KB 플로피 디스크 드라이브' }
    }
  },
  {
    id: 'game-boy', name: 'Game Boy', maker: 'Nintendo', year: 1989, category: 'handheld',
    sources: [
      { name: 'Nintendo', url: 'https://www.nintendo.com/en-gb/Hardware/Nintendo-History/Game-Boy/Game-Boy-627031.html' },
      { name: 'Nintendo Support', url: 'https://www.nintendo.com/en-gb/Hardware/Nintendo-History/Game-Boy/Accessories/Accessories-637784.html' }
    ],
    text: {
      de: { description: 'Vier AA-Batterien reichten aus, um Tetris oder Super Mario Land auf dem grauen Handheld mitzunehmen. Auf seinem Display entstanden Figuren und Landschaften aus nur vier Helligkeitsstufen. Über ein Link-Kabel konnten zwei Spieler ihre Geräte verbinden, wenn das Spiel den gemeinsamen Modus unterstützte.', technology: 'LCD mit 160 × 144 Pixeln und vier Graustufen, austauschbare Spielmodule' },
      en: { description: 'Four AA batteries let players take Tetris or Super Mario Land along on this grey handheld. On its small display, characters and scenery had to be drawn in just four shades. A link cable connected two Game Boys so that players could play together in games that supported it.', technology: '160 × 144 pixel LCD with four shades of grey, interchangeable cartridges' },
      th: { description: 'ด้วยถ่าน AA สี่ก้อน ผู้เล่นก็พก Tetris หรือ Super Mario Land ไปเล่นบนเครื่องสีเทานี้ได้ ตัวละครและฉากต่าง ๆ บนจอเล็กสร้างจากระดับความสว่างเพียงสี่ระดับ สำหรับเกมที่รองรับ ผู้เล่นสองคนสามารถต่อ Game Boy เข้าหากันด้วยสายลิงก์เพื่อเล่นด้วยกัน', technology: 'จอ LCD 160 × 144 พิกเซล แสดงระดับสีเทา 4 ระดับ ใช้ตลับเกมแบบถอดเปลี่ยนได้' },
      ja: { description: '単3形乾電池4本を入れれば、灰色のゲームボーイで『テトリス』や『スーパーマリオランド』を外に持ち出せた。小さな画面に映るキャラクターも風景も、わずか4段階の明暗で描かれている。対応するソフトでは、2台を通信ケーブルでつないで一緒に遊べた。', technology: '160 × 144ピクセルの4階調液晶、交換式カートリッジ' },
      ko: { description: 'AA 건전지 네 개를 넣으면 이 회색 휴대용 게임기로 밖에서도 테트리스나 슈퍼 마리오 랜드를 즐길 수 있었다. 작은 화면의 캐릭터와 풍경은 네 단계의 명암만으로 표현했다. 통신 케이블로 두 기기를 연결하면 지원하는 게임에서 두 사람이 함께 플레이할 수 있었다.', technology: '160 × 144픽셀 4단계 명암 LCD, 교체식 게임 카트리지' }
    }
  },
  {
    id: 'ipod', name: 'iPod', maker: 'Apple', year: 2001, category: 'music',
    sources: [
      { name: 'Apple', url: 'https://www.apple.com/newsroom/2001/10/23Apple-Presents-iPod/' },
      { name: 'Apple Support', url: 'https://support.apple.com/en-us/103823' }
    ],
    text: {
      de: { description: 'Beim ersten iPod drehte sich unter dem Daumen tatsächlich ein Rad. Damit ließ sich auch eine lange Titelliste auf dem kleinen Display durchblättern. Wer den iPod per FireWire mit einem Mac verband, konnte in einem Zug den Akku laden und die Musik aus iTunes auf die eingebaute Festplatte übertragen.', technology: '5-GB-Festplatte, mechanisches Scrollrad, FireWire' },
      en: { description: 'On the first iPod, the wheel under your thumb physically turned. It let you browse a long list of tracks on a small screen. Connecting the player to a Mac with a FireWire cable both charged its battery and transferred music from iTunes to its internal hard drive.', technology: '5 GB hard drive, mechanical scroll wheel, FireWire' },
      th: { description: 'วงล้อใต้นิ้วโป้งของ iPod รุ่นแรกหมุนได้จริง ผู้ฟังจึงเลื่อนผ่านรายชื่อเพลงยาว ๆ บนจอขนาดเล็กได้ เมื่อต่อเครื่องเล่นเข้ากับ Mac ด้วยสาย FireWire สายเส้นเดียวจะชาร์จแบตเตอรี่และโอนเพลงจาก iTunes ลงฮาร์ดดิสก์ในตัวได้พร้อมกัน', technology: 'ฮาร์ดดิสก์ 5 GB, วงล้อเลื่อนแบบกลไก, FireWire' },
      ja: { description: '初代iPodでは、親指の下でホイールそのものが回転した。小さな画面でも、長い曲のリストを快適にたどれる仕組みだった。FireWireケーブルでMacにつなぐと、バッテリーを充電しながらiTunesの音楽を内蔵ハードディスクに転送できた。', technology: '5 GBハードディスク、機械式スクロールホイール、FireWire' },
      ko: { description: '초대 iPod는 엄지손가락 아래에서 휠 자체가 실제로 돌아갔다. 덕분에 작은 화면에서도 긴 곡 목록을 빠르게 훑을 수 있었다. FireWire 케이블로 Mac에 연결하면 배터리를 충전하는 동시에 iTunes의 음악을 내장 하드 디스크로 옮길 수 있었다.', technology: '5 GB 하드 디스크, 기계식 스크롤 휠, FireWire' }
    }
  },
  {
    id: 'wii', name: 'Nintendo Wii', maker: 'Nintendo', year: 2006, category: 'console',
    sources: [
      { name: 'Nintendo', url: 'https://www.nintendo.co.jp/wii/console/index.html' },
      { name: 'Wii Sports · Nintendo', url: 'https://www.nintendo.com/en-gb/Games/Wii/Wii-Sports-283971.html' }
    ],
    text: {
      de: { description: 'Beim Tennis in Wii Sports wurde die Wii-Fernbedienung zum Schläger. Richtung und Tempo des Schwungs beeinflussten den Schlag auf dem Fernseher. Beim Boxen kam der Nunchuk in die zweite Hand. Die ursprüngliche weiße Wii hatte außerdem Anschlüsse für GameCube-Controller und konnte die kleineren GameCube-Discs lesen.', technology: 'Wii-Fernbedienung, Sensorleiste, Laufwerk für Wii- und GameCube-Discs' },
      en: { description: 'In Wii Sports tennis, the Wii Remote became your racket. The direction and speed of your swing shaped the shot on the TV. For boxing, you held a Nunchuk in your other hand. The original white Wii also had GameCube controller ports and a drive that could read the smaller GameCube discs.', technology: 'Wii Remote, Sensor Bar, drive for Wii and GameCube discs' },
      th: { description: 'ในเทนนิสของ Wii Sports ผู้เล่นใช้ Wii Remote แทนไม้เทนนิส ทิศทางและความเร็วของการเหวี่ยงมีผลต่อลูกที่ตีบนจอทีวี ส่วนกีฬาชกมวยจะถือ Nunchuk ไว้ในมืออีกข้าง เครื่อง Wii สีขาวรุ่นแรกยังมีช่องเสียบคอนโทรลเลอร์ของ GameCube และอ่านแผ่น GameCube ที่เล็กกว่าแผ่น Wii ได้ด้วย', technology: 'Wii Remote, แถบเซ็นเซอร์, ไดรฟ์ที่อ่านแผ่น Wii และ GameCube ได้' },
      ja: { description: '『Wii Sports』のテニスでは、Wiiリモコンがラケットになった。振る方向と速さがテレビの中の打球に反映される。ボクシングでは、もう片方の手にヌンチャクを握った。白い初期型Wiiにはゲームキューブのコントローラ端子もあり、小さなゲームキューブ用ディスクも読み込めた。', technology: 'Wiiリモコン、センサーバー、Wii・ゲームキューブ用ディスク対応ドライブ' },
      ko: { description: 'Wii Sports의 테니스에서는 Wii 리모컨이 라켓이 되었다. 휘두르는 방향과 속도에 따라 TV 화면 속 타구가 달라졌다. 복싱에서는 다른 손에 눈차크를 쥐었다. 초기 흰색 Wii에는 게임큐브 컨트롤러 단자도 있었으며 크기가 작은 게임큐브 디스크도 읽을 수 있었다.', technology: 'Wii 리모컨, 센서 바, Wii 및 게임큐브 디스크 드라이브' }
    }
  },
  {
    id: 'iphone', name: 'iPhone', maker: 'Apple', year: 2007, category: 'phone',
    sources: [
      { name: 'Apple', url: 'https://www.apple.com/newsroom/2007/01/09Apple-Reinvents-the-Phone-with-iPhone/' },
      { name: 'Apple Newsroom', url: 'https://www.apple.com/newsroom/2007/06/28iPhone-Premieres-This-Friday-Night-at-Apple-Retail-Stores/' }
    ],
    text: {
      de: { description: 'Beim ersten iPhone erschien die Tastatur dort, wo man sie brauchte, direkt auf dem Bildschirm. Im Browser konnte man einen Ausschnitt der Webseite mit zwei Fingern vergrößern. Dasselbe Gerät spielte die Musiksammlung ab, machte Fotos mit einer Zwei-Megapixel-Kamera und nutzte unterwegs das EDGE-Netz.', technology: '3,5-Zoll-Multi-Touch-Display, 2-Megapixel-Kamera, GSM/EDGE und WLAN' },
      en: { description: 'On the first iPhone, a keyboard appeared right on the screen when you needed to type. In the browser, you could spread two fingers to enlarge part of a page. The same device played your music collection, took photos with a two-megapixel camera and connected to EDGE mobile networks.', technology: '3.5-inch Multi-Touch display, 2-megapixel camera, GSM/EDGE and Wi-Fi' },
      th: { description: 'iPhone รุ่นแรกแสดงแป้นพิมพ์บนหน้าจอเมื่อต้องการพิมพ์ ผู้ใช้กางสองนิ้วเพื่อขยายส่วนหนึ่งของหน้าเว็บในเบราว์เซอร์ได้ เครื่องเดียวกันยังใช้ฟังเพลง ถ่ายภาพด้วยกล้องความละเอียดสองเมกะพิกเซล และเชื่อมต่อเครือข่ายมือถือ EDGE ระหว่างเดินทางได้', technology: 'จอ Multi-Touch ขนาด 3.5 นิ้ว, กล้อง 2 เมกะพิกเซล, GSM/EDGE และ Wi-Fi' },
      ja: { description: '初代iPhoneでは、文字を入力するときに画面上にキーボードが現れた。ブラウザでは、2本の指を広げるとページの一部を拡大できた。同じ端末で音楽を聴き、200万画素のカメラで写真を撮り、外出先では携帯電話網のEDGEで通信できた。', technology: '3.5インチのマルチタッチディスプレイ、200万画素カメラ、GSM/EDGE、Wi-Fi' },
      ko: { description: '초대 iPhone에서는 글자를 입력할 때 화면 위에 키보드가 나타났다. 브라우저에서는 두 손가락을 벌려 웹페이지의 일부를 확대할 수 있었다. 이 기기 하나로 음악을 듣고 200만 화소 카메라로 사진을 찍었으며, 밖에서는 EDGE 이동통신망에 접속할 수 있었다.', technology: '3.5인치 멀티터치 화면, 200만 화소 카메라, GSM/EDGE 및 Wi-Fi' }
    }
  },
  {
    id: 'switch', name: 'Nintendo Switch', maker: 'Nintendo', year: 2017, category: 'console',
    sources: [
      { name: 'Nintendo', url: 'https://www.nintendo.com/en-gb/News/2017/January/Nintendo-Switch-launches-on-3rd-March--1173122.html' }
    ],
    text: {
      de: { description: 'Nimmt man die erste Nintendo Switch aus ihrer Station, wandert das Spiel vom Fernseher auf das eingebaute Display. Die Joy-Con sitzen zum Mitnehmen an den Seiten. Zieht man sie ab und klappt den Ständer aus, kann man bei passenden Spielen direkt am Tisch zu zweit spielen, mit je einem Joy-Con in der Hand.', technology: '6,2-Zoll-Touchscreen, abnehmbare Joy-Con, TV-Ausgabe über die Dockingstation' },
      en: { description: 'Lifting the original Nintendo Switch from its dock moves the game from the TV to the built-in display. The Joy-Con slide onto the sides for handheld play. Detach them and open the kickstand, and two people can play a compatible game at the same table using one Joy-Con each.', technology: '6.2-inch touchscreen, detachable Joy-Con, TV output through the dock' },
      th: { description: 'เมื่อยก Nintendo Switch รุ่นแรกออกจากแท่น ภาพเกมจะย้ายจากทีวีมายังหน้าจอของเครื่อง ผู้เล่นเลื่อน Joy-Con ติดไว้ด้านข้างสำหรับเล่นแบบพกพา หรือถอดออกแล้วกางขาตั้งเพื่อเล่นเกมที่รองรับด้วยกันบนโต๊ะ โดยแต่ละคนใช้ Joy-Con คนละข้าง', technology: 'จอสัมผัส 6.2 นิ้ว, Joy-Con แบบถอดได้, ส่งภาพไปทีวีผ่านแท่นวาง' },
      ja: { description: '初代Nintendo Switchをドックから取り出すと、ゲーム画面がテレビから本体の液晶に切り替わる。携帯モードでは左右にJoy-Conを取り付ける。Joy-Conを外して背面スタンドを立てれば、対応ソフトではテーブルを囲み、1人1本ずつ持って2人で遊べる。', technology: '6.2インチタッチスクリーン、着脱式Joy-Con、ドック経由のテレビ出力' },
      ko: { description: '초대 Nintendo Switch를 독에서 꺼내면 게임 화면이 TV에서 본체의 화면으로 바뀐다. 휴대할 때는 Joy-Con을 양옆에 끼운다. Joy-Con을 분리하고 뒷면 스탠드를 세우면 지원하는 게임에서는 두 사람이 한 테이블에서 Joy-Con을 하나씩 나눠 들고 함께 즐길 수 있다.', technology: '6.2인치 터치스크린, 분리형 Joy-Con, 독을 통한 TV 출력' }
    }
  },
  ...additionalMuseumItems
];

// MARK: Museum navigation and accessible names
export const museumLabels = {
  de: { tablet:'Tablet', wearable:'Smartwatch', audio:'Audio', accessory:'Zubehör', spatial:'Raumcomputer', museum:'Museum', home:'Zur Startseite', collection:'Exponate', language:'Sprache', auto:'Automatisch', year:'Erscheinungsjahr', maker:'Hersteller', technology:'Technik', sources:'Quellen', model:'3D-Illustration', angle:'Drehwinkel', play:'Drehung starten', pause:'Drehung anhalten', reset:'Ansicht zurücksetzen', hint:'Zum Drehen seitlich streichen oder den Regler bewegen.', computer:'Computer', music:'Musikplayer', console:'Spielkonsole', handheld:'Handheld', phone:'Smartphone' },
  en: { tablet:'Tablet', wearable:'Smartwatch', audio:'Audio', accessory:'Accessories', spatial:'Spatial computer', museum:'Museum', home:'Back to desktop', collection:'Exhibits', language:'Language', auto:'Automatic', year:'Release year', maker:'Manufacturer', technology:'Technology', sources:'Sources', model:'3D illustration', angle:'Rotation angle', play:'Start rotation', pause:'Pause rotation', reset:'Reset view', hint:'Swipe sideways or move the slider to turn the device.', computer:'Computer', music:'Music player', console:'Game console', handheld:'Handheld console', phone:'Smartphone' },
  th: { tablet:'แท็บเล็ต', wearable:'สมาร์ตวอตช์', audio:'อุปกรณ์เสียง', accessory:'อุปกรณ์เสริม', spatial:'คอมพิวเตอร์เชิงพื้นที่', museum:'พิพิธภัณฑ์', home:'กลับหน้าหลัก', collection:'วัตถุจัดแสดง', language:'ภาษา', auto:'อัตโนมัติ', year:'ปีที่วางจำหน่าย (ค.ศ.)', maker:'ผู้ผลิต', technology:'เทคโนโลยี', sources:'แหล่งข้อมูล', model:'ภาพจำลอง 3 มิติ', angle:'มุมหมุน', play:'เริ่มหมุน', pause:'หยุดหมุน', reset:'คืนค่ามุมมอง', hint:'ปัดไปด้านข้างหรือเลื่อนแถบเพื่อหมุนเครื่อง', computer:'คอมพิวเตอร์', music:'เครื่องเล่นเพลง', console:'เครื่องเล่นเกม', handheld:'เครื่องเล่นเกมพกพา', phone:'สมาร์ตโฟน' },
  ja: { tablet:'タブレット', wearable:'スマートウォッチ', audio:'オーディオ', accessory:'アクセサリ', spatial:'空間コンピュータ', museum:'ミュージアム', home:'ホームに戻る', collection:'展示品', language:'言語', auto:'自動', year:'発売年', maker:'メーカー', technology:'主な仕様', sources:'出典', model:'3Dイラスト', angle:'回転角度', play:'回転を開始', pause:'回転を一時停止', reset:'視点をリセット', hint:'横にスワイプするか、スライダーを動かすと回転します。', computer:'コンピュータ', music:'音楽プレーヤー', console:'ゲーム機', handheld:'携帯型ゲーム機', phone:'スマートフォン' },
  ko: { tablet:'태블릿', wearable:'스마트워치', audio:'오디오', accessory:'액세서리', spatial:'공간 컴퓨터', museum:'박물관', home:'홈으로 돌아가기', collection:'전시품', language:'언어', auto:'자동', year:'출시 연도', maker:'제조사', technology:'주요 사양', sources:'출처', model:'3D 일러스트', angle:'회전 각도', play:'회전 시작', pause:'회전 일시 정지', reset:'시점 초기화', hint:'옆으로 밀거나 슬라이더를 움직여 기기를 회전하세요.', computer:'컴퓨터', music:'음악 플레이어', console:'게임 콘솔', handheld:'휴대용 게임기', phone:'스마트폰' }
};
