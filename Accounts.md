# Admin-Testkonten

Alle vier Admin-Testkonten wurden auf `migration-test` erstellt und erfolgreich verifiziert:

| Benutzername | Rolle | Projekt |
|---|---|---|
| `SPuJ` | Community Admin | Sheridan Park & Junia |
| `WagnisShare` | Community Admin | wagnisSHARE |
| `Wogenau` | Community Admin | WOGENAU |
| `Admin` | Superadmin | alle Projekte |

Die zufälligen Passwörter wurden nicht im Chat oder Repository gespeichert, sondern sicher im macOS-Schlüsselbund abgelegt.

## Passwörter anzeigen

```bash
security find-generic-password \
  -s "Sheridan Quartier SPuJ (migration-test)" -w
```

```bash
security find-generic-password \
  -s "Sheridan Quartier WagnisShare (migration-test)" -w
```

```bash
security find-generic-password \
  -s "Sheridan Quartier Wogenau (migration-test)" -w
```

```bash
security find-generic-password \
  -s "Sheridan Quartier Admin (migration-test)" -w
```

Alternativ in der macOS-App **Schlüsselbundverwaltung** nach `Sheridan Quartier` suchen.

## Anmeldung

Im Admin-Login werden die Benutzernamen verwendet, nicht die E-Mail-Adressen:

```text
SPuJ
WagnisShare
Wogenau
Admin
```

Alle Logins und `user_profiles`-Zuordnungen wurden geprüft. Die während der Prüfung erzeugten Sessions wurden anschließend widerrufen.

Die Konten existieren ausschließlich auf `migration-test`. `production` wurde nicht verändert.
