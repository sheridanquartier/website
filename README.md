# Sheridan Quartier – Nachbarschaftsplattform

Next.js-Anwendung für das Sheridan Quartier in Augsburg. Die Plattform verbindet
die drei Baugemeinschaften Sheridan Park & Junia, wagnisSHARE und WOGENAU mit
öffentlichen Projektseiten, einem passwortgeschützten Bewohnerbereich und einem
Adminbereich pro Gemeinschaft.

Die Anwendung wurde von Supabase auf Neon PostgreSQL, Neon Managed Auth und
privaten Neon-Objektspeicher umgestellt. Die bestehende Vercel-Produktion ist noch
**nicht** auf Neon umgestellt. Supabase ist inzwischen bewusst außer Betrieb
genommen, enthält keine relevanten Daten und ist keine Migrationsquelle. Es
musste **nichts** aus Supabase übertragen oder erhalten werden; es wurden auch
keine echten Inhalte, Konten oder Passwörter übernommen. Vor dem Produktivbetrieb
müssen Neon-Admin-Konten, Rollenprofile und gewünschte Startinhalte ausdrücklich
neu angelegt werden; dazu siehe [Betriebsvorbereitung](#betriebsvorbereitung).

## Technik

| Technologie | Zweck |
|---|---|
| Next.js 16 (App Router) | Framework, Routing, Server Components |
| React 19 + TypeScript | UI und Typsicherheit |
| Tailwind CSS | Styling |
| Neon PostgreSQL | Datenbank, serverseitig über `pg` |
| Neon Managed Auth (`@neon/auth`) | Admin-Anmeldung (Better Auth) |
| jose (HS256 JWT) | Cookie-Session für den gemeinsamen Bewohnerbereich |
| Privater Neon-Objektspeicher (S3-kompatibel) | Bild-Uploads über AWS SDK |
| Vercel | Deployment-Ziel |

### Architekturregeln

- PostgreSQL ist ausschließlich serverseitig erreichbar. Die Anwendung nutzt den
  gepoolten `DATABASE_URL`-String; Migrationen nutzen `DATABASE_URL_UNPOOLED`.
- Autorisierung passiert in Anwendungscode und wird über
  `public.user_profiles` (Rolle und Community) abgeleitet. Es gibt keine
  browserlesbaren Supabase-Clients und keine RLS-Abhängigkeit mehr.
- Admin-Sessions kommen von Neon Managed Auth. Ein gültiges Login allein gewährt
  keine Adminrechte; die Rolle muss explizit in `public.user_profiles` stehen.
- Bewohner melden sich weiterhin mit dem gemeinsamen `INTERNAL_PASSWORD` an. Die
  Session ist ein signiertes HttpOnly-Cookie auf Basis von `COOKIE_SECRET`.
- Hochgeladene Bilder liegen im **privaten** Bucket `uploads` und werden nur über
  die authentifizierte Route `/api/files/...` ausgeliefert. Neue Uploads erzeugen
  ausschließlich geschützte, same-origin Pfade. Direkter anonymer Zugriff auf den
  Bucket wird mit HTTP 403 abgewiesen.
- Das frühere `supabase/`-Verzeichnis mit den Legacy-SQL-Dateien wurde entfernt.
  Die Laufzeit ist Neon-only; die einzige verbleibende Supabase-Abhängigkeit ist
  das transitive `@supabase/auth-js` innerhalb von `@neon/auth`.

## Öffentliche und interne Bereiche

### Öffentlich

- `/` – Startseite mit Projektübersicht und Neuigkeiten
- `/projekte/...` – Projektseiten der drei Gemeinschaften
- `/neuigkeiten` und `/neuigkeiten/[slug]` – Blog
- `/quartier`, `/impressum`, `/datenschutz`, `/login`

### Bewohnerbereich (`/intern/*`)

Geschützt durch das gemeinsame Bewohnerpasswort:

- Dashboard, Schwarzes Brett, Skills, Verleihpool, Kalender
- Raumbuchungen inklusive Gästeappartement und Gemeinschaftsraum

### Adminbereich (`/admin/*`)

Geschützt durch Neon Managed Auth und die Rolle in `public.user_profiles`:

- Dashboard, Blog, Kalender, Schwarzes Brett, Skills, Verleihpool
- `community_admin` sieht und bearbeitet nur die eigene Community;
  `superadmin` darf alle Communities verwalten.

## Lokale Einrichtung

### 1. Repository und Abhängigkeiten

```bash
git clone <repository-url>
cd Quartiersvernetzung
npm install
```

### 2. Umgebungsvariablen

```bash
cp .env.local.example .env.local
```

`.env.local.example` enthält nur Variablennamen und Kommentare, keine Werte.
Server-only:

- `DATABASE_URL` – gepoolte Neon-Verbindung für die Anwendung
- `DATABASE_URL_UNPOOLED` – direkte Verbindung für Migrationen
- `NEON_AUTH_BASE_URL`, `NEON_AUTH_JWKS_URL`,
  `NEON_AUTH_COOKIE_SECRET` – Neon Managed Auth
- `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_ENDPOINT_URL_S3`,
  `AWS_REGION` – privater S3-kompatibler Objektspeicher
- `INTERNAL_PASSWORD`, `COOKIE_SECRET` – Bewohner-Login; das Cookie-Secret muss
  mindestens 32 Zeichen lang sein

Public (werden beim Build in den Browser-Bundle eingebettet):

- `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_BASE_URL`

Niemals echte Secrets in `.env.local.example`, Dokumentation, Logs oder
Client-Bundles schreiben.

### 3. Neon einrichten

Die Neon CLI wird projektbezogen verwendet. Die folgenden Befehle sind die
übliche Reihenfolge; Details stehen in `neon <command> --help`.

```bash
neon login
neon init -y
neon link
neon branches create migration-test
neon checkout migration-test
```

Der Branch `migration-test` ist der aktuelle Testbranch. `neon.ts` setzt für
neue Nicht-Default-Branches eine TTL von 7 Tagen; der Testbranch ist damit kein
Produktionsbranch. Free-Plan-Ressourcen und Branch-TTLs sollten vor jedem
längeren Testlauf geprüft werden.

Auth und privaten Bucket auf dem Branch bereitstellen:

```bash
neon neon-auth enable
neon buckets create uploads
```

Die Datei `neon.ts` deklariert `auth: true` und den Bucket `uploads` als
`private`; `neon deploy` wendet diese Policy auf den aktuellen Branch an.

```bash
neon connection-string migration-test --pooled
neon connection-string migration-test
```

Die erste Ausgabe ist für `DATABASE_URL`, die zweite für
`DATABASE_URL_UNPOOLED` vorgesehen. Verbindungszeichenfolgen niemals in Issues,
Logs oder Commits kopieren.

### 4. Datenbankmigrationen

```bash
npm run db:migrate
```

`scripts/neon-migrate.mjs`:

- liest ausschließlich `DATABASE_URL_UNPOOLED`,
- nimmt ein Advisory Lock für den gesamten Lauf,
- führt jede Migration in einer eigenen Transaktion aus,
- speichert Dateiname und SHA-256-Prüfsumme in `schema_migrations`,
- verweigert bereits angewendete, nachträglich geänderte Migrationen.

Auf dem Testbranch `migration-test` angewendet sind aktuell:

- `migrations/0001_neon_initial.sql` – Tabellen, Enums, Indizes, Trigger,
  Raumbuchungs-Exclusion-Constraint und serverseitige Rechte
- `migrations/0002_auth_profile_id.sql` – `user_profiles.id` als TEXT für
  opake Neon-Auth-IDs
- `migrations/0003_security_corrections.sql` – weitere Auth-Prinzipal-Spalten
  als TEXT sowie die gehashte, dauerhafte Rate-Limit-Tabelle
  `rate_limit_buckets`

Der DB-Smoke-Test ist opt-in und läuft vollständig in einer zurückgerollten
Transaktion. Er ist **nur** für den isolierten Testbranch `migration-test`
gedacht und darf **niemals** gegen die Produktion laufen:

```bash
NEON_SMOKE_TEST=1 npm run test:neon-db
```

## Lokale Befehle und Prüfungen

```bash
npm run dev                      # lokaler Entwicklungsserver
npm test                         # Vitest-Unit-/Integrationstests
npx tsc --noEmit                 # TypeScript-Prüfung
npm run lint                     # ESLint
npm run build                    # Produktionsbuild
npm audit --omit=dev             # Laufzeit-Abhängigkeiten prüfen
npm run db:migrate               # Migrationen über DATABASE_URL_UNPOOLED anwenden
NEON_SMOKE_TEST=1 npm run test:neon-db   # DB-Smoke-Test, nur Testbranch
npm run test:e2e                 # Playwright-End-to-End-Tests
```

`db:migrate`, `test:neon-db` und `test:e2e` immer gegen den isolierten Branch
`migration-test` ausführen. Der DB-Smoke-Test ist opt-in und darf niemals gegen
die Produktion laufen.

Aktueller integrierter Stand der unabhängigen Lead-Checks: `npm test` mit
**29 Dateien / 281 Tests**, TypeScript und Lint sauber, Produktionsabhängigkeiten
ohne bekannte Schwachstellen, Build mit **38 Seiten**, Playwright **48 bestanden /
1 bewusster Skip** für persistente Admin-Zugangsdaten, separater autorisierter
Admin-Lauf **3/3** und Axe ohne Verstöße.

Der Build ist ohne echte Remote-Dienste möglich, weil Servermodule ihre
Umgebung erst zur Laufzeit validieren. Der PostgreSQL-Pool wird erst beim ersten
tatsächlichen `query()`/`withTransaction()`-Aufruf erzeugt; der Import einer API-
Route oder eines Repositories benötigt kein `DATABASE_URL`. Für echte Upload-,
Auth- und DB-Flows werden die Neon-Werte in `.env.local` benötigt.

> **Wichtig:** Ein erfolgreicher Build ohne `DATABASE_URL` ist **kein**
> funktionierendes Deployment. In Vercel müssen `DATABASE_URL` und die übrigen
> Neon-Variablen für die Umgebungen **Preview und Production** getrennt gesetzt
> und geprüft werden. Fehlt `DATABASE_URL` zur Laufzeit, schlagen
> datenbankgestützte Routen bewusst mit der generischen Meldung
> `DATABASE_URL ist nicht konfiguriert.` fehl.

## Deployment auf Vercel

Die bestehende Vercel-Produktion läuft weiterhin auf dem bisherigen Stand und
wurde **nicht** auf Neon umgestellt. Ein Neon-Deploy auf Vercel ist ein separater,
bewusster Schritt:

1. Neon-Projekt und Branch (`migration-test`) verifizieren.
2. Migrationen mit `npm run db:migrate` anwenden.
3. Autorisierte Neon-Admin-Identitäten neu anlegen; niemals Test-Fixtures oder
   Testkonten wiederverwenden.
4. In `public.user_profiles` die passenden, minimal berechtigten Rollen- und
   Community-Zeilen einfügen und verifizieren (`community_admin` nur für die
   eigene Community, `superadmin` nur wo nötig).
5. Admin-Login sowie Community-/Projekt-Isolation testen.
6. In Vercel alle Server- und Public-Variablen aus `.env.local.example` setzen.
   Keine Supabase-Variablen mehr konfigurieren.
7. Kein Redesign-Feature-Flag konfigurieren; die freigegebenen AVIF-Derivate
   werden ohne Laufzeit-Flag ausgeliefert.
8. Erst nach erfolgreichen Checks und einer bewussten Freigabe den Vercel-
   Produktionsbranch auf den Neon-Stand umstellen.
9. Öffentliche Routen, Bewohner-Login, Admin-Login und je einen Lese-/Schreib-
   Flow pro Rolle smoke-testen.

Der Lead hat für die bisherige Produktionskonfiguration **keine Änderungen**
deployt. Es gibt weiterhin keine umgestellte Produktions-Domain; eine
Datenübernahme war nicht erforderlich. Der Produktions-Cutover ist damit nur noch
durch die ausdrückliche Freigabe/den Config-Switch, die Bereitstellung echter
Neon-Admin-Konten samt passender Rollen-/Community-Zeilen in
`public.user_profiles` und die übliche Launch-Validierung blockiert – nicht durch
Quelldaten. Die Projektfotografie wurde am 2026-12-03 freigegeben; Bildrechte sind
kein Cutover-Blocker mehr.

Die Security-Review-Runde 2 hat zwei weitere Probleme gefunden: die relative
Bildvalidierung im Bewohnerbereich und unbegrenztes Wachstum abgelaufener
IP-Rate-Limit-Buckets. Beide sind korrigiert. Die abschließende unabhängige
Re-Review hat das Paket mit **APPROVED** freigegeben.

## Betriebsvorbereitung

Supabase ist bewusst stillgelegt, enthält keine relevanten Daten und ist keine
Migrationsquelle. Es gibt **nichts**, das aus Supabase übertragen oder erhalten
werden müsste; ein Legacy-Transfer ist weder erforderlich noch vorgesehen. Die
Neon-Umgebung startet mit einem neuen Daten-, Auth- und Speicherzustand.

Vor dem Produktivbetrieb sind daher rein operative Schritte nötig, keine
Datenmigration:

- Neon-Admin-Konten sowie die zugehörigen, minimal berechtigten Rollen- und
  Community-Zeilen in `public.user_profiles` explizit anlegen.
- Gewünschte Startinhalte (z. B. Blogbeiträge, Events, Tafel-Einträge) bei Bedarf
  neu erfassen.
- Neon Auth und den privaten Bucket `uploads` auf dem Zielbranch bereitstellen.

Es wurden **keine echten Produktionsdaten** übernommen; es waren auch keine
erforderlich.

## Bilder und öffentliche Bereitstellung

Die Projektfotografie wurde vom Auftraggeber am **2026-12-03** zur Verwendung
freigegeben. Die optimierten AVIF-Derivate liegen unter
`public/images/redesign/` und werden öffentlich ausgeliefert.

- Die hochauflösenden Originale liegen weiterhin nur in
  `Bilder/redesign-sources/` (git-ignoriert) und werden nie importiert.
- Nur die optimierten, geprüften Derivate sind getrackt und öffentlich.
- Die Anwendung liest die Bildpfade ohne Feature-Flag; ein Redesign-Flag ist
  nicht erforderlich.
- Details zu Quellen, Credit-Angaben, Motiven und Freigabestatus stehen in
  `docs/redesign/IMAGE_SOURCES.md`.
- WOGENAU-Baustellenbilder und die Visualisierung bleiben lokal und werden nicht
  als aktuelle Fotografie veröffentlicht.

## Weitere Dokumentation

- `ENTWICKLUNG.md` – technische Entwicklungsdokumentation
- `docs/redesign/QA_REPORT.md` – verifizierter Migrations- und QA-Stand
- `docs/redesign/DEPLOYMENT_NOTES.md` – Deployment- und Asset-Regeln
- `docs/redesign/IMAGE_SOURCES.md` – Freigabe- und Quellenmanifest

## Lizenz

Dieses Projekt ist für das Sheridan Quartier Augsburg entwickelt worden.
