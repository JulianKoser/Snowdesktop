# SnowDesktop – Verbesserungsprotokoll vom 26. Oktober 2026

## Umgesetzt

- Eigenständiger Frontend-Dateibereich mit HTML, CSS, JavaScript, TypeScript und JSON. CodeMirror bietet Syntaxfarben und Suche/Ersetzen; Prettier formatiert. Echte Dateien werden mit dem übrigen Entwurf in D1 gespeichert und versioniert.
- Die bestehende Desktop-Oberfläche kann als editierbares Projekt übernommen werden. Erst eine ausdrückliche Veröffentlichung aktiviert eine gewählte Code-Oberfläche. Der ursprüngliche visuelle Editor bleibt erhalten.
- Lokale Modulimporte und TypeScript-Transpilation, serverseitige Syntax-/Importprüfung, isolierte Live-Vorschau für Desktop, Tablet und Smartphone. Laufzeitkonsole und echte Ladezeitmessungen aus der Vorschau.
- Wartungsregeln bearbeiten, pausieren/löschen; echte manuelle Backendprüfung; gegenseitige Sperre gleichzeitiger Läufe; Prüfung auf private Routen, Inhaltsschema, Code, Datenbank und Sicherheitsheader.
- Geschützter Wartungsmodus mit HTTP 503 und Retry-After, für die ganze öffentliche Seite oder eigene Funktionen. Der Editor bleibt verfügbar.
- Verifizierte automatische Inhaltswiederherstellung bei einer ungültigen Veröffentlichung, sofern ein gültiger früherer Stand vorhanden ist. Kein Eingriff bei einem fehlerfreien Lauf; manuelle Sperren werden nicht automatisch aufgehoben.
- Zusätzliche Sicherung vor jeder Veröffentlichung, manuelle Sicherungen, Wiederherstellung als privater Entwurf, 50 benannte Sicherungen und unveränderlicher Inhaltsversionsverlauf.
- Vollständiger Quellcode- und aktueller Datenexport als ZIP sowie vollständiger Inhaltsverlauf als gestreamtes NDJSON. Geheimnisse und Plattform-Benutzerkennungen werden nicht exportiert.
- Externer Cloudflare-Worker-Einstieg, D1-Migrationen, geprüfte JWT-Anmeldung über Cloudflare Access, Cron-Konfiguration und Import-Skript vorbereitet.
- Updateübersicht mit real installierten Komponenten, datiertem Paket-Audit und Änderungs-/Wartungsprotokoll.
- Eigene zeitlich steuerbare Mitteilungen mit Übersetzungen, standardmäßig ausgeschaltet. Kein RSS-Feed und kein Newsroom reaktiviert.
- Öffentliche Inhalt- und Sitzungsanfragen parallelisiert. Unnötige Betriebsdatenbankabfragen für statische Dateien vermieden. Ein Website-Symbol ergänzt.

## Erkannte und korrigierte Probleme

- Die neue Dateiansicht setzte zunächst crypto.randomUUID auch auf einer lokalen HTTP-Vorschau voraus. Durch robuste Feldkennungen korrigiert und anschließend im Browser getestet.
- Eine reine Textsuche im gebauten Worker verwechselte ein im geschützten Quellcodeexport enthaltenes Testskript mit ausführbarer Testauthentifizierung. Der Regressionstest prüft jetzt reale Zugriffssperren und die Nichterreichbarkeit von Testdateien.
- Externe Besucher dürfen nach einem Hosting-Umzug keine Sites-Identitätsheader selbst setzen können. Der externe Adapter entfernt diese Header und akzeptiert nur verifizierte Access-JWTs.
- Vorschau- und Wartungsaufrufe benötigen getrennte Rechte. Schreibzugriffe einschließlich MCP weisen fremde Ursprünge ab; Source-Export und Betrieb bleiben Eigentümerfunktionen.
- Medienreferenzen aus Code-Dateien werden bei der öffentlichen Medienauswahl berücksichtigt. Eigene HTML-Tabs unterstützen media:Kennung für Bilder.
- In vorhandenen Hosting-Logs wurden fehlende relative Bilddateien wie /functions/IMG_2450.png beobachtet. Eine lokale Dateibezeichnung lädt noch kein Bild hoch. Der Medienbereich zeigt jetzt kopierbare Code-Verweise; fehlende Originaldateien können nicht erfunden oder automatisch rekonstruiert werden.
- Wiederherstellungs-SQL wurde auf die dokumentierten D1-Regeln angepasst: keine BEGIN-/COMMIT-Anweisungen, kleine Dokumentabschnitte statt überlanger INSERT-Statements.

## Überprüft

- Bisherige Regressionstests: Eigentümer-/Teamrechte, maximal drei Freunde, Entwurf-/Veröffentlichungstrennung, CSRF, Konflikte, dauerhafte Speicherung, Medien- und Linkvalidierung, Spracheinstellungen, Entfernung alter News-Inhalte.
- Neue Tests: Operations-Berechtigungen, Wartungsmodus, manuelle Sperren, Fehler-Rollback, keine Änderung bei sauberer Prüfung, kompilierte JS/TS-Imports, Ablehnung von Syntaxfehlern und fehlenden Dateien, ZIP-Inhalte, vollständiger Verlauf, Pause-/Intervallverhalten, externe Headerentfernung und MCP-Rechte.
- Browser: echte Projektübernahme, formatierte TypeScript-Datei angelegt und nach Neuladen erhalten, isolierte Smartphone-Vorschau mit laufender Desktop-Oberfläche sowie echter manueller Wartungslauf.
- Paket-Audit: keine bekannten Schwachstellen gemeldet. Datum und Umfang stehen in dependency-audit.json. Das ist keine Garantie für vollständige Anwendungssicherheit.

## Noch nicht verbunden oder zugesichert

- Die frühere ChatGPT-Wartungsaufgabe war nicht auffindbar. Ein laufender Vierstunden-Hintergrunddienst wurde daher nicht als aktiv dargestellt.
- Kein externes Hosting-Konto, keine externe Datenbank und keine Access-Anwendung eingerichtet. Die Dateien dafür sind vorbereitet; der Umzug wurde nicht vollzogen.
- Dauerbetrieb nach Ablauf eines ChatGPT-Abonnements wird für Sites nicht garantiert. Für tatsächliche Unabhängigkeit ist der externe Betrieb einschließlich eigener Anmeldung erforderlich.
- Servercode- und Paketupdates benötigen einen angeschlossenen Entwicklungs-/Veröffentlichungsdienst. Unbekannte Fehler werden nicht durch eine vorgetäuschte universelle KI-Reparatur ersetzt.
- Kein E-Mail-Versanddienst verbunden. Dieses Protokoll wurde nicht an juliankoeser@web.de gesendet.

Zusätzlich verfügbar: separater statischer Export der veröffentlichten Oberfläche für Vercel oder andere statische Hoster. Private Entwürfe, Teamdaten und Administrationsfunktionen sind darin nicht enthalten.
