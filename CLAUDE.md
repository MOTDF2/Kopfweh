# Kopfweh-Tagebuch – Projektgedächtnis

Privates Kopfweh-Tagebuch fürs iPhone als Offline-PWA. Ein Eintrag in unter 15 Sekunden erfasst, mehrere pro Tag möglich. Daten nur auf dem Gerät (IndexedDB), kein Konto, keine Cloud. PDF-Bericht für den Arzt, JSON-Backup.
Gebaut nach dem Skill «app-handy-offline» (iOS-Layout-Rezept, Service Worker, Prüfskript). Sprache: Deutsch (Schweiz, «ss»), Datum TT.MM.JJJJ.

- Hosting: GitHub Pages, https://motdf2.github.io/Kopfweh/ (Settings → Pages → main / root)
- Repository: MOTDF2/Kopfweh (öffentlich, Pages im Gratis-Plan)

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
Aktuellen `main` holen → eigener Branch → Commit (deutsch, kurz, mit Version) → Pull Request gegen `main` per REST (`gh api repos/MOTDF2/Kopfweh/pulls …`) → nach grünem Test selbst mergen. Pages veröffentlicht automatisch.

## Datenmodell (FIX – nur mit ausdrücklichem Auftrag ändern)
IndexedDB `kopfweh-db`, Version 1, Object Store `kv` (Key-Value). Keys:
- `eintraege`: Objekt `{ "JJJJ-MM-TT": [ { id, tageszeiten[], staerke, orte[] }, … ] }` – mehrere Einträge pro Tag (seit v3)
  - `id`: String `e…` (zufällig), eindeutig
  - Liste je Tag sortiert nach früheste Tageszeit, sonst Erfassungsreihenfolge; leere Tage werden entfernt
  - `tageszeiten`: Array mit **genau einem** Wert (seit v4): `morgen`, `mittag`, `abend`, `nacht`
  - `staerke`: Ganzzahl 0–5 (0 = kein Kopfweh, 5 = sehr stark)
  - `orte`: Werte `ganzer-kopf`, `links`, `rechts`, `vorne`, `hinten` (seit v4; früher `stirn` → `vorne`, `nacken` → `hinten`)
- `einstellungen`: Objekt, u. a. `letztesBackup` (ISO-Zeitstempel), `installiert` (ISO-Zeitstempel erster Start); seit v8 optional: `name`, `geburtsdatum` (JJJJ-MM-TT, beide nur für den PDF-Kopf), `darstellung` (`hell`/`dunkel`, fehlt = automatisch)

Historie: v1 hatte zusätzlich den Key `medikamente` und in Einträgen `medikamente:[{id, anzahl}]` und `notiz` (in v2 auf Wunsch des Nutzers endgültig gelöscht). v1/v2 hatten genau ein Eintrag-Objekt pro Datum; v3 speichert eine Liste. `migriere()` beim Start bringt alte Daten ohne Verlust auf v3 (Objekt → Liste mit id) und löscht einen allfälligen Key `medikamente`. v4: Orte `stirn`/`nacken` werden zu `vorne`/`hinten`; Einträge mit mehreren Tageszeiten werden in Einzeleinträge aufgeteilt (gleiche Stärke und Orte, erster Teil behält die id). Dieselbe Bereinigung gilt beim Backup-Import. Neue Felder nur optional ergänzen; alte Daten und Backups müssen ladbar bleiben.

## Backup-Format
JSON: `{ app: "kopfweh", version: 3, exportiert: ISO, eintraege, einstellungen }`.
Import akzeptiert Version 1, 2 und 3 (v1/v2: Objekt pro Datum wird zur Liste; bei v1 werden Medikamente/Notizen verworfen), validiert jeden Eintrag (echtes Datum, nicht in der Zukunft, Stärke 0–5, gültige Tageszeit; doppelte ids werden neu vergeben), schreibt beide Keys in einer Transaktion, zählt übersprungene und fragt vor dem Überschreiben. Export übers Teilen-Menü (`navigator.share({ files })`), Rückfall Download.

## Fachregeln
- Mehrere Einträge pro Tag (Wunsch Nutzer 14.12.2026). Tab «Erfassen» legt immer einen neuen Eintrag für heute an. Tipp auf einen Kalendertag: ohne Einträge → neuer Eintrag für diesen Tag; mit Einträgen → Tagesansicht (Liste, Eintrag öffnen/bearbeiten/löschen, «+ Weiteren Eintrag»). Datum eines bestehenden Eintrags ändern verschiebt ihn. Kein Datum in der Zukunft. Knopf «Heute» rechts vom Datum springt auf heute.
- Tageswert = **höchste Stärke des Tages** (Entscheid Nutzer 14.12.2026): Farbpunkt im Kalender, Kopfwehtage und Ø Stärke. Kalender zeigt bei mehr als einem Eintrag die Anzahl.
- Reihenfolge im Formular: Datum, Tageszeit, Stärke, Ort.
- Pflicht: Datum, Tageszeit (genau eine, Einfachauswahl seit v4), Stärke – Tageszeit ist **auch bei Stärke 0 Pflicht** (Entscheid Nutzer 14.12.2026).
- Ort optional, Mehrfachauswahl, zwei Zeilen: oben ganzer Kopf, unten Links · Rechts · Vorne · Hinten.
- Reiter «Verlauf» (v5/v6): oben Grafik der Stärke über die Zeit als eigenes SVG (keine Bibliothek). Umschalter Maximum · Durchschnitt · Tagesverlauf und Zeitraum 30 Tage · 3 Monate · 12 Monate.
  - Maximum/Durchschnitt: Balken; 30 Tage / 3 Monate = ein Balken pro Tag (höchste bzw. Ø Stärke der Einträge des Tages, Stärke 0 = kurzer grüner Strich, kein Eintrag = leer); 12 Monate = ein Balken pro Monat (Ø der Tageswerte über die Kopfwehtage; Kopfwehtag immer nach Tageshöchstwert ≥ 1).
  - Tagesverlauf: Raster mit Zeilen Morgen (unten) bis Nacht (oben) (v7); pro Tag höchste Stärke der Tageszeit, pro Monat Ø Stärke der Tageszeit (Zahl im Feld); darunter Ø Stärke und Anzahl Einträge je Tageszeit im Zeitraum. Balken antippen zeigt Details; darunter Zusammenfassung. Unter der Grafik alle Einträge als Liste, neueste zuerst, nach Monat gruppiert; Tippen öffnet den Eintrag.
- Knöpfe heissen «PDF-Bericht» (ohne «für den Arzt»).
  - Kopfwehtage (v8): Balken pro Monat, immer letzte 12 Monate; blau = Kopfwehtage, grau = erfasste Tage.
  - «Nach Ort» (v8): Einträge mit Stärke ≥ 1 im gewählten Zeitraum, Anzahl und Ø Stärke je Ort, Mehrfachnennung möglich.
- Tageszeit-Vorwahl (v8): nur neuer Eintrag für heute, bis der Nutzer selbst wählt. 5–10 Uhr Morgen, 11–16 Mittag, 17–21 Abend, 22–4 Nacht.
- Formular (v8): angefangene Eingaben (`form.beruehrt`) bleiben beim Tabwechsel; vor dem Verwerfen wird gefragt. Speichern, Abbrechen und Löschen führen zur Herkunft zurück (Verlauf oder Kalender).
- Tageswechsel (v8): `aktualisiereTag()` bei Rückkehr aus dem Hintergrund und alle 30 s; unberührtes Formular springt auf heute, angefangene Eingaben behalten ihr Datum.
- Darstellung (v8): Automatisch · Hell · Dunkel über `data-theme` am `<html>`. Schrift auf Stärkefarben immer über `schriftAuf()` (dunkel, nur bei 5 weiss). Flächen mit weisser Schrift nutzen `--accent-fill`, Text `--accent`.
- Monatszahlen: Kopfwehtage = Tage mit Tageswert ≥ 1; Ø Stärke = Durchschnitt der Tageswerte über die Kopfwehtage.
- Backup-Erinnerung beim Start: letztes Backup (oder, falls nie, erster Start) älter als 60 Tage und mind. ein Eintrag vorhanden. «Später» blendet sie bis zum nächsten Start aus.
- PDF-Bericht (Aufbau seit v8, Auftrag Nutzer 22.12.2026): Seite 1 Kopf (optional Name, Geburtsdatum), Monatszahlen, Kopfwehtage pro Monat, Kopfweh nach Ort; danach Seite «Diagramme»; danach Einträge. Bis-Datum nicht in der Zukunft.
- PDF-Inhalt: Zeitraum aktueller Monat (1. bis heute), letzte 3 Monate (1. des vorletzten Monats bis heute) oder frei. Inhalt: Kopf, Monatszahlen je Monat (erfasste Tage, Einträge, Kopfwehtage, Tage ohne Kopfweh, Ø Stärke), Tabelle mit einer Zeile pro Eintrag (Datum, Tageszeit, Stärke, Ort); eine separate Seite «Diagramme» mit Maximum, Durchschnitt und Tagesverlauf für **denselben Zeitraum wie der Bericht** (Entscheid Nutzer 21.12.2026; bis 124 Tage ein Wert pro Tag, sonst pro Monat; `spaltenVonBis()`). Eigener PDF-Writer (Helvetica/WinAnsi), Ausgabe übers Teilen-Menü.
- Navigation unten: Kalender · Verlauf · Erfassen · Einstellungen. Start in «Erfassen» mit heute.

## Bewusst entfernt / nicht einbauen (nur mit Auftrag)
- Medikamente (Liste, Erfassung, Medikamententage, Übergebrauch-Hinweis) und Notiz: in v2 auf Wunsch des Nutzers komplett entfernt.
- Begleitsymptome und Auslöser, Uhrzeit/Dauer/Aura, Wetter, Apple Health, Push-Mitteilungen, Konto/Cloud/Sync, CSV-Export.

## Datensicherheit (v8)
- `Storage.get` wirft bei Lesefehlern (nach einem Wiederholversuch mit neuer Verbindung). `start()` zeigt dann `#sperre` und lädt nichts: nie mit leerem Stand weiterarbeiten, sonst überschreibt das nächste Speichern alles.
- Beim Start `navigator.storage.persist()`; Stand in den Einstellungen.
- `sw.js`: Installation bricht ab, wenn eine Datei fehlt (alter Cache bleibt); löscht nur Caches `kopfweh-v*`; bei Serverfehler (nicht ok) gespeicherte Fassung.

## iOS-Erkenntnisse
- Layout nach Rezept: Kopf-/Fusszeile `position:fixed`, Höhe per JS gemessen (`--topbar-h`, `--tabbar-h`), Body scrollt; Sheets auf `visualViewport`.
- `status-bar-style` = `default`. Eingaben ≥ 16 px. Kein `window.print()`.
- Safari-Tab und Homescreen-App haben getrennte Daten. Homescreen-Icon löschen löscht die Daten.

## Offene Punkte
- iOS-Standalone (Teilen-Menü, Safe-Area, Tastatur) nur auf echtem iPhone prüfbar.
