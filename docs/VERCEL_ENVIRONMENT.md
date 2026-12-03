# Vercel-Umgebungsvariablen für Sheridan Quartier

Diese Anleitung beschreibt, welche Umgebungsvariablen das Projekt **Sheridan
Quartier** in Vercel benötigt und wie der Betreiber jeden Wert sicher beschafft.
Maßgeblich für die Variablennamen ist die Vorlage
[`.env.local.example`](../.env.local.example). Dort stehen nur Namen und
Kommentare, keine Werte. Echte Werte gehören ausschließlich in Vercel oder in
git-ignorierte lokale Dateien.

> **Aktueller Stand:** Die bestehende Vercel-Produktion ist noch nicht auf Neon
> umgestellt. Ein Produktions-Cutover ist ein separater, ausdrücklich
> freizugebender Schritt. Details stehen in [`README.md`](../README.md) und
> [`docs/NEON_SETUP.md`](NEON_SETUP.md).

## 1. Verbindliche Regeln

- **Production und Preview getrennt konfigurieren.** Jede Umgebung erhält ihre
  eigenen Werte. Nicht blind „All Environments“ auswählen.
- **Preview nutzt einen isolierten Neon-Branch**, niemals die Produktionsdaten.
  Geeignet ist beispielsweise der vorhandene Testbranch `migration-test` oder ein
  eigener, klar benannter Preview-Branch.
- **Server-only-Variablen niemals mit `NEXT_PUBLIC_` benennen.** Ein
  `NEXT_PUBLIC_`-Präfix würde den Wert in den Browser-Bundle einbetten.
- **Änderungen benötigen ein neues Deployment.** Insbesondere
  `NEXT_PUBLIC_SITE_URL` und `NEXT_PUBLIC_BASE_URL` werden zur Build-Zeit
  eingebettet. Ein bereits laufendes Deployment übernimmt geänderte Werte nicht
  automatisch.
- **Keine Supabase-Variablen anlegen.** Die Laufzeit ist Neon-only.
- **Kein Redesign-Feature-Flag setzen.** Die freigegebenen AVIF-Derivate werden
  ohne Laufzeit-Flag ausgeliefert.
- **`TRUST_PROXY` auf Vercel nicht setzen.** Vercel überschreibt die
  Forwarding-Header am Edge; die Anwendung nutzt dort `x-vercel-forwarded-for`.
  `TRUST_PROXY` ist nur für einen selbst betriebenen, vertrauenswürdigen
  Reverse-Proxy gedacht.
- **Secrets niemals in Git, Chat, Screenshots, Tickets oder Logs kopieren.**
  Auch nicht in dieser Datei dokumentieren.
- **Lokale Env-Dateien nicht committen.** `.env`, `.env.local` und Dateien wie
  `.env.production.local` sind git-ignoriert und bleiben lokal. Temporäre
  Pull-Dateien nach der Übertragung löschen.
- **In Vercel als „Sensitive“ markieren, soweit die UI das anbietet.** Das gilt
  für alle server-only Variablen. Sensitive-Werte können nach dem Speichern nicht
  erneut angezeigt werden; bewahre sie zusätzlich in einem Passwortmanager auf.

## 2. Variablen im Überblick

Alle folgenden Variablen stammen aus `.env.local.example` und gehören zum
vollständigen Produktionssatz.

| Variable | Sichtbarkeit | Bedeutung | Sichere Bezugsquelle bzw. Erzeugung |
|---|---|---|---|
| `DATABASE_URL` | Server-only, geheim | Gepoolte PostgreSQL-Verbindung für die laufende Anwendung (`lib/db/pool.ts`). Nicht für Migrationen verwenden. | Aus dem verifizierten Neon-Zielbranch per Env-Pull beziehen. Neon liefert diese Variable als gepoolte App-Verbindung. Nicht durch `DATABASE_URL_UNPOOLED` ersetzen und nicht selbst zusammensetzen. |
| `DATABASE_URL_UNPOOLED` | Server-only, geheim | Direkte, nicht gepoolte Verbindung. Ausschließlich für Migrationen (`npm run db:migrate`) und kontrollierte Wartung; nicht für normalen App-Traffic. | Aus demselben Neon-Zielbranch per Env-Pull beziehen. Die Anwendung selbst liest diese Variable nicht. |
| `NEON_AUTH_BASE_URL` | Server-only; URL nicht geheim, aber nicht öffentlich exponieren | Basis-URL von Neon Managed Auth. Muss HTTPS verwenden; die authentifizierende Domain muss in Neon freigegeben sein. | Aus demselben Neon-Zielbranch per Env-Pull beziehen. Nicht selbst aus einer anderen URL konstruieren. |
| `NEON_AUTH_JWKS_URL` | Server-only; URL nicht geheim, aber nicht öffentlich exponieren | Von Neon bereitgestellter JWKS-Endpunkt für die Verifikation der Auth-Tokens. Der Wert stammt aus der Neon-Konfiguration, auch wenn der eigene App-Code ihn aktuell nicht direkt liest. | Aus demselben Neon-Zielbranch per Env-Pull beziehen. Nicht manuell aus der Base-URL bauen. |
| `NEON_AUTH_COOKIE_SECRET` | Server-only, geheim | Secret zum Signieren bzw. Verschlüsseln der Neon-Auth-Session-Cookies. Mindestens 32 Zeichen. | Selbst erzeugen: `openssl rand -base64 48`. Nicht aus Neon pullen und niemals identisch mit `COOKIE_SECRET` verwenden. |
| `AWS_ACCESS_KEY_ID` | Server-only, geheim (Credential) | Zugriffsschlüssel-ID für den privaten, S3-kompatiblen Neon-Objektspeicher. | Aus demselben Neon-Zielbranch per Env-Pull beziehen (Object Storage). Nicht aus Supabase oder einem anderen Branch übernehmen. |
| `AWS_SECRET_ACCESS_KEY` | Server-only, geheim (Credential) | Zugehöriger geheimer Zugriffsschlüssel für den Objektspeicher. | Aus demselben Neon-Zielbranch per Env-Pull beziehen. Niemals in den Browser ausliefern. |
| `AWS_ENDPOINT_URL_S3` | Server-only; URL nicht geheim, aber nicht öffentlich exponieren | Branch-spezifischer HTTPS-Endpunkt des S3-kompatiblen Speichers. | Aus demselben Neon-Zielbranch per Env-Pull beziehen. Nicht selbst raten oder aus einer anderen Region ableiten. |
| `AWS_REGION` | Server-only; Region nicht geheim, aber nicht öffentlich exponieren | Region des Neon-Objektspeichers auf dem Zielbranch. | Aus demselben Neon-Zielbranch per Env-Pull beziehen. Nicht manuell setzen, wenn Neon den Wert liefert. |
| `INTERNAL_PASSWORD` | Server-only, geheim | Gemeinsames Passwort für den Bewohnerbereich. | Neu und stark im Passwortmanager wählen, alternativ mit `openssl rand -base64 48` erzeugen. Kein Testwert wie `Gemeinschaft` und keine Übernahme aus alten Deployments. Sicher an die Bewohner verteilen. |
| `COOKIE_SECRET` | Server-only, geheim | Signiert das HttpOnly-Session-Cookie des Bewohnerbereichs (HS256). Mindestens 32 Zeichen. | Selbst erzeugen: `openssl rand -base64 48`. Separat von `NEON_AUTH_COOKIE_SECRET` erzeugen; beide Werte dürfen niemals gleich sein. |
| `NEXT_PUBLIC_SITE_URL` | Public, Build-Zeit | Kanonische öffentliche HTTPS-Origin für Metadaten, Sitemap/Robots und absolute URLs. In Production die Production-Origin, in Preview die eigene stabile HTTPS-Preview-Origin. Ohne abschließenden Slash. | Production: die im Vercel-Projekt hinterlegte Production-Domain verwenden. Die bestehende Dokumentation nennt aktuell `https://sheridanquartier.vercel.app`; vor dem Eintragen im Vercel-Dashboard verifizieren. Preview: die stabile Preview-Origin des Vercel-Projekts verwenden, nicht die Production-Origin. Keine Domain erfinden. |
| `NEXT_PUBLIC_BASE_URL` | Public, Build-Zeit | Origin, gegen die absolute URLs geschützter Dateien validiert werden. In Production normalerweise identisch mit `NEXT_PUBLIC_SITE_URL`, in Preview normalerweise identisch mit der Preview-`NEXT_PUBLIC_SITE_URL`. Ohne abschließenden Slash. | Für die jeweilige Umgebung dieselbe Origin wie `NEXT_PUBLIC_SITE_URL` setzen. Die Anwendung fällt bei fehlendem Wert auf `NEXT_PUBLIC_SITE_URL` zurück; trotzdem explizit setzen. |

Server-only bedeutet: Der Wert wird nicht in den Browser-Bundle eingebettet und
gehört nicht in öffentliche Logs oder Screenshots. URLs wie
`NEON_AUTH_BASE_URL`, `NEON_AUTH_JWKS_URL`, `AWS_ENDPOINT_URL_S3` und die
`AWS_REGION` sind deshalb nicht zwingend geheim, dürfen aber trotzdem nicht
öffentlich exponiert werden. Tatsächliche Credentials und Secrets – etwa
`AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, Datenbank-Verbindungszeichenfolgen,
Cookie-Secrets und `INTERNAL_PASSWORD` – sind geheim zu behandeln.

### Wichtige Zusammenhänge

- `DATABASE_URL` ist die **gepoolte** Verbindung für die App.
  `DATABASE_URL_UNPOOLED` ist die **direkte** Verbindung und ausschließlich für
  Migration und Wartung gedacht.
- `NEON_AUTH_BASE_URL`, `NEON_AUTH_JWKS_URL`, `AWS_ACCESS_KEY_ID`,
  `AWS_SECRET_ACCESS_KEY`, `AWS_ENDPOINT_URL_S3` und `AWS_REGION` müssen alle aus
  **demselben Neon-Zielbranch** stammen. Werte aus unterschiedlichen Branches
  dürfen nicht gemischt werden.
- `NEON_AUTH_COOKIE_SECRET` und `COOKIE_SECRET` werden jeweils separat mit
  `openssl rand -base64 48` erzeugt, sind mindestens 32 Zeichen lang und niemals
  gleich. Für Preview empfiehlt es sich zusätzlich, eigene Cookie-Secrets zu
  verwenden.
- In **Production** sind `NEXT_PUBLIC_SITE_URL` und `NEXT_PUBLIC_BASE_URL` die
  kanonische HTTPS-Produktions-Origin ohne abschließenden Slash. In **Preview**
  ist es die eigene, stabile HTTPS-Preview-Origin ohne abschließenden Slash,
  nicht die Production-Origin. Innerhalb derselben Umgebung sind die beiden
  Werte normalerweise identisch. Sie enthalten keine Secrets.

## 3. Werte sicher beziehen

### 3.1 Zielbranch verifizieren

Vor jedem Pull und vor jeder Migration den Neon-Kontext prüfen. Den
Produktionsbranch nur nach ausdrücklicher Freigabe verwenden.

```bash
neon status
neon checkout production --env-pull
neon status
```

`neon status` allein reicht nicht aus. Beobachte die Pull-Ausgabe und prüfe
anschließend die tatsächliche Branch-Bindung, ohne die Verbindungszeichenfolge
auszugeben. Dafür nur den Hostnamen aus der lokal geladenen Umgebung lesen:

```bash
node --input-type=module -e "import nextEnv from '@next/env'; nextEnv.loadEnvConfig(process.cwd()); console.log(new URL(process.env.DATABASE_URL_UNPOOLED).hostname)"
neon postgres computes list --branch production --output json
```

Der ausgegebene Hostname muss zum Branch `production` gehören. Stimmen Host und
Branch nicht überein, nicht migrieren und die lokale Env-Datei bewusst
korrigieren. Beachte: `@next/env` lädt vorhandene Prozessvariablen zuerst, danach
`.env.local`, dann `.env`. Eine alte `.env.local` kann daher abweichende Werte
liefern.

`neon checkout production --env-pull` schreibt die Branch-Variablen in eine
lokale `.env` oder `.env.local`. Diese Dateien sind git-ignoriert. Für die
Übertragung nach Vercel ist eine separate, ebenfalls ignorierte Datei
übersichtlicher:

```bash
neon env pull --branch production --file .env.production.local
```

Die Datei nur im Editor öffnen und Werte direkt in Vercel einfügen. Keine
Terminalausgabe mit `cat`, `echo`, `printenv` oder ähnlichen Befehlen erzeugen.
Die temporäre Datei nach der Übertragung löschen.

### 3.2 Neon-Dienste auf dem Zielbranch bereitstellen

Die Datei [`neon.ts`](../neon.ts) deklariert `auth: true` und den privaten Bucket
`uploads`:

```ts
auth: true,
buckets: {
  uploads: { access: "private" },
},
```

Auth und privater Bucket müssen auf dem Zielbranch tatsächlich bereitgestellt
sein. Vor dem Env-Pull prüfen und bei Bedarf anwenden:

```bash
neon deploy
neon neon-auth status
neon buckets list
```

Erwartet werden aktives Neon Managed Auth und der Bucket `uploads` mit privatem
Zugriff. Fehlt etwas, auf dem Zielbranch bereitstellen, beispielsweise mit
`neon neon-auth enable` und `neon buckets create uploads`, danach erneut
`neon deploy` und die Prüfungen wiederholen. Die spätere Produktionsdomain muss
zusätzlich in Neon Managed Auth als vertrauenswürdige Auth-Domain eingetragen
sein. Preview-Domains nur eintragen, wenn sie zugriffsgeschützt und ausdrücklich
freigegeben sind.

Der Env-Pull bezieht die Neon-verwalteten Werte für PostgreSQL, Neon Auth und
Object Storage. Wenn ein in `neon.ts` deklarierter Dienst auf dem Branch noch
fehlt, meldet der Pull das und schreibt nur die übrigen Werte. In diesem Fall
zuerst den Dienst bereitstellen und den Pull wiederholen.

### 3.3 App-Secrets selbst erzeugen

`NEON_AUTH_COOKIE_SECRET` und `COOKIE_SECRET` sind keine Neon-verwalteten
Werte. Erzeuge jeden Wert einzeln in einem lokalen Terminal:

```bash
openssl rand -base64 48
```

Führe den Befehl zweimal aus und füge die beiden Ausgaben direkt in die
entsprechenden Vercel-Felder ein. Die Ausgaben nicht in Chat, Logs, Tickets oder
Screenshots übernehmen. Beide Werte müssen mindestens 32 Zeichen lang und
voneinander verschieden sein.

`INTERNAL_PASSWORD` ist ein neu gewähltes, starkes gemeinsames
Bewohnerpasswort. Erzeuge es im Passwortmanager oder ebenfalls mit
`openssl rand -base64 48`. Verwende keinen Testwert und kein Passwort aus der
Entwicklungs- oder Testumgebung.

## 4. Variablen in Vercel eintragen

1. Im Vercel-Dashboard das richtige Projekt öffnen.
2. **Project Settings > Environment Variables** öffnen.
3. Für jede Variable Namen und Wert eintragen.
4. Die Umgebung bewusst auswählen:
   - **Production** für den Produktionsbranch,
   - **Preview** für den isolierten Preview-Branch.
5. Alle server-only Variablen als **Sensitive** markieren, sofern die UI diese
   Option anbietet. `NEXT_PUBLIC_*`-Werte sind öffentlich und keine Secrets.
6. Speichern und ein **neues Deployment** auslösen. Bestehende Deployments
   erhalten die geänderten Werte nicht automatisch.
7. Nach dem Deployment die Verifikation aus Abschnitt 7 durchführen.

Setze keine Supabase-Variablen und kein Redesign-Feature-Flag. Setze
`TRUST_PROXY` auf Vercel nicht.

### Preview getrennt halten

Preview muss einen isolierten Neon-Branch verwenden, nicht die
Produktionsdaten. Beziehe die Preview-Werte separat, zum Beispiel:

```bash
PREVIEW_BRANCH_NAME="..."
neon env pull --branch "$PREVIEW_BRANCH_NAME" --file .env.preview.local
```

Ersetze `"..."` vor dem Ausführen durch den tatsächlichen Namen des isolierten
Preview-Branches.

Für `NEXT_PUBLIC_SITE_URL` und `NEXT_PUBLIC_BASE_URL` in Preview die eigene,
stabile HTTPS-Preview-Origin ohne abschließenden Slash verwenden, nicht die
Production-Origin. Beide Werte sind normalerweise identisch.

Prüfe auch hier Branch und Host, bevor du die Werte in der Vercel-Umgebung
**Preview** einträgst. Verwende für Preview niemals den Produktionsbranch
`production`, wenn du nicht ausdrücklich eine Produktionsvorschau freigegeben
hast. Temporäre Branch-TTLs und Testkonten sind vor längeren Testläufen zu
berücksichtigen.

## 5. Copy/Paste-Checkliste

> **Warnung:** Diese Checkliste enthält absichtlich nur leere Platzhalter.
> Nicht ausfüllen und nicht committen. Werte ausschließlich in Vercel oder in
> git-ignorierten lokalen Dateien eintragen.

```text
# Production – Werte in Vercel eintragen, nicht committen
[ ] DATABASE_URL=
[ ] DATABASE_URL_UNPOOLED=
[ ] NEON_AUTH_BASE_URL=
[ ] NEON_AUTH_JWKS_URL=
[ ] NEON_AUTH_COOKIE_SECRET=
[ ] AWS_ACCESS_KEY_ID=
[ ] AWS_SECRET_ACCESS_KEY=
[ ] AWS_ENDPOINT_URL_S3=
[ ] AWS_REGION=
[ ] INTERNAL_PASSWORD=
[ ] COOKIE_SECRET=
[ ] NEXT_PUBLIC_SITE_URL=
[ ] NEXT_PUBLIC_BASE_URL=

# Preview – separater isolierter Neon-Branch, eigene Werte, nicht committen
[ ] DATABASE_URL=
[ ] DATABASE_URL_UNPOOLED=
[ ] NEON_AUTH_BASE_URL=
[ ] NEON_AUTH_JWKS_URL=
[ ] NEON_AUTH_COOKIE_SECRET=
[ ] AWS_ACCESS_KEY_ID=
[ ] AWS_SECRET_ACCESS_KEY=
[ ] AWS_ENDPOINT_URL_S3=
[ ] AWS_REGION=
[ ] INTERNAL_PASSWORD=
[ ] COOKIE_SECRET=
[ ] NEXT_PUBLIC_SITE_URL=
[ ] NEXT_PUBLIC_BASE_URL=
```

## 6. Migration vor dem Deployment

Vercel führt beim Build **keine** Datenbankmigration aus. Die Migration ist ein
bewusster, separater Schritt mit `DATABASE_URL_UNPOOLED` und dem korrekten
Zielbranch.

Nur nach Freigabe und nach den Prüfungen aus Abschnitt 3.1:

```bash
neon status
neon checkout production --env-pull
neon status
# Branch-Bindung von DATABASE_URL_UNPOOLED prüfen, ohne den Wert auszugeben
npm run db:migrate
```

`npm run db:migrate` liest ausschließlich `DATABASE_URL_UNPOOLED`. Die
Anwendung verwendet diese direkte Verbindung nicht. Den DB-Smoke-Test
`NEON_SMOKE_TEST=1 npm run test:neon-db` niemals ungeprüft gegen den
Produktionsbranch ausführen.

Ein erfolgreicher Build ohne `DATABASE_URL` ist **kein** funktionierendes
Deployment. Fehlt die Variable zur Laufzeit, schlagen datenbankgestützte Routen
bewusst mit `DATABASE_URL ist nicht konfiguriert.` fehl.

## 7. Verifikation nach dem Deployment

Nach dem neuen Deployment in der jeweiligen Vercel-Umgebung prüfen:

1. **Öffentliche Routen:** `/`, `/projekte/...`, `/neuigkeiten`, `/quartier`,
   `/impressum`, `/datenschutz` und `/login` laden ohne Serverfehler.
2. **Bewohnerlogin:** Anmeldung mit `INTERNAL_PASSWORD` funktioniert; das
   geschützte `/intern/*`-Dashboard ist erreichbar; die Session bleibt über einen
   Reload erhalten.
3. **Adminlogin:** Anmeldung unter `/admin/login` mit einer realen
   Neon-Auth-Identität funktioniert. Die Rolle muss zusätzlich in
   `public.user_profiles` stehen; eine gültige Auth-Session allein genügt nicht.
   Bei `community_admin` die Beschränkung auf die eigene Community prüfen.
4. **Upload und geschützte Datei:** Einen Upload im Adminbereich durchführen und
   die Auslieferung über die geschützte Route `/api/files/...` prüfen. Der
   Bucket `uploads` bleibt privat; direkter anonymer Zugriff auf den Bucket muss
   abgewiesen werden.
5. **DB read/write:** Einen kontrollierten Lese- und Schreibvorgang ausführen,
   beispielsweise einen Testeintrag anlegen, ändern und wieder löschen. Die
   Änderung muss persistieren; Testdaten anschließend bereinigen.
6. **Logs:** Nach `DATABASE_URL ist nicht konfiguriert.`, Auth-, Storage- oder
   SSL-Fehlern suchen. Solche Fehler bedeuten in der Regel, dass die Variable in
   der betreffenden Vercel-Umgebung fehlt oder auf den falschen Branch zeigt.
7. **Preview:** Die Prüfungen mindestens stichprobenartig auch in der
   Preview-Umgebung durchführen und sicherstellen, dass sie gegen den isolierten
   Preview-Branch läuft.

## 8. Weiterführende Dokumentation

- [`.env.local.example`](../.env.local.example) – vollständige Variablenvorlage
  ohne Werte
- [`docs/NEON_SETUP.md`](NEON_SETUP.md) – Neon-Einrichtung, Branch-Prüfung,
  Migrationen und Admin-Konten
- [`README.md`](../README.md) – Projektüberblick, lokale Einrichtung und
  Deployment-Regeln
