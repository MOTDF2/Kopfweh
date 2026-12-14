# Kopfweh-Tagebuch – Projektgedächtnis

Privates Kopfweh-Tagebuch fürs iPhone als Offline-PWA. Ein Eintrag pro Tag, in unter 15 Sekunden erfasst. Daten nur auf dem Gerät (IndexedDB), kein Konto, keine Cloud. PDF-Bericht für den Arzt, JSON-Backup.
Gebaut nach dem Skill «app-handy-offline» (iOS-Layout-Rezept, Service Worker, Prüfskript). Sprache: Deutsch (Schweiz, «ss»), Datum TT.MM.JJJJ.

- Hosting: GitHub Pages, https://motdf2.github.io/kopfweh/ (Settings → Pages → main / root)
- Repository: MOTDF2/kopfweh (öffentlich, Pages im Gratis-Plan)

## Dateien
| Datei | Zweck |
|---|---|
| `index.html` | gesamte App (HTML, CSS, JS inline, inkl. PDF-Writer) |
| `manifest.json` | Name, Icons, `display: standalone` |
| `sw.js` | Service Worker, `CACHE_NAME = 'kopfweh-vN'` |
| `icon-192.png`, `icon-512.png` | Icons (Kalenderblatt mit Farbpunkten) |
| `CLAUDE.md` | dieses Dokument |

## Pflichtschritte bei jeder Änderung
1. `CACHE_NAME` in `sw.js` hochzählen (die App zeigt die Version daraus an, Einstellungen unten).
2. Prüfskript des Skills laufen lassen (`check_app.py <ordner>`), 0 Fehler.
3. Browsertest 390 × 844: Eintrag anlegen, neu laden, PDF erzeugen, Backup export/import.
4. Diese Datei nachführen.

## Git-Ablauf
Aktuellen `main` holen → eigener Branch → Commit (deutsch, kurz, mit Version) → Pull Request gegen `main` per REST (`gh api repos/MOTDF2/kopfweh/pulls …`) → nach grünem Test selbst mergen. Pages veröffentlicht automatisch.

## Datenmodell (FIX – nie ändern)
IndexedDB `kopfweh-db`, Version 1, Object Store `kv` (Key-Value). Keys:
- `eintraege`: Objekt `{ "JJJJ-MM-TT": { tageszeiten[], staerke, orte[], medikamente:[{id, anzahl}], notiz } }`
  - `tageszeiten`: Werte `morgen`, `mittag`, `abend`, `nacht`
  - `staerke`: Ganzzahl 0–5 (0 = kein Kopfweh, 5 = sehr stark)
  - `orte`: Werte `links`, `rechts`, `stirn`, `nacken`, `ganzer-kopf`
  - `medikamente`: nur Einträge mit `anzahl` ≥ 1 (max. 20)
  - `notiz`: String, getrimmt
- `medikamente`: Liste `{ id, name, dosis, art, aktiv }`
  - `id`: String `m…` (zufällig), `dosis`: Freitext (z. B. «400 mg»)
  - `art`: `schmerzmittel` (einfaches Schmerzmittel) oder `triptan` (Triptan/Kombipräparat)
  - `aktiv`: `false` = ausgeblendet. Medikamente werden nie gelöscht, nur ausgeblendet.
- `einstellungen`: Objekt, u. a. `letztesBackup` (ISO-Zeitstempel), `installiert` (ISO-Zeitstempel erster Start)

Neue Felder nur optional ergänzen; alte Daten und Backups müssen ladbar bleiben.

## Backup-Format
JSON: `{ app: "kopfweh", version: 1, exportiert: ISO, eintraege, medikamente, einstellungen }`.
Import prüft `app` und `version`, validiert jeden Eintrag (Datumsschlüssel, Stärke 0–5, Tageszeiten-Array), zählt übersprungene und fragt vor dem Überschreiben. Export übers Teilen-Menü (`navigator.share({ files })`), Rückfall Download.

## Fachregeln
- Höchstens ein Eintrag pro Tag. Datum auf einen Tag mit Eintrag ändern → bestehender Eintrag öffnet sich. Kein Datum in der Zukunft.
- Pflicht: Datum, Stärke, Tageszeit (mind. eine) – Tageszeit ist **auch bei Stärke 0 Pflicht** (Entscheid Nutzer 14.12.2026).
- Optional: Ort, Medikamente (+/–, Tipp auf Namen schaltet 0↔1), Notiz.
- Monatszahlen: Kopfwehtage = Stärke ≥ 1; Ø Stärke = Durchschnitt über die Kopfwehtage; Medikamententage = Tage mit mind. einem Medikament.
- Hinweis möglicher Übergebrauch (Hinweis, keine Diagnose): ≥ 10 Tage/Monat mit Triptan/Kombipräparat oder ≥ 15 Tage/Monat mit einfachem Schmerzmittel.
- Backup-Erinnerung beim Start: letztes Backup (oder, falls nie, erster Start) älter als 60 Tage und mind. ein Eintrag vorhanden. «Später» blendet sie bis zum nächsten Start aus.
- PDF-Bericht: Zeitraum aktueller Monat (1. bis heute), letzte 3 Monate (1. des vorletzten Monats bis heute) oder frei. Inhalt: Kopf, Monatszahlen je Monat (inkl. Tage Triptan/Schmerzmittel), Übergebrauch-Hinweise, verwendete Medikamente, Tabelle pro erfasstem Tag. Eigener PDF-Writer (Helvetica/WinAnsi), Ausgabe übers Teilen-Menü.
- Navigation unten: Kalender · Erfassen · Einstellungen. Start in «Erfassen» mit heute.

## Bewusst nicht in V1 (nicht ohne Auftrag einbauen)
Begleitsymptome und Auslöser, Uhrzeit/Dauer/Aura, Wetter, Apple Health, Push-Mitteilungen, Konto/Cloud/Sync, CSV-Export.

## iOS-Erkenntnisse
- Layout nach Rezept: Kopf-/Fusszeile `position:fixed`, Höhe per JS gemessen (`--topbar-h`, `--tabbar-h`), Body scrollt; Sheets auf `visualViewport`.
- `status-bar-style` = `default`. Eingaben ≥ 16 px. Kein `window.print()`.
- Safari-Tab und Homescreen-App haben getrennte Daten. Homescreen-Icon löschen löscht die Daten.

## Offene Punkte
- iOS-Standalone (Teilen-Menü, Safe-Area, Tastatur) nur auf echtem iPhone prüfbar.
