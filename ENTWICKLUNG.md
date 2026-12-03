# Sheridan Quartier – Entwicklungsdokumentation

Dieses Dokument beschreibt den aktuellen technischen Aufbau der Anwendung. Die
Supabase-Architektur ist historisch; Supabase ist bewusst außer Betrieb genommen
und enthält keine relevanten Daten. Produktiv relevant sind Neon PostgreSQL,
Neon Managed Auth und der private Neon-Objektspeicher.

Letzte Aktualisierung: Dezember 2026

---

## Projektübersicht

Passwortgeschützte Nachbarschaftsplattform für das Sheridan Quartier in Augsburg
mit drei Baugemeinschaften:

- Sheridan Park & Junia (`sheridan-junia`)
- wagnisSHARE (`wagnisshare`)
- WOGENAU (`wogenau`)

Die Anwendung hat öffentliche Projekt- und Blogseiten, einen gemeinsamen
Bewohnerbereich und einen rollenbasierten Adminbereich.

---

## Tech-Stack

| Technologie | Zweck |
|---|---|
| Next.js 16 (App Router) | Framework, Routing, Server Components |
| React 19 + TypeScript | UI und Typsicherheit |
| Tailwind CSS | Styling |
| Neon PostgreSQL | Datenbank, ausschließlich serverseitig |
| `pg` + `@vercel/functions` | Connection Pool und Vercel-Lifecycle |
| Neon Managed Auth (`@neon/auth`) | Admin-Authentifizierung |
| jose (HS256 JWT) | Cookie-Session für Bewohner |
| AWS SDK S3 | privater Objektspeicher |
| date-fns | Datumsformatierung |
| react-markdown | Markdown im Blog |
| Vercel | Deployment-Ziel |

Supabase ist keine Laufzeitabhängigkeit mehr. Das frühere `supabase/`-Verzeichnis
mit den Legacy-SQL-Dateien wurde entfernt. Die einzige verbleibende
Supabase-Abhängigkeit ist das transitive `@supabase/auth-js` innerhalb von
`@neon/auth`.

---

## Projektstruktur (Auszug)

```text
/
├── app/
│   ├── (öffentliche Seiten, Projektseiten, Blog, Login)
│   ├── intern/                  # gemeinsamer Bewohnerbereich
│   ├── admin/                   # Neon-Auth-geschützter Adminbereich
│   └── api/
│       ├── auth/[...path]/       # Neon-Auth-Handler
│       ├── auth/login|logout/    # Bewohner-Cookie-Session
│       ├── admin/login|logout/   # Admin-Login über Neon Auth
│       ├── admin/content/...     # Admin-CRUD
│       ├── intern/posts|trades/  # Bewohner-CRUD
│       ├── intern/upload-image/  # privater Bild-Upload
│       └── files/[...key]/       # authentifizierte Bild-Auslieferung
├── components/                  # öffentliche, interne und Admin-UI
├── lib/
│   ├── auth/                    # Cookie-, Neon-Auth- und Adminrechte-Logik
│   ├── db/                      # Pool, Typen und Repositories
│   ├── security/                # Validierung, Rate-Limit, CSRF, Env-Guards
│   ├── storage/                 # S3-Client, private Objekte, URL-Helfer
│   └── utils/                   # Datum, Upload-Helfer, Slugify
├── migrations/                  # versionierte Neon-SQL-Migrationen
├── scripts/                     # neon-migrate, neon-smoke, Asset-Vorbereitung
├── neon.ts                      # Neon-Services-Policy (Auth, privater Bucket)
└── proxy.ts                     # Next.js Route-Proxy für /intern/*
```

---

## Authentifizierung und Autorisierung

### Bewohnerbereich (`/intern/*`)

- Gemeinsames Passwort aus `INTERNAL_PASSWORD`.
- Login über `POST /api/auth/login`; die Session wird als signiertes
  HttpOnly-Cookie `quartier_session` gesetzt (jose, HS256, `COOKIE_SECRET`).
- `proxy.ts` schützt `/intern/:path*`, prüft das Cookie und leitet bei fehlender
  oder ungültiger Session nach `/login`.
- API-Routen prüfen die Session zusätzlich serverseitig.
- Die Besitzprüfung für Beiträge und Trades basiert auf der validierten Session,
  nicht auf einem clientseitig manipulierbaren Cookie.

### Adminbereich (`/admin/*`)

- Neon Managed Auth (Better Auth) mit E-Mail/Passwort.
- Die Catch-all-Route `app/api/auth/[...path]` delegiert an
  `getNeonAuthHandler()`.
- `POST /api/admin/login` prüft zusätzlich Rate-Limits, meldet sich bei Neon Auth
  an und liest anschließend das Profil.
- Ein gültiges Neon-Login allein gewährt **keine** Adminrechte.
- `public.user_profiles` enthält `role` (`resident`, `community_admin`,
  `superadmin`) und `community`. `getAdminAccessFromProfile()` ist die einzige
  Quelle für Adminrechte.
- `community_admin` benötigt eine gültige Community. `superadmin` darf alle
  Communities verwalten.
- `app/admin/(protected)/layout.tsx` prüft Session und Profil serverseitig und
  leitet unbefugte Nutzer nach `/admin/login`.

### Getrennte Identitäten

Bewohner- und Admin-Sessions sind unabhängig. Ein Bewohner-Cookie erzeugt keine
Adminrechte, und eine Neon-Admin-Session ersetzt nicht das gemeinsame
Bewohnerpasswort.

### Durable Rate-Limits

- Admin-Login-Versuche werden in der dauerhaften Tabelle `rate_limit_buckets`
  gezählt. Die Buckets sind per SHA-256 gehasht; rohe IP-Adressen und Benutzernamen
  werden nicht gespeichert.
- Die Client-IP wird auf Vercel aus `x-vercel-forwarded-for` gelesen, mit dem
  überschriebenen `x-forwarded-for` als Fallback. Außerhalb Vercel werden
  Forwarding-Header nur mit explizitem `TRUST_PROXY` vertraut.
- Abgelaufene Buckets werden bei jedem Verbrauch in begrenzten Stapeln gelöscht,
  damit die Tabelle nicht unbegrenzt wächst.

---

## Datenbank (Neon PostgreSQL)

### Verbindungen

- Anwendung: `DATABASE_URL` (gepoolt), Pool in `lib/db/pool.ts`.
- Migrationen: `DATABASE_URL_UNPOOLED` (direkt), ausschließlich in
  `scripts/neon-migrate.mjs`.
- Verbindungszeichenfolgen werden nicht geloggt und nicht in Fehlermeldungen
  ausgegeben.

### Tabellen

| Tabelle | Zweck |
|---|---|
| `user_profiles` | Neon-Auth-User-ID, Rolle und Community |
| `posts` | Schwarzes Brett |
| `trades` | Tausch- und Skill-Einträge |
| `events` | Kalender |
| `blog_posts` | Neuigkeiten mit Veröffentlichungsstatus |
| `lend_items` | Verleihpool |
| `room_bookings` | Raumbuchungen mit Konflikt-Schutz |
| `schema_migrations` | angewendete Migrationen und Prüfsummen |

### Migrationen

```bash
npm run db:migrate
```

- `migrations/0001_neon_initial.sql` legt Enums, Tabellen, Indizes, Trigger,
  die Raumbuchungs-Exclusion-Constraint und serverseitige Rechte an.
- `migrations/0002_auth_profile_id.sql` stellt `user_profiles.id` auf `TEXT` um,
  weil Neon-Auth-IDs opake Strings sind. Die Umstellung erfolgt nur bei leerer
  Tabelle; andernfalls bricht die Migration kontrolliert ab.
- `migrations/0003_security_corrections.sql` stellt die übrigen
  Auth-Prinzipal-Spalten (`created_by` u. a.) auf `TEXT` um und legt die
  dauerhafte, gehashte Rate-Limit-Tabelle `rate_limit_buckets` an.
- Auf dem isolierten Testbranch `migration-test` sind `0001`, `0002` und `0003`
  angewendet.
- `schema_migrations` speichert Dateiname und SHA-256-Prüfsumme. Bereits
  angewendete, nachträglich geänderte Migrationen werden abgelehnt.
- Migrationen laufen pro Datei in einer Transaktion; ein Advisory Lock schützt
  vor parallelen Läufen.

### Rechte und Isolation

Die Datenbank ist serverseitig. `PUBLIC` erhält keine Schema-, Tabellen- oder
Sequenzrechte. Die frühere RLS-Isolation wird durch serverseitige
Anwendungsautorisierung und Repository-Abfragen ersetzt. Community-Filter und
Besitzprüfungen müssen in jeder API-Route erhalten bleiben.

### Smoke-Test

```bash
NEON_SMOKE_TEST=1 npm run test:neon-db
```

Der Test läuft in einer Transaktion, die immer zurückgerollt wird. Er prüft
Verbindung, fehlende PUBLIC-Rechte, CRUD, Transaktionen, Raumbuchungs-Konflikte,
die Freigabe stornierter Zeiträume und die Security-Korrekturen. Er ist
ausschließlich für den isolierten Testbranch `migration-test` gedacht und darf
**niemals** gegen die Produktion laufen.

---

## Privater Objektspeicher

- Bucket: `uploads`, privat (keine öffentlichen Objekt-URLs).
- Client: AWS SDK S3 mit `forcePathStyle: true`, weil das Branch-Zertifikat nur
  den Path-Style-Host abdeckt.
- Konfiguration ausschließlich serverseitig über `AWS_ACCESS_KEY_ID`,
  `AWS_SECRET_ACCESS_KEY`, `AWS_ENDPOINT_URL_S3`, `AWS_REGION`.
- Upload: `POST /api/intern/upload-image` validiert Dateityp anhand der
  Magic Bytes, Größe und Ziel-Namespace, schreibt ohne ACL und liefert einen
  geschützten same-origin Pfad `/api/files/...`.
- Auslieferung: `GET /api/files/...` prüft die Session, den sicheren Objekt-Key
  und den Besitz-Namespace; die Antwort ist privat und `no-store`.
- Löschen: `DELETE /api/files/...` mit derselben Autorisierung.
- Neue Uploads akzeptieren nur geschützte `/api/files/...`-Pfade. Externe oder
  historische Provider-URLs werden nicht mehr als neue Bildquelle akzeptiert.
- Bewohner-Bild-URLs werden ausschließlich als kanonische relative
  `/api/files/...`-Referenzen akzeptiert; absolute, protokoll-relative,
  Backslash-, Traversal- und Fremd-Origin-Formen werden abgelehnt.
- Anonymer direkter Zugriff auf Bucket-Objekte wurde mit HTTP 403 verifiziert.

Es gibt keine zu übernehmenden Speicherobjekte aus Supabase; die frühere
Umgebung ist bewusst stillgelegt und enthält keine relevanten Daten. Neue Uploads
landen direkt im privaten Neon-Bucket `uploads`.

---

## Öffentliche Funktionen

- Startseite mit Projektübersicht und Vorschau der letzten Neuigkeiten/Events
- Projektseiten mit Galerie und Projektfakten
- Blog mit Markdown-Rendering
- Quartiersseite, Impressum, Datenschutz
- PWA-Manifest, Icons, Service Worker und Installationshinweise

## Bewohnerfunktionen

- Schwarzes Brett und Skills/Tausch mit Ablaufdatum
- Verleihpool mit Verfügbarkeit
- Kalender mit Listenansicht auf Mobile
- Raumbuchungs-Übersicht und Gästeappartement/ Gemeinschaftsraum
- Bild-Upload in den privaten Speicher

## Adminfunktionen

- Dashboard und rollenabhängige Navigation
- Blog, Kalender, Schwarzes Brett, Skills und Verleihpool verwalten
- Community-Isolation für `community_admin`
- Superadmin-Zugriff auf alle Communities

---

## Umgebungsvariablen

Die vollständige Namensliste steht in `.env.local.example`. Keine echten Werte
dort eintragen.

Server-only:

```text
DATABASE_URL
DATABASE_URL_UNPOOLED
NEON_AUTH_BASE_URL
NEON_AUTH_JWKS_URL
NEON_AUTH_COOKIE_SECRET
AWS_ACCESS_KEY_ID
AWS_SECRET_ACCESS_KEY
AWS_ENDPOINT_URL_S3
AWS_REGION
INTERNAL_PASSWORD
COOKIE_SECRET
```

Public (Build-Zeit):

```text
NEXT_PUBLIC_SITE_URL
NEXT_PUBLIC_BASE_URL
```

`COOKIE_SECRET` und `NEON_AUTH_COOKIE_SECRET` benötigen mindestens 32 Zeichen.
Ein Redesign-Feature-Flag ist nicht mehr erforderlich.

---

## Lokale Entwicklung

```bash
npm install
cp .env.local.example .env.local
npm run dev
```

Neon-CLI-Ablauf:

```bash
neon login
neon init -y
neon link
neon branches create migration-test
neon checkout migration-test
neon neon-auth enable
neon buckets create uploads
neon deploy
neon connection-string migration-test --pooled
neon connection-string migration-test
```

`neon.ts` deklariert Auth und den privaten Bucket `uploads`. Neue
Nicht-Default-Branches erhalten eine TTL von 7 Tagen. Der Branch
`migration-test` ist der aktuelle Testbranch, kein Produktionsbranch.

---

## Checks und Deployment

```bash
npm test
npx tsc --noEmit
npm run lint
npm run build
npm audit --omit=dev
npm run db:migrate
NEON_SMOKE_TEST=1 npm run test:neon-db
npm run test:e2e
```

`db:migrate`, `test:neon-db` und `test:e2e` immer gegen den isolierten Branch
`migration-test` ausführen. Der DB-Smoke-Test ist opt-in und darf niemals gegen
die Produktion laufen. Aktueller Stand der unabhängigen Lead-Checks: `npm test`
mit **28 Dateien / 270 Tests**, TypeScript und Lint sauber,
Produktionsabhängigkeiten ohne bekannte Schwachstellen, Build mit Next.js 16.4.6
und **38 Seiten**, Playwright **48 bestanden / 1 bewusster Skip** für persistente
Admin-Zugangsdaten, separater autorisierter Admin-Lauf **3/3** und Axe ohne
Verstöße. Live geprüft: der dauerhafte IP-Limiter lieferte nach **21** Versuchen
HTTP **429** (gehashter IP-Bucket mit 21 Anfragen), und ein veröffentlichtes Bild
war anonym mit **200** abrufbar, nach dem Unpublish sofort mit **401**; alle
Fixtures wurden bereinigt. Der Build meldet eine `pg`-Warnung zu künftigen
SSL-Modi; das aktuelle Verhalten ist verify-full, die Warnung ist ein Risiko für
ein künftiges Dependency-Update, kein aktueller Fehler.

Die Security-Review-Runde 2 hat zwei weitere Probleme gefunden: die relative
Bildvalidierung im Bewohnerbereich und unbegrenztes Wachstum abgelaufener
IP-Rate-Limit-Buckets. Beide sind korrigiert. Die abschließende unabhängige
Re-Review hat das Paket mit **APPROVED** freigegeben.

Vercel:

- Die bestehende Produktion ist noch nicht auf Neon umgestellt.
- Es wurden keine Änderungen an der Produktionskonfiguration deployed.
- Vor einer Umstellung müssen Neon-Migrationen, Auth, privater Speicher und alle
  Rollen-Flows auf dem Zielbranch verifiziert werden.
- In Vercel dürfen keine Supabase-Variablen mehr gesetzt sein.
- Ein Redesign-Feature-Flag wird nicht benötigt; die freigegebenen AVIF-Derivate
  werden direkt aus `public/images/redesign/` ausgeliefert.
- Ein Cutover ist damit nur durch ausdrückliche Freigabe/Config-Switch, die
  Bereitstellung echter Neon-Admin-Konten samt passender Rollen-/Community-Zeilen
  in `public.user_profiles` und die übliche Launch-Validierung blockiert, nicht
  durch Quelldaten. Die Projektfotografie wurde am 2026-12-03 freigegeben;
  Bildrechte sind kein Cutover-Blocker mehr.

---

## Betriebsvorbereitung (neuer Neon-Zustand)

Supabase ist bewusst stillgelegt, enthält keine relevanten Daten und ist keine
Migrationsquelle. Es gibt **nichts**, das aus Supabase übertragen oder erhalten
werden müsste; ein Legacy-Transfer ist weder erforderlich noch vorgesehen. Die
Neon-Umgebung startet mit einem neuen Daten-, Auth- und Speicherzustand.

Vor dem Produktivbetrieb sind daher rein operative Schritte nötig, keine
Datenmigration:

- Neon-Admin-Konten sowie die passenden, minimal berechtigten Rollen- und
  Community-Zeilen in `public.user_profiles` explizit anlegen.
- Gewünschte Startinhalte bei Bedarf neu erfassen.
- Neon Auth und den privaten Bucket `uploads` auf dem Zielbranch bereitstellen.

Es wurden **keine echten Produktionsdaten** übernommen; es waren auch keine
erforderlich.

---

## Bilder

Die Projektfotografie wurde vom Auftraggeber am **2026-12-03** zur Verwendung
freigegeben. Die optimierten AVIF-Derivate liegen unter
`public/images/redesign/` und werden ohne Feature-Flag ausgeliefert. Die
hochauflösenden Originale bleiben lokal in `Bilder/redesign-sources/` und werden
nie importiert. Details zu Quellen, Credit-Angaben und Freigabestatus:
`docs/redesign/IMAGE_SOURCES.md`; Deployment-Regeln:
`docs/redesign/DEPLOYMENT_NOTES.md`.

---

## Historischer Hinweis

Das frühere `supabase/`-Verzeichnis mit den Legacy-SQL-Dateien wurde entfernt und
ist nur noch in der Git-Historie dokumentiert. Es ist keine aktuelle
Setup-Anleitung. Aktuelle Architektur und Betriebsanweisungen stehen in diesem
Dokument, in `README.md` und in `docs/redesign/QA_REPORT.md`.
