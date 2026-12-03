# Neon-Einrichtung für Sheridan Quartier

Diese Anleitung beschreibt die Einrichtung und Prüfung der bereits vorhandenen Neon-Umgebung für das Projekt **Sheridan Quartier**.

## 1. Projektübersicht

| Einstellung | Wert |
|---|---|
| Neon-Projekt | `QuartiersApp` |
| Organization ID | `org-hidden-voice-25961432` |
| Project ID | `muddy-salad-43096656` |
| Produktionsbranch | `production` |
| Testbranch | `migration-test` |
| Region | AWS Europe Central 1 (Frankfurt) |
| Tarif | Free |
| PostgreSQL | aktiviert |
| Managed Auth | aktiviert |
| Object Storage | aktiviert |
| Bucket | `uploads`, privat |

Supabase ist stillgelegt und enthält keine relevanten Daten. Es ist keine Übernahme aus Supabase erforderlich.

> **Wichtig:** Für Entwicklung, Migrationen und schreibende Tests zunächst ausschließlich `migration-test` verwenden. Konten und `public.user_profiles`-Zeilen auf `migration-test` sind temporär und werden nicht zu Produktionskonten. Der Vercel-Produktionsbetrieb darf erst nach einer ausdrücklich freigegebenen Umschaltung auf Neon `production` wechseln.

## 2. Voraussetzungen

Benötigt werden:

- Node.js >= 20.19
- npm
- Neon CLI (aktuell geprüft mit Neon CLI 9.11.4)
- Zugriff auf das bestehende Neon-Projekt
- eine lokale, nicht eingecheckte Env-Datei (`.env` oder `.env.local`)

Neon CLI prüfen:

```bash
neon --version
neon status
```

Falls die Anmeldung fehlt:

```bash
neon login
```

Die daraufhin geöffnete Browser-Anmeldung abschließen.

## 3. Testbranch aktivieren

Vor jedem schreibenden Schritt sind zwei Dinge getrennt zu prüfen: der Neon-Kontext (`neon status`) und das tatsächliche Pull-Ergebnis der Branch-Umgebungsvariablen. `neon status` allein stellt nicht sicher, dass `npm run db:migrate` oder der Smoke-Test gegen denselben Branch laufen.

Aktuellen Neon-Kontext prüfen:

```bash
neon status
```

Für lokale Entwicklung und Tests den isolierten Testbranch aktivieren und die Branch-Umgebungsvariablen ausdrücklich pullen:

```bash
neon checkout migration-test --env-pull
neon status
```

`--env-pull` ist in Neon CLI 9.11.4 standardmäßig aktiv; trotzdem immer explizit angeben. Die Pull-Ausgabe beobachten und erst fortfahren, wenn der aktive Branch `migration-test` ist und der Pull erfolgreich gemeldet wurde.

Der Checkout ändert den Neon-Kontext und schreibt die Branch-Variablen in eine lokale `.env` (laut CLI-Hilfe). Er ersetzt keine bereits gesetzten Prozessvariablen und keine abweichenden Werte in `.env.local`; diese haben Vorrang.

### Branch-Bindung ohne Secret-Ausgabe prüfen

`DATABASE_URL_UNPOOLED` ist ein Secret und darf nicht ausgegeben werden. Zur Kontrolle nur den Hostnamen aus der lokalen Umgebungsdatei lesen und mit den Compute-Hosts des Branches vergleichen:

```bash
node --input-type=module -e "import nextEnv from '@next/env'; nextEnv.loadEnvConfig(process.cwd()); console.log(new URL(process.env.DATABASE_URL_UNPOOLED).hostname)"
neon postgres computes list --branch migration-test --output json
```

Der ausgegebene Hostname muss in der JSON-Ausgabe zum Branch `migration-test` gehören (`hosts.read_write_host` beziehungsweise `branch_id`/`branch_slug`). Wenn `neon checkout --env-pull` in eine andere lokale Datei geschrieben hat, die dortige Datei verwenden. Stimmen Host und Branch nicht überein, nicht migrieren und die lokale Umgebungsdatei bewusst korrigieren.

## 4. Neon-Dienste prüfen

```bash
neon neon-auth status
neon bucket list
neon postgres computes list
```

`neon bucket list` ist in Neon CLI 9.11.4 verifiziert; die Aliase `bucket` und `buckets` funktionieren.

Erwartet werden:

- Neon Managed Auth ist aktiv.
- Der Bucket `uploads` existiert und ist privat.
- PostgreSQL ist dem Branch `migration-test` zugeordnet.

## 5. Lokale Umgebungsvariablen

Die lokalen Env-Dateien `.env` und `.env.local` sind Git-ignoriert und dürfen niemals committed werden. Eine Vorlage liegt unter `.env.local.example`.

Erforderliche Variablennamen:

```dotenv
# PostgreSQL – nur serverseitig
DATABASE_URL=
DATABASE_URL_UNPOOLED=

# Neon Managed Auth
NEON_AUTH_BASE_URL=
NEON_AUTH_JWKS_URL=
NEON_AUTH_COOKIE_SECRET=

# Neon Object Storage – nur serverseitig
AWS_ACCESS_KEY_ID=
AWS_SECRET_ACCESS_KEY=
AWS_ENDPOINT_URL_S3=
AWS_REGION=

# Bestehender Bewohnerzugang
INTERNAL_PASSWORD=
COOKIE_SECRET=

# Öffentliche Konfiguration
NEXT_PUBLIC_SITE_URL=http://localhost:3000
NEXT_PUBLIC_BASE_URL=http://localhost:3000
```

`NEXT_PUBLIC_BASE_URL` ist die Origin, gegen die absolute geschützte Datei-URLs validiert werden; sie ist normalerweise identisch mit `NEXT_PUBLIC_SITE_URL` (lokal und in Produktion). Fehlt sie, fällt die Bildvalidierung auf `NEXT_PUBLIC_SITE_URL` zurück.

Die Neon-Verbindungs-, Auth- und Storage-Werte werden durch den expliziten `neon checkout <branch> --env-pull` in eine lokale `.env` geschrieben. `npm run db:migrate` und `npm run test:neon-db` laden die lokale Umgebung über `@next/env`; maßgeblich sind die tatsächlich geladenen Prozesswerte (vorhandene `process.env`-Werte haben Vorrang, danach `.env.local`, dann `.env`) und nicht der Neon-Kontext allein. Wenn eine ältere `.env.local` abweichende Werte enthält, hat sie Vorrang vor `.env`; dann die Datei bewusst aktualisieren und die Branch-Bindung erneut prüfen.

### Cookie-Secrets erzeugen

Für `NEON_AUTH_COOKIE_SECRET` und `COOKIE_SECRET` jeweils einen eigenen Wert erzeugen:

```bash
openssl rand -base64 48
```

Beide Werte müssen mindestens 32 Zeichen lang sein und dürfen nicht identisch sein.

### Sicherheitsregeln

- Keine Secrets in Git, Dokumentation, Screenshots oder Chat kopieren.
- `DATABASE_URL_UNPOOLED` nur für Migrationen und kontrollierte Wartung verwenden.
- Datenbank- und Storage-Zugangsdaten niemals an den Browser ausliefern.
- Ein Redesign-Feature-Flag ist nicht erforderlich; die freigegebenen AVIF-Derivate werden ohne Laufzeit-Flag ausgeliefert.

## 6. Datenbankschema anwenden

Vor jeder Migration beide Prüfungen ausführen: Neon-Kontext und expliziten Env-Pull. `neon status` allein genügt nicht.

```bash
neon status
neon checkout migration-test --env-pull
neon status
```

Pull-Ergebnis beobachten und die Branch-Bindung von `DATABASE_URL_UNPOOLED` wie in Abschnitt 3 prüfen. `npm run db:migrate` liest `DATABASE_URL_UNPOOLED` aus dem Prozess beziehungsweise der von `@next/env` geladenen lokalen Umgebung (`.env.local`, danach `.env`); es verwendet nicht den Neon-Kontext als Verbindungsziel.

Migrationen anwenden:

```bash
npm run db:migrate
```

Bei bereits aktuellem Schema lautet die Ausgabe sinngemäß:

```text
Überspringe bereits angewendete Migration: 0001_neon_initial.sql
Überspringe bereits angewendete Migration: 0002_auth_profile_id.sql
Überspringe bereits angewendete Migration: 0003_security_corrections.sql
Keine ausstehenden Migrationen.
```

Die Migrationen sind versioniert und durch Prüfsummen geschützt. Bereits angewendete Migrationsdateien dürfen nicht nachträglich verändert werden.

## 7. Datenbank-Smoke-Test

Den Smoke-Test ausschließlich auf `migration-test` ausführen. Auch hier vorher Neon-Kontext und expliziten Env-Pull prüfen:

```bash
neon status
neon checkout migration-test --env-pull
neon status
NEON_SMOKE_TEST=1 npm run test:neon-db
```

Der Smoke-Test nutzt primär `DATABASE_URL_UNPOOLED` (Fallback `DATABASE_URL`) aus derselben lokal geladenen Umgebung wie die Migration, nicht den Neon-Kontext allein.

Geprüft werden:

- Verbindung und Berechtigungen
- Lesen, Erstellen, Aktualisieren und Löschen
- Transaktionen und Rollback
- Sicherheitskorrekturen
- atomarer Doppelbuchungsschutz
- Freigabe stornierter Buchungszeiträume
- vollständige Bereinigung der Testdaten

> Den Smoke-Test niemals ungeprüft gegen den Branch `production` ausführen.

## 8. Lokale Auth-Domain erlauben

Für lokale Auth-Tests:

```bash
neon neon-auth domain allow-localhost enable
neon neon-auth domain allow-localhost get
```

Vor dem späteren Produktivstart muss zusätzlich die tatsächliche öffentliche Vercel-Domain als vertrauenswürdige Auth-Domain eingetragen werden.

Preview-Domains dürfen nur eingetragen werden, wenn sie zugriffsgeschützt und ausdrücklich freigegeben sind.

## 9. Admin-Konten für Test und Produktion

Die Anwendung akzeptiert genau diese vier festen Benutzernamen und synthetischen Auth-E-Mails:

| Benutzername | Auth-E-Mail | Vorgesehene Rolle |
|---|---|---|
| `SPuJ` | `spuj@quartier-admin.local` | Community Admin |
| `WagnisShare` | `wagnisshare@quartier-admin.local` | Community Admin |
| `Wogenau` | `wogenau@quartier-admin.local` | Community Admin |
| `Admin` | `admin@quartier-admin.local` | Superadmin |

Es gibt keine freie Registrierung weiterer Admin-Logins. Jedes der vier Konten muss genau einer namentlich benannten verantwortlichen Person zugeordnet werden; Zugangsdaten dürfen nicht geteilt werden. Wenn mehrere individuelle Administratoren pro Projekt gewünscht sind, muss zuerst das Login-Mapping der Anwendung refaktoriert werden. Mit dem aktuellen Stand ist das nicht möglich.

Für jedes Admin-Konto sind zwei voneinander getrennte Schritte erforderlich:

1. Benutzer in Neon Managed Auth anlegen und ein sicheres Passwort setzen.
2. Dieselbe Benutzer-ID in `public.user_profiles` mit Rolle und Projektzuordnung eintragen.

Eine gültige Auth-Session allein erteilt keine Administrationsrechte.

### Temporäre Testkonten auf migration-test

Testkonten und Test-Fixtures auf `migration-test` sind ausdrücklich temporär. Sie klar kennzeichnen, nur für Tests verwenden und nach Abschluss vollständig löschen (Managed Auth und `public.user_profiles`). Sie dürfen niemals in Produktion wiederverwendet werden.

### Produktive Konten auf production

Produktive Admin-Identitäten und produktive `public.user_profiles`-Zeilen werden separat und erst nach ausdrücklicher Produktionsfreigabe angelegt: erst `neon status`, dann `neon checkout production --env-pull`, Pull-Ergebnis beobachten, Migration ausführen, danach reale Produktionskonten in Neon Managed Auth und die passenden Zeilen in `public.user_profiles` auf dem Branch `production` provisionieren. Testbranch-Konten werden nicht automatisch zu Produktionskonten.

Die folgenden SQL-Beispiele gelten für den jeweils aktiven Branch. Vor jedem SQL-Schreibvorgang `neon status` und `neon checkout <branch> --env-pull` ausführen, das Pull-Ergebnis beobachten und die Branch-Bindung prüfen; `neon status` allein genügt nicht.

### Community Admin für Sheridan Park & Junia

```sql
INSERT INTO public.user_profiles (
  id,
  role,
  community,
  display_name
)
VALUES (
  '<NEON-AUTH-USER-ID>',
  'community_admin',
  'sheridan-junia',
  'Sheridan Park & Junia'
);
```

### Community Admin für wagnisSHARE

```sql
INSERT INTO public.user_profiles (
  id,
  role,
  community,
  display_name
)
VALUES (
  '<NEON-AUTH-USER-ID>',
  'community_admin',
  'wagnisshare',
  'wagnisSHARE'
);
```

### Community Admin für WOGENAU

```sql
INSERT INTO public.user_profiles (
  id,
  role,
  community,
  display_name
)
VALUES (
  '<NEON-AUTH-USER-ID>',
  'community_admin',
  'wogenau',
  'WOGENAU'
);
```

### Superadmin

```sql
INSERT INTO public.user_profiles (
  id,
  role,
  community,
  display_name
)
VALUES (
  '<NEON-AUTH-USER-ID>',
  'superadmin',
  NULL,
  'Quartiersadministration'
);
```

Erlaubte Community-Werte:

```text
sheridan-junia
wagnisshare
wogenau
```

### Regeln für Admin-Konten

- Keine temporären Testkonten oder Test-Fixtures in Produktion wiederverwenden.
- Jedes der vier festen Konten genau einer benannten verantwortlichen Person zuordnen; Zugangsdaten nicht teilen.
- Keine zusätzlichen individuellen Admin-Logins ohne vorherige Refaktorierung des Login-Mappings.
- Community-Admins nur ihrem eigenen Projekt zuordnen.
- `superadmin` nur vergeben, wenn projektübergreifende Administration tatsächlich erforderlich ist.
- Nach der Einrichtung Anmeldung, Rolle und Projektisolation testen.
- Temporäre Testkonten nach Abschluss vollständig löschen.

## 10. Anwendung lokal starten

```bash
npm install
npm run dev
```

Lokale URLs:

```text
http://localhost:3000
http://localhost:3000/login
http://localhost:3000/admin/login
```

## 11. Vollständige lokale Prüfung

```bash
npm test
npx tsc --noEmit
npm run lint
npm audit --omit=dev
npm run build
npm run test:e2e
```

Verifizierter Projektstand zum Zeitpunkt dieser Anleitung:

- 29 Testdateien
- 281 Unit- und Regressionstests
- 38 Build-Routen
- 0 bekannte Produktionsabhängigkeits-Schwachstellen
- 0 Axe-Verstöße auf Startseite, Login und Dashboard

## 12. Öffentliche Projektbilder

Die Projektfotografie wurde am 2026-12-03 vom Auftraggeber zur Verwendung freigegeben. Die optimierten AVIF-Derivate liegen unter `public/images/redesign/` und sind getrackt; die hochauflösenden Originale bleiben lokal in `Bilder/redesign-sources/`.

Lokale Vorschau:

```bash
npm run dev
```

Der Ordner `Bilder/` mit den hochauflösenden Originaldateien ist Git-ignoriert. Ein Redesign-Feature-Flag wird nicht mehr benötigt.

## 13. Produktionsvorbereitung

Vor einem Wechsel von Vercel auf Neon `production` müssen alle folgenden Punkte erfüllt sein:

1. Der Produktionswechsel wurde ausdrücklich freigegeben.
2. `neon status`, `neon checkout production --env-pull` und die Branch-Bindung von `DATABASE_URL_UNPOOLED` wurden geprüft; das Pull-Ergebnis wurde beobachtet.
3. Migrationen wurden kontrolliert auf `production` angewendet.
4. Separate reale Neon-Managed-Auth-Identitäten für `production` wurden angelegt; keine Testkonten oder Test-Fixtures.
5. Passende produktive `public.user_profiles`-Rollen und Community-Zuordnungen wurden auf `production` eingetragen.
6. Admin-Login und Projektisolation wurden auf `production` geprüft.
7. Temporäre Testkonten auf `migration-test` wurden gelöscht.
8. Die Produktionsdomain ist in Neon Managed Auth freigegeben.
9. Die Vercel-Umgebungsvariablen zeigen auf Neon `production`.
10. Der Production Build ist erfolgreich.
11. Die Projektfotografie ist freigegeben (2026-12-03); die getrackten AVIF-Derivate unter `public/images/redesign/` sind öffentlich und die Originale bleiben lokal.
12. Es ist kein Redesign-Feature-Flag gesetzt oder erforderlich.
13. Das bestehende öffentliche Deployment wurde nicht unbeabsichtigt ersetzt.

## 14. Produktionsbranch vorbereiten

Erst nach Freigabe. Vor dem Schreiben beide Prüfungen ausführen:

```bash
neon status
neon checkout production --env-pull
neon status
```

Pull-Ergebnis beobachten und die Branch-Bindung von `DATABASE_URL_UNPOOLED` wie in Abschnitt 3 prüfen. `neon status` allein reicht nicht.

Danach:

```bash
npm run db:migrate
npm run build
```

Anschließend produktive Managed-Auth-Identitäten und produktive `public.user_profiles`-Zeilen separat auf `production` anlegen; Testbranch-Konten nicht übernehmen. Danach die produktiven Vercel-Variablen kontrolliert aktualisieren. Keine Secrets aus `.env.local` manuell in öffentliche Logs oder Dokumentation kopieren.

## 15. Empfohlene Reihenfolge

1. `neon status`, `neon checkout migration-test --env-pull` ausführen und Pull-Ergebnis beobachten.
2. `.env.local` beziehungsweise `.env` kontrollieren (`DATABASE_URL_UNPOOLED`, `NEXT_PUBLIC_BASE_URL`).
3. `npm run db:migrate` ausführen.
4. `NEON_SMOKE_TEST=1 npm run test:neon-db` ausführen.
5. Temporäre Test-Admin-Konten auf `migration-test` anlegen.
6. `public.user_profiles` auf `migration-test` eintragen.
7. Admin-Login und Projektisolation lokal prüfen.
8. Temporäre Testkonten vollständig löschen.
9. Gesamte Test- und Build-Suite ausführen.
10. Bildrechte klären.
11. Produktionswechsel freigeben lassen.
12. `neon status`, `neon checkout production --env-pull` ausführen und Pull- sowie Branch-Bindung prüfen.
13. Migrationen kontrolliert auf `production` anwenden.
14. Reale Produktions-Identitäten und `public.user_profiles` separat auf `production` anlegen.
15. Produktions-Login und Projektisolation prüfen.
16. Erst danach Vercel kontrolliert auf Neon `production` umstellen.

## Weiterführende Projektdokumentation

- [`README.md`](../README.md)
- [`ENTWICKLUNG.md`](../ENTWICKLUNG.md)
- [`docs/redesign/QA_REPORT.md`](redesign/QA_REPORT.md)
- [`docs/redesign/DEPLOYMENT_NOTES.md`](redesign/DEPLOYMENT_NOTES.md)
- [`docs/redesign/IMAGE_SOURCES.md`](redesign/IMAGE_SOURCES.md)
