# SnowDesktop unabhängig betreiben

Stand: 26. Oktober 2026. Der externe Betrieb ist vorbereitet, aber noch nicht eingerichtet.

## Was aktuell funktioniert

SnowDesktop ist öffentlich auf ChatGPT Sites erreichbar. Besucher brauchen für die öffentlichen Inhalte keine Anmeldung. Der integrierte Editor arbeitet mit normalen HTTP-Anfragen und speichert in einer Datenbank; er stellt keine ChatGPT-Modellanfragen. Die aktuelle Anmeldung des Editors erfolgt jedoch über ChatGPT. Eine Zusage, dass Sites nach dem Ende eines Abonnements dauerhaft unverändert bereitsteht, ist damit nicht verbunden.

Der vollständige Download unter **Backups & Umzug** enthält Quellcode, Paket-Lockfile, Migrationen, aktuellen Entwurf, veröffentlichten Stand, eingebettete Medien, Teamrollen und Betriebseinstellungen. Der gesamte Versionsverlauf kann separat als NDJSON heruntergeladen werden. API-Schlüssel, Sitzungscookies, Datenbank-Zugänge und Plattform-Benutzer-IDs werden nicht exportiert.

## Vorbereiteter Zielaufbau

- Öffentliche Webseite und Editor: eigener Cloudflare Worker.
- Persistente Inhalte, Projektdateien, Versionen, Teamrechte, Protokoll: Cloudflare D1.
- Anmeldung: Cloudflare Access, beispielsweise per E-Mail-Einmalcode. Der Worker prüft signierte JWTs mit Aussteller, Zielgruppe, Ablaufdatum und Benutzerkennung. Fremd übermittelte Sites-Identitätsheader werden entfernt.
- Zeitgeber: Cloudflare Cron. Der Trigger läuft stündlich; der Prüfdienst führt standardmäßig alle vier Stunden einen Lauf aus. Die gespeicherten Einstellungen können dieses Intervall ändern oder die Ausführung stoppen.
- Veröffentlichungen von Frontend-Dateien: direkt im integrierten Editor.
- Neue Serverfunktionen und Paketupdates: aus dem exportierten Quellcode bauen, testen und deployen.
- Adresse: Anbieter-Unterdomain unter workers.dev, alternativ später eine eigene Domain. Eine eigene Domain wird nicht automatisch gekauft.

Ein kostenloser Tarif hat Nutzungs- und CPU-Limits. Besonders die serverseitige Kompilierung großer Codeprojekte und große ZIP-Exporte können mehr CPU-Zeit benötigen als im Free-Tarif enthalten ist. Vor dem Umzug auf den gewählten Tarif testen; kostenloser unbegrenzter Dauerbetrieb wird nicht zugesichert.

Vercel ist eine mögliche alternative Architektur, aber kein unveränderter D1-Worker-Upload: Es werden eine kompatible Datenbank, ein Authentifizierungsadapter und eine Veröffentlichungsanbindung benötigt. Vercel Hobby erlaubt Cronjobs nur einmal täglich. Ein Vierstunden-Zeitplan benötigt dort einen anderen Tarif oder einen separaten Zeitgeber.

## Einrichtung nach Download

Diese Schritte werden erst im eigenen Hosting-Konto durchgeführt. Es wurden kein Konto erstellt, keine kostenpflichtigen Ressourcen gebucht und keine Domain registriert.

1. ZIP entpacken. Optional den heruntergeladenen Verlauf als backup/history.ndjson ablegen. Backups vertraulich aufbewahren.
2. Node 24 und pnpm installieren. Im Projekt pnpm install --frozen-lockfile, pnpm build:portable, pnpm test und pnpm run validate ausführen.
3. Cloudflare-Konto mit Workers, D1 und Zero Trust einrichten. Offizielle Wrangler-CLI installieren und mit dem eigenen Konto anmelden.
4. Neue leere D1-Datenbank erstellen. portable/wrangler.example.jsonc nach portable/wrangler.jsonc kopieren, Workername, echte Datenbank-ID und die eigene öffentliche Adresse eintragen.
5. Migrationen mit wrangler d1 migrations apply snowdestop --remote --config portable/wrangler.jsonc anwenden. Die tatsächliche Datenbankbezeichnung verwenden.
6. Mit node scripts/restore-backup.mjs backup restore.sql die Inhalte vorbereiten. Datei prüfen und ausschließlich in die neue, leere Datenbank importieren: wrangler d1 execute snowdestop --remote --file=restore.sql --config portable/wrangler.jsonc. Die Datei verwendet D1-kompatible einzelne Statements und keine BEGIN/COMMIT-Anweisungen. Bei einem abgebrochenen Import einen neuen leeren Zielbestand verwenden; nicht über bestehende Inhalte importieren.
7. Cloudflare-Access-Anwendung für die Editorpfade einrichten: /editor*, /api/editor*, /preview-bridge.js sowie bei Bedarf /mcp. **Die öffentliche Root-Seite nicht pauschal sperren.** Nur die eigenen und ausdrücklich freigegebenen E-Mail-Adressen in der Access-Anwendung zulassen.
8. OWNER_EMAIL, CF_ACCESS_ISSUER (z. B. https://team.cloudflareaccess.com) und CF_ACCESS_AUD beim Zielanbieter setzen. Geheimnisse über wrangler secret put NAME --config portable/wrangler.jsonc eingeben, nie in Git speichern. Alte Sites-Benutzerkennungen werden absichtlich nicht übernommen; Konten werden bei der ersten gültigen Anmeldung neu gebunden.
9. wrangler deploy --config portable/wrangler.jsonc veröffentlicht den vorbereiteten externen Build. Das Build-Kommando aus Schritt 2 zuvor erneut ausführen, falls Quellcode geändert wurde.
10. Anonyme Website, Anmeldung, Teamrollen, Speichern/Neuladen, private Vorschau, Veröffentlichung, Backup-Download und Wartungsmodus auf der externen Adresse prüfen. Erst nach einem tatsächlich protokollierten Cron-Lauf ist der Zeitgeber bestätigt. Die ursprüngliche Site bis zur erfolgreichen Abnahme weiterbetreiben.

Der Import stellt Inhalte und Teamrollen wieder her. Wartungssperren, Dienstverbindungen, Hintergrundlauf-Zeitpunkte und Kontobindungen werden nicht blind aus einem anderen Hosting übernommen. Die exportierte operations.json dient zum Vergleich und zur bewussten Neueinrichtung.

## Umfang der Automatik

Der enthaltene Prüfdienst führt echte Datenbank-, Inhalts-, Syntax-, Zugriffs- und Headerprüfungen aus. Er kann eine ungültige Veröffentlichung abschirmen und auf einen geprüften früheren Inhaltsstand zurücksetzen. Er erfindet keine Reparaturen und installiert keine beliebigen Softwarepakete selbstständig.

Unbekannte Sicherheitslücken, komplexe Funktionsfehler und neue Serverfunktionen benötigen einen angeschlossenen Entwicklungsdienst oder manuelle Quellcodearbeit. .github/workflows/verify.yml führt beim späteren GitHub-Betrieb Paket-Audit, Build und Tests aus. Es veröffentlicht nicht ohne eingerichtete Hosting-Anbindung.

Benachrichtigungen stehen im geschützten Wartungsprotokoll. E-Mail-Versand benötigt einen eingerichteten Versanddienst; er ist derzeit nicht verbunden.

## Offizielle Dokumentation

Geprüft am 26. Oktober 2026:

- [ChatGPT Sites](https://learn.chatgpt.com/docs/sites)
- [Cloudflare Workers – Grenzen](https://developers.cloudflare.com/workers/platform/limits/)
- [Cloudflare Cron](https://developers.cloudflare.com/workers/configuration/cron-triggers/)
- [Cloudflare Access für Workers](https://developers.cloudflare.com/workers/configuration/cloudflare-access/)
- [JWT-Prüfung](https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/authorization-cookie/validating-json/)
- [D1-Datenimport](https://developers.cloudflare.com/d1/best-practices/import-export-data/)
- [workers.dev-Adressen](https://developers.cloudflare.com/workers/configuration/routing/workers-dev/)
- [Vercel Cron-Limits](https://vercel.com/docs/cron-jobs/usage-and-pricing)

## Einfacher Export nur der öffentlichen Website

Unter **Backups & Umzug → Öffentliche Website als statisches ZIP** lässt sich eine eigenständige Kopie herunterladen, die auf Vercel oder einem anderen statischen HTTPS-Host laufen kann. Sie enthält ausschließlich die veröffentlichten Inhalte und die ausführbare öffentliche Oberfläche. Der Online-Editor, Benutzerrechte, Datenbank und automatische Wartung sind in dieser statischen Kopie nicht enthalten. Dafür ist der vollständige Cloudflare-Aufbau vorgesehen.
