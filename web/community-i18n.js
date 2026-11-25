// Each entry has the same five language columns. Content authored by members is kept separate.
const languages = ['de', 'en', 'th', 'ja', 'ko'];
const rows = `
languageLabel|Sprache|Language|ภาษา|言語|언어
automatic|Automatisch|Automatic|อัตโนมัติ|自動|자동
olderMessages|Ältere Nachrichten|Earlier messages|ข้อความก่อนหน้า|以前のメッセージ|이전 메시지
topicOpen|Thema wieder öffnen|Reopen thread|เปิดหัวข้ออีกครั้ง|スレッドを再開|글 다시 열기
unpin|Nicht mehr anheften|Unpin|เลิกปักหมุด|固定を解除|고정 해제
menu|Menü|Menu|เมนู|メニュー|메뉴
profile|Dein Profil|Your profile|โปรไฟล์ของคุณ|プロフィール|내 프로필
guest|Gast|Guest|ผู้เยี่ยมชม|ゲスト|게스트
create|Beitrag erstellen|Create a post|สร้างโพสต์|投稿を作成|게시물 작성
topics|Deine Themen|Your topics|หัวข้อของคุณ|トピック|내 주제
home|Start|Home|หน้าแรก|ホーム|홈
discover|Entdecken|Discover|สำรวจ|見つける|둘러보기
friends|Freunde|Friends|เพื่อน|フレンド|친구
groups|Gruppen|Groups|กลุ่ม|グループ|그룹
notifications|Benachrichtigungen|Notifications|การแจ้งเตือน|通知|알림
messages|Nachrichten|Messages|ข้อความ|メッセージ|메시지
bookmarks|Merkliste|Bookmarks|รายการที่บันทึก|ブックマーク|북마크
moderation|Moderationen|Moderation|การตรวจสอบชุมชน|モデレーション|운영 관리
homeLink|Zur Startseite|Back to desktop|กลับหน้าเดสก์ท็อป|デスクトップへ|데스크톱으로
classic|Klassische Forenansicht|Classic forum view|มุมมองฟอรัมแบบคลาสสิก|クラシック掲示板|기존 포럼 보기
close|Schließen|Close|ปิด|閉じる|닫기
minimize|Fenster minimieren|Minimize window|ย่อหน้าต่าง|ウインドウをしまう|창 최소화
restoreWindow|Fenster wieder öffnen|Restore window|เปิดหน้าต่างอีกครั้ง|ウインドウを戻す|창 복원
maximize|Fenster vergrößern|Maximize window|ขยายหน้าต่าง|ウインドウを広げる|창 최대화
search|Beiträge durchsuchen|Search posts|ค้นหาโพสต์|投稿を検索|게시물 검색
sort|Beiträge sortieren|Sort posts|เรียงโพสต์|投稿を並べ替え|게시물 정렬
latest|Neu|New|ใหม่|新着|최신
popular|Beliebt|Popular|ยอดนิยม|話題|인기
top|Top|Top|อันดับสูงสุด|評価順|추천순
whatsNew|Was gibt es Neues?|What's new?|มีอะไรใหม่บ้าง|今どうしてる？|무슨 일이 있나요?
post|Beitrag|Post|โพสต์|投稿|게시물
loading|Wird geladen …|Loading…|กำลังโหลด…|読み込み中…|불러오는 중…
noPosts|Hier gibt es noch keine Beiträge.|There are no posts here yet.|ยังไม่มีโพสต์ที่นี่|まだ投稿はありません。|아직 게시물이 없습니다.
noResults|Keine passenden Beiträge gefunden.|No matching posts.|ไม่พบโพสต์ที่ตรงกัน|該当する投稿はありません。|검색 결과가 없습니다.
noBookmarks|Du hast noch keine Beiträge gemerkt.|You haven't saved any posts yet.|คุณยังไม่ได้บันทึกโพสต์|保存済みの投稿はありません。|저장한 게시물이 없습니다.
noThreads|Noch keine Unterhaltungen.|No conversations yet.|ยังไม่มีการสนทนา|まだ会話はありません。|아직 대화가 없습니다.
noActivity|Noch keine Einträge.|No activity yet.|ยังไม่มีรายการ|まだ履歴はありません。|아직 기록이 없습니다.
noNotices|Du hast noch keine Benachrichtigungen.|You don't have any notifications yet.|คุณยังไม่มีการแจ้งเตือน|通知はまだありません。|아직 알림이 없습니다.
likeOne|{n} Like|{n} like|{n} ถูกใจ|いいね {n} 件|좋아요 {n}개
likes|{n} Likes|{n} likes|{n} ถูกใจ|いいね {n} 件|좋아요 {n}개
commentOne|{n} Kommentar|{n} comment|{n} ความคิดเห็น|コメント {n} 件|댓글 {n}개
comments|{n} Kommentare|{n} comments|{n} ความคิดเห็น|コメント {n} 件|댓글 {n}개
comment|Kommentar schreiben|Write a comment|เขียนความคิดเห็น|コメントを書く|댓글 작성
send|Senden|Send|ส่ง|送信|보내기
share|Teilen|Share|แชร์|共有|공유
copied|Link kopiert.|Link copied.|คัดลอกลิงก์แล้ว|リンクをコピーしました。|링크를 복사했습니다.
copy|Link kopieren|Copy link|คัดลอกลิงก์|リンクをコピー|링크 복사
more|Weitere Beiträge|More posts|ดูโพสต์เพิ่มเติม|投稿をもっと見る|게시물 더 보기
moreComments|Weitere Kommentare|More comments|ดูความคิดเห็นเพิ่มเติม|コメントをもっと見る|댓글 더 보기
moreOptions|Weitere Aktionen|More actions|ตัวเลือกเพิ่มเติม|その他の操作|추가 작업
save|Beitrag merken|Save post|บันทึกโพสต์|投稿を保存|게시물 저장
unsave|Aus Merkliste entfernen|Remove bookmark|ลบออกจากรายการที่บันทึก|ブックマークを解除|북마크 해제
report|Melden|Report|รายงาน|通報|신고
view|Beitrag öffnen|Open post|เปิดโพสต์|投稿を開く|게시물 열기
image|Beitragsbild|Post image|รูปภาพของโพสต์|投稿の画像|게시물 이미지
title|Titel|Title|หัวเรื่อง|タイトル|제목
body|Dein Beitrag|Your post|เนื้อหาโพสต์|本文|내용
category|Thema|Topic|หัวข้อ|トピック|주제
attach|Bild hinzufügen|Attach image|แนบรูปภาพ|画像を追加|이미지 추가
removeImage|Bild entfernen|Remove image|ลบรูปภาพ|画像を削除|이미지 삭제
publish|Veröffentlichen|Publish|เผยแพร่|投稿する|게시
errorImage|Bitte wähle ein lesbares PNG-, JPEG- oder WebP-Bild bis 15 MB.|Choose a readable PNG, JPEG or WebP image up to 15 MB.|โปรดเลือกภาพ PNG, JPEG หรือ WebP ที่เปิดได้ ขนาดไม่เกิน 15 MB|15 MB以下の読み込み可能なPNG、JPEG、WebP画像を選んでください。|15MB 이하의 읽을 수 있는 PNG, JPEG 또는 WebP 이미지를 선택하세요.
errorLimit|Das Bild ist zu groß. Wähle einen kleineren Ausschnitt.|The image is too large. Try a smaller crop.|รูปภาพใหญ่เกินไป กรุณาครอบตัดให้เล็กลง|画像が大きすぎます。小さく切り抜いてください。|이미지가 너무 큽니다. 더 작게 잘라 주세요.
signIn|Mit Passkey anmelden|Sign in with a passkey|ลงชื่อเข้าใช้ด้วยพาสคีย์|パスキーでサインイン|패스키로 로그인
joinText|Melde dich mit deinem SnowID-Konto an, um mitzumachen.|Sign in to your SnowID account to participate.|ลงชื่อเข้าใช้บัญชี SnowID ของคุณเพื่อเข้าร่วม|参加するにはSnowIDでサインインしてください。|참여하려면 SnowID 계정으로 로그인하세요.
handle|Community-Name|Community name|ชื่อในชุมชน|コミュニティ名|커뮤니티 이름
setHandle|Profil einrichten|Set up profile|ตั้งค่าโปรไฟล์|プロフィールを設定|프로필 설정
manageAccount|Konto verwalten|Manage account|จัดการบัญชี|アカウントを管理|계정 관리
since|Dabei seit {date}|Joined {date}|เข้าร่วมเมื่อ {date}|参加日 {date}|가입일 {date}
memberPosts|Beiträge von {name}|Posts by {name}|โพสต์ของ {name}|{name} の投稿|{name}님의 게시물
reason|Begründung|Reason|เหตุผล|理由|사유
reported|Meldung an die Moderation gesendet.|Report sent to the moderators.|ส่งรายงานให้ผู้ดูแลแล้ว|モデレーターに通報しました。|운영진에게 신고했습니다.
back|Zurück|Back|ย้อนกลับ|戻る|뒤로
continue|Weiter|Next|ถัดไป|次へ|다음
searchPeople|Mitglieder suchen|Find members|ค้นหาสมาชิก|メンバーを検索|회원 찾기
requests|Erhaltene Anfragen|Incoming requests|คำขอที่ได้รับ|届いた申請|받은 요청
sentRequests|Gesendete Anfragen|Sent requests|คำขอที่ส่งแล้ว|送信済みの申請|보낸 요청
searchResults|Suchergebnisse|Search results|ผลการค้นหา|検索結果|검색 결과
find|Suchen|Search|ค้นหา|検索|검색
friendRequest|Freundschaft anfragen|Add friend|ขอเป็นเพื่อน|フレンド申請|친구 요청
accept|Annehmen|Accept|ยอมรับ|承認|수락
decline|Ablehnen|Decline|ปฏิเสธ|拒否|거절
cancelRequest|Anfrage zurückziehen|Cancel request|ยกเลิกคำขอ|申請を取り消す|요청 취소
removeFriend|Freundschaft beenden|Remove friend|ลบเพื่อน|フレンドを解除|친구 삭제
noFriends|Du hast noch keine Freunde hinzugefügt.|You haven't added any friends yet.|คุณยังไม่ได้เพิ่มเพื่อน|まだフレンドはいません。|추가한 친구가 없습니다.
groupJoin|Beitreten|Join|เข้าร่วม|参加|가입
groupLeave|Gruppe verlassen|Leave group|ออกจากกลุ่ม|退出|그룹 탈퇴
groupPosts|Gruppenbeiträge|Group posts|โพสต์ในกลุ่ม|グループの投稿|그룹 게시물
membership|Mitglieder · {n}|Members · {n}|สมาชิก · {n}|メンバー · {n}|회원 · {n}
writeMessage|Nachricht schreiben|Write a message|เขียนข้อความ|メッセージを書く|메시지 작성
newMessage|Neue Nachricht|New message|ข้อความใหม่|新規メッセージ|새 메시지
chooseFriend|Freund auswählen|Choose a friend|เลือกเพื่อน|フレンドを選択|친구 선택
you|Du|You|คุณ|あなた|나
markRead|Alle als gelesen markieren|Mark all as read|ทำเครื่องหมายว่าอ่านทั้งหมด|すべて既読にする|모두 읽음으로 표시
unread|Ungelesen|Unread|ยังไม่ได้อ่าน|未読|읽지 않음
noticeLike|{name} gefällt dein Beitrag.|{name} liked your post.|{name} ถูกใจโพสต์ของคุณ|{name} があなたの投稿にいいねしました。|{name}님이 게시물을 좋아합니다.
noticeComment|{name} hat kommentiert.|{name} commented.|{name} แสดงความคิดเห็น|{name} がコメントしました。|{name}님이 댓글을 남겼습니다.
noticeRequest|{name} hat dir eine Freundschaftsanfrage gesendet.|{name} sent you a friend request.|{name} ส่งคำขอเป็นเพื่อนถึงคุณ|{name} からフレンド申請が届きました。|{name}님이 친구 요청을 보냈습니다.
noticeAccepted|{name} hat deine Freundschaftsanfrage angenommen.|{name} accepted your friend request.|{name} ยอมรับคำขอเป็นเพื่อนของคุณ|{name} がフレンド申請を承認しました。|{name}님이 친구 요청을 수락했습니다.
noticeMessage|{name} hat dir geschrieben.|{name} sent you a message.|{name} ส่งข้อความถึงคุณ|{name} からメッセージが届きました。|{name}님이 메시지를 보냈습니다.
noticeMention|{name} hat dich erwähnt.|{name} mentioned you.|{name} กล่าวถึงคุณ|{name} があなたをメンションしました。|{name}님이 나를 언급했습니다.
reports|Offene Meldungen|Open reports|รายงานที่รอดำเนินการ|未処理の通報|미처리 신고
reportReason|Meldegrund|Report reason|เหตุผลที่รายงาน|通報理由|신고 사유
history|Nutzerverlauf|Member history|ประวัติสมาชิก|メンバー履歴|회원 기록
manageMembers|Mitglieder verwalten|Manage members|จัดการสมาชิก|メンバー管理|회원 관리
events|Moderationsprotokoll|Moderation log|บันทึกการตรวจสอบ|モデレーション記録|운영 기록
hidden|Ausgeblendete Beiträge|Hidden posts|โพสต์ที่ซ่อนไว้|非表示の投稿|숨겨진 게시물
dismiss|Meldung abschließen|Resolve report|ปิดรายงาน|通報を解決|신고 처리
hide|Beitrag ausblenden|Hide post|ซ่อนโพสต์|投稿を非表示にする|게시물 숨기기
restore|Wiederherstellen|Restore|กู้คืน|再表示|복원
warn|Verwarnen|Warn|ตักเตือน|警告|경고
timeout|Timeout|Timeout|ระงับชั่วคราว|一時停止|일시 제한
ban|Dauerhaft sperren|Permanently ban|ระงับถาวร|無期限停止|영구 차단
unban|Sperre aufheben|Lift restriction|ยกเลิกการระงับ|停止を解除|제한 해제
duration|Dauer|Duration|ระยะเวลา|期間|기간
hours|{n} Std.|{n} h|{n} ชม.|{n} 時間|{n}시간
days|{n} Tage|{n} days|{n} วัน|{n} 日|{n}일
bannedUntil|Schreibzugang gesperrt bis {date}|Posting suspended until {date}|ระงับการโพสต์จนถึง {date}|{date}まで投稿停止|{date}까지 작성 제한
permanentlyBanned|Schreibzugang dauerhaft gesperrt|Posting permanently suspended|ระงับการโพสต์ถาวร|投稿は無期限停止中|영구 작성 제한
confirm|Bestätigen|Confirm|ยืนยัน|確認|확인
warning|Verwarnung|Warning|คำเตือน|警告|경고
locked|Geschlossen|Locked|ปิดการแสดงความคิดเห็น|締め切り|잠김
pinned|Angeheftet|Pinned|ปักหมุด|固定|고정됨
writtenPosts|Beiträge|Posts|โพสต์|投稿|게시물
readOnly|Für dieses Thema sind Kommentare geschlossen.|Comments are closed on this post.|โพสต์นี้ปิดรับความคิดเห็น|この投稿のコメント受付は終了しました。|이 게시물의 댓글 작성이 종료되었습니다.
tryAgain|Erneut versuchen|Try again|ลองอีกครั้ง|もう一度試す|다시 시도
offline|Die Verbindung ist unterbrochen. Bitte versuche es erneut.|Connection lost. Please try again.|การเชื่อมต่อขัดข้อง กรุณาลองอีกครั้ง|接続できません。もう一度お試しください。|연결이 끊겼습니다. 다시 시도하세요.
badInput|Bitte prüfe deine Eingaben.|Check your entries.|โปรดตรวจสอบข้อมูลที่กรอก|入力内容を確認してください。|입력 내용을 확인하세요.
forbidden|Dein Konto hat für diese Aktion keine Berechtigung.|Your account does not have permission for this action.|บัญชีของคุณไม่มีสิทธิ์ดำเนินการนี้|この操作を行う権限がありません。|이 작업을 할 권한이 없습니다.
missing|Dieser Eintrag ist nicht verfügbar.|This item is unavailable.|รายการนี้ไม่พร้อมใช้งาน|この項目は利用できません。|이 항목을 이용할 수 없습니다.
conflict|Der Eintrag hat sich geändert. Lade die Ansicht neu.|This item has changed. Refresh the view.|รายการมีการเปลี่ยนแปลง กรุณาโหลดใหม่|内容が変更されました。画面を更新してください。|항목이 변경되었습니다. 화면을 새로 고치세요.
rate|Bitte warte kurz, bevor du es erneut versuchst.|Please wait a moment before trying again.|กรุณารอสักครู่ก่อนลองอีกครั้ง|少し待ってからやり直してください。|잠시 후 다시 시도하세요.
service|Die Community ist gerade nicht erreichbar.|The community is temporarily unavailable.|ไม่สามารถเข้าถึงชุมชนได้ชั่วคราว|現在コミュニティに接続できません。|지금은 커뮤니티에 연결할 수 없습니다.
catGaming|Gaming|Gaming|เกม|ゲーム|게임
catAnime|Anime|Anime|อนิเมะ|アニメ|애니메이션
catCommunity|Community|Community|ชุมชน|コミュニティ|커뮤니티
catWatch|Watch & Zubehör|Watch & accessories|Watch และอุปกรณ์เสริม|Watchとアクセサリ|Watch 및 액세서리
catApps|Apps & Entwicklung|Apps & development|แอปและการพัฒนา|アプリと開発|앱 및 개발
catHelp|Allgemeine Hilfe|General help|ความช่วยเหลือทั่วไป|総合ヘルプ|일반 도움말
details|Details|Details|รายละเอียด|詳細|상세
reportHistory|Meldungen zu Beiträgen|Reports about posts|รายงานเกี่ยวกับโพสต์|投稿への通報|게시물 관련 신고
rights|Berechtigungen|Permissions|สิทธิ์|権限|권한
edit|Bearbeiten|Edit|แก้ไข|編集|수정
pin|Anheften|Pin|ปักหมุด|固定|고정
lock|Thema schließen|Lock thread|ปิดหัวข้อ|スレッドを閉じる|글 잠그기
chooseTopic|Alle Themen|All topics|ทุกหัวข้อ|すべてのトピック|모든 주제
prev|Vorherige|Previous|ก่อนหน้า|前へ|이전
read|Lesen|Read|อ่าน|読む|읽기
`.trim().split('\n');
const catalog = Object.fromEntries(rows.map(row => {
  const [key, ...values] = row.split('|');
  if (values.length !== languages.length || values.some(value => !value)) throw Error('Invalid community language entry: ' + key);
  return [key, values];
}));
export function communityLanguage(code) {
  const language = String(code || '').split(/[-_]/)[0].toLowerCase();
  return languages.includes(language) ? language : 'en';
}
export function communityText(language, key, values = {}) {
  const row = catalog[key];
  if (!row) throw Error('Unknown community text: ' + key);
  const pattern = row[languages.indexOf(communityLanguage(language))];
  return pattern.replace(/\{(\w+)\}/g, (_, name) => String(values[name] ?? ''));
}
